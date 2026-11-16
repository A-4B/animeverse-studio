import { loadUniverseContext } from "@/lib/ai/context";
import { checkLoreConsistency } from "@/lib/ai/service";
import { handleApi, readJsonBody } from "@/lib/api/http";
import { loreCheckRequestSchema } from "@/lib/validation/ai";

/**
 * POST /api/ai/lore-check
 *
 * Lore Guardian v1: compares the pasted passage against the saved canon and
 * returns structured, explainable findings. In demo mode the analysis runs
 * locally (deterministic rules, no model call) and is labelled as such.
 */
export async function POST(request: Request) {
  return handleApi(async () => {
    const input = loreCheckRequestSchema.parse(await readJsonBody(request));
    const context = await loadUniverseContext(input.universeId);
    return await checkLoreConsistency(context, input.proposedText);
  });
}
