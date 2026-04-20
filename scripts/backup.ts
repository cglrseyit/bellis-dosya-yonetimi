import { createFullBackup } from "../src/lib/backup";
import { prisma } from "../src/lib/db";
import { BackupType } from "@prisma/client";

async function runBackup() {
  console.log("Starting manual backup...");

  try {
    const backup = await createFullBackup();
    console.log("Backup created:", backup.filename, `(${backup.size} bytes)`);

    const superadmin = await prisma.user.findFirst({ where: { role: "SUPERADMIN" } });
    if (superadmin) {
      await prisma.backup.create({
        data: {
          filename: backup.filename,
          type: BackupType.FULL,
          size: backup.size,
          storagePath: backup.path,
          notes: "Manuel yedek",
          createdById: superadmin.id,
        },
      });
      console.log("Backup record saved to database");
    }

    process.exit(0);
  } catch (error) {
    console.error("Backup failed:", error);
    process.exit(1);
  }
}

runBackup();
