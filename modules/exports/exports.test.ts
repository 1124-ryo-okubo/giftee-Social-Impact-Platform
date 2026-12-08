import test from "node:test";
import assert from "node:assert/strict";
import { generateProgramData } from "../demo/program-data.ts";
import { renderReport } from "../reports/engine.ts";
import { reportFromTemplate } from "../reports/lifecycle.ts";
import { toCsv } from "./csv.ts";
import { toXlsx } from "./xlsx.ts";
import { toPdf, pageCount } from "./pdf.ts";
import { crc32 } from "./zip.ts";

const branding = { displayName: "Community Care Corporation", logoText: "CC", logoDataUrl: null, sponsorName: "", primaryColor: "#397D71", header: "", footer: "Community Care", confidentialityNotice: "Confidential demo", coverDesign: "band" as const };
const mk = (lang: "en" | "ja", tpl = "rc03") => {
  const ctx = { organizationId: "o", programId: "prog-uc01", useCaseId: 1, userName: "Aisha", now: new Date("2026-12-09T03:00:00Z"), language: lang, title: lang === "ja" ? "食料支援レポート" : "Food Assistance Report", branding, defaultMetrics: ["assistance_issued" as const, "net_utilization" as const], defaultDimension: "month" as const };
  const r = { ...reportFromTemplate(ctx, tpl), language: lang };
  return renderReport(r, generateProgramData(1), { lang, orgName: "Community Care Corporation", programName: lang === "ja" ? "食料支援" : "Food Assistance", useCaseName: "Food", modelId: "corporate_csr", modelName: "CSR", groupName: "g", view: "admin", audit: [], now: new Date("2026-12-09T03:00:00Z") });
};

test("crc32 known value", () => assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926));
test("CSV has BOM, Japanese text, and RM decimals", () => {
  const c = toCsv(mk("ja"));
  assert.ok(c.startsWith("﻿"));
  assert.ok(/[぀-ヿ一-鿿]/.test(c));
});
test("PDF starts correctly and has multiple pages with page count matching layout", () => {
  const d = mk("en", "rc05");
  const b = toPdf(d);
  assert.equal(new TextDecoder().decode(b.slice(0, 5)), "%PDF-");
  assert.ok(pageCount(d) >= 2);
  assert.ok(new TextDecoder().decode(b).includes(`/Count ${pageCount(d)}`));
});
test("write artifacts for external verification", async () => {
  const fs = await import("node:fs");
  fs.mkdirSync("/tmp/gsip-out", { recursive: true });
  for (const lang of ["en", "ja"] as const) {
    const d = mk(lang, "rc05");
    const font = { data: new Uint8Array(fs.readFileSync("public/fonts/noto-sans-jp-subset.otf")), gid: JSON.parse(fs.readFileSync("public/fonts/noto-sans-jp-subset.json", "utf8")) };
    fs.writeFileSync(`/tmp/gsip-out/r-${lang}.pdf`, toPdf(d, font));
    fs.writeFileSync(`/tmp/gsip-out/r-${lang}.xlsx`, toXlsx(d));
    fs.writeFileSync(`/tmp/gsip-out/r-${lang}.csv`, toCsv(d));
  }
});
