import type { AiIntent, AiTask } from "@/lib/ai/schemas";

export type { AiIntent, AiTask };

/** Providers that can actually reach a model over the network. */
export type LiveProviderName = "gemini" | "openai" | "adaption";

/**
 * `demo` means: no model was called. Every response produced in demo mode is
 * deterministic, locally generated, and labelled as simulated in the UI.
 */
export type AiMode = "live" | "demo";

export interface AiGenerationRequest {
  system: string;
  prompt: string;
  temperature?: number;
  maxOutputTokens?: number;
}

/** Minimal contract every live provider adapter implements. */
export interface AiProvider {
  readonly name: LiveProviderName;
  readonly model: string;
  generate(request: AiGenerationRequest, signal: AbortSignal): Promise<string>;
}

export interface AiConfig {
  mode: AiMode;
  provider: LiveProviderName | null;
  model: string | null;
  /** Human-readable explanation of why demo mode is active. */
  reason: string | null;
  timeoutMs: number;
  maxInputChars: number;
}

/** Metadata attached to every AI response so the UI can label it honestly. */
export interface AiMeta {
  mode: AiMode;
  provider: string;
  model: string;
  simulated: boolean;
  durationMs: number;
  timeoutMs: number;
  note: string | null;
}

export interface UniverseContextUniverse {
  id: string;
  title: string;
  logline: string;
  genre: string;
  tone: string;
  status: string;
  premise: string;
  centralConflict: string;
  worldRules: string;
  history: string;
}

export interface UniverseContextCharacter {
  id: string;
  name: string;
  role: string;
  age: string;
  personality: string;
  motivation: string;
  goal: string;
  fearOrFlaw: string;
  strengths: string;
  weaknesses: string;
  backstory: string;
  relationships: string;
  abilities: string;
}

export interface UniverseContextPowerRule {
  id: string;
  name: string;
  description: string;
  origin: string;
  activation: string;
  cost: string;
  limitations: string;
  counters: string;
  progression: string;
}

export interface UniverseContextStoryArc {
  id: string;
  title: string;
  summary: string;
  centralConflict: string;
  turningPoint: string;
  endingHook: string;
  order: number;
}

export interface UniverseContextCanonFact {
  id: string;
  category: string;
  title: string;
  content: string;
  sourceType: string;
}

/** Everything the AI layer is allowed to know about a universe. */
export interface UniverseContext {
  universe: UniverseContextUniverse;
  characters: UniverseContextCharacter[];
  powerRules: UniverseContextPowerRule[];
  storyArcs: UniverseContextStoryArc[];
  canonFacts: UniverseContextCanonFact[];
}
