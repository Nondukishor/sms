import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { database } from "@/lib/db";
import { parseId } from "@/lib/registry/input";
import { dateLabel, day, statuses } from "@/lib/registry/rules";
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

export async function Students({
  id,
  create,
  search,
  programme,
  status,
}: {
  id?: number;
  create: boolean;
  search: string;
  programme?: string;
  status?: string;
}) {
  const db = database();
  const statusFilter =
    status && Object.hasOwn(statuses, status)
      ? (status as keyof typeof statuses)
      : undefined;
  const programmeId = parseId(programme);
  const [programmes, students, student] = await Promise.all([
    db.programme.findMany({ orderBy: { name: "asc" } }),
    db.student.findMany({
      where: {
        programmeId,
        status: statusFilter,
        OR: search
          ? [
              { fullName: { contains: search, mode: "insensitive" } },
              { code: { contains: search, mode: "insensitive" } },
            ]
          : undefined,
      },
      include: { programme: true },
      orderBy: { fullName: "asc" },
    }),
    id ? db.student.findUnique({ where: { id } }) : null,
  ]);

  if (create || student)
    return (
      <Panel
        title={create ? "Enrol a student" : "Edit student"}
        action={
          <ActionLink href="/?tab=students" secondary>
            Back to students
          </ActionLink>
        }
      >
        {programmes.length === 0 ? (
          <Empty>
            Load the demo seed to add programmes before enrolling students.
          </Empty>
        ) : (
          <Form action={create ? "enrol" : "edit"} className="record-form">
            {student && !create && (
              <input type="hidden" name="studentId" value={student.id} />
            )}
            <div className="form-grid">
              <Field label="Full name">
                <input
                  name="fullName"
                  defaultValue={student?.fullName}
                  maxLength={100}
                  autoComplete="name"
                  required
                />
              </Field>
              <Field label="Email address">
                <input
                  name="email"
                  type="email"
                  defaultValue={student?.email}
                  maxLength={254}
                  autoComplete="email"
                  required
                />
              </Field>
              <Field label="Date of birth">
                <input
                  name="birthDate"
                  type="date"
                  defaultValue={student ? day(student.birthDate) : undefined}
                  max={day()}
                  required
                />
              </Field>
              <Field label="Programme">
                <select
                  name="programmeId"
                  defaultValue={student?.programmeId ?? ""}
                  required
                >
                  <option value="" disabled>
                    Choose a programme
                  </option>
                  {programmes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Academic year">
                <input
                  name="academicYear"
                  placeholder="2026/2027"
                  defaultValue={student?.academicYear}
                  maxLength={9}
                  required
                />
              </Field>
              <Field label="Enrolment status">
                <select
                  name="status"
                  defaultValue={student?.status ?? "ENROLLED"}
                >
                  {Object.entries(statuses).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Submit>{create ? "Enrol student" : "Save changes"}</Submit>
          </Form>
        )}
      </Panel>
    );

  return (
    <Panel
      title="Student directory"
      action={
        <ActionLink href="/?tab=students&new=1">
          <Plus size={16} /> Enrol student
        </ActionLink>
      }
    >
      <form method="get" className="directory-filters">
        <input type="hidden" name="tab" value="students" />
        <div className="search-field">
          <Search size={17} aria-hidden="true" />
          <input
            aria-label="Search students by name or ID"
            name="q"
            placeholder="Search by name or student ID"
            defaultValue={search}
            maxLength={100}
          />
        </div>
        <select
          name="programme"
          aria-label="Filter by programme"
          defaultValue={programmeId ?? ""}
        >
          <option value="">All programmes</option>
          {programmes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <select
          name="status"
          aria-label="Filter by status"
          defaultValue={statusFilter ?? ""}
        >
          <option value="">All statuses</option>
          {Object.entries(statuses).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <Submit variant="outline">Filter</Submit>
      </form>
      {id && <p className="empty-state">Student record unavailable.</p>}
      {students.length ? (
        <Table
          label="Student directory"
          columns={[
            "Student",
            "Student ID",
            "Programme",
            "Academic year",
            "Status",
            "",
          ]}
        >
          {students.map((item) => (
            <tr key={item.id}>
              <td>
                <strong>{item.fullName}</strong>
                <small>{item.email}</small>
              </td>
              <td className="record-code">{item.code}</td>
              <td>{item.programme.name}</td>
              <td>{item.academicYear}</td>
              <td>
                <Badge
                  tone={
                    item.status === "ENROLLED"
                      ? "green"
                      : item.status === "DEFERRED"
                        ? "amber"
                        : item.status === "WITHDRAWN"
                          ? "red"
                          : "blue"
                  }
                >
                  {statuses[item.status]}
                </Badge>
              </td>
              <td>
                <Link
                  className="text-link"
                  aria-label={"Edit " + item.fullName}
                  href={"/?tab=students&student=" + item.id}
                  prefetch={false}
                >
                  Edit
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Empty>
          {search || programmeId || statusFilter
            ? "No students match these filters."
            : "No students have been enrolled yet."}
        </Empty>
      )}
    </Panel>
  );
}

export function StudentIdentity({
  student,
}: {
  student: {
    fullName: string;
    code: string;
    programme: { name: string };
    birthDate: Date;
    status: keyof typeof statuses;
  };
}) {
  return (
    <div className="identity-strip">
      <strong>{student.fullName}</strong>
      <span>
        {student.code} · {student.programme.name}
      </span>
      <span>
        Born {dateLabel(student.birthDate)} · {statuses[student.status]}
      </span>
    </div>
  );
}
