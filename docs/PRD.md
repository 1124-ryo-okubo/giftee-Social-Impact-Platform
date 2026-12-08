# giftee Social Impact Platform
## Master Product Requirements & Development Instructions

Version: 1.0
Project Owner: giftee Malaysia
Market: Malaysia
Product Type: Multi-tenant Social Impact SaaS Platform
Development Environment: Claude Code
Deliverable: Fully Interactive Web Application Demo
Languages: English / Japanese

---

# 0. Claude Codeに対する基本指示

あなたは、経験豊富なSenior Product Manager、Product Designer、UX Designer、Software Architect、Full-stack Engineerとして、このプロジェクトを担当してください。

今回構築するのは、giftee Malaysiaがマレーシア市場で展開を検討している「giftee Social Impact Platform」のインタラクティブなデモアプリケーションです。

単なるランディングページ、静的なダッシュボード、画面モックアップではありません。

企業、政府、NGO、財団、ポイント事業者、小売事業者等が実際に利用することを想定し、支援プログラムの作成から、資金管理、受益者管理、支援クレジットの発行、National QRを活用した利用、決済結果の管理、Finance Reporting、Impact Reportingまでの一連の業務を体験できるアプリケーションを構築してください。

以下を特に重視してください。

- 誰が利用しても直感的に操作できること。
- 専門知識がなくてもプログラムを作成できること。
- すべての事業モデル、ユースケース、ユーザータイプを切り替えられること。
- 英語と日本語を全画面で切り替えられること。
- 企業、政府、NGO等のブランドをカスタマイズできること。
- 各画面が共通のデータで連動していること。
- 支援対象者の決済結果が管理ダッシュボードに反映されること。
- 柔らかく、親しみやすく、信頼感のあるデザインであること。
- 事業の全体像と実際の業務フローが、デモを見るだけで理解できること。

開発にあたっては、最初に参考資料を確認し、要件整理、画面設計、データ設計、実装、テスト、動作確認まで実行してください。

計画や設計書を作成するだけで終了せず、実際に動作するアプリケーションを完成させてください。

---

# 1. Reference Documents

以下の参考資料を必ず確認してください。

## Reference 01：Business Strategy

giftee Malaysia | Social Impact Platform Business Strategy JP 20261207

Google Slides:

https://docs.google.com/presentation/d/1U_uuRbOhP9uNzpDyH023Rzbe_NcRXSwpu8F--wsf1NU/edit

ローカルにPDFまたはPPTXが配置されている場合は、そちらを参照してください。

この資料から以下を理解してください。

- 事業ビジョン
- 市場機会
- 競合との違い
- 7つの事業モデル
- 65のユースケース
- 8つの社会支援用途
- 4種類のAssistance Credit
- National QRとの関係
- 各事業の収益モデル
- 資金管理・決済・精算の考え方
- Impact Dashboard
- Go-to-Market Strategy

## Reference 02：National QR Prototype

File:

giftee-NQR-prototype-Nov13_2026 (2).html

このHTMLは、giftee Malaysiaが検討しているNational QRの受益者側プロトタイプです。

以下の内容を確認し、今回のアプリケーションに活用してください。

- HTML構造
- CSS Design System
- 既存モバイル画面
- WhatsApp / SMSによる受取
- Mobile / Email Authentication
- OTP
- Gift Claim
- Pending Gift
- Basic Registration
- Wallet PIN
- eKYC
- Basic / Verified Wallet
- Spendable Balance
- Wallet
- User Scan
- Payment Amount
- Payment Authorization
- Payment Success
- Transaction History
- Profile
- Error Handling
- Presenter Mode
- YGGとSoft Space SDKの画面区分

既存のNational QRプロトタイプを無視して、全く異なるウォレットを作成しないでください。

受益者側の基本的なUI・UXは既存プロトタイプを踏襲し、Social Impact向けの追加機能を実装してください。

## Requirements Priority

参考資料と本プロンプトの内容に差分がある場合は、以下の順序を優先してください。

1. 本マスタープロンプトの確定要件
2. Social Impact Platform Business Strategy
3. National QR HTML Prototype
4. 開発上の合理的な仮説

参考資料を取得できない場合でも、本プロンプトに含まれる要件をベースに開発を進めてください。ただし、参照できなかった内容を確認済みとして扱わないでください。

---

# 2. Product Vision

## Product Name

giftee Social Impact Platform

## Product Concept

One Infrastructure. Multiple Funding Sources. Real Social Impact.

## Japanese Concept

社会支援原資を、必要とする人の実際の生活につなげるデジタルインフラ。

## Product Positioning

giftee Social Impact Platformは、企業、政府、NGO、財団、個人寄付の連携先、ポイント事業者、小売事業者等が保有する社会支援原資を、National QRを通じて受益者の実際の購買活動につなげるプラットフォームです。

従来の寄付募集プラットフォームとは異なり、主に以下の領域を提供します。

- 支援原資の管理
- 支援プログラムの設計
- 支援対象者の登録・管理
- 支援クレジットの発行
- 利用用途の制御
- 支援対象者への配布
- National QRによる利用
- 取引・精算管理
- 利用実績の可視化
- 社会的成果の報告

Social Impact Operating Systemとして、複数の企業・組織が共通の技術基盤を利用するSaaS型モデルを目指します。

個人寄付の募集そのもの、寄付金の法的な受領、税控除領収書の発行については、適切なNGO・財団・既存寄付プラットフォーム等との連携を想定します。

giftee自身が未確認のライセンスや規制上の機能を持つことを前提にしないでください。

---

# 3. Business Scope

giftee Malaysiaの事業構造は以下の通りです。

giftee Malaysia

- Reward Business
- National QR Business
  - B2E / giftee pass
  - Financial Contribution
  - Social Impact Platform
  - Zakat 2.0

今回開発する対象はSocial Impact Platformのみです。

以下は今回の対象外です。

- Zakat 2.0
- Waqf
- PTPTN
- EPF
- Tabung Haji
- 一般的な従業員福利厚生としてのgiftee pass
- 通常のReward Business

ただし、これらの事業で利用される共通National QR技術基盤は再利用可能な構造としてください。

Zakat 2.0はSocial Impact Platformと資金、契約、会計、プログラムを完全に分離してください。

Sadaqahや任意の個人寄付はSocial Impact Platformに含めます。

---

# 4. Overall Platform Architecture

アプリケーションを以下の4つの主要インターフェースに分けてください。

## Interface A：Demo Experience Hub

経営メンバー、営業担当者、顧客への説明時に利用するデモ入口です。

すべての事業モデル、ユースケース、組織、ユーザータイプをここから選択できます。

## Interface B：giftee Platform Admin

giftee Malaysia側の全体管理者が利用する画面です。

複数顧客、組織、プログラム、取引、収益、MCCマスター、精算、システム設定を横断管理します。

## Interface C：Organization Dashboard

企業、政府、NGO、財団、ポイント事業者、小売事業者等が利用する主要な業務ダッシュボードです。

今回のプロダクトの中心となる画面です。

## Interface D：Beneficiary Wallet

支援対象者が利用するモバイルWebアプリケーションです。

添付National QRプロトタイプをベースに構築します。

この4つのインターフェースは、共通のデータモデルと状態管理によって連携してください。

異なる画面に同じ情報を個別にハードコードしないでください。

---

# 5. Language Switching / Internationalization

英語と日本語の完全な切替機能を実装してください。

## Supported Languages

- English
- 日本語

デフォルト言語はEnglishとします。

すべての主要画面の右上、またはグローバルヘッダーに言語切替を配置してください。

表示例：

English | 日本語

## Translation Scope

以下をすべて翻訳対象としてください。

- グローバルナビゲーション
- サイドバーメニュー
- ダッシュボードのタイトル
- KPI名称
- チャートラベル
- テーブル項目
- ボタン
- 入力フォーム
- Placeholder
- Program Template
- ユースケース名
- 説明文
- エラーメッセージ
- 確認メッセージ
- Modal
- Tooltip
- Empty State
- Beneficiary Wallet
- Brand Studio
- Presenter Mode
- Finance Reporting
- Impact Reporting
- デモシナリオの説明

英語と日本語が不自然に混在する画面を作成しないでください。

翻訳は単語の直訳だけでなく、それぞれの言語で自然な業務表現としてください。

例：

Overview → 概要

Programs → 支援プログラム

Funding → 支援原資管理

Beneficiaries → 支援対象者

Assistance Credits → 支援クレジット

Spending Rules → 利用条件

Distribution → 発行・配布

Transactions → 取引履歴

Reconciliation → 精算・照合

Impact Analytics → 支援実績・社会的成果

Brand Studio → ブランド設定

## Implementation Requirements

- 翻訳辞書を共通ファイルで管理する。
- テキストを画面ごとに直接ハードコードしない。
- 言語設定を保存する。
- 言語を切り替えても現在のページ・組織・プログラム・入力中のデータを維持する。
- 通貨はどちらの言語でもMYR / RMとする。
- タイムゾーンはAsia/Kuala_Lumpurとする。
- 人名、企業の正式名称、Transaction ID、MCC番号等は無理に翻訳しない。
- 将来的なBahasa Malaysia、中国語等への拡張が可能な構造とする。

---

# 6. Demo Experience Hub

最初に表示される画面として、Demo Experience Hubを構築してください。

初めてアプリケーションを見るユーザーでも、giftee Social Impact Platformの全体像と利用方法がすぐに理解できる画面としてください。

## Header

giftee Social Impact Platform

One Infrastructure. Multiple Funding Sources. Real Social Impact.

言語切替、Demo Mode表示、デモデータのリセット機能を配置してください。

## Section 1：Choose a Business Model

7つの事業モデルをカード形式で表示してください。

各カードには以下を含めます。

- シンプルなラインアイコン
- 事業モデル名
- 短い説明
- 主な顧客タイプ
- ユースケース数
- View Demoボタン

## Section 2：Choose a Use Case

事業モデルを選択すると、関連するユースケース一覧が表示されます。

検索、用途別フィルター、対象者別フィルターを提供してください。

## Section 3：Choose Your Perspective

以下から利用者の視点を選択できるようにしてください。

- giftee Admin
- Organization Administrator
- Program Manager
- Finance Manager
- Operations Staff
- Impact Analyst
- NGO Partner
- Sponsor / Donor
- Beneficiary
- Auditor

## Section 4：Start an End-to-End Demo

最初から最後までの業務フローを体験できるGuided Demoを提供してください。

ユーザーは以下を選択できます。

- Quick Demo
- Full Journey
- Explore Freely

Quick Demoでは、事前に準備されたプログラムと受益者を利用して、支援配布から決済、レポート反映までを短い操作で確認します。

Full Journeyでは、支援プログラムの作成からすべての業務を体験します。

Explore Freelyでは、自由に画面や機能を操作できます。

## Section 5：Platform Overview

以下をシンプルなフロー図で表示してください。

Funding Source → Program Creation → Beneficiary Registration → Credit Distribution → National QR Payment → Finance & Impact Reporting

この図から各機能へ遷移できるようにしてください。

---

# 7. Seven Business Models

以下の7つの事業モデルを必ず実装してください。

事業モデルは単なるラベルではなく、選択することで以下が変わるようにしてください。

- 組織名称
- 組織タイプ
- ダッシュボード
- KPI
- メニュー
- 原資提供者
- 支援プログラム
- 利用者ロール
- 支援対象者
- ブランド
- 収益モデル
- レポート
- デモシナリオ

---

## Model 01：Corporate CSR

### Japanese Name

企業CSR・社会貢献

### Target Organizations

- 大手企業
- 上場企業
- 金融機関
- 通信会社
- 製造業
- 小売企業
- 企業財団

### Business Concept

企業が保有するCSR予算を、用途制限付きのAssistance Creditとして支援対象者に配布するモデルです。

企業は支援原資が誰に配布され、どのカテゴリーで利用されたかを確認できます。

### Funding Flow

Corporate CSR Budget → giftee Social Impact Platform → Beneficiary Assistance Credit → National QR Payment → Utilization Report

### All Use Cases

1. Food Assistance / 食料購入支援
2. School Supplies / 学用品支援
3. Healthcare Assistance / 医療支援
4. Community Living Support / 地域生活支援
5. Elderly Assistance / 高齢者支援
6. Disability Support / 障がい者支援
7. Seasonal & Festive Assistance / 祭事・季節支援
8. Employee Matching Donations / 従業員マッチング寄付
9. ESG Campaign / ESGキャンペーン

### Demo Users

- Corporate CSR Manager
- ESG Manager
- Corporate Finance Manager
- NGO Partner
- Corporate Executive
- Beneficiary

### Dedicated Dashboard

以下を重点的に表示してください。

- Total CSR Funding
- Allocated CSR Budget
- Total Utilized
- Remaining Funds
- Number of Beneficiaries
- Utilization Rate
- Active CSR Programs
- NGO Partners
- Spending by Category
- Spending by Region
- Corporate Impact Report

### Sample Commercial Model

CSR原資：RM100,000

発行額：RM100,000

実利用額：RM80,000

利用率：80%

取引手数料：4%

giftee取引収益：RM3,200

未利用原資：RM20,000

数値はデモ用の仮説です。

企業が手数料を支援原資とは別に負担する設定をデフォルトとしてください。

---

## Model 02：NGO & Foundation

### Japanese Name

NGO・財団向け支援管理

### Target Organizations

- NGO
- NPO
- 慈善団体
- 財団
- コミュニティ団体
- 人道支援団体

### Business Concept

NGO・財団が保有する寄付金や助成金を、支援クレジットとして受益者に配布・管理するモデルです。

### Funding Flow

Corporate / Individual Donors → NGO / Foundation → giftee Social Impact Platform → Beneficiaries → National QR → Donor Reporting

### All Use Cases

10. Monthly Food Assistance / 毎月の食料支援
11. Low-income Household Support / 貧困世帯支援
12. Orphan & Child Support / 孤児・児童支援
13. Refugee & Displaced Person Support / 難民・避難民支援
14. Single-parent Household Support / ひとり親支援
15. Housing Vulnerability Support / 住居困窮者支援
16. Medical Assistance / 医療支援
17. Scholarships & Education / 奨学金・教育支援
18. Sadaqah Distribution / Sadaqah配布
19. Restricted Grants / 用途指定型助成金

### Demo Users

- NGO Administrator
- Program Manager
- Case Worker
- Donor Relations Manager
- Finance Officer
- Beneficiary
- Donor

### Dedicated Dashboard

- Total Donations / Grants
- Funding Sources
- Restricted Funds
- Active Programs
- Registered Beneficiaries
- Monthly Distributions
- Pending Assistance
- Utilization Rate
- Expiring Credits
- Donor Reports
- Fund Utilization by Program

### Special Features

- 複数寄付者の管理
- 寄付者別の資金管理
- 特定用途への原資指定
- 助成金管理
- 受益者の定期支援
- 複数回配布
- 寄付者向け報告

---

## Model 03：Government

### Japanese Name

政府・自治体向け社会支援

### Target Organizations

- Federal Government
- State Government
- Local Authority
- Public Agencies

### Business Concept

政府・自治体が保有する社会支援予算を、対象者、利用用途、金額、有効期限を設定したAssistance Creditとして配布するモデルです。

### Funding Flow

Government Budget → Public Assistance Program → giftee Social Impact Platform → Eligible Residents → National QR Payment → Government Audit Report

### All Use Cases

20. Food & Basic Necessities / 食料・生活必需品支援
21. Education Subsidy / 教育補助
22. Maternal & Child Support / 母子支援
23. Senior Citizen Support / 高齢者支援
24. Disability Assistance / 障がい者支援
25. Transportation Subsidy / 交通費支援
26. Youth & Employment Support / 若年・就労支援
27. Regional Assistance / 地域限定支援
28. Public Housing Resident Support / 公営住宅居住者支援
29. Local Merchant Development / 地域店舗活性化

### Demo Users

- Government Administrator
- Public Program Officer
- Eligibility Officer
- District Officer
- Government Finance Manager
- Auditor
- Resident / Beneficiary

### Dedicated Dashboard

- Approved Public Budget
- Received Funding
- Budget Utilization
- Eligible Residents
- Distributed Assistance
- Active Districts
- Distribution by District
- Spending by MCC
- Unclaimed Assistance
- Expiring Assistance
- Audit Status
- Government Reporting

### Special Features

- 対象者のEligibility Management
- 州・地域・地区別の登録
- 行政組織内の承認フロー
- 予算上限
- 重複配布防止
- 監査ログ
- 地域別レポート
- 住民向けのブランド設定

地域制限による決済制御は、デモ上の拡張機能として扱い、本番National QRでの対応可否は未確認としてください。

---

## Model 04：Individual Giving

### Japanese Name

個人寄付・社会支援

### Target Organizations

- Existing Giving Platform
- NGO
- Foundation
- Corporate Giving Partner
- Bank Giving Channel

### Business Concept

個人が寄付を行い、その寄付原資がNGO・財団等を通じて、受益者の実際の購買活動につながるモデルです。

gifteeは配分、支援クレジット発行、決済、利用実績管理を中心に提供します。

### Funding Flow

Individual Donor → Giving Partner → NGO / Foundation → giftee Assistance Credit → Beneficiary → National QR

### All Use Cases

30. One-time Donation / 単発寄付
31. Recurring Donation / 毎月の継続寄付
32. Sadaqah / Sadaqah
33. Ramadan Giving / ラマダン寄付
34. Family Assistance / 家族支援
35. Student Assistance / 学生支援
36. Meal Assistance / 食事支援
37. Birthday Giving / 誕生日寄付
38. Memorial Giving / 記念・追悼寄付
39. Giving as a Gift / ギフトとしての寄付
40. Crowdfunding Distribution / クラウドファンディング原資の配布

### Demo Users

- Giving Platform Administrator
- Individual Donor
- NGO Partner
- Donation Manager
- Finance Officer
- Beneficiary

### Dedicated Dashboard

- Total Donations
- Number of Donors
- Active Giving Campaigns
- Average Donation
- Recurring Donors
- Funds Distributed
- Funds Utilized
- Beneficiaries Reached
- Donor Impact Report

### Donor Experience

デモ用のDonor Portalを実装してください。

寄付者は以下を確認できます。

- 寄付先プログラム
- 支援目的
- 寄付金額
- 寄付履歴
- プログラム全体の利用状況
- 社会的成果レポート

受益者の個人情報は表示しないでください。

実際の寄付金の徴収やカード決済は実行せず、すべてシミュレーションとしてください。

---

## Model 05：Loyalty Points Donation

### Japanese Name

ポイント寄付・ポイント交換型社会支援

### Target Organizations

- Banks
- Credit Card Companies
- Telecommunications Companies
- Airlines
- Retail Loyalty Programs
- Employee Reward Programs

### Business Concept

ポイントプログラムの会員が保有するポイントを、社会支援原資として任意に交換・寄付できるモデルです。

gifteeの既存Reward・API資産を活用します。

### Funding Flow

Loyalty Member → Loyalty Program → Point Conversion → giftee Social Impact Credit → NGO / Assistance Program → Beneficiary

### All Use Cases

41. Bank Points Donation / 銀行ポイント寄付
42. Credit Card Points Donation / カードポイント寄付
43. Telco Points Donation / 通信会社ポイント寄付
44. Airline Miles Donation / 航空マイル寄付
45. Retail Points Donation / 小売ポイント寄付
46. Voluntary Donation Before Expiry / 失効前ポイントの任意寄付
47. Cashback Donation / キャッシュバック寄付
48. Employee Reward Donation / 従業員Reward寄付
49. Loyalty Matching Donation / マッチング寄付

### Demo Users

- Loyalty Program Manager
- Loyalty Member
- Bank Marketing Manager
- API Administrator
- NGO Partner
- Finance Manager
- Beneficiary

### Dedicated Dashboard

- Total Points Donated
- Converted MYR Value
- Number of Members Participating
- Average Conversion
- Active Donation Campaigns
- Conversion Trend
- Matching Contribution
- NGO Programs
- API Transactions
- Beneficiary Utilization

### Special Features

- ポイントからMYRへの交換率設定
- ポイント寄付シミュレーション
- ポイント交換履歴
- API Log
- NGO・支援プログラムへの配分
- 企業マッチング設定
- ポイント事業者向けレポート

会員の明示的な選択なしにポイントを自動寄付する実装は行わないでください。

### Sample Commercial Model

ポイント交換原資：RM100

発行手数料：3%

ポイント事業者への請求額：RM103

支援原資：RM100

giftee手数料：RM3

すべてデモ用の商業条件としてください。

---

## Model 06：Merchant Sponsored Giving

### Japanese Name

小売・FMCG・加盟店協賛型社会支援

### Target Organizations

- Retailers
- Supermarkets
- FMCG Companies
- Restaurants
- Pharmacy Groups
- Merchant Sponsors

### Business Concept

小売企業・FMCG企業等の販促予算や協賛予算を活用し、支援対象者が対象カテゴリーの加盟店で購買できるモデルです。

### Funding Flow

Merchant / FMCG Sponsor → Sponsored Assistance Campaign → giftee Social Impact Platform → Beneficiary → National QR Payment → Sponsor Report

### All Use Cases

50. Sponsored Meals / 食事協賛
51. Grocery Subsidy / 食料品購入補助
52. Nutrition Support / 栄養支援
53. Baby Care Support / 育児用品支援
54. Hygiene Support / 衛生用品支援
55. School Supply Campaign / 学用品支援
56. Purchase-linked Giving / 購買連動型寄付
57. Matching Contribution / マッチング支援
58. Community Merchant Program / 地域加盟店支援

### Demo Users

- Sponsor Administrator
- Brand Marketing Manager
- Campaign Manager
- Merchant Partner
- Finance Manager
- Beneficiary

### Dedicated Dashboard

- Total Sponsorship Budget
- Active Sponsored Campaigns
- Beneficiaries
- Total Sponsored Spend
- Utilization Rate
- Spending by Merchant Category
- Merchant Transactions
- Matching Contributions
- Sponsor Impact Reports

### Special Features

- スポンサーロゴ設定
- 協賛キャンペーンの作成
- 共同ブランディング
- MCCによる用途制御
- 利用実績レポート
- マッチング原資の管理

National QR単体では特定商品の購入を保証できません。

Nutrition、Baby Care、Hygiene等のテンプレートは用意しますが、MCCによる業種単位の制御であることを明示してください。

特定ブランドの商品やSKU購入を検証済みと表示しないでください。

---

## Model 07：Emergency & Disaster Relief

### Japanese Name

緊急・災害支援

### Target Organizations

- Government
- State Government
- Corporations
- NGOs
- Foundations
- Emergency Relief Organizations

### Business Concept

災害や緊急時に、複数の組織から提供された支援原資を、対象者へ迅速に配布するモデルです。

### Funding Flow

Government / Corporate / NGO Emergency Funds → Emergency Assistance Program → Beneficiaries → National QR Payment → Emergency Relief Reporting

### All Use Cases

59. Flood Relief / 洪水被災者支援
60. Emergency Food Assistance / 緊急食料支援
61. Temporary Accommodation / 一時住居支援
62. Clothing Assistance / 衣料品支援
63. Emergency Medical Assistance / 緊急医療支援
64. Livelihood Recovery / 生活再建支援
65. Community Emergency Fund / 地域緊急支援基金

### Demo Users

- Emergency Relief Coordinator
- Government Officer
- NGO Field Officer
- Funding Sponsor
- Finance Officer
- Disaster-affected Beneficiary

### Dedicated Dashboard

- Total Emergency Funding
- Funds Ready for Distribution
- Registered Affected People
- Beneficiaries Reached
- Pending Distributions
- Active Relief Programs
- Funds Utilized
- Urgent Cases
- Expiring Assistance
- Funding Partner Contributions

### Special Features

- Emergency Program Template
- Rapid Distribution
- 受益者の一括登録
- 一括発行
- 複数原資による共同支援
- 短期間の有効期限
- 地域別の支援状況
- 緊急支援レポート

災害支援は複数原資を活用する横断型モデルとして扱い、Corporate CSRやGovernment等のGMVと二重計上しないでください。

National QRは通信環境と加盟店の営業状況に依存します。オフライン決済が可能であると仮定しないでください。

---

# 8. Eight Assistance Categories

65のユースケースとは別に、社会支援の目的を以下の8つのカテゴリーで管理してください。

| Category | 日本語 | 主な用途 |
|---|---|---|
| Food & Nutrition | 食料・栄養 | 食料品、食事、栄養支援 |
| Basic Living | 基本生活 | 日用品、衣料品、衛生用品 |
| Education | 教育 | 学用品、教材、通学、学費 |
| Healthcare & Wellbeing | 医療・健康 | 薬局、診療、医療関連 |
| Housing & Utilities | 住居・公共料金 | 住居、電気、水道等 |
| Mobility & Employment | 移動・就労 | 燃料、交通、就労支援 |
| Emergency & Recovery | 緊急・復旧 | 災害、緊急生活支援 |
| Community Development | 地域社会 | 地域住民・地域店舗支援 |

重要：

Assistance CategoryとMCC Categoryは別のデータとして管理してください。

Assistance Categoryは支援目的です。

MCCは実際の加盟店の業種に基づく決済制御です。

支援目的が教育であることと、実際に教育関連商品のみ購入されたことは同じではありません。

全65ユースケースに対して以下のテンプレート設定を用意してください。

- Program Name EN / JP
- Description EN / JP
- Business Model
- Assistance Category
- Recommended Organization Type
- Beneficiary Type
- Suggested Credit Amount
- Suggested MCC Groups
- Suggested Validity Period
- Distribution Method
- Funding Structure
- Recommended KPI
- Recommended Report
- Default Card Design
- Implementation Limitations

テンプレートからプログラムを作成すると、関連項目が初期入力されるようにしてください。

---

# 9. Organization / Use Case / User Switcher

本プロダクトの最も重要なデモ機能の一つです。

画面上部に、以下の切替機能を実装してください。

## 9.1 Business Model Switcher

7つの事業モデルを切り替えられるようにしてください。

## 9.2 Organization Switcher

以下のデモ組織を準備してください。

| Organization | Type |
|---|---|
| giftee Malaysia | Platform Admin |
| Community Care Corporation | Corporate CSR |
| Community Care Foundation | Foundation |
| Hope Community NGO | NGO |
| Selangor State Demo | Government |
| Community Giving Partner | Individual Giving |
| Bank for Good Demo | Loyalty Program |
| Community Retail Sponsor | Merchant Sponsor |
| Emergency Relief Network | Disaster Relief |

これらは架空またはデモ用の組織として明示してください。

実際の導入企業・政府機関として表示しないでください。

## 9.3 Program / Use Case Switcher

全65ユースケースを検索・選択できるようにしてください。

事業モデルを選択すると、該当するユースケースを表示してください。

ユースケースを切り替えると以下が切り替わるようにしてください。

- プログラム情報
- ダッシュボードの数値
- 支援対象者
- 原資提供者
- MCC設定
- 有効期限
- 支援額
- カードデザイン
- ブランド
- 利用可能な加盟店カテゴリー
- 取引履歴
- レポート

## 9.4 Role Switcher

以下の利用者ロールを実装してください。

- giftee Platform Admin
- Organization Admin
- Program Manager
- Finance Manager
- Operations Staff
- Eligibility Officer
- Impact Analyst
- Approver
- NGO Partner
- Donor / Sponsor
- Loyalty Member
- Auditor
- Beneficiary

各ロールで表示するメニュー、編集可能な機能、閲覧可能な情報を変更してください。

例えば、Beneficiaryは組織のFinance情報を閲覧できないようにしてください。

Auditorは原則Read-onlyとしてください。

## 9.5 User Switcher

Role Switcherだけでなく、個別のDemo Userを切り替えられるようにしてください。

同じユースケースでも、資金提供者、管理者、運営担当者、受益者という異なる視点で確認できます。

各65ユースケースに対して、最低限以下のユーザー視点を利用可能にしてください。

1. Funding Organization
2. Program Administrator
3. Finance / Operations
4. Beneficiary
5. giftee Platform Admin

必要に応じて以下も追加してください。

- Donor
- NGO Partner
- Sponsor
- Loyalty Member
- Auditor

Demo Modeでのユーザー切替と、本番環境の認証・権限管理は区別してください。

本番想定の組織間データアクセス権限を、デモ切替によって無条件に無効化しないでください。

---

# 10. End-to-End Guided Demo

デモの中心として、Guided Journeyを構築してください。

画面上部に進行状況を表示してください。

## Step 01：Select Organization

企業、政府、NGO、財団等を選択します。

## Step 02：Select Use Case

65のユースケースから選択します。

## Step 03：Create Program

プログラム名、目的、対象者、支援額、期間を設定します。

## Step 04：Configure Funding

予算、原資提供者、入金予定、資金利用条件を設定します。

## Step 05：Register Beneficiaries

対象者の個別登録、CSV登録、既存グループからの選択を行います。

## Step 06：Configure Spending Rules

MCC、利用可能カテゴリー、利用期限を設定します。

## Step 07：Customize Branding

ロゴ、ブランドカラー、支援カード、受取メッセージを設定します。

## Step 08：Review & Approve

承認担当者がプログラムと配布内容を確認します。

## Step 09：Issue Assistance

支援対象者にAssistance Creditを発行します。

## Step 10：Distribute Assistance

WhatsApp、SMS、Email、個別リンクによる配布をシミュレーションします。

## Step 11：Switch to Beneficiary

組織管理画面から受益者のモバイル画面へ切り替えます。

## Step 12：Receive & Claim

既存National QRプロトタイプをベースに支援を受け取ります。

## Step 13：User Scan Payment

加盟店のDuitNow QRを読み取るシミュレーションを行います。

MCC、利用期限、利用可能残高を確認し、決済金額を入力し、PIN認証を行います。

## Step 14：Payment Result

決済成功、失敗、利用条件不一致等を表示します。

## Step 15：Return to Organization Dashboard

組織の管理画面に戻り、以下が更新されていることを確認します。

- Utilized Amount
- Remaining Funds
- Beneficiary Balance
- Transaction Count
- MCC Spending
- Utilization Rate
- Finance Ledger
- Impact Report

## Step 16：Finance & Impact Report

資金提供者向けの利用実績レポート、Finance Report、Impact Reportを確認します。

各Stepで以下を表示してください。

- 現在のステップ
- 何を行う画面か
- 誰が操作するのか
- 完了条件
- Next
- Back
- Exit Guided Demo

Guided Modeの説明は必要なときだけ表示し、通常利用時の画面はシンプルに維持してください。

---

# 11. Organization Dashboard

Organization Dashboardを本プロダクトの主要画面として構築してください。

## Layout

Desktop-first Responsive SaaS Dashboardとしてください。

- 左側：Sidebar Navigation
- 上部：Organization / Program Switcher
- 上部右側：Language / Notifications / User
- 中央：Main Content
- 必要に応じて右側：Contextual Help / Activity Panel

Sidebarは折りたたみ可能としてください。

画面が狭い場合は適切にレスポンシブ対応してください。

## Navigation

### Workspace

- Overview
- Programs
- Beneficiaries
- Assistance Credits
- Distribution

### Funding & Operations

- Funding
- Spending Rules
- Transactions
- Finance & Reconciliation

### Impact & Partners

- Impact Analytics
- Reports
- Partners

### Customization

- Brand Studio
- Beneficiary Preview
- Message Templates

### Administration

- Users & Permissions
- Audit Logs
- Settings

すべてを常に展開して画面を複雑にしないでください。

事業モデルごとの関連メニューを表示し、関連性のない機能は非表示にしてください。

---

# 12. Dashboard Overview

Organization Dashboardのトップ画面は、経営メンバーと現場担当者の両方が利用できる構成としてください。

## Top KPI Cards

以下を主要KPIとして表示してください。

- Total Funding
- Total Allocated
- Total Utilized
- Remaining Funds
- Beneficiaries Reached
- Utilization Rate

それぞれの定義をTooltipで確認できるようにしてください。

## Secondary Metrics

- Active Programs
- Pending Beneficiaries
- Unclaimed Credits
- Available Credits
- Expiring Soon
- Expired Credits
- Payment Success Rate
- Reconciliation Status

## Charts

以下のチャートを作成してください。

1. Monthly Funding vs Utilization
2. Spending by MCC Category
3. Beneficiary Distribution by Region
4. Program Performance
5. Credit Expiry Schedule
6. Distribution Status
7. Funding Source Breakdown

すべてのチャートを一画面に詰め込まないでください。

Overviewには優先度の高いチャートを表示し、詳細分析はImpact Analytics等に分けてください。

## Action Center

以下の次に行うべき業務を表示してください。

- Programs awaiting approval
- Beneficiaries awaiting review
- Credits expiring soon
- Funding awaiting confirmation
- Failed distributions
- Reconciliation exceptions

重大な課題と通常の案内を色とアイコンで区別してください。

## Recent Activity

- Program created
- Funding received
- Beneficiaries registered
- Credits issued
- Credit claimed
- Payment completed
- Payment reversed
- Report generated

すべての活動を実際のアプリケーションデータから取得してください。

---

# 13. Program Management

## Program List

以下の項目を表示してください。

- Program Name
- Business Model
- Assistance Category
- Funding Organization
- Total Budget
- Issued Amount
- Utilized Amount
- Beneficiaries
- Utilization Rate
- Expiry Date
- Status
- Actions

検索、フィルター、ソート、ページネーションを実装してください。

## Program Status

- Draft
- Pending Approval
- Approved
- Active
- Paused
- Completed
- Closed
- Archived

## Program Detail

以下のタブを設けてください。

- Overview
- Funding
- Beneficiaries
- Credits
- Spending Rules
- Distribution
- Transactions
- Finance
- Impact
- Branding
- Activity

## Program Builder

プログラム作成はWizard形式としてください。

一度に大量の入力項目を表示しないでください。

### Step 1：Program Template

65ユースケースから選択します。

### Step 2：Basic Information

- Program Name EN / JP
- Description EN / JP
- Program Purpose
- Organization
- Program Owner
- Start Date
- End Date
- Assistance Category

### Step 3：Funding

- Total Budget
- Funding Source
- Sponsor
- Received Amount
- Funding Schedule
- Fee Structure

### Step 4：Beneficiary

- Beneficiary Group
- Number of Beneficiaries
- Eligibility Requirements
- Region
- Registration Method

### Step 5：Assistance Credit

- Credit Product Type
- Amount per Beneficiary
- Distribution Frequency
- Number of Distributions
- Total Planned Issuance

### Step 6：Spending Rules

- Allowed MCC Categories
- Claim Deadline
- Spending Expiry
- Program End Date
- Minimum / Maximum Transaction Amount（デモ拡張機能）
- Unused Fund Treatment

### Step 7：Branding & Distribution

- Brand Profile
- Card Design
- Beneficiary Message
- Distribution Channel
- Preview

### Step 8：Review & Approval

- Program Summary
- Total Funding
- Total Issuance
- Expected Fees
- Expected Utilization
- Spending Restrictions
- Beneficiary Preview
- Submit for Approval

入力項目の検証を実装してください。

予算を超過する発行計画や無効な有効期限を保存・承認できないようにしてください。

Draft Save、Edit、Duplicate Program、Cancelを実装してください。

---

# 14. Assistance Credit Products

以下の4種類の商品を実装してください。

## Product A：General Assistance Credit

複数の許可されたMCCカテゴリーで利用可能な支援クレジット。

例：

RM200

Allowed Categories:

- Groceries
- Food
- Healthcare
- Fuel

## Product B：Category Restricted Credit

特定のカテゴリーのみで利用可能な支援クレジット。

例：

RM150

Allowed Category:

- Groceries only

## Product C：Merchant Restricted Credit

特定店舗・チェーン・加盟店で利用可能な支援クレジット。

デモ上では設定可能としますが、本番National QRにおけるMID制御・加盟店単位制御の対応範囲は確認事項としてください。

## Product D：Multi-purpose Assistance Credit

用途ごとに個別の支援枠を設定できる商品。

例：

Total RM500

- Food：RM200
- Education：RM150
- Healthcare：RM100
- Transportation：RM50

それぞれの支援枠に以下を設定できるようにしてください。

- Balance
- Allowed MCC
- Claim Deadline
- Spending Expiry
- Funding Source
- Program ID

各支援枠の残高・利用条件を保持してください。

合算残高によって用途制限が消失しないようにしてください。

---

# 15. Funding & Fund Management

支援原資の管理機能を実装してください。

## Funding Sources

以下の原資を登録できるようにしてください。

- Corporate CSR Budget
- Government Budget
- NGO Donations
- Foundation Grants
- Individual Donations via Partners
- Loyalty Points Conversion
- Merchant Sponsorship
- Emergency Relief Funds
- Matching Contributions

## Funding Record

- Funding ID
- Funding Organization
- Program
- Approved Amount
- Received Amount
- Received Date
- Funding Status
- Contract Reference
- Restricted Purpose
- Currency
- Notes

## Funding Status

- Pledged
- Approved
- Awaiting Receipt
- Partially Received
- Received
- Allocated
- Closed

## Fund Ledger

以下を区別して管理してください。

- Approved Budget
- Funding Received
- Committed Budget
- Issued Credits
- Unclaimed Credits
- Claimed Credits
- Gross Utilized Amount
- Reversed Amount
- Net Utilized Amount
- Active Unspent Balance
- Expired Balance
- Returned Funds
- Reallocated Funds
- Unallocated Funding
- Service Fees

支援原資、gifteeの手数料収益、実際の決済金額を混在させないでください。

実際の資金保管や銀行への送金は行わず、会計・業務管理上の模擬台帳を使用してください。

## Funding Waterfall

資金が以下のように流れていることを可視化してください。

Received Funding → Allocated → Issued → Claimed → Utilized → Reversed / Expired / Remaining

二重計上が起きないようにしてください。

---

# 16. Beneficiary Management

## Beneficiary List

以下の項目を管理してください。

- Beneficiary ID
- Name
- Mobile Number（Masked）
- Email（Masked）
- Region / District
- Beneficiary Group
- Eligibility Status
- KYC Status
- Active Programs
- Total Assistance
- Utilized Amount
- Remaining Balance
- Last Activity

すべての個人情報は架空データとしてください。

実際のMyKad番号、個人の電話番号、メールアドレス等を収集しないでください。

## Registration Methods

- Manual Registration
- CSV Import
- Existing Beneficiary Group
- Partner Referral
- Bulk Registration

## Eligibility Status

- Draft
- Pending Review
- Eligible
- Ineligible
- Approved
- Suspended

## Beneficiary Profile

- Basic Information
- Eligibility
- Assigned Programs
- Assistance Credits
- Distribution History
- Transaction History
- Support Cases
- Activity Log

NGOや行政等の対象者選定を支援する機能として構築してください。

AIが支援対象者の採否を自動決定するような仕様にはしないでください。

## Duplicate Prevention

同一組織・同一プログラムでの重複登録や重複配布を検出してください。

組織横断の個人データ照合は、本番で適法性と権限が確認されるまでは行わないでください。

---

# 17. MCC Management & Spending Rules

MCC制御は今回の必須機能です。

将来構想として扱わず、P0機能として実装してください。

## MCC Master

giftee Platform AdminにMCC Masterを設置してください。

以下を管理します。

- MCC Code
- MCC Name EN
- MCC Name JP
- Category Group
- Status
- Data Source
- Last Updated
- Notes

## Merchant Category Groups

以下のカテゴリーを用意してください。

- Groceries & Supermarkets
- Food & Dining
- Healthcare & Pharmacy
- Fuel & Petrol
- Education & Books
- Transportation
- Daily Essentials
- Clothing
- Accommodation
- Utilities
- General Retail
- Other Categories

MCC番号はデモ用の代表例を使用してください。

例：

- 5411：Grocery Stores / Supermarkets
- 5812：Restaurants
- 5814：Fast Food Restaurants
- 5912：Drug Stores / Pharmacies
- 8011：Doctors
- 8062：Hospitals
- 5541：Service Stations
- 5542：Automated Fuel Dispensers
- 5942：Book Stores
- 8211：Schools
- 8220：Colleges / Universities
- 4111：Local Transportation
- 4121：Taxicabs
- 4900：Utilities

実際のPayNet・National QRのMCCマスターを受領した場合は、差し替え可能としてください。

これらのデモ用番号をPayNetにおける対応確認済みデータと表記しないでください。

## User-friendly Configuration

組織管理者はMCCの専門知識を必要とせず、カテゴリーを選ぶだけで設定できるようにしてください。

例えば以下をカード形式で表示してください。

- Groceries
- Food
- Healthcare
- Fuel
- Education
- Transportation

詳細設定を開くと、各カテゴリーに紐づくMCC番号を確認できます。

## Rule Hierarchy

Platform Policy → Organization Policy → Program Policy → Assistance Credit Policy

下位階層のルールが上位階層の禁止条件を勝手に解除しないようにしてください。

## Rule Engine

決済時に以下を確認してください。

1. Valid organization
2. Active program
3. Valid beneficiary
4. Claimed and active assistance
5. Valid spending date
6. Merchant category eligibility
7. Available eligible balance
8. Valid payment amount
9. Duplicate transaction prevention
10. Payment provider response

MCCが取得できない、または不明な場合は、用途制限付きクレジットについて安全側で決済を拒否するデモ仕様としてください。

SKUレベルの制御は実装しないでください。

---

# 18. Validity & Expiry Management

すべての支援プログラムに利用期限を設定できるようにしてください。

## Claim Deadline

支援対象者がAssistance Creditを受け取れる期限です。

設定例：

- Fixed Date
- 7 days after issuance
- 14 days
- 30 days
- 60 days
- 90 days

## Spending Expiry

支援対象者が支援クレジットを利用できる期限です。

設定例：

- Fixed Expiry Date
- Days After Issuance
- Days After Claim

日数はプリセットとカスタム入力の両方を用意してください。

## Expiry Logic

- 有効期限内のみ決済可能
- 期限切れのクレジットは利用不可
- 未Claimの期限切れとClaim後の未利用失効を分ける
- タイムゾーンをAsia/Kuala_Lumpurで統一
- 期限日の終了時刻を明確にする
- Expiring Soonの通知を表示
- Expiry Reportを提供する

## Unused Fund Treatment

契約条件に応じて以下を設定可能としてください。

- Return to Funding Organization
- Carry Forward
- Reallocate to Another Program
- Pending Contractual Decision

未利用資金を自動的にgifteeの売上・退蔵益としないでください。

---

# 19. Brand Studio / White-label Management

企業、政府、NGO、財団等が、自社ブランドで受益者向け支援体験を提供できる機能を実装してください。

## Brand Studio Layout

Desktopでは左側に設定フォーム、右側にモバイルプレビューを配置してください。

モバイルでは設定とプレビューを切り替えられるようにしてください。

## Organization-level Branding

- Organization Display Name
- Organization Logo Upload
- Primary Color
- Secondary Color
- Accent Color
- Background Color
- Support Email
- Support Phone
- Website
- Terms Link
- Privacy Policy Link
- Default Welcome Message
- Default Card Style

## Program-level Branding

- Program Display Name
- Program Logo
- Sponsor Logo
- Co-branding
- Custom Card Background
- Custom Card Message
- Welcome Page Title
- Welcome Page Description
- Beneficiary Instructions
- Assistance Credit Name
- WhatsApp Template
- SMS Template
- Email Template

Program単位のブランド設定がない場合は、Organizationのデフォルトブランドを使用してください。

## Card Design Templates

最低限以下を用意してください。

1. Soft Modern
2. Minimal
3. Corporate
4. Government
5. Community
6. Emergency Relief

ロゴ画像のアップロード、背景画像のアップロード、色変更が実際に機能するようにしてください。

画像サイズと形式を検証し、不正なSVGやスクリプトを含む画像を直接実行しないでください。

正式な企業・政府のロゴが提供されていない場合は、デモ用の仮ロゴやテキストロゴを使用してください。

## Live Preview

以下の画面をプレビューできるようにしてください。

- WhatsApp Message
- SMS Message
- Welcome Page
- Login / OTP
- Assistance Card
- Claim Page
- Wallet Home
- Wallet Detail
- Transaction History
- Payment Journey

## Brand Actions

- Save Draft
- Preview
- Publish
- Reset to Default
- Duplicate Brand Profile

Publish後は受益者側の該当プログラムにブランド設定が反映されるようにしてください。

公開済みのブランドとDraftを分けて管理してください。

## Branding Restrictions

以下はブランド設定によって削除・変更しないでください。

- Payment Provider Attribution
- Official DuitNow QR Branding
- Mandatory Regulatory Disclosures
- Security Warnings
- Required Terms & Privacy Information
- MCC Restrictions
- Credit Amount
- Expiry Rules
- Authentication Requirements

Powered by gifteeは、契約に応じた共同ブランディング表示としてください。

本番Soft Space SDKのロゴ、カラー、画面変更は、SDKが許容する範囲に限定されます。

デモ上で再現できることと、本番で確認済みのことを混同しないでください。

---

# 20. Distribution Management

Assistance Creditの発行・配布を管理してください。

## Distribution Methods

- Individual Distribution
- Bulk Distribution
- CSV Distribution
- Scheduled Distribution
- Recurring Distribution
- Emergency Distribution

## Distribution Channels

- WhatsApp
- SMS
- Email
- Individual Secure Link

すべてMock Distributionとしてください。

実際のWhatsApp、SMS、Emailを送信しないでください。

## Distribution Workflow

Draft → Review → Approved → Issued → Sent → Delivered → Claimed

エラー時は以下を表示してください。

- Failed
- Cancelled
- Expired

## Distribution History

- Batch ID
- Program
- Beneficiary
- Amount
- Distribution Channel
- Sent Date
- Delivery Status
- Claim Status
- Claim Date
- Expiry Date

## Message Templates

組織別・プログラム別・言語別に設定できるようにしてください。

Example EN:

You have received RM200 in assistance from Community Care Foundation.

This assistance can be used at eligible grocery and food merchants through DuitNow QR.

Please claim your assistance using the secure link below.

Example JP:

Community Care FoundationよりRM200の生活支援クレジットが届きました。

対象となる食料品店や飲食店で、DuitNow QRを利用してお支払いいただけます。

以下のリンクから支援をお受け取りください。

金額、プログラム名称、有効期限、組織名称をテンプレート変数として管理してください。

---

# 21. Beneficiary Wallet — Existing National QR Prototype

受益者側の画面は、添付HTMLプロトタイプを基準に構築してください。

既存HTMLの画面遷移、コンポーネント、アニメーション、モバイルレイアウト、Presenter Modeを確認してください。

可能な限り既存のUI構造を維持してください。

HTMLを独立したiframeとして表示するだけではなく、Organization Dashboardのデータと連動する構造にしてください。

元のHTMLはReferenceとして保存し、上書きしないでください。

## Screen Flow

### 01. Assistance Notification

WhatsApp / SMSによる受取通知。

組織名、支援目的、支援金額、受取リンクを表示します。

### 02. Welcome Page

組織ロゴとブランドカラーを表示します。

以下の3ステップを分かりやすく案内してください。

1. Confirm your identity
2. Claim your assistance
3. Scan and pay at eligible merchants

### 03. Mobile / Email Authentication

既存プロトタイプと同様に携帯電話番号またはEmailを使用します。

### 04. OTP Verification

6桁OTPによる認証シミュレーション。

デモデータの自動入力を可能としてください。

### 05. Pending Assistance

以下を表示してください。

- Funding Organization
- Program Name
- Assistance Card
- Amount
- Claim Deadline
- Spending Expiry
- Allowed Categories
- Beneficiary Message

### 06. Claim Assistance

Claim Now / Claim Laterを用意してください。

### 07. Wallet Registration

新規ユーザーの場合、既存Soft Space SDKのBasic Registrationを模擬表示してください。

### 08. Wallet PIN Creation

6桁PINの設定・再入力をシミュレーションしてください。

### 09. Claim Validation

以下を模擬確認してください。

- Account
- Eligibility
- Assistance Value
- Funding Availability
- Wallet Limit
- KYC Requirement

### 10. eKYC

既存プロトタイプの以下のフローを再現してください。

- Explanation before ID check
- MyKad front and back
- Confirm details
- Verification result

実際の本人確認書類の撮影、収集、外部送信は行わないでください。

### 11. Assistance Claimed

支援受取完了画面。

残高、利用可能用途、有効期限を表示します。

### 12. Wallet Home

以下を表示してください。

- Greeting
- Total Active Assistance
- Pending Assistance
- Scan to Pay
- My Assistance Credits
- Expiring Soon
- Recent Transactions
- Help & Support

### 13. Wallet

支援クレジットごとにカードを表示します。

- Available
- Pending
- Partially Used
- Fully Used
- Expired

### 14. Credit Detail

- Original Value
- Remaining Amount
- Funding Organization
- Program
- Allowed Categories
- Claim Date
- Spending Expiry
- Transactions

### 15. User Scan

既存Soft Space SDKのQRスキャン画面を再現してください。

### 16. Merchant Validation

加盟店カテゴリー、MCC、有効期限、利用可能残高を判定してください。

### 17. Payment Amount

支払い金額を入力します。

Total Wallet Balanceではなく、Eligible Spending Balanceを表示してください。

### 18. Payment Authorization

6桁PINによる決済承認をシミュレーションしてください。

### 19. Payment Processing

決済処理中の状態を表示します。

### 20. Payment Result

以下の状態を再現してください。

- Success
- Declined
- Insufficient Balance
- MCC Restricted
- Credit Expired
- Invalid QR
- Provider Unavailable
- Network Error
- Unknown / Pending Result

### 21. Payment Receipt

- Merchant
- Paid Amount
- Date & Time
- Transaction ID
- Remaining Balance
- Assistance Program Used
- Payment Status

Mock Payment / Demo Transactionであることを明示してください。

### 22. Transaction History

受取、Claim、決済、取消・返戻を表示してください。

### 23. Profile

- Basic / Verified Wallet
- Masked Identity
- Language
- Help
- Terms
- Privacy

### 24. Support

以下の問い合わせ項目を用意してください。

- How to claim
- Where to use
- Payment failed
- Assistance expired
- Balance inquiry
- Contact support

## KYC Assumptions

添付HTMLにおけるRM250のギフト単価基準、RM4,999の残高上限等は、変更可能なDemo Configurationとして扱ってください。

本番の法令・規制・Soft Space仕様として確定済みとは表示しないでください。

認証情報やPINを本番想定の平文データとして保存しないでください。

---

# 22. Restricted Balance Architecture

既存National QRプロトタイプは、Claim後のギフトを一つのSpendable Balanceとして表示しています。

今回のSocial Impact Platformでは、支援原資ごとの用途制限と利用期限を維持する必要があります。

## Example

同一受益者が以下の支援を受け取っています。

| Program | Balance | Allowed Category |
|---|---:|---|
| Government Food Assistance | RM200 | Groceries |
| Corporate Medical Assistance | RM150 | Healthcare |
| NGO Mobility Assistance | RM200 | Fuel / Transportation |

Total Available Assistance：RM550

ただし、ガソリンスタンドではNGO Mobility AssistanceのRM200のみ利用可能です。

## Payment Allocation Logic

1. 対象受益者の有効な支援枠を取得する。
2. 期限切れの支援枠を除外する。
3. MCC条件に適合しない支援枠を除外する。
4. 利用可能残高を取得する。
5. 決済に利用する支援枠を確定する。
6. 金額を確保する。
7. Mock Paymentを実行する。
8. 成功時のみ確定減算する。
9. Program IDとFunding Sourceを取引に記録する。
10. DashboardとLedgerを更新する。

複数の支援枠が利用可能な場合、デモでは以下の方針を採用してください。

- ユーザーが明示的に指定した支援枠を優先する。
- 自動選択の場合は、有効期限が近い利用可能な支援枠を優先する。
- 同順位の場合は発行日時等で決定的に並べ替える。
- 異なる原資間の合算利用は許可設定がある場合にのみ行う。

失敗した取引で残高を減算しないでください。

処理結果が不明な場合は勝手に成功・失敗を確定せず、Pendingとして管理してください。

本番National QRとの接続時には、実際の決済残高と資金保有の正本は既存決済基盤とします。

Social Impact Platformが独立した第二の決済残高を持つことを前提にしないでください。

Claim後のMCC制限、利用期限、原資属性の保持方法は本番連携のFit-Gap項目としてください。

---

# 23. National QR Integration

National QRは今回新規開発する決済ネットワークではありません。

giftee / Soft Space / YGGで構築している既存基盤を利用します。

## Confirmed Scope

- User Scan only
- DuitNow QR
- MCC Settings
- Configurable Spending Expiry

## Out of Scope

- Merchant Scan
- Customer-presented QR
- SKU-level control
- Independent payment processing infrastructure
- Real money movement
- Live payment authorization

Merchant Scan関連のメニュー、画面、モードを今回のデモに追加しないでください。

## Integration Architecture

Organization Dashboard → Social Impact Platform → National QR Adapter → Existing giftee / YGG / Soft Space Infrastructure → PayNet / DuitNow QR

## Responsibility Boundary

### Social Impact Platform

- Organization Management
- Program Management
- Funding Management
- Beneficiary Management
- Branding
- MCC Configuration
- Expiry Configuration
- Issuance Instructions
- Dashboard
- Reporting
- Reconciliation Management

### Existing National QR Infrastructure

- Wallet Registration
- Wallet Authentication
- Assistance Claim Processing
- Payment Authorization
- User Scan
- DuitNow QR Processing
- Actual Wallet Balance
- Payment Result
- Reversal
- Settlement Data

## Mock Integration

以下はデモ用の概念的なAdapter Interfaceです。

- issueCredit()
- distributeCredit()
- claimCredit()
- getWalletBalance()
- getEligibleBalance()
- resolveMerchantQR()
- validatePayment()
- authorizePayment()
- getTransactionStatus()
- reverseTransaction()
- getSettlementRecords()

実際のパートナーAPI名称や仕様ではありません。

本番APIを推測して実装しないでください。

Mock Adapterと将来的なLive Adapterを分離してください。

デモでは実際の外部API、カメラ、銀行、決済ネットワークとの接続は不要です。

---

# 24. Payment Simulator

管理者・Presenterが決済の動作を自由に確認できるシミュレーターを実装してください。

## Mock Merchants

以下の加盟店タイプを用意してください。

- Community Supermarket
- Local Grocery Store
- Community Restaurant
- Fast Food Restaurant
- Community Pharmacy
- Local Clinic
- Petrol Station
- Book Store
- Public Transportation
- Clothing Store
- Electronics Store
- Unknown MCC Merchant

各加盟店に以下を設定してください。

- Merchant ID
- Merchant Name
- MCC
- Category Group
- Region
- Mock QR
- Acceptance Status

## Simulation Controls

- Select Beneficiary
- Select Assistance Credit
- Select Merchant
- Select Transaction Amount
- Select Mock Payment Result
- Simulated Date / Expiry Scenario
- Simulate Reversal

## Required Test Scenarios

1. 食料支援でスーパーを利用 → Success
2. 食料支援で薬局を利用 → Declined
3. 医療支援で薬局を利用 → Success
4. ガソリン支援でガソリンスタンドを利用 → Success
5. 有効期限切れ → Declined
6. 利用可能残高不足 → Declined
7. MCC不明 → Declined for restricted credit
8. 未Claimの支援枠 → Declined
9. 停止中のプログラム → Declined
10. Network Error → Balance unchanged or reserved pending resolution
11. Duplicate Transaction → No duplicate deduction
12. Reversal → Restore eligible balance or correct expired-fund ledger treatment

すべての取引結果を履歴に反映してください。

---

# 25. Transactions

## Transaction List

- Transaction ID
- Date & Time
- Organization
- Program
- Beneficiary ID
- Merchant
- MCC
- Category
- Transaction Amount
- Reversed Amount
- Net Amount
- Payment Status
- Settlement Status
- Funding Source
- Assistance Credit ID

## Transaction Status

- Initiated
- Pending
- Authorized
- Successful
- Declined
- Failed
- Reversed
- Partially Reversed

## Transaction Detail

- Payment Timeline
- Merchant Information
- Rule Validation Result
- Assistance Credit Allocation
- Funding Source
- Payment Reference
- Reversal Information
- Settlement Information
- Audit Trail

## Reversal

成功取引の取消・返戻をシミュレーションできるようにしてください。

- Full Reversal
- Partial Reversal
- Reversal Reason
- Approval Status
- Original Transaction Reference

取消額が元取引の返戻可能額を超えないようにしてください。

同じ返戻を複数回適用しないでください。

---

# 26. Finance & Reconciliation

Finance Dashboardは、支援原資の管理とgifteeの収益管理を区別してください。

## Funding Metrics

- Funding Received
- Funding Allocated
- Credits Issued
- Pending Claims
- Active Outstanding Balance
- Gross Utilization
- Reversals
- Net Utilization
- Expired Funds
- Returned Funds
- Reallocated Funds
- Unallocated Funding

## Commercial Metrics

- Transaction Fee Revenue
- Issuance Fee Revenue
- Platform Fee
- Setup Fee
- Campaign Management Fee
- API Fee
- White-label Fee
- Other Service Revenue

## Default Fee Assumptions

| Business Model | Default Rate | Fee Basis |
|---|---:|---|
| Corporate CSR | 4% | Net Utilized Amount |
| NGO & Foundation | 3% | Net Utilized Amount |
| Government | 3% | Net Utilized Amount |
| Individual Giving | 3% | Contract-defined |
| Loyalty Points Donation | 3% | Conversion / Issuance |
| Merchant Sponsored | 4% | Net Utilized Amount |
| Disaster Relief | 3% | Net Utilized Amount |

これらは事業計画上の仮説であり、確定した顧客契約ではありません。

契約・組織・プログラムごとに変更可能としてください。

## Fee Configuration

- Fee Type
- Fee Rate
- Fee Basis
- Payer
- Billing Frequency
- Fixed Fee
- Tax Configuration
- Effective Date

支援原資とは別にサービス料を請求するモデルを初期設定としてください。

## Reconciliation

以下のデータの照合をシミュレーションしてください。

- Platform Transaction
- National QR Mock Transaction
- Settlement Record
- Reversal Record
- Funding Ledger

## Reconciliation Status

- Matched
- Pending
- Amount Mismatch
- Missing Transaction
- Missing Settlement
- Duplicate Reference
- Under Review
- Resolved

## Finance Reports

- Program Finance Statement
- Funding Movement Report
- Transaction Settlement Report
- Fee Revenue Report
- Unused Fund Report
- Expiry Report
- Reconciliation Report

CSV Exportを実装してください。

PDFまたは印刷用レポートも生成できるようにしてください。

## Financial Integrity

- 金額は整数のsen単位、またはDecimalで管理する。
- 浮動小数点誤差による残高差異を防ぐ。
- 取消をNet Utilizationに反映する。
- 原資と手数料を混在させない。
- 複数プログラムの合算時に原資や取引を二重計上しない。
- 未利用原資を自動的に収益計上しない。

---

# 27. Impact Analytics

社会支援の利用状況を誰でも理解できるダッシュボードを構築してください。

## Impact Metrics

- Beneficiaries Registered
- Beneficiaries Reached
- Beneficiaries Who Claimed
- Beneficiaries Who Utilized
- Total Assistance Issued
- Net Assistance Utilized
- Average Assistance per Beneficiary
- Utilization Rate
- Claim Rate
- Spending Frequency
- Spending by Category
- Spending by Region
- Expiry Rate

## Output vs Outcome

必ず以下を区別してください。

### Output

システム上の取引・支援実績から計算できる指標。

- 支援人数
- 支援金額
- 利用額
- 取引件数
- 利用カテゴリー
- 利用率

### Outcome

実際の社会的成果。

- 食料アクセスの改善
- 生活の安定
- 医療アクセスの改善
- 就学継続
- 災害後の生活再建

Outcomeは決済データだけでは自動的に証明できません。

NGO等が収集するアンケートや調査結果を登録できる機能を用意してください。

## Outcome Data

- Metric Name
- Baseline
- Target
- Actual Result
- Measurement Period
- Data Source
- Evidence
- Verification Status

模擬OutcomeはDemo Dataとして表示してください。

## Charts

以下を実装してください。

- Monthly Utilization Trend
- Funding-to-Utilization Funnel
- Spending by MCC
- Beneficiaries by Group
- Program Performance
- Region Breakdown
- Claim Cohort
- Expiry Forecast
- Funding Source Contribution

必要以上の3Dチャート、複雑なグラフ、過度な色分けは使用しないでください。

数字とチャートから意味が読み取れることを優先してください。

---

# 28. Reports

顧客が社内報告、寄付者報告、行政報告に利用できるレポートを構築してください。

## Report Types

### Corporate CSR Report

- Program Overview
- CSR Funding
- Beneficiaries
- Utilization
- Spending Categories
- Regional Breakdown
- Reported Outcomes

### NGO / Foundation Report

- Donor Contributions
- Fund Allocation
- Beneficiary Distribution
- Monthly Utilization
- Restricted Funds
- Unused Funds

### Government Report

- Approved Budget
- Eligible Beneficiaries
- Distribution Status
- District-level Utilization
- Audit Trail
- Reconciliation

### Donor Report

- Donation Amount
- Funding Program
- Distribution
- Aggregated Utilization
- Reported Outcomes

### Loyalty Report

- Points Donated
- MYR Converted
- Member Participation
- NGO Allocation
- Assistance Utilized

### Sponsor Report

- Sponsored Budget
- Active Campaigns
- Spending Categories
- Beneficiaries
- Sponsor Visibility
- Reported Outcomes

### Disaster Relief Report

- Emergency Funding
- Beneficiaries Reached
- Distribution Speed
- Assistance Utilized
- Remaining Funding
- Regional Overview

## Report Settings

- Organization
- Program
- Date Range
- Language
- Logo
- Report Type
- Aggregated / Detailed View
- Export Format

組織ロゴとブランドカラーをレポートに反映できるようにしてください。

寄付者・スポンサー向けレポートでは、個人を特定できる受益者情報を非表示にしてください。

---

# 29. giftee Platform Admin

giftee側がすべての組織の導入・運営を管理する画面を構築してください。

## Admin Dashboard

以下を表示してください。

- Total Organizations
- Active Organizations
- Active Programs
- Total Funding
- Net Utilized GMV
- Total Beneficiaries
- Transaction Count
- Platform Revenue
- Pending Reconciliation
- Failed Transactions
- Expiring Credits

## Admin Navigation

- Platform Overview
- Organizations
- Business Models
- Program Templates
- MCC Master
- Merchant Directory
- Funding Overview
- Transactions
- Finance & Revenue
- Reconciliation
- National QR Integration
- Brand Management
- Users & Roles
- Audit Logs
- Demo Configuration

## Organization Detail

giftee管理者は以下を管理できます。

- Organization Information
- Business Model
- Account Status
- Contract Configuration
- Fee Structure
- Default Branding
- Programs
- Funding
- Transactions
- Revenue
- Reconciliation
- Integration Status

## Organization Onboarding

以下のWizardを実装してください。

1. Organization Type
2. Organization Information
3. Business Model
4. Administrator Invitation（Mock）
5. Commercial Configuration
6. Default Brand
7. MCC Policy
8. Review & Activate

## Integration Monitor

以下を模擬表示してください。

- National QR Adapter Status
- Mock API Requests
- Webhook Events
- Payment Processing Status
- Error Logs
- Last Synchronization
- Reconciliation Exceptions

接続済みの本番システムと誤認されないようにMock Environmentを明示してください。

---

# 30. User Roles & Permissions

Role-based Access Controlを実装してください。

| Role | Primary Permissions |
|---|---|
| Platform Admin | 全体設定・組織管理・横断レポート |
| Organization Admin | 自組織の全体管理 |
| Program Manager | プログラム作成・編集 |
| Finance Manager | 原資・手数料・精算管理 |
| Operations Staff | 受益者登録・発行・配布 |
| Eligibility Officer | 対象者審査 |
| Approver | 承認・却下 |
| Impact Analyst | 集計・成果レポート |
| NGO Partner | 割り当てられた対象者・プログラム |
| Donor / Sponsor | 許可された集計情報 |
| Loyalty Member | 自身の交換・寄付履歴 |
| Auditor | 閲覧・監査履歴 |
| Beneficiary | 自身の支援枠・利用履歴 |

組織IDに基づくデータ分離を実装してください。

URLを直接変更するだけで他組織の情報が閲覧できないようにしてください。

Role Switcherはデモ専用機能とし、明示的にDemo Mode内に配置してください。

---

# 31. UI / UX Design Philosophy

今回のデザインにおいて最も重要なのは、分かりやすさ、親しみやすさ、信頼感です。

金融・政府向けの無機質で難しい管理画面にしないでください。

一方で、過度にカジュアルな消費者アプリにもならないようにしてください。

Social Impact、Humanity、Transparency、Trustを表現するデザインとしてください。

## Design Keywords

- Soft
- Warm
- Human-centered
- Approachable
- Calm
- Trustworthy
- Modern
- Clean
- Minimal
- Accessible
- Professional

## Design Principles

1. One clear primary action per screen.
2. Minimize unnecessary information.
3. Use progressive disclosure.
4. Use simple and consistent navigation.
5. Prefer clear labels over technical terminology.
6. Use icons to support understanding, not replace text.
7. Maintain generous spacing.
8. Present key information before details.
9. Keep workflows predictable.
10. Design for non-technical users.

---

# 32. Design System

柔らかい色を中心としたデザインシステムを構築してください。

## Suggested Color Palette

| Role | Color | HEX |
|---|---|---|
| Primary | Soft Teal | #397D71 |
| Primary Dark | Deep Teal | #285C54 |
| Secondary | Sage Green | #A8C4AE |
| Primary Tint | Pale Mint | #E7F2EC |
| Background | Warm Off-white | #FAF9F6 |
| Surface | White | #FFFFFF |
| Alternative Surface | Warm Stone | #F3F1EC |
| Accent | Soft Blue | #B8CDDE |
| Secondary Accent | Soft Lavender | #D8D0E8 |
| Warm Accent | Sand | #E9DCC5 |
| Main Text | Charcoal Green | #25342F |
| Secondary Text | Muted Grey | #66736E |
| Border | Light Sage Grey | #E3E9E4 |
| Success | Green | #43805D |
| Warning | Muted Amber | #A97027 |
| Error | Muted Red | #B44D4D |

これらは推奨配色です。

WCAG AA相当のコントラストを満たすため、必要に応じて調整してください。

淡い色は主に背景・カード・補助要素に利用し、重要な文字は十分なコントラストを確保してください。

## Typography

English:

- Inter

Japanese:

- Noto Sans JP
- Suitable system font fallback

数字の表示にはtabular numeralsを利用してください。

## Layout

- 8px spacing system
- Generous white space
- Rounded corners
- 10–16px card radius
- Subtle borders
- Minimal shadow
- Clear hierarchy
- Responsive layouts

## Components

共通コンポーネントを作成してください。

- Button
- Input
- Select
- Checkbox
- Radio
- Date Picker
- Search Bar
- Filter
- KPI Card
- Status Badge
- Data Table
- Modal
- Drawer
- Tabs
- Stepper
- Chart
- Empty State
- Loading State
- Error State
- Notification
- Assistance Card
- Organization Switcher
- User Switcher
- Language Switcher

## Icons

Lucide Icons等の統一されたラインアイコンを使用してください。

EmojiをUIに使用しないでください。

## Avoid

- 強すぎるグラデーション
- 過度な影
- 原色の多用
- 不要なアニメーション
- 文字が密集した画面
- 小さすぎる文字
- アイコンのみで意味が分からない操作
- 同じ画面内に多数の主要アクション
- 装飾だけのチャート
- 過度に大きな見出し

---

# 33. Accessibility

社会支援に関係するプラットフォームであるため、Accessibilityを重視してください。

特にBeneficiary Walletは、高齢者、デジタル機器に不慣れなユーザー、視力が低いユーザー等も想定してください。

- 読みやすい文字サイズ
- 十分な文字コントラスト
- 明確なボタン
- 大きめのタップ領域
- 短く分かりやすい説明
- 入力エラーの具体的な案内
- Keyboard Navigation
- Focus Indicator
- Screen Reader Label
- Semantic HTML
- Reduced Motion Support

色だけで決済成功・失敗や承認ステータスを判定させないでください。

アイコンとテキストも併用してください。

---

# 34. Demo Presentation Mode

経営メンバー、社内関係者、企業、政府、NGOへの説明に利用できるPresenter Modeを実装してください。

既存National QR HTMLのPresenter Modeを参考にしてください。

## Presenter Controls

- Business Model
- Organization
- Use Case
- Program
- Role
- Demo User
- Language
- Brand
- Beneficiary
- New / Existing Wallet
- Basic / Verified Wallet
- Mock KYC Result
- Assistance Amount
- Merchant MCC
- Expiry Scenario
- Payment Result
- Reversal
- Jump to Screen
- Restart Demo

これらの操作パネルは通常の組織管理画面・受益者画面とは分離してください。

## Presentation Layout

以下の3つの表示モードを用意してください。

### Dashboard Only

Organization Dashboardのみを表示します。

### Beneficiary Only

スマートフォン画面のみを表示します。

### Side-by-side Journey

左側にOrganization Dashboard、右側にBeneficiary Mobile Previewを表示します。

管理者による発行が右側の受益者画面に反映され、受益者による決済が左側のダッシュボードに反映されることを確認できるようにしてください。

このSide-by-side Modeをデモの重要機能として実装してください。

## Demo Scenario Library

以下の7つの代表シナリオを用意してください。

1. Corporate Food Assistance
2. NGO Monthly Living Assistance
3. Government Fuel & Mobility Support
4. Individual Donor Family Assistance
5. Loyalty Points for Education
6. Merchant Sponsored Meals
7. Emergency Flood Relief

代表シナリオ以外の65ユースケースもテンプレートから生成し、同じEnd-to-End Flowを体験できるようにしてください。

---

# 35. Sample Demo Scenarios

以下のシナリオを事前設定してください。

## Scenario A：Corporate CSR

Organization：Community Care Corporation

Program：Food for Families

Funding：RM100,000

Beneficiaries：500

Assistance：RM200 per beneficiary

Allowed MCC：Groceries / Food

Validity：90 days

Fee：4% of net utilization

Demo：

企業が支援プログラムを作成し、食料支援を発行します。

受益者がRM45をスーパーで利用し、ダッシュボードが更新されます。

## Scenario B：NGO

Organization：Hope Community NGO

Program：Monthly Living Assistance

Funding：RM60,000

Beneficiaries：200

Monthly Assistance：RM150

Distribution Period：2 months

Allowed MCC：Groceries / Daily Essentials

Demo：

対象者への毎月の支援配布、Claim、決済、寄付者レポートを表示します。

## Scenario C：Government

Organization：Selangor State Demo

Program：Mobility & Fuel Assistance

Funding：RM500,000

Beneficiaries：5,000

Assistance：RM100

Allowed MCC：Fuel / Transportation

Validity：60 days

Demo：

ガソリンスタンドでのRM30決済成功と、対象外カテゴリーでの決済拒否を表示します。

## Scenario D：Individual Giving

Organization：Community Giving Partner

Program：Family Assistance

Donation：RM200

Funding Recipient：Community Care Foundation

Allowed MCC：Groceries / Healthcare

Demo：

Donor Perspectiveから寄付をシミュレーションし、NGOへの配分、受益者の支援受取、利用実績報告まで確認します。

## Scenario E：Loyalty Points Donation

Organization：Bank for Good Demo

Points Donated：10,000

Demo Conversion Rate：100 points = RM1

Converted Assistance：RM100

Issuance Fee：RM3

Program：Education for All

Allowed MCC：Education / Books

Demo：

Loyalty Memberからポイント寄付をシミュレーションし、支援原資への変換、プログラムへの配分、利用まで確認します。

## Scenario F：Merchant Sponsored Giving

Organization：Community Retail Sponsor

Program：Sponsored Meals

Funding：RM50,000

Beneficiaries：1,000

Assistance：RM50

Allowed MCC：Food & Dining

Demo：

スポンサーがブランドカードを設定し、食事支援を発行します。

受益者がRM15を対象飲食店で利用する流れを確認します。

## Scenario G：Disaster Relief

Organization：Emergency Relief Network

Program：Flood Recovery Assistance

Funding：RM150,000

Beneficiaries：300

Assistance：RM500

Allowed MCC：Groceries / Healthcare / Fuel

Validity：30 days

Demo：

被災者の一括登録、Emergency Distribution、模擬本人確認、QR決済、緊急支援レポートを表示します。

---

# 36. Demo Data

マレーシア市場を想定した自然なデモデータを作成してください。

## Minimum Dataset

- 1 giftee Platform Admin tenant
- 8 client organizations
- 7 business models
- 65 program templates
- 14以上の実際に登録されたデモプログラム
- 300以上の架空受益者レコード
- 各プログラムのFunding Records
- 複数のFunding Partners
- MCC Master
- 20以上のMock Merchants
- 500以上の模擬取引
- 過去6か月程度の取引履歴
- 期限切れ、取消、失敗、未Claim等のシナリオ
- Organization Brand Profiles
- Role-based Demo Accounts

全65テンプレートについて、デモ開始時に適切なプログラムと受益者を生成できるようにしてください。

大きな予算・受益者数を使用する代表シナリオと、実際に生成された個別レコードの集計値を混同しないでください。

サンプル数値をダッシュボードに直接ハードコードしないでください。

KPI、チャート、残高、レポートは共通データから算出してください。

Demo Data Resetを実装し、任意の操作後に初期状態へ戻せるようにしてください。

同じシードから同じ初期データが生成されるようにしてください。

---

# 37. Technical Architecture

以下を推奨技術構成とします。

既存開発環境に合わせて合理的に調整してください。

## Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide Icons
- Recharts

## Forms & Validation

- React Hook Form
- Zod

## Data Tables

- TanStack Table

## Internationalization

- next-intl、または同等の翻訳辞書ベースの仕組み

## Backend

- Next.js Route Handlers
- Modular Service Layer
- Repository Pattern

## Database

- Prisma
- SQLite for local demo、またはPostgreSQL

デモのセットアップを簡単にするため、外部有料サービスがなくても起動できる構成を優先してください。

必要に応じて将来PostgreSQLへ移行できる構造としてください。

## Authentication

Demo AuthenticationとRole Switcherを実装してください。

本番認証、本人確認、決済認証とは区別してください。

## Testing

- Vitest
- Playwright
- Functional Integration Tests

## Architecture Principle

Modular Monolithを基本としてください。

デモのために不要なMicroservicesや複雑なクラウド構成を導入しないでください。

---

# 38. Core Data Model

以下のデータエンティティを設計してください。

## Organization & Access

- Organization
- OrganizationMembership
- User
- Role
- Permission
- BrandProfile
- BrandAsset

## Programs

- BusinessModel
- UseCaseTemplate
- AssistanceCategory
- Program
- ProgramVersion
- ProgramApproval

## Funding

- FundingSource
- FundingRecord
- FundingAllocation
- FundLedgerEntry
- CommercialAgreement
- FeeRecord

## Beneficiaries

- Beneficiary
- BeneficiaryGroup
- EligibilityRecord
- ProgramEnrollment

## Assistance Credits

- AssistanceProduct
- AssistanceCredit
- CreditAllocation
- CreditBalanceEvent
- SpendingRule
- ExpiryPolicy

## MCC & Merchant

- MCCMaster
- MCCCategoryGroup
- Merchant
- MerchantCategoryMapping

## Distribution

- DistributionBatch
- DistributionRecord
- MessageTemplate
- NotificationEvent

## Payments

- Transaction
- TransactionAllocation
- PaymentEvent
- Reversal
- SettlementRecord
- ReconciliationRecord

## Impact

- ImpactMetric
- OutcomeRecord
- Report

## System

- AuditLog
- DemoScenario
- DemoSession
- IntegrationEvent

各レコードに必要に応じてorganizationId、programId、createdAt、updatedAt、statusを保持してください。

取引・資金台帳・監査履歴は、過去の情報を単純に上書きする構造にしないでください。

---

# 39. Suggested Project Structure

以下を参考にディレクトリを整理してください。

giftee-social-impact-platform/

- app/
  - demo/
  - admin/
  - organization/
  - programs/
  - beneficiaries/
  - credits/
  - distribution/
  - funding/
  - transactions/
  - finance/
  - impact/
  - reports/
  - brand-studio/
  - beneficiary/
- components/
  - ui/
  - layout/
  - dashboard/
  - charts/
  - tables/
  - forms/
  - branding/
  - wallet/
  - payment/
  - demo/
- modules/
  - organizations/
  - programs/
  - funding/
  - beneficiaries/
  - credits/
  - mcc/
  - expiry/
  - distribution/
  - finance/
  - reporting/
  - impact/
- integrations/
  - national-qr/
    - adapter.ts
    - mock-adapter.ts
    - types.ts
- i18n/
  - en.json
  - ja.json
- prisma/
  - schema.prisma
  - seed.ts
- reference/
  - national-qr-prototype.html
  - business-strategy.pdf
- tests/
- docs/
- README.md

実際の技術構成に応じて変更して構いませんが、責務ごとに整理してください。

---

# 40. State Management & Functional Integrity

今回のデモでは、各画面が実際に連動していることが非常に重要です。

以下を必ず実現してください。

## Example 1：Program Creation

新規プログラムを作成する。

→ Program Listに追加される。

→ DashboardのProgram Countが更新される。

→ Beneficiary登録が可能になる。

## Example 2：Funding

RM100,000をFundingとして登録する。

→ Received Fundingが更新される。

→ 発行可能な金額が更新される。

→ Finance Ledgerに記録される。

## Example 3：Distribution

RM200の支援枠を発行する。

→ ProgramのIssued Amountが更新される。

→ BeneficiaryのPending Assistanceが更新される。

→ Distribution Historyに追加される。

## Example 4：Claim

BeneficiaryがRM200をClaimする。

→ Pending Assistanceが減る。

→ Active Assistanceが増える。

→ Organization DashboardのClaim Rateが更新される。

## Example 5：Payment

BeneficiaryがRM45を決済する。

→ 対象支援枠がRM200からRM155になる。

→ Net Utilized AmountがRM45増加する。

→ Transaction Historyに記録される。

→ Spending by MCCが更新される。

→ Finance Ledgerが更新される。

→ Impact Analyticsが更新される。

## Example 6：Payment Failure

対象外MCCで決済する。

→ Payment Declinedが表示される。

→ 残高は変わらない。

→ Failed Transactionが記録される。

## Example 7：Branding

Organization Logoを変更してPublishする。

→ Beneficiary Welcome Pageに反映される。

→ Assistance Cardに反映される。

→ Wallet Headerに反映される。

→ Report Brandingに反映される。

## Example 8：Language

Englishから日本語に変更する。

→ 現在の画面が日本語になる。

→ Program、User、Organization、金額、状態は維持される。

---

# 41. Security & Privacy

今回のアウトプットはデモですが、プロダクトとして合理的なセキュリティ設計を行ってください。

- Synthetic Data Only
- No Real Payment
- No Real Identity Documents
- No Real OTP Delivery
- No Real SMS / WhatsApp Delivery
- No Production API Credentials
- Tenant Isolation
- Role-based Access
- Server-side Validation
- Audit Logging
- Safe File Upload
- Sensitive Data Masking
- Input Sanitization
- Idempotent Transaction Processing

デモ認証情報を本番用認証情報として扱わないでください。

外部へのデプロイを行う場合は、デモモードと架空データのみであることを明確にしてください。

---

# 42. Implementation Priority

## Phase 1：Application Foundation

- Project Setup
- Design System
- English / Japanese Switching
- Global Navigation
- Demo Experience Hub
- Organization Switcher
- Role Switcher
- Use Case Switcher
- Core Database
- Demo Seed Data

## Phase 2：Organization Dashboard

- Overview
- Programs
- All 65 Use Case Templates
- Program Builder
- Funding
- Beneficiary Management
- Spending Rules
- MCC Master
- Expiry Management
- Assistance Credit Products

## Phase 3：Branding & Distribution

- Brand Studio
- Logo Upload
- Card Customization
- Brand Publishing
- Message Templates
- Credit Issuance
- Mock Distribution
- Beneficiary Preview

## Phase 4：National QR Experience

- Existing Prototype Adaptation
- Beneficiary Authentication
- Claim Journey
- Mock KYC
- Wallet
- Restricted Balance
- User Scan Simulator
- Payment Authorization
- Payment Success / Failure
- Transaction History
- Reversal

## Phase 5：Finance & Impact

- Finance Dashboard
- Funding Ledger
- Reconciliation
- Commercial Configuration
- Impact Analytics
- Reports
- CSV Export
- PDF / Print-ready Reports

## Phase 6：Presenter & Quality Assurance

- Side-by-side Demo
- Guided Demo
- All Seven Scenario Presets
- Demo State Reset
- Language QA
- Mobile QA
- Functional Tests
- Visual QA
- Final Documentation

各Phaseで実際に動作する機能を構築してください。

中途半端な画面数を増やすよりも、End-to-End Flowが機能することを優先してください。

---

# 43. Acceptance Criteria

以下の条件を満たすまで、デモを完成と判断しないでください。

## Business Models

- 7事業モデルすべてを選択できる。
- 65ユースケースすべてが存在する。
- ユースケース検索が機能する。
- 各テンプレートからプログラムを作成できる。
- 選択したユースケースに応じて関連するユーザーが切り替わる。

## Language

- 英語と日本語を切り替えられる。
- 主要画面の翻訳が完了している。
- 言語切替で入力データが消失しない。
- Beneficiary Walletも翻訳される。

## Organization & User

- Organization Switcherが機能する。
- Role Switcherが機能する。
- User Switcherが機能する。
- 組織ごとにデータが分離されている。
- 権限によって表示・操作が変わる。

## Program & Funding

- プログラムを新規作成できる。
- 原資を登録できる。
- 対象者を登録できる。
- プログラムを承認できる。
- 予算超過を防止できる。

## Branding

- ロゴをアップロードできる。
- カラーを変更できる。
- カードデザインを変更できる。
- プレビューを確認できる。
- Publish後にWalletへ反映される。
- 組織とプログラムのブランドを区別できる。

## MCC & Expiry

- MCCカテゴリーを選択できる。
- 利用期限を設定できる。
- 対象外MCCでの決済を拒否できる。
- 期限切れ残高での決済を拒否できる。
- 用途別残高が維持される。

## Beneficiary Wallet

- 既存National QRプロトタイプに沿ったUIが構築されている。
- 支援を受け取れる。
- Claimできる。
- 残高を確認できる。
- User Scanをシミュレーションできる。
- PIN承認をシミュレーションできる。
- 成功・失敗を確認できる。
- 取引履歴を確認できる。

## Finance & Impact

- 決済成功後に残高が減る。
- ダッシュボードが更新される。
- 失敗時に残高が不正に減らない。
- 取消・返戻が反映される。
- 収益と支援原資が分離されている。
- Finance Reportを確認できる。
- Impact Reportを確認できる。

## UX

- 主要なボタンが機能する。
- デッドリンクがない。
- 主要画面にLoading State、Empty State、Error Stateがある。
- デスクトップでレイアウトが崩れない。
- モバイルでWalletを操作できる。
- 長い日本語でもレイアウトが崩れない。
- 不必要に複雑な操作がない。

## Demo Safety

- 実際の決済が行われない。
- 実際の本人確認データを収集しない。
- 本番APIへのアクセスが行われない。
- 模擬取引であることが明示されている。
- 未確認の本番機能を確認済みと表示しない。

---

# 44. Required Testing

最低限以下のテストを作成し、実行してください。

## Unit Tests

- MCC Rule Evaluation
- Expiry Calculation
- Eligible Balance Calculation
- Credit Allocation
- Funding Availability
- Fee Calculation
- Transaction Idempotency
- Reversal Calculation
- Tenant Isolation

## Integration Tests

- Program Creation to Funding
- Funding to Credit Issuance
- Credit Issuance to Distribution
- Distribution to Claim
- Claim to Payment
- Payment to Finance Ledger
- Payment to Dashboard Metrics
- Brand Publishing to Beneficiary Wallet
- Language Switching
- Permission Enforcement

## End-to-End Tests

7つの代表事業モデルのGuided Demoをテストしてください。

全65ユースケースについて、テンプレート選択、プログラム生成、対象ユーザー切替が可能なことを検証してください。

## Visual QA

主要画面をブラウザで実際に確認してください。

最低限以下の画面サイズを確認してください。

- Desktop 1440px
- Laptop 1280px
- Tablet 768px
- Mobile 390px
- Mobile 430px

特に以下を確認してください。

- サイドバー
- テーブル
- チャート
- 日本語の長いテキスト
- Logo Upload
- Brand Preview
- Mobile Wallet
- Payment Confirmation
- Guided Demo
- Side-by-side Mode

画面を作成しただけで完了とせず、実際に操作してエラーを確認・修正してください。

---

# 45. Documentation

実装と合わせて以下を作成してください。

## README.md

- Project Overview
- Technology Stack
- Installation
- Environment Setup
- Database Setup
- Seed Data
- Start Application
- Run Tests
- Demo Accounts
- Demo Scenarios
- Reset Demo

## docs/PRD.md

本プロンプトをベースにした最終製品要件。

## docs/ARCHITECTURE.md

- System Architecture
- Responsibility Boundaries
- Data Model
- State Management

## docs/USER_JOURNEY.md

- 7事業モデルのユーザーフロー
- 65ユースケースの対応表
- Beneficiary Journey

## docs/DEMO_GUIDE.md

経営メンバーや営業担当者が、どの順番でデモを見せればよいかを説明してください。

英語版と日本語版を用意してください。

## docs/NATIONAL_QR_INTEGRATION.md

- Mock Adapter
- Existing National QR Boundary
- YGG Screen Ownership
- Soft Space SDK Ownership
- MCC
- Expiry
- Wallet Balance
- Transaction Reporting
- Reconciliation
- Production Fit-Gap

## docs/WHITE_LABEL.md

- Branding Scope
- Organization Default
- Program Override
- Logo Management
- SDK Limitations

## docs/LIMITATIONS.md

デモで実装した機能、模擬機能、将来開発、外部確認が必要な機能を明確に区別してください。

---

# 46. Final Delivery

最終アウトプットは、ローカル環境で実際に起動し、操作可能なWebアプリケーションとしてください。

以下を納品してください。

1. Complete Source Code
2. Working Web Application
3. Database Schema
4. Demo Seed Data
5. English / Japanese Translation Files
6. Functional National QR Mock Integration
7. All Seven Business Models
8. All 65 Use Case Templates
9. Organization / Role / User Switchers
10. Brand Studio
11. Beneficiary Wallet
12. Finance & Impact Reporting
13. Guided Demo
14. Side-by-side Demo
15. Automated Tests
16. README & Product Documentation

外部有料サービスの契約や本番APIキーがない状態でも、主要なデモを起動できるようにしてください。

最後に以下を報告してください。

- 実装済み機能
- 実装した画面一覧
- 対応した事業モデル数
- 対応したユースケース数
- デモの起動方法
- デモユーザーの切替方法
- 英語・日本語の切替方法
- テスト結果
- 既知の制限事項
- 本番連携前に必要な確認事項

実際に実装・動作確認していない機能を完成済みとして報告しないでください。

---

# 47. Final Product Direction

giftee Social Impact Platformは、単なる寄付管理システムではありません。

企業、政府、NGO、財団、個人寄付の連携先、ポイント事業者、小売事業者等が、それぞれの社会支援原資を、National QRを活用して必要とする人に届ける共通インフラです。

組織ごとのブランド、支援目的、原資、対象者、利用期限、MCC条件を柔軟に設定できることを目指します。

支援対象者は既存National QRのシンプルな利用体験を通じて、対象となる加盟店で支援を利用できます。

組織は支援原資の配分から利用、精算、社会的成果までを透明性の高いダッシュボードで管理できます。

すべての画面、機能、データ、デモシナリオは、この一連の価値を理解できるように設計してください。

Make it simple.

Make it human-centered.

Make it configurable.

Make every workflow connected.

Build a working product demonstration that clearly communicates the future of giftee Social Impact Platform.