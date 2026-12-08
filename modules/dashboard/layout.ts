// ダッシュボードのカスタマイズ（v1.1 §10.2）。表示するKPI・ウィジェットの選択と並び順。
// 権限で見せないKPIは、保存済みレイアウトに含まれていても必ず除外する。
import type { MetricId } from "../metrics/metrics.ts";

export type WidgetId = "funding" | "monthly" | "mcc" | "funnel" | "sources" | "actions";
export const ALL_WIDGETS: readonly WidgetId[] = ["funding", "monthly", "mcc", "funnel", "sources", "actions"];

export interface DashboardLayout { kpis: MetricId[]; widgets: WidgetId[] }
export type PresetId = "executive" | "program" | "finance" | "operations" | "impact" | "audit";

export const PRESET_IDS: readonly PresetId[] = ["executive", "program", "finance", "operations", "impact", "audit"];

const PRESET_KPIS: Record<PresetId, MetricId[]> = {
  executive: ["funding_received", "assistance_issued", "net_utilization", "utilization_rate", "beneficiaries_reached"],
  program: ["assistance_issued", "beneficiaries_reached", "beneficiaries_claimed", "claim_rate", "utilization_rate", "unclaimed_balance", "expiring_credits"],
  finance: ["funding_received", "assistance_issued", "net_utilization", "remaining_funding", "expired_balance", "fee_revenue", "payment_success_rate"],
  operations: ["unclaimed_balance", "expiring_credits", "pending_txn_count", "beneficiaries_registered", "beneficiaries_claimed"],
  impact: ["beneficiaries_reached", "beneficiaries_utilized", "net_utilization", "utilization_rate", "claim_rate"],
  audit: ["funding_received", "assistance_issued", "gross_utilization", "net_utilization", "expired_balance", "pending_txn_count", "payment_success_rate"],
};
const PRESET_WIDGETS: Record<PresetId, WidgetId[]> = {
  executive: ["funding", "monthly", "funnel"], program: ["funnel", "monthly", "mcc", "actions"], finance: ["funding", "sources", "monthly"],
  operations: ["actions", "funnel"], impact: ["funnel", "mcc", "monthly"], audit: ["funding", "sources", "mcc", "actions"],
};

// 許可されたKPIだけに絞り、重複を除く。
export function sanitize(layout: DashboardLayout, allowedKpis: readonly MetricId[], allowedWidgets: readonly WidgetId[]): DashboardLayout {
  return {
    kpis: [...new Set(layout.kpis)].filter((k) => allowedKpis.includes(k)),
    widgets: [...new Set(layout.widgets)].filter((w) => allowedWidgets.includes(w)),
  };
}

export const applyPreset = (id: PresetId, allowedKpis: readonly MetricId[], allowedWidgets: readonly WidgetId[]): DashboardLayout =>
  sanitize({ kpis: PRESET_KPIS[id], widgets: PRESET_WIDGETS[id] }, allowedKpis, allowedWidgets);

export function move<T>(list: readonly T[], index: number, delta: -1 | 1): T[] {
  const j = index + delta;
  if (index < 0 || index >= list.length || j < 0 || j >= list.length) return [...list];
  const out = [...list];
  [out[index], out[j]] = [out[j], out[index]];
  return out;
}
export const addItem = <T>(list: readonly T[], item: T): T[] => (list.includes(item) ? [...list] : [...list, item]);
export const removeItem = <T>(list: readonly T[], item: T): T[] => list.filter((x) => x !== item);
