import path from "path";
import fs from "fs/promises";
import { existsSync } from "fs";
import { exec } from "child_process";
import { promisify } from "util";
import { format } from "date-fns";
import archiver from "archiver";
import { createWriteStream } from "fs";

const execAsync = promisify(exec);
const BACKUP_DIR = process.env.BACKUP_DIR || "./backups";
const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";

export function getBackupDir(): string {
  return path.resolve(BACKUP_DIR);
}

export async function ensureBackupDir(): Promise<void> {
  const dir = getBackupDir();
  if (!existsSync(dir)) {
    await fs.mkdir(dir, { recursive: true });
  }
}

export async function backupDatabase(): Promise<{ filename: string; path: string; size: number }> {
  await ensureBackupDir();

  const timestamp = format(new Date(), "yyyy-MM-dd_HH-mm-ss");
  const filename = `db_backup_${timestamp}.sql`;
  const backupPath = path.join(getBackupDir(), filename);

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) throw new Error("DATABASE_URL not set");

  // Parse DATABASE_URL
  const url = new URL(dbUrl);
  const env = {
    ...process.env,
    PGPASSWORD: url.password,
  };

  const command = `pg_dump -h ${url.hostname} -p ${url.port || 5432} -U ${url.username} -d ${url.pathname.slice(1)} -f "${backupPath}" --no-password`;

  await execAsync(command, { env });

  const stat = await fs.stat(backupPath);
  return { filename, path: backupPath, size: stat.size };
}

export async function backupFiles(): Promise<{ filename: string; path: string; size: number }> {
  await ensureBackupDir();

  const timestamp = format(new Date(), "yyyy-MM-dd_HH-mm-ss");
  const filename = `files_backup_${timestamp}.zip`;
  const backupPath = path.join(getBackupDir(), filename);

  await new Promise<void>((resolve, reject) => {
    const output = createWriteStream(backupPath);
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("close", resolve);
    archive.on("error", reject);

    archive.pipe(output);
    archive.directory(path.resolve(UPLOAD_DIR), false);
    archive.finalize();
  });

  const stat = await fs.stat(backupPath);
  return { filename, path: backupPath, size: stat.size };
}

export async function createFullBackup(): Promise<{ filename: string; path: string; size: number }> {
  await ensureBackupDir();

  const timestamp = format(new Date(), "yyyy-MM-dd_HH-mm-ss");
  const filename = `full_backup_${timestamp}.zip`;
  const backupPath = path.join(getBackupDir(), filename);

  // First create DB backup to temp file
  const dbTimestamp = format(new Date(), "yyyy-MM-dd_HH-mm-ss");
  const tempDbFile = path.join(getBackupDir(), `_temp_db_${dbTimestamp}.sql`);

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) throw new Error("DATABASE_URL not set");

  const url = new URL(dbUrl);
  const env = { ...process.env, PGPASSWORD: url.password };
  const command = `pg_dump -h ${url.hostname} -p ${url.port || 5432} -U ${url.username} -d ${url.pathname.slice(1)} -f "${tempDbFile}" --no-password`;

  try {
    await execAsync(command, { env });
  } catch {
    // If pg_dump fails, just backup files
  }

  await new Promise<void>((resolve, reject) => {
    const output = createWriteStream(backupPath);
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("close", resolve);
    archive.on("error", reject);

    archive.pipe(output);

    // Add files directory
    if (existsSync(path.resolve(UPLOAD_DIR))) {
      archive.directory(path.resolve(UPLOAD_DIR), "files");
    }

    // Add DB dump
    if (existsSync(tempDbFile)) {
      archive.file(tempDbFile, { name: "database/database.sql" });
    }

    archive.finalize();
  });

  // Clean up temp DB file
  try {
    if (existsSync(tempDbFile)) await fs.unlink(tempDbFile);
  } catch {}

  const stat = await fs.stat(backupPath);
  return { filename, path: backupPath, size: stat.size };
}

export async function deleteBackupFile(storagePath: string): Promise<void> {
  try {
    if (existsSync(storagePath)) {
      await fs.unlink(storagePath);
    }
  } catch (error) {
    console.error("Failed to delete backup file:", error);
  }
}

export async function getBackupBuffer(storagePath: string): Promise<Buffer> {
  return fs.readFile(storagePath);
}
