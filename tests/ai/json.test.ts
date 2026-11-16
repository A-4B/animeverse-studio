import { describe, expect, it } from "vitest";
import { z } from "zod";

import { AiError } from "@/lib/ai/errors";
import { extractJsonPayload, parseModelOutput } from "@/lib/ai/json";

describe("extractJsonPayload", () => {
  it("parses a bare JSON object", () => {
    expect(extractJsonPayload('{"a":1}')).toEqual({ a: 1 });
  });

  it("unwraps a fenced markdown JSON block", () => {
    const raw = ['Here you go:', "```json", '{"title":"Draft"}', "```"].join("\n");
    expect(extractJsonPayload(raw)).toEqual({ title: "Draft" });
  });

  it("slices the balanced object out of surrounding prose", () => {
    expect(extractJsonPayload('Sure! {"a":{"b":2}} hope that helps')).toEqual({ a: { b: 2 } });
  });

  it("ignores braces that appear inside strings", () => {
    expect(extractJsonPayload('{"msg":"a } b {"}')).toEqual({ msg: "a } b {" });
  });

  it("throws an AiError when the text is empty", () => {
    expect(() => extractJsonPayload("")).toThrow(AiError);
  });

  it("throws an AiError when no JSON is present", () => {
    let caught: unknown;
    try {
      extractJsonPayload("there is no object here");
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AiError);
    expect((caught as AiError).kind).toBe("invalid_output");
  });
});

describe("parseModelOutput", () => {
  const schema = z.object({ name: z.string() });

  it("returns validated data for a matching payload", () => {
    expect(parseModelOutput(schema, '{"name":"Mira Vey"}', "test shape")).toEqual({
      name: "Mira Vey",
    });
  });

  it("raises invalid_output when the payload does not match the schema", () => {
    let caught: unknown;
    try {
      parseModelOutput(schema, '{"name": 42}', "test shape");
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AiError);
    expect((caught as AiError).kind).toBe("invalid_output");
    expect((caught as AiError).detail).toContain("name");
  });
});
