import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Role } from "@prisma/client";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Fetch accessible categories for sidebar
  let categories;
  if (user.role === Role.ADMIN || user.role === Role.SUPERADMIN) {
    categories = await prisma.category.findMany({
      where: { parentId: null },
      include: {
        department: { select: { id: true, name: true, color: true } },
        children: {
          include: { _count: { select: { files: true } } },
          orderBy: { name: "asc" },
        },
        _count: { select: { files: true } },
      },
      orderBy: { name: "asc" },
    });
  } else {
    const permissions = await prisma.userPermission.findMany({
      where: { userId: user.id, canRead: true },
      select: { categoryId: true },
    });
    const accessibleIds = permissions.map((p) => p.categoryId);

    categories = await prisma.category.findMany({
      where: { parentId: null, id: { in: accessibleIds } },
      include: {
        department: { select: { id: true, name: true, color: true } },
        children: {
          where: { id: { in: accessibleIds } },
          include: { _count: { select: { files: true } } },
          orderBy: { name: "asc" },
        },
        _count: { select: { files: true } },
      },
      orderBy: { name: "asc" },
    });
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar user={user} categories={categories} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header user={user} />
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}
