"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import MemberShell, { C, Card, Field, NotReady, inputCls, inputStyle } from "@/components/member/MemberShell";
import { getSupabase } from "@/lib/member/supabase";

// Google 登入、Email 確認信、重設密碼信都會回到這裡
export default function CallbackClient() {
  const sb = getSupabase();
  const router = useRouter();
  const search = useSearchParams();
  const isReset = search.get("reset") === "1";
  const next = search.get("next") || "/member";
  const [error, setError] = useState<string | null>(null);
  const [pw, setPw] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!sb) return;
    const code = search.get("code");
    (async () => {
      if (code) {
        const { error } = await sb.auth.exchangeCodeForSession(code);
        if (error) {
          // 有時 supabase-js 已自動交換過，檢查是否已有登入狀態
          const { data } = await sb.auth.getSession();
          if (!data.session) {
            setError("登入連結已失效，請重新登入。");
            return;
          }
        }
      }
      if (!isReset) router.replace(next);
    })();
  }, [sb, search, isReset, next, router]);

  if (!sb) return <MemberShell eyebrow="MEMBER" title="會員"><NotReady /></MemberShell>;

  async function savePw(e: React.FormEvent) {
    e.preventDefault();
    if (!sb) return;
    if (pw.length < 8) return setError("密碼至少 8 個字元");
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) return setError(error.message);
    setDone(true);
    setTimeout(() => router.replace("/member"), 1200);
  }

  return (
    <MemberShell eyebrow="MEMBER" title={isReset ? "設定新密碼" : "登入中"}>
      <div className="max-w-md mx-auto px-6">
        <Card className="space-y-4">
          {isReset && !done ? (
            <form onSubmit={savePw} className="space-y-4">
              <Field label="新密碼（至少 8 個字元）">
                <input className={inputCls} style={inputStyle} type="password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
              </Field>
              <button className="btn-gold w-full justify-center" type="submit">儲存新密碼</button>
            </form>
          ) : (
            <p className="text-sm font-sans text-center" style={{ color: C.muted }}>{done ? "密碼已更新，帶你回會員中心…" : "請稍候…"}</p>
          )}
          {error && <p role="alert" className="text-sm font-sans" style={{ color: C.error }}>{error}</p>}
        </Card>
      </div>
    </MemberShell>
  );
}
