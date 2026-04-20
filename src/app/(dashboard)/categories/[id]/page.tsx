export const dynamic = "force-dynamic";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canAccessCategory } from "@/lib/permissions";
import { Suspense } from "react";
import CategoryPageClient from "./CategoryPageClient";

interface Props {
  params: { id: string };
}

export default async function CategoryPage({ params }: Props) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const category = await prisma.category.findUnique({
    where: { id: params.id },
    include: {
      department: true,
      parent: { select: { id: true, name: true, parentId: true } },
      children: {
        include: { _count: { select: { files: true } } },
        orderBy: { name: "asc" },
      },
    },
  });

  if (!category) notFound();

  const access = await canAccessCategory(user, params.id);
  if (!access.canRead) redirect("/");

  const files = await prisma.file.findMany({
    where: { categoryId: params.id },
    include: { uploadedBy: { select: { id: true, fullName: true, username: true } } },
    orderBy: { createdAt: "desc" },
  });

  // Build breadcrumb
  const breadcrumb = [{ id: category.id, name: category.name }];
  if (category.parent) {
    breadcrumb.unshift({ id: category.parent.id, name: category.parent.name });
  }

  return (
    <Suspense fallback={<div className="p-6 text-gray-400">Yükleniyor...</div>}>
      <CategoryPageClient
        category={category}
        files={files as Parameters<typeof CategoryPageClient>[0]["files"]}
        access={access}
        breadcrumb={breadcrumb}
        user={user}
      />
    </Suspense>
  );
}
