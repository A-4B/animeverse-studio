import { loadUniverseContext, renderContextForPrompt } from "@/lib/ai/context";
import type { AdaptionCanonBrief } from "@/lib/adaption/types";
import type { UniverseContext } from "@/lib/ai/types";
import { truncate } from "@/lib/utils/text";

/**
 * Turns a universe's saved canon into the free-text "Dataset Details" brief
 * that Adaption's `datasets.invent` uses to select and generate rows.
 *
 * This is the integration's join point: the creator's own world-building work
 * is what the generated dataset is grounded in, so the rows are original and
 * internally consistent rather than generic.
 */

/** Character budget for the canon grounding embedded in the brief. */
export const CANON_GROUNDING_BUDGET_CHARS = 6_000;

/** Name length the bridge accepts for a dataset. */
const MAX_NAME_CHARS = 120;

export function suggestedDatasetName(universeTitle: string): string {
  return truncate(`${universeTitle} narrative dataset`, MAX_NAME_CHARS);
}

/**
 * Pure renderer, so the brief can be unit-tested without touching Prisma.
 */
export function renderCanonDatasetBrief(
  context: UniverseContext,
  options: { groundingBudgetChars?: number } = {},
): AdaptionCanonBrief {
  const budget = options.groundingBudgetChars ?? CANON_GROUNDING_BUDGET_CHARS;
  const grounding = renderContextForPrompt(context, { maxChars: budget });
  const { universe } = context;

  const prompt = [
    `Original narrative dataset for the anime-inspired universe "${universe.title}" (genre: ${universe.genre}; tone: ${universe.tone}).`,
    "",
    "Goal: produce rows that treat this universe as established canon, so the resulting data can teach a model to answer questions, write scenes and reason about its rules without contradicting them.",
    "",
    "Row content (instruction dataset: one prompt/completion pair per row)",
    `- prompts: creator-style requests about this universe, such as "Write a short in-universe scene in which <character> ...", "Explain how <power rule> works and what it costs", "What would <character> do if ...", "Summarise arc <n> from <character>'s point of view".`,
    "- completions: fully written, in-voice answers that obey the world rules, power costs, limitations and counters given below.",
    "",
    "Hard constraints",
    "- Only use the characters, places, factions, power rules and events named in the canon grounding.",
    "- Never reference real-world franchises, studios or trademarked characters.",
    "- Keep power mechanics consistent with the stated origin, activation condition, cost, limitation and counter.",
    "- Keep every answer original: do not quote or paraphrase any existing published work.",
    "- Write in the universe's established tone.",
    "",
    "Canon grounding (authoritative)",
    grounding,
  ].join("\n");

  return {
    suggestedName: suggestedDatasetName(universe.title),
    prompt,
    universeTitle: universe.title,
    counts: {
      characters: context.characters.length,
      powerRules: context.powerRules.length,
      storyArcs: context.storyArcs.length,
      canonFacts: context.canonFacts.length,
    },
    promptChars: prompt.length,
    groundingBudgetChars: budget,
  };
}

/** Loads the universe from the database and renders its brief. */
export async function buildCanonDatasetBrief(universeId: string): Promise<AdaptionCanonBrief> {
  const context = await loadUniverseContext(universeId);
  return renderCanonDatasetBrief(context);
}
