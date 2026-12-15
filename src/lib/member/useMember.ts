"use client";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";
import type { PlanId } from "./plans";

export interface Profile {
  id: string;
  display_name: string | null;
  birth_date: string | null;
  birth_hour: number | null;
  gender: string | null;
  notify_daily: boolean;
  notify_line: boolean;
}

export interface Subscription {
  id: string;
  plan: "star" | "light";
  cycle: "month" | "year";
  amount: number;
  status: "pending" | "active" | "past_due" | "canceled" | "failed";
  card_last4: string | null;
  current_period_end: string | null;
  created_at: string;
}

// 和資料庫 current_plan() 同一套規則
export function planFromSubs(subs: Subscription[]): { plan: PlanId; sub: Subscription | null } {
  const now = Date.now();
  const valid = subs.filter((s) => {
    const end = s.current_period_end ? new Date(s.current_period_end).getTime() : null;
    if (s.status === "active" || s.status === "past_due") return end === null || end > now - 3 * 86400000;
    if (s.status === "canceled") return end !== null && end > now;
    return false;
  });
  const best = valid.find((s) => s.plan === "light") || valid[0] || null;
  return { plan: best ? best.plan : "free", sub: best };
}

export function useMember() {
  const sb = getSupabase();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subs, setSubs] = useState<Subscription[]>([]);

  useEffect(() => {
    if (!sb) {
      setReady(true);
      return;
    }
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  const reload = useCallback(async () => {
    if (!sb || !session) return;
    const [p, s] = await Promise.all([
      sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle(),
      sb.from("subscriptions").select("*").order("created_at", { ascending: false }),
    ]);
    setProfile((p.data as Profile) ?? null);
    setSubs((s.data as Subscription[]) ?? []);
  }, [sb, session]);

  useEffect(() => {
    reload();
  }, [reload]);

  const { plan, sub } = planFromSubs(subs);
  return { sb, session, ready, profile, subs, plan, sub, reload };
}
