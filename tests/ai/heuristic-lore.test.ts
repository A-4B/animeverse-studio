import { describe, expect, it } from "vitest";

import { heuristicLoreCheck } from "@/lib/ai/heuristic-lore";
import { makeContext, makeThinContext } from "../fixtures/universe-context";

describe("heuristicLoreCheck", () => {
  it("reports no conflict when the proposed text agrees with canon", () => {
    const { result } = heuristicLoreCheck(
      makeContext(),
      "Mira Vey maps the Veil with Echo Cartography.",
    );
    expect(result.status).toBe("no_conflict");
  });

  it("flags a direct contradiction when the text denies a positive canon fact", () => {
    const { result } = heuristicLoreCheck(
      makeContext(),
      "Memory cannot be distilled into brass vials.",
    );
    expect(result.status).toBe("potential_contradiction");
    expect(result.issues[0]?.type).toBe("direct_contradiction");
    expect(result.issues[0]?.canonFact).toBeTruthy();
  });

  it("flags a quantity mismatch for the same unit of measure", () => {
    const { result } = heuristicLoreCheck(
      makeContext(),
      "Crossing the Veil costs five days of memory.",
    );
    expect(result.status).toBe("potential_contradiction");
    expect(result.issues.some((issue) => issue.type === "possible_tension")).toBe(true);
  });

  it("flags a named element that canon has never mentioned", () => {
    const { result } = heuristicLoreCheck(makeContext(), "The maps show Zephyrine.");
    const novel = result.issues.find((issue) => issue.type === "not_established");
    expect(novel).toBeDefined();
    expect(novel?.proposedDetail).toContain("Zephyrine");
  });

  it("admits insufficient canon when the universe is nearly empty", () => {
    const { result, usedEntries } = heuristicLoreCheck(makeThinContext(), "Mira Vey maps the Veil.");
    expect(result.status).toBe("insufficient_canon");
    expect(usedEntries.length).toBe(1);
  });

  it("returns cited canon entries in a stable shape", () => {
    const { usedEntries } = heuristicLoreCheck(makeContext(), "the veil toll of days");
    expect(usedEntries.length).toBeGreaterThan(0);
    for (const entry of usedEntries) {
      expect(typeof entry.id).toBe("string");
      expect(typeof entry.title).toBe("string");
      expect(typeof entry.category).toBe("string");
    }
  });

  it("never returns more than six issues", () => {
    const { result } = heuristicLoreCheck(
      makeContext(),
      "Memory cannot be distilled. Crossing the Veil costs five days. Zephyrine denies everything.",
    );
    expect(result.issues.length).toBeLessThanOrEqual(6);
  });
});
