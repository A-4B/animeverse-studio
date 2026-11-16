import { Plus, Sparkles } from "lucide-react";
import Link from "next/link";

import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/empty-state";
import { UniverseList, UniverseListEmpty, type UniverseSummary } from "@/components/universe/universe-list";
import { getAiPublicStatus } from "@/lib/ai/config";
import { listUniversesWithCounts } from "@/lib/db/queries";
import { formatDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

/**
 * Dashboard / landing screen.
 *
 * Doubles as the product's front door: it states the value proposition, lists
 * every saved universe with live counts, and shows a genuine empty state on a
 * fresh database. The seeded "The Clockwork Veil" universe appears here on the
 * first run so the prototype is never a blank page.
 */
export default async function DashboardPage() {
  const [universes, aiStatus] = await Promise.all([
    listUniversesWithCounts(),
    Promise.resolve(getAiPublicStatus()),
  ]);

  const summaries: UniverseSummary[] = universes.map((universe) => ({
    id: universe.id,
    title: universe.title,
    logline: universe.logline,
    genre: universe.genre,
    tone: universe.tone,
    status: universe.status,
    updatedLabel: formatDateTime(universe.updatedAt),
    counts: universe._count,
  }));

  return (
    <div className="space-y-8">
      <section className="studio-card overflow-hidden">
        <div className="bg-gradient-to-br from-violet-600/15 via-transparent to-sky-500/10 p-6 sm:p-8">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-200">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            GeNarrative Clash 2026 · Where GenAI meets human creativity
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            Build worlds. Forge characters. Keep your canon.
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
            AnimeVerse Studio is a creative workspace for original anime-inspired universes. The
            assistant proposes ideas, explains them, and checks new details against the facts you have
            saved — but you are the author. Nothing becomes canon without your say-so.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href="/universes/new" className={buttonClasses("primary")}>
              <Plus aria-hidden="true" className="h-4 w-4" />
              New universe
            </Link>
            <span className="text-xs text-slate-400">
              {aiStatus.mode === "live"
                ? `Live AI ready · ${aiStatus.providerLabel} (${aiStatus.modelLabel})`
                : "Running in demo mode — fully usable without an API key"}
            </span>
          </div>
        </div>
      </section>

      <section>
        <PageHeader
          eyebrow="Your canon"
          title="Universes"
          description={
            summaries.length === 0
              ? "Everything you save is stored locally in SQLite and survives a refresh."
              : `${summaries.length} universe${summaries.length === 1 ? "" : "s"} in progress. Everything is saved to your local database.`
          }
          actions={
            summaries.length > 0 ? (
              <Link href="/universes/new" className={buttonClasses("secondary", "sm")}>
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                New universe
              </Link>
            ) : null
          }
        />

        <div className="mt-5">
          {summaries.length === 0 ? <UniverseListEmpty /> : <UniverseList universes={summaries} />}
        </div>
      </section>
    </div>
  );
}
