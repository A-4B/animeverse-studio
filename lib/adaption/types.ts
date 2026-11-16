/**
 * Client-safe descriptions of what the Adaption routes return.
 *
 * Only types live here (no Prisma, no fetch code, no `process.env`), so client
 * components can import them without pulling server modules into the browser
 * bundle.
 */

export const ADAPTION_TRAINING_TYPES = ["instruction_dataset", "preference_pairs"] as const;
export type AdaptionTrainingType = (typeof ADAPTION_TRAINING_TYPES)[number];

export const ADAPTION_DOWNLOAD_FORMATS = ["jsonl", "csv", "json", "parquet"] as const;
export type AdaptionDownloadFormat = (typeof ADAPTION_DOWNLOAD_FORMATS)[number];

export const ADAPTION_DATASET_STATUSES = [
  "pending",
  "running",
  "awaiting_input",
  "succeeded",
  "failed",
] as const;
export type AdaptionDatasetStatusValue = (typeof ADAPTION_DATASET_STATUSES)[number];

/** Non-sensitive configuration summary, safe to render in the UI shell. */
export interface AdaptionPublicStatus {
  /** True when ADAPTION_API_KEY is present in the server environment. */
  configured: boolean;
  apiBaseUrl: string;
  serviceUrl: string;
  sdkPackage: string;
  reason: string | null;
}

/**
 * Result of probing the Python bridge over loopback. `reachable: false` is a
 * normal state (the bridge is simply not running) and is reported rather than
 * thrown.
 */
export interface AdaptionServiceHealth {
  reachable: boolean;
  configured: boolean;
  sdkVersion: string | null;
  sdkImportError: string | null;
  baseUrl: string | null;
  detail: string | null;
}

export interface AdaptionInventResult {
  /** True when Adaption priced the request instead of generating anything. */
  estimate: boolean;
  id: string | null;
  name: string;
  trainingType: AdaptionTrainingType;
  domains: string[];
  subdomains: string[];
  rows: number | null;
  status: AdaptionDatasetStatusValue | null;
  createdAt: string | null;
  estimatedCredits: number | null;
  availableCredits: number | null;
}

export interface AdaptionDatasetProgress {
  percent: number | null;
  processedRows: number | null;
  totalRows: number | null;
}

export interface AdaptionDatasetIssue {
  message: string;
  code: string | null;
  level: string | null;
}

export interface AdaptionDatasetStatus {
  datasetId: string;
  status: AdaptionDatasetStatusValue;
  rowCount: number | null;
  progress: AdaptionDatasetProgress | null;
  error: AdaptionDatasetIssue | null;
}

export interface AdaptionDatasetSummary {
  datasetId: string;
  name: string;
  status: AdaptionDatasetStatusValue | null;
  rowCount: number | null;
  description: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface AdaptionDatasetList {
  datasets: AdaptionDatasetSummary[];
  nextCursor: string | null;
}

/** The `dataset_prompt` ("Dataset Details") derived from a universe's canon. */
export interface AdaptionCanonBrief {
  suggestedName: string;
  prompt: string;
  universeTitle: string;
  counts: {
    characters: number;
    powerRules: number;
    storyArcs: number;
    canonFacts: number;
  };
  promptChars: number;
  groundingBudgetChars: number;
}

/** Body of POST /api/adaption/datasets */
export interface AdaptionDatasetRequest {
  universeId: string;
  name: string;
  datasetPrompt: string;
  rows: number;
  trainingType: AdaptionTrainingType;
  estimate: boolean;
  idempotencyKey?: string;
}

export interface AdaptionDatasetResponse {
  result: AdaptionInventResult;
}

export interface AdaptionStatusResponse {
  status: AdaptionPublicStatus;
  service?: AdaptionServiceHealth;
}
