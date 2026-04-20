"use client";

import { useState } from "react";
import Link from "next/link";
import { FolderOpen, Upload, Plus, Settings, ChevronRight } from "lucide-react";
import FileList from "@/components/files/FileList";
import FileUpload from "@/components/files/FileUpload";
import CategoryBreadcrumb from "@/components/files/CategoryBreadcrumb";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { SessionUser, FileWithMeta } from "@/types";
import { formatDate } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  departmentId: string;
  department: { id: string; name: string; color: string | null };
  parent: { id: string; name: string } | null;
  children: Array<{ id: string; name: string; _count: { files: number } }>;
}

interface Props {
  category: Category;
  files: FileWithMeta[];
  access: { canRead: boolean; canWrite: boolean; canDelete: boolean };
  breadcrumb: Array<{ id: string; name: string }>;
  user: SessionUser;
}

export default function CategoryPageClient({ category, files: initialFiles, access, breadcrumb, user }: Props) {
  const [files, setFiles] = useState<FileWithMeta[]>(initialFiles);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"files" | "subfolders">("files");

  const handleDeleteFile = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleUploadComplete = async () => {
    // Re-fetch files
    const res = await fetch(`/api/files?categoryId=${category.id}`);
    const data = await res.json();
    if (data.success) setFiles(data.data);
    setUploadOpen(false);
  };

  const isAdmin = user.role === "ADMIN" || user.role === "SUPERADMIN";

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div>
        <CategoryBreadcrumb items={breadcrumb} />
        <div className="flex items-start justify-between mt-3">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: (category.department.color || "#6366f1") + "20" }}
            >
              <FolderOpen size={24} style={{ color: category.department.color || "#6366f1" }} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">{category.name}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <Badge variant="default" size="sm">{category.department.name}</Badge>
                {category.description && (
                  <span className="text-xs text-gray-400">{category.description}</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {access.canWrite && (
              <Button
                size="sm"
                icon={<Upload size={13} />}
                onClick={() => setUploadOpen(true)}
              >
                Dosya Yükle
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Sub-folders */}
      {category.children.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-700 mb-2">Alt Klasörler</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {category.children.map((child) => (
              <Link
                key={child.id}
                href={`/categories/${child.id}`}
                className="flex items-center gap-2.5 p-3 bg-white rounded-xl border border-gray-200 hover:border-brand-300 hover:shadow-sm transition-all group"
              >
                <FolderOpen size={18} className="text-brand-400 group-hover:text-brand-600 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{child.name}</p>
                  <p className="text-xs text-gray-400">{child._count.files} dosya</p>
                </div>
                <ChevronRight size={14} className="text-gray-300 group-hover:text-gray-400 ml-auto flex-shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Files */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-700">
            Dosyalar <span className="text-gray-400 font-normal">({files.length})</span>
          </h2>
        </div>
        <FileList
          files={files}
          canDelete={access.canDelete}
          onDelete={handleDeleteFile}
        />
      </div>

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title={`Dosya Yükle — ${category.name}`}
        size="lg"
      >
        <FileUpload categoryId={category.id} onUploadComplete={handleUploadComplete} />
      </Modal>
    </div>
  );
}
