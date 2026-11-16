import { ChevronLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { UniverseTabs } from "@/components/universe/universe-tabs";
import { getUniverseShell } from "@/lib/db/queries";
import { pluralize } from "@/lib/utils/format";
import { UNIVERSE_STATUS_LABELS } from "@/lib/validation/studio";

export const dynamic = "force-dynamic";

const STATUS_TONES: Record<string, BadgeTone> = {
  draft: "neutral",
  in_development: "amber",
  ready: "emerald",
};

/**
 * Workspace shell for one universe: identity, live counts, tab navigation.
 * Renders the not-found page when the id does not resolve.
 */
export default async function UniverseLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const universe = await getUniverseShell(id);
  if (!universe) notFound();

  const statusLabel =
    UNIVERSE_STATUS_LABELS[universe.status as keyof typeof UNIVERSE_STATUS_LABELS] ?? universe.status;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
        >
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          All universes
        </Link>
      </div>

      <header className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
                {universe.title}
              </h1>
              <Badge tone={STATUS_TONES[universe.status] ?? "neutral"}>{statusLabel}</Badge>
            </div>
            <p className="mt-2 max-w-3xl text-sm text-slate-400">{universe.logline}</p>
            <p className="mt-2 text-xs text-slate-500">
              {universe.genre} · {universe.tone} · {pluralize(universe._count.characters, "character")} ·{" "}
              {pluralize(universe._count.powerRules, "power rule")} ·{" "}
              {pluralize(universe._count.storyArcs, "story arc")} ·{" "}
              {pluralize(universe._count.canonFacts, "canon fact")}
            </p>
          </div>
          <Link href={`/universe/${universe.id}/edit`} className={buttonClasses("secondary", "sm")}>
            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
            Edit universe
          </Link>
        </div>

        <UniverseTabs universeId={universe.id} />
      </header>

      {children}
    </div>
  );
}
