// 原資の集計と手数料（PRD §26）。原資（台帳）と giftee の手数料収益は混在させない。
import { applyBps, sumSen } from "../money/money.ts";
import type { Sen } from "../money/money.ts";
import type { LedgerEntry } from "../credits/credits.ts";

export type BusinessModelId =
  | "corporate_csr" | "ngo_foundation" | "government" | "individual_giving"
  | "loyalty_points" | "merchant_sponsored" | "disaster_relief";

// 事業計画上の仮説であり、確定した顧客契約ではない。契約・組織・プログラムごとに変更可能にする。
export const DEFAULT_FEE_BPS: Record<BusinessModelId, number> = {
  corporate_csr: 400,
  ngo_foundation: 300,
  government: 300,
  individual_giving: 300,
  loyalty_points: 300,
  merchant_sponsored: 400,
  disaster_relief: 300,
};

export interface FundMetrics {
  issuedSen: Sen;
  claimedSen: Sen;
  grossUtilizedSen: Sen;
  reversedSen: Sen;
  netUtilizedSen: Sen; // 取消を反映した純利用額（手数料の基準）
  expiredSen: Sen;
}

export interface LedgerFilter {
  organizationId?: string;
  programId?: string;
  fundingSourceId?: string;
}

// 各台帳エントリは1回だけ集計する（二重計上しない）。
export function computeFundMetrics(ledger: readonly LedgerEntry[], filter: LedgerFilter = {}): FundMetrics {
  const rows = ledger.filter(
    (e) =>
      (!filter.organizationId || e.organizationId === filter.organizationId) &&
      (!filter.programId || e.programId === filter.programId) &&
      (!filter.fundingSourceId || e.fundingSourceId === filter.fundingSourceId),
  );
  const sum = (kinds: LedgerEntry["kind"][]) => sumSen(rows.filter((e) => kinds.includes(e.kind)).map((e) => e.amountSen));
  const grossUtilizedSen = sum(["utilized"]);
  const reversedSen = sum(["reversed", "reversed_to_expired"]);
  return {
    issuedSen: sum(["issued"]),
    claimedSen: sum(["claimed"]),
    grossUtilizedSen,
    reversedSen,
    netUtilizedSen: grossUtilizedSen - reversedSen,
    expiredSen: sum(["expired"]) + sum(["reversed_to_expired"]),
  };
}

export const feeOnNetUtilized = (m: FundMetrics, bps: number): Sen => applyBps(m.netUtilizedSen, bps);

// ポイント交換など、発行額を基準にする手数料。
export const feeOnIssuance = (issuedSen: Sen, bps: number): Sen => applyBps(issuedSen, bps);

// ポイント → 支援原資。100 points = RM1 のようにデモ用の交換率を設定できる。
export function pointsToSen(points: number, pointsPerRm: number): Sen {
  if (!Number.isInteger(points) || points < 0) throw new RangeError("points must be a non-negative integer");
  if (!Number.isInteger(pointsPerRm) || pointsPerRm <= 0) throw new RangeError("pointsPerRm must be a positive integer");
  return Math.floor((points * 100) / pointsPerRm);
}
