// 画面操作（発行・Claim・決済・取消）を「アクション」として保存し、基準データに順に適用する。
// ダッシュボード・レポート・ウォレットが同じ結果を見るための共通の入口。残高と台帳の計算は credits モジュールに任せる。
import { claimCredit, executePayment, issueCredit, reverseTransaction } from "../credits/credits.ts";
import type { Credit, WalletState } from "../credits/credits.ts";
import { computeClaimDeadline } from "../expiry/expiry.ts";
import { rmToSen } from "../money/money.ts";
import type { Sen } from "../money/money.ts";
import { allowedGroupsFor, generateProgramData } from "./program-data.ts";
import type { ProgramDataset } from "./program-data.ts";
import { Repository, newId } from "../repository/repository.ts";
import type { OrgRecord } from "../repository/repository.ts";

export type LiveActionBody =
  | { kind: "issue"; beneficiaryId: string; amountSen: Sen; creditId: string }
  | { kind: "claim"; creditId: string }
  | { kind: "pay"; key: string; beneficiaryId: string; merchantId: string; mcc: string | null; amountSen: Sen; provider: "success" | "declined" | "unknown" }
  | { kind: "reverse"; payKey: string; amountSen: Sen };

export type LiveAction = OrgRecord & { programId: string; at: string } & LiveActionBody;

export const ACTIONS = "actions";

export const DEMO_BENEFICIARIES = [
  { suffix: "demo-a", label: "Beneficiary A" },
  { suffix: "demo-b", label: "Beneficiary B" },
] as const;

export function demoBeneficiaryId(programId: string, suffix: (typeof DEMO_BENEFICIARIES)[number]["suffix"]): string {
  return `${programId}-ben-${suffix}`;
}

export function applyActions(base: ProgramDataset, actions: readonly LiveAction[]): ProgramDataset {
  if (actions.length === 0) return base;
  const sorted = [...actions].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : 1));
  let state: WalletState = base.wallet;
  const beneficiaries = [...base.beneficiaries];
  const groups = allowedGroupsFor(base.useCaseId);
  const sourceId = base.fundingRecords[0].sourceId;
  let asOf = base.asOf;

  for (const a of sorted) {
    const now = new Date(a.at);
    if (a.at > asOf) asOf = a.at;
    if (a.kind === "issue") {
      if (!beneficiaries.some((b) => b.id === a.beneficiaryId)) beneficiaries.push({ id: a.beneficiaryId, region: "Petaling" });
      const credit: Credit = {
        id: a.creditId, organizationId: base.organizationId, programId: base.programId, programStatus: "active",
        fundingSourceId: sourceId, beneficiaryId: a.beneficiaryId, originalSen: a.amountSen, remainingSen: a.amountSen,
        reservedSen: 0, expiredSen: 0, allowedGroups: groups, issuedAt: a.at,
        claimDeadline: computeClaimDeadline({ type: "days_after_issuance", days: 30 }, now).toISOString(),
        claimedAt: null, spendingExpiryRule: { type: "days_after_claim", days: 60 }, spendingExpiry: null,
      };
      state = issueCredit(state, credit, now);
    } else if (a.kind === "claim") {
      const r = claimCredit(state, a.creditId, now);
      if (r.ok) state = r.state;
    } else if (a.kind === "pay") {
      state = executePayment(state, {
        idempotencyKey: a.key, beneficiaryId: a.beneficiaryId, merchantId: a.merchantId, mcc: a.mcc,
        amountSen: a.amountSen, now, providerResult: a.provider,
      }).state;
    } else {
      const txn = state.txns.find((t) => t.idempotencyKey === a.payKey);
      if (txn) {
        const r = reverseTransaction(state, { txnId: txn.id, amountSen: a.amountSen, idempotencyKey: `${a.id}-rev`, reason: "demo reversal", now });
        if (r.ok) state = r.state;
      }
    }
  }
  return { ...base, beneficiaries, wallet: state, asOf };
}

export function loadDataset(repo: Repository, useCaseId: number): ProgramDataset {
  const base = generateProgramData(useCaseId);
  const actions = repo.list<LiveAction>(ACTIONS).filter((x) => x.programId === base.programId);
  return applyActions(base, actions);
}

export function recordAction(repo: Repository, programId: string, body: LiveActionBody, at: Date = new Date()): LiveAction {
  const id = newId("act", at);
  return repo.put<LiveAction>(ACTIONS, { ...body, id, organizationId: repo.organizationId, programId, at: at.toISOString() } as LiveAction);
}

export function resetProgram(repo: Repository, programId: string): void {
  for (const a of repo.list<LiveAction>(ACTIONS)) if (a.programId === programId) repo.remove(ACTIONS, a.id);
}

// 発行できるのは、受領済み原資の範囲内のみ（Pledged は含めない）。
export function issuanceHeadroom(data: ProgramDataset): Sen {
  const confirmed = data.fundingRecords.filter((f) => f.status === "confirmed").reduce((s, f) => s + f.amountSen, 0);
  const issued = data.wallet.credits.reduce((s, c) => s + c.originalSen, 0);
  return confirmed - issued;
}

export const rm = rmToSen;
