import { describe, expect, it } from "vitest";

import {
  characterIdeasSchema,
  ideaSchema,
  loreCheckSchema,
  loreIssueSchema,
  powerSystemIdeasSchema,
  SCHEMA_BY_TASK,
  storyOutlineSchema,
  universeIdeasSchema,
} from "@/lib/ai/schemas";

describe("lenient AI result schemas", () => {
  it("fills defaults for an empty universe payload instead of failing", () => {
    const parsed = universeIdeasSchema.parse({});
    expect(parsed.headline).toBe("Suggested directions");
    expect(parsed.directions).toEqual([]);
    expect(parsed.worldRuleSuggestions).toEqual([]);
    expect(parsed.questionsToConsider).toEqual([]);
    expect(parsed.clarifyingQuestion).toBeNull();
    expect(parsed.canonNotes).toBeNull();
  });

  it("substitutes a placeholder title when an idea omits it", () => {
    const parsed = ideaSchema.parse({ title: "" });
    expect(parsed.title).toBe("Untitled idea");
    expect(parsed.detail).toBe("");
  });

  it("coerces a non-string optional field to an empty string", () => {
    const parsed = ideaSchema.parse({ title: "Keep", detail: 123 as unknown as string });
    expect(parsed.detail).toBe("");
  });

  it("keeps well-formed character concepts", () => {
    const parsed = characterIdeasSchema.parse({
      headline: "Cast",
      concepts: [{ name: "Sable Rooke", role: "Rival apprentice" }],
    });
    expect(parsed.concepts[0]?.name).toBe("Sable Rooke");
    expect(parsed.concepts[0]?.role).toBe("Rival apprentice");
    expect(parsed.concepts[0]?.goal).toBe("");
  });

  it("falls back to an empty list when balancing notes exceed the cap", () => {
    const parsed = powerSystemIdeasSchema.parse({
      balancingNotes: Array.from({ length: 12 }, (_, index) => `note ${index}`),
    });
    expect(parsed.balancingNotes).toEqual([]);
  });

  it("keeps balancing notes that stay within the cap", () => {
    const parsed = powerSystemIdeasSchema.parse({ balancingNotes: ["keep one", "keep two"] });
    expect(parsed.balancingNotes).toEqual(["keep one", "keep two"]);
  });

  it("accepts a story outline with arcs", () => {
    const parsed = storyOutlineSchema.parse({ arcs: [{ title: "Arc one" }] });
    expect(parsed.arcs[0]?.title).toBe("Arc one");
  });
});

describe("lore schemas", () => {
  it("falls back to a safe status for an unknown value", () => {
    expect(loreCheckSchema.parse({ status: "made_up" }).status).toBe("insufficient_canon");
  });

  it("falls back to possible_tension for an unknown issue type", () => {
    const parsed = loreIssueSchema.parse({});
    expect(parsed.type).toBe("possible_tension");
    expect(parsed.confidence).toBe("medium");
  });
});

describe("SCHEMA_BY_TASK", () => {
  it("maps every AI task to a schema", () => {
    expect(Object.keys(SCHEMA_BY_TASK).sort()).toEqual(["character", "power", "story", "universe"]);
  });
});
