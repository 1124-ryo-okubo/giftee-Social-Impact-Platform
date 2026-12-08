// Use Case Registry（変更要求 v1.1 §3）。65ユースケースを1つのデータ駆動の定義で管理する。
// 実績数値・取引は持たない。分類・既定組織・既定ロールなど「設定」だけを持つ。
import { BUSINESS_MODELS, USE_CASES } from "./catalog.ts";
import type { Bilingual, BusinessModelId, UseCase } from "./catalog.ts";

const b = (en: string, ja: string): Bilingual => ({ en, ja });

export type AssistanceCategoryId =
  | "food" | "education" | "healthcare" | "living" | "seasonal" | "mobility"
  | "housing" | "childcare" | "hygiene" | "community" | "giving" | "emergency";

export type BeneficiaryGroupId =
  | "low_income" | "students" | "elderly" | "disabled" | "families"
  | "refugees" | "youth" | "residents" | "disaster_affected";

export type OrganizationTypeId =
  | "corporation" | "ngo" | "foundation" | "government"
  | "giving_platform" | "loyalty_operator" | "retail_sponsor" | "relief_network";

export const ASSISTANCE_CATEGORIES: Record<AssistanceCategoryId, Bilingual> = {
  food: b("Food & groceries", "食料"),
  education: b("Education", "教育・学用品"),
  healthcare: b("Healthcare", "医療"),
  living: b("Living support", "生活支援"),
  seasonal: b("Seasonal & festive", "祭事・季節"),
  mobility: b("Fuel & transport", "燃料・交通"),
  housing: b("Housing", "住居"),
  childcare: b("Childcare & nutrition", "育児・栄養"),
  hygiene: b("Hygiene", "衛生用品"),
  community: b("Community & local merchants", "地域・店舗振興"),
  giving: b("Giving & points", "寄付・ポイント"),
  emergency: b("Emergency relief", "緊急支援"),
};

export const BENEFICIARY_GROUPS: Record<BeneficiaryGroupId, Bilingual> = {
  low_income: b("Low-income households", "低所得世帯"),
  students: b("Students & children", "学生・児童"),
  elderly: b("Senior citizens", "高齢者"),
  disabled: b("People with disabilities", "障がい者"),
  families: b("Families with young children", "子育て・ひとり親世帯"),
  refugees: b("Refugees & displaced people", "難民・避難民"),
  youth: b("Youth & job seekers", "若年・求職者"),
  residents: b("Local residents", "地域住民"),
  disaster_affected: b("Disaster-affected people", "被災者"),
};

export const ORGANIZATION_TYPES: Record<OrganizationTypeId, Bilingual> = {
  corporation: b("Corporation", "企業"),
  ngo: b("NGO", "NGO"),
  foundation: b("Foundation", "財団"),
  government: b("Government", "政府・自治体"),
  giving_platform: b("Giving platform", "寄付プラットフォーム"),
  loyalty_operator: b("Loyalty program operator", "ポイント事業者"),
  retail_sponsor: b("Retailer / brand sponsor", "小売・ブランド協賛"),
  relief_network: b("Emergency relief network", "緊急支援ネットワーク"),
};

// 各ユースケースの (支援カテゴリ, 主な受益者グループ)。変更要求 v1.1 §3 の一覧に対応。
const CLASSIFICATION: Record<number, readonly [AssistanceCategoryId, BeneficiaryGroupId]> = {
  1: ["food", "low_income"], 2: ["education", "students"], 3: ["healthcare", "low_income"],
  4: ["living", "residents"], 5: ["living", "elderly"], 6: ["living", "disabled"],
  7: ["seasonal", "low_income"], 8: ["giving", "low_income"], 9: ["community", "residents"],
  10: ["food", "low_income"], 11: ["living", "low_income"], 12: ["education", "students"],
  13: ["living", "refugees"], 14: ["living", "families"], 15: ["housing", "low_income"],
  16: ["healthcare", "low_income"], 17: ["education", "students"], 18: ["living", "low_income"],
  19: ["living", "low_income"],
  20: ["food", "low_income"], 21: ["education", "students"], 22: ["childcare", "families"],
  23: ["living", "elderly"], 24: ["living", "disabled"], 25: ["mobility", "low_income"],
  26: ["living", "youth"], 27: ["community", "residents"], 28: ["housing", "residents"],
  29: ["community", "residents"],
  30: ["giving", "low_income"], 31: ["giving", "low_income"], 32: ["giving", "low_income"],
  33: ["seasonal", "low_income"], 34: ["living", "families"], 35: ["education", "students"],
  36: ["food", "low_income"], 37: ["giving", "low_income"], 38: ["giving", "low_income"],
  39: ["giving", "low_income"], 40: ["giving", "low_income"],
  41: ["giving", "low_income"], 42: ["giving", "low_income"], 43: ["giving", "low_income"],
  44: ["giving", "low_income"], 45: ["giving", "low_income"], 46: ["giving", "low_income"],
  47: ["giving", "low_income"], 48: ["giving", "low_income"], 49: ["giving", "low_income"],
  50: ["food", "low_income"], 51: ["food", "low_income"], 52: ["childcare", "families"],
  53: ["childcare", "families"], 54: ["hygiene", "low_income"], 55: ["education", "students"],
  56: ["giving", "low_income"], 57: ["giving", "low_income"], 58: ["community", "residents"],
  59: ["emergency", "disaster_affected"], 60: ["food", "disaster_affected"],
  61: ["housing", "disaster_affected"], 62: ["living", "disaster_affected"],
  63: ["healthcare", "disaster_affected"], 64: ["living", "disaster_affected"],
  65: ["emergency", "disaster_affected"],
};

interface ModelDefaults {
  orgName: Bilingual;
  orgSlug: string;
  orgType: OrganizationTypeId;
  roleName: Bilingual; // 既定のデモ管理者ロール
  blurb: Bilingual; // カードの説明に添える1文
}

const MODEL_DEFAULTS: Record<BusinessModelId, ModelDefaults> = {
  corporate_csr: {
    orgName: b("Community Care Corporation", "Community Care Corporation"), orgSlug: "community-care-corporation",
    orgType: "corporation", roleName: b("CSR Manager", "CSRマネージャー"),
    blurb: b("Funded from the company's CSR budget.", "企業のCSR予算を原資とします。"),
  },
  ngo_foundation: {
    orgName: b("Hope Community NGO", "Hope Community NGO"), orgSlug: "hope-community-ngo",
    orgType: "ngo", roleName: b("NGO Administrator", "NGO管理者"),
    blurb: b("Funded from donations and grants.", "寄付金・助成金を原資とします。"),
  },
  government: {
    orgName: b("Selangor State Demo", "Selangor State Demo"), orgSlug: "selangor-state-demo",
    orgType: "government", roleName: b("Public Program Officer", "公共プログラム担当官"),
    blurb: b("Funded from a public assistance budget.", "社会支援予算を原資とします。"),
  },
  individual_giving: {
    orgName: b("Community Giving Partner", "Community Giving Partner"), orgSlug: "community-giving-partner",
    orgType: "giving_platform", roleName: b("Campaign Manager", "キャンペーンマネージャー"),
    blurb: b("Funded by individual donors.", "個人寄付者を原資とします。"),
  },
  loyalty_points: {
    orgName: b("Bank for Good Demo", "Bank for Good Demo"), orgSlug: "bank-for-good-demo",
    orgType: "loyalty_operator", roleName: b("Loyalty Program Manager", "ロイヤルティ担当マネージャー"),
    blurb: b("Funded by members' donated points.", "会員が寄付したポイントを原資とします。"),
  },
  merchant_sponsored: {
    orgName: b("Community Retail Sponsor", "Community Retail Sponsor"), orgSlug: "community-retail-sponsor",
    orgType: "retail_sponsor", roleName: b("Campaign Manager", "キャンペーンマネージャー"),
    blurb: b("Funded by a sponsoring brand or merchant.", "協賛する企業・店舗を原資とします。"),
  },
  disaster_relief: {
    orgName: b("Emergency Relief Network", "Emergency Relief Network"), orgSlug: "emergency-relief-network",
    orgType: "relief_network", roleName: b("Emergency Relief Coordinator", "緊急支援コーディネーター"),
    blurb: b("Funded by several partners for rapid relief.", "複数の提供元の原資で迅速に支援します。"),
  },
};

// NGO & Foundation のうち、財団が主体となるユースケース（変更要求 §8 の2組織）。
const FOUNDATION_USE_CASES: ReadonlySet<number> = new Set([17, 19]);
const FOUNDATION_ORG = { name: b("Community Care Foundation", "Community Care Foundation"), slug: "community-care-foundation" };

export interface UseCaseDefinition {
  useCaseId: string; // "UC01"
  id: number;
  businessModelId: BusinessModelId;
  nameEN: string;
  nameJP: string;
  descriptionEN: string;
  descriptionJP: string;
  organizationType: OrganizationTypeId;
  assistanceCategory: AssistanceCategoryId;
  beneficiaryGroup: BeneficiaryGroupId;
  defaultOrganizationId: string;
  defaultOrganizationName: Bilingual;
  defaultProgramId: string;
  defaultRole: Bilingual;
}

export function useCaseCode(id: number): string {
  return `UC${String(id).padStart(2, "0")}`;
}

function build(uc: UseCase): UseCaseDefinition {
  const cls = CLASSIFICATION[uc.id];
  if (!cls) throw new Error(`No classification for use case ${uc.id}`);
  const [category, group] = cls;
  const defaults = MODEL_DEFAULTS[uc.modelId];
  const foundation = FOUNDATION_USE_CASES.has(uc.id);
  const orgName = foundation ? FOUNDATION_ORG.name : defaults.orgName;
  const orgSlug = foundation ? FOUNDATION_ORG.slug : defaults.orgSlug;
  const cat = ASSISTANCE_CATEGORIES[category];
  const grp = BENEFICIARY_GROUPS[group];
  return {
    useCaseId: useCaseCode(uc.id),
    id: uc.id,
    businessModelId: uc.modelId,
    nameEN: uc.name.en,
    nameJP: uc.name.ja,
    descriptionEN: `${cat.en} assistance for ${grp.en.toLowerCase()}. ${defaults.blurb.en}`,
    descriptionJP: `${grp.ja}向けの${cat.ja}。${defaults.blurb.ja}`,
    organizationType: foundation ? "foundation" : defaults.orgType,
    assistanceCategory: category,
    beneficiaryGroup: group,
    defaultOrganizationId: `org-${orgSlug}`,
    defaultOrganizationName: orgName,
    defaultProgramId: `prog-${useCaseCode(uc.id).toLowerCase()}`,
    defaultRole: defaults.roleName,
  };
}

export const USE_CASE_REGISTRY: readonly UseCaseDefinition[] = USE_CASES.map(build);

export function getUseCaseDefinition(id: number): UseCaseDefinition | undefined {
  return USE_CASE_REGISTRY.find((x) => x.id === id);
}

// /workspace/{organizationId}/programs/{programId}/overview の経路を組み立てる。
export function workspacePath(def: UseCaseDefinition): string {
  return `/workspace/${def.defaultOrganizationId}/programs/${def.defaultProgramId}/overview`;
}

// 経路の programId からユースケースを引く。組織IDがそのユースケースの組織と一致しない場合は undefined（組織分離）。
export function resolveWorkspace(organizationId: string, programId: string): UseCaseDefinition | undefined {
  const def = USE_CASE_REGISTRY.find((x) => x.defaultProgramId === programId);
  return def && def.defaultOrganizationId === organizationId ? def : undefined;
}

export function businessModelName(id: BusinessModelId): Bilingual {
  return BUSINESS_MODELS.find((x) => x.id === id)?.name ?? b(id, id);
}

export interface PortalFilters {
  query: string;
  modelId: BusinessModelId | null;
  organizationType: OrganizationTypeId | null;
  category: AssistanceCategoryId | null;
  beneficiaryGroup: BeneficiaryGroupId | null;
}

export const EMPTY_FILTERS: PortalFilters = {
  query: "", modelId: null, organizationType: null, category: null, beneficiaryGroup: null,
};

export function filterUseCases(filters: PortalFilters): UseCaseDefinition[] {
  const q = filters.query.trim().toLowerCase();
  return USE_CASE_REGISTRY.filter((x) => {
    if (filters.modelId && x.businessModelId !== filters.modelId) return false;
    if (filters.organizationType && x.organizationType !== filters.organizationType) return false;
    if (filters.category && x.assistanceCategory !== filters.category) return false;
    if (filters.beneficiaryGroup && x.beneficiaryGroup !== filters.beneficiaryGroup) return false;
    if (q === "") return true;
    return (
      x.nameEN.toLowerCase().includes(q) ||
      x.nameJP.includes(filters.query.trim()) ||
      x.descriptionEN.toLowerCase().includes(q) ||
      x.descriptionJP.includes(filters.query.trim()) ||
      x.useCaseId.toLowerCase() === q ||
      String(x.id) === q
    );
  });
}

export function hasActiveFilters(f: PortalFilters): boolean {
  return f.query.trim() !== "" || f.modelId !== null || f.organizationType !== null || f.category !== null || f.beneficiaryGroup !== null;
}
