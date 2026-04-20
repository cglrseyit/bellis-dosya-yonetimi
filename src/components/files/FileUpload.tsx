"use client";

import { useCallback, useState } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import { Upload, X, FileText, AlertCircle, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { cn, formatFileSize } from "@/lib/utils";
import Button from "@/components/ui/Button";

interface FileUploadProps {
  categoryId: string;
  onUploadComplete?: () => void;
}

interface FileWithStatus {
  file: File;
  status: "pending" | "uploading" | "success" | "error";
  error?: string;
}

const MAX_SIZE_MB = 100;

export default function FileUpload({ categoryId, onUploadComplete }: FileUploadProps) {
  const [files, setFiles] = useState<FileWithStatus[]>([]);
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[], rejected: FileRejection[]) => {
    if (rejected.length > 0) {
      rejected.forEach(({ file, errors }) => {
        toast.error(`${file.name}: ${errors[0].message}`);
      });
    }
    const newFiles = acceptedFiles.map((file) => ({ file, status: "pending" as const }));
    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: MAX_SIZE_MB * 1024 * 1024,
    // Accept ALL file types - no restriction
  });

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadAll = async () => {
    const pending = files.filter((f) => f.status === "pending");
    if (pending.length === 0) return;

    setUploading(true);

    for (let i = 0; i < files.length; i++) {
      if (files[i].status !== "pending") continue;

      setFiles((prev) =>
        prev.map((f, idx) => (idx === i ? { ...f, status: "uploading" } : f))
      );

      try {
        const formData = new FormData();
        formData.append("file", files[i].file);
        formData.append("categoryId", categoryId);

        const res = await fetch("/api/files", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();

        if (!res.ok) {
          setFiles((prev) =>
            prev.map((f, idx) =>
              idx === i ? { ...f, status: "error", error: data.error } : f
            )
          );
        } else {
          setFiles((prev) =>
            prev.map((f, idx) => (idx === i ? { ...f, status: "success" } : f))
          );
        }
      } catch {
        setFiles((prev) =>
          prev.map((f, idx) =>
            idx === i ? { ...f, status: "error", error: "Yükleme başarısız" } : f
          )
        );
      }
    }

    setUploading(false);

    const successCount = files.filter((f) => f.status === "success").length;
    const errorCount = files.filter((f) => f.status === "error").length;

    if (errorCount === 0) {
      toast.success(`${successCount} dosya yüklendi!`);
      setFiles([]);
    } else {
      toast.error(`${errorCount} dosya yüklenemedi`);
    }
    onUploadComplete?.();
  };

  const pendingCount = files.filter((f) => f.status === "pending").length;

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors",
          isDragActive
            ? "border-brand-400 bg-brand-50"
            : "border-gray-300 hover:border-brand-400 hover:bg-gray-50"
        )}
      >
        <input {...getInputProps()} />
        <Upload
          size={32}
          className={cn("mx-auto mb-3", isDragActive ? "text-brand-500" : "text-gray-400")}
        />
        <p className="text-sm font-medium text-gray-700">
          {isDragActive ? "Dosyaları buraya bırakın" : "Dosyaları sürükleyip bırakın veya tıklayın"}
        </p>
        <p className="text-xs text-gray-400 mt-1">
          Tüm dosya türleri desteklenir · Maks. {MAX_SIZE_MB}MB
        </p>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((item, index) => (
            <div
              key={`${item.file.name}-${index}`}
              className={cn(
                "flex items-center gap-3 p-3 rounded-xl border",
                item.status === "success" && "bg-green-50 border-green-200",
                item.status === "error" && "bg-red-50 border-red-200",
                item.status === "uploading" && "bg-blue-50 border-blue-200",
                item.status === "pending" && "bg-white border-gray-200"
              )}
            >
              <FileText size={18} className="text-gray-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{item.file.name}</p>
                <p className="text-xs text-gray-400">{formatFileSize(item.file.size)}</p>
                {item.error && <p className="text-xs text-red-600 mt-0.5">{item.error}</p>}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {item.status === "uploading" && (
                  <div className="w-4 h-4 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
                )}
                {item.status === "success" && <CheckCircle2 size={16} className="text-green-500" />}
                {item.status === "error" && <AlertCircle size={16} className="text-red-500" />}
                {item.status === "pending" && (
                  <button
                    onClick={() => removeFile(index)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}

          {pendingCount > 0 && (
            <Button
              onClick={uploadAll}
              loading={uploading}
              icon={<Upload size={14} />}
              className="w-full mt-2"
            >
              {pendingCount} Dosyayı Yükle
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
