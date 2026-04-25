import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "@/app/api/vehicles/route";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    driver: {
      findUnique: vi.fn(),
    },
    vehicle: {
      create: vi.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";

const mockFindUniqueDriver = vi.mocked(prisma.driver.findUnique);
const mockCreateVehicle = vi.mocked(prisma.vehicle.create);

beforeEach(() => {
  vi.clearAllMocks();
});

function createRequest(body: unknown): Request {
  return new Request("http://localhost/api/vehicles", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const futureDate = new Date();
futureDate.setFullYear(futureDate.getFullYear() + 1);

const validBody = {
  driverId: 1,
  make: "Toyota",
  model: "Camry",
  year: 2024,
  insurancePolicy: "INS-12345-ABC",
  insuranceExpiry: futureDate.toISOString(),
};

describe("POST /api/vehicles", () => {
  it("returns 201 on successful creation", async () => {
    mockFindUniqueDriver.mockResolvedValue({
      id: 1,
      fullName: "John",
      email: "john@example.com",
      phone: "+15551234567",
      licenseNumber: "DL-12345",
      licenseState: "CA",
      campaignId: 1,
      createdAt: new Date(),
    });
    mockCreateVehicle.mockResolvedValue({
      id: 1,
      ...validBody,
      insuranceExpiry: futureDate,
      createdAt: new Date(),
    });

    const res = await POST(createRequest(validBody));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.id).toBe(1);
    expect(data.make).toBe("Toyota");
  });

  it("returns 404 when driver does not exist", async () => {
    mockFindUniqueDriver.mockResolvedValue(null);

    const res = await POST(createRequest(validBody));
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toMatch(/not found/i);
  });

  it("returns 422 on validation failure (missing make)", async () => {
    const res = await POST(createRequest({ ...validBody, make: "" }));
    expect(res.status).toBe(422);
  });

  it("returns 422 on validation failure (missing model)", async () => {
    const res = await POST(createRequest({ ...validBody, model: "" }));
    expect(res.status).toBe(422);
  });

  it("returns 422 on validation failure (year too old)", async () => {
    const res = await POST(createRequest({ ...validBody, year: 1800 }));
    expect(res.status).toBe(422);
  });

  it("returns 422 on validation failure (invalid insurancePolicy)", async () => {
    const res = await POST(createRequest({ ...validBody, insurancePolicy: "bad!@#" }));
    expect(res.status).toBe(422);
  });

  it("returns 422 on validation failure (non-positive driverId)", async () => {
    const res = await POST(createRequest({ ...validBody, driverId: -1 }));
    expect(res.status).toBe(422);
  });

  it("returns 500 on unexpected error", async () => {
    mockFindUniqueDriver.mockRejectedValue(new Error("DB connection lost"));

    const res = await POST(createRequest(validBody));
    expect(res.status).toBe(500);
  });
});
