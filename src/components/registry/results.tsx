import Link from "next/link";
import { notFound } from "next/navigation";
import { ClipboardList, LockKeyhole } from "lucide-react";
import { database } from "@/lib/db";
import { pageSlice, pageWindow, type SearchParams } from "@/lib/pagination";
import { classification, deadlineLabel } from "@/lib/registry/rules";
import {
  Badge,
  Empty,
  Form,
  Identity,
  Input,
  Panel,
  Submit,
  Table,
  TableCell,
  TableRow,
  textLink,
} from "./ui";

export async function Results({
  id,
  studentView = false,
  query = {},
}: {
  id?: number;
  studentView?: boolean;
  query?: SearchParams;
}) {
  const db = database();

  if (studentView) {
    const student = await db.student.findFirst({
      where: { id: id ?? 0, publishedAt: { not: null } },
      select: {
        publishedAt: true,
        grades: {
          include: { assessment: true },
          orderBy: { assessment: { title: "asc" } },
        },
      },
    });
    const grades = student?.grades ?? [];
    const gradePages = pageWindow(query, grades.length);
    return (
      <Panel
        title="Your marksheet"
        description={
          student?.publishedAt
            ? "Published " + deadlineLabel(student.publishedAt)
            : undefined
        }
      >
        {student?.publishedAt ? (
          <>
            <Table
              label="Published marksheet"
              pagination={gradePages}
              columns={[
                "Assessment",
                "Module",
                { label: "Grade", numeric: true },
                "Classification",
              ]}
            >
              {pageSlice(grades, gradePages).map(
                ({ score: storedScore, assessment }) => {
                  const score = storedScore.toNumber();
                  return (
                    <TableRow key={assessment.id}>
                      <TableCell className="font-medium">
                        {assessment.title}
                      </TableCell>
                      <TableCell>{assessment.module}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {score}
                        <span className="text-muted-foreground"> / 100</span>
                      </TableCell>
                      <TableCell>
                        <Badge tone={score >= 40 ? "green" : "red"}>
                          {classification(score)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                },
              )}
            </Table>
          </>
        ) : (
          <Empty icon={LockKeyhole}>
            Your marksheet has not been published yet.
          </Empty>
        )}
      </Panel>
    );
  }

  const [total, assessmentTotal, selected] = await Promise.all([
    db.student.count(),
    id ? db.assessment.count() : 0,
    id
      ? db.student.findUnique({ where: { id }, include: { grades: true } })
      : null,
  ]);
  if (id && !selected) notFound();
  const pages = pageWindow(query, total);
  const gradePages = pageWindow(query, assessmentTotal, "grades");
  const [students, assessments] = await Promise.all([
    db.student.findMany({
      orderBy: [{ fullName: "asc" }, { id: "asc" }],
      skip: pages.skip,
      take: pages.take,
      select: {
        id: true,
        fullName: true,
        code: true,
        publishedAt: true,
        _count: { select: { grades: true } },
      },
    }),
    id
      ? db.assessment.findMany({
          orderBy: [{ title: "asc" }, { id: "asc" }],
          skip: gradePages.skip,
          take: gradePages.take,
        })
      : [],
  ]);
  const grades = new Map(
    selected?.grades.map((grade) => [
      grade.assessmentId,
      grade.score.toNumber(),
    ]),
  );

  return (
    <>
      {selected && (
        <Panel
          title={selected.fullName + " · marksheet"}
          description={
            selected.publishedAt
              ? "Published " +
                deadlineLabel(selected.publishedAt) +
                " · Withhold before editing grades."
              : "Withheld · Grades are visible to staff only."
          }
          action={
            <Form action={selected.publishedAt ? "withhold" : "publish"}>
              <input type="hidden" name="studentId" value={selected.id} />
              {(selected.publishedAt || selected.grades.length > 0) && (
                <Submit variant={selected.publishedAt ? "outline" : "default"}>
                  {selected.publishedAt
                    ? "Withhold marksheet"
                    : "Publish marksheet"}
                </Submit>
              )}
            </Form>
          }
        >
          {assessments.length ? (
            <Table
              label="Grades by assessment"
              pagination={gradePages}
              columns={["Assessment", "Module", "Classification", "Grade"]}
            >
              {assessments.map((item) => {
                const score = grades.get(item.id);
                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.title}</TableCell>
                    <TableCell>{item.module}</TableCell>
                    <TableCell>
                      {score === undefined ? (
                        <Badge>Ungraded</Badge>
                      ) : (
                        <Badge tone={score >= 40 ? "green" : "red"}>
                          {classification(score)}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {selected.publishedAt ? (
                        score === undefined ? (
                          "—"
                        ) : (
                          score + " / 100"
                        )
                      ) : (
                        <Form
                          action="grade"
                          className="flex items-center gap-2"
                        >
                          <input
                            type="hidden"
                            name="studentId"
                            value={selected.id}
                          />
                          <input
                            type="hidden"
                            name="assessmentId"
                            value={item.id}
                          />
                          <Input
                            aria-label={"Score for " + item.title}
                            name="score"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            max="100"
                            step="0.01"
                            placeholder="0–100"
                            defaultValue={score}
                            className="w-24 tabular-nums"
                            required
                          />
                          <Submit small variant="outline">
                            Save grade
                          </Submit>
                        </Form>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </Table>
          ) : (
            <Empty icon={ClipboardList}>
              Create an assessment before entering grades.
            </Empty>
          )}
        </Panel>
      )}
      <Panel title="Marksheet register">
        {students.length ? (
          <Table
            label="Marksheet register"
            pagination={pages}
            columns={[
              "Student",
              { label: "Grades entered", numeric: true },
              "Visibility",
              "",
            ]}
          >
            {students.map((item) => (
              <TableRow
                key={item.id}
                aria-current={item.id === id ? "true" : undefined}
                className="aria-[current]:bg-accent/60"
              >
                <TableCell>
                  <Identity primary={item.fullName} secondary={item.code} />
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {item._count.grades}
                </TableCell>
                <TableCell>
                  <Badge tone={item.publishedAt ? "green" : "neutral"}>
                    {item.publishedAt ? "Published" : "Withheld"}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Link
                    href={"/results/" + item.id}
                    prefetch={false}
                    className={textLink}
                  >
                    Open marksheet
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </Table>
        ) : (
          <Empty>Enrol a student to start a marksheet.</Empty>
        )}
      </Panel>
    </>
  );
}
