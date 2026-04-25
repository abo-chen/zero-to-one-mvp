import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const adapter = new PrismaLibSql({ url: "file:prisma/dev.db" });
const prisma = new PrismaClient({ adapter });

const SEED_CAMPAIGNS = [
  { name: "Facebook Q1 2026", source: "facebook" },
  { name: "Google Search Ads", source: "google" },
  { name: "Driver Referral Program", source: "referral" },
] as const;

async function main() {
  for (const c of SEED_CAMPAIGNS) {
    await prisma.campaign.upsert({
      where: { id: SEED_CAMPAIGNS.indexOf(c) + 1 },
      update: { name: c.name, source: c.source },
      create: c,
    });
  }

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
