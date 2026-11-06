import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import { AdminModel } from "@/models/Admin";

// 只在伺服器使用（route handler / server component）

export const ADMIN_COOKIE = "admin_token";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 天

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET 未設定或長度不足 32 字元");
  }
  return new TextEncoder().encode(secret);
}

export type AdminSession = { adminId: string; email: string };
type TokenPayload = AdminSession & { ver: number };

export async function signAdminToken(p: TokenPayload): Promise<string> {
  return new SignJWT({ email: p.email, ver: p.ver })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.adminId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(getSecret());
}

/** 只檢查簽章與期限；無效或過期回傳 null */
async function decodeToken(token: string | undefined): Promise<TokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.email !== "string" || typeof payload.ver !== "number") {
      return null;
    }
    return { adminId: payload.sub, email: payload.email, ver: payload.ver };
  } catch {
    return null;
  }
}

export async function setAdminCookie(token: string) {
  (await cookies()).set({
    name: ADMIN_COOKIE,
    value: token,
    httpOnly: true, // 前端 JS 讀不到，防 XSS 偷 token
    secure: process.env.NODE_ENV === "production", // 正式環境只走 HTTPS
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

/**
 * 取得目前請求的管理員身分；未登入或憑證失效回傳 null。
 * 除了驗 JWT 簽章，還會到資料庫確認帳號存在、且 token 版本號沒有因登出而作廢。
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const payload = await decodeToken((await cookies()).get(ADMIN_COOKIE)?.value);
  if (!payload) return null;
  await connectDB();
  const admin = await AdminModel.findById(payload.adminId, { email: 1, tokenVersion: 1 }).lean();
  if (!admin || (admin.tokenVersion ?? 0) !== payload.ver) return null;
  return { adminId: payload.adminId, email: admin.email };
}

/** 登出：作廢所有已發出的 token，並清掉 cookie */
export async function logoutAdmin() {
  const store = await cookies();
  const payload = await decodeToken(store.get(ADMIN_COOKIE)?.value);
  if (payload) {
    await connectDB();
    // 只用 _id 篩選：舊資料可能沒有 tokenVersion 欄位，$inc 會把它從 0 補成 1
    await AdminModel.updateOne({ _id: payload.adminId }, { $inc: { tokenVersion: 1 } });
  }
  store.delete(ADMIN_COOKIE);
}

/** 給 API 用：未登入時直接回 401 */
export function unauthorized() {
  return Response.json({ status: "error", error: "尚未登入或登入已過期。" }, { status: 401 });
}
