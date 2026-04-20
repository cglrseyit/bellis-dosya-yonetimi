export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { prisma } from "@/lib/db";
import { sessionOptions } from "@/lib/session";
import { createLog, getClientIp } from "@/lib/log";
import { canAccessCategory } from "@/lib/permissions";
import { deleteFile, getFileBuffer } from "@/lib/storage";
import { SessionUser } from "@/types";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const file = await prisma.file.findUnique({
    where: { id: params.id },
    include: { uploadedBy: { select: { id: true, fullName: true, username: true } } },
  });

  if (!file) return NextResponse.json({ success: false, error: "Dosya bulunamadı" }, { status: 404 });

  const access = await canAccessCategory(session.user, file.categoryId);
  if (!access.canRead) return NextResponse.json({ success: false, error: "Erişim yetkiniz yok" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const download = searchParams.get("download") === "true";

  if (download) {
    try {
      const buffer = await getFileBuffer(file.storedName);

      await createLog({
        userId: session.user.id,
        action: "FILE_DOWNLOAD",
        fileId: file.id,
        categoryId: file.categoryId,
        ipAddress: getClientIp(request),
        details: `Dosya indirildi: ${file.originalName}`,
      });

      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "Content-Type": file.mimeType,
          "Content-Disposition": `attachment; filename="${encodeURIComponent(file.originalName)}"`,
          "Content-Length": file.size.toString(),
        },
      });
    } catch {
      return NextResponse.json({ success: false, error: "Dosya okunamadı" }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true, data: file });
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const file = await prisma.file.findUnique({ where: { id: params.id } });
  if (!file) return NextResponse.json({ success: false, error: "Dosya bulunamadı" }, { status: 404 });

  const access = await canAccessCategory(session.user, file.categoryId);
  if (!access.canDelete) return NextResponse.json({ success: false, error: "Silme yetkiniz yok" }, { status: 403 });

  // Delete physical file
  await deleteFile(file.storedName);

  // Delete DB record
  await prisma.file.delete({ where: { id: params.id } });

  await createLog({
    userId: session.user.id,
    action: "FILE_DELETE",
    categoryId: file.categoryId,
    ipAddress: getClientIp(request),
    details: `Dosya silindi: ${file.originalName}`,
  });

  return NextResponse.json({ success: true, message: "Dosya silindi" });
}
