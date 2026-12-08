// 翻訳辞書は i18n/*.json に集約する（PRD §5）。ja が en とキー構成を一致させないと型エラーになる。
import en from "./en.json";
import ja from "./ja.json";

export type Locale = "en" | "ja";
export type Messages = typeof en;

export const LOCALES: readonly Locale[] = ["en", "ja"];
export const DEFAULT_LOCALE: Locale = "en";
export const messages: Record<Locale, Messages> = { en, ja };

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ja";
}

// "{n}" のような差し込みを置換する。
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));
}
