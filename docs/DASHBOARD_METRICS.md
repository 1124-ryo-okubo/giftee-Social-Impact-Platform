# ダッシュボード指標

定義は `modules/metrics/metrics.ts`（19指標、EN/JA の定義・計算式・日付基準）。画面・レポート・出力はすべて `computeMetrics` を使い、再計算しない。

主な定義: Funding Received = 確認済み（confirmed）の原資のみ（Pledged は含めない）／ Assistance Issued ／ Net Utilization = 成功決済 − 取消 ／ Utilization Rate = Net / Issued ／ Pending は成功に数えない ／ Fee Revenue = 純利用額 × 手数料率。
具体例（テストで検証）: RM200 発行 → Claim → RM50 決済 ⇒ 残高 RM150、純利用額 +RM50、成功決済 +1、手数料（4%）RM2。
