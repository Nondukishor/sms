import { cookies } from "next/headers";

/** Carries a just-created sign-up link to the staff member's next page view. */
export const invitationCookie = "registry-invitation";

export async function createdInvitationLink(studentId: number) {
  const value = (await cookies()).get(invitationCookie)?.value;
  if (!value) return undefined;
  const [id, link] = value.split(" ");
  return Number(id) === studentId ? link : undefined;
}
