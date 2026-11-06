import { getAdminSession, unauthorized } from "@/lib/auth";

/** 查詢目前是否已登入 */
export async function GET() {
  const session = await getAdminSession();
  if (!session) return unauthorized();
  return Response.json({ status: "success", email: session.email });
}
