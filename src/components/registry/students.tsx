import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Link2,
  Pencil,
  Plus,
  Search,
  SearchX,
  UserCheck,
} from "lucide-react";
import { database } from "@/lib/db";
import { pageWindow, type SearchParams } from "@/lib/pagination";
import { createdInvitationLink } from "@/lib/auth/invitation";
import { parseId } from "@/lib/registry/input";
import { dateLabel, day, statuses } from "@/lib/registry/rules";
import {
  ActionLink,
  Badge,
  Empty,
  Field,
  Form,
  Identity,
  Input,
  Muted,
  NativeSelect,
  NativeSelectOption,
  Panel,
  PanelBody,
  Submit,
  Table,
  TableCell,
  TableRow,
  textLink,
} from "./ui";

export const statusTones = {
  ENROLLED: "green",
  DEFERRED: "amber",
  WITHDRAWN: "red",
  COMPLETED: "blue",
} as const;

export async function Students({
  id,
  create,
  search,
  programme,
  status,
  query = {},
}: {
  id?: number;
  create: boolean;
  search: string;
  programme?: string;
  status?: string;
  query?: SearchParams;
}) {
  const db = database();
  const statusFilter =
    status && Object.hasOwn(statuses, status)
      ? (status as keyof typeof statuses)
      : undefined;
  const programmeId = parseId(programme);
  const where = {
    programmeId,
    status: statusFilter,
    OR: search
      ? [
          { fullName: { contains: search, mode: "insensitive" as const } },
          { code: { contains: search, mode: "insensitive" as const } },
        ]
      : undefined,
  };
  const [programmes, student] = await Promise.all([
    db.programme.findMany({ orderBy: { name: "asc" } }),
    id
      ? db.student.findUnique({
          where: { id },
          include: {
            account: { select: { email: true } },
            invitation: { select: { expiresAt: true } },
          },
        })
      : null,
  ]);

  if (id && !student) notFound();
  const createdLink = student && (await createdInvitationLink(student.id));
  const invitationOpen =
    student?.invitation && student.invitation.expiresAt > new Date();

  if (create || student)
    return (
      <Panel
        title={create ? "Enrol a student" : "Edit student"}
        description={
          create
            ? "All fields are required. The student ID is generated on save."
            : student?.code
        }
        action={
          <ActionLink href="/students" secondary>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Back to students
          </ActionLink>
        }
      >
        {programmes.length === 0 ? (
          <Empty>
            Load the demo seed to add programmes before enrolling students.
          </Empty>
        ) : (
          <Form
            action={create ? "enrol" : "edit"}
            className="flex flex-col items-start gap-5 px-4 pb-5"
          >
            {student && !create && (
              <input type="hidden" name="studentId" value={student.id} />
            )}
            <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Full name">
                <Input
                  name="fullName"
                  defaultValue={student?.fullName}
                  maxLength={100}
                  autoComplete="name"
                  required
                />
              </Field>
              <Field label="Email address">
                <Input
                  name="email"
                  type="email"
                  defaultValue={student?.email}
                  maxLength={254}
                  autoComplete="email"
                  required
                />
              </Field>
              <Field label="Date of birth">
                <Input
                  name="birthDate"
                  type="date"
                  defaultValue={student ? day(student.birthDate) : undefined}
                  max={day()}
                  required
                />
              </Field>
              <Field label="Programme">
                <NativeSelect
                  className="w-full"
                  name="programmeId"
                  defaultValue={student?.programmeId ?? ""}
                  required
                >
                  <NativeSelectOption value="" disabled>
                    Choose a programme
                  </NativeSelectOption>
                  {programmes.map((item) => (
                    <NativeSelectOption key={item.id} value={item.id}>
                      {item.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Academic year">
                <Input
                  name="academicYear"
                  placeholder="2026/2027"
                  defaultValue={student?.academicYear}
                  maxLength={9}
                  required
                />
              </Field>
              <Field label="Enrolment status">
                <NativeSelect
                  className="w-full"
                  name="status"
                  defaultValue={student?.status ?? "ENROLLED"}
                >
                  {Object.entries(statuses).map(([key, label]) => (
                    <NativeSelectOption key={key} value={key}>
                      {label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <Submit>{create ? "Enrol student" : "Save changes"}</Submit>
          </Form>
        )}
        {student &&
          !create &&
          (student.account ? (
            <PanelBody className="border-t pt-4">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <UserCheck aria-hidden="true" className="size-4 text-success" />
                Account active · Sign-in email {student.account.email}
              </p>
            </PanelBody>
          ) : (
            <form
              method="post"
              action="/api/auth/invite"
              className="flex flex-col items-start gap-4 border-t p-4"
            >
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Link2 aria-hidden="true" className="size-4" />
                Student account access
              </h3>
              {createdLink ? (
                <Field
                  label="Sign-up link"
                  hint="Shown once. It works once and expires in 7 days."
                  className="w-full"
                >
                  <Input value={createdLink} readOnly className="font-mono" />
                </Field>
              ) : (
                <Muted>
                  {invitationOpen
                    ? `A sign-up link is open until ${dateLabel(student.invitation!.expiresAt)}. Creating a new one cancels it.`
                    : "No account yet."}{" "}
                  Verify the student’s identity, then give them a sign-up link
                  for {student.email}.
                </Muted>
              )}
              <input type="hidden" name="studentId" value={student.id} />
              <Submit variant="outline">
                {createdLink || invitationOpen
                  ? "Replace sign-up link"
                  : "Create sign-up link"}
              </Submit>
            </form>
          ))}
      </Panel>
    );

  const pages = pageWindow(query, await db.student.count({ where }));
  const students = await db.student.findMany({
    where,
    include: { programme: true },
    orderBy: [{ fullName: "asc" }, { id: "asc" }],
    skip: pages.skip,
    take: pages.take,
  });

  return (
    <Panel
      title="Student directory"
      description={pages.total === 1 ? "1 student" : pages.total + " students"}
      action={
        <ActionLink href="/students/new">
          <Plus data-icon="inline-start" aria-hidden="true" />
          Enrol student
        </ActionLink>
      }
    >
      <form
        method="get"
        action="/students"
        role="search"
        className="flex flex-wrap items-center gap-2 px-4 pb-4"
      >
        <div className="relative min-w-56 flex-[2_1_14rem]">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            className="pl-8"
            aria-label="Search students by name or ID"
            name="q"
            placeholder="Search by name or student ID"
            defaultValue={search}
            maxLength={100}
          />
        </div>
        <NativeSelect
          name="programme"
          aria-label="Filter by programme"
          defaultValue={programmeId ?? ""}
          className="flex-[1_1_10rem]"
        >
          <NativeSelectOption value="">All programmes</NativeSelectOption>
          {programmes.map((item) => (
            <NativeSelectOption key={item.id} value={item.id}>
              {item.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          name="status"
          aria-label="Filter by status"
          defaultValue={statusFilter ?? ""}
          className="flex-[1_1_9rem]"
        >
          <NativeSelectOption value="">All statuses</NativeSelectOption>
          {Object.entries(statuses).map(([key, label]) => (
            <NativeSelectOption key={key} value={key}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Submit variant="secondary">Apply filters</Submit>
        {(search || programmeId || statusFilter) && (
          <Link href="/students" prefetch={false} className={textLink}>
            Clear
          </Link>
        )}
      </form>
      {students.length ? (
        <Table
          label="Student directory"
          pagination={pages}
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
            <TableRow key={item.id}>
              <TableCell>
                <Identity primary={item.fullName} secondary={item.email} />
              </TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">
                {item.code}
              </TableCell>
              <TableCell>{item.programme.name}</TableCell>
              <TableCell className="tabular-nums">
                {item.academicYear}
              </TableCell>
              <TableCell>
                <Badge tone={statusTones[item.status]}>
                  {statuses[item.status]}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Link
                  className={textLink}
                  aria-label={"Edit " + item.fullName}
                  href={"/students/" + item.id}
                  prefetch={false}
                >
                  <Pencil aria-hidden="true" />
                  Edit
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </Table>
      ) : (
        <Empty
          icon={search || programmeId || statusFilter ? SearchX : undefined}
        >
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
    <dl className="grid gap-4 border-t p-4 sm:grid-cols-2 lg:grid-cols-4">
      {[
        ["Student ID", student.code],
        ["Programme", student.programme.name],
        ["Date of birth", dateLabel(student.birthDate)],
        [
          "Status",
          <Badge key="status" tone={statusTones[student.status]}>
            {statuses[student.status]}
          </Badge>,
        ],
      ].map(([label, value]) => (
        <div key={label as string} className="flex flex-col gap-1">
          <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
          <dd className="text-sm font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
