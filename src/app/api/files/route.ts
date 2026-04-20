export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { prisma } from "@/lib/db";
import { sessionOptions } from "@/lib/session";
import { createLog, getClientIp } from "@/lib/log";
import { canAccessCategory } from "@/lib/permissions";
import {
  validateMimeType,
  validateFileSize,
  generateStoredName,
  getFilePath,
  ensureUploadDir,
  MAX_FILE_SIZE_MB,
} from "@/lib/storage";
import { SessionUser } from "@/types";
import { writeFile } from "fs/promises";
import { z } from "zod";

export async function GET(request: NextRequest) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const categoryId = searchParams.get("categoryId");
  if (!categoryId) return NextResponse.json({ success: false, error: "categoryId gerekli" }, { status: 400 });

  const access = await canAccessCategory(session.user, categoryId);
  if (!access.canRead) return NextResponse.json({ success: false, error: "Bu kategoriye erişim yetkiniz yok" }, { status: 403 });

  const files = await prisma.file.findMany({
    where: { categoryId },
    include: { uploadedBy: { select: { id: true, fullName: true, username: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ success: true, data: files });
}

export async function POST(request: NextRequest) {
  const res = NextResponse.next();
  const session = await getIronSession<{ user?: SessionUser }>(request, res, sessionOptions);
  if (!session.user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ success: false, error: "Geçersiz form verisi" }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  const categoryId = formData.get("categoryId") as string | null;
  const description = formData.get("description") as string | null;

  if (!file || !categoryId) {
    return NextResponse.json({ success: false, error: "Dosya ve kategori gerekli" }, { status: 400 });
  }

  // Check permissions
  const access = await canAccessCategory(session.user, categoryId);
  if (!access.canWrite) {
    return NextResponse.json({ success: false, error: "Bu kategoriye yükleme yetkiniz yok" }, { status: 403 });
  }

  // Validate file size
  if (!validateFileSize(file.size)) {
    return NextResponse.json(
      { success: false, error: `Dosya boyutu ${MAX_FILE_SIZE_MB}MB sınırını aşıyor` },
      { status: 400 }
    );
  }

  // Validate MIME type
  if (!validateMimeType(file.type, file.name)) {
    return NextResponse.json(
      { success: false, error: "Bu dosya türüne izin verilmiyor" },
      { status: 400 }
    );
  }

  await ensureUploadDir();

  const storedName = generateStoredName(file.name);
  const filePath = getFilePath(storedName);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  const dbFile = await prisma.file.create({
    data: {
      originalName: file.name,
      storedName,
      mimeType: file.type,
      size: file.size,
      storagePath: filePath,
      description: description || null,
      categoryId,
      uploadedById: session.user.id,
    },
    include: { uploadedBy: { select: { id: true, fullName: true, username: true } } },
  });

  await createLog({
    userId: session.user.id,
    action: "FILE_UPLOAD",
    fileId: dbFile.id,
    categoryId,
    ipAddress: getClientIp(request),
    details: `Dosya yüklendi: ${file.name} (${file.size} bytes)`,
  });

  return NextResponse.json({ success: true, data: dbFile }, { status: 201 });
}
