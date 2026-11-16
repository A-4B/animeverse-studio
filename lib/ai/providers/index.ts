import { getAdaptionApiKey } from "@/lib/adaption/config";
import { getGeminiApiKey, getOpenAiApiKey } from "@/lib/ai/config";
import { AiError } from "@/lib/ai/errors";
import { createAdaptionProvider } from "@/lib/ai/providers/adaption";
import { createGeminiProvider } from "@/lib/ai/providers/gemini";
import { createOpenAiProvider } from "@/lib/ai/providers/openai";
import type { AiConfig, AiProvider } from "@/lib/ai/types";

/**
 * Provider registry. Adding a third provider means: write an adapter that
 * satisfies `AiProvider`, add it here, and expose its key in config.ts.
 * See docs/SPRINT_BACKLOG.md.
 */
export function getLiveProvider(config: AiConfig): AiProvider {
  if (config.mode !== "live" || !config.provider || !config.model) {
    throw new AiError("No live AI provider is configured.", "not_configured", 503);
  }

  if (config.provider === "gemini") {
    const key = getGeminiApiKey();
    if (!key) {
      throw new AiError(
        "GEMINI_API_KEY is missing, so the Gemini provider cannot be used.",
        "not_configured",
        503,
      );
    }
    return createGeminiProvider(key, config.model);
  }

  if (config.provider === "adaption") {
    // The key itself is used by the Python bridge, never here; this only fails
    // closed when the credential that selects Adaption has since disappeared.
    if (!getAdaptionApiKey()) {
      throw new AiError(
        "ADAPTION_API_KEY is missing, so the Adaption provider cannot be used.",
        "not_configured",
        503,
      );
    }
    return createAdaptionProvider(config.model);
  }

  const key = getOpenAiApiKey();
  if (!key) {
    throw new AiError(
      "OPENAI_API_KEY is missing, so the OpenAI provider cannot be used.",
      "not_configured",
      503,
    );
  }
  return createOpenAiProvider(key, config.model);
}

export { createAdaptionProvider, createGeminiProvider, createOpenAiProvider };
