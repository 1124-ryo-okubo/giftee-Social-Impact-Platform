// レポートの共通型（変更要求 v1.1 §18〜§26・§30）。
import type { Bilingual } from "../catalog/catalog.ts";
import type { MetricId } from "../metrics/metrics.ts";
import type { CategoryGroup } from "../mcc/mcc.ts";
import type { OrgRecord } from "../repository/repository.ts";

export type Lang = "en" | "ja";

export type BlockType =
  | "cover" | "executive_summary" | "kpi_summary" | "text" | "data_table" | "bar_chart" | "line_chart"
  | "donut_chart" | "stacked_chart" | "funding_waterfall" | "distribution_funnel" | "program_breakdown"
  | "mcc_breakdown" | "beneficiary_overview" | "impact_outcomes" | "finance_appendix" | "audit_appendix"
  | "notes" | "methodology";

export type TableId = "funding" | "credits" | "beneficiaries" | "transactions" | "mcc" | "monthly" | "expiry" | "reconciliation" | "sources";

export type Dimension =
  | "program" | "funding_source" | "month" | "week" | "mcc_category" | "merchant" | "region"
  | "beneficiary_group" | "distribution_channel" | "claim_status" | "payment_status";

export interface BlockSpec {
  id: string;
  type: BlockType;
  title?: string; // ユーザーが自由入力した見出し（翻訳しない）
  text?: string; // text / notes / executive_summary の追記
  metrics?: MetricId[];
  table?: TableId;
  dimension?: Dimension;
}

export type ReportStatus = "draft" | "under_review" | "approved" | "published" | "archived";
export type PeriodPreset =
  | "today" | "yesterday" | "this_week" | "last_week" | "this_month" | "last_month"
  | "this_quarter" | "last_quarter" | "this_year" | "ytd" | "all" | "custom";

export interface ReportPeriod { preset: PeriodPreset; from?: string; to?: string } // from/to は YYYY-MM-DD（MYT）

export interface ReportFilters { region: string | null; mccGroup: CategoryGroup | null }

export interface ReportBranding {
  displayName: string;
  logoText: string;
  logoDataUrl: string | null;
  sponsorName: string;
  primaryColor: string;
  header: string;
  footer: string;
  confidentialityNotice: string;
  coverDesign: "band" | "plain";
}

export interface Report extends OrgRecord {
  programId: string;
  useCaseId: number;
  title: string;
  subtitle: string;
  author: string;
  language: Lang; // 画面言語とは独立
  status: ReportStatus;
  period: ReportPeriod;
  filters: ReportFilters;
  metrics: MetricId[];
  dimension: Dimension;
  blocks: BlockSpec[];
  branding: ReportBranding;
  templateId: string | null;
  presetId: string | null;
  mode: "live" | "snapshot"; // 公開後は snapshot
  revision: number;
  parentId: string | null;
  createdBy: string;
  approvedBy: string | null;
  createdAt: string;
  updatedAt: string;
  reviewNote: string;
}

export interface ReportTemplate {
  id: string;
  kind: "common" | "model";
  businessModelId: string | null;
  category: string; // TemplateCategory
  name: Bilingual;
  description: Bilingual;
  audience: Bilingual;
  frequency: "daily" | "weekly" | "monthly" | "quarterly" | "annually";
  blocks: Omit<BlockSpec, "id">[];
  metrics: MetricId[];
  limitation: Bilingual | null; // 取得できないデータがある場合の明示
}

export interface ReportPreset {
  id: string;
  useCaseId: number;
  reportTemplateId: string;
  extraTemplateIds: string[];
  defaultMetrics: MetricId[];
  defaultDimension: Dimension;
  defaultFilters: ReportFilters;
  titleEn: string;
  titleJa: string;
}

// 描画済みドキュメント（プレビュー・PDF・XLSX・CSV が共通で使う中間表現）
export type CellType = "text" | "money" | "count" | "rate" | "date";
export interface Column { key: string; label: string; type: CellType }
export type Cell = string | number | null;

export type Element =
  | { kind: "cover"; title: string; subtitle: string; org: string; program: string; period: string; generated: string; author: string; logoText: string; color: string; design: "band" | "plain"; confidential: string; sponsor: string }
  | { kind: "heading"; text: string }
  | { kind: "text"; text: string }
  | { kind: "notice"; text: string }
  | { kind: "kpis"; items: { id: string; label: string; value: string; raw: number | null; note: string }[] }
  | { kind: "table"; id: string; title: string; columns: Column[]; rows: Cell[][]; totals: Cell[] | null }
  | { kind: "chart"; id: string; title: string; chartType: "bar" | "line" | "donut" | "stacked" | "funnel" | "waterfall"; unit: "money" | "count"; rows: { label: string; value: number; display: string }[] };

export interface RenderedDoc {
  lang: Lang;
  title: string;
  elements: Element[];
  warnings: string[];
  scope: string[]; // Data Scope Summary
  metricRows: { id: string; name: string; value: number | null; unit: string; definition: string; formula: string; basis: string }[];
  generatedAt: string;
  confidential: string;
  footer: string;
  header: string;
  color: string;
}

export interface ReportVersion extends OrgRecord {
  reportId: string;
  versionNumber: number;
  doc: RenderedDoc;
  filters: ReportFilters;
  period: ReportPeriod;
  language: Lang;
  approvedBy: string | null;
  createdBy: string;
  generatedAt: string;
  publishedAt: string;
  programId: string;
}

export interface ReportExport extends OrgRecord {
  reportId: string;
  reportVersionId: string | null;
  title: string;
  format: "pdf" | "xlsx" | "csv" | "print";
  exportedBy: string;
  exportedAt: string;
  fromSnapshot: boolean;
  programId: string;
}

export interface ReportSchedule extends OrgRecord {
  programId: string;
  templateId: string;
  frequency: "daily" | "weekly" | "monthly" | "quarterly" | "annually";
  period: ReportPeriod;
  language: Lang;
  recipientUserIds: string[];
  outputFormat: "pdf" | "xlsx" | "csv";
  reviewRequired: boolean;
  nextRunAt: string;
  status: "active" | "paused";
  createdBy: string;
}

export interface ReportAccess extends OrgRecord {
  reportId: string;
  userId: string;
  accessLevel: "view" | "review" | "download";
  expiresAt: string | null;
}
