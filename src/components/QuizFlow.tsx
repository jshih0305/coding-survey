"use client";

import { useState } from "react";
import { questions, quizMeta, styles } from "@/data/questions";
import { validateEmail } from "@/lib/validation";
import type { AnalyzeResponse, AnalyzeSuccess } from "@/app/api/analyze/types";
import type { LeadsResponse } from "@/app/api/leads/route";

type Step =
  | { name: "intro" }
  | { name: "quiz"; index: number }
  | { name: "email" }
  | { name: "loading"; message: string }
  | { name: "error"; message: string }
  | { name: "result"; data: AnalyzeSuccess };

const primaryBtn =
  "inline-flex items-center justify-center rounded-2xl bg-brand px-8 py-4 text-lg font-semibold text-white shadow-lg shadow-brand/25 transition hover:bg-brand-dark active:scale-[0.98] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const secondaryBtn =
  "inline-flex items-center justify-center rounded-2xl border border-line bg-white px-8 py-4 text-lg font-semibold text-ink transition hover:border-brand hover:text-brand active:scale-[0.98]";

/** fetch + 解析 JSON；網路錯誤或回傳不是 JSON 時也轉成可讀的錯誤 */
async function postJSON<T>(url: string, body: unknown): Promise<T | { status: "error"; error: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    try {
      return (await res.json()) as T;
    } catch {
      return { status: "error", error: `伺服器回應格式錯誤（HTTP ${res.status}）` };
    }
  } catch {
    return { status: "error", error: "無法連線到伺服器，請檢查網路後再試一次。" };
  }
}

export default function QuizFlow() {
  const [step, setStep] = useState<Step>({ name: "intro" });
  const [answers, setAnswers] = useState<number[]>([]);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  // AI 分析成功但存名單失敗時保留下來，重試時就不用再花一次 OpenAI 費用
  const [pendingAnalysis, setPendingAnalysis] = useState<AnalyzeSuccess | null>(null);

  function start() {
    setAnswers([]);
    setPendingAnalysis(null);
    setStep({ name: "quiz", index: 0 });
  }

  function choose(questionIndex: number, optionIndex: number) {
    const next = [...answers.slice(0, questionIndex), optionIndex];
    setAnswers(next);
    if (questionIndex + 1 < questions.length) {
      setStep({ name: "quiz", index: questionIndex + 1 });
    } else {
      setStep({ name: "email" });
    }
  }

  async function submit() {
    const check = validateEmail(email);
    if (typeof check === "string") {
      setEmailError(check);
      return;
    }
    setEmailError("");

    // 1. AI 分析
    let analysis = pendingAnalysis;
    if (!analysis) {
      setStep({ name: "loading", message: "AI 正在分析你的作答，大約需要 10 秒…" });
      const res = await postJSON<AnalyzeResponse>("/api/analyze", { answers });
      if (res.status !== "success") {
        setStep({ name: "error", message: `分析失敗：${res.error}` });
        return;
      }
      analysis = res;
      setPendingAnalysis(res);
    }

    // 2. 存進名單；存成功才顯示結果，確保沒留 Email 就看不到結果
    setStep({ name: "loading", message: "正在儲存你的結果…" });
    const saved = await postJSON<LeadsResponse>("/api/leads", {
      email: check.email,
      answers,
      result: analysis.analysis,
      resultType: analysis.resultType,
    });
    if (saved.status !== "success") {
      setStep({ name: "error", message: `儲存失敗：${saved.error}` });
      return;
    }

    setPendingAnalysis(null);
    setStep({ name: "result", data: analysis });
  }

  return (
    <main
      className={`flex flex-1 w-full justify-center px-4 py-10 sm:px-6 ${
        // 答題時固定靠上，避免題目長短不同造成畫面上下跳動
        step.name === "quiz" ? "items-start sm:pt-24" : "items-start sm:items-center sm:py-16"
      }`}
    >
      <div className="w-full max-w-xl">
        {step.name === "intro" && (
          <section className="animate-enter text-center">
            <p className="inline-block rounded-full bg-brand-soft px-4 py-1.5 text-sm font-medium text-brand">
              {questions.length} 道情境題 · AI 個人化分析
            </p>
            <h1 className="mt-6 text-4xl sm:text-5xl md:text-6xl font-bold leading-tight tracking-tight text-balance">
              {quizMeta.title}
            </h1>
            <p className="mt-5 text-lg sm:text-xl text-muted leading-relaxed text-pretty">{quizMeta.description}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {Object.values(styles).map((s) => (
                <span key={s.name} className="rounded-full border border-line bg-white px-4 py-1.5 text-sm text-muted">
                  {s.name}
                </span>
              ))}
            </div>
            <button className={`${primaryBtn} mt-10 w-full sm:w-auto sm:px-14`} onClick={start}>
              開始測驗
            </button>
          </section>
        )}

        {step.name === "quiz" && (
          <section>
            <div className="flex items-baseline justify-between text-sm font-medium">
              <span className="text-brand">第 {step.index + 1} 題</span>
              <span className="text-muted tabular-nums">
                {step.index + 1} / {questions.length}
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
                style={{ width: `${(step.index / questions.length) * 100}%` }}
              />
            </div>

            <div key={step.index} className="animate-enter">
              <h2 className="mt-10 text-2xl sm:text-3xl font-bold leading-snug">
                {questions[step.index].question}
              </h2>
              <div className="mt-8 flex flex-col gap-3">
                {questions[step.index].options.map((opt, i) => (
                  <button
                    key={`${step.index}-${i}`}
                    className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-white px-5 py-4 text-left text-base sm:text-lg transition hover:border-brand hover:bg-brand-soft active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    onClick={() => choose(step.index, i)}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper text-sm font-semibold text-muted transition group-hover:bg-brand group-hover:text-white">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="leading-relaxed">{opt.text}</span>
                  </button>
                ))}
              </div>
            </div>

            {step.index > 0 && (
              <button
                className="mt-6 text-sm text-muted transition hover:text-ink"
                onClick={() => setStep({ name: "quiz", index: step.index - 1 })}
              >
                ← 上一題
              </button>
            )}
          </section>
        )}

        {step.name === "email" && (
          <form
            className="animate-enter"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
              <div className="h-full w-full rounded-full bg-brand" />
            </div>
            <div className="mt-10 text-center">
              <p className="text-5xl">🎉</p>
              <h2 className="mt-4 text-3xl sm:text-4xl font-bold">作答完成！</h2>
              <p className="mt-3 text-lg text-muted">留下 Email，立即解鎖你的 AI 個人化分析</p>
            </div>
            <label htmlFor="email" className="sr-only">
              Email
            </label>
            <input
              id="email"
              type="email"
              className={`mt-8 w-full rounded-2xl border bg-white px-5 py-4 text-lg outline-none transition placeholder:text-muted/60 focus:border-brand focus:ring-4 focus:ring-brand/15 ${
                emailError ? "border-red-400" : "border-line"
              }`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              autoFocus
            />
            {emailError && <p className="mt-2 text-sm text-red-600">{emailError}</p>}
            <button type="submit" className={`${primaryBtn} mt-4 w-full`}>
              查看我的結果
            </button>
          </form>
        )}

        {step.name === "loading" && (
          <div role="status" className="animate-fade flex flex-col items-center py-16 text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-soft border-t-brand" />
            <p className="mt-6 text-lg text-muted">{step.message}</p>
          </div>
        )}

        {step.name === "error" && (
          <div role="alert" className="animate-enter rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">
            <p className="text-4xl">😵</p>
            <h2 className="mt-4 text-2xl font-bold">出了點問題</h2>
            <p className="mt-3 text-red-600 leading-relaxed">{step.message}</p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 sm:justify-center">
              <button className={primaryBtn} onClick={submit}>
                重試
              </button>
              <button className={secondaryBtn} onClick={() => setStep({ name: "email" })}>
                修改 Email
              </button>
            </div>
          </div>
        )}

        {step.name === "result" && (
          <section className="animate-enter">
            <article className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-brand/10 ring-1 ring-line">
              <header className="relative overflow-hidden bg-brand px-7 pt-10 pb-12 sm:px-10 text-white">
                <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" />
                <div className="pointer-events-none absolute -bottom-24 right-10 h-48 w-48 rounded-full bg-white/5" />
                <p className="relative text-sm font-medium tracking-[0.2em] text-white/70">MY CODING STYLE</p>
                <h2 className="relative mt-4 text-5xl sm:text-6xl font-bold tracking-tight">{step.data.styleName}</h2>
                {step.data.resultType in styles && (
                  <p className="relative mt-4 text-lg text-white/85 leading-relaxed text-pretty">
                    {styles[step.data.resultType].description}
                  </p>
                )}
              </header>
              <div className="px-7 py-8 sm:px-10 sm:py-10">
                <p className="text-sm font-semibold text-brand">AI 個人化分析</p>
                <p className="mt-3 whitespace-pre-line text-base sm:text-lg leading-8 text-ink/85">
                  {step.data.analysis}
                </p>
              </div>
              <footer className="border-t border-line px-7 py-4 sm:px-10 text-sm text-muted">{quizMeta.title}</footer>
            </article>
            <div className="mt-8 text-center">
              <button className={secondaryBtn} onClick={start}>
                重新測驗
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
