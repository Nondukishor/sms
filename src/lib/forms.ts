import { InputError, requireInput } from "./registry/input.ts";

export async function readForm(request: Request, limit: number) {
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

export function sameOrigin(request: Request) {
  const origin = URL.parse(request.headers.get("origin") ?? "");
  return (
    origin &&
    origin.host === request.headers.get("host") &&
    origin.protocol === new URL(request.url).protocol
  );
}
