import { describe, expect, it } from "vitest";

import { buildCanonEntries, selectRelevantEntries, tokenize } from "@/lib/ai/retrieval";
import { makeContext } from "../fixtures/universe-context";

describe("tokenize", () => {
  it("lowercases, drops stopwords and short tokens", () => {
    expect(tokenize("The Clockwork Veil")).toEqual(["clockwork", "veil"]);
  });

  it("keeps internal apostrophes", () => {
    expect(tokenize("Mira's maps")).toContain("mira's");
  });

  it("returns [] when every token is a stopword or too short", () => {
    expect(tokenize("an a to of it")).toEqual([]);
  });

  it("returns [] for empty input", () => {
    expect(tokenize("")).toEqual([]);
  });
});

describe("buildCanonEntries", () => {
  it("flattens the universe into one searchable list", () => {
    const entries = buildCanonEntries(makeContext());
    expect(entries.length).toBe(11);
  });

  it("pins the core canon and leaves the rest unpinned", () => {
    const entries = buildCanonEntries(makeContext());
    expect(entries.filter((entry) => entry.pinned).length).toBe(5);
    expect(entries[0]?.pinned).toBe(true);
  });

  it("exposes characters, power rules, arcs and canon facts with stable ids", () => {
    const ids = buildCanonEntries(makeContext()).map((entry) => entry.id);
    expect(ids).toContain("character:c1");
    expect(ids).toContain("power:p1");
    expect(ids).toContain("story:s1");
    expect(ids).toContain("canon:f1");
  });

  it("returns nothing for a universe with no canon", () => {
    const context = makeContext();
    const empty = buildCanonEntries({
      universe: { ...context.universe, premise: "", centralConflict: "", worldRules: "", history: "" },
      characters: [],
      powerRules: [],
      storyArcs: [],
      canonFacts: [],
    });
    expect(empty).toEqual([]);
  });
});

describe("selectRelevantEntries", () => {
  it("always leads with pinned entries", () => {
    const selected = selectRelevantEntries(makeContext(), "anything at all", 3);
    expect(selected.length).toBe(3);
    expect(selected.every((item) => item.entry.pinned)).toBe(true);
  });

  it("scores an entry higher when the query shares terms with it", () => {
    const selected = selectRelevantEntries(
      makeContext(),
      "Echo Cartography distils brass vials",
      12,
    );
    const powerEntry = selected.find((item) => item.entry.id === "power:p1");
    expect(powerEntry).toBeDefined();
    expect(powerEntry?.score).toBeGreaterThan(0);
    expect(powerEntry?.matchedTerms).toContain("cartography");
  });

  it("does not change its answer between identical calls", () => {
    const first = selectRelevantEntries(makeContext(), "the veil toll", 12).map((item) => item.entry.id);
    const second = selectRelevantEntries(makeContext(), "the veil toll", 12).map((item) => item.entry.id);
    expect(first).toEqual(second);
  });
});
