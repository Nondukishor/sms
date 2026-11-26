import { AccountProfile } from "@/components/profile/account-profile";
import { SectionHeading } from "@/components/workspace/heading";
import { canManageRegistry } from "@/lib/auth/access";
import { linkedStudent, workspaceAccount } from "@/lib/auth/workspace";

export default async function ProfilePage() {
  const account = await workspaceAccount();
  const student = await linkedStudent(account.studentId);
  return (
    <>
      <SectionHeading section="profile" staff={canManageRegistry(account)} />
      <AccountProfile account={account} studentName={student?.fullName} />
    </>
  );
}
