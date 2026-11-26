import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, Download, Files, FileText, Plus } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Suspense } from "react";
import { database } from "@/lib/db";
import { pageWindow, type SearchParams } from "@/lib/pagination";
import { deadlineLabel, submissionState } from "@/lib/registry/rules";
import {
  ActionLink,
  Badge,
  Empty,
  Field,
  Form,
  Identity,
  Input,
  Muted,
  Pager,
  Panel,
  Submit,
  Table,
  TableCell,
  TableRow,
  textLink,
} from "./ui";

const stateTones = {
  Open: "green",
  "Late window": "amber",
  Closed: "neutral",
} as const;

export async function Assessments({
  studentId,
  assessmentId,
  create,
  query = {},
}: {
  studentId?: number;
  assessmentId?: number;
  create: boolean;
  query?: SearchParams;
}) {
  const db = database();
  const [total, selected] = await Promise.all([
    db.assessment.count(),
    assessmentId
      ? db.assessment.findUnique({
          where: { id: assessmentId },
          include: { _count: { select: { submissions: true } } },
        })
      : null,
  ]);
  if (assessmentId && !selected) notFound();
  const pages = pageWindow(query, total);
  const submissionPages = pageWindow(
    query,
    selected?._count.submissions ?? 0,
    "submissions",
  );
  const [assessments, submissions] = await Promise.all([
    db.assessment.findMany({
      orderBy: [{ deadline: "desc" }, { id: "desc" }],
      skip: pages.skip,
      take: pages.take,
      include: {
        _count: { select: { submissions: true } },
        // A student sees their own submission on each assessment card.
        submissions: {
          where: { studentId: studentId ?? 0 },
          select: { filename: true, late: true },
        },
      },
    }),
    selected
      ? db.submission.findMany({
          where: { assessmentId: selected.id },
          orderBy: [{ submittedAt: "desc" }, { studentId: "asc" }],
          skip: submissionPages.skip,
          take: submissionPages.take,
          select: {
            studentId: true,
            filename: true,
            submittedAt: true,
            late: true,
            student: { select: { fullName: true, code: true } },
          },
        })
      : [],
  ]);

  if (studentId)
    return (
      <Panel title="Your assessments">
        {assessments.length ? (
          <div className="grid gap-3 px-4 pb-4 md:grid-cols-2">
            {assessments.map((item) => {
              const state = submissionState(item.closedAt, item.deadline);
              const submission = item.submissions[0];
              return (
                <Card key={item.id} size="sm">
                  <CardHeader className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-xs font-medium text-muted-foreground">
                        {item.module}
                      </span>
                      <h3 className="font-semibold [overflow-wrap:anywhere]">
                        {item.title}
                      </h3>
                    </div>
                    <Badge tone={stateTones[state]}>{state}</Badge>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <CalendarClock aria-hidden="true" className="size-4" />
                      Due {deadlineLabel(item.deadline)}
                    </p>
                    {submission && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/70 px-3 py-2">
                        <a
                          className={
                            textLink + " min-w-0 [overflow-wrap:anywhere]"
                          }
                          href={"/api/submissions/" + item.id + "/" + studentId}
                        >
                          <Download aria-hidden="true" /> {submission.filename}
                        </a>
                        <Badge tone={submission.late ? "amber" : "green"}>
                          {submission.late ? "Late submission" : "Submitted"}
                        </Badge>
                      </div>
                    )}
                    {state !== "Closed" &&
                      (!submission || state === "Open") && (
                        <Form
                          action="submit"
                          upload
                          className="flex flex-col items-start gap-3"
                        >
                          <input
                            type="hidden"
                            name="assessmentId"
                            value={item.id}
                          />
                          <Field
                            label={
                              submission
                                ? "Replacement file"
                                : "Submission file"
                            }
                            hint="PDF or DOCX, up to 5 MB"
                          >
                            <Input
                              name="file"
                              type="file"
                              accept=".pdf,.docx"
                              required
                            />
                          </Field>
                          <Submit small>
                            {submission
                              ? "Replace submission"
                              : "Upload submission"}
                          </Submit>
                        </Form>
                      )}
                    {submission && state === "Late window" && (
                      <Muted>
                        The deadline has passed. Replacements are closed.
                      </Muted>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Empty>No assessments have been created yet.</Empty>
        )}
        <Suspense>
          <Pager window={pages} label="Your assessments" />
        </Suspense>
      </Panel>
    );

  return (
    <>
      {create && (
        <Panel
          title="Create an assessment"
          action={
            <ActionLink href="/assessments" secondary>
              Cancel
            </ActionLink>
          }
        >
          <Form
            action="assessment"
            className="flex flex-col items-start gap-5 px-4 pb-5"
          >
            <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Assessment title">
                <Input name="title" maxLength={120} required />
              </Field>
              <Field label="Module">
                <Input name="module" maxLength={100} required />
              </Field>
              <Field label="Submission deadline (UTC)">
                <Input name="deadline" type="datetime-local" required />
              </Field>
            </div>
            <Submit>Create assessment</Submit>
          </Form>
        </Panel>
      )}
      {selected && (
        <Panel
          title={selected.title + " · submissions"}
          description={
            selected.module +
            " · Due " +
            deadlineLabel(selected.deadline) +
            " · " +
            submissionState(selected.closedAt, selected.deadline)
          }
          action={
            !selected.closedAt && (
              <Form action="close">
                <input type="hidden" name="assessmentId" value={selected.id} />
                <Submit variant="outline">Close assessment</Submit>
              </Form>
            )
          }
        >
          {submissions.length ? (
            <Table
              label="Assessment submissions"
              pagination={submissionPages}
              columns={["Student", "Submitted", "Status", "File"]}
            >
              {submissions.map((submission) => (
                <TableRow key={submission.studentId}>
                  <TableCell>
                    <Identity
                      primary={submission.student.fullName}
                      secondary={submission.student.code}
                    />
                  </TableCell>
                  <TableCell>{deadlineLabel(submission.submittedAt)}</TableCell>
                  <TableCell>
                    <Badge tone={submission.late ? "amber" : "green"}>
                      {submission.late ? "Late" : "On time"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <a
                      className={textLink}
                      href={
                        "/api/submissions/" +
                        selected.id +
                        "/" +
                        submission.studentId
                      }
                    >
                      <FileText aria-hidden="true" />
                      {submission.filename}
                    </a>
                  </TableCell>
                </TableRow>
              ))}
            </Table>
          ) : (
            <Empty icon={Files}>No submissions for this assessment yet.</Empty>
          )}
        </Panel>
      )}
      <Panel
        title="Assessment register"
        action={
          !create && (
            <ActionLink href="/assessments/new">
              <Plus data-icon="inline-start" aria-hidden="true" />
              New assessment
            </ActionLink>
          )
        }
      >
        {assessments.length ? (
          <Table
            label="Assessment register"
            pagination={pages}
            columns={[
              "Assessment",
              "Deadline",
              "Status",
              { label: "Submissions", numeric: true },
              "",
            ]}
          >
            {assessments.map((item) => {
              const state = submissionState(item.closedAt, item.deadline);
              return (
                <TableRow
                  key={item.id}
                  aria-current={item.id === assessmentId ? "true" : undefined}
                  className="aria-[current]:bg-accent/60"
                >
                  <TableCell>
                    <Identity primary={item.title} secondary={item.module} />
                  </TableCell>
                  <TableCell>{deadlineLabel(item.deadline)}</TableCell>
                  <TableCell>
                    <Badge tone={stateTones[state]}>{state}</Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {item._count.submissions}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={"/assessments/" + item.id}
                      prefetch={false}
                      className={textLink}
                    >
                      <Files aria-hidden="true" />
                      View submissions
                    </Link>
                  </TableCell>
                </TableRow>
              );
            })}
          </Table>
        ) : (
          <Empty>
            Create the first assessment to begin accepting submissions.
          </Empty>
        )}
      </Panel>
    </>
  );
}
