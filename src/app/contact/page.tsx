import { redirect } from "next/navigation";

// 舊聯絡頁（/contact）停用（2026-12-19 決定）：頁面寫有固定服務時間、表單繞過 lin.ee 連結。改為導向服務項目，預約一律透過官方 LINE 按鈕。
// 原 ContactClient.tsx 與 layout.tsx 已移除，要恢復可用 git 還原 2026-12-19 這次 commit。
export default function Page() {
  redirect("/services");
}
