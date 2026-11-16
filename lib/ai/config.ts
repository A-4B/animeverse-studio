import { getAdaptionApiKey } from "@/lib/adaption/config";
import type { AiConfig, AiMode, LiveProviderName } from "@/lib/ai/types";

export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
export const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
export const DEFAULT_TIMEOUT_MS = 30_000;
export const DEFAULT_MAX_INPUT_CHARS = 4_000;

/**
 * Sentinel used in place of an Adaption model id. The bridge resolves a real
 * model from the account (`client.models.list`) rather than this project
 * inventing one, so the label stays honest when ADAPTION_MODEL is not set.
 */
export const ADAPTION_AUTO_MODEL = "auto";

/** Human-readable provider names, shared by the status banner and the API. */
const PROVIDER_LABELS: Record<LiveProviderName, string> = {
  gemini: "Google Gemini",
  openai: "OpenAI",
  adaption: "Adaption",
};

function readPositiveInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(raw ?? "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

export function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  return key ? key : null;
}

export function getOpenAiApiKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  return key ? key : null;
}

/**
 * Adaption has no model list of its own here: the Python bridge asks Adaption
 * which hosted models the key may call. When ADAPTION_MODEL is unset the label
 * is ADAPTION_AUTO_MODEL and the bridge picks.
 */
export function getAdaptionModel(): string {
  return process.env.ADAPTION_MODEL?.trim() || ADAPTION_AUTO_MODEL;
}

/**
 * Resolves which provider (if any) can serve a live request.
 *
 * Resolution order for AI_PROVIDER="auto": Gemini -> OpenAI -> Adaption -> demo.
 * Forcing "gemini" / "openai" / "adaption" without the matching credential does
 * NOT silently call another provider; it drops into demo mode with a reason
 * string so the UI can explain what is missing.
 */
export function getAiConfig(): AiConfig {
  const requested = (process.env.AI_PROVIDER ?? "auto").trim().toLowerCase() || "auto";
  const timeoutMs = readPositiveInt(process.env.AI_TIMEOUT_MS, DEFAULT_TIMEOUT_MS, 5_000, 120_000);
  const maxInputChars = readPositiveInt(
    process.env.AI_MAX_INPUT_CHARS,
    DEFAULT_MAX_INPUT_CHARS,
    200,
    20_000,
  );

  const geminiKey = getGeminiApiKey();
  const openAiKey = getOpenAiApiKey();
  const adaptionKey = getAdaptionApiKey();
  const geminiModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const openAiModel = process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;

  const live = (provider: LiveProviderName, model: string): AiConfig => ({
    mode: "live",
    provider,
    model,
    reason: null,
    timeoutMs,
    maxInputChars,
  });

  const demo = (reason: string): AiConfig => ({
    mode: "demo",
    provider: null,
    model: null,
    reason,
    timeoutMs,
    maxInputChars,
  });

  if (requested === "demo") {
    return demo("AI_PROVIDER is set to \"demo\", so no model is called.");
  }

  if (requested === "gemini") {
    if (geminiKey) return live("gemini", geminiModel);
    return demo("AI_PROVIDER is \"gemini\" but GEMINI_API_KEY is not set.");
  }

  if (requested === "openai") {
    if (openAiKey) return live("openai", openAiModel);
    return demo("AI_PROVIDER is \"openai\" but OPENAI_API_KEY is not set.");
  }

  if (requested === "adaption") {
    if (adaptionKey) return live("adaption", getAdaptionModel());
    return demo("AI_PROVIDER is \"adaption\" but ADAPTION_API_KEY is not set.");
  }

  if (requested !== "auto") {
    return demo(
      `AI_PROVIDER value "${requested}" is not recognised (expected auto, gemini, openai, adaption or demo).`,
    );
  }

  if (geminiKey) return live("gemini", geminiModel);
  if (openAiKey) return live("openai", openAiModel);
  if (adaptionKey) return live("adaption", getAdaptionModel());
  return demo("No GEMINI_API_KEY, OPENAI_API_KEY or ADAPTION_API_KEY is configured.");
}

export interface AiPublicStatus {
  mode: AiMode;
  providerLabel: string;
  modelLabel: string | null;
  reason: string | null;
}

/** Client-safe summary used by the mode banner in the UI shell. */
export function getAiPublicStatus(): AiPublicStatus {
  const config = getAiConfig();
  if (config.mode === "live" && config.provider) {
    return {
      mode: "live",
      providerLabel: PROVIDER_LABELS[config.provider],
      modelLabel: config.model,
      reason: null,
    };
  }
  return {
    mode: "demo",
    providerLabel: "Demo mode",
    modelLabel: null,
    reason: config.reason,
  };
}

export function describeMode(mode: AiMode, provider: string, model: string): string {
  if (mode === "demo") {
    return "Demo mode - locally generated sample responses, no model was called.";
  }
  return `Live model: ${provider} (${model}).`;
}
