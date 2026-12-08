# AGENTS.md

giftee Social Impact Platform のインタラクティブ Web デモを構築するリポジトリ。
Cursor / Claude Code 共通の指示。要件の正本は `docs/PRD.md`（Master PRD v1.0）。

## 最初に読むもの
1. `docs/change-requests/`（変更要求。**PRD に優先**。現在 v1.1: ユースケースポータル・組織ダッシュボード・Report Studio）
2. `docs/PRD.md`（要件。§1 の優先順位: 本PRD > Business Strategy > NQR HTML > 合理的仮説）
3. `.cursor/rules/`（常に優先して従う）
4. `reference/`（NQR プロトタイプ HTML・Business Strategy。**上書き禁止**）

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
- テスト: `node --test "modules/**/*.test.ts"`（現在 87件）。Vitest 導入後も、このテストは同じ内容で通ること。
- 追加済み: `catalog`（7モデル・65ユースケース、EN/JA）、`catalog/registry`（Use Case Registry: 分類・既定組織・既定ロール・ワークスペース経路・フィルター）、`demo/seed`、`i18n`（en/ja）。テストは 87件。
- 変更要求 v1.1 の Phase 1（ナビゲーション再設計）: 初期ページ `/` = Use Case Portal（65カード、事業モデル別、検索・4フィルター、Grid/List、お気に入り、最近見た）。カード選択で `/workspace/{organizationId}/programs/{programId}/overview` へ遷移。他組織の ID では「見つかりません」を表示。
- v1.1 Phase 2（一部）: `modules/demo/program-data`（65ユースケースの決定的デモデータ。決済・取消・失効は credits 経由）、`modules/metrics`（Metric Engine: 19指標の定義と集計）、`modules/dashboard/config`（モデル別KPI名・ロール・表示ポリシー）、組織ダッシュボード（KPI・5チャート・アクションセンター件数・日付/地区/MCCフィルター・前期間比・ユーザー切替）。
- Next.js ビルド自体はこの環境では未検証（npm 不可）。Vercel のビルドで確認する。
- 未実装（v1.1）: 組織全体ビュー、ダッシュボード編集（Widget 追加・並べ替え）、KPI からの明細ドリルダウン、モデル固有の業務モジュール（Donors・Grants 等）、Report Studio（11共通+32専用テンプレート、65プリセット）、PDF/XLSX/CSV 出力、National QR ウォレット連動、Brand Studio、Repository 層（組織ID分離）、65ユースケースのデモデータ、Vitest/Playwright、docs（v1.1 §40）。

## v1.1 実装状況（更新）
- 実装済み: Use Case Portal、組織ダッシュボード（KPI・チャート・フィルター・編集モード・プリセット・ドリルダウン）、Report Studio（43テンプレート・65プリセット・ウィザード・ライフサイクル・公開スナップショット・共有・定期レポート（シミュレーション））、出力（PDF/XLSX/CSV/印刷）、受益者ウォレット（React再実装・ライブ連動）、デモスタジオ（横並び5モード）、Brand Studio、Audit Log、ユーザー/権限、Repository（組織ID分離）。
- 未実装・制約は `docs/LIMITATIONS.md`。ドキュメントは docs/*.md（v1.1 §40）。
- 画面は `components/demo/ctx.tsx`（ProgramProvider）経由でデータを読む。残高・判定・手数料を画面側で再実装しない。

## コマンド（ブートストラップ後に package.json へ定義）
- `npm run dev` / `npm run build` / `npm run lint`
- `npm run test`（Vitest）/ `npm run e2e`（Playwright）
- `npm run demo:reset`（ストアをシードから再生成。アプリ内の Demo Reset と同じ処理）

## 報告
- 通常の作業完了: 「できたこと／確認方法／未対応」の3点を日本語で簡潔に。
- 最終納品: PRD §46 の報告項目に従う。
- 共有は公開 URL のみ。仕様・決定事項・ログは Notion または GitHub に集約する。
