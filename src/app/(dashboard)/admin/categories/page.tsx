"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Edit, Trash2, FolderOpen, ChevronRight, FolderPlus } from "lucide-react";
import toast from "react-hot-toast";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

interface Department {
  id: string;
  name: string;
  color: string | null;
}

interface Category {
  id: string;
  name: string;
  description: string | null;
  departmentId: string;
  parentId: string | null;
  department: { id: string; name: string; color: string | null };
  children: Category[];
  _count: { files: number };
}

function CategoryForm({
  departments,
  categories,
  onSubmit,
  loading,
  initial,
  defaultDeptId,
  defaultParentId,
}: {
  departments: Department[];
  categories: Category[];
  onSubmit: (data: Record<string, unknown>) => void;
  loading: boolean;
  initial?: Partial<Category>;
  defaultDeptId?: string;
  defaultParentId?: string;
}) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    description: initial?.description || "",
    departmentId: initial?.departmentId || defaultDeptId || "",
    parentId: initial?.parentId || defaultParentId || "",
  });

  const set = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const rootCats = categories.filter(
    (c) => !c.parentId && c.departmentId === form.departmentId && c.id !== initial?.id
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          name: form.name,
          description: form.description || undefined,
          departmentId: form.departmentId,
          parentId: form.parentId || null,
        });
      }}
      className="space-y-4"
    >
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Kategori Adı *</label>
        <input
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          required
          placeholder="Ör: Prosedürler"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Açıklama</label>
        <textarea
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          rows={2}
          placeholder="Kategori açıklaması..."
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Departman *</label>
        <select
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
          value={form.departmentId}
          onChange={(e) => { set("departmentId", e.target.value); set("parentId", ""); }}
          required
          disabled={!!initial}
        >
          <option value="">Departman seçin</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>
      {form.departmentId && !initial && (
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Üst Kategori (boş = ana kategori)</label>
          <select
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            value={form.parentId}
            onChange={(e) => set("parentId", e.target.value)}
          >
            <option value="">Ana kategori (kök)</option>
            {rootCats.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      )}
      <Button type="submit" loading={loading} className="w-full">
        {initial ? "Güncelle" : "Oluştur"}
      </Button>
    </form>
  );
}

export default function CategoriesAdminPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDept, setSelectedDept] = useState<string>("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createParentId, setCreateParentId] = useState<string>("");
  const [editCat, setEditCat] = useState<Category | null>(null);
  const [deleteCat, setDeleteCat] = useState<Category | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [deptRes, catRes] = await Promise.all([
      fetch("/api/departments"),
      fetch("/api/categories"),
    ]);
    const [deptData, catData] = await Promise.all([deptRes.json(), catRes.json()]);
    if (deptData.success) {
      setDepartments(deptData.data);
      if (!selectedDept && deptData.data.length > 0) setSelectedDept(deptData.data[0].id);
    }
    if (catData.success) setCategories(catData.data);
    setLoading(false);
  }, [selectedDept]);

  useEffect(() => { fetchData(); }, []);

  const handleCreate = async (data: Record<string, unknown>) => {
    setSubmitting(true);
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (res.ok) {
      toast.success("Kategori oluşturuldu");
      setCreateOpen(false);
      setCreateParentId("");
      fetchData();
    } else {
      toast.error(result.error);
    }
    setSubmitting(false);
  };

  const handleEdit = async (data: Record<string, unknown>) => {
    if (!editCat) return;
    setSubmitting(true);
    const res = await fetch(`/api/categories/${editCat.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (res.ok) {
      toast.success("Kategori güncellendi");
      setEditCat(null);
      fetchData();
    } else {
      toast.error(result.error);
    }
    setSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deleteCat) return;
    setDeleting(true);
    const res = await fetch(`/api/categories/${deleteCat.id}`, { method: "DELETE" });
    const result = await res.json();
    if (res.ok) {
      toast.success("Kategori silindi");
      setDeleteCat(null);
      fetchData();
    } else {
      toast.error(result.error);
    }
    setDeleting(false);
  };

  const deptCats = categories.filter((c) => c.departmentId === selectedDept);
  const allFlat = categories.filter((c) => c.departmentId === selectedDept);

  const renderCategory = (cat: Category, depth = 0) => (
    <div key={cat.id}>
      <div
        className={`flex items-center gap-2 px-3 py-2.5 hover:bg-gray-50 rounded-lg group transition-colors ${depth > 0 ? "ml-6 border-l-2 border-gray-100 pl-4" : ""}`}
      >
        <FolderOpen size={16} className="text-brand-400 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{cat.name}</p>
          {cat.description && (
            <p className="text-xs text-gray-400 truncate">{cat.description}</p>
          )}
        </div>
        <span className="text-xs text-gray-400">{cat._count.files} dosya</span>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => { setCreateParentId(cat.id); setCreateOpen(true); }}
            className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
            title="Alt kategori ekle"
          >
            <FolderPlus size={13} />
          </button>
          <button
            onClick={() => setEditCat(cat)}
            className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
            title="Düzenle"
          >
            <Edit size={13} />
          </button>
          <button
            onClick={() => setDeleteCat(cat)}
            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title="Sil"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      {cat.children && cat.children.map((child) => renderCategory(child, depth + 1))}
    </div>
  );

  const currentDept = departments.find((d) => d.id === selectedDept);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Kategori Yönetimi</h1>
          <p className="text-sm text-gray-500 mt-0.5">Departman bazlı klasör yapısı oluşturun</p>
        </div>
        <Button icon={<Plus size={14} />} onClick={() => { setCreateParentId(""); setCreateOpen(true); }}>
          Yeni Kategori
        </Button>
      </div>

      <div className="flex gap-4">
        {/* Department list */}
        <div className="w-56 flex-shrink-0">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-1">Departmanlar</p>
          <div className="space-y-1">
            {departments.map((dept) => (
              <button
                key={dept.id}
                onClick={() => setSelectedDept(dept.id)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors text-left ${
                  selectedDept === dept.id
                    ? "bg-brand-600 text-white"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: dept.color || "#6366f1" }}
                />
                <span className="truncate">{dept.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Categories */}
        <div className="flex-1 bg-white rounded-xl border border-gray-200 p-4">
          {loading ? (
            <p className="text-center text-gray-400 py-8">Yükleniyor...</p>
          ) : deptCats.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <FolderOpen size={36} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">Bu departmanda kategori yok</p>
              <button
                onClick={() => { setCreateParentId(""); setCreateOpen(true); }}
                className="mt-2 text-xs text-brand-600 hover:underline"
              >
                İlk kategoriyi oluştur
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              {deptCats.map((cat) => renderCategory(cat))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={createOpen}
        onClose={() => { setCreateOpen(false); setCreateParentId(""); }}
        title="Yeni Kategori"
        size="md"
      >
        <CategoryForm
          departments={departments}
          categories={allFlat}
          onSubmit={handleCreate}
          loading={submitting}
          defaultDeptId={selectedDept}
          defaultParentId={createParentId}
        />
      </Modal>

      <Modal open={!!editCat} onClose={() => setEditCat(null)} title="Kategoriyi Düzenle" size="md">
        {editCat && (
          <CategoryForm
            departments={departments}
            categories={allFlat}
            onSubmit={handleEdit}
            loading={submitting}
            initial={editCat}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteCat}
        onClose={() => setDeleteCat(null)}
        onConfirm={handleDelete}
        title="Kategoriyi Sil"
        message={`"${deleteCat?.name}" kategorisini ve içindeki tüm dosyaları silmek istediğinizden emin misiniz?`}
        confirmLabel="Sil"
        loading={deleting}
      />
    </div>
  );
}
