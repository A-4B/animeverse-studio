import { describe, expect, it } from "vitest";

import { CANON_GROUNDING_BUDGET_CHARS, renderCanonDatasetBrief } from "@/lib/adaption/dataset-brief";
import { makeContext, makeThinContext } from "../fixtures/universe-context";

describe("renderCanonDatasetBrief", () => {
  it("describes the universe by title, genre and tone", () => {
    const brief = renderCanonDatasetBrief(makeContext());

    expect(brief.universeTitle).toBe("The Clockwork Veil");
    expect(brief.prompt).toContain("The Clockwork Veil");
    expect(brief.prompt).toContain("Clockpunk mystery");
    expect(brief.prompt).toContain("Melancholic and precise");
  });

  it("embeds the saved canon as the authoritative grounding", () => {
    const brief = renderCanonDatasetBrief(makeContext());

    expect(brief.prompt).toContain("Canon grounding (authoritative)");
    expect(brief.prompt).toContain("Mira Vey");
    expect(brief.prompt).toContain("Echo Cartography");
    expect(brief.prompt).toContain("The Veil's toll");
  });

  it("states the originality and consistency constraints", () => {
    const brief = renderCanonDatasetBrief(makeContext());

    expect(brief.prompt).toContain("Never reference real-world franchises");
    expect(brief.prompt).toContain("Keep every answer original");
  });

  it("reports accurate entry counts and prompt length", () => {
    const brief = renderCanonDatasetBrief(makeContext());

    expect(brief.counts).toEqual({
      characters: 1,
      powerRules: 1,
      storyArcs: 1,
      canonFacts: 3,
    });
    expect(brief.promptChars).toBe(brief.prompt.length);
  });

  it("suggests a dataset name derived from the universe title", () => {
    const brief = renderCanonDatasetBrief(makeContext());
    expect(brief.suggestedName).toBe("The Clockwork Veil narrative dataset");
  });

  it("still produces a usable brief when the universe has almost no canon", () => {
    const brief = renderCanonDatasetBrief(makeThinContext());

    expect(brief.counts.characters).toBe(0);
    expect(brief.counts.canonFacts).toBe(0);
    expect(brief.prompt.length).toBeGreaterThan(80);
  });

  it("bounds the grounding to the requested character budget", () => {
    const budget = 400;
    const brief = renderCanonDatasetBrief(makeContext(), { groundingBudgetChars: budget });

    expect(brief.groundingBudgetChars).toBe(budget);
    const groundingStart = brief.prompt.indexOf("Canon grounding (authoritative)");
    expect(groundingStart).toBeGreaterThan(-1);
  });

  it("defaults the grounding budget to the exported constant", () => {
    const brief = renderCanonDatasetBrief(makeContext());
    expect(brief.groundingBudgetChars).toBe(CANON_GROUNDING_BUDGET_CHARS);
  });
});
