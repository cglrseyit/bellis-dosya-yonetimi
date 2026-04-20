"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Edit, Trash2, Building2, Users, FolderOpen } from "lucide-react";
import toast from "react-hot-toast";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

interface Department {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  _count: { users: number; categories: number };
}

const COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899", "#6366f1", "#14b8a6", "#64748b"];

function DeptForm({
  onSubmit,
  loading,
  initial,
}: {
  onSubmit: (data: { name: string; description?: string; color: string }) => void;
  loading: boolean;
  initial?: Department;
}) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    description: initial?.description || "",
    color: initial?.color || "#6366f1",
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ name: form.name, description: form.description || undefined, color: form.color });
      }}
      className="space-y-4"
    >
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Departman Adı *</label>
        <input
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          required
          placeholder="Ör: İnsan Kaynakları"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Açıklama</label>
        <textarea
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
          value={form.description}
          onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          rows={3}
          placeholder="Departman açıklaması..."
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-2">Renk</label>
        <div className="flex flex-wrap gap-2">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setForm((p) => ({ ...p, color: c }))}
              className="w-8 h-8 rounded-lg transition-transform hover:scale-110 focus:outline-none"
              style={{ backgroundColor: c, outline: form.color === c ? "2px solid #1e1b4b" : "none", outlineOffset: "2px" }}
            >
              {form.color === c && (
                <span className="flex items-center justify-center text-white text-xs">✓</span>
              )}
            </button>
          ))}
        </div>
      </div>
      <Button type="submit" loading={loading} className="w-full">
        {initial ? "Güncelle" : "Oluştur"}
      </Button>
    </form>
  );
}

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [editDept, setEditDept] = useState<Department | null>(null);
  const [deleteDept, setDeleteDept] = useState<Department | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchDepts = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/departments");
    const data = await res.json();
    if (data.success) setDepartments(data.data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchDepts(); }, [fetchDepts]);

  const handleCreate = async (data: { name: string; description?: string; color: string }) => {
    setSubmitting(true);
    const res = await fetch("/api/departments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (res.ok) {
      toast.success("Departman oluşturuldu");
      setCreateOpen(false);
      fetchDepts();
    } else {
      toast.error(result.error);
    }
    setSubmitting(false);
  };

  const handleEdit = async (data: { name: string; description?: string; color: string }) => {
    if (!editDept) return;
    setSubmitting(true);
    const res = await fetch(`/api/departments/${editDept.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (res.ok) {
      toast.success("Departman güncellendi");
      setEditDept(null);
      fetchDepts();
    } else {
      toast.error(result.error);
    }
    setSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deleteDept) return;
    setDeleting(true);
    const res = await fetch(`/api/departments/${deleteDept.id}`, { method: "DELETE" });
    const result = await res.json();
    if (res.ok) {
      toast.success("Departman silindi");
      setDeleteDept(null);
      fetchDepts();
    } else {
      toast.error(result.error);
    }
    setDeleting(false);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Departman Yönetimi</h1>
          <p className="text-sm text-gray-500 mt-0.5">{departments.length} departman</p>
        </div>
        <Button icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
          Yeni Departman
        </Button>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Yükleniyor...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((dept) => (
            <div key={dept.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: dept.color + "20" }}>
                    <Building2 size={20} style={{ color: dept.color || "#6366f1" }} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-sm">{dept.name}</h3>
                    {dept.description && <p className="text-xs text-gray-500 mt-0.5">{dept.description}</p>}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setEditDept(dept)} className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors">
                    <Edit size={13} />
                  </button>
                  <button onClick={() => setDeleteDept(dept)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <div className="flex gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1"><Users size={11} />{dept._count.users} kullanıcı</span>
                <span className="flex items-center gap-1"><FolderOpen size={11} />{dept._count.categories} kategori</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Yeni Departman">
        <DeptForm onSubmit={handleCreate} loading={submitting} />
      </Modal>

      <Modal open={!!editDept} onClose={() => setEditDept(null)} title="Departmanı Düzenle">
        {editDept && <DeptForm onSubmit={handleEdit} loading={submitting} initial={editDept} />}
      </Modal>

      <ConfirmDialog
        open={!!deleteDept}
        onClose={() => setDeleteDept(null)}
        onConfirm={handleDelete}
        title="Departmanı Sil"
        message={`"${deleteDept?.name}" departmanını silmek istediğinizden emin misiniz? Bu işlem bağlı tüm kategorileri de siler.`}
        confirmLabel="Sil"
        loading={deleting}
      />
    </div>
  );
}
