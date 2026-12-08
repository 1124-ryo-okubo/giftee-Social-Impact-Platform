// デモ用の固定シード。すべて架空。同じ入力から同じ初期状態になる。
import { computeClaimDeadline, computeSpendingExpiry } from "../expiry/expiry.ts";
import { emptyState, issueCredit } from "../credits/credits.ts";
import type { Credit, WalletState } from "../credits/credits.ts";
import { rmToSen } from "../money/money.ts";
import type { AllowedGroups } from "../mcc/mcc.ts";

export const DEMO_BENEFICIARY_ID = "ben-001";

export interface DemoMerchant {
  id: "supermarket" | "pharmacy" | "petrol" | "restaurant" | "bookstore" | "electronics" | "unknown";
  mcc: string | null; // unknown は MCC を取得できない加盟店
}

export const DEMO_MERCHANTS: readonly DemoMerchant[] = [
  { id: "supermarket", mcc: "5411" },
  { id: "pharmacy", mcc: "5912" },
  { id: "petrol", mcc: "5541" },
  { id: "restaurant", mcc: "5812" },
  { id: "bookstore", mcc: "5942" },
  { id: "electronics", mcc: "5732" },
  { id: "unknown", mcc: null },
];

interface SeedCredit {
  id: "gov_food" | "corp_medical" | "ngo_mobility";
  organizationId: string;
  programId: string;
  fundingSourceId: string;
  amountRm: number;
  allowedGroups: AllowedGroups;
}

// PRD §22 の例: 同じ受益者が、原資・用途の異なる3つの支援を持つ（合計 RM550）。
const SEEDS: readonly SeedCredit[] = [
  { id: "gov_food", organizationId: "org-selangor-demo", programId: "prog-gov-food", fundingSourceId: "fund-gov", amountRm: 200, allowedGroups: ["groceries"] },
  { id: "corp_medical", organizationId: "org-community-care-corp", programId: "prog-corp-medical", fundingSourceId: "fund-corp", amountRm: 150, allowedGroups: ["healthcare_pharmacy"] },
  { id: "ngo_mobility", organizationId: "org-hope-ngo", programId: "prog-ngo-mobility", fundingSourceId: "fund-ngo", amountRm: 200, allowedGroups: ["fuel", "transportation"] },
];

export function seedWallet(now: Date): WalletState {
  let state = emptyState();
  for (const s of SEEDS) {
    const issuedAt = now;
    const claimedAt = now;
    const spendingExpiry = computeSpendingExpiry({ type: "days_after_issuance", days: 90 }, { issuedAt, claimedAt });
    const credit: Credit = {
      id: s.id,
      organizationId: s.organizationId,
      programId: s.programId,
      programStatus: "active",
      fundingSourceId: s.fundingSourceId,
      beneficiaryId: DEMO_BENEFICIARY_ID,
      originalSen: rmToSen(s.amountRm),
      remainingSen: rmToSen(s.amountRm),
      reservedSen: 0,
      expiredSen: 0,
      allowedGroups: s.allowedGroups,
      issuedAt: issuedAt.toISOString(),
      claimDeadline: computeClaimDeadline({ type: "days_after_issuance", days: 30 }, issuedAt).toISOString(),
      claimedAt: claimedAt.toISOString(),
      spendingExpiryRule: { type: "days_after_issuance", days: 90 },
      spendingExpiry: spendingExpiry ? spendingExpiry.toISOString() : null,
    };
    state = issueCredit(state, credit, now);
  }
  return state;
}
