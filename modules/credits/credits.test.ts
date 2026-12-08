import { test } from "node:test";
import assert from "node:assert/strict";
import {
  claimCredit, creditStatus, eligibleBalance, emptyState, executePayment, issueCredit, planPayment,
  resolvePending, reverseTransaction, sweepExpired,
} from "./credits.ts";
import type { Credit, PaymentRequest, WalletState } from "./credits.ts";
import { computeFundMetrics, feeOnNetUtilized } from "../finance/finance.ts";

const NOW = new Date("2026-12-08T03:00:00Z");
const RM = (n: number) => n * 100;

function mk(over: Partial<Credit> & { id: string }): Credit {
  return {
    organizationId: "org1", programId: "prog1", programStatus: "active", fundingSourceId: "fund1",
    beneficiaryId: "ben1", originalSen: RM(200), remainingSen: RM(200), reservedSen: 0, expiredSen: 0,
    allowedGroups: ["groceries"], issuedAt: "2026-12-01T02:00:00.000Z", claimDeadline: "2027-01-31T15:59:59.999Z",
    claimedAt: "2026-12-02T02:00:00.000Z", spendingExpiryRule: { type: "fixed_date", date: "2027-03-01" },
    spendingExpiry: "2027-03-01T15:59:59.999Z", ...over,
  };
}
const stateOf = (...credits: Credit[]): WalletState => ({ ...emptyState(), credits });
function pay(state: WalletState, over: Partial<PaymentRequest> = {}) {
  return executePayment(state, {
    idempotencyKey: `k${state.seq}`, beneficiaryId: "ben1", merchantId: "m1", mcc: "5411", amountSen: RM(45), now: NOW, ...over,
  });
}
const credit = (s: WalletState, id: string) => s.credits.find((c) => c.id === id)!;

test("1. food credit at a supermarket succeeds: RM200 -> RM155", () => {
  const out = pay(stateOf(mk({ id: "c1" })));
  assert.equal(out.txn.status, "successful");
  assert.equal(credit(out.state, "c1").remainingSen, RM(155));
  assert.equal(out.state.ledger.at(-1)!.kind, "utilized");
  assert.equal(out.state.ledger.at(-1)!.amountSen, RM(45));
});

test("2. food credit at a pharmacy is declined, balance unchanged, failed txn recorded", () => {
  const out = pay(stateOf(mk({ id: "c1" })), { mcc: "5912" });
  assert.equal(out.txn.status, "declined");
  assert.equal(out.txn.declineCode, "MCC_RESTRICTED");
  assert.equal(credit(out.state, "c1").remainingSen, RM(200));
  assert.equal(out.state.txns.length, 1);
  assert.equal(out.state.ledger.length, 0);
});

test("3. medical credit at a pharmacy succeeds", () => {
  const out = pay(stateOf(mk({ id: "c1", allowedGroups: ["healthcare_pharmacy"] })), { mcc: "5912" });
  assert.equal(out.txn.status, "successful");
});

test("4. fuel credit at a petrol station succeeds (RM30)", () => {
  const out = pay(stateOf(mk({ id: "c1", allowedGroups: ["fuel", "transportation"] })), { mcc: "5541", amountSen: RM(30) });
  assert.equal(out.txn.status, "successful");
  assert.equal(credit(out.state, "c1").remainingSen, RM(170));
});

test("5. expired credit is declined", () => {
  const out = pay(stateOf(mk({ id: "c1", spendingExpiry: "2026-12-07T15:59:59.999Z" })));
  assert.equal(out.txn.declineCode, "CREDIT_EXPIRED");
});

test("6. insufficient eligible balance is declined", () => {
  const out = pay(stateOf(mk({ id: "c1" })), { amountSen: RM(250) });
  assert.equal(out.txn.declineCode, "INSUFFICIENT_BALANCE");
  assert.equal(credit(out.state, "c1").remainingSen, RM(200));
});

test("7. unknown MCC is declined for a restricted credit", () => {
  assert.equal(pay(stateOf(mk({ id: "c1" })), { mcc: null }).txn.declineCode, "MCC_UNKNOWN");
  assert.equal(pay(stateOf(mk({ id: "c1" })), { mcc: "9999" }).txn.declineCode, "MCC_UNKNOWN");
  assert.equal(pay(stateOf(mk({ id: "c1", allowedGroups: "ANY" })), { mcc: null }).txn.status, "successful");
});

test("8. unclaimed credit is declined", () => {
  const out = pay(stateOf(mk({ id: "c1", claimedAt: null, spendingExpiry: null })));
  assert.equal(out.txn.declineCode, "NOT_CLAIMED");
});

test("9. paused program is declined", () => {
  assert.equal(pay(stateOf(mk({ id: "c1", programStatus: "paused" }))).txn.declineCode, "PROGRAM_INACTIVE");
});

test("10. network error keeps balance reserved; resolving as failed releases, as success deducts", () => {
  const out = pay(stateOf(mk({ id: "c1" })), { providerResult: "network_error" });
  assert.equal(out.txn.status, "pending");
  assert.equal(credit(out.state, "c1").remainingSen, RM(200));
  assert.equal(credit(out.state, "c1").reservedSen, RM(45));
  assert.equal(eligibleBalance(out.state, "ben1", { now: NOW, mcc: "5411" }), RM(155));

  const failed = resolvePending(out.state, out.txn.id, "failed", NOW);
  assert.ok(failed.ok);
  if (failed.ok) {
    assert.equal(credit(failed.state, "c1").reservedSen, 0);
    assert.equal(credit(failed.state, "c1").remainingSen, RM(200));
    assert.equal(failed.txn.status, "failed");
  }

  const ok = resolvePending(out.state, out.txn.id, "success", NOW);
  assert.ok(ok.ok);
  if (ok.ok) {
    assert.equal(credit(ok.state, "c1").remainingSen, RM(155));
    assert.equal(credit(ok.state, "c1").reservedSen, 0);
    assert.equal(ok.state.ledger.at(-1)!.kind, "utilized");
    assert.equal(resolvePending(ok.state, out.txn.id, "success", NOW).ok, false);
  }
});

test("11. duplicate request does not deduct twice", () => {
  const s0 = stateOf(mk({ id: "c1" }));
  const first = pay(s0, { idempotencyKey: "same" });
  const second = executePayment(first.state, {
    idempotencyKey: "same", beneficiaryId: "ben1", merchantId: "m1", mcc: "5411", amountSen: RM(45), now: NOW,
  });
  assert.equal(second.duplicate, true);
  assert.equal(credit(second.state, "c1").remainingSen, RM(155));
  assert.equal(second.state.txns.length, 1);
  assert.equal(second.state.ledger.length, 1);
});

test("12a. full and partial reversal restore balance and reduce net utilization", () => {
  const paid = pay(stateOf(mk({ id: "c1" })));
  const part = reverseTransaction(paid.state, { txnId: paid.txn.id, amountSen: RM(15), idempotencyKey: "r1", reason: "refund", now: NOW });
  assert.ok(part.ok);
  if (!part.ok) return;
  assert.equal(part.txn.status, "partially_reversed");
  assert.equal(credit(part.state, "c1").remainingSen, RM(170));

  const dup = reverseTransaction(part.state, { txnId: paid.txn.id, amountSen: RM(15), idempotencyKey: "r1", reason: "refund", now: NOW });
  assert.ok(dup.ok && dup.duplicate);
  if (dup.ok) assert.equal(credit(dup.state, "c1").remainingSen, RM(170));

  const tooMuch = reverseTransaction(part.state, { txnId: paid.txn.id, amountSen: RM(31), idempotencyKey: "r2", reason: "x", now: NOW });
  assert.deepEqual(tooMuch, { ok: false, code: "EXCEEDS_REVERSIBLE" });

  const rest = reverseTransaction(part.state, { txnId: paid.txn.id, amountSen: RM(30), idempotencyKey: "r3", reason: "refund", now: NOW });
  assert.ok(rest.ok);
  if (rest.ok) {
    assert.equal(rest.txn.status, "reversed");
    assert.equal(credit(rest.state, "c1").remainingSen, RM(200));
    const m = computeFundMetrics(rest.state.ledger);
    assert.equal(m.grossUtilizedSen, RM(45));
    assert.equal(m.netUtilizedSen, 0);
  }
});

test("12b. reversal after expiry goes to expired balance, not spendable balance", () => {
  const paid = pay(stateOf(mk({ id: "c1", spendingExpiry: "2026-12-10T15:59:59.999Z" })));
  const late = new Date("2026-12-20T03:00:00Z");
  const r = reverseTransaction(paid.state, { txnId: paid.txn.id, amountSen: RM(45), idempotencyKey: "r1", reason: "late refund", now: late });
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(credit(r.state, "c1").remainingSen, RM(155));
    assert.equal(credit(r.state, "c1").expiredSen, RM(45));
    assert.equal(r.state.ledger.at(-1)!.kind, "reversed_to_expired");
  }
});

test("restricted balances stay separate: RM550 total, only RM200 usable at a petrol station", () => {
  const s = stateOf(
    mk({ id: "gov", fundingSourceId: "gov", originalSen: RM(200), remainingSen: RM(200), allowedGroups: ["groceries"] }),
    mk({ id: "corp", fundingSourceId: "corp", originalSen: RM(150), remainingSen: RM(150), allowedGroups: ["healthcare_pharmacy"] }),
    mk({ id: "ngo", fundingSourceId: "ngo", originalSen: RM(200), remainingSen: RM(200), allowedGroups: ["fuel", "transportation"] }),
  );
  assert.equal(eligibleBalance(s, "ben1", { now: NOW, mcc: "5541", ignoreMcc: true }), RM(550));
  assert.equal(eligibleBalance(s, "ben1", { now: NOW, mcc: "5541" }), RM(200));
  assert.equal(pay(s, { mcc: "5541", amountSen: RM(250) }).txn.declineCode, "INSUFFICIENT_BALANCE");
  const ok = pay(s, { mcc: "5541", amountSen: RM(200) });
  assert.equal(ok.txn.status, "successful");
  assert.equal(credit(ok.state, "gov").remainingSen, RM(200));
  assert.equal(credit(ok.state, "ngo").remainingSen, 0);
  assert.equal(creditStatus(credit(ok.state, "ngo"), NOW), "fully_used");
});

test("allocation order: nearest expiry first; cross-funding only when allowed", () => {
  const a = mk({ id: "a", fundingSourceId: "fa", originalSen: RM(100), remainingSen: RM(100), allowedGroups: "ANY", spendingExpiry: "2027-02-01T15:59:59.999Z" });
  const b = mk({ id: "b", fundingSourceId: "fb", originalSen: RM(100), remainingSen: RM(100), allowedGroups: "ANY", spendingExpiry: "2027-01-01T15:59:59.999Z" });
  const s = stateOf(a, b);
  const single = planPayment(s, { idempotencyKey: "x", beneficiaryId: "ben1", merchantId: "m", mcc: "5411", amountSen: RM(40), now: NOW });
  assert.deepEqual(single, { ok: true, allocations: [{ creditId: "b", amountSen: RM(40) }] });
  const noCross = planPayment(s, { idempotencyKey: "x", beneficiaryId: "ben1", merchantId: "m", mcc: "5411", amountSen: RM(150), now: NOW });
  assert.deepEqual(noCross, { ok: false, code: "INSUFFICIENT_BALANCE" });
  const cross = planPayment(s, { idempotencyKey: "x", beneficiaryId: "ben1", merchantId: "m", mcc: "5411", amountSen: RM(150), now: NOW, allowCrossFunding: true });
  assert.deepEqual(cross, { ok: true, allocations: [{ creditId: "b", amountSen: RM(100) }, { creditId: "a", amountSen: RM(50) }] });
  const preferred = planPayment(s, { idempotencyKey: "x", beneficiaryId: "ben1", merchantId: "m", mcc: "5411", amountSen: RM(40), now: NOW, preferredCreditId: "a" });
  assert.deepEqual(preferred, { ok: true, allocations: [{ creditId: "a", amountSen: RM(40) }] });
});

test("claim: deadline, days-after-claim expiry, double claim", () => {
  const pending = mk({
    id: "c1", claimedAt: null, spendingExpiry: null, claimDeadline: "2026-12-15T15:59:59.999Z",
    spendingExpiryRule: { type: "days_after_claim", days: 30 },
  });
  const s = issueCredit(stateOf(), pending, NOW);
  assert.equal(creditStatus(credit(s, "c1"), NOW), "pending");
  const claimed = claimCredit(s, "c1", NOW);
  assert.ok(claimed.ok);
  if (!claimed.ok) return;
  assert.equal(claimed.credit.spendingExpiry, "2027-01-07T15:59:59.999Z");
  assert.deepEqual(claimCredit(claimed.state, "c1", NOW), { ok: false, code: "ALREADY_CLAIMED" });
  assert.deepEqual(claimCredit(s, "c1", new Date("2026-12-16T03:00:00Z")), { ok: false, code: "CLAIM_DEADLINE_PASSED" });
  assert.deepEqual(claimed.state.ledger.map((e) => e.kind), ["issued", "claimed"]);
});

test("sweep separates unclaimed expiry from unspent expiry and never touches spendable money", () => {
  const unclaimed = mk({ id: "u", claimedAt: null, spendingExpiry: null, claimDeadline: "2026-12-01T15:59:59.999Z" });
  const unspent = mk({ id: "e", remainingSen: RM(60), spendingExpiry: "2026-12-05T15:59:59.999Z" });
  const live = mk({ id: "l" });
  const s = sweepExpired(stateOf(unclaimed, unspent, live), NOW);
  assert.equal(credit(s, "u").expiredSen, RM(200));
  assert.equal(credit(s, "e").expiredSen, RM(60));
  assert.equal(credit(s, "l").remainingSen, RM(200));
  assert.deepEqual(s.ledger.map((e) => e.note), ["unclaimed_expired", "unspent_expired"]);
  assert.equal(creditStatus(credit(s, "u"), NOW), "unclaimed_expired");
});

test("finance: PRD sample A (RM100,000 issued, RM80,000 utilized, 4% fee = RM3,200), fee stays out of the fund ledger", () => {
  const big = mk({ id: "c1", originalSen: RM(100000), remainingSen: RM(100000), allowedGroups: "ANY" });
  let s = issueCredit(stateOf(), { ...big }, NOW);
  s = pay(s, { amountSen: RM(50000) }).state;
  s = pay(s, { amountSen: RM(30000) }).state;
  const m = computeFundMetrics(s.ledger, { organizationId: "org1" });
  assert.equal(m.issuedSen, RM(100000));
  assert.equal(m.netUtilizedSen, RM(80000));
  assert.equal(feeOnNetUtilized(m, 400), RM(3200));
  assert.ok(s.ledger.every((e) => ["issued", "claimed", "utilized", "reversed", "reversed_to_expired", "expired"].includes(e.kind)));
  assert.equal(computeFundMetrics(s.ledger, { organizationId: "other" }).issuedSen, 0);
});

test("invalid amounts are declined, not thrown", () => {
  assert.equal(pay(stateOf(mk({ id: "c1" })), { amountSen: 0 }).txn.declineCode, "INVALID_AMOUNT");
  assert.throws(() => pay(stateOf(mk({ id: "c1" })), { amountSen: 10.5 }));
});

test("beneficiary without credits is declined", () => {
  assert.equal(pay(stateOf(mk({ id: "c1" })), { beneficiaryId: "nobody" }).txn.declineCode, "NO_CREDIT");
});
