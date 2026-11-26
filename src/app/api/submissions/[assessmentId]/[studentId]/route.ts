import { canManageRegistry } from "@/lib/auth/access";
import { database } from "@/lib/db";
import { currentAccount } from "@/lib/auth/session";
import { parseId } from "@/lib/registry/input";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/submissions/[assessmentId]/[studentId]">,
) {
  const params = await context.params;
  const studentId = parseId(params.studentId);
  const assessmentId = parseId(params.assessmentId);
  const account = await currentAccount();
  if (
    !studentId ||
    !assessmentId ||
    !account ||
    (!canManageRegistry(account) && account.studentId !== studentId)
  )
    return new Response(null, { status: 404 });
  const file = await database().submission.findUnique({
    where: { studentId_assessmentId: { studentId, assessmentId } },
    select: { filename: true, contentType: true, content: true },
  });
  if (!file) return new Response(null, { status: 404 });
  const fallback = file.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  return new Response(file.content, {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition":
        'attachment; filename="' +
        fallback +
        "\"; filename*=UTF-8''" +
        encodeURIComponent(file.filename).replace(
          /['()*]/g,
          (char) => "%" + char.charCodeAt(0).toString(16),
        ),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
