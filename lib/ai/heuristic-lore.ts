import { selectRelevantEntries, tokenize, type CanonEntry } from "@/lib/ai/retrieval";
import type { LoreCheckResult, LoreIssue } from "@/lib/ai/schemas";
import type { UniverseContext } from "@/lib/ai/types";

/**
 * Demo-mode Lore Guardian.
 *
 * When no API key is configured we still want the creator to see a real,
 * working consistency check. This is a deterministic, local, rule-based
 * analyser - NOT a language model - and the UI labels it as such. It never
 * claims to be more than keyword, negation, quantity and entity checks.
 */

const NEGATIONS = new Set([
  "not", "never", "none", "cannot", "cant", "without", "unable", "refuses", "refuse",
  "isnt", "arent", "wasnt", "werent", "doesnt", "dont", "didnt", "no", "nothing", "nobody",
]);

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
};

const UNIT_PATTERN =
  /(\d{1,4}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred)\s+(seconds?|minutes?|hours?|days?|weeks?|months?|years?)/gi;

function normalizeUnit(unit: string): string {
  return unit.toLowerCase().replace(/s$/, "");
}

function toNumber(token: string): number | null {
  const lower = token.toLowerCase();
  if (/^\d+$/.test(lower)) return Number.parseInt(lower, 10);
  const word = NUMBER_WORDS[lower];
  return typeof word === "number" ? word : null;
}

function extractQuantities(text: string): Map<string, number[]> {
  const found = new Map<string, number[]>();
  const matches = (text || "").matchAll(UNIT_PATTERN);
  for (const match of matches) {
    const rawValue = match[1];
    const rawUnit = match[2];
    if (!rawValue || !rawUnit) continue;
    const value = toNumber(rawValue);
    if (value === null) continue;
    const unit = normalizeUnit(rawUnit);
    const list = found.get(unit) ?? [];
    list.push(value);
    found.set(unit, list);
  }
  return found;
}

function splitSentences(text: string): string[] {
  return (text || "")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}

function contentTerms(text: string): string[] {
  return tokenize(text).filter((term) => !NEGATIONS.has(term));
}

const PREDICATE_PATTERN = /\b([A-Z][A-Za-z'-]{2,})\s+(?:is|was|are|were)\s+([^.;!?]{3,80})/g;

interface Predicate {
  subject: string;
  predicate: string;
}

function extractPredicates(text: string): Predicate[] {
  const out: Predicate[] = [];
  const matches = (text || "").matchAll(PREDICATE_PATTERN);
  for (const match of matches) {
    const subject = match[1];
    const predicate = match[2];
    if (subject && predicate) out.push({ subject, predicate: predicate.trim() });
  }
  return out;
}

function bestEntryForSentence(
  sentence: string,
  entries: CanonEntry[],
): { entry: CanonEntry; overlap: string[] } | null {
  const terms = new Set(contentTerms(sentence));
  if (terms.size === 0) return null;

  let best: { entry: CanonEntry; overlap: string[] } | null = null;
  for (const entry of entries) {
    const entryTerms = new Set(tokenize(`${entry.title} ${entry.content}`));
    const overlap = [...terms].filter((term) => entryTerms.has(term));
    if (overlap.length === 0) continue;
    if (!best || overlap.length > best.overlap.length) {
      best = { entry, overlap };
    }
  }
  return best;
}

function capitalizeCandidates(sentence: string): string[] {
  const words = sentence.match(/\b[A-Z][A-Za-z'-]{2,}\b/g) ?? [];
  return words.filter((word) => {
    // Skip the first word of the sentence: it is capitalized by grammar, not
    // because it is a proper noun.
    return !sentence.startsWith(word);
  });
}

const SEVERITY: Record<LoreIssue["type"], number> = {
  direct_contradiction: 0,
  possible_tension: 1,
  not_established: 2,
};

export interface HeuristicLoreOutcome {
  result: LoreCheckResult;
  usedEntries: { id: string; title: string; category: string }[];
}

export function heuristicLoreCheck(
  context: UniverseContext,
  proposedText: string,
): HeuristicLoreOutcome {
  const scored = selectRelevantEntries(context, proposedText, 14);
  const entries = scored.map((item) => item.entry);
  const canonCorpus = entries.map((entry) => `${entry.title} ${entry.content}`).join("\n").toLowerCase();
  const canonTerms = new Set(tokenize(canonCorpus));

  const issues: LoreIssue[] = [];
  const sentences = splitSentences(proposedText);
  let matchedSentences = 0;

  // 1. Negation vs. positive canon assertion.
  for (const sentence of sentences) {
    const terms = contentTerms(sentence);
    const negated = terms.some((term) => NEGATIONS.has(term)) || /\b(?:not|never|cannot|can't|doesn't|isn't|without)\b/i.test(sentence);
    const best = bestEntryForSentence(sentence, entries);
    if (best) matchedSentences += 1;
    if (!negated || !best || best.overlap.length < 2) continue;
    if (/\b(?:not|never|cannot|can't|doesn't|isn't|without)\b/i.test(best.entry.content)) continue;

    issues.push({
      type: "direct_contradiction",
      proposedDetail: sentence,
      canonFact: best.entry.title,
      explanation: `The saved canon states this positively, while the proposed text denies it. Shared key terms: ${best.overlap.join(", ")}.`,
      suggestion: `Decide which version is canon. Either revise the proposed line, or update "${best.entry.title}" if the creator intends to change established canon.`,
      confidence: best.overlap.length >= 3 ? "high" : "medium",
    });
  }

  // 2. Quantity mismatch for the same unit of measure.
  const proposedQuantities = extractQuantities(proposedText);
  const canonQuantities = extractQuantities(canonCorpus);
  for (const [unit, proposedValues] of proposedQuantities) {
    const canonValues = canonQuantities.get(unit);
    if (!canonValues || canonValues.length === 0) continue;
    const mismatch = proposedValues.some((value) => !canonValues.includes(value));
    if (!mismatch) continue;

    const entryWithUnit = entries.find(
      (entry) => extractQuantities(`${entry.title} ${entry.content}`).get(unit)?.length,
    );
    issues.push({
      type: "possible_tension",
      proposedDetail: `Proposed value: ${proposedValues.join(" / ")} ${unit}(s).`,
      canonFact: entryWithUnit ? `${entryWithUnit.title}: ${canonValues.join(" / ")} ${unit}(s).` : `${canonValues.join(" / ")} ${unit}(s).`,
      explanation: `Canon already fixes a duration of ${canonValues.join(" / ")} ${unit}(s), but the proposed text uses ${proposedValues.join(" / ")}.`,
      suggestion: `Confirm whether the timeline changed on purpose; if not, align the numbers.`,
      confidence: "medium",
    });
  }

  // 3. Same named subject described with an unrelated predicate.
  const canonPredicates = extractPredicates(entries.map((entry) => entry.content).join("\n"));
  for (const proposed of extractPredicates(proposedText)) {
    const subjectLower = proposed.subject.toLowerCase();
    const related = canonPredicates.filter((item) => item.subject.toLowerCase() === subjectLower);
    if (related.length === 0) continue;

    const proposedTerms = new Set(contentTerms(proposed.predicate));
    if (proposedTerms.size === 0) continue;
    const sharesMeaning = related.some((item) => {
      const canonPredicateTerms = new Set(contentTerms(item.predicate));
      return [...proposedTerms].some((term) => canonPredicateTerms.has(term));
    });
    if (sharesMeaning) continue;

    const reference = related[0];
    if (!reference) continue;
    issues.push({
      type: "possible_tension",
      proposedDetail: `${proposed.subject} is described as: ${proposed.predicate}`,
      canonFact: `Canon describes ${reference.subject} as: ${reference.predicate}`,
      explanation:
        "The two descriptions do not share any key terms, so they may describe different things or the new description may need reconciling with canon.",
      suggestion: `Ask: does this describe the same ${proposed.subject} as canon, or a new aspect? If the same, note the change explicitly.`,
      confidence: "low",
    });
  }

  // 4. Named entities that canon has never mentioned.
  const novelEntities: string[] = [];
  for (const sentence of sentences) {
    for (const candidate of capitalizeCandidates(sentence)) {
      const lower = candidate.toLowerCase();
      if (NUMBER_WORDS[lower]) continue;
      if (canonTerms.has(lower) || canonCorpus.includes(lower)) continue;
      if (novelEntities.includes(candidate)) continue;
      novelEntities.push(candidate);
    }
  }
  for (const entity of novelEntities.slice(0, 3)) {
    issues.push({
      type: "not_established",
      proposedDetail: `New named element: ${entity}`,
      canonFact: "",
      explanation: `"${entity}" does not appear anywhere in the saved canon, so nothing confirms or contradicts it.`,
      suggestion: `If "${entity}" is meant to be part of the world, add it as a canon fact so future checks can use it.`,
      confidence: "low",
    });
  }

  const sorted = issues
    .map((issue, index) => ({ issue, index }))
    .sort((a, b) => SEVERITY[a.issue.type] - SEVERITY[b.issue.type] || a.index - b.index)
    .map((item) => item.issue)
    .slice(0, 6);

  const hasHardConflict = sorted.some((issue) => issue.type === "direct_contradiction");
  const hasTension = sorted.some((issue) => issue.type === "possible_tension");
  const canonTooThin = entries.length < 3;

  let status: LoreCheckResult["status"];
  if (canonTooThin) status = "insufficient_canon";
  else if (hasHardConflict || hasTension) status = "potential_contradiction";
  else if (matchedSentences === 0) status = "insufficient_canon";
  else status = "no_conflict";

  const summary =
    status === "potential_contradiction"
      ? `Local keyword analysis flagged ${sorted.filter((issue) => issue.type !== "not_established").length} point(s) that may conflict with saved canon. Review each one against the cited fact.`
      : status === "insufficient_canon"
        ? "The saved canon is too thin, or the proposed text shares no key terms with it, so no reliable comparison could be made. Add more canon facts and run the check again."
        : "No wording-level conflict was detected between the proposed text and the saved canon. This is a keyword check only - it cannot judge subtle thematic contradictions.";

  const questionsForCreator = sorted
    .filter((issue) => issue.type !== "not_established")
    .map((issue) => issue.suggestion)
    .filter(Boolean)
    .slice(0, 4);

  return {
    result: { status, summary, issues: sorted, questionsForCreator },
    usedEntries: scored.map((item) => ({
      id: item.entry.id,
      title: item.entry.title,
      category: item.entry.category,
    })),
  };
}
