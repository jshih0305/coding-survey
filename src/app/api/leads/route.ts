import { styles, type StyleCode } from "@/data/questions";
import { connectDB } from "@/lib/mongodb";
import { validateAnswers, validateEmail } from "@/lib/validation";
import { LeadModel } from "@/models/Lead";

// 公開 API：填測驗的人不需登入即可呼叫

const MAX_RESULT_CHARS = 2000;

type LeadsError = {
  status: "error";
  code: "INVALID_JSON" | "INVALID_EMAIL" | "INVALID_ANSWERS" | "INVALID_RESULT" | "INVALID_RESULT_TYPE" | "DB_ERROR";
  error: string;
};
export type LeadsResponse = { status: "success"; action: "created" | "updated" } | LeadsError;

function fail(httpStatus: number, code: LeadsError["code"], error: string) {
  return Response.json({ status: "error", code, error } satisfies LeadsResponse, { status: httpStatus });
}

function upsertLead(email: string, data: { answers: number[]; result: string; resultType: StyleCode }) {
  return LeadModel.findOneAndUpdate(
    { email },
    { $set: data },
    { upsert: true, returnDocument: "after", runValidators: true, includeResultMetadata: true }
  );
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
    if (!body || typeof body !== "object") throw new Error();
  } catch {
    return fail(400, "INVALID_JSON", "請求內容不是合法的 JSON 物件。");
  }

  const emailCheck = validateEmail(body.email);
  if (typeof emailCheck === "string") return fail(400, "INVALID_EMAIL", emailCheck);

  const answers = validateAnswers(body.answers);
  if (typeof answers === "string") return fail(400, "INVALID_ANSWERS", answers);

  const { result, resultType } = body;
  if (typeof result !== "string" || result.trim() === "") {
    return fail(400, "INVALID_RESULT", "result（分析全文）必須是非空字串。");
  }
  if (Array.from(result).length > MAX_RESULT_CHARS) {
    return fail(400, "INVALID_RESULT", `result 不能超過 ${MAX_RESULT_CHARS} 字。`);
  }
  if (typeof resultType !== "string" || !(resultType in styles)) {
    return fail(
      400,
      "INVALID_RESULT_TYPE",
      `resultType 不合法，必須是以下其中之一：${Object.keys(styles).join("、")}`
    );
  }

  const data = { answers, result: result.trim(), resultType: resultType as StyleCode };

  try {
    await connectDB();
    let res;
    try {
      res = await upsertLead(emailCheck.email, data);
    } catch (err) {
      // 同一個 email 幾乎同時送出兩次時，兩邊都可能嘗試新增而撞到唯一索引；重試一次就會變成更新
      if ((err as { code?: number }).code === 11000) {
        res = await upsertLead(emailCheck.email, data);
      } else {
        throw err;
      }
    }
    const action = res.lastErrorObject?.updatedExisting ? "updated" : "created";
    return Response.json({ status: "success", action } satisfies LeadsResponse);
  } catch (err) {
    console.error("[api/leads] DB error:", err);
    return fail(503, "DB_ERROR", "資料庫暫時無法寫入，請稍後再試一次。");
  }
}
