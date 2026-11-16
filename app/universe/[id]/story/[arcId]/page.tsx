import { ChevronLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonClasses } from "@/components/ui/button";
import { Card, CardHeader, FieldList } from "@/components/ui/card";
import { DeleteAction } from "@/components/ui/delete-action";
import { PageHeader } from "@/components/ui/empty-state";
import { prisma } from "@/lib/db/prisma";
import { formatDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function StoryArcDetailPage({
  params,
}: {
  params: Promise<{ id: string; arcId: string }>;
}) {
  const { id, arcId } = await params;
  const arc = await prisma.storyArc.findUnique({ where: { id: arcId } });
  if (!arc || arc.universeId !== id) notFound();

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
        eyebrow="Story arc"
        title={arc.title}
        actions={
          <>
            <Link
              href={`/universe/${id}/story/${arc.id}/edit`}
              className={buttonClasses("secondary", "sm")}
            >
              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
              Edit
            </Link>
            <DeleteAction
              endpoint={`/api/story-arcs/${arc.id}`}
              itemLabel={arc.title}
              title="Delete this story arc?"
              description={`"${arc.title}" will be permanently removed from this universe.`}
              redirectTo={`/universe/${id}/story`}
              triggerLabel="Delete"
            />
          </>
        }
      />

      <Card>
        <CardHeader
          title="Arc breakdown"
          description={`Updated ${formatDateTime(arc.updatedAt)}${arc.order > 0 ? ` · sequence position ${arc.order}` : ""}`}
        />
        <FieldList
          items={[
            { label: "Summary", value: arc.summary },
            { label: "Central conflict", value: arc.centralConflict },
            { label: "Turning point", value: arc.turningPoint },
            { label: "Ending hook", value: arc.endingHook },
          ]}
        />
      </Card>
    </div>
  );
}
