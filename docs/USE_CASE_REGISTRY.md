# Use Case Registry

`modules/catalog/registry.ts`。65ユースケース（UC01–UC65）を7事業モデルに分類し、各ユースケースに既定の組織・プログラム・ロール・ワークスペース経路を持たせる。

- 組織ID `org-<slug>`、プログラムID `prog-ucNN`。UC17/UC19 は Community Care Foundation を共有。
- 経路: `/workspace/{organizationId}/programs/{programId}/{section}`。`section` = overview / reports / wallet / demo / brand / audit / users / drill/{kind}。
- `resolveWorkspace(orgId, programId)` は組織IDとプログラムIDが対応しない場合 `undefined`（「見つかりません」表示）。他組織のデータは見えない。
- Portal の検索・フィルター（事業モデル・支援カテゴリ・受益者・組織タイプ）は `filterUseCases`。
