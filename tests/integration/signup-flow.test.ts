import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import path from "path";
import fs from "fs";
import { execSync } from "child_process";

const TEST_DB_PATH = path.join(__dirname, "test-signup.db");

function createTestClient(): PrismaClient {
  const adapter = new PrismaLibSql({ url: `file:${TEST_DB_PATH}` });
  return new PrismaClient({ adapter });
}

let prisma: PrismaClient;

beforeAll(async () => {
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);

  process.env.DATABASE_URL = `file:${TEST_DB_PATH}`;
  execSync("npx prisma migrate deploy --schema prisma/schema.prisma", {
    stdio: "pipe",
    env: { ...process.env, DATABASE_URL: `file:${TEST_DB_PATH}` },
  });

  prisma = createTestClient();

  await prisma.campaign.createMany({
    data: [
      { id: 1, name: "Facebook Q1 2026", source: "facebook" },
      { id: 2, name: "Google Search Ads", source: "google" },
    ],
  });
});

afterEach(async () => {
  await prisma.vehicle.deleteMany();
  await prisma.driver.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
});

describe("Sign-up flow integration", () => {
  it("creates a driver linked to a campaign", async () => {
    const driver = await prisma.driver.create({
      data: {
        fullName: "Alice Johnson",
        email: "alice@example.com",
        phone: "+1 (555) 111-2222",
        licenseNumber: "DL-ALICE-01",
        licenseState: "California",
        campaignId: 1,
      },
    });

    expect(driver.id).toBeGreaterThan(0);
    expect(driver.email).toBe("alice@example.com");
    expect(driver.campaignId).toBe(1);
  });

  it("creates a vehicle linked to a driver", async () => {
    const driver = await prisma.driver.create({
      data: {
        fullName: "Bob Smith",
        email: "bob@example.com",
        phone: "+1 (555) 333-4444",
        licenseNumber: "DL-BOB-01",
        licenseState: "Texas",
        campaignId: 1,
      },
    });

    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1);

    const vehicle = await prisma.vehicle.create({
      data: {
        driverId: driver.id,
        make: "Ford",
        model: "F-150",
        year: 2023,
        insurancePolicy: "INS-FORD-12345",
        insuranceExpiry: futureDate,
      },
    });

    expect(vehicle.id).toBeGreaterThan(0);
    expect(vehicle.driverId).toBe(driver.id);
    expect(vehicle.make).toBe("Ford");
  });

  it("allows multiple vehicles per driver", async () => {
    const driver = await prisma.driver.create({
      data: {
        fullName: "Carol White",
        email: "carol@example.com",
        phone: "+1 (555) 555-6666",
        licenseNumber: "DL-CAROL-01",
        licenseState: "New York",
        campaignId: 2,
      },
    });

    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1);

    await prisma.vehicle.createMany({
      data: [
        { driverId: driver.id, make: "Toyota", model: "Camry", year: 2022, insurancePolicy: "INS-TOY-01", insuranceExpiry: futureDate },
        { driverId: driver.id, make: "Honda", model: "Civic", year: 2024, insurancePolicy: "INS-HON-01", insuranceExpiry: futureDate },
      ],
    });

    const vehicles = await prisma.vehicle.findMany({
      where: { driverId: driver.id },
    });
    expect(vehicles).toHaveLength(2);
  });

  it("rejects duplicate email + campaignId", async () => {
    const data = {
      fullName: "Dave Brown",
      email: "dave@example.com",
      phone: "+1 (555) 777-8888",
      licenseNumber: "DL-DAVE-01",
      licenseState: "Florida",
      campaignId: 1,
    };

    await prisma.driver.create({ data });

    await expect(
      prisma.driver.create({ data })
    ).rejects.toThrow();
  });

  it("allows same email in different campaigns", async () => {
    const base = {
      fullName: "Eve Davis",
      email: "eve@example.com",
      phone: "+1 (555) 999-0000",
      licenseNumber: "DL-EVE-01",
      licenseState: "Ohio",
    };

    const d1 = await prisma.driver.create({ data: { ...base, campaignId: 1 } });
    const d2 = await prisma.driver.create({ data: { ...base, campaignId: 2 } });

    expect(d1.campaignId).toBe(1);
    expect(d2.campaignId).toBe(2);
    expect(d1.email).toBe(d2.email);
  });

  it("cascades vehicle deletion when driver is deleted", async () => {
    const driver = await prisma.driver.create({
      data: {
        fullName: "Frank Miller",
        email: "frank@example.com",
        phone: "+1 (555) 222-3333",
        licenseNumber: "DL-FRANK-01",
        licenseState: "Illinois",
        campaignId: 1,
      },
    });

    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1);

    await prisma.vehicle.create({
      data: {
        driverId: driver.id,
        make: "Chevrolet",
        model: "Silverado",
        year: 2025,
        insurancePolicy: "INS-CHEV-01",
        insuranceExpiry: futureDate,
      },
    });

    await prisma.driver.delete({ where: { id: driver.id } });

    const vehicles = await prisma.vehicle.findMany({
      where: { driverId: driver.id },
    });
    expect(vehicles).toHaveLength(0);
  });
});
