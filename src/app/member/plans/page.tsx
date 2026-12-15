import type { Metadata } from "next";
import MemberShell from "@/components/member/MemberShell";
import PlanCards from "@/components/member/PlanCards";

export const metadata: Metadata = {
  title: "會員方案 | 光宇方向命理研究所",
  description: "免費會員、星辰會員、光宇會員：保存命盤、每日運勢與書面報告，信用卡定期扣款可隨時取消。",
};

export default function PlansPage() {
  return (
    <MemberShell eyebrow="MEMBERSHIP" title="會員方案" subtitle="選一個適合你的節奏，隨時可以取消。">
      <PlanCards />
    </MemberShell>
  );
}
