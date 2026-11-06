import { questions } from "@/data/questions";
import { validateEmailFormat } from "@/lib/email";

/**
 * 驗證 answers：長度要等於題數，每個值都要是該題合法的選項索引（0 起算）。
 * 合法時回傳 number[]，不合法時回傳錯誤原因字串。
 */
export function validateAnswers(input: unknown): number[] | string {
  if (!Array.isArray(input)) return "answers 必須是陣列";
  if (input.length !== questions.length) {
    return `answers 需要 ${questions.length} 個答案，目前收到 ${input.length} 個`;
  }
  for (let i = 0; i < input.length; i++) {
    const v = input[i];
    const max = questions[i].options.length - 1;
    if (!Number.isInteger(v) || v < 0 || v > max) {
      return `第 ${i + 1} 題的答案不合法：需要 0 到 ${max} 的整數，收到 ${JSON.stringify(v)}`;
    }
  }
  return input as number[];
}

/** 驗證並正規化 email（去空白、轉小寫）。不合法時回傳錯誤原因字串 */
export function validateEmail(input: unknown): { email: string } | string {
  if (typeof input !== "string" || input.trim() === "") return "請填寫 email";
  const email = input.trim().toLowerCase();
  if (email.length > 254) return "email 太長了";
  if (!validateEmailFormat(email)) return `email 格式不正確：${input}`;
  return { email };
}
