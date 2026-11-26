import { Fees } from "@/components/registry/fees";
import { SectionHeading } from "@/components/workspace/heading";
import { staffAccount } from "@/lib/auth/workspace";

export default async function FeesPage({ searchParams }: PageProps<"/fees">) {
  await staffAccount();
  return (
    <>
      <SectionHeading section="fees" staff />
      <Fees query={await searchParams} />
    </>
  );
}
