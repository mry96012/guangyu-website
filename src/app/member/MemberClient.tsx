"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import MemberShell, { C, Card, Field, NotReady, inputCls, inputStyle } from "@/components/member/MemberShell";
import { useMember, type Profile, type Subscription } from "@/lib/member/useMember";
import { authFetch } from "@/lib/member/supabase";
import { PLANS, type PlanId } from "@/lib/member/plans";
import { calculateBazi, HOUR_NAMES, HOUR_RANGES } from "@/lib/bazi";
import {
  ASPECTS, ELEMENT_COLOR, ELEMENTS, dayLabel, dayMasterOf, fortuneFor, pillarOf, todayParts, weekAhead,
} from "@/lib/member/fortune";
import type { SupabaseClient } from "@supabase/supabase-js";

const LINE_URL = "https://lin.ee/QRKXhFn";

const TABS = [
  { id: "overview", label: "總覽" },
  { id: "fortune", label: "運勢與日曆" },
  { id: "charts", label: "我的命盤" },
  { id: "reports", label: "報告" },
  { id: "booking", label: "預約諮詢" },
  { id: "billing", label: "訂閱與付款" },
  { id: "account", label: "帳號設定" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const rank: Record<PlanId, number> = { free: 0, star: 1, light: 2 };

function fmtDate(s: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("zh-TW", { timeZone: "Asia/Taipei", year: "numeric", month: "long", day: "numeric" });
}

// 方案不夠時，內容模糊並提示升級
function Locked({ need, plan, children }: { need: PlanId; plan: PlanId; children: React.ReactNode }) {
  if (rank[plan] >= rank[need]) return <>{children}</>;
  return (
    <div className="relative">
      <div aria-hidden="true" className="pointer-events-none select-none" style={{ filter: "blur(6px)", opacity: 0.6 }}>{children}</div>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center space-y-3 p-6 rounded-sm" style={{ background: "rgba(255,255,255,0.92)", border: `1px solid ${C.border}` }}>
          <p className="font-serif font-semibold" style={{ color: C.ink }}>{PLANS[need].name}以上可使用</p>
          <Link href="/member/plans" className="btn-gold">看會員方案</Link>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-serif text-lg font-semibold mb-3" style={{ color: C.ink }}>{children}</h2>;
}

function NeedBirthday({ go }: { go: () => void }) {
  return (
    <p className="text-sm font-sans" style={{ color: C.muted }}>
      先在<button type="button" onClick={go} className="underline mx-1" style={{ color: C.goldDim }}>帳號設定</button>填上你的生日，才能算出個人運勢。
    </p>
  );
}

// ── 今日 ───────────────────────────────────────
function TodayCard({ profile, plan, goAccount }: { profile: Profile | null; plan: PlanId; goAccount: () => void }) {
  const { y, m, day } = todayParts();
  const p = pillarOf(y, m, day);
  const dm = dayMasterOf(profile?.birth_date);
  const f = dm ? fortuneFor(dm.element, p.element) : null;
  return (
    <Card className="space-y-4">
      <div className="flex items-baseline justify-between flex-wrap gap-2">
        <p className="text-xs font-sans font-semibold" style={{ color: C.gold, letterSpacing: "0.18em" }}>TODAY ・ {m}/{day}</p>
        <p className="font-serif text-2xl font-semibold" style={{ color: C.ink }}>
          {p.stem}{p.branch}日 <span className="text-base" style={{ color: ELEMENT_COLOR[p.element] }}>{dayLabel(p)}</span>
        </p>
      </div>
      {!dm && <NeedBirthday go={goAccount} />}
      {f && (
        <Locked need="star" plan={plan}>
          <div className="space-y-3">
            <p className="font-serif font-semibold" style={{ color: C.ink }}>{f.title}</p>
            <p className="text-sm font-sans" style={{ color: C.muted }}>{f.summary}</p>
            <div className="grid grid-cols-2 gap-3 text-sm font-sans">
              <div><span className="font-semibold" style={{ color: C.success }}>宜　</span>{f.good.join("、")}</div>
              <div><span className="font-semibold" style={{ color: C.error }}>忌　</span>{f.avoid.join("、")}</div>
            </div>
            <div className="grid grid-cols-4 gap-2 pt-1">
              {ASPECTS.map((a, i) => (
                <div key={a} className="text-center">
                  <p className="font-serif text-xl font-semibold" style={{ color: C.ink }}>{f.scores[i]}</p>
                  <p className="text-xs font-sans" style={{ color: C.muted }}>{a}</p>
                </div>
              ))}
            </div>
            <p className="text-xs font-sans" style={{ color: C.muted }}>依你的日主（{dm!.stem}{dm!.element}）與今日天干的生剋關係推算，僅供參考。</p>
          </div>
        </Locked>
      )}
    </Card>
  );
}

// ── 運勢與日曆 ───────────────────────────────────
function FortuneTab({ profile, plan, goAccount }: { profile: Profile | null; plan: PlanId; goAccount: () => void }) {
  const dm = dayMasterOf(profile?.birth_date);
  const week = dm ? weekAhead(dm.element) : [];
  const { y, m, day: today } = todayParts();
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return (
    <div className="space-y-6">
      <TodayCard profile={profile} plan={plan} goAccount={goAccount} />
      {dm && (
        <Locked need="star" plan={plan}>
          <Card>
            <SectionTitle>未來 7 天</SectionTitle>
            <div className="grid grid-cols-7 gap-2 items-end h-40">
              {week.map((w) => (
                <div key={w.date} className="flex flex-col items-center gap-1 h-full justify-end" title={w.title}>
                  <span className="text-xs font-sans" style={{ color: C.muted }}>{w.score}</span>
                  <div className="w-full rounded-sm" style={{ height: `${(w.score - 50) * 2}%`, background: ELEMENT_COLOR[w.pillar.element], opacity: 0.85 }} />
                  <span className="text-xs font-sans" style={{ color: C.ink }}>{w.weekday}</span>
                  <span className="text-[10px] font-sans" style={{ color: C.muted }}>{w.pillar.stem}{w.pillar.branch}</span>
                </div>
              ))}
            </div>
          </Card>
        </Locked>
      )}
      <Locked need="star" plan={plan}>
        <Card>
          <SectionTitle>{y} 年 {m} 月</SectionTitle>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-sans">
            {"日一二三四五六".split("").map((w) => <div key={w} className="py-1" style={{ color: C.muted }}>{w}</div>)}
            {Array.from({ length: first }, (_, i) => <div key={`b${i}`} />)}
            {Array.from({ length: days }, (_, i) => {
              const d = i + 1;
              const p = pillarOf(y, m, d);
              const isToday = d === today;
              return (
                <div key={d} className="py-2 rounded-sm" style={{ background: isToday ? C.surface : "transparent", border: isToday ? `1px solid ${C.gold}` : "1px solid transparent" }}>
                  <div className="font-semibold" style={{ color: C.ink }}>{d}</div>
                  <div style={{ color: ELEMENT_COLOR[p.element] }}>{p.stem}{p.branch}</div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3 mt-4 text-xs font-sans" style={{ color: C.muted }}>
            {ELEMENTS.map((e) => <span key={e} className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: ELEMENT_COLOR[e] }} />{e}</span>)}
          </div>
        </Card>
      </Locked>
    </div>
  );
}

// ── 命盤 ─────────────────────────────────────────
interface Chart { id: string; name: string; birth_date: string; birth_hour: number | null; gender: string | null; note: string | null }

function ChartsTab({ sb, userId, plan }: { sb: SupabaseClient; userId: string; plan: PlanId }) {
  const [charts, setCharts] = useState<Chart[]>([]);
  const [form, setForm] = useState({ name: "", birth_date: "", hour: "", gender: "" });
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const limit = PLANS[plan].chartLimit;

  const load = useCallback(async () => {
    const { data } = await sb.from("charts").select("*").order("created_at");
    setCharts((data as Chart[]) ?? []);
  }, [sb]);
  useEffect(() => { load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const { error } = await sb.from("charts").insert({
      user_id: userId,
      name: form.name.trim(),
      birth_date: form.birth_date,
      birth_hour: form.hour === "" ? null : Number(form.hour),
      gender: form.gender || null,
    });
    if (error) return setError(error.message.includes("CHART_LIMIT") ? `目前方案最多保存 ${limit} 組命盤` : "儲存失敗，請稍後再試");
    setForm({ name: "", birth_date: "", hour: "", gender: "" });
    load();
  }

  async function remove(id: string) {
    await sb.from("charts").delete().eq("id", id);
    load();
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex justify-between items-baseline mb-3">
          <SectionTitle>新增命盤</SectionTitle>
          <span className="text-xs font-sans" style={{ color: C.muted }}>已存 {charts.length} / {limit} 組</span>
        </div>
        <form onSubmit={add} className="grid sm:grid-cols-2 gap-4">
          <Field label="名稱（例如：自己、媽媽）">
            <input className={inputCls} style={inputStyle} required maxLength={30} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="國曆生日">
            <input className={inputCls} style={inputStyle} type="date" required value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
          </Field>
          <Field label="出生時辰">
            <select className={inputCls} style={inputStyle} value={form.hour} onChange={(e) => setForm({ ...form, hour: e.target.value })}>
              <option value="">不確定</option>
              {HOUR_NAMES.map((h, i) => <option key={h} value={i * 2}>{h}時 {HOUR_RANGES[i]}</option>)}
            </select>
          </Field>
          <Field label="性別">
            <select className={inputCls} style={inputStyle} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="">不填</option><option value="female">女</option><option value="male">男</option><option value="other">其他</option>
            </select>
          </Field>
          <div className="sm:col-span-2 flex items-center gap-4">
            <button type="submit" className="btn-gold" disabled={charts.length >= limit}>儲存命盤</button>
            {charts.length >= limit && <Link href="/member/plans" className="text-sm underline" style={{ color: C.goldDim }}>升級可存更多</Link>}
          </div>
          {error && <p role="alert" className="sm:col-span-2 text-sm font-sans" style={{ color: C.error }}>{error}</p>}
        </form>
      </Card>

      {charts.length === 0 && <p className="text-sm font-sans text-center" style={{ color: C.muted }}>還沒有命盤，先從自己的開始。</p>}
      <div className="grid md:grid-cols-2 gap-4">
        {charts.map((c) => {
          const [y, m, d] = c.birth_date.split("-").map(Number);
          const r = calculateBazi(y, m, d, c.birth_hour ?? 12);
          const cols = [
            { k: "時", p: c.birth_hour === null ? null : r.hour },
            { k: "日", p: r.day }, { k: "月", p: r.month }, { k: "年", p: r.year },
          ];
          const total = Object.values(r.fiveElements).reduce((a, b) => a + b, 0) || 1;
          return (
            <Card key={c.id} className="space-y-4">
              <div className="flex justify-between items-baseline">
                <p className="font-serif text-lg font-semibold" style={{ color: C.ink }}>{c.name}</p>
                <p className="text-xs font-sans" style={{ color: C.muted }}>{c.birth_date}</p>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                {cols.map(({ k, p }) => (
                  <div key={k} className="py-2 rounded-sm" style={{ background: C.surface }}>
                    <p className="text-[11px] font-sans" style={{ color: C.muted }}>{k}柱</p>
                    {p ? (
                      <p className="font-serif text-xl font-semibold leading-tight" style={{ color: ELEMENT_COLOR[p.element] }}>{p.stem}<br />{p.branch}</p>
                    ) : <p className="font-serif text-xl leading-tight" style={{ color: C.muted }}>?<br />?</p>}
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                {ELEMENTS.map((e) => (
                  <div key={e} className="flex items-center gap-2 text-xs font-sans">
                    <span className="w-4" style={{ color: ELEMENT_COLOR[e] }}>{e}</span>
                    <div className="flex-1 h-1.5 rounded-full" style={{ background: C.surface }}>
                      <div className="h-full rounded-full" style={{ width: `${(r.fiveElements[e] / total) * 100}%`, background: ELEMENT_COLOR[e] }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] font-sans" style={{ color: C.muted }}>日主 {r.dayMaster}{r.dayMasterElement}・簡易排盤，未計節氣交界，完整解讀請預約諮詢。</p>
              <div className="flex justify-end">
                {open === c.id ? (
                  <span className="flex gap-3 text-xs font-sans">
                    <button type="button" onClick={() => remove(c.id)} style={{ color: C.error }} className="underline">確定刪除</button>
                    <button type="button" onClick={() => setOpen(null)} className="underline" style={{ color: C.muted }}>取消</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setOpen(c.id)} className="text-xs font-sans underline" style={{ color: C.muted }}>刪除</button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ── 報告 ─────────────────────────────────────────
interface Report { id: string; title: string; file_url: string | null; delivered_at: string }

function ReportsTab({ sb, plan }: { sb: SupabaseClient; plan: PlanId }) {
  const [reports, setReports] = useState<Report[] | null>(null);
  useEffect(() => {
    sb.from("reports").select("*").order("delivered_at", { ascending: false }).then(({ data }) => setReports((data as Report[]) ?? []));
  }, [sb]);
  return (
    <Card>
      <SectionTitle>我的書面報告</SectionTitle>
      {reports === null ? <p className="text-sm" style={{ color: C.muted }}>載入中…</p> : reports.length === 0 ? (
        <p className="text-sm font-sans" style={{ color: C.muted }}>完成諮詢後，老師交付的書面報告會出現在這裡。</p>
      ) : (
        <ul className="divide-y" style={{ borderColor: C.border }}>
          {reports.map((r) => (
            <li key={r.id} className="py-3 flex justify-between items-center gap-3 text-sm font-sans">
              <div>
                <p style={{ color: C.ink }}>{r.title}</p>
                <p className="text-xs" style={{ color: C.muted }}>{fmtDate(r.delivered_at)}</p>
              </div>
              {r.file_url && (rank[plan] >= rank.light
                ? <a href={r.file_url} target="_blank" rel="noopener noreferrer" className="btn-outline !py-2 !px-4">下載</a>
                : <Link href="/member/plans" className="text-xs underline" style={{ color: C.goldDim }}>光宇會員可下載</Link>)}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// ── 預約 ─────────────────────────────────────────
function BookingTab({ plan }: { plan: PlanId }) {
  return (
    <Card className="space-y-4 text-center">
      <SectionTitle>預約一對一諮詢</SectionTitle>
      <p className="text-sm font-sans" style={{ color: C.muted }}>
        透過官方 LINE 告訴我們想了解的方向，會先由系統自動回覆協助整理資料，再確認時間與費用。
      </p>
      {plan === "light" && <p className="text-sm font-sans font-semibold" style={{ color: C.goldDim }}>你是光宇會員，預約時說明會員身分即可優先排程。</p>}
      <a href={LINE_URL} target="_blank" rel="noopener noreferrer" className="btn-line">透過 LINE 預約</a>
    </Card>
  );
}

// ── 訂閱與付款 ───────────────────────────────────
interface Payment { id: string; rtn_code: string | null; rtn_msg: string | null; amount: number | null; created_at: string }

const STATUS_LABEL: Record<Subscription["status"], string> = {
  pending: "等待付款", active: "訂閱中", past_due: "扣款失敗，請更新卡片", canceled: "已取消", failed: "付款失敗",
};

function BillingTab({ sb, plan, sub, reload }: { sb: SupabaseClient; plan: PlanId; sub: Subscription | null; reload: () => void }) {
  const search = useSearchParams();
  const paid = search.get("paid");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    sb.from("payments").select("id,rtn_code,rtn_msg,amount,created_at").order("created_at", { ascending: false }).limit(24)
      .then(({ data }) => setPayments((data as Payment[]) ?? []));
  }, [sb]);

  // 付款完成回來時，開通可能晚幾秒到，稍後再讀一次
  useEffect(() => {
    if (paid === "1") {
      const t = setTimeout(reload, 3000);
      return () => clearTimeout(t);
    }
  }, [paid, reload]);

  async function cancel() {
    try {
      await authFetch("/api/member/cancel");
      setMsg({ ok: true, text: "已取消自動扣款，到期前仍可使用。" });
      setConfirm(false);
      reload();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "取消失敗" });
    }
  }

  return (
    <div className="space-y-6">
      {paid === "1" && <Card style={{ borderColor: C.success }}><p className="text-sm font-sans" style={{ color: C.success }}>付款完成，謝謝你！方案開通可能需要幾秒鐘。</p></Card>}
      {paid === "0" && <Card style={{ borderColor: C.error }}><p className="text-sm font-sans" style={{ color: C.error }}>付款沒有完成，卡片沒有被扣款。可以再試一次。</p></Card>}
      <Card className="space-y-3">
        <SectionTitle>目前方案</SectionTitle>
        <p className="font-serif text-2xl font-semibold" style={{ color: C.ink }}>{PLANS[plan].name}</p>
        {sub ? (
          <div className="text-sm font-sans space-y-1" style={{ color: C.muted }}>
            <p>{sub.cycle === "year" ? "年繳" : "月繳"} NT${sub.amount.toLocaleString()}・{STATUS_LABEL[sub.status]}</p>
            <p>{sub.status === "canceled" ? "可使用到" : "下次扣款"}：{fmtDate(sub.current_period_end)}</p>
            {sub.card_last4 && <p>信用卡末四碼 {sub.card_last4}</p>}
          </div>
        ) : <p className="text-sm font-sans" style={{ color: C.muted }}>升級後可看每日運勢、月曆與存更多命盤。</p>}
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/member/plans" className="btn-gold">{sub ? "看其他方案" : "升級方案"}</Link>
          {sub && sub.status !== "canceled" && (confirm ? (
            <>
              <button type="button" onClick={cancel} className="btn-outline" style={{ color: C.error, borderColor: C.error }}>確定取消自動扣款</button>
              <button type="button" onClick={() => setConfirm(false)} className="btn-outline">先不要</button>
            </>
          ) : <button type="button" onClick={() => setConfirm(true)} className="btn-outline">取消訂閱</button>)}
        </div>
        {msg && <p role="status" className="text-sm font-sans" style={{ color: msg.ok ? C.success : C.error }}>{msg.text}</p>}
      </Card>
      <Card>
        <SectionTitle>付款紀錄</SectionTitle>
        {payments.length === 0 ? <p className="text-sm font-sans" style={{ color: C.muted }}>還沒有付款紀錄。</p> : (
          <table className="w-full text-sm font-sans">
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td className="py-2" style={{ color: C.muted }}>{fmtDate(p.created_at)}</td>
                  <td className="py-2 text-right" style={{ color: C.ink }}>{p.amount ? `NT$${p.amount.toLocaleString()}` : "—"}</td>
                  <td className="py-2 text-right" style={{ color: p.rtn_code === "1" ? C.success : C.error }}>{p.rtn_code === "1" ? "成功" : "失敗"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

// ── 帳號設定 ─────────────────────────────────────
function AccountTab({ sb, profile, email, reload }: { sb: SupabaseClient; profile: Profile | null; email: string; reload: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState({
    display_name: profile?.display_name ?? "",
    birth_date: profile?.birth_date ?? "",
    birth_hour: profile?.birth_hour === null || profile?.birth_hour === undefined ? "" : String(profile.birth_hour),
    gender: profile?.gender ?? "",
    notify_daily: profile?.notify_daily ?? true,
    notify_line: profile?.notify_line ?? false,
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pw, setPw] = useState("");
  const [del, setDel] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    const { error } = await sb.from("profiles").update({
      display_name: form.display_name || null,
      birth_date: form.birth_date || null,
      birth_hour: form.birth_hour === "" ? null : Number(form.birth_hour),
      gender: form.gender || null,
      notify_daily: form.notify_daily,
      notify_line: form.notify_line,
      updated_at: new Date().toISOString(),
    }).eq("id", profile.id);
    setMsg(error ? { ok: false, text: "儲存失敗" } : { ok: true, text: "已儲存" });
    reload();
  }

  async function changePw() {
    if (pw.length < 8) return setMsg({ ok: false, text: "密碼至少 8 個字元" });
    const { error } = await sb.auth.updateUser({ password: pw });
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: "密碼已更新" });
    setPw("");
  }

  async function logout() {
    await sb.auth.signOut();
    router.replace("/member/login");
  }

  async function deleteAccount() {
    try {
      await authFetch("/api/member/delete");
      await sb.auth.signOut();
      router.replace("/");
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "刪除失敗" });
      setDel(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <SectionTitle>個人資料</SectionTitle>
        <form onSubmit={save} className="grid sm:grid-cols-2 gap-4">
          <Field label="Email"><input className={inputCls} style={{ ...inputStyle, opacity: 0.7 }} value={email} disabled /></Field>
          <Field label="稱呼"><input className={inputCls} style={inputStyle} value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /></Field>
          <Field label="國曆生日（用來算每日運勢）"><input type="date" className={inputCls} style={inputStyle} value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} /></Field>
          <Field label="出生時辰">
            <select className={inputCls} style={inputStyle} value={form.birth_hour} onChange={(e) => setForm({ ...form, birth_hour: e.target.value })}>
              <option value="">不確定</option>
              {HOUR_NAMES.map((h, i) => <option key={h} value={i * 2}>{h}時 {HOUR_RANGES[i]}</option>)}
            </select>
          </Field>
          <Field label="性別">
            <select className={inputCls} style={inputStyle} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="">不填</option><option value="female">女</option><option value="male">男</option><option value="other">其他</option>
            </select>
          </Field>
          <div className="sm:col-span-2"><button type="submit" className="btn-gold">儲存</button></div>
        </form>
        {msg && <p role="status" className="text-sm font-sans mt-3" style={{ color: msg.ok ? C.success : C.error }}>{msg.text}</p>}
      </Card>
      <Card className="space-y-3">
        <SectionTitle>更改密碼</SectionTitle>
        <div className="flex gap-3 flex-wrap">
          <input type="password" className={`${inputCls} max-w-xs`} style={inputStyle} placeholder="新密碼（至少 8 個字元）" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
          <button type="button" onClick={changePw} className="btn-outline">更新密碼</button>
        </div>
      </Card>
      <Card className="flex flex-wrap gap-3 justify-between items-center">
        <button type="button" onClick={logout} className="btn-outline">登出</button>
        {del ? (
          <span className="flex gap-3 items-center text-sm font-sans">
            <span style={{ color: C.error }}>刪除後資料無法復原</span>
            <button type="button" onClick={deleteAccount} className="underline" style={{ color: C.error }}>確定刪除帳號</button>
            <button type="button" onClick={() => setDel(false)} className="underline" style={{ color: C.muted }}>取消</button>
          </span>
        ) : <button type="button" onClick={() => setDel(true)} className="text-sm font-sans underline" style={{ color: C.muted }}>刪除帳號</button>}
      </Card>
    </div>
  );
}

// ── 主頁 ─────────────────────────────────────────
export default function MemberClient() {
  const { sb, session, ready, profile, plan, sub, reload } = useMember();
  const router = useRouter();
  const search = useSearchParams();
  const tabParam = search.get("tab") as TabId | null;
  const tab: TabId = TABS.some((t) => t.id === tabParam) ? (tabParam as TabId) : "overview";
  const setTab = useCallback((t: TabId) => router.replace(`/member?tab=${t}`, { scroll: false }), [router]);

  useEffect(() => {
    if (ready && sb && !session) router.replace("/member/login?next=/member");
  }, [ready, sb, session, router]);

  const name = useMemo(() => profile?.display_name || session?.user.email?.split("@")[0] || "", [profile, session]);

  if (!sb) return <MemberShell eyebrow="MEMBER" title="會員中心"><NotReady /></MemberShell>;
  if (!ready || !session) return <MemberShell eyebrow="MEMBER" title="會員中心"><p className="text-center text-sm" style={{ color: C.muted }}>載入中…</p></MemberShell>;

  const goAccount = () => setTab("account");

  return (
    <MemberShell eyebrow="MEMBER" title={`${name}，歡迎回來`} subtitle={`目前方案：${PLANS[plan].name}`}>
      <div className="max-w-5xl mx-auto px-6 space-y-6">
        <nav className="flex gap-1 overflow-x-auto pb-1" role="tablist" aria-label="會員中心">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className="px-4 py-2 text-sm font-sans font-semibold whitespace-nowrap rounded-sm transition-colors"
              style={{ background: tab === t.id ? C.ink : "transparent", color: tab === t.id ? "#FAF6EF" : C.muted, border: `1px solid ${tab === t.id ? C.ink : C.border}` }}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {tab === "overview" && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2"><TodayCard profile={profile} plan={plan} goAccount={goAccount} /></div>
            <div className="space-y-4">
              <Card className="space-y-2">
                <p className="text-xs font-sans font-semibold" style={{ color: C.gold, letterSpacing: "0.18em" }}>方案</p>
                <p className="font-serif text-xl font-semibold" style={{ color: C.ink }}>{PLANS[plan].name}</p>
                <button type="button" onClick={() => setTab("billing")} className="text-sm underline" style={{ color: C.goldDim }}>管理訂閱</button>
              </Card>
              <Card className="space-y-2">
                <p className="text-xs font-sans font-semibold" style={{ color: C.gold, letterSpacing: "0.18em" }}>命盤</p>
                <p className="text-sm font-sans" style={{ color: C.muted }}>最多可存 {PLANS[plan].chartLimit} 組</p>
                <button type="button" onClick={() => setTab("charts")} className="text-sm underline" style={{ color: C.goldDim }}>看我的命盤</button>
              </Card>
              <a href={LINE_URL} target="_blank" rel="noopener noreferrer" className="btn-line w-full justify-center">LINE 預約諮詢</a>
            </div>
          </div>
        )}
        {tab === "fortune" && <FortuneTab profile={profile} plan={plan} goAccount={goAccount} />}
        {tab === "charts" && <ChartsTab sb={sb} userId={session.user.id} plan={plan} />}
        {tab === "reports" && <ReportsTab sb={sb} plan={plan} />}
        {tab === "booking" && <BookingTab plan={plan} />}
        {tab === "billing" && <BillingTab sb={sb} plan={plan} sub={sub} reload={reload} />}
        {tab === "account" && <AccountTab key={profile?.id ?? "none"} sb={sb} profile={profile} email={session.user.email ?? ""} reload={reload} />}
      </div>
    </MemberShell>
  );
}
