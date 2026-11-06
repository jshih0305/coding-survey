import OpenAI from "openai";
import { questions, quizMeta, styles } from "@/data/questions";
import { scoreAnswers } from "@/lib/scoring";
import { validateAnswers } from "@/lib/validation";
import type { AnalyzeError, AnalyzeResponse } from "./types";

// 這支檔案只在伺服器執行，OPENAI_API_KEY 不會送到瀏覽器
const MODEL = process.env.OPENAI_MODEL || "gpt-5.4-mini";
const MAX_CHARS = 300;

function fail(httpStatus: number, code: AnalyzeError["code"], error: string) {
  return Response.json({ status: "error", code, error } satisfies AnalyzeResponse, {
    status: httpStatus,
  });
}

/** 超過字數時，盡量在句號處截斷 */
function clampLength(text: string): string {
  const chars = Array.from(text.trim());
  if (chars.length <= MAX_CHARS) return chars.join("");
  const cut = chars.slice(0, MAX_CHARS).join("");
  const lastStop = Math.max(cut.lastIndexOf("。"), cut.lastIndexOf("！"), cut.lastIndexOf("？"));
  return lastStop > MAX_CHARS * 0.6 ? cut.slice(0, lastStop + 1) : cut;
}

/** 把 OpenAI 的錯誤翻成看得懂的原因 */
function describeOpenAIError(err: unknown) {
  if (err instanceof OpenAI.APIConnectionTimeoutError) {
    return fail(504, "OPENAI_TIMEOUT", "OpenAI 回應逾時，請稍後再試一次。");
  }
  if (err instanceof OpenAI.APIConnectionError) {
    return fail(502, "OPENAI_UNAVAILABLE", "無法連線到 OpenAI，請確認伺服器網路是否正常。");
  }
  if (err instanceof OpenAI.AuthenticationError) {
    return fail(500, "OPENAI_AUTH", "OpenAI 金鑰無效或已被停用，請檢查 OPENAI_API_KEY。");
  }
  if (err instanceof OpenAI.RateLimitError) {
    if (err.code === "insufficient_quota") {
      return fail(502, "OPENAI_QUOTA", "OpenAI 帳戶額度不足，請到 OpenAI 後台確認付款與用量。");
    }
    return fail(429, "OPENAI_RATE_LIMIT", "目前請求太頻繁，被 OpenAI 限流了，請稍等一下再試。");
  }
  if (err instanceof OpenAI.NotFoundError) {
    return fail(500, "OPENAI_UNAVAILABLE", `找不到模型「${MODEL}」，請檢查 OPENAI_MODEL 設定。`);
  }
  if (err instanceof OpenAI.APIError) {
    return fail(502, "OPENAI_UNAVAILABLE", `OpenAI 服務回傳錯誤（${err.status ?? "無狀態碼"}）：${err.message}`);
  }
  return fail(500, "UNKNOWN", `發生未預期的錯誤：${err instanceof Error ? err.message : String(err)}`);
}

export async function POST(request: Request) {
  // 1. 讀取並驗證輸入
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "INVALID_JSON", "請求內容不是合法的 JSON。");
  }
  const answers = validateAnswers((body as { answers?: unknown } | null)?.answers);
  if (typeof answers === "string") {
    return fail(400, "INVALID_ANSWERS", answers);
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return fail(500, "MISSING_API_KEY", "伺服器沒有設定 OPENAI_API_KEY。");
  }

  // 2. 用權重算出風格代號（由程式決定，不交給 AI，確保結果穩定）
  const { resultType, scores } = scoreAnswers(answers);
  const style = styles[resultType];

  // 3. 組 prompt，請 OpenAI 寫個人化分析
  const answerLines = answers
    .map((idx, i) => `${i + 1}. ${questions[i].question}\n   → ${questions[i].options[idx].text}`)
    .join("\n");
  const scoreLines = (Object.keys(scores) as (keyof typeof scores)[])
    .map((c) => `${styles[c].name}：${scores[c]} 分`)
    .join("、");

  const instructions = [
    `你是一位親切的職涯分析師，正在為「${quizMeta.title}」測驗撰寫結果。`,
    "請使用繁體中文，以「你」稱呼使用者，語氣正向但具體。",
    `內容必須在 ${MAX_CHARS - 20} 個字以內，不要使用標題、條列或 Markdown，寫成一到兩段文字。`,
    "內容包含：這個風格的特點、從他的作答中看出的具體傾向、一個實用的成長建議。",
  ].join("\n");

  const input = [
    `主要風格：${style.name}（${style.description}）`,
    `各風格分數：${scoreLines}`,
    "作答內容：",
    answerLines,
  ].join("\n");

  try {
    const client = new OpenAI({ apiKey, timeout: 30_000, maxRetries: 1 });
    const response = await client.responses.create({
      model: MODEL,
      instructions,
      input,
      max_output_tokens: 2000,
      reasoning: { effort: "low" },
    });

    const text = response.output_text?.trim();
    if (!text) {
      return fail(502, "OPENAI_EMPTY", "OpenAI 沒有產生任何分析內容，請再試一次。");
    }

    return Response.json({
      status: "success",
      resultType,
      styleName: style.name,
      analysis: clampLength(text),
    } satisfies AnalyzeResponse);
  } catch (err) {
    console.error("[api/analyze] OpenAI error:", err);
    return describeOpenAIError(err);
  }
}
