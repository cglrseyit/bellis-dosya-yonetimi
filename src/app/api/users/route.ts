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

const createUserSchema = z.object({
  username: z.string().min(3).max(50).regex(/^[a-zA-Z0-9._-]+$/),
  email: z.string().email(),
  fullName: z.string().min(2).max(100),
  password: z.string().min(8).max(100),
  role: z.nativeEnum(Role),
  departmentId: z.string().optional().nullable(),
});

export async function GET(request: NextRequest) {
  const response = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, response, sessionOptions);

  if (!session.user || (session.user.role !== Role.ADMIN && session.user.role !== Role.SUPERADMIN)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const pageSize = parseInt(searchParams.get("pageSize") || "20");
  const search = searchParams.get("search") || "";

  const where = search
    ? {
        OR: [
          { username: { contains: search, mode: "insensitive" as const } },
          { fullName: { contains: search, mode: "insensitive" as const } },
          { email: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      include: { department: { select: { id: true, name: true, color: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count({ where }),
  ]);

  const safeItems = items.map(({ password: _, ...user }) => user);

  return NextResponse.json({
    success: true,
    data: {
      items: safeItems,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  });
}

export async function POST(request: NextRequest) {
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

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  // Admins cannot create superadmins
  if (parsed.data.role === Role.SUPERADMIN && session.user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ username: parsed.data.username }, { email: parsed.data.email }],
    },
  });

  if (existing) {
    return NextResponse.json(
      { success: false, error: "Bu kullanıcı adı veya e-posta zaten kullanımda" },
      { status: 409 }
    );
  }

  const hashedPassword = await argon2.hash(parsed.data.password);

  const user = await prisma.user.create({
    data: {
      username: parsed.data.username,
      email: parsed.data.email,
      fullName: parsed.data.fullName,
      password: hashedPassword,
      role: parsed.data.role,
      departmentId: parsed.data.departmentId || null,
    },
    include: { department: { select: { id: true, name: true, color: true } } },
  });

  await createLog({
    userId: session.user.id,
    action: "USER_CREATE",
    ipAddress: getClientIp(request),
    details: `Yeni kullanıcı oluşturuldu: ${user.username}`,
  });

  const { password: _, ...safeUser } = user;
  return NextResponse.json({ success: true, data: safeUser }, { status: 201 });
}
