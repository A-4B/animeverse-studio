import { AiError } from "@/lib/ai/errors";
import type { AiGenerationRequest, AiProvider } from "@/lib/ai/types";

interface OpenAiChoice {
  message?: { content?: string | null; refusal?: string | null };
  finish_reason?: string;
}

interface OpenAiResponse {
  choices?: OpenAiChoice[];
  error?: { message?: string; code?: string; type?: string };
}

const ENDPOINT = "https://api.openai.com/v1/chat/completions";

/**
 * OpenAI adapter. Uses the REST API directly so the project does not need an
 * extra SDK dependency.
 *
 * `max_completion_tokens` is used instead of the legacy `max_tokens`, which
 * means OPENAI_MODEL must be a gpt-4o-family model or newer (the default,
 * gpt-4o-mini, qualifies).
 */
export function createOpenAiProvider(apiKey: string, model: string): AiProvider {
  return {
    name: "openai",
    model,
    async generate(request: AiGenerationRequest, signal: AbortSignal): Promise<string> {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        signal,
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: request.system },
            { role: "user", content: request.prompt },
          ],
          temperature: request.temperature ?? 0.8,
          max_completion_tokens: request.maxOutputTokens ?? 1600,
          response_format: { type: "json_object" },
        }),
      });

      const payload = (await response.json().catch(() => null)) as OpenAiResponse | null;

      if (!response.ok) {
        const detail = payload?.error?.message ?? `HTTP ${response.status}`;
        if (response.status === 429) {
          throw new AiError(
            "OpenAI rate limit or quota reached. Wait a moment and retry.",
            "rate_limited",
            429,
            detail,
          );
        }
        if (response.status === 401 || response.status === 403) {
          throw new AiError(
            "OpenAI rejected the API key. Check OPENAI_API_KEY and the model name.",
            "provider_error",
            502,
            detail,
          );
        }
        throw new AiError(`OpenAI request failed: ${detail}`, "provider_error", 502, detail);
      }

      const choice = payload?.choices?.[0];
      if (choice?.message?.refusal) {
        throw new AiError(
          "OpenAI refused to answer this request. Rephrase the prompt and retry.",
          "provider_error",
          502,
          choice.message.refusal,
        );
      }

      const text = (choice?.message?.content ?? "").trim();
      if (!text) {
        throw new AiError(
          `OpenAI returned no text (finish reason: ${choice?.finish_reason ?? "unknown"}). Retry the request.`,
          "invalid_output",
          502,
          choice?.finish_reason,
        );
      }

      return text;
    },
  };
}
