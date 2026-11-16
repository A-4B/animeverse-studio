import { getAdaptionDatasetStatus } from "@/lib/adaption/client";
import { handleApi } from "@/lib/api/http";
import { adaptionDatasetIdSchema } from "@/lib/validation/adaption";

/**
 * GET /api/adaption/datasets/[datasetId]
 *
 * A single Adaption status poll. Used by the UI to track progress between the
 * (long) wait calls so progress can be shown as it happens.
 */
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ datasetId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { datasetId } = await context.params;
  return handleApi(async () => {
    const id = adaptionDatasetIdSchema.parse(datasetId);
    const status = await getAdaptionDatasetStatus(id);
    return { status };
  });
}
