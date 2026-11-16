import { Plus, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { DeleteAction } from "@/components/ui/delete-action";
import { EmptyState, PageHeader, SectionTitle } from "@/components/ui/empty-state";
import { getUniverseShell, listCharacters } from "@/lib/db/queries";
import { formatDateTime } from "@/lib/utils/format";
import { truncate } from "@/lib/utils/text";

export const dynamic = "force-dynamic";

export default async function CharactersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [universe, characters] = await Promise.all([getUniverseShell(id), listCharacters(id)]);
  if (!universe) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Character Forge"
        title="Characters"
        description="Original cast members for this universe. Each one is stored locally and included in the assistant's context."
        actions={
          <Link href={`/universe/${id}/characters/new`} className={buttonClasses("primary", "sm")}>
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            New character
          </Link>
        }
      />

      <section>
        <SectionTitle count={characters.length}>Cast</SectionTitle>

        {characters.length === 0 ? (
          <EmptyState
            icon={<Users aria-hidden="true" className="h-6 w-6" />}
            title="No characters yet"
            description="Add your protagonist first — motivation and flaw are the two fields that make a plot move. You can also let the assistant propose concepts and apply them to the form."
            action={
              <Link
                href={`/universe/${id}/characters/new`}
                className={buttonClasses("primary", "sm")}
              >
                Create a character
              </Link>
            }
          />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {characters.map((character) => (
              <li key={character.id} className="studio-card flex flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-100">{character.name}</h3>
                  <Badge tone="violet" className="shrink-0">
                    {character.role}
                  </Badge>
                </div>
                <p className="mt-2 flex-1 text-sm text-slate-400">
                  {truncate(character.personality, 180) || "No personality recorded yet."}
                </p>
                <p className="mt-3 text-xs text-slate-500">
                  Updated {formatDateTime(character.updatedAt)}
                </p>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/5 pt-3">
                  <Link
                    href={`/universe/${id}/characters/${character.id}`}
                    className="text-sm font-medium text-violet-300 hover:text-violet-200"
                  >
                    Open sheet
                  </Link>
                  <DeleteAction
                    endpoint={`/api/characters/${character.id}`}
                    itemLabel={character.name}
                    title="Delete this character?"
                    description={`"${character.name}" will be permanently removed from this universe.`}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
