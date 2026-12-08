# giftee Social Impact Platform

マレーシア向け Social Impact SaaS のインタラクティブ Web デモ（English / 日本語）。
要件: [docs/PRD.md](docs/PRD.md)　／　エージェント指示: [AGENTS.md](AGENTS.md)

- 仕様・決定事項・ログ: Notion（「Cursor デモ構築セットアップ（giftee Social Impact Platform）」ページ）
- コード・ADR・ルール: 本リポジトリ
- 共有: 公開 URL のみ

デモデータは全て架空。実決済・実本人確認・本番 API 接続は行わない。

## 構成

```
docs/PRD.md              Master PRD（正本）
docs/adr/                意思決定記録
reference/               元資料（NQR プロトタイプ HTML、Business Strategy）※上書き禁止
.cursor/rules/*.mdc      Cursor ルール
.cursor/mcp.json         Notion / GitHub MCP
AGENTS.md / CLAUDE.md    エージェント共通指示
```

アプリ本体: `app/`（Next.js）、`components/`（demo, wallet）、`modules/`（業務ロジック・テスト付き）、`i18n/`、`tests/smoke/`。
詳細ドキュメント: `docs/USE_CASE_REGISTRY.md` `ORGANIZATION_DASHBOARDS.md` `DASHBOARD_METRICS.md` `REPORT_STUDIO.md` `REPORT_TEMPLATE_CATALOG.md` `REPORT_DATA_DEFINITIONS.md` `USER_ROLES.md` `DEMO_GUIDE.md` `NATIONAL_QR_INTEGRATION.md` `WHITE_LABEL.md` `LIMITATIONS.md`。
テスト: `node --test "modules/**/*.test.ts"`。日本語PDF用フォントの再生成: `python3 scripts/build-pdf-font.py`（Noto Sans CJK JP, SIL OFL）。

## セットアップ

1. `reference/` に `national-qr-prototype.html` と `business-strategy.pdf` を配置する（reference/README.md 参照）。
2. 環境変数 `GITHUB_PAT` を設定し（.env.example 参照）、ターミナルから `cursor .` で開く。
3. Cursor の Settings → MCP で Notion の OAuth 認可を行う。
4. Cursor / Claude Code に「AGENTS.md のブートストラップ手順に従い、PRD Phase 1 を開始して」と指示する。
5. Vercel にリポジトリを連携する。DB・環境変数は不要（ダミーデータで動作。ADR 0001）。
