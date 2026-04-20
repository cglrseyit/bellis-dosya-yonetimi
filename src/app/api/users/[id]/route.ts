export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { prisma } from "@/lib/db";
import { sessionOptions } from "@/lib/session";
import { createLog, getClientIp } from "@/lib/log";
import { SessionUser } from "@/types";
import { Role } from "@prisma/client";
import argon2 from "argon2";
import { z } from "zod";

const updateUserSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  role: z.nativeEnum(Role).optional(),
  departmentId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(100).optional(),
});

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const response = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, response, sessionOptions);

  if (!session.user || (session.user.role !== Role.ADMIN && session.user.role !== Role.SUPERADMIN)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  const user = await prisma.user.findUnique({
    where: { id: params.id },
    include: {
      department: true,
      permissions: { include: { category: { include: { department: true } } } },
    },
  });

  if (!user) {
    return NextResponse.json({ success: false, error: "Kullanıcı bulunamadı" }, { status: 404 });
  }

  const { password: _, ...safeUser } = user;
  return NextResponse.json({ success: true, data: safeUser });
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const response = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, response, sessionOptions);

  if (!session.user || (session.user.role !== Role.ADMIN && session.user.role !== Role.SUPERADMIN)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Geçersiz istek" }, { status: 400 });
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.errors[0].message }, { status: 400 });
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.password) {
    updateData.password = await argon2.hash(parsed.data.password);
  }
  delete updateData.password;
  if (parsed.data.password) {
    updateData.password = await argon2.hash(parsed.data.password);
  }

  const user = await prisma.user.update({
    where: { id: params.id },
    data: updateData,
    include: { department: { select: { id: true, name: true, color: true } } },
  });

  await createLog({
    userId: session.user.id,
    action: "USER_UPDATE",
    ipAddress: getClientIp(request),
    details: `Kullanıcı güncellendi: ${user.username}`,
  });

  const { password: _, ...safeUser } = user;
  return NextResponse.json({ success: true, data: safeUser });
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const response = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, response, sessionOptions);

  if (!session.user || (session.user.role !== Role.ADMIN && session.user.role !== Role.SUPERADMIN)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  if (params.id === session.user.id) {
    return NextResponse.json({ success: false, error: "Kendinizi silemezsiniz" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: params.id } });
  if (!user) {
    return NextResponse.json({ success: false, error: "Kullanıcı bulunamadı" }, { status: 404 });
  }

  if (user.role === Role.SUPERADMIN && session.user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  await prisma.user.delete({ where: { id: params.id } });

  await createLog({
    userId: session.user.id,
    action: "USER_DELETE",
    ipAddress: getClientIp(request),
    details: `Kullanıcı silindi: ${user.username}`,
  });

  return NextResponse.json({ success: true, message: "Kullanıcı silindi" });
}
