import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import SignUpForm from "./_components/SignUpForm";
import CampaignSelector from "./_components/CampaignSelector";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const { ref } = await searchParams;
  const campaignId = ref ? parseInt(ref, 10) : null;

  const campaigns = await prisma.campaign.findMany({
    select: { id: true, name: true, source: true },
    orderBy: { id: "asc" },
  });

  if (campaignId) {
    const campaign = campaigns.find((c) => c.id === campaignId);
    if (!campaign) {
      redirect("/signup");
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="max-w-md mx-auto w-full min-h-screen flex flex-col">
        <header className="bg-white border-b border-gray-200 px-4 py-4 flex items-center gap-3">
          <CampaignSelector
            campaigns={campaigns}
            selectedId={campaignId ?? campaigns[0]?.id ?? null}
          />
        </header>

        <div className="bg-white px-4 pb-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-medium text-gray-700">
              Step 1 of 2
            </span>
          </div>
          <div className="flex gap-2">
            <div className="h-1.5 rounded-full bg-emerald-600 flex-1" />
            <div className="h-1.5 rounded-full bg-gray-200 flex-1" />
          </div>
        </div>

        <div className="flex-1 px-4 py-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Driver Sign-Up</h1>
          <p className="text-gray-500 mb-8">
            Tell us about yourself to get started.
          </p>
          <SignUpForm campaignId={campaignId} />
        </div>
      </div>
    </div>
  );
}
