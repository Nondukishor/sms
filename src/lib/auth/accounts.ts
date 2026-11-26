import type { AccountRole } from "@/generated/prisma/client";
import { database } from "@/lib/db";
import { requireInput } from "@/lib/registry/input";
import { randomBytes } from "node:crypto";
import { hashPassword, verifyPassword } from "./password.mjs";
import { tokenHash } from "./session";

export async function authenticate(email: string, password: string) {
  const account = await database().account.findUnique({
    where: { email },
    select: { id: true, passwordHash: true },
  });
  requireInput(
    (await verifyPassword(password, account?.passwordHash)) && account,
    "Email or password is incorrect.",
    401,
  );
  return account.id;
}

export async function registerAccount(
  email: string,
  password: string,
  role: AccountRole,
) {
  const account = await database().account.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      role,
    },
    select: { id: true },
  });
  return account.id;
}

export const invitationLifetime = 7 * 24 * 60 * 60 * 1000;

/** Staff hand the returned token to a student whose identity they have verified. */
export async function createStudentInvitation(studentId: number) {
  const token = randomBytes(32).toString("hex");
  const db = database();
  const student = await db.student.findUnique({
    where: { id: studentId },
    select: { account: { select: { id: true } } },
  });
  requireInput(student, "Student record not found.", 404);
  requireInput(!student.account, "This student already has an account.", 409);
  const invitation = {
    tokenHash: tokenHash(token),
    expiresAt: new Date(Date.now() + invitationLifetime),
  };
  await db.studentInvitation.upsert({
    where: { studentId },
    create: { studentId, ...invitation },
    update: invitation,
  });
  return token;
}

/** Redeems a single-use invitation and creates the student's linked account. */
export async function registerStudent(
  token: string,
  email: string,
  password: string,
) {
  const passwordHash = await hashPassword(password);
  return database().$transaction(async (tx) => {
    const invitation = await tx.studentInvitation.findFirst({
      where: { tokenHash: tokenHash(token), expiresAt: { gt: new Date() } },
      select: { studentId: true, student: { select: { email: true } } },
    });
    requireInput(
      invitation,
      "This sign-up link is invalid or has expired. Ask Registry staff for a new one.",
      400,
    );
    requireInput(
      invitation.student.email === email,
      "Use the email address on your student record.",
    );
    // Deleting by key fails if a concurrent signup already redeemed it.
    await tx.studentInvitation.delete({
      where: { studentId: invitation.studentId },
    });
    // An unlinked student signup with this email predates invitations, or was
    // registered by someone else; the invitation holder was verified by staff.
    await tx.account.deleteMany({
      where: { email, role: "STUDENT", studentId: null },
    });
    const account = await tx.account.create({
      data: {
        email,
        passwordHash,
        role: "STUDENT",
        studentId: invitation.studentId,
      },
      select: { id: true },
    });
    return account.id;
  });
}

export async function approveRegistryAccount(accountId: number) {
  const { count } = await database().account.updateMany({
    where: {
      id: accountId,
      role: { in: ["STAFF", "ADMIN"] },
      approvedAt: null,
    },
    data: { approvedAt: new Date() },
  });
  requireInput(count, "No pending Registry account was found.", 409);
}
