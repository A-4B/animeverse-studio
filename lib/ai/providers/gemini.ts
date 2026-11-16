import { AiError } from "@/lib/ai/errors";
import type { AiGenerationRequest, AiProvider } from "@/lib/ai/types";

interface GeminiPart {
  text?: string;
}

interface GeminiCandidate {
  content?: { parts?: GeminiPart[] };
  finishReason?: string;
}

interface GeminiResponse {
  candidates?: GeminiCandidate[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string; code?: number };
}

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

/**
 * Google Gemini adapter. Uses the REST API directly so the project does not
 * need an extra SDK dependency.
 */
export function createGeminiProvider(apiKey: string, model: string): AiProvider {
  return {
    name: "gemini",
    model,
    async generate(request: AiGenerationRequest, signal: AbortSignal): Promise<string> {
      const url = `${ENDPOINT}/${encodeURIComponent(model)}:generateContent`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: request.system }] },
          contents: [{ role: "user", parts: [{ text: request.prompt }] }],
          generationConfig: {
            temperature: request.temperature ?? 0.8,
            maxOutputTokens: request.maxOutputTokens ?? 1600,
            responseMimeType: "application/json",
          },
        }),
      });

      const payload = (await response.json().catch(() => null)) as GeminiResponse | null;

      if (!response.ok) {
        const detail = payload?.error?.message ?? `HTTP ${response.status}`;
        if (response.status === 429) {
          throw new AiError(
            "Gemini rate limit reached. Wait a moment and retry.",
            "rate_limited",
            429,
            detail,
          );
        }
        if (response.status === 401 || response.status === 403) {
          throw new AiError(
            "Gemini rejected the API key. Check GEMINI_API_KEY and that the Generative Language API is enabled.",
            "provider_error",
            502,
            detail,
          );
        }
        throw new AiError(`Gemini request failed: ${detail}`, "provider_error", 502, detail);
      }

      const blockReason = payload?.promptFeedback?.blockReason;
      if (blockReason) {
        throw new AiError(
          `Gemini refused the request (${blockReason}). Rephrase the prompt and retry.`,
          "provider_error",
          502,
          blockReason,
        );
      }

      const text = (payload?.candidates ?? [])
        .flatMap((candidate) => candidate.content?.parts ?? [])
        .map((part) => part.text ?? "")
        .join("")
        .trim();

      if (!text) {
        const finishReason = payload?.candidates?.[0]?.finishReason ?? "unknown";
        throw new AiError(
          `Gemini returned no text (finish reason: ${finishReason}). Retry the request.`,
          "invalid_output",
          502,
          finishReason,
        );
      }

      return text;
    },
  };
}
