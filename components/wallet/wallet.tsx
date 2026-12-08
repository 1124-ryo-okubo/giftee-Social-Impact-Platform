"use client";

import { useState } from "react";
import type { Credit, Txn } from "../../modules/credits/credits.ts";
import { DEMO_MERCHANTS } from "../../modules/demo/seed.ts";
import type { DemoMerchant } from "../../modules/demo/seed.ts";
import { demoBeneficiaryId, loadDataset, recordAction } from "../../modules/demo/live.ts";
import { DEMO_CONFIG, EMPTY_PROFILE, exceedsMaxBalance, needsKyc, normalizeDigits, pendingGifts, walletTotal } from "../../modules/demo/wallet-config.ts";
import type { WalletProfile } from "../../modules/demo/wallet-config.ts";
import { eligibleBalance } from "../../modules/credits/credits.ts";
import { DUITNOW_BRAND } from "../../modules/brand/brand.ts";
import { logAudit } from "../../modules/audit/audit.ts";
import { formatRM } from "../../modules/money/money.ts";
import { useProgram } from "../demo/ctx.tsx";
import type { Messages } from "../../i18n/index.ts";

type Screen = "msg" | "welcome" | "login" | "otp" | "gift" | "explain" | "kyc_id" | "kyc_details" | "kycwait" | "kycfail" | "register" | "pin" | "decide" | "limit" | "claimed" | "home" | "scan" | "amount" | "pinpay" | "success" | "fail" | "history";
type GroupKey = keyof Messages["sim"]["groups"];
type MerchantKey = keyof Messages["sim"]["merchants"];
type DeclineKey = keyof Messages["sim"]["decline"];

const OWNER: Partial<Record<Screen, "giftee" | "sdk">> = { msg: "giftee", welcome: "giftee", login: "giftee", otp: "giftee", gift: "giftee", explain: "giftee", register: "sdk", pin: "sdk", decide: "sdk", kyc_id: "sdk", kyc_details: "sdk", kycwait: "sdk", kycfail: "sdk", limit: "sdk", claimed: "giftee", home: "sdk", scan: "sdk", amount: "sdk", pinpay: "sdk", success: "sdk", fail: "sdk", history: "sdk" };

const phone = "mx-auto w-full max-w-[380px] overflow-hidden rounded-[28px] border-4 border-ink bg-white shadow-lg";
const field = "mt-1 w-full rounded-[14px] border border-line px-3 py-3 text-base";

export function Wallet({ showOwner = true, compact = false }: { showOwner?: boolean; compact?: boolean }) {
  const p = useProgram();
  const { tt, repo, data, def, brand, user, m, orgName, programName } = p;
  const benKey = user.view === "beneficiary" ? (user.role.en.endsWith("B") ? "demo-b" : "demo-a") : "demo-a";
  const benId = demoBeneficiaryId(def.defaultProgramId, benKey);
  const profileKey = `wallet.${benId}`;
  const profile = repo.getValue<WalletProfile>(profileKey, EMPTY_PROFILE);
  const setProfile = (next: WalletProfile) => repo.setValue(profileKey, next);
  const now = new Date();
  const gifts = pendingGifts(data.wallet, benId, now);
  const [screen, setScreen] = useState<Screen>(() => (profile.registered ? "home" : "msg"));
  const [mobile, setMobile] = useState<string>(DEMO_CONFIG.mobile);
  const [otp, setOtp] = useState("");
  const [err, setErr] = useState("");
  const [name, setName] = useState("Aisha binti Rahman");
  const [ic, setIc] = useState("950314-14-5532");
  const [terms, setTerms] = useState(false);
  const [pin1, setPin1] = useState("");
  const [pin2, setPin2] = useState("");
  const [claimId, setClaimId] = useState<string | null>(null);
  const [claimedSen, setClaimedSen] = useState(0);
  const [failKyc, setFailKyc] = useState(false);
  const [merchant, setMerchant] = useState<DemoMerchant>(DEMO_MERCHANTS[0]);
  const [amount, setAmount] = useState("50");
  const [pinPay, setPinPay] = useState("");
  const [wrongPins, setWrongPins] = useState(0);
  const [lastTxn, setLastTxn] = useState<Txn | null>(null);
  const [lastDecline, setLastDecline] = useState<string | null>(null);
  const accent = brand.accentColor;
  const total = walletTotal(data.wallet, benId, now);
  const gift: Credit | undefined = gifts.find((g) => g.id === claimId) ?? gifts[0];
  const go = (s: Screen) => { setErr(""); setScreen(s); };
  const group = (g: string) => m.sim.groups[g as GroupKey] ?? g;
  const merchantName = (id: string) => m.sim.merchants[id as MerchantKey] ?? id;
  const log = (action: string, detail: string) => logAudit(repo, { programId: def.defaultProgramId, userId: benId, userName: user.name, action, target: benId, detail });

  const btn = (label: string, onClick: () => void, o: { disabled?: boolean; ghost?: boolean; testId?: string } = {}) => (
    <button type="button" disabled={o.disabled} onClick={onClick} data-testid={o.testId} className={`mt-3 w-full rounded-[14px] px-4 py-3 text-base font-semibold disabled:opacity-40 ${o.ghost ? "border border-line bg-white text-ink" : "text-white"}`} style={o.ghost ? undefined : { background: accent }}>{label}</button>
  );

  function claimNow() {
    if (!gift) return;
    setClaimedSen(gift.originalSen);
    recordAction(repo, def.defaultProgramId, { kind: "claim", creditId: gift.id });
    log("credit.claim", `${gift.id} ${formatRM(gift.originalSen)}`);
    go("claimed");
  }
  function afterGiftTap() {
    if (!gift) return;
    setClaimId(gift.id);
    if (!profile.registered) return go("register");
    if (needsKyc(gift.originalSen, profile.tier)) return go("explain");
    go("decide");
  }
  function decide() {
    if (!gift) return;
    if (exceedsMaxBalance(total, gift.originalSen)) return go("limit");
    claimNow();
  }
  function pay() {
    const amountSen = Math.round(Number.parseFloat(amount) * 100);
    if (pinPay !== DEMO_CONFIG.pin) {
      const n = wrongPins + 1; setWrongPins(n); setPinPay("");
      setErr(n >= 3 ? tt("Too many wrong PINs. Please try again later.", "PINの誤りが続きました。しばらくしてからお試しください。") : tt(`Wrong PIN (${n}/3).`, `PINが違います（${n}/3）。`));
      return;
    }
    const key = `pay-${benId}-${Date.now()}`;
    recordAction(repo, def.defaultProgramId, { kind: "pay", key, beneficiaryId: benId, merchantId: `m-${merchant.id}`, mcc: merchant.mcc, amountSen, provider: "success" });
    const after = loadDataset(repo, def.id);
    const txn = after.wallet.txns.find((t) => t.idempotencyKey === key) ?? null;
    setLastTxn(txn); setPinPay(""); setWrongPins(0);
    if (txn && txn.status === "successful") { log("payment.success", `${formatRM(amountSen)} @ ${merchant.id}`); go("success"); }
    else { setLastDecline(txn?.declineCode ?? "NO_CREDIT"); log("payment.declined", `${formatRM(amountSen)} @ ${merchant.id} ${txn?.declineCode ?? ""}`); go("fail"); }
  }

  const amountSen = Math.round((Number.parseFloat(amount) || 0) * 100);
  const usable = eligibleBalance(data.wallet, benId, { now, mcc: merchant.mcc });
  const myTxns = data.wallet.txns.filter((t) => t.beneficiaryId === benId).slice().reverse();
  const myCredits = data.wallet.credits.filter((c) => c.beneficiaryId === benId);

  const header = (title: string, back?: Screen) => (
    <div className="flex items-center gap-2 px-4 py-3 text-white" style={{ background: accent }}>
      {back ? <button type="button" aria-label="back" onClick={() => go(back)} className="text-xl">‹</button> : null}
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-xs font-bold" style={{ color: accent }}>{brand.logoText.slice(0, 3)}</span>
      <span className="font-semibold">{title}</span>
    </div>
  );

  return (
    <div className={compact ? "" : "mt-3"} data-testid="wallet">
      <p className="mb-2 text-center text-xs font-semibold text-muted" data-testid="wallet-demo-label">{tt("View as Beneficiary", "受益者として表示")} · {user.view === "beneficiary" ? user.name : "Beneficiary A"} · {tt("demo", "デモ")}</p>
      <div className={phone}>
        {showOwner && OWNER[screen] ? <p className="bg-sand px-3 py-1 text-center text-[11px] font-semibold text-muted" data-testid="screen-owner">{OWNER[screen] === "giftee" ? "giftee web" : "Soft Space SDK"}</p> : null}
        {header(brand.displayName, screen === "home" || screen === "msg" ? undefined : screen === "history" || screen === "scan" ? "home" : undefined)}
        <div className="min-h-[460px] space-y-3 px-4 py-4 text-ink">
          {screen === "msg" ? <div>
            <div className="rounded-2xl bg-sand p-4 text-sm"><p className="text-xs text-muted">SMS / WhatsApp</p><p className="mt-1"><b>{orgName}</b>: {gifts.length > 0 ? tt(`You have received ${formatRM(gifts[0].originalSen)} of assistance (${programName}). Tap to claim.`, `${formatRM(gifts[0].originalSen)}の支援（${programName}）が届いています。タップして受け取ってください。`) : tt("No new assistance right now.", "現在、新しい支援はありません。")}</p></div>
            {gifts.length === 0 ? <p className="text-sm text-muted">{tt("Ask the organization (dashboard → Issue assistance) to send a gift to this beneficiary.", "組織側（ダッシュボード → 支援を発行）からこの受益者へ支援を送ってください。")}</p> : null}
            {btn(tt("Open gift", "ギフトを開く"), () => go("welcome"), { disabled: gifts.length === 0 && !profile.registered, testId: "open-gift" })}
            {profile.registered ? btn(tt("Go to wallet", "ウォレットへ"), () => go("home"), { ghost: true }) : null}
          </div> : null}
          {screen === "welcome" ? <div><h3 className="text-xl font-bold">{brand.welcomeMessage || tt("Welcome", "ようこそ")}</h3><p className="text-sm text-muted">{brand.beneficiaryMessage}</p>{btn(tt("Continue", "続ける"), () => go("login"), { testId: "welcome-next" })}</div> : null}
          {screen === "login" ? <div><h3 className="text-lg font-bold">{tt("Your mobile number", "携帯電話番号")}</h3><label className="block text-xs font-semibold text-muted">{tt("Mobile", "携帯番号")}<input className={field} value={mobile} onChange={(e) => setMobile(e.target.value)} inputMode="tel" /></label>{err ? <p role="alert" className="text-sm text-red-700">{err}</p> : null}
            {btn(tt("Send code", "コードを送信"), () => { if (normalizeDigits(mobile) !== DEMO_CONFIG.mobileDigits) { setErr(tt("We could not find that number. Check it and try again.", "この番号は見つかりません。確認してください。")); return; } go("otp"); }, { testId: "login-next" })}</div> : null}
          {screen === "otp" ? <div><h3 className="text-lg font-bold">{tt("Enter the 6-digit code", "6桁のコードを入力")}</h3><p className="text-xs text-muted">{tt("Demo code", "デモ用コード")}: {DEMO_CONFIG.otp}</p><input className={field} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" aria-label="OTP" data-testid="otp-input" />{err ? <p role="alert" className="text-sm text-red-700">{err}</p> : null}
            {btn(tt("Verify", "確認"), () => { if (otp !== DEMO_CONFIG.otp) { setErr(tt("Wrong code. Try again.", "コードが違います。もう一度入力してください。")); return; } setOtp(""); go(gifts.length > 0 ? "gift" : "home"); }, { testId: "otp-next" })}</div> : null}
          {screen === "gift" ? <div><h3 className="text-lg font-bold">{tt("Pending assistance", "受け取り待ちの支援")}</h3>
            {gifts.length === 0 ? <p className="text-sm text-muted">{tt("Nothing to claim.", "受け取るものはありません。")}</p> : gifts.map((g) => (
              <div key={g.id} className="rounded-2xl border border-line p-3" data-testid="pending-gift"><p className="text-2xl font-bold tabular-nums">{formatRM(g.originalSen)}</p><p className="text-sm">{programName} · {orgName}</p><p className="text-xs text-muted">{tt("Claim by", "受取期限")} {g.claimDeadline.slice(0, 10)}</p>
                <p className="mt-1 text-xs">{needsKyc(g.originalSen, profile.tier) ? tt("This gift needs a one-time ID check (above RM 250).", "このギフトは1回限りのID確認が必要です（RM250超）。") : tt("No ID check needed.", "ID確認は不要です。")}</p></div>))}
            {btn(tt("Claim", "受け取る"), afterGiftTap, { disabled: gifts.length === 0, testId: "claim-btn" })}</div> : null}
          {screen === "explain" ? <div><h3 className="text-lg font-bold">{tt("A quick ID check", "かんたんなID確認")}</h3><p className="text-sm">{tt(`This gift is ${gift ? formatRM(gift.originalSen) : ""}. Malaysian e-money rules ask us to confirm your ID for any single gift above RM 250. (Demo rule)`, `このギフトは${gift ? formatRM(gift.originalSen) : ""}です。RM250を超える単一ギフトにはID確認が必要です（デモ設定）。`)}</p>
            <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={failKyc} onChange={(e) => setFailKyc(e.target.checked)} />{tt("Simulate a failed ID check", "ID確認の失敗をシミュレート")}</label>
            {btn(tt("Start ID check", "ID確認を始める"), () => go("kyc_id"), { testId: "kyc-start" })}{btn(tt("Later", "あとで"), () => go("home"), { ghost: true })}</div> : null}
          {screen === "kyc_id" ? <div><h3 className="text-lg font-bold">{tt("Photo of MyKad", "MyKadの写真")}</h3><div className="flex h-36 items-center justify-center rounded-2xl border-2 border-dashed border-line text-sm text-muted">{tt("Mock capture — no camera is used", "モック撮影（カメラは使用しません）")}</div>{btn(tt("Capture (mock)", "撮影する（モック）"), () => go("kyc_details"))}</div> : null}
          {screen === "kyc_details" ? <div><h3 className="text-lg font-bold">{tt("Confirm details", "内容の確認")}</h3><p className="text-sm">{name}<br />{ic}</p>{btn(tt("Confirm", "確認する"), () => go("kycwait"), { testId: "kyc-confirm" })}</div> : null}
          {screen === "kycwait" ? <div><h3 className="text-lg font-bold">{tt("Checking your ID…", "ID確認中…")}</h3>{btn(failKyc ? tt("See result", "結果を見る") : tt("Finish check", "確認を完了"), () => { if (failKyc) { go("kycfail"); return; } setProfile({ ...profile, tier: 1 }); log("wallet.kyc_verified", benId); go("decide"); }, { testId: "kyc-finish" })}</div> : null}
          {screen === "kycfail" ? <div><h3 className="text-lg font-bold">{tt("We could not verify your ID", "IDを確認できませんでした")}</h3><p className="text-sm text-muted">{tt("Your gift is kept as pending. Your balance is unchanged.", "ギフトは保留のままです。残高は変わりません。")}</p>{btn(tt("Try again", "もう一度"), () => { setFailKyc(false); go("kyc_id"); })}{btn(tt("Later", "あとで"), () => go("home"), { ghost: true })}</div> : null}
          {screen === "register" ? <div><h3 className="text-lg font-bold">{tt("Basic registration", "基本登録")}</h3>
            <label className="block text-xs font-semibold text-muted">{tt("Full name", "氏名")}<input className={field} value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label className="block text-xs font-semibold text-muted">MyKad<input className={field} value={ic} onChange={(e) => setIc(e.target.value)} /></label>
            <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />{tt("I agree to the wallet terms (demo)", "ウォレット利用規約に同意します（デモ）")}</label>
            {btn(tt("Continue", "続ける"), () => { setProfile({ ...profile, name }); go("pin"); }, { disabled: !name.trim() || !ic.trim() || !terms, testId: "register-next" })}</div> : null}
          {screen === "pin" ? <div><h3 className="text-lg font-bold">{tt("Create a 6-digit PIN", "6桁のPINを作成")}</h3><p className="text-xs text-muted">{tt("Demo: use 123456 so you can pay later. PINs are never stored.", "デモでは後で支払えるよう123456を使ってください。PINは保存されません。")}</p>
            <input className={field} type="password" inputMode="numeric" value={pin1} onChange={(e) => setPin1(e.target.value.replace(/\D/g, "").slice(0, 6))} aria-label="PIN" data-testid="pin-1" />
            <input className={field} type="password" inputMode="numeric" value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, "").slice(0, 6))} aria-label="Confirm PIN" data-testid="pin-2" />
            {err ? <p role="alert" className="text-sm text-red-700">{err}</p> : null}
            {btn(tt("Create PIN", "PINを作成"), () => { if (pin1.length !== 6) { setErr(tt("Enter 6 digits.", "6桁で入力してください。")); return; } if (pin1 !== pin2) { setErr(tt("PINs do not match.", "PINが一致しません。")); return; } if (pin1 !== DEMO_CONFIG.pin) { setErr(tt("Demo: please use 123456.", "デモでは123456を使用してください。")); return; } setProfile({ ...profile, registered: true, pinSet: true, name }); setPin1(""); setPin2(""); log("wallet.register", benId); if (gift && needsKyc(gift.originalSen, 0)) go("explain"); else go("decide"); }, { testId: "pin-next" })}</div> : null}
          {screen === "decide" ? <div><h3 className="text-lg font-bold">{tt("Claim check", "受け取り確認")}</h3><p className="text-sm text-muted">{tt("Checking your account, this gift and the balance limit.", "アカウント・このギフト・残高上限を確認します。")}</p>{btn(tt("Add to wallet", "ウォレットに追加"), decide, { testId: "decide-next" })}</div> : null}
          {screen === "limit" ? <div><h3 className="text-lg font-bold">{tt("Wallet limit reached", "ウォレットの上限に達しました")}</h3><p className="text-sm">{tt(`A wallet can hold up to ${formatRM(DEMO_CONFIG.maxBalanceSen)} (demo setting). The gift stays pending.`, `ウォレットの上限は${formatRM(DEMO_CONFIG.maxBalanceSen)}です（デモ設定）。ギフトは保留のままです。`)}</p>{btn(tt("Back", "戻る"), () => go("home"))}</div> : null}
          {screen === "claimed" ? <div><h3 className="text-lg font-bold" data-testid="claimed-title">{tt("Added to your wallet", "ウォレットに追加しました")}</h3><p className="text-3xl font-bold tabular-nums" data-testid="claimed-amount">{formatRM(claimedSen)}</p>{btn(tt("Go to wallet", "ウォレットへ"), () => go("home"), { testId: "to-home" })}</div> : null}
          {screen === "home" ? <div>
            <p className="text-xs text-muted">{tt("Eligible spending balance", "利用可能な残高")}</p>
            <p className="text-3xl font-bold tabular-nums" data-testid="wallet-balance">{formatRM(total)}</p>
            {gifts.length > 0 ? <button type="button" className="mt-2 w-full rounded-xl bg-amber-50 px-3 py-2 text-left text-sm text-amber-900" onClick={() => go("gift")} data-testid="pending-banner">{tt(`${gifts.length} pending gift(s) — tap to claim`, `受け取り待ちのギフトが${gifts.length}件あります`)}</button> : null}
            <ul className="mt-3 space-y-2">{myCredits.filter((c) => c.claimedAt !== null).map((c) => (
              <li key={c.id} className="rounded-2xl border border-line p-3 text-sm" data-testid="wallet-credit"><div className="flex justify-between"><span className="font-semibold">{programName}</span><span className="tabular-nums">{formatRM(Math.max(0, c.remainingSen - c.reservedSen))}</span></div>
                <p className="text-xs text-muted">{c.allowedGroups === "ANY" ? tt("Any store", "全店舗") : c.allowedGroups.map(group).join(", ")} · {tt("expires", "期限")} {c.spendingExpiry?.slice(0, 10) ?? "-"}</p></li>))}</ul>
            {btn(tt("Scan to pay", "スキャンして支払う"), () => go("scan"), { testId: "scan-btn" })}{btn(tt("History", "履歴"), () => go("history"), { ghost: true })}
            <p className="mt-3 flex items-center justify-center gap-2 text-xs"><span className="rounded px-2 py-0.5 font-bold text-white" style={{ background: DUITNOW_BRAND.color }}>{DUITNOW_BRAND.name}</span></p></div> : null}
          {screen === "scan" ? <div><h3 className="text-lg font-bold">{tt("Scan the store's DuitNow QR", "店舗のDuitNow QRをスキャン")}</h3><p className="text-xs text-muted">{tt("Mock scan — choose a store", "モックスキャン — 店舗を選択")}</p>
            <ul className="space-y-1">{DEMO_MERCHANTS.map((x) => <li key={x.id}><button type="button" className={`w-full rounded-xl border px-3 py-2 text-left text-sm ${merchant.id === x.id ? "border-ink bg-sand" : "border-line"}`} onClick={() => setMerchant(x)} data-testid={`merchant-${x.id}`}>{merchantName(x.id)} <span className="text-xs text-muted">MCC {x.mcc ?? "?"}</span></button></li>)}</ul>
            {btn(tt("Continue", "続ける"), () => go("amount"), { testId: "scan-next" })}</div> : null}
          {screen === "amount" ? <div><h3 className="text-lg font-bold">{merchantName(merchant.id)}</h3><label className="block text-xs font-semibold text-muted">{tt("Amount (RM)", "金額（RM）")}<input className={field} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} data-testid="pay-amount" /></label>
            <p className="text-xs text-muted">{tt("Usable at this store", "この店舗で使える残高")}: {formatRM(usable)}</p>
            {btn(tt("Pay", "支払う"), () => go("pinpay"), { disabled: amountSen <= 0, testId: "amount-next" })}</div> : null}
          {screen === "pinpay" ? <div><h3 className="text-lg font-bold">{tt("Enter PIN", "PINを入力")}</h3><p className="text-xs text-muted">{formatRM(amountSen)} · {merchantName(merchant.id)} · {tt("Demo PIN", "デモPIN")} {DEMO_CONFIG.pin}</p><input className={field} type="password" inputMode="numeric" value={pinPay} onChange={(e) => setPinPay(e.target.value.replace(/\D/g, "").slice(0, 6))} aria-label="PIN" data-testid="pay-pin" />{err ? <p role="alert" className="text-sm text-red-700">{err}</p> : null}{btn(tt("Confirm payment", "支払いを確定"), pay, { disabled: pinPay.length !== 6 || wrongPins >= 3, testId: "pay-confirm" })}</div> : null}
          {screen === "success" && lastTxn ? <div><h3 className="text-lg font-bold" data-testid="pay-success">{tt("Payment successful", "支払いが完了しました")}</h3><p className="text-3xl font-bold tabular-nums">{formatRM(lastTxn.amountSen)}</p><p className="text-sm">{merchantName(merchant.id)} · {lastTxn.id}</p><p className="text-xs text-muted">{tt("New balance", "残高")}: {formatRM(total)}</p>{btn(tt("Done", "完了"), () => go("home"), { testId: "pay-done" })}</div> : null}
          {screen === "fail" ? <div><h3 className="text-lg font-bold" data-testid="pay-fail">{tt("Payment declined", "支払いは承認されませんでした")}</h3><p className="text-sm">{m.sim.decline[(lastDecline ?? "NO_CREDIT") as DeclineKey] ?? lastDecline}</p><p className="text-xs text-muted">{m.sim.balanceUnchanged}</p>{btn(tt("Back to wallet", "ウォレットへ戻る"), () => go("home"))}</div> : null}
          {screen === "history" ? <div><h3 className="text-lg font-bold">{tt("History", "履歴")}</h3>{myTxns.length === 0 ? <p className="text-sm text-muted">{tt("No payments yet.", "支払い履歴はありません。")}</p> : <ul className="space-y-1 text-sm">{myTxns.slice(0, 20).map((t) => <li key={t.id} className="flex justify-between rounded-xl border border-line px-3 py-2"><span>{t.at.slice(0, 10)} · {t.status}</span><span className="tabular-nums">{formatRM(t.amountSen)}</span></li>)}</ul>}{btn(tt("Back", "戻る"), () => go("home"), { ghost: true })}</div> : null}
        </div>
      </div>
    </div>
  );
}
