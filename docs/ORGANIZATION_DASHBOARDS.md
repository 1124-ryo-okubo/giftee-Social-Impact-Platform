# 組織ダッシュボード

- KPI はモデル別の名称（`modules/dashboard/config.ts` `KPI_LABELS`）とロール別の表示範囲（`VISIBLE_KPIS` / `VIEW_POLICY`）。
- フィルター: 期間（全期間/30/90/180日）・地区・MCCカテゴリ。前期間比（フロー系指標のみ）。
- 編集モード（`modules/dashboard/layout.ts`）: KPI/ウィジェットの追加・削除・並べ替え、6つのプリセット（Executive/Program/Finance/Operations/Impact/Audit）。ユーザーごとに保存。権限外のKPIは保存済みレイアウトに含まれていても除外される。
- ドリルダウン: KPI の「明細を見る」→ `/drill/{funding|credits|beneficiaries|transactions|expiring|reconciliation}`。同じ期間・フィルターを引き継ぐ。表示は Report Studio と同じ描画エンジン。
- Issue assistance（管理者・プログラム担当）: 受領済み原資を上限に発行。決済の取消もここから実行できる。
- 未実装: 組織全体ビュー（複数プログラム横断）、Donors/Grants 等のモデル固有業務モジュール。
