import { NextResponse } from "next/server";
import { campaignQuerySchema } from "@/lib/validators/campaign";
import { getCampaignsWithStats } from "@/lib/campaign-queries";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const raw = {
      startDate: searchParams.get("startDate") ?? undefined,
      endDate: searchParams.get("endDate") ?? undefined,
    };

    const parsed = campaignQuerySchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 422 }
      );
    }

    const { startDate, endDate } = parsed.data;

    const campaigns = await getCampaignsWithStats(startDate, endDate);

    return NextResponse.json(campaigns);
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
