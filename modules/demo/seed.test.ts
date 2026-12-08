import { test } from "node:test";
import assert from "node:assert/strict";
import { DEMO_BENEFICIARY_ID, DEMO_MERCHANTS, seedWallet } from "./seed.ts";
import { eligibleBalance, executePayment } from "../credits/credits.ts";

const NOW = new Date("2026-12-08T03:00:00Z");

test("seed is deterministic and totals RM550 across three separate credits", () => {
  const a = seedWallet(NOW);
  const b = seedWallet(NOW);
  assert.deepEqual(a, b);
  assert.equal(a.credits.length, 3);
  assert.equal(eligibleBalance(a, DEMO_BENEFICIARY_ID, { now: NOW, ignoreMcc: true }), 55000);
  assert.equal(a.ledger.filter((e) => e.kind === "issued").length, 3);
});

test("only the matching credit is usable at each store", () => {
  const s = seedWallet(NOW);
  const usable = (id: string) => eligibleBalance(s, DEMO_BENEFICIARY_ID, { now: NOW, mcc: DEMO_MERCHANTS.find((m) => m.id === id)!.mcc });
  assert.equal(usable("supermarket"), 20000);
  assert.equal(usable("pharmacy"), 15000);
  assert.equal(usable("petrol"), 20000);
  assert.equal(usable("restaurant"), 0);
  assert.equal(usable("unknown"), 0);
});

test("a supermarket payment only touches the government food credit", () => {
  const s = seedWallet(NOW);
  const out = executePayment(s, { idempotencyKey: "k1", beneficiaryId: DEMO_BENEFICIARY_ID, merchantId: "supermarket", mcc: "5411", amountSen: 4500, now: NOW });
  assert.equal(out.txn.status, "successful");
  assert.deepEqual(out.state.credits.map((c) => [c.id, c.remainingSen]), [["gov_food", 15500], ["corp_medical", 15000], ["ngo_mobility", 20000]]);
});
