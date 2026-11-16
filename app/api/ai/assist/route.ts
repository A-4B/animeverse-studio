import { loadUniverseContext } from "@/lib/ai/context";
import {
  generateCharacterIdeas,
  generatePowerSystemIdeas,
  generateStoryOutline,
  generateUniverseIdeas,
} from "@/lib/ai/service";
import { handleApi, readJsonBody } from "@/lib/api/http";
import { aiAssistRequestSchema } from "@/lib/validation/ai";

/**
 * POST /api/ai/assist
 *
 * Server-side only: this is where provider selection, timeouts, JSON
 * validation and demo-mode routing happen. The browser never sees an API key.
 */
export async function POST(request: Request) {
  return handleApi(async () => {
    const input = aiAssistRequestSchema.parse(await readJsonBody(request));
    const context = await loadUniverseContext(input.universeId);

    const args = {
      intent: input.intent,
      userRequest: input.userRequest,
      draftText: input.draftText,
    };

    switch (input.task) {
      case "universe":
        return await generateUniverseIdeas(context, args);
      case "character":
        return await generateCharacterIdeas(context, args);
      case "power":
        return await generatePowerSystemIdeas(context, args);
      case "story":
        return await generateStoryOutline(context, args);
    }
  });
}
