import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StoryArchitect } from "@/components/story/story-architect";
import { PageHeader } from "@/components/ui/empty-state";
import { getAiPublicStatus } from "@/lib/ai/config";
import { getUniverseShell } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function NewStoryArcPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const universe = await getUniverseShell(id);
  if (!universe) notFound();

  const aiStatus = getAiPublicStatus();

  return (
    <div className="space-y-6">
      <Link
        href={`/universe/${id}/story`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Back to story
      </Link>

      <PageHeader
        eyebrow="Story Architect"
        title="Shape a story arc"
        description="Write it yourself, or ask for an outline built from the characters and power rules already saved in this universe."
      />

      <StoryArchitect universeId={id} aiMode={aiStatus.mode} mode="create" />
    </div>
  );
}
