import { describe, expect, it } from "vitest";

import { compactBlock, countWords, fromLines, toLines, truncate } from "@/lib/utils/text";

describe("toLines", () => {
  it("splits on newlines and strips bullets and numbering", () => {
    expect(toLines("  - One\n2. Two\n* Three")).toEqual(["One", "Two", "Three"]);
  });

  it("also splits on semicolons", () => {
    expect(toLines("alpha; beta ; gamma")).toEqual(["alpha", "beta", "gamma"]);
  });

  it("drops blank lines and returns [] for empty input", () => {
    expect(toLines("\n\n   \n")).toEqual([]);
    expect(toLines(null)).toEqual([]);
    expect(toLines(undefined)).toEqual([]);
  });
});

describe("fromLines", () => {
  it("joins trimmed non-empty lines with newlines", () => {
    expect(fromLines([" a ", "", "b "])).toBe("a\nb");
  });
});

describe("truncate", () => {
  it("returns the trimmed value when it already fits", () => {
    expect(truncate("  short  ", 20)).toBe("short");
  });

  it("cuts to the budget and appends an ellipsis", () => {
    const result = truncate("Hello world", 8);
    expect(result).toBe("Hello w…");
    expect(result.length).toBe(8);
  });
});

describe("compactBlock", () => {
  it("returns short blocks unchanged", () => {
    expect(compactBlock("hello", 100)).toBe("hello");
  });

  it("keeps whole lines while they fit", () => {
    expect(compactBlock("first\nsecond\nthird", 12)).toBe("first");
  });

  it("falls back to a hard truncation for a single oversized line", () => {
    const result = compactBlock("alpha beta gamma delta epsilon", 10);
    expect(result.length).toBeLessThanOrEqual(10);
    expect(result.startsWith("alpha")).toBe(true);
  });

  it("returns an empty string for empty input", () => {
    expect(compactBlock(null, 10)).toBe("");
  });
});

describe("countWords", () => {
  it("counts whitespace-separated words", () => {
    expect(countWords("  hello   world ")).toBe(2);
  });

  it("returns 0 for empty or whitespace-only input", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("    ")).toBe(0);
  });
});
