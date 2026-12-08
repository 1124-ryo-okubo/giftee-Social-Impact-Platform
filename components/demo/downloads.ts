import type { RenderedDoc } from "../../modules/reports/types.ts";
import { toCsv } from "../../modules/exports/csv.ts";
import { toXlsx } from "../../modules/exports/xlsx.ts";
import { toPdf } from "../../modules/exports/pdf.ts";
import type { CjkFont } from "../../modules/exports/pdf.ts";

let fontPromise: Promise<CjkFont | null> | null = null;
// 日本語 PDF 用のフォントサブセット（public/fonts）。取得できない場合は非埋め込みフォントに退避する。
export function loadPdfFont(): Promise<CjkFont | null> {
  fontPromise ??= (async () => {
    try {
      const [f, g] = await Promise.all([fetch("/fonts/noto-sans-jp-subset.otf"), fetch("/fonts/noto-sans-jp-subset.json")]);
      if (!f.ok || !g.ok) return null;
      return { data: new Uint8Array(await f.arrayBuffer()), gid: (await g.json()) as Record<string, number> };
    } catch {
      return null;
    }
  })();
  return fontPromise;
}

export const safeFileName = (s: string) => (s.replace(/[^\p{L}\p{N} ._-]/gu, "").trim().replace(/\s+/g, " ").slice(0, 80) || "report");

export function saveBytes(name: string, bytes: Uint8Array | string, mime: string): void {
  const blob = new Blob([bytes as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function exportDoc(doc: RenderedDoc, format: "pdf" | "xlsx" | "csv", baseName: string): Promise<void> {
  const stamp = doc.generatedAt.slice(0, 10);
  const name = `${safeFileName(baseName)} ${stamp}`;
  if (format === "pdf") saveBytes(`${name}.pdf`, toPdf(doc, await loadPdfFont()), "application/pdf");
  else if (format === "xlsx") saveBytes(`${name}.xlsx`, toXlsx(doc), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  else saveBytes(`${name}.csv`, toCsv(doc), "text/csv;charset=utf-8");
}
