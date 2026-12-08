// レポートエンジン（変更要求 v1.1 §17・§21・§23）。Report 定義 + データセット → RenderedDoc。
// ダッシュボードと同じ Metric Engine を使うので、同じ条件なら数値は必ず一致する。
import { addDaysToDateString, endOfDayMyt, mytDateString } from "../expiry/expiry.ts";
import { creditStatus } from "../credits/credits.ts";
import { groupOfMcc } from "../mcc/mcc.ts";
import type { CategoryGroup } from "../mcc/mcc.ts";
import { MCC_MASTER } from "../mcc/mcc.ts";
import { formatRM } from "../money/money.ts";
import { METRIC_DEFINITIONS, computeMetrics, fundingBySource, hasAnyData } from "../metrics/metrics.ts";
import type { MetricFilter, MetricId, MetricValues } from "../metrics/metrics.ts";
import { REGIONS } from "../demo/program-data.ts";
import type { ProgramDataset } from "../demo/program-data.ts";
import { VIEW_POLICY, kpiLabel } from "../dashboard/config.ts";
import type { ViewKind } from "../dashboard/config.ts";
import type { AuditEntry } from "../audit/audit.ts";
import type { BusinessModelId } from "../catalog/catalog.ts";
import { DIMENSION_LABELS, TABLE_TITLES, BLOCK_TITLES, getTemplate, supportsDimension } from "./catalog.ts";
import type { BlockSpec, Cell, Column, Dimension, Element, Lang, PeriodPreset, Report, ReportPeriod, RenderedDoc } from "./types.ts";

const GROUP_NAMES: Record<CategoryGroup, { en: string; ja: string }> = {
  groceries: { en: "Groceries", ja: "食料品" }, food_dining: { en: "Food & dining", ja: "飲食" },
  healthcare_pharmacy: { en: "Healthcare & pharmacy", ja: "医療・薬局" }, fuel: { en: "Fuel", ja: "燃料" },
  education_books: { en: "Education & books", ja: "教育・書籍" }, transportation: { en: "Transportation", ja: "交通" },
  daily_essentials: { en: "Daily essentials", ja: "日用品" }, clothing: { en: "Clothing", ja: "衣料品" },
  accommodation: { en: "Accommodation", ja: "宿泊" }, utilities: { en: "Utilities", ja: "公共料金" },
  general_retail: { en: "General retail", ja: "一般小売" }, other: { en: "Other", ja: "その他" },
};

const STR = {
  columns: {
    source: { en: "Source", ja: "原資" }, date: { en: "Date", ja: "日付" }, amount: { en: "Amount", ja: "金額" }, status: { en: "Status", ja: "状況" },
    id: { en: "ID", ja: "ID" }, beneficiary: { en: "Beneficiary", ja: "受益者" }, region: { en: "Region", ja: "地区" },
    issued: { en: "Issued", ja: "発行額" }, claimed: { en: "Claimed on", ja: "Claim日" }, remaining: { en: "Remaining", ja: "残高" },
    expired: { en: "Expired", ja: "失効額" }, expiry: { en: "Spending expiry", ja: "利用期限" }, merchant: { en: "Merchant", ja: "加盟店" },
    mcc: { en: "MCC", ja: "MCC" }, reversed: { en: "Reversed", ja: "取消額" }, net: { en: "Net", ja: "純額" }, gross: { en: "Gross", ja: "総額" },
    count: { en: "Transactions", ja: "取引数" }, category: { en: "MCC category", ja: "MCCカテゴリー" }, month: { en: "Month", ja: "月" },
    received: { en: "Received", ja: "受領額" }, spent: { en: "Net spend", ja: "純利用額" }, credits: { en: "Credits", ja: "クレジット数" },
    item: { en: "Item", ja: "項目" }, platform: { en: "Platform", ja: "プラットフォーム" }, provider: { en: "Provider (mock)", ja: "事業者（モック）" },
    variance: { en: "Variance", ja: "差異" }, program: { en: "Program", ja: "プログラム" }, utilRate: { en: "Utilization rate", ja: "利用率" },
    registered: { en: "Registered", ja: "登録" }, reached: { en: "Reached", ja: "到達" }, claimedN: { en: "Claimed", ja: "Claim済み" }, utilized: { en: "Utilized", ja: "利用" },
    time: { en: "Time", ja: "日時" }, user: { en: "User", ja: "ユーザー" }, action: { en: "Action", ja: "操作" }, target: { en: "Target", ja: "対象" },
    metric: { en: "Metric", ja: "指標" }, value: { en: "Value", ja: "値" }, definition: { en: "Definition", ja: "定義" }, formula: { en: "Formula", ja: "計算式" },
    basis: { en: "Date basis", ja: "日付基準" }, unit: { en: "Unit", ja: "単位" },
  },
  status: {
    successful: { en: "Successful", ja: "成功" }, declined: { en: "Declined", ja: "拒否" }, pending: { en: "Pending", ja: "保留" }, failed: { en: "Failed", ja: "失敗" },
    reversed: { en: "Reversed", ja: "取消済み" }, partially_reversed: { en: "Partially reversed", ja: "一部取消" }, confirmed: { en: "Confirmed", ja: "確認済み" }, pledged: { en: "Pledged (not counted)", ja: "約束済み（集計外）" },
    available: { en: "Available", ja: "利用可能" }, partially_used: { en: "Partly used", ja: "一部利用" }, fully_used: { en: "Fully used", ja: "利用済み" },
    expired: { en: "Expired", ja: "失効" }, unclaimed_expired: { en: "Unclaimed, expired", ja: "未Claimで失効" }, unclaimed: { en: "Unclaimed", ja: "未Claim" },
  },
  buckets: {
    claimedUsable: { en: "Claimed and usable", ja: "Claim済み・利用可能" }, unclaimedWithin: { en: "Unclaimed, within deadline", ja: "未Claim（受取期限内）" },
    unclaimedExpired: { en: "Unclaimed, expired", ja: "未Claim（期限切れ）" }, claimedExpired: { en: "Claimed, unspent and expired", ja: "Claim済み・未利用で失効" },
    expiringSoon: { en: "Expiring within 14 days", ja: "14日以内に失効" }, fundTreatment: { en: "Fund treatment: held, not returned or reallocated", ja: "資金の扱い: 保有（未返還・未再配分）" },
    fullyUsed: { en: "Fully used", ja: "利用済み" },
  },
  doc: {
    funnelRegistered: { en: "Registered", ja: "登録" }, funnelReached: { en: "Reached", ja: "到達" }, funnelClaimed: { en: "Claimed", ja: "Claim済み" }, funnelUtilized: { en: "Utilized", ja: "利用" },
    wfReceived: { en: "Funding received", ja: "受領済み原資" }, wfIssued: { en: "Assistance issued", ja: "発行済み支援額" }, wfNet: { en: "Net utilization", ja: "純利用額" }, wfRemaining: { en: "Remaining funding", ja: "原資残高" },
    suppressed: { en: "<5 (suppressed)", ja: "5未満（非表示）" }, rowLevelHidden: { en: "Row-level data is not included in reports for this audience.", ja: "この閲覧対象のレポートには、個別レコードは含めません。" },
    noEvidence: { en: "No outcome or survey evidence is connected. Reported outcomes are not available.", ja: "成果・調査データは接続されていません。報告された成果はありません。" },
    measured: { en: "Measured outputs come from payment and distribution records.", ja: "計測できた成果は、決済・配布の記録に基づきます。" },
    evidence: { en: "Evidence sources: platform payment records, distribution records.", ja: "証拠データ: プラットフォームの決済記録、配布記録。" },
    noData: { en: "There is no data for the selected period and filters.", ja: "選択した期間・条件のデータはありません。" },
    noAudit: { en: "No audit entries recorded for this program yet.", ja: "このプログラムの監査記録はまだありません。" },
    feeNote: { en: "Fee revenue is a demo calculation and is kept separate from the assistance fund.", ja: "手数料収益はデモ用の計算で、支援原資とは別に管理します。" },
    pendingNote: { en: "Pending payments are not counted as successful.", ja: "保留中の決済は成功として集計していません。" },
    stackedNote: { en: "Each series is shown as a separate bar.", ja: "各系列を別の棒として表示しています。" },
    scopeOrg: { en: "Organization", ja: "組織" }, scopeModel: { en: "Business model", ja: "事業モデル" }, scopeUseCase: { en: "Use case", ja: "ユースケース" },
    scopeProgram: { en: "Program", ja: "プログラム" }, scopePeriod: { en: "Period", ja: "期間" }, scopeRegion: { en: "Region", ja: "地区" },
    scopeMcc: { en: "MCC category", ja: "MCCカテゴリー" }, scopeAsOf: { en: "Data as of", ja: "データ基準日" }, scopeAll: { en: "All", ja: "すべて" },
    na: { en: "N/A", ja: "N/A" }, unknown: { en: "Unknown", ja: "不明" }, total: { en: "Total", ja: "合計" },
  },
} as const;

type Strs = Record<string, { en: string; ja: string }>;
const s = (dict: Strs, key: string, lang: Lang): string => (dict[key] ?? { en: key, ja: key })[lang];

// ---- 期間（Asia/Kuala_Lumpur）----
const startOfDayMyt = (date: string): number => endOfDayMyt(addDaysToDateString(date, -1)).getTime() + 1;

function mondayOf(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=日
  return addDaysToDateString(date, -((dow + 6) % 7));
}

function quarterStart(date: string): string {
  const [y, m] = date.split("-").map(Number);
  return `${y}-${String(Math.floor((m - 1) / 3) * 3 + 1).padStart(2, "0")}-01`;
}

function addMonths(date: string, n: number): string {
  const [y, m] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

export interface ResolvedPeriod { fromMs: number | null; toMs: number | null; label: string }

export function resolvePeriod(period: ReportPeriod, asOfIso: string): ResolvedPeriod {
  const today = mytDateString(new Date(asOfIso));
  const range = (from: string, toIncl: string): ResolvedPeriod => ({
    fromMs: startOfDayMyt(from), toMs: endOfDayMyt(toIncl).getTime() + 1, label: from === toIncl ? from : `${from} – ${toIncl}`,
  });
  const p: PeriodPreset = period.preset;
  switch (p) {
    case "today": return range(today, today);
    case "yesterday": { const y = addDaysToDateString(today, -1); return range(y, y); }
    case "this_week": { const f = mondayOf(today); return range(f, addDaysToDateString(f, 6)); }
    case "last_week": { const f = addDaysToDateString(mondayOf(today), -7); return range(f, addDaysToDateString(f, 6)); }
    case "this_month": { const f = `${today.slice(0, 7)}-01`; return range(f, addDaysToDateString(addMonths(f, 1), -1)); }
    case "last_month": { const f = addMonths(`${today.slice(0, 7)}-01`, -1); return range(f, addDaysToDateString(addMonths(f, 1), -1)); }
    case "this_quarter": { const f = quarterStart(today); return range(f, addDaysToDateString(addMonths(f, 3), -1)); }
    case "last_quarter": { const f = addMonths(quarterStart(today), -3); return range(f, addDaysToDateString(addMonths(f, 3), -1)); }
    case "this_year": return range(`${today.slice(0, 4)}-01-01`, `${today.slice(0, 4)}-12-31`);
    case "ytd": return range(`${today.slice(0, 4)}-01-01`, today);
    case "custom": {
      // ダッシュボードのドリルダウンは ISO 日時（ミリ秒）で同じ期間を渡す。日付のみの場合は MYT の日単位。
      if (period.from?.includes("T") && period.to?.includes("T")) return { fromMs: Date.parse(period.from), toMs: Date.parse(period.to), label: `${period.from.slice(0, 10)} – ${period.to.slice(0, 10)}` };
      const from = period.from ?? today, to = period.to ?? today;
      return range(from <= to ? from : to, from <= to ? to : from);
    }
    case "all": return { fromMs: null, toMs: null, label: "" };
  }
}

export function periodLabel(r: ResolvedPeriod, lang: Lang): string {
  return r.label === "" ? (lang === "ja" ? "全期間" : "All time") : r.label;
}

export function validatePeriod(period: ReportPeriod): boolean {
  if (period.preset !== "custom") return true;
  const ok = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
  return ok(period.from) && ok(period.to);
}

// ---- 分析単位ごとの集計 ----
export interface BreakdownRow { label: string; values: (number | null)[] }

const monthStartMs = (ym: string): number => startOfDayMyt(`${ym}-01`);

function monthBuckets(data: ProgramDataset): string[] {
  const set = new Set<string>();
  for (const c of data.wallet.credits) set.add(mytDateString(new Date(c.issuedAt)).slice(0, 7));
  for (const t of data.wallet.txns) set.add(mytDateString(new Date(t.at)).slice(0, 7));
  return [...set].sort();
}

function intersect(f: MetricFilter, from: number, to: number): MetricFilter {
  return { ...f, fromMs: f.fromMs === null ? from : Math.max(f.fromMs, from), toMs: f.toMs === null ? to : Math.min(f.toMs, to) };
}

export function breakdown(
  data: ProgramDataset, f: MetricFilter, dim: Dimension, metrics: readonly MetricId[],
  ctx: { programName: string; groupName: string; lang: Lang; suppress: boolean },
): { columns: MetricId[]; rows: BreakdownRow[] } {
  const cols = metrics.slice();
  const pick = (v: MetricValues) => cols.map((m) => v[m]);
  switch (dim) {
    case "program":
      return { columns: cols, rows: [{ label: ctx.programName, values: pick(computeMetrics(data, f)) }] };
    case "beneficiary_group":
      return { columns: cols, rows: [{ label: ctx.groupName, values: pick(computeMetrics(data, f)) }] };
    case "month":
    case "week": {
      const buckets: { label: string; from: number; to: number }[] = [];
      if (dim === "month") {
        for (const ym of monthBuckets(data)) buckets.push({ label: ym, from: monthStartMs(ym), to: monthStartMs(addMonths(`${ym}-01`, 1).slice(0, 7)) });
      } else {
        const days = new Set<string>();
        for (const c of data.wallet.credits) days.add(mondayOf(mytDateString(new Date(c.issuedAt))));
        for (const t of data.wallet.txns) days.add(mondayOf(mytDateString(new Date(t.at))));
        for (const w of [...days].sort().slice(-12)) buckets.push({ label: w, from: startOfDayMyt(w), to: startOfDayMyt(addDaysToDateString(w, 7)) });
      }
      const rows = buckets
        .filter((x) => (f.toMs === null || x.from < f.toMs) && (f.fromMs === null || x.to > f.fromMs))
        .map((x) => ({ label: x.label, values: pick(computeMetrics(data, intersect(f, x.from, x.to))) }));
      return { columns: cols, rows };
    }
    case "region": {
      const rows = REGIONS.map((r) => {
        const v = computeMetrics(data, { ...f, region: r });
        const hide = ctx.suppress && (v.beneficiaries_reached ?? 0) < 5;
        return { label: r, values: hide ? cols.map(() => null) : pick(v) };
      });
      return { columns: cols, rows };
    }
    case "mcc_category": {
      const groups = [...new Set(MCC_MASTER.map((x) => x.group))];
      const rows = groups
        .map((g) => ({ label: GROUP_NAMES[g][ctx.lang], values: pick(computeMetrics(data, { ...f, mccGroup: g })) }))
        .filter((r) => r.values.some((v) => v !== null && v !== 0));
      return { columns: cols, rows };
    }
    case "merchant": {
      const by = new Map<string, { gross: number; net: number; n: number; bens: Set<string> }>();
      for (const t of data.wallet.txns) {
        if (!["successful", "partially_reversed", "reversed"].includes(t.status)) continue;
        const ts = Date.parse(t.at);
        if ((f.fromMs !== null && ts < f.fromMs) || (f.toMs !== null && ts >= f.toMs)) continue;
        if (f.mccGroup && groupOfMcc(t.mcc) !== f.mccGroup) continue;
        const e = by.get(t.merchantId) ?? { gross: 0, net: 0, n: 0, bens: new Set<string>() };
        e.gross += t.amountSen; e.net += t.amountSen - t.reversedSen; e.n += t.status === "reversed" ? 0 : 1; e.bens.add(t.beneficiaryId);
        by.set(t.merchantId, e);
      }
      const fee = data.feeBps;
      const val = (e: { gross: number; net: number; n: number; bens: Set<string> }, m: MetricId): number | null =>
        m === "gross_utilization" ? e.gross : m === "net_utilization" ? e.net : m === "successful_txn_count" ? e.n : m === "beneficiaries_utilized" ? e.bens.size : m === "fee_revenue" ? Math.round((e.net * fee) / 10000) : null;
      const name = (id: string) => { const m = MCC_MASTER.find((x) => `m-${x.code}` === id); return m ? (ctx.lang === "ja" ? m.nameJp : m.nameEn) : id; };
      return { columns: cols, rows: [...by.entries()].sort((a, b) => b[1].net - a[1].net).map(([id, e]) => ({ label: name(id), values: cols.map((m) => val(e, m)) })) };
    }
    case "funding_source": {
      const src = fundingBySource(data, f);
      const val = (r: (typeof src)[number], m: MetricId): number | null => (m === "funding_received" ? r.receivedSen : m === "assistance_issued" ? r.issuedSen : null);
      return { columns: cols, rows: src.map((r) => ({ label: r.name[ctx.lang], values: cols.map((m) => val(r, m)) })) };
    }
    case "payment_status": {
      const asOfStatuses = ["successful", "partially_reversed", "reversed", "declined", "failed", "pending"] as const;
      const rows = asOfStatuses.map((st) => {
        const ts = data.wallet.txns.filter((t) => t.status === st && (f.fromMs === null || Date.parse(t.at) >= f.fromMs) && (f.toMs === null || Date.parse(t.at) < f.toMs));
        const amount = ts.reduce((a, t) => a + t.amountSen, 0);
        const val = (m: MetricId): number | null => (m === "successful_txn_count" || m === "pending_txn_count" ? ts.length : m === "gross_utilization" ? amount : null);
        return { label: s(STR.status, st, ctx.lang), values: cols.map(val) };
      }).filter((r) => r.values.some((v) => v)) ;
      return { columns: cols, rows };
    }
    case "claim_status": {
      const asOf = new Date(data.asOf);
      const credits = data.wallet.credits.filter((c) => (f.fromMs === null || Date.parse(c.issuedAt) >= f.fromMs) && (f.toMs === null || Date.parse(c.issuedAt) < f.toMs));
      const groups: Record<string, number> = { claimed: 0, unclaimed: 0, expired: 0 };
      for (const c of credits) {
        const st = creditStatus(c, asOf);
        if (st === "pending") groups.unclaimed += c.originalSen;
        else if (st === "unclaimed_expired" || st === "expired") groups.expired += c.originalSen;
        else groups.claimed += c.originalSen;
      }
      const label = { claimed: s(STR.status, "available", ctx.lang), unclaimed: s(STR.status, "unclaimed", ctx.lang), expired: s(STR.status, "expired", ctx.lang) };
      return { columns: ["assistance_issued"], rows: (["claimed", "unclaimed", "expired"] as const).map((k) => ({ label: label[k], values: [groups[k]] })) };
    }
    case "distribution_channel":
      return { columns: cols, rows: [] };
  }
}

// ---- 描画 ----
export interface RenderContext {
  lang: Lang;
  orgName: string;
  programName: string;
  useCaseName: string;
  modelId: BusinessModelId;
  modelName: string;
  groupName: string;
  view: ViewKind;
  audit: AuditEntry[];
  now: Date;
}

const fmtValue = (id: MetricId, v: number | null, lang: Lang): string => {
  if (v === null) return STR.doc.na[lang];
  const u = METRIC_DEFINITIONS[id].unit;
  return u === "money" ? formatRM(v) : u === "rate" ? `${(v * 100).toFixed(1)}%` : String(v);
};

const col = (key: keyof typeof STR.columns, type: Column["type"], lang: Lang): Column => ({ key, label: STR.columns[key][lang], type });

function summaryText(v: MetricValues, ctx: RenderContext, period: string): string {
  const { lang } = ctx;
  const rate = v.utilization_rate === null ? STR.doc.na[lang] : `${(v.utilization_rate * 100).toFixed(1)}%`;
  const claim = v.claim_rate === null ? STR.doc.na[lang] : `${(v.claim_rate * 100).toFixed(1)}%`;
  const pend = (v.pending_txn_count ?? 0) > 0 ? (lang === "ja" ? ` 保留中の決済が${v.pending_txn_count}件あり、成功には含めていません。` : ` ${v.pending_txn_count} pending payments are not counted as successful.`) : "";
  return lang === "ja"
    ? `${ctx.orgName}の「${ctx.programName}」（${period}）。受領済み原資は${formatRM(v.funding_received ?? 0)}、発行した支援は${formatRM(v.assistance_issued ?? 0)}（${v.beneficiaries_reached}人に到達、Claim率${claim}）。純利用額は${formatRM(v.net_utilization ?? 0)}（利用率${rate}）です。${pend}`
    : `${ctx.orgName} ran "${ctx.programName}" (${period}). Funding received was ${formatRM(v.funding_received ?? 0)}; assistance issued was ${formatRM(v.assistance_issued ?? 0)} reaching ${v.beneficiaries_reached} beneficiaries (claim rate ${claim}). Net utilization was ${formatRM(v.net_utilization ?? 0)} (utilization rate ${rate}).${pend}`;
}

export function renderReport(report: Report, data: ProgramDataset, ctx: RenderContext): RenderedDoc {
  const lang = report.language;
  const policy = VIEW_POLICY[ctx.view];
  const suppress = policy.aggregateOnly;
  const per = resolvePeriod(report.period, data.asOf);
  const filter: MetricFilter = { fromMs: per.fromMs, toMs: per.toMs, region: report.filters.region, mccGroup: report.filters.mccGroup };
  const values = computeMetrics(data, filter);
  const label = periodLabel(per, lang);
  const warnings: string[] = [];
  const template = report.templateId ? getTemplate(report.templateId) : undefined;
  if (template?.limitation) warnings.push(template.limitation[lang]);
  if (!hasAnyData(values)) warnings.push(STR.doc.noData[lang]);
  if ((values.pending_txn_count ?? 0) > 0) warnings.push(STR.doc.pendingNote[lang]);

  const used = new Set<MetricId>();
  const metricName = (id: MetricId) => kpiLabel(ctx.modelId, id, METRIC_DEFINITIONS[id].name)[lang];
  const els: Element[] = [];
  const asOfDate = mytDateString(new Date(data.asOf));

  const kpis = (ids: MetricId[]): Element => {
    ids.forEach((i) => used.add(i));
    return {
      kind: "kpis",
      items: ids.map((id) => ({ id, label: metricName(id), value: fmtValue(id, values[id], lang), raw: values[id], note: values[id] === null ? STR.doc.na[lang] : "" })),
    };
  };

  const chart = (id: string, title: string, rows: { label: string; value: number | null }[], unit: "money" | "count", type: "bar" | "line" | "donut" | "stacked" | "funnel" | "waterfall"): Element => ({
    kind: "chart", id, title, chartType: type, unit,
    rows: rows.map((r) => ({ label: r.label, value: r.value ?? 0, display: r.value === null ? (suppress ? STR.doc.suppressed[lang] : STR.doc.na[lang]) : unit === "money" ? formatRM(r.value) : String(r.value) })),
  });

  const rowLevelBlocked = (title: string): Element[] => [{ kind: "heading", text: title }, { kind: "notice", text: STR.doc.rowLevelHidden[lang] }];

  const tableOf = (tid: NonNullable<BlockSpec["table"]>): Element[] => {
    const title = TABLE_TITLES[tid][lang];
    const rowLevel = tid === "credits" || tid === "beneficiaries" || tid === "transactions";
    if (rowLevel && suppress) return rowLevelBlocked(title);
    const inScopeCredits = data.wallet.credits.filter((c) => (filter.fromMs === null || Date.parse(c.issuedAt) >= filter.fromMs) && (filter.toMs === null || Date.parse(c.issuedAt) < filter.toMs) && (filter.region === null || data.beneficiaries.find((b) => b.id === c.beneficiaryId)?.region === filter.region));
    const inScopeTxns = data.wallet.txns.filter((t) => (filter.fromMs === null || Date.parse(t.at) >= filter.fromMs) && (filter.toMs === null || Date.parse(t.at) < filter.toMs) && (filter.region === null || data.beneficiaries.find((b) => b.id === t.beneficiaryId)?.region === filter.region) && (filter.mccGroup === null || groupOfMcc(t.mcc) === filter.mccGroup));
    const asOf = new Date(data.asOf);
    const d = (iso: string | null) => (iso ? mytDateString(new Date(iso)) : null);
    switch (tid) {
      case "funding": {
        const rows = data.fundingRecords.filter((r) => (filter.fromMs === null || Date.parse(r.receivedAt) >= filter.fromMs) && (filter.toMs === null || Date.parse(r.receivedAt) < filter.toMs));
        const total = rows.filter((r) => r.status === "confirmed").reduce((a, r) => a + r.amountSen, 0);
        return [{ kind: "table", id: tid, title, columns: [col("source", "text", lang), col("date", "date", lang), col("amount", "money", lang), col("status", "text", lang)],
          rows: rows.map((r) => [r.sourceName[lang], d(r.receivedAt), r.amountSen, s(STR.status, r.status, lang)]), totals: [STR.doc.total[lang] + " (" + s(STR.status, "confirmed", lang) + ")", null, total, null] }];
      }
      case "sources": {
        const src = fundingBySource(data, filter);
        return [{ kind: "table", id: tid, title, columns: [col("source", "text", lang), col("received", "money", lang), col("issued", "money", lang)],
          rows: src.map((r) => [r.name[lang], r.receivedSen, r.issuedSen]), totals: [STR.doc.total[lang], src.reduce((a, r) => a + r.receivedSen, 0), src.reduce((a, r) => a + r.issuedSen, 0)] }];
      }
      case "credits":
        return [{ kind: "table", id: tid, title, columns: [col("id", "text", lang), col("beneficiary", "text", lang), col("date", "date", lang), col("claimed", "date", lang), col("issued", "money", lang), col("remaining", "money", lang), col("expired", "money", lang), col("status", "text", lang)],
          rows: inScopeCredits.map((c) => [c.id, c.beneficiaryId, d(c.issuedAt), d(c.claimedAt), c.originalSen, c.remainingSen, c.expiredSen, s(STR.status, creditStatus(c, asOf) === "pending" ? "unclaimed" : creditStatus(c, asOf), lang)]),
          totals: [STR.doc.total[lang], null, null, null, inScopeCredits.reduce((a, c) => a + c.originalSen, 0), inScopeCredits.reduce((a, c) => a + c.remainingSen, 0), inScopeCredits.reduce((a, c) => a + c.expiredSen, 0), null] }];
      case "beneficiaries": {
        const ids = [...new Set(inScopeCredits.map((c) => c.beneficiaryId))];
        const rows: Cell[][] = ids.map((id) => {
          const b = data.beneficiaries.find((x) => x.id === id);
          const cs = inScopeCredits.filter((c) => c.beneficiaryId === id);
          const net = inScopeTxns.filter((t) => t.beneficiaryId === id && ["successful", "partially_reversed", "reversed"].includes(t.status)).reduce((a, t) => a + t.amountSen - t.reversedSen, 0);
          return [id, b?.region ?? null, cs.reduce((a, c) => a + c.originalSen, 0), net];
        });
        return [{ kind: "table", id: tid, title, columns: [col("beneficiary", "text", lang), col("region", "text", lang), col("issued", "money", lang), col("spent", "money", lang)], rows, totals: null }];
      }
      case "transactions": {
        const mname = (id: string) => { const m = MCC_MASTER.find((x) => `m-${x.code}` === id); return m ? (lang === "ja" ? m.nameJp : m.nameEn) : id; };
        const rows: Cell[][] = inScopeTxns.map((t) => [t.id, d(t.at), mname(t.merchantId), t.mcc, s(STR.status, t.status, lang), t.amountSen, t.reversedSen, ["successful", "partially_reversed", "reversed"].includes(t.status) ? t.amountSen - t.reversedSen : 0]);
        return [{ kind: "table", id: tid, title, columns: [col("id", "text", lang), col("date", "date", lang), col("merchant", "text", lang), col("mcc", "text", lang), col("status", "text", lang), col("amount", "money", lang), col("reversed", "money", lang), col("net", "money", lang)], rows,
          totals: [STR.doc.total[lang], null, null, null, null, null, rows.reduce((a, r) => a + (r[6] as number), 0), rows.reduce((a, r) => a + (r[7] as number), 0)] }];
      }
      case "mcc": {
        const groups = [...new Set(MCC_MASTER.map((x) => x.group))];
        const rows: Cell[][] = [];
        for (const g of groups) {
          const ts = inScopeTxns.filter((t) => groupOfMcc(t.mcc) === g && ["successful", "partially_reversed", "reversed"].includes(t.status));
          if (ts.length === 0) continue;
          const gross = ts.reduce((a, t) => a + t.amountSen, 0), rev = ts.reduce((a, t) => a + t.reversedSen, 0);
          rows.push([GROUP_NAMES[g][lang], ts.filter((t) => t.status !== "reversed").length, gross, rev, gross - rev]);
        }
        return [{ kind: "table", id: tid, title, columns: [col("category", "text", lang), col("count", "count", lang), col("gross", "money", lang), col("reversed", "money", lang), col("net", "money", lang)], rows,
          totals: [STR.doc.total[lang], rows.reduce((a, r) => a + (r[1] as number), 0), rows.reduce((a, r) => a + (r[2] as number), 0), rows.reduce((a, r) => a + (r[3] as number), 0), rows.reduce((a, r) => a + (r[4] as number), 0)] }];
      }
      case "monthly": {
        const b = breakdown(data, filter, "month", ["net_utilization"], { programName: ctx.programName, groupName: ctx.groupName, lang, suppress });
        return [{ kind: "table", id: tid, title, columns: [col("month", "text", lang), col("net", "money", lang)], rows: b.rows.map((r) => [r.label, r.values[0]]), totals: null }];
      }
      case "expiry": {
        const sum = (xs: number[]) => xs.reduce((a, x) => a + x, 0);
        const by = (st: string[]) => inScopeCredits.filter((c) => st.includes(creditStatus(c, asOf)));
        const soon = inScopeCredits.filter((c) => c.claimedAt !== null && c.spendingExpiry !== null && c.remainingSen > 0 && Date.parse(c.spendingExpiry) > asOf.getTime() && Date.parse(c.spendingExpiry) - asOf.getTime() <= 14 * 86_400_000);
        const rows: Cell[][] = [
          [STR.buckets.unclaimedWithin[lang], by(["pending"]).length, sum(by(["pending"]).map((c) => c.originalSen))],
          [STR.buckets.unclaimedExpired[lang], by(["unclaimed_expired"]).length, sum(by(["unclaimed_expired"]).map((c) => c.expiredSen))],
          [STR.buckets.claimedUsable[lang], by(["available", "partially_used"]).length, sum(by(["available", "partially_used"]).map((c) => c.remainingSen))],
          [STR.buckets.expiringSoon[lang], soon.length, sum(soon.map((c) => c.remainingSen))],
          [STR.buckets.claimedExpired[lang], by(["expired"]).length, sum(by(["expired"]).map((c) => c.expiredSen))],
        ];
        return [{ kind: "table", id: tid, title, columns: [col("item", "text", lang), col("credits", "count", lang), col("amount", "money", lang)], rows, totals: null }, { kind: "text", text: STR.buckets.fundTreatment[lang] }];
      }
      case "reconciliation": {
        const groupsOf = (st: string[]) => inScopeTxns.filter((t) => st.includes(t.status));
        const row = (name: string, st: string[], providerSame: boolean): Cell[] => {
          const ts = groupsOf(st);
          const amt = ts.reduce((a, t) => a + t.amountSen, 0);
          return [name, ts.length, amt, providerSame ? ts.length : 0, providerSame ? amt : 0, providerSame ? 0 : amt];
        };
        const rows: Cell[][] = [row(s(STR.status, "successful", lang), ["successful", "partially_reversed", "reversed"], true), row(s(STR.status, "declined", lang), ["declined", "failed"], true), row(s(STR.status, "pending", lang), ["pending"], false)];
        return [{ kind: "table", id: tid, title, columns: [col("item", "text", lang), col("platform", "count", lang), { key: "platformAmount", label: `${STR.columns.platform[lang]} ${STR.columns.amount[lang]}`, type: "money" }, col("provider", "count", lang), { key: "providerAmount", label: `${STR.columns.provider[lang]} ${STR.columns.amount[lang]}`, type: "money" }, col("variance", "money", lang)], rows, totals: null },
          { kind: "text", text: lang === "ja" ? "保留中の決済は事業者側で未確定のため、差異（要確認）として表示します。" : "Pending payments are unconfirmed at the provider and shown as variances to review." }];
      }
    }
  };

  const doc: Element[] = els;
  for (const blk of report.blocks) {
    const title = blk.title ?? BLOCK_TITLES[blk.type][lang];
    switch (blk.type) {
      case "cover":
        doc.push({ kind: "cover", title: report.title, subtitle: report.subtitle, org: report.branding.displayName, program: ctx.programName, period: label, generated: mytDateString(ctx.now), author: report.author, logoText: report.branding.logoText, color: report.branding.primaryColor, design: report.branding.coverDesign, confidential: report.branding.confidentialityNotice, sponsor: report.branding.sponsorName });
        break;
      case "executive_summary":
        doc.push({ kind: "heading", text: title }, { kind: "text", text: summaryText(values, ctx, label) });
        if (blk.text) doc.push({ kind: "text", text: blk.text });
        break;
      case "kpi_summary":
        doc.push({ kind: "heading", text: title }, kpis((blk.metrics && blk.metrics.length > 0 ? blk.metrics : report.metrics).filter((m) => !(suppress && m === "fee_revenue"))));
        break;
      case "text":
      case "notes":
        doc.push({ kind: "heading", text: title }, { kind: "text", text: blk.text ?? "" });
        break;
      case "data_table":
        if (blk.table) doc.push({ kind: "heading", text: blk.title ?? TABLE_TITLES[blk.table][lang] }, ...tableOf(blk.table));
        break;
      case "bar_chart": case "line_chart": case "donut_chart": case "stacked_chart": {
        const dim = blk.dimension ?? report.dimension;
        const ms = (blk.metrics && blk.metrics.length > 0 ? blk.metrics : [report.metrics[0] ?? "net_utilization"]) as MetricId[];
        if (!supportsDimension(dim, ms)) { warnings.push(`${title}: ${DIMENSION_LABELS[dim][lang]} ✕ ${ms.map(metricName).join(", ")}`); break; }
        ms.forEach((m) => used.add(m));
        const b = breakdown(data, filter, dim, ms, { programName: ctx.programName, groupName: ctx.groupName, lang, suppress });
        const type = blk.type === "bar_chart" ? "bar" : blk.type === "line_chart" ? "line" : blk.type === "donut_chart" ? "donut" : "stacked";
        const rows = b.rows.flatMap((r) => ms.length === 1 ? [{ label: r.label, value: r.values[0] ?? null }] : ms.map((m, i) => ({ label: `${r.label} · ${metricName(m)}`, value: r.values[i] ?? null })));
        const unit = METRIC_DEFINITIONS[ms[0]].unit === "money" ? "money" : "count";
        doc.push({ kind: "heading", text: blk.title ?? `${title}: ${DIMENSION_LABELS[dim][lang]}` }, chart(`${blk.id}`, ms.map(metricName).join(" / "), rows, unit, type));
        if (type === "stacked") doc.push({ kind: "text", text: STR.doc.stackedNote[lang] });
        break;
      }
      case "funding_waterfall":
        ["funding_received", "assistance_issued", "net_utilization", "remaining_funding"].forEach((m) => used.add(m as MetricId));
        doc.push({ kind: "heading", text: title }, chart(blk.id, title, [
          { label: STR.doc.wfReceived[lang], value: values.funding_received }, { label: STR.doc.wfIssued[lang], value: values.assistance_issued },
          { label: STR.doc.wfNet[lang], value: values.net_utilization }, { label: STR.doc.wfRemaining[lang], value: values.remaining_funding },
        ], "money", "waterfall"));
        break;
      case "distribution_funnel":
        ["beneficiaries_registered", "beneficiaries_reached", "beneficiaries_claimed", "beneficiaries_utilized"].forEach((m) => used.add(m as MetricId));
        doc.push({ kind: "heading", text: title }, chart(blk.id, title, [
          { label: STR.doc.funnelRegistered[lang], value: values.beneficiaries_registered }, { label: STR.doc.funnelReached[lang], value: values.beneficiaries_reached },
          { label: STR.doc.funnelClaimed[lang], value: values.beneficiaries_claimed }, { label: STR.doc.funnelUtilized[lang], value: values.beneficiaries_utilized },
        ], "count", "funnel"));
        break;
      case "program_breakdown": {
        const ms: MetricId[] = ["assistance_issued", "net_utilization", "utilization_rate"];
        const b = breakdown(data, filter, "program", ms, { programName: ctx.programName, groupName: ctx.groupName, lang, suppress });
        ms.forEach((m) => used.add(m));
        doc.push({ kind: "heading", text: title }, { kind: "table", id: blk.id, title, columns: [col("program", "text", lang), col("issued", "money", lang), col("net", "money", lang), col("utilRate", "rate", lang)], rows: b.rows.map((r) => [r.label, ...r.values]), totals: null });
        break;
      }
      case "mcc_breakdown": {
        const b = breakdown(data, filter, "mcc_category", ["net_utilization"], { programName: ctx.programName, groupName: ctx.groupName, lang, suppress });
        used.add("net_utilization");
        doc.push({ kind: "heading", text: title }, chart(blk.id, title, b.rows.map((r) => ({ label: r.label, value: r.values[0] })), "money", "bar"), ...tableOf("mcc"));
        break;
      }
      case "beneficiary_overview": {
        const ms: MetricId[] = ["beneficiaries_registered", "beneficiaries_reached", "beneficiaries_claimed", "beneficiaries_utilized"];
        ms.forEach((m) => used.add(m));
        const b = breakdown(data, filter, "region", ms, { programName: ctx.programName, groupName: ctx.groupName, lang, suppress });
        doc.push({ kind: "heading", text: title }, kpis(ms), { kind: "table", id: blk.id, title: DIMENSION_LABELS.region[lang], columns: [col("region", "text", lang), col("registered", "count", lang), col("reached", "count", lang), col("claimedN", "count", lang), col("utilized", "count", lang)], rows: b.rows.map((r) => [r.label, ...r.values]), totals: null });
        break;
      }
      case "impact_outcomes":
        ["beneficiaries_reached", "beneficiaries_utilized", "assistance_issued", "net_utilization"].forEach((m) => used.add(m as MetricId));
        doc.push({ kind: "heading", text: title }, kpis(["beneficiaries_reached", "beneficiaries_utilized", "assistance_issued", "net_utilization"]), { kind: "text", text: STR.doc.measured[lang] }, { kind: "notice", text: STR.doc.noEvidence[lang] }, { kind: "text", text: STR.doc.evidence[lang] });
        break;
      case "finance_appendix": {
        ["funding_received", "assistance_issued", "net_utilization", "fee_revenue"].forEach((m) => used.add(m as MetricId));
        doc.push({ kind: "heading", text: title }, ...tableOf("sources"));
        if (!suppress) doc.push(kpis(["fee_revenue"]), { kind: "text", text: STR.doc.feeNote[lang] });
        break;
      }
      case "audit_appendix": {
        doc.push({ kind: "heading", text: title });
        if (ctx.audit.length === 0) { doc.push({ kind: "notice", text: STR.doc.noAudit[lang] }); break; }
        doc.push({ kind: "table", id: blk.id, title, columns: [col("time", "text", lang), col("user", "text", lang), col("action", "text", lang), col("target", "text", lang)],
          rows: ctx.audit.slice(0, 60).map((a) => [a.at.slice(0, 16).replace("T", " "), a.userName, a.action, a.target]), totals: null });
        break;
      }
      case "methodology": {
        doc.push({ kind: "heading", text: title });
        break; // 指標定義は metricRows として末尾に付ける
      }
    }
  }

  const methodIncluded = report.blocks.some((b) => b.type === "methodology");
  const metricRows = [...used].map((id) => {
    const m = METRIC_DEFINITIONS[id];
    return { id, name: metricName(id), value: values[id], unit: m.unit, definition: m.definition[lang], formula: m.formula, basis: m.dateBasis };
  });
  if (methodIncluded) {
    doc.push({ kind: "table", id: "metric-defs", title: BLOCK_TITLES.methodology[lang], columns: [col("metric", "text", lang), col("definition", "text", lang), col("formula", "text", lang), col("basis", "text", lang)],
      rows: metricRows.map((m) => [m.name, m.definition, m.formula, m.basis]), totals: null });
  }

  const scope = [
    `${STR.doc.scopeOrg[lang]}: ${ctx.orgName}`, `${STR.doc.scopeModel[lang]}: ${ctx.modelName}`, `${STR.doc.scopeUseCase[lang]}: ${ctx.useCaseName}`,
    `${STR.doc.scopeProgram[lang]}: ${ctx.programName}`, `${STR.doc.scopePeriod[lang]}: ${label}`, `${STR.doc.scopeRegion[lang]}: ${report.filters.region ?? STR.doc.scopeAll[lang]}`,
    `${STR.doc.scopeMcc[lang]}: ${report.filters.mccGroup ? GROUP_NAMES[report.filters.mccGroup][lang] : STR.doc.scopeAll[lang]}`, `${STR.doc.scopeAsOf[lang]}: ${asOfDate}`,
  ];

  return {
    lang, title: report.title, elements: doc, warnings, scope, metricRows, generatedAt: ctx.now.toISOString(),
    confidential: report.branding.confidentialityNotice, footer: report.branding.footer, header: report.branding.header || report.branding.displayName, color: report.branding.primaryColor,
  };
}
