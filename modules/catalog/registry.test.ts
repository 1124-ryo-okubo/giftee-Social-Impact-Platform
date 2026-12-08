import test from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_FILTERS, USE_CASE_REGISTRY, filterUseCases, getUseCaseDefinition, resolveWorkspace, workspacePath,
} from "./registry.ts";

test("65 unique use cases with unique ids, program ids and codes", () => {
  assert.equal(USE_CASE_REGISTRY.length, 65);
  assert.equal(new Set(USE_CASE_REGISTRY.map((x) => x.useCaseId)).size, 65);
  assert.equal(new Set(USE_CASE_REGISTRY.map((x) => x.defaultProgramId)).size, 65);
  assert.equal(USE_CASE_REGISTRY[0].useCaseId, "UC01");
  assert.equal(USE_CASE_REGISTRY[64].useCaseId, "UC65");
});

test("every use case has bilingual name and description and a default org", () => {
  for (const x of USE_CASE_REGISTRY) {
    assert.ok(x.nameEN && x.nameJP && x.descriptionEN && x.descriptionJP, x.useCaseId);
    assert.ok(x.defaultOrganizationId.startsWith("org-"), x.useCaseId);
  }
});

test("business model counts follow change request v1.1", () => {
  const count = (id: string) => USE_CASE_REGISTRY.filter((x) => x.businessModelId === id).length;
  assert.deepEqual(
    ["corporate_csr", "ngo_foundation", "government", "individual_giving", "loyalty_points", "merchant_sponsored", "disaster_relief"].map(count),
    [9, 10, 10, 11, 9, 9, 7],
  );
});

test("default organizations match the change request", () => {
  assert.equal(getUseCaseDefinition(1)?.defaultOrganizationName.en, "Community Care Corporation");
  assert.equal(getUseCaseDefinition(10)?.defaultOrganizationName.en, "Hope Community NGO");
  assert.equal(getUseCaseDefinition(17)?.defaultOrganizationName.en, "Community Care Foundation");
  assert.equal(getUseCaseDefinition(25)?.defaultOrganizationName.en, "Selangor State Demo");
  assert.equal(getUseCaseDefinition(59)?.defaultOrganizationName.en, "Emergency Relief Network");
});

test("workspace path round-trips and rejects another organization's id", () => {
  const def = getUseCaseDefinition(25)!;
  assert.equal(workspacePath(def), "/workspace/org-selangor-state-demo/programs/prog-uc25/overview");
  assert.equal(resolveWorkspace(def.defaultOrganizationId, def.defaultProgramId)?.id, 25);
  assert.equal(resolveWorkspace("org-hope-community-ngo", def.defaultProgramId), undefined);
  assert.equal(resolveWorkspace(def.defaultOrganizationId, "prog-uc99"), undefined);
});

test("filters: model, category, group, org type, query in EN and JA, clear", () => {
  assert.equal(filterUseCases(EMPTY_FILTERS).length, 65);
  assert.equal(filterUseCases({ ...EMPTY_FILTERS, modelId: "disaster_relief" }).length, 7);
  assert.ok(filterUseCases({ ...EMPTY_FILTERS, category: "food" }).every((x) => x.assistanceCategory === "food"));
  assert.ok(filterUseCases({ ...EMPTY_FILTERS, beneficiaryGroup: "students" }).length > 0);
  assert.deepEqual(filterUseCases({ ...EMPTY_FILTERS, organizationType: "foundation" }).map((x) => x.id), [17, 19]);
  assert.equal(filterUseCases({ ...EMPTY_FILTERS, query: "flood" })[0]?.id, 59);
  assert.equal(filterUseCases({ ...EMPTY_FILTERS, query: "洪水" })[0]?.id, 59);
  assert.equal(filterUseCases({ ...EMPTY_FILTERS, query: "UC25" })[0]?.id, 25);
  assert.equal(filterUseCases({ ...EMPTY_FILTERS, query: "zzzz" }).length, 0);
});
