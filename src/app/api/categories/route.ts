export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { prisma } from "@/lib/db";
import { sessionOptions } from "@/lib/session";
import { createLog, getClientIp } from "@/lib/log";
import { SessionUser } from "@/types";
import { Role } from "@prisma/client";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  icon: z.string().max(50).optional(),
  departmentId: z.string(),
  parentId: z.string().optional().nullable(),
});

export async function GET(request: NextRequest) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const departmentId = searchParams.get("departmentId");

  const where: Record<string, unknown> = { parentId: null };
  if (departmentId) where.departmentId = departmentId;

  let categories;
  if (session.user.role === Role.ADMIN || session.user.role === Role.SUPERADMIN) {
    categories = await prisma.category.findMany({
      where,
      include: {
        department: { select: { id: true, name: true, color: true } },
        children: { include: { _count: { select: { files: true } }, children: { include: { _count: { select: { files: true } } } } } },
        _count: { select: { files: true } },
      },
      orderBy: { name: "asc" },
    });
  } else {
    const permissions = await prisma.userPermission.findMany({
      where: { userId: session.user.id, canRead: true },
      select: { categoryId: true },
    });
    const accessibleIds = permissions.map((p) => p.categoryId);

    categories = await prisma.category.findMany({
      where: { ...where, id: { in: accessibleIds } },
      include: {
        department: { select: { id: true, name: true, color: true } },
        children: { where: { id: { in: accessibleIds } }, include: { _count: { select: { files: true } } } },
        _count: { select: { files: true } },
      },
      orderBy: { name: "asc" },
    });
  }

  return NextResponse.json({ success: true, data: categories });
}

export async function POST(request: NextRequest) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user || session.user.role === Role.USER)
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ success: false, error: parsed.error.errors[0].message }, { status: 400 });

  const category = await prisma.category.create({
    data: parsed.data,
    include: { department: { select: { id: true, name: true, color: true } } },
  });

  await createLog({
    userId: session.user.id,
    action: "CATEGORY_CREATE",
    categoryId: category.id,
    ipAddress: getClientIp(request),
    details: `Kategori oluşturuldu: ${category.name}`,
  });

  return NextResponse.json({ success: true, data: category }, { status: 201 });
}
