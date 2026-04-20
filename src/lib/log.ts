import { prisma } from "./db";
import { LogAction } from "@prisma/client";

interface LogParams {
  userId: string;
  action: LogAction;
  fileId?: string;
  categoryId?: string;
  details?: string;
  ipAddress: string;
  userAgent?: string;
}

export async function createLog(params: LogParams): Promise<void> {
  try {
    await prisma.log.create({
      data: {
        userId: params.userId,
        action: params.action,
        fileId: params.fileId,
        categoryId: params.categoryId,
        details: params.details,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
    });
  } catch (error) {
    console.error("Failed to create log:", error);
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = request.headers.get("x-real-ip");
  return realIp || "unknown";
}
