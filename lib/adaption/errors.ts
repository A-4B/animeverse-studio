/**
 * Every failure coming out of the Adaption integration is an AdaptionError, so
 * the API layer can translate it into a meaningful HTTP status and a message
 * the creator can act on.
 *
 * `kind` is deliberately coarse: the Python bridge does the fine-grained work
 * (upstream 401 vs 403 vs 409) but the browser only needs to know whether to
 * retry, to fix configuration, or to change the request.
 */

export type AdaptionErrorKind =
  | "not_configured"
  | "service_unavailable"
  | "timeout"
  | "upstream_error"
  | "invalid_output"
  | "rate_limited"
  | "not_found"
  | "invalid_request";

const STATUS_BY_KIND: Record<AdaptionErrorKind, number> = {
  not_configured: 503,
  service_unavailable: 503,
  timeout: 504,
  upstream_error: 502,
  invalid_output: 502,
  rate_limited: 429,
  not_found: 404,
  invalid_request: 400,
};

export interface AdaptionErrorOptions {
  status?: number;
  /** Raw upstream detail, shown as secondary information in the UI. */
  detail?: string | null;
  details?: Record<string, string[] | undefined>;
}

export class AdaptionError extends Error {
  readonly kind: AdaptionErrorKind;
  readonly status: number;
  readonly detail: string | null;
  readonly details?: Record<string, string[] | undefined>;

  constructor(message: string, kind: AdaptionErrorKind, options: AdaptionErrorOptions = {}) {
    super(message);
    this.name = "AdaptionError";
    this.kind = kind;
    this.status = options.status ?? STATUS_BY_KIND[kind];
    this.detail = options.detail ?? null;
    this.details = options.details;
  }
}

export function isAdaptionError(error: unknown): error is AdaptionError {
  return error instanceof AdaptionError;
}

/** Kinds the Python bridge emits, mapped onto this layer's vocabulary. */
const KIND_BY_BRIDGE_KIND: Record<string, AdaptionErrorKind> = {
  sdk_missing: "service_unavailable",
  not_configured: "not_configured",
  authentication_failed: "upstream_error",
  permission_denied: "upstream_error",
  not_found: "not_found",
  conflict: "upstream_error",
  invalid_request: "invalid_request",
  rate_limited: "rate_limited",
  timeout: "timeout",
  network_error: "upstream_error",
  upstream_error: "upstream_error",
  empty_response: "invalid_output",
  no_model_available: "upstream_error",
};

export function adaptionErrorKindFromBridge(kind: string | undefined): AdaptionErrorKind {
  if (!kind) return "upstream_error";
  return KIND_BY_BRIDGE_KIND[kind] ?? "upstream_error";
}
