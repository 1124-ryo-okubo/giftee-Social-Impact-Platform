// White-label Brand Studio（変更要求 v1.1 §29）。ブランドは見た目だけに影響し、資金・取引・MCC・期限には影響しない。
// DuitNow QR の公式表示は、どのブランド設定でも固定で残す（変更不可）。
import { Repository } from "../repository/repository.ts";
import type { OrgRecord } from "../repository/repository.ts";

export interface BrandProfile extends OrgRecord {
  programId: string | null; // null = Organization Default、値あり = Program Override
  displayName: string;
  logoText: string; // ロゴ画像がない場合に表示する頭文字
  logoDataUrl: string | null;
  accentColor: string; // #RRGGBB
  welcomeMessage: string;
  beneficiaryMessage: string;
  reportFooter: string;
  confidentialityNotice: string;
  sponsorName: string;
}

export const BRANDS = "brands";
export const DUITNOW_BRAND = { name: "DuitNow QR", color: "#E2007A", locked: true } as const;

export const DEFAULT_ACCENT = "#397D71";
export const MAX_LOGO_BYTES = 200_000;

export function isHexColor(v: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(v);
}

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

// 白文字を載せたときのコントラスト比。WCAG AA の 4.5 未満なら警告する。
export function contrastWithWhite(hex: string): number {
  if (!isHexColor(hex)) return 0;
  return 1.05 / (luminance(hex) + 0.05);
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.length === 0 ? "?" : words.slice(0, 2).map((w) => w[0]).join("")).toUpperCase();
}

export function defaultBrand(organizationId: string, orgName: string): BrandProfile {
  return {
    id: `brand-${organizationId}`, organizationId, programId: null, displayName: orgName, logoText: initials(orgName),
    logoDataUrl: null, accentColor: DEFAULT_ACCENT,
    welcomeMessage: `Welcome. ${orgName} has sent you assistance.`,
    beneficiaryMessage: `You have received assistance from ${orgName}.`,
    reportFooter: orgName,
    confidentialityNotice: "Confidential. Demo data only. For internal use.",
    sponsorName: "",
  };
}

export function validateBrand(b: BrandProfile): string[] {
  const errors: string[] = [];
  if (b.displayName.trim() === "") errors.push("displayName");
  if (!isHexColor(b.accentColor)) errors.push("accentColor");
  if (b.logoDataUrl && b.logoDataUrl.length > MAX_LOGO_BYTES * 1.4) errors.push("logoSize");
  return errors;
}

// Program Override > Organization Default > 生成した既定値。
export function resolveBrand(repo: Repository, orgName: string, programId: string | null): BrandProfile {
  const all = repo.list<BrandProfile>(BRANDS);
  const override = programId ? all.find((x) => x.programId === programId) : undefined;
  const orgDefault = all.find((x) => x.programId === null);
  return override ?? orgDefault ?? defaultBrand(repo.organizationId, orgName);
}

export function saveBrand(repo: Repository, brand: BrandProfile): BrandProfile {
  const errors = validateBrand(brand);
  if (errors.length > 0) throw new RangeError(`Invalid brand: ${errors.join(",")}`);
  return repo.put<BrandProfile>(BRANDS, brand);
}
