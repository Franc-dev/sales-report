import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash("Franc@254", 10);
  await prisma.user.update({
    where: { email: "esoftware385@gmail.com" },
    data: { passwordHash: hash, mustChangePassword: false },
  });
  console.log("Password updated for esoftware385@gmail.com");
  await prisma.$disconnect();
}

main();
