import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeClaimDeadline, computeSpendingExpiry, endOfDayMyt, isExpired, isExpiringSoon, mytDateString,
} from "./expiry.ts";

test("MYT date boundary: 16:30Z is already the next day in Kuala Lumpur", () => {
  assert.equal(mytDateString(new Date("2026-12-08T16:30:00Z")), "2026-12-09");
  assert.equal(mytDateString(new Date("2026-12-08T15:59:59Z")), "2026-12-08");
});

test("expiry date is valid until 23:59:59.999 MYT", () => {
  const exp = endOfDayMyt("2027-01-31");
  assert.equal(exp.toISOString(), "2027-01-31T15:59:59.999Z");
  assert.equal(isExpired(new Date("2027-01-31T15:59:59.999Z"), exp), false);
  assert.equal(isExpired(new Date("2027-01-31T16:00:00.000Z"), exp), true);
});

test("days after issuance counts from the MYT date (90 days)", () => {
  const issued = new Date("2026-12-08T02:00:00Z");
  assert.equal(computeSpendingExpiry({ type: "days_after_issuance", days: 90 }, { issuedAt: issued, claimedAt: null })!.toISOString(), "2027-03-08T15:59:59.999Z");
  assert.equal(computeClaimDeadline({ type: "days_after_issuance", days: 7 }, issued).toISOString(), "2026-12-15T15:59:59.999Z");
});

test("days after claim is undetermined until claimed", () => {
  const issued = new Date("2026-12-08T02:00:00Z");
  const rule = { type: "days_after_claim", days: 30 } as const;
  assert.equal(computeSpendingExpiry(rule, { issuedAt: issued, claimedAt: null }), null);
  assert.equal(computeSpendingExpiry(rule, { issuedAt: issued, claimedAt: new Date("2026-12-10T02:00:00Z") })!.toISOString(), "2027-01-09T15:59:59.999Z");
});

test("expiring soon window", () => {
  const exp = endOfDayMyt("2026-12-12");
  assert.equal(isExpiringSoon(new Date("2026-12-08T02:00:00Z"), exp), true);
  assert.equal(isExpiringSoon(new Date("2026-11-01T02:00:00Z"), exp), false);
  assert.equal(isExpiringSoon(new Date("2026-12-20T02:00:00Z"), exp), false);
});
