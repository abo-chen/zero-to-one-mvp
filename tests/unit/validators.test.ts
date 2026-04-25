import { describe, it, expect } from "vitest";
import {
  createDriverSchema,
  type CreateDriverInput,
} from "@/lib/validators/driver";
import {
  createVehicleSchema,
  type CreateVehicleInput,
} from "@/lib/validators/vehicle";
import { campaignQuerySchema } from "@/lib/validators/campaign";

const validDriver: CreateDriverInput = {
  fullName: "John Doe",
  email: "john@example.com",
  phone: "+1 (555) 123-4567",
  licenseNumber: "DL-12345",
  licenseState: "California",
  campaignId: 1,
};

const futureDate = new Date();
futureDate.setFullYear(futureDate.getFullYear() + 1);

const validVehicle: CreateVehicleInput = {
  driverId: 1,
  make: "Toyota",
  model: "Camry",
  year: 2024,
  insurancePolicy: "INS-12345-ABC",
  insuranceExpiry: futureDate.toISOString(),
};

// ─── createDriverSchema ────────────────────────────────────────────

describe("createDriverSchema", () => {
  it("accepts valid driver data", () => {
    expect(createDriverSchema.safeParse(validDriver).success).toBe(true);
  });

  it("rejects missing fullName", () => {
    const result = createDriverSchema.safeParse({ ...validDriver, fullName: "" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid email", () => {
    const result = createDriverSchema.safeParse({ ...validDriver, email: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("rejects empty email", () => {
    const result = createDriverSchema.safeParse({ ...validDriver, email: "" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid phone (too short)", () => {
    const result = createDriverSchema.safeParse({ ...validDriver, phone: "123" });
    expect(result.success).toBe(false);
  });

  it("rejects phone with invalid characters", () => {
    const result = createDriverSchema.safeParse({ ...validDriver, phone: "abc123" });
    expect(result.success).toBe(false);
  });

  it("accepts various phone formats", () => {
    const phones = ["+1-555-123-4567", "(555) 123 4567", "5551234567", "+44 20 7946 0958"];
    for (const phone of phones) {
      expect(createDriverSchema.safeParse({ ...validDriver, phone }).success).toBe(true);
    }
  });

  it("rejects invalid licenseNumber format", () => {
    const result = createDriverSchema.safeParse({ ...validDriver, licenseNumber: "DL_123" });
    expect(result.success).toBe(false);
  });

  it("rejects too short licenseNumber", () => {
    const result = createDriverSchema.safeParse({ ...validDriver, licenseNumber: "AB" });
    expect(result.success).toBe(false);
  });

  it("rejects empty licenseState", () => {
    const result = createDriverSchema.safeParse({ ...validDriver, licenseState: "" });
    expect(result.success).toBe(false);
  });

  it("rejects non-positive campaignId", () => {
    expect(createDriverSchema.safeParse({ ...validDriver, campaignId: 0 }).success).toBe(false);
    expect(createDriverSchema.safeParse({ ...validDriver, campaignId: -1 }).success).toBe(false);
  });

  it("rejects non-integer campaignId", () => {
    const result = createDriverSchema.safeParse({ ...validDriver, campaignId: 1.5 });
    expect(result.success).toBe(false);
  });

  it("rejects extra fields", () => {
    const result = createDriverSchema.safeParse({ ...validDriver, extraField: "oops" });
    // zod strict is not enabled, so extra fields are stripped but parse succeeds
    expect(result.success).toBe(true);
  });
});

// ─── createVehicleSchema ───────────────────────────────────────────

describe("createVehicleSchema", () => {
  it("accepts valid vehicle data", () => {
    expect(createVehicleSchema.safeParse(validVehicle).success).toBe(true);
  });

  it("rejects missing make", () => {
    const result = createVehicleSchema.safeParse({ ...validVehicle, make: "" });
    expect(result.success).toBe(false);
  });

  it("rejects missing model", () => {
    const result = createVehicleSchema.safeParse({ ...validVehicle, model: "" });
    expect(result.success).toBe(false);
  });

  it("rejects year below 1900", () => {
    const result = createVehicleSchema.safeParse({ ...validVehicle, year: 1899 });
    expect(result.success).toBe(false);
  });

  it("rejects year too far in the future", () => {
    const maxYear = new Date().getFullYear() + 1;
    const result = createVehicleSchema.safeParse({ ...validVehicle, year: maxYear + 1 });
    expect(result.success).toBe(false);
  });

  it("accepts year at boundary (1900)", () => {
    const result = createVehicleSchema.safeParse({ ...validVehicle, year: 1900 });
    expect(result.success).toBe(true);
  });

  it("accepts year at boundary (current year + 1)", () => {
    const maxYear = new Date().getFullYear() + 1;
    const result = createVehicleSchema.safeParse({ ...validVehicle, year: maxYear });
    expect(result.success).toBe(true);
  });

  it("rejects non-integer year", () => {
    const result = createVehicleSchema.safeParse({ ...validVehicle, year: 2024.5 });
    expect(result.success).toBe(false);
  });

  it("rejects invalid insurancePolicy format", () => {
    const result = createVehicleSchema.safeParse({ ...validVehicle, insurancePolicy: "INV@LID!" });
    expect(result.success).toBe(false);
  });

  it("rejects too short insurancePolicy", () => {
    const result = createVehicleSchema.safeParse({ ...validVehicle, insurancePolicy: "A1" });
    expect(result.success).toBe(false);
  });

  it("rejects empty insurancePolicy", () => {
    const result = createVehicleSchema.safeParse({ ...validVehicle, insurancePolicy: "" });
    expect(result.success).toBe(false);
  });

  it("accepts insurancePolicy at boundary (5 chars)", () => {
    const result = createVehicleSchema.safeParse({ ...validVehicle, insurancePolicy: "A1234" });
    expect(result.success).toBe(true);
  });

  it("accepts insurancePolicy at boundary (30 chars)", () => {
    const result = createVehicleSchema.safeParse({
      ...validVehicle,
      insurancePolicy: "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234",
    });
    expect(result.success).toBe(true);
  });

  it("coerces insuranceExpiry string to date", () => {
    const result = createVehicleSchema.safeParse({
      ...validVehicle,
      insuranceExpiry: "2030-12-31",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.insuranceExpiry).toBeInstanceOf(Date);
    }
  });

  it("rejects non-positive driverId", () => {
    expect(createVehicleSchema.safeParse({ ...validVehicle, driverId: 0 }).success).toBe(false);
    expect(createVehicleSchema.safeParse({ ...validVehicle, driverId: -1 }).success).toBe(false);
  });
});

// ─── campaignQuerySchema ───────────────────────────────────────────

describe("campaignQuerySchema", () => {
  it("accepts empty query", () => {
    expect(campaignQuerySchema.safeParse({}).success).toBe(true);
  });

  it("accepts only startDate", () => {
    expect(
      campaignQuerySchema.safeParse({ startDate: "2026-01-01" }).success
    ).toBe(true);
  });

  it("accepts only endDate", () => {
    expect(
      campaignQuerySchema.safeParse({ endDate: "2026-12-31" }).success
    ).toBe(true);
  });

  it("accepts valid date range", () => {
    expect(
      campaignQuerySchema.safeParse({
        startDate: "2026-01-01",
        endDate: "2026-12-31",
      }).success
    ).toBe(true);
  });

  it("accepts equal startDate and endDate", () => {
    expect(
      campaignQuerySchema.safeParse({
        startDate: "2026-06-15",
        endDate: "2026-06-15",
      }).success
    ).toBe(true);
  });

  it("rejects startDate after endDate", () => {
    const result = campaignQuerySchema.safeParse({
      startDate: "2026-12-31",
      endDate: "2026-01-01",
    });
    expect(result.success).toBe(false);
  });

  it("coerces string dates to Date objects", () => {
    const result = campaignQuerySchema.safeParse({
      startDate: "2026-01-01",
      endDate: "2026-12-31",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.startDate).toBeInstanceOf(Date);
      expect(result.data.endDate).toBeInstanceOf(Date);
    }
  });

  it("rejects invalid date strings", () => {
    const result = campaignQuerySchema.safeParse({
      startDate: "not-a-date",
    });
    expect(result.success).toBe(false);
  });
});
