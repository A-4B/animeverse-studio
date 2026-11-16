import { checkAdaptionServiceHealth } from "@/lib/adaption/client";
import { getAdaptionPublicStatus } from "@/lib/adaption/config";
import { handleApi } from "@/lib/api/http";

/**
 * GET /api/adaption/status
 *
 * Reports the Adaption integration state without ever touching the credential.
 * `status` is configuration-only and safe to always show; `service` is a live
 * loopback probe of the Python bridge, so it reflects whether the bridge is
 * actually running right now.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const includeService = url.searchParams.get("service") !== "0";

  return handleApi(async () => {
    const status = getAdaptionPublicStatus();
    if (!includeService) return { status };
    return { status, service: await checkAdaptionServiceHealth() };
  });
}
