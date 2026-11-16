import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { AdaptionError } from "@/lib/adaption/errors";
import { AiError } from "@/lib/ai/errors";

export interface ApiErrorBody {
  error: string;
  kind?: string;
  detail?: string | null;
  details?: Record<string, string[] | undefined>;
}

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function jsonError(
  message: string,
  status = 400,
  extra: Omit<ApiErrorBody, "error"> = {},
): NextResponse {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function zodErrorResponse(error: ZodError): NextResponse {
  return jsonError("Some fields need attention.", 400, {
    kind: "validation_error",
    details: error.flatten().fieldErrors as Record<string, string[] | undefined>,
  });
}

/** Missing or unknown record. */
export class NotFoundError extends Error {
  constructor(message = "Not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

/**
 * Normalises error handling for every route handler so that:
 *  - validation problems return 400 with field details,
 *  - missing records return 404,
 *  - AI provider problems return a meaningful status (502/504/429),
 *  - anything unexpected returns 500 without leaking internals.
 */
export async function handleApi<T>(
  fn: () => Promise<T>,
  init: { status?: number } = {},
): Promise<NextResponse> {
  try {
    const result = await fn();
    return NextResponse.json(result ?? { ok: true }, { status: init.status ?? 200 });
  } catch (error) {
    if (error instanceof ZodError) {
      return zodErrorResponse(error);
    }
    if (error instanceof NotFoundError) {
      return jsonError(error.message, 404, { kind: "not_found" });
    }
    if (error instanceof AiError) {
      return jsonError(error.message, error.status, {
        kind: error.kind,
        details: error.detail ? { provider: [error.detail] } : undefined,
      });
    }
    if (error instanceof AdaptionError) {
      return jsonError(error.message, error.status, {
        kind: error.kind,
        detail: error.detail,
        details: error.details,
      });
    }
    console.error("[api] unhandled error", error);
    return jsonError("Something went wrong on the server. Please retry.", 500, {
      kind: "server_error",
    });
  }
}

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AiError("Request body must be valid JSON.", "invalid_request", 400);
  }
}
