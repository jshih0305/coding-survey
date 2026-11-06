import type { StyleCode } from "@/data/questions";

/** POST /api/analyze 的 request body */
export type AnalyzeRequest = {
  /** 每題選的選項索引（0 起算），長度需等於題數 */
  answers: number[];
};

export type AnalyzeSuccess = {
  status: "success";
  resultType: StyleCode;
  styleName: string;
  analysis: string;
};

export type AnalyzeError = {
  status: "error";
  /** 程式判斷用的錯誤代碼 */
  code:
    | "INVALID_JSON"
    | "INVALID_ANSWERS"
    | "MISSING_API_KEY"
    | "OPENAI_AUTH"
    | "OPENAI_QUOTA"
    | "OPENAI_RATE_LIMIT"
    | "OPENAI_TIMEOUT"
    | "OPENAI_UNAVAILABLE"
    | "OPENAI_EMPTY"
    | "UNKNOWN";
  /** 給人看的錯誤原因 */
  error: string;
};

/** API 實際回傳的內容 */
export type AnalyzeResponse = AnalyzeSuccess | AnalyzeError;

/** 前端用的三種狀態：等待中是請求還在進行時，由前端自己設定 */
export type AnalyzeState = { status: "idle" } | { status: "loading" } | AnalyzeResponse;
