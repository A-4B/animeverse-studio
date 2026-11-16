import type {
  AiIntent,
  CharacterIdeasResult,
  PowerSystemIdeasResult,
  StoryOutlineResult,
  UniverseIdeasResult,
} from "@/lib/ai/schemas";
import { buildCanonEntries } from "@/lib/ai/retrieval";
import type { UniverseContext } from "@/lib/ai/types";
import { pickDeterministic, rotateDeterministic, stableHash } from "@/lib/utils/hash";
import { truncate } from "@/lib/utils/text";

/**
 * Demo mode content.
 *
 * Every string below is original filler written for this project. Nothing here
 * comes from a model, and the UI always labels it "Demo mode - sample AI
 * responses". Output is deterministic for identical input (seeded by a hash of
 * the universe, intent and creator text), so demos are reproducible.
 */

export interface DemoArgs {
  context: UniverseContext;
  intent: AiIntent;
  userRequest: string;
  draftText: string;
}

interface DemoVars {
  title: string;
  genre: string;
  tone: string;
  protagonist: string;
  canonFactCount: number;
  draftExcerpt: string;
}

function buildVars(context: UniverseContext, draftText: string): DemoVars {
  return {
    title: context.universe.title,
    genre: context.universe.genre,
    tone: context.universe.tone,
    protagonist: context.characters[0]?.name ?? "the protagonist",
    canonFactCount: buildCanonEntries(context).length,
    draftExcerpt: truncate(draftText, 160),
  };
}

function seedFor(context: UniverseContext, args: DemoArgs): number {
  return stableHash(
    [context.universe.id, args.intent, args.userRequest, args.draftText].join("|"),
  );
}

function fill(template: string, vars: DemoVars): string {
  return template
    .replaceAll("{title}", vars.title)
    .replaceAll("{genre}", vars.genre)
    .replaceAll("{tone}", vars.tone)
    .replaceAll("{protagonist}", vars.protagonist);
}

function draftLead(args: DemoArgs, vars: DemoVars): string {
  if (!args.draftText.trim()) return "";
  if (args.intent === "alternatives") {
    return `Deliberately diverging from your draft ("${vars.draftExcerpt}"): `;
  }
  if (args.intent === "expand" || args.intent === "improve") {
    return `Building on your draft ("${vars.draftExcerpt}"): `;
  }
  return "";
}

const UNIVERSE_DIRECTIONS = [
  {
    title: "Pressure from a public ritual",
    detail:
      "Open {title} with a civic ritual that the whole city watches, then reveal that the ritual quietly depends on something the citizens would never consent to. The story engine becomes the gap between public meaning and private cost.",
    tradeoff:
      "Rituals are visually strong but need a clear reason they cannot simply be cancelled.",
  },
  {
    title: "A trade route that carries rumours",
    detail:
      "Make a caravan road the connective tissue of the setting. Merchants in {genre} arcs carry both goods and stories, so information travels slower than people and every rumour arrives already distorted.",
    tradeoff: "Slower information flow can frustrate readers who expect instant reveals.",
  },
  {
    title: "Two maps of the same place",
    detail:
      "Give {title} an official map and a smuggler's map that disagree on one district. Any scene set near that district inherits tension for free, and the discrepancy can be resolved differently in each arc.",
    tradeoff: "Requires the creator to keep the two maps internally consistent.",
  },
  {
    title: "A profession that owns the truth",
    detail:
      "Anchor the world in a guild whose members are the only people licensed to record events. Keeping the tone at {tone} means their records should be bureaucratic and calm, which makes the moments their records fail much colder.",
    tradeoff: "A powerful guild can overshadow individual characters if not given limits.",
  },
];

const UNIVERSE_WORLD_RULES = [
  {
    title: "Every record decays",
    detail:
      "Any written record in {title} fades faster the more often it is read. Frequently consulted truths are therefore the least reliable, and rare documents gain a strange authority.",
    tradeoff: "Decay must not erase plot-critical information without a replacement source.",
  },
  {
    title: "Consent is auditable",
    detail:
      "The world keeps a physical trace of every agreement a person makes. Auditors can read agreements, but not who coerced them, which leaves a permanent grey area for the antagonist to exploit.",
    tradeoff: "Introduces legal-style scenes that need clear staging to stay readable.",
  },
  {
    title: "Machines remember what people forget",
    detail:
      "Devices in this {genre} setting retain what their users chose to relinquish. A machine is therefore a character's discarded past with opinions.",
    tradeoff: "Powerful storytelling device; needs a hard limit so machines cannot simply solve every mystery.",
  },
];

const UNIVERSE_QUESTIONS = [
  "What does an ordinary day look like for someone who never touches the story's central mechanic?",
  "Which institution benefits most from the current state of the world, and how far would it go to keep it?",
  "What is the smallest personal cost a character pays for the world's defining rule?",
  "What does the world call the people it has erased?",
];

const CHARACTER_CONCEPTS = [
  {
    name: "Sable Rooke",
    role: "Rival apprentice whose family built the system being questioned",
    personality: "Precise, dryly funny, allergic to being thanked.",
    motivation: "Wants to prove competence is inherited rather than gifted.",
    goal: "Restore a family name that the official records already deleted.",
    fearOrFlaw: "Panics when praised in public; mistakes gratitude for a setup.",
    strengths: "Reads institutional structures at a glance\nKeeps calm during audits",
    weaknesses: "Assumes everyone is testing them\nCannot ask for help",
    backstory:
      "Trained inside the institution that quietly erased their parents' work. Sable memorised the filing system before they could forgive it.",
    relationships: "Distrusts {protagonist} on principle, then relies on them involuntarily.",
    abilities: "Can spot a forged document by its inconsistencies rather than its seals.",
    creatorNotes: "Consider whether Sable's arc ends in restoration or in choosing a new name.",
  },
  {
    name: "Ferrol Adelaide",
    role: "Older mentor with an undisclosed debt to the antagonist",
    personality: "Warm, unhurried, answers questions with smaller questions.",
    motivation: "Believes the world is held together by small compromises.",
    goal: "Keep the compromise running until someone better is ready to replace them.",
    fearOrFlaw: "Would rather disappoint a friend than break a promise made long ago.",
    strengths: "Sees the cost of every plan before it is proposed\nGenuinely kind under pressure",
    weaknesses: "Withholds information to protect people who no longer need protecting",
    backstory:
      "Was present when the central conflict began and signed the agreement that made it quiet.",
    relationships: "Mentors {protagonist} while privately steering them away from the truth.",
    abilities: "Negotiates temporary access tokens that exist for a single conversation.",
    creatorNotes: "Their betrayal should feel inevitable in hindsight, not sudden.",
  },
  {
    name: "Ivo Marchetti",
    role: "Reluctant administrator who enforces a rule they no longer believe in",
    personality: "Courteous, tired, and quietly precise about small rules.",
    motivation: "Needs the system to keep working until they can leave it safely.",
    goal: "Find a successor before their conscience forces a decision.",
    fearOrFlaw: "Convinced that quitting would cause more harm than staying.",
    strengths: "Knows every loophole in the institution\nNever raises their voice",
    weaknesses: "Defers decisions until the options have collapsed",
    backstory:
      "Rose through the ranks by being reliable, and now cannot tell whether reliability is a virtue or a habit.",
    relationships: "Supervises {protagonist}'s access; quietly leaves doors unlocked.",
    abilities: "Can suspend a single regulation at a personal cost to their record.",
    creatorNotes: "Give Ivo one scene where deference and duty pull in opposite directions.",
  },
];

const POWER_RULES = [
  {
    name: "Ledger Sight",
    description:
      "The user perceives the agreement history of an object as a thin overlay: who promised what, and which promises are still outstanding.",
    origin: "Developed by auditors who needed to read institutional memory without documents.",
    activation: "Requires physical contact and a spoken statement of what you are looking for.",
    cost: "Each use consumes one hour of the user's own short-term memory for that day.",
    limitations: "Cannot read agreements the user themselves made\nReturns nothing for objects younger than one generation",
    counters: "Sealed container work; also, an opponent can pre-load an object with a false ledger entry.",
    progression: "Novices read only the most recent promise; masters see the whole chain and its gaps.",
  },
  {
    name: "Quiet Coupling",
    description:
      "The user temporarily links two machines so that a cost paid on one is experienced by the other, letting a group share a burden or dump it.",
    origin: "An improvisation by maintenance crews who refused to let a colleague pay alone.",
    activation: "Both machines must be running, and every participant must agree aloud before the link closes.",
    cost: "The user's own share doubles for as long as the link holds.",
    limitations: "Never links more than four machines\nCannot be unlinked early without breaking the weaker device",
    counters: "Any participant can withdraw consent, which immediately collapses the link.",
    progression: "Experienced users can shift the split mid-link, at the price of losing precision.",
  },
  {
    name: "Echo Cartography",
    description:
      "By touching an object that belonged to a forgotten place, the user traces its outline as a faint map that only they can read.",
    origin: "A mapmaker's trick that spread because it was useful and awkward rather than powerful.",
    activation: "Requires an object genuinely carried by someone who lived there.",
    cost: "Each use permanently costs the user one small personal memory of their choosing.",
    limitations: "Gives shape, not access\nThe trace disappears when the user stops concentrating",
    counters: "Destroying the anchor object removes the trace's fidelity; deception about an object's origin produces a false map.",
    progression: "Early users map single rooms; veterans can hold a whole district, and lose whole months.",
  },
];

const STORY_ARCS = [
  {
    title: "The District That Isn't on the Map",
    summary:
      "{protagonist} notices a street that exists physically but not in any record. Investigating costs them a memory they would rather have kept, and the first arc closes with the discovery that the erasure was deliberate and recent.",
    centralConflict: "Curiosity against the personal cost of remembering.",
    turningPoint: "The trace they draw matches a place {protagonist} themself once lived.",
    endingHook: "Someone has already paid to have the district forgotten - and their receipt still exists.",
  },
  {
    title: "The Audit",
    summary:
      "The institution responds to the anomaly with a routine audit. Every character is forced to choose between the record they maintain and the truth they know, and the arc ends with a piece of canon deliberately rewritten in public.",
    centralConflict: "Institutional stability against individual honesty.",
    turningPoint: "A trusted mentor signs the corrected record without hesitation.",
    endingHook: "The corrected record works - which means the lie may be load-bearing.",
  },
  {
    title: "Paying for the Peace",
    summary:
      "With the mechanism exposed, {protagonist} must decide whether a comfortable false peace is worth more than an honest, unstable one. The arc resolves the central conflict at a cost that the creator should make concrete and permanent.",
    centralConflict: "A kinder lie against a harsher truth.",
    turningPoint: "The cost is revealed to be ongoing rather than one-off.",
    endingHook: "The machine keeps running, and someone must keep feeding it.",
  },
];

const QUESTIONS_TO_CONSIDER = [
  "Which existing canon fact would this change, and is the creator willing to update it?",
  "Does this make earlier scenes read differently on a second pass?",
  "Who in the cast benefits if this detail is true?",
  "What would have to be true about the world for this to be possible?",
];

function clarify(args: DemoArgs, missing: string): string | null {
  if (args.userRequest.trim().length > 0) return null;
  return missing;
}

export function demoUniverseIdeas(context: UniverseContext, args: DemoArgs): UniverseIdeasResult {
  const vars = buildVars(context, args.draftText);
  const seed = seedFor(context, args);
  const directions = rotateDeterministic(UNIVERSE_DIRECTIONS, seed, 3).map((item, index) => ({
    title: item.title,
    detail: `${index === 0 ? draftLead(args, vars) : ""}${fill(item.detail, vars)}`,
    tradeoff: item.tradeoff,
  }));
  const rules = rotateDeterministic(UNIVERSE_WORLD_RULES, seed + 7, 2).map((item) => ({
    title: item.title,
    detail: fill(item.detail, vars),
    tradeoff: item.tradeoff,
  }));

  return {
    headline: `Sample directions for ${vars.title} (${vars.genre}, tone: ${vars.tone}).`,
    directions,
    worldRuleSuggestions: rules,
    questionsToConsider: rotateDeterministic(UNIVERSE_QUESTIONS, seed + 3, 3),
    clarifyingQuestion: clarify(
      args,
      "Which part of the universe should grow first: the setting, the factions, or the world rules?",
    ),
    canonNotes: `Generated locally from ${vars.canonFactCount} indexed canon entries. Nothing here was produced by a language model.`,
  };
}

export function demoCharacterIdeas(context: UniverseContext, args: DemoArgs): CharacterIdeasResult {
  const vars = buildVars(context, args.draftText);
  const seed = seedFor(context, args);
  const concepts = rotateDeterministic(CHARACTER_CONCEPTS, seed, 2).map((item, index) => ({
    name: item.name,
    role: item.role,
    personality: item.personality,
    motivation: item.motivation,
    goal: item.goal,
    fearOrFlaw: item.fearOrFlaw,
    strengths: item.strengths,
    weaknesses: item.weaknesses,
    backstory: `${index === 0 ? draftLead(args, vars) : ""}${item.backstory}`,
    relationships: fill(item.relationships, vars),
    abilities: item.abilities,
    creatorNotes: item.creatorNotes,
  }));

  return {
    headline: `Sample character concepts that fit ${vars.title}.`,
    concepts,
    questionsToConsider: rotateDeterministic(QUESTIONS_TO_CONSIDER, seed + 5, 2),
    clarifyingQuestion: clarify(
      args,
      "Which role does the cast most need right now: an ally, a rival, or an obstacle inside the system?",
    ),
    canonNotes: `Local sample content. Existing canon characters are not modified. Indexed canon entries: ${vars.canonFactCount}.`,
  };
}

export function demoPowerSystemIdeas(
  context: UniverseContext,
  args: DemoArgs,
): PowerSystemIdeasResult {
  const vars = buildVars(context, args.draftText);
  const seed = seedFor(context, args);
  const rules = rotateDeterministic(POWER_RULES, seed, 2).map((item) => ({ ...item }));

  return {
    headline: `Sample power rules balanced against ${vars.title}'s existing mechanics.`,
    rules,
    balancingNotes: [
      "Every rule above carries a recurring personal cost; that cost is what keeps tension alive.",
      "Limitations are written as hard constraints so they cannot be negotiated away mid-scene.",
      "Counters are deliberately mundane, so counterplay stays available to characters without powers.",
    ],
    questionsToConsider: rotateDeterministic(QUESTIONS_TO_CONSIDER, seed + 11, 2),
    clarifyingQuestion: clarify(
      args,
      "Should the power system be rare and feared, or common and regulated?",
    ),
    canonNotes: "Local sample content. No existing power rule was changed or overwritten.",
  };
}

export function demoStoryOutline(context: UniverseContext, args: DemoArgs): StoryOutlineResult {
  const vars = buildVars(context, args.draftText);
  const seed = seedFor(context, args);
  const arcs = rotateDeterministic(STORY_ARCS, seed, 2).map((item, index) => ({
    title: item.title,
    summary: `${index === 0 ? draftLead(args, vars) : ""}${fill(item.summary, vars)}`,
    centralConflict: item.centralConflict,
    turningPoint: item.turningPoint,
    endingHook: item.endingHook,
  }));

  return {
    headline: `Sample arc outline for ${vars.title}.`,
    arcs,
    questionsToConsider: [
      pickDeterministic(QUESTIONS_TO_CONSIDER, seed + 2),
      "Where does the creator want the reader to disagree with the protagonist?",
    ],
    clarifyingQuestion: clarify(args, "How many arcs should the first season or volume cover?"),
    canonNotes: `Local sample content, generated from ${vars.canonFactCount} indexed canon entries.`,
  };
}
