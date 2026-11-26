import { notFound } from "next/navigation";
import { Results } from "@/components/registry/results";
import { SectionHeading } from "@/components/workspace/heading";
import { staffAccount } from "@/lib/auth/workspace";
import { parseId } from "@/lib/registry/input";

export default async function StudentResultsPage({
  params,
  searchParams,
}: PageProps<"/results/[studentId]">) {
  await staffAccount();
  const id = parseId((await params).studentId);
  if (!id) notFound();
  return (
    <>
      <SectionHeading section="results" staff />
      <Results id={id} query={await searchParams} />
    </>
  );
}
