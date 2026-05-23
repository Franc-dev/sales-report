import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const users = [
    { email: "amit@mitsumidistribution.com", name: "Amit", password: "Amit@123" },
    { email: "jagat@mitsumidistribution.com", name: "Jagat", password: "Mitsumi@123" },
  ];

  for (const u of users) {
    const existing = await prisma.user.findUnique({ where: { email: u.email } });
    if (existing) {
      console.log(`${u.email} already exists, updating password`);
      await prisma.user.update({
        where: { email: u.email },
        data: { passwordHash: await bcrypt.hash(u.password, 10), isActive: true },
      });
    } else {
      await prisma.user.create({
        data: {
          email: u.email,
          name: u.name,
          passwordHash: await bcrypt.hash(u.password, 10),
          role: "SUPER_ADMIN",
          isActive: true,
        },
      });
      console.log(`Created ${u.email}`);
    }
  }

  await prisma.$disconnect();
}

main();
