// 手書きの XLSX（SpreadsheetML）。型付きセル（数値は数値、金額は RM 書式）。外部ライブラリなし。
import type { Cell, Column, RenderedDoc } from "../reports/types.ts";
import { zip } from "./zip.ts";
import { cellValue, tablesOf } from "./csv.ts";

const xml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
const colName = (i: number) => { let s = ""; for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };

// styles: 0 標準, 1 太字見出し, 2 金額(#,##0.00), 3 件数(#,##0), 4 率(0.0%), 5 タイトル(大)
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;RM&quot;#,##0.00"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF397D71"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

function cellXml(ref: string, v: string | number | null, style: number): string {
  if (v === null || v === "") return style ? `<c r="${ref}" s="${style}"/>` : "";
  if (typeof v === "number") return `<c r="${ref}" s="${style}"><v>${v}</v></c>`;
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
}
const styleFor = (c: Column) => (c.type === "money" ? 2 : c.type === "count" ? 3 : c.type === "rate" ? 4 : 0);

function sheet(rows: { cells: [string | number | null, number][] }[], widths: number[]): string {
  const body = rows.map((r, i) => `<row r="${i + 1}">${r.cells.map(([v, s], j) => cellXml(`${colName(j)}${i + 1}`, v, s)).join("")}</row>`).join("");
  const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${body}</sheetData></worksheet>`;
}
const widthsFor = (cols: Column[], rows: Cell[][]) => cols.map((c, i) => Math.min(48, Math.max(10, c.label.length * 1.6, ...rows.slice(0, 50).map((r) => String(r[i] ?? "").length * 1.2))));
const safeName = (s: string, used: Set<string>) => { let n = s.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 28) || "Sheet"; let k = n, i = 2; while (used.has(k.toLowerCase())) k = `${n.slice(0, 25)} ${i++}`; used.add(k.toLowerCase()); return k; };

export function toXlsx(doc: RenderedDoc): Uint8Array {
  const ja = doc.lang === "ja";
  const used = new Set<string>();
  const sheets: { name: string; xml: string }[] = [];
  // 1) Summary
  const sum: { cells: [string | number | null, number][] }[] = [{ cells: [[doc.title, 5]] }];
  for (const s of doc.scope) sum.push({ cells: [[s, 0]] });
  sum.push({ cells: [[doc.confidential, 0]] }, { cells: [] });
  for (const e of doc.elements) if (e.kind === "kpis") { sum.push({ cells: [[ja ? "指標" : "Metric", 1], [ja ? "値" : "Value", 1], [ja ? "備考" : "Note", 1]] }); for (const k of e.items) sum.push({ cells: [[k.label, 0], [k.value, 0], [k.note, 0]] }); sum.push({ cells: [] }); }
  sheets.push({ name: safeName(ja ? "サマリー" : "Summary", used), xml: sheet(sum, [40, 28, 50]) });
  // 2) 表ごと
  for (const t of tablesOf(doc)) {
    const rows: { cells: [string | number | null, number][] }[] = [{ cells: t.columns.map((c) => [c.label, 1] as [string, number]) }];
    for (const r of t.rows) rows.push({ cells: r.map((c, i) => [cellValue(c, t.columns[i]), styleFor(t.columns[i])] as [string | number | null, number]) });
    if (t.totals) rows.push({ cells: t.totals.map((c, i) => [cellValue(c, t.columns[i]), styleFor(t.columns[i])] as [string | number | null, number]) });
    sheets.push({ name: safeName(t.title, used), xml: sheet(rows, widthsFor(t.columns, t.rows)) });
  }
  // 3) 指標定義
  const defs: { cells: [string | number | null, number][] }[] = [{ cells: (ja ? ["指標", "値", "定義", "計算式", "集計基準"] : ["Metric", "Value", "Definition", "Formula", "Basis"]).map((h) => [h, 1] as [string, number]) }];
  for (const m of doc.metricRows) defs.push({ cells: [[m.name, 0], [m.unit === "money" && m.value !== null ? m.value / 100 : m.value, m.unit === "money" ? 2 : m.unit === "rate" ? 4 : 3], [m.definition, 0], [m.formula, 0], [m.basis, 0]] });
  sheets.push({ name: safeName(ja ? "指標定義" : "Definitions", used), xml: sheet(defs, [28, 16, 50, 36, 30]) });
  // 4) 注記
  const notes: { cells: [string | number | null, number][] }[] = [{ cells: [[ja ? "注記・制約" : "Notes & limitations", 1]] }, ...doc.warnings.map((w) => ({ cells: [[w, 0]] as [string, number][] }))];
  sheets.push({ name: safeName(ja ? "注記" : "Notes", used), xml: sheet(notes, [100]) });

  const files = [
    { name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>` },
    { name: "_rels/.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: "xl/workbook.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>` },
    { name: "xl/_rels/workbook.xml.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: "xl/styles.xml", data: STYLES },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: s.xml })),
  ];
  return zip(files);
}
