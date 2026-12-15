// 伺服器端 Supabase（service role）：只在 API route 使用，不可匯入到前端元件
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

export function getAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function getUserFromRequest(req: Request, admin: SupabaseClient): Promise<User | null> {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error) return null;
  return data.user;
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}
