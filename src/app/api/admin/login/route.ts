import bcrypt from "bcryptjs";
import { setAdminCookie, signAdminToken } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { AdminModel } from "@/models/Admin";

// 帳號不存在時也跑一次 bcrypt 比對，讓回應時間一致，避免被用來探測哪些 email 是管理員
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 12);
const BAD_LOGIN = "Email 或密碼錯誤。";

function fail(httpStatus: number, error: string) {
  return Response.json({ status: "error", error }, { status: httpStatus });
}

export async function POST(request: Request) {
  let email: unknown, password: unknown;
  try {
    ({ email, password } = await request.json());
  } catch {
    return fail(400, "請求內容不是合法的 JSON。");
  }
  if (typeof email !== "string" || email.trim() === "" || typeof password !== "string" || password === "") {
    return fail(400, "請輸入 Email 和密碼。");
  }

  try {
    await connectDB();
    const admin = await AdminModel.findOne({ email: email.trim().toLowerCase() }).lean();
    const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
    if (!admin || !ok) return fail(401, BAD_LOGIN);

    const token = await signAdminToken({
      adminId: String(admin._id),
      email: admin.email,
      ver: admin.tokenVersion ?? 0,
    });
    await setAdminCookie(token);
    return Response.json({ status: "success", email: admin.email });
  } catch (err) {
    console.error("[api/admin/login] error:", err);
    return fail(500, "登入服務暫時無法使用，請稍後再試。");
  }
}
