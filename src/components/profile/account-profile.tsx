import { Badge, Field, Input, Panel, Submit } from "@/components/registry/ui";
import { roleLabels } from "@/lib/auth/validation";
import { database } from "@/lib/db";
import { AvatarPicker } from "./avatar-picker";
import type { AccountRole } from "@/generated/prisma/client";

export async function AccountProfile({
  account,
  studentName,
}: {
  account: { id: number; email: string; role: AccountRole };
  studentName?: string;
}) {
  const db = database();
  const [data, hasPicture] = await Promise.all([
    db.account.findUniqueOrThrow({
      where: { id: account.id },
      select: { displayName: true, phone: true },
    }),
    db.account.count({
      where: { id: account.id, profilePicture: { not: null } },
    }),
  ]);

  return (
    <Panel
      title="Personal information"
      action={<Badge tone="blue">{roleLabels[account.role]}</Badge>}
    >
      <form
        action="/api/profile"
        method="post"
        encType="multipart/form-data"
        className="flex flex-col items-start gap-6 border-t p-4 pb-5"
      >
        <AvatarPicker hasPicture={hasPicture > 0} />
        <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Display name">
            <Input
              name="displayName"
              autoComplete="name"
              defaultValue={data.displayName ?? studentName ?? ""}
              maxLength={100}
              required
            />
          </Field>
          <Field label="Phone number">
            <Input
              type="tel"
              name="phone"
              autoComplete="tel"
              defaultValue={data.phone ?? ""}
              maxLength={30}
            />
          </Field>
          <Field label="Sign-in email">
            <Input
              type="email"
              value={account.email}
              readOnly
              className="bg-muted text-muted-foreground"
            />
          </Field>
        </div>
        <Submit>Save profile</Submit>
      </form>
    </Panel>
  );
}
