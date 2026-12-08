// レポートの状態管理（変更要求 v1.1 §24）。Draft → Under Review → Approved → Published → Archived。
// 承認済み・公開済みは直接変更せず、新しい Revision（Draft）として編集する。公開時に集計結果を Snapshot として保存する。
import type { ViewKind } from "../dashboard/config.ts";
import { Repository, newId } from "../repository/repository.ts";
import { AUDIT, logAudit } from "../audit/audit.ts";
import type { Dimension, Lang, Report, ReportBranding, ReportExport, ReportStatus, ReportVersion, ReportAccess, RenderedDoc } from "./types.ts";
import { getPreset, getTemplate } from "./catalog.ts";
import type { BlockSpec, ReportPeriod } from "./types.ts";
import type { MetricId } from "../metrics/metrics.ts";

export const REPORTS = "reports";
export const VERSIONS = "report_versions";
export const EXPORTS = "report_exports";
export const SCHEDULES = "report_schedules";
export const ACCESS = "report_access";

export type ReportAction =
  | "create" | "edit" | "save_draft" | "duplicate" | "submit" | "approve" | "request_changes" | "publish" | "archive" | "export" | "view" | "share";

const EDITORS: ReadonlySet<ViewKind> = new Set(["admin", "finance", "program", "platform_admin"]);
const APPROVERS: ReadonlySet<ViewKind> = new Set(["admin", "platform_admin"]);
const READERS: ReadonlySet<ViewKind> = new Set(["admin", "finance", "program", "operations", "donor", "auditor", "platform_admin"]);

// 状態と役割から実行できる操作を決める（画面の表示制御とサーバー側の検証で同じ関数を使う）。
export function canDo(view: ViewKind, action: ReportAction, status: ReportStatus | null): boolean {
  switch (action) {
    case "create": case "duplicate": return EDITORS.has(view);
    case "edit": case "save_draft": return EDITORS.has(view) && (status === "draft" || status === null);
    case "submit": return EDITORS.has(view) && status === "draft";
    case "approve": case "request_changes": return APPROVERS.has(view) && status === "under_review";
    case "publish": return APPROVERS.has(view) && status === "approved";
    case "archive": return APPROVERS.has(view) && (status === "published" || status === "approved" || status === "draft");
    case "share": return EDITORS.has(view) && status !== null && status !== "archived";
    case "view": return READERS.has(view) && (view !== "donor" || status === "published");
    case "export": return READERS.has(view) && (view !== "donor" || status === "published");
  }
}

// 承認済み・公開済みを変更したいときは新しい Revision を作る。
export function canRevise(view: ViewKind, status: ReportStatus): boolean {
  return EDITORS.has(view) && (status === "approved" || status === "published");
}

export interface ReportContext {
  organizationId: string;
  programId: string;
  useCaseId: number;
  userName: string;
  now: Date;
  language: Lang;
  title: string;
  branding: ReportBranding;
  defaultMetrics: MetricId[];
  defaultDimension: Dimension;
}

const DEFAULT_PERIOD: ReportPeriod = { preset: "all" };

export function newReport(ctx: ReportContext, blocks: Omit<BlockSpec, "id">[], opts: { templateId: string | null; presetId: string | null; period?: ReportPeriod; metrics?: MetricId[] }): Report {
  const at = ctx.now.toISOString();
  return {
    id: newId("rep", ctx.now), organizationId: ctx.organizationId, programId: ctx.programId, useCaseId: ctx.useCaseId,
    title: ctx.title, subtitle: "", author: ctx.userName, language: ctx.language, status: "draft", period: opts.period ?? DEFAULT_PERIOD,
    filters: { region: null, mccGroup: null }, metrics: opts.metrics ?? ctx.defaultMetrics, dimension: ctx.defaultDimension,
    blocks: blocks.map((b, i) => ({ ...b, id: `b${i + 1}-${ctx.now.getTime().toString(36)}` })), branding: ctx.branding,
    templateId: opts.templateId, presetId: opts.presetId, mode: "live", revision: 1, parentId: null,
    createdBy: ctx.userName, approvedBy: null, createdAt: at, updatedAt: at, reviewNote: "",
  };
}

export function reportFromTemplate(ctx: ReportContext, templateId: string): Report {
  const t = getTemplate(templateId);
  if (!t) throw new RangeError(`Unknown template ${templateId}`);
  const preset = getPreset(ctx.useCaseId);
  const usePreset = preset && (preset.reportTemplateId === templateId || preset.extraTemplateIds.includes(templateId));
  return newReport({ ...ctx, defaultMetrics: usePreset ? preset.defaultMetrics : t.metrics, defaultDimension: usePreset ? preset.defaultDimension : ctx.defaultDimension }, t.blocks, {
    templateId, presetId: usePreset ? preset.id : null, metrics: usePreset ? preset.defaultMetrics : t.metrics,
  });
}

export function blankReport(ctx: ReportContext): Report {
  return newReport(ctx, [{ type: "cover" }, { type: "kpi_summary" }, { type: "notes", text: "" }], { templateId: null, presetId: null });
}

export class ReportError extends Error {}

function audit(repo: Repository, r: Report, userName: string, action: string, detail = "") {
  logAudit(repo, { programId: r.programId, userId: userName, userName, action, target: r.id, detail: detail || r.title });
}

function save(repo: Repository, r: Report, now: Date): Report {
  return repo.put<Report>(REPORTS, { ...r, updatedAt: now.toISOString() });
}

export function createAndSave(repo: Repository, view: ViewKind, r: Report): Report {
  if (!canDo(view, "create", null)) throw new ReportError("forbidden: create");
  const saved = repo.put<Report>(REPORTS, r);
  audit(repo, saved, saved.createdBy, "report.create");
  return saved;
}

export function updateDraft(repo: Repository, view: ViewKind, r: Report, userName: string, now: Date): Report {
  const current = repo.get<Report>(REPORTS, r.id);
  if (!current) throw new ReportError("not found");
  if (!canDo(view, "edit", current.status)) throw new ReportError("forbidden: edit (only drafts can be edited; create a revision instead)");
  const saved = save(repo, { ...r, status: "draft", organizationId: current.organizationId, id: current.id, revision: current.revision, mode: "live" }, now);
  audit(repo, saved, userName, "report.save_draft");
  return saved;
}

export function duplicateReport(repo: Repository, view: ViewKind, id: string, userName: string, now: Date): Report {
  const src = repo.get<Report>(REPORTS, id);
  if (!src) throw new ReportError("not found");
  if (!canDo(view, "duplicate", src.status)) throw new ReportError("forbidden: duplicate");
  const copy: Report = { ...src, id: newId("rep", now), title: `${src.title} (copy)`, status: "draft", mode: "live", revision: 1, parentId: null, approvedBy: null, createdBy: userName, createdAt: now.toISOString(), updatedAt: now.toISOString(), reviewNote: "" };
  repo.put<Report>(REPORTS, copy);
  audit(repo, copy, userName, "report.duplicate", `from ${src.id}`);
  return copy;
}

export function transition(repo: Repository, view: ViewKind, id: string, action: "submit" | "approve" | "request_changes" | "archive", userName: string, now: Date, note = ""): Report {
  const r = repo.get<Report>(REPORTS, id);
  if (!r) throw new ReportError("not found");
  if (!canDo(view, action, r.status)) throw new ReportError(`forbidden: ${action} from ${r.status}`);
  const next: Record<typeof action, ReportStatus> = { submit: "under_review", approve: "approved", request_changes: "draft", archive: "archived" };
  const saved = save(repo, { ...r, status: next[action], approvedBy: action === "approve" ? userName : action === "request_changes" ? null : r.approvedBy, reviewNote: action === "request_changes" ? note : r.reviewNote }, now);
  audit(repo, saved, userName, `report.${action}`, note);
  return saved;
}

// 公開: 集計結果を Snapshot として固定する。以後、新しい決済・取消があっても公開済みの数値は変わらない。
export function publish(repo: Repository, view: ViewKind, id: string, doc: RenderedDoc, userName: string, now: Date): { report: Report; version: ReportVersion } {
  const r = repo.get<Report>(REPORTS, id);
  if (!r) throw new ReportError("not found");
  if (!canDo(view, "publish", r.status)) throw new ReportError(`forbidden: publish from ${r.status}`);
  const versionNumber = repo.list<ReportVersion>(VERSIONS).filter((v) => v.reportId === r.id || (r.parentId !== null && v.reportId === r.parentId)).length + 1;
  const version: ReportVersion = {
    id: newId("ver", now), organizationId: r.organizationId, reportId: r.id, programId: r.programId, versionNumber,
    doc: JSON.parse(JSON.stringify(doc)) as RenderedDoc, filters: r.filters, period: r.period, language: r.language,
    approvedBy: r.approvedBy, createdBy: r.createdBy, generatedAt: doc.generatedAt, publishedAt: now.toISOString(),
  };
  repo.put<ReportVersion>(VERSIONS, version);
  const report = save(repo, { ...r, status: "published", mode: "snapshot" }, now);
  audit(repo, report, userName, "report.publish", `v${versionNumber}`);
  return { report, version };
}

export function latestVersion(repo: Repository, reportId: string): ReportVersion | undefined {
  return repo.list<ReportVersion>(VERSIONS).filter((v) => v.reportId === reportId).sort((a, b) => b.versionNumber - a.versionNumber)[0];
}

export function createRevision(repo: Repository, view: ViewKind, id: string, userName: string, now: Date): Report {
  const r = repo.get<Report>(REPORTS, id);
  if (!r) throw new ReportError("not found");
  if (!canRevise(view, r.status)) throw new ReportError("forbidden: revise");
  const rev: Report = { ...r, id: newId("rep", now), status: "draft", mode: "live", revision: r.revision + 1, parentId: r.parentId ?? r.id, approvedBy: null, createdBy: userName, createdAt: now.toISOString(), updatedAt: now.toISOString(), reviewNote: "" };
  repo.put<Report>(REPORTS, rev);
  audit(repo, rev, userName, "report.revise", `from ${r.id}`);
  return rev;
}

export function recordExport(repo: Repository, r: Report, format: ReportExport["format"], userName: string, now: Date, versionId: string | null): ReportExport {
  const e = repo.put<ReportExport>(EXPORTS, {
    id: newId("exp", now), organizationId: r.organizationId, programId: r.programId, reportId: r.id, reportVersionId: versionId,
    title: r.title, format, exportedBy: userName, exportedAt: now.toISOString(), fromSnapshot: versionId !== null,
  });
  audit(repo, r, userName, `report.export.${format}`, versionId ? "snapshot" : "live");
  return e;
}

export function shareReport(repo: Repository, view: ViewKind, r: Report, userId: string, level: ReportAccess["accessLevel"], expiresAt: string | null, userName: string, now: Date): ReportAccess {
  if (!canDo(view, "share", r.status)) throw new ReportError("forbidden: share");
  const a = repo.put<ReportAccess>(ACCESS, { id: `${r.id}:${userId}`, organizationId: r.organizationId, reportId: r.id, userId, accessLevel: level, expiresAt });
  audit(repo, r, userName, "report.share", `${userId}:${level}`);
  void now;
  return a;
}

// 共有されたレポートに、期限内のアクセス権があるか。
export function hasAccess(repo: Repository, reportId: string, userId: string, now: Date): ReportAccess | undefined {
  const a = repo.get<ReportAccess>(ACCESS, `${reportId}:${userId}`);
  return a && (a.expiresAt === null || Date.parse(a.expiresAt) > now.getTime()) ? a : undefined;
}

export { AUDIT };
