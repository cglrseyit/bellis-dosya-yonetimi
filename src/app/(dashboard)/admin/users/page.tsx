"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Search, Edit, Trash2, Shield, User, UserCheck } from "lucide-react";
import toast from "react-hot-toast";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { formatDate } from "@/lib/utils";

interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: "SUPERADMIN" | "ADMIN" | "USER";
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  department: { id: string; name: string; color: string | null } | null;
}

interface Department {
  id: string;
  name: string;
}

const roleConfig = {
  SUPERADMIN: { label: "Süper Admin", variant: "purple" as const, icon: Shield },
  ADMIN: { label: "Admin", variant: "info" as const, icon: UserCheck },
  USER: { label: "Kullanıcı", variant: "default" as const, icon: User },
};

function UserForm({
  onSubmit,
  loading,
  departments,
  initial,
}: {
  onSubmit: (data: Record<string, unknown>) => void;
  loading: boolean;
  departments: Department[];
  initial?: Partial<User>;
}) {
  const [form, setForm] = useState({
    username: initial?.username || "",
    email: initial?.email || "",
    fullName: initial?.fullName || "",
    password: "",
    role: initial?.role || "USER",
    departmentId: initial?.department?.id || "",
    isActive: initial?.isActive ?? true,
  });

  const set = (key: string, val: unknown) => setForm((p) => ({ ...p, [key]: val }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data: Record<string, unknown> = { ...form };
        if (!data.password) delete data.password;
        if (!data.departmentId) data.departmentId = null;
        onSubmit(data);
      }}
      className="space-y-4"
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Ad Soyad *</label>
          <input
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            value={form.fullName}
            onChange={(e) => set("fullName", e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Kullanıcı Adı *</label>
          <input
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            value={form.username}
            onChange={(e) => set("username", e.target.value)}
            required
            disabled={!!initial}
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">E-posta *</label>
        <input
          type="email"
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          required
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          Şifre {initial ? "(boş bırakılırsa değişmez)" : "*"}
        </label>
        <input
          type="password"
          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
          value={form.password}
          onChange={(e) => set("password", e.target.value)}
          required={!initial}
          minLength={8}
          placeholder={initial ? "••••••••" : "En az 8 karakter"}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Rol *</label>
          <select
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            value={form.role}
            onChange={(e) => set("role", e.target.value)}
          >
            <option value="USER">Kullanıcı</option>
            <option value="ADMIN">Admin</option>
            <option value="SUPERADMIN">Süper Admin</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Departman</label>
          <select
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            value={form.departmentId}
            onChange={(e) => set("departmentId", e.target.value)}
          >
            <option value="">Departman seçin</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {initial && (
        <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => set("isActive", e.target.checked)}
            className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
          />
          Aktif hesap
        </label>
      )}
      <div className="flex gap-2 pt-2">
        <Button type="submit" loading={loading} className="flex-1">
          {initial ? "Güncelle" : "Oluştur"}
        </Button>
      </div>
    </form>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/users?search=${encodeURIComponent(search)}&pageSize=100`);
    const data = await res.json();
    if (data.success) setUsers(data.data.items);
    setLoading(false);
  }, [search]);

  useEffect(() => {
    fetch("/api/departments").then((r) => r.json()).then((d) => {
      if (d.success) setDepartments(d.data);
    });
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchUsers, 300);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleCreate = async (data: Record<string, unknown>) => {
    setSubmitting(true);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (res.ok) {
      toast.success("Kullanıcı oluşturuldu");
      setCreateOpen(false);
      fetchUsers();
    } else {
      toast.error(result.error);
    }
    setSubmitting(false);
  };

  const handleEdit = async (data: Record<string, unknown>) => {
    if (!editUser) return;
    setSubmitting(true);
    const res = await fetch(`/api/users/${editUser.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (res.ok) {
      toast.success("Kullanıcı güncellendi");
      setEditUser(null);
      fetchUsers();
    } else {
      toast.error(result.error);
    }
    setSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deleteUser) return;
    setDeleting(true);
    const res = await fetch(`/api/users/${deleteUser.id}`, { method: "DELETE" });
    const result = await res.json();
    if (res.ok) {
      toast.success("Kullanıcı silindi");
      setDeleteUser(null);
      fetchUsers();
    } else {
      toast.error(result.error);
    }
    setDeleting(false);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Kullanıcı Yönetimi</h1>
          <p className="text-sm text-gray-500 mt-0.5">{users.length} kullanıcı</p>
        </div>
        <Button icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
          Yeni Kullanıcı
        </Button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="İsim, kullanıcı adı veya e-posta ara..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Kullanıcı</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Rol</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Departman</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Durum</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Son Giriş</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">Yükleniyor...</td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">Kullanıcı bulunamadı</td>
              </tr>
            ) : (
              users.map((user) => {
                const roleInfo = roleConfig[user.role];
                return (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 bg-brand-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-brand-600 text-xs font-semibold">{user.fullName.charAt(0)}</span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{user.fullName}</p>
                          <p className="text-xs text-gray-400">{user.username} · {user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={roleInfo.variant}>{roleInfo.label}</Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {user.department ? (
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: user.department.color || "#6366f1" }} />
                          {user.department.name}
                        </span>
                      ) : <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={user.isActive ? "success" : "danger"}>
                        {user.isActive ? "Aktif" : "Pasif"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">
                      {user.lastLoginAt ? formatDate(user.lastLoginAt) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setEditUser(user)}
                          className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteUser(user)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={14} />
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

      {/* Modals */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Yeni Kullanıcı" size="lg">
        <UserForm onSubmit={handleCreate} loading={submitting} departments={departments} />
      </Modal>

      <Modal open={!!editUser} onClose={() => setEditUser(null)} title="Kullanıcıyı Düzenle" size="lg">
        {editUser && (
          <UserForm onSubmit={handleEdit} loading={submitting} departments={departments} initial={editUser} />
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteUser}
        onClose={() => setDeleteUser(null)}
        onConfirm={handleDelete}
        title="Kullanıcıyı Sil"
        message={`"${deleteUser?.fullName}" kullanıcısını silmek istediğinizden emin misiniz?`}
        confirmLabel="Sil"
        loading={deleting}
      />
    </div>
  );
}
