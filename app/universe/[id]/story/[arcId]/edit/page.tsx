import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StoryArchitect } from "@/components/story/story-architect";
import { PageHeader } from "@/components/ui/empty-state";
import { getAiPublicStatus } from "@/lib/ai/config";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

export default async function EditStoryArcPage({
  params,
}: {
  params: Promise<{ id: string; arcId: string }>;
}) {
  const { id, arcId } = await params;
  const arc = await prisma.storyArc.findUnique({ where: { id: arcId } });
  if (!arc || arc.universeId !== id) notFound();

  const aiStatus = getAiPublicStatus();

  return (
    <div className="space-y-6">
      <Link
        href={`/universe/${id}/story/${arc.id}`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Back to arc
      </Link>

      <PageHeader
        eyebrow="Story Architect"
        title={`Edit ${arc.title}`}
        description="Changes here immediately become canon for future Lore Guardian checks."
      />

      <StoryArchitect
        universeId={id}
        aiMode={aiStatus.mode}
        mode="edit"
        arcId={arc.id}
        initial={{
          title: arc.title,
          summary: arc.summary,
          centralConflict: arc.centralConflict,
          turningPoint: arc.turningPoint,
          endingHook: arc.endingHook,
          order: String(arc.order),
        }}
      />
    </div>
  );
}
