import { inventAdaptionDataset, listAdaptionDatasets } from "@/lib/adaption/client";
import { handleApi, NotFoundError, readJsonBody } from "@/lib/api/http";
import { prisma } from "@/lib/db/prisma";
import { adaptionDatasetRequestSchema, adaptionListQuerySchema } from "@/lib/validation/adaption";

/**
 * POST /api/adaption/datasets
 *
 * Submits a canon-grounded dataset job to Adaption through the Python bridge.
 * The dataset prompt is the creator-reviewed brief produced by
 * /api/adaption/brief; the universe must exist so the "grounded in your canon"
 * claim stays true.
 *
 * When `estimate` is true Adaption prices the request without generating rows,
 * which is the default path in the UI so a creator can see the credit cost
 * before spending anything.
 *
 * Nothing is simulated: if the bridge is unreachable, unconfigured, or Adaption
 * rejects the request, the failure is surfaced as-is.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return handleApi(async () => {
    const input = adaptionDatasetRequestSchema.parse(await readJsonBody(request));

    const universe = await prisma.universe.findUnique({
      where: { id: input.universeId },
      select: { id: true },
    });
    if (!universe) throw new NotFoundError("That universe no longer exists.");

    const result = await inventAdaptionDataset({
      name: input.name,
      datasetPrompt: input.datasetPrompt,
      rows: input.rows,
      trainingType: input.trainingType,
      estimate: input.estimate,
      idempotencyKey: input.idempotencyKey,
    });

    return { result };
  });
}

/** GET /api/adaption/datasets — lists datasets already on the Adaption team. */
export async function GET(request: Request) {
  return handleApi(async () => {
    const query = adaptionListQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const list = await listAdaptionDatasets(query);
    return { list };
  });
}
