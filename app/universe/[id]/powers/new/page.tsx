import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PowerForge } from "@/components/powers/power-forge";
import { PageHeader } from "@/components/ui/empty-state";
import { getAiPublicStatus } from "@/lib/ai/config";
import { getUniverseShell } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function NewPowerRulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const universe = await getUniverseShell(id);
  if (!universe) notFound();

  const aiStatus = getAiPublicStatus();

  return (
    <div className="space-y-6">
      <Link
        href={`/universe/${id}/powers`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Back to power system
      </Link>

      <PageHeader
        eyebrow="Power System Designer"
        title="Design a power rule"
        description="Define the ability, then the cost and the limits. Ask the co-creator for balanced candidates if you want a starting point."
      />

      <PowerForge universeId={id} aiMode={aiStatus.mode} mode="create" />
    </div>
  );
}
