// ============================================================
// 光宇方向命理研究所 — 全站內文設定檔
// 目前只放：品牌基本資訊、預約流程、報告結構範例、維護公告
// 其他頁面文字（含服務價目）寫在各頁檔案內，例如 src/app/services/page.tsx
// ============================================================

// ── 品牌基本資訊（價目以 src/app/services/page.tsx 為準，2026-11-25 定案） ─────────────────────────────────────────────
export const SITE = {
  nameChinese: "光宇方向命理研究所",
  nameEnglish: "GUANGYU DIRECTION",
  taglineChinese: "理解自己・找到方向・創造更好的選擇",
  taglineFooter: "理解自己・找到方向",
  // 官方 LINE 一律用 lin.ee 短網址（一年期自訂 ID 已過期，網站不再顯示文字 ID）
  lineUrl: "https://lin.ee/QRKXhFn",
  igUrl: "https://instagram.com/enlite731",
};

// ── 服務流程 ──────────────────────────────────────────────────
export const SERVICE_PROCESS = {
  sectionLabel: "HOW IT WORKS",
  title: "預約流程",
  subtitle: "先確認內容，再付款",
  description: "從詢問到交付共五步。範圍、價格與交付日期都在付款前確認清楚。",
  steps: [
    { n: "01", icon: "", title: "LINE 詢問",        desc: "加入官方 LINE，說明想了解的方向。先由系統自動回覆協助整理資料。" },
    { n: "02", icon: "", title: "確認範圍與資料",   desc: "確認服務項目、想看的年度與主題，以及需要提供的資料。" },
    { n: "03", icon: "", title: "付款前確認",       desc: "確認價格、交付內容與交付日期後才付款。可用銀行轉帳、街口支付或 LINE Pay Money。" },
    { n: "04", icon: "", title: "製作與審核",       desc: "依你提供的資料製作，命理判讀由 Axel 本人審核。" },
    { n: "05", icon: "", title: "交付與釐清",       desc: "以 PDF 或文字交付。交付後 7 日內，可針對原內容提出一次文字釐清。" },
  ],
  promises: [
    { icon: "", label: "不恐嚇", sub: "不用宿命式斷言，不製造焦慮" },
    { icon: "", label: "不保證", sub: "不承諾結果，也不替你做決定" },
    { icon: "", label: "資料保密", sub: "個人資料依隱私權政策處理" },
    { icon: "", label: "可以行動", sub: "整理成看得懂、做得到的建議" },
  ],
  promisesTitle: "服務界線",
  promisesSubtitle: "命理分析用來幫助理解與整理，不取代醫療、法律或投資的專業判斷。",
  infoBooking: {
    title: "預約方式",
    items: ["・點「加入 LINE 好友」或掃描 QR Code", "・以文字訊息往來"],
  },
  infoHours: {
    title: "交付形式",
    days: "PDF 或文字",
    hours: "不含語音、視訊與現場諮詢",
  },
  infoNotes: {
    title: "注意事項",
    items: [
      "・交付日期依個案內容，在付款前約定",
      "・新題目、新對象或重新占卜另計",
      "・改期與退費申請，逐案由 Axel 確認",
    ],
  },
};

// ── 報告結構範例（空白欄位，不是個案故事）────────────────────
export const REPORT_SAMPLE = {
  sectionLabel: "SAMPLE STRUCTURE",
  title: "報告結構範例",
  badge: "結構示意・不是客戶案例",
  intro: "以下只列出一份書面報告通常包含的段落，以及每一段在說明什麼。欄位保持空白，沒有填入任何人的姓名、出生資料或經歷，也不是客戶回饋。",
  emptyNote: "正式報告才依個人資料填寫",
  sections: [
    { label: "諮詢主題", desc: "這次想釐清的主題，最多 2 個，例如事業、感情、人際或人生方向。" },
    { label: "採用工具", desc: "本次使用的命理系統，例如八字、紫微斗數或雙系統整合。" },
    { label: "命盤重點", desc: "依出生資料整理出的結構與特質。個人內容只出現在正式報告。" },
    { label: "目前課題", desc: "和提問對得上的現況，以及需要留意的地方。" },
    { label: "建議方向", desc: "可自行取捨的整理與選擇，不是唯一答案，也不預測必然結果。" },
    { label: "重點整理", desc: "方便之後回看的摘要。交付後 7 日內可針對原內容提出一次文字釐清。" },
  ],
};

// ── 系統維護公告（首頁遮罩）──────────────────────────────────
// 維護結束後把 enabled 改成 false 即可移除遮罩
export const MAINTENANCE = {
  enabled: false,
  eyebrow: "SYSTEM MAINTENANCE",
  title: "系統更新維護作業中",
  body: "網頁目前所有功能皆在更新中，若有需求，請加入官方 LINE 說明，由 Axel 本人回覆。",
  lineHint: "感謝您的諒解，謝謝。",
  ctaLine: "加入官方 LINE",
};
