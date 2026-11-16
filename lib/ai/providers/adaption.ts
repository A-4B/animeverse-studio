import { generateAdaptionText } from "@/lib/adaption/client";
import { isAdaptionError, type AdaptionErrorKind } from "@/lib/adaption/errors";
import { ADAPTION_AUTO_MODEL } from "@/lib/ai/config";
import { AiError, type AiErrorKind } from "@/lib/ai/errors";
import type { AiGenerationRequest, AiProvider } from "@/lib/ai/types";

/**
 * Adaption adapter for the AI layer.
 *
 * The Adaption SDK is Python-only, so generation is delegated to the loopback
 * bridge (`generateAdaptionText` → `services/adaption`), which resolves a real
 * model id from the account when none is configured. Failures are re-expressed
 * as an `AiError` so every AI route keeps one error vocabulary and one set of
 * HTTP statuses.
 */

/** The bridge's coarse kinds mapped onto the AI layer's kinds. */
const AI_KIND_BY_ADAPTION_KIND: Record<AdaptionErrorKind, AiErrorKind> = {
  not_configured: "not_configured",
  service_unavailable: "not_configured",
  timeout: "timeout",
  upstream_error: "provider_error",
  invalid_output: "invalid_output",
  rate_limited: "rate_limited",
  not_found: "provider_error",
  invalid_request: "invalid_request",
};

export function createAdaptionProvider(model: string): AiProvider {
  // The sentinel means "omit the id and let the bridge ask Adaption for one".
  const configuredModel = model === ADAPTION_AUTO_MODEL ? null : model;

  return {
    name: "adaption",
    model,
    async generate(request: AiGenerationRequest, signal: AbortSignal): Promise<string> {
      try {
        const result = await generateAdaptionText(
          {
            model: configuredModel,
            instructions: request.system,
            input: request.prompt,
            temperature: request.temperature,
            maxOutputTokens: request.maxOutputTokens,
          },
          signal,
        );
        return result.text;
      } catch (caught) {
        if (isAdaptionError(caught)) {
          throw new AiError(
            caught.message,
            AI_KIND_BY_ADAPTION_KIND[caught.kind],
            undefined,
            caught.detail ?? undefined,
          );
        }
        throw caught;
      }
    },
  };
}
