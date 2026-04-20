import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { formatDate, formatFileSize } from "@/lib/utils";
import { Users, FolderOpen, FileText, HardDrive, TrendingUp, Clock } from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isAdmin = user.role === "ADMIN" || user.role === "SUPERADMIN";

  // Stats
  const [userCount, categoryCount, fileCount, recentLogs] = await Promise.all([
    isAdmin ? prisma.user.count({ where: { isActive: true } }) : null,
    prisma.category.count(),
    prisma.file.count(),
    prisma.log.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { fullName: true, username: true } },
        file: { select: { originalName: true } },
      },
    }),
  ]);

  // Total file size
  const fileSizeAgg = await prisma.file.aggregate({ _sum: { size: true } });
  const totalSize = fileSizeAgg._sum.size || 0;

  const actionLabels: Record<string, string> = {
    LOGIN: "Giriş yaptı",
    LOGOUT: "Çıkış yaptı",
    FILE_UPLOAD: "Dosya yükledi",
    FILE_DELETE: "Dosya sildi",
    FILE_DOWNLOAD: "Dosya indirdi",
    CATEGORY_CREATE: "Kategori oluşturdu",
    USER_CREATE: "Kullanıcı oluşturdu",
    BACKUP_CREATE: "Yedek oluşturdu",
  };

  const stats = [
    { label: "Aktif Kullanıcı", value: userCount ?? "-", icon: Users, color: "blue", href: "/admin/users" },
    { label: "Kategori", value: categoryCount, icon: FolderOpen, color: "green", href: "/" },
    { label: "Dosya", value: fileCount, icon: FileText, color: "orange", href: "/" },
    { label: "Toplam Boyut", value: formatFileSize(totalSize), icon: HardDrive, color: "purple", href: "/" },
  ];

  const colorMap: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Hoş geldiniz, {user.fullName}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-xl p-5 border border-gray-200 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-gray-600">{stat.label}</p>
              <div className={`p-2 rounded-lg ${colorMap[stat.color]}`}>
                <stat.icon size={18} />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-gray-400" />
            <h2 className="text-sm font-semibold text-gray-900">Son Aktiviteler</h2>
          </div>
          {isAdmin && (
            <Link href="/admin/logs" className="text-xs text-brand-600 hover:underline">
              Tümünü gör
            </Link>
          )}
        </div>
        <div className="divide-y divide-gray-50">
          {recentLogs.length === 0 && (
            <p className="px-5 py-8 text-sm text-center text-gray-400">Henüz aktivite yok</p>
          )}
          {recentLogs.map((log) => (
            <div key={log.id} className="px-5 py-3 flex items-center gap-3">
              <div className="w-8 h-8 bg-brand-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-brand-600 text-xs font-medium">
                  {log.user.fullName.charAt(0)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-900">
                  <span className="font-medium">{log.user.fullName}</span>{" "}
                  <span className="text-gray-500">{actionLabels[log.action] || log.action}</span>
                  {log.file && (
                    <span className="text-gray-700"> — {log.file.originalName}</span>
                  )}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{formatDate(log.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
