"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type ApiResult = { status: "success"; email: string } | { status: "error"; error: string };

async function call(url: string, init?: RequestInit): Promise<ApiResult> {
  try {
    const res = await fetch(url, init);
    return (await res.json()) as ApiResult;
  } catch {
    return { status: "error", error: "無法連線到伺服器，請稍後再試。" };
  }
}

const inputCls =
  "mt-1.5 w-full rounded-xl border border-line bg-white px-4 py-3 outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 已經登入就直接進後台
  useEffect(() => {
    call("/api/admin/me").then((r) => {
      if (r.status === "success") router.replace("/admin");
    });
  }, [router]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const r = await call("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (r.status === "success") {
      router.replace("/admin");
    } else {
      setLoading(false);
      setError(r.error);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-3xl border border-line bg-white p-8 shadow-sm animate-enter">
        <p className="text-sm font-medium text-brand">後台</p>
        <h1 className="mt-1 text-2xl font-bold">管理員登入</h1>
        <form className="mt-8 flex flex-col gap-4" onSubmit={login}>
          <div>
            <label htmlFor="email" className="text-sm font-medium text-muted">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              className={inputCls}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="password" className="text-sm font-medium text-muted">
              密碼
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className={inputCls}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            className="mt-2 rounded-xl bg-brand px-4 py-3 font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50"
            disabled={loading}
          >
            {loading ? "登入中…" : "登入"}
          </button>
        </form>
      </div>
    </main>
  );
}
