import type { Cell, Column, RenderedDoc } from "../reports/types.ts";

// 金額は sen 整数で保持しているので、CSV/XLSX では RM（小数2桁）に直す。
export function cellValue(c: Cell, col: Column): string | number | null {
  if (c === null || c === undefined) return null;
  if (typeof c === "number" && col.type === "money") return Math.round(c) / 100;
  return c;
}

function esc(v: string | number | null): string {
  if (v === null) return "";
  const s = String(v);
  // 式として解釈される先頭文字を無害化（CSV インジェクション対策）
  const safe = /^[=+\-@\t\r]/.test(s) && typeof v === "string" ? `'${s}` : s;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export interface TableElement { id: string; title: string; columns: Column[]; rows: Cell[][]; totals: Cell[] | null }

export function tablesOf(doc: RenderedDoc): TableElement[] {
  return doc.elements.filter((e): e is Extract<typeof e, { kind: "table" }> => e.kind === "table");
}

// UTF-8 BOM 付き（Excel で日本語が文字化けしない）。表ごとに空行で区切る。
export function toCsv(doc: RenderedDoc): string {
  const lines: string[] = [];
  lines.push(esc(doc.title));
  for (const s of doc.scope) lines.push(esc(s));
  lines.push("");
  for (const t of tablesOf(doc)) {
    lines.push(esc(t.title));
    lines.push(t.columns.map((c) => esc(c.label)).join(","));
    for (const r of t.rows) lines.push(r.map((c, i) => esc(cellValue(c, t.columns[i]))).join(","));
    if (t.totals) lines.push(t.totals.map((c, i) => esc(cellValue(c, t.columns[i]))).join(","));
    lines.push("");
  }
  return "﻿" + lines.join("\r\n");
}
