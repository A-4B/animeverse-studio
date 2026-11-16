import { buildCanonDatasetBrief } from "@/lib/adaption/dataset-brief";
import { handleApi } from "@/lib/api/http";

/**
 * GET /api/adaption/brief?universeId=...
 *
 * Derives the Adaption `dataset_prompt` from a universe's saved canon. This is
 * the integration's join point: the creator's own world-building drives what
 * Adaption generates, so the rows are grounded in their canon rather than
 * generic.
 *
 * Nothing is sent to Adaption here — this only renders the brief so the
 * creator can review and edit it before submitting.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleApi(async () => {
    const universeId = new URL(request.url).searchParams.get("universeId")?.trim() ?? "";
    const brief = await buildCanonDatasetBrief(universeId);
    return { brief };
  });
}
