// 定期レポートの「シミュレーション」（v1.1 §26）。実際のバックグラウンド実行・メール送信は行わない。
// Run Now でレポートを生成し、レビュー必須ならレビュー待ち、そうでなければ下書きとして保存し、出力履歴に記録する。
import type { ViewKind } from "../dashboard/config.ts";
import { Repository, newId } from "../repository/repository.ts";
import { logAudit } from "../audit/audit.ts";
import type { Report, ReportSchedule } from "./types.ts";
import { SCHEDULES, ReportError, canDo, createAndSave, recordExport, reportFromTemplate } from "./lifecycle.ts";
import type { ReportContext } from "./lifecycle.ts";

const STEP_DAYS: Record<ReportSchedule["frequency"], number> = { daily: 1, weekly: 7, monthly: 30, quarterly: 91, annually: 365 };

export const nextRun = (from: Date, f: ReportSchedule["frequency"]): string => new Date(from.getTime() + STEP_DAYS[f] * 86_400_000).toISOString();

export function createSchedule(
  repo: Repository, view: ViewKind, programId: string,
  s: Omit<ReportSchedule, "id" | "organizationId" | "programId" | "nextRunAt" | "status">, now: Date,
): ReportSchedule {
  if (!canDo(view, "create", null)) throw new ReportError("forbidden: schedule");
  if (s.recipientUserIds.length === 0) throw new ReportError("recipients required");
  const created = repo.put<ReportSchedule>(SCHEDULES, { ...s, id: newId("sch", now), organizationId: repo.organizationId, programId, nextRunAt: nextRun(now, s.frequency), status: "active" });
  logAudit(repo, { programId, userId: s.createdBy, userName: s.createdBy, action: "schedule.create", target: created.id, detail: `${s.templateId} ${s.frequency}` });
  return created;
}

export function setScheduleStatus(repo: Repository, view: ViewKind, id: string, status: ReportSchedule["status"]): ReportSchedule {
  const s = repo.get<ReportSchedule>(SCHEDULES, id);
  if (!s) throw new ReportError("not found");
  if (!canDo(view, "create", null)) throw new ReportError("forbidden: schedule");
  return repo.put<ReportSchedule>(SCHEDULES, { ...s, status });
}

export function runScheduleNow(repo: Repository, view: ViewKind, id: string, ctx: ReportContext, now: Date): Report {
  const s = repo.get<ReportSchedule>(SCHEDULES, id);
  if (!s) throw new ReportError("not found");
  if (!canDo(view, "create", null)) throw new ReportError("forbidden: schedule");
  const base = reportFromTemplate({ ...ctx, language: s.language, now }, s.templateId);
  const draft: Report = { ...base, period: s.period, status: s.reviewRequired ? "under_review" : "draft", title: `${base.title} (scheduled ${now.toISOString().slice(0, 10)})` };
  const saved = createAndSave(repo, view, draft);
  recordExport(repo, saved, s.outputFormat, `${ctx.userName} (schedule)`, now, null);
  repo.put<ReportSchedule>(SCHEDULES, { ...s, nextRunAt: nextRun(now, s.frequency) });
  logAudit(repo, { programId: s.programId, userId: ctx.userName, userName: ctx.userName, action: "schedule.run", target: s.id, detail: `${saved.id} (simulated, no email sent)` });
  return saved;
}
