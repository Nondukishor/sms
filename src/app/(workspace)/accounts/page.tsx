import { AccountApprovals } from "@/components/auth/account-approvals";
import { SectionHeading } from "@/components/workspace/heading";
import { adminAccount } from "@/lib/auth/workspace";

export default async function AccountsPage({
  searchParams,
}: PageProps<"/accounts">) {
  await adminAccount();
  return (
    <>
      <SectionHeading section="accounts" staff />
      <AccountApprovals query={await searchParams} />
    </>
  );
}
