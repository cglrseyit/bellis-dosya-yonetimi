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
  userId: z.string(),
  categoryId: z.string(),
  canRead: z.boolean().default(true),
  canWrite: z.boolean().default(false),
  canDelete: z.boolean().default(false),
});

const bulkSchema = z.object({
  userId: z.string(),
  permissions: z.array(z.object({
    categoryId: z.string(),
    canRead: z.boolean(),
    canWrite: z.boolean(),
    canDelete: z.boolean(),
  })),
});

export async function GET(request: NextRequest) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);

  if (!session.user || session.user.role === Role.USER)
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");
  if (!userId) return NextResponse.json({ success: false, error: "userId gerekli" }, { status: 400 });

  const permissions = await prisma.userPermission.findMany({
    where: { userId },
    include: {
      category: {
        include: { department: { select: { id: true, name: true } } },
      },
    },
  });

  return NextResponse.json({ success: true, data: permissions });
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

  const permission = await prisma.userPermission.upsert({
    where: {
      userId_categoryId: {
        userId: parsed.data.userId,
        categoryId: parsed.data.categoryId,
      },
    },
    update: {
      canRead: parsed.data.canRead,
      canWrite: parsed.data.canWrite,
      canDelete: parsed.data.canDelete,
    },
    create: parsed.data,
    include: {
      category: { include: { department: { select: { id: true, name: true } } } },
    },
  });

  await createLog({
    userId: session.user.id,
    action: "PERMISSION_UPDATE",
    categoryId: parsed.data.categoryId,
    ipAddress: getClientIp(request),
    details: `İzin güncellendi: kullanıcı ${parsed.data.userId} - kategori ${parsed.data.categoryId}`,
  });

  return NextResponse.json({ success: true, data: permission });
}

export async function PUT(request: NextRequest) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);

  if (!session.user || session.user.role === Role.USER)
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = bulkSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ success: false, error: parsed.error.errors[0].message }, { status: 400 });

  // Delete existing permissions for user and re-create
  await prisma.userPermission.deleteMany({ where: { userId: parsed.data.userId } });

  if (parsed.data.permissions.length > 0) {
    await prisma.userPermission.createMany({
      data: parsed.data.permissions.map((p) => ({
        userId: parsed.data.userId,
        ...p,
      })),
    });
  }

  await createLog({
    userId: session.user.id,
    action: "PERMISSION_UPDATE",
    ipAddress: getClientIp(request),
    details: `Toplu izin güncellendi: kullanıcı ${parsed.data.userId}`,
  });

  return NextResponse.json({ success: true, message: "İzinler güncellendi" });
}

export async function DELETE(request: NextRequest) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);

  if (!session.user || session.user.role === Role.USER)
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");
  const categoryId = searchParams.get("categoryId");

  if (!userId || !categoryId)
    return NextResponse.json({ success: false, error: "userId ve categoryId gerekli" }, { status: 400 });

  await prisma.userPermission.deleteMany({ where: { userId, categoryId } });

  return NextResponse.json({ success: true, message: "İzin kaldırıldı" });
}
