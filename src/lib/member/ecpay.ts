// 綠界 ECPay 全方位金流：信用卡定期定額
// 文件：https://developers.ecpay.com.tw/?p=2868 （定期定額）
import { createHash } from "node:crypto";
import type { Cycle } from "./plans";

export interface EcpayConfig {
  merchantId: string;
  hashKey: string;
  hashIv: string;
  stage: boolean;
}

export function getEcpayConfig(): EcpayConfig | null {
  const merchantId = process.env.ECPAY_MERCHANT_ID;
  const hashKey = process.env.ECPAY_HASH_KEY;
  const hashIv = process.env.ECPAY_HASH_IV;
  if (!merchantId || !hashKey || !hashIv) return null;
  return { merchantId, hashKey, hashIv, stage: process.env.ECPAY_STAGE !== "false" };
}

export function checkoutUrl(cfg: EcpayConfig) {
  return cfg.stage
    ? "https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5"
    : "https://payment.ecpay.com.tw/Cashier/AioCheckOut/V5";
}

export function periodActionUrl(cfg: EcpayConfig) {
  return cfg.stage
    ? "https://payment-stage.ecpay.com.tw/Cashier/CreditCardPeriodAction"
    : "https://payment.ecpay.com.tw/Cashier/CreditCardPeriodAction";
}

// 綠界要求的 .NET 風格 URL encode
function dotnetUrlEncode(s: string) {
  return encodeURIComponent(s)
    .replace(/%20/g, "+")
    .replace(/'/g, "%27")
    .replace(/~/g, "%7e")
    .toLowerCase();
}

export function checkMacValue(params: Record<string, string | number>, cfg: Pick<EcpayConfig, "hashKey" | "hashIv">) {
  const entries = Object.entries(params)
    .filter(([k]) => k !== "CheckMacValue")
    .sort(([a], [b]) => a.toLowerCase().localeCompare(b.toLowerCase()));
  const raw = `HashKey=${cfg.hashKey}&${entries.map(([k, v]) => `${k}=${v}`).join("&")}&HashIV=${cfg.hashIv}`;
  return createHash("sha256").update(dotnetUrlEncode(raw)).digest("hex").toUpperCase();
}

export function verifyMac(params: Record<string, string>, cfg: EcpayConfig) {
  const got = (params.CheckMacValue || "").toUpperCase();
  return got.length > 0 && got === checkMacValue(params, cfg);
}

// 台灣時間 yyyy/MM/dd HH:mm:ss
export function ecpayDate(d = new Date()) {
  const t = new Date(d.getTime() + 8 * 3600 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}/${p(t.getUTCMonth() + 1)}/${p(t.getUTCDate())} ${p(t.getUTCHours())}:${p(t.getUTCMinutes())}:${p(t.getUTCSeconds())}`;
}

// 20 碼以內英數：GY + 時間 + 亂數
export function newTradeNo() {
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `GY${ts}${rnd}`.slice(0, 20);
}

export function buildPeriodCheckout(opts: {
  cfg: EcpayConfig;
  tradeNo: string;
  amount: number;
  cycle: Cycle;
  itemName: string;
  siteUrl: string;
}) {
  const { cfg, tradeNo, amount, cycle, itemName, siteUrl } = opts;
  const params: Record<string, string | number> = {
    MerchantID: cfg.merchantId,
    MerchantTradeNo: tradeNo,
    MerchantTradeDate: ecpayDate(),
    PaymentType: "aio",
    TotalAmount: amount,
    TradeDesc: "光宇方向會員訂閱",
    ItemName: itemName,
    ReturnURL: `${siteUrl}/api/ecpay/notify`,
    OrderResultURL: `${siteUrl}/api/ecpay/result`,
    ClientBackURL: `${siteUrl}/member?tab=billing`,
    ChoosePayment: "Credit",
    EncryptType: 1,
    PeriodAmount: amount,
    PeriodType: cycle === "year" ? "Y" : "M",
    Frequency: 1,
    ExecTimes: cycle === "year" ? 9 : 99,
    PeriodReturnURL: `${siteUrl}/api/ecpay/period-notify`,
    CustomField1: cycle,
  };
  params.CheckMacValue = checkMacValue(params, cfg);
  return { action: checkoutUrl(cfg), params };
}

export function addPeriod(from: Date, cycle: Cycle) {
  const d = new Date(from);
  if (cycle === "year") d.setFullYear(d.getFullYear() + 1);
  else d.setMonth(d.getMonth() + 1);
  return d;
}

export async function parseForm(req: Request): Promise<Record<string, string>> {
  const fd = await req.formData();
  const out: Record<string, string> = {};
  fd.forEach((v, k) => {
    out[k] = typeof v === "string" ? v : "";
  });
  return out;
}
