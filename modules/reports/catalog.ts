// Report Template Library（11共通 + 32事業モデル別）と 65 ユースケースの Report Preset（変更要求 v1.1 §19・§20）。
// 各テンプレートは「Metric Engine + Report Block Library」の組み合わせ。43個の独立したレポートシステムは持たない。
import type { Bilingual, BusinessModelId } from "../catalog/catalog.ts";
import { USE_CASE_REGISTRY } from "../catalog/registry.ts";
import type { AssistanceCategoryId, UseCaseDefinition } from "../catalog/registry.ts";
import type { MetricId } from "../metrics/metrics.ts";
import type { BlockType, Dimension, ReportPreset, ReportTemplate, TableId } from "./types.ts";

const b = (en: string, ja: string): Bilingual => ({ en, ja });

export const BLOCK_TITLES: Record<BlockType, Bilingual> = {
  cover: b("Cover Page", "表紙"), executive_summary: b("Executive Summary", "エグゼクティブサマリー"),
  kpi_summary: b("KPI Summary", "主要指標"), text: b("Text Section", "テキスト"), data_table: b("Data Table", "データ表"),
  bar_chart: b("Bar Chart", "棒グラフ"), line_chart: b("Line Chart", "折れ線グラフ"), donut_chart: b("Donut Chart", "ドーナツグラフ"),
  stacked_chart: b("Stacked Chart", "積み上げグラフ"), funding_waterfall: b("Funding Waterfall", "原資ウォーターフォール"),
  distribution_funnel: b("Distribution Funnel", "配布ファネル"), program_breakdown: b("Program Breakdown", "プログラム別内訳"),
  mcc_breakdown: b("MCC Breakdown", "MCC別内訳"), beneficiary_overview: b("Beneficiary Overview", "受益者の概況"),
  impact_outcomes: b("Impact Outcomes", "インパクトと成果"), finance_appendix: b("Finance Appendix", "財務付録"),
  audit_appendix: b("Audit Appendix", "監査付録"), notes: b("Notes", "注記"), methodology: b("Methodology", "算出方法"),
};

export const TABLE_TITLES: Record<TableId, Bilingual> = {
  funding: b("Funding Records", "原資の記録"), credits: b("Assistance Credits", "支援クレジット"),
  beneficiaries: b("Beneficiaries", "受益者"), transactions: b("Transactions", "取引"), mcc: b("MCC Utilization", "MCC別の利用"),
  monthly: b("Monthly Utilization", "月別の利用"), expiry: b("Expiry Schedule", "有効期限の状況"),
  reconciliation: b("Reconciliation", "照合（精算）"), sources: b("Funding Sources", "原資別の状況"),
};

export const DIMENSION_LABELS: Record<Dimension, Bilingual> = {
  program: b("Program", "プログラム"), funding_source: b("Funding Source", "原資"), month: b("Month", "月"), week: b("Week", "週"),
  mcc_category: b("MCC Category", "MCCカテゴリー"), merchant: b("Merchant", "加盟店"), region: b("Region", "地区"),
  beneficiary_group: b("Beneficiary Group", "受益者グループ"), distribution_channel: b("Distribution Channel", "配布チャネル"),
  claim_status: b("Claim Status", "Claim状況"), payment_status: b("Payment Status", "決済状況"),
};

// 集計できる指標と分析単位の組み合わせ。ここに無い組み合わせは Report Builder で選べない。
const FLOW: MetricId[] = ["assistance_issued", "gross_utilization", "net_utilization", "beneficiaries_reached", "beneficiaries_claimed", "beneficiaries_utilized", "successful_txn_count", "fee_revenue"];
const SPEND: MetricId[] = ["gross_utilization", "net_utilization", "successful_txn_count", "beneficiaries_utilized", "fee_revenue"];
export const DIMENSION_SUPPORT: Record<Dimension, { metrics: MetricId[] | "any"; available: boolean; reason?: Bilingual }> = {
  program: { metrics: "any", available: true },
  beneficiary_group: { metrics: "any", available: true },
  funding_source: { metrics: ["funding_received", "assistance_issued"], available: true },
  month: { metrics: FLOW, available: true },
  week: { metrics: FLOW, available: true },
  region: { metrics: [...FLOW, "beneficiaries_registered"], available: true },
  mcc_category: { metrics: SPEND, available: true },
  merchant: { metrics: SPEND, available: true },
  payment_status: { metrics: ["successful_txn_count", "pending_txn_count", "gross_utilization"], available: true },
  claim_status: { metrics: ["assistance_issued", "unclaimed_balance", "expired_balance", "active_unspent_balance"], available: true },
  distribution_channel: { metrics: [], available: false, reason: b("Distribution channel data is not available in this demo.", "このデモには配布チャネルのデータがありません。") },
};

export function supportsDimension(dim: Dimension, metrics: readonly MetricId[]): boolean {
  const s = DIMENSION_SUPPORT[dim];
  if (!s.available) return false;
  return s.metrics === "any" || metrics.every((m) => (s.metrics as MetricId[]).includes(m));
}

type Spec = Omit<ReportTemplate["blocks"][number], never>;
const blk = (type: BlockType, extra: Partial<Spec> = {}): Spec => ({ type, ...extra });
const COVER = blk("cover");
const SUMMARY = blk("executive_summary");
const KPIS = (metrics?: MetricId[]) => blk("kpi_summary", metrics ? { metrics } : {});
const TBL = (table: TableId) => blk("data_table", { table });
const METH = blk("methodology");
const NOTES = blk("notes");

const CORE: MetricId[] = ["funding_received", "assistance_issued", "net_utilization", "remaining_funding", "beneficiaries_reached", "utilization_rate"];

interface T {
  id: string; kind: "common" | "model"; model: BusinessModelId | null; category: string;
  name: Bilingual; desc: Bilingual; aud: Bilingual; freq: ReportTemplate["frequency"];
  blocks: Spec[]; metrics?: MetricId[]; limit?: Bilingual;
}
const mk = (t: T): ReportTemplate => ({
  id: t.id, kind: t.kind, businessModelId: t.model, category: t.category, name: t.name, description: t.desc, audience: t.aud,
  frequency: t.freq, blocks: t.blocks, metrics: t.metrics ?? CORE, limitation: t.limit ?? null,
});

const EXEC = b("Executives", "経営層"), MGR = b("Program managers", "プログラム担当者"), FIN = b("Finance team", "経理・財務"),
  DONOR = b("Donors", "寄付者"), SPONSOR = b("Sponsors", "スポンサー"), GOV = b("Government officers", "行政担当者"),
  AUDITOR = b("Auditors", "監査人"), RELIEF = b("Relief coordinators", "緊急支援担当者"), PARTNER = b("Partners", "パートナー");

const LIM_DEPT = b("Department-level budget data is not connected in this demo. The report shows program-level funding only.", "部署別の予算データはこのデモに接続されていません。プログラム単位の原資のみを表示します。");
const LIM_PARTNER = b("NGO partner-level data is not connected in this demo. Results are shown at program level.", "NGOパートナー別のデータはこのデモに接続されていません。プログラム単位で表示します。");
const LIM_OUTCOME = b("Outcome or survey evidence is not connected. Only measured payment and distribution records are shown.", "成果・調査データは接続されていません。計測できた決済・配布記録のみを表示します。");
const LIM_POINTS = b("Points balances and the points exchange rate are not stored in this demo. Only the converted MYR funding is shown.", "ポイント残高と交換率はこのデモに保存されていません。MYRに換算した原資のみを表示します。");
const LIM_DONOR = b("Donor-level records are not stored. Funding is shown by funding source.", "寄付者単位の記録は保存されていません。原資別に表示します。");
const LIM_ELIG = b("Eligibility and approval workflow data are not connected. Distribution results are shown.", "対象者審査・承認のデータは接続されていません。配布結果を表示します。");
const LIM_SKU = b("MCC-level spending only. SKU or product-level purchases are not available.", "MCCレベルの利用のみです。SKU・商品単位の購買データはありません。");
const LIM_RECON = b("Provider records are a demo mock and mirror platform records. Real settlement data is not connected.", "決済事業者の記録はデモ用のモックで、プラットフォームの記録を写しています。実際の精算データは接続されていません。");

export const COMMON_TEMPLATES: ReportTemplate[] = [
  mk({ id: "rc01", kind: "common", model: null, category: "Executive", name: b("Executive Summary", "エグゼクティブサマリー"), desc: b("One-page highlights for management.", "経営層向けの要点サマリー。"), aud: EXEC, freq: "monthly",
    blocks: [COVER, SUMMARY, KPIS(), blk("funding_waterfall"), blk("distribution_funnel"), blk("notes", { text: "" })] }),
  mk({ id: "rc02", kind: "common", model: null, category: "Program Management", name: b("Program Performance Report", "プログラム実績レポート"), desc: b("Funding, issuance, claim, utilization and expiry of a program.", "原資・発行・Claim・利用・期限をプログラム単位で確認。"), aud: MGR, freq: "monthly",
    blocks: [COVER, SUMMARY, KPIS(), blk("funding_waterfall"), blk("distribution_funnel"), blk("mcc_breakdown"), TBL("expiry"), METH] }),
  mk({ id: "rc03", kind: "common", model: null, category: "Funding", name: b("Funding Report", "原資レポート"), desc: b("Where funding came from and how it was used.", "原資の出所と使われ方。"), aud: FIN, freq: "monthly",
    blocks: [COVER, KPIS(["funding_received", "assistance_issued", "net_utilization", "remaining_funding", "expired_balance"]), blk("funding_waterfall"), TBL("sources"), TBL("funding"), METH] }),
  mk({ id: "rc04", kind: "common", model: null, category: "Beneficiary", name: b("Beneficiary Report", "受益者レポート"), desc: b("Registered, reached, claimed and utilized beneficiaries.", "登録・到達・Claim・利用の受益者数。"), aud: MGR, freq: "monthly",
    blocks: [COVER, KPIS(["beneficiaries_registered", "beneficiaries_reached", "beneficiaries_claimed", "beneficiaries_utilized", "claim_rate"]), blk("beneficiary_overview"), blk("bar_chart", { dimension: "region", metrics: ["beneficiaries_reached"] }), METH] }),
  mk({ id: "rc05", kind: "common", model: null, category: "Distribution", name: b("Distribution Report", "配布レポート"), desc: b("Issued amounts, claim status and unclaimed assistance.", "発行額、Claim状況、未Claimの支援。"), aud: MGR, freq: "weekly",
    blocks: [COVER, KPIS(["assistance_issued", "claim_rate", "unclaimed_balance", "expired_balance"]), blk("distribution_funnel"), blk("bar_chart", { dimension: "claim_status", metrics: ["assistance_issued"] }), TBL("credits")],
    limit: b("Distribution channel and delivery status are not tracked in this demo.", "配布チャネルと配信状況はこのデモでは記録していません。") }),
  mk({ id: "rc06", kind: "common", model: null, category: "Transactions", name: b("Transaction Report", "取引レポート"), desc: b("Payment records with status, reversal and net amount.", "決済の状況・取消・純額。"), aud: FIN, freq: "weekly",
    blocks: [COVER, KPIS(["gross_utilization", "net_utilization", "successful_txn_count", "pending_txn_count", "payment_success_rate"]), blk("line_chart", { dimension: "month", metrics: ["net_utilization"] }), TBL("transactions")] }),
  mk({ id: "rc07", kind: "common", model: null, category: "Transactions", name: b("MCC Utilization Report", "MCC利用レポート"), desc: b("Spending by MCC category, gross, reversed and net.", "MCCカテゴリー別の総額・取消・純額。"), aud: MGR, freq: "monthly",
    blocks: [COVER, KPIS(["gross_utilization", "net_utilization", "successful_txn_count"]), blk("mcc_breakdown"), TBL("mcc"), blk("donut_chart", { dimension: "mcc_category", metrics: ["net_utilization"] })], limit: LIM_SKU }),
  mk({ id: "rc08", kind: "common", model: null, category: "Finance", name: b("Expiry Report", "有効期限レポート"), desc: b("Claim deadlines, spending expiry and expired balance.", "受取期限・利用期限・失効残高。"), aud: FIN, freq: "monthly",
    blocks: [COVER, KPIS(["unclaimed_balance", "active_unspent_balance", "expiring_credits", "expired_balance"]), TBL("expiry"), blk("bar_chart", { dimension: "claim_status", metrics: ["unclaimed_balance", "expired_balance", "active_unspent_balance"] }), NOTES] }),
  mk({ id: "rc09", kind: "common", model: null, category: "Finance", name: b("Reconciliation Report", "照合レポート"), desc: b("Platform vs provider transactions and variances.", "プラットフォームと事業者の取引の差異。"), aud: FIN, freq: "weekly",
    blocks: [COVER, KPIS(["successful_txn_count", "pending_txn_count", "gross_utilization", "net_utilization"]), TBL("reconciliation"), blk("finance_appendix")], limit: LIM_RECON }),
  mk({ id: "rc10", kind: "common", model: null, category: "Impact", name: b("Impact Report", "インパクトレポート"), desc: b("Reach, utilization and measured outputs. Reported outcomes are kept separate.", "到達・利用・計測できた成果。報告された成果は区別して表示。"), aud: EXEC, freq: "quarterly",
    blocks: [COVER, SUMMARY, KPIS(["beneficiaries_reached", "beneficiaries_utilized", "assistance_issued", "net_utilization"]), blk("impact_outcomes"), blk("bar_chart", { dimension: "region", metrics: ["net_utilization"] }), METH], limit: LIM_OUTCOME }),
  mk({ id: "rc11", kind: "common", model: null, category: "Audit", name: b("Audit Report", "監査レポート"), desc: b("Approvals, changes, transactions, reversals and user activity.", "承認・変更・取引・取消・利用者の操作履歴。"), aud: AUDITOR, freq: "quarterly",
    blocks: [COVER, KPIS(["assistance_issued", "gross_utilization", "net_utilization", "pending_txn_count"]), TBL("transactions"), blk("audit_appendix"), METH] }),
];

const M = (
  id: string, model: BusinessModelId, category: string, en: string, ja: string, dEn: string, dJa: string, aud: Bilingual,
  freq: ReportTemplate["frequency"], blocks: Spec[], metrics?: MetricId[], limit?: Bilingual,
) => mk({ id, kind: "model", model, category, name: b(en, ja), desc: b(dEn, dJa), aud, freq, blocks, metrics, limit });

export const MODEL_TEMPLATES: ReportTemplate[] = [
  // Corporate CSR（5）
  M("rm-csr-annual", "corporate_csr", "Executive", "CSR Annual Report", "CSR年次レポート", "Annual summary of CSR assistance and results.", "CSR支援と成果の年次サマリー。", EXEC, "annually", [COVER, SUMMARY, KPIS(), blk("funding_waterfall"), blk("bar_chart", { dimension: "month", metrics: ["net_utilization"] }), blk("impact_outcomes"), METH], undefined, LIM_OUTCOME),
  M("rm-csr-esg", "corporate_csr", "Impact", "ESG Contribution Report", "ESG貢献レポート", "Measured contribution; evidence is kept separate from transactions.", "計測できた貢献。証拠・調査データと取引実績を区別して表示。", EXEC, "quarterly", [COVER, SUMMARY, KPIS(["assistance_issued", "net_utilization", "beneficiaries_reached"]), blk("impact_outcomes"), blk("bar_chart", { dimension: "region", metrics: ["net_utilization"] }), METH], undefined, LIM_OUTCOME),
  M("rm-csr-dept", "corporate_csr", "Funding", "Department Budget Report", "部署別予算レポート", "CSR funding by source and utilization.", "CSR原資の出所と利用状況。", FIN, "quarterly", [COVER, KPIS(["funding_received", "assistance_issued", "remaining_funding"]), TBL("sources"), blk("funding_waterfall")], undefined, LIM_DEPT),
  M("rm-csr-ngo", "corporate_csr", "Program Management", "NGO Partner Performance Report", "NGOパートナー実績レポート", "Program results delivered with NGO partners.", "NGOパートナーと実施したプログラムの実績。", MGR, "quarterly", [COVER, KPIS(), blk("distribution_funnel"), blk("program_breakdown")], undefined, LIM_PARTNER),
  M("rm-csr-matching", "corporate_csr", "Funding", "Employee Matching Report", "従業員マッチングレポート", "Matching fund received and used.", "マッチング原資の受領と利用。", FIN, "quarterly", [COVER, KPIS(["funding_received", "assistance_issued", "net_utilization", "remaining_funding"]), TBL("sources"), blk("funding_waterfall")], undefined, b("Employee-level contribution data is not stored. Funding is shown by source.", "従業員単位の拠出データは保存されていません。原資別に表示します。")),
  // NGO & Foundation（5）
  M("rm-ngo-donor", "ngo_foundation", "Donor", "Donor Contribution Report", "寄付者貢献レポート", "Funding received and how it was used, for donors.", "寄付者向け。受領した原資とその使われ方。", DONOR, "monthly", [COVER, SUMMARY, KPIS(["funding_received", "assistance_issued", "net_utilization", "utilization_rate", "beneficiaries_reached"]), TBL("sources"), blk("funding_waterfall")], undefined, LIM_DONOR),
  M("rm-ngo-restricted", "ngo_foundation", "Funding", "Restricted Fund Report", "用途指定型資金レポート", "Restricted funds, spending rules and remaining balance.", "用途指定資金の利用条件と残高。", FIN, "monthly", [COVER, KPIS(["funding_received", "assistance_issued", "net_utilization", "remaining_funding", "expired_balance"]), blk("mcc_breakdown"), TBL("sources")]),
  M("rm-ngo-grant", "ngo_foundation", "Funding", "Grant Utilization Report", "助成金利用レポート", "Grant funding utilization against issuance.", "助成金の発行・利用状況。", FIN, "quarterly", [COVER, KPIS(), blk("funding_waterfall"), blk("bar_chart", { dimension: "month", metrics: ["net_utilization"] }), TBL("funding")]),
  M("rm-ngo-recurring", "ngo_foundation", "Distribution", "Recurring Assistance Report", "継続支援レポート", "Monthly distribution and utilization trend.", "月次の配布と利用の推移。", MGR, "monthly", [COVER, KPIS(["assistance_issued", "beneficiaries_reached", "claim_rate", "utilization_rate"]), blk("line_chart", { dimension: "month", metrics: ["assistance_issued", "net_utilization"] }), blk("distribution_funnel")]),
  M("rm-ngo-household", "ngo_foundation", "Beneficiary", "Household Assistance Report", "世帯支援レポート", "Households reached and assisted.", "支援した世帯の状況。", MGR, "quarterly", [COVER, KPIS(["beneficiaries_registered", "beneficiaries_reached", "beneficiaries_utilized", "claim_rate"]), blk("beneficiary_overview"), blk("bar_chart", { dimension: "region", metrics: ["beneficiaries_reached"] })]),
  // Government（5）
  M("rm-gov-budget", "government", "Government", "Public Budget Execution Report", "公共予算執行レポート", "Budget received, issued and executed.", "予算の受領・発行・執行状況。", GOV, "monthly", [COVER, SUMMARY, KPIS(), blk("funding_waterfall"), blk("bar_chart", { dimension: "month", metrics: ["net_utilization"] }), METH]),
  M("rm-gov-district", "government", "Government", "District Performance Report", "地区別実績レポート", "Distribution and utilization by district.", "地区別の配布と利用。", GOV, "monthly", [COVER, KPIS(["beneficiaries_reached", "assistance_issued", "net_utilization"]), blk("bar_chart", { dimension: "region", metrics: ["assistance_issued"] }), blk("bar_chart", { dimension: "region", metrics: ["net_utilization"] })],
    undefined, b("District is the beneficiary's registered district, not the merchant location. Region/MID control is a demo and not confirmed for production.", "地区は受益者の登録地区で、加盟店所在地ではありません。地域・MID制御はデモであり、本番対応は未確認です。")),
  M("rm-gov-eligibility", "government", "Government", "Eligibility & Distribution Report", "対象者・配布レポート", "Registered, approved and distributed residents.", "登録・承認・配布済みの住民。", GOV, "monthly", [COVER, KPIS(["beneficiaries_registered", "beneficiaries_reached", "beneficiaries_claimed", "claim_rate"]), blk("distribution_funnel"), blk("beneficiary_overview")], undefined, LIM_ELIG),
  M("rm-gov-subsidy", "government", "Government", "Subsidy Utilization Report", "補助金利用レポート", "Subsidy spending by MCC and period.", "補助金のMCC別・期間別の利用。", GOV, "monthly", [COVER, KPIS(["assistance_issued", "net_utilization", "utilization_rate", "expired_balance"]), blk("mcc_breakdown"), blk("line_chart", { dimension: "month", metrics: ["net_utilization"] })]),
  M("rm-gov-audit", "government", "Audit", "Government Audit Report", "行政監査レポート", "Read-only audit trail for public programs.", "公共プログラムの監査証跡（読み取り専用）。", AUDITOR, "quarterly", [COVER, KPIS(["funding_received", "assistance_issued", "net_utilization", "pending_txn_count"]), TBL("transactions"), blk("audit_appendix"), METH]),
  // Individual Giving（4）
  M("rm-giv-summary", "individual_giving", "Donor", "Donation Summary", "寄付サマリー", "Confirmed donations and how they were allocated.", "確認済み寄付と配分の状況。", DONOR, "monthly", [COVER, SUMMARY, KPIS(["funding_received", "assistance_issued", "net_utilization", "remaining_funding"]), TBL("sources")], undefined, LIM_DONOR),
  M("rm-giv-impact", "individual_giving", "Donor", "Donor Impact Report", "寄付者インパクトレポート", "Aggregate results shown to donors, without personal data.", "寄付者向けの集計結果（個人情報なし）。", DONOR, "quarterly", [COVER, SUMMARY, KPIS(["assistance_issued", "net_utilization", "beneficiaries_reached"]), blk("impact_outcomes"), blk("mcc_breakdown")], undefined, LIM_OUTCOME),
  M("rm-giv-recurring", "individual_giving", "Donor", "Recurring Giving Report", "継続寄付レポート", "Recurring funding trend.", "継続寄付による原資の推移。", FIN, "monthly", [COVER, KPIS(["funding_received", "assistance_issued", "net_utilization"]), TBL("sources"), blk("line_chart", { dimension: "month", metrics: ["assistance_issued"] })], undefined, LIM_DONOR),
  M("rm-giv-campaign", "individual_giving", "Program Management", "Campaign Performance Report", "キャンペーン実績レポート", "Campaign funding, issuance and utilization.", "キャンペーンの原資・発行・利用。", MGR, "monthly", [COVER, KPIS(), blk("funding_waterfall"), blk("distribution_funnel")]),
  // Loyalty Points Donation（4）
  M("rm-loy-conversion", "loyalty_points", "Finance", "Points Conversion Report", "ポイント交換レポート", "Converted MYR funding from donated points.", "寄付ポイントをMYR原資に換算した結果。", FIN, "monthly", [COVER, KPIS(["funding_received", "assistance_issued", "net_utilization", "fee_revenue"]), TBL("sources"), blk("funding_waterfall")], undefined, LIM_POINTS),
  M("rm-loy-members", "loyalty_points", "Beneficiary", "Member Participation Report", "会員参加レポート", "Participation results.", "会員の参加状況。", MGR, "monthly", [COVER, KPIS(["beneficiaries_reached", "claim_rate", "utilization_rate"]), blk("distribution_funnel")], undefined, b("Loyalty member counts are not stored. Beneficiary participation is shown instead.", "ロイヤルティ会員数は保存されていません。受益者の参加状況を表示します。")),
  M("rm-loy-recon", "loyalty_points", "Finance", "Points Reconciliation Report", "ポイント照合レポート", "Points-to-funding reconciliation.", "ポイントと原資の照合。", FIN, "monthly", [COVER, KPIS(["funding_received", "assistance_issued", "pending_txn_count"]), TBL("reconciliation"), blk("finance_appendix")], undefined, LIM_POINTS),
  M("rm-loy-api", "loyalty_points", "Transactions", "Partner API Report", "パートナーAPIレポート", "Payment attempts and success rate.", "決済試行と成功率。", FIN, "weekly", [COVER, KPIS(["successful_txn_count", "pending_txn_count", "payment_success_rate"]), blk("bar_chart", { dimension: "payment_status", metrics: ["successful_txn_count", "pending_txn_count"] })], undefined, b("Partner API call logs are not stored. Payment results are shown.", "パートナーAPIの呼び出しログは保存されていません。決済結果を表示します。")),
  // Merchant Sponsored Giving（4）
  M("rm-mer-sponsor", "merchant_sponsored", "Sponsor", "Sponsor Performance Report", "スポンサー実績レポート", "Sponsored budget, reach and utilization.", "協賛予算・到達・利用の実績。", SPONSOR, "monthly", [COVER, SUMMARY, KPIS(), blk("funding_waterfall"), blk("mcc_breakdown")], undefined, LIM_SKU),
  M("rm-mer-campaign", "merchant_sponsored", "Sponsor", "Campaign Utilization Report", "キャンペーン利用レポート", "Campaign budget vs utilization.", "キャンペーン予算と利用の比較。", SPONSOR, "monthly", [COVER, KPIS(["funding_received", "assistance_issued", "net_utilization", "utilization_rate"]), blk("line_chart", { dimension: "month", metrics: ["net_utilization"] })], undefined, LIM_SKU),
  M("rm-mer-category", "merchant_sponsored", "Sponsor", "Merchant Category Report", "加盟店カテゴリーレポート", "Spending by merchant category.", "加盟店カテゴリー別の利用。", SPONSOR, "monthly", [COVER, KPIS(["net_utilization", "successful_txn_count"]), blk("mcc_breakdown"), blk("bar_chart", { dimension: "merchant", metrics: ["net_utilization"] })], undefined, LIM_SKU),
  M("rm-mer-matching", "merchant_sponsored", "Sponsor", "Matching Contribution Report", "マッチング支援レポート", "Matching funds received and used.", "マッチング原資の受領と利用。", SPONSOR, "quarterly", [COVER, KPIS(["funding_received", "assistance_issued", "remaining_funding"]), TBL("sources")], undefined, LIM_SKU),
  // Emergency & Disaster Relief（5）
  M("rm-eme-distribution", "disaster_relief", "Emergency", "Emergency Distribution Report", "緊急配布レポート", "Registered, distributed, claimed and utilized.", "登録・配布・Claim・利用の状況。", RELIEF, "daily", [COVER, KPIS(["beneficiaries_registered", "beneficiaries_reached", "beneficiaries_claimed", "beneficiaries_utilized"]), blk("distribution_funnel"), blk("bar_chart", { dimension: "region", metrics: ["assistance_issued"] })], undefined, b("Offline payment is not supported. Payment requires network connectivity.", "オフライン決済には対応していません。決済にはネットワーク接続が必要です。")),
  M("rm-eme-daily", "disaster_relief", "Emergency", "Daily Relief Report", "日次救援レポート", "Daily distribution and spending.", "日次の配布と利用。", RELIEF, "daily", [COVER, KPIS(["assistance_issued", "net_utilization", "unclaimed_balance", "expiring_credits"]), blk("line_chart", { dimension: "week", metrics: ["assistance_issued", "net_utilization"] })]),
  M("rm-eme-regional", "disaster_relief", "Emergency", "Regional Relief Report", "地区別救援レポート", "Assistance and progress by region.", "地区別の支援と進捗。", RELIEF, "weekly", [COVER, KPIS(["beneficiaries_reached", "assistance_issued", "net_utilization"]), blk("bar_chart", { dimension: "region", metrics: ["assistance_issued"] }), blk("bar_chart", { dimension: "region", metrics: ["net_utilization"] })]),
  M("rm-eme-multisource", "disaster_relief", "Emergency", "Multi-source Funding Report", "複数原資レポート", "Funding by source without double counting.", "原資別の内訳（二重計上なし）。", FIN, "weekly", [COVER, KPIS(["funding_received", "assistance_issued", "remaining_funding"]), TBL("sources"), blk("funding_waterfall")], undefined, b("Funding is counted once per record. Contributions from other business models are not merged in this demo.", "原資は記録ごとに1回だけ集計します。他の事業モデルからの拠出は、このデモでは統合しません。")),
  M("rm-eme-recovery", "disaster_relief", "Emergency", "Recovery Outcome Report", "生活再建成果レポート", "Spending after distribution to support recovery tracking.", "生活再建の把握に向けた、配布後の利用状況。", RELIEF, "monthly", [COVER, SUMMARY, KPIS(["beneficiaries_utilized", "net_utilization", "utilization_rate"]), blk("impact_outcomes"), blk("mcc_breakdown")], undefined, LIM_OUTCOME),
];

export const ALL_TEMPLATES: ReportTemplate[] = [...COMMON_TEMPLATES, ...MODEL_TEMPLATES];

export function getTemplate(id: string): ReportTemplate | undefined {
  return ALL_TEMPLATES.find((t) => t.id === id);
}

// 事業モデルに関係するテンプレートだけを優先して返す（無関係な専用テンプレートは出さない）。
export function templatesFor(modelId: BusinessModelId): ReportTemplate[] {
  return ALL_TEMPLATES.filter((t) => t.kind === "common" || t.businessModelId === modelId);
}

export const TEMPLATE_CATEGORIES = ["Executive", "Program Management", "Funding", "Beneficiary", "Distribution", "Transactions", "Finance", "Impact", "Donor", "Sponsor", "Government", "Audit", "Emergency"] as const;

export const CATEGORY_LABELS: Record<string, Bilingual> = {
  Executive: b("Executive", "経営"), "Program Management": b("Program Management", "プログラム管理"), Funding: b("Funding", "原資"),
  Beneficiary: b("Beneficiary", "受益者"), Distribution: b("Distribution", "配布"), Transactions: b("Transactions", "取引"),
  Finance: b("Finance", "財務"), Impact: b("Impact", "インパクト"), Donor: b("Donor", "寄付者"), Sponsor: b("Sponsor", "スポンサー"),
  Government: b("Government", "行政"), Audit: b("Audit", "監査"), Emergency: b("Emergency", "緊急支援"),
};

// ---- Report Preset（65）----
const CATEGORY_METRICS: Record<AssistanceCategoryId, MetricId[]> = {
  food: ["assistance_issued", "net_utilization", "beneficiaries_reached", "claim_rate", "utilization_rate"],
  education: ["funding_received", "assistance_issued", "beneficiaries_reached", "claim_rate", "remaining_funding"],
  healthcare: ["funding_received", "assistance_issued", "net_utilization", "beneficiaries_utilized", "utilization_rate"],
  living: ["assistance_issued", "net_utilization", "beneficiaries_reached", "claim_rate", "utilization_rate"],
  seasonal: ["assistance_issued", "net_utilization", "beneficiaries_reached", "expiring_credits", "utilization_rate"],
  mobility: ["funding_received", "net_utilization", "beneficiaries_utilized", "successful_txn_count", "remaining_funding"],
  housing: ["funding_received", "assistance_issued", "net_utilization", "beneficiaries_reached", "remaining_funding"],
  childcare: ["assistance_issued", "net_utilization", "beneficiaries_reached", "claim_rate", "utilization_rate"],
  hygiene: ["assistance_issued", "net_utilization", "beneficiaries_reached", "claim_rate", "utilization_rate"],
  community: ["assistance_issued", "net_utilization", "successful_txn_count", "beneficiaries_utilized", "utilization_rate"],
  giving: ["funding_received", "assistance_issued", "net_utilization", "beneficiaries_reached", "remaining_funding"],
  emergency: ["funding_received", "beneficiaries_reached", "beneficiaries_claimed", "unclaimed_balance", "remaining_funding"],
};

const PRESET_DIMENSION: Record<AssistanceCategoryId, Dimension> = {
  food: "mcc_category", education: "month", healthcare: "mcc_category", living: "region", seasonal: "month", mobility: "mcc_category",
  housing: "region", childcare: "mcc_category", hygiene: "mcc_category", community: "merchant", giving: "funding_source", emergency: "region",
};

function presetTemplateId(def: UseCaseDefinition): { main: string; extra: string[] } {
  const id = def.id;
  switch (def.businessModelId) {
    case "corporate_csr":
      return { main: id === 8 ? "rm-csr-matching" : id === 9 ? "rm-csr-esg" : "rm-csr-annual", extra: ["rc02", "rc07"] };
    case "ngo_foundation":
      if (id === 10) return { main: "rm-ngo-recurring", extra: ["rc05"] };
      if ([11, 14, 15].includes(id)) return { main: "rm-ngo-household", extra: ["rc04"] };
      if ([17, 19].includes(id)) return { main: "rm-ngo-grant", extra: ["rm-ngo-restricted"] };
      if ([16, 18].includes(id)) return { main: "rm-ngo-restricted", extra: ["rc07"] };
      return { main: "rm-ngo-donor", extra: ["rc02"] };
    case "government":
      if (id === 27) return { main: "rm-gov-district", extra: ["rm-gov-subsidy"] };
      if (id === 28 || id === 26) return { main: "rm-gov-eligibility", extra: ["rm-gov-subsidy"] };
      return { main: "rm-gov-subsidy", extra: ["rm-gov-budget", "rc07"] };
    case "individual_giving":
      if (id === 31) return { main: "rm-giv-recurring", extra: ["rm-giv-summary"] };
      if (id === 30 || id === 32 || id === 33) return { main: "rm-giv-summary", extra: ["rm-giv-impact"] };
      if (id === 40) return { main: "rm-giv-campaign", extra: ["rm-giv-impact"] };
      return { main: "rm-giv-impact", extra: ["rm-giv-summary"] };
    case "loyalty_points":
      if (id === 46) return { main: "rm-loy-members", extra: ["rm-loy-conversion"] };
      if (id === 49) return { main: "rm-loy-recon", extra: ["rm-loy-conversion"] };
      return { main: "rm-loy-conversion", extra: ["rm-loy-members"] };
    case "merchant_sponsored":
      if (id === 56 || id === 57) return { main: "rm-mer-matching", extra: ["rm-mer-sponsor"] };
      if (id === 58) return { main: "rm-mer-category", extra: ["rm-mer-sponsor"] };
      if ([50, 51, 52, 53, 54, 55].includes(id)) return { main: "rm-mer-campaign", extra: ["rm-mer-category"] };
      return { main: "rm-mer-sponsor", extra: ["rm-mer-category"] };
    case "disaster_relief":
      if (id === 59) return { main: "rm-eme-distribution", extra: ["rm-eme-daily", "rm-eme-regional"] };
      if (id === 60) return { main: "rm-eme-daily", extra: ["rm-eme-distribution"] };
      if (id === 65) return { main: "rm-eme-multisource", extra: ["rm-eme-regional"] };
      return { main: "rm-eme-regional", extra: ["rm-eme-recovery"] };
  }
}

export const REPORT_PRESETS: ReportPreset[] = USE_CASE_REGISTRY.map((def) => {
  const { main, extra } = presetTemplateId(def);
  const dim = PRESET_DIMENSION[def.assistanceCategory];
  const metrics = CATEGORY_METRICS[def.assistanceCategory];
  return {
    id: `rp-${def.useCaseId.toLowerCase()}`, useCaseId: def.id, reportTemplateId: main, extraTemplateIds: extra,
    defaultMetrics: metrics, defaultDimension: supportsDimension(dim, ["net_utilization"]) ? dim : "month",
    defaultFilters: { region: null, mccGroup: null },
    titleEn: `${def.nameEN} Report`, titleJa: `${def.nameJP}レポート`,
  };
});

export function getPreset(useCaseId: number): ReportPreset | undefined {
  return REPORT_PRESETS.find((p) => p.useCaseId === useCaseId);
}
