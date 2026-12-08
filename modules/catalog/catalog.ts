// 7つの事業モデルと65のユースケース（PRD §7）。画面・テンプレート生成の共通データ。
export type BusinessModelId =
  | "corporate_csr" | "ngo_foundation" | "government" | "individual_giving"
  | "loyalty_points" | "merchant_sponsored" | "disaster_relief";

export interface Bilingual {
  en: string;
  ja: string;
}

export interface BusinessModel {
  id: BusinessModelId;
  name: Bilingual;
  description: Bilingual;
  customers: Bilingual;
}

export interface UseCase {
  id: number; // 1〜65（PRD の番号）
  modelId: BusinessModelId;
  name: Bilingual;
}

const b = (en: string, ja: string): Bilingual => ({ en, ja });

export const BUSINESS_MODELS: readonly BusinessModel[] = [
  {
    id: "corporate_csr",
    name: b("Corporate CSR", "企業CSR・社会貢献"),
    description: b(
      "Distribute a company's CSR budget as restricted Assistance Credit and see how it was used.",
      "企業のCSR予算を用途制限付きの支援クレジットとして配布し、利用実績を確認する。",
    ),
    customers: b("Large enterprises, financial institutions, telcos, retailers", "大手企業・金融機関・通信会社・小売企業"),
  },
  {
    id: "ngo_foundation",
    name: b("NGO & Foundation", "NGO・財団向け支援管理"),
    description: b(
      "Manage donations and grants, and distribute them to beneficiaries as credits.",
      "寄付金・助成金を支援クレジットとして受益者に配布・管理する。",
    ),
    customers: b("NGOs, NPOs, charities, foundations", "NGO・NPO・慈善団体・財団"),
  },
  {
    id: "government",
    name: b("Government", "政府・自治体向け社会支援"),
    description: b(
      "Distribute public assistance budgets with eligibility, amount and expiry controls.",
      "社会支援予算を、対象者・用途・金額・期限を設定して配布する。",
    ),
    customers: b("Federal and state government, local authorities", "連邦政府・州政府・地方自治体"),
  },
  {
    id: "individual_giving",
    name: b("Individual Giving", "個人寄付・社会支援"),
    description: b(
      "Turn individual donations into real purchases by beneficiaries, through giving partners.",
      "個人寄付を、寄付連携先を通じて受益者の実際の購買につなげる。",
    ),
    customers: b("Giving platforms, NGOs, foundations, bank giving channels", "寄付プラットフォーム・NGO・財団・銀行の寄付窓口"),
  },
  {
    id: "loyalty_points",
    name: b("Loyalty Points Donation", "ポイント寄付・ポイント交換型社会支援"),
    description: b(
      "Let loyalty members voluntarily convert their points into social-impact funds.",
      "会員が保有するポイントを、任意で社会支援原資に交換・寄付できる。",
    ),
    customers: b("Banks, card issuers, telcos, airlines, retail loyalty programs", "銀行・カード会社・通信会社・航空会社・小売ポイント"),
  },
  {
    id: "merchant_sponsored",
    name: b("Merchant Sponsored Giving", "小売・FMCG・加盟店協賛型社会支援"),
    description: b(
      "Use retailer and FMCG sponsorship budgets for category-based assistance campaigns.",
      "小売・FMCG企業の協賛予算で、対象カテゴリーの支援キャンペーンを行う。",
    ),
    customers: b("Retailers, supermarkets, FMCG companies, pharmacy groups", "小売・スーパー・FMCG・薬局グループ"),
  },
  {
    id: "disaster_relief",
    name: b("Emergency & Disaster Relief", "緊急・災害支援"),
    description: b(
      "Rapidly distribute funds from several partners to people affected by a disaster.",
      "複数の組織から提供された支援原資を、被災者へ迅速に配布する。",
    ),
    customers: b("Government, corporations, NGOs, relief organizations", "政府・企業・NGO・緊急支援団体"),
  },
];

const u = (id: number, modelId: BusinessModelId, en: string, ja: string): UseCase => ({ id, modelId, name: b(en, ja) });

export const USE_CASES: readonly UseCase[] = [
  // Model 01: Corporate CSR（1〜9）
  u(1, "corporate_csr", "Food Assistance", "食料購入支援"),
  u(2, "corporate_csr", "School Supplies", "学用品支援"),
  u(3, "corporate_csr", "Healthcare Assistance", "医療支援"),
  u(4, "corporate_csr", "Community Living Support", "地域生活支援"),
  u(5, "corporate_csr", "Elderly Assistance", "高齢者支援"),
  u(6, "corporate_csr", "Disability Support", "障がい者支援"),
  u(7, "corporate_csr", "Seasonal & Festive Assistance", "祭事・季節支援"),
  u(8, "corporate_csr", "Employee Matching Donations", "従業員マッチング寄付"),
  u(9, "corporate_csr", "ESG Campaign", "ESGキャンペーン"),
  // Model 02: NGO & Foundation（10〜19）
  u(10, "ngo_foundation", "Monthly Food Assistance", "毎月の食料支援"),
  u(11, "ngo_foundation", "Low-income Household Support", "貧困世帯支援"),
  u(12, "ngo_foundation", "Orphan & Child Support", "孤児・児童支援"),
  u(13, "ngo_foundation", "Refugee & Displaced Person Support", "難民・避難民支援"),
  u(14, "ngo_foundation", "Single-parent Household Support", "ひとり親支援"),
  u(15, "ngo_foundation", "Housing Vulnerability Support", "住居困窮者支援"),
  u(16, "ngo_foundation", "Medical Assistance", "医療支援"),
  u(17, "ngo_foundation", "Scholarships & Education", "奨学金・教育支援"),
  u(18, "ngo_foundation", "Sadaqah Distribution", "Sadaqah配布"),
  u(19, "ngo_foundation", "Restricted Grants", "用途指定型助成金"),
  // Model 03: Government（20〜29）
  u(20, "government", "Food & Basic Necessities", "食料・生活必需品支援"),
  u(21, "government", "Education Subsidy", "教育補助"),
  u(22, "government", "Maternal & Child Support", "母子支援"),
  u(23, "government", "Senior Citizen Support", "高齢者支援"),
  u(24, "government", "Disability Assistance", "障がい者支援"),
  u(25, "government", "Transportation Subsidy", "交通費支援"),
  u(26, "government", "Youth & Employment Support", "若年・就労支援"),
  u(27, "government", "Regional Assistance", "地域限定支援"),
  u(28, "government", "Public Housing Resident Support", "公営住宅居住者支援"),
  u(29, "government", "Local Merchant Development", "地域店舗活性化"),
  // Model 04: Individual Giving（30〜40）
  u(30, "individual_giving", "One-time Donation", "単発寄付"),
  u(31, "individual_giving", "Recurring Donation", "毎月の継続寄付"),
  u(32, "individual_giving", "Sadaqah", "Sadaqah"),
  u(33, "individual_giving", "Ramadan Giving", "ラマダン寄付"),
  u(34, "individual_giving", "Family Assistance", "家族支援"),
  u(35, "individual_giving", "Student Assistance", "学生支援"),
  u(36, "individual_giving", "Meal Assistance", "食事支援"),
  u(37, "individual_giving", "Birthday Giving", "誕生日寄付"),
  u(38, "individual_giving", "Memorial Giving", "記念・追悼寄付"),
  u(39, "individual_giving", "Giving as a Gift", "ギフトとしての寄付"),
  u(40, "individual_giving", "Crowdfunding Distribution", "クラウドファンディング原資の配布"),
  // Model 05: Loyalty Points Donation（41〜49）
  u(41, "loyalty_points", "Bank Points Donation", "銀行ポイント寄付"),
  u(42, "loyalty_points", "Credit Card Points Donation", "カードポイント寄付"),
  u(43, "loyalty_points", "Telco Points Donation", "通信会社ポイント寄付"),
  u(44, "loyalty_points", "Airline Miles Donation", "航空マイル寄付"),
  u(45, "loyalty_points", "Retail Points Donation", "小売ポイント寄付"),
  u(46, "loyalty_points", "Voluntary Donation Before Expiry", "失効前ポイントの任意寄付"),
  u(47, "loyalty_points", "Cashback Donation", "キャッシュバック寄付"),
  u(48, "loyalty_points", "Employee Reward Donation", "従業員Reward寄付"),
  u(49, "loyalty_points", "Loyalty Matching Donation", "マッチング寄付"),
  // Model 06: Merchant Sponsored Giving（50〜58）
  u(50, "merchant_sponsored", "Sponsored Meals", "食事協賛"),
  u(51, "merchant_sponsored", "Grocery Subsidy", "食料品購入補助"),
  u(52, "merchant_sponsored", "Nutrition Support", "栄養支援"),
  u(53, "merchant_sponsored", "Baby Care Support", "育児用品支援"),
  u(54, "merchant_sponsored", "Hygiene Support", "衛生用品支援"),
  u(55, "merchant_sponsored", "School Supply Campaign", "学用品支援"),
  u(56, "merchant_sponsored", "Purchase-linked Giving", "購買連動型寄付"),
  u(57, "merchant_sponsored", "Matching Contribution", "マッチング支援"),
  u(58, "merchant_sponsored", "Community Merchant Program", "地域加盟店支援"),
  // Model 07: Emergency & Disaster Relief（59〜65）
  u(59, "disaster_relief", "Flood Relief", "洪水被災者支援"),
  u(60, "disaster_relief", "Emergency Food Assistance", "緊急食料支援"),
  u(61, "disaster_relief", "Temporary Accommodation", "一時住居支援"),
  u(62, "disaster_relief", "Clothing Assistance", "衣料品支援"),
  u(63, "disaster_relief", "Emergency Medical Assistance", "緊急医療支援"),
  u(64, "disaster_relief", "Livelihood Recovery", "生活再建支援"),
  u(65, "disaster_relief", "Community Emergency Fund", "地域緊急支援基金"),
];

export function useCasesOf(modelId: BusinessModelId): UseCase[] {
  return USE_CASES.filter((x) => x.modelId === modelId);
}

// 検索は英日どちらの名称・番号にも一致する。
export function searchUseCases(modelId: BusinessModelId | null, query: string): UseCase[] {
  const q = query.trim().toLowerCase();
  return USE_CASES.filter(
    (x) =>
      (modelId === null || x.modelId === modelId) &&
      (q === "" || x.name.en.toLowerCase().includes(q) || x.name.ja.includes(query.trim()) || String(x.id) === q),
  );
}
