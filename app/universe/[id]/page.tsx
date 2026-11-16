import { BookOpen, MapPin, Swords, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Card, CardHeader, FieldList } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/empty-state";
import { getUniverse, getUniverseShell } from "@/lib/db/queries";
import { formatDateTime } from "@/lib/utils/format";
import { UNIVERSE_STATUS_LABELS } from "@/lib/validation/studio";

export const dynamic = "force-dynamic";

export default async function UniverseOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [universe, shell] = await Promise.all([getUniverse(id), getUniverseShell(id)]);
  if (!universe || !shell) notFound();

  const sections = [
    {
      href: `/universe/${id}/characters`,
      label: "Characters",
      count: shell._count.characters,
      icon: <Users aria-hidden="true" className="h-4 w-4" />,
      hint: "Who carries this world.",
    },
    {
      href: `/universe/${id}/powers`,
      label: "Power system",
      count: shell._count.powerRules,
      icon: <Swords aria-hidden="true" className="h-4 w-4" />,
      hint: "What abilities cost and who can stop them.",
    },
    {
      href: `/universe/${id}/story`,
      label: "Story arcs",
      count: shell._count.storyArcs,
      icon: <MapPin aria-hidden="true" className="h-4 w-4" />,
      hint: "How the conflict escalates, arc by arc.",
    },
    {
      href: `/universe/${id}/lore`,
      label: "Canon facts",
      count: shell._count.canonFacts,
      icon: <BookOpen aria-hidden="true" className="h-4 w-4" />,
      hint: "The saved truths the Lore Guardian checks against.",
    },
  ];

  return (
    <div className="space-y-6">
      <section aria-labelledby="sections-heading">
        <SectionTitle>Workspace sections</SectionTitle>
        <h2 id="sections-heading" className="sr-only">
          Workspace sections
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {sections.map((section) => (
            <li key={section.href}>
              <Link
                href={section.href}
                className="studio-card block h-full p-4 transition-colors hover:border-violet-400/30"
              >
                <span className="flex items-center gap-2 text-sm font-medium text-violet-200">
                  {section.icon}
                  {section.label}
                </span>
                <span className="mt-3 block text-2xl font-semibold text-slate-100">
                  {section.count}
                </span>
                <span className="mt-1 block text-xs text-slate-500">{section.hint}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <Card>
        <CardHeader
          title="World foundation"
          description={`Last updated ${formatDateTime(universe.updatedAt)}`}
          action={
            <Link
              href={`/universe/${id}/edit`}
              className="text-sm font-medium text-violet-300 hover:text-violet-200"
            >
              Edit
            </Link>
          }
        />
        <FieldList
          items={[
            {
              label: "Status",
              value:
                UNIVERSE_STATUS_LABELS[
                  universe.status as keyof typeof UNIVERSE_STATUS_LABELS
                ] ?? universe.status,
            },
            { label: "Genre", value: universe.genre },
            { label: "Tone", value: universe.tone },
            { label: "Logline", value: universe.logline },
            { label: "Premise", value: universe.premise },
            { label: "Central conflict", value: universe.centralConflict },
            { label: "World rules", value: universe.worldRules },
            { label: "History", value: universe.history },
          ]}
        />
      </Card>
    </div>
  );
}
