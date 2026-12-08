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
- 影響: デプロイ先は Vercel を想定するが、SQLite はサーバーレスで永続化されない。公開デモでは seed からの再生成（Demo Reset）を前提とするか、別 ADR で DB を決める。
