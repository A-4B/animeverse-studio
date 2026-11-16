import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/ui/empty-state";
import { UniverseBuilder, type UniverseFormValues } from "@/components/universe/universe-builder";
import { UniverseDangerZone } from "@/components/universe/universe-danger-zone";
import { getAiPublicStatus } from "@/lib/ai/config";
import { getUniverse } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function EditUniversePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const universe = await getUniverse(id);
  if (!universe) notFound();

  const initial: UniverseFormValues = {
    title: universe.title,
    logline: universe.logline,
    genre: universe.genre,
    tone: universe.tone,
    status: universe.status,
    premise: universe.premise,
    centralConflict: universe.centralConflict,
    worldRules: universe.worldRules,
    history: universe.history,
  };

  const aiStatus = getAiPublicStatus();

  return (
    <div className="space-y-6">
      <Link
        href={`/universe/${id}`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Back to overview
      </Link>

      <PageHeader
        eyebrow="Universe builder"
        title={`Edit ${universe.title}`}
        description="Changes are saved to your local database and feed straight into future AI requests as canon context."
      />

      <UniverseBuilder mode="edit" aiMode={aiStatus.mode} universeId={id} initial={initial} />

      <UniverseDangerZone universeId={id} universeTitle={universe.title} />
    </div>
  );
}
