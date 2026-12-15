// 取消定期扣款：通知綠界停止，之後到期前仍可使用
import { getAdmin, getUserFromRequest, json } from "@/lib/member/server";
import { checkMacValue, getEcpayConfig, periodActionUrl } from "@/lib/member/ecpay";

export async function POST(req: Request) {
  const admin = getAdmin();
  const cfg = getEcpayConfig();
  if (!admin || !cfg) return json({ error: "線上付款尚未開通" }, 503);
  const user = await getUserFromRequest(req, admin);
  if (!user) return json({ error: "請先登入" }, 401);

  const { data: sub } = await admin.from("subscriptions").select("*")
    .eq("user_id", user.id).in("status", ["active", "past_due"]).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!sub) return json({ error: "目前沒有訂閱中的方案" }, 404);

  const params: Record<string, string | number> = {
    MerchantID: cfg.merchantId,
    MerchantTradeNo: sub.merchant_trade_no,
    Action: "Cancel",
    TimeStamp: Math.floor(Date.now() / 1000),
  };
  params.CheckMacValue = checkMacValue(params, cfg);
  const res = await fetch(periodActionUrl(cfg), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString(),
  });
  const text = await res.text();
  const r = Object.fromEntries(new URLSearchParams(text));
  if (r.RtnCode !== "1") return json({ error: `綠界取消失敗：${r.RtnMsg || "請稍後再試"}` }, 502);

  await admin.from("subscriptions").update({
    status: "canceled", canceled_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }).eq("id", sub.id);
  return json({ ok: true, until: sub.current_period_end });
}
