import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";
import { Truck } from "lucide-react";
import VehicleRegistrationForm from "./_components/VehicleRegistrationForm";

export default async function VehicleRegistrationPage({
  searchParams,
}: {
  searchParams: Promise<{ driverId?: string }>;
}) {
  const { driverId } = await searchParams;
  const id = driverId ? parseInt(driverId, 10) : null;

  if (!id) {
    redirect("/signup");
  }

  const driver = await prisma.driver.findUnique({
    where: { id },
    include: { campaign: true },
  });

  if (!driver) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="max-w-md mx-auto w-full min-h-screen flex flex-col">
        <header className="bg-white border-b border-gray-200 px-4 py-4 flex items-center gap-3">
          <div className="w-9 h-9 bg-emerald-600 rounded-lg flex items-center justify-center">
            <Truck className="w-5 h-5 text-white" />
          </div>
          <span className="font-semibold text-gray-900">DriveFleet</span>
        </header>

        <div className="bg-white px-4 pb-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-medium text-gray-700">Step 2 of 2</span>
          </div>
          <div className="flex gap-2">
            <div className="h-1.5 rounded-full bg-emerald-600 flex-1" />
            <div className="h-1.5 rounded-full bg-emerald-600 flex-1" />
          </div>
        </div>

        <div className="flex-1 px-4 py-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Register Your Vehicle</h1>
          <p className="text-gray-500 mb-8">Add your vehicle details to complete sign-up.</p>
          <VehicleRegistrationForm driverId={id} />
        </div>
      </div>
    </div>
  );
}
