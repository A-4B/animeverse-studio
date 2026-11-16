import type {
  AiTask,
  CharacterIdeasResult,
  PowerSystemIdeasResult,
  StoryOutlineResult,
  UniverseIdeasResult,
} from "@/lib/ai/schemas";

/**
 * Converts a validated AI result into a flat view model so the copilot panel
 * can render any task with the same components. Client-safe: this module only
 * imports types, never the server-side service.
 */

export type ApplyKind = "idea" | "character" | "power" | "story";

export interface SuggestionField {
  label: string;
  value: string;
}

export interface SuggestionItem {
  key: string;
  title: string;
  detail: string;
  fields: SuggestionField[];
}

export interface SuggestionSection {
  key: string;
  label: string;
  applyKind: ApplyKind;
  applyLabel: string | null;
  items: SuggestionItem[];
}

export type AnySuggestionResult =
  | UniverseIdeasResult
  | CharacterIdeasResult
  | PowerSystemIdeasResult
  | StoryOutlineResult;

function field(label: string, value: string): SuggestionField[] {
  const trimmed = (value ?? "").trim();
  return trimmed ? [{ label, value: trimmed }] : [];
}

export function presentSuggestion(task: AiTask, data: AnySuggestionResult): SuggestionSection[] {
  if (task === "universe") {
    const result = data as UniverseIdeasResult;
    const sections: SuggestionSection[] = [
      {
        key: "directions",
        label: "Universe directions",
        applyKind: "idea",
        applyLabel: "Save as canon fact",
        items: result.directions.map((idea, index) => ({
          key: `direction-${index}`,
          title: idea.title,
          detail: idea.detail,
          fields: field("Trade-off", idea.tradeoff),
        })),
      },
    ];
    if (result.worldRuleSuggestions.length > 0) {
      sections.push({
        key: "world-rules",
        label: "World rule suggestions",
        applyKind: "idea",
        applyLabel: "Save as canon fact",
        items: result.worldRuleSuggestions.map((idea, index) => ({
          key: `rule-${index}`,
          title: idea.title,
          detail: idea.detail,
          fields: field("Trade-off", idea.tradeoff),
        })),
      });
    }
    return sections;
  }

  if (task === "character") {
    const result = data as CharacterIdeasResult;
    return [
      {
        key: "characters",
        label: "Character concepts",
        applyKind: "character",
        applyLabel: "Apply to character form",
        items: result.concepts.map((concept, index) => ({
          key: `concept-${index}`,
          title: concept.name,
          detail: concept.personality,
          fields: [
            ...field("Role", concept.role),
            ...field("Motivation", concept.motivation),
            ...field("Goal", concept.goal),
            ...field("Fear or flaw", concept.fearOrFlaw),
            ...field("Strengths", concept.strengths),
            ...field("Weaknesses", concept.weaknesses),
            ...field("Abilities", concept.abilities),
            ...field("Relationships", concept.relationships),
            ...field("Backstory", concept.backstory),
            ...field("Creator notes", concept.creatorNotes),
          ],
        })),
      },
    ];
  }

  if (task === "power") {
    const result = data as PowerSystemIdeasResult;
    return [
      {
        key: "power-rules",
        label: "Power rule suggestions",
        applyKind: "power",
        applyLabel: "Apply to power rule form",
        items: result.rules.map((rule, index) => ({
          key: `rule-${index}`,
          title: rule.name,
          detail: rule.description,
          fields: [
            ...field("Origin", rule.origin),
            ...field("Activation", rule.activation),
            ...field("Cost", rule.cost),
            ...field("Limitations", rule.limitations),
            ...field("Counters", rule.counters),
            ...field("Progression", rule.progression),
          ],
        })),
      },
    ];
  }

  const result = data as StoryOutlineResult;
  return [
    {
      key: "story-arcs",
      label: "Story arcs",
      applyKind: "story",
      applyLabel: "Apply to arc form",
      items: result.arcs.map((arc, index) => ({
        key: `arc-${index}`,
        title: arc.title,
        detail: arc.summary,
        fields: [
          ...field("Central conflict", arc.centralConflict),
          ...field("Turning point", arc.turningPoint),
          ...field("Ending hook", arc.endingHook),
        ],
      })),
    },
  ];
}

export function presentHeadline(task: AiTask, data: AnySuggestionResult): string {
  return (data as { headline?: string }).headline ?? `${task} suggestion`;
}

export function presentQuestions(data: AnySuggestionResult): string[] {
  return (data as { questionsToConsider?: string[] }).questionsToConsider ?? [];
}

export function presentClarifyingQuestion(data: AnySuggestionResult): string | null {
  return (data as { clarifyingQuestion?: string | null }).clarifyingQuestion ?? null;
}

export function presentCanonNotes(data: AnySuggestionResult): string | null {
  return (data as { canonNotes?: string | null }).canonNotes ?? null;
}

/** Plain-text rendering used by the "Copy" control. */
export function itemToPlainText(item: SuggestionItem): string {
  const lines = [item.title];
  if (item.detail.trim()) lines.push("", item.detail.trim());
  for (const entry of item.fields) {
    lines.push("", `${entry.label}: ${entry.value}`);
  }
  return lines.join("\n");
}
