import test from "node:test";
import assert from "node:assert/strict";
import { ALL_TEMPLATES, COMMON_TEMPLATES, MODEL_TEMPLATES, REPORT_PRESETS, TEMPLATE_CATEGORIES, getTemplate, supportsDimension, templatesFor } from "./catalog.ts";

test("11 common + 32 model templates, unique ids, correct per-model counts", () => {
  assert.equal(COMMON_TEMPLATES.length, 11);
  assert.equal(MODEL_TEMPLATES.length, 32);
  assert.equal(new Set(ALL_TEMPLATES.map((t) => t.id)).size, 43);
  const count = (m: string) => MODEL_TEMPLATES.filter((t) => t.businessModelId === m).length;
  assert.deepEqual(["corporate_csr", "ngo_foundation", "government", "individual_giving", "loyalty_points", "merchant_sponsored", "disaster_relief"].map(count), [5, 5, 5, 4, 4, 4, 5]);
});

test("every template has bilingual text, a cover and valid categories; all 13 categories are used", () => {
  for (const t of ALL_TEMPLATES) {
    assert.ok(t.name.en && t.name.ja && t.description.en && t.description.ja, t.id);
    assert.equal(t.blocks[0].type, "cover", t.id);
    assert.ok((TEMPLATE_CATEGORIES as readonly string[]).includes(t.category), t.id);
  }
  assert.equal(new Set(ALL_TEMPLATES.map((t) => t.category)).size, 13);
});

test("65 presets point to existing templates and valid dimensions", () => {
  assert.equal(REPORT_PRESETS.length, 65);
  for (const p of REPORT_PRESETS) {
    assert.ok(getTemplate(p.reportTemplateId), p.id);
    assert.ok(p.extraTemplateIds.every((id) => getTemplate(id)), p.id);
    assert.ok(supportsDimension(p.defaultDimension, ["net_utilization"]), p.id);
  }
});

test("templates shown to a model exclude other models' specialised templates", () => {
  const gov = templatesFor("government");
  assert.ok(gov.some((t) => t.id === "rm-gov-audit"));
  assert.ok(!gov.some((t) => t.id === "rm-csr-annual"));
  assert.equal(gov.length, 11 + 5);
});

test("unsupported dimension/metric combinations are rejected", () => {
  assert.equal(supportsDimension("distribution_channel", ["net_utilization"]), false);
  assert.equal(supportsDimension("mcc_category", ["funding_received"]), false);
  assert.equal(supportsDimension("mcc_category", ["net_utilization"]), true);
  assert.equal(supportsDimension("funding_source", ["funding_received", "assistance_issued"]), true);
});
