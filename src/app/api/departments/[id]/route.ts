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
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const dept = await prisma.department.findUnique({
    where: { id: params.id },
    include: { users: { select: { id: true, fullName: true, username: true, role: true } }, categories: true },
  });
  if (!dept) return NextResponse.json({ success: false, error: "Departman bulunamadı" }, { status: 404 });

  return NextResponse.json({ success: true, data: dept });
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

  const dept = await prisma.department.update({ where: { id: params.id }, data: parsed.data });

  await createLog({
    userId: session.user.id,
    action: "DEPARTMENT_UPDATE",
    ipAddress: getClientIp(request),
    details: `Departman güncellendi: ${dept.name}`,
  });

  return NextResponse.json({ success: true, data: dept });
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user || session.user.role === Role.USER)
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const dept = await prisma.department.findUnique({ where: { id: params.id } });
  if (!dept) return NextResponse.json({ success: false, error: "Departman bulunamadı" }, { status: 404 });

  await prisma.department.delete({ where: { id: params.id } });

  await createLog({
    userId: session.user.id,
    action: "DEPARTMENT_DELETE",
    ipAddress: getClientIp(request),
    details: `Departman silindi: ${dept.name}`,
  });

  return NextResponse.json({ success: true, message: "Departman silindi" });
}
