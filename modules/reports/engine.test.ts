import test from "node:test";
import assert from "node:assert/strict";
import { MemoryStore, Repository } from "../repository/repository.ts";
import { generateProgramData } from "../demo/program-data.ts";
import { loadDataset, recordAction, demoBeneficiaryId } from "../demo/live.ts";
import { computeMetrics } from "../metrics/metrics.ts";
import { formatRM } from "../money/money.ts";
import { renderReport, resolvePeriod, breakdown } from "./engine.ts";
import type { RenderContext } from "./engine.ts";
import { ALL_TEMPLATES, getTemplate } from "./catalog.ts";
import { ReportError, blankReport, canDo, createAndSave, createRevision, duplicateReport, hasAccess, latestVersion, publish, reportFromTemplate, shareReport, transition, updateDraft } from "./lifecycle.ts";
import type { ReportContext } from "./lifecycle.ts";
import type { ReportBranding, Element } from "./types.ts";

const ORG = "org-community-care-corporation", PROG = "prog-uc01";
const branding: ReportBranding = { displayName: "Community Care Corporation", logoText: "CC", logoDataUrl: null, sponsorName: "", primaryColor: "#397D71", header: "", footer: "Community Care", confidentialityNotice: "Confidential demo", coverDesign: "band" };
const NOW = new Date("2026-12-09T03:00:00Z");
const rctx = (over: Partial<ReportContext> = {}): ReportContext => ({ organizationId: ORG, programId: PROG, useCaseId: 1, userName: "Aisha Rahman", now: NOW, language: "en", title: "Food Assistance Report", branding, defaultMetrics: ["assistance_issued", "net_utilization"], defaultDimension: "month", ...over });
const ectx = (over: Partial<RenderContext> = {}): RenderContext => ({ lang: "en", orgName: "Community Care Corporation", programName: "Food Assistance", useCaseName: "Food Assistance", modelId: "corporate_csr", modelName: "Corporate CSR", groupName: "Low-income households", view: "admin", audit: [], now: NOW, ...over });
const kpi = (els: Element[], id: string) => { for (const e of els) if (e.kind === "kpis") { const f = e.items.find((i) => i.id === id); if (f) return f; } return undefined; };

test("every one of the 43 templates renders for a program without throwing, in both languages", () => {
  const data = generateProgramData(1);
  for (const t of ALL_TEMPLATES) {
    for (const lang of ["en", "ja"] as const) {
      const r = { ...reportFromTemplate(rctx({ language: lang }), t.id), language: lang };
      const doc = renderReport(r, data, ectx({ lang }));
      assert.ok(doc.elements.length >= 2, `${t.id}/${lang}`);
      assert.equal(doc.elements[0].kind, "cover");
    }
  }
});

test("report KPI values equal the dashboard's for the same conditions (net utilization, funding)", () => {
  const data = generateProgramData(1);
  const m = computeMetrics(data);
  const r = reportFromTemplate(rctx(), "rc03");
  const doc = renderReport(r, data, ectx());
  assert.equal(kpi(doc.elements, "funding_received")?.value, formatRM(m.funding_received!));
  assert.equal(kpi(doc.elements, "net_utilization")?.value, formatRM(m.net_utilization!));
  // region filter matches the dashboard's filtered metrics too
  const rf = { ...r, filters: { region: "Klang", mccGroup: null } };
  const m2 = computeMetrics(data, { fromMs: null, toMs: null, region: "Klang", mccGroup: null });
  assert.equal(kpi(renderReport(rf, data, ectx()).elements, "assistance_issued")?.value, formatRM(m2.assistance_issued!));
});

test("Japanese report has Japanese labels independent of anything else", () => {
  const data = generateProgramData(25);
  const r = { ...reportFromTemplate(rctx({ useCaseId: 25, language: "ja" }), "rm-gov-subsidy"), language: "ja" as const };
  const doc = renderReport(r, data, ectx({ lang: "ja", modelId: "government" }));
  const text = JSON.stringify(doc);
  assert.ok(/MCC別内訳|補助金|純利用額/.test(text));
  assert.ok(doc.scope[0].startsWith("組織"));
});

test("period presets resolve in Asia/Kuala_Lumpur", () => {
  const asOf = "2026-12-08T04:00:00.000Z"; // 2026-12-08 12:00 MYT (Tuesday)
  const today = resolvePeriod({ preset: "today" }, asOf);
  assert.equal(new Date(today.fromMs!).toISOString(), "2026-12-07T16:00:00.000Z");
  assert.equal(resolvePeriod({ preset: "this_week" }, asOf).label, "2026-12-07 – 2026-12-13");
  assert.equal(resolvePeriod({ preset: "last_month" }, asOf).label, "2026-11-01 – 2026-11-30");
  assert.equal(resolvePeriod({ preset: "last_quarter" }, asOf).label, "2026-07-01 – 2026-09-30");
  assert.equal(resolvePeriod({ preset: "ytd" }, asOf).label, "2026-01-01 – 2026-12-08");
  assert.equal(resolvePeriod({ preset: "all" }, asOf).fromMs, null);
});

test("breakdown rows sum to the KPI and donors get small-group suppression and no row-level tables", () => {
  const data = generateProgramData(1);
  const b = breakdown(data, { fromMs: null, toMs: null, region: null, mccGroup: null }, "month", ["net_utilization"], { programName: "p", groupName: "g", lang: "en", suppress: false });
  assert.equal(b.rows.reduce((a, r) => a + (r.values[0] ?? 0), 0), computeMetrics(data).net_utilization);
  const donor = renderReport({ ...reportFromTemplate(rctx(), "rc05") }, data, ectx({ view: "donor" }));
  assert.ok(!donor.elements.some((e) => e.kind === "table" && e.id === "credits"));
  assert.ok(donor.elements.some((e) => e.kind === "notice"));
  const fin = renderReport({ ...reportFromTemplate(rctx(), "rc05") }, data, ectx({ view: "admin" }));
  assert.ok(fin.elements.some((e) => e.kind === "table" && e.id === "credits"));
});

test("lifecycle: draft -> review -> approved -> published; permissions and revision rules", () => {
  const repo = new Repository(new MemoryStore(), ORG);
  const data = generateProgramData(1);
  const r = createAndSave(repo, "admin", reportFromTemplate(rctx(), "rc02"));
  assert.throws(() => createAndSave(repo, "donor", reportFromTemplate(rctx(), "rc02")), ReportError);
  assert.throws(() => transition(repo, "program", r.id, "approve", "x", NOW), ReportError); // not under review
  transition(repo, "program", r.id, "submit", "Priya", NOW);
  assert.throws(() => updateDraft(repo, "program", { ...r, title: "x" }, "Priya", NOW), ReportError); // locked while under review
  assert.throws(() => transition(repo, "program", r.id, "approve", "Priya", NOW), ReportError); // program manager cannot approve
  transition(repo, "admin", r.id, "approve", "Aisha", NOW);
  const doc = renderReport(r, data, ectx());
  assert.throws(() => publish(repo, "finance", r.id, doc, "x", NOW), ReportError);
  const { report, version } = publish(repo, "admin", r.id, doc, "Aisha", NOW);
  assert.equal(report.status, "published");
  assert.equal(report.mode, "snapshot");
  assert.equal(version.versionNumber, 1);
  assert.throws(() => updateDraft(repo, "admin", { ...report, title: "changed" }, "Aisha", NOW), ReportError);
  const rev = createRevision(repo, "admin", r.id, "Aisha", NOW);
  assert.equal(rev.revision, 2);
  assert.equal(rev.status, "draft");
  assert.equal(repo.get(REPORTS_KEY, r.id) !== undefined, true);
  assert.equal(canDo("donor", "view", "draft"), false);
  assert.equal(canDo("donor", "view", "published"), true);
  assert.equal(canDo("auditor", "edit", "draft"), false);
  assert.equal(canDo("beneficiary", "view", "published"), false);
  const copy = duplicateReport(repo, "admin", r.id, "Aisha", NOW);
  assert.equal(copy.status, "draft");
  assert.equal(copy.revision, 1);
});
const REPORTS_KEY = "reports";

test("published snapshot stays unchanged after a new payment, while the live report updates", () => {
  const repo = new Repository(new MemoryStore(), ORG);
  const r = createAndSave(repo, "admin", reportFromTemplate(rctx(), "rc03"));
  transition(repo, "admin", r.id, "submit", "A", NOW);
  transition(repo, "admin", r.id, "approve", "A", NOW);
  const before = renderReport(r, loadDataset(repo, 1), ectx());
  publish(repo, "admin", r.id, before, "A", NOW);
  const ben = demoBeneficiaryId(PROG, "demo-a");
  const t0 = new Date("2026-12-09T05:00:00Z");
  recordAction(repo, PROG, { kind: "issue", beneficiaryId: ben, amountSen: 20000, creditId: "c-live" }, t0);
  recordAction(repo, PROG, { kind: "claim", creditId: "c-live" }, new Date(t0.getTime() + 1000));
  recordAction(repo, PROG, { kind: "pay", key: "p-live", beneficiaryId: ben, merchantId: "m-5411", mcc: "5411", amountSen: 5000, provider: "success" }, new Date(t0.getTime() + 2000));
  const live = renderReport(r, loadDataset(repo, 1), ectx());
  assert.notEqual(kpi(live.elements, "net_utilization")?.value, kpi(before.elements, "net_utilization")?.value);
  const snap = latestVersion(repo, r.id)!;
  assert.equal(kpi(snap.doc.elements, "net_utilization")?.value, kpi(before.elements, "net_utilization")?.value);
  assert.equal(snap.doc.elements.length, before.elements.length);
});

test("sharing respects expiry and tenant isolation", () => {
  const store = new MemoryStore();
  const repo = new Repository(store, ORG);
  const r = createAndSave(repo, "admin", reportFromTemplate(rctx(), "rc01"));
  shareReport(repo, "admin", r, "u-x", "view", "2026-12-10T00:00:00Z", "A", NOW);
  assert.ok(hasAccess(repo, r.id, "u-x", NOW));
  assert.equal(hasAccess(repo, r.id, "u-x", new Date("2026-12-11T00:00:00Z")), undefined);
  assert.equal(new Repository(store, "org-other").list("reports").length, 0);
  assert.throws(() => shareReport(repo, "donor", r, "u-y", "view", null, "A", NOW), ReportError);
});

test("blank report and unsupported dimension produce a warning instead of invented numbers", () => {
  const data = generateProgramData(1);
  const b = { ...blankReport(rctx()), blocks: [{ id: "x", type: "bar_chart" as const, dimension: "distribution_channel" as const, metrics: ["net_utilization" as const] }] };
  const doc = renderReport(b, data, ectx());
  assert.ok(doc.warnings.some((w) => /Distribution Channel/.test(w)));
  assert.ok(!doc.elements.some((e) => e.kind === "chart"));
  assert.ok(getTemplate("rc01"));
});

import { createSchedule, runScheduleNow } from "./schedules.ts";
import { EXPORTS } from "./lifecycle.ts";
test("schedule Run Now creates a report awaiting review and an export-history entry; donors cannot schedule", () => {
  const repo = new Repository(new MemoryStore(), ORG);
  const s = createSchedule(repo, "admin", PROG, { templateId: "rc02", frequency: "monthly", period: { preset: "last_month" }, language: "ja", recipientUserIds: ["u-1"], outputFormat: "pdf", reviewRequired: true, createdBy: "Aisha" }, NOW);
  const r = runScheduleNow(repo, "admin", s.id, rctx(), NOW);
  assert.equal(r.status, "under_review");
  assert.equal(r.language, "ja");
  assert.equal(repo.list(EXPORTS).length, 1);
  assert.throws(() => createSchedule(repo, "donor", PROG, { templateId: "rc02", frequency: "weekly", period: { preset: "all" }, language: "en", recipientUserIds: ["u"], outputFormat: "csv", reviewRequired: false, createdBy: "x" }, NOW), ReportError);
});
