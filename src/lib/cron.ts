import cron from "node-cron";
import { createFullBackup } from "./backup";
import { prisma } from "./db";
import { BackupType } from "@prisma/client";

let isInitialized = false;

export function initCronJobs(): void {
  if (isInitialized) return;
  isInitialized = true;

  // Daily backup at 23:59
  cron.schedule("59 23 * * *", async () => {
    console.log("[CRON] Starting daily backup at", new Date().toISOString());

    try {
      const backup = await createFullBackup();

      // Find superadmin to assign backup to
      const superadmin = await prisma.user.findFirst({
        where: { role: "SUPERADMIN" },
      });

      if (superadmin) {
        await prisma.backup.create({
          data: {
            filename: backup.filename,
            type: BackupType.FULL,
            size: backup.size,
            storagePath: backup.path,
            notes: "Otomatik günlük yedek",
            createdById: superadmin.id,
          },
        });
      }

      console.log("[CRON] Daily backup completed:", backup.filename);
    } catch (error) {
      console.error("[CRON] Backup failed:", error);
    }
  }, {
    timezone: "Europe/Istanbul",
  });

  console.log("[CRON] Backup job scheduled for 23:59 (Istanbul)");
}
