export type AiErrorKind =
  | "not_configured"
  | "timeout"
  | "provider_error"
  | "invalid_output"
  | "input_too_long"
  | "rate_limited"
  | "invalid_request";

const STATUS_BY_KIND: Record<AiErrorKind, number> = {
  not_configured: 503,
  timeout: 504,
  provider_error: 502,
  invalid_output: 502,
  input_too_long: 400,
  rate_limited: 429,
  invalid_request: 400,
};

/**
 * Every failure coming out of the AI layer is an AiError, which lets the API
 * layer translate it into a meaningful HTTP status and a message the creator
 * can act on (especially "retry").
 */
export class AiError extends Error {
  readonly kind: AiErrorKind;
  readonly status: number;
  readonly detail?: string;

  constructor(message: string, kind: AiErrorKind, status?: number, detail?: string) {
    super(message);
    this.name = "AiError";
    this.kind = kind;
    this.status = status ?? STATUS_BY_KIND[kind];
    this.detail = detail;
  }
}

export function isAiError(error: unknown): error is AiError {
  return error instanceof AiError;
}
