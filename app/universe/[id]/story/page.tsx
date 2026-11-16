import { MapPin, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { DeleteAction } from "@/components/ui/delete-action";
import { EmptyState, PageHeader, SectionTitle } from "@/components/ui/empty-state";
import { getUniverseShell, listStoryArcs } from "@/lib/db/queries";
import { formatDateTime } from "@/lib/utils/format";
import { truncate } from "@/lib/utils/text";

export const dynamic = "force-dynamic";

export default async function StoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [universe, arcs] = await Promise.all([getUniverseShell(id), listStoryArcs(id)]);
  if (!universe) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Story Architect"
        title="Story arcs"
        description="The escalating sequence of conflicts for this universe, in order."
        actions={
          <Link href={`/universe/${id}/story/new`} className={buttonClasses("primary", "sm")}>
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            New arc
          </Link>
        }
      />

      <section>
        <SectionTitle count={arcs.length}>Arc sequence</SectionTitle>

        {arcs.length === 0 ? (
          <EmptyState
            icon={<MapPin aria-hidden="true" className="h-6 w-6" />}
            title="No story arcs yet"
            description="Sketch the first arc: who wants what, what blocks them, and what changes by the end. The co-creator can outline options grounded in your characters and power rules."
            action={
              <Link href={`/universe/${id}/story/new`} className={buttonClasses("primary", "sm")}>
                Create a story arc
              </Link>
            }
          />
        ) : (
          <ol className="space-y-4">
            {arcs.map((arc, index) => (
              <li key={arc.id} className="studio-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-sm font-semibold text-violet-200">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-100">{arc.title}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Updated {formatDateTime(arc.updatedAt)}
                        {arc.order > 0 ? ` · sequence position ${arc.order}` : ""}
                      </p>
                    </div>
                  </div>
                  <Badge tone="violet" className="shrink-0">
                    Arc {index + 1}
                  </Badge>
                </div>

                <p className="mt-3 text-sm text-slate-300">{truncate(arc.summary, 300)}</p>

                {arc.turningPoint ? (
                  <p className="mt-2 text-sm text-slate-400">
                    <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Turning point:{" "}
                    </span>
                    {truncate(arc.turningPoint, 200)}
                  </p>
                ) : null}

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/5 pt-3">
                  <Link
                    href={`/universe/${id}/story/${arc.id}`}
                    className="text-sm font-medium text-violet-300 hover:text-violet-200"
                  >
                    Open arc
                  </Link>
                  <DeleteAction
                    endpoint={`/api/story-arcs/${arc.id}`}
                    itemLabel={arc.title}
                    title="Delete this story arc?"
                    description={`"${arc.title}" will be permanently removed from this universe.`}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
