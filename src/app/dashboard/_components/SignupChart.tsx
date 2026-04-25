"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { CampaignStats } from "@/lib/campaign-queries";

interface SignupChartProps {
  campaign: CampaignStats | null;
}

export default function SignupChart({ campaign }: SignupChartProps) {
  const { data, cumTotal, cumCompleted } = useMemo(() => {
    if (!campaign) {
      return { data: [], cumTotal: [], cumCompleted: [] };
    }

    const signups = campaign.signupsOverTime;
    const ratio =
      campaign.totalSignups > 0
        ? campaign.completedSignups / campaign.totalSignups
        : 0;

    let ct = 0;
    let cc = 0;
    const ctArr: number[] = [];
    const ccArr: number[] = [];

    const chartData = signups.map((s) => {
      const completed = Math.round(s.count * ratio);
      ct += s.count;
      cc += completed;
      ctArr.push(ct);
      ccArr.push(cc);
      return {
        date: s.date.slice(5),
        total: s.count,
        completed,
        remaining: s.count - completed,
        cumTotal: ct,
        cumCompleted: cc,
      };
    });

    return { data: chartData, cumTotal: ctArr, cumCompleted: ccArr };
  }, [campaign]);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-semibold text-gray-900">Sign-Ups Over Time</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {campaign ? campaign.name : "Select a campaign"}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-400" /> Total
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Completed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-8 h-0.5 bg-blue-600 rounded" /> Cum. Total
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-8 h-0.5 bg-emerald-600 rounded" /> Cum. Completed
          </span>
        </div>
      </div>

      {!campaign || data.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
          No sign-up data available
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
            <CartesianGrid stroke="#f3f4f6" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              yAxisId="left"
              orientation="left"
              tick={{ fontSize: 11, fill: "#6b7280" }}
              tickLine={false}
              axisLine={false}
              label={{
                value: "Cumulative",
                angle: -90,
                position: "insideLeft",
                offset: 35,
                style: { fontSize: 12, fontWeight: 500, fill: "#6b7280" },
              }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 11, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
              label={{
                value: "Daily",
                angle: 90,
                position: "insideRight",
                offset: 30,
                style: { fontSize: 12, fontWeight: 500, fill: "#9ca3af" },
              }}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 8,
                border: "1px solid #e5e7eb",
                fontSize: 12,
              }}
            />
            <Bar
              yAxisId="right"
              dataKey="completed"
              stackId="daily"
              fill="rgba(16,185,129,0.6)"
              stroke="rgba(16,185,129,0.8)"
              strokeWidth={1}
              radius={[3, 3, 0, 0]}
              name="Daily Completed"
            />
            <Bar
              yAxisId="right"
              dataKey="remaining"
              stackId="daily"
              fill="rgba(96,165,250,0.25)"
              stroke="rgba(96,165,250,0.5)"
              strokeWidth={1}
              name="Daily Total"
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="cumTotal"
              stroke="#2563eb"
              strokeWidth={2}
              dot={false}
              name="Cum. Total"
            />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="cumCompleted"
              stroke="#059669"
              strokeWidth={2}
              dot={false}
              name="Cum. Completed"
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
