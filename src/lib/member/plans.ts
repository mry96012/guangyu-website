// 會員方案設定：價格、命盤數量與功能都在這裡改
export type PlanId = "free" | "star" | "light";
export type Cycle = "month" | "year";

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  price: { month: number; year: number };
  chartLimit: number;
  features: string[];
}

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "免費會員",
    tagline: "先建立帳號，存一組命盤",
    price: { month: 0, year: 0 },
    chartLimit: 1,
    features: ["保存 1 組命盤", "今日干支與五行", "LINE 預約諮詢"],
  },
  star: {
    id: "star",
    name: "星辰會員",
    tagline: "每天看自己的節奏",
    price: { month: 199, year: 1990 },
    chartLimit: 5,
    features: ["保存 5 組命盤", "每日運勢與宜忌", "週運勢與月曆", "四面向分數"],
  },
  light: {
    id: "light",
    name: "光宇會員",
    tagline: "完整解讀與優先諮詢",
    price: { month: 399, year: 3990 },
    chartLimit: 10,
    features: ["保存 10 組命盤", "星辰會員全部功能", "書面報告下載", "預約諮詢優先排程"],
  },
};

export const PAID_PLANS: PlanId[] = ["star", "light"];

export function isPaidPlan(p: string): p is "star" | "light" {
  return p === "star" || p === "light";
}

export const COMPARE_ROWS: { label: string; values: Record<PlanId, string> }[] = [
  { label: "保存命盤", values: { free: "1 組", star: "5 組", light: "10 組" } },
  { label: "今日干支", values: { free: "✓", star: "✓", light: "✓" } },
  { label: "每日運勢與宜忌", values: { free: "—", star: "✓", light: "✓" } },
  { label: "週運勢與月曆", values: { free: "—", star: "✓", light: "✓" } },
  { label: "書面報告下載", values: { free: "—", star: "—", light: "✓" } },
  { label: "預約優先排程", values: { free: "—", star: "—", light: "✓" } },
];
