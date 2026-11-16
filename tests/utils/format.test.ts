import { describe, expect, it } from "vitest";

import { formatDate, formatDateTime, pluralize } from "@/lib/utils/format";

describe("pluralize", () => {
  it("uses the singular form for exactly one", () => {
    expect(pluralize(1, "character")).toBe("1 character");
  });

  it("uses the default plural for other counts", () => {
    expect(pluralize(0, "character")).toBe("0 characters");
    expect(pluralize(3, "story arc")).toBe("3 story arcs");
  });

  it("honours an explicit plural", () => {
    expect(pluralize(2, "canon fact", "canon facts")).toBe("2 canon facts");
  });
});

describe("formatDate", () => {
  it("renders a fixed UTC date deterministically", () => {
    expect(formatDate("2026-03-04T23:30:00.000Z")).toBe("04 Mar 2026");
  });

  it("returns Unknown for an invalid date", () => {
    expect(formatDate("not-a-date")).toBe("Unknown");
  });
});

describe("formatDateTime", () => {
  it("renders date and time in UTC", () => {
    expect(formatDateTime(new Date("2026-03-04T12:05:00.000Z"))).toBe("04 Mar 2026, 12:05");
  });

  it("returns Unknown for an invalid date", () => {
    expect(formatDateTime("nonsense")).toBe("Unknown");
  });
});
