import test from "node:test";
import assert from "node:assert/strict";
import { generateProgramData } from "./program-data.ts";
import { computeFundMetrics } from "../finance/finance.ts";

test("same use case gives identical data; different use cases differ", () => {
  const a = generateProgramData(1);
  assert.equal(generateProgramData(1), a); // cached
  const strip = (d: ReturnType<typeof generateProgramData>) => JSON.stringify([d.wallet.credits.map((c) => c.originalSen), d.beneficiaries.length]);
  assert.notEqual(strip(generateProgramData(1)), strip(generateProgramData(2)));
  assert.notEqual(generateProgramData(1).wallet.ledger.length, generateProgramData(59).wallet.ledger.length);
});

test("every use case has credits, claims, successful payments and confirmed funding >= issued", () => {
  for (let id = 1; id <= 65; id++) {
    const d = generateProgramData(id);
    assert.ok(d.beneficiaries.length >= 30, `ben ${id}`);
    assert.equal(d.wallet.credits.length, d.beneficiaries.length, `credits ${id}`);
    assert.ok(d.wallet.credits.some((c) => c.claimedAt), `claimed ${id}`);
    assert.ok(d.wallet.txns.some((t) => t.status === "successful" || t.status === "partially_reversed"), `paid ${id}`);
    const issued = d.wallet.credits.reduce((s, c) => s + c.originalSen, 0);
    const confirmed = d.fundingRecords.filter((f) => f.status === "confirmed").reduce((s, f) => s + f.amountSen, 0);
    assert.ok(confirmed >= issued, `funding ${id}`);
  }
});

test("ledger totals agree with credits and transactions", () => {
  const d = generateProgramData(25);
  const m = computeFundMetrics(d.wallet.ledger);
  assert.equal(m.issuedSen, d.wallet.credits.reduce((s, c) => s + c.originalSen, 0));
  const gross = d.wallet.txns.filter((t) => ["successful", "partially_reversed", "reversed"].includes(t.status)).reduce((s, t) => s + t.amountSen, 0);
  assert.equal(m.grossUtilizedSen, gross);
  // 失敗・拒否の取引は残高を減らさない
  const declined = d.wallet.txns.filter((t) => t.status === "declined");
  assert.ok(declined.every((t) => t.allocations.length === 0));
});
