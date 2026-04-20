export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { prisma } from "@/lib/db";
import { sessionOptions } from "@/lib/session";
import { createLog, getClientIp } from "@/lib/log";
import { deleteBackupFile, getBackupBuffer } from "@/lib/backup";
import { SessionUser } from "@/types";
import { Role } from "@prisma/client";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);

  if (!session.user || session.user.role !== Role.SUPERADMIN)
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const backup = await prisma.backup.findUnique({ where: { id: params.id } });
  if (!backup) return NextResponse.json({ success: false, error: "Yedek bulunamadı" }, { status: 404 });

  const { searchParams } = new URL(request.url);
  const download = searchParams.get("download") === "true";

  if (download) {
    try {
      const buffer = await getBackupBuffer(backup.storagePath);

      await createLog({
        userId: session.user.id,
        action: "BACKUP_CREATE",
        ipAddress: getClientIp(request),
        details: `Yedek indirildi: ${backup.filename}`,
      });

      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="${backup.filename}"`,
        },
      });
    } catch {
      return NextResponse.json({ success: false, error: "Yedek dosyası okunamadı" }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true, data: backup });
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);

  if (!session.user || session.user.role !== Role.SUPERADMIN)
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });

  const backup = await prisma.backup.findUnique({ where: { id: params.id } });
  if (!backup) return NextResponse.json({ success: false, error: "Yedek bulunamadı" }, { status: 404 });

  await deleteBackupFile(backup.storagePath);
  await prisma.backup.delete({ where: { id: params.id } });

  await createLog({
    userId: session.user.id,
    action: "BACKUP_DELETE",
    ipAddress: getClientIp(request),
    details: `Yedek silindi: ${backup.filename}`,
  });

  return NextResponse.json({ success: true, message: "Yedek silindi" });
}
