"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { C } from "./MemberShell";
import { COMPARE_ROWS, PLANS, type Cycle, type PlanId } from "@/lib/member/plans";
import { authFetch, getSupabase } from "@/lib/member/supabase";

// 把綠界回傳的參數組成表單送出，導向綠界付款頁
function postToEcpay(action: string, params: Record<string, string | number>) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  for (const [k, v] of Object.entries(params)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = k;
    input.value = String(v);
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

export default function PlanCards({ current }: { current?: PlanId }) {
  const router = useRouter();
  const [cycle, setCycle] = useState<Cycle>("month");
  const [busy, setBusy] = useState<PlanId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function subscribe(plan: PlanId) {
    setError(null);
    const sb = getSupabase();
    if (!sb) return setError("線上訂閱即將開放，現在歡迎透過 LINE 聯繫。");
    const { data } = await sb.auth.getSession();
    if (!data.session) {
      router.push(`/member/login?mode=register&next=${encodeURIComponent("/member/plans")}`);
      return;
    }
    if (plan === "free") return router.push("/member");
    setBusy(plan);
    try {
      const r = await authFetch("/api/member/checkout", { plan, cycle });
      postToEcpay(r.action, r.params);
    } catch (e) {
      setError(e instanceof Error ? e.message : "發生錯誤");
      setBusy(null);
    }
  }

  const ids: PlanId[] = ["free", "star", "light"];

  return (
    <div className="max-w-5xl mx-auto px-6 space-y-10">
      <div className="flex justify-center">
        <div className="inline-flex p-1 rounded-sm" style={{ background: C.surface, border: `1px solid ${C.border}` }} role="radiogroup" aria-label="付款週期">
          {(["month", "year"] as Cycle[]).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={cycle === c}
              onClick={() => setCycle(c)}
              className="px-5 py-2 text-sm font-sans font-semibold rounded-sm transition-colors"
              style={{ background: cycle === c ? C.ink : "transparent", color: cycle === c ? "#FAF6EF" : C.muted }}
            >
              {c === "month" ? "月繳" : "年繳（約省 2 個月）"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {ids.map((id) => {
          const p = PLANS[id];
          const featured = id === "star";
          const isCurrent = current === id;
          return (
            <div
              key={id}
              className="p-7 rounded-sm flex flex-col gap-5 relative"
              style={{ background: "#fff", border: `1px solid ${featured ? C.gold : C.border}`, boxShadow: featured ? "0 8px 28px rgba(166,124,61,0.12)" : "none" }}
            >
              {featured && (
                <span className="absolute -top-3 left-7 text-xs font-sans font-bold px-2.5 py-1" style={{ background: C.gold, color: "#fff", letterSpacing: "0.08em" }}>
                  最多人選
                </span>
              )}
              <div className="space-y-1">
                <h3 className="font-serif text-xl font-semibold" style={{ color: C.ink }}>{p.name}</h3>
                <p className="text-sm font-sans" style={{ color: C.muted }}>{p.tagline}</p>
              </div>
              <p className="font-serif" style={{ color: C.ink }}>
                <span className="text-sm">NT$</span>
                <span className="text-4xl font-semibold mx-1">{p.price[cycle].toLocaleString()}</span>
                <span className="text-sm" style={{ color: C.muted }}>{id === "free" ? "" : cycle === "month" ? "/ 月" : "/ 年"}</span>
              </p>
              <ul className="space-y-2 text-sm font-sans flex-1" style={{ color: C.ink }}>
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2"><span style={{ color: C.gold }}>✦</span>{f}</li>
                ))}
              </ul>
              <button
                type="button"
                disabled={busy !== null || isCurrent}
                onClick={() => subscribe(id)}
                className={`${featured ? "btn-gold" : "btn-outline"} justify-center disabled:opacity-60`}
              >
                {isCurrent ? "目前方案" : busy === id ? "前往付款…" : id === "free" ? "免費註冊" : "訂閱"}
              </button>
            </div>
          );
        })}
      </div>

      {error && <p role="alert" className="text-center text-sm font-sans" style={{ color: C.error }}>{error}</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-sm font-sans" style={{ color: C.ink }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${C.border}` }}>
              <th className="text-left py-3 font-semibold">功能</th>
              {ids.map((id) => <th key={id} className="py-3 font-semibold">{PLANS[id].name}</th>)}
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map((r) => (
              <tr key={r.label} style={{ borderBottom: `1px solid ${C.border}` }}>
                <td className="py-3" style={{ color: C.muted }}>{r.label}</td>
                {ids.map((id) => <td key={id} className="py-3 text-center">{r.values[id]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs font-sans text-center leading-relaxed" style={{ color: C.muted }}>
        付費方案以信用卡定期扣款，由綠界科技處理，本站不會保存你的卡號。可隨時在會員中心取消，取消後到期前仍可使用。
      </p>
    </div>
  );
}
