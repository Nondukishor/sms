import { Students } from "@/components/registry/students";
import { SectionHeading } from "@/components/workspace/heading";
import { staffAccount } from "@/lib/auth/workspace";
import { queryValue } from "@/lib/registry/input";

export default async function StudentsPage({
  searchParams,
}: PageProps<"/students">) {
  await staffAccount();
  const params = await searchParams;
  return (
    <>
      <SectionHeading section="students" staff />
      <Students
        create={false}
        search={queryValue(params.q)?.slice(0, 100).trim() ?? ""}
        programme={queryValue(params.programme)}
        status={queryValue(params.status)}
        query={params}
      />
    </>
  );
}
