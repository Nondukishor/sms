import assert from "node:assert/strict";
import { test } from "node:test";
import { Decimal } from "@prisma/client/runtime/client";
import {
  classification,
  dateLabel,
  day,
  deadlineLabel,
  feeSummary,
  studentCode,
  submissionState,
} from "../src/lib/registry/rules.ts";
import {
  dateField,
  deadlineField,
  field,
  idField,
  InputError,
  parseId,
  queryValue,
} from "../src/lib/registry/input.ts";

test("classifies grades at the exact decimal thresholds", () => {
  for (const [score, expected] of [
    [0, "Fail"],
    [39.99, "Fail"],
    [40, "Pass"],
    [59.99, "Pass"],
    [60, "Merit"],
    [69.99, "Merit"],
    [70, "Distinction"],
    [100, "Distinction"],
  ])
    assert.equal(classification(score), expected, `score ${score}`);
});

test("student IDs use the academic year and retain all sequence digits", () => {
  assert.equal(studentCode("2025/2026", 1), "SMS-2025-0001");
  assert.equal(studentCode("2026", 10000), "SMS-2026-10000");
});

test("fees use exact decimal arithmetic and flag only positive past-due balances", () => {
  const fee = {
    amount: new Decimal("0.30"),
    dueDate: new Date("2026-02-01T00:00:00Z"),
    payments: [{ amount: new Decimal("0.10") }],
  };
  const due = feeSummary(fee, "2026-02-01");
  assert.equal(due.paid.toFixed(2), "0.10");
  assert.equal(due.balance.toFixed(2), "0.20");
  assert.equal(due.overdue, false);
  assert.equal(feeSummary(fee, "2026-02-02").overdue, true);
  const paid = feeSummary(
    { ...fee, payments: [...fee.payments, { amount: new Decimal("0.20") }] },
    "2026-02-02",
  );
  assert.equal(paid.paid.toFixed(2), "0.30");
  assert.equal(paid.balance.isZero(), true);
  assert.equal(paid.overdue, false);
});

test("the late window begins at the deadline and staff closure takes precedence", () => {
  const deadline = new Date("2026-02-01T12:00:00Z");
  assert.equal(
    submissionState(null, deadline, new Date(+deadline - 1)),
    "Open",
  );
  assert.equal(submissionState(null, deadline, deadline), "Late window");
  assert.equal(
    submissionState(deadline, deadline, new Date(+deadline + 1)),
    "Closed",
  );
});

test("record IDs accept only positive PostgreSQL integers", () => {
  assert.equal(parseId("1"), 1);
  assert.equal(parseId("2147483647"), 2147483647);
  for (const input of [
    null,
    1,
    "",
    "0",
    "01",
    "-1",
    "1.5",
    "1e2",
    "2147483648",
  ]) {
    assert.equal(parseId(input), undefined, String(input));
  }
});

test("date inputs reject rollover dates and deadlines are interpreted as UTC", () => {
  const form = new FormData();
  form.set("birth", "2024-02-29");
  form.set("deadline", "2026-02-01T12:30");
  assert.equal(
    dateField(form, "birth", "Birth date").toISOString(),
    "2024-02-29T00:00:00.000Z",
  );
  assert.equal(deadlineField(form).toISOString(), "2026-02-01T12:30:00.000Z");
  form.set("birth", "2025-02-29");
  form.set("deadline", "2026-02-01T24:00");
  assert.throws(() => dateField(form, "birth", "Birth date"), InputError);
  assert.throws(() => deadlineField(form), InputError);
});

test("required text fields trim text and reject files, blank text, and overlong values", () => {
  const form = new FormData();
  form.set("name", "  Demo  ");
  assert.equal(field(form, "name", "Name", 4), "Demo");
  for (const input of [" ", "Too long", new Blob(["data"])]) {
    form.set("name", input);
    assert.throws(() => field(form, "name", "Name", 4), InputError);
  }
});

test("record ID fields return the ID or reject the form with a 400", () => {
  const form = new FormData();
  form.set("studentId", "42");
  form.set("assessmentId", "0");
  assert.equal(idField(form, "studentId"), 42);
  for (const name of ["assessmentId", "missing"]) {
    assert.throws(
      () => idField(form, name),
      (error) => error instanceof InputError && error.status === 400,
      name,
    );
  }
});

test("search params keep only a single string value", () => {
  assert.equal(queryValue("amira"), "amira");
  assert.equal(queryValue(""), "");
  assert.equal(queryValue(undefined), undefined);
  assert.equal(queryValue(["a", "b"]), undefined);
});

test("dates are formatted and compared in UTC", () => {
  const late = new Date("2026-11-27T23:30:00Z");
  assert.equal(day(late), "2026-11-27");
  assert.equal(dateLabel(late), "27 Nov 2026");
  assert.equal(deadlineLabel(late), "27 Nov 2026, 23:30 UTC");
  assert.match(day(), /^\d{4}-\d{2}-\d{2}$/);
});
