// MCC 制御（PRD §17）。Assistance Category（支援目的）とは別のデータ。
// MCC 番号はデモ用の代表例。PayNet / National QR の対応確認済みデータではない。
export type CategoryGroup =
  | "groceries"
  | "food_dining"
  | "healthcare_pharmacy"
  | "fuel"
  | "education_books"
  | "transportation"
  | "daily_essentials"
  | "clothing"
  | "accommodation"
  | "utilities"
  | "general_retail"
  | "other";

export interface MccEntry {
  code: string;
  nameEn: string;
  nameJp: string;
  group: CategoryGroup;
  status: "active" | "inactive";
  dataSource: "demo-representative";
  lastUpdated: string;
  notes: string;
}

const NOTE = "Demo representative code. Not confirmed against the PayNet / National QR MCC master.";
const e = (code: string, nameEn: string, nameJp: string, group: CategoryGroup): MccEntry => ({
  code, nameEn, nameJp, group, status: "active", dataSource: "demo-representative", lastUpdated: "2026-12-08", notes: NOTE,
});

export const MCC_MASTER: readonly MccEntry[] = [
  e("5411", "Grocery Stores / Supermarkets", "食料品店・スーパーマーケット", "groceries"),
  e("5812", "Restaurants", "レストラン", "food_dining"),
  e("5814", "Fast Food Restaurants", "ファストフード", "food_dining"),
  e("5912", "Drug Stores / Pharmacies", "薬局・ドラッグストア", "healthcare_pharmacy"),
  e("8011", "Doctors", "診療所・医師", "healthcare_pharmacy"),
  e("8062", "Hospitals", "病院", "healthcare_pharmacy"),
  e("5541", "Service Stations", "ガソリンスタンド", "fuel"),
  e("5542", "Automated Fuel Dispensers", "自動給油機", "fuel"),
  e("5942", "Book Stores", "書店", "education_books"),
  e("8211", "Schools", "学校", "education_books"),
  e("8220", "Colleges / Universities", "大学・専門学校", "education_books"),
  e("4111", "Local Transportation", "近距離交通", "transportation"),
  e("4121", "Taxicabs", "タクシー", "transportation"),
  e("4900", "Utilities", "公共料金", "utilities"),
  e("5331", "Variety Stores", "雑貨店", "daily_essentials"),
  e("5651", "Family Clothing Stores", "衣料品店", "clothing"),
  e("7011", "Lodging", "宿泊施設", "accommodation"),
  e("5311", "Department Stores", "百貨店", "general_retail"),
  e("5732", "Electronics Stores", "家電量販店", "general_retail"),
];

const BY_CODE = new Map(MCC_MASTER.filter((m) => m.status === "active").map((m) => [m.code, m]));

export function groupOfMcc(code: string | null | undefined): CategoryGroup | null {
  if (!code) return null;
  return BY_CODE.get(code)?.group ?? null;
}

// "ANY" は用途制限なし（General Assistance Credit 等で上位ポリシーも制限しない場合）。
export type AllowedGroups = readonly CategoryGroup[] | "ANY";

export type MccDecision =
  | { ok: true; group: CategoryGroup | null }
  | { ok: false; code: "MCC_UNKNOWN" | "MCC_RESTRICTED"; group: CategoryGroup | null };

// MCC が取得できない・不明な場合、用途制限付きクレジットは安全側で拒否する（PRD §17）。
export function evaluateMcc(mcc: string | null | undefined, allowed: AllowedGroups): MccDecision {
  const group = groupOfMcc(mcc);
  if (allowed === "ANY") return { ok: true, group };
  if (group === null) return { ok: false, code: "MCC_UNKNOWN", group: null };
  return allowed.includes(group) ? { ok: true, group } : { ok: false, code: "MCC_RESTRICTED", group };
}

// Platform → Organization → Program → Credit。下位は上位の禁止を解除できないので共通部分を取る。
// null / undefined / "ANY" はそのレベルで追加制限なし。
export function effectiveAllowedGroups(levels: ReadonlyArray<AllowedGroups | null | undefined>): AllowedGroups {
  let result: AllowedGroups = "ANY";
  for (const level of levels) {
    if (level === null || level === undefined || level === "ANY") continue;
    result = result === "ANY" ? [...level] : result.filter((g) => level.includes(g));
  }
  return result;
}
