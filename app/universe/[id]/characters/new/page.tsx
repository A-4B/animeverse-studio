import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CharacterForge } from "@/components/characters/character-forge";
import { PageHeader } from "@/components/ui/empty-state";
import { getAiPublicStatus } from "@/lib/ai/config";
import { getUniverseShell } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function NewCharacterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const universe = await getUniverseShell(id);
  if (!universe) notFound();

  const aiStatus = getAiPublicStatus();

  return (
    <div className="space-y-6">
      <Link
        href={`/universe/${id}/characters`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Back to characters
      </Link>

      <PageHeader
        eyebrow="Character Forge"
        title="Forge a character"
        description="Write the sheet yourself, or ask the co-creator for concepts grounded in this universe's canon and apply one to the form."
      />

      <CharacterForge universeId={id} aiMode={aiStatus.mode} mode="create" />
    </div>
  );
}
