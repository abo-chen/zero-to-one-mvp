import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST } from "@/app/api/drivers/route";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    campaign: {
      findUnique: vi.fn(),
    },
    driver: {
      create: vi.fn(),
    },
  },
}));

import { prisma } from "@/lib/prisma";

const mockFindUniqueCampaign = vi.mocked(prisma.campaign.findUnique);
const mockCreateDriver = vi.mocked(prisma.driver.create);

beforeEach(() => {
  vi.clearAllMocks();
});

function createRequest(body: unknown): Request {
  return new Request("http://localhost/api/drivers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const validBody = {
  fullName: "John Doe",
  email: "john@example.com",
  phone: "+1 (555) 123-4567",
  licenseNumber: "DL-12345",
  licenseState: "California",
  campaignId: 1,
};

describe("POST /api/drivers", () => {
  it("returns 201 on successful creation", async () => {
    mockFindUniqueCampaign.mockResolvedValue({
      id: 1,
      name: "Test Campaign",
      source: "facebook",
      createdAt: new Date(),
    });
    mockCreateDriver.mockResolvedValue({
      id: 1,
      ...validBody,
      createdAt: new Date(),
    });

    const res = await POST(createRequest(validBody));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.id).toBe(1);
    expect(data.email).toBe("john@example.com");
  });

  it("returns 404 when campaign does not exist", async () => {
    mockFindUniqueCampaign.mockResolvedValue(null);

    const res = await POST(createRequest(validBody));
    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toMatch(/not found/i);
  });

  it("returns 409 on duplicate email + campaignId", async () => {
    mockFindUniqueCampaign.mockResolvedValue({
      id: 1,
      name: "Test",
      source: "facebook",
      createdAt: new Date(),
    });
    mockCreateDriver.mockRejectedValue(new Error("Unique constraint failed"));

    const res = await POST(createRequest(validBody));
    expect(res.status).toBe(409);
    const data = await res.json();
    expect(data.error).toMatch(/already exists/i);
  });

  it("returns 422 on validation failure (missing fields)", async () => {
    const res = await POST(createRequest({ fullName: "" }));
    expect(res.status).toBe(422);
    const data = await res.json();
    expect(data.error).toMatch(/validation/i);
  });

  it("returns 422 on validation failure (invalid email)", async () => {
    const res = await POST(createRequest({ ...validBody, email: "bad" }));
    expect(res.status).toBe(422);
  });

  it("returns 422 on validation failure (invalid phone)", async () => {
    const res = await POST(createRequest({ ...validBody, phone: "123" }));
    expect(res.status).toBe(422);
  });

  it("returns 422 on validation failure (invalid licenseNumber)", async () => {
    const res = await POST(createRequest({ ...validBody, licenseNumber: "bad!" }));
    expect(res.status).toBe(422);
  });

  it("returns 422 on validation failure (non-positive campaignId)", async () => {
    const res = await POST(createRequest({ ...validBody, campaignId: 0 }));
    expect(res.status).toBe(422);
  });

  it("returns 500 on unexpected error", async () => {
    mockFindUniqueCampaign.mockRejectedValue(new Error("DB connection lost"));

    const res = await POST(createRequest(validBody));
    expect(res.status).toBe(500);
  });
});
