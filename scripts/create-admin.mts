/**
 * 一次性建立管理員帳號：npm run create-admin
 * - 互動輸入 email 與密碼（密碼輸入時不顯示）
 * - 資料庫裡已經有管理員時會拒絕執行，避免被重複建立
 * - 非互動環境可改用環境變數 ADMIN_EMAIL / ADMIN_PASSWORD
 */
import bcrypt from "bcryptjs";
import { createInterface } from "node:readline/promises";
import { connectDB } from "../src/lib/mongodb.ts";
import { validateEmailFormat } from "../src/lib/email.ts";
import { AdminModel } from "../src/models/Admin.ts";

const MIN_PASSWORD_LENGTH = 8;

/** 讀一行輸入；hidden 時不把字顯示在螢幕上 */
async function ask(question: string, hidden = false): Promise<string> {
  if (!hidden || !process.stdin.isTTY) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question(question);
    rl.close();
    return answer;
  }
  process.stdout.write(question);
  return new Promise((resolve) => {
    let value = "";
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding("utf8");
    const onData = (ch: string) => {
      if (ch === "\r" || ch === "\n") {
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdin.off("data", onData);
        process.stdout.write("\n");
        resolve(value);
      } else if (ch === "\u0003") {
        process.stdout.write("\n已取消\n");
        process.exit(1);
      } else if (ch === "\u007f" || ch === "\b") {
        value = value.slice(0, -1);
      } else {
        value += ch;
      }
    };
    process.stdin.on("data", onData);
  });
}

async function main() {
  const mongoose = await connectDB();
  try {
    const count = await AdminModel.countDocuments();
    if (count > 0) {
      console.error("❌ 資料庫已經有管理員帳號，不再建立。若要重設，請先手動刪除 admins collection 裡的資料。");
      process.exitCode = 1;
      return;
    }

    const rawEmail = process.env.ADMIN_EMAIL ?? (await ask("管理員 Email："));
    const email = rawEmail.trim().toLowerCase();
    if (!validateEmailFormat(email)) {
      console.error(`❌ Email 格式不正確：${rawEmail}`);
      process.exitCode = 1;
      return;
    }

    let password = process.env.ADMIN_PASSWORD;
    if (!password) {
      password = await ask(`密碼（至少 ${MIN_PASSWORD_LENGTH} 字元，輸入時不會顯示）：`, true);
      const confirm = await ask("再輸入一次密碼：", true);
      if (password !== confirm) {
        console.error("❌ 兩次輸入的密碼不一致");
        process.exitCode = 1;
        return;
      }
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      console.error(`❌ 密碼至少需要 ${MIN_PASSWORD_LENGTH} 個字元`);
      process.exitCode = 1;
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await AdminModel.create({ email, passwordHash });
    console.log(`✅ 已建立管理員：${email}`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error("❌ 建立失敗：", err instanceof Error ? err.message : err);
  process.exit(1);
});
