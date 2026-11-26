import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CircleAlert,
  CircleCheck,
  GraduationCap,
  Users,
} from "lucide-react";
import { database } from "@/lib/db";
import { pageSlice, pageWindow, type SearchParams } from "@/lib/pagination";
import { feeSummary, dateLabel, money, statuses } from "@/lib/registry/rules";
import { cn } from "@/lib/utils";
import { statusTones } from "./students";
import {
  ActionLink,
  Badge,
  Empty,
  Identity,
  Panel,
  Table,
  TableCell,
  TableRow,
  textLink,
} from "./ui";

const toneStyles = {
  brand: "bg-primary text-primary-foreground",
  blue: "bg-info text-info-foreground",
  green: "bg-success text-success-foreground",
  amber: "bg-warning text-warning-foreground",
  red: "bg-destructive text-destructive-foreground",
} as const;

export async function Overview({ query = {} }: { query?: SearchParams }) {
  const db = database();
  const [total, programmes, assessments, fees, students] = await Promise.all([
    db.student.count(),
    db.programme.count(),
    db.assessment.count({ where: { closedAt: null } }),
    db.fee.findMany({
      include: {
        student: { select: { id: true, fullName: true, code: true } },
        payments: { select: { amount: true } },
      },
      orderBy: { dueDate: "asc" },
    }),
    db.student.findMany({
      orderBy: { id: "desc" },
      take: 5,
      include: { programme: true },
    }),
  ]);
  const overdue = fees.flatMap((fee) => {
    const summary = feeSummary(fee);
    return summary.overdue ? [{ fee, balance: summary.balance }] : [];
  });
  // Overdue is derived from payments, so the full list is loaded for the count.
  const overduePages = pageWindow(query, overdue.length);
  const stats = [
    {
      label: "Total students",
      value: total,
      icon: Users,
      tone: "brand" as const,
      href: "/students",
    },
    {
      label: "Programmes",
      value: programmes,
      icon: GraduationCap,
      tone: "blue" as const,
      href: "/students",
    },
    {
      label: "Open assessments",
      value: assessments,
      icon: BookOpen,
      tone: "green" as const,
      href: "/assessments",
    },
    {
      label: "Overdue accounts",
      value: overdue.length,
      icon: CircleAlert,
      tone: overdue.length ? ("red" as const) : ("green" as const),
      href: "#overdue",
    },
  ];
  return (
    <>
      <section
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        aria-label="Registry totals"
      >
        {stats.map(({ label, value, icon: Icon, tone, href }) => (
          <Link
            key={label}
            href={href}
            prefetch={false}
            className="group flex flex-col items-start gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-elevation-1 outline-none transition-[box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:shadow-elevation-4 active:translate-y-0 active:shadow-elevation-1 focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex-row sm:items-center"
          >
            <span
              className={cn(
                "grid size-11 shrink-0 place-items-center rounded-xl [&_svg]:size-5",
                toneStyles[tone],
              )}
            >
              <Icon aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-xs font-medium text-muted-foreground">
                {label}
              </span>
              <span className="text-3xl font-medium tracking-tight tabular-nums">
                {value}
              </span>
            </span>
            <ArrowRight
              aria-hidden="true"
              className="ml-auto hidden size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100 sm:block"
            />
          </Link>
        ))}
      </section>
      <Panel
        id="overdue"
        title="Overdue fees"
        description="Balances past their due date."
        action={
          <ActionLink href="/fees" secondary>
            Open fee register
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </ActionLink>
        }
      >
        {overdue.length ? (
          <Table
            label="Overdue fees"
            pagination={overduePages}
            columns={[
              "Student",
              "Due date",
              { label: "Outstanding", numeric: true },
              "Status",
              "",
            ]}
          >
            {pageSlice(overdue, overduePages).map(({ fee, balance }) => (
              <TableRow key={fee.studentId}>
                <TableCell>
                  <Identity
                    primary={fee.student.fullName}
                    secondary={fee.student.code}
                  />
                </TableCell>
                <TableCell>{dateLabel(fee.dueDate)}</TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {money.format(balance.toNumber())}
                </TableCell>
                <TableCell>
                  <Badge tone="red">Overdue</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Link
                    href={"/fees/" + fee.studentId}
                    prefetch={false}
                    className={textLink}
                  >
                    View fee record
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </Table>
        ) : (
          <Empty icon={CircleCheck}>
            No overdue balances. Every account is up to date.
          </Empty>
        )}
      </Panel>
      <Panel
        title="Recent enrolments"
        action={
          <ActionLink href="/students" secondary>
            Student directory
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </ActionLink>
        }
      >
        {students.length ? (
          <Table
            label="Recent enrolments"
            columns={["Student", "Student ID", "Programme", "Status"]}
          >
            {students.map((student) => (
              <TableRow key={student.id}>
                <TableCell>
                  <Link
                    href={"/students/" + student.id}
                    prefetch={false}
                    className={textLink}
                  >
                    {student.fullName}
                  </Link>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {student.code}
                </TableCell>
                <TableCell>{student.programme.name}</TableCell>
                <TableCell>
                  <Badge tone={statusTones[student.status]}>
                    {statuses[student.status]}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </Table>
        ) : (
          <Empty>No students have been enrolled yet.</Empty>
        )}
      </Panel>
    </>
  );
}
