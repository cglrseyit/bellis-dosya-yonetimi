"use client";

import { useState, useEffect, useCallback } from "react";
import { HardDrive, Plus, Download, Trash2, RefreshCw, Database, Files, Package } from "lucide-react";
import toast from "react-hot-toast";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { formatDate, formatFileSize } from "@/lib/utils";

interface Backup {
  id: string;
  filename: string;
  type: "DATABASE" | "FILES" | "FULL";
  size: number;
  notes: string | null;
  createdAt: string;
  createdBy: { fullName: string; username: string };
}

const typeConfig = {
  FULL: { label: "Tam Yedek", icon: Package, variant: "purple" as const },
  DATABASE: { label: "Veritabanı", icon: Database, variant: "info" as const },
  FILES: { label: "Dosyalar", icon: Files, variant: "success" as const },
};

export default function BackupsPage() {
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteBackup, setDeleteBackup] = useState<Backup | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [newBackup, setNewBackup] = useState({ type: "FULL" as "FULL" | "DATABASE" | "FILES", notes: "" });

  const fetchBackups = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/backup");
    const data = await res.json();
    if (data.success) setBackups(data.data.items);
    setLoading(false);
  }, []);

  useEffect(() => { fetchBackups(); }, [fetchBackups]);

  const handleCreate = async () => {
    setCreating(true);
    const res = await fetch("/api/backup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newBackup),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success("Yedek oluşturuldu!");
      setCreateOpen(false);
      fetchBackups();
    } else {
      toast.error(data.error || "Yedekleme başarısız");
    }
    setCreating(false);
  };

  const handleDownload = async (backup: Backup) => {
    setDownloading(backup.id);
    try {
      const res = await fetch(`/api/backup/${backup.id}?download=true`);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = backup.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Yedek indirildi");
    } catch {
      toast.error("İndirme başarısız");
    } finally {
      setDownloading(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteBackup) return;
    setDeleting(true);
    const res = await fetch(`/api/backup/${deleteBackup.id}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      toast.success("Yedek silindi");
      setDeleteBackup(null);
      fetchBackups();
    } else {
      toast.error(data.error);
    }
    setDeleting(false);
  };

  const totalSize = backups.reduce((sum, b) => sum + b.size, 0);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Yedek Yönetimi</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {backups.length} yedek · Toplam {formatFileSize(totalSize)}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchBackups} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <RefreshCw size={16} />
          </button>
          <Button icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
            Yedek Al
          </Button>
        </div>
      </div>

      {/* Info card */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-5 flex items-center gap-3">
        <HardDrive size={18} className="text-blue-500 flex-shrink-0" />
        <p className="text-sm text-blue-700">
          Otomatik günlük yedek her gece <strong>23:59</strong> (İstanbul saati) alınmaktadır.
        </p>
      </div>

      {/* Backups list */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Yedek</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Tür</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Boyut</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Oluşturan</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Tarih</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Yükleniyor...</td></tr>
            ) : backups.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Henüz yedek yok</td></tr>
            ) : (
              backups.map((backup) => {
                const typeInfo = typeConfig[backup.type];
                return (
                  <tr key={backup.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 text-xs font-mono">{backup.filename}</p>
                      {backup.notes && <p className="text-xs text-gray-400 mt-0.5">{backup.notes}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={typeInfo.variant}>{typeInfo.label}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">{formatFileSize(backup.size)}</td>
                    <td className="px-4 py-3 text-xs text-gray-600">{backup.createdBy.fullName}</td>
                    <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{formatDate(backup.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleDownload(backup)}
                          disabled={downloading === backup.id}
                          className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors disabled:opacity-50"
                          title="İndir"
                        >
                          {downloading === backup.id ? (
                            <div className="w-3.5 h-3.5 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
                          ) : (
                            <Download size={13} />
                          )}
                        </button>
                        <button
                          onClick={() => setDeleteBackup(backup)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Sil"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Yeni Yedek Al" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-2">Yedek Türü</label>
            <div className="grid grid-cols-3 gap-2">
              {(["FULL", "DATABASE", "FILES"] as const).map((type) => {
                const info = typeConfig[type];
                return (
                  <button
                    key={type}
                    onClick={() => setNewBackup((p) => ({ ...p, type }))}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-colors ${
                      newBackup.type === type
                        ? "border-brand-500 bg-brand-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <info.icon size={18} className={newBackup.type === type ? "text-brand-600" : "text-gray-400"} />
                    <span className={`text-xs font-medium ${newBackup.type === type ? "text-brand-600" : "text-gray-600"}`}>
                      {info.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Not (opsiyonel)</label>
            <input
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              value={newBackup.notes}
              onChange={(e) => setNewBackup((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Yedek açıklaması..."
            />
          </div>
          <Button onClick={handleCreate} loading={creating} className="w-full" icon={<HardDrive size={14} />}>
            Yedek Oluştur
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteBackup}
        onClose={() => setDeleteBackup(null)}
        onConfirm={handleDelete}
        title="Yedeği Sil"
        message={`"${deleteBackup?.filename}" yedek dosyasını kalıcı olarak silmek istediğinizden emin misiniz?`}
        confirmLabel="Sil"
        loading={deleting}
      />
    </div>
  );
}
