import { Assessments } from "@/components/registry/assessments";
import { SectionHeading } from "@/components/workspace/heading";
import { staffAccount } from "@/lib/auth/workspace";

export default async function NewAssessmentPage({
  searchParams,
}: PageProps<"/assessments/new">) {
  await staffAccount();
  return (
    <>
      <SectionHeading section="assessments" staff />
      <Assessments create query={await searchParams} />
    </>
  );
}
