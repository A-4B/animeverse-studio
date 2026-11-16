import type { UniverseContext } from "@/lib/ai/types";

/**
 * A small, fully original fixture universe used by the unit tests. It mirrors
 * the shape the app builds from the database so retrieval, the heuristic Lore
 * Guardian and demo mode can all be exercised without touching Prisma.
 */
export function makeContext(): UniverseContext {
  return {
    universe: {
      id: "u1",
      title: "The Clockwork Veil",
      logline: "A cartographer trades her memories to map a barrier that eats the past.",
      genre: "Clockpunk mystery",
      tone: "Melancholic and precise",
      status: "draft",
      premise:
        "Memory is distilled into brass vials and burned as fuel, and a Veil separates the waking city from everything the city has agreed to forget.",
      centralConflict:
        "The Guild hoards memory while the Unremembered quietly fade out of every record.",
      worldRules:
        "Memories can be distilled into brass vials.\nThe Veil cannot be crossed without a toll of three days.",
      history: "The Veil appeared immediately after the Sundering, and no record agrees on its cause.",
    },
    characters: [
      {
        id: "c1",
        name: "Mira Vey",
        role: "Echo Cartographer",
        age: "27",
        personality: "Patient, exacting, and unable to leave a question alone.",
        motivation: "Recover the archive her sister vanished into.",
        goal: "Map the Veil without losing the memories that make the map worth reading.",
        fearOrFlaw: "Forgets faces faster than she forgets routes.",
        strengths: "Holds entire districts in memory",
        weaknesses: "Cannot read the people standing in front of her",
        backstory: "Raised in the archive stacks, memorising the filing system before she could forgive it.",
        relationships: "Reluctant mentor to Sable Rooke",
        abilities: "Echo reading",
      },
    ],
    powerRules: [
      {
        id: "p1",
        name: "Echo Cartography",
        description: "Touching an object that belonged to a forgotten place traces its outline as a map only the user can read.",
        origin: "A mapmaker's trick that spread because it was useful rather than powerful.",
        activation: "Requires an object genuinely carried by someone who lived there.",
        cost: "Each use permanently costs the user one small personal memory.",
        limitations: "Gives shape, not access",
        counters: "Destroying the anchor object removes the trace's fidelity.",
        progression: "Veterans hold a whole district, and lose whole months.",
      },
    ],
    storyArcs: [
      {
        id: "s1",
        title: "The District That Isn't on the Map",
        summary: "Mira notices a street that exists physically but in no record whatsoever.",
        centralConflict: "Curiosity against the personal cost of remembering.",
        turningPoint: "The trace she draws matches a place she herself once lived.",
        endingHook: "Someone already paid to have the district forgotten, and the receipt still exists.",
        order: 1,
      },
    ],
    canonFacts: [
      {
        id: "f1",
        category: "world_rule",
        title: "The Veil's toll",
        content: "Crossing the Veil costs three days of memory.",
        sourceType: "seed",
      },
      {
        id: "f2",
        category: "character",
        title: "Mira's sister",
        content: "Mira Vey's sister vanished into the Veil and left no record behind.",
        sourceType: "seed",
      },
      {
        id: "f3",
        category: "power",
        title: "Memory as fuel",
        content: "Echo machines consume distilled memory, so every machine is someone's discarded past.",
        sourceType: "seed",
      },
    ],
  };
}

/** A universe with almost no canon, used to exercise "insufficient canon". */
export function makeThinContext(): UniverseContext {
  const context = makeContext();
  return {
    universe: {
      ...context.universe,
      centralConflict: "",
      worldRules: "",
      history: "",
    },
    characters: [],
    powerRules: [],
    storyArcs: [],
    canonFacts: [],
  };
}
