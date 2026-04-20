import path from "path";
import fs from "fs/promises";
import { existsSync } from "fs";
import { v4 as uuidv4 } from "uuid";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";
const MAX_FILE_SIZE_MB = parseInt(process.env.MAX_FILE_SIZE_MB || "50");
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
  // Documents
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  // Images
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  // Archives
  "application/zip",
  "application/x-zip-compressed",
  "application/x-rar-compressed",
  "application/x-7z-compressed",
  // Other
  "application/json",
  "application/xml",
  "text/xml",
  // Fallback for browsers that send empty or generic MIME types
  "application/octet-stream",
  "",
];

export function getUploadDir(): string {
  return path.resolve(UPLOAD_DIR);
}

export async function ensureUploadDir(): Promise<void> {
  const dir = getUploadDir();
  if (!existsSync(dir)) {
    await fs.mkdir(dir, { recursive: true });
  }
}

const ALLOWED_EXTENSIONS = [
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
  ".txt", ".csv", ".jpg", ".jpeg", ".png", ".gif", ".webp",
  ".svg", ".zip", ".rar", ".7z", ".json", ".xml",
];

export function validateMimeType(mimeType: string, filename?: string): boolean {
  // Accept if MIME type is in the allowed list
  if (ALLOWED_MIME_TYPES.includes(mimeType)) return true;
  // Fallback: check by file extension
  if (filename) {
    const ext = path.extname(filename).toLowerCase();
    return ALLOWED_EXTENSIONS.includes(ext);
  }
  return false;
}

export function validateFileSize(sizeBytes: number): boolean {
  return sizeBytes <= MAX_FILE_SIZE_BYTES;
}

export function generateStoredName(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase();
  return `${uuidv4()}${ext}`;
}

export function getFilePath(storedName: string): string {
  return path.join(getUploadDir(), storedName);
}

export async function deleteFile(storedName: string): Promise<void> {
  const filePath = getFilePath(storedName);
  try {
    await fs.unlink(filePath);
  } catch {
    // File might not exist, ignore
  }
}

export async function getFileBuffer(storedName: string): Promise<Buffer> {
  const filePath = getFilePath(storedName);
  return fs.readFile(filePath);
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export { MAX_FILE_SIZE_MB, ALLOWED_MIME_TYPES };
