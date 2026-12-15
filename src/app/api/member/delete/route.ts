// 刪除帳號：有訂閱中的方案時要先取消
import { getAdmin, getUserFromRequest, json } from "@/lib/member/server";

export async function POST(req: Request) {
  const admin = getAdmin();
  if (!admin) return json({ error: "會員系統尚未開通" }, 503);
  const user = await getUserFromRequest(req, admin);
  if (!user) return json({ error: "請先登入" }, 401);
  const { data: active } = await admin.from("subscriptions").select("id").eq("user_id", user.id).in("status", ["active", "past_due"]).limit(1);
  if (active && active.length) return json({ error: "請先取消訂閱，再刪除帳號" }, 409);
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return json({ error: "刪除失敗，請稍後再試" }, 500);
  return json({ ok: true });
}
