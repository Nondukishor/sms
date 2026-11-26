import { ArrowRight } from "lucide-react";
import { Overview } from "@/components/registry/overview";
import { StudentIdentity } from "@/components/registry/students";
import { ActionLink, Muted, Panel, PanelBody } from "@/components/registry/ui";
import { SectionHeading } from "@/components/workspace/heading";
import { canManageRegistry } from "@/lib/auth/access";
import { linkedStudent, workspaceAccount } from "@/lib/auth/workspace";

export default async function OverviewPage({ searchParams }: PageProps<"/">) {
  const account = await workspaceAccount();
  if (canManageRegistry(account))
    return (
      <>
        <SectionHeading
          section="overview"
          staff
          action={
            <ActionLink href="/students/new">
              Enrol a student
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </ActionLink>
          }
        />
        <Overview query={await searchParams} />
      </>
    );

  const student = await linkedStudent(account.studentId);
  return (
    <>
      <SectionHeading
        section="overview"
        staff={false}
        title={student?.fullName}
      />
      {student ? (
        <Panel title="Student profile">
          <StudentIdentity student={student} />
        </Panel>
      ) : (
        <Panel title="Access pending">
          <PanelBody>
            <Muted>
              Signed in as {account.email}.{" "}
              {account.role === "STUDENT"
                ? "Ask Registry staff for a sign-up link to your student record."
                : "A Registry Administrator must verify your identity and approve your requested role."}
            </Muted>
          </PanelBody>
        </Panel>
      )}
    </>
  );
}
