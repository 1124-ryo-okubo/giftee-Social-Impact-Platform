"use client";

import { useEffect } from "react";
import { BUSINESS_MODELS } from "../../modules/catalog/catalog.ts";
import { ASSISTANCE_CATEGORIES, BENEFICIARY_GROUPS, ORGANIZATION_TYPES, resolveWorkspace } from "../../modules/catalog/registry.ts";
import { messages } from "../../i18n/index.ts";
import { LanguageSwitch } from "./language-switch.tsx";
import { PaymentSimulator } from "./payment-simulator.tsx";
import { recordRecent, useLocale } from "./use-local-state.ts";

export function Workspace({ organizationId, programId }: { organizationId: string; programId: string }) {
  const [locale, setLocale] = useLocale();
  const m = messages[locale];
  const def = resolveWorkspace(organizationId, programId);

  useEffect(() => {
    if (def) recordRecent(def.id);
  }, [def]);

  const back = (
    <a href="/" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium">
      {m.workspace.allUseCases}
    </a>
  );

  if (!def) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-10">
        <h1 className="text-xl font-bold">{m.workspace.notFoundTitle}</h1>
        <p className="mt-2 text-muted">{m.workspace.notFoundDesc}</p>
        <div className="mt-4">{back}</div>
      </div>
    );
  }

  const model = BUSINESS_MODELS.find((x) => x.id === def.businessModelId);
  const useCaseName = locale === "ja" ? def.nameJP : def.nameEN;
  const orgName = def.defaultOrganizationName[locale];

  const facts: [string, string][] = [
    [m.workspace.organization, `${orgName} (${ORGANIZATION_TYPES[def.organizationType][locale]})`],
    [m.workspace.businessModel, model?.name[locale] ?? ""],
    [m.workspace.useCase, `${def.useCaseId} ${useCaseName}`],
    [m.workspace.program, `${useCaseName} (${def.defaultProgramId})`],
    [m.workspace.role, def.defaultRole[locale]],
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {back}
          <span className="rounded-full bg-sand px-3 py-1 text-sm font-semibold">{m.app.demoMode}</span>
        </div>
        <LanguageSwitch locale={locale} onChange={setLocale} label={m.app.language} />
      </header>

      <nav aria-label="breadcrumb" className="mt-4 text-sm text-muted">
        <a href="/" className="underline">{m.workspace.allUseCases}</a>
        {" / "}{orgName}{" / "}{m.workspace.breadcrumbPrograms}{" / "}{useCaseName}{" / "}
        <span aria-current="page" className="font-medium text-ink">{m.workspace.breadcrumbOverview}</span>
      </nav>

      <section className="mt-4 rounded-2xl border border-line bg-surface p-5" data-testid="org-context">
        <h1 className="text-2xl font-bold">{orgName}</h1>
        <p className="mt-1 text-muted">{m.workspace.overviewTitle}: {useCaseName}</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs font-semibold text-muted">{k}</dt>
              <dd className="text-sm">{v}</dd>
            </div>
          ))}
          <div>
            <dt className="text-xs font-semibold text-muted">{m.portal.beneficiaries} / {m.portal.category}</dt>
            <dd className="text-sm">{BENEFICIARY_GROUPS[def.beneficiaryGroup][locale]} / {ASSISTANCE_CATEGORIES[def.assistanceCategory][locale]}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted">{m.workspace.demoUserNote}</p>
      </section>

      <p className="mt-4 rounded-xl border border-line bg-white px-4 py-3 text-sm">{m.workspace.devNote}</p>

      <div className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">{m.workspace.walletTitle}</h2>
        <PaymentSimulator m={m} />
      </div>
    </div>
  );
}
