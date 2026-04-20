export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { prisma } from "@/lib/db";
import { sessionOptions } from "@/lib/session";
import { createLog, getClientIp } from "@/lib/log";
import { createFullBackup, backupDatabase, backupFiles } from "@/lib/backup";
import { SessionUser } from "@/types";
import { Role, BackupType } from "@prisma/client";
import { z } from "zod";

const schema = z.object({
  type: z.nativeEnum(BackupType).default(BackupType.FULL),
  notes: z.string().max(500).optional(),
});

export async function GET(request: NextRequest) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);

  if (!session.user || session.user.role !== Role.SUPERADMIN)
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const pageSize = parseInt(searchParams.get("pageSize") || "20");

  const [items, total] = await Promise.all([
    prisma.backup.findMany({
      include: { createdBy: { select: { id: true, fullName: true, username: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.backup.count(),
  ]);

  return NextResponse.json({
    success: true,
    data: { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) },
  });
}

export async function POST(request: NextRequest) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);

  if (!session.user || session.user.role !== Role.SUPERADMIN)
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const body = await request.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ success: false, error: parsed.error.errors[0].message }, { status: 400 });

  try {
    let result: { filename: string; path: string; size: number };

    if (parsed.data.type === BackupType.DATABASE) {
      result = await backupDatabase();
    } else if (parsed.data.type === BackupType.FILES) {
      result = await backupFiles();
    } else {
      result = await createFullBackup();
    }

    const backup = await prisma.backup.create({
      data: {
        filename: result.filename,
        type: parsed.data.type,
        size: result.size,
        storagePath: result.path,
        notes: parsed.data.notes,
        createdById: session.user.id,
      },
      include: { createdBy: { select: { id: true, fullName: true, username: true } } },
    });

    await createLog({
      userId: session.user.id,
      action: "BACKUP_CREATE",
      ipAddress: getClientIp(request),
      details: `Yedek oluşturuldu: ${backup.filename} (${parsed.data.type})`,
    });

    return NextResponse.json({ success: true, data: backup }, { status: 201 });
  } catch (error) {
    console.error("Backup failed:", error);
    return NextResponse.json({ success: false, error: "Yedekleme başarısız oldu" }, { status: 500 });
  }
}
