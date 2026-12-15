// 每日運勢：依「日主五行」與「當日天干五行」的生剋關係產生參考文字
// 這是規則式模板，不是個人化解讀；文字可依老師的說法調整
import { getDayPillar, STEM_ELEMENTS, HEAVENLY_STEMS, BRANCH_ELEMENTS, EARTHLY_BRANCHES, type Pillar } from "@/lib/bazi";

export const ELEMENTS = ["木", "火", "土", "金", "水"] as const;
export type Element = (typeof ELEMENTS)[number];

export const ELEMENT_COLOR: Record<string, string> = {
  木: "#4A7C59", 火: "#A64B3C", 土: "#B07D2B", 金: "#8A7A5C", 水: "#4E6E8E",
};

export type Relation = "same" | "resource" | "output" | "wealth" | "officer";

const gen: Record<string, string> = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const ctl: Record<string, string> = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };

export function relation(me: string, day: string): Relation {
  if (me === day) return "same";
  if (gen[day] === me) return "resource";
  if (gen[me] === day) return "output";
  if (ctl[me] === day) return "wealth";
  return "officer";
}

const TEXT: Record<Relation, { title: string; summary: string; good: string[]; avoid: string[]; scores: [number, number, number, number] }> = {
  same: {
    title: "比肩日・穩住自己的節奏",
    summary: "今天能量和你相近，適合整理自己、和夥伴並肩做事。",
    good: ["整理環境", "運動", "和朋友合作"], avoid: ["跟人比較", "爭一時輸贏"],
    scores: [72, 68, 62, 75],
  },
  resource: {
    title: "印星日・適合吸收與充電",
    summary: "今天容易得到支持，適合學習、請教與休息。",
    good: ["讀書進修", "請教前輩", "早點休息"], avoid: ["拖延該做的事", "過度依賴別人"],
    scores: [80, 70, 64, 78],
  },
  output: {
    title: "食傷日・把想法說出來",
    summary: "表達力強，適合創作、提案和溝通。",
    good: ["提案簡報", "寫作創作", "說出需求"], avoid: ["說話太直", "答應太多事"],
    scores: [76, 74, 66, 70],
  },
  wealth: {
    title: "財星日・處理實際的事",
    summary: "適合處理金錢、合約與日常事務，重點是落實。",
    good: ["整理帳務", "談條件", "完成待辦"], avoid: ["衝動消費", "大額投資"],
    scores: [70, 66, 80, 68],
  },
  officer: {
    title: "官殺日・守規則、把承諾做完",
    summary: "外在要求較多，照規矩來、按部就班最穩。",
    good: ["準時交件", "按流程做事", "整理行程"], avoid: ["硬碰硬", "臨時改計畫"],
    scores: [66, 76, 64, 62],
  },
};

export const ASPECTS = ["事業", "人際", "財務", "身心"] as const;

export function todayParts(d = new Date()) {
  // 以台灣時間計算當天
  const t = new Date(d.getTime() + 8 * 3600 * 1000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, day: t.getUTCDate() };
}

export function pillarOf(y: number, m: number, day: number): Pillar & { branchElement: string } {
  const p = getDayPillar(y, m, day);
  const bi = EARTHLY_BRANCHES.indexOf(p.branch as (typeof EARTHLY_BRANCHES)[number]);
  return { ...p, branchElement: BRANCH_ELEMENTS[bi] };
}

export function dayLabel(p: Pillar & { branchElement: string }) {
  return p.element === p.branchElement ? `${p.element}日` : `${p.element}${p.branchElement}日`;
}

// 日主：出生日的天干
export function dayMasterOf(birthDate: string | null | undefined) {
  if (!birthDate) return null;
  const [y, m, d] = birthDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  const p = getDayPillar(y, m, d);
  const si = HEAVENLY_STEMS.indexOf(p.stem as (typeof HEAVENLY_STEMS)[number]);
  return { stem: p.stem, element: STEM_ELEMENTS[si] as string };
}

export function fortuneFor(dayMasterElement: string, dayElement: string) {
  const rel = relation(dayMasterElement, dayElement);
  return { relation: rel, ...TEXT[rel] };
}

export function weekAhead(dayMasterElement: string, from = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(from.getTime() + i * 86400000);
    const { y, m, day } = todayParts(d);
    const p = pillarOf(y, m, day);
    const f = fortuneFor(dayMasterElement, p.element);
    const avg = Math.round(f.scores.reduce((a, b) => a + b, 0) / 4);
    return { date: `${m}/${day}`, weekday: "日一二三四五六"[new Date(Date.UTC(y, m - 1, day)).getUTCDay()], pillar: p, score: avg, title: f.title };
  });
}
