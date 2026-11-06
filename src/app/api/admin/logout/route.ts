import { logoutAdmin } from "@/lib/auth";

export async function POST() {
  try {
    await logoutAdmin();
    return Response.json({ status: "success" });
  } catch (err) {
    console.error("[api/admin/logout] error:", err);
    return Response.json({ status: "error", error: "登出失敗，請稍後再試。" }, { status: 500 });
  }
}
