import test from "node:test";
import assert from "node:assert/strict";
import { validateNames } from "../netlify/lib/draw.mjs";

test("validación de nombres", () => {
  for (const bad of [[], ["Ana"], ["Ana", "  "], ["Ana", " ANA "], ["José", "Jose\u0301"], ["Ana", 3]]) assert.ok(validateNames(bad).error);
  assert.ok(validateNames(["A", "B", "C"], 2).error);
  assert.deepEqual(validateNames([" Pablo ", "Ana"]).names, ["Pablo", "Ana"]);
});
