import type { Metadata } from "next";
import { Suspense } from "react";
import CallbackClient from "./CallbackClient";

export const metadata: Metadata = { title: "會員 | 光宇方向命理研究所", robots: { index: false } };

export default function CallbackPage() {
  return (
    <Suspense>
      <CallbackClient />
    </Suspense>
  );
}
