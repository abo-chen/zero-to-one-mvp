"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DateRangeFilterProps {
  startDate?: Date;
  endDate?: Date;
}

export default function DateRangeFilter({
  startDate: initialStart,
  endDate: initialEnd,
}: DateRangeFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [from, setFrom] = useState(
    initialStart ? format(initialStart, "yyyy-MM-dd") : ""
  );
  const [to, setTo] = useState(
    initialEnd ? format(initialEnd, "yyyy-MM-dd") : ""
  );

  function apply() {
    const params = new URLSearchParams(searchParams.toString());
    if (from) params.set("startDate", from);
    else params.delete("startDate");
    if (to) params.set("endDate", to);
    else params.delete("endDate");
    router.push(`/dashboard?${params.toString()}`);
  }

  function clear() {
    setFrom("");
    setTo("");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("startDate");
    params.delete("endDate");
    router.push(`/dashboard`);
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>
      <span className="text-gray-400 text-sm">to</span>
      <div className="relative">
        <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>
      <Button onClick={apply} size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">
        Apply
      </Button>
      {(from || to) && (
        <button
          onClick={clear}
          className="text-gray-400 hover:text-gray-600 transition"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
