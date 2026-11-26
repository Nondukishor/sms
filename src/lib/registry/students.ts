import { database } from "@/lib/db";
import { day, statuses, studentCode } from "./rules";
import { dateField, field, idField, requireInput } from "./input";

export async function saveStudent(form: FormData, id?: number) {
  const fullName = field(form, "fullName", "Full name", 100);
  const email = field(form, "email", "Email", 254).toLowerCase();
  const birthDate = dateField(form, "birthDate", "Date of birth");
  const academicYear = field(form, "academicYear", "Academic year", 9);
  const status = field(form, "status", "Status", 12);
  const programmeId = idField(form, "programmeId");
  requireInput(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    "Enter a valid email address.",
  );
  requireInput(
    day(birthDate) <= day(),
    "Date of birth cannot be in the future.",
  );
  requireInput(
    /^\d{4}(?:\/\d{4})?$/.test(academicYear) &&
      Number(academicYear.slice(0, 4)) >= 1900 &&
      (academicYear.length === 4 ||
        Number(academicYear.slice(5)) === Number(academicYear.slice(0, 4)) + 1),
    "Enter an academic year like 2026 or 2026/2027.",
  );
  requireInput(
    Object.hasOwn(statuses, status),
    "Choose a valid enrolment status.",
  );
  const data = {
    fullName,
    email,
    birthDate,
    academicYear,
    status: status as keyof typeof statuses,
    programmeId,
  };
  const db = database();
  requireInput(
    await db.programme.findUnique({
      where: { id: programmeId },
      select: { id: true },
    }),
    "Choose a valid programme.",
  );
  if (id !== undefined) return db.student.update({ where: { id }, data });
  const [next] = await db.$queryRaw<
    { id: number }[]
  >`SELECT nextval('"Student_id_seq"')::int AS id`;
  return db.student.create({
    data: { ...data, id: next.id, code: studentCode(academicYear, next.id) },
  });
}
