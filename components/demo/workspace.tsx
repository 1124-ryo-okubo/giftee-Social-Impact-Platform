"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import { BUSINESS_MODELS } from "../../modules/catalog/catalog.ts";
import { ASSISTANCE_CATEGORIES, BENEFICIARY_GROUPS, ORGANIZATION_TYPES, resolveWorkspace } from "../../modules/catalog/registry.ts";
import { messages } from "../../i18n/index.ts";
import { LanguageSwitch } from "./language-switch.tsx";
import { Dashboard } from "./dashboard.tsx";
import { ProgramProvider, useProgram } from "./ctx.tsx";
import { ReportStudio } from "./report-studio.tsx";
import { AuditLog, BrandStudio, DrillDown, UsersPage } from "./sections.tsx";
import { DemoStudio } from "./demo-studio.tsx";
import { Wallet } from "../wallet/wallet.tsx";
import { recordRecent, useLocale } from "./use-local-state.ts";

export function Workspace({ organizationId, programId, section = [] }: { organizationId: string; programId: string; section?: string[] }) {
  const [locale, setLocale] = useLocale();
  const m = messages[locale];
  const def = resolveWorkspace(organizationId, programId);
  useEffect(() => { if (def) recordRecent(def.id); }, [def]);

  const back = <a href="/" className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium">{m.workspace.allUseCases}</a>;
  if (!def) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-10">
        <h1 className="text-xl font-bold">{m.workspace.notFoundTitle}</h1>
        <p className="mt-2 text-muted">{m.workspace.notFoundDesc}</p>
        <div className="mt-4">{back}</div>
      </div>
    );
  }
  return (
    <ProgramProvider def={def} locale={locale}>
      <Shell back={back} section={section} locale={locale} setLocale={setLocale} />
    </ProgramProvider>
  );
}

function Shell({ back, section, locale, setLocale }: { back: ReactNode; section: string[]; locale: "en" | "ja"; setLocale: (l: "en" | "ja") => void }) {
  const p = useProgram();
  const { def, m, tt, base, orgName, programName, brand, user } = p;
  const model = BUSINESS_MODELS.find((x) => x.id === def.businessModelId);
  const [s0, s1] = section;
  const key = s0 ?? "overview";
  const nav: [string, string, string][] = [
    ["overview", `${base}/overview`, tt("Dashboard", "ダッシュボード")], ["reports", `${base}/reports`, "Report Studio"], ["wallet", `${base}/wallet`, tt("Beneficiary wallet", "受益者ウォレット")],
    ["demo", `${base}/demo`, tt("Demo studio", "デモスタジオ")], ["brand", `${base}/brand`, "Brand Studio"], ["audit", `${base}/audit`, tt("Audit log", "監査ログ")], ["users", `${base}/users`, tt("Users & permissions", "ユーザーと権限")],
  ];
  const facts: [string, string][] = [
    [m.workspace.organization, `${orgName} (${ORGANIZATION_TYPES[def.organizationType][locale]})`], [m.workspace.businessModel, model?.name[locale] ?? ""],
    [m.workspace.useCase, `${def.useCaseId} ${programName}`], [m.workspace.program, `${programName} (${def.defaultProgramId})`], [m.workspace.role, def.defaultRole[locale]],
  ];
  const known = ["overview", "reports", "wallet", "demo", "brand", "audit", "users", "drill"];
  return (
    <div className="mx-auto max-w-6xl px-5 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-3">{back}<span className="rounded-full bg-sand px-3 py-1 text-sm font-semibold">{m.app.demoMode}</span></div>
        <LanguageSwitch locale={locale} onChange={setLocale} label={m.app.language} />
      </header>
      <nav aria-label="breadcrumb" className="mt-4 text-sm text-muted print:hidden">
        <a href="/" className="underline">{m.workspace.allUseCases}</a>{" / "}{orgName}{" / "}{m.workspace.breadcrumbPrograms}{" / "}{programName}{" / "}
        <span aria-current="page" className="font-medium text-ink">{nav.find((n) => n[0] === key)?.[2] ?? m.workspace.breadcrumbOverview}</span>
      </nav>
      <section className="mt-4 rounded-2xl border border-line bg-surface p-5 print:hidden" data-testid="org-context" style={{ borderTop: `4px solid ${brand.accentColor}` }}>
        <div className="flex items-center gap-3">
          {brand.logoDataUrl ? <img src={brand.logoDataUrl} alt="" className="h-10 w-10 rounded object-contain" /> : <span className="flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold text-white" style={{ background: brand.accentColor }}>{brand.logoText.slice(0, 3)}</span>}
          <div><h1 className="text-2xl font-bold">{orgName}</h1><p className="text-muted">{m.workspace.overviewTitle}: {programName}</p></div>
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map(([k, v]) => <div key={k}><dt className="text-xs font-semibold text-muted">{k}</dt><dd className="text-sm">{v}</dd></div>)}
          <div><dt className="text-xs font-semibold text-muted">{m.portal.beneficiaries} / {m.portal.category}</dt><dd className="text-sm">{BENEFICIARY_GROUPS[def.beneficiaryGroup][locale]} / {ASSISTANCE_CATEGORIES[def.assistanceCategory][locale]}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-muted">{m.workspace.demoUserNote} · {tt("Current user", "現在のユーザー")}: {user.name} ({user.role[locale]})</p>
      </section>
      <div className="mt-4 grid gap-4 lg:grid-cols-[200px_1fr]">
        <nav aria-label="workspace" className="flex flex-wrap gap-2 lg:flex-col print:hidden" data-testid="side-nav">
          {nav.map(([k, href, label]) => <a key={k} href={href} aria-current={key === k ? "page" : undefined} className={`rounded-xl border px-3 py-2 text-sm ${key === k ? "border-primary bg-primary text-white" : "border-line bg-white"}`}>{label}</a>)}
        </nav>
        <main className="min-w-0">
          {key === "overview" ? <Dashboard def={def} locale={locale} m={m} /> : null}
          {key === "reports" ? <ReportStudio sub={s1} /> : null}
          {key === "wallet" ? <section><h2 className="text-xl font-bold">{tt("Beneficiary wallet", "受益者ウォレット")}</h2><Wallet /></section> : null}
          {key === "demo" ? <DemoStudio /> : null}
          {key === "brand" ? <BrandStudio /> : null}
          {key === "audit" ? <AuditLog /> : null}
          {key === "users" ? <UsersPage /> : null}
          {key === "drill" ? <DrillDown kind={s1 ?? ""} /> : null}
          {!known.includes(key) ? <p>{m.workspace.notFoundTitle}</p> : null}
        </main>
      </div>
    </div>
  );
}
