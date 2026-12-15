// 綠界之後每期扣款結果（PeriodReturnURL）
import { getAdmin } from "@/lib/member/server";
import { addPeriod, getEcpayConfig, parseForm, verifyMac } from "@/lib/member/ecpay";
import type { Cycle } from "@/lib/member/plans";

export async function POST(req: Request) {
  const admin = getAdmin();
  const cfg = getEcpayConfig();
  if (!admin || !cfg) return new Response("0|NOT_CONFIGURED");
  const p = await parseForm(req);
  if (!verifyMac(p, cfg)) return new Response("0|CheckMacValue Error");

  const { data: sub } = await admin.from("subscriptions").select("*").eq("merchant_trade_no", p.MerchantTradeNo).maybeSingle();
  if (!sub) return new Response("1|OK");
  const ok = p.RtnCode === "1";
  await admin.from("payments").insert({
    subscription_id: sub.id, user_id: sub.user_id, merchant_trade_no: p.MerchantTradeNo,
    rtn_code: p.RtnCode, rtn_msg: p.RtnMsg, amount: Number(p.Amount || 0) || null,
    times: Number(p.TotalSuccessTimes || 0) || null, raw: p,
  });
  if (sub.status !== "canceled") {
    const base = sub.current_period_end && new Date(sub.current_period_end) > new Date() ? new Date(sub.current_period_end) : new Date();
    await admin.from("subscriptions").update(
      ok
        ? { status: "active", current_period_end: addPeriod(base, sub.cycle as Cycle).toISOString(), updated_at: new Date().toISOString() }
        : { status: "past_due", updated_at: new Date().toISOString() }
    ).eq("id", sub.id);
  }
  return new Response("1|OK");
}
