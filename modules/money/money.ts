// 金額は整数の sen で保持する（PRD §26）。float で残高計算しない。
export type Sen = number;

export function assertSen(value: number, label = "amount"): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${label} must be an integer number of sen: ${value}`);
  }
}

// 入力は小数点以下2桁までの RM を想定する。表示用の number を sen に変換するときだけ使う。
export function rmToSen(rm: number): Sen {
  const sen = Math.round(rm * 100);
  assertSen(sen);
  return sen;
}

export function senToRm(sen: Sen): number {
  assertSen(sen);
  return sen / 100;
}

export function sumSen(values: readonly Sen[]): Sen {
  return values.reduce((a, b) => a + b, 0);
}

// 料率は basis points（4% = 400）。端数は四捨五入。
export function applyBps(sen: Sen, bps: number): Sen {
  assertSen(sen);
  if (!Number.isInteger(bps) || bps < 0) throw new RangeError(`bps must be a non-negative integer: ${bps}`);
  return Math.round((sen * bps) / 10000);
}

// 通貨は日英どちらの言語でも MYR / RM（PRD §5）。
export function formatRM(sen: Sen): string {
  assertSen(sen);
  const text = new Intl.NumberFormat("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(sen) / 100);
  return `${sen < 0 ? "-" : ""}RM ${text}`;
}
