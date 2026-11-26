import { redirect } from "next/navigation";
import { Credentials } from "@/components/auth/credentials";
import { currentAccount } from "@/lib/auth/session";

export default async function AuthPage({ searchParams }: PageProps<"/login">) {
  if (await currentAccount()) redirect("/");
  const { error } = await searchParams;
  return (
    <Credentials
      signup={false}
      error={typeof error === "string" ? error.slice(0, 250) : undefined}
    />
  );
}
