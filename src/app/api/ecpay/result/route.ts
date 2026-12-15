// 付款完成後綠界把瀏覽器導回這裡（OrderResultURL），只負責導頁，開通以 notify 為準
import { getEcpayConfig, parseForm, verifyMac } from "@/lib/member/ecpay";

export async function POST(req: Request) {
  const cfg = getEcpayConfig();
  const p = await parseForm(req);
  const ok = Boolean(cfg && verifyMac(p, cfg) && p.RtnCode === "1");
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  return Response.redirect(`${origin}/member?tab=billing&paid=${ok ? 1 : 0}`, 303);
}
