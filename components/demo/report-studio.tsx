"use client";

import { useMemo, useState } from "react";
import { ALL_TEMPLATES, BLOCK_TITLES, CATEGORY_LABELS, DIMENSION_LABELS, DIMENSION_SUPPORT, TABLE_TITLES, TEMPLATE_CATEGORIES, getPreset, getTemplate, templatesFor } from "../../modules/reports/catalog.ts";
import { renderReport } from "../../modules/reports/engine.ts";
import { ACCESS, EXPORTS, REPORTS, SCHEDULES, VERSIONS, ReportError, blankReport, canDo, canRevise, createAndSave, createRevision, duplicateReport, hasAccess, latestVersion, publish, recordExport, reportFromTemplate, shareReport, transition, updateDraft } from "../../modules/reports/lifecycle.ts";
import type { ReportContext } from "../../modules/reports/lifecycle.ts";
import { createSchedule, runScheduleNow, setScheduleStatus } from "../../modules/reports/schedules.ts";
import type { BlockType, Dimension, PeriodPreset, Report, ReportAccess, ReportExport, ReportSchedule, ReportStatus, ReportVersion, TableId } from "../../modules/reports/types.ts";
import { METRIC_DEFINITIONS } from "../../modules/metrics/metrics.ts";
import type { MetricId } from "../../modules/metrics/metrics.ts";
import { MCC_MASTER } from "../../modules/mcc/mcc.ts";
import type { CategoryGroup } from "../../modules/mcc/mcc.ts";
import { REGIONS } from "../../modules/demo/program-data.ts";
import { pageCount } from "../../modules/exports/pdf.ts";
import { DocView } from "./doc-view.tsx";
import { exportDoc } from "./downloads.ts";
import { useProgram } from "./ctx.tsx";
import type { ProgramCtx } from "./ctx.tsx";

const inp = "mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm";
const btn = "rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium disabled:opacity-40";
const btnP = "rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white disabled:opacity-40";
const PERIODS: PeriodPreset[] = ["all", "today", "yesterday", "this_week", "last_week", "this_month", "last_month", "this_quarter", "last_quarter", "this_year", "ytd", "custom"];
const PERIOD_LABEL: Record<PeriodPreset, [string, string]> = {
  all: ["All time", "全期間"], today: ["Today", "今日"], yesterday: ["Yesterday", "昨日"], this_week: ["This week", "今週"], last_week: ["Last week", "先週"],
  this_month: ["This month", "今月"], last_month: ["Last month", "先月"], this_quarter: ["This quarter", "今四半期"], last_quarter: ["Last quarter", "前四半期"],
  this_year: ["This year", "今年"], ytd: ["Year to date", "年初来"], custom: ["Custom range", "期間を指定"],
};
const STATUS_LABEL: Record<ReportStatus, [string, string]> = {
  draft: ["Draft", "下書き"], under_review: ["Under Review", "レビュー中"], approved: ["Approved", "承認済み"], published: ["Published", "公開済み"], archived: ["Archived", "アーカイブ"],
};
const STATUS_TONE: Record<ReportStatus, string> = { draft: "bg-sand", under_review: "bg-amber-100", approved: "bg-primary-tint", published: "bg-primary text-white", archived: "bg-line" };
const SUBS = ["templates", "saved", "shared", "schedules", "exports"] as const;

export function makeReportContext(p: ProgramCtx, title: string, language: "en" | "ja"): ReportContext {
  const preset = getPreset(p.def.id);
  return {
    organizationId: p.repo.organizationId, programId: p.def.defaultProgramId, useCaseId: p.def.id, userName: p.user.name, now: new Date(), language, title,
    branding: { displayName: p.brand.displayName, logoText: p.brand.logoText, logoDataUrl: p.brand.logoDataUrl, sponsorName: p.brand.sponsorName, primaryColor: p.brand.accentColor, header: "", footer: p.brand.reportFooter, confidentialityNotice: p.brand.confidentialityNotice, coverDesign: "band" },
    defaultMetrics: preset?.defaultMetrics ?? ["assistance_issued", "net_utilization"], defaultDimension: preset?.defaultDimension ?? "month",
  };
}

export function StatusBadge({ status, tt }: { status: ReportStatus; tt: ProgramCtx["tt"] }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_TONE[status]}`} data-testid="report-status">{tt(...STATUS_LABEL[status])}</span>;
}

export function ReportStudio({ sub }: { sub: string | undefined }) {
  const p = useProgram();
  const { tt, base } = p;
  const tabs: [string | undefined, string][] = [
    [undefined, tt("Overview", "概要")], ["templates", tt("Templates", "テンプレート")], ["saved", tt("My reports", "保存済み")], ["shared", tt("Shared with me", "共有されたレポート")],
    ["schedules", tt("Schedules", "定期レポート")], ["exports", tt("Export history", "出力履歴")],
  ];
  return (
    <section aria-labelledby="rs-title">
      <h2 id="rs-title" className="text-xl font-bold">Report Studio</h2>
      <p className="text-sm text-muted">{tt("Build, review, publish and export reports. Numbers come from the same data as the dashboard.", "レポートの作成・レビュー・公開・出力。数値はダッシュボードと同じデータから作られます。")}</p>
      <nav className="mt-3 flex flex-wrap gap-2" aria-label="Report Studio">
        {tabs.map(([k, label]) => {
          const on = (sub ?? undefined) === k || (k === "saved" && sub !== undefined && !(SUBS as readonly string[]).includes(sub) && sub !== "new");
          return <a key={label} href={`${base}/reports${k ? `/${k}` : ""}`} className={`rounded-full border px-3 py-1 text-sm ${on ? "border-primary bg-primary text-white" : "border-line bg-white"}`}>{label}</a>;
        })}
      </nav>
      <div className="mt-4">
        {sub === undefined ? <Home /> : sub === "templates" ? <Templates /> : sub === "saved" ? <Saved /> : sub === "shared" ? <Shared /> : sub === "schedules" ? <Schedules /> : sub === "exports" ? <Exports /> : sub === "new" ? <Wizard /> : <Editor id={sub} />}
      </div>
    </section>
  );
}

function Home() {
  const p = useProgram();
  const { tt, base, repo, def, locale } = p;
  const reports = repo.list<Report>(REPORTS).filter((r) => r.programId === def.defaultProgramId);
  const preset = getPreset(def.id);
  const rec = preset ? getTemplate(preset.reportTemplateId) : undefined;
  const canMake = canDo(p.user.view, "create", null);
  function create(templateId: string | null) {
    const ctx = makeCtxFor(p, templateId ? getTemplate(templateId)!.name[locale] : tt("Untitled report", "無題のレポート"));
    try {
      const r = createAndSave(repo, p.user.view, templateId ? reportFromTemplate(ctx, templateId) : blankReport(ctx));
      window.location.href = `${base}/reports/${r.id}`;
    } catch (e) { alert(e instanceof Error ? e.message : String(e)); }
  }
  return (
    <div className="space-y-4">
      {!canMake ? <p className="rounded-xl bg-sand px-4 py-2 text-sm" data-testid="rs-readonly">{tt("Your role can view published reports but cannot create them.", "このロールは公開済みレポートの閲覧のみ可能で、作成はできません。")}</p> : null}
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-4">
          <h3 className="font-semibold">{tt("Recommended for this use case", "このユースケースの推奨")}</h3>
          <p className="mt-1 text-sm text-muted">{rec ? rec.name[locale] : "-"}</p>
          <button type="button" className={`${btnP} mt-3`} disabled={!canMake || !rec} onClick={() => rec && create(rec.id)} data-testid="create-recommended">{tt("Create from recommended", "推奨テンプレートで作成")}</button>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4">
          <h3 className="font-semibold">{tt("Guided builder", "ウィザードで作成")}</h3>
          <p className="mt-1 text-sm text-muted">{tt("8 steps: purpose, period, filters, metrics, blocks, branding, preview, create.", "8ステップ: 目的・期間・フィルター・指標・ブロック・ブランド・プレビュー・作成。")}</p>
          <a href={canMake ? `${base}/reports/new` : undefined} aria-disabled={!canMake} className={`${btn} mt-3 inline-block`}>{tt("Start builder", "ウィザードを開始")}</a>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4">
          <h3 className="font-semibold">{tt("Blank report", "白紙から作成")}</h3>
          <p className="mt-1 text-sm text-muted">{tt("Start with a cover and KPI summary, then add blocks.", "表紙とKPIサマリーから始め、ブロックを追加します。")}</p>
          <button type="button" className={`${btn} mt-3`} disabled={!canMake} onClick={() => create(null)}>{tt("Create blank", "白紙を作成")}</button>
        </div>
      </div>
      <div className="rounded-2xl border border-line bg-white p-4">
        <h3 className="font-semibold">{tt("Recent reports", "最近のレポート")}</h3>
        {reports.length === 0 ? <p className="mt-1 text-sm text-muted">{tt("No reports yet for this program.", "このプログラムのレポートはまだありません。")}</p> : (
          <ul className="mt-2 divide-y divide-line text-sm">
            {[...reports].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)).slice(0, 5).map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2"><a className="underline" href={`${base}/reports/${r.id}`}>{r.title}</a><StatusBadge status={r.status} tt={tt} /></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// フックではなく単純な関数（イベントハンドラ内で呼ぶため）。
function makeCtxFor(p: ProgramCtx, title: string, language?: "en" | "ja"): ReportContext {
  return makeReportContext(p, title, language ?? p.locale);
}

function Templates() {
  const p = useProgram();
  const { tt, base, repo, locale, def } = p;
  const [cat, setCat] = useState<string>("");
  const [onlyModel, setOnlyModel] = useState(false);
  const mine = templatesFor(def.businessModelId);
  const list = (onlyModel ? mine.filter((t) => t.kind === "model") : mine).filter((t) => !cat || t.category === cat);
  const canMake = canDo(p.user.view, "create", null);
  function use(id: string) {
    const ctx = makeCtxFor(p, getTemplate(id)!.name[locale]);
    try { window.location.href = `${base}/reports/${createAndSave(repo, p.user.view, reportFromTemplate(ctx, id)).id}`; } catch (e) { alert(e instanceof Error ? e.message : String(e)); }
  }
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-semibold text-muted">{tt("Category", "カテゴリ")}
          <select className={inp} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">{tt("All", "すべて")}</option>{TEMPLATE_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]?.[locale] ?? c}</option>)}</select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={onlyModel} onChange={(e) => setOnlyModel(e.target.checked)} />{tt("Model-specific only", "このモデル専用のみ")}</label>
        <p className="pb-2 text-xs text-muted" data-testid="tpl-count">{list.length} / {mine.length} ({tt(`${ALL_TEMPLATES.length} templates in the catalog`, `カタログ全体で${ALL_TEMPLATES.length}件`)})</p>
      </div>
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {list.map((t) => (
          <li key={t.id} className="rounded-2xl border border-line bg-white p-4" data-testid={`tpl-${t.id}`}>
            <div className="flex items-start justify-between gap-2"><h3 className="font-semibold">{t.name[locale]}</h3><span className="rounded-full bg-sand px-2 py-0.5 text-xs">{t.kind === "common" ? tt("Common", "共通") : tt("Model", "モデル専用")}</span></div>
            <p className="mt-1 text-sm text-muted">{t.description[locale]}</p>
            <p className="mt-1 text-xs text-muted">{CATEGORY_LABELS[t.category]?.[locale] ?? t.category} / {t.audience[locale]} / {t.frequency}</p>
            {t.limitation ? <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-900">{t.limitation[locale]}</p> : null}
            <button type="button" className={`${btnP} mt-3`} disabled={!canMake} onClick={() => use(t.id)}>{tt("Use this template", "このテンプレートを使う")}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReportTable({ rows }: { rows: Report[] }) {
  const { tt, base } = useProgram();
  if (rows.length === 0) return <p className="rounded-2xl border border-line bg-white p-4 text-sm text-muted">{tt("Nothing here yet.", "まだありません。")}</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full text-sm"><thead className="bg-surface text-left text-xs text-muted"><tr><th className="p-2">{tt("Title", "タイトル")}</th><th>{tt("Status", "状態")}</th><th>Rev</th><th>{tt("Language", "言語")}</th><th>{tt("Updated", "更新")}</th><th>{tt("Author", "作成者")}</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-line"><td className="p-2"><a className="underline" href={`${base}/reports/${r.id}`}>{r.title}</a></td><td><StatusBadge status={r.status} tt={tt} /></td><td>{r.revision}</td><td>{r.language.toUpperCase()}</td><td>{r.updatedAt.slice(0, 16).replace("T", " ")}</td><td>{r.createdBy}</td></tr>)}</tbody></table>
    </div>
  );
}

function Saved() {
  const { repo, def, user, tt } = useProgram();
  const [status, setStatus] = useState<string>("");
  const all = repo.list<Report>(REPORTS).filter((r) => r.programId === def.defaultProgramId && canDo(user.view, "view", r.status));
  const rows = all.filter((r) => !status || r.status === status).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return (
    <div className="space-y-3">
      <label className="text-xs font-semibold text-muted">{tt("Status", "状態")}
        <select className={`${inp} max-w-xs`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">{tt("All", "すべて")}</option>{(Object.keys(STATUS_LABEL) as ReportStatus[]).map((s) => <option key={s} value={s}>{tt(...STATUS_LABEL[s])}</option>)}</select>
      </label>
      <ReportTable rows={rows} />
      {user.view === "donor" ? <p className="text-xs text-muted">{tt("Donor view lists published reports only.", "寄付者ビューでは公開済みレポートのみ表示されます。")}</p> : null}
    </div>
  );
}

function Shared() {
  const { repo, def, user, tt, version } = useProgram();
  const now = new Date();
  const rows = useMemo(() => repo.list<Report>(REPORTS).filter((r) => r.programId === def.defaultProgramId && hasAccess(repo, r.id, user.id, now)), [repo, def, user.id, version]);
  return <div className="space-y-2"><p className="text-sm text-muted">{tt(`Reports shared with ${user.name} (${user.role.en}). Switch user to see other users' shares.`, `${user.name}（${user.role.ja}）に共有されたレポート。ユーザーを切り替えると他のユーザーの共有を確認できます。`)}</p><ReportTable rows={rows} /></div>;
}

function Exports() {
  const { repo, def, tt } = useProgram();
  const rows = repo.list<ReportExport>(EXPORTS).filter((e) => e.programId === def.defaultProgramId).sort((a, b) => (a.exportedAt < b.exportedAt ? 1 : -1));
  return rows.length === 0 ? <p className="rounded-2xl border border-line bg-white p-4 text-sm text-muted">{tt("No exports yet.", "出力履歴はまだありません。")}</p> : (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white"><table className="w-full text-sm"><thead className="bg-surface text-left text-xs text-muted"><tr><th className="p-2">{tt("Report", "レポート")}</th><th>{tt("Format", "形式")}</th><th>{tt("By", "出力者")}</th><th>{tt("When", "日時")}</th><th>{tt("Source", "元データ")}</th></tr></thead>
      <tbody>{rows.map((e) => <tr key={e.id} className="border-t border-line"><td className="p-2">{e.title}</td><td>{e.format.toUpperCase()}</td><td>{e.exportedBy}</td><td>{e.exportedAt.slice(0, 16).replace("T", " ")}</td><td>{e.fromSnapshot ? tt("Published snapshot", "公開スナップショット") : tt("Live data", "ライブデータ")}</td></tr>)}</tbody></table></div>
  );
}

function Schedules() {
  const p = useProgram();
  const { tt, repo, def, locale, user, users } = p;
  const rows = repo.list<ReportSchedule>(SCHEDULES).filter((s) => s.programId === def.defaultProgramId);
  const [tpl, setTpl] = useState("rc02");
  const [freq, setFreq] = useState<ReportSchedule["frequency"]>("monthly");
  const [period, setPeriod] = useState<PeriodPreset>("last_month");
  const [lang, setLang] = useState<"en" | "ja">(locale);
  const [fmt, setFmt] = useState<ReportSchedule["outputFormat"]>("pdf");
  const [review, setReview] = useState(true);
  const [rec, setRec] = useState<string[]>([users[0].id]);
  const [msg, setMsg] = useState("");
  const canMake = canDo(user.view, "create", null);
  const ctx = makeReportContext(p, "", lang);
  const run = (fn: () => void) => { try { fn(); setMsg(""); } catch (e) { setMsg(e instanceof ReportError ? e.message : String(e)); } };
  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-sand px-4 py-2 text-sm" data-testid="schedule-note">{tt("Simulation only: schedules do not run in the background and no email is sent. “Run now” generates the report so you can see the flow.", "シミュレーションです。バックグラウンド実行・メール送信は行いません。「今すぐ実行」でレポートを生成して流れを確認できます。")}</p>
      <fieldset className="grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-3" disabled={!canMake}>
        <legend className="px-1 text-sm font-semibold">{tt("New schedule", "新規スケジュール")}</legend>
        <label className="text-xs font-semibold text-muted">{tt("Template", "テンプレート")}<select className={inp} value={tpl} onChange={(e) => setTpl(e.target.value)}>{templatesFor(def.businessModelId).map((t) => <option key={t.id} value={t.id}>{t.name[locale]}</option>)}</select></label>
        <label className="text-xs font-semibold text-muted">{tt("Frequency", "頻度")}<select className={inp} value={freq} onChange={(e) => setFreq(e.target.value as ReportSchedule["frequency"])}>{(["daily", "weekly", "monthly", "quarterly", "annually"] as const).map((f) => <option key={f}>{f}</option>)}</select></label>
        <label className="text-xs font-semibold text-muted">{tt("Period", "期間")}<select className={inp} value={period} onChange={(e) => setPeriod(e.target.value as PeriodPreset)}>{PERIODS.filter((x) => x !== "custom").map((x) => <option key={x} value={x}>{tt(...PERIOD_LABEL[x])}</option>)}</select></label>
        <label className="text-xs font-semibold text-muted">{tt("Report language", "レポート言語")}<select className={inp} value={lang} onChange={(e) => setLang(e.target.value as "en" | "ja")}><option value="en">English</option><option value="ja">日本語</option></select></label>
        <label className="text-xs font-semibold text-muted">{tt("Output", "出力形式")}<select className={inp} value={fmt} onChange={(e) => setFmt(e.target.value as ReportSchedule["outputFormat"])}><option value="pdf">PDF</option><option value="xlsx">XLSX</option><option value="csv">CSV</option></select></label>
        <label className="text-xs font-semibold text-muted">{tt("Recipients", "宛先")}<select multiple className={inp} value={rec} onChange={(e) => setRec([...e.target.selectedOptions].map((o) => o.value))}>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={review} onChange={(e) => setReview(e.target.checked)} />{tt("Review required before sending", "送信前にレビューを必須にする")}</label>
        <div className="sm:col-span-2"><button type="button" className={btnP} data-testid="schedule-create" onClick={() => run(() => createSchedule(repo, user.view, def.defaultProgramId, { templateId: tpl, frequency: freq, period: { preset: period }, language: lang, recipientUserIds: rec, outputFormat: fmt, reviewRequired: review, createdBy: user.name }, new Date()))}>{tt("Create schedule", "スケジュールを作成")}</button></div>
      </fieldset>
      {!canMake ? <p className="text-xs text-muted">{tt("Your role cannot create schedules.", "このロールはスケジュールを作成できません。")}</p> : null}
      {msg ? <p role="alert" className="text-sm text-red-700">{msg}</p> : null}
      <div className="overflow-x-auto rounded-2xl border border-line bg-white"><table className="w-full text-sm"><thead className="bg-surface text-left text-xs text-muted"><tr><th className="p-2">{tt("Template", "テンプレート")}</th><th>{tt("Frequency", "頻度")}</th><th>{tt("Next run", "次回実行")}</th><th>{tt("Status", "状態")}</th><th /></tr></thead>
        <tbody>{rows.length === 0 ? <tr><td className="p-3 text-muted" colSpan={5}>{tt("No schedules.", "スケジュールはありません。")}</td></tr> : rows.map((s) => (
          <tr key={s.id} className="border-t border-line"><td className="p-2">{getTemplate(s.templateId)?.name[locale] ?? s.templateId}</td><td>{s.frequency}</td><td>{s.nextRunAt.slice(0, 10)}</td><td>{s.status}</td>
            <td className="space-x-2 p-2 text-right"><button type="button" className={btn} disabled={!canMake} onClick={() => run(() => { runScheduleNow(repo, user.view, s.id, { ...ctx, title: getTemplate(s.templateId)?.name[s.language] ?? "", defaultMetrics: ctx.defaultMetrics }, new Date()); })}>{tt("Run now", "今すぐ実行")}</button>
              <button type="button" className={btn} disabled={!canMake} onClick={() => run(() => setScheduleStatus(repo, user.view, s.id, s.status === "active" ? "paused" : "active"))}>{s.status === "active" ? tt("Pause", "一時停止") : tt("Resume", "再開")}</button></td></tr>))}</tbody></table></div>
    </div>
  );
}

function SettingsFields({ r, set, show }: { r: Report; set: (r: Report) => void; show: Array<"title" | "period" | "filters" | "metrics" | "language"> }) {
  const { tt, locale } = useProgram();
  const on = (k: (typeof show)[number]) => show.includes(k);
  const groups = [...new Set(MCC_MASTER.map((x) => x.group))];
  return (
    <div className="space-y-3">
      {on("title") ? <>
        <label className="block text-xs font-semibold text-muted">{tt("Title", "タイトル")}<input className={inp} value={r.title} onChange={(e) => set({ ...r, title: e.target.value })} /></label>
        <label className="block text-xs font-semibold text-muted">{tt("Subtitle", "サブタイトル")}<input className={inp} value={r.subtitle} onChange={(e) => set({ ...r, subtitle: e.target.value })} /></label>
      </> : null}
      {on("language") ? <label className="block text-xs font-semibold text-muted">{tt("Report language (independent of the screen language)", "レポート言語（画面の言語とは独立）")}<select className={inp} value={r.language} onChange={(e) => set({ ...r, language: e.target.value as "en" | "ja" })}><option value="en">English</option><option value="ja">日本語</option></select></label> : null}
      {on("period") ? <>
        <label className="block text-xs font-semibold text-muted">{tt("Period (Asia/Kuala_Lumpur)", "期間（マレーシア時間）")}<select className={inp} value={r.period.preset} onChange={(e) => set({ ...r, period: { preset: e.target.value as PeriodPreset, from: r.period.from, to: r.period.to } })}>{PERIODS.map((x) => <option key={x} value={x}>{tt(...PERIOD_LABEL[x])}</option>)}</select></label>
        {r.period.preset === "custom" ? <div className="grid grid-cols-2 gap-2"><label className="text-xs font-semibold text-muted">{tt("From", "開始")}<input type="date" className={inp} value={r.period.from ?? ""} onChange={(e) => set({ ...r, period: { ...r.period, from: e.target.value } })} /></label><label className="text-xs font-semibold text-muted">{tt("To", "終了")}<input type="date" className={inp} value={r.period.to ?? ""} onChange={(e) => set({ ...r, period: { ...r.period, to: e.target.value } })} /></label></div> : null}
      </> : null}
      {on("filters") ? <>
        <label className="block text-xs font-semibold text-muted">{tt("Region", "地区")}<select className={inp} value={r.filters.region ?? ""} onChange={(e) => set({ ...r, filters: { ...r.filters, region: e.target.value || null } })}><option value="">{tt("All", "すべて")}</option>{REGIONS.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="block text-xs font-semibold text-muted">{tt("MCC category", "MCCカテゴリ")}<select className={inp} value={r.filters.mccGroup ?? ""} onChange={(e) => set({ ...r, filters: { ...r.filters, mccGroup: (e.target.value || null) as CategoryGroup | null } })}><option value="">{tt("All", "すべて")}</option>{groups.map((g) => <option key={g} value={g}>{g}</option>)}</select></label>
        <label className="block text-xs font-semibold text-muted">{tt("Breakdown", "内訳の軸")}<select className={inp} value={r.dimension} onChange={(e) => set({ ...r, dimension: e.target.value as Dimension })}>{(Object.keys(DIMENSION_LABELS) as Dimension[]).map((d) => <option key={d} value={d}>{DIMENSION_LABELS[d][locale]}{DIMENSION_SUPPORT[d].available ? "" : ` (${tt("not available", "未対応")})`}</option>)}</select></label>
      </> : null}
      {on("metrics") ? <fieldset><legend className="text-xs font-semibold text-muted">{tt("Metrics", "指標")}</legend><ul className="mt-1 max-h-56 space-y-1 overflow-y-auto text-sm">{(Object.keys(METRIC_DEFINITIONS) as MetricId[]).map((id) => (
        <li key={id}><label className="flex items-center gap-2"><input type="checkbox" checked={r.metrics.includes(id)} onChange={(e) => set({ ...r, metrics: e.target.checked ? [...r.metrics, id] : r.metrics.filter((x) => x !== id) })} />{METRIC_DEFINITIONS[id].name[locale]}</label></li>))}</ul></fieldset> : null}
    </div>
  );
}

function BlocksEditor({ r, set }: { r: Report; set: (r: Report) => void }) {
  const { tt, locale } = useProgram();
  const [add, setAdd] = useState<BlockType>("bar_chart");
  const move = (i: number, d: number) => { const b = [...r.blocks]; const j = i + d; if (j < 0 || j >= b.length) return; [b[i], b[j]] = [b[j], b[i]]; set({ ...r, blocks: b }); };
  return (
    <div>
      <ol className="space-y-1" data-testid="blocks-list">
        {r.blocks.map((b, i) => (
          <li key={b.id} className="flex items-center justify-between gap-1 rounded-lg border border-line bg-white px-2 py-1 text-sm">
            <span className="truncate">{b.title || BLOCK_TITLES[b.type][locale]}{b.type === "data_table" ? ` (${TABLE_TITLES[b.table ?? "credits"][locale]})` : ""}</span>
            <span className="flex shrink-0 gap-1">
              <button type="button" aria-label="up" className="px-1" onClick={() => move(i, -1)}>↑</button><button type="button" aria-label="down" className="px-1" onClick={() => move(i, 1)}>↓</button>
              <button type="button" aria-label="remove" className="px-1" onClick={() => set({ ...r, blocks: r.blocks.filter((x) => x.id !== b.id) })}>✕</button>
            </span>
          </li>
        ))}
      </ol>
      {r.blocks.some((b) => b.type === "text" || b.type === "notes" || b.type === "executive_summary") ? (
        <div className="mt-2 space-y-2">{r.blocks.map((b, i) => (b.type === "text" || b.type === "notes" || b.type === "executive_summary") ? (
          <label key={b.id} className="block text-xs font-semibold text-muted">{BLOCK_TITLES[b.type][locale]} {tt("(free text)", "（自由入力）")}<textarea className={inp} rows={2} value={b.text ?? ""} onChange={(e) => { const bl = [...r.blocks]; bl[i] = { ...b, text: e.target.value }; set({ ...r, blocks: bl }); }} /></label>) : null)}</div>) : null}
      <div className="mt-2 flex gap-2">
        <select className={inp} value={add} onChange={(e) => setAdd(e.target.value as BlockType)} aria-label={tt("Block type", "ブロックの種類")}>{(Object.keys(BLOCK_TITLES) as BlockType[]).filter((t) => t !== "cover").map((t) => <option key={t} value={t}>{BLOCK_TITLES[t][locale]}</option>)}</select>
        <button type="button" className={btn} onClick={() => set({ ...r, blocks: [...r.blocks, { id: `b${Date.now().toString(36)}`, type: add, metrics: r.metrics, dimension: r.dimension, table: add === "data_table" ? ("credits" as TableId) : undefined }] })}>{tt("Add", "追加")}</button>
      </div>
    </div>
  );
}

function Editor({ id }: { id: string }) {
  const p = useProgram();
  const { tt, repo, user, base } = p;
  const stored = repo.get<Report>(REPORTS, id);
  if (!stored || stored.programId !== p.def.defaultProgramId) {
    return <div className="rounded-2xl border border-line bg-white p-5"><p className="font-semibold">{tt("Report not found.", "レポートが見つかりません。")}</p><a className="underline" href={`${base}/reports/saved`}>{tt("Back to my reports", "保存済みへ戻る")}</a></div>;
  }
  const accessOk = canDo(user.view, "view", stored.status) || !!hasAccess(repo, stored.id, user.id, new Date());
  if (!accessOk) return <div className="rounded-2xl border border-line bg-white p-5" data-testid="no-access"><p className="font-semibold">{tt("You do not have access to this report.", "このレポートへのアクセス権がありません。")}</p></div>;
  return <EditorBody key={stored.id} id={id} stored={stored} />;
}

function EditorBody({ id, stored }: { id: string; stored: Report }) {
  const p = useProgram();
  const { tt, repo, user, data, base } = p;
  const [edit, setEdit] = useState<Report>(stored);
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const [shareUser, setShareUser] = useState("");
  const [shareLevel, setShareLevel] = useState<ReportAccess["accessLevel"]>("view");
  const [shareExp, setShareExp] = useState("");
  const [busy, setBusy] = useState(false);
  const [showLive, setShowLive] = useState(false);
  const now = () => new Date();
  const status = stored.status;
  const editable = canDo(user.view, "edit", status);
  const working = editable ? edit : stored;
  const snapshot: ReportVersion | undefined = status === "published" ? latestVersion(repo, stored.id) : undefined;
  const rctx = p.renderContext();
  const liveDoc = useMemoDoc(working, data, rctx);
  const doc = snapshot && !showLive ? snapshot.doc : liveDoc;
  const pages = pageCount(doc);
  const act = (fn: () => void) => { try { fn(); setMsg(""); setEdit(repo.get<Report>(REPORTS, id) ?? stored); } catch (e) { setMsg(e instanceof ReportError ? e.message : String(e)); } };
  const save = () => act(() => { updateDraft(repo, user.view, edit, user.name, now()); });
  const dirty = editable && JSON.stringify(edit) !== JSON.stringify(stored);
  const doExport = async (format: "pdf" | "xlsx" | "csv" | "print") => {
    if (!canDo(user.view, "export", status) && !hasAccess(repo, stored.id, user.id, now())?.accessLevel.match(/download/)) { setMsg(tt("Your role cannot export this report.", "このロールではこのレポートを出力できません。")); return; }
    setBusy(true);
    try {
      recordExport(repo, stored, format, user.name, now(), snapshot?.id ?? null);
      if (format === "print") window.print(); else await exportDoc(doc, format, stored.title);
    } finally { setBusy(false); }
  };
  const others = p.users.filter((u) => u.id !== user.id && u.view !== "beneficiary");
  const versions = repo.list<ReportVersion>(VERSIONS).filter((v) => v.reportId === stored.id);
  const shares = repo.list<ReportAccess>(ACCESS).filter((a) => a.reportId === stored.id);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-white p-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-semibold">{stored.title}</h3><StatusBadge status={status} tt={tt} /><span className="text-xs text-muted">Rev {stored.revision} / {tt("Language", "言語")} {stored.language.toUpperCase()} / {pages} {tt("pages (PDF)", "ページ（PDF）")}</span></div>
        <div className="flex flex-wrap gap-2">
          {editable ? <button type="button" className={btn} onClick={save} disabled={!dirty} data-testid="save-draft">{tt("Save draft", "下書きを保存")}</button> : null}
          {canDo(user.view, "submit", status) ? <button type="button" className={btnP} onClick={() => act(() => { if (dirty) updateDraft(repo, user.view, edit, user.name, now()); transition(repo, user.view, id, "submit", user.name, now()); })} data-testid="submit-review">{tt("Submit for review", "レビューへ提出")}</button> : null}
          {canDo(user.view, "approve", status) ? <button type="button" className={btnP} onClick={() => act(() => { transition(repo, user.view, id, "approve", user.name, now()); })} data-testid="approve">{tt("Approve", "承認")}</button> : null}
          {canDo(user.view, "request_changes", status) ? <button type="button" className={btn} onClick={() => act(() => { transition(repo, user.view, id, "request_changes", user.name, now(), note); })}>{tt("Request changes", "修正を依頼")}</button> : null}
          {canDo(user.view, "publish", status) ? <button type="button" className={btnP} onClick={() => act(() => { publish(repo, user.view, id, renderReport(stored, data, rctx), user.name, now()); })} data-testid="publish">{tt("Publish", "公開")}</button> : null}
          {canRevise(user.view, status) ? <button type="button" className={btn} onClick={() => act(() => { const rev = createRevision(repo, user.view, id, user.name, now()); window.location.href = `${base}/reports/${rev.id}`; })} data-testid="revise">{tt("Create new revision", "新しいリビジョンを作成")}</button> : null}
          {canDo(user.view, "duplicate", status) ? <button type="button" className={btn} onClick={() => act(() => { const c = duplicateReport(repo, user.view, id, user.name, now()); window.location.href = `${base}/reports/${c.id}`; })}>{tt("Duplicate", "複製")}</button> : null}
          {canDo(user.view, "archive", status) && status !== "archived" ? <button type="button" className={btn} onClick={() => act(() => { transition(repo, user.view, id, "archive", user.name, now()); })}>{tt("Archive", "アーカイブ")}</button> : null}
        </div>
      </div>
      {msg ? <p role="alert" className="text-sm text-red-700">{msg}</p> : null}
      {status === "draft" && stored.reviewNote ? <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{tt("Changes requested: ", "修正依頼: ")}{stored.reviewNote}</p> : null}
      {status === "under_review" && canDo(user.view, "request_changes", status) ? <label className="block text-xs font-semibold text-muted print:hidden">{tt("Note for requested changes", "修正依頼のコメント")}<input className={inp} value={note} onChange={(e) => setNote(e.target.value)} /></label> : null}
      {!editable ? <p className="rounded-xl bg-sand px-3 py-2 text-sm print:hidden" data-testid="locked-note">{status === "published" ? tt("Published reports are locked. The figures below are the published snapshot and do not change with new transactions. Create a new revision to edit.", "公開済みレポートは固定されています。以下の数値は公開時のスナップショットで、新しい取引があっても変わりません。編集するには新しいリビジョンを作成してください。") : tt("This report is locked in its current status. Only drafts can be edited.", "この状態のレポートは編集できません。編集できるのは下書きのみです。")}</p> : null}
      {snapshot ? <label className="flex items-center gap-2 text-sm print:hidden"><input type="checkbox" checked={showLive} onChange={(e) => setShowLive(e.target.checked)} />{tt("Compare with current live data", "現在のライブデータで表示")}</label> : null}
      <div className={editable ? "grid gap-3 lg:grid-cols-[260px_260px_1fr]" : ""}>
        {editable ? <>
          <div className="rounded-2xl border border-line bg-white p-3 print:hidden"><h4 className="mb-2 text-sm font-semibold">{tt("Settings", "設定")}</h4><SettingsFields r={edit} set={setEdit} show={["title", "language", "period", "filters", "metrics"]} /></div>
          <div className="rounded-2xl border border-line bg-white p-3 print:hidden"><h4 className="mb-2 text-sm font-semibold">{tt("Blocks", "ブロック")}</h4><BlocksEditor r={edit} set={setEdit} /></div>
        </> : null}
        <div className="min-w-0"><DocView doc={doc} pages={pages} /></div>
      </div>
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <span className="text-sm font-semibold">{tt("Export", "出力")}:</span>
        {(["pdf", "xlsx", "csv"] as const).map((f) => <button key={f} type="button" className={btn} disabled={busy} onClick={() => void doExport(f)} data-testid={`export-${f}`}>{f.toUpperCase()}</button>)}
        <button type="button" className={btn} disabled={busy} onClick={() => void doExport("print")}>{tt("Print view", "印刷ビュー")}</button>
        <span className="text-xs text-muted">{snapshot ? tt("Exports use the published snapshot.", "出力は公開スナップショットを使用します。") : tt("Exports use current live data.", "出力は現在のライブデータを使用します。")}</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2 print:hidden">
        <div className="rounded-2xl border border-line bg-white p-3"><h4 className="text-sm font-semibold">{tt("Versions", "バージョン")}</h4>
          {versions.length === 0 ? <p className="text-sm text-muted">{tt("Not published yet.", "未公開です。")}</p> : <ul className="mt-1 text-sm">{versions.map((v) => <li key={v.id}>v{v.versionNumber} · {v.publishedAt.slice(0, 16).replace("T", " ")} · {tt("approved by", "承認者")} {v.approvedBy ?? "-"}</li>)}</ul>}</div>
        <div className="rounded-2xl border border-line bg-white p-3"><h4 className="text-sm font-semibold">{tt("Share internally", "社内共有")}</h4>
          {canDo(user.view, "share", status) ? <div className="mt-1 grid gap-2 sm:grid-cols-4"><select className={inp} value={shareUser} onChange={(e) => setShareUser(e.target.value)} aria-label="user"><option value="">{tt("Select user", "ユーザー")}</option>{others.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
            <select className={inp} value={shareLevel} onChange={(e) => setShareLevel(e.target.value as ReportAccess["accessLevel"])}><option value="view">view</option><option value="review">review</option><option value="download">download</option></select>
            <input type="date" className={inp} value={shareExp} onChange={(e) => setShareExp(e.target.value)} aria-label="expiry" />
            <button type="button" className={btn} disabled={!shareUser} onClick={() => act(() => { shareReport(repo, user.view, stored, shareUser, shareLevel, shareExp ? `${shareExp}T23:59:59+08:00` : null, user.name, now()); })}>{tt("Share", "共有")}</button></div> : <p className="text-sm text-muted">{tt("Your role cannot share this report.", "このロールは共有できません。")}</p>}
          <ul className="mt-2 text-xs text-muted">{shares.map((a) => <li key={a.id}>{p.users.find((u) => u.id === a.userId)?.name ?? a.userId} · {a.accessLevel}{a.expiresAt ? ` · ~${a.expiresAt.slice(0, 10)}` : ""}</li>)}</ul></div>
      </div>
    </div>
  );
}

function useMemoDoc(r: Report, data: ProgramCtx["data"], ctx: ReturnType<ProgramCtx["renderContext"]>) {
  const key = JSON.stringify(r) + data.asOf + data.wallet.txns.length + data.wallet.ledger.length + ctx.view + ctx.lang;
  return useMemo(() => renderReport(r, data, ctx), [key]);
}

const STEPS: [string, string][] = [["Purpose", "目的"], ["Period", "期間"], ["Filters", "フィルター"], ["Metrics", "指標"], ["Blocks", "ブロック"], ["Language & brand", "言語とブランド"], ["Preview", "プレビュー"], ["Create", "作成"]];

function Wizard() {
  const p = useProgram();
  const { tt, repo, base, def, locale, user, data } = p;
  const preset = getPreset(def.id);
  const [step, setStep] = useState(0);
  const [tpl, setTpl] = useState<string>(preset?.reportTemplateId ?? "rc01");
  const ctx0 = makeReportContext(p, getTemplate(tpl)?.name[locale] ?? "", locale);
  const [r, setR] = useState<Report>(() => reportFromTemplate({ ...ctx0, title: getTemplate(tpl)?.name[locale] ?? "" }, tpl));
  const doc = useMemoDoc(r, data, p.renderContext());
  function pick(id: string) { setTpl(id); setR(reportFromTemplate({ ...ctx0, title: getTemplate(id)?.name[locale] ?? "" }, id)); }
  const canMake = canDo(user.view, "create", null);
  return (
    <div className="space-y-3">
      <ol className="flex flex-wrap gap-2 text-xs" aria-label="steps">{STEPS.map(([en, ja], i) => <li key={en} className={`rounded-full px-3 py-1 ${i === step ? "bg-primary text-white" : i < step ? "bg-primary-tint" : "bg-sand"}`}>{i + 1}. {tt(en, ja)}</li>)}</ol>
      <div className="rounded-2xl border border-line bg-white p-4" data-testid={`wizard-step-${step + 1}`}>
        {step === 0 ? <div><label className="block text-xs font-semibold text-muted">{tt("What is this report for?", "このレポートの目的（テンプレート）")}<select className={inp} value={tpl} onChange={(e) => pick(e.target.value)}>{templatesFor(def.businessModelId).map((t) => <option key={t.id} value={t.id}>{t.name[locale]}</option>)}</select></label><p className="mt-2 text-sm text-muted">{getTemplate(tpl)?.description[locale]}</p>{getTemplate(tpl)?.limitation ? <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-900">{getTemplate(tpl)!.limitation![locale]}</p> : null}</div> : null}
        {step === 1 ? <SettingsFields r={r} set={setR} show={["period"]} /> : null}
        {step === 2 ? <SettingsFields r={r} set={setR} show={["filters"]} /> : null}
        {step === 3 ? <SettingsFields r={r} set={setR} show={["metrics"]} /> : null}
        {step === 4 ? <BlocksEditor r={r} set={setR} /> : null}
        {step === 5 ? <div><SettingsFields r={r} set={setR} show={["title", "language"]} /><p className="mt-2 text-xs text-muted">{tt("Logo, colour and footer come from Brand Studio.", "ロゴ・色・フッターはBrand Studioの設定を使います。")} {p.brand.displayName}</p></div> : null}
        {step === 6 ? <DocView doc={doc} pages={pageCount(doc)} /> : null}
        {step === 7 ? <div><p className="text-sm">{tt("The report will be saved as a draft. You can then edit, submit for review, approve and publish it.", "レポートは下書きとして保存されます。その後、編集・レビュー提出・承認・公開ができます。")}</p>{!canMake ? <p className="mt-2 text-sm text-red-700">{tt("Your role cannot create reports.", "このロールはレポートを作成できません。")}</p> : null}</div> : null}
      </div>
      <div className="flex justify-between">
        <button type="button" className={btn} disabled={step === 0} onClick={() => setStep(step - 1)}>{tt("Back", "戻る")}</button>
        {step < 7 ? <button type="button" className={btnP} onClick={() => setStep(step + 1)} data-testid="wizard-next">{tt("Next", "次へ")}</button>
          : <button type="button" className={btnP} disabled={!canMake} data-testid="wizard-create" onClick={() => { try { window.location.href = `${base}/reports/${createAndSave(repo, user.view, r).id}`; } catch (e) { alert(e instanceof Error ? e.message : String(e)); } }}>{tt("Create report", "レポートを作成")}</button>}
      </div>
    </div>
  );
}
