// 依存ライブラリなしの棒グラフ。数値は必ずテキストでも表示する（色・長さだけに意味を持たせない）。
export interface BarRow {
  label: string;
  value: number;
  display: string;
  tone?: "primary" | "sage" | "blue" | "sand";
}

const TONE: Record<NonNullable<BarRow["tone"]>, string> = {
  primary: "bg-primary",
  sage: "bg-[#A8C4AE]",
  blue: "bg-[#B8CDDE]",
  sand: "bg-[#E9DCC5]",
};

export function BarList({ title, rows, empty, testId }: { title: string; rows: BarRow[]; empty: string; testId?: string }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  return (
    <section className="rounded-2xl border border-line bg-white p-4" data-testid={testId}>
      <h3 className="text-sm font-semibold">{title}</h3>
      {rows.length === 0 || max === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((r) => (
            <li key={r.label} className="text-sm">
              <div className="flex justify-between gap-3">
                <span>{r.label}</span>
                <span className="tabular-nums font-medium">{r.display}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-[#E3E9E4]" aria-hidden="true">
                <div className={`h-2 rounded-full ${TONE[r.tone ?? "primary"]}`} style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
