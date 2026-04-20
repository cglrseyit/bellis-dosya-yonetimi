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
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  icon: z.string().max(50).optional(),
});

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const category = await prisma.category.findUnique({
    where: { id: params.id },
    include: {
      department: true,
      parent: { select: { id: true, name: true } },
      children: { include: { _count: { select: { files: true } } } },
      _count: { select: { files: true } },
    },
  });

  if (!category) return NextResponse.json({ success: false, error: "Kategori bulunamadı" }, { status: 404 });

  return NextResponse.json({ success: true, data: category });
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user || session.user.role === Role.USER)
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ success: false, error: parsed.error.errors[0].message }, { status: 400 });

  const category = await prisma.category.update({
    where: { id: params.id },
    data: parsed.data,
    include: { department: { select: { id: true, name: true, color: true } } },
  });

  await createLog({
    userId: session.user.id,
    action: "CATEGORY_UPDATE",
    categoryId: category.id,
    ipAddress: getClientIp(request),
    details: `Kategori güncellendi: ${category.name}`,
  });

  return NextResponse.json({ success: true, data: category });
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user || session.user.role === Role.USER)
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const category = await prisma.category.findUnique({ where: { id: params.id }, include: { files: true } });
  if (!category) return NextResponse.json({ success: false, error: "Kategori bulunamadı" }, { status: 404 });

  // Delete physical files
  const { deleteFile } = await import("@/lib/storage");
  for (const file of category.files) {
    await deleteFile(file.storedName);
  }

  await prisma.category.delete({ where: { id: params.id } });

  await createLog({
    userId: session.user.id,
    action: "CATEGORY_DELETE",
    ipAddress: getClientIp(request),
    details: `Kategori silindi: ${category.name}`,
  });

  return NextResponse.json({ success: true, message: "Kategori silindi" });
}
