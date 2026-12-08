import test from "node:test";
import assert from "node:assert/strict";
import { NO_FILTER, computeMetrics, ledgerNetUtilization, monthlyNetUtilization, spendByMccGroup, hasAnyData, fundingBySource } from "./metrics.ts";
import { generateProgramData } from "../demo/program-data.ts";

test("net utilization equals the ledger's, and charts sum to the KPI", () => {
  for (const id of [1, 25, 41, 59]) {
    const d = generateProgramData(id);
    const m = computeMetrics(d);
    assert.equal(m.net_utilization, ledgerNetUtilization(d), `ledger ${id}`);
    assert.equal(monthlyNetUtilization(d).reduce((s, p) => s + p.netSen, 0), m.net_utilization, `monthly ${id}`);
    assert.equal(spendByMccGroup(d).reduce((s, p) => s + p.netSen, 0), m.net_utilization, `mcc ${id}`);
    assert.equal(fundingBySource(d).reduce((s, p) => s + p.issuedSen, 0), m.assistance_issued, `src ${id}`);
  }
});

test("pledged funding is excluded and rates use correct denominators", () => {
  const d = generateProgramData(1);
  const m = computeMetrics(d);
  const confirmed = d.fundingRecords.filter((x) => x.status === "confirmed").reduce((s, x) => s + x.amountSen, 0);
  assert.equal(m.funding_received, confirmed);
  assert.equal(m.remaining_funding, confirmed - m.net_utilization!);
  assert.equal(m.utilization_rate, m.net_utilization! / m.assistance_issued!);
  const claimed = d.wallet.credits.filter((c) => c.claimedAt).length;
  assert.equal(m.claim_rate, claimed / d.wallet.credits.length);
});

test("pending is not counted as success; filters recompute", () => {
  const d = generateProgramData(1);
  const all = computeMetrics(d);
  const region = computeMetrics(d, { ...NO_FILTER, region: "Klang" });
  assert.ok(region.beneficiaries_registered! < all.beneficiaries_registered!);
  assert.ok(region.assistance_issued! <= all.assistance_issued!);
  const future = computeMetrics(d, { ...NO_FILTER, fromMs: Date.parse("2030-01-01") });
  assert.equal(hasAnyData(future), false); // 期間内に実績がなければ Empty State
  assert.equal(hasAnyData(all), true);
  assert.equal(future.assistance_issued, 0);
  assert.equal(future.utilization_rate, null);
  assert.equal(future.claim_rate, null);
  assert.equal(future.payment_success_rate, null);
});

test("different use cases do not share the same numbers", () => {
  const seen = new Set<number | null>();
  for (let id = 1; id <= 65; id++) seen.add(computeMetrics(generateProgramData(id)).assistance_issued);
  assert.ok(seen.size > 60);
});
