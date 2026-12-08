"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/index.ts";
import type { Locale } from "../../i18n/index.ts";

export const LOCALE_KEY = "gsip.locale";
export const FAVORITES_KEY = "gsip.favorites";
export const RECENT_KEY = "gsip.recent";
export const VIEW_KEY = "gsip.view";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 保存できなくても画面は動かす
  }
}

export function readNumberList(key: string): number[] {
  const raw = read(key);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is number => typeof x === "number") : [];
  } catch {
    return [];
  }
}

export function writeNumberList(key: string, list: number[]): void {
  write(key, JSON.stringify(list));
}

// ユースケースを開いたときに「最近見た」へ追加する（新しい順・最大6件）。
export function recordRecent(id: number): void {
  const next = [id, ...readNumberList(RECENT_KEY).filter((x) => x !== id)].slice(0, 6);
  writeNumberList(RECENT_KEY, next);
}

export function clearPortalState(): void {
  write(FAVORITES_KEY, "[]");
  write(RECENT_KEY, "[]");
}

export function useLocale(): [Locale, (next: Locale) => void] {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const saved = read(LOCALE_KEY);
    if (isLocale(saved)) setLocaleState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    write(LOCALE_KEY, next);
  }, []);

  return [locale, setLocale];
}

export function readView(): "grid" | "list" {
  return read(VIEW_KEY) === "list" ? "list" : "grid";
}

export function writeView(view: "grid" | "list"): void {
  write(VIEW_KEY, view);
}
