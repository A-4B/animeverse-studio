import { waitForAdaptionDataset } from "@/lib/adaption/client";
import { handleApi } from "@/lib/api/http";
import { adaptionDatasetIdSchema, adaptionWaitRequestSchema } from "@/lib/validation/adaption";

/**
 * POST /api/adaption/datasets/[datasetId]/wait
 *
 * Blocks (server-side, via the bridge's SDK polling helper) until the dataset
 * reaches a terminal status or the timeout elapses. A timeout is reported as a
 * 504 so the UI can offer "keep waiting" instead of pretending the job failed.
 *
 * The body is optional: an empty request uses the schema defaults.
 */
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ datasetId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const { datasetId } = await context.params;
  return handleApi(async () => {
    const id = adaptionDatasetIdSchema.parse(datasetId);
    const text = await request.text();
    const body = text ? (JSON.parse(text) as unknown) : {};
    const input = adaptionWaitRequestSchema.parse(body);
    const status = await waitForAdaptionDataset(id, input.timeoutSeconds);
    return { status };
  });
}
