// 有効期限（PRD §18）。タイムゾーンは Asia/Kuala_Lumpur（UTC+8、夏時間なし）で統一。
// 期限日は「その日の 23:59:59.999 MYT まで有効」。
const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;

export function mytDateString(d: Date): string {
  return new Date(d.getTime() + MYT_OFFSET_MS).toISOString().slice(0, 10);
}

export function endOfDayMyt(dateString: string): Date {
  const d = new Date(`${dateString}T23:59:59.999+08:00`);
  if (Number.isNaN(d.getTime())) throw new RangeError(`Invalid date: ${dateString}`);
  return d;
}

export function addDaysToDateString(dateString: string, days: number): string {
  const [y, m, d] = dateString.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export type ClaimDeadlineRule =
  | { type: "fixed_date"; date: string }
  | { type: "days_after_issuance"; days: number };

export type ExpiryRule =
  | { type: "fixed_date"; date: string }
  | { type: "days_after_issuance"; days: number }
  | { type: "days_after_claim"; days: number };

// 「N日後」は、起点の日（MYT）から N 日後の日の終わりまで。
export function computeClaimDeadline(rule: ClaimDeadlineRule, issuedAt: Date): Date {
  return rule.type === "fixed_date"
    ? endOfDayMyt(rule.date)
    : endOfDayMyt(addDaysToDateString(mytDateString(issuedAt), rule.days));
}

// days_after_claim は Claim するまで確定しないので null を返す。
export function computeSpendingExpiry(
  rule: ExpiryRule,
  base: { issuedAt: Date; claimedAt: Date | null },
): Date | null {
  switch (rule.type) {
    case "fixed_date":
      return endOfDayMyt(rule.date);
    case "days_after_issuance":
      return endOfDayMyt(addDaysToDateString(mytDateString(base.issuedAt), rule.days));
    case "days_after_claim":
      return base.claimedAt ? endOfDayMyt(addDaysToDateString(mytDateString(base.claimedAt), rule.days)) : null;
  }
}

export function isExpired(now: Date, expiresAt: Date): boolean {
  return now.getTime() > expiresAt.getTime();
}

export function isExpiringSoon(now: Date, expiresAt: Date, withinDays = 7): boolean {
  const ms = expiresAt.getTime() - now.getTime();
  return ms >= 0 && ms <= withinDays * 24 * 60 * 60 * 1000;
}
