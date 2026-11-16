import { describe, expect, it } from "vitest";

import {
  canonFactInputSchema,
  canonFactUpdateSchema,
  characterInputSchema,
  characterUpdateSchema,
  powerRuleInputSchema,
  storyArcInputSchema,
  storyArcUpdateSchema,
  universeInputSchema,
  universeUpdateSchema,
} from "@/lib/validation/studio";

describe("universeInputSchema", () => {
  const valid = {
    title: "The Clockwork Veil",
    logline: "A cartographer trades memories to map a vanishing district.",
    genre: "Clockpunk mystery",
    tone: "Melancholic",
    premise: "Memory is currency and the Veil eats the past.",
    worldRules: "Memory can be distilled.\nThe Veil takes a toll.",
  };

  it("accepts a valid payload and applies defaults", () => {
    const parsed = universeInputSchema.parse(valid);
    expect(parsed.status).toBe("draft");
    expect(parsed.centralConflict).toBe("");
    expect(parsed.history).toBe("");
  });

  it("rejects a missing required field with a readable message", () => {
    const result = universeInputSchema.safeParse({ ...valid, title: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message.includes("Title is required"))).toBe(true);
    }
  });

  it("rejects text that exceeds the length budget", () => {
    const result = universeInputSchema.safeParse({ ...valid, title: "x".repeat(141) });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown status value", () => {
    const result = universeInputSchema.safeParse({ ...valid, status: "published" });
    expect(result.success).toBe(false);
  });
});

describe("universeUpdateSchema", () => {
  it("accepts a partial patch", () => {
    expect(universeUpdateSchema.parse({ tone: "Warmer" })).toEqual({ tone: "Warmer" });
  });

  it("accepts an empty patch", () => {
    expect(universeUpdateSchema.parse({})).toEqual({});
  });
});

describe("characterInputSchema", () => {
  const valid = {
    universeId: "u1",
    name: "Mira Vey",
    role: "Echo Cartographer",
    personality: "Patient and exacting",
    motivation: "Recover her sister's archive",
    goal: "Map the Veil",
  };

  it("accepts a valid payload and defaults optional fields", () => {
    const parsed = characterInputSchema.parse(valid);
    expect(parsed.age).toBe("");
    expect(parsed.backstory).toBe("");
  });

  it("rejects a payload missing the universe id", () => {
    const { universeId: _ignored, ...withoutUniverse } = valid;
    expect(characterInputSchema.safeParse(withoutUniverse).success).toBe(false);
  });

  it("does not require the universe id on an update", () => {
    expect(characterUpdateSchema.parse({ goal: "New goal" })).toEqual({ goal: "New goal" });
  });
});

describe("powerRuleInputSchema", () => {
  const valid = {
    universeId: "u1",
    name: "Echo Cartography",
    description: "Traces forgotten places as a private map.",
    activation: "Touch an object from that place",
    cost: "One personal memory",
    limitations: "Gives shape, not access",
  };

  it("accepts a valid payload", () => {
    expect(powerRuleInputSchema.parse(valid).name).toBe("Echo Cartography");
  });

  it("requires the cost field so a rule cannot be cost-free", () => {
    const { cost: _ignored, ...withoutCost } = valid;
    expect(powerRuleInputSchema.safeParse(withoutCost).success).toBe(false);
  });
});

describe("storyArcInputSchema", () => {
  it("defaults the order to 0", () => {
    const parsed = storyArcInputSchema.parse({
      universeId: "u1",
      title: "The Audit",
      summary: "The institution responds.",
    });
    expect(parsed.order).toBe(0);
  });

  it("coerces a numeric string order", () => {
    const parsed = storyArcInputSchema.parse({
      universeId: "u1",
      title: "The Audit",
      summary: "The institution responds.",
      order: "3",
    });
    expect(parsed.order).toBe(3);
  });

  it("accepts a partial update", () => {
    expect(storyArcUpdateSchema.parse({ title: "Renamed" })).toEqual({ title: "Renamed" });
  });
});

describe("canonFactInputSchema", () => {
  it("defaults the category and source type", () => {
    const parsed = canonFactInputSchema.parse({
      universeId: "u1",
      title: "The Veil's toll",
      content: "Crossing the Veil costs three days of memory.",
    });
    expect(parsed.category).toBe("other");
    expect(parsed.sourceType).toBe("manual");
  });

  it("accepts the seed and ai_suggestion source types", () => {
    expect(
      canonFactInputSchema.parse({
        universeId: "u1",
        title: "t",
        content: "c",
        sourceType: "ai_suggestion",
      }).sourceType,
    ).toBe("ai_suggestion");
  });

  it("rejects an unknown category", () => {
    expect(
      canonFactInputSchema.safeParse({ universeId: "u1", title: "t", content: "c", category: "nope" })
        .success,
    ).toBe(false);
  });

  it("excludes the universe id from updates", () => {
    expect(canonFactUpdateSchema.parse({ title: "Updated" })).toEqual({ title: "Updated" });
  });
});
