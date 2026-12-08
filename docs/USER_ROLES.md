# ユーザーとロール

デモユーザーのみ（架空の氏名）。ロールは Admin / Finance / Program / Operations / Donor / Auditor / Beneficiary / Platform Admin。モデルごとに利用できるロールの組み合わせが異なる（`usersFor`）。
権限マトリクスは「ユーザーと権限」画面で、実際の判定ロジックから生成して表示。ユーザー切り替えは右上ではなくダッシュボード上部のセレクトで、選択はプログラムごとに保存。
