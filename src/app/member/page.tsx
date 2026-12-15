import type { Metadata } from "next";
import { Suspense } from "react";
import MemberClient from "./MemberClient";

export const metadata: Metadata = { title: "會員中心 | 光宇方向命理研究所", robots: { index: false } };

export default function MemberPage() {
  return (
    <Suspense>
      <MemberClient />
    </Suspense>
  );
}
