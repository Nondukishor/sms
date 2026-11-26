import type { AccountRole } from "@/generated/prisma/client";

type RegistryAccess = { role: AccountRole; approvedAt: Date | null };

export function canManageRegistry(account: RegistryAccess | null) {
  return Boolean(
    account?.approvedAt &&
    (account.role === "ADMIN" || account.role === "STAFF"),
  );
}

export function canApproveRegistryAccounts(account: RegistryAccess | null) {
  return Boolean(account?.approvedAt && account.role === "ADMIN");
}
