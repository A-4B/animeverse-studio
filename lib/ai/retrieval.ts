import type { UniverseContext } from "@/lib/ai/types";
import { compactBlock, toLines } from "@/lib/utils/text";

/**
 * Transparent, explainable canon index.
 *
 * This is deliberately keyword-overlap scoring, NOT embeddings or a vector
 * store. Advanced retrieval (embeddings + vector search) is documented as
 * offline-sprint work in docs/SPRINT_BACKLOG.md. Keeping v1 simple means the
 * creator can always see exactly which canon fact was used.
 */

export interface CanonEntry {
  id: string;
  category: string;
  title: string;
  content: string;
  sourceType: string;
  /** Core facts that should always travel with the request. */
  pinned: boolean;
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "they", "them", "their", "there",
  "then", "than", "when", "what", "which", "while", "who", "whom", "whose", "was", "were", "are",
  "is", "be", "been", "being", "has", "have", "had", "does", "did", "doing", "but", "not", "you",
  "your", "his", "her", "its", "our", "out", "about", "after", "before", "over", "under", "again",
  "because", "would", "could", "should", "will", "shall", "can", "may", "might", "must", "she",
  "he", "it", "as", "at", "by", "in", "of", "on", "or", "to", "an", "a", "if", "so", "no", "yes",
]);

export function tokenize(text: string): string[] {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^['-]+|['-]+$/g, ""))
    .filter((token) => token.length >= 3 && !STOPWORDS.has(token));
}

/**
 * Flattens the universe into a single searchable list of canon facts, so the
 * Lore Guardian can cite a character, a power rule or a manual canon entry
 * through one uniform shape.
 */
export function buildCanonEntries(context: UniverseContext): CanonEntry[] {
  const entries: CanonEntry[] = [];
  const { universe } = context;

  entries.push({
    id: `universe:${universe.id}:premise`,
    category: "world_rule",
    title: `${universe.title} - premise`,
    content: universe.premise,
    sourceType: "universe",
    pinned: true,
  });

  if (universe.centralConflict) {
    entries.push({
      id: `universe:${universe.id}:conflict`,
      category: "story",
      title: `${universe.title} - central conflict`,
      content: universe.centralConflict,
      sourceType: "universe",
      pinned: true,
    });
  }

  toLines(universe.worldRules).forEach((rule, index) => {
    entries.push({
      id: `universe:${universe.id}:rule:${index}`,
      category: "world_rule",
      title: `${universe.title} - world rule ${index + 1}`,
      content: rule,
      sourceType: "universe",
      pinned: index < 6,
    });
  });

  if (universe.history) {
    entries.push({
      id: `universe:${universe.id}:history`,
      category: "history",
      title: `${universe.title} - history`,
      content: universe.history,
      sourceType: "universe",
      pinned: true,
    });
  }

  for (const character of context.characters) {
    entries.push({
      id: `character:${character.id}`,
      category: "character",
      title: character.name,
      content: [
        `Role: ${character.role}`,
        character.age ? `Age: ${character.age}` : "",
        `Personality: ${character.personality}`,
        `Motivation: ${character.motivation}`,
        `Goal: ${character.goal}`,
        character.fearOrFlaw ? `Fear or flaw: ${character.fearOrFlaw}` : "",
        character.strengths ? `Strengths: ${character.strengths}` : "",
        character.weaknesses ? `Weaknesses: ${character.weaknesses}` : "",
        character.abilities ? `Abilities: ${character.abilities}` : "",
        character.relationships ? `Relationships: ${character.relationships}` : "",
        character.backstory ? `Backstory: ${compactBlock(character.backstory, 400)}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      sourceType: "character",
      pinned: false,
    });
  }

  for (const rule of context.powerRules) {
    entries.push({
      id: `power:${rule.id}`,
      category: "power",
      title: `Power rule: ${rule.name}`,
      content: [
        rule.description,
        rule.origin ? `Origin: ${rule.origin}` : "",
        `Activation: ${rule.activation}`,
        `Cost: ${rule.cost}`,
        `Limitations: ${rule.limitations}`,
        rule.counters ? `Counters: ${rule.counters}` : "",
        rule.progression ? `Progression: ${rule.progression}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      sourceType: "power",
      pinned: false,
    });
  }

  for (const arc of context.storyArcs) {
    entries.push({
      id: `story:${arc.id}`,
      category: "story",
      title: `Story arc ${arc.order}: ${arc.title}`,
      content: [
        arc.summary,
        arc.centralConflict ? `Central conflict: ${arc.centralConflict}` : "",
        arc.turningPoint ? `Turning point: ${arc.turningPoint}` : "",
        arc.endingHook ? `Ending hook: ${arc.endingHook}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      sourceType: "story",
      pinned: false,
    });
  }

  for (const fact of context.canonFacts) {
    entries.push({
      id: `canon:${fact.id}`,
      category: fact.category,
      title: fact.title,
      content: fact.content,
      sourceType: fact.sourceType,
      pinned: false,
    });
  }

  return entries.filter((entry) => entry.content.trim().length > 0);
}

export interface ScoredEntry {
  entry: CanonEntry;
  score: number;
  matchedTerms: string[];
}

export function selectRelevantEntries(
  context: UniverseContext,
  proposedText: string,
  limit = 12,
): ScoredEntry[] {
  const entries = buildCanonEntries(context);
  const queryTerms = new Set(tokenize(proposedText));

  const scored: ScoredEntry[] = entries.map((entry) => {
    const entryTerms = new Set(tokenize(`${entry.title} ${entry.content}`));
    const matchedTerms = [...queryTerms].filter((term) => entryTerms.has(term));
    const titleTerms = new Set(tokenize(entry.title));
    const titleHits = matchedTerms.filter((term) => titleTerms.has(term)).length;
    return {
      entry,
      score: matchedTerms.length + titleHits * 2,
      matchedTerms,
    };
  });

  const pinned = scored.filter((item) => item.entry.pinned);
  const rest = scored
    .filter((item) => !item.entry.pinned)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title));

  const selected: ScoredEntry[] = [...pinned.slice(0, limit)];
  for (const item of rest) {
    if (selected.length >= limit) break;
    if (item.score === 0) continue;
    selected.push(item);
  }

  // If keyword matching found nothing at all, still give the model the core
  // canon so it can answer "insufficient canon" honestly instead of guessing.
  if (selected.length === 0) return pinned.slice(0, limit);

  return selected;
}
