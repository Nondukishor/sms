import { redirect } from "next/navigation";
import { Assessments } from "@/components/registry/assessments";
import { SectionHeading } from "@/components/workspace/heading";
import { canManageRegistry } from "@/lib/auth/access";
import { linkedStudent, workspaceAccount } from "@/lib/auth/workspace";

export default async function AssessmentsPage({
  searchParams,
}: PageProps<"/assessments">) {
  const account = await workspaceAccount();
  const staff = canManageRegistry(account);
  const student = staff ? null : await linkedStudent(account.studentId);
  if (!staff && !student) redirect("/");
  return (
    <>
      <SectionHeading section="assessments" staff={staff} />
      <Assessments
        studentId={student?.id}
        create={false}
        query={await searchParams}
      />
    </>
  );
}
