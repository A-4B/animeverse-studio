import { describe, expect, it } from "vitest";

import {
  applyCharacterSuggestion,
  applyPowerSuggestion,
  applyStorySuggestion,
  EMPTY_CHARACTER,
  EMPTY_POWER_RULE,
  EMPTY_STORY_ARC,
} from "@/lib/ai/apply";
import type { SuggestionItem } from "@/lib/ai/present";

describe("applyCharacterSuggestion", () => {
  const item: SuggestionItem = {
    key: "concept-0",
    title: "Sable Rooke",
    detail: "Precise, dryly funny, allergic to being thanked.",
    fields: [
      { label: "Role", value: "Rival apprentice" },
      { label: "Strengths", value: "Reads institutional structures at a glance" },
      { label: "Not a character field", value: "should be ignored" },
    ],
  };

  it("maps the title and detail onto name and personality", () => {
    const result = applyCharacterSuggestion(item, EMPTY_CHARACTER);
    expect(result.name).toBe("Sable Rooke");
    expect(result.personality).toBe("Precise, dryly funny, allergic to being thanked.");
  });

  it("maps known field labels and ignores unknown ones", () => {
    const result = applyCharacterSuggestion(item, EMPTY_CHARACTER);
    expect(result.role).toBe("Rival apprentice");
    expect(result.strengths).toBe("Reads institutional structures at a glance");
    expect(Object.keys(result).sort()).toEqual(Object.keys(EMPTY_CHARACTER).sort());
  });

  it("keeps existing values when the suggestion is blank", () => {
    const existing = { ...EMPTY_CHARACTER, name: "Mira Vey", personality: "Patient" };
    const blank: SuggestionItem = { key: "k", title: "", detail: "", fields: [] };
    expect(applyCharacterSuggestion(blank, existing)).toEqual(existing);
  });
});

describe("applyPowerSuggestion", () => {
  const item: SuggestionItem = {
    key: "rule-0",
    title: "Ledger Sight",
    detail: "Reads the agreement history of an object.",
    fields: [
      { label: "Activation", value: "Physical contact plus a spoken statement" },
      { label: "Cost", value: "One hour of short-term memory" },
      { label: "Limitations", value: "Cannot read your own agreements" },
    ],
  };

  it("maps power-specific labels onto the form", () => {
    const result = applyPowerSuggestion(item, EMPTY_POWER_RULE);
    expect(result.name).toBe("Ledger Sight");
    expect(result.description).toBe("Reads the agreement history of an object.");
    expect(result.activation).toBe("Physical contact plus a spoken statement");
    expect(result.cost).toBe("One hour of short-term memory");
    expect(result.limitations).toBe("Cannot read your own agreements");
  });
});

describe("applyStorySuggestion", () => {
  const item: SuggestionItem = {
    key: "arc-0",
    title: "The Audit",
    detail: "The institution responds to the anomaly.",
    fields: [{ label: "Turning point", value: "A mentor signs the corrected record" }],
  };

  it("maps story-specific labels onto the arc form", () => {
    const result = applyStorySuggestion(item, EMPTY_STORY_ARC);
    expect(result.title).toBe("The Audit");
    expect(result.summary).toBe("The institution responds to the anomaly.");
    expect(result.turningPoint).toBe("A mentor signs the corrected record");
    expect(result.order).toBe("");
  });
});
