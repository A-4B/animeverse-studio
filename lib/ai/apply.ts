import type { SuggestionItem } from "@/lib/ai/present";

/**
 * Pure mapping from an accepted AI suggestion into editor form values.
 *
 * Kept free of React so it can be unit tested directly, and so the exact
 * behaviour of "Apply to form" is verifiable rather than implicit in JSX.
 */

export interface CharacterFormValues {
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
  creatorNotes: string;
}

export interface PowerRuleFormValues {
  name: string;
  description: string;
  origin: string;
  activation: string;
  cost: string;
  limitations: string;
  counters: string;
  progression: string;
}

export interface StoryArcFormValues {
  title: string;
  summary: string;
  centralConflict: string;
  turningPoint: string;
  endingHook: string;
  order: string;
}

export const EMPTY_CHARACTER: CharacterFormValues = {
  name: "",
  role: "",
  age: "",
  personality: "",
  motivation: "",
  goal: "",
  fearOrFlaw: "",
  strengths: "",
  weaknesses: "",
  backstory: "",
  relationships: "",
  abilities: "",
  creatorNotes: "",
};

export const EMPTY_POWER_RULE: PowerRuleFormValues = {
  name: "",
  description: "",
  origin: "",
  activation: "",
  cost: "",
  limitations: "",
  counters: "",
  progression: "",
};

export const EMPTY_STORY_ARC: StoryArcFormValues = {
  title: "",
  summary: "",
  centralConflict: "",
  turningPoint: "",
  endingHook: "",
  order: "",
};

const CHARACTER_FIELDS: Record<string, keyof CharacterFormValues> = {
  Role: "role",
  Age: "age",
  Motivation: "motivation",
  Goal: "goal",
  "Fear or flaw": "fearOrFlaw",
  Strengths: "strengths",
  Weaknesses: "weaknesses",
  Abilities: "abilities",
  Relationships: "relationships",
  Backstory: "backstory",
  "Creator notes": "creatorNotes",
};

const POWER_FIELDS: Record<string, keyof PowerRuleFormValues> = {
  Origin: "origin",
  Activation: "activation",
  Cost: "cost",
  Limitations: "limitations",
  Counters: "counters",
  Progression: "progression",
};

const STORY_FIELDS: Record<string, keyof StoryArcFormValues> = {
  "Central conflict": "centralConflict",
  "Turning point": "turningPoint",
  "Ending hook": "endingHook",
};

/**
 * Suggested text replaces the current form value for the fields the model
 * returned. The form is never submitted on the creator's behalf, so an applied
 * suggestion is always reviewable before it is persisted.
 */
export function applyCharacterSuggestion(
  item: SuggestionItem,
  values: CharacterFormValues,
): CharacterFormValues {
  const next: CharacterFormValues = {
    ...values,
    name: item.title || values.name,
    personality: item.detail || values.personality,
  };
  for (const entry of item.fields) {
    const key = CHARACTER_FIELDS[entry.label];
    if (key) next[key] = entry.value;
  }
  return next;
}

export function applyPowerSuggestion(
  item: SuggestionItem,
  values: PowerRuleFormValues,
): PowerRuleFormValues {
  const next: PowerRuleFormValues = {
    ...values,
    name: item.title || values.name,
    description: item.detail || values.description,
  };
  for (const entry of item.fields) {
    const key = POWER_FIELDS[entry.label];
    if (key) next[key] = entry.value;
  }
  return next;
}

export function applyStorySuggestion(
  item: SuggestionItem,
  values: StoryArcFormValues,
): StoryArcFormValues {
  const next: StoryArcFormValues = {
    ...values,
    title: item.title || values.title,
    summary: item.detail || values.summary,
  };
  for (const entry of item.fields) {
    const key = STORY_FIELDS[entry.label];
    if (key) next[key] = entry.value;
  }
  return next;
}
