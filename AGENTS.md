# AGENTS.md

giftee Social Impact Platform のインタラクティブ Web デモを構築するリポジトリ。
Cursor / Claude Code 共通の指示。要件の正本は `docs/PRD.md`（Master PRD v1.0）。

## 最初に読むもの
1. `docs/PRD.md`（要件。§1 の優先順位: 本PRD > Business Strategy > NQR HTML > 合理的仮説）
2. `.cursor/rules/`（常に優先して従う）
3. `reference/`（NQR プロトタイプ HTML・Business Strategy。**上書き禁止**）

## 成果物
- 成果物は **Next.js アプリとして公開 URL（Vercel）で動くもの**。単体の HTML ファイルは成果物にしない。
- `reference/national-qr-prototype.html` は参照元。iframe 埋め込みや HTML の流用はせず、React で再実装する（`.cursor/rules/50-wallet-prototype.mdc`）。
- 各 Phase の終わりに、プレビュー or 本番 URL で動作確認できる状態にする。

## 進め方
- PRD §42 の Phase 順に進める。画面数より End-to-End フローの動作を優先する。
- 各 Phase は「動く」状態で終える。設計書だけで終わらない。
- 仮定は明示する。参照できなかった資料を確認済みとして扱わない。
- 実装・動作確認していない機能を完成と報告しない（PRD §46）。

## ブートストラップ（初回のみ）
ルート直下に Next.js が未作成の場合、最初に作る。
`create-next-app` は docs/ 等があると競合するため、一時ディレクトリに生成して統合する。
スタックは PRD §37（Next.js / TypeScript / Tailwind / shadcn/ui / Lucide / Recharts / React Hook Form / Zod / TanStack Table / next-intl / Vitest / Playwright）。**DB は使わない**（Prisma/SQLite なし）。データはダミーで、固定シードから生成する TypeScript と、localStorage に保存する共通ストアで持つ。Repository 層経由でのみアクセスする（ADR 0001）。
ディレクトリ構成は PRD §39 に従い、ルート直下に `app/`, `components/`, `modules/`, `integrations/`, `i18n/`, `tests/` を置く（`prisma/` は作らない）。

## 実装済みの中核ロジック（`modules/`、npm 不要で検証済み）
- `money`（整数 sen・RM 表示・料率）、`mcc`（MCC マスター・判定・ポリシー階層）、`expiry`（MYT の期限計算）、`credits`（支援枠ごとの残高・Claim・決済・Pending・返戻・失効・追記型台帳・冪等性）、`finance`（原資集計・手数料・ポイント換算）。
- 画面から使う側は、これらの関数を呼ぶだけにする。残高・判定・手数料を画面側で再実装しない。
- 制約: 相対 import は `.ts` 拡張子付き、型は `import type`、`enum` と `namespace` は使わない（Node の型除去だけで `node --test` が動くため）。Next.js 側の tsconfig には `allowImportingTsExtensions: true` が必要。
- テスト: `node --test "modules/**/*.test.ts"`（現在 41件）。Vitest 導入後も、このテストは同じ内容で通ること。
- 追加済み: `catalog`（7モデル・65ユースケース、EN/JA）、`demo/seed`（固定シードの受益者ウォレット）、`i18n`（en/ja 辞書）、Phase 1 画面（`app/page.tsx` → `components/demo/hub.tsx` + `payment-simulator.tsx`）。テストは 41件。
- Phase 1 の状態: ハブ（モデル選択・ユースケース検索・フロー）と支払シミュレーター（成功／拒否／MCC不明／返戻）が動く。Next.js ビルド自体は未検証（この環境は npm 不可）。最初の Vercel ビルドで確認する。
- 未実装: 組織ダッシュボード、Beneficiary Wallet（NQRの React 移植）、Brand Studio、Repository 層（組織ID分離）、National QR Mock Adapter、Presenter モード、65ユースケースのテンプレート、Vitest/Playwright、localStorage 共通ストア。

## コマンド（ブートストラップ後に package.json へ定義）
- `npm run dev` / `npm run build` / `npm run lint`
- `npm run test`（Vitest）/ `npm run e2e`（Playwright）
- `npm run demo:reset`（ストアをシードから再生成。アプリ内の Demo Reset と同じ処理）

## 報告
- 通常の作業完了: 「できたこと／確認方法／未対応」の3点を日本語で簡潔に。
- 最終納品: PRD §46 の報告項目に従う。
- 共有は公開 URL のみ。仕様・決定事項・ログは Notion または GitHub に集約する。
