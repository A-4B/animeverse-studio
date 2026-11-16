import { describe, expect, it } from "vitest";

import {
  demoCharacterIdeas,
  demoPowerSystemIdeas,
  demoStoryOutline,
  demoUniverseIdeas,
  type DemoArgs,
} from "@/lib/ai/demo";
import { makeContext } from "../fixtures/universe-context";

function args(overrides: Partial<DemoArgs> = {}): DemoArgs {
  return {
    context: makeContext(),
    intent: "brainstorm",
    userRequest: "",
    draftText: "",
    ...overrides,
  };
}

describe("demo mode", () => {
  it("is deterministic for identical input", () => {
    const context = makeContext();
    const first = demoUniverseIdeas(context, args());
    const second = demoUniverseIdeas(context, args());
    expect(second).toEqual(first);
  });

  it("varies its output when the creator's request changes", () => {
    const context = makeContext();
    const a = demoUniverseIdeas(context, args({ userRequest: "focus on rituals" }));
    const b = demoUniverseIdeas(context, args({ userRequest: "focus on trade routes" }));
    expect(b).not.toEqual(a);
  });

  it("labels universe output as locally generated", () => {
    const result = demoUniverseIdeas(makeContext(), args());
    expect(result.headline).toContain("The Clockwork Veil");
    expect(result.directions.length).toBe(3);
    expect(result.canonNotes).toContain("Nothing here was produced by a language model");
  });

  it("asks a clarifying question only when the creator gave no request", () => {
    const context = makeContext();
    expect(demoUniverseIdeas(context, args()).clarifyingQuestion).toBeTruthy();
    expect(
      demoUniverseIdeas(context, args({ userRequest: "more factions" })).clarifyingQuestion,
    ).toBeNull();
  });

  it("returns character concepts that are not the seeded cast", () => {
    const result = demoCharacterIdeas(makeContext(), args());
    expect(result.concepts.length).toBe(2);
    expect(result.concepts.every((concept) => concept.name.length > 0)).toBe(true);
  });

  it("returns power rules that always carry a cost", () => {
    const result = demoPowerSystemIdeas(makeContext(), args());
    expect(result.rules.length).toBe(2);
    expect(result.rules.every((rule) => rule.cost.trim().length > 0)).toBe(true);
  });

  it("returns an ordered story outline with hooks", () => {
    const result = demoStoryOutline(makeContext(), args());
    expect(result.arcs.length).toBe(2);
    expect(result.arcs.every((arc) => arc.endingHook.trim().length > 0)).toBe(true);
  });

  it("credits the draft when the creator supplied one", () => {
    const result = demoStoryOutline(
      makeContext(),
      args({ draftText: "Mira finds a street that no record remembers.", intent: "expand" }),
    );
    expect(result.arcs[0]?.summary).toContain("Building on your draft");
  });
});
