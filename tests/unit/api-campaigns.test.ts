import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "@/app/api/campaigns/route";
import type { CampaignStats } from "@/lib/campaign-queries";

vi.mock("@/lib/campaign-queries", () => ({
  getCampaignsWithStats: vi.fn(),
}));

import { getCampaignsWithStats } from "@/lib/campaign-queries";

const mockGetCampaigns = vi.mocked(getCampaignsWithStats);

beforeEach(() => {
  vi.clearAllMocks();
});

const mockStats: CampaignStats[] = [
  {
    id: 1,
    name: "Facebook Q1",
    source: "facebook",
    totalSignups: 10,
    completedSignups: 7,
    conversionRate: 0.7,
    signupsOverTime: [
      { date: "2026-04-01", count: 3 },
      { date: "2026-04-02", count: 7 },
    ],
  },
  {
    id: 2,
    name: "Google Ads",
    source: "google",
    totalSignups: 5,
    completedSignups: 0,
    conversionRate: 0,
    signupsOverTime: [],
  },
];

describe("GET /api/campaigns", () => {
  it("returns campaigns with correct structure", async () => {
    mockGetCampaigns.mockResolvedValue(mockStats);

    const res = await GET(new Request("http://localhost/api/campaigns"));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data).toHaveLength(2);
    expect(data[0]).toHaveProperty("id");
    expect(data[0]).toHaveProperty("name");
    expect(data[0]).toHaveProperty("source");
    expect(data[0]).toHaveProperty("totalSignups");
    expect(data[0]).toHaveProperty("completedSignups");
    expect(data[0]).toHaveProperty("conversionRate");
    expect(data[0]).toHaveProperty("signupsOverTime");
  });

  it("passes startDate and endDate to query function", async () => {
    mockGetCampaigns.mockResolvedValue([]);

    const url = "http://localhost/api/campaigns?startDate=2026-01-01&endDate=2026-03-31";
    await GET(new Request(url));

    expect(mockGetCampaigns).toHaveBeenCalledOnce();
    const args = mockGetCampaigns.mock.calls[0];
    expect(args[0]).toBeInstanceOf(Date);
    expect(args[0].toISOString().slice(0, 10)).toBe("2026-01-01");
    expect(args[1]).toBeInstanceOf(Date);
    expect(args[1].toISOString().slice(0, 10)).toBe("2026-03-31");
  });

  it("passes undefined when no date params provided", async () => {
    mockGetCampaigns.mockResolvedValue([]);

    await GET(new Request("http://localhost/api/campaigns"));

    expect(mockGetCampaigns).toHaveBeenCalledWith(undefined, undefined);
  });

  it("returns 422 when startDate > endDate", async () => {
    const url = "http://localhost/api/campaigns?startDate=2026-12-31&endDate=2026-01-01";
    const res = await GET(new Request(url));
    expect(res.status).toBe(422);
    const data = await res.json();
    expect(data.error).toMatch(/validation/i);
  });

  it("returns 422 for invalid date strings", async () => {
    const url = "http://localhost/api/campaigns?startDate=not-a-date";
    const res = await GET(new Request(url));
    expect(res.status).toBe(422);
  });

  it("returns 500 on internal error", async () => {
    mockGetCampaigns.mockRejectedValue(new Error("DB error"));

    const res = await GET(new Request("http://localhost/api/campaigns"));
    expect(res.status).toBe(500);
  });
});
