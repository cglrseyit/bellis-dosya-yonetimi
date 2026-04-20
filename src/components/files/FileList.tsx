"use client";

import { useState } from "react";
import {
  Download,
  Trash2,
  FileText,
  Image,
  Table2,
  Archive,
  File,
  Search,
  SortAsc,
} from "lucide-react";
import toast from "react-hot-toast";
import { formatDate, formatFileSize } from "@/lib/utils";
import { FileWithMeta } from "@/types";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

interface FileListProps {
  files: FileWithMeta[];
  canDelete?: boolean;
  onDelete?: (fileId: string) => void;
}

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith("image/")) return <Image size={20} className="text-blue-500" />;
  if (mimeType === "application/pdf") return <FileText size={20} className="text-red-500" />;
  if (mimeType.includes("spreadsheet") || mimeType.includes("excel") || mimeType === "text/csv")
    return <Table2 size={20} className="text-green-500" />;
  if (mimeType.includes("zip") || mimeType.includes("rar") || mimeType.includes("7z"))
    return <Archive size={20} className="text-yellow-500" />;
  if (mimeType.includes("word") || mimeType.includes("document"))
    return <FileText size={20} className="text-blue-600" />;
  return <File size={20} className="text-gray-400" />;
}

export default function FileList({ files, canDelete = false, onDelete }: FileListProps) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "date" | "size">("date");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  const filtered = files
    .filter((f) => f.originalName.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "name") return a.originalName.localeCompare(b.originalName, "tr");
      if (sortBy === "size") return b.size - a.size;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const handleDownload = async (file: FileWithMeta) => {
    setDownloading(file.id);
    try {
      const res = await fetch(`/api/files/${file.id}?download=true`);
      if (!res.ok) throw new Error("İndirme başarısız");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.originalName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`${file.originalName} indirildi`);
    } catch {
      toast.error("Dosya indirilemedi");
    } finally {
      setDownloading(null);
    }
  };

  const handleDelete = async (fileId: string) => {
    setDeletingId(fileId);
    try {
      const res = await fetch(`/api/files/${fileId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Dosya silindi");
      onDelete?.(fileId);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Dosya silinemedi");
    } finally {
      setDeletingId(null);
      setConfirmDelete(null);
    }
  };

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Dosya ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "name" | "date" | "size")}
          className="text-xs border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="date">Tarihe göre</option>
          <option value="name">İsme göre</option>
          <option value="size">Boyuta göre</option>
        </select>
      </div>

      {/* File count */}
      <p className="text-xs text-gray-500">{filtered.length} dosya</p>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <File size={40} className="mx-auto mb-2 opacity-30" />
          <p className="text-sm">{search ? "Eşleşen dosya bulunamadı" : "Bu kategoride dosya yok"}</p>
        </div>
      ) : (
        <div className="space-y-1">
          {filtered.map((file) => (
            <div
              key={file.id}
              className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all group"
            >
              <div className="flex-shrink-0">{getFileIcon(file.mimeType)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{file.originalName}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {formatFileSize(file.size)} &middot; {file.uploadedBy.fullName} &middot;{" "}
                  {formatDate(file.createdAt)}
                </p>
                {file.description && (
                  <p className="text-xs text-gray-500 mt-0.5 truncate">{file.description}</p>
                )}
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                <button
                  onClick={() => handleDownload(file)}
                  disabled={downloading === file.id}
                  className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors disabled:opacity-50"
                  title="İndir"
                >
                  {downloading === file.id ? (
                    <div className="w-3.5 h-3.5 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
                  ) : (
                    <Download size={14} />
                  )}
                </button>
                {canDelete && (
                  <button
                    onClick={() => setConfirmDelete(file.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Sil"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && handleDelete(confirmDelete)}
        title="Dosyayı Sil"
        message="Bu dosyayı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz."
        confirmLabel="Sil"
        loading={!!deletingId}
      />
    </div>
  );
}
