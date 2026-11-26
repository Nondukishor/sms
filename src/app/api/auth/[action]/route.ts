import {
  canApproveRegistryAccounts,
  canManageRegistry,
} from "@/lib/auth/access";
import { Prisma } from "@/generated/prisma/client";
import {
  authenticate,
  approveRegistryAccount,
  createStudentInvitation,
  invitationLifetime,
  registerAccount,
  registerStudent,
} from "@/lib/auth/accounts";
import { invitationCookie } from "@/lib/auth/invitation";
import { loginSchema, signupSchema } from "@/lib/auth/validation.mjs";
import {
  createSession,
  currentAccount,
  destroySession,
} from "@/lib/auth/session";
import { allowAttempt } from "@/lib/auth/throttle";
import { readForm, sameOrigin } from "@/lib/forms";
import { idField, InputError, requireInput } from "@/lib/registry/input";

const noStore = { "Cache-Control": "no-store" };

function redirect(location: string, cookie?: string) {
  const headers = new Headers({ ...noStore, Location: location });
  if (cookie) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/auth/[action]">,
) {
  const { action } = await context.params;
  if (
    !["login", "signup", "logout", "invite", "approve-registry"].includes(
      action,
    )
  )
    return new Response(null, { status: 404 });
  if (!sameOrigin(request)) return new Response(null, { status: 403 });

  const approvingRegistry = action === "approve-registry";
  const approving = action === "invite" || approvingRegistry;
  let destination = approvingRegistry ? "/accounts" : "/students";
  const json = request.headers.get("accept")?.includes("application/json");
  let invitePage = "/signup?";
  try {
    if (action === "logout") {
      await destroySession();
      return redirect("/login");
    }
    if (approving) {
      const account = await currentAccount();
      requireInput(
        approvingRegistry
          ? canApproveRegistryAccounts(account)
          : canManageRegistry(account),
        approvingRegistry
          ? "Registry Administrator access is required."
          : "Registry access is required.",
        403,
      );
      const form = await readForm(request, 2048);
      if (approvingRegistry) {
        await approveRegistryAccount(idField(form, "accountId"));
        return json
          ? Response.json({ ok: true }, { headers: noStore })
          : redirect(
              destination +
                "?message=" +
                encodeURIComponent("Registry account approved."),
            );
      }
      const studentId = idField(form, "studentId");
      destination += "/" + studentId;
      const token = await createStudentInvitation(studentId);
      // sameOrigin has checked Origin against Host; request.url can carry the
      // container's internal port.
      const link = new URL(
        "/signup?invite=" + token,
        request.headers.get("origin")!,
      ).href;
      if (json)
        return Response.json(
          { link, expiresAt: Date.now() + invitationLifetime },
          { headers: noStore },
        );
      // Show the link once on the student page without putting it in the URL.
      const cookie = [
        `${invitationCookie}=${encodeURIComponent(studentId + " " + link)}`,
        "Path=/",
        "Max-Age=300",
        "HttpOnly",
        "SameSite=Strict",
        ...(link.startsWith("https:") ? ["Secure"] : []),
      ].join("; ");
      return redirect(
        destination +
          "?message=" +
          encodeURIComponent(
            "Sign-up link created. Give it only to the verified student.",
          ),
        cookie,
      );
    }
    const form = await readForm(request, 8192);
    const rawInvite = form.get("invite");
    if (typeof rawInvite === "string" && /^[a-f0-9]{64}$/.test(rawInvite))
      invitePage += "invite=" + rawInvite + "&";
    const schema = action === "signup" ? signupSchema : loginSchema;
    const result = schema.safeParse({
      email: form.get("email"),
      password: form.get("password"),
      role: action === "signup" ? (form.get("role") ?? undefined) : undefined,
      confirmation: action === "signup" ? form.get("confirmation") : undefined,
      invite:
        action === "signup" ? (form.get("invite") ?? undefined) : undefined,
    });
    if (!result.success) {
      throw new InputError(
        action === "signup"
          ? result.error.issues[0].message
          : "Email or password is incorrect.",
        action === "signup" ? 400 : 401,
      );
    }
    const { email, password, role, invite } = result.data;
    requireInput(
      allowAttempt(email),
      "Too many attempts. Try again in a few minutes.",
      429,
    );
    const id =
      action !== "signup"
        ? await authenticate(email, password)
        : invite
          ? await registerStudent(invite, email, password)
          : await registerAccount(email, password, role!);
    await createSession(
      id,
      request.headers.get("origin")?.startsWith("https:") === true,
    );
    return json
      ? Response.json({ ok: true }, { headers: noStore })
      : redirect("/");
  } catch (error) {
    let issue: InputError;
    if (error instanceof InputError) issue = error;
    else if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      issue = new InputError(
        "An account already exists. Sign in or contact Registry staff.",
        409,
      );
    } else {
      console.error(
        "Authentication operation failed",
        error instanceof Error ? error.name : "Unknown error",
      );
      issue = new InputError(
        "The request could not be completed. Try again.",
        500,
      );
    }
    return json
      ? Response.json(
          { error: issue.message },
          { status: issue.status, headers: noStore },
        )
      : redirect(
          (approving
            ? destination + "?error="
            : action === "signup"
              ? invitePage + "error="
              : "/login?error=") + encodeURIComponent(issue.message),
        );
  }
}
