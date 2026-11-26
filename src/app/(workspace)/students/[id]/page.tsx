import { notFound } from "next/navigation";
import { Students } from "@/components/registry/students";
import { SectionHeading } from "@/components/workspace/heading";
import { staffAccount } from "@/lib/auth/workspace";
import { parseId } from "@/lib/registry/input";

export default async function StudentPage({
  params,
}: PageProps<"/students/[id]">) {
  await staffAccount();
  const id = parseId((await params).id);
  if (!id) notFound();
  return (
    <>
      <SectionHeading section="students" staff />
      <Students id={id} create={false} search="" />
    </>
  );
}
