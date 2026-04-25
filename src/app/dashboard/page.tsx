import { Suspense } from "react";
import { Truck, Bell, User } from "lucide-react";
import { getCampaignsWithStats } from "@/lib/campaign-queries";
import CampaignTable from "./_components/CampaignTable";
import DateRangeFilter from "./_components/DateRangeFilter";
import SignupChart from "./_components/SignupChart";
import DashboardClient from "./_components/DashboardClient";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ startDate?: string; endDate?: string }>;
}) {
  const { startDate: startDateStr, endDate: endDateStr } = await searchParams;
  const startDate = startDateStr ? new Date(startDateStr) : undefined;
  const endDate = endDateStr ? new Date(endDateStr + "T23:59:59.999Z") : undefined;

  const campaigns = await getCampaignsWithStats(startDate, endDate);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
              <Truck className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-gray-900">DriveFleet</span>
            <span className="text-gray-300 mx-2">/</span>
            <span className="text-sm text-gray-500">Campaign Dashboard</span>
          </div>
          <div className="flex items-center gap-4">
            <button className="text-gray-500 hover:text-gray-700 transition">
              <Bell className="w-5 h-5" />
            </button>
            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
              <User className="w-4 h-4 text-gray-500" />
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Campaign Analytics</h1>
            <p className="text-sm text-gray-500 mt-1">
              Track driver acquisition across all channels
            </p>
          </div>
          <Suspense>
            <DateRangeFilter startDate={startDate} endDate={endDate} />
          </Suspense>
        </div>

        <DashboardClient campaigns={campaigns} />
      </div>
    </div>
  );
}
