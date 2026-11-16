import { describe, expect, it } from "vitest";

import {
  adaptionDatasetIdSchema,
  adaptionDatasetRequestSchema,
  adaptionDownloadQuerySchema,
  adaptionListQuerySchema,
  adaptionWaitRequestSchema,
} from "@/lib/validation/adaption";

const VALID_PROMPT = "x".repeat(120);

function validRequest(overrides: Record<string, unknown> = {}) {
  return {
    universeId: "u1",
    name: "Test dataset",
    datasetPrompt: VALID_PROMPT,
    rows: 25,
    ...overrides,
  };
}

describe("adaptionDatasetRequestSchema", () => {
  it("accepts a well-formed request and applies defaults", () => {
    const parsed = adaptionDatasetRequestSchema.parse(validRequest());
    expect(parsed.universeId).toBe("u1");
    expect(parsed.trainingType).toBe("instruction_dataset");
    expect(parsed.estimate).toBe(false);
  });

  it("requires a universe", () => {
    expect(adaptionDatasetRequestSchema.safeParse(validRequest({ universeId: "" })).success).toBe(false);
  });

  it("requires a name of at least 3 characters", () => {
    expect(adaptionDatasetRequestSchema.safeParse(validRequest({ name: "ab" })).success).toBe(false);
  });

  it("rejects a dataset brief shorter than the minimum", () => {
    expect(
      adaptionDatasetRequestSchema.safeParse(validRequest({ datasetPrompt: "too short" })).success,
    ).toBe(false);
  });

  it("rejects a dataset brief longer than the maximum", () => {
    const tooLong = "x".repeat(12_001);
    expect(
      adaptionDatasetRequestSchema.safeParse(validRequest({ datasetPrompt: tooLong })).success,
    ).toBe(false);
  });

  it("bounds the row count", () => {
    expect(adaptionDatasetRequestSchema.safeParse(validRequest({ rows: 4 })).success).toBe(false);
    expect(adaptionDatasetRequestSchema.safeParse(validRequest({ rows: 5_001 })).success).toBe(false);
    expect(adaptionDatasetRequestSchema.safeParse(validRequest({ rows: 5 })).success).toBe(true);
    expect(adaptionDatasetRequestSchema.safeParse(validRequest({ rows: 5_000 })).success).toBe(true);
  });

  it("rejects a fractional row count", () => {
    expect(adaptionDatasetRequestSchema.safeParse(validRequest({ rows: 5.5 })).success).toBe(false);
  });

  it("only accepts known training types", () => {
    expect(
      adaptionDatasetRequestSchema.safeParse(validRequest({ trainingType: "preference_pairs" })).success,
    ).toBe(true);
    expect(
      adaptionDatasetRequestSchema.safeParse(validRequest({ trainingType: "something_else" })).success,
    ).toBe(false);
  });
});

describe("adaptionWaitRequestSchema", () => {
  it("defaults to 120 seconds", () => {
    expect(adaptionWaitRequestSchema.parse({}).timeoutSeconds).toBe(120);
  });

  it("bounds the wait window", () => {
    expect(adaptionWaitRequestSchema.safeParse({ timeoutSeconds: 4 }).success).toBe(false);
    expect(adaptionWaitRequestSchema.safeParse({ timeoutSeconds: 5 }).success).toBe(true);
    expect(adaptionWaitRequestSchema.safeParse({ timeoutSeconds: 901 }).success).toBe(false);
  });
});

describe("adaptionListQuerySchema", () => {
  it("coerces numeric query strings and defaults the limit", () => {
    expect(adaptionListQuerySchema.parse({}).limit).toBe(20);
    expect(adaptionListQuerySchema.parse({ limit: "50" }).limit).toBe(50);
  });

  it("rejects an unknown status filter", () => {
    expect(adaptionListQuerySchema.safeParse({ status: "succeeded" }).success).toBe(true);
    expect(adaptionListQuerySchema.safeParse({ status: "nonsense" }).success).toBe(false);
  });

  it("bounds the limit", () => {
    expect(adaptionListQuerySchema.safeParse({ limit: "0" }).success).toBe(false);
    expect(adaptionListQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
  });
});

describe("adaptionDownloadQuerySchema", () => {
  it("defaults to jsonl and accepts the supported formats", () => {
    expect(adaptionDownloadQuerySchema.parse({}).format).toBe("jsonl");
    expect(adaptionDownloadQuerySchema.parse({ format: "csv" }).format).toBe("csv");
    expect(adaptionDownloadQuerySchema.parse({ format: "parquet" }).format).toBe("parquet");
  });

  it("rejects an unsupported format", () => {
    expect(adaptionDownloadQuerySchema.safeParse({ format: "xml" }).success).toBe(false);
  });
});

describe("adaptionDatasetIdSchema", () => {
  it("requires a non-empty id within the length limit", () => {
    expect(adaptionDatasetIdSchema.safeParse("ds_123").success).toBe(true);
    expect(adaptionDatasetIdSchema.safeParse("").success).toBe(false);
    expect(adaptionDatasetIdSchema.safeParse("x".repeat(129)).success).toBe(false);
  });
});
