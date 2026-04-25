import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createDriverSchema } from "@/lib/validators/driver";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createDriverSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 422 }
      );
    }

    const data = parsed.data;

    const campaign = await prisma.campaign.findUnique({
      where: { id: data.campaignId },
    });

    if (!campaign) {
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 }
      );
    }

    try {
      const driver = await prisma.driver.create({
        data: {
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          licenseNumber: data.licenseNumber,
          licenseState: data.licenseState,
          campaignId: data.campaignId,
        },
      });

      return NextResponse.json(driver, { status: 201 });
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        error.message.includes("Unique constraint")
      ) {
        return NextResponse.json(
          { error: "Driver with this email already exists in this campaign" },
          { status: 409 }
        );
      }
      throw error;
    }
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
