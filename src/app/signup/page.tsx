import { redirect } from "next/navigation";
import { Credentials } from "@/components/auth/credentials";
import { currentAccount } from "@/lib/auth/session";
import { invitationSchema } from "@/lib/auth/validation.mjs";

export default async function AuthPage({ searchParams }: PageProps<"/signup">) {
  if (await currentAccount()) redirect("/");
  const { error, invite } = await searchParams;
  return (
    <Credentials
      signup={true}
      invite={
        typeof invite === "string" && invitationSchema.safeParse(invite).success
          ? invite
          : undefined
      }
      error={typeof error === "string" ? error.slice(0, 250) : undefined}
    />
  );
}
