import Link from "next/link";
import { notFound } from "next/navigation";
import { Receipt, Wallet } from "lucide-react";
import { database } from "@/lib/db";
import { pageSlice, pageWindow, type SearchParams } from "@/lib/pagination";
import { feeSummary, dateLabel, day, money } from "@/lib/registry/rules";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  Badge,
  Empty,
  Field,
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

const include = {
  programme: true,
  fee: {
    include: {
      payments: {
        orderBy: [{ paidOn: "desc" as const }, { id: "desc" as const }],
      },
    },
  },
};

export async function Fees({
  id,
  query = {},
}: {
  id?: number;
  query?: SearchParams;
}) {
  const db = database();
  const [total, selected] = await Promise.all([
    db.student.count(),
    id ? db.student.findUnique({ where: { id }, include }) : null,
  ]);
  if (id && !selected) notFound();
  const pages = pageWindow(query, total);
  const students = await db.student.findMany({
    orderBy: [{ fullName: "asc" }, { id: "asc" }],
    include,
    skip: pages.skip,
    take: pages.take,
  });
  const payments = selected?.fee?.payments ?? [];
  const paymentPages = pageWindow(query, payments.length, "payments");
  const summary = selected?.fee ? feeSummary(selected.fee) : null;
  const paidPercent =
    selected?.fee && summary && selected.fee.amount.gt(0)
      ? Math.min(
          100,
          Math.round(summary.paid.div(selected.fee.amount).toNumber() * 100),
        )
      : 0;

  return (
    <>
      {selected && (
        <Panel
          title={selected.fullName + " · fee record"}
          description={selected.code + " · " + selected.programme.name}
        >
          <div className="flex flex-col gap-5 px-4 pb-5">
            {selected.fee && summary ? (
              <>
                <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {[
                    [
                      "Assigned fee",
                      money.format(selected.fee.amount.toNumber()),
                    ],
                    ["Total paid", money.format(summary.paid.toNumber())],
                    [
                      "Outstanding",
                      money.format(summary.balance.toNumber()),
                      summary.overdue
                        ? "text-destructive"
                        : summary.balance.isZero()
                          ? "text-success"
                          : undefined,
                    ],
                    ["Due date", dateLabel(selected.fee.dueDate)],
                  ].map(([label, value, tone]) => (
                    <div
                      key={label}
                      className="flex flex-col gap-1 rounded-lg bg-muted/70 p-3"
                    >
                      <dt className="text-xs font-medium text-muted-foreground">
                        {label}
                      </dt>
                      <dd className={cn("font-semibold tabular-nums", tone)}>
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <Progress value={paidPercent}>
                  <ProgressLabel>Paid</ProgressLabel>
                  <ProgressValue />
                </Progress>
                {summary.balance.gt(0) && (
                  <Form
                    action="pay"
                    className="flex flex-col gap-4 rounded-lg border p-4"
                  >
                    <h3 className="text-sm font-semibold">Record a payment</h3>
                    <input type="hidden" name="studentId" value={selected.id} />
                    <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1.5fr_auto]">
                      <Field label="Amount (BDT)">
                        <Input
                          name="amount"
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          min="0.01"
                          max={summary.balance.toString()}
                          placeholder={summary.balance.toFixed(2)}
                          required
                        />
                      </Field>
                      <Field label="Payment date">
                        <Input
                          name="paidOn"
                          type="date"
                          defaultValue={day()}
                          max={day()}
                          required
                        />
                      </Field>
                      <Field label="Reference">
                        <Input
                          name="reference"
                          maxLength={80}
                          placeholder="Receipt or transaction ID"
                          required
                        />
                      </Field>
                      <Submit>Record payment</Submit>
                    </div>
                  </Form>
                )}
              </>
            ) : (
              <Form
                action="assign"
                className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
              >
                <input type="hidden" name="studentId" value={selected.id} />
                <Field label="Programme fee">
                  <Input
                    readOnly
                    value={money.format(
                      selected.programme.feeAmount.toNumber(),
                    )}
                  />
                </Field>
                <Field label="Due date">
                  <Input name="dueDate" type="date" required />
                </Field>
                <Submit>Assign fee</Submit>
              </Form>
            )}
          </div>
          {selected.fee?.payments.length ? (
            <Table
              label="Payment history"
              pagination={paymentPages}
              columns={[
                "Payment date",
                "Reference",
                { label: "Amount", numeric: true },
              ]}
            >
              {pageSlice(payments, paymentPages).map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{dateLabel(item.paidOn)}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {item.reference}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {money.format(item.amount.toNumber())}
                  </TableCell>
                </TableRow>
              ))}
            </Table>
          ) : (
            selected.fee && <Empty icon={Receipt}>No payments recorded.</Empty>
          )}
        </Panel>
      )}
      <Panel title="Fee register">
        {students.length ? (
          <Table
            label="Fee register"
            pagination={pages}
            columns={[
              "Student",
              { label: "Assigned fee", numeric: true },
              { label: "Outstanding", numeric: true },
              "Due date",
              "Status",
              "",
            ]}
          >
            {students.map((student) => {
              const fee = student.fee;
              const balance = fee ? feeSummary(fee) : null;
              return (
                <TableRow
                  key={student.id}
                  aria-current={student.id === id ? "true" : undefined}
                  className="aria-[current]:bg-accent/60"
                >
                  <TableCell>
                    <Identity
                      primary={student.fullName}
                      secondary={student.code}
                    />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {fee ? money.format(fee.amount.toNumber()) : "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {balance ? money.format(balance.balance.toNumber()) : "—"}
                  </TableCell>
                  <TableCell>{fee ? dateLabel(fee.dueDate) : "—"}</TableCell>
                  <TableCell>
                    <Badge
                      tone={
                        balance?.overdue
                          ? "red"
                          : balance?.balance.isZero()
                            ? "green"
                            : balance
                              ? "amber"
                              : "neutral"
                      }
                    >
                      {balance?.overdue
                        ? "Overdue"
                        : balance?.balance.isZero()
                          ? "Paid"
                          : balance
                            ? "Due"
                            : "Unassigned"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      className={textLink}
                      aria-label={"Manage fees for " + student.fullName}
                      href={"/fees/" + student.id}
                      prefetch={false}
                    >
                      <Wallet aria-hidden="true" />
                      Manage
                    </Link>
                  </TableCell>
                </TableRow>
              );
            })}
          </Table>
        ) : (
          <Empty>Enrol a student to assign programme fees.</Empty>
        )}
      </Panel>
    </>
  );
}
