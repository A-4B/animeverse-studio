import { notFound } from "next/navigation";

import { CanonFactManager, type CanonFactView } from "@/components/lore/canon-fact-manager";
import { LoreGuardian } from "@/components/lore/lore-guardian";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/empty-state";
import { getAiPublicStatus } from "@/lib/ai/config";
import { getUniverseShell, listCanonFacts } from "@/lib/db/queries";
import { formatDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function LorePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [universe, facts] = await Promise.all([getUniverseShell(id), listCanonFacts(id)]);
  if (!universe) notFound();

  const aiStatus = getAiPublicStatus();

  const view: CanonFactView[] = facts.map((fact) => ({
    id: fact.id,
    category: fact.category,
    title: fact.title,
    content: fact.content,
    sourceType: fact.sourceType,
    updatedLabel: formatDateTime(fact.updatedAt),
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Lore Guardian"
        title="Continuity control"
        description="Save the facts you consider true, then check new writing against them. The Guardian explains every flag it raises instead of silently rewriting your work."
      />

      <Alert tone="info" title="How the check works">
        Your premise, world rules, characters, abilities, power rules, story notes and saved canon facts
        are indexed. For each check, only the entries that overlap with your passage are used — a simple,
        fully transparent keyword retrieval, not embeddings. A flag is a prompt to think, never an
        automatic correction.
      </Alert>

      <LoreGuardian universeId={id} aiMode={aiStatus.mode} />

      <CanonFactManager universeId={id} facts={view} />
    </div>
  );
}
