import { database } from "@/lib/db";
import { deadlineField, field, requireInput } from "./input";
import { uploadLimit } from "./rules";

export async function createAssessment(form: FormData) {
  const title = field(form, "title", "Assessment title", 120);
  const moduleName = field(form, "module", "Module", 100);
  const deadline = deadlineField(form);
  return database().assessment.create({
    data: { title, module: moduleName, deadline },
  });
}

export async function closeAssessment(id: number) {
  await database().assessment.update({
    where: { id, closedAt: null },
    data: { closedAt: new Date() },
  });
}

function isDocx(content: Buffer) {
  if (content.length < 22 || content.readUInt32LE(0) !== 0x04034b50)
    return false;
  const endSignature = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
  const end = content.lastIndexOf(endSignature);
  if (
    end < 0 ||
    end + 22 > content.length ||
    end + 22 + content.readUInt16LE(end + 20) !== content.length
  )
    return false;
  const count = content.readUInt16LE(end + 10);
  let offset = content.readUInt32LE(end + 16);
  if (offset + content.readUInt32LE(end + 12) !== end) return false;
  const names = new Set<string>();
  for (let entry = 0; entry < count; entry++) {
    if (offset + 46 > end || content.readUInt32LE(offset) !== 0x02014b50)
      return false;
    const length = content.readUInt16LE(offset + 28);
    const next =
      offset +
      46 +
      length +
      content.readUInt16LE(offset + 30) +
      content.readUInt16LE(offset + 32);
    if (next > end) return false;
    names.add(content.toString("utf8", offset + 46, offset + 46 + length));
    offset = next;
  }
  return (
    offset === end &&
    names.has("[Content_Types].xml") &&
    names.has("word/document.xml")
  );
}

export async function saveSubmission(
  studentId: number,
  assessmentId: number,
  form: FormData,
) {
  const file = form.get("file");
  requireInput(
    file instanceof File && file.size > 0 && file.size <= uploadLimit,
    "Choose a PDF or DOCX file up to 5 MB.",
  );
  const filename =
    file.name
      .split(/[\\/]/)
      .at(-1)
      ?.replace(/[\x00-\x1f\x7f]/g, "") ?? "";
  requireInput(
    filename.length > 4 && filename.length <= 180,
    "Use a filename no longer than 180 characters.",
  );
  const content = Buffer.from(await file.arrayBuffer());
  const extension = filename.split(".").at(-1)?.toLowerCase();
  const pdf =
    extension === "pdf" && content.subarray(0, 5).toString() === "%PDF-";
  const docx = extension === "docx" && isDocx(content);
  requireInput(pdf || docx, "The uploaded file must be a valid PDF or DOCX.");
  const contentType = pdf
    ? "application/pdf"
    : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  await database().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Assessment" WHERE id = ${assessmentId} FOR UPDATE`;
    const assessment = await tx.assessment.findUnique({
      where: { id: assessmentId },
    });
    requireInput(assessment, "Assessment not found.", 404);
    requireInput(!assessment.closedAt, "This assessment is closed.", 409);
    const key = { studentId, assessmentId };
    const where = { studentId_assessmentId: key };
    const existing = await tx.submission.findUnique({
      where,
      select: { studentId: true },
    });
    const submittedAt = new Date();
    const late = submittedAt >= assessment.deadline;
    requireInput(
      !existing || !late,
      "The deadline has passed. Existing submissions cannot be replaced.",
      409,
    );
    const data = { filename, contentType, content, submittedAt, late };
    await tx.submission.upsert({
      where,
      create: { ...key, ...data },
      update: data,
    });
  });
}
