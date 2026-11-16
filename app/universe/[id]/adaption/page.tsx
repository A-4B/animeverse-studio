import { notFound } from "next/navigation";

import { AdaptionPanel } from "@/components/adaption/adaption-panel";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/empty-state";
import { checkAdaptionServiceHealth } from "@/lib/adaption/client";
import { getAdaptionPublicStatus } from "@/lib/adaption/config";
import { buildCanonDatasetBrief } from "@/lib/adaption/dataset-brief";
import { getUniverseShell } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function AdaptionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const universe = await getUniverseShell(id);
  if (!universe) notFound();

  const [brief, service] = await Promise.all([
    buildCanonDatasetBrief(id),
    checkAdaptionServiceHealth(),
  ]);
  const status = getAdaptionPublicStatus();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Adaption"
        title="Original narrative dataset"
        description="Turn this universe's saved canon into a structured, original narrative dataset. Adaption generates the rows; AnimeVerse Studio never invents them."
      />

      <Alert tone="info" title="What this does">
        Your premise, characters, power rules, arcs and saved canon facts are compiled into a
        &ldquo;dataset details&rdquo; brief. Adaption reads that brief and returns instruction rows —
        prompts and completions that treat your world as established canon — which you can download as
        JSONL, CSV, JSON or Parquet. You review the brief before anything is submitted.
      </Alert>

      <AdaptionPanel universeId={id} brief={brief} status={status} service={service} />
    </div>
  );
}
