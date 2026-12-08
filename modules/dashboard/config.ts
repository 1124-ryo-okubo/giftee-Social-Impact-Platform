// ダッシュボード設定（変更要求 v1.1 §6・§15）。事業モデルごとの KPI 名称・ロール・表示範囲を定義する。
// ここにあるのは「表示設定」だけ。数値は metrics モジュールが個別レコードから集計する。
import type { Bilingual, BusinessModelId } from "../catalog/catalog.ts";
import type { MetricId } from "../metrics/metrics.ts";

const b = (en: string, ja: string): Bilingual => ({ en, ja });

export type ViewKind = "admin" | "finance" | "program" | "operations" | "donor" | "auditor" | "beneficiary" | "platform_admin";

// 画面上部の主要KPI（変更要求 §6.4）。
export const CORE_KPIS: readonly MetricId[] = [
  "funding_received", "assistance_issued", "net_utilization", "remaining_funding", "beneficiaries_reached", "utilization_rate",
];

const COMMON_EXTRAS: readonly MetricId[] = [
  "claim_rate", "active_unspent_balance", "unclaimed_balance", "expiring_credits", "expired_balance",
  "payment_success_rate", "successful_txn_count", "pending_txn_count", "fee_revenue",
];

// 事業モデルごとに追加KPIの並びを変える。
const EXTRAS_BY_MODEL: Record<BusinessModelId, readonly MetricId[]> = {
  corporate_csr: ["claim_rate", "beneficiaries_claimed", "active_unspent_balance", "expiring_credits", "payment_success_rate", "fee_revenue"],
  ngo_foundation: ["beneficiaries_registered", "claim_rate", "active_unspent_balance", "expiring_credits", "expired_balance", "payment_success_rate"],
  government: ["beneficiaries_registered", "beneficiaries_claimed", "claim_rate", "unclaimed_balance", "expired_balance", "pending_txn_count"],
  individual_giving: ["claim_rate", "beneficiaries_utilized", "active_unspent_balance", "payment_success_rate", "fee_revenue"],
  loyalty_points: ["claim_rate", "beneficiaries_utilized", "active_unspent_balance", "payment_success_rate", "fee_revenue"],
  merchant_sponsored: ["successful_txn_count", "beneficiaries_utilized", "claim_rate", "active_unspent_balance", "payment_success_rate"],
  disaster_relief: ["beneficiaries_claimed", "claim_rate", "unclaimed_balance", "expiring_credits", "beneficiaries_utilized", "pending_txn_count"],
};

export function kpiOrder(modelId: BusinessModelId): MetricId[] {
  const seen = new Set<MetricId>(CORE_KPIS);
  const rest = [...EXTRAS_BY_MODEL[modelId], ...COMMON_EXTRAS].filter((m) => !seen.has(m) && seen.add(m));
  return [...CORE_KPIS, ...rest];
}

// 事業モデルごとの KPI 表示名。計算式は変えず、業務で使う名称だけを変える（変更要求 §7〜§13）。
export const KPI_LABELS: Record<BusinessModelId, Partial<Record<MetricId, Bilingual>>> = {
  corporate_csr: {
    assistance_issued: b("CSR Assistance Issued", "CSR支援の発行額"),
    net_utilization: b("Net CSR Assistance Utilized", "CSR支援の純利用額"),
    beneficiaries_reached: b("Unique Beneficiaries Reached", "支援到達のユニーク受益者数"),
    remaining_funding: b("Remaining Budget", "残予算"),
  },
  ngo_foundation: {
    funding_received: b("Donations & Grants Received", "受領した寄付金・助成金"),
    net_utilization: b("Net Utilized", "純利用額"),
    remaining_funding: b("Remaining Funds", "原資残高"),
  },
  government: {
    funding_received: b("Confirmed Funding", "確認済み原資"),
    assistance_issued: b("Assistance Issued", "発行済み支援額"),
    beneficiaries_reached: b("Residents Reached", "支援到達住民数"),
    beneficiaries_registered: b("Eligible Residents", "対象住民数"),
    remaining_funding: b("Unused Funding", "未使用原資"),
    utilization_rate: b("Utilization Rate", "利用率"),
  },
  individual_giving: {
    funding_received: b("Total Confirmed Donations", "確認済み寄付総額"),
    remaining_funding: b("Remaining Funds", "原資残高"),
  },
  loyalty_points: {
    funding_received: b("Converted MYR Funding", "MYR原資に換算した額"),
    remaining_funding: b("Remaining MYR Funds", "MYR原資の残高"),
    assistance_issued: b("Assistance Issued", "発行済み支援額"),
    net_utilization: b("Assistance Utilized", "支援の利用額"),
  },
  merchant_sponsored: {
    funding_received: b("Sponsorship Budget Received", "受領した協賛予算"),
    net_utilization: b("Sponsored Spend", "協賛支援の利用額"),
    remaining_funding: b("Remaining Sponsor Budget", "残りの協賛予算"),
  },
  disaster_relief: {
    funding_received: b("Emergency Funding Received", "受領した緊急原資"),
    remaining_funding: b("Available Emergency Funding", "利用可能な緊急原資"),
    beneficiaries_reached: b("Beneficiaries Distributed", "配布済み受益者数"),
  },
};

// ロール別の表示KPI。null は全KPI。
export const VISIBLE_KPIS: Record<ViewKind, readonly MetricId[] | null> = {
  admin: null,
  platform_admin: null,
  auditor: null,
  finance: ["funding_received", "assistance_issued", "net_utilization", "remaining_funding", "expired_balance", "payment_success_rate", "fee_revenue", "pending_txn_count"],
  program: ["assistance_issued", "beneficiaries_reached", "beneficiaries_claimed", "claim_rate", "utilization_rate", "active_unspent_balance", "unclaimed_balance", "expiring_credits", "beneficiaries_registered"],
  operations: ["beneficiaries_registered", "beneficiaries_claimed", "unclaimed_balance", "expiring_credits", "pending_txn_count", "assistance_issued"],
  donor: ["funding_received", "assistance_issued", "net_utilization", "utilization_rate", "beneficiaries_reached"],
  beneficiary: [],
};

export interface ViewPolicy {
  canEdit: boolean; // デモ上の「編集可能」。Auditor は読み取り専用。
  showCharts: boolean;
  showActionCenter: boolean;
  showFundingBreakdown: boolean;
  showRegionFilter: boolean; // 受益者の地区情報は、寄付者・スポンサーには出さない（個人推測の防止）
  showWallet: boolean;
  aggregateOnly: boolean;
}

export const VIEW_POLICY: Record<ViewKind, ViewPolicy> = {
  admin: { canEdit: true, showCharts: true, showActionCenter: true, showFundingBreakdown: true, showRegionFilter: true, showWallet: false, aggregateOnly: false },
  platform_admin: { canEdit: true, showCharts: true, showActionCenter: true, showFundingBreakdown: true, showRegionFilter: true, showWallet: false, aggregateOnly: false },
  finance: { canEdit: true, showCharts: true, showActionCenter: false, showFundingBreakdown: true, showRegionFilter: false, showWallet: false, aggregateOnly: false },
  program: { canEdit: true, showCharts: true, showActionCenter: true, showFundingBreakdown: false, showRegionFilter: true, showWallet: false, aggregateOnly: false },
  operations: { canEdit: true, showCharts: false, showActionCenter: true, showFundingBreakdown: false, showRegionFilter: true, showWallet: false, aggregateOnly: false },
  donor: { canEdit: false, showCharts: true, showActionCenter: false, showFundingBreakdown: false, showRegionFilter: false, showWallet: false, aggregateOnly: true },
  auditor: { canEdit: false, showCharts: true, showActionCenter: false, showFundingBreakdown: true, showRegionFilter: true, showWallet: false, aggregateOnly: false },
  beneficiary: { canEdit: false, showCharts: false, showActionCenter: false, showFundingBreakdown: false, showRegionFilter: false, showWallet: true, aggregateOnly: false },
};

export const VIEW_RESPONSIBILITY: Record<ViewKind, Bilingual> = {
  admin: b("Oversees the whole program: funding, issuance, spending and results.", "プログラム全体（原資、発行、利用、実績）を管理します。"),
  platform_admin: b("giftee operator view across contracted organizations. Demo only.", "契約組織を横断するgifteeの管理者ビュー（デモ専用）。"),
  finance: b("Funding, transactions, settlement and fees.", "原資、取引、精算、手数料を確認します。"),
  program: b("Program progress, beneficiaries, distribution and spending rules.", "プログラムの進捗、受益者、配布、利用条件を確認します。"),
  operations: b("Pending tasks, registration, issuance and distribution.", "保留中の作業、登録、発行、配布を担当します。"),
  donor: b("Sees only aggregate results for funds they provided.", "自身が提供した原資に関する集計実績のみ確認できます。"),
  auditor: b("Read-only view of finance, audit and approval history.", "財務・監査・承認履歴を読み取り専用で確認します。"),
  beneficiary: b("Sees only their own Assistance Credit and National QR wallet.", "自身の支援クレジットとNational QRウォレットのみ確認できます。"),
};

export interface DemoUser {
  id: string;
  name: string;
  role: Bilingual;
  view: ViewKind;
}

const NAMES = ["Aisha Rahman", "Daniel Lim", "Priya Nair", "Hafiz Ismail", "Mei Ling Tan", "Farah Aziz", "Raj Kumar"] as const;

type Spec = readonly [Bilingual, ViewKind];
const BENEFICIARY_A: Spec = [b("Beneficiary A", "受益者A"), "beneficiary"];
const BENEFICIARY_B: Spec = [b("Beneficiary B", "受益者B"), "beneficiary"];
const PLATFORM_ADMIN: Spec = [b("giftee Platform Admin", "gifteeプラットフォーム管理者"), "platform_admin"];

const USER_SPECS: Record<BusinessModelId, readonly Spec[]> = {
  corporate_csr: [
    [b("CSR Manager", "CSRマネージャー"), "admin"], [b("Corporate Finance Manager", "経理マネージャー"), "finance"],
    [b("NGO Program Manager", "NGOプログラムマネージャー"), "program"], [b("Executive Viewer", "経営層（閲覧）"), "donor"],
    BENEFICIARY_A, BENEFICIARY_B, PLATFORM_ADMIN,
  ],
  ngo_foundation: [
    [b("NGO Administrator", "NGO管理者"), "admin"], [b("Program Manager", "プログラムマネージャー"), "program"],
    [b("Finance Officer", "経理担当"), "finance"], [b("Donor", "寄付者"), "donor"], BENEFICIARY_A, BENEFICIARY_B, PLATFORM_ADMIN,
  ],
  government: [
    [b("Public Program Officer", "公共プログラム担当官"), "admin"], [b("Eligibility Officer", "対象者審査担当"), "operations"],
    [b("District Officer", "地区担当官"), "operations"], [b("Government Finance Manager", "財務マネージャー"), "finance"],
    [b("Auditor", "監査人"), "auditor"], [b("Resident A", "住民A"), "beneficiary"], [b("Resident B", "住民B"), "beneficiary"], PLATFORM_ADMIN,
  ],
  individual_giving: [
    [b("Campaign Manager", "キャンペーンマネージャー"), "admin"], [b("Finance Officer", "経理担当"), "finance"],
    [b("Individual Donor", "個人寄付者"), "donor"], [b("NGO Partner", "NGOパートナー"), "program"], BENEFICIARY_A, BENEFICIARY_B, PLATFORM_ADMIN,
  ],
  loyalty_points: [
    [b("Loyalty Program Manager", "ロイヤルティ担当マネージャー"), "admin"], [b("Finance Officer", "経理担当"), "finance"],
    [b("Loyalty Member", "ロイヤルティ会員"), "donor"], [b("NGO Partner", "NGOパートナー"), "program"], BENEFICIARY_A, PLATFORM_ADMIN,
  ],
  merchant_sponsored: [
    [b("Sponsor Administrator", "協賛管理者"), "admin"], [b("Finance Manager", "経理マネージャー"), "finance"],
    [b("Merchant Partner", "加盟店パートナー"), "program"], BENEFICIARY_A, BENEFICIARY_B, PLATFORM_ADMIN,
  ],
  disaster_relief: [
    [b("Emergency Relief Coordinator", "緊急支援コーディネーター"), "admin"], [b("Field Officer", "現場担当官"), "operations"],
    [b("Finance Officer", "経理担当"), "finance"], [b("Funding Sponsor", "原資提供者"), "donor"],
    [b("Disaster-affected Beneficiary", "被災した受益者"), "beneficiary"], PLATFORM_ADMIN,
  ],
};

export function usersFor(modelId: BusinessModelId): DemoUser[] {
  return USER_SPECS[modelId].map(([role, view], i) => ({
    id: `u-${modelId}-${i + 1}`,
    // 受益者は A/B の呼称のまま。それ以外は架空の氏名を付ける。
    name: view === "beneficiary" || view === "platform_admin" ? role.en : NAMES[i % NAMES.length],
    role,
    view,
  }));
}

export function kpiLabel(modelId: BusinessModelId, metricId: MetricId, fallback: Bilingual): Bilingual {
  return KPI_LABELS[modelId][metricId] ?? fallback;
}

// 現在のロールで表示する KPI を、事業モデルの並び順で返す。
export function visibleKpis(modelId: BusinessModelId, view: ViewKind): MetricId[] {
  const allowed = VISIBLE_KPIS[view];
  const order = kpiOrder(modelId);
  return allowed === null ? order : order.filter((m) => allowed.includes(m));
}
