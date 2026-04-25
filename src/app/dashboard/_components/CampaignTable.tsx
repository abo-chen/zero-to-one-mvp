"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search } from "lucide-react";
import type { CampaignStats } from "@/lib/campaign-queries";

const SOURCE_STYLE: Record<string, string> = {
  facebook: "bg-blue-100 text-blue-700",
  google: "bg-red-100 text-red-700",
  referral: "bg-emerald-100 text-emerald-700",
};

interface CampaignTableProps {
  campaigns: CampaignStats[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export default function CampaignTable({
  campaigns,
  selectedId,
  onSelect,
}: CampaignTableProps) {
  const [query, setQuery] = useState("");
  const filtered = campaigns.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.source.includes(query.toLowerCase())
  );

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <h2 className="font-semibold text-gray-900">Campaigns</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search campaigns..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 w-64"
          />
        </div>
      </div>
      <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50 hover:bg-gray-50">
              <TableHead className="text-left text-gray-500 font-medium">
                Campaign
              </TableHead>
              <TableHead className="text-left text-gray-500 font-medium">
                Source
              </TableHead>
              <TableHead className="text-right text-gray-500 font-medium">
                Total Sign-Ups
              </TableHead>
              <TableHead className="text-right text-gray-500 font-medium">
                Completed
              </TableHead>
              <TableHead className="text-right text-gray-500 font-medium">
                Conversion
              </TableHead>
              <TableHead className="text-center text-gray-500 font-medium">
                Trend
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center text-gray-400 py-8"
                >
                  No campaigns found
                </TableCell>
              </TableRow>
            )}
            {filtered.map((c) => {
              const rate = (c.conversionRate * 100).toFixed(1);
              const rateNum = parseFloat(rate);
              const barColor =
                rateNum >= 60
                  ? "bg-emerald-500"
                  : rateNum >= 40
                    ? "bg-amber-500"
                    : "bg-red-500";
              const isSelected = c.id === selectedId;

              return (
                <TableRow
                  key={c.id}
                  className={`border-t border-gray-100 hover:bg-emerald-50 transition cursor-pointer ${isSelected ? "bg-emerald-50 ring-1 ring-inset ring-emerald-200" : ""}`}
                  onClick={() => onSelect(c.id)}
                >
                  <TableCell className="px-6 py-4">
                    <div className="font-medium text-gray-900">{c.name}</div>
                  </TableCell>
                  <TableCell className="px-6 py-4">
                    <Badge
                      variant="secondary"
                      className={SOURCE_STYLE[c.source] ?? ""}
                    >
                      {c.source}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-6 py-4 text-right font-medium text-gray-900">
                    {c.totalSignups}
                  </TableCell>
                  <TableCell className="px-6 py-4 text-right font-medium text-gray-900">
                    {c.completedSignups}
                  </TableCell>
                  <TableCell className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${barColor} rounded-full`}
                          style={{ width: `${rate}%` }}
                        />
                      </div>
                      <span className="font-medium text-gray-900">
                        {rate}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="px-6 py-4 text-center">
                    <Sparkline data={c.signupsOverTime} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function Sparkline({ data }: { data: { date: string; count: number }[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const last7 = data.slice(-7).map((d) => d.count);
    if (last7.length < 2) return;

    const max = Math.max(...last7);
    const w = 80;
    const h = 28;
    const step = w / (last7.length - 1);

    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    last7.forEach((v, j) => {
      const x = j * step;
      const y = h - (v / max) * 24 - 2;
      j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
  }, [data]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <canvas ref={canvasRef} width={80} height={28} className="inline-block" />
  );
}
