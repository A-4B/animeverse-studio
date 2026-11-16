import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PowerForge } from "@/components/powers/power-forge";
import { PageHeader } from "@/components/ui/empty-state";
import { getAiPublicStatus } from "@/lib/ai/config";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

export default async function EditPowerRulePage({
  params,
}: {
  params: Promise<{ id: string; ruleId: string }>;
}) {
  const { id, ruleId } = await params;
  const rule = await prisma.powerRule.findUnique({ where: { id: ruleId } });
  if (!rule || rule.universeId !== id) notFound();

  const aiStatus = getAiPublicStatus();

  return (
    <div className="space-y-6">
      <Link
        href={`/universe/${id}/powers/${rule.id}`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Back to rule
      </Link>

      <PageHeader
        eyebrow="Power System Designer"
        title={`Edit ${rule.name}`}
        description="Tightening the cost or the limitations is usually what fixes a power that feels too strong."
      />

      <PowerForge
        universeId={id}
        aiMode={aiStatus.mode}
        mode="edit"
        powerRuleId={rule.id}
        initial={{
          name: rule.name,
          description: rule.description,
          origin: rule.origin,
          activation: rule.activation,
          cost: rule.cost,
          limitations: rule.limitations,
          counters: rule.counters,
          progression: rule.progression,
        }}
      />
    </div>
  );
}
