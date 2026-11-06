"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { styles, type StyleCode } from "@/data/questions";
import type { AdminLeadsResponse } from "@/app/api/admin/leads/route";

type Data = Extract<AdminLeadsResponse, { status: "success" }>;

const btn =
  "rounded-xl border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40";

function styleLabel(code: string) {
  return code in styles ? `${styles[code as StyleCode].name}（${code}）` : code || "—";
}

export default function AdminLeadsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(
    async (p: number) => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/admin/leads?page=${p}`, { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const json = (await res.json()) as AdminLeadsResponse;
        if (json.status === "success") setData(json);
        else setError(json.error);
      } catch {
        setError("無法連線到伺服器，請稍後再試。");
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 換頁時抓資料
    load(page);
  }, [page, load]);

  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  /** 向後端要 Excel 檔（檔案在伺服器產生），再觸發瀏覽器下載 */
  async function downloadExcel() {
    setDownloading(true);
    setDownloadError("");
    try {
      const res = await fetch("/api/admin/leads/export", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setDownloadError(json?.error ?? `下載失敗（HTTP ${res.status}）`);
        return;
      }
      const filename =
        res.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "leads.xlsx";
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setDownloadError("無法連線到伺服器，請稍後再試。");
    } finally {
      setDownloading(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    router.replace("/admin/login");
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand">後台</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">名單列表</h1>
          {data && <p className="mt-1 text-muted">共 {data.total} 筆</p>}
        </div>
        <div className="flex gap-2">
          <button
            className={`${btn} border-brand bg-brand text-white hover:bg-brand-dark`}
            onClick={downloadExcel}
            disabled={!data || data.total === 0 || downloading}
            title={data && data.total === 0 ? "目前沒有名單" : undefined}
          >
            {downloading ? "產生中…" : "下載 Excel"}
          </button>
          <button className={`${btn} border-line bg-white hover:border-ink`} onClick={logout}>
            登出
          </button>
        </div>
      </div>
      {downloadError && <p className="mt-4 text-sm text-red-600">{downloadError}</p>}

      {error && (
        <div role="alert" className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-red-700">{error}</p>
          <button className={`${btn} border-line bg-white`} onClick={() => load(page)}>
            重試
          </button>
        </div>
      )}

      {loading && !data && (
        <p role="status" className="mt-10 text-muted">
          載入中…
        </p>
      )}

      {data && (
        <>
          <div
            className={`mt-6 overflow-hidden rounded-2xl border border-line bg-white transition-opacity ${
              loading ? "opacity-50" : ""
            }`}
          >
            {data.items.length === 0 ? (
              <p className="px-6 py-16 text-center text-muted">目前還沒有名單</p>
            ) : (
              <>
                {/* 平板、電腦：表格 */}
                <table className="hidden w-full text-left sm:table">
                  <thead className="bg-paper text-xs font-semibold uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-6 py-3">Email</th>
                      <th className="px-6 py-3">風格</th>
                      <th className="px-6 py-3">填答時間</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.items.map((lead) => (
                      <tr key={lead.email} className="hover:bg-paper">
                        <td className="px-6 py-3.5 break-all">{lead.email}</td>
                        <td className="px-6 py-3.5">
                          <span className="inline-block whitespace-nowrap rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand">
                            {styleLabel(lead.resultType)}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 whitespace-nowrap text-muted tabular-nums">
                          {new Date(lead.createdAt).toLocaleString("zh-TW", { hour12: false })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* 手機：卡片列表 */}
                <ul className="divide-y divide-line sm:hidden">
                  {data.items.map((lead) => (
                    <li key={lead.email} className="px-4 py-4">
                      <p className="font-medium break-all">{lead.email}</p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand">
                          {styleLabel(lead.resultType)}
                        </span>
                        <span className="text-sm text-muted tabular-nums">
                          {new Date(lead.createdAt).toLocaleString("zh-TW", { hour12: false })}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              className={`${btn} border-line bg-white hover:border-ink`}
              disabled={loading || data.page <= 1}
              onClick={() => setPage(data.page - 1)}
            >
              上一頁
            </button>
            <span className="text-sm text-muted tabular-nums">
              第 {data.page} / {data.totalPages} 頁
            </span>
            <button
              className={`${btn} border-line bg-white hover:border-ink`}
              disabled={loading || data.page >= data.totalPages}
              onClick={() => setPage(data.page + 1)}
            >
              下一頁
            </button>
          </div>
        </>
      )}
    </main>
  );
}
