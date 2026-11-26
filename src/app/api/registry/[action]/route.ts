import { canManageRegistry } from "@/lib/auth/access";
import { currentAccount } from "@/lib/auth/session";
import { readForm, sameOrigin } from "@/lib/forms";
import { Prisma } from "@/generated/prisma/client";
import {
  closeAssessment,
  createAssessment,
  saveSubmission,
} from "@/lib/registry/assessments";
import { assignFee, recordPayment } from "@/lib/registry/fees";
import { idField, InputError, requireInput } from "@/lib/registry/input";
import { saveGrade, setPublication } from "@/lib/registry/results";
import { uploadLimit } from "@/lib/registry/rules";
import { saveStudent } from "@/lib/registry/students";

const actions = {
  enrol: ["students", "Student enrolled."],
  edit: ["students", "Student record updated."],
  assign: ["fees", "Fee assigned."],
  pay: ["fees", "Payment recorded."],
  assessment: ["assessments", "Assessment created."],
  close: ["assessments", "Assessment closed."],
  submit: ["assessments", "Submission saved."],
  grade: ["results", "Grade saved."],
  publish: ["results", "Marksheet published."],
  withhold: ["results", "Marksheet withheld."],
} as const;

function failure(error: unknown, action: keyof typeof actions) {
  if (error instanceof InputError) return error;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return new InputError(
        action === "pay"
          ? "This payment reference has already been used for this student."
          : "This email address is already registered.",
        409,
      );
    }
    if (["P2003", "P2025"].includes(error.code))
      return new InputError("The selected record is unavailable.", 404);
  }
  console.error("Registry operation failed", error);
  return new InputError(
    "The operation could not be completed. Try again.",
    500,
  );
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/registry/[action]">,
) {
  const { action: key } = await context.params;
  if (!Object.hasOwn(actions, key)) return new Response(null, { status: 404 });
  const action = key as keyof typeof actions;
  const [section, message] = actions[action];
  // Record ids are returned to JSON callers and become the redirect path.
  const ids = new URLSearchParams();
  const query = new URLSearchParams();
  let creating = false;
  const wantsJson = request.headers.get("accept")?.includes("application/json");
  if (!sameOrigin(request)) return new Response(null, { status: 403 });

  try {
    const account = await currentAccount();
    requireInput(account, "Sign in to continue.", 401);
    requireInput(
      action === "submit"
        ? account.role === "STUDENT" && account.studentId !== null
        : canManageRegistry(account),
      "This action is unavailable for your account.",
      403,
    );
    const form = await readForm(
      request,
      action === "submit" ? uploadLimit + 65536 : 16384,
    );
    switch (action) {
      case "enrol":
        ids.set("student", String((await saveStudent(form)).id));
        break;
      case "edit":
      case "assign":
      case "pay":
      case "grade":
      case "publish":
      case "withhold": {
        const id = idField(form, "studentId");
        ids.set("student", String(id));
        if (action === "edit") await saveStudent(form, id);
        if (action === "assign") await assignFee(id, form);
        if (action === "pay") await recordPayment(id, form);
        if (action === "grade") await saveGrade(id, form);
        if (action === "publish" || action === "withhold")
          await setPublication(id, action === "publish");
        break;
      }
      case "assessment":
        ids.set("assessment", String((await createAssessment(form)).id));
        break;
      case "close": {
        const id = idField(form, "assessmentId");
        ids.set("assessment", String(id));
        await closeAssessment(id);
        break;
      }
      case "submit":
        await saveSubmission(
          account.studentId!,
          idField(form, "assessmentId"),
          form,
        );
        break;
    }
    if (wantsJson)
      return Response.json({ message, ...Object.fromEntries(ids) });
    query.set("message", message);
  } catch (error) {
    const { message, status } = failure(error, action);
    if (wantsJson) return Response.json({ error: message }, { status });
    if (status === 401)
      return new Response(null, {
        status: 303,
        headers: { Location: "/login", "Cache-Control": "no-store" },
      });
    creating = action === "enrol" || action === "assessment";
    query.set("error", message);
  }
  const record = creating
    ? "new"
    : (ids.get("student") ?? ids.get("assessment"));
  const path = "/" + section + (record ? "/" + record : "");
  return new Response(null, {
    status: 303,
    headers: { Location: path + "?" + query, "Cache-Control": "no-store" },
  });
}
