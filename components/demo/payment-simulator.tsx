"use client";

import { useState } from "react";
import { eligibleBalance, executePayment, reverseTransaction } from "../../modules/credits/credits.ts";
import type { Credit, Txn, WalletState } from "../../modules/credits/credits.ts";
import { DEMO_BENEFICIARY_ID, DEMO_MERCHANTS, seedWallet } from "../../modules/demo/seed.ts";
import type { DemoMerchant } from "../../modules/demo/seed.ts";
import { formatRM } from "../../modules/money/money.ts";
import type { Messages } from "../../i18n/index.ts";

type CreditKey = keyof Messages["sim"]["credits"];
type GroupKey = keyof Messages["sim"]["groups"];
type MerchantKey = keyof Messages["sim"]["merchants"];
type StatusKey = keyof Messages["sim"]["status"];
type DeclineKey = keyof Messages["sim"]["decline"];

const STATUS_MARK: Record<string, string> = {
  successful: "OK",
  declined: "NG",
  pending: "...",
  failed: "NG",
  reversed: "<-",
  partially_reversed: "<-",
};

function toSen(text: string): number {
  const n = Number.parseFloat(text);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function PaymentSimulator({ m }: { m: Messages }) {
  const [wallet, setWallet] = useState<WalletState>(() => seedWallet(new Date()));
  const [merchant, setMerchant] = useState<DemoMerchant>(DEMO_MERCHANTS[0]);
  const [amount, setAmount] = useState("45");
  const [lastId, setLastId] = useState<string | null>(null);

  const now = new Date();
  const total = eligibleBalance(wallet, DEMO_BENEFICIARY_ID, { now, ignoreMcc: true });
  const usableHere = eligibleBalance(wallet, DEMO_BENEFICIARY_ID, { now, mcc: merchant.mcc });
  const last: Txn | undefined = wallet.txns.find((t) => t.id === lastId);
  const reversible = [...wallet.txns].reverse().find((t) => t.status === "successful" || t.status === "partially_reversed");
  const merchantName = (id: string) => m.sim.merchants[id as MerchantKey] ?? id;

  function pay() {
    const out = executePayment(wallet, {
      idempotencyKey: `ui-${wallet.seq}`,
      beneficiaryId: DEMO_BENEFICIARY_ID,
      merchantId: merchant.id,
      mcc: merchant.mcc,
      amountSen: toSen(amount),
      now: new Date(),
    });
    setWallet(out.state);
    setLastId(out.txn.id);
  }

  function reverse() {
    if (!reversible) return;
    const res = reverseTransaction(wallet, {
      txnId: reversible.id,
      amountSen: reversible.amountSen - reversible.reversedSen,
      idempotencyKey: `ui-rev-${reversible.id}-${reversible.reversedSen}`,
      reason: "demo reversal",
      now: new Date(),
    });
    if (res.ok) {
      setWallet(res.state);
      setLastId(res.txn.id);
    }
  }

  function resetWallet() {
    setWallet(seedWallet(new Date()));
    setLastId(null);
  }

  const resultText = (t: Txn): string =>
    t.declineCode ? m.sim.decline[t.declineCode as DeclineKey] : "";

  return (
    <section aria-labelledby="sim-title" className="rounded-2xl border border-line bg-surface p-6">
      <h2 id="sim-title" className="text-xl font-semibold">{m.sim.title}</h2>
      <p className="mt-2 text-sm text-muted">{m.sim.desc}</p>
      <p className="mt-1 text-xs text-muted">{m.sim.mockNote}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold">{m.sim.walletTitle}</h3>
          <ul className="mt-3 space-y-3">
            {wallet.credits.map((c: Credit) => (
              <li key={c.id} data-testid={`credit-${c.id}`} className="rounded-xl border border-line bg-white p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{m.sim.credits[c.id as CreditKey]}</span>
                  <span className="tabular-nums font-semibold" data-testid={`remaining-${c.id}`}>{formatRM(c.remainingSen)}</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {m.sim.allowed}:{" "}
                  {c.allowedGroups === "ANY" ? "-" : c.allowedGroups.map((g) => m.sim.groups[g as GroupKey]).join(" / ")}
                </p>
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-primary-tint p-3">
              <dt className="text-xs text-muted">{m.sim.totalActive}</dt>
              <dd className="tabular-nums text-lg font-semibold" data-testid="total-active">{formatRM(total)}</dd>
            </div>
            <div className="rounded-xl bg-primary-tint p-3">
              <dt className="text-xs text-muted">{m.sim.eligibleHere}</dt>
              <dd className="tabular-nums text-lg font-semibold" data-testid="usable-here">{formatRM(usableHere)}</dd>
            </div>
          </dl>
        </div>

        <div>
          <label className="block text-sm font-semibold" htmlFor="merchant">{m.sim.merchantLabel}</label>
          <select
            id="merchant"
            className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-3 text-base"
            value={merchant.id}
            onChange={(e) => setMerchant(DEMO_MERCHANTS.find((x) => x.id === e.target.value) ?? DEMO_MERCHANTS[0])}
          >
            {DEMO_MERCHANTS.map((x) => (
              <option key={x.id} value={x.id}>{m.sim.merchants[x.id]}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted">
            {m.sim.mcc}: {merchant.mcc ?? m.sim.mccUnknown}
          </p>

          <label className="mt-4 block text-sm font-semibold" htmlFor="amount">{m.sim.amountLabel}</label>
          <input
            id="amount"
            inputMode="decimal"
            className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-3 text-base tabular-nums"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={pay} className="rounded-xl bg-primary px-5 py-3 text-base font-semibold text-white hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              {m.sim.payButton}
            </button>
            <button type="button" onClick={reverse} disabled={!reversible} className="rounded-xl border border-line bg-white px-4 py-3 text-base disabled:opacity-40">
              {m.sim.reverseLast}
            </button>
            <button type="button" onClick={resetWallet} className="rounded-xl border border-line bg-white px-4 py-3 text-base">
              {m.sim.resetWallet}
            </button>
          </div>

          <div className="mt-5" role="status" aria-live="polite" data-testid="result">
            <h3 className="text-sm font-semibold">{m.sim.resultTitle}</h3>
            {last ? (
              <div className="mt-2 rounded-xl border border-line bg-white p-4 text-sm">
                <p className="font-semibold">
                  <span aria-hidden="true">[{STATUS_MARK[last.status] ?? ""}] </span>
                  {m.sim.status[last.status as StatusKey]}
                </p>
                <p className="mt-1 tabular-nums">{merchantName(last.merchantId)} / {formatRM(last.amountSen)}</p>
                {resultText(last) ? <p className="mt-1">{resultText(last)} {m.sim.balanceUnchanged}</p> : null}
                {last.allocations.length > 0 ? (
                  <p className="mt-1 text-muted">
                    {m.sim.paidFrom}: {last.allocations.map((a) => m.sim.credits[a.creditId as CreditKey]).join(", ")}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">{m.sim.none}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
