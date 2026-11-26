import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { database } from "@/lib/db";
import { classification, deadlineLabel } from "@/lib/registry/rules";
import { Badge, Empty, Field, Form, Panel, Submit, Table } from "./ui";

export async function Results({
  id,
  studentView = false,
}: {
  id?: number;
  studentView?: boolean;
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
    return (
      <Panel title="Your marksheet">
        {student?.publishedAt ? (
          <>
            <p className="panel-note">
              Published {deadlineLabel(student.publishedAt)}
            </p>
            <Table
              label="Published marksheet"
              columns={["Assessment", "Module", "Grade", "Classification"]}
            >
              {student.grades.map(({ score: storedScore, assessment }) => {
                const score = storedScore.toNumber();
                return (
                  <tr key={assessment.id}>
                    <td>
                      <strong>{assessment.title}</strong>
                    </td>
                    <td>{assessment.module}</td>
                    <td>{score} / 100</td>
                    <td>
                      <Badge tone={score >= 40 ? "green" : "red"}>
                        {classification(score)}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </Table>
          </>
        ) : (
          <Empty>
            <LockKeyhole size={18} /> Your marksheet has not been published.
          </Empty>
        )}
      </Panel>
    );
  }

  const [students, assessments, selected] = await Promise.all([
    db.student.findMany({
      orderBy: { fullName: "asc" },
      select: {
        id: true,
        fullName: true,
        code: true,
        publishedAt: true,
        _count: { select: { grades: true } },
      },
    }),
    id ? db.assessment.findMany({ orderBy: { title: "asc" } }) : [],
    id
      ? db.student.findUnique({ where: { id }, include: { grades: true } })
      : null,
  ]);
  const grades = new Map(
    selected?.grades.map((grade) => [
      grade.assessmentId,
      grade.score.toNumber(),
    ]),
  );

  return (
    <div className="section-stack">
      {selected && (
        <Panel
          title={selected.fullName + " · marksheet"}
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
          <p className="panel-note">
            {selected.publishedAt
              ? "Published " +
                deadlineLabel(selected.publishedAt) +
                " · Withhold before editing grades."
              : "Withheld · Grades are visible to staff only."}
          </p>
          {assessments.length ? (
            <Table
              label="Grades by assessment"
              columns={["Assessment", "Module", "Classification", "Grade"]}
            >
              {assessments.map((item) => {
                const score = grades.get(item.id);
                return (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.title}</strong>
                    </td>
                    <td>{item.module}</td>
                    <td>
                      {score === undefined ? (
                        "Ungraded"
                      ) : (
                        <Badge tone={score >= 40 ? "green" : "red"}>
                          {classification(score)}
                        </Badge>
                      )}
                    </td>
                    <td>
                      {selected.publishedAt ? (
                        score === undefined ? (
                          "—"
                        ) : (
                          score + " / 100"
                        )
                      ) : (
                        <Form action="grade" className="grade-form">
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
                          <Field label="Score">
                            <input
                              aria-label={"Score for " + item.title}
                              name="score"
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              defaultValue={score}
                              required
                            />
                          </Field>
                          <Submit small variant="outline">
                            Save grade
                          </Submit>
                        </Form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </Table>
          ) : (
            <Empty>Create an assessment before entering grades.</Empty>
          )}
        </Panel>
      )}
      <Panel title="Marksheet register">
        {students.length ? (
          <Table
            label="Marksheet register"
            columns={["Student", "Grades entered", "Visibility", ""]}
          >
            {students.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.fullName}</strong>
                  <small>{item.code}</small>
                </td>
                <td>{item._count.grades}</td>
                <td>
                  <Badge tone={item.publishedAt ? "green" : "neutral"}>
                    {item.publishedAt ? "Published" : "Withheld"}
                  </Badge>
                </td>
                <td>
                  <Link
                    href={"/?tab=results&student=" + item.id}
                    prefetch={false}
                    className="text-link"
                  >
                    Open marksheet
                  </Link>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>Enrol a student to start a marksheet.</Empty>
        )}
      </Panel>
    </div>
  );
}
