"use client";

import { useMemo, useState } from "react";
import type { ViewKind } from "../../modules/dashboard/config.ts";
import { VIEW_RESPONSIBILITY, kpiLabel, visibleKpis } from "../../modules/dashboard/config.ts";
import { DEMO_AS_OF, REGIONS } from "../../modules/demo/program-data.ts";
import { MCC_MASTER } from "../../modules/mcc/mcc.ts";
import type { CategoryGroup } from "../../modules/mcc/mcc.ts";
import {
  METRIC_DEFINITIONS, NO_FILTER, computeMetrics, fundingBySource, hasAnyData, monthlyNetUtilization, spendByMccGroup,
} from "../../modules/metrics/metrics.ts";
import type { MetricFilter, MetricId, MetricValues } from "../../modules/metrics/metrics.ts";
import { formatRM } from "../../modules/money/money.ts";
import type { UseCaseDefinition } from "../../modules/catalog/registry.ts";
import { fill } from "../../i18n/index.ts";
import type { Locale, Messages } from "../../i18n/index.ts";
import { BarList } from "./charts.tsx";
import { Wallet } from "../wallet/wallet.tsx";
import { IssuePanel } from "./sections.tsx";
import { useProgram } from "./ctx.tsx";
import { ALL_WIDGETS, PRESET_IDS, addItem, applyPreset, move, removeItem, sanitize } from "../../modules/dashboard/layout.ts";
import type { DashboardLayout, PresetId, WidgetId } from "../../modules/dashboard/layout.ts";

type GroupKey = keyof Messages["sim"]["groups"];
type Preset = "all" | "30" | "90" | "180";

const DAY = 86_400_000;
const PRESETS: Preset[] = ["all", "30", "90", "180"];

function windowOf(preset: Preset): { from: number | null; to: number | null; prevFrom: number | null; prevTo: number | null } {
  const to = Date.parse(DEMO_AS_OF) + 1;
  if (preset === "all") return { from: null, to: null, prevFrom: null, prevTo: null };
  const len = Number(preset) * DAY;
  return { from: to - len, to, prevFrom: to - 2 * len, prevTo: to - len };
}

function formatValue(id: MetricId, v: number | null, na: string): string {
  if (v === null) return na;
  const unit = METRIC_DEFINITIONS[id].unit;
  if (unit === "money") return formatRM(v);
  if (unit === "rate") return `${(v * 100).toFixed(1)}%`;
  return String(v);
}

// 比較は「期間が選ばれていて、前の期間に実績があり、フロー系の指標」のときだけ表示する。
function delta(id: MetricId, cur: number | null, prev: number | null): string | null {
  if (cur === null || prev === null) return null;
  if (METRIC_DEFINITIONS[id].dateBasis === "as_of_snapshot") return null;
  if (METRIC_DEFINITIONS[id].unit === "rate") {
    const pts = (cur - prev) * 100;
    return `${pts >= 0 ? "+" : ""}${pts.toFixed(1)} pt`;
  }
  if (prev === 0) return null;
  const pct = ((cur - prev) / Math.abs(prev)) * 100;
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

const DRILL: Partial<Record<MetricId, string>> = {
  funding_received: "funding", remaining_funding: "funding", assistance_issued: "credits", unclaimed_balance: "credits", active_unspent_balance: "credits", expired_balance: "credits", claim_rate: "credits",
  beneficiaries_registered: "beneficiaries", beneficiaries_reached: "beneficiaries", beneficiaries_claimed: "beneficiaries", beneficiaries_utilized: "beneficiaries",
  gross_utilization: "transactions", net_utilization: "transactions", utilization_rate: "transactions", successful_txn_count: "transactions", pending_txn_count: "transactions", payment_success_rate: "transactions", fee_revenue: "reconciliation", expiring_credits: "expiring",
};
const WIDGET_LABEL: Record<WidgetId, [string, string]> = { funding: ["Funding flow", "原資の流れ"], monthly: ["Monthly net utilization", "月別純利用額"], mcc: ["Spend by MCC category", "MCCカテゴリ別利用"], funnel: ["Distribution funnel", "配布ファネル"], sources: ["Funding sources", "原資ソース別"], actions: ["Action center", "アクションセンター"] };
const PRESET_LABEL: Record<PresetId, [string, string]> = { executive: ["Executive", "経営層"], program: ["Program", "プログラム"], finance: ["Finance", "経理"], operations: ["Operations", "オペレーション"], impact: ["Impact", "インパクト"], audit: ["Audit", "監査"] };

export function Dashboard({ def, locale, m }: { def: UseCaseDefinition; locale: Locale; m: Messages }) {
  const pc = useProgram();
  const { data, user, policy, repo, tt, base } = pc;
  const view: ViewKind = user.view;
  const [preset, setPreset] = useState<Preset>("all");
  const [region, setRegion] = useState<string | null>(null);
  const [group, setGroup] = useState<CategoryGroup | null>(null);
  const [openDef, setOpenDef] = useState<MetricId | null>(null);
  const [editing, setEditing] = useState(false);

  const allowedKpis = useMemo(() => visibleKpis(def.businessModelId, view), [def.businessModelId, view]);
  const allowedWidgets = useMemo(() => ALL_WIDGETS.filter((w) => (w === "actions" ? policy.showActionCenter : w === "sources" ? policy.showFundingBreakdown : policy.showCharts)), [policy]);
  const layoutKey = `dash.layout.${user.id}`;
  const stored = repo.getValue<DashboardLayout | null>(layoutKey, null);
  const layout = sanitize(stored ?? { kpis: allowedKpis, widgets: allowedWidgets }, allowedKpis, allowedWidgets);
  const saveLayout = (l: DashboardLayout) => repo.setValue(layoutKey, sanitize(l, allowedKpis, allowedWidgets));

  const win = windowOf(preset);
  const effectiveRegion = policy.showRegionFilter ? region : null;
  const filter: MetricFilter = { fromMs: win.from, toMs: win.to, region: effectiveRegion, mccGroup: group };
  const prevFilter: MetricFilter | null = win.prevFrom === null ? null : { ...filter, fromMs: win.prevFrom, toMs: win.prevTo };
  const dep = [data, win.from, win.to, effectiveRegion, group] as const;
  const values: MetricValues = useMemo(() => computeMetrics(data, filter), dep);
  const prev: MetricValues | null = useMemo(() => (prevFilter ? computeMetrics(data, prevFilter) : null), [data, win.prevFrom, win.prevTo, effectiveRegion, group]);
  const monthly = useMemo(() => monthlyNetUtilization(data, filter), dep);
  const byGroup = useMemo(() => spendByMccGroup(data, filter), dep);
  const sources = useMemo(() => fundingBySource(data, filter), dep);

  const groupLabel = (g: CategoryGroup | "unknown") => (g === "unknown" ? m.dashboard.unknownCategory : m.sim.groups[g as GroupKey]);
  const filtersActive = preset !== "all" || region !== null || group !== null;
  const asOfDate = data.asOf.slice(0, 10);
  const mccGroups = [...new Set(MCC_MASTER.map((x) => x.group))];
  const num = (id: MetricId) => values[id] ?? 0;
  const drillQuery = () => {
    const q = new URLSearchParams();
    if (win.from !== null && win.to !== null) { q.set("from", new Date(win.from).toISOString()); q.set("to", new Date(win.to).toISOString()); }
    if (effectiveRegion) q.set("region", effectiveRegion);
    if (group) q.set("group", group);
    const s = q.toString();
    return s ? `?${s}` : "";
  };

  if (policy.showWallet) {
    return (
      <section aria-labelledby="dash-title" className="mt-6">
        <h2 id="dash-title" className="text-lg font-semibold">{m.dashboard.title}</h2>
        <UserSwitcher />
        <p className="mt-4 rounded-xl border border-line bg-white px-4 py-3 text-sm">{m.dashboard.beneficiaryNote}</p>
        <div className="mt-4"><Wallet /></div>
      </section>
    );
  }

  const widget = (w: WidgetId) => {
    switch (w) {
      case "funding": return <BarList key={w} testId="chart-funding" title={m.dashboard.chartFunding} empty={m.dashboard.noChartData} rows={[
        { label: m.dashboard.legendFunding, value: num("funding_received"), display: formatRM(num("funding_received")), tone: "blue" },
        { label: m.dashboard.legendIssued, value: num("assistance_issued"), display: formatRM(num("assistance_issued")), tone: "sage" },
        { label: m.dashboard.legendNet, value: Math.max(0, num("net_utilization")), display: formatRM(num("net_utilization")), tone: "primary" }]} />;
      case "monthly": return <BarList key={w} testId="chart-monthly" title={m.dashboard.chartMonthly} empty={m.dashboard.noChartData} rows={monthly.map((x) => ({ label: x.month, value: Math.max(0, x.netSen), display: formatRM(x.netSen) }))} />;
      case "mcc": return <BarList key={w} testId="chart-mcc" title={m.dashboard.chartMcc} empty={m.dashboard.noChartData} rows={byGroup.map((x) => ({ label: groupLabel(x.group), value: Math.max(0, x.netSen), display: formatRM(x.netSen), tone: "sage" }))} />;
      case "funnel": return <BarList key={w} testId="chart-funnel" title={m.dashboard.chartFunnel} empty={m.dashboard.noChartData} rows={[
        { label: m.dashboard.funnelRegistered, value: num("beneficiaries_registered"), display: String(num("beneficiaries_registered")) },
        { label: m.dashboard.funnelReached, value: num("beneficiaries_reached"), display: String(num("beneficiaries_reached")) },
        { label: m.dashboard.funnelClaimed, value: num("beneficiaries_claimed"), display: String(num("beneficiaries_claimed")) },
        { label: m.dashboard.funnelUtilized, value: num("beneficiaries_utilized"), display: String(num("beneficiaries_utilized")) }]} />;
      case "sources": return <BarList key={w} testId="chart-sources" title={m.dashboard.chartSources} empty={m.dashboard.noChartData} rows={sources.flatMap((x) => [
        { label: `${x.name[locale]} / ${m.dashboard.sourceReceived}`, value: x.receivedSen, display: formatRM(x.receivedSen), tone: "blue" as const },
        { label: `${x.name[locale]} / ${m.dashboard.sourceIssued}`, value: x.issuedSen, display: formatRM(x.issuedSen), tone: "sand" as const }])} />;
      case "actions": return (
        <section key={w} className="rounded-2xl border border-line bg-white p-4 lg:col-span-2" aria-labelledby="action-title" data-testid="action-center">
          <h3 id="action-title" className="text-sm font-semibold">{m.dashboard.actionTitle}</h3>
          <p className="text-xs text-muted">{m.dashboard.actionNote}</p>
          <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
            <li className="flex justify-between rounded-xl bg-surface px-3 py-2"><a className="underline" href={`${base}/drill/credits${drillQuery()}`}>{m.dashboard.actionUnclaimed}</a><span className="tabular-nums font-semibold">{formatValue("unclaimed_balance", values.unclaimed_balance, m.dashboard.na)}</span></li>
            <li className="flex justify-between rounded-xl bg-surface px-3 py-2"><a className="underline" href={`${base}/drill/expiring${drillQuery()}`}>{m.dashboard.actionExpiring}</a><span className="tabular-nums font-semibold">{values.expiring_credits}</span></li>
            <li className="flex justify-between rounded-xl bg-surface px-3 py-2"><a className="underline" href={`${base}/drill/transactions${drillQuery()}`}>{m.dashboard.actionPending}</a><span className="tabular-nums font-semibold">{values.pending_txn_count}</span></li>
          </ul>
        </section>
      );
    }
  };

  return (
    <section aria-labelledby="dash-title" className="mt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="dash-title" className="text-lg font-semibold">{m.dashboard.title}</h2>
          <p className="text-xs text-muted">{fill(m.dashboard.asOf, { date: asOfDate })} / {m.dashboard.dataNote}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {!policy.canEdit ? <span className="rounded-full bg-sand px-3 py-1 font-semibold">{m.dashboard.readOnly}</span> : null}
          {policy.aggregateOnly ? <span className="rounded-full bg-primary-tint px-3 py-1 font-semibold">{m.dashboard.aggregateOnly}</span> : null}
          {policy.canEdit ? <button type="button" onClick={() => setEditing(!editing)} aria-pressed={editing} className="rounded-xl border border-line bg-white px-3 py-1.5 text-sm font-medium" data-testid="edit-dashboard">{editing ? tt("Done editing", "編集を終了") : tt("Customize dashboard", "ダッシュボードを編集")}</button> : null}
        </div>
      </div>

      <UserSwitcher />

      {editing ? (
        <div className="mt-3 rounded-2xl border border-primary bg-primary-tint p-4" data-testid="edit-panel">
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-xs font-semibold">{tt("Apply preset", "プリセットを適用")}
              <select className="mt-1 block rounded-xl border border-line bg-white px-3 py-2 text-sm" defaultValue="" onChange={(e) => { if (e.target.value) saveLayout(applyPreset(e.target.value as PresetId, allowedKpis, allowedWidgets)); e.target.value = ""; }} data-testid="preset-select">
                <option value="">{tt("Choose…", "選択…")}</option>{PRESET_IDS.map((id) => <option key={id} value={id}>{tt(...PRESET_LABEL[id])}</option>)}
              </select></label>
            <button type="button" className="rounded-xl border border-line bg-white px-3 py-2 text-sm" onClick={() => repo.setValue(layoutKey, null)}>{tt("Reset layout", "初期状態に戻す")}</button>
          </div>
          <p className="mt-2 text-xs text-muted">{tt("Add or remove KPIs and widgets, and reorder with ↑ ↓. Saved per user. You only see KPIs your role may view.", "KPI・ウィジェットの追加/削除と、↑ ↓での並べ替えができます。ユーザーごとに保存されます。ロールで許可されたKPIのみ選べます。")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {allowedKpis.filter((k) => !layout.kpis.includes(k)).map((k) => <button key={k} type="button" className="rounded-full border border-line bg-white px-3 py-1 text-xs" onClick={() => saveLayout({ ...layout, kpis: addItem(layout.kpis, k) })}>+ {kpiLabel(def.businessModelId, k, METRIC_DEFINITIONS[k].name)[locale]}</button>)}
            {allowedWidgets.filter((w) => !layout.widgets.includes(w)).map((w) => <button key={w} type="button" className="rounded-full border border-line bg-white px-3 py-1 text-xs" onClick={() => saveLayout({ ...layout, widgets: addItem(layout.widgets, w) })}>+ {tt(...WIDGET_LABEL[w])}</button>)}
          </div>
        </div>
      ) : null}

      <fieldset className="mt-4 rounded-2xl border border-line bg-surface p-4">
        <legend className="px-1 text-sm font-semibold">{m.dashboard.filters}</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="d-range" className="block text-xs font-semibold text-muted">{m.dashboard.dateRange}</label>
            <select id="d-range" value={preset} onChange={(e) => setPreset(e.target.value as Preset)} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm">
              {PRESETS.map((x) => <option key={x} value={x}>{x === "all" ? m.dashboard.presetAll : x === "30" ? m.dashboard.preset30 : x === "90" ? m.dashboard.preset90 : m.dashboard.preset180}</option>)}
            </select>
          </div>
          {policy.showRegionFilter ? (
            <div>
              <label htmlFor="d-region" className="block text-xs font-semibold text-muted">{m.dashboard.region}</label>
              <select id="d-region" value={region ?? ""} onChange={(e) => setRegion(e.target.value === "" ? null : e.target.value)} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm">
                <option value="">{m.dashboard.allRegions}</option>{REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          ) : null}
          <div>
            <label htmlFor="d-mcc" className="block text-xs font-semibold text-muted">{m.dashboard.mccCategory}</label>
            <select id="d-mcc" value={group ?? ""} onChange={(e) => setGroup(e.target.value === "" ? null : (e.target.value as CategoryGroup))} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm">
              <option value="">{m.dashboard.allCategories}</option>{mccGroups.map((g) => <option key={g} value={g}>{m.sim.groups[g as GroupKey]}</option>)}
            </select>
          </div>
          <div className="flex items-end">
            <button type="button" disabled={!filtersActive} onClick={() => { setPreset("all"); setRegion(null); setGroup(null); }} className="rounded-xl border border-line bg-white px-3 py-2 text-sm disabled:opacity-40">{m.dashboard.clear}</button>
          </div>
        </div>
      </fieldset>

      {policy.canEdit && !editing ? <div className="mt-4"><IssuePanel /></div> : null}

      {!hasAnyData(values) ? (
        <div className="mt-4 rounded-2xl border border-line bg-white p-6" data-testid="empty-state">
          <h3 className="font-semibold">{m.dashboard.emptyTitle}</h3>
          <p className="mt-1 text-sm text-muted">{m.dashboard.emptyDesc}</p>
        </div>
      ) : (
        <>
          <h3 className="mt-6 text-sm font-semibold">{m.dashboard.kpiTitle}</h3>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="kpi-list">
            {layout.kpis.map((id, i) => {
              const d = METRIC_DEFINITIONS[id];
              const label = kpiLabel(def.businessModelId, id, d.name)[locale];
              const change = prev ? delta(id, values[id], prev[id]) : null;
              const open = openDef === id;
              const drill = DRILL[id];
              return (
                <li key={id} data-testid={`kpi-${id}`} className="rounded-2xl border border-line bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-muted">{label}</p>
                    <button type="button" aria-expanded={open} onClick={() => setOpenDef(open ? null : id)} className="rounded-lg border border-line px-2 text-xs" aria-label={`${open ? m.dashboard.hideDefinition : m.dashboard.showDefinition}: ${label}`}>?</button>
                  </div>
                  <p className="mt-1 text-2xl font-semibold tabular-nums" data-testid={`kpi-value-${id}`}>{formatValue(id, values[id], m.dashboard.na)}</p>
                  {change ? <p className="text-xs text-muted">{change} {m.dashboard.vsPrevious}</p> : null}
                  {drill ? <a className="mt-1 inline-block text-xs underline" href={`${base}/drill/${drill}${drillQuery()}`} data-testid={`drill-${id}`}>{tt("Details", "明細を見る")}</a> : null}
                  {editing ? <div className="mt-2 flex gap-1 text-xs"><button type="button" aria-label="up" onClick={() => saveLayout({ ...layout, kpis: move(layout.kpis, i, -1) })}>↑</button><button type="button" aria-label="down" onClick={() => saveLayout({ ...layout, kpis: move(layout.kpis, i, 1) })}>↓</button><button type="button" aria-label="remove" onClick={() => saveLayout({ ...layout, kpis: removeItem(layout.kpis, id) })}>✕</button></div> : null}
                  {open ? (
                    <div className="mt-2 border-t border-line pt-2 text-xs text-muted">
                      <p>{d.definition[locale]}</p>
                      <p className="mt-1">{m.dashboard.formula}: <code>{d.formula}</code></p>
                      <p>{m.dashboard.dateBasis}: {m.dashboard[`basis_${d.dateBasis}` as keyof Messages["dashboard"]] as string}</p>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {layout.widgets.map((w, i) => (
              <div key={w} className={w === "actions" ? "lg:col-span-2" : ""}>
                {editing ? <div className="mb-1 flex items-center gap-1 text-xs"><b>{tt(...WIDGET_LABEL[w])}</b><button type="button" aria-label="up" onClick={() => saveLayout({ ...layout, widgets: move(layout.widgets, i, -1) })}>↑</button><button type="button" aria-label="down" onClick={() => saveLayout({ ...layout, widgets: move(layout.widgets, i, 1) })}>↓</button><button type="button" aria-label="remove" onClick={() => saveLayout({ ...layout, widgets: removeItem(layout.widgets, w) })}>✕</button></div> : null}
                {widget(w)}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function UserSwitcher() {
  const { users, user, setUserId, locale, m } = useProgram();
  return (
    <div className="mt-3 rounded-2xl border border-line bg-white p-4">
      <label htmlFor="user-switch" className="block text-xs font-semibold text-muted">{m.dashboard.switchUser}</label>
      <select id="user-switch" value={user.id} onChange={(e) => setUserId(e.target.value)} className="mt-1 w-full max-w-md rounded-xl border border-line bg-white px-3 py-2 text-sm">
        {users.map((u) => <option key={u.id} value={u.id}>{u.name} / {u.role[locale]}</option>)}
      </select>
      <p className="mt-2 text-sm" data-testid="user-responsibility">{VIEW_RESPONSIBILITY[user.view][locale]}</p>
      <p className="text-xs text-muted">{m.dashboard.demoUser}</p>
    </div>
  );
}
