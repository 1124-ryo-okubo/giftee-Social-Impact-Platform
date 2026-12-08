"use client";

import { LOCALES } from "../../i18n/index.ts";
import type { Locale } from "../../i18n/index.ts";

const LABEL: Record<Locale, string> = { en: "English", ja: "日本語" };

export function LanguageSwitch({ locale, onChange, label }: { locale: Locale; onChange: (l: Locale) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex overflow-hidden rounded-xl border border-line">
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={locale === l}
          onClick={() => onChange(l)}
          className={`px-4 py-2 text-sm font-medium ${locale === l ? "bg-primary text-white" : "bg-white text-ink"}`}
        >
          {LABEL[l]}
        </button>
      ))}
    </div>
  );
}
