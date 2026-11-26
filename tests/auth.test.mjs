import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canApproveRegistryAccounts,
  canManageRegistry,
} from "../src/lib/auth/access.ts";
import { hashPassword, verifyPassword } from "../src/lib/auth/password.mjs";
import { allowAttempt } from "../src/lib/auth/throttle.ts";
import {
  loginSchema,
  newPasswordSchema,
  signupSchema,
} from "../src/lib/auth/validation.mjs";

test("new passwords enforce minimum length and each character requirement", () => {
  assert.equal(newPasswordSchema.parse("Aa!bcd"), "Aa!bcd");
  for (const password of [
    "Aa!bc",
    "aa!bcd",
    "AA!BCD",
    "Aa1234",
    "Aa bcd",
    `Aa!${"b".repeat(126)}`,
  ]) {
    assert.equal(
      newPasswordSchema.safeParse(password).success,
      false,
      password.slice(0, 12),
    );
  }
});

test("signup validates role and confirmation, and normalizes the email", () => {
  const credentials = {
    email: "  DEMO@Example.test ",
    password: "Aa!bcd",
    confirmation: "Aa!bcd",
  };
  for (const role of ["STAFF", "ADMIN"]) {
    assert.equal(
      signupSchema.parse({ ...credentials, role }).email,
      "demo@example.test",
    );
  }
  const invite = "a".repeat(64);
  assert.equal(signupSchema.parse({ ...credentials, invite }).invite, invite);
  for (const [patch, field] of [
    [{ role: "OWNER" }, "role"],
    [{ role: "STUDENT" }, "role"],
    [{ role: undefined }, "role"],
    [{ role: "STAFF", invite: "not-a-token" }, "invite"],
    [{ confirmation: "Aa!xyz" }, "confirmation"],
    [{ email: "invalid" }, "email"],
  ]) {
    const result = signupSchema.safeParse({
      ...credentials,
      role: "STAFF",
      ...patch,
    });
    assert.equal(result.success, false);
    assert.deepEqual(result.error.issues[0].path, [field]);
  }
});

test("sign-in accepts existing passwords without applying new composition rules", () => {
  assert.equal(
    loginSchema.parse({
      email: "demo@example.test",
      password: "legacy-password",
    }).password,
    "legacy-password",
  );
  assert.equal(
    loginSchema.safeParse({ email: "demo@example.test", password: "" }).success,
    false,
  );
});

test("Registry access requires approval and only approved administrators can approve accounts", () => {
  assert.equal(canManageRegistry(null), false);
  assert.equal(canApproveRegistryAccounts(null), false);
  const approvedAt = new Date("2026-02-01T00:00:00Z");
  for (const role of ["STUDENT", "STAFF", "ADMIN"]) {
    assert.equal(canManageRegistry({ role, approvedAt: null }), false);
    assert.equal(canApproveRegistryAccounts({ role, approvedAt: null }), false);
    assert.equal(canManageRegistry({ role, approvedAt }), role !== "STUDENT");
    assert.equal(
      canApproveRegistryAccounts({ role, approvedAt }),
      role === "ADMIN",
    );
  }
});

test("password hashing salts repeated inputs and verifies only the correct password", async () => {
  const password = "Demo!Password123";
  const hash = await hashPassword(password);
  assert.notEqual(hash, await hashPassword(password));
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword("Wrong!Password123", hash), false);
  assert.equal(await verifyPassword(password, undefined), false);
});

test("login throttling caps each email without locking out others, then resets on the window boundary", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  for (let attempt = 0; attempt < 10; attempt++)
    assert.equal(allowAttempt("demo@example.test"), true);
  assert.equal(allowAttempt("demo@example.test"), false);
  for (let attempt = 0; attempt < 200; attempt++)
    assert.equal(allowAttempt(`other-${attempt}@example.test`), true);
  assert.equal(allowAttempt("real-user@example.test"), true);
  t.mock.timers.tick(299_999);
  assert.equal(allowAttempt("demo@example.test"), false);
  t.mock.timers.tick(1);
  assert.equal(allowAttempt("demo@example.test"), true);
});
