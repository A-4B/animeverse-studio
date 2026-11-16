import { z } from "zod";

import {
  ADAPTION_DATASET_STATUSES,
  ADAPTION_DOWNLOAD_FORMATS,
  ADAPTION_TRAINING_TYPES,
} from "@/lib/adaption/types";

/**
 * Validation boundary for the Adaption routes.
 *
 * These limits are duplicated (deliberately, and kept identical) by pydantic
 * models in the Python bridge, so a malformed request is rejected before it can
 * reach Adaption even if one of the two layers is bypassed.
 */

export const ADAPTION_MIN_ROWS = 5;
export const ADAPTION_MAX_ROWS = 5_000;
export const ADAPTION_MIN_PROMPT_CHARS = 80;
export const ADAPTION_MAX_PROMPT_CHARS = 12_000;
export const ADAPTION_MIN_TIMEOUT_SECONDS = 5;
export const ADAPTION_MAX_TIMEOUT_SECONDS = 900;

/** Body accepted by POST /api/adaption/datasets */
export const adaptionDatasetRequestSchema = z.object({
  universeId: z.string().trim().min(1, "A universe is required").max(64),
  name: z
    .string({ required_error: "Name is required" })
    .trim()
    .min(3, "Give the dataset a name of at least 3 characters")
    .max(120, "Dataset name must be 120 characters or fewer"),
  datasetPrompt: z
    .string({ required_error: "Dataset prompt is required" })
    .trim()
    .min(
      ADAPTION_MIN_PROMPT_CHARS,
      `Describe the dataset in at least ${ADAPTION_MIN_PROMPT_CHARS} characters`,
    )
    .max(
      ADAPTION_MAX_PROMPT_CHARS,
      `Dataset details must be ${ADAPTION_MAX_PROMPT_CHARS} characters or fewer`,
    ),
  rows: z
    .number({ required_error: "Must be a number" })
    .int("Rows must be a whole number")
    .min(ADAPTION_MIN_ROWS, `Ask for at least ${ADAPTION_MIN_ROWS} rows`)
    .max(ADAPTION_MAX_ROWS, `Ask for at most ${ADAPTION_MAX_ROWS} rows`),
  trainingType: z.enum(ADAPTION_TRAINING_TYPES).default("instruction_dataset"),
  estimate: z.boolean().default(false),
  idempotencyKey: z.string().trim().min(8).max(200).optional(),
});

/** Body accepted by POST /api/adaption/datasets/[datasetId]/wait */
export const adaptionWaitRequestSchema = z.object({
  timeoutSeconds: z
    .number()
    .int()
    .min(ADAPTION_MIN_TIMEOUT_SECONDS)
    .max(ADAPTION_MAX_TIMEOUT_SECONDS)
    .default(120),
});

/** Query accepted by GET /api/adaption/datasets */
export const adaptionListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(200).optional(),
  status: z.enum(ADAPTION_DATASET_STATUSES).optional(),
});

/** Query accepted by the download route. */
export const adaptionDownloadQuerySchema = z.object({
  format: z.enum(ADAPTION_DOWNLOAD_FORMATS).default("jsonl"),
});

export const adaptionDatasetIdSchema = z
  .string({ required_error: "A dataset id is required" })
  .trim()
  .min(1, "A dataset id is required")
  .max(128);

export type AdaptionDatasetInput = z.infer<typeof adaptionDatasetRequestSchema>;
export type AdaptionWaitInput = z.infer<typeof adaptionWaitRequestSchema>;
