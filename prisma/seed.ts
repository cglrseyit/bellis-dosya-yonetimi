import { PrismaClient, Role } from "@prisma/client";
import argon2 from "argon2";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create superadmin
  const hashedPassword = await argon2.hash("Bellis2024!Superadmin");

  const superadmin = await prisma.user.upsert({
    where: { username: "berkay.ocal" },
    update: {},
    create: {
      username: "berkay.ocal",
      email: "berkay@bellis.com.tr",
      password: hashedPassword,
      fullName: "Berkay Mustafa Öcal",
      role: Role.SUPERADMIN,
      isActive: true,
    },
  });

  console.log("Superadmin created:", superadmin.username);

  // Create sample departments
  const departments = await Promise.all([
    prisma.department.upsert({
      where: { name: "İş Sağlığı ve Güvenliği" },
      update: {},
      create: {
        name: "İş Sağlığı ve Güvenliği",
        description: "ISG belgeler ve prosedürler",
        color: "#ef4444",
      },
    }),
    prisma.department.upsert({
      where: { name: "İnsan Kaynakları" },
      update: {},
      create: {
        name: "İnsan Kaynakları",
        description: "İK belgeler ve personel dosyaları",
        color: "#3b82f6",
      },
    }),
    prisma.department.upsert({
      where: { name: "Bilgi Teknolojileri" },
      update: {},
      create: {
        name: "Bilgi Teknolojileri",
        description: "IT altyapı ve sistem belgeleri",
        color: "#10b981",
      },
    }),
    prisma.department.upsert({
      where: { name: "Finans & Muhasebe" },
      update: {},
      create: {
        name: "Finans & Muhasebe",
        description: "Mali belgeler ve raporlar",
        color: "#f59e0b",
      },
    }),
    prisma.department.upsert({
      where: { name: "Yönetim" },
      update: {},
      create: {
        name: "Yönetim",
        description: "Üst yönetim belgeleri",
        color: "#8b5cf6",
      },
    }),
  ]);

  console.log(
    "Departments created:",
    departments.map((d) => d.name)
  );

  // Create sample categories
  for (const dept of departments) {
    await prisma.category.upsert({
      where: {
        id: `cat-${dept.id}-main`,
      },
      update: {},
      create: {
        id: `cat-${dept.id}-main`,
        name: `${dept.name} - Genel`,
        description: `${dept.name} departmanı genel dosyaları`,
        departmentId: dept.id,
      },
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
