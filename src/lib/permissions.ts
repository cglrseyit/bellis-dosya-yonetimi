import { prisma } from "./db";
import { Role } from "@prisma/client";
import { SessionUser } from "@/types";

export async function canAccessCategory(
  user: SessionUser,
  categoryId: string
): Promise<{ canRead: boolean; canWrite: boolean; canDelete: boolean }> {
  // Admins and superadmins have full access
  if (user.role === Role.ADMIN || user.role === Role.SUPERADMIN) {
    return { canRead: true, canWrite: true, canDelete: true };
  }

  // Check user permissions
  const permission = await prisma.userPermission.findUnique({
    where: {
      userId_categoryId: {
        userId: user.id,
        categoryId,
      },
    },
  });

  if (!permission) {
    return { canRead: false, canWrite: false, canDelete: false };
  }

  return {
    canRead: permission.canRead,
    canWrite: permission.canWrite,
    canDelete: permission.canDelete,
  };
}

export async function getUserAccessibleCategories(userId: string): Promise<string[]> {
  const permissions = await prisma.userPermission.findMany({
    where: { userId, canRead: true },
    select: { categoryId: true },
  });
  return permissions.map((p) => p.categoryId);
}

export async function getAccessibleCategoriesForUser(user: SessionUser) {
  if (user.role === Role.ADMIN || user.role === Role.SUPERADMIN) {
    return prisma.category.findMany({
      include: {
        department: true,
        children: true,
        _count: { select: { files: true } },
      },
    });
  }

  const accessibleIds = await getUserAccessibleCategories(user.id);

  return prisma.category.findMany({
    where: { id: { in: accessibleIds } },
    include: {
      department: true,
      children: true,
      _count: { select: { files: true } },
    },
  });
}
