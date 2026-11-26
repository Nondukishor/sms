import { Decimal } from "@prisma/client/runtime/client";
import type { EnrolmentStatus } from "@/generated/prisma/client";

export const statuses = {
  ENROLLED: "Enrolled",
  DEFERRED: "Deferred",
  WITHDRAWN: "Withdrawn",
  COMPLETED: "Completed",
} as const satisfies Record<EnrolmentStatus, string>;

export const uploadLimit = 5 * 1024 * 1024;
export const money = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
});
const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const dateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export const dateLabel = (value: Date) => date.format(value);
export const deadlineLabel = (value: Date) => dateTime.format(value) + " UTC";
export const day = (value = new Date()) => value.toISOString().slice(0, 10);
export const studentCode = (year: string, id: number) =>
  "SMS-" + year.slice(0, 4) + "-" + String(id).padStart(4, "0");

export function classification(score: number) {
  if (score >= 70) return "Distinction";
  if (score >= 60) return "Merit";
  if (score >= 40) return "Pass";
  return "Fail";
}

export function submissionState(
  closedAt: Date | null,
  deadline: Date,
  now = new Date(),
) {
  if (closedAt) return "Closed";
  return now >= deadline ? "Late window" : "Open";
}

export function feeSummary(
  fee: {
    amount: Decimal;
    dueDate: Date;
    payments: { amount: Decimal }[];
  },
  today = day(),
) {
  const paid = fee.payments.reduce(
    (sum, payment) => sum.plus(payment.amount),
    new Decimal(0),
  );
  const balance = fee.amount.minus(paid);
  return { paid, balance, overdue: balance.gt(0) && day(fee.dueDate) < today };
}
