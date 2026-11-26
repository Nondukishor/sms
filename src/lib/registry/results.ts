import { database } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { field, idField, requireInput } from "./input";

export async function saveGrade(studentId: number, form: FormData) {
  const assessmentId = idField(form, "assessmentId");
  const raw = field(form, "score", "Grade", 6);
  requireInput(
    /^\d{1,3}(?:\.\d{1,2})?$/.test(raw) && Number(raw) <= 100,
    "Enter a grade from 0 to 100 with up to two decimal places.",
  );
  const score = new Prisma.Decimal(raw);
  await database().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Student" WHERE id = ${studentId} FOR UPDATE`;
    const student = await tx.student.findUnique({
      where: { id: studentId },
      select: { publishedAt: true },
    });
    requireInput(student, "Student record not found.", 404);
    requireInput(
      !student.publishedAt,
      "Withhold the marksheet before editing grades.",
      409,
    );
    const key = { studentId, assessmentId };
    await tx.grade.upsert({
      where: { studentId_assessmentId: key },
      create: { ...key, score },
      update: { score },
    });
  });
}

export async function setPublication(studentId: number, publish: boolean) {
  await database().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Student" WHERE id = ${studentId} FOR UPDATE`;
    if (publish) {
      requireInput(
        await tx.grade.count({ where: { studentId } }),
        "Add at least one grade before publishing.",
        409,
      );
    }
    await tx.student.update({
      where: { id: studentId },
      data: { publishedAt: publish ? new Date() : null },
    });
  });
}
