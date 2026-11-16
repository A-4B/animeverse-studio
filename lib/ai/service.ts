import { getAiConfig } from "@/lib/ai/config";
import { renderCanonIndex, renderContextForPrompt } from "@/lib/ai/context";
import {
  demoCharacterIdeas,
  demoPowerSystemIdeas,
  demoStoryOutline,
  demoUniverseIdeas,
} from "@/lib/ai/demo";
import { AiError } from "@/lib/ai/errors";
import { heuristicLoreCheck } from "@/lib/ai/heuristic-lore";
import { parseModelOutput } from "@/lib/ai/json";
import {
  buildCharacterPrompt,
  buildLoreCheckPrompt,
  buildPowerSystemPrompt,
  buildStoryPrompt,
  buildUniversePrompt,
  CHARACTER_SYSTEM_PROMPT,
  LORE_SYSTEM_PROMPT,
  POWER_SYSTEM_SYSTEM_PROMPT,
  STORY_SYSTEM_PROMPT,
  systemPromptFor,
  UNIVERSE_SYSTEM_PROMPT,
  type AssistPromptArgs,
} from "@/lib/ai/prompts";
import { getLiveProvider } from "@/lib/ai/providers";
import { selectRelevantEntries } from "@/lib/ai/retrieval";
import {
  characterIdeasSchema,
  loreCheckSchema,
  powerSystemIdeasSchema,
  storyOutlineSchema,
  universeIdeasSchema,
  type AiIntent,
  type AiTask,
  type CharacterIdeasResult,
  type LoreCheckResult,
  type PowerSystemIdeasResult,
  type StoryOutlineResult,
  type UniverseIdeasResult,
} from "@/lib/ai/schemas";
import type { AiConfig, AiMeta, AiProvider, UniverseContext } from "@/lib/ai/types";

/**
 * The single entry point for every model interaction.
 *
 * Guarantees:
 *  - no live call is made in demo mode,
 *  - a live failure is reported, never silently replaced by sample content,
 *  - every response is validated before it reaches the UI,
 *  - everything is bounded by a timeout and an input-length limit.
 */

export interface AssistArgs {
  intent: AiIntent;
  userRequest?: string;
  draftText?: string;
}

export interface AssistOutcome<TData> {
  task: AiTask;
  intent: AiIntent;
  data: TData;
  meta: AiMeta;
}

export interface LoreOutcome {
  data: LoreCheckResult;
  meta: AiMeta;
  usedEntries: { id: string; title: string; category: string }[];
}

function buildMeta(config: AiConfig, durationMs: number, extraNote?: string): AiMeta {
  const note =
    config.mode === "demo"
      ? [config.reason, extraNote].filter(Boolean).join(" ") || null
      : extraNote ?? null;

  return {
    mode: config.mode,
    provider: config.provider ?? "demo",
    model: config.model ?? "local-sample",
    simulated: config.mode === "demo",
    durationMs,
    timeoutMs: config.timeoutMs,
    note,
  };
}

function enforceInputLimit(text: string, config: AiConfig, label: string): void {
  if (text.length > config.maxInputChars) {
    throw new AiError(
      `${label} is ${text.length} characters, which exceeds the ${config.maxInputChars} character limit. Shorten it and retry.`,
      "input_too_long",
      400,
    );
  }
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")
  );
}

async function callProvider(
  provider: AiProvider,
  request: Parameters<AiProvider["generate"]>[0],
  config: AiConfig,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(
      new AiError(
        `The ${provider.name} request timed out after ${Math.round(config.timeoutMs / 1000)}s. Retry, or raise AI_TIMEOUT_MS.`,
        "timeout",
        504,
      ),
    );
  }, config.timeoutMs);

  try {
    return await provider.generate(request, controller.signal);
  } catch (error) {
    if (error instanceof AiError) throw error;
    if (isAbortError(error)) {
      throw new AiError(
        `The ${provider.name} request timed out after ${Math.round(config.timeoutMs / 1000)}s. Retry, or raise AI_TIMEOUT_MS.`,
        "timeout",
        504,
      );
    }
    const message = error instanceof Error ? error.message : String(error);
    throw new AiError(
      `Could not complete the ${provider.name} request: ${message}`,
      "provider_error",
      502,
      message,
    );
  } finally {
    clearTimeout(timer);
  }
}

function requireItems<T>(items: T[], label: string): T[] {
  if (items.length === 0) {
    throw new AiError(
      `The model returned a valid response but produced no ${label}. Retry, or add more canon detail to give it something to work with.`,
      "invalid_output",
      502,
    );
  }
  return items;
}

async function runLiveSuggestion<TSchema extends Parameters<typeof parseModelOutput>[0]>(
  config: AiConfig,
  system: string,
  prompt: string,
  schema: TSchema,
  label: string,
): Promise<ReturnType<typeof parseModelOutput<TSchema>>> {
  const provider = getLiveProvider(config);
  const raw = await callProvider(
    provider,
    { system, prompt, temperature: 0.8, maxOutputTokens: 8000 },
    config,
  );
  return parseModelOutput(schema, raw, label);
}

export async function generateUniverseIdeas(
  context: UniverseContext,
  args: AssistArgs,
): Promise<AssistOutcome<UniverseIdeasResult>> {
  const config = getAiConfig();
  const userRequest = args.userRequest ?? "";
  const draftText = args.draftText ?? "";
  enforceInputLimit(userRequest, config, "Your request");
  enforceInputLimit(draftText, config, "Your draft");
  const startedAt = Date.now();

  if (config.mode === "demo") {
    const data = demoUniverseIdeas(context, { context, intent: args.intent, userRequest, draftText });
    return { task: "universe", intent: args.intent, data, meta: buildMeta(config, Date.now() - startedAt) };
  }

  const promptArgs: AssistPromptArgs = {
    contextText: renderContextForPrompt(context),
    userRequest,
    draftText,
    intent: args.intent,
  };
  const data = await runLiveSuggestion(
    config,
    systemPromptFor(args.intent, UNIVERSE_SYSTEM_PROMPT),
    buildUniversePrompt(promptArgs),
    universeIdeasSchema,
    "universe suggestion",
  );
  requireItems(
    [...data.directions, ...data.worldRuleSuggestions],
    "universe directions",
  );
  return { task: "universe", intent: args.intent, data, meta: buildMeta(config, Date.now() - startedAt) };
}

export async function generateCharacterIdeas(
  context: UniverseContext,
  args: AssistArgs,
): Promise<AssistOutcome<CharacterIdeasResult>> {
  const config = getAiConfig();
  const userRequest = args.userRequest ?? "";
  const draftText = args.draftText ?? "";
  enforceInputLimit(userRequest, config, "Your request");
  enforceInputLimit(draftText, config, "Your draft");
  const startedAt = Date.now();

  if (config.mode === "demo") {
    const data = demoCharacterIdeas(context, { context, intent: args.intent, userRequest, draftText });
    return { task: "character", intent: args.intent, data, meta: buildMeta(config, Date.now() - startedAt) };
  }

  const promptArgs: AssistPromptArgs = {
    contextText: renderContextForPrompt(context),
    userRequest,
    draftText,
    intent: args.intent,
  };
  const data = await runLiveSuggestion(
    config,
    systemPromptFor(args.intent, CHARACTER_SYSTEM_PROMPT),
    buildCharacterPrompt(promptArgs),
    characterIdeasSchema,
    "character suggestion",
  );
  requireItems(data.concepts, "character concepts");
  return { task: "character", intent: args.intent, data, meta: buildMeta(config, Date.now() - startedAt) };
}

export async function generatePowerSystemIdeas(
  context: UniverseContext,
  args: AssistArgs,
): Promise<AssistOutcome<PowerSystemIdeasResult>> {
  const config = getAiConfig();
  const userRequest = args.userRequest ?? "";
  const draftText = args.draftText ?? "";
  enforceInputLimit(userRequest, config, "Your request");
  enforceInputLimit(draftText, config, "Your draft");
  const startedAt = Date.now();

  if (config.mode === "demo") {
    const data = demoPowerSystemIdeas(context, { context, intent: args.intent, userRequest, draftText });
    return { task: "power", intent: args.intent, data, meta: buildMeta(config, Date.now() - startedAt) };
  }

  const promptArgs: AssistPromptArgs = {
    contextText: renderContextForPrompt(context),
    userRequest,
    draftText,
    intent: args.intent,
  };
  const data = await runLiveSuggestion(
    config,
    systemPromptFor(args.intent, POWER_SYSTEM_SYSTEM_PROMPT),
    buildPowerSystemPrompt(promptArgs),
    powerSystemIdeasSchema,
    "power system suggestion",
  );
  requireItems(data.rules, "power rules");
  return { task: "power", intent: args.intent, data, meta: buildMeta(config, Date.now() - startedAt) };
}

export async function generateStoryOutline(
  context: UniverseContext,
  args: AssistArgs,
): Promise<AssistOutcome<StoryOutlineResult>> {
  const config = getAiConfig();
  const userRequest = args.userRequest ?? "";
  const draftText = args.draftText ?? "";
  enforceInputLimit(userRequest, config, "Your request");
  enforceInputLimit(draftText, config, "Your draft");
  const startedAt = Date.now();

  if (config.mode === "demo") {
    const data = demoStoryOutline(context, { context, intent: args.intent, userRequest, draftText });
    return { task: "story", intent: args.intent, data, meta: buildMeta(config, Date.now() - startedAt) };
  }

  const promptArgs: AssistPromptArgs = {
    contextText: renderContextForPrompt(context),
    userRequest,
    draftText,
    intent: args.intent,
  };
  const data = await runLiveSuggestion(
    config,
    systemPromptFor(args.intent, STORY_SYSTEM_PROMPT),
    buildStoryPrompt(promptArgs),
    storyOutlineSchema,
    "story outline",
  );
  requireItems(data.arcs, "story arcs");
  return { task: "story", intent: args.intent, data, meta: buildMeta(config, Date.now() - startedAt) };
}

/**
 * Lore Guardian v1.
 *
 * Data flow (identical in both modes):
 *  1. build a canon index from premise, world rules, characters, abilities,
 *     power rules, story notes and saved canon facts,
 *  2. select the entries relevant to the proposed text (keyword overlap),
 *  3. in live mode send only those entries to the model; in demo mode run the
 *     local deterministic analyser instead.
 */
export async function checkLoreConsistency(
  context: UniverseContext,
  proposedText: string,
): Promise<LoreOutcome> {
  const config = getAiConfig();
  const text = proposedText.trim();
  enforceInputLimit(text, config, "The passage you pasted");
  const startedAt = Date.now();

  const scored = selectRelevantEntries(context, text, 14);
  const usedEntries = scored.map((item) => ({
    id: item.entry.id,
    title: item.entry.title,
    category: item.entry.category,
  }));

  if (config.mode === "demo") {
    const outcome = heuristicLoreCheck(context, text);
    return {
      data: outcome.result,
      meta: buildMeta(
        config,
        Date.now() - startedAt,
        "Analysed locally with keyword, negation, quantity and entity checks - no language model was used.",
      ),
      usedEntries: outcome.usedEntries,
    };
  }

  const provider = getLiveProvider(config);
  const raw = await callProvider(
    provider,
    {
      system: LORE_SYSTEM_PROMPT,
      prompt: buildLoreCheckPrompt({
        contextText: renderContextForPrompt(context),
        proposedText: text,
        canonIndex: renderCanonIndex(scored),
      }),
      temperature: 0.2,
      maxOutputTokens: 8000,
    },
    config,
  );

  const data = parseModelOutput(loreCheckSchema, raw, "lore check");
  return {
    data,
    meta: buildMeta(config, Date.now() - startedAt),
    usedEntries,
  };
}
