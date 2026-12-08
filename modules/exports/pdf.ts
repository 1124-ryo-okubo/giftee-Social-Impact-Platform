// 手書き PDF 生成（外部ライブラリなし）。A4・表紙・ヘッダー/フッター・ページ番号・表・棒グラフ。
// 日本語は非埋め込みの CID フォント（HeiseiKakuGo-W5 / UniJIS-UCS2-H）で出力する。
// 制約: 日本語の字形は閲覧環境のフォントに依存する（Adobe Reader・macOS・iOS・Windows の標準環境では表示される）。
import type { Cell, Column, RenderedDoc } from "../reports/types.ts";
import { formatRM } from "../money/money.ts";

const W = 595, H = 842, MX = 40, TOP = 70, BOTTOM = 56;
const USABLE = W - MX * 2;

const isAscii = (ch: string) => ch.charCodeAt(0) >= 0x20 && ch.charCodeAt(0) < 0x7f;
function cw(ch: string, size: number, bold: boolean): number {
  if (!isAscii(ch)) return size * (ch.charCodeAt(0) >= 0xff61 && ch.charCodeAt(0) <= 0xff9f ? 0.5 : 1);
  const k = /[il.,:;'|!]/.test(ch) ? 0.28 : /[mwMW]/.test(ch) ? 0.82 : /[A-Z]/.test(ch) ? 0.68 : /[ ()\[\]\/\-]/.test(ch) ? 0.33 : /\d/.test(ch) ? 0.556 : 0.53;
  return size * k * (bold ? 1.06 : 1);
}
export const textWidth = (s: string, size: number, bold = false) => [...s].reduce((a, c) => a + cw(c, size, bold), 0);

function wrap(s: string, size: number, maxW: number, bold = false): string[] {
  const out: string[] = [];
  for (const para of s.split("\n")) {
    let line = "", w = 0;
    for (const ch of para) {
      const cwid = cw(ch, size, bold);
      if (w + cwid > maxW && line) {
        // 英単語の途中で切らない（直前のスペースまで戻す）
        const sp = isAscii(ch) ? line.lastIndexOf(" ") : -1;
        if (sp > 0) { out.push(line.slice(0, sp)); line = line.slice(sp + 1); w = textWidth(line, size, bold); } else { out.push(line); line = ""; w = 0; }
      }
      if (!(line === "" && ch === " ")) { line += ch; w += cwid; }
    }
    out.push(line);
  }
  return out;
}
function fit(s: string, size: number, maxW: number, bold = false): string {
  if (textWidth(s, size, bold) <= maxW) return s;
  let o = "";
  for (const ch of s) { if (textWidth(o + ch + "…", size, bold) > maxW) break; o += ch; }
  return o + "…";
}

const hex = (c: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(c) ?? ["", "397D71"]; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (v / 255).toFixed(3)).join(" "); };
const latin = (s: string) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
// 埋め込みフォントがあるときは Identity-H（GID を直接指定）、ないときは UCS2 + 非埋め込み CID フォント。
export interface CjkFont { data: Uint8Array; gid: Record<string, number> }
let EMBED: CjkFont | null = null;
const u16 = (s: string) => [...s].map((c) => { const cp = c.codePointAt(0)!; if (EMBED) return (EMBED.gid[String(cp)] ?? EMBED.gid["12288"] ?? 0).toString(16).padStart(4, "0").toUpperCase(); if (cp > 0xffff) return "FFFD"; return cp.toString(16).padStart(4, "0").toUpperCase(); }).join("");

class Page {
  ops: string[] = [];
  text(x: number, y: number, s: string, size: number, o: { bold?: boolean; color?: string; align?: "l" | "r" | "c"; w?: number } = {}) {
    const bold = !!o.bold;
    const tw = textWidth(s, size, bold);
    let px = x;
    if (o.align === "r") px = x + (o.w ?? 0) - tw; else if (o.align === "c") px = x + ((o.w ?? 0) - tw) / 2;
    const runs: { cjk: boolean; t: string }[] = [];
    for (const ch of s) { const cjk = !isAscii(ch); const last = runs[runs.length - 1]; if (last && last.cjk === cjk) last.t += ch; else runs.push({ cjk, t: ch }); }
    this.ops.push(`BT ${hex(o.color ?? "#1F2937")} rg`);
    let cx = px;
    for (const r of runs) {
      const font = r.cjk ? "/F3" : bold ? "/F2" : "/F1";
      this.ops.push(`${font} ${size} Tf 1 0 0 1 ${cx.toFixed(2)} ${y.toFixed(2)} Tm ${r.cjk ? `<${u16(r.t)}>` : `(${latin(r.t)})`} Tj`);
      cx += textWidth(r.t, size, bold);
    }
    this.ops.push("ET");
  }
  rect(x: number, y: number, w: number, h: number, fill: string | null, stroke: string | null = null) {
    this.ops.push(`${fill ? hex(fill) + " rg " : ""}${stroke ? hex(stroke) + " RG 0.5 w " : ""}${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${fill && stroke ? "B" : fill ? "f" : "S"}`);
  }
  line(x1: number, y1: number, x2: number, y2: number, color = "#D1D5DB") { this.ops.push(`${hex(color)} RG 0.5 w ${x1} ${y1} m ${x2} ${y2} l S`); }
}

function fmtCell(c: Cell, col: Column): string {
  if (c === null || c === undefined) return "-";
  if (typeof c === "number") return col.type === "money" ? formatRM(Math.round(c)) : col.type === "rate" ? `${(c * 100).toFixed(1)}%` : String(c);
  return c;
}

export function layout(doc: RenderedDoc): Page[] {
  const pages: Page[] = [];
  let p = new Page(); pages.push(p);
  let y = H - TOP;
  const color = doc.color;
  const newPage = () => { p = new Page(); pages.push(p); y = H - TOP; };
  const ensure = (h: number) => { if (y - h < BOTTOM) newPage(); };
  const cover = doc.elements[0]?.kind === "cover" ? doc.elements[0] : null;

  if (cover) {
    if (cover.design === "band") p.rect(0, H - 260, W, 260, cover.color);
    p.rect(MX, H - 120, 52, 52, cover.design === "band" ? "#FFFFFF" : cover.color);
    p.text(MX, H - 103, cover.logoText.slice(0, 3), 18, { bold: true, color: cover.design === "band" ? cover.color : "#FFFFFF", align: "c", w: 52 });
    p.text(MX + 64, H - 92, cover.org, 12, { bold: true, color: cover.design === "band" ? "#FFFFFF" : "#1F2937" });
    let ty = H - 190;
    for (const l of wrap(cover.title, 26, USABLE, true)) { p.text(MX, ty, l, 26, { bold: true, color: cover.design === "band" ? "#FFFFFF" : cover.color }); ty -= 32; }
    if (cover.subtitle) p.text(MX, ty, fit(cover.subtitle, 13, USABLE), 13, { color: cover.design === "band" ? "#FFFFFF" : "#4B5563" });
    let iy = H - 320;
    const info: [string, string][] = [[doc.lang === "ja" ? "プログラム" : "Program", cover.program], [doc.lang === "ja" ? "対象期間" : "Period", cover.period], [doc.lang === "ja" ? "作成日時" : "Generated", cover.generated], [doc.lang === "ja" ? "作成者" : "Prepared by", cover.author]];
    if (cover.sponsor) info.push([doc.lang === "ja" ? "協賛" : "Sponsor", cover.sponsor]);
    for (const [k, v] of info) { p.text(MX, iy, k, 9, { color: "#6B7280" }); p.text(MX + 110, iy, fit(v, 11, USABLE - 110), 11); iy -= 22; }
    iy -= 10;
    p.text(MX, iy, doc.lang === "ja" ? "データ範囲" : "Data scope", 9, { bold: true, color: "#6B7280" }); iy -= 14;
    for (const s of doc.scope) for (const l of wrap(s, 9, USABLE)) { p.text(MX, iy, l, 9, { color: "#4B5563" }); iy -= 12; }
    p.text(MX, 90, cover.confidential, 9, { color: "#B45309" });
    newPage();
  }

  for (const e of cover ? doc.elements.slice(1) : doc.elements) {
    if (e.kind === "heading") { ensure(40); y -= 8; p.text(MX, y, fit(e.text, 14, USABLE, true), 14, { bold: true, color }); y -= 8; p.line(MX, y, W - MX, y, color); y -= 16; }
    else if (e.kind === "text") { for (const l of wrap(e.text, 10, USABLE)) { ensure(14); p.text(MX, y, l, 10); y -= 14; } y -= 4; }
    else if (e.kind === "notice") {
      const ls = wrap(e.text, 9, USABLE - 16); const h = ls.length * 12 + 12; ensure(h + 6);
      p.rect(MX, y - h + 8, USABLE, h, "#FEF3C7"); let ny = y - 4; for (const l of ls) { p.text(MX + 8, ny, l, 9, { color: "#92400E" }); ny -= 12; } y -= h + 6;
    } else if (e.kind === "kpis") {
      const cols = 3, bw = (USABLE - 16) / cols, bh = 58;
      for (let i = 0; i < e.items.length; i += cols) {
        ensure(bh + 8);
        e.items.slice(i, i + cols).forEach((k, j) => {
          const x = MX + j * (bw + 8);
          p.rect(x, y - bh + 14, bw, bh, "#F3F4F6");
          p.text(x + 8, y - 2, fit(k.label, 8.5, bw - 16), 8.5, { color: "#6B7280" });
          p.text(x + 8, y - 24, fit(k.value, 15, bw - 16, true), 15, { bold: true, color });
          if (k.note) p.text(x + 8, y - 38, fit(k.note, 7.5, bw - 16), 7.5, { color: "#6B7280" });
        });
        y -= bh + 8;
      }
    } else if (e.kind === "chart") {
      const rows = e.rows.slice(0, 14);
      ensure(24 + Math.min(rows.length, 4) * 18);
      p.text(MX, y, fit(e.title, 10, USABLE, true), 10, { bold: true }); y -= 16;
      const max = Math.max(1, ...rows.map((r) => Math.abs(r.value))); const lw = 150, vw = 90, bwMax = USABLE - lw - vw - 8;
      for (const r of rows) {
        ensure(18);
        p.text(MX, y, fit(r.label, 9, lw - 6), 9);
        p.rect(MX + lw, y - 2, Math.max(1, (Math.abs(r.value) / max) * bwMax), 10, r.value < 0 ? "#B91C1C" : color);
        p.text(MX + lw + bwMax + 8, y, fit(r.display, 9, vw), 9, { color: "#374151" });
        y -= 16;
      }
      y -= 6;
    } else if (e.kind === "table") {
      const cols = e.columns;
      const cells = (r: Cell[]) => r.map((c, i) => fmtCell(c, cols[i]));
      const all = [cols.map((c) => c.label), ...e.rows.map(cells), ...(e.totals ? [cells(e.totals)] : [])];
      const nat = cols.map((_, i) => Math.min(190, Math.max(...all.slice(0, 60).map((r) => textWidth(r[i] ?? "", 8, false))) + 10));
      const scale = Math.min(1, USABLE / nat.reduce((a, b) => a + b, 0));
      const widths = nat.map((n) => n * scale);
      const extra = USABLE - widths.reduce((a, b) => a + b, 0);
      widths[0] += Math.max(0, extra); // 余白は先頭列に回す
      const drawHead = () => {
        ensure(30); p.rect(MX, y - 4, USABLE, 16, color); let x = MX;
        cols.forEach((c, i) => { p.text(x + 4, y, fit(c.label, 8, widths[i] - 8, true), 8, { bold: true, color: "#FFFFFF", align: c.type === "text" ? "l" : "r", w: widths[i] - 8 }); x += widths[i]; });
        y -= 18;
      };
      ensure(50); p.text(MX, y, fit(e.title, 10, USABLE, true), 10, { bold: true }); y -= 14; drawHead();
      const drawRow = (r: Cell[], bold: boolean, shade: boolean) => {
        if (y - 14 < BOTTOM) { newPage(); drawHead(); }
        if (shade) p.rect(MX, y - 4, USABLE, 14, "#F3F4F6");
        let x = MX; cells(r).forEach((s, i) => { p.text(x + 4, y, fit(s, 8, widths[i] - 8, bold), 8, { bold, align: cols[i].type === "text" ? "l" : "r", w: widths[i] - 8 }); x += widths[i]; });
        y -= 14;
      };
      e.rows.forEach((r, i) => drawRow(r, false, i % 2 === 1));
      if (e.totals) drawRow(e.totals, true, true);
      y -= 10;
    }
  }
  const total = pages.length;
  pages.forEach((pg, i) => {
    if (i === 0 && cover) return;
    pg.text(MX, H - 32, fit(doc.header || doc.title, 8, USABLE - 100), 8, { color: "#6B7280" });
    pg.line(MX, H - 38, W - MX, H - 38);
    pg.line(MX, 40, W - MX, 40);
    pg.text(MX, 28, fit(doc.footer, 8, USABLE - 100), 8, { color: "#6B7280" });
    pg.text(MX, 28, `${i + 1} / ${total}`, 8, { color: "#6B7280", align: "r", w: USABLE });
  });
  return pages;
}

export const pageCount = (doc: RenderedDoc) => layout(doc).length;
const latin1 = (t: string) => { const b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i) & 0xff; return b; };

export function toPdf(doc: RenderedDoc, font: CjkFont | null = null): Uint8Array {
  EMBED = font;
  try { return build(doc, font); } finally { EMBED = null; }
}

function build(doc: RenderedDoc, font: CjkFont | null): Uint8Array {
  const pages = layout(doc);
  const objs: (string | { head: string; bin: Uint8Array })[] = [];
  const add = (s: string | { head: string; bin: Uint8Array }) => { objs.push(s); return objs.length; };
  const catalog = add(""), pagesObj = add("");
  const f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  let f3: number;
  if (font) {
    const file = add({ head: `<< /Subtype /OpenType /Length ${font.data.length} >>`, bin: font.data });
    const desc = add(`<< /Type /FontDescriptor /FontName /NotoSansJP-Subset /Flags 4 /FontBBox [-1002 -549 1000 1323] /ItalicAngle 0 /Ascent 1160 /Descent -288 /CapHeight 733 /StemV 80 /FontFile3 ${file} 0 R >>`);
    const cid = add(`<< /Type /Font /Subtype /CIDFontType0 /BaseFont /NotoSansJP-Subset /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${desc} 0 R /DW 1000 >>`);
    f3 = add(`<< /Type /Font /Subtype /Type0 /BaseFont /NotoSansJP-Subset /Encoding /Identity-H /DescendantFonts [${cid} 0 R] >>`);
  } else {
    const desc = add("<< /Type /FontDescriptor /FontName /HeiseiKakuGo-W5 /Flags 4 /FontBBox [-92 -250 1010 922] /ItalicAngle 0 /Ascent 752 /Descent -271 /CapHeight 737 /StemV 114 >>");
    const cid = add(`<< /Type /Font /Subtype /CIDFontType0 /BaseFont /HeiseiKakuGo-W5 /CIDSystemInfo << /Registry (Adobe) /Ordering (Japan1) /Supplement 2 >> /FontDescriptor ${desc} 0 R /DW 1000 >>`);
    f3 = add(`<< /Type /Font /Subtype /Type0 /BaseFont /HeiseiKakuGo-W5-UniJIS-UCS2-H /Encoding /UniJIS-UCS2-H /DescendantFonts [${cid} 0 R] >>`);
  }
  const kids: number[] = [];
  const info = add(`<< /Title <FEFF${[...doc.title].map((c) => (c.codePointAt(0)! > 0xffff ? 0xfffd : c.codePointAt(0)!).toString(16).padStart(4, "0")).join("")}> /Producer (giftee Social Impact Platform demo) >>`);
  for (const pg of pages) {
    const stream = pg.ops.join("\n");
    const c = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R /F3 ${f3} 0 R >> >> /Contents ${c} 0 R >>`));
  }
  objs[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objs[pagesObj - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;
  const chunks: Uint8Array[] = []; let len = 0; const push = (b: Uint8Array) => { chunks.push(b); len += b.length; };
  push(latin1("%PDF-1.6\n")); const offs: number[] = [];
  objs.forEach((o, i) => {
    offs.push(len);
    if (typeof o === "string") push(latin1(`${i + 1} 0 obj\n${o}\nendobj\n`));
    else { push(latin1(`${i + 1} 0 obj\n${o.head}\nstream\n`)); push(o.bin); push(latin1("\nendstream\nendobj\n")); }
  });
  const xref = len;
  push(latin1(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
  const out = new Uint8Array(len); let p = 0; for (const c of chunks) { out.set(c, p); p += c.length; }
  return out;
}
