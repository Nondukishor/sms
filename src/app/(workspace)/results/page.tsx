import { redirect } from "next/navigation";
import { Results } from "@/components/registry/results";
import { SectionHeading } from "@/components/workspace/heading";
import { canManageRegistry } from "@/lib/auth/access";
import { linkedStudent, workspaceAccount } from "@/lib/auth/workspace";

export default async function ResultsPage({
  searchParams,
}: PageProps<"/results">) {
  const account = await workspaceAccount();
  const staff = canManageRegistry(account);
  const student = staff ? null : await linkedStudent(account.studentId);
  if (!staff && !student) redirect("/");
  const query = await searchParams;
  return (
    <>
      <SectionHeading section="results" staff={staff} />
      {student ? (
        <Results id={student.id} studentView query={query} />
      ) : (
        <Results query={query} />
      )}
    </>
  );
}
