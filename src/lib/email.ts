// 不依賴路徑別名，讓 scripts/ 底下的 Node 腳本也能直接 import
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmailFormat(email: string): boolean {
  return email.length <= 254 && EMAIL_RE.test(email);
}
