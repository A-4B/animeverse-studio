import { ZodError } from "zod";

import { downloadAdaptionDataset } from "@/lib/adaption/client";
import { AdaptionError } from "@/lib/adaption/errors";
import { jsonError, zodErrorResponse } from "@/lib/api/http";
import { adaptionDatasetIdSchema, adaptionDownloadQuerySchema } from "@/lib/validation/adaption";

/**
 * GET /api/adaption/datasets/[datasetId]/download?format=jsonl
 *
 * Streams the generated rows back to the browser as a file download. The bytes
 * come straight from Adaption through the bridge — they are never re-encoded or
 * replaced, so a failed download cannot be mistaken for a successful one.
 *
 * This route cannot use `handleApi` (which always returns JSON), so it maps
 * errors itself using the same envelopes.
 */
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ datasetId: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const { datasetId } = await context.params;
    const id = adaptionDatasetIdSchema.parse(datasetId);
    const { format } = adaptionDownloadQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );

    const file = await downloadAdaptionDataset(id, format);

    return new Response(file.body, {
      status: 200,
      headers: {
        "content-type": file.contentType,
        "content-disposition": `attachment; filename="${file.filename}"`,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof ZodError) return zodErrorResponse(error);
    if (error instanceof AdaptionError) {
      return jsonError(error.message, error.status, { kind: error.kind, detail: error.detail });
    }
    console.error("[api] unhandled adaption download error", error);
    return jsonError("The dataset download failed. Retry.", 500, { kind: "server_error" });
  }
}
