import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CircleAlert,
  GraduationCap,
  Users,
} from "lucide-react";
import { database } from "@/lib/db";
import { feeSummary } from "@/lib/registry/fees";
import { dateLabel, money, statuses } from "@/lib/registry/rules";
import { ActionLink, Badge, Empty, Panel, Table } from "./ui";

export async function Overview() {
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
  const stats = [
    {
      label: "Total students",
      value: total,
      icon: Users,
      tone: "violet",
      href: "/?tab=students",
    },
    {
      label: "Programmes",
      value: programmes,
      icon: GraduationCap,
      tone: "blue",
      href: "/?tab=students",
    },
    {
      label: "Open assessments",
      value: assessments,
      icon: BookOpen,
      tone: "green",
      href: "/?tab=assessments",
    },
    {
      label: "Overdue accounts",
      value: overdue.length,
      icon: CircleAlert,
      tone: "amber",
      href: "#overdue",
    },
  ];
  return (
    <div className="section-stack">
      <section className="overview-banner">
        <div>
          <h2>Registry at a glance</h2>
          <p>
            Manage enrolment, fees, assessments, and results in one workspace.
          </p>
        </div>
        <ActionLink href="/?tab=students&new=1">
          Enrol a student <ArrowRight size={16} />
        </ActionLink>
      </section>
      <section className="stats-grid" aria-label="Registry totals">
        {stats.map(({ label, value, icon: Icon, tone, href }) => (
          <Link key={label} href={href} prefetch={false} className="stat-card">
            <span className={"stat-icon stat-" + tone}>
              <Icon size={19} aria-hidden="true" />
            </span>
            <span>
              <span className="stat-label">{label}</span>
              <strong>{value}</strong>
            </span>
          </Link>
        ))}
      </section>
      <div id="overdue">
        <Panel
          title="Overdue fees"
          action={
            <ActionLink href="/?tab=fees" secondary>
              Open fee register <ArrowRight size={15} />
            </ActionLink>
          }
        >
          {overdue.length ? (
            <Table
              label="Overdue fees"
              columns={["Student", "Due date", "Outstanding", "Status", ""]}
            >
              {overdue.map(({ fee, balance }) => (
                <tr key={fee.studentId}>
                  <td>
                    <strong>{fee.student.fullName}</strong>
                    <small>{fee.student.code}</small>
                  </td>
                  <td>{dateLabel(fee.dueDate)}</td>
                  <td>{money.format(balance.toNumber())}</td>
                  <td>
                    <Badge tone="red">Overdue</Badge>
                  </td>
                  <td>
                    <Link
                      href={"/?tab=fees&student=" + fee.studentId}
                      prefetch={false}
                      className="text-link"
                    >
                      View fee record
                    </Link>
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <Empty>No overdue balances.</Empty>
          )}
        </Panel>
      </div>
      <Panel
        title="Recent enrolments"
        action={
          <ActionLink href="/?tab=students" secondary>
            Student directory <ArrowRight size={15} />
          </ActionLink>
        }
      >
        {students.length ? (
          <Table
            label="Recent enrolments"
            columns={["Student", "Student ID", "Programme", "Status"]}
          >
            {students.map((student) => (
              <tr key={student.id}>
                <td>
                  <Link
                    href={"/?tab=students&student=" + student.id}
                    prefetch={false}
                    className="text-link"
                  >
                    {student.fullName}
                  </Link>
                </td>
                <td className="record-code">{student.code}</td>
                <td>{student.programme.name}</td>
                <td>
                  <Badge
                    tone={student.status === "ENROLLED" ? "green" : "neutral"}
                  >
                    {statuses[student.status]}
                  </Badge>
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <Empty>No students have been enrolled yet.</Empty>
        )}
      </Panel>
    </div>
  );
}
