// 受益者ウォレットのデモ設定とルール判定。値は National QR プロトタイプ由来の「デモ設定」であり、
// 実際の法令・Soft Space 仕様として確定したものではない（PRD §21）。
import type { WalletState, Credit } from "../credits/credits.ts";
import { eligibleBalance } from "../credits/credits.ts";
import type { Sen } from "../money/money.ts";

export const DEMO_CONFIG = {
  kycGiftSen: 25_000, // 単一ギフトがこの金額を超えると eKYC（RM250）
  maxBalanceSen: 499_900, // ウォレット残高の上限（RM4,999）
  otp: "316426",
  pin: "123456",
  mobile: "+60 12-345 7567",
  mobileDigits: "123457567",
} as const;

export type WalletTier = 0 | 1; // 0 = Basic、1 = Verified

export interface WalletProfile {
  registered: boolean;
  tier: WalletTier;
  pinSet: boolean;
  name: string;
}
export const EMPTY_PROFILE: WalletProfile = { registered: false, tier: 0, pinSet: false, name: "" };

// 単一ギフトが閾値を超え、かつ未確認（Basic）のときだけ ID 確認が必要。残高合計では発動しない。
export const needsKyc = (giftSen: Sen, tier: WalletTier): boolean => tier === 0 && giftSen > DEMO_CONFIG.kycGiftSen;

export const exceedsMaxBalance = (currentSen: Sen, giftSen: Sen): boolean => currentSen + giftSen > DEMO_CONFIG.maxBalanceSen;

export function pendingGifts(state: WalletState, beneficiaryId: string, now: Date): Credit[] {
  return state.credits.filter((c) => c.beneficiaryId === beneficiaryId && c.claimedAt === null && c.programStatus === "active" && new Date(c.claimDeadline) > now);
}

export const walletTotal = (state: WalletState, beneficiaryId: string, now: Date): Sen => eligibleBalance(state, beneficiaryId, { now, ignoreMcc: true });

export const normalizeDigits = (s: string): string => s.replace(/\D/g, "").replace(/^60/, "").replace(/^0/, "");
