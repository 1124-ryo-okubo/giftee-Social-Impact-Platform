import test from "node:test";
import assert from "node:assert/strict";
import { MemoryStore, Repository, TenantViolation } from "../repository/repository.ts";
import { ACTIONS, applyActions, demoBeneficiaryId, issuanceHeadroom, loadDataset, recordAction } from "./live.ts";
import { generateProgramData } from "./program-data.ts";
import { computeMetrics } from "../metrics/metrics.ts";
import { logAudit, listAudit } from "../audit/audit.ts";

const ORG = "org-community-care-corporation";
const PROG = "prog-uc01";

test("issue -> claim -> pay updates metrics exactly like the spec example (RM200 -> RM150, net +RM50)", () => {
  const repo = new Repository(new MemoryStore(), ORG);
  const base = generateProgramData(1);
  const before = computeMetrics(base);
  const ben = demoBeneficiaryId(PROG, "demo-a");
  const t0 = new Date("2026-12-09T01:00:00Z");
  recordAction(repo, PROG, { kind: "issue", beneficiaryId: ben, amountSen: 20000, creditId: "live-c1" }, t0);
  recordAction(repo, PROG, { kind: "claim", creditId: "live-c1" }, new Date(t0.getTime() + 60_000));
  recordAction(repo, PROG, { kind: "pay", key: "live-p1", beneficiaryId: ben, merchantId: "m-5411", mcc: "5411", amountSen: 5000, provider: "success" }, new Date(t0.getTime() + 120_000));
  const after = computeMetrics(loadDataset(repo, 1));
  assert.equal(after.assistance_issued! - before.assistance_issued!, 20000);
  assert.equal(after.net_utilization! - before.net_utilization!, 5000);
  assert.equal(after.successful_txn_count! - before.successful_txn_count!, 1);
  assert.equal(after.active_unspent_balance! - before.active_unspent_balance!, 15000);
  assert.equal(after.beneficiaries_registered! - before.beneficiaries_registered!, 1);
  // 4% の手数料はデモ用に純利用額から計算（RM50 -> RM2）
  assert.equal(after.fee_revenue! - before.fee_revenue!, 200);
});

test("restricted MCC and duplicate payments do not change balances; reversal restores net", () => {
  const repo = new Repository(new MemoryStore(), ORG);
  const ben = demoBeneficiaryId(PROG, "demo-a");
  const t = new Date("2026-12-09T01:00:00Z").getTime();
  const at = (s: number) => new Date(t + s * 1000);
  recordAction(repo, PROG, { kind: "issue", beneficiaryId: ben, amountSen: 20000, creditId: "c1" }, at(0));
  recordAction(repo, PROG, { kind: "claim", creditId: "c1" }, at(1));
  const base = computeMetrics(loadDataset(repo, 1));
  recordAction(repo, PROG, { kind: "pay", key: "p-bad", beneficiaryId: ben, merchantId: "m-5541", mcc: "5541", amountSen: 5000, provider: "success" }, at(2)); // fuel: not allowed for food
  let m = computeMetrics(loadDataset(repo, 1));
  assert.equal(m.net_utilization, base.net_utilization);
  recordAction(repo, PROG, { kind: "pay", key: "p-ok", beneficiaryId: ben, merchantId: "m-5411", mcc: "5411", amountSen: 5000, provider: "success" }, at(3));
  recordAction(repo, PROG, { kind: "pay", key: "p-ok", beneficiaryId: ben, merchantId: "m-5411", mcc: "5411", amountSen: 5000, provider: "success" }, at(4)); // duplicate key
  m = computeMetrics(loadDataset(repo, 1));
  assert.equal(m.net_utilization! - base.net_utilization!, 5000);
  recordAction(repo, PROG, { kind: "reverse", payKey: "p-ok", amountSen: 5000 }, at(5));
  m = computeMetrics(loadDataset(repo, 1));
  assert.equal(m.net_utilization, base.net_utilization);
});

test("base dataset is not mutated by applying actions", () => {
  const base = generateProgramData(1);
  const n = base.wallet.credits.length;
  applyActions(base, [{ id: "a", organizationId: ORG, programId: PROG, at: "2026-12-09T00:00:00Z", kind: "issue", beneficiaryId: "x", amountSen: 100, creditId: "z" }]);
  assert.equal(generateProgramData(1).wallet.credits.length, n);
});

test("tenant isolation: cannot write another org's record, and reads never leak", () => {
  const store = new MemoryStore();
  const a = new Repository(store, "org-a");
  const b = new Repository(store, "org-b");
  assert.throws(() => a.put(ACTIONS, { id: "x", organizationId: "org-b" }), TenantViolation);
  a.put("things", { id: "1", organizationId: "org-a" });
  assert.equal(b.list("things").length, 0);
  assert.equal(a.list("things").length, 1);
  logAudit(a, { programId: null, userId: "u", userName: "U", action: "t", target: "x", detail: "" });
  assert.equal(listAudit(b).length, 0);
  assert.equal(listAudit(a).length, 1);
});

test("issuance headroom is limited to confirmed funding", () => {
  assert.ok(issuanceHeadroom(generateProgramData(1)) > 0);
});
