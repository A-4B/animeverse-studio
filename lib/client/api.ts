export interface ApiErrorBody {
  error?: string;
  kind?: string;
  details?: Record<string, string[] | undefined>;
}

export class ApiRequestError extends Error {
  readonly status: number;
  readonly kind?: string;
  readonly details?: Record<string, string[] | undefined>;

  constructor(
    message: string,
    status: number,
    kind?: string,
    details?: Record<string, string[] | undefined>,
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.kind = kind;
    this.details = details;
  }

  /** First field-level validation message, if the server returned any. */
  firstFieldMessage(): string | null {
    if (!this.details) return null;
    for (const messages of Object.values(this.details)) {
      if (messages && messages.length > 0) return messages[0] ?? null;
    }
    return null;
  }
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Single client-side fetch wrapper. Every mutation in the app goes through
 * here, so error shapes are handled in exactly one place.
 */
export async function apiRequest<T>(url: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiRequestError(
      "Could not reach the server. Check that the dev server is running and retry.",
      0,
      "network_error",
    );
  }

  const payload = await parseBody(response);

  if (!response.ok) {
    const body = (payload ?? {}) as ApiErrorBody;
    const fallback =
      response.status >= 500
        ? "The server hit an unexpected problem. Retry."
        : `Request failed (HTTP ${response.status}).`;
    throw new ApiRequestError(body.error ?? fallback, response.status, body.kind, body.details);
  }

  return payload as T;
}

export function postJson<T>(url: string, body: unknown): Promise<T> {
  return apiRequest<T>(url, { method: "POST", body: JSON.stringify(body) });
}

export function patchJson<T>(url: string, body: unknown): Promise<T> {
  return apiRequest<T>(url, { method: "PATCH", body: JSON.stringify(body) });
}

export function deleteJson<T>(url: string): Promise<T> {
  return apiRequest<T>(url, { method: "DELETE" });
}
