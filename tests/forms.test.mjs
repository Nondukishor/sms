import assert from "node:assert/strict";
import { test } from "node:test";
import { readForm, sameOrigin } from "../src/lib/forms.ts";
import { InputError } from "../src/lib/registry/input.ts";

function post(url, headers, body) {
  return new Request(url, { method: "POST", headers, body });
}

test("form posts are accepted only from the app's own origin", () => {
  const url = "http://localhost:3100/api/registry/pay";
  const host = "localhost:3100";
  assert.ok(sameOrigin(post(url, { host, origin: "http://localhost:3100" })));
  for (const [origin, label] of [
    [undefined, "missing origin"],
    ["null", "opaque origin"],
    ["http://evil.example:3100", "other host"],
    ["http://localhost:3101", "other port"],
    ["https://localhost:3100", "other protocol"],
  ]) {
    const headers = origin ? { host, origin } : { host };
    assert.ok(!sameOrigin(post(url, headers)), label);
  }
});

test("forms are read within their size limit", async () => {
  const url = "http://localhost:3100/api/registry/pay";
  const form = await readForm(
    post(
      url,
      { "content-type": "application/x-www-form-urlencoded" },
      "studentId=1&reference=DEMO-1",
    ),
    64,
  );
  assert.equal(form.get("studentId"), "1");
  assert.equal(form.get("reference"), "DEMO-1");

  await assert.rejects(
    readForm(
      post(
        url,
        { "content-type": "application/x-www-form-urlencoded" },
        "reference=" + "x".repeat(100),
      ),
      64,
    ),
    (error) => error instanceof InputError && error.status === 413,
  );
});

test("forms without a readable body are rejected as bad input", async () => {
  const url = "http://localhost:3100/api/registry/pay";
  await assert.rejects(
    readForm(new Request(url, { method: "POST" }), 64),
    (error) => error instanceof InputError && error.status === 400,
  );
  await assert.rejects(
    readForm(post(url, { "content-type": "multipart/form-data" }, "x"), 64),
    (error) =>
      error instanceof InputError &&
      error.status === 400 &&
      /Could not read/.test(error.message),
  );
});
