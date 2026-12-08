import { test } from "node:test";
import assert from "node:assert/strict";
import { effectiveAllowedGroups, evaluateMcc, groupOfMcc, MCC_MASTER } from "./mcc.ts";

test("master has the PRD representative codes, all marked as demo data", () => {
  for (const code of ["5411", "5812", "5814", "5912", "8011", "8062", "5541", "5542", "5942", "8211", "8220", "4111", "4121", "4900"]) {
    assert.ok(groupOfMcc(code), code);
  }
  assert.ok(MCC_MASTER.every((m) => m.dataSource === "demo-representative"));
});

test("allowed group passes, other group is restricted", () => {
  assert.deepEqual(evaluateMcc("5411", ["groceries", "food_dining"]), { ok: true, group: "groceries" });
  assert.deepEqual(evaluateMcc("5912", ["groceries"]), { ok: false, code: "MCC_RESTRICTED", group: "healthcare_pharmacy" });
});

test("unknown or missing MCC is declined for restricted credit, allowed for unrestricted", () => {
  assert.deepEqual(evaluateMcc("9999", ["groceries"]), { ok: false, code: "MCC_UNKNOWN", group: null });
  assert.deepEqual(evaluateMcc(null, ["groceries"]), { ok: false, code: "MCC_UNKNOWN", group: null });
  assert.equal(evaluateMcc(null, "ANY").ok, true);
});

test("lower levels cannot lift a higher-level restriction", () => {
  const eff = effectiveAllowedGroups([["groceries", "fuel"], ["groceries", "healthcare_pharmacy"], null, "ANY"]);
  assert.deepEqual(eff, ["groceries"]);
  assert.deepEqual(effectiveAllowedGroups([null, "ANY"]), "ANY");
  assert.deepEqual(effectiveAllowedGroups([["fuel"], ["groceries"]]), []);
});
