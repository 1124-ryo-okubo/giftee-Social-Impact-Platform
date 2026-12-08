"use client";

import { useEffect, useMemo, useState } from "react";
import type { ViewKind } from "../../modules/dashboard/config.ts";
import { VIEW_POLICY, VIEW_RESPONSIBILITY, kpiLabel, usersFor, visibleKpis } from "../../modules/dashboard/config.ts";
import { DEMO_AS_OF, REGIONS, generateProgramData } from "../../modules/demo/program-data.ts";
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
import { PaymentSimulator } from "./payment-simulator.tsx";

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

const userKey = (programId: string) => `gsip.user.${programId}`;

export function Dashboard({ def, locale, m }: { def: UseCaseDefinition; locale: Locale; m: Messages }) {
  const data = useMemo(() => generateProgramData(def.id), [def.id]);
  const users = useMemo(() => usersFor(def.businessModelId), [def.businessModelId]);
  const [userId, setUserId] = useState(users[0].id);
  const [preset, setPreset] = useState<Preset>("all");
  const [region, setRegion] = useState<string | null>(null);
  const [group, setGroup] = useState<CategoryGroup | null>(null);
  const [openDef, setOpenDef] = useState<MetricId | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(userKey(def.defaultProgramId));
      if (saved && users.some((u) => u.id === saved)) setUserId(saved);
    } catch {
      // 保存できない環境では既定ユーザーのまま
    }
  }, [def.defaultProgramId, users]);

  function switchUser(id: string) {
    setUserId(id);
    try {
      window.localStorage.setItem(userKey(def.defaultProgramId), id);
    } catch {
      // 保存できなくても切り替える
    }
  }

  const user = users.find((u) => u.id === userId) ?? users[0];
  const view: ViewKind = user.view;
  const policy = VIEW_POLICY[view];
  const win = windowOf(preset);
  const effectiveRegion = policy.showRegionFilter ? region : null;
  const filter: MetricFilter = { fromMs: win.from, toMs: win.to, region: effectiveRegion, mccGroup: group };
  const prevFilter: MetricFilter | null = win.prevFrom === null ? null : { ...filter, fromMs: win.prevFrom, toMs: win.prevTo };

  const values: MetricValues = useMemo(() => computeMetrics(data, filter), [data, win.from, win.to, effectiveRegion, group]);
  const prev: MetricValues | null = useMemo(() => (prevFilter ? computeMetrics(data, prevFilter) : null), [data, win.prevFrom, win.prevTo, effectiveRegion, group]);
  const monthly = useMemo(() => monthlyNetUtilization(data, filter), [data, win.from, win.to, effectiveRegion, group]);
  const byGroup = useMemo(() => spendByMccGroup(data, filter), [data, win.from, win.to, effectiveRegion, group]);
  const sources = useMemo(() => fundingBySource(data, filter), [data, win.from, win.to, effectiveRegion, group]);

  const kpis = visibleKpis(def.businessModelId, view);
  const groupLabel = (g: CategoryGroup | "unknown") => (g === "unknown" ? m.dashboard.unknownCategory : m.sim.groups[g as GroupKey]);
  const filtersActive = preset !== "all" || region !== null || group !== null;
  const asOfDate = DEMO_AS_OF.slice(0, 10);
  const mccGroups = [...new Set(MCC_MASTER.map((x) => x.group))];
  const num = (id: MetricId) => values[id] ?? 0;

  if (policy.showWallet) {
    return (
      <section aria-labelledby="dash-title" className="mt-6">
        <h2 id="dash-title" className="text-lg font-semibold">{m.dashboard.title}</h2>
        <UserSwitcher users={users} userId={userId} onChange={switchUser} locale={locale} m={m} />
        <p className="mt-4 rounded-xl border border-line bg-white px-4 py-3 text-sm">{m.dashboard.beneficiaryNote}</p>
        <div className="mt-4"><PaymentSimulator m={m} /></div>
      </section>
    );
  }

  return (
    <section aria-labelledby="dash-title" className="mt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="dash-title" className="text-lg font-semibold">{m.dashboard.title}</h2>
          <p className="text-xs text-muted">{fill(m.dashboard.asOf, { date: asOfDate })} / {m.dashboard.dataNote}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {!policy.canEdit ? <span className="rounded-full bg-sand px-3 py-1 font-semibold">{m.dashboard.readOnly}</span> : null}
          {policy.aggregateOnly ? <span className="rounded-full bg-primary-tint px-3 py-1 font-semibold">{m.dashboard.aggregateOnly}</span> : null}
        </div>
      </div>

      <UserSwitcher users={users} userId={userId} onChange={switchUser} locale={locale} m={m} />

      <fieldset className="mt-4 rounded-2xl border border-line bg-surface p-4">
        <legend className="px-1 text-sm font-semibold">{m.dashboard.filters}</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="d-range" className="block text-xs font-semibold text-muted">{m.dashboard.dateRange}</label>
            <select id="d-range" value={preset} onChange={(e) => setPreset(e.target.value as Preset)} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm">
              {PRESETS.map((p) => (
                <option key={p} value={p}>{p === "all" ? m.dashboard.presetAll : p === "30" ? m.dashboard.preset30 : p === "90" ? m.dashboard.preset90 : m.dashboard.preset180}</option>
              ))}
            </select>
          </div>
          {policy.showRegionFilter ? (
            <div>
              <label htmlFor="d-region" className="block text-xs font-semibold text-muted">{m.dashboard.region}</label>
              <select id="d-region" value={region ?? ""} onChange={(e) => setRegion(e.target.value === "" ? null : e.target.value)} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm">
                <option value="">{m.dashboard.allRegions}</option>
                {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          ) : null}
          <div>
            <label htmlFor="d-mcc" className="block text-xs font-semibold text-muted">{m.dashboard.mccCategory}</label>
            <select id="d-mcc" value={group ?? ""} onChange={(e) => setGroup(e.target.value === "" ? null : (e.target.value as CategoryGroup))} className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm">
              <option value="">{m.dashboard.allCategories}</option>
              {mccGroups.map((g) => <option key={g} value={g}>{m.sim.groups[g as GroupKey]}</option>)}
            </select>
          </div>
          <div className="flex items-end">
            <button type="button" disabled={!filtersActive} onClick={() => { setPreset("all"); setRegion(null); setGroup(null); }} className="rounded-xl border border-line bg-white px-3 py-2 text-sm disabled:opacity-40">
              {m.dashboard.clear}
            </button>
          </div>
        </div>
      </fieldset>

      {!hasAnyData(values) ? (
        <div className="mt-4 rounded-2xl border border-line bg-white p-6" data-testid="empty-state">
          <h3 className="font-semibold">{m.dashboard.emptyTitle}</h3>
          <p className="mt-1 text-sm text-muted">{m.dashboard.emptyDesc}</p>
        </div>
      ) : (
        <>
          <h3 className="mt-6 text-sm font-semibold">{m.dashboard.kpiTitle}</h3>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="kpi-list">
            {kpis.map((id) => {
              const d = METRIC_DEFINITIONS[id];
              const label = kpiLabel(def.businessModelId, id, d.name)[locale];
              const change = prev ? delta(id, values[id], prev[id]) : null;
              const open = openDef === id;
              return (
                <li key={id} data-testid={`kpi-${id}`} className="rounded-2xl border border-line bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-muted">{label}</p>
                    <button type="button" aria-expanded={open} onClick={() => setOpenDef(open ? null : id)} className="rounded-lg border border-line px-2 text-xs" aria-label={`${open ? m.dashboard.hideDefinition : m.dashboard.showDefinition}: ${label}`}>
                      ?
                    </button>
                  </div>
                  <p className="mt-1 text-2xl font-semibold tabular-nums" data-testid={`kpi-value-${id}`}>{formatValue(id, values[id], m.dashboard.na)}</p>
                  {change ? <p className="text-xs text-muted">{change} {m.dashboard.vsPrevious}</p> : null}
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

          {policy.showCharts ? (
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <BarList
                testId="chart-funding" title={m.dashboard.chartFunding} empty={m.dashboard.noChartData}
                rows={[
                  { label: m.dashboard.legendFunding, value: num("funding_received"), display: formatRM(num("funding_received")), tone: "blue" },
                  { label: m.dashboard.legendIssued, value: num("assistance_issued"), display: formatRM(num("assistance_issued")), tone: "sage" },
                  { label: m.dashboard.legendNet, value: Math.max(0, num("net_utilization")), display: formatRM(num("net_utilization")), tone: "primary" },
                ]}
              />
              <BarList
                testId="chart-monthly" title={m.dashboard.chartMonthly} empty={m.dashboard.noChartData}
                rows={monthly.map((p) => ({ label: p.month, value: Math.max(0, p.netSen), display: formatRM(p.netSen) }))}
              />
              <BarList
                testId="chart-mcc" title={m.dashboard.chartMcc} empty={m.dashboard.noChartData}
                rows={byGroup.map((p) => ({ label: groupLabel(p.group), value: Math.max(0, p.netSen), display: formatRM(p.netSen), tone: "sage" }))}
              />
              <BarList
                testId="chart-funnel" title={m.dashboard.chartFunnel} empty={m.dashboard.noChartData}
                rows={[
                  { label: m.dashboard.funnelRegistered, value: num("beneficiaries_registered"), display: String(num("beneficiaries_registered")) },
                  { label: m.dashboard.funnelReached, value: num("beneficiaries_reached"), display: String(num("beneficiaries_reached")) },
                  { label: m.dashboard.funnelClaimed, value: num("beneficiaries_claimed"), display: String(num("beneficiaries_claimed")) },
                  { label: m.dashboard.funnelUtilized, value: num("beneficiaries_utilized"), display: String(num("beneficiaries_utilized")) },
                ]}
              />
              {policy.showFundingBreakdown ? (
                <BarList
                  testId="chart-sources" title={m.dashboard.chartSources} empty={m.dashboard.noChartData}
                  rows={sources.flatMap((s) => [
                    { label: `${s.name[locale]} / ${m.dashboard.sourceReceived}`, value: s.receivedSen, display: formatRM(s.receivedSen), tone: "blue" as const },
                    { label: `${s.name[locale]} / ${m.dashboard.sourceIssued}`, value: s.issuedSen, display: formatRM(s.issuedSen), tone: "sand" as const },
                  ])}
                />
              ) : null}
            </div>
          ) : null}

          {policy.showActionCenter ? (
            <section className="mt-6 rounded-2xl border border-line bg-white p-4" aria-labelledby="action-title" data-testid="action-center">
              <h3 id="action-title" className="text-sm font-semibold">{m.dashboard.actionTitle}</h3>
              <p className="text-xs text-muted">{m.dashboard.actionNote}</p>
              <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
                <li className="flex justify-between rounded-xl bg-surface px-3 py-2"><span>{m.dashboard.actionUnclaimed}</span><span className="tabular-nums font-semibold">{formatValue("unclaimed_balance", values.unclaimed_balance, m.dashboard.na)}</span></li>
                <li className="flex justify-between rounded-xl bg-surface px-3 py-2"><span>{m.dashboard.actionExpiring}</span><span className="tabular-nums font-semibold">{values.expiring_credits}</span></li>
                <li className="flex justify-between rounded-xl bg-surface px-3 py-2"><span>{m.dashboard.actionPending}</span><span className="tabular-nums font-semibold">{values.pending_txn_count}</span></li>
              </ul>
            </section>
          ) : null}
        </>
      )}

      <details className="mt-6 rounded-2xl border border-line bg-white p-4">
        <summary className="cursor-pointer text-sm font-semibold">{m.dashboard.tryPayment}</summary>
        <div className="mt-3"><PaymentSimulator m={m} /></div>
      </details>
    </section>
  );
}

function UserSwitcher({
  users, userId, onChange, locale, m,
}: { users: ReturnType<typeof usersFor>; userId: string; onChange: (id: string) => void; locale: Locale; m: Messages }) {
  const user = users.find((u) => u.id === userId) ?? users[0];
  return (
    <div className="mt-3 rounded-2xl border border-line bg-white p-4">
      <label htmlFor="user-switch" className="block text-xs font-semibold text-muted">{m.dashboard.switchUser}</label>
      <select id="user-switch" value={userId} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full max-w-md rounded-xl border border-line bg-white px-3 py-2 text-sm">
        {users.map((u) => (
          <option key={u.id} value={u.id}>{u.name} / {u.role[locale]}</option>
        ))}
      </select>
      <p className="mt-2 text-sm" data-testid="user-responsibility">{VIEW_RESPONSIBILITY[user.view][locale]}</p>
      <p className="text-xs text-muted">{m.dashboard.demoUser}</p>
    </div>
  );
}
