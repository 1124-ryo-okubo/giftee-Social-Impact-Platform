import test from "node:test";
import assert from "node:assert/strict";
import { DEMO_CONFIG, exceedsMaxBalance, needsKyc, normalizeDigits, pendingGifts } from "./wallet-config.ts";
import { MemoryStore, Repository } from "../repository/repository.ts";
import { applyActions, demoBeneficiaryId, loadDataset, recordAction } from "./live.ts";
import { generateProgramData } from "./program-data.ts";

test("ID check applies to a single gift above RM250 only, not to the total balance", () => {
  assert.equal(needsKyc(20_000, 0), false);
  assert.equal(needsKyc(25_000, 0), false);
  assert.equal(needsKyc(30_000, 0), true);
  assert.equal(needsKyc(30_000, 1), false);
  assert.equal(needsKyc(20_000, 0), false); // 残高が多くても単一ギフトが小さければ不要
});
test("balance cap RM4,999", () => {
  assert.equal(exceedsMaxBalance(400_000, 99_900), false);
  assert.equal(exceedsMaxBalance(400_000, 100_000), true);
});
test("phone normalisation matches the demo number in common formats", () => {
  for (const s of ["+60 12-345 7567", "012-345 7567", "123457567", "60123457567"]) assert.equal(normalizeDigits(s), DEMO_CONFIG.mobileDigits);
});
test("pending gifts appear after issue and disappear after claim", () => {
  const repo = new Repository(new MemoryStore(), "org-community-care-corporation");
  const ben = demoBeneficiaryId("prog-uc01", "demo-a");
  const t = new Date("2026-12-09T03:00:00Z");
  recordAction(repo, "prog-uc01", { kind: "issue", beneficiaryId: ben, amountSen: 20_000, creditId: "c1" }, t);
  assert.equal(pendingGifts(loadDataset(repo, 1).wallet, ben, new Date("2026-12-09T04:00:00Z")).length, 1);
  recordAction(repo, "prog-uc01", { kind: "claim", creditId: "c1" }, new Date(t.getTime() + 1000));
  assert.equal(pendingGifts(loadDataset(repo, 1).wallet, ben, new Date("2026-12-09T04:00:00Z")).length, 0);
  assert.equal(applyActions(generateProgramData(1), []).wallet.credits.length, generateProgramData(1).wallet.credits.length);
});
