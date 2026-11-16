import { ChevronLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardHeader, FieldList } from "@/components/ui/card";
import { DeleteAction } from "@/components/ui/delete-action";
import { PageHeader } from "@/components/ui/empty-state";
import { getCharacter } from "@/lib/db/queries";
import { formatDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function CharacterDetailPage({
  params,
}: {
  params: Promise<{ id: string; characterId: string }>;
}) {
  const { id, characterId } = await params;
  const character = await getCharacter(characterId);
  if (!character || character.universeId !== id) notFound();

  return (
    <div className="space-y-6">
      <Link
        href={`/universe/${id}/characters`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Back to characters
      </Link>

      <PageHeader
        eyebrow="Character sheet"
        title={character.name}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Badge tone="violet">{character.role}</Badge>
            {character.age ? <span className="text-xs text-slate-400">Age {character.age}</span> : null}
          </span>
        }
        actions={
          <>
            <Link
              href={`/universe/${id}/characters/${character.id}/edit`}
              className={buttonClasses("secondary", "sm")}
            >
              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
              Edit
            </Link>
            <DeleteAction
              endpoint={`/api/characters/${character.id}`}
              itemLabel={character.name}
              title="Delete this character?"
              description={`"${character.name}" will be permanently removed from ${character.universe.title}.`}
              redirectTo={`/universe/${id}/characters`}
              triggerLabel="Delete"
            />
          </>
        }
      />

      <Card>
        <CardHeader title="Core" description={`Updated ${formatDateTime(character.updatedAt)}`} />
        <FieldList
          items={[
            { label: "Personality", value: character.personality },
            { label: "Motivation", value: character.motivation },
            { label: "Goal", value: character.goal },
            { label: "Fear or flaw", value: character.fearOrFlaw },
            { label: "Strengths", value: character.strengths },
            { label: "Weaknesses", value: character.weaknesses },
          ]}
        />
      </Card>

      <Card>
        <CardHeader title="Background and ties" />
        <FieldList
          items={[
            { label: "Backstory", value: character.backstory },
            { label: "Relationships", value: character.relationships },
            { label: "Abilities", value: character.abilities },
            { label: "Creator notes", value: character.creatorNotes },
          ]}
        />
      </Card>
    </div>
  );
}
