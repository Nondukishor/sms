import { notFound } from "next/navigation";
import { Fees } from "@/components/registry/fees";
import { SectionHeading } from "@/components/workspace/heading";
import { staffAccount } from "@/lib/auth/workspace";
import { parseId } from "@/lib/registry/input";

export default async function StudentFeesPage({
  params,
  searchParams,
}: PageProps<"/fees/[studentId]">) {
  await staffAccount();
  const id = parseId((await params).studentId);
  if (!id) notFound();
  return (
    <>
      <SectionHeading section="fees" staff />
      <Fees id={id} query={await searchParams} />
    </>
  );
}
