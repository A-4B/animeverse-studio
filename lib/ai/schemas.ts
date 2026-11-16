import { z } from "zod";

export const AI_TASKS = ["universe", "character", "power", "story"] as const;
export const AI_INTENTS = [
  "brainstorm",
  "expand",
  "alternatives",
  "improve",
  "originality",
  "outline",
] as const;

export type AiTask = (typeof AI_TASKS)[number];
export type AiIntent = (typeof AI_INTENTS)[number];

/** Tolerant string: models occasionally omit optional fields entirely. */
const loose = () => z.string().trim().catch("");

export const ideaSchema = z.object({
  title: z.string().trim().min(1).catch("Untitled idea"),
  detail: loose(),
  tradeoff: loose(),
});

const characterConceptSchema = z.object({
  name: z.string().trim().min(1).catch("Unnamed character"),
  role: loose(),
  personality: loose(),
  motivation: loose(),
  goal: loose(),
  fearOrFlaw: loose(),
  strengths: loose(),
  weaknesses: loose(),
  backstory: loose(),
  relationships: loose(),
  abilities: loose(),
  creatorNotes: loose(),
});

const powerRuleSuggestionSchema = z.object({
  name: z.string().trim().min(1).catch("Unnamed rule"),
  description: loose(),
  origin: loose(),
  activation: loose(),
  cost: loose(),
  limitations: loose(),
  counters: loose(),
  progression: loose(),
});

const storyArcSuggestionSchema = z.object({
  title: z.string().trim().min(1).catch("Untitled arc"),
  summary: loose(),
  centralConflict: loose(),
  turningPoint: loose(),
  endingHook: loose(),
});

const nullableLoose = () =>
  z
    .string()
    .nullish()
    .transform((value) => (typeof value === "string" && value.trim().length > 0 ? value.trim() : null))
    .catch(null);

const stringList = (max = 6) => z.array(z.string().trim().min(1)).max(max).catch([]);

export const universeIdeasSchema = z.object({
  headline: z.string().trim().min(1).catch("Suggested directions"),
  directions: z.array(ideaSchema).catch([]),
  worldRuleSuggestions: z.array(ideaSchema).catch([]),
  questionsToConsider: stringList(),
  clarifyingQuestion: nullableLoose(),
  canonNotes: nullableLoose(),
});

export const characterIdeasSchema = z.object({
  headline: z.string().trim().min(1).catch("Character concepts"),
  concepts: z.array(characterConceptSchema).catch([]),
  questionsToConsider: stringList(),
  clarifyingQuestion: nullableLoose(),
  canonNotes: nullableLoose(),
});

export const powerSystemIdeasSchema = z.object({
  headline: z.string().trim().min(1).catch("Power system suggestions"),
  rules: z.array(powerRuleSuggestionSchema).catch([]),
  balancingNotes: stringList(8),
  questionsToConsider: stringList(),
  clarifyingQuestion: nullableLoose(),
  canonNotes: nullableLoose(),
});

export const storyOutlineSchema = z.object({
  headline: z.string().trim().min(1).catch("Story outline"),
  arcs: z.array(storyArcSuggestionSchema).catch([]),
  questionsToConsider: stringList(),
  clarifyingQuestion: nullableLoose(),
  canonNotes: nullableLoose(),
});

export const LORE_STATUSES = [
  "no_conflict",
  "potential_contradiction",
  "insufficient_canon",
] as const;
export const LORE_STATUS_LABELS: Record<(typeof LORE_STATUSES)[number], string> = {
  no_conflict: "No obvious conflict found",
  potential_contradiction: "Potential contradiction",
  insufficient_canon: "Insufficient canon information",
};

export const LORE_ISSUE_TYPES = [
  "direct_contradiction",
  "possible_tension",
  "not_established",
] as const;
export const LORE_ISSUE_TYPE_LABELS: Record<(typeof LORE_ISSUE_TYPES)[number], string> = {
  direct_contradiction: "Direct contradiction",
  possible_tension: "Possible tension",
  not_established: "Not established by canon",
};

export const loreIssueSchema = z.object({
  type: z.enum(LORE_ISSUE_TYPES).catch("possible_tension"),
  proposedDetail: loose(),
  canonFact: loose(),
  explanation: loose(),
  suggestion: loose(),
  confidence: z.enum(["low", "medium", "high"]).catch("medium"),
});

export const loreCheckSchema = z.object({
  status: z.enum(LORE_STATUSES).catch("insufficient_canon"),
  summary: loose(),
  issues: z.array(loreIssueSchema).catch([]),
  questionsForCreator: stringList(8),
});

export type Idea = z.infer<typeof ideaSchema>;
export type CharacterConcept = z.infer<typeof characterConceptSchema>;
export type PowerRuleSuggestion = z.infer<typeof powerRuleSuggestionSchema>;
export type StoryArcSuggestion = z.infer<typeof storyArcSuggestionSchema>;
export type UniverseIdeasResult = z.infer<typeof universeIdeasSchema>;
export type CharacterIdeasResult = z.infer<typeof characterIdeasSchema>;
export type PowerSystemIdeasResult = z.infer<typeof powerSystemIdeasSchema>;
export type StoryOutlineResult = z.infer<typeof storyOutlineSchema>;
export type LoreCheckResult = z.infer<typeof loreCheckSchema>;
export type LoreIssue = z.infer<typeof loreIssueSchema>;
export type LoreStatus = (typeof LORE_STATUSES)[number];

export const SCHEMA_BY_TASK = {
  universe: universeIdeasSchema,
  character: characterIdeasSchema,
  power: powerSystemIdeasSchema,
  story: storyOutlineSchema,
} as const;

export type TaskResultMap = {
  universe: UniverseIdeasResult;
  character: CharacterIdeasResult;
  power: PowerSystemIdeasResult;
  story: StoryOutlineResult;
};
