import { database } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { dateField, field, requireInput } from "./input";
import { day } from "./rules";

export function feeSummary(
  fee: {
    amount: Prisma.Decimal;
    dueDate: Date;
    payments: { amount: Prisma.Decimal }[];
  },
  today = day(),
) {
  const paid = fee.payments.reduce(
    (sum, payment) => sum.plus(payment.amount),
    new Prisma.Decimal(0),
  );
  const balance = fee.amount.minus(paid);
  return { paid, balance, overdue: balance.gt(0) && day(fee.dueDate) < today };
}

export async function assignFee(studentId: number, form: FormData) {
  const dueDate = dateField(form, "dueDate", "Due date");
  const db = database();
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Student" WHERE id = ${studentId} FOR UPDATE`;
    const student = await tx.student.findUnique({
      where: { id: studentId },
      include: { programme: true, fee: true },
    });
    requireInput(student, "Student record not found.", 404);
    requireInput(
      !student.fee,
      "This student already has an assigned fee.",
      409,
    );
    requireInput(
      student.programme.feeAmount.gt(0),
      "This programme has no fee configured.",
    );
    await tx.fee.create({
      data: { studentId, amount: student.programme.feeAmount, dueDate },
    });
  });
}

export async function recordPayment(studentId: number, form: FormData) {
  const rawAmount = field(form, "amount", "Amount", 11);
  requireInput(
    /^\d{1,8}(?:\.\d{1,2})?$/.test(rawAmount),
    "Enter an amount with up to two decimal places.",
  );
  const amount = new Prisma.Decimal(rawAmount);
  const paidOn = dateField(form, "paidOn", "Payment date");
  const reference = field(form, "reference", "Reference", 80);
  requireInput(amount.gt(0), "Payment must be greater than zero.");
  requireInput(day(paidOn) <= day(), "Payment date cannot be in the future.");
  const db = database();
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "studentId" FROM "Fee" WHERE "studentId" = ${studentId} FOR UPDATE`;
    const fee = await tx.fee.findUnique({
      where: { studentId },
      include: { payments: { select: { amount: true } } },
    });
    requireInput(fee, "Assign a fee before recording a payment.", 409);
    requireInput(
      amount.lte(feeSummary(fee).balance),
      "Payment exceeds the outstanding balance.",
      409,
    );
    await tx.payment.create({ data: { studentId, amount, paidOn, reference } });
  });
}
