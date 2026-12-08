# National QR ウォレット連動

`components/wallet/wallet.tsx` は参照 HTML を React で再実装（iframe/HTML流用なし）。画面: 通知 → ようこそ → 電話番号 → OTP → 受け取り待ち → 登録 → PIN → 確認 → 追加完了 → ウォレット → スキャン → 金額 → PIN → 成功/失敗 → 履歴。単一ギフトが RM250 超の場合のみモックの ID 確認（失敗のシミュレーション可）、残高上限 RM4,999。
値（RM250 / RM4,999 / OTP 316426 / PIN 123456）は `modules/demo/wallet-config.ts` のデモ設定で、法令や Soft Space 仕様として確定したものではない。PIN は保存しない。DuitNow QR 表示（#E2007A）はブランド設定で変更不可。
決済・Claim・発行・取消は `modules/demo/live.ts` のアクションとして保存され、ダッシュボード・レポートと同じデータに反映される。
未実装: 参照 HTML のエッジケース一部（ネットワークエラー画面、誤電話番号以外の細かな文言）、Presenter 専用の注釈パネル。
