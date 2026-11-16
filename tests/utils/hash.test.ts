import { describe, expect, it } from "vitest";

import { pickDeterministic, rotateDeterministic, stableHash } from "@/lib/utils/hash";

describe("stableHash", () => {
  it("is deterministic for identical input", () => {
    expect(stableHash("the clockwork veil")).toBe(stableHash("the clockwork veil"));
  });

  it("produces different values for different input", () => {
    expect(stableHash("mira")).not.toBe(stableHash("sable"));
  });

  it("always returns an unsigned 32-bit integer", () => {
    const value = stableHash("some longer sample text with punctuation!");
    expect(Number.isInteger(value)).toBe(true);
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThanOrEqual(0xffffffff);
  });
});

describe("pickDeterministic", () => {
  it("throws when given an empty list", () => {
    expect(() => pickDeterministic([], 1)).toThrow();
  });

  it("wraps the seed into the list", () => {
    const items = ["a", "b", "c"];
    expect(pickDeterministic(items, 4)).toBe("b");
    expect(pickDeterministic(items, 0)).toBe("a");
  });
});

describe("rotateDeterministic", () => {
  it("returns [] for an empty list", () => {
    expect(rotateDeterministic([], 3, 2)).toEqual([]);
  });

  it("returns at most `count` items and wraps around", () => {
    const items = ["a", "b", "c"];
    expect(rotateDeterministic(items, 2, 2)).toEqual(["c", "a"]);
    expect(rotateDeterministic(items, 0, 5)).toEqual(["a", "b", "c"]);
  });
});
