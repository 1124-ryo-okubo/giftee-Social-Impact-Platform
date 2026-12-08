// ユースケースごとの決定的なデモデータ（変更要求 v1.1 §33）。
// 取引・Claim・失効・返戻は credits モジュールで実行して作る。ダッシュボードの数値はこの個別レコードから集計する。
import { computeClaimDeadline, computeSpendingExpiry } from "../expiry/expiry.ts";
import { emptyState, executePayment, claimCredit, issueCredit, reverseTransaction, sweepExpired } from "../credits/credits.ts";
import type { Credit, WalletState } from "../credits/credits.ts";
import { MCC_MASTER } from "../mcc/mcc.ts";
import type { AllowedGroups, CategoryGroup } from "../mcc/mcc.ts";
import { rmToSen } from "../money/money.ts";
import type { Sen } from "../money/money.ts";
import { DEFAULT_FEE_BPS } from "../finance/finance.ts";
import { getUseCaseDefinition } from "../catalog/registry.ts";
import type { AssistanceCategoryId } from "../catalog/registry.ts";
import type { Bilingual, BusinessModelId } from "../catalog/catalog.ts";

// 全プログラム共通の基準日（決定的にするため固定）。
export const DEMO_AS_OF = "2026-12-08T04:00:00.000Z";
export const REGIONS: readonly string[] = ["Petaling", "Klang", "Gombak", "Hulu Langat"];

export interface DemoBeneficiary { id: string; region: string }
export interface FundingRecord {
  id: string;
  sourceId: string;
  sourceName: Bilingual;
  receivedAt: string;
  amountSen: Sen;
  status: "confirmed" | "pledged"; // pledged は Funding Received に含めない
}

export interface ProgramDataset {
  useCaseId: number;
  organizationId: string;
  programId: string;
  businessModelId: BusinessModelId;
  asOf: string;
  beneficiaries: DemoBeneficiary[];
  fundingRecords: FundingRecord[];
  wallet: WalletState;
  feeBps: number;
}

const b = (en: string, ja: string): Bilingual => ({ en, ja });

const FUNDING_SOURCES: Record<BusinessModelId, [Bilingual, Bilingual]> = {
  corporate_csr: [b("CSR annual budget", "年間CSR予算"), b("Employee matching fund", "従業員マッチング原資")],
  ngo_foundation: [b("Corporate donors", "企業寄付"), b("Foundation grant", "財団助成金")],
  government: [b("State budget", "州予算"), b("Federal grant", "連邦補助金")],
  individual_giving: [b("One-time donations", "単発寄付"), b("Recurring donations", "継続寄付")],
  loyalty_points: [b("Points conversion", "ポイント交換原資"), b("Matching contribution", "マッチング原資")],
  merchant_sponsored: [b("Sponsor budget", "協賛予算"), b("Matching contribution", "マッチング支援")],
  disaster_relief: [b("Government emergency fund", "政府緊急基金"), b("NGO partner contributions", "NGOパートナー拠出")],
};

const BASE_AMOUNT_RM: Record<AssistanceCategoryId, number> = {
  food: 150, education: 200, healthcare: 250, living: 200, seasonal: 100, mobility: 120,
  housing: 300, childcare: 150, hygiene: 80, community: 100, giving: 100, emergency: 300,
};

const CATEGORY_GROUPS: Record<AssistanceCategoryId, CategoryGroup[]> = {
  food: ["groceries"],
  education: ["education_books"],
  healthcare: ["healthcare_pharmacy"],
  living: ["groceries", "daily_essentials", "utilities"],
  seasonal: ["groceries", "food_dining", "clothing"],
  mobility: ["fuel", "transportation"],
  housing: ["accommodation", "utilities"],
  childcare: ["groceries", "daily_essentials", "healthcare_pharmacy"],
  hygiene: ["daily_essentials", "healthcare_pharmacy"],
  community: ["groceries", "food_dining", "daily_essentials", "general_retail"],
  giving: ["groceries", "food_dining", "daily_essentials"],
  emergency: ["groceries", "food_dining", "daily_essentials", "healthcare_pharmacy", "clothing"],
};

// 食事系のユースケースは外食、食料品補助は食料品店に限定する。
const GROUP_OVERRIDE: Record<number, CategoryGroup[]> = { 36: ["food_dining"], 50: ["food_dining"], 51: ["groceries"] };

export function allowedGroupsFor(useCaseId: number): CategoryGroup[] {
  const def = getUseCaseDefinition(useCaseId);
  if (!def) throw new Error(`Unknown use case ${useCaseId}`);
  return GROUP_OVERRIDE[useCaseId] ?? CATEGORY_GROUPS[def.assistanceCategory];
}

export interface DemoMerchantRef { id: string; mcc: string; group: CategoryGroup }

export function merchantsForGroup(group: CategoryGroup): DemoMerchantRef[] {
  return MCC_MASTER.filter((m) => m.group === group).map((m) => ({ id: `m-${m.code}`, mcc: m.code, group }));
}

// mulberry32: 小さく決定的な乱数。
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;
const roundTo = (value: number, step: number) => Math.round(value / step) * step;

type Event =
  | { at: number; kind: "issue"; credit: Credit }
  | { at: number; kind: "claim"; creditId: string }
  | { at: number; kind: "pay"; key: string; beneficiaryId: string; merchant: DemoMerchantRef; amountSen: Sen; provider: "success" | "declined" | "unknown" }
  | { at: number; kind: "reverse"; payKey: string };

const cache = new Map<number, ProgramDataset>();

export function generateProgramData(useCaseId: number): ProgramDataset {
  const hit = cache.get(useCaseId);
  if (hit) return hit;
  const def = getUseCaseDefinition(useCaseId);
  if (!def) throw new Error(`Unknown use case ${useCaseId}`);
  const rng = prng(useCaseId * 9973 + 7);
  const asOf = new Date(DEMO_AS_OF);
  const groups = allowedGroupsFor(useCaseId);
  const allowed: AllowedGroups = groups;
  const eligibleMerchants = groups.flatMap(merchantsForGroup);
  const ineligibleGroup: CategoryGroup = groups.includes("general_retail") ? "fuel" : "general_retail";
  const ineligibleMerchants = merchantsForGroup(ineligibleGroup);
  const [primarySource, secondarySource] = FUNDING_SOURCES[def.businessModelId];
  const sourceIds = [`${def.defaultProgramId}-fund-1`, `${def.defaultProgramId}-fund-2`];

  const count = 30 + ((useCaseId * 13) % 41);
  const beneficiaries: DemoBeneficiary[] = [];
  const events: Event[] = [];
  const baseRm = BASE_AMOUNT_RM[def.assistanceCategory];

  for (let i = 0; i < count; i++) {
    const benId = `${def.defaultProgramId}-ben-${String(i + 1).padStart(3, "0")}`;
    beneficiaries.push({ id: benId, region: REGIONS[Math.floor(rng() * REGIONS.length)] });
    const issuedAt = new Date(Date.UTC(2026, 5 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 25), 2, 0, 0));
    const amountSen = rmToSen(Math.max(20, roundTo(baseRm * (0.8 + rng() * 0.45), 10)));
    const rule = { type: "days_after_claim", days: 60 } as const;
    const credit: Credit = {
      id: `${def.defaultProgramId}-c${String(i + 1).padStart(3, "0")}`,
      organizationId: def.defaultOrganizationId,
      programId: def.defaultProgramId,
      programStatus: "active",
      fundingSourceId: rng() < 0.65 ? sourceIds[0] : sourceIds[1],
      beneficiaryId: benId,
      originalSen: amountSen,
      remainingSen: amountSen,
      reservedSen: 0,
      expiredSen: 0,
      allowedGroups: allowed,
      issuedAt: issuedAt.toISOString(),
      claimDeadline: computeClaimDeadline({ type: "days_after_issuance", days: 30 }, issuedAt).toISOString(),
      claimedAt: null,
      spendingExpiryRule: rule,
      spendingExpiry: null,
    };
    events.push({ at: issuedAt.getTime(), kind: "issue", credit });

    if (rng() >= 0.88) continue; // 未Claim
    const claimAt = issuedAt.getTime() + Math.floor(rng() * 9 * DAY);
    if (claimAt >= asOf.getTime()) continue;
    events.push({ at: claimAt, kind: "claim", creditId: credit.id });

    let planned = amountSen;
    const attempts = Math.floor(rng() * 4);
    for (let k = 0; k < attempts; k++) {
      const at = claimAt + Math.floor((1 + rng() * 40) * DAY) + k * 3_600_000;
      if (at >= asOf.getTime() || planned < 500) continue;
      const key = `${credit.id}-pay${k + 1}`;
      if (rng() < 0.1) {
        const m = ineligibleMerchants[Math.floor(rng() * ineligibleMerchants.length)];
        events.push({ at, kind: "pay", key, beneficiaryId: benId, merchant: m, amountSen: rmToSen(10 + Math.floor(rng() * 30)), provider: "success" });
        continue;
      }
      const m = eligibleMerchants[Math.floor(rng() * eligibleMerchants.length)];
      const amount = Math.min(planned, Math.max(500, Math.round((planned * (0.25 + rng() * 0.4)) / 10) * 10));
      const roll = rng();
      const provider = roll < 0.03 ? "unknown" : roll < 0.06 ? "declined" : "success";
      events.push({ at, kind: "pay", key, beneficiaryId: benId, merchant: m, amountSen: amount, provider });
      if (provider === "success") {
        planned -= amount;
        if (rng() < 0.05) events.push({ at: at + DAY, kind: "reverse", payKey: key });
      }
    }
  }

  events.sort((x, y) => x.at - y.at || (x.kind === "issue" ? -1 : 0));
  let state: WalletState = emptyState();
  for (const ev of events) {
    const now = new Date(ev.at);
    if (ev.kind === "issue") {
      state = issueCredit(state, ev.credit, now);
    } else if (ev.kind === "claim") {
      const r = claimCredit(state, ev.creditId, now);
      if (r.ok) state = r.state;
    } else if (ev.kind === "pay") {
      state = executePayment(state, {
        idempotencyKey: ev.key, beneficiaryId: ev.beneficiaryId, merchantId: ev.merchant.id,
        mcc: ev.merchant.mcc, amountSen: ev.amountSen, now,
        providerResult: ev.provider === "success" ? "success" : ev.provider,
      }).state;
    } else {
      const txn = state.txns.find((t) => t.idempotencyKey === ev.payKey);
      if (txn && txn.status === "successful") {
        const r = reverseTransaction(state, {
          txnId: txn.id, amountSen: txn.amountSen, idempotencyKey: `${ev.payKey}-rev`, reason: "demo reversal", now,
        });
        if (r.ok) state = r.state;
      }
    }
  }
  state = sweepExpired(state, asOf);

  const issuedTotal = state.credits.reduce((s, c) => s + c.originalSen, 0);
  const received = Math.ceil((issuedTotal * (1.1 + rng() * 0.25)) / 100) * 100;
  const first = Math.round((received * 0.65) / 100) * 100;
  const fundingRecords: FundingRecord[] = [
    { id: `${def.defaultProgramId}-f1`, sourceId: sourceIds[0], sourceName: primarySource, receivedAt: new Date(Date.UTC(2026, 4, 15, 2)).toISOString(), amountSen: first, status: "confirmed" },
    { id: `${def.defaultProgramId}-f2`, sourceId: sourceIds[1], sourceName: secondarySource, receivedAt: new Date(Date.UTC(2026, 7, 10, 2)).toISOString(), amountSen: received - first, status: "confirmed" },
    { id: `${def.defaultProgramId}-f3`, sourceId: sourceIds[1], sourceName: secondarySource, receivedAt: new Date(Date.UTC(2026, 11, 20, 2)).toISOString(), amountSen: Math.round((received * 0.2) / 100) * 100, status: "pledged" },
  ];

  const data: ProgramDataset = {
    useCaseId, organizationId: def.defaultOrganizationId, programId: def.defaultProgramId,
    businessModelId: def.businessModelId, asOf: DEMO_AS_OF, beneficiaries, fundingRecords, wallet: state,
    feeBps: DEFAULT_FEE_BPS[def.businessModelId],
  };
  cache.set(useCaseId, data);
  return data;
}
