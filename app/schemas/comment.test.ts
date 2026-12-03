import assert from "node:assert/strict";
import test from "node:test";
import { commentBodySchema } from "./comment";

test("comment text is trimmed and limited to 1000 characters", () => {
  assert.equal(commentBodySchema.parse("  Olá!  "), "Olá!");
  assert.equal(commentBodySchema.safeParse(" \n ").success, false);
  assert.equal(commentBodySchema.safeParse("a".repeat(1000)).success, true);
  assert.equal(commentBodySchema.safeParse("a".repeat(1001)).success, false);
  assert.equal(commentBodySchema.safeParse(null).success, false);
  assert.equal(commentBodySchema.safeParse("hello\0world").success, false);
});
