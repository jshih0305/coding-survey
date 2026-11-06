import { questions, styles, type StyleCode } from "@/data/questions";

/**
 * 依答案（每題選第幾個選項，0 起算）加總各風格分數，回傳最高分的風格代號。
 * 同分時以 styles 裡排在前面的為準。
 */
export function scoreAnswers(answers: number[]): {
  resultType: StyleCode;
  scores: Record<StyleCode, number>;
} {
  const codes = Object.keys(styles) as StyleCode[];
  const scores = Object.fromEntries(codes.map((c) => [c, 0])) as Record<StyleCode, number>;

  answers.forEach((optionIndex, i) => {
    const weights = questions[i].options[optionIndex].weights;
    for (const code of codes) {
      scores[code] += weights[code] ?? 0;
    }
  });

  const resultType = codes.reduce((best, c) => (scores[c] > scores[best] ? c : best), codes[0]);
  return { resultType, scores };
}
