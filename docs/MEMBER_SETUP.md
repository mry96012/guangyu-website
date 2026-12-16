# 會員系統上線步驟

分支：`feat/member-area`。沒設定環境變數時，會員頁只會顯示「會員系統準備中」，不影響官網其他頁面。

## 新增的頁面
- `/member/plans` 會員方案（免費、星辰 NT$499/月・4,990/年、光宇 NT$699/月・6,990/年）
- `/member/login` 登入、註冊、忘記密碼、Google 登入
- `/member` 會員中心：總覽、運勢與日曆、我的命盤、報告、預約諮詢、訂閱與付款、帳號設定
- 導覽列多一個「會員中心」

價格與命盤數量在 `src/lib/member/plans.ts`；命盤上限也寫在資料庫 `supabase/migrations/0001_member.sql` 的 `enforce_chart_limit`，兩邊要一起改。

## 1. Supabase（帳號與資料庫）
1. 到 supabase.com 建立專案（區域選 Tokyo 或 Singapore）。
2. SQL Editor 貼上 `supabase/migrations/0001_member.sql` 全部內容執行。
3. Authentication > URL Configuration：Site URL 填 `https://www.guangyu888.tw`，Redirect URLs 加 `https://www.guangyu888.tw/member/auth/callback`（預覽網址也要加）。
4. Authentication > Providers > Google：照畫面到 Google Cloud 建 OAuth 用戶端，貼上 Client ID / Secret。
5. Settings > API 取得 URL、anon key、service_role key，填到 Vercel 環境變數（見 `.env.example`）。

LINE 登入：Supabase 沒有內建 LINE，需要另外接 LINE Login，這一版先不做；預約仍走官方 LINE。

## 2. 綠界（信用卡定期扣款）
1. 到綠界申請「個人／公司特店」並開通信用卡定期定額（需身分證、銀行帳戶）。
2. 綠界後台取得 MerchantID、HashKey、HashIV，填到 Vercel 環境變數。
3. 先用 `ECPAY_STAGE=true` 搭配綠界測試帳號試刷，確認無誤再改 `false`。

綠界會呼叫：
- `/api/ecpay/notify`：第一次授權結果，成功就開通方案
- `/api/ecpay/period-notify`：之後每期扣款結果，成功就延長到期日，失敗標為扣款失敗
- `/api/ecpay/result`：付款完把客人帶回會員中心

## 3. 報告
老師在 Supabase 的 `reports` 表新增一筆（user_id、標題、檔案連結），客人就會在「報告」分頁看到；光宇會員可下載。

## 怎麼關掉或還原
- 暫時關閉：把 Vercel 的 `NEXT_PUBLIC_SUPABASE_URL` 刪掉，會員頁回到「準備中」。
- 完全還原：不合併這個分支即可；已合併的話 `git revert` 這次的 commit。
- 資料庫還原：`drop table payments, reports, charts, subscriptions, profiles cascade;`
