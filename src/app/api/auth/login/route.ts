export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { prisma } from "@/lib/db";
import { sessionOptions } from "@/lib/session";
import { createLog, getClientIp } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { SessionUser } from "@/types";
import argon2 from "argon2";
import { z } from "zod";

const loginSchema = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(1).max(200),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  // Rate limiting: 5 attempts per minute per IP
  const limit = rateLimit(`login:${ip}`, 5, 60_000);
  if (!limit.success) {
    return NextResponse.json(
      { success: false, error: "Çok fazla giriş denemesi. Lütfen bekleyin." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Geçersiz istek" },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Kullanıcı adı ve şifre gereklidir" },
      { status: 400 }
    );
  }

  const { username, password } = parsed.data;

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ username }, { email: username }],
      isActive: true,
    },
    include: { department: true },
  });

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Kullanıcı adı veya şifre hatalı" },
      { status: 401 }
    );
  }

  const isValid = await argon2.verify(user.password, password);
  if (!isValid) {
    return NextResponse.json(
      { success: false, error: "Kullanıcı adı veya şifre hatalı" },
      { status: 401 }
    );
  }

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const sessionUser: SessionUser = {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    departmentId: user.departmentId,
  };

  const response = NextResponse.json({
    success: true,
    data: sessionUser,
  });

  const session = await getIronSession<{ user?: SessionUser }>(
    request,
    response,
    sessionOptions
  );
  session.user = sessionUser;
  await session.save();

  // Log login
  await createLog({
    userId: user.id,
    action: "LOGIN",
    ipAddress: ip,
    userAgent: request.headers.get("user-agent") || undefined,
    details: `Kullanıcı giriş yaptı: ${user.username}`,
  });

  return response;
}
