import { cookies } from "next/headers";
import { database } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import {
  closeAssessment,
  createAssessment,
  saveSubmission,
} from "@/lib/registry/assessments";
import { demoCookie, demoView } from "@/lib/registry/demo";
import { assignFee, recordPayment } from "@/lib/registry/fees";
import { idField, InputError, requireInput } from "@/lib/registry/input";
import { saveGrade, setPublication } from "@/lib/registry/results";
import { uploadLimit } from "@/lib/registry/rules";
import { saveStudent } from "@/lib/registry/students";

const actions = {
  view: ["overview", "View changed."],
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

async function readForm(request: Request, limit: number) {
  const stream = request.body?.getReader();
  requireInput(stream, "Form data is required.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const chunk = await stream.read();
    if (chunk.done) break;
    size += chunk.value.length;
    if (size > limit) {
      await stream.cancel();
      throw new InputError("The form is too large.", 413);
    }
    chunks.push(chunk.value);
  }
  try {
    return await new Response(Buffer.concat(chunks), {
      headers: { "content-type": request.headers.get("content-type") ?? "" },
    }).formData();
  } catch {
    throw new InputError("Could not read the form.");
  }
}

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
  const [tab, message] = actions[action];
  const query = new URLSearchParams({ tab });
  const wantsJson = request.headers.get("accept")?.includes("application/json");
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const source = URL.parse(origin ?? "");
  if (origin && (!source || source.host !== host))
    return new Response(null, { status: 403 });

  try {
    const view = await demoView();
    if (action !== "view") {
      requireInput(
        action === "submit" ? view.studentId : view.staff,
        "This action is unavailable in the current view.",
        403,
      );
    }
    const form = await readForm(
      request,
      action === "submit" ? uploadLimit + 65536 : 16384,
    );
    switch (action) {
      case "view": {
        const value = form.get("view");
        if (value !== "staff" && value !== "student") {
          const id = idField(form, "view");
          requireInput(
            await database().student.findUnique({
              where: { id },
              select: { id: true },
            }),
            "Student record not found.",
            404,
          );
        }
        requireInput(typeof value === "string", "Choose a view.");
        (await cookies()).set(demoCookie, value, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
        });
        break;
      }
      case "enrol":
        query.set("student", String((await saveStudent(form)).id));
        break;
      case "edit":
      case "assign":
      case "pay":
      case "grade":
      case "publish":
      case "withhold": {
        const id = idField(form, "studentId");
        query.set("student", String(id));
        if (action === "edit") await saveStudent(form, id);
        if (action === "assign") await assignFee(id, form);
        if (action === "pay") await recordPayment(id, form);
        if (action === "grade") await saveGrade(id, form);
        if (action === "publish" || action === "withhold")
          await setPublication(id, action === "publish");
        break;
      }
      case "assessment":
        query.set("assessment", String((await createAssessment(form)).id));
        break;
      case "close": {
        const id = idField(form, "assessmentId");
        query.set("assessment", String(id));
        await closeAssessment(id);
        break;
      }
      case "submit":
        await saveSubmission(
          view.studentId!,
          idField(form, "assessmentId"),
          form,
        );
        break;
    }
    if (wantsJson)
      return Response.json({ message, ...Object.fromEntries(query) });
    if (action !== "view") query.set("message", message);
  } catch (error) {
    const { message, status } = failure(error, action);
    if (wantsJson) return Response.json({ error: message }, { status });
    if (action === "enrol" || action === "assessment") query.set("new", "1");
    query.set("error", message);
  }
  return new Response(null, {
    status: 303,
    headers: { Location: "/?" + query, "Cache-Control": "no-store" },
  });
}
