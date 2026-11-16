import { getAiPublicStatus } from "@/lib/ai/config";
import { handleApi } from "@/lib/api/http";

/** Exposes only non-sensitive provider information to the client. */
export async function GET() {
  return handleApi(async () => ({ status: getAiPublicStatus() }));
}
