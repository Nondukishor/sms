import assert from "node:assert/strict";
import { test } from "node:test";
import { pageNumbers, pageSlice, pageWindow } from "../src/lib/pagination.ts";

test("page window reads, validates, and clamps the page number", () => {
  assert.deepEqual(pageWindow({ page: "2" }, 25), {
    param: "page",
    page: 2,
    pageCount: 3,
    total: 25,
    skip: 10,
    take: 10,
  });
  assert.equal(pageWindow({}, 25).page, 1);
  assert.equal(pageWindow({ page: "0" }, 25).page, 1);
  assert.equal(pageWindow({ page: "-3" }, 25).page, 1);
  assert.equal(pageWindow({ page: "abc" }, 25).page, 1);
  assert.equal(pageWindow({ page: ["2", "3"] }, 25).page, 1);
  assert.equal(pageWindow({ page: "99" }, 25).page, 3);
  assert.deepEqual(pageWindow({}, 0), {
    param: "page",
    page: 1,
    pageCount: 1,
    total: 0,
    skip: 0,
    take: 10,
  });
});

test("page window uses its own parameter name", () => {
  const window = pageWindow({ page: "3", payments: "2" }, 15, "payments");
  assert.equal(window.page, 2);
  assert.deepEqual(
    pageSlice([...Array(15).keys()], window),
    [10, 11, 12, 13, 14],
  );
});

test("page numbers keep the ends and neighbours with gaps", () => {
  assert.deepEqual(pageNumbers(1, 1), [1]);
  assert.deepEqual(pageNumbers(2, 3), [1, 2, 3]);
  assert.deepEqual(pageNumbers(5, 10), [1, null, 4, 5, 6, null, 10]);
  assert.deepEqual(pageNumbers(1, 10), [1, 2, null, 10]);
});
