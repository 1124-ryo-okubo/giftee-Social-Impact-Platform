import test from "node:test";
import assert from "node:assert/strict";
import { addItem, applyPreset, move, removeItem, sanitize } from "./layout.ts";
import { VISIBLE_KPIS } from "./config.ts";

test("layout never exposes KPIs the role cannot see", () => {
  const allowed = VISIBLE_KPIS.donor!;
  const l = sanitize({ kpis: ["fee_revenue", "funding_received", "funding_received"], widgets: ["funding", "sources"] }, allowed, ["funding", "monthly"]);
  assert.deepEqual(l.kpis, ["funding_received"]);
  assert.deepEqual(l.widgets, ["funding"]);
  assert.ok(!applyPreset("finance", allowed, ["funding"]).kpis.includes("fee_revenue"));
});
test("move / add / remove behave and are bounded", () => {
  assert.deepEqual(move([1, 2, 3], 0, -1), [1, 2, 3]);
  assert.deepEqual(move([1, 2, 3], 0, 1), [2, 1, 3]);
  assert.deepEqual(addItem([1], 1), [1]);
  assert.deepEqual(removeItem([1, 2], 1), [2]);
});
