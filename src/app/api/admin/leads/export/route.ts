import * as XLSX from "xlsx";
import { styles, type StyleCode } from "@/data/questions";
import { getAdminSession, unauthorized } from "@/lib/auth";
import { LeadModel } from "@/models/Lead";

// 注意：xlsx 套件只用來「產生」檔案，不解析任何上傳的檔案（其已知漏洞都在解析端）

const TZ = "Asia/Taipei";

/** 以台灣時間格式化，例如 2026-11-06 09:37:03 */
function formatTaipei(date: Date, withTime = true): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  );
  const day = `${parts.year}-${parts.month}-${parts.day}`;
  return withTime ? `${day} ${parts.hour}:${parts.minute}:${parts.second}` : day;
}

function styleName(code: string | null | undefined): string {
  return code && code in styles ? styles[code as StyleCode].name : code || "";
}

/** GET /api/admin/leads/export —— 下載全部名單的 Excel，只有登入的管理員能呼叫 */
export async function GET() {
  try {
    const session = await getAdminSession();
    if (!session) return unauthorized();

    const leads = await LeadModel.find({}, { email: 1, resultType: 1, createdAt: 1 })
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    if (leads.length === 0) {
      return Response.json({ status: "error", error: "目前沒有名單可以下載。" }, { status: 404 });
    }

    const rows = [
      ["Email", "風格", "填答時間"],
      ...leads.map((l) => [l.email, styleName(l.resultType), formatTaipei(new Date(l.createdAt))]),
    ];
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    sheet["!cols"] = [{ wch: 36 }, { wch: 10 }, { wch: 20 }];
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "名單");
    const buffer: Buffer = XLSX.write(book, { type: "buffer", bookType: "xlsx" });

    const filename = `leads-${formatTaipei(new Date(), false)}.xlsx`;
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[api/admin/leads/export] error:", err);
    return Response.json({ status: "error", error: "產生 Excel 失敗，請稍後再試。" }, { status: 500 });
  }
}
