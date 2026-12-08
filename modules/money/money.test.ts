import { test } from "node:test";
import assert from "node:assert/strict";
import { applyBps, assertSen, formatRM, rmToSen, sumSen } from "./money.ts";

test("rmToSen / formatRM", () => {
  assert.equal(rmToSen(200), 20000);
  assert.equal(rmToSen(45.5), 4550);
  assert.equal(formatRM(155_00), "RM 155.00");
  assert.equal(formatRM(1234567), "RM 12,345.67");
  assert.equal(formatRM(-4500), "-RM 45.00");
});

test("float errors do not leak into balances", () => {
  assert.equal(sumSen([rmToSen(0.1), rmToSen(0.2)]), 30);
});

test("assertSen rejects non-integers", () => {
  assert.throws(() => assertSen(10.5));
});

test("fee: 4% of RM80,000 = RM3,200 (PRD sample A)", () => {
  assert.equal(applyBps(rmToSen(80000), 400), rmToSen(3200));
});

test("fee: 3% of RM100 = RM3 (PRD sample E)", () => {
  assert.equal(applyBps(rmToSen(100), 300), rmToSen(3));
});
