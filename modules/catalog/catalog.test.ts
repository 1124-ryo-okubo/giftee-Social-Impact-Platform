import { test } from "node:test";
import assert from "node:assert/strict";
import { BUSINESS_MODELS, searchUseCases, USE_CASES, useCasesOf } from "./catalog.ts";

test("7 business models and 65 use cases numbered 1..65", () => {
  assert.equal(BUSINESS_MODELS.length, 7);
  assert.equal(USE_CASES.length, 65);
  assert.deepEqual(USE_CASES.map((x) => x.id), Array.from({ length: 65 }, (_, i) => i + 1));
});

test("use case counts per model match the PRD (9,10,10,11,9,9,7)", () => {
  assert.deepEqual(BUSINESS_MODELS.map((m) => useCasesOf(m.id).length), [9, 10, 10, 11, 9, 9, 7]);
});

test("every name exists in both languages and every use case belongs to a known model", () => {
  const ids = new Set(BUSINESS_MODELS.map((m) => m.id));
  for (const m of BUSINESS_MODELS) assert.ok(m.name.en && m.name.ja && m.description.en && m.description.ja && m.customers.en && m.customers.ja);
  for (const x of USE_CASES) assert.ok(x.name.en && x.name.ja && ids.has(x.modelId), String(x.id));
});

test("search matches English, Japanese and number, within a model or across all", () => {
  assert.equal(searchUseCases(null, "flood").length, 1);
  assert.equal(searchUseCases(null, "洪水").length, 1);
  assert.equal(searchUseCases(null, "18")[0]?.name.en, "Sadaqah Distribution");
  assert.equal(searchUseCases("government", "support").every((x) => x.modelId === "government"), true);
  assert.equal(searchUseCases(null, "").length, 65);
  assert.equal(searchUseCases(null, "no-such-thing").length, 0);
});
