import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

export interface CampaignStats {
  id: number;
  name: string;
  source: string;
  totalSignups: number;
  completedSignups: number;
  conversionRate: number;
  signupsOverTime: { date: string; count: number }[];
}

export async function getCampaignsWithStats(
  startDate?: Date,
  endDate?: Date
): Promise<CampaignStats[]> {
  const now = new Date();
  const where: Prisma.DriverWhereInput = {};
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = startDate;
    if (endDate) where.createdAt.lte = endDate;
  }

  const campaigns = await prisma.campaign.findMany({
    where: {
      drivers: startDate || endDate ? { some: where } : undefined,
    },
    include: {
      drivers: {
        where,
        include: {
          vehicles: {
            where: { insuranceExpiry: { gt: now } },
          },
        },
      },
    },
  });

  return campaigns.map((campaign) => {
    const totalSignups = campaign.drivers.length;
    const completedSignups = campaign.drivers.filter(
      (d) => d.vehicles.length > 0
    ).length;
    const conversionRate =
      totalSignups > 0 ? completedSignups / totalSignups : 0;

    const dateMap = new Map<string, number>();
    for (const driver of campaign.drivers) {
      const dateStr = driver.createdAt.toISOString().slice(0, 10);
      dateMap.set(dateStr, (dateMap.get(dateStr) ?? 0) + 1);
    }

    const signupsOverTime = Array.from(dateMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));

    return {
      id: campaign.id,
      name: campaign.name,
      source: campaign.source,
      totalSignups,
      completedSignups,
      conversionRate: Math.round(conversionRate * 1000) / 1000,
      signupsOverTime,
    };
  });
}
