import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const adapter = new PrismaLibSql({ url: "file:prisma/dev.db" });
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.campaign.createMany({
    data: [
      { name: "Facebook Q1 2026", source: "facebook" },
      { name: "Google Search Ads", source: "google" },
      { name: "Driver Referral Program", source: "referral" },
    ],
  });

  console.log("Seeded 3 campaigns successfully.");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
