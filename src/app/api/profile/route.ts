import { currentAccount } from "@/lib/auth/session";
import { database } from "@/lib/db";
import { readForm, sameOrigin } from "@/lib/forms";
import {
  prepareProfilePicture,
  profileFields,
  profilePictureLimit,
} from "@/lib/profile.mjs";
import { InputError } from "@/lib/registry/input";

const profile = "/profile";
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  const account = await currentAccount();
  if (!account) return new Response(null, { status: 401, headers });
  const data = await database().account.findUnique({
    where: { id: account.id },
    select: { profilePicture: true },
  });
  if (!data?.profilePicture)
    return new Response(null, { status: 404, headers });
  return new Response(data.profilePicture, {
    headers: {
      ...headers,
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403, headers });
  const account = await currentAccount();
  if (!account)
    return new Response(null, {
      status: 303,
      headers: { ...headers, Location: "/login" },
    });
  let notice: string;
  try {
    const form = await readForm(request, profilePictureLimit + 65536);
    const fields = profileFields.safeParse({
      displayName: form.get("displayName"),
      phone: form.get("phone") ?? "",
    });
    if (!fields.success) throw new InputError(fields.error.issues[0].message);
    const picture = form.get("picture");
    let profilePicture: Uint8Array<ArrayBuffer> | undefined;
    if (picture !== null && !(picture instanceof File))
      throw new InputError("Choose an image file.");
    if (picture?.name || picture?.size) {
      try {
        profilePicture = new Uint8Array(await prepareProfilePicture(picture));
      } catch (error) {
        if (error instanceof Error) throw new InputError(error.message);
        throw error;
      }
    }
    await database().account.update({
      where: { id: account.id },
      data: {
        displayName: fields.data.displayName,
        phone: fields.data.phone || null,
        profilePicture,
      },
    });
    notice = "?message=" + encodeURIComponent("Profile saved.");
  } catch (error) {
    if (!(error instanceof InputError))
      console.error("Could not save profile", error);
    notice =
      "?error=" +
      encodeURIComponent(
        error instanceof InputError
          ? error.message
          : "Could not save your profile. Try again.",
      );
  }
  return new Response(null, {
    status: 303,
    headers: { ...headers, Location: profile + notice },
  });
}
