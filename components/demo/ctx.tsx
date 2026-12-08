"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { BUSINESS_MODELS } from "../../modules/catalog/catalog.ts";
import { BENEFICIARY_GROUPS } from "../../modules/catalog/registry.ts";
import type { UseCaseDefinition } from "../../modules/catalog/registry.ts";
import { VIEW_POLICY, usersFor } from "../../modules/dashboard/config.ts";
import type { DemoUser, ViewPolicy } from "../../modules/dashboard/config.ts";
import { loadDataset } from "../../modules/demo/live.ts";
import type { ProgramDataset } from "../../modules/demo/program-data.ts";
import { Repository, STORE_EVENT, browserStore } from "../../modules/repository/repository.ts";
import { resolveBrand } from "../../modules/brand/brand.ts";
import type { BrandProfile } from "../../modules/brand/brand.ts";
import { messages } from "../../i18n/index.ts";
import type { Locale, Messages } from "../../i18n/index.ts";
import type { RenderContext } from "../../modules/reports/engine.ts";
import { listAudit } from "../../modules/audit/audit.ts";

export interface ProgramCtx {
  def: UseCaseDefinition;
  locale: Locale;
  m: Messages;
  tt: (en: string, ja: string) => string;
  repo: Repository;
  data: ProgramDataset;
  version: number;
  users: DemoUser[];
  user: DemoUser;
  setUserId: (id: string) => void;
  policy: ViewPolicy;
  brand: BrandProfile;
  orgName: string;
  programName: string;
  modelName: string;
  base: string;
  renderContext: (view?: DemoUser["view"]) => RenderContext;
}

const Ctx = createContext<ProgramCtx | null>(null);
export const useProgram = (): ProgramCtx => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useProgram outside provider");
  return c;
};

const userKey = (programId: string) => `gsip.user.${programId}`;

export function ProgramProvider({ def, locale, children }: { def: UseCaseDefinition; locale: Locale; children: ReactNode }) {
  const repo = useMemo(() => new Repository(browserStore(), def.defaultOrganizationId), [def.defaultOrganizationId]);
  const [version, setVersion] = useState(0);
  const users = useMemo(() => usersFor(def.businessModelId), [def.businessModelId]);
  const [userId, setUserIdState] = useState(users[0].id);

  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(STORE_EVENT, bump);
    window.addEventListener("storage", bump);
    return () => { window.removeEventListener(STORE_EVENT, bump); window.removeEventListener("storage", bump); };
  }, []);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(userKey(def.defaultProgramId));
      if (saved && users.some((u) => u.id === saved)) setUserIdState(saved);
    } catch { /* 既定ユーザーのまま */ }
  }, [def.defaultProgramId, users]);
  const setUserId = useCallback((id: string) => {
    setUserIdState(id);
    try { window.localStorage.setItem(userKey(def.defaultProgramId), id); } catch { /* 保存できなくても切り替える */ }
  }, [def.defaultProgramId]);

  const data = useMemo(() => loadDataset(repo, def.id), [repo, def.id, version]);
  const orgName = def.defaultOrganizationName[locale];
  const programName = locale === "ja" ? def.nameJP : def.nameEN;
  const brand = useMemo(() => resolveBrand(repo, def.defaultOrganizationName.en, def.defaultProgramId), [repo, def, version]);
  const user = users.find((u) => u.id === userId) ?? users[0];
  const modelName = BUSINESS_MODELS.find((x) => x.id === def.businessModelId)?.name[locale] ?? "";
  const tt = useCallback((en: string, ja: string) => (locale === "ja" ? ja : en), [locale]);
  const renderContext = useCallback((view?: DemoUser["view"]): RenderContext => ({
    lang: locale, orgName, programName, useCaseName: programName, modelId: def.businessModelId, modelName,
    groupName: BENEFICIARY_GROUPS[def.beneficiaryGroup][locale], view: view ?? user.view,
    audit: listAudit(repo, def.defaultProgramId), now: new Date(),
  }), [locale, orgName, programName, def, modelName, user.view, repo, version]);

  const value: ProgramCtx = {
    def, locale, m: messages[locale], tt, repo, data, version, users, user, setUserId, policy: VIEW_POLICY[user.view], brand,
    orgName, programName, modelName, base: `/workspace/${def.defaultOrganizationId}/programs/${def.defaultProgramId}`, renderContext,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
