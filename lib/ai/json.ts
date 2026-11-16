import type { z } from "zod";

import { AiError } from "@/lib/ai/errors";

function tryParse(value: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(value) };
  } catch {
    return { ok: false };
  }
}

/** Finds the first balanced {...} block, ignoring braces inside strings. */
function sliceBalancedObject(value: string): string | null {
  const start = value.indexOf("{");
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < value.length; index += 1) {
    const char = value[index];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) return value.slice(start, index + 1);
    }
  }
  return null;
}

/**
 * Models sometimes wrap JSON in prose or markdown fences. Rather than failing
 * on the first parse attempt we progressively try harder to find the payload.
 */
export function extractJsonPayload(raw: string): unknown {
  const text = (raw ?? "").trim();
  if (!text) {
    throw new AiError("The model returned an empty response.", "invalid_output", 502);
  }

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates: string[] = [];
  if (fenced?.[1]) candidates.push(fenced[1].trim());
  candidates.push(text);

  for (const candidate of candidates) {
    const direct = tryParse(candidate);
    if (direct.ok) return direct.value;
    const sliced = sliceBalancedObject(candidate);
    if (sliced) {
      const parsed = tryParse(sliced);
      if (parsed.ok) return parsed.value;
    }
  }

  throw new AiError(
    "The model response could not be read as JSON. Retry, or switch to a model with JSON output support.",
    "invalid_output",
    502,
    raw.slice(0, 280),
  );
}

/**
 * Validates raw model text against a Zod schema. Malformed output raises an
 * AiError instead of crashing the request, and the offending fields are
 * surfaced so the failure is diagnosable.
 */
export function parseModelOutput<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  raw: string,
  label: string,
): z.infer<TSchema> {
  const payload = extractJsonPayload(raw);
  const result = schema.safeParse(payload);

  if (!result.success) {
    const issues = result.error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new AiError(
      `The model response did not match the expected ${label} shape. Retry to get a new response.`,
      "invalid_output",
      502,
      issues,
    );
  }

  return result.data;
}
