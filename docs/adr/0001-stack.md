# ADR 0001: 初期技術スタックとリポジトリ構成

- 状況: Social Impact Platform の Web デモを、外部有料サービスなしで起動でき、公開 URL で共有できる形で作る。要件は docs/PRD.md §37・§39。
- 決定:
  - Next.js / React / TypeScript / Tailwind / shadcn/ui / Lucide / Recharts
  - React Hook Form + Zod、TanStack Table、next-intl
  - Next.js Route Handlers + サービス層 + Repository パターン（Modular Monolith）
  - Prisma + SQLite（将来 PostgreSQL へ移行可能な構造）
  - Vitest / Playwright
  - 1リポジトリ = 1アプリ。PRD §39 のルート直下構成を採用する（`apps/<demo-name>/` 方式は採らない）。
- 先行リポジトリ（ryo.giftee.malaysia）の暫定ルールからの変更:
  - 初期言語は日本語ではなく English（PRD §5）
  - データは型付きモックではなく Prisma + seed（PRD §36, §37）
  - 金額は number(RM) ではなく整数 sen（PRD §26）
- 影響: デプロイ先は Vercel。Vercel のサーバーレスでは SQLite のファイルが永続化されないため、公開 URL では SQLite を使えない。
- 要確認（デプロイ用 DB）: 次のどちらかを選ぶ。未決定のうちは Prisma の接続先を環境変数で切り替えられる構造にしておく。
  - A（推奨案）: Vercel + Neon（Postgres・無料枠）。訪問者ごとに DemoSession を分け、Demo Reset は自分のセッション分だけ戻す。ローカルも Neon の dev ブランチを使い、DB エンジンを1つに揃える。
  - B: 外部 DB なし。起動時に seed から生成した状態を、セッション単位でメモリ上に持つ。再起動や別インスタンスで状態が消える。公開 URL の動作確認には足りるが、複数人で同時に見せる用途には弱い。
