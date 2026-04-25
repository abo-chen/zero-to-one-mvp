"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Truck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export interface CampaignInfo {
  id: number;
  name: string;
  source: string;
}

interface CampaignSelectorProps {
  campaigns: CampaignInfo[];
  selectedId: number | null;
}

export default function CampaignSelector({ campaigns, selectedId }: CampaignSelectorProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const selected = campaigns.find((c) => c.id === selectedId);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-3 hover:opacity-80 transition cursor-pointer"
      >
        <div className="w-9 h-9 bg-emerald-600 rounded-lg flex items-center justify-center">
          <Truck className="w-5 h-5 text-white" />
        </div>
        <div className="text-left">
          <span className="font-semibold text-gray-900">DriveFleet</span>
          {selected && (
            <span className="ml-2 text-xs text-gray-400 hidden sm:inline">
              {selected.name}
            </span>
          )}
        </div>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Select Campaign</DialogTitle>
            <DialogDescription>
              Choose a campaign to sign up under.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {campaigns.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setOpen(false);
                  router.push(`/signup?ref=${c.id}`);
                }}
                className={`w-full text-left px-4 py-3 rounded-lg border transition cursor-pointer ${
                  c.id === selectedId
                    ? "border-emerald-600 bg-emerald-50"
                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                <div className="font-medium text-gray-900 text-sm">{c.name}</div>
                <div className="text-xs text-gray-500 mt-0.5">ID: {c.id} · {c.source}</div>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
