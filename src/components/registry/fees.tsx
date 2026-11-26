import Link from "next/link";
import { database } from "@/lib/db";
import { feeSummary } from "@/lib/registry/fees";
import { dateLabel, day, money } from "@/lib/registry/rules";
import { Badge, Empty, Field, Form, Panel, Submit, Table } from "./ui";

export async function Fees({ id }: { id?: number }) {
  const students = await database().student.findMany({
    orderBy: { fullName: "asc" },
    include: {
      programme: true,
      fee: {
        include: {
          payments: { orderBy: [{ paidOn: "desc" }, { id: "desc" }] },
        },
      },
    },
  });
  const selected = students.find((student) => student.id === id);
  const summary = selected?.fee ? feeSummary(selected.fee) : null;

  return (
    <div className="section-stack">
      {selected && (
        <Panel title={selected.fullName + " · fee record"}>
          <div className="record-form">
            <p className="muted">
              {selected.code} · {selected.programme.name}
            </p>
            {selected.fee && summary ? (
              <>
                <dl className="summary-strip">
                  <div>
                    <dt>Assigned fee</dt>
                    <dd>{money.format(selected.fee.amount.toNumber())}</dd>
                  </div>
                  <div>
                    <dt>Total paid</dt>
                    <dd>{money.format(summary.paid.toNumber())}</dd>
                  </div>
                  <div>
                    <dt>Outstanding</dt>
                    <dd>{money.format(summary.balance.toNumber())}</dd>
                  </div>
                  <div>
                    <dt>Due date</dt>
                    <dd>{dateLabel(selected.fee.dueDate)}</dd>
                  </div>
                </dl>
                {summary.balance.gt(0) && (
                  <Form action="pay" className="payment-form">
                    <input type="hidden" name="studentId" value={selected.id} />
                    <Field label="Amount (BDT)">
                      <input
                        name="amount"
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={summary.balance.toString()}
                        required
                      />
                    </Field>
                    <Field label="Payment date">
                      <input
                        name="paidOn"
                        type="date"
                        defaultValue={day()}
                        max={day()}
                        required
                      />
                    </Field>
                    <Field label="Reference">
                      <input name="reference" maxLength={80} required />
                    </Field>
                    <Submit>Record payment</Submit>
                  </Form>
                )}
              </>
            ) : (
              <Form action="assign" className="record-picker">
                <input type="hidden" name="studentId" value={selected.id} />
                <Field label="Programme fee">
                  <input
                    readOnly
                    value={money.format(
                      selected.programme.feeAmount.toNumber(),
                    )}
                  />
                </Field>
                <Field label="Due date">
                  <input name="dueDate" type="date" required />
                </Field>
                <Submit>Assign fee</Submit>
              </Form>
            )}
          </div>
          {selected.fee?.payments.length ? (
            <Table
              label="Payment history"
              columns={["Payment date", "Reference", "Amount"]}
            >
              {selected.fee.payments.map((item) => (
                <tr key={item.id}>
                  <td>{dateLabel(item.paidOn)}</td>
                  <td>{item.reference}</td>
                  <td>{money.format(item.amount.toNumber())}</td>
                </tr>
              ))}
            </Table>
          ) : (
            selected.fee && <Empty>No payments recorded.</Empty>
          )}
        </Panel>
      )}
      <Panel title="Fee register">
        {students.length ? (
          <Table
            label="Fee register"
            columns={[
              "Student",
              "Assigned fee",
              "Outstanding",
              "Due date",
              "Status",
              "",
            ]}
          >
            {students.map((student) => {
              const fee = student.fee;
              const balance = fee ? feeSummary(fee) : null;
              return (
                <tr key={student.id}>
                  <td>
                    <strong>{student.fullName}</strong>
                    <small>{student.code}</small>
                  </td>
                  <td>{fee ? money.format(fee.amount.toNumber()) : "—"}</td>
                  <td>
                    {balance ? money.format(balance.balance.toNumber()) : "—"}
                  </td>
                  <td>{fee ? dateLabel(fee.dueDate) : "—"}</td>
                  <td>
                    <Badge
                      tone={
                        balance?.overdue
                          ? "red"
                          : balance?.balance.isZero()
                            ? "green"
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
                  </td>
                  <td>
                    <Link
                      className="text-link"
                      aria-label={"Manage fees for " + student.fullName}
                      href={"/?tab=fees&student=" + student.id}
                      prefetch={false}
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              );
            })}
          </Table>
        ) : (
          <Empty>Enrol a student to assign programme fees.</Empty>
        )}
      </Panel>
    </div>
  );
}
