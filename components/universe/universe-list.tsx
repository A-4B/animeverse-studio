"use client";

import { ArrowRight, Layers } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Badge, type BadgeTone } from "@/components/ui/badge";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { deleteJson } from "@/lib/client/api";
import { pluralize } from "@/lib/utils/format";
import { UNIVERSE_STATUS_LABELS } from "@/lib/validation/studio";

export interface UniverseSummary {
  id: string;
  title: string;
  logline: string;
  genre: string;
  tone: string;
  status: string;
  updatedLabel: string;
  counts: { characters: number; powerRules: number; storyArcs: number; canonFacts: number };
}

const STATUS_TONES: Record<string, BadgeTone> = {
  draft: "neutral",
  in_development: "amber",
  ready: "emerald",
};

function statusLabel(status: string): string {
  return UNIVERSE_STATUS_LABELS[status as keyof typeof UNIVERSE_STATUS_LABELS] ?? status;
}

export function UniverseList({ universes }: { universes: UniverseSummary[] }) {
  const router = useRouter();

  async function remove(id: string) {
    await deleteJson(`/api/universes/${id}`);
    router.refresh();
  }

  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {universes.map((universe) => (
        <li key={universe.id} className="studio-card flex flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-slate-100">{universe.title}</h3>
              <p className="mt-1 text-xs text-slate-500">
                {universe.genre} · {universe.tone}
              </p>
            </div>
            <Badge tone={STATUS_TONES[universe.status] ?? "neutral"} className="shrink-0">
              {statusLabel(universe.status)}
            </Badge>
          </div>

          <p className="prose-lines mt-3 flex-1 text-sm text-slate-400">{universe.logline}</p>

          <div className="mt-4 flex flex-wrap gap-1.5 text-xs text-slate-400">
            <span className="rounded-md bg-white/5 px-2 py-0.5">
              {pluralize(universe.counts.characters, "character")}
            </span>
            <span className="rounded-md bg-white/5 px-2 py-0.5">
              {pluralize(universe.counts.powerRules, "power rule")}
            </span>
            <span className="rounded-md bg-white/5 px-2 py-0.5">
              {pluralize(universe.counts.storyArcs, "story arc")}
            </span>
            <span className="rounded-md bg-white/5 px-2 py-0.5">
              {pluralize(universe.counts.canonFacts, "canon fact")}
            </span>
          </div>

          <p className="mt-3 text-xs text-slate-500">Updated {universe.updatedLabel}</p>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/5 pt-4">
            <Link
              href={`/universe/${universe.id}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-300 hover:text-violet-200"
            >
              Open workspace
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
            <ConfirmDeleteButton
              itemLabel={universe.title}
              title="Delete this universe?"
              description={`"${universe.title}" and all of its characters, power rules, story arcs and canon facts will be permanently removed. This cannot be undone.`}
              onConfirm={() => remove(universe.id)}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Empty state shown when the creator has not started any universe yet. */
export function UniverseListEmpty() {
  return (
    <div className="rounded-xl border border-dashed border-white/10 bg-ink-900/40 px-6 py-12 text-center">
      <Layers aria-hidden="true" className="mx-auto h-7 w-7 text-violet-300" />
      <p className="mt-3 text-base font-medium text-slate-100">No universes yet</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
        Start with a title, a logline and one world rule. Characters, power systems and story arcs come
        next — and the assistant will build on whatever you save.
      </p>
      <Link
        href="/universes/new"
        className="mt-5 inline-flex h-10 items-center rounded-lg bg-violet-600 px-4 text-sm font-medium text-white hover:bg-violet-500"
      >
        Create your first universe
      </Link>
    </div>
  );
}
