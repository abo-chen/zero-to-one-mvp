"use client";

import { useState } from "react";
import type { CampaignStats } from "@/lib/campaign-queries";
import CampaignTable from "./CampaignTable";
import SignupChart from "./SignupChart";

interface DashboardClientProps {
  campaigns: CampaignStats[];
}

export default function DashboardClient({ campaigns }: DashboardClientProps) {
  const [selectedId, setSelectedId] = useState<number | null>(
    campaigns.length > 0 ? campaigns[0].id : null
  );

  const selected = campaigns.find((c) => c.id === selectedId) ?? null;

  return (
    <>
      <div className="mb-8">
        <CampaignTable
          campaigns={campaigns}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      </div>
      <SignupChart campaign={selected} />
    </>
  );
}
