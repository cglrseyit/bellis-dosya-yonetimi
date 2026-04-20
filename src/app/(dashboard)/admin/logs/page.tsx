"use client";

import { useState, useEffect, useCallback } from "react";
import { ScrollText, Filter, RefreshCw } from "lucide-react";
import { formatDate } from "@/lib/utils";
import Badge from "@/components/ui/Badge";

interface LogEntry {
  id: string;
  action: string;
  details: string | null;
  ipAddress: string;
  userAgent: string | null;
  createdAt: string;
  user: { fullName: string; username: string };
  file: { originalName: string } | null;
  category: { name: string } | null;
}

const actionColors: Record<string, "success" | "danger" | "info" | "warning" | "default"> = {
  LOGIN: "success",
  LOGOUT: "default",
  FILE_UPLOAD: "info",
  FILE_DELETE: "danger",
  FILE_DOWNLOAD: "info",
  CATEGORY_CREATE: "success",
  CATEGORY_DELETE: "danger",
  USER_CREATE: "success",
  USER_DELETE: "danger",
  BACKUP_CREATE: "warning",
  BACKUP_DELETE: "danger",
  PERMISSION_UPDATE: "warning",
};

const actionLabels: Record<string, string> = {
  LOGIN: "Giriş",
  LOGOUT: "Çıkış",
  FILE_UPLOAD: "Dosya Yükleme",
  FILE_DELETE: "Dosya Silme",
  FILE_DOWNLOAD: "Dosya İndirme",
  CATEGORY_CREATE: "Kategori Oluşturma",
  CATEGORY_UPDATE: "Kategori Güncelleme",
  CATEGORY_DELETE: "Kategori Silme",
  USER_CREATE: "Kullanıcı Oluşturma",
  USER_UPDATE: "Kullanıcı Güncelleme",
  USER_DELETE: "Kullanıcı Silme",
  DEPARTMENT_CREATE: "Departman Oluşturma",
  DEPARTMENT_UPDATE: "Departman Güncelleme",
  DEPARTMENT_DELETE: "Departman Silme",
  BACKUP_CREATE: "Yedek Oluşturma",
  BACKUP_DELETE: "Yedek Silme",
  PERMISSION_UPDATE: "İzin Güncelleme",
};

export default function LogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [actionFilter, setActionFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: "50",
      ...(actionFilter && { action: actionFilter }),
      ...(dateFrom && { dateFrom }),
      ...(dateTo && { dateTo }),
    });
    const res = await fetch(`/api/logs?${params}`);
    const data = await res.json();
    if (data.success) {
      setLogs(data.data.items);
      setTotalPages(data.data.totalPages);
      setTotal(data.data.total);
    }
    setLoading(false);
  }, [page, actionFilter, dateFrom, dateTo]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Sistem Logları</h1>
          <p className="text-sm text-gray-500 mt-0.5">{total} kayıt</p>
        </div>
        <button onClick={fetchLogs} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 flex flex-wrap gap-3 items-center">
        <Filter size={14} className="text-gray-400" />
        <select
          value={actionFilter}
          onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
          className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">Tüm Eylemler</option>
          {Object.entries(actionLabels).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
          className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <span className="text-gray-400 text-sm">—</span>
        <input
          type="date"
          value={dateTo}
          onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
          className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Tarih</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Kullanıcı</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Eylem</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Detay</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">IP Adresi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Yükleniyor...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Log bulunamadı</td></tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{formatDate(log.createdAt)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 text-xs">{log.user.fullName}</p>
                      <p className="text-gray-400 text-xs">{log.user.username}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={actionColors[log.action] || "default"}>
                        {actionLabels[log.action] || log.action}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600 max-w-xs truncate">
                      {log.details || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-gray-500">{log.ipAddress}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-500">Sayfa {page} / {totalPages}</p>
            <div className="flex gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 text-xs border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Önceki
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 text-xs border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Sonraki
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
