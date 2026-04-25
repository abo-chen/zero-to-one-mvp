import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createVehicleSchema } from "@/lib/validators/vehicle";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createVehicleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 422 }
      );
    }

    const data = parsed.data;

    const driver = await prisma.driver.findUnique({
      where: { id: data.driverId },
    });

    if (!driver) {
      return NextResponse.json(
        { error: "Driver not found" },
        { status: 404 }
      );
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        driverId: data.driverId,
        make: data.make,
        model: data.model,
        year: data.year,
        insurancePolicy: data.insurancePolicy,
        insuranceExpiry: data.insuranceExpiry,
      },
    });

    return NextResponse.json(vehicle, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
