// 綠界首次授權結果（ReturnURL，伺服器對伺服器）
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
  const ok = p.RtnCode === "1";
  if (sub) {
    await admin.from("payments").insert({
      subscription_id: sub.id, user_id: sub.user_id, merchant_trade_no: p.MerchantTradeNo,
      rtn_code: p.RtnCode, rtn_msg: p.RtnMsg, amount: Number(p.TradeAmt || p.Amount || 0) || null, times: 1, raw: p,
    });
    if (sub.status === "pending") {
      await admin.from("subscriptions").update({
        status: ok ? "active" : "failed",
        ecpay_trade_no: p.TradeNo || null,
        card_last4: p.card4no || null,
        current_period_end: ok ? addPeriod(new Date(), sub.cycle as Cycle).toISOString() : null,
        updated_at: new Date().toISOString(),
      }).eq("id", sub.id);
    }
  }
  return new Response("1|OK");
}
