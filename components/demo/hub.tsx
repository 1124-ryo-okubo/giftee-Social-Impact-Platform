"use client";

import { useEffect, useMemo, useState } from "react";
import { BUSINESS_MODELS, searchUseCases } from "../../modules/catalog/catalog.ts";
import type { BusinessModelId } from "../../modules/catalog/catalog.ts";
import { DEFAULT_LOCALE, fill, isLocale, LOCALES, messages } from "../../i18n/index.ts";
import type { Locale } from "../../i18n/index.ts";
import { PaymentSimulator } from "./payment-simulator.tsx";

const STORAGE_KEY = "gsip.locale";
const LOCALE_LABEL: Record<Locale, string> = { en: "English", ja: "日本語" };

export function Hub() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);
  const [modelId, setModelId] = useState<BusinessModelId | null>(null);
  const [query, setQuery] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [notice, setNotice] = useState("");
  const m = messages[locale];

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isLocale(saved)) setLocale(saved);
    } catch {
      // localStorage が使えない環境では既定言語のまま
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function changeLocale(next: Locale) {
    setLocale(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 保存できなくても表示は切り替える
    }
  }

  function resetDemo() {
    setModelId(null);
    setQuery("");
    setResetKey((k) => k + 1);
    setNotice(m.app.resetDone);
  }

  const results = useMemo(() => searchUseCases(modelId, query), [modelId, query]);
  const modelName = (id: BusinessModelId) => BUSINESS_MODELS.find((x) => x.id === id)?.name[locale] ?? id;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{m.app.title}</h1>
          <p className="mt-1 text-muted">{m.app.tagline}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-sand px-3 py-1 text-sm font-semibold">{m.app.demoMode}</span>
          <div role="group" aria-label={m.app.language} className="flex overflow-hidden rounded-xl border border-line">
            {LOCALES.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={locale === l}
                onClick={() => changeLocale(l)}
                className={`px-4 py-2 text-sm font-medium ${locale === l ? "bg-primary text-white" : "bg-white text-ink"}`}
              >
                {LOCALE_LABEL[l]}
              </button>
            ))}
          </div>
          <button type="button" onClick={resetDemo} className="rounded-xl border border-line bg-white px-4 py-2 text-sm">
            {m.app.reset}
          </button>
        </div>
      </header>

      <p className="mt-4 rounded-xl bg-primary-tint px-4 py-3 text-sm">{m.app.demoData}</p>
      <p className="mt-2 rounded-xl border border-line bg-white px-4 py-3 text-sm text-muted">{m.app.previewNote}</p>
      <p className="mt-2 min-h-5 text-sm text-primary-dark" role="status" aria-live="polite">{notice}</p>

      <section aria-labelledby="step1" className="mt-8">
        <h2 id="step1" className="text-xl font-semibold">{m.hub.step1Title}</h2>
        <p className="mt-1 text-sm text-muted">{m.hub.step1Desc}</p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BUSINESS_MODELS.map((model) => {
            const selected = modelId === model.id;
            const count = searchUseCases(model.id, "").length;
            return (
              <li key={model.id}>
                <div
                  data-testid={`model-${model.id}`}
                  className={`flex h-full flex-col rounded-2xl border p-5 ${selected ? "border-primary bg-primary-tint" : "border-line bg-white"}`}
                >
                  <h3 className="text-lg font-semibold">{model.name[locale]}</h3>
                  <p className="mt-2 text-sm">{model.description[locale]}</p>
                  <p className="mt-3 text-xs text-muted">
                    {m.hub.customers}: {model.customers[locale]}
                  </p>
                  <p className="mt-3 text-sm font-medium">{fill(m.hub.useCaseCount, { n: count })}</p>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setModelId(selected ? null : model.id)}
                    className={`mt-4 rounded-xl px-4 py-2 text-sm font-semibold ${selected ? "bg-primary-dark text-white" : "bg-primary text-white"}`}
                  >
                    {selected ? m.hub.selected : m.hub.viewDemo}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="step2" className="mt-10">
        <h2 id="step2" className="text-xl font-semibold">{m.hub.step2Title}</h2>
        <p className="mt-1 text-sm text-muted">{m.hub.step2Desc}</p>
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <div className="min-w-64 flex-1">
            <label htmlFor="usecase-search" className="block text-sm font-semibold">{m.hub.searchLabel}</label>
            <input
              id="usecase-search"
              type="search"
              value={query}
              placeholder={m.hub.searchPlaceholder}
              onChange={(e) => setQuery(e.target.value)}
              className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-3 text-base"
            />
          </div>
          <div>
            <label htmlFor="usecase-model" className="block text-sm font-semibold">{m.hub.step1Title}</label>
            <select
              id="usecase-model"
              value={modelId ?? ""}
              onChange={(e) => setModelId(e.target.value === "" ? null : (e.target.value as BusinessModelId))}
              className="mt-2 rounded-xl border border-line bg-white px-3 py-3 text-base"
            >
              <option value="">{m.hub.allModels}</option>
              {BUSINESS_MODELS.map((x) => (
                <option key={x.id} value={x.id}>{x.name[locale]}</option>
              ))}
            </select>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted" data-testid="result-count">{fill(m.hub.resultCount, { n: results.length })}</p>
        {results.length === 0 ? (
          <p className="mt-4 rounded-xl border border-line bg-white p-4 text-sm">{m.hub.noResults}</p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2" data-testid="usecase-list">
            {results.map((u) => (
              <li key={u.id} className="flex items-baseline gap-3 rounded-xl border border-line bg-white px-4 py-3">
                <span className="w-8 text-sm tabular-nums text-muted">{u.id}</span>
                <span className="flex-1 font-medium">{u.name[locale]}</span>
                <span className="text-xs text-muted">{modelName(u.modelId)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="flow" className="mt-10">
        <h2 id="flow" className="text-xl font-semibold">{m.hub.flowTitle}</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {m.hub.flowSteps.map((step, i) => (
            <li key={step} className="rounded-xl border border-line bg-white p-4 text-sm">
              <span className="block text-xs text-muted">{i + 1}</span>
              <span className="font-medium">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-10">
        <PaymentSimulator key={resetKey} m={m} />
      </div>
    </div>
  );
}
