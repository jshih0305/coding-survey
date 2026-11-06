import { getAdminSession, unauthorized } from "@/lib/auth";
import { LeadModel } from "@/models/Lead";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

export type AdminLeadItem = { email: string; resultType: string; createdAt: string };
export type AdminLeadsResponse =
  | {
      status: "success";
      items: AdminLeadItem[];
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    }
  | { status: "error"; error: string };

function toPositiveInt(value: string | null, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

/** GET /api/admin/leads?page=1&pageSize=20 —— 只有登入的管理員能呼叫 */
export async function GET(request: Request) {
  try {
    // 後端驗證：沒有合法憑證一律 401，不回傳任何名單資料
    const session = await getAdminSession();
    if (!session) return unauthorized();

    const params = new URL(request.url).searchParams;
    const pageSize = Math.min(toPositiveInt(params.get("pageSize"), DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);
    const total = await LeadModel.countDocuments();
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(toPositiveInt(params.get("page"), 1), totalPages);

    const docs = await LeadModel.find({}, { email: 1, resultType: 1, createdAt: 1 })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean();

    const items: AdminLeadItem[] = docs.map((d) => ({
      email: d.email,
      resultType: d.resultType ?? "",
      createdAt: new Date(d.createdAt).toISOString(),
    }));

    return Response.json({ status: "success", items, page, pageSize, total, totalPages } satisfies AdminLeadsResponse);
  } catch (err) {
    console.error("[api/admin/leads] error:", err);
    return Response.json(
      { status: "error", error: "讀取名單失敗，資料庫暫時無法連線。" } satisfies AdminLeadsResponse,
      { status: 500 }
    );
  }
}
