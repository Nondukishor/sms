import { cache } from "react";
import { redirect } from "next/navigation";
import {
  canApproveRegistryAccounts,
  canManageRegistry,
} from "@/lib/auth/access";
import { currentAccount } from "@/lib/auth/session";
import { database } from "@/lib/db";

/** Signed-in account for workspace routes; sends visitors to sign in. */
export const workspaceAccount = cache(async () => {
  const account = await currentAccount();
  if (!account) redirect("/login");
  return account;
});

/** Staff or Registry Administrator; other accounts return to the overview. */
export async function staffAccount() {
  const account = await workspaceAccount();
  if (!canManageRegistry(account)) redirect("/");
  return account;
}

export async function adminAccount() {
  const account = await workspaceAccount();
  if (!canApproveRegistryAccounts(account)) redirect("/");
  return account;
}

/** The student record linked to a student account, if any. */
export const linkedStudent = cache(async (studentId: number | null) =>
  studentId
    ? database().student.findUnique({
        where: { id: studentId },
        select: {
          id: true,
          code: true,
          fullName: true,
          programme: { select: { name: true } },
          birthDate: true,
          status: true,
        },
      })
    : null,
);
