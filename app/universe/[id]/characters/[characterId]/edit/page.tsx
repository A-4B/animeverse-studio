import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CharacterForge } from "@/components/characters/character-forge";
import { PageHeader } from "@/components/ui/empty-state";
import { getAiPublicStatus } from "@/lib/ai/config";
import { getCharacter } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function EditCharacterPage({
  params,
}: {
  params: Promise<{ id: string; characterId: string }>;
}) {
  const { id, characterId } = await params;
  const character = await getCharacter(characterId);
  if (!character || character.universeId !== id) notFound();

  const aiStatus = getAiPublicStatus();

  return (
    <div className="space-y-6">
      <Link
        href={`/universe/${id}/characters/${character.id}`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Back to sheet
      </Link>

      <PageHeader
        eyebrow="Character Forge"
        title={`Edit ${character.name}`}
        description="Everything here is canon once saved. The assistant will treat it as established fact in future requests."
      />

      <CharacterForge
        universeId={id}
        aiMode={aiStatus.mode}
        mode="edit"
        characterId={character.id}
        initial={{
          name: character.name,
          role: character.role,
          age: character.age,
          personality: character.personality,
          motivation: character.motivation,
          goal: character.goal,
          fearOrFlaw: character.fearOrFlaw,
          strengths: character.strengths,
          weaknesses: character.weaknesses,
          backstory: character.backstory,
          relationships: character.relationships,
          abilities: character.abilities,
          creatorNotes: character.creatorNotes,
        }}
      />
    </div>
  );
}
