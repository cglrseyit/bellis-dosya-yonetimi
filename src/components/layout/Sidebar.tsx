"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FolderOpen,
  Users,
  Building2,
  ScrollText,
  HardDrive,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  Shield,
  Settings,
} from "lucide-react";
import { SessionUser } from "@/types";
import { cn } from "@/lib/utils";

interface SidebarProps {
  user: SessionUser;
  categories?: Array<{
    id: string;
    name: string;
    department: { name: string; color: string | null };
    children?: Array<{ id: string; name: string }>;
    _count?: { files: number };
  }>;
}

export default function Sidebar({ user, categories = [] }: SidebarProps) {
  const pathname = usePathname();
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set());

  const isAdmin = user.role === "ADMIN" || user.role === "SUPERADMIN";
  const isSuperAdmin = user.role === "SUPERADMIN";

  const toggleCategory = (id: string) => {
    setExpandedCats((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const navItem = (href: string, icon: React.ReactNode, label: string) => {
    const active = pathname === href || pathname.startsWith(href + "/");
    return (
      <Link
        href={href}
        className={cn(
          "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
          active
            ? "bg-brand-600 text-white"
            : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        )}
      >
        {icon}
        {label}
      </Link>
    );
  };

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-full overflow-hidden flex-shrink-0">
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {/* Dashboard */}
        {navItem("/", <LayoutDashboard size={16} />, "Dashboard")}

        {/* Categories */}
        <div className="pt-3">
          <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
            Kategoriler
          </p>
          {categories.length === 0 && (
            <p className="px-3 py-2 text-xs text-gray-400">Kategori bulunamadı</p>
          )}
          {categories.map((cat) => {
            const isExpanded = expandedCats.has(cat.id);
            const catActive = pathname === `/categories/${cat.id}`;
            const hasChildren = cat.children && cat.children.length > 0;

            return (
              <div key={cat.id}>
                <div className="flex items-center">
                  <Link
                    href={`/categories/${cat.id}`}
                    className={cn(
                      "flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors truncate",
                      catActive
                        ? "bg-brand-600 text-white"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    )}
                  >
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: cat.department.color || "#6366f1" }}
                    />
                    <span className="truncate">{cat.name}</span>
                    {cat._count && cat._count.files > 0 && (
                      <span className={cn(
                        "ml-auto text-xs px-1.5 py-0.5 rounded-full flex-shrink-0",
                        catActive ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"
                      )}>
                        {cat._count.files}
                      </span>
                    )}
                  </Link>
                  {hasChildren && (
                    <button
                      onClick={() => toggleCategory(cat.id)}
                      className="p-1 text-gray-400 hover:text-gray-600"
                    >
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                  )}
                </div>
                {isExpanded && hasChildren && (
                  <div className="ml-4 mt-0.5 space-y-0.5 border-l border-gray-100 pl-2">
                    {cat.children!.map((child) => (
                      <Link
                        key={child.id}
                        href={`/categories/${child.id}`}
                        className={cn(
                          "flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors",
                          pathname === `/categories/${child.id}`
                            ? "bg-brand-50 text-brand-600 font-medium"
                            : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
                        )}
                      >
                        <FolderOpen size={12} />
                        <span className="truncate">{child.name}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Admin Section */}
        {isAdmin && (
          <div className="pt-3">
            <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-1">
              <Shield size={10} /> Yönetim
            </p>
            {navItem("/admin/users", <Users size={16} />, "Kullanıcılar")}
            {navItem("/admin/departments", <Building2 size={16} />, "Departmanlar")}
            {navItem("/admin/categories", <FolderOpen size={16} />, "Kategoriler")}
            {navItem("/admin/logs", <ScrollText size={16} />, "Loglar")}
            {isSuperAdmin && navItem("/admin/backups", <HardDrive size={16} />, "Yedekler")}
          </div>
        )}
      </div>

      {/* Bottom info */}
      <div className="p-3 border-t border-gray-100">
        <div className="flex items-center gap-2 px-2">
          <div className="w-6 h-6 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0">
            <span className="text-brand-600 text-xs font-medium">
              {user.fullName.charAt(0)}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-gray-700 truncate">{user.fullName}</p>
            <p className="text-xs text-gray-400 truncate">{user.username}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
