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
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

export async function GET(request: NextRequest) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const departments = await prisma.department.findMany({
    include: { _count: { select: { users: true, categories: true } } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ success: true, data: departments });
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

  const existing = await prisma.department.findUnique({ where: { name: parsed.data.name } });
  if (existing)
    return NextResponse.json({ success: false, error: "Bu departman adı zaten mevcut" }, { status: 409 });

  const dept = await prisma.department.create({ data: parsed.data });

  await createLog({
    userId: session.user.id,
    action: "DEPARTMENT_CREATE",
    ipAddress: getClientIp(request),
    details: `Departman oluşturuldu: ${dept.name}`,
  });

  return NextResponse.json({ success: true, data: dept }, { status: 201 });
}
