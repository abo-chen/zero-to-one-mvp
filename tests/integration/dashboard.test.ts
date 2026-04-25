import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import path from "path";
import fs from "fs";
import { execSync } from "child_process";

const TEST_DB_PATH = path.join(__dirname, "test-dashboard.db");

let testPrisma: PrismaClient;
let getCampaignsWithStats: typeof import("@/lib/campaign-queries").getCampaignsWithStats;

const futureDate = new Date();
futureDate.setFullYear(futureDate.getFullYear() + 1);
const pastDate = new Date();
pastDate.setFullYear(pastDate.getFullYear() - 1);

beforeAll(async () => {
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);

  execSync("npx prisma migrate deploy --schema prisma/schema.prisma", {
    stdio: "pipe",
    env: { ...process.env, DATABASE_URL: `file:${TEST_DB_PATH}` },
  });

  const adapter = new PrismaLibSql({ url: `file:${TEST_DB_PATH}` });
  testPrisma = new PrismaClient({ adapter });

  // Mock prisma and reimport campaign-queries
  vi.doMock("@/lib/prisma", () => ({
    prisma: testPrisma,
  }));
  vi.resetModules();

  const mod = await import("@/lib/campaign-queries");
  getCampaignsWithStats = mod.getCampaignsWithStats;

  // Create campaigns
  await testPrisma.campaign.createMany({
    data: [
      { id: 1, name: "Facebook Q1", source: "facebook" },
      { id: 2, name: "Google Ads", source: "google" },
      { id: 3, name: "Referral Program", source: "referral" },
    ],
  });

  // Campaign 1: 3 drivers, 2 with valid insurance
  const d1 = await testPrisma.driver.create({
    data: {
      fullName: "Alice", email: "alice@e.com", phone: "+15551112222",
      licenseNumber: "DL-A1", licenseState: "CA", campaignId: 1,
    },
  });
  const d2 = await testPrisma.driver.create({
    data: {
      fullName: "Bob", email: "bob@e.com", phone: "+15551113333",
      licenseNumber: "DL-B1", licenseState: "CA", campaignId: 1,
    },
  });
  await testPrisma.driver.create({
    data: {
      fullName: "Charlie", email: "charlie@e.com", phone: "+15551114444",
      licenseNumber: "DL-C1", licenseState: "CA", campaignId: 1,
    },
  });

  // Alice: 1 valid vehicle
  await testPrisma.vehicle.create({
    data: {
      driverId: d1.id, make: "Toyota", model: "Camry", year: 2024,
      insurancePolicy: "INS-A1", insuranceExpiry: futureDate,
    },
  });

  // Bob: 1 valid + 1 expired vehicle (still counts as completed)
  await testPrisma.vehicle.create({
    data: {
      driverId: d2.id, make: "Ford", model: "F-150", year: 2023,
      insurancePolicy: "INS-B1", insuranceExpiry: futureDate,
    },
  });
  await testPrisma.vehicle.create({
    data: {
      driverId: d2.id, make: "Honda", model: "Civic", year: 2020,
      insurancePolicy: "INS-B2", insuranceExpiry: pastDate,
    },
  });

  // Campaign 2: 2 drivers, 0 with valid insurance
  await testPrisma.driver.create({
    data: {
      fullName: "Dave", email: "dave@e.com", phone: "+15551115555",
      licenseNumber: "DL-D1", licenseState: "TX", campaignId: 2,
    },
  });
  await testPrisma.driver.create({
    data: {
      fullName: "Eve", email: "eve@e.com", phone: "+15551116666",
      licenseNumber: "DL-E1", licenseState: "TX", campaignId: 2,
    },
  });

  // Campaign 3: no drivers
});

afterAll(async () => {
  await testPrisma.$disconnect();
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
});

describe("Dashboard aggregation integration", () => {
  it("returns all campaigns with correct totalSignups", async () => {
    const stats = await getCampaignsWithStats();
    expect(stats).toHaveLength(3);

    const fb = stats.find((c) => c.id === 1)!;
    const google = stats.find((c) => c.id === 2)!;
    const referral = stats.find((c) => c.id === 3)!;

    expect(fb.totalSignups).toBe(3);
    expect(google.totalSignups).toBe(2);
    expect(referral.totalSignups).toBe(0);
  });

  it("counts completedSignups correctly (only valid insurance)", async () => {
    const stats = await getCampaignsWithStats();
    const fb = stats.find((c) => c.id === 1)!;
    const google = stats.find((c) => c.id === 2)!;

    expect(fb.completedSignups).toBe(2);
    expect(google.completedSignups).toBe(0);
  });

  it("calculates conversionRate correctly", async () => {
    const stats = await getCampaignsWithStats();
    const fb = stats.find((c) => c.id === 1)!;
    const google = stats.find((c) => c.id === 2)!;

    expect(fb.conversionRate).toBeCloseTo(2 / 3, 3);
    expect(google.conversionRate).toBe(0);
  });

  it("returns empty signupsOverTime for campaign with no signups", async () => {
    const stats = await getCampaignsWithStats();
    const referral = stats.find((c) => c.id === 3)!;
    expect(referral.signupsOverTime).toEqual([]);
  });

  it("groups signups by date in signupsOverTime", async () => {
    const stats = await getCampaignsWithStats();
    const fb = stats.find((c) => c.id === 1)!;

    expect(fb.signupsOverTime.length).toBeGreaterThan(0);
    for (const entry of fb.signupsOverTime) {
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(typeof entry.count).toBe("number");
    }
  });

  it("signupsOverTime counts sum to totalSignups", async () => {
    const stats = await getCampaignsWithStats();
    const fb = stats.find((c) => c.id === 1)!;
    const google = stats.find((c) => c.id === 2)!;

    const fbCount = fb.signupsOverTime.reduce((sum, e) => sum + e.count, 0);
    expect(fbCount).toBe(fb.totalSignups);

    const googleCount = google.signupsOverTime.reduce((sum, e) => sum + e.count, 0);
    expect(googleCount).toBe(google.totalSignups);
  });

  it("filters by startDate", async () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const stats = await getCampaignsWithStats(yesterday);
    const fb = stats.find((c) => c.id === 1)!;
    expect(fb.totalSignups).toBe(3);
  });

  it("filters by endDate in the past excludes campaigns with no matching drivers", async () => {
    const longAgo = new Date();
    longAgo.setFullYear(longAgo.getFullYear() - 5);

    const stats = await getCampaignsWithStats(undefined, longAgo);
    // Campaigns with no drivers in the date range are excluded by the query
    const fb = stats.find((c) => c.id === 1);
    expect(fb).toBeUndefined();
  });

  it("filters by date range", async () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const stats = await getCampaignsWithStats(yesterday, tomorrow);
    const fb = stats.find((c) => c.id === 1)!;
    expect(fb.totalSignups).toBe(3);
  });
});
