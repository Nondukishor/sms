import { Students } from "@/components/registry/students";
import { SectionHeading } from "@/components/workspace/heading";
import { staffAccount } from "@/lib/auth/workspace";

export default async function EnrolStudentPage() {
  await staffAccount();
  return (
    <>
      <SectionHeading section="students" staff />
      <Students create search="" />
    </>
  );
}
