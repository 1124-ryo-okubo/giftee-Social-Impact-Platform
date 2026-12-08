import test from "node:test";
import assert from "node:assert/strict";
import { kpiOrder, usersFor, visibleKpis, VIEW_POLICY } from "./config.ts";

const MODELS = ["corporate_csr", "ngo_foundation", "government", "individual_giving", "loyalty_points", "merchant_sponsored", "disaster_relief"] as const;

test("every model has users incl. a beneficiary and a platform admin, and unique ids", () => {
  for (const m of MODELS) {
    const users = usersFor(m);
    assert.ok(users.some((u) => u.view === "beneficiary"), m);
    assert.ok(users.some((u) => u.view === "platform_admin"), m);
    assert.equal(new Set(users.map((u) => u.id)).size, users.length);
  }
});

test("kpi order starts with the six core KPIs and has no duplicates", () => {
  for (const m of MODELS) {
    const order = kpiOrder(m);
    assert.equal(new Set(order).size, order.length);
    assert.deepEqual(order.slice(0, 6), ["funding_received", "assistance_issued", "net_utilization", "remaining_funding", "beneficiaries_reached", "utilization_rate"]);
  }
});

test("role changes what is visible: finance sees fees, donor does not; beneficiary sees none", () => {
  assert.ok(visibleKpis("corporate_csr", "finance").includes("fee_revenue"));
  assert.ok(!visibleKpis("corporate_csr", "donor").includes("fee_revenue"));
  assert.deepEqual(visibleKpis("government", "beneficiary"), []);
  assert.equal(VIEW_POLICY.auditor.canEdit, false);
  assert.equal(VIEW_POLICY.donor.showRegionFilter, false);
  assert.ok(visibleKpis("government", "admin").length > visibleKpis("government", "donor").length);
});
