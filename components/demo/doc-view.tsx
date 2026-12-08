"use client";

import type { Cell, Column, RenderedDoc } from "../../modules/reports/types.ts";
import { formatRM } from "../../modules/money/money.ts";

function fmt(c: Cell, col: Column): string {
  if (c === null || c === undefined) return "-";
  if (typeof c === "number") return col.type === "money" ? formatRM(Math.round(c)) : col.type === "rate" ? `${(c * 100).toFixed(1)}%` : String(c);
  return c;
}

// 描画済みドキュメントを HTML で表示する（プレビュー・印刷ビュー共通）。PDF/XLSX/CSV と同じ RenderedDoc から作る。
export function DocView({ doc, pages }: { doc: RenderedDoc; pages?: number }) {
  const color = doc.color;
  return (
    <article id="report-print" className="rounded-2xl border border-line bg-white p-5 text-sm" data-testid="report-preview" style={{ borderTop: `4px solid ${color}` }}>
      {doc.elements.map((e, i) => {
        if (e.kind === "cover") {
          return (
            <header key={i} className="mb-5 rounded-xl p-5" style={{ background: e.design === "band" ? e.color : "#f3f4f6", color: e.design === "band" ? "#fff" : "#111827" }}>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-base font-bold" style={{ color: e.color }}>{e.logoText.slice(0, 3)}</span>
                <span className="font-semibold">{e.org}</span>
              </div>
              <h2 className="mt-4 text-2xl font-bold">{e.title}</h2>
              {e.subtitle ? <p className="mt-1 opacity-90">{e.subtitle}</p> : null}
              <dl className="mt-3 grid gap-x-6 text-xs opacity-95 sm:grid-cols-2">
                <div>{e.program}</div><div>{e.period}</div><div>{e.generated}</div><div>{e.author}</div>
                {e.sponsor ? <div>{e.sponsor}</div> : null}
              </dl>
              <ul className="mt-3 text-xs opacity-90">{doc.scope.map((s) => <li key={s}>{s}</li>)}</ul>
              <p className="mt-3 text-xs font-semibold">{e.confidential}</p>
            </header>
          );
        }
        if (e.kind === "heading") return <h3 key={i} className="mt-5 border-b pb-1 text-base font-semibold" style={{ color, borderColor: color }}>{e.text}</h3>;
        if (e.kind === "text") return <p key={i} className="mt-2 whitespace-pre-line leading-relaxed">{e.text}</p>;
        if (e.kind === "notice") return <p key={i} className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">{e.text}</p>;
        if (e.kind === "kpis") {
          return (
            <ul key={i} className="mt-3 grid gap-2 sm:grid-cols-3">
              {e.items.map((k) => (
                <li key={k.id} className="rounded-lg bg-surface p-3" data-testid={`doc-kpi-${k.id}`}>
                  <p className="text-xs text-muted">{k.label}</p>
                  <p className="text-lg font-semibold tabular-nums" style={{ color }}>{k.value}</p>
                  {k.note ? <p className="text-xs text-muted">{k.note}</p> : null}
                </li>
              ))}
            </ul>
          );
        }
        if (e.kind === "chart") {
          const max = Math.max(1, ...e.rows.map((r) => Math.abs(r.value)));
          return (
            <figure key={i} className="mt-3">
              <figcaption className="text-xs font-semibold">{e.title}</figcaption>
              <ul className="mt-1 space-y-1">
                {e.rows.slice(0, 14).map((r) => (
                  <li key={r.label} className="flex items-center gap-2 text-xs">
                    <span className="w-32 shrink-0 truncate">{r.label}</span>
                    <span className="h-3 rounded" style={{ width: `${Math.max(1, (Math.abs(r.value) / max) * 60)}%`, background: r.value < 0 ? "#b91c1c" : color }} />
                    <span className="tabular-nums text-muted">{r.display}</span>
                  </li>
                ))}
              </ul>
            </figure>
          );
        }
        return (
          <div key={i} className="mt-3 overflow-x-auto">
            <p className="text-xs font-semibold">{e.title}</p>
            <table className="mt-1 w-full border-collapse text-xs">
              <thead><tr>{e.columns.map((c) => <th key={c.key} className={`px-2 py-1 font-semibold text-white ${c.type === "text" ? "text-left" : "text-right"}`} style={{ background: color }}>{c.label}</th>)}</tr></thead>
              <tbody>
                {e.rows.map((r, ri) => <tr key={ri} className={ri % 2 ? "bg-surface" : ""}>{r.map((c, ci) => <td key={ci} className={`px-2 py-1 ${e.columns[ci].type === "text" ? "" : "text-right tabular-nums"}`}>{fmt(c, e.columns[ci])}</td>)}</tr>)}
                {e.totals ? <tr className="bg-surface font-semibold">{e.totals.map((c, ci) => <td key={ci} className={`px-2 py-1 ${e.columns[ci].type === "text" ? "" : "text-right tabular-nums"}`}>{fmt(c, e.columns[ci])}</td>)}</tr> : null}
              </tbody>
            </table>
          </div>
        );
      })}
      {doc.warnings.length > 0 ? <ul className="mt-4 list-disc pl-5 text-xs text-muted">{doc.warnings.map((w) => <li key={w}>{w}</li>)}</ul> : null}
      <footer className="mt-5 flex justify-between border-t border-line pt-2 text-xs text-muted"><span>{doc.footer}</span>{pages ? <span>{pages} p.</span> : null}</footer>
    </article>
  );
}
