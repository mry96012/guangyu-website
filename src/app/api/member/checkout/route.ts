import { getAdmin, getUserFromRequest, json } from "@/lib/member/server";
import { buildPeriodCheckout, getEcpayConfig, newTradeNo } from "@/lib/member/ecpay";
import { PLANS, isPaidPlan, type Cycle } from "@/lib/member/plans";

export async function POST(req: Request) {
  const admin = getAdmin();
  const cfg = getEcpayConfig();
  if (!admin || !cfg) return json({ error: "線上付款尚未開通，請先透過 LINE 聯繫" }, 503);

  const user = await getUserFromRequest(req, admin);
  if (!user) return json({ error: "請先登入" }, 401);

  const body = await req.json().catch(() => ({}));
  const plan = String(body.plan || "");
  const cycle: Cycle = body.cycle === "year" ? "year" : "month";
  if (!isPaidPlan(plan)) return json({ error: "方案不存在" }, 400);

  const { data: existing } = await admin
    .from("subscriptions").select("id").eq("user_id", user.id).in("status", ["active", "past_due"]).limit(1);
  if (existing && existing.length) return json({ error: "你已有訂閱中的方案，請先在訂閱頁取消再更換" }, 409);

  const amount = PLANS[plan].price[cycle];
  const tradeNo = newTradeNo();
  const { error } = await admin.from("subscriptions").insert({
    user_id: user.id, plan, cycle, amount, status: "pending", merchant_trade_no: tradeNo,
  });
  if (error) return json({ error: "建立訂單失敗，請稍後再試" }, 500);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  const itemName = `${PLANS[plan].name}（${cycle === "year" ? "年繳" : "月繳"}）`;
  return json(buildPeriodCheckout({ cfg, tradeNo, amount, cycle, itemName, siteUrl }));
}
