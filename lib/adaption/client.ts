import {
  ADAPTION_PROXY_TIMEOUT_HEADROOM_MS,
  getAdaptionServiceUrl,
  getAdaptionTimeoutMs,
} from "@/lib/adaption/config";
import { AdaptionError, adaptionErrorKindFromBridge } from "@/lib/adaption/errors";
import type {
  AdaptionDatasetList,
  AdaptionDatasetStatus,
  AdaptionDatasetStatusValue,
  AdaptionDatasetSummary,
  AdaptionDownloadFormat,
  AdaptionInventResult,
  AdaptionServiceHealth,
  AdaptionTrainingType,
} from "@/lib/adaption/types";

/**
 * Server-only HTTP client for the Python Adaption bridge.
 *
 * The Next.js server never imports Python; it talks to the bridge over
 * loopback HTTP. Every bridge failure is normalised into an AdaptionError so
 * route handlers and the UI share one error vocabulary.
 *
 * Nothing here fabricates a result: if the bridge reports a failure, or the
 * bridge is not running, the caller is told exactly that.
 */

interface BridgeErrorBody {
  error?: string;
  kind?: string;
  detail?: string;
  details?: Record<string, string[] | undefined>;
}

async function bridgeFetch(
  path: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal,
): Promise<Response> {
  const baseUrl = getAdaptionServiceUrl();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const forwardAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", forwardAbort, { once: true });

  try {
    return await fetch(`${baseUrl}${path}`, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
    });
  } catch (caught) {
    // A caller-initiated abort belongs to the caller (the AI layer reports it as
    // a timeout); only our own timer means "the bridge did not answer".
    if (externalSignal?.aborted) throw caught;
    if (controller.signal.aborted) {
      throw new AdaptionError("The Adaption bridge service did not respond in time.", "timeout", {
        detail: `No response from ${baseUrl} within ${Math.round(timeoutMs / 1000)}s.`,
      });
    }
    throw new AdaptionError(
      `The Adaption bridge service is not reachable at ${baseUrl}.`,
      "service_unavailable",
      {
        detail:
          caught instanceof Error
            ? `${caught.message}. Start the service with \`npm run adaption:serve\`.`
            : "Start the service with `npm run adaption:serve`.",
      },
    );
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", forwardAbort);
  }
}

async function bridgeJson<T>(
  path: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal,
): Promise<T> {
  const response = await bridgeFetch(path, init, timeoutMs, externalSignal);
  const text = await response.text();

  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const body = (payload ?? {}) as BridgeErrorBody;
    throw new AdaptionError(
      body.error ?? `The Adaption bridge returned HTTP ${response.status}.`,
      adaptionErrorKindFromBridge(body.kind),
      { detail: body.detail ?? null, details: body.details },
    );
  }

  return payload as T;
}

// --- tolerant field readers (the SDK's JSON is an external boundary) -------

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.length > 0)
    : [];
}

const STATUS_VALUES: readonly string[] = [
  "pending",
  "running",
  "awaiting_input",
  "succeeded",
  "failed",
];

function asStatus(value: unknown): AdaptionDatasetStatusValue | null {
  return typeof value === "string" && STATUS_VALUES.includes(value)
    ? (value as AdaptionDatasetStatusValue)
    : null;
}

function asTrainingType(value: unknown): AdaptionTrainingType {
  return value === "preference_pairs" ? "preference_pairs" : "instruction_dataset";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
}

// --- response mappers ------------------------------------------------------

function mapInvent(raw: Record<string, unknown>): AdaptionInventResult {
  return {
    estimate: raw.estimate === true,
    id: asString(raw.id),
    name: asString(raw.name) ?? "Untitled dataset",
    trainingType: asTrainingType(raw.training_type),
    domains: asStringArray(raw.domains),
    subdomains: asStringArray(raw.subdomains),
    rows: asNumber(raw.rows),
    status: asStatus(raw.status),
    createdAt: asString(raw.created_at),
    estimatedCredits: asNumber(raw.estimated_credits),
    availableCredits: asNumber(raw.available_credits),
  };
}

function mapStatus(raw: Record<string, unknown>): AdaptionDatasetStatus {
  const progress = asRecord(raw.progress);
  const error = asRecord(raw.error_data);

  return {
    datasetId: asString(raw.dataset_id) ?? "",
    status: asStatus(raw.status) ?? "pending",
    rowCount: asNumber(raw.row_count),
    progress: progress
      ? {
          percent: asNumber(progress.percent),
          processedRows: asNumber(progress.processed_rows),
          totalRows: asNumber(progress.total_rows),
        }
      : null,
    error: error
      ? {
          message: asString(error.message) ?? "Adaption reported a failure for this dataset.",
          code: asString(error.code),
          level: asString(error.level),
        }
      : null,
  };
}

function mapSummary(raw: Record<string, unknown>): AdaptionDatasetSummary {
  return {
    datasetId: asString(raw.dataset_id) ?? "",
    name: asString(raw.name) ?? "Untitled dataset",
    status: asStatus(raw.status),
    rowCount: asNumber(raw.row_count),
    description: asString(raw.description),
    createdAt: asString(raw.created_at),
    updatedAt: asString(raw.updated_at),
  };
}

// --- public API ------------------------------------------------------------

/** Never throws: an unreachable bridge is a reported state, not an error. */
export async function checkAdaptionServiceHealth(): Promise<AdaptionServiceHealth> {
  try {
    const body = await bridgeJson<Record<string, unknown>>("/health", { method: "GET" }, 5_000);
    return {
      reachable: true,
      configured: body.configured === true,
      sdkVersion: asString(body.sdkVersion),
      sdkImportError: asString(body.sdkImportError),
      baseUrl: asString(body.baseUrl),
      detail: asString(body.detail),
    };
  } catch (caught) {
    return {
      reachable: false,
      configured: false,
      sdkVersion: null,
      sdkImportError: null,
      baseUrl: null,
      detail:
        caught instanceof Error
          ? caught.message
          : "The Adaption bridge service could not be reached.",
    };
  }
}

export async function inventAdaptionDataset(input: {
  name: string;
  datasetPrompt: string;
  rows: number;
  trainingType: AdaptionTrainingType;
  estimate: boolean;
  idempotencyKey?: string;
}): Promise<AdaptionInventResult> {
  const raw = await bridgeJson<Record<string, unknown>>(
    "/datasets/invent",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: input.name,
        dataset_prompt: input.datasetPrompt,
        rows: input.rows,
        training_type: input.trainingType,
        estimate: input.estimate,
        ...(input.idempotencyKey ? { idempotency_key: input.idempotencyKey } : {}),
      }),
    },
    getAdaptionTimeoutMs() + ADAPTION_PROXY_TIMEOUT_HEADROOM_MS,
  );

  return mapInvent(raw);
}

export async function listAdaptionDatasets(query: {
  limit?: number;
  q?: string;
  status?: string;
}): Promise<AdaptionDatasetList> {
  const params = new URLSearchParams();
  if (query.limit) params.set("limit", String(query.limit));
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  const search = params.toString();

  const raw = await bridgeJson<Record<string, unknown>>(
    `/datasets${search ? `?${search}` : ""}`,
    { method: "GET" },
    getAdaptionTimeoutMs(),
  );

  const items = Array.isArray(raw.datasets) ? raw.datasets : [];
  return {
    datasets: items
      .map((item) => asRecord(item))
      .filter((item): item is Record<string, unknown> => item !== null)
      .map(mapSummary),
    nextCursor: asString(raw.nextCursor),
  };
}

export async function getAdaptionDatasetStatus(datasetId: string): Promise<AdaptionDatasetStatus> {
  const raw = await bridgeJson<Record<string, unknown>>(
    `/datasets/${encodeURIComponent(datasetId)}`,
    { method: "GET" },
    getAdaptionTimeoutMs(),
  );
  return mapStatus(raw);
}

export async function waitForAdaptionDataset(
  datasetId: string,
  timeoutSeconds: number,
): Promise<AdaptionDatasetStatus> {
  const raw = await bridgeJson<Record<string, unknown>>(
    `/datasets/${encodeURIComponent(datasetId)}/wait`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ timeout_seconds: timeoutSeconds }),
    },
    timeoutSeconds * 1000 + ADAPTION_PROXY_TIMEOUT_HEADROOM_MS,
  );
  return mapStatus(raw);
}

export async function downloadAdaptionDataset(
  datasetId: string,
  format: AdaptionDownloadFormat,
): Promise<{ body: ArrayBuffer; contentType: string; filename: string }> {
  const response = await bridgeFetch(
    `/datasets/${encodeURIComponent(datasetId)}/download?file_format=${format}`,
    { method: "GET" },
    getAdaptionTimeoutMs(),
  );

  if (!response.ok) {
    const text = await response.text();
    let body: BridgeErrorBody = {};
    try {
      body = JSON.parse(text) as BridgeErrorBody;
    } catch {
      body = {};
    }
    throw new AdaptionError(
      body.error ?? `Adaption refused the download (HTTP ${response.status}).`,
      adaptionErrorKindFromBridge(body.kind),
      { detail: body.detail ?? null },
    );
  }

  return {
    body: await response.arrayBuffer(),
    contentType: response.headers.get("content-type") ?? "application/octet-stream",
    filename: `adaption-${datasetId}.${format}`,
  };
}

/**
 * One synchronous text generation call through the bridge's Responses endpoint.
 *
 * This is what lets Adaption serve the creative AI workflow (the story and lore
 * tasks) rather than only dataset jobs. `model` may be omitted, in which case
 * the bridge asks Adaption which model to use instead of guessing an id.
 */
export async function generateAdaptionText(
  input: {
    model?: string | null;
    instructions: string;
    input: string;
    temperature?: number;
    maxOutputTokens?: number;
  },
  signal?: AbortSignal,
): Promise<{ text: string; model: string | null }> {
  const raw = await bridgeJson<Record<string, unknown>>(
    "/responses",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...(input.model ? { model: input.model } : {}),
        instructions: input.instructions,
        input: input.input,
        ...(input.temperature !== undefined ? { temperature: input.temperature } : {}),
        ...(input.maxOutputTokens !== undefined
          ? { max_output_tokens: input.maxOutputTokens }
          : {}),
      }),
    },
    getAdaptionTimeoutMs(),
    signal,
  );

  const text = asString(raw.text);
  if (!text) {
    throw new AdaptionError(
      "Adaption returned no text for this request. Retry.",
      "invalid_output",
      {
        detail: asString(raw.status) ?? null,
      },
    );
  }

  return { text, model: asString(raw.model) };
}
