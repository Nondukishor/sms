import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { database } from "@/lib/db";
import { deadlineLabel, submissionState } from "@/lib/registry/rules";
import {
  ActionLink,
  Badge,
  Empty,
  Field,
  Form,
  Panel,
  Submit,
  Table,
} from "./ui";

export async function Assessments({
  studentId,
  assessmentId,
  create,
}: {
  studentId?: number;
  assessmentId?: number;
  create: boolean;
}) {
  const db = database();
  const assessments = await db.assessment.findMany({
    orderBy: [{ deadline: "desc" }, { id: "desc" }],
    include: {
      _count: { select: { submissions: true } },
      submissions: {
        where: studentId ? { studentId } : { assessmentId: assessmentId ?? 0 },
        orderBy: { submittedAt: "desc" },
        select: {
          studentId: true,
          filename: true,
          submittedAt: true,
          late: true,
          student: { select: { fullName: true, code: true } },
        },
      },
    },
  });
  const selected = assessments.find((item) => item.id === assessmentId);

  if (studentId)
    return (
      <Panel title="Your assessments">
        {assessments.length ? (
          <div className="assessment-grid">
            {assessments.map((item) => {
              const state = submissionState(item.closedAt, item.deadline);
              const submission = item.submissions[0];
              return (
                <article key={item.id} className="assessment-card">
                  <div className="assessment-top">
                    <span className="muted">{item.module}</span>
                    <Badge
                      tone={
                        state === "Open"
                          ? "green"
                          : state === "Late window"
                            ? "amber"
                            : "neutral"
                      }
                    >
                      {state}
                    </Badge>
                  </div>
                  <h3>{item.title}</h3>
                  <p className="muted">Due {deadlineLabel(item.deadline)}</p>
                  {submission && (
                    <div className="submission-line">
                      <a
                        className="text-link"
                        href={"/api/submissions/" + item.id + "/" + studentId}
                      >
                        <Download size={15} /> {submission.filename}
                      </a>
                      <Badge tone={submission.late ? "amber" : "green"}>
                        {submission.late ? "Late submission" : "Submitted"}
                      </Badge>
                    </div>
                  )}
                  {state !== "Closed" && (!submission || state === "Open") && (
                    <Form action="submit" upload className="upload-form">
                      <input
                        type="hidden"
                        name="assessmentId"
                        value={item.id}
                      />
                      <Field
                        label={
                          submission ? "Replacement file" : "Submission file"
                        }
                        hint="PDF or DOCX, up to 5 MB"
                      >
                        <input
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
                    <p className="muted">
                      The deadline has passed. Replacements are closed.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <Empty>No assessments have been created yet.</Empty>
        )}
      </Panel>
    );

  return (
    <div className="section-stack">
      {create && (
        <Panel
          title="Create an assessment"
          action={
            <ActionLink href="/?tab=assessments" secondary>
              Cancel
            </ActionLink>
          }
        >
          <Form action="assessment" className="record-form">
            <div className="form-grid">
              <Field label="Assessment title">
                <input name="title" maxLength={120} required />
              </Field>
              <Field label="Module">
                <input name="module" maxLength={100} required />
              </Field>
              <Field label="Submission deadline (UTC)">
                <input name="deadline" type="datetime-local" required />
              </Field>
            </div>
            <Submit>Create assessment</Submit>
          </Form>
        </Panel>
      )}
      {selected && (
        <Panel
          title={selected.title + " · submissions"}
          action={
            !selected.closedAt && (
              <Form action="close">
                <input type="hidden" name="assessmentId" value={selected.id} />
                <Submit variant="outline">Close assessment</Submit>
              </Form>
            )
          }
        >
          <p className="panel-note">
            {selected.module} · Due {deadlineLabel(selected.deadline)} ·{" "}
            {submissionState(selected.closedAt, selected.deadline)}
          </p>
          {selected.submissions.length ? (
            <Table
              label="Assessment submissions"
              columns={["Student", "Submitted", "Status", "File"]}
            >
              {selected.submissions.map((submission) => (
                <tr key={submission.studentId}>
                  <td>
                    <strong>{submission.student.fullName}</strong>
                    <small>{submission.student.code}</small>
                  </td>
                  <td>{deadlineLabel(submission.submittedAt)}</td>
                  <td>
                    <Badge tone={submission.late ? "amber" : "green"}>
                      {submission.late ? "Late" : "On time"}
                    </Badge>
                  </td>
                  <td>
                    <a
                      className="text-link"
                      href={
                        "/api/submissions/" +
                        selected.id +
                        "/" +
                        submission.studentId
                      }
                    >
                      {submission.filename}
                    </a>
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <Empty>No submissions for this assessment yet.</Empty>
          )}
        </Panel>
      )}
      <Panel
        title="Assessment register"
        action={
          !create && (
            <ActionLink href="/?tab=assessments&new=1">
              <Plus size={16} /> New assessment
            </ActionLink>
          )
        }
      >
        {assessments.length ? (
          <Table
            label="Assessment register"
            columns={["Assessment", "Deadline", "Status", "Submissions", ""]}
          >
            {assessments.map((item) => {
              const state = submissionState(item.closedAt, item.deadline);
              return (
                <tr key={item.id}>
                  <td>
                    <strong>{item.title}</strong>
                    <small>{item.module}</small>
                  </td>
                  <td>{deadlineLabel(item.deadline)}</td>
                  <td>
                    <Badge
                      tone={
                        state === "Open"
                          ? "green"
                          : state === "Late window"
                            ? "amber"
                            : "neutral"
                      }
                    >
                      {state}
                    </Badge>
                  </td>
                  <td>{item._count.submissions}</td>
                  <td>
                    <Link
                      href={"/?tab=assessments&assessment=" + item.id}
                      prefetch={false}
                      className="text-link"
                    >
                      View submissions
                    </Link>
                  </td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <Empty>
            Create the first assessment to begin accepting submissions.
          </Empty>
        )}
      </Panel>
    </div>
  );
}
