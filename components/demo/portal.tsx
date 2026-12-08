"use client";

import { useEffect, useMemo, useState } from "react";
import { BUSINESS_MODELS } from "../../modules/catalog/catalog.ts";
import type { BusinessModelId } from "../../modules/catalog/catalog.ts";
import {
  ASSISTANCE_CATEGORIES, BENEFICIARY_GROUPS, EMPTY_FILTERS, ORGANIZATION_TYPES,
  filterUseCases, getUseCaseDefinition, hasActiveFilters, workspacePath,
} from "../../modules/catalog/registry.ts";
import type {
  AssistanceCategoryId, BeneficiaryGroupId, OrganizationTypeId, PortalFilters, UseCaseDefinition,
} from "../../modules/catalog/registry.ts";
import { fill, messages } from "../../i18n/index.ts";
import type { Locale } from "../../i18n/index.ts";
import { LanguageSwitch } from "./language-switch.tsx";
import {
  FAVORITES_KEY, RECENT_KEY, clearPortalState, readNumberList, readView, recordRecent, useLocale,
  writeNumberList, writeView,
} from "./use-local-state.ts";

// カテゴリーごとの淡い色（変更要求 §32 のパレット）。色だけに意味を持たせず、事業モデル名も併記する。
const MODEL_TINT: Record<BusinessModelId, string> = {
  corporate_csr: "bg-[#E7F2EC]",
  ngo_foundation: "bg-[#E9DCC5]/60",
  government: "bg-[#B8CDDE]/50",
  individual_giving: "bg-[#D8D0E8]/60",
  loyalty_points: "bg-[#A8C4AE]/40",
  merchant_sponsored: "bg-[#F3E7D3]",
  disaster_relief: "bg-[#E3E9E4]",
};

type View = "grid" | "list";

function SelectFilter<T extends string>({
  id, label, allLabel, value, options, onChange,
}: {
  id: string; label: string; allLabel: string; value: T | null;
  options: { id: T; name: string }[]; onChange: (v: T | null) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-muted">{label}</label>
      <select
        id={id}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : (e.target.value as T))}
        className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm"
      >
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>{o.name}</option>
        ))}
      </select>
    </div>
  );
}

function UseCaseCard({
  def, locale, view, favorite, onToggleFavorite, onOpen,
}: {
  def: UseCaseDefinition; locale: Locale; view: View; favorite: boolean;
  onToggleFavorite: (id: number) => void; onOpen: (id: number) => void;
}) {
  const m = messages[locale];
  const modelName = BUSINESS_MODELS.find((x) => x.id === def.businessModelId)?.name[locale] ?? "";
  const name = locale === "ja" ? def.nameJP : def.nameEN;
  const desc = locale === "ja" ? def.descriptionJP : def.descriptionEN;
  return (
    <li
      data-testid={`usecase-${def.id}`}
      className={`relative rounded-2xl border border-line ${MODEL_TINT[def.businessModelId]} p-4 focus-within:outline-2 focus-within:outline-primary`}
    >
      <a
        href={workspacePath(def)}
        onClick={() => onOpen(def.id)}
        aria-label={`${m.portal.openDashboard}: ${name}`}
        className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-primary"
      />
      <div className="pointer-events-none">
        <p className="text-xs font-medium text-muted">{def.useCaseId} / {modelName}</p>
        <h3 className="mt-1 pr-10 text-base font-semibold">{name}</h3>
        <p className={`mt-1 text-sm ${view === "grid" ? "line-clamp-2" : ""}`}>{desc}</p>
        <dl className="mt-3 grid gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
          <div><dt className="text-muted">{m.portal.organization}</dt><dd>{ORGANIZATION_TYPES[def.organizationType][locale]}</dd></div>
          <div><dt className="text-muted">{m.portal.beneficiaries}</dt><dd>{BENEFICIARY_GROUPS[def.beneficiaryGroup][locale]}</dd></div>
          <div><dt className="text-muted">{m.portal.category}</dt><dd>{ASSISTANCE_CATEGORIES[def.assistanceCategory][locale]}</dd></div>
        </dl>
        <p className="mt-3 text-sm font-semibold text-primary-dark">{m.portal.openDashboard}</p>
      </div>
      <button
        type="button"
        aria-pressed={favorite}
        aria-label={favorite ? m.portal.removeFavorite : m.portal.addFavorite}
        onClick={() => onToggleFavorite(def.id)}
        className="absolute right-3 top-3 z-10 rounded-lg border border-line bg-white px-2 py-1 text-sm"
      >
        <span aria-hidden="true">{favorite ? "★" : "☆"}</span>
      </button>
    </li>
  );
}

export function Portal() {
  const [locale, setLocale] = useLocale();
  const m = messages[locale];
  const [filters, setFilters] = useState<PortalFilters>(EMPTY_FILTERS);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [view, setView] = useState<View>("grid");
  const [favorites, setFavorites] = useState<number[]>([]);
  const [recent, setRecent] = useState<number[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setFavorites(readNumberList(FAVORITES_KEY));
    setRecent(readNumberList(RECENT_KEY));
    setView(readView());
  }, []);

  const patch = (p: Partial<PortalFilters>) => setFilters((f) => ({ ...f, ...p }));

  function toggleFavorite(id: number) {
    setFavorites((cur) => {
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      writeNumberList(FAVORITES_KEY, next);
      return next;
    });
  }

  function open(id: number) {
    recordRecent(id);
  }

  function changeView(next: View) {
    setView(next);
    writeView(next);
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
    setOnlyFavorites(false);
  }

  function resetDemo() {
    clearPortalState();
    setFavorites([]);
    setRecent([]);
    clearFilters();
    setNotice(m.app.resetDone);
  }

  const results = useMemo(() => {
    const list = filterUseCases(filters);
    return onlyFavorites ? list.filter((x) => favorites.includes(x.id)) : list;
  }, [filters, onlyFavorites, favorites]);

  const grouped = BUSINESS_MODELS.map((model) => ({
    model,
    items: results.filter((x) => x.businessModelId === model.id),
  })).filter((g) => g.items.length > 0);

  const recentDefs = recent.map((id) => getUseCaseDefinition(id)).filter((x): x is UseCaseDefinition => x !== undefined);
  const favoriteDefs = favorites.map((id) => getUseCaseDefinition(id)).filter((x): x is UseCaseDefinition => x !== undefined);
  const active = hasActiveFilters(filters) || onlyFavorites;
  const listClass = view === "grid" ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-3";

  const renderCard = (def: UseCaseDefinition) => (
    <UseCaseCard
      key={def.id}
      def={def}
      locale={locale}
      view={view}
      favorite={favorites.includes(def.id)}
      onToggleFavorite={toggleFavorite}
      onOpen={open}
    />
  );

  return (
    <div className="mx-auto max-w-6xl px-5 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg font-bold">{m.app.title}</p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-sand px-3 py-1 text-sm font-semibold">{m.app.demoMode}</span>
          <button type="button" disabled title={m.portal.platformAdminSoon} className="rounded-xl border border-line bg-white px-3 py-2 text-sm opacity-50">
            {m.portal.platformAdmin}
          </button>
          <LanguageSwitch locale={locale} onChange={setLocale} label={m.app.language} />
          <button type="button" onClick={resetDemo} className="rounded-xl border border-line bg-white px-3 py-2 text-sm">
            {m.app.reset}
          </button>
        </div>
      </header>

      <section className="mt-6">
        <h1 className="text-2xl font-bold sm:text-3xl">{m.portal.title}</h1>
        <p className="mt-2 max-w-3xl text-muted">{m.portal.description}</p>
        <ul className="mt-4 flex flex-wrap gap-2 text-sm" aria-label="summary">
          {[m.portal.summaryModels, m.portal.summaryUseCases, m.portal.summaryInfra, m.portal.summaryCredits].map((s) => (
            <li key={s} className="rounded-full bg-primary-tint px-3 py-1 font-medium">{s}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">{m.app.demoData}</p>
        <p className="mt-1 text-xs text-muted">{m.app.previewNote}</p>
        <p className="mt-1 min-h-4 text-xs text-primary-dark" role="status" aria-live="polite">{notice}</p>
      </section>

      <section aria-label={m.portal.searchLabel} className="mt-4 rounded-2xl border border-line bg-surface p-4">
        <label htmlFor="usecase-search" className="block text-sm font-semibold">{m.portal.searchLabel}</label>
        <input
          id="usecase-search"
          type="search"
          value={filters.query}
          placeholder={m.portal.searchPlaceholder}
          onChange={(e) => patch({ query: e.target.value })}
          className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-3 text-base"
        />
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SelectFilter<BusinessModelId>
            id="f-model" label={m.portal.filterModel} allLabel={m.portal.all} value={filters.modelId}
            options={BUSINESS_MODELS.map((x) => ({ id: x.id, name: x.name[locale] }))}
            onChange={(v) => patch({ modelId: v })}
          />
          <SelectFilter<OrganizationTypeId>
            id="f-org" label={m.portal.filterOrgType} allLabel={m.portal.all} value={filters.organizationType}
            options={(Object.keys(ORGANIZATION_TYPES) as OrganizationTypeId[]).map((id) => ({ id, name: ORGANIZATION_TYPES[id][locale] }))}
            onChange={(v) => patch({ organizationType: v })}
          />
          <SelectFilter<AssistanceCategoryId>
            id="f-category" label={m.portal.filterCategory} allLabel={m.portal.all} value={filters.category}
            options={(Object.keys(ASSISTANCE_CATEGORIES) as AssistanceCategoryId[]).map((id) => ({ id, name: ASSISTANCE_CATEGORIES[id][locale] }))}
            onChange={(v) => patch({ category: v })}
          />
          <SelectFilter<BeneficiaryGroupId>
            id="f-group" label={m.portal.filterGroup} allLabel={m.portal.all} value={filters.beneficiaryGroup}
            options={(Object.keys(BENEFICIARY_GROUPS) as BeneficiaryGroupId[]).map((id) => ({ id, name: BENEFICIARY_GROUPS[id][locale] }))}
            onChange={(v) => patch({ beneficiaryGroup: v })}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={onlyFavorites} onChange={(e) => setOnlyFavorites(e.target.checked)} />
            {m.portal.onlyFavorites}
          </label>
          <div role="group" aria-label={m.portal.viewLabel} className="flex overflow-hidden rounded-xl border border-line">
            {(["grid", "list"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => changeView(v)}
                className={`px-3 py-1.5 ${view === v ? "bg-primary text-white" : "bg-white"}`}
              >
                {v === "grid" ? m.portal.viewGrid : m.portal.viewList}
              </button>
            ))}
          </div>
          <button type="button" onClick={clearFilters} disabled={!active} className="rounded-xl border border-line bg-white px-3 py-1.5 disabled:opacity-40">
            {m.portal.clearFilters}
          </button>
          <span className="ml-auto text-muted" data-testid="result-count">{fill(m.portal.resultCount, { n: results.length })}</span>
        </div>
      </section>

      {!active && favoriteDefs.length > 0 ? (
        <section className="mt-6" aria-labelledby="fav-title">
          <h2 id="fav-title" className="text-lg font-semibold">{m.portal.favoritesTitle}</h2>
          <ul className={`mt-3 ${listClass}`}>{favoriteDefs.map(renderCard)}</ul>
        </section>
      ) : null}

      {!active && recentDefs.length > 0 ? (
        <section className="mt-6" aria-labelledby="recent-title">
          <h2 id="recent-title" className="text-lg font-semibold">{m.portal.recentTitle}</h2>
          <ul className={`mt-3 ${listClass}`}>{recentDefs.map(renderCard)}</ul>
        </section>
      ) : null}

      {results.length === 0 ? (
        <p className="mt-6 rounded-xl border border-line bg-white p-4 text-sm">{m.portal.noResults}</p>
      ) : (
        grouped.map(({ model, items }) => (
          <section key={model.id} className="mt-8" aria-labelledby={`h-${model.id}`} data-testid={`group-${model.id}`}>
            <h2 id={`h-${model.id}`} className="text-lg font-semibold">
              {model.name[locale]} <span className="text-sm font-normal text-muted">({fill(m.portal.modelCount, { n: items.length })})</span>
            </h2>
            <ul className={`mt-3 ${listClass}`}>{items.map(renderCard)}</ul>
          </section>
        ))
      )}

    </div>
  );
}
