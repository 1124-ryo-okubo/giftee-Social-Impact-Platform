"use client";

import { useState } from "react";
import { computeMetrics } from "../../modules/metrics/metrics.ts";
import { formatRM } from "../../modules/money/money.ts";
import { renderReport } from "../../modules/reports/engine.ts";
import { reportFromTemplate } from "../../modules/reports/lifecycle.ts";
import { Wallet } from "../wallet/wallet.tsx";
import { DocView } from "./doc-view.tsx";
import { IssuePanel, ResetDemo } from "./sections.tsx";
import { makeReportContext } from "./report-studio.tsx";
import { useProgram } from "./ctx.tsx";

type Mode = "wallet" | "dashboard" | "side" | "report" | "e2e";

function LiveNumbers() {
  const { data, tt } = useProgram();
  const v = computeMetrics(data);
  const items: [string, string][] = [
    [tt("Assistance issued", "発行済み支援"), formatRM(v.assistance_issued ?? 0)], [tt("Net utilization", "純利用額"), formatRM(v.net_utilization ?? 0)],
    [tt("Successful payments", "成功決済数"), String(v.successful_txn_count ?? 0)], [tt("Fee revenue", "手数料収益"), formatRM(v.fee_revenue ?? 0)],
  ];
  return <ul className="grid grid-cols-2 gap-2" data-testid="live-numbers">{items.map(([k, val]) => <li key={k} className="rounded-xl bg-surface p-3"><p className="text-xs text-muted">{k}</p><p className="text-lg font-semibold tabular-nums">{val}</p></li>)}</ul>;
}

function LiveReport() {
  const p = useProgram();
  const r = reportFromTemplate(makeReportContext(p, p.tt("Live program summary", "プログラム概況（ライブ）"), p.locale), "rc03");
  const doc = renderReport(r, p.data, p.renderContext("admin"));
  return <DocView doc={{ ...doc, elements: doc.elements.filter((e) => e.kind !== "cover").slice(0, 6) }} />;
}

const E2E: [string, string, string, string][] = [
  ["1", "Organization issues assistance", "組織が支援を発行", "Use “Issue assistance” (RM200). Funding stays within received amount."],
  ["2", "Beneficiary claims", "受益者が受け取る", "In the wallet: open the gift, verify OTP 316426, register, create PIN 123456 and claim."],
  ["3", "Beneficiary pays at a store", "店舗で支払う", "Scan, choose a supermarket, pay RM50 with PIN 123456."],
  ["4", "Dashboard updates", "ダッシュボードが更新", "Net utilization rises by RM50 and successful payments by 1; the fee is calculated from the fee rate."],
  ["5", "Report reflects the activity", "レポートに反映", "The live report below uses the same data; a published snapshot would stay unchanged."],
];

export function DemoStudio() {
  const p = useProgram();
  const { tt, user } = p;
  const [mode, setMode] = useState<Mode>("e2e");
  const [step, setStep] = useState(0);
  const [owner, setOwner] = useState(true);
  const modes: [Mode, string, string][] = [["wallet", "Wallet only", "ウォレットのみ"], ["dashboard", "Dashboard only", "ダッシュボードのみ"], ["side", "Wallet + Dashboard", "ウォレット＋ダッシュボード"], ["report", "Wallet + Report", "ウォレット＋レポート"], ["e2e", "End-to-End Presentation", "エンドツーエンド"]];
  const wallet = <Wallet showOwner={owner} compact />;
  const live = <div className="space-y-3"><IssuePanel /><LiveNumbers /></div>;
  return (
    <section>
      <h2 className="text-xl font-bold">{tt("Demo studio", "デモスタジオ")}</h2>
      <p className="text-sm text-muted">{tt("Wallet and organization views share one data store, so actions on one side appear on the other.", "ウォレットと組織側は同じデータを共有しており、片方の操作がもう片方に反映されます。")} {tt("Current user", "現在のユーザー")}: {user.name}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2" role="tablist">
        {modes.map(([k, en, ja]) => <button key={k} role="tab" aria-selected={mode === k} type="button" onClick={() => setMode(k)} className={`rounded-full border px-3 py-1 text-sm ${mode === k ? "border-primary bg-primary text-white" : "border-line bg-white"}`} data-testid={`mode-${k}`}>{tt(en, ja)}</button>)}
        <label className="ml-2 flex items-center gap-1 text-xs"><input type="checkbox" checked={owner} onChange={(e) => setOwner(e.target.checked)} />{tt("Show screen owner labels", "画面オーナー表示")}</label>
        <ResetDemo />
      </div>
      <div className="mt-4">
        {mode === "wallet" ? wallet : null}
        {mode === "dashboard" ? live : null}
        {mode === "side" ? <div className="grid gap-4 lg:grid-cols-2" data-testid="side-by-side"><div>{wallet}</div>{live}</div> : null}
        {mode === "report" ? <div className="grid gap-4 lg:grid-cols-2"><div>{wallet}</div><LiveReport /></div> : null}
        {mode === "e2e" ? (
          <div className="space-y-4">
            <ol className="flex flex-wrap gap-2" aria-label="steps">{E2E.map(([n, en, ja], i) => <li key={n}><button type="button" onClick={() => setStep(i)} className={`rounded-full px-3 py-1 text-xs ${i === step ? "bg-primary text-white" : "bg-sand"}`}>{n}. {tt(en, ja)}</button></li>)}</ol>
            <p className="rounded-xl bg-primary-tint px-4 py-3 text-sm" data-testid="e2e-instruction"><b>{tt(E2E[step][1], E2E[step][2])}</b> — {E2E[step][3]}</p>
            <div className="grid gap-4 lg:grid-cols-2"><div>{wallet}</div><div className="space-y-3">{live}{step >= 4 ? <LiveReport /> : null}</div></div>
            <div className="flex justify-between"><button type="button" className="rounded-xl border border-line bg-white px-3 py-2 text-sm disabled:opacity-40" disabled={step === 0} onClick={() => setStep(step - 1)}>{tt("Back", "戻る")}</button><button type="button" className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white disabled:opacity-40" disabled={step === E2E.length - 1} onClick={() => setStep(step + 1)}>{tt("Next", "次へ")}</button></div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
