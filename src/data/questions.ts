// ============================================================
// 測驗內容設定檔
// 換測驗主題時只需要改這個檔案：
//   1. quizMeta：測驗標題與說明
//   2. styles：結果類型（key 就是存進資料庫的 resultType 代號）
//   3. questions：題目、選項與各選項的風格權重
// ============================================================

export const quizMeta = {
  title: "你是哪一種 Coding 風格的人？",
  description: "8 個情境題，找出你寫程式時最自然的工作方式。",
};

export const styles = {
  planner: {
    name: "規劃派",
    description: "先想清楚再動手，喜歡架構、文件與可預期的流程。",
  },
  intuitive: {
    name: "直覺派",
    description: "先寫再說，靠手感快速做出東西，邊做邊修。",
  },
  researcher: {
    name: "鑽研派",
    description: "追根究柢，想搞懂底層原理，享受把問題研究透徹。",
  },
  collaborator: {
    name: "協作派",
    description: "重視溝通與團隊，相信好的程式是一起討論出來的。",
  },
} as const;

/** 風格代號，例如 "planner"。由 styles 的 key 自動推導 */
export type StyleCode = keyof typeof styles;

export type QuizOption = {
  text: string;
  /** 選這個選項時，各風格加幾分；沒寫的風格視為 0 */
  weights: Partial<Record<StyleCode, number>>;
};

export type QuizQuestion = {
  id: string;
  question: string;
  options: QuizOption[];
};

export const questions: QuizQuestion[] = [
  {
    id: "q1",
    question: "接到一個全新的功能需求，你第一步會做什麼？",
    options: [
      { text: "先畫流程圖、拆任務、列出待辦清單", weights: { planner: 2 } },
      { text: "直接開檔案開始寫，寫了就知道缺什麼", weights: { intuitive: 2 } },
      { text: "先查有沒有類似做法、讀相關文件", weights: { researcher: 2 } },
      { text: "找 PM 或同事聊聊，確認大家的想法", weights: { collaborator: 2 } },
    ],
  },
  {
    id: "q2",
    question: "程式出現一個看不懂的 bug，你會？",
    options: [
      { text: "回頭檢查設計，看是哪個環節沒想清楚", weights: { planner: 2 } },
      { text: "到處加 console.log，改改看哪裡會好", weights: { intuitive: 2 } },
      { text: "翻原始碼、追 call stack，非找出根本原因不可", weights: { researcher: 2 } },
      { text: "拉同事一起看，說出來常常就想通了", weights: { collaborator: 2 } },
    ],
  },
  {
    id: "q3",
    question: "學一個新框架時，你最常用的方式是？",
    options: [
      { text: "照官方教學一步一步完整走完", weights: { planner: 2, researcher: 1 } },
      { text: "抓個範例專案直接改，改壞了再說", weights: { intuitive: 2 } },
      { text: "先搞懂它的設計理念和運作原理", weights: { researcher: 2 } },
      { text: "參加讀書會或跟朋友一起做 side project", weights: { collaborator: 2 } },
    ],
  },
  {
    id: "q4",
    question: "你理想中的 commit 紀錄長什麼樣子？",
    options: [
      { text: "每個 commit 都對應一個任務，訊息格式統一", weights: { planner: 2 } },
      { text: "「fix」「update」「再試一次」……能動就好", weights: { intuitive: 2 } },
      { text: "訊息裡寫清楚為什麼這樣改、參考了哪些資料", weights: { researcher: 2 } },
      { text: "方便 reviewer 閱讀，讓隊友一看就懂", weights: { collaborator: 2 } },
    ],
  },
  {
    id: "q5",
    question: "Deadline 只剩一天，功能還沒完成，你會？",
    options: [
      { text: "重新排優先順序，先砍掉非必要的部分", weights: { planner: 2 } },
      { text: "火力全開衝刺，先求有再求好", weights: { intuitive: 2 } },
      { text: "專心把最核心、最難的部分做對", weights: { researcher: 2 } },
      { text: "馬上跟團隊同步進度，看誰能幫忙分工", weights: { collaborator: 2 } },
    ],
  },
  {
    id: "q6",
    question: "看到別人寫得很亂的程式碼，你的反應是？",
    options: [
      { text: "想把它重構成清楚的結構，再補上文件", weights: { planner: 2 } },
      { text: "能跑就好，需要改的地方再動就行", weights: { intuitive: 2 } },
      { text: "好奇作者當初為什麼這樣寫，先研究一下", weights: { researcher: 2 } },
      { text: "找原作者聊聊，一起討論怎麼改比較好", weights: { collaborator: 2 } },
    ],
  },
  {
    id: "q7",
    question: "週末有空，你最可能做哪件事？",
    options: [
      { text: "整理開發環境、規劃下週的學習進度", weights: { planner: 2 } },
      { text: "突然有個點子，馬上做一個小玩具出來", weights: { intuitive: 2 } },
      { text: "讀一篇技術深度文章或研究某個演算法", weights: { researcher: 2 } },
      { text: "參加技術社群聚會或幫忙開源專案", weights: { collaborator: 2 } },
    ],
  },
  {
    id: "q8",
    question: "你覺得一段「好程式碼」最重要的是？",
    options: [
      { text: "結構清晰、容易維護和擴充", weights: { planner: 2 } },
      { text: "能快速解決問題，簡單直接", weights: { intuitive: 2 } },
      { text: "正確、高效，經得起邊界情況考驗", weights: { researcher: 2 } },
      { text: "可讀性高，任何隊友都能接手", weights: { collaborator: 2, planner: 1 } },
    ],
  },
];
