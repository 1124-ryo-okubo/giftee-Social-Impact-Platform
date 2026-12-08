// 支援クレジットの残高・決済・返戻（PRD §14, §22, §24, §25）。
// 純粋関数。状態を受け取って新しい状態を返す（localStorage 等への保存は呼び出し側）。
// 支援枠ごとに用途制限・期限・原資を保持し、合算残高で用途制限を消さない。
import { assertSen } from "../money/money.ts";
import type { Sen } from "../money/money.ts";
import { evaluateMcc } from "../mcc/mcc.ts";
import type { AllowedGroups } from "../mcc/mcc.ts";
import { computeSpendingExpiry, isExpired } from "../expiry/expiry.ts";
import type { ExpiryRule } from "../expiry/expiry.ts";

export type ProgramStatus =
  | "draft" | "pending_approval" | "approved" | "active" | "paused" | "completed" | "closed" | "archived";

export interface Credit {
  id: string;
  organizationId: string;
  programId: string;
  programStatus: ProgramStatus;
  fundingSourceId: string;
  beneficiaryId: string;
  originalSen: Sen;
  remainingSen: Sen; // 使える残高（Claim 済みかつ期限内のときのみ）
  reservedSen: Sen; // Pending 決済で確保中
  expiredSen: Sen; // 失効、または失効後の返戻で戻った金額（使えない）
  allowedGroups: AllowedGroups;
  issuedAt: string; // ISO
  claimDeadline: string; // ISO
  claimedAt: string | null;
  spendingExpiryRule: ExpiryRule;
  spendingExpiry: string | null; // days_after_claim は Claim まで null
}

export type CreditStatus = "pending" | "unclaimed_expired" | "available" | "partially_used" | "fully_used" | "expired";

export type LedgerKind = "issued" | "claimed" | "utilized" | "reversed" | "reversed_to_expired" | "expired";

// 追記型。手数料（giftee の収益）は原資の台帳に入れない（PRD §26）。
export interface LedgerEntry {
  id: string;
  at: string;
  kind: LedgerKind;
  organizationId: string;
  programId: string;
  fundingSourceId: string;
  creditId: string;
  txnId: string | null;
  amountSen: Sen;
  note: string | null;
}

export type DeclineCode =
  | "INVALID_AMOUNT" | "NO_CREDIT" | "PROGRAM_INACTIVE" | "NOT_CLAIMED" | "CREDIT_EXPIRED"
  | "MCC_UNKNOWN" | "MCC_RESTRICTED" | "INSUFFICIENT_BALANCE";

export type TxnStatus = "pending" | "successful" | "declined" | "failed" | "reversed" | "partially_reversed";

export interface Allocation {
  creditId: string;
  amountSen: Sen;
  reversedSen: Sen;
}

export interface Txn {
  id: string;
  idempotencyKey: string;
  beneficiaryId: string;
  merchantId: string;
  mcc: string | null;
  amountSen: Sen;
  at: string;
  status: TxnStatus;
  declineCode: DeclineCode | "PROVIDER_DECLINED" | null;
  allocations: Allocation[];
  reversedSen: Sen;
  reversalKeys: string[];
}

export interface WalletState {
  credits: Credit[];
  txns: Txn[];
  ledger: LedgerEntry[];
  seq: number; // ID 採番用（同じシードから同じ ID になる）
}

export function emptyState(): WalletState {
  return { credits: [], txns: [], ledger: [], seq: 0 };
}

const iso = (d: Date) => d.toISOString();
const pad = (n: number) => String(n).padStart(6, "0");

function appendLedger(
  ledger: readonly LedgerEntry[],
  entries: Array<Omit<LedgerEntry, "id">>,
): LedgerEntry[] {
  return [...ledger, ...entries.map((e, i) => ({ ...e, id: `LED${pad(ledger.length + i + 1)}` }))];
}

const availableSen = (c: Credit): Sen => c.remainingSen - c.reservedSen;

function expiresAtOf(c: Credit): Date | null {
  if (c.claimedAt === null) return new Date(c.claimDeadline);
  return c.spendingExpiry === null ? null : new Date(c.spendingExpiry);
}

export function creditStatus(c: Credit, now: Date): CreditStatus {
  if (c.claimedAt === null) return isExpired(now, new Date(c.claimDeadline)) ? "unclaimed_expired" : "pending";
  if (c.remainingSen + c.reservedSen === 0 && c.expiredSen === 0) return "fully_used";
  const exp = c.spendingExpiry === null ? null : new Date(c.spendingExpiry);
  if (exp && isExpired(now, exp)) return "expired";
  return c.remainingSen + c.reservedSen < c.originalSen ? "partially_used" : "available";
}

// PRD §17 の判定順: 有効なプログラム → Claim 済み → 有効期限 → MCC。残高は後で見る。
type Stage = 1 | 2 | 3 | 4;
const STAGE_OF: Record<"PROGRAM_INACTIVE" | "NOT_CLAIMED" | "CREDIT_EXPIRED" | "MCC_UNKNOWN" | "MCC_RESTRICTED", Stage> = {
  PROGRAM_INACTIVE: 1, NOT_CLAIMED: 2, CREDIT_EXPIRED: 3, MCC_UNKNOWN: 4, MCC_RESTRICTED: 4,
};

function rejectReason(c: Credit, now: Date, mcc: string | null) {
  if (c.programStatus !== "active") return "PROGRAM_INACTIVE" as const;
  if (c.claimedAt === null) return "NOT_CLAIMED" as const;
  const exp = c.spendingExpiry === null ? null : new Date(c.spendingExpiry);
  if (exp && isExpired(now, exp)) return "CREDIT_EXPIRED" as const;
  const m = evaluateMcc(mcc, c.allowedGroups);
  if (!m.ok) return m.code;
  return null;
}

// Eligible Spending Balance（総残高ではない）。mcc を省くと MCC 条件を見ない。
export function eligibleBalance(
  state: WalletState,
  beneficiaryId: string,
  opts: { now: Date; mcc?: string | null; ignoreMcc?: boolean },
): Sen {
  let total = 0;
  for (const c of state.credits) {
    if (c.beneficiaryId !== beneficiaryId) continue;
    const reason = rejectReason(c, opts.now, opts.mcc ?? null);
    const mccOnly = reason === "MCC_UNKNOWN" || reason === "MCC_RESTRICTED";
    if (reason === null || (opts.ignoreMcc && mccOnly)) total += Math.max(0, availableSen(c));
  }
  return total;
}

export interface PaymentRequest {
  idempotencyKey: string;
  beneficiaryId: string;
  merchantId: string;
  mcc: string | null;
  amountSen: Sen;
  now: Date;
  preferredCreditId?: string;
  allowCrossFunding?: boolean; // 異なる原資の合算利用は許可設定がある場合のみ
  providerResult?: "success" | "declined" | "network_error" | "unknown";
}

export type PaymentPlan = { ok: true; allocations: Array<{ creditId: string; amountSen: Sen }> } | { ok: false; code: DeclineCode };

export function planPayment(state: WalletState, req: PaymentRequest): PaymentPlan {
  if (!Number.isSafeInteger(req.amountSen) || req.amountSen <= 0) return { ok: false, code: "INVALID_AMOUNT" };
  let mine = state.credits.filter((c) => c.beneficiaryId === req.beneficiaryId);
  if (req.preferredCreditId) mine = mine.filter((c) => c.id === req.preferredCreditId);
  if (mine.length === 0) return { ok: false, code: "NO_CREDIT" };

  const reasons = mine.map((c) => rejectReason(c, req.now, req.mcc));
  const passing = mine.filter((_, i) => reasons[i] === null);
  const spendable = passing.filter((c) => availableSen(c) > 0);

  if (spendable.length === 0) {
    if (passing.length > 0) return { ok: false, code: "INSUFFICIENT_BALANCE" };
    // すべて拒否。最も成功に近い段階の理由を返す。
    let best: keyof typeof STAGE_OF = "PROGRAM_INACTIVE";
    for (const r of reasons) if (r && STAGE_OF[r] >= STAGE_OF[best]) best = r;
    return { ok: false, code: best };
  }

  // 有効期限が近い順 → 発行日時 → ID（決定的）。期限未確定は最後。
  const sorted = [...spendable].sort((a, b) => {
    const ea = expiresAtOf(a)?.getTime() ?? Infinity;
    const eb = expiresAtOf(b)?.getTime() ?? Infinity;
    return ea - eb || a.issuedAt.localeCompare(b.issuedAt) || a.id.localeCompare(b.id);
  });

  let pool = sorted;
  if (!req.allowCrossFunding && !req.preferredCreditId) {
    const bySource = new Map<string, Credit[]>();
    for (const c of sorted) bySource.set(c.fundingSourceId, [...(bySource.get(c.fundingSourceId) ?? []), c]);
    const fit = [...bySource.values()].find((g) => g.reduce((s, c) => s + availableSen(c), 0) >= req.amountSen);
    if (!fit) return { ok: false, code: "INSUFFICIENT_BALANCE" };
    pool = fit;
  }
  if (pool.reduce((s, c) => s + availableSen(c), 0) < req.amountSen) return { ok: false, code: "INSUFFICIENT_BALANCE" };

  const allocations: Array<{ creditId: string; amountSen: Sen }> = [];
  let left = req.amountSen;
  for (const c of pool) {
    if (left === 0) break;
    const take = Math.min(left, availableSen(c));
    allocations.push({ creditId: c.id, amountSen: take });
    left -= take;
  }
  return { ok: true, allocations };
}

export interface PaymentOutcome {
  state: WalletState;
  txn: Txn;
  duplicate: boolean;
}

function withCredit(credits: readonly Credit[], id: string, fn: (c: Credit) => Credit): Credit[] {
  return credits.map((c) => (c.id === id ? fn(c) : c));
}

function utilizedEntries(state: WalletState, txnId: string, at: string, allocs: Array<{ creditId: string; amountSen: Sen }>) {
  return allocs.map((a) => {
    const c = state.credits.find((x) => x.id === a.creditId)!;
    return {
      at, kind: "utilized" as const, organizationId: c.organizationId, programId: c.programId,
      fundingSourceId: c.fundingSourceId, creditId: c.id, txnId, amountSen: a.amountSen, note: null,
    };
  });
}

// 失敗した取引で残高を減算しない。結果不明は Pending として確保し、勝手に成功・失敗を確定しない。
// 同じ idempotencyKey の再送は二重に減算しない。
export function executePayment(state: WalletState, req: PaymentRequest): PaymentOutcome {
  assertSen(req.amountSen, "amountSen");
  const dup = state.txns.find((t) => t.idempotencyKey === req.idempotencyKey);
  if (dup) return { state, txn: dup, duplicate: true };

  const id = `TXN${pad(state.seq + 1)}`;
  const base: Txn = {
    id, idempotencyKey: req.idempotencyKey, beneficiaryId: req.beneficiaryId, merchantId: req.merchantId,
    mcc: req.mcc, amountSen: req.amountSen, at: iso(req.now), status: "declined", declineCode: null,
    allocations: [], reversedSen: 0, reversalKeys: [],
  };
  const done = (txn: Txn, next: Partial<WalletState>): PaymentOutcome => ({
    state: { ...state, ...next, txns: [...state.txns, txn], seq: state.seq + 1 }, txn, duplicate: false,
  });

  const plan = planPayment(state, req);
  if (!plan.ok) return done({ ...base, declineCode: plan.code }, {});

  const result = req.providerResult ?? "success";
  const allocations: Allocation[] = plan.allocations.map((a) => ({ ...a, reversedSen: 0 }));
  if (result === "declined") return done({ ...base, declineCode: "PROVIDER_DECLINED" }, {});

  if (result === "network_error" || result === "unknown") {
    const credits = plan.allocations.reduce(
      (cs, a) => withCredit(cs, a.creditId, (c) => ({ ...c, reservedSen: c.reservedSen + a.amountSen })),
      state.credits,
    );
    return done({ ...base, status: "pending", allocations }, { credits });
  }

  const credits = plan.allocations.reduce(
    (cs, a) => withCredit(cs, a.creditId, (c) => ({ ...c, remainingSen: c.remainingSen - a.amountSen })),
    state.credits,
  );
  const ledger = appendLedger(state.ledger, utilizedEntries(state, id, base.at, plan.allocations));
  return done({ ...base, status: "successful", allocations }, { credits, ledger });
}

// Pending の取引を、確認できた結果で確定する。
export function resolvePending(
  state: WalletState,
  txnId: string,
  outcome: "success" | "failed",
  now: Date,
): { ok: true; state: WalletState; txn: Txn } | { ok: false; code: "TXN_NOT_FOUND" | "NOT_PENDING" } {
  const txn = state.txns.find((t) => t.id === txnId);
  if (!txn) return { ok: false, code: "TXN_NOT_FOUND" };
  if (txn.status !== "pending") return { ok: false, code: "NOT_PENDING" };
  const credits = txn.allocations.reduce(
    (cs, a) =>
      withCredit(cs, a.creditId, (c) => ({
        ...c,
        reservedSen: c.reservedSen - a.amountSen,
        remainingSen: outcome === "success" ? c.remainingSen - a.amountSen : c.remainingSen,
      })),
    state.credits,
  );
  const next: Txn = { ...txn, status: outcome === "success" ? "successful" : "failed" };
  const ledger =
    outcome === "success"
      ? appendLedger(state.ledger, utilizedEntries(state, txn.id, iso(now), txn.allocations))
      : state.ledger;
  return { ok: true, txn: next, state: { ...state, credits, ledger, txns: state.txns.map((t) => (t.id === txnId ? next : t)) } };
}

export type ReversalResult =
  | { ok: true; state: WalletState; txn: Txn; duplicate: boolean }
  | { ok: false; code: "TXN_NOT_FOUND" | "NOT_REVERSIBLE" | "INVALID_AMOUNT" | "EXCEEDS_REVERSIBLE" };

// 取消・返戻。元取引の返戻可能額を超えない。同じ idempotencyKey は二重に適用しない。
// 失効済みの支援枠への返戻は使える残高に戻さず、失効残高として台帳に記録する。
export function reverseTransaction(
  state: WalletState,
  req: { txnId: string; amountSen: Sen; idempotencyKey: string; reason: string; now: Date },
): ReversalResult {
  const txn = state.txns.find((t) => t.id === req.txnId);
  if (!txn) return { ok: false, code: "TXN_NOT_FOUND" };
  if (txn.reversalKeys.includes(req.idempotencyKey)) return { ok: true, state, txn, duplicate: true };
  if (txn.status !== "successful" && txn.status !== "partially_reversed") return { ok: false, code: "NOT_REVERSIBLE" };
  if (!Number.isSafeInteger(req.amountSen) || req.amountSen <= 0) return { ok: false, code: "INVALID_AMOUNT" };
  if (req.amountSen > txn.amountSen - txn.reversedSen) return { ok: false, code: "EXCEEDS_REVERSIBLE" };

  let left = req.amountSen;
  let credits = state.credits;
  const entries: Array<Omit<LedgerEntry, "id">> = [];
  const allocations = txn.allocations.map((a) => {
    const take = Math.min(left, a.amountSen - a.reversedSen);
    if (take === 0) return a;
    left -= take;
    const c = credits.find((x) => x.id === a.creditId)!;
    const exp = c.spendingExpiry === null ? null : new Date(c.spendingExpiry);
    const toExpired = exp !== null && isExpired(req.now, exp);
    credits = withCredit(credits, c.id, (x) =>
      toExpired ? { ...x, expiredSen: x.expiredSen + take } : { ...x, remainingSen: x.remainingSen + take },
    );
    entries.push({
      at: iso(req.now), kind: toExpired ? "reversed_to_expired" : "reversed", organizationId: c.organizationId,
      programId: c.programId, fundingSourceId: c.fundingSourceId, creditId: c.id, txnId: txn.id,
      amountSen: take, note: req.reason,
    });
    return { ...a, reversedSen: a.reversedSen + take };
  });

  const reversedSen = txn.reversedSen + req.amountSen;
  const next: Txn = {
    ...txn, allocations, reversedSen, reversalKeys: [...txn.reversalKeys, req.idempotencyKey],
    status: reversedSen === txn.amountSen ? "reversed" : "partially_reversed",
  };
  return {
    ok: true, duplicate: false, txn: next,
    state: { ...state, credits, ledger: appendLedger(state.ledger, entries), txns: state.txns.map((t) => (t.id === txn.id ? next : t)) },
  };
}

export type ClaimResult =
  | { ok: true; state: WalletState; credit: Credit }
  | { ok: false; code: "CREDIT_NOT_FOUND" | "ALREADY_CLAIMED" | "CLAIM_DEADLINE_PASSED" | "PROGRAM_INACTIVE" };

export function claimCredit(state: WalletState, creditId: string, now: Date): ClaimResult {
  const c = state.credits.find((x) => x.id === creditId);
  if (!c) return { ok: false, code: "CREDIT_NOT_FOUND" };
  if (c.claimedAt !== null) return { ok: false, code: "ALREADY_CLAIMED" };
  if (isExpired(now, new Date(c.claimDeadline))) return { ok: false, code: "CLAIM_DEADLINE_PASSED" };
  if (c.programStatus !== "active") return { ok: false, code: "PROGRAM_INACTIVE" };
  const spendingExpiry = computeSpendingExpiry(c.spendingExpiryRule, { issuedAt: new Date(c.issuedAt), claimedAt: now });
  const credit: Credit = { ...c, claimedAt: iso(now), spendingExpiry: spendingExpiry ? iso(spendingExpiry) : null };
  return {
    ok: true, credit,
    state: {
      ...state,
      credits: withCredit(state.credits, c.id, () => credit),
      ledger: appendLedger(state.ledger, [{
        at: iso(now), kind: "claimed", organizationId: c.organizationId, programId: c.programId,
        fundingSourceId: c.fundingSourceId, creditId: c.id, txnId: null, amountSen: c.originalSen, note: null,
      }]),
    },
  };
}

export function issueCredit(state: WalletState, credit: Credit, now: Date): WalletState {
  assertSen(credit.originalSen, "originalSen");
  if (credit.originalSen <= 0) throw new RangeError("originalSen must be positive");
  return {
    ...state,
    credits: [...state.credits, credit],
    ledger: appendLedger(state.ledger, [{
      at: iso(now), kind: "issued", organizationId: credit.organizationId, programId: credit.programId,
      fundingSourceId: credit.fundingSourceId, creditId: credit.id, txnId: null, amountSen: credit.originalSen, note: null,
    }]),
  };
}

// 期限切れの残高を失効残高に移す。未Claimの期限切れ（Claim期限）と Claim後の未利用失効を note で区別する。
// 失効資金を giftee の収益・退蔵益として自動計上しない（PRD §18）。
export function sweepExpired(state: WalletState, now: Date): WalletState {
  const entries: Array<Omit<LedgerEntry, "id">> = [];
  const credits = state.credits.map((c) => {
    if (c.remainingSen <= 0) return c;
    const unclaimed = c.claimedAt === null;
    const exp = unclaimed ? new Date(c.claimDeadline) : c.spendingExpiry === null ? null : new Date(c.spendingExpiry);
    if (!exp || !isExpired(now, exp)) return c;
    entries.push({
      at: iso(now), kind: "expired", organizationId: c.organizationId, programId: c.programId,
      fundingSourceId: c.fundingSourceId, creditId: c.id, txnId: null, amountSen: c.remainingSen,
      note: unclaimed ? "unclaimed_expired" : "unspent_expired",
    });
    return { ...c, remainingSen: 0, expiredSen: c.expiredSen + c.remainingSen };
  });
  return { ...state, credits, ledger: appendLedger(state.ledger, entries) };
}
