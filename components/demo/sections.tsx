"use client";

import { useEffect, useState } from "react";
import { DEMO_BENEFICIARIES, demoBeneficiaryId, issuanceHeadroom, recordAction, resetProgram } from "../../modules/demo/live.ts";
import { formatRM } from "../../modules/money/money.ts";
import { logAudit, listAudit } from "../../modules/audit/audit.ts";
import { BRANDS, DUITNOW_BRAND, MAX_LOGO_BYTES, contrastWithWhite, defaultBrand, saveBrand, validateBrand } from "../../modules/brand/brand.ts";
import type { BrandProfile } from "../../modules/brand/brand.ts";
import { canDo } from "../../modules/reports/lifecycle.ts";
import { renderReport } from "../../modules/reports/engine.ts";
import type { Report, ReportPeriod, TableId } from "../../modules/reports/types.ts";
import { usersFor, VIEW_RESPONSIBILITY } from "../../modules/dashboard/config.ts";
import type { ViewKind } from "../../modules/dashboard/config.ts";
import { DocView } from "./doc-view.tsx";
import { makeReportContext } from "./report-studio.tsx";
import { blankReport } from "../../modules/reports/lifecycle.ts";
import { useProgram } from "./ctx.tsx";

const inp = "mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm";
const btn = "rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium disabled:opacity-40";
const btnP = "rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white disabled:opacity-40";

export function IssuePanel() {
  const p = useProgram();
  const { tt, repo, data, def, user } = p;
  const [ben, setBen] = useState<(typeof DEMO_BENEFICIARIES)[number]["suffix"]>("demo-a");
  const [amount, setAmount] = useState("200");
  const [msg, setMsg] = useState("");
  const headroom = issuanceHeadroom(data);
  const allowed = (["admin", "program", "platform_admin"] as ViewKind[]).includes(user.view);
  const lastPay = [...data.wallet.txns].reverse().find((t) => t.status === "successful");
  function issue() {
    const sen = Math.round(Number.parseFloat(amount) * 100);
    if (!(sen > 0)) return setMsg(tt("Enter an amount above zero.", "0より大きい金額を入力してください。"));
    if (sen > headroom) return setMsg(tt(`Exceeds received funding. Available to issue: ${formatRM(Math.max(0, headroom))}`, `受領済み原資を超えています。発行可能額: ${formatRM(Math.max(0, headroom))}`));
    const id = `c-live-${Date.now().toString(36)}`;
    recordAction(repo, def.defaultProgramId, { kind: "issue", beneficiaryId: demoBeneficiaryId(def.defaultProgramId, ben), amountSen: sen, creditId: id });
    logAudit(repo, { programId: def.defaultProgramId, userId: user.id, userName: user.name, action: "credit.issue", target: id, detail: `${formatRM(sen)} → ${ben}` });
    setMsg(tt(`Issued ${formatRM(sen)} to ${ben === "demo-a" ? "Beneficiary A" : "Beneficiary B"}.`, `${formatRM(sen)}を${ben === "demo-a" ? "受益者A" : "受益者B"}へ発行しました。`));
  }
  function reverse() {
    if (!lastPay) return;
    const key = lastPay.idempotencyKey;
    recordAction(repo, def.defaultProgramId, { kind: "reverse", payKey: key, amountSen: lastPay.amountSen - lastPay.reversedSen });
    logAudit(repo, { programId: def.defaultProgramId, userId: user.id, userName: user.name, action: "payment.reverse", target: lastPay.id, detail: formatRM(lastPay.amountSen) });
    setMsg(tt("Reversed the latest successful payment.", "直近の成功決済を取り消しました。"));
  }
  return (
    <section className="rounded-2xl border border-line bg-white p-4" aria-labelledby="issue-title" data-testid="issue-panel">
      <h3 id="issue-title" className="text-sm font-semibold">{tt("Issue assistance (demo)", "支援を発行（デモ）")}</h3>
      <p className="text-xs text-muted">{tt("Issuance is capped at confirmed (received) funding. Pledged funds are not issuable.", "発行は受領済み原資が上限です。確約（Pledged）は発行できません。")} {tt("Available", "発行可能額")}: <b>{formatRM(Math.max(0, headroom))}</b></p>
      {!allowed ? <p className="mt-2 text-sm text-muted">{tt("Your role cannot issue assistance.", "このロールは支援を発行できません。")}</p> : (
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <label className="text-xs font-semibold text-muted">{tt("Beneficiary", "受益者")}<select className={inp} value={ben} onChange={(e) => setBen(e.target.value as typeof ben)}>{DEMO_BENEFICIARIES.map((b) => <option key={b.suffix} value={b.suffix}>{b.label}</option>)}</select></label>
          <label className="text-xs font-semibold text-muted">RM<input className={`${inp} w-28`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} data-testid="issue-amount" /></label>
          <button type="button" className={btnP} onClick={issue} data-testid="issue-btn">{tt("Issue", "発行")}</button>
          <button type="button" className={btn} onClick={reverse} disabled={!lastPay} data-testid="reverse-btn">{tt("Reverse latest payment", "直近の決済を取消")}</button>
        </div>
      )}
      {msg ? <p role="status" className="mt-2 text-sm" data-testid="issue-msg">{msg}</p> : null}
    </section>
  );
}

const KIND_TABLE: Record<string, TableId> = { funding: "funding", credits: "credits", beneficiaries: "beneficiaries", transactions: "transactions", expiring: "expiry", reconciliation: "reconciliation" };
export const DRILL_KINDS = Object.keys(KIND_TABLE);

export function DrillDown({ kind }: { kind: string }) {
  const p = useProgram();
  const { tt, data, base, user, policy, locale } = p;
  const [q, setQ] = useState<URLSearchParams | null>(null);
  useEffect(() => setQ(new URLSearchParams(window.location.search)), []);
  const table = KIND_TABLE[kind];
  if (!table) return <p>{tt("Unknown detail view.", "不明な明細ビューです。")}</p>;
  if (!q) return null;
  const from = q.get("from"), to = q.get("to");
  const period: ReportPeriod = from && to ? { preset: "custom", from, to } : { preset: "all" };
  const r: Report = { ...blankReport(makeReportContext(p, tt("Detail", "明細"), locale)), period, filters: { region: q.get("region"), mccGroup: (q.get("group") as Report["filters"]["mccGroup"]) || null }, blocks: [{ id: "d", type: "data_table", table }] };
  const doc = renderReport(r, data, p.renderContext());
  return (
    <section>
      <a className="text-sm underline" href={`${base}/overview`}>← {tt("Dashboard", "ダッシュボード")}</a>
      <h2 className="mt-2 text-xl font-bold">{tt("Detail", "明細")}: {kind}</h2>
      <p className="text-xs text-muted">{tt("Same period and filters as the dashboard card you clicked.", "クリックしたダッシュボードカードと同じ期間・フィルターです。")} {doc.scope.join(" / ")} ({user.name})</p>
      {policy.aggregateOnly ? <p className="mt-2 rounded-xl bg-sand px-3 py-2 text-sm">{tt("Your role sees aggregated data only; individual rows are not shown.", "このロールには集計のみが表示され、個別行は表示されません。")}</p> : null}
      <div className="mt-3"><DocView doc={{ ...doc, elements: doc.elements.filter((e) => e.kind !== "cover" && e.kind !== "heading") }} /></div>
    </section>
  );
}

export function BrandStudio() {
  const p = useProgram();
  const { tt, repo, def, user, brand, orgName } = p;
  const editor = (["admin", "platform_admin"] as ViewKind[]).includes(user.view);
  const [scope, setScope] = useState<"org" | "program">("org");
  const [draft, setDraft] = useState<BrandProfile>(brand);
  const [msg, setMsg] = useState("");
  const scoped = (s: "org" | "program"): BrandProfile => {
    const all = repo.list<BrandProfile>(BRANDS);
    const found = all.find((x) => x.programId === (s === "org" ? null : def.defaultProgramId));
    return found ?? { ...(all.find((x) => x.programId === null) ?? defaultBrand(repo.organizationId, def.defaultOrganizationName.en)), id: `brand-${s === "org" ? "org" : def.defaultProgramId}`, programId: s === "org" ? null : def.defaultProgramId };
  };
  useEffect(() => setDraft(scoped(scope)), [scope]);
  const errors = validateBrand(draft);
  const contrast = contrastWithWhite(draft.accentColor);
  function onLogo(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_LOGO_BYTES) return setMsg(tt("Logo must be 200KB or smaller.", "ロゴは200KB以下にしてください。"));
    const rd = new FileReader(); rd.onload = () => setDraft({ ...draft, logoDataUrl: String(rd.result) }); rd.readAsDataURL(f);
  }
  const set = <K extends keyof BrandProfile>(k: K, v: BrandProfile[K]) => setDraft({ ...draft, [k]: v });
  const text = (k: "displayName" | "logoText" | "welcomeMessage" | "beneficiaryMessage" | "reportFooter" | "confidentialityNotice" | "sponsorName", label: string) => (
    <label className="block text-xs font-semibold text-muted">{label}<input className={inp} value={draft[k]} disabled={!editor} onChange={(e) => set(k, e.target.value)} /></label>
  );
  return (
    <section>
      <h2 className="text-xl font-bold">Brand Studio</h2>
      <p className="text-sm text-muted">{tt("Branding changes appearance only. Funding, transactions, MCC rules and expiry are not affected.", "ブランド設定は見た目のみに影響します。資金・取引・MCC・期限には影響しません。")}</p>
      {!editor ? <p className="mt-2 rounded-xl bg-sand px-3 py-2 text-sm">{tt("Only administrators can edit branding.", "ブランドを編集できるのは管理者のみです。")}</p> : null}
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <label className="block text-xs font-semibold text-muted">{tt("Scope", "適用範囲")}<select className={inp} value={scope} onChange={(e) => setScope(e.target.value as "org" | "program")}><option value="org">{tt(`Organization default (${orgName})`, `組織の既定（${orgName}）`)}</option><option value="program">{tt("Program override", "プログラム個別設定")}</option></select></label>
          {text("displayName", tt("Display name", "表示名"))}{text("logoText", tt("Logo initials", "ロゴ頭文字"))}
          <label className="block text-xs font-semibold text-muted">{tt("Logo image (≤200KB)", "ロゴ画像（200KB以下）")}<input type="file" accept="image/png,image/jpeg,image/svg+xml" disabled={!editor} onChange={(e) => onLogo(e.target.files?.[0])} className="mt-1 block text-sm" /></label>
          <label className="block text-xs font-semibold text-muted">{tt("Accent colour", "アクセントカラー")}<input type="color" className="mt-1 block h-10 w-20" value={/^#[0-9a-f]{6}$/i.test(draft.accentColor) ? draft.accentColor : "#397D71"} disabled={!editor} onChange={(e) => set("accentColor", e.target.value)} data-testid="brand-color" /></label>
          {contrast < 4.5 ? <p className="text-xs text-amber-800" data-testid="contrast-warning">{tt(`Low contrast with white text (${contrast.toFixed(1)}:1). Choose a darker colour for readability.`, `白文字とのコントラストが低いです（${contrast.toFixed(1)}:1）。読みやすさのため濃い色を選んでください。`)}</p> : null}
          {text("welcomeMessage", tt("Welcome message", "ウェルカムメッセージ"))}{text("beneficiaryMessage", tt("Beneficiary message", "受益者向けメッセージ"))}{text("reportFooter", tt("Report footer", "レポートのフッター"))}{text("confidentialityNotice", tt("Confidentiality notice", "機密表記"))}{text("sponsorName", tt("Sponsor name", "協賛名"))}
          {errors.length > 0 ? <ul role="alert" className="text-sm text-red-700">{errors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
          <div className="flex gap-2"><button type="button" className={btnP} disabled={!editor || errors.length > 0} data-testid="brand-save" onClick={() => { try { saveBrand(repo, draft); logAudit(repo, { programId: def.defaultProgramId, userId: user.id, userName: user.name, action: "brand.save", target: draft.id, detail: scope }); setMsg(tt("Saved.", "保存しました。")); } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); } }}>{tt("Save", "保存")}</button>
            <button type="button" className={btn} disabled={!editor} onClick={() => { for (const b of repo.list<BrandProfile>(BRANDS)) repo.remove(BRANDS, b.id); setMsg(tt("Reset to default.", "既定に戻しました。")); }}>{tt("Reset", "リセット")}</button></div>
          {msg ? <p role="status" className="text-sm">{msg}</p> : null}
        </div>
        <div className="space-y-3">
          <div className="rounded-2xl border border-line bg-white p-4"><p className="mb-2 text-xs font-semibold text-muted">{tt("Wallet preview", "ウォレットのプレビュー")}</p>
            <div className="overflow-hidden rounded-2xl border border-line"><div className="flex items-center gap-2 px-4 py-3 text-white" style={{ background: draft.accentColor }}>{draft.logoDataUrl ? <img src={draft.logoDataUrl} alt="" className="h-8 w-8 rounded bg-white object-contain" /> : <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-xs font-bold" style={{ color: draft.accentColor }}>{draft.logoText.slice(0, 3)}</span>}<b>{draft.displayName}</b></div>
              <div className="p-4 text-sm"><b>{draft.welcomeMessage}</b><p className="text-muted">{draft.beneficiaryMessage}</p><p className="mt-3"><span className="rounded px-2 py-0.5 text-xs font-bold text-white" style={{ background: DUITNOW_BRAND.color }}>{DUITNOW_BRAND.name}</span> <span className="text-xs text-muted">{tt("Locked: not changed by branding", "固定表示（ブランド設定では変更不可）")}</span></p></div></div></div>
          <div className="rounded-2xl border border-line bg-white p-4"><p className="mb-2 text-xs font-semibold text-muted">{tt("Report cover preview", "レポート表紙のプレビュー")}</p>
            <div className="rounded-xl p-4 text-white" style={{ background: draft.accentColor }}><b>{draft.displayName}</b><p className="text-lg font-bold">{tt("Sample report", "サンプルレポート")}</p><p className="text-xs">{draft.confidentialityNotice}</p></div><p className="mt-1 text-xs text-muted">{draft.reportFooter}</p></div>
        </div>
      </div>
    </section>
  );
}

export function AuditLog() {
  const { tt, repo, def, user } = useProgram();
  const ok = (["admin", "auditor", "finance", "platform_admin"] as ViewKind[]).includes(user.view);
  if (!ok) return <p className="rounded-xl bg-sand px-3 py-2 text-sm" data-testid="audit-denied">{tt("Your role cannot view the audit log.", "このロールは監査ログを閲覧できません。")}</p>;
  const rows = listAudit(repo, def.defaultProgramId);
  return (
    <section><h2 className="text-xl font-bold">{tt("Audit log", "監査ログ")}</h2>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-white"><table className="w-full text-sm"><thead className="bg-surface text-left text-xs text-muted"><tr><th className="p-2">{tt("When", "日時")}</th><th>{tt("User", "ユーザー")}</th><th>{tt("Action", "操作")}</th><th>{tt("Target", "対象")}</th><th>{tt("Detail", "詳細")}</th></tr></thead>
        <tbody>{rows.length === 0 ? <tr><td colSpan={5} className="p-3 text-muted">{tt("No entries yet.", "まだ記録はありません。")}</td></tr> : rows.map((a) => <tr key={a.id} className="border-t border-line"><td className="p-2">{a.at.slice(0, 19).replace("T", " ")}</td><td>{a.userName}</td><td>{a.action}</td><td>{a.target}</td><td>{a.detail}</td></tr>)}</tbody></table></div></section>
  );
}

export function UsersPage() {
  const { tt, def, locale } = useProgram();
  const users = usersFor(def.businessModelId);
  const acts: [Parameters<typeof canDo>[1], string, string][] = [["create", "Create", "作成"], ["edit", "Edit draft", "下書き編集"], ["submit", "Submit", "提出"], ["approve", "Approve", "承認"], ["publish", "Publish", "公開"], ["export", "Export published", "公開版出力"], ["share", "Share", "共有"]];
  return (
    <section><h2 className="text-xl font-bold">{tt("Users & permissions", "ユーザーと権限")}</h2>
      <p className="text-sm text-muted">{tt("Demo users only. Permissions are evaluated by the same rules the Report Studio enforces.", "デモユーザーです。権限はReport Studioが実際に適用する同じルールで判定しています。")}</p>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-white"><table className="w-full text-sm"><thead className="bg-surface text-left text-xs text-muted"><tr><th className="p-2">{tt("User", "ユーザー")}</th><th>{tt("Role", "ロール")}</th>{acts.map(([, en, ja]) => <th key={en}>{tt(en, ja)}</th>)}</tr></thead>
        <tbody>{users.map((u) => <tr key={u.id} className="border-t border-line align-top"><td className="p-2">{u.name}</td><td>{u.role[locale]}<br /><span className="text-xs text-muted">{VIEW_RESPONSIBILITY[u.view][locale]}</span></td>
          {acts.map(([a, en]) => { const st = a === "approve" ? "under_review" : a === "publish" ? "approved" : a === "submit" || a === "edit" ? "draft" : a === "export" ? "published" : a === "share" ? "draft" : null; return <td key={en} className="text-center">{canDo(u.view, a, st) ? "✓" : "–"}</td>; })}</tr>)}</tbody></table></div></section>
  );
}

export function ResetDemo() {
  const { tt, repo, def } = useProgram();
  return <button type="button" className={btn} data-testid="demo-reset" onClick={() => { resetProgram(repo, def.defaultProgramId); }}>{tt("Reset demo actions", "デモ操作をリセット")}</button>;
}
