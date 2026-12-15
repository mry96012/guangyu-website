"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import MemberShell, { C, Card, Field, NotReady, inputCls, inputStyle } from "@/components/member/MemberShell";
import { getSupabase } from "@/lib/member/supabase";

type Mode = "login" | "register" | "forgot";

export default function LoginClient() {
  const sb = getSupabase();
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") || "/member";
  const [mode, setMode] = useState<Mode>(search.get("mode") === "register" ? "register" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    sb?.auth.getSession().then(({ data }) => {
      if (data.session) router.replace(next);
    });
  }, [sb, router, next]);

  if (!sb) {
    return (
      <MemberShell eyebrow="MEMBER" title="會員登入">
        <NotReady />
      </MemberShell>
    );
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!sb) return;
    setMsg(null);
    if (mode !== "forgot" && password.length < 8) {
      setMsg({ ok: false, text: "密碼至少 8 個字元" });
      return;
    }
    setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message.includes("Invalid") ? "Email 或密碼不正確" : error.message);
        router.replace(next);
      } else if (mode === "register") {
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: { data: { full_name: name }, emailRedirectTo: `${origin}/member/auth/callback` },
        });
        if (error) throw new Error(error.message);
        if (data.session) router.replace(next);
        else setMsg({ ok: true, text: "已寄出確認信，請到信箱點連結完成註冊。" });
      } else {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/member/auth/callback?reset=1` });
        if (error) throw new Error(error.message);
        setMsg({ ok: true, text: "如果這個 Email 有註冊，重設密碼的信已經寄出。" });
      }
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "發生錯誤，請稍後再試" });
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    await sb?.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${origin}/member/auth/callback?next=${encodeURIComponent(next)}` } });
  }

  const titles: Record<Mode, string> = { login: "會員登入", register: "建立帳號", forgot: "忘記密碼" };

  return (
    <MemberShell eyebrow="MEMBER" title={titles[mode]} subtitle="保存你的命盤，每天看自己的節奏。">
      <div className="max-w-md mx-auto px-6">
        <Card className="space-y-5">
          {mode !== "forgot" && (
            <div className="grid grid-cols-2 text-sm font-sans" role="tablist">
              {(["login", "register"] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => { setMode(m); setMsg(null); }}
                  className="py-2.5 font-semibold transition-colors"
                  style={{ borderBottom: `2px solid ${mode === m ? C.gold : C.border}`, color: mode === m ? C.ink : C.muted }}
                >
                  {m === "login" ? "登入" : "註冊"}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            {mode === "register" && (
              <Field label="怎麼稱呼你">
                <input className={inputCls} style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
              </Field>
            )}
            <Field label="Email">
              <input className={inputCls} style={inputStyle} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
            {mode !== "forgot" && (
              <Field label="密碼（至少 8 個字元）">
                <input
                  className={inputCls}
                  style={inputStyle}
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
              </Field>
            )}
            {msg && (
              <p role="status" className="text-sm font-sans" style={{ color: msg.ok ? C.success : C.error }}>{msg.text}</p>
            )}
            <button type="submit" disabled={busy} className="btn-gold w-full justify-center disabled:opacity-60">
              {busy ? "處理中…" : mode === "login" ? "登入" : mode === "register" ? "建立帳號" : "寄送重設信"}
            </button>
          </form>

          {mode !== "forgot" && (
            <>
              <div className="flex items-center gap-3 text-xs font-sans" style={{ color: C.muted }}>
                <span className="flex-1 h-px" style={{ background: C.border }} />或<span className="flex-1 h-px" style={{ background: C.border }} />
              </div>
              <button type="button" onClick={google} className="btn-outline w-full justify-center">
                <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
                用 Google 繼續
              </button>
            </>
          )}

          <div className="flex justify-between text-xs font-sans" style={{ color: C.muted }}>
            {mode === "forgot" ? (
              <button type="button" onClick={() => setMode("login")} className="underline">回到登入</button>
            ) : (
              <button type="button" onClick={() => { setMode("forgot"); setMsg(null); }} className="underline">忘記密碼</button>
            )}
            <Link href="/member/plans" className="underline">看會員方案</Link>
          </div>
        </Card>
      </div>
    </MemberShell>
  );
}
