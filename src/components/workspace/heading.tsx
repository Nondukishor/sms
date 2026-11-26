import { Suspense, type ReactNode } from "react";
import { PageHeading } from "@/components/registry/ui";
import { Notices } from "./notices";
import { sections, type Section } from "./sections";

/**
 * Page heading with the section's standard title and description, followed
 * by any result message from the previous form submission.
 */
export function SectionHeading({
  section,
  staff,
  title,
  action,
}: {
  section: Section;
  staff: boolean;
  title?: string;
  action?: ReactNode;
}) {
  const { label, staff: staffCopy, student: studentCopy } = sections[section];
  return (
    <>
      <PageHeading
        title={title ?? label}
        description={(staff ? staffCopy : studentCopy) || undefined}
        action={action}
      />
      <Suspense>
        <Notices />
      </Suspense>
    </>
  );
}
