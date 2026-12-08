// Metric Engine（変更要求 v1.1 §17）。ダッシュボードとレポートが同じ定義・同じ集計を使う。
// すべて個別レコード（credits / txns / funding）から集計する。比率の分母が0のときは null（N/A）。
import { creditStatus } from "../credits/credits.ts";
import type { Credit, Txn } from "../credits/credits.ts";
import { isExpiringSoon } from "../expiry/expiry.ts";
import { feeOnNetUtilized, computeFundMetrics } from "../finance/finance.ts";
import { groupOfMcc } from "../mcc/mcc.ts";
import type { CategoryGroup } from "../mcc/mcc.ts";
import type { Sen } from "../money/money.ts";
import type { Bilingual } from "../catalog/catalog.ts";
import type { ProgramDataset } from "../demo/program-data.ts";

export type MetricId =
  | "funding_received" | "assistance_issued" | "gross_utilization" | "net_utilization"
  | "active_unspent_balance" | "unclaimed_balance" | "expired_balance" | "remaining_funding"
  | "beneficiaries_registered" | "beneficiaries_reached" | "beneficiaries_claimed" | "beneficiaries_utilized"
  | "utilization_rate" | "claim_rate" | "payment_success_rate"
  | "successful_txn_count" | "pending_txn_count" | "fee_revenue" | "expiring_credits";

export type MetricUnit = "money" | "count" | "rate";
export type DateBasis = "issue_date" | "payment_date" | "as_of_snapshot" | "funding_date";

export interface MetricDefinition {
  metricId: MetricId;
  name: Bilingual;
  definition: Bilingual;
  formula: string;
  unit: MetricUnit;
  dateBasis: DateBasis;
}

const b = (en: string, ja: string): Bilingual => ({ en, ja });
const def = (
  metricId: MetricId, nameEn: string, nameJa: string, defEn: string, defJa: string,
  formula: string, unit: MetricUnit, dateBasis: DateBasis,
): MetricDefinition => ({ metricId, name: b(nameEn, nameJa), definition: b(defEn, defJa), formula, unit, dateBasis });

export const METRIC_DEFINITIONS: Record<MetricId, MetricDefinition> = {
  funding_received: def("funding_received", "Funding Received", "受領済み原資",
    "Confirmed funding received. Pledged funding is not included.", "確認済みの原資受領額。約束済み（Pledged）は含みません。",
    "sum(confirmed funding records)", "money", "funding_date"),
  assistance_issued: def("assistance_issued", "Assistance Issued", "発行済み支援額",
    "Assistance credits issued in the period.", "対象期間に発行した支援クレジットの額。",
    "sum(credit.original)", "money", "issue_date"),
  gross_utilization: def("gross_utilization", "Gross Utilization", "総利用額",
    "Total of successfully completed payments, before reversals.", "成功した決済額の合計（取消前）。",
    "sum(successful payments)", "money", "payment_date"),
  net_utilization: def("net_utilization", "Net Utilization", "純利用額",
    "Gross utilization minus confirmed reversals.", "総利用額から確定した取消額を引いた額。",
    "gross_utilization - reversals", "money", "payment_date"),
  active_unspent_balance: def("active_unspent_balance", "Active Unspent Balance", "利用可能な残高",
    "Claimed and currently usable balance. Unclaimed, expired and returned amounts are excluded.", "Claim済みで現在利用できる残高。未Claim・失効・返還分は含みません。",
    "sum(remaining of claimed, unexpired credits)", "money", "as_of_snapshot"),
  unclaimed_balance: def("unclaimed_balance", "Unclaimed Balance", "未Claim残高",
    "Issued assistance not yet claimed and still within the claim deadline.", "発行済みで、受取期限内の未Claim支援額。",
    "sum(original of unclaimed credits within deadline)", "money", "as_of_snapshot"),
  expired_balance: def("expired_balance", "Expired Balance", "失効残高",
    "Amount that expired and is held unreturned and unreallocated. Different from cumulative expiry.", "期限切れとなり、未返還・未再配分の金額。失効累計額とは区別します。",
    "sum(credit.expired)", "money", "as_of_snapshot"),
  remaining_funding: def("remaining_funding", "Remaining Funding", "原資残高",
    "Funding received minus net utilization.", "受領原資から純利用額を引いた残額。",
    "funding_received - net_utilization", "money", "funding_date"),
  beneficiaries_registered: def("beneficiaries_registered", "Beneficiaries Registered", "登録受益者数",
    "Unique registered beneficiaries.", "登録済みのユニークな対象者数。", "count(unique beneficiaries)", "count", "as_of_snapshot"),
  beneficiaries_reached: def("beneficiaries_reached", "Beneficiaries Reached", "支援到達者数",
    "Unique beneficiaries who received assistance at least once.", "少なくとも1回支援を受け取ったユニークな対象者数。",
    "count(unique beneficiaries with an issued credit)", "count", "issue_date"),
  beneficiaries_claimed: def("beneficiaries_claimed", "Beneficiaries Claimed", "Claim済み受益者数",
    "Unique beneficiaries who claimed at least once.", "少なくとも1回Claimしたユニークな対象者数。",
    "count(unique beneficiaries with a claimed credit)", "count", "issue_date"),
  beneficiaries_utilized: def("beneficiaries_utilized", "Beneficiaries Utilized", "利用受益者数",
    "Unique beneficiaries with positive net spending after reversals.", "取消後も正の利用実績があるユニークな対象者数。",
    "count(unique beneficiaries with net spend > 0)", "count", "payment_date"),
  utilization_rate: def("utilization_rate", "Utilization Rate", "利用率",
    "Net utilization divided by issued assistance. Not the same as budget utilization.", "純利用額を発行額で割った率。予算消化率とは異なります。",
    "net_utilization / assistance_issued", "rate", "payment_date"),
  claim_rate: def("claim_rate", "Claim Rate", "Claim率",
    "Claimed credits divided by issued credits (count basis).", "Claim済みクレジット数を発行クレジット数で割った率（件数ベース）。",
    "claimed credits / issued credits", "rate", "issue_date"),
  payment_success_rate: def("payment_success_rate", "Payment Success Rate", "決済成功率",
    "Successful final attempts divided by all finalized attempts. Pending is counted separately.", "成功が確定した決済を、確定した全決済で割った率。Pendingは別集計です。",
    "successful / (successful + declined + failed)", "rate", "payment_date"),
  successful_txn_count: def("successful_txn_count", "Successful Transactions", "成功した取引数",
    "Number of successful payments.", "成功した決済の件数。", "count(successful payments)", "count", "payment_date"),
  pending_txn_count: def("pending_txn_count", "Pending Transactions", "保留中の取引数",
    "Payments with an unknown result. Not counted as successful.", "結果が不明な決済。成功には含めません。", "count(pending payments)", "count", "payment_date"),
  fee_revenue: def("fee_revenue", "Fee Revenue (demo)", "手数料収益（デモ）",
    "Demo fee on net utilization at the contract rate. Kept separate from the assistance fund.", "契約料率による純利用額へのデモ用手数料。支援原資とは別に管理します。",
    "net_utilization x fee rate", "money", "payment_date"),
  expiring_credits: def("expiring_credits", "Credits Expiring Soon", "まもなく失効するクレジット",
    "Claimed credits with a balance that expire within 14 days.", "残高があり、14日以内に失効するClaim済みクレジットの数。",
    "count(claimed credits with balance expiring in 14 days)", "count", "as_of_snapshot"),
};

export interface MetricFilter {
  fromMs: number | null;
  toMs: number | null; // exclusive
  region: string | null;
  mccGroup: CategoryGroup | null;
}

export const NO_FILTER: MetricFilter = { fromMs: null, toMs: null, region: null, mccGroup: null };

export type MetricValues = Record<MetricId, number | null>;

const inRange = (iso: string, f: MetricFilter): boolean => {
  const t = Date.parse(iso);
  return (f.fromMs === null || t >= f.fromMs) && (f.toMs === null || t < f.toMs);
};

const GROSS_STATUSES: ReadonlySet<Txn["status"]> = new Set(["successful", "partially_reversed", "reversed"]);

interface Scope {
  credits: Credit[];
  txns: Txn[];
  regionOf: Map<string, string>;
}

function scopeOf(data: ProgramDataset, f: MetricFilter): Scope {
  const regionOf = new Map(data.beneficiaries.map((x) => [x.id, x.region]));
  const regionOk = (benId: string) => f.region === null || regionOf.get(benId) === f.region;
  return {
    regionOf,
    credits: data.wallet.credits.filter((c) => inRange(c.issuedAt, f) && regionOk(c.beneficiaryId)),
    txns: data.wallet.txns.filter(
      (t) => inRange(t.at, f) && regionOk(t.beneficiaryId) && (f.mccGroup === null || groupOfMcc(t.mcc) === f.mccGroup),
    ),
  };
}

const ratio = (num: number, den: number): number | null => (den === 0 ? null : num / den);
const sum = (xs: number[]): number => xs.reduce((a, c) => a + c, 0);

export function computeMetrics(data: ProgramDataset, f: MetricFilter = NO_FILTER): MetricValues {
  const { credits, txns, regionOf } = scopeOf(data, f);
  const asOf = new Date(data.asOf);
  const paid = txns.filter((t) => GROSS_STATUSES.has(t.status));
  const gross: Sen = sum(paid.map((t) => t.amountSen));
  const reversed: Sen = sum(paid.map((t) => t.reversedSen));
  const net = gross - reversed;
  const issued = sum(credits.map((c) => c.originalSen));
  const confirmed = data.fundingRecords.filter((x) => x.status === "confirmed" && inRange(x.receivedAt, f));
  const funding = sum(confirmed.map((x) => x.amountSen));
  const regionFiltered = f.region !== null;

  const spendByBen = new Map<string, number>();
  for (const t of paid) spendByBen.set(t.beneficiaryId, (spendByBen.get(t.beneficiaryId) ?? 0) + t.amountSen - t.reversedSen);

  const finalizedFail = txns.filter((t) => t.status === "declined" || t.status === "failed").length;
  const successful = paid.length;
  const statuses = credits.map((c) => creditStatus(c, asOf));
  const active = credits.filter((_, i) => statuses[i] === "available" || statuses[i] === "partially_used");

  return {
    funding_received: funding,
    assistance_issued: issued,
    gross_utilization: gross,
    net_utilization: net,
    active_unspent_balance: sum(active.map((c) => c.remainingSen)),
    unclaimed_balance: sum(credits.filter((_, i) => statuses[i] === "pending").map((c) => c.originalSen)),
    expired_balance: sum(credits.map((c) => c.expiredSen)),
    remaining_funding: funding - net,
    beneficiaries_registered: data.beneficiaries.filter((x) => !regionFiltered || x.region === f.region).length,
    beneficiaries_reached: new Set(credits.map((c) => c.beneficiaryId)).size,
    beneficiaries_claimed: new Set(credits.filter((c) => c.claimedAt !== null).map((c) => c.beneficiaryId)).size,
    beneficiaries_utilized: [...spendByBen.entries()].filter(([id, v]) => v > 0 && (!regionFiltered || regionOf.get(id) === f.region)).length,
    utilization_rate: ratio(net, issued),
    claim_rate: ratio(credits.filter((c) => c.claimedAt !== null).length, credits.length),
    payment_success_rate: ratio(successful, successful + finalizedFail),
    successful_txn_count: txns.filter((t) => t.status === "successful" || t.status === "partially_reversed").length,
    pending_txn_count: txns.filter((t) => t.status === "pending").length,
    fee_revenue: feeOnNetUtilized(
      { issuedSen: issued, claimedSen: 0, grossUtilizedSen: gross, reversedSen: reversed, netUtilizedSen: net, expiredSen: 0 },
      data.feeBps,
    ),
    expiring_credits: active.filter((c) => c.spendingExpiry !== null && isExpiringSoon(asOf, new Date(c.spendingExpiry), 14)).length,
  };
}

// データが1件もないとき（フィルター結果が空）は Empty State を出す。
export function hasAnyData(v: MetricValues): boolean {
  return v.assistance_issued !== 0 || v.gross_utilization !== 0 || v.funding_received !== 0;
}

// 元帳（ledger）側の集計と一致することの検証用。
export function ledgerNetUtilization(data: ProgramDataset): Sen {
  return computeFundMetrics(data.wallet.ledger).netUtilizedSen;
}

export interface MonthPoint { month: string; netSen: Sen }

export function monthlyNetUtilization(data: ProgramDataset, f: MetricFilter = NO_FILTER): MonthPoint[] {
  const { txns } = scopeOf(data, f);
  const byMonth = new Map<string, number>();
  for (const t of txns) {
    if (!GROSS_STATUSES.has(t.status)) continue;
    const m = t.at.slice(0, 7);
    byMonth.set(m, (byMonth.get(m) ?? 0) + t.amountSen - t.reversedSen);
  }
  return [...byMonth.entries()].sort(([x], [y]) => (x < y ? -1 : 1)).map(([month, netSen]) => ({ month, netSen }));
}

export interface GroupSpend { group: CategoryGroup | "unknown"; netSen: Sen }

export function spendByMccGroup(data: ProgramDataset, f: MetricFilter = NO_FILTER): GroupSpend[] {
  const { txns } = scopeOf(data, f);
  const by = new Map<CategoryGroup | "unknown", number>();
  for (const t of txns) {
    if (!GROSS_STATUSES.has(t.status)) continue;
    const g = groupOfMcc(t.mcc) ?? "unknown";
    by.set(g, (by.get(g) ?? 0) + t.amountSen - t.reversedSen);
  }
  return [...by.entries()].map(([group, netSen]) => ({ group, netSen })).sort((x, y) => y.netSen - x.netSen);
}

export interface FundingSourceRow { sourceId: string; name: Bilingual; receivedSen: Sen; issuedSen: Sen }

export function fundingBySource(data: ProgramDataset, f: MetricFilter = NO_FILTER): FundingSourceRow[] {
  const { credits } = scopeOf(data, f);
  const ids = [...new Set(data.fundingRecords.map((x) => x.sourceId))];
  return ids.map((id) => {
    const recs = data.fundingRecords.filter((x) => x.sourceId === id);
    return {
      sourceId: id,
      name: recs[0].sourceName,
      receivedSen: sum(recs.filter((x) => x.status === "confirmed" && inRange(x.receivedAt, f)).map((x) => x.amountSen)),
      issuedSen: sum(credits.filter((c) => c.fundingSourceId === id).map((c) => c.originalSen)),
    };
  });
}
