import { NotFoundError } from "@/lib/api/http";
import { prisma } from "@/lib/db/prisma";
import type { CanonEntry, ScoredEntry } from "@/lib/ai/retrieval";
import type { UniverseContext } from "@/lib/ai/types";
import { compactBlock } from "@/lib/utils/text";

/** Loads everything the AI layer is allowed to see for one universe. */
export async function loadUniverseContext(universeId: string): Promise<UniverseContext> {
  const universe = await prisma.universe.findUnique({
    where: { id: universeId },
    include: {
      characters: { orderBy: { createdAt: "asc" } },
      powerRules: { orderBy: { createdAt: "asc" } },
      storyArcs: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      canonFacts: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!universe) {
    throw new NotFoundError("That universe no longer exists.");
  }

  return {
    universe: {
      id: universe.id,
      title: universe.title,
      logline: universe.logline,
      genre: universe.genre,
      tone: universe.tone,
      status: universe.status,
      premise: universe.premise,
      centralConflict: universe.centralConflict,
      worldRules: universe.worldRules,
      history: universe.history,
    },
    characters: universe.characters.map((character) => ({
      id: character.id,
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
    })),
    powerRules: universe.powerRules.map((rule) => ({
      id: rule.id,
      name: rule.name,
      description: rule.description,
      origin: rule.origin,
      activation: rule.activation,
      cost: rule.cost,
      limitations: rule.limitations,
      counters: rule.counters,
      progression: rule.progression,
    })),
    storyArcs: universe.storyArcs.map((arc) => ({
      id: arc.id,
      title: arc.title,
      summary: arc.summary,
      centralConflict: arc.centralConflict,
      turningPoint: arc.turningPoint,
      endingHook: arc.endingHook,
      order: arc.order,
    })),
    canonFacts: universe.canonFacts.map((fact) => ({
      id: fact.id,
      category: fact.category,
      title: fact.title,
      content: fact.content,
      sourceType: fact.sourceType,
    })),
  };
}

export interface ContextRenderOptions {
  /** Rough character budget for the rendered canon block. */
  maxChars?: number;
  /** Restrict which sections travel with the request. */
  include?: Array<"universe" | "characters" | "powers" | "story" | "canonFacts">;
}

const SECTION_BUDGETS = {
  universe: 1_600,
  characters: 2_000,
  powers: 1_600,
  story: 1_200,
  canonFacts: 1_400,
} as const;

/**
 * Renders the universe as compact, clearly delimited text for the prompt.
 * Budgets keep a single request bounded even for large universes.
 */
export function renderContextForPrompt(
  context: UniverseContext,
  options: ContextRenderOptions = {},
): string {
  const include = options.include ?? ["universe", "characters", "powers", "story", "canonFacts"];
  const scale = options.maxChars
    ? Math.min(1, options.maxChars / 7_800)
    : 1;
  const budget = (key: keyof typeof SECTION_BUDGETS) =>
    Math.max(300, Math.round(SECTION_BUDGETS[key] * scale));

  const blocks: string[] = [];
  const { universe } = context;

  if (include.includes("universe")) {
    blocks.push(
      [
        "## UNIVERSE",
        `Title: ${universe.title}`,
        `Logline: ${universe.logline}`,
        `Genre: ${universe.genre}`,
        `Tone: ${universe.tone}`,
        `Status: ${universe.status}`,
        `Premise: ${compactBlock(universe.premise, Math.round(budget("universe") * 0.4))}`,
        universe.centralConflict ? `Central conflict: ${universe.centralConflict}` : "",
        "World rules:",
        compactBlock(universe.worldRules, Math.round(budget("universe") * 0.35)),
        universe.history ? `History: ${compactBlock(universe.history, Math.round(budget("universe") * 0.25))}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }

  if (include.includes("characters")) {
    const perCharacter = context.characters.length
      ? Math.max(200, Math.floor(budget("characters") / context.characters.length))
      : 0;
    blocks.push(
      [
        "## CHARACTERS",
        context.characters.length === 0
          ? "(none saved yet)"
          : context.characters
              .map((character) =>
                [
                  `### ${character.name} - ${character.role}`,
                  compactBlock(
                    [
                      character.age ? `Age: ${character.age}` : "",
                      `Personality: ${character.personality}`,
                      `Motivation: ${character.motivation}`,
                      `Goal: ${character.goal}`,
                      character.fearOrFlaw ? `Fear or flaw: ${character.fearOrFlaw}` : "",
                      character.strengths ? `Strengths: ${character.strengths}` : "",
                      character.weaknesses ? `Weaknesses: ${character.weaknesses}` : "",
                      character.abilities ? `Abilities: ${character.abilities}` : "",
                      character.relationships ? `Relationships: ${character.relationships}` : "",
                      character.backstory ? `Backstory: ${character.backstory}` : "",
                    ]
                      .filter(Boolean)
                      .join("\n"),
                    perCharacter,
                  ),
                ].join("\n"),
              )
              .join("\n"),
      ].join("\n"),
    );
  }

  if (include.includes("powers")) {
    const perRule = context.powerRules.length
      ? Math.max(200, Math.floor(budget("powers") / context.powerRules.length))
      : 0;
    blocks.push(
      [
        "## POWER SYSTEM RULES",
        context.powerRules.length === 0
          ? "(none saved yet)"
          : context.powerRules
              .map((rule) =>
                [
                  `### ${rule.name}`,
                  compactBlock(
                    [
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
                    perRule,
                  ),
                ].join("\n"),
              )
              .join("\n"),
      ].join("\n"),
    );
  }

  if (include.includes("story")) {
    blocks.push(
      [
        "## STORY ARCS",
        context.storyArcs.length === 0
          ? "(none saved yet)"
          : context.storyArcs
              .map((arc) =>
                [
                  `### Arc ${arc.order}: ${arc.title}`,
                  compactBlock(
                    [
                      arc.summary,
                      arc.centralConflict ? `Central conflict: ${arc.centralConflict}` : "",
                      arc.turningPoint ? `Turning point: ${arc.turningPoint}` : "",
                      arc.endingHook ? `Ending hook: ${arc.endingHook}` : "",
                    ]
                      .filter(Boolean)
                      .join("\n"),
                    Math.max(220, Math.floor(budget("story") / context.storyArcs.length)),
                  ),
                ].join("\n"),
              )
              .join("\n"),
      ].join("\n"),
    );
  }

  if (include.includes("canonFacts")) {
    blocks.push(
      [
        "## SAVED CANON FACTS",
        context.canonFacts.length === 0
          ? "(none saved yet)"
          : context.canonFacts
              .map(
                (fact) =>
                  `- [${fact.category}] ${fact.title}: ${compactBlock(fact.content, 300)}${
                    fact.sourceType === "ai_suggestion" ? " (creator-approved AI suggestion)" : ""
                  }`,
              )
              .join("\n"),
      ].join("\n"),
    );
  }

  return blocks.join("\n\n");
}

/** Numbered index so the model can cite facts back to the creator precisely. */
export function renderCanonIndex(entries: ScoredEntry[] | CanonEntry[]): string {
  const list = entries.map((item) => ("entry" in item ? item.entry : item));
  if (list.length === 0) return "(no canon entries available)";
  return list
    .map((entry, index) => `${index + 1}. [${entry.category}] ${entry.title} :: ${compactBlock(entry.content, 220)}`)
    .join("\n");
}
