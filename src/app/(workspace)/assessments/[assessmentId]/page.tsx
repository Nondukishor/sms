import { notFound } from "next/navigation";
import { Assessments } from "@/components/registry/assessments";
import { SectionHeading } from "@/components/workspace/heading";
import { staffAccount } from "@/lib/auth/workspace";
import { parseId } from "@/lib/registry/input";

export default async function AssessmentPage({
  params,
  searchParams,
}: PageProps<"/assessments/[assessmentId]">) {
  await staffAccount();
  const id = parseId((await params).assessmentId);
  if (!id) notFound();
  return (
    <>
      <SectionHeading section="assessments" staff />
      <Assessments
        assessmentId={id}
        create={false}
        query={await searchParams}
      />
    </>
  );
}
