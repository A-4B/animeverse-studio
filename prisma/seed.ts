import { PrismaClient } from "@prisma/client";

/**
 * Seed data for AnimeVerse Studio.
 *
 * Everything below is original material written for this project. It uses
 * broad genre conventions only - no characters, names, settings or plotlines
 * are taken from any existing anime, manga or game.
 *
 * Running `npm run db:seed` is idempotent: it clears the tables and recreates
 * the demo universe.
 */

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding AnimeVerse Studio demo content...");

  // Child rows first so the reset is safe regardless of cascade support.
  await prisma.canonFact.deleteMany();
  await prisma.storyArc.deleteMany();
  await prisma.powerRule.deleteMany();
  await prisma.character.deleteMany();
  await prisma.universe.deleteMany();

  const universe = await prisma.universe.create({
    data: {
      title: "The Clockwork Veil",
      logline:
        "A young mapmaker discovers that her city's official history has been quietly rewritten, and that the machine keeping the peace is running on stolen memories.",
      genre: "Fantasy mystery / adventure",
      tone: "Melancholic wonder with brisk adventure pacing",
      status: "in_development",
      premise:
        "In the river city of Halvenreach, memories are legal tender. A person may surrender a memory to power the brass-and-glass engines that run the lifts, the lamps and the archive. The city has been peaceful for forty years, and the price of that peace is paid in small, consented-forgettings. Mira Vey, an apprentice mapmaker, notices a street that exists underfoot but appears on no map, and begins to suspect that the official history is not merely incomplete but actively maintained.",
      centralConflict:
        "The city's archive engine is consuming memories to keep a false peace, and stopping it would end the peace it bought.",
      worldRules: [
        "A memory can power a device only when its owner willingly gives it up. Stolen memories create unstable machines that fail unpredictably.",
        "Once surrendered, a memory cannot be recovered. Devices may replay fragments, but the person never regains ownership.",
        "Machines remember what people forget: every engine retains an impression of the memories it has consumed.",
        "Records kept in the official archive are legally true, regardless of what actually happened.",
        "Consent is auditable. Every agreement leaves a physical trace, but the trace records the agreement, not the pressure behind it.",
        "The archive engine must be fed every day before the evening lamps are lit; a missed feed causes city-wide outages within hours.",
      ].join("\n"),
      history:
        "Forty years ago the river flooded twice in one season and the guilds could not agree on how to rebuild. The Archive Engine was proposed as a compromise: a machine that would hold the city's decisions so that no faction could quietly change them. The first keepers fed it stolen memories out of desperation. It worked, and the city has preferred not to ask how ever since.",
    },
  });

  const mira = await prisma.character.create({
    data: {
      universeId: universe.id,
      name: "Mira Vey",
      role: "Protagonist - apprentice mapmaker",
      age: "19",
      personality:
        "Patient with paper, impatient with people. Notices what a room is hiding before she notices who is in it.",
      motivation:
        "She wants the world to be describable. A place that cannot be mapped feels like a personal insult.",
      goal: "Prove that the vanished district existed, and find out who paid to have it removed.",
      fearOrFlaw:
        "She spends her own memories recklessly, and has already forgotten her mother's voice.",
      strengths: "Reads terrain and architecture quickly\nKeeps a cool head under observation\nExcellent spatial memory for places",
      weaknesses: "Cannot leave an inconsistency alone\nTrusts documents more than people",
      backstory:
        "Raised by the mapmakers' guild after her mother disappeared during a routine survey. She was apprenticed early because she could redraw a ruined street from a single glance. She has never been told why the guild funded her training.",
      relationships:
        "Apprenticed to Ferrol Adelaide, who is warmer than any guild mentor should be.\nDistrusts Sable Rooke on sight, and is proved right for the wrong reasons.",
      abilities:
        "Echo Cartography - traces the outline of a forgotten place by touching an object connected to it.",
      creatorNotes:
        "Mira's arc should test whether an accurate map is always a kindness. Consider letting her lose a memory the audience cares about.",
    },
  });

  const sable = await prisma.character.create({
    data: {
      universeId: universe.id,
      name: "Sable Rooke",
      role: "Rival apprentice from the archive families",
      age: "22",
      personality: "Precise, dryly funny, uncomfortable with gratitude.",
      motivation: "Wants to prove that competence is earned, not inherited.",
      goal: "Restore a family name that the official archive has already removed.",
      fearOrFlaw: "Mistakes any offer of help for a trap.",
      strengths: "Reads institutional structure at a glance\nUnshakeable during audits",
      weaknesses: "Assumes everyone is testing them\nCannot ask for help",
      backstory:
        "Sable's household built part of the Archive Engine and was written out of its history after a dispute nobody will describe. Sable memorised the filing system before they could forgive it.",
      relationships:
        "Competes with Mira Vey for the same guild posting.\nStill writes to a parent who no longer answers.",
      abilities: "Spots forged documents by their internal inconsistencies rather than their seals.",
      creatorNotes: "Decide whether Sable ends restored or chooses a new name entirely.",
    },
  });

  const ferrol = await prisma.character.create({
    data: {
      universeId: universe.id,
      name: "Ferrol Adelaide",
      role: "Guild archivist and reluctant mentor",
      age: "63",
      personality: "Warm, unhurried, answers questions with smaller questions.",
      motivation: "Believes the city is held together by small, unglamorous compromises.",
      goal: "Keep the engine fed until someone better is ready to take his place.",
      fearOrFlaw: "Would rather disappoint a friend than break a promise made forty years ago.",
      strengths: "Sees the cost of a plan before anyone proposes it\nGenuinely kind under pressure",
      weaknesses: "Withholds information to protect people who no longer need protecting",
      backstory:
        "Ferrol was the second keeper of the Archive Engine and signed the agreement that made the first stolen feed look like a donation.",
      relationships:
        "Mentors Mira Vey while quietly steering her away from the engine room.",
      abilities: "Can authorise a single temporary access token, valid for one conversation.",
      creatorNotes: "His betrayal should feel inevitable in hindsight, not sudden.",
    },
  });

  await prisma.powerRule.createMany({
    data: [
      {
        universeId: universe.id,
        name: "Echo Cartography",
        description:
          "By touching an object genuinely carried by someone who lived in a forgotten place, the user traces that place's outline as a faint map only they can read.",
        origin: "A mapmakers' trick that spread because it was useful and awkward rather than powerful.",
        activation: "Requires physical contact with a genuine anchor object and the user's full attention.",
        cost: "Each use permanently surrenders one small personal memory of the user's choosing.",
        limitations:
          "Produces shape, not access\nRequires a genuine anchor object\nFails on places erased more than one lifetime ago",
        counters:
          "Destroying the anchor object removes the trace's fidelity\nA deliberately false anchor produces a confidently wrong map",
        progression:
          "Apprentices map a single room; veterans hold an entire district and lose months of their own life doing it.",
      },
      {
        universeId: universe.id,
        name: "Memory Tithe",
        description:
          "The legal mechanism by which a citizen surrenders a memory to the archive engine in exchange for civic credit or services.",
        origin: "Introduced as a wartime compromise forty years ago and never repealed.",
        activation: "Must be spoken aloud before a licensed clerk, with the memory named precisely.",
        cost: "The named memory is gone permanently, including everything attached to it.",
        limitations:
          "Only the memory's owner can name it\nA memory cannot be named twice\nNaming a memory the person does not actually hold voids the tithe",
        counters:
          "Records of tithes are auditable, so an illegal tithe can be challenged in law if a clerk can be found to testify",
        progression:
          "Nothing about the tithe improves with practice; that is the point of it.",
      },
      {
        universeId: universe.id,
        name: "Machine Rejection",
        description:
          "A device powered by stolen rather than surrendered memories develops specific, escalating failure modes rather than simply breaking.",
        origin: "Observed by engine keepers who learned to fear the machines that ran too well.",
        activation: "Passive: applies to any device running on a memory that was not willingly given.",
        cost: "The device's operator absorbs the instability, suffering fragmentary intrusions of the stolen memory.",
        limitations:
          "Instability cannot be predicted, only survived\nNo amount of maintenance removes it\nA device with any stolen fuel is permanently tainted",
        counters:
          "Flushing and re-feeding the device with a consented memory restores stability but destroys the stolen record",
        progression:
          "Long-running tainted machines develop preferences, which is where the trouble really starts.",
      },
    ],
  });

  await prisma.storyArc.createMany({
    data: [
      {
        universeId: universe.id,
        title: "The District That Isn't on the Map",
        summary:
          "While redrawing the river quarter, Mira notices an alley under her feet that appears in no record. Tracing it costs her the memory of a summer. The arc closes with a map that matches a place she once lived and cannot remember.",
        centralConflict: "Curiosity against the personal cost of remembering.",
        turningPoint: "The traced outline resolves into a street Mira's own guild surveyed and then erased.",
        endingHook:
          "Someone paid the guild to lose that survey, and the receipt is still in the archive.",
        order: 1,
      },
      {
        universeId: universe.id,
        title: "The Audit",
        summary:
          "The archive responds to the anomaly with a routine audit. Every character must choose between the record they maintain and the truth they hold. Ferrol signs the corrected record without hesitating.",
        centralConflict: "Institutional stability against individual honesty.",
        turningPoint: "Ferrol signs the corrected entry in front of Mira, deliberately, as a warning.",
        endingHook: "The corrected record works - which means the lie may be load-bearing.",
        order: 2,
      },
      {
        universeId: universe.id,
        title: "Paying for the Peace",
        summary:
          "With the engine exposed, Mira must decide whether a warm false peace is worth more than an honest, unstable one. Stopping the engine means the lamps go out, and the cost is ongoing rather than one-off.",
        centralConflict: "A kinder lie against a harsher truth.",
        turningPoint: "The engine's true daily appetite is revealed to be far larger than the city admits.",
        endingHook: "The machine keeps running, and somebody must keep feeding it.",
        order: 3,
      },
    ],
  });

  await prisma.canonFact.createMany({
    data: [
      {
        universeId: universe.id,
        category: "world_rule",
        title: "The consent rule",
        content:
          "A memory can only power a device when its owner willingly gives it up. Stolen memories create unstable machines.",
        sourceType: "seed",
      },
      {
        universeId: universe.id,
        category: "setting",
        title: "The river city of Halvenreach",
        content:
          "A river city of lifts, lamps and legal archives, rebuilt after two floods in one season forty years ago. Its districts are numbered rather than named in official records.",
        sourceType: "seed",
      },
      {
        universeId: universe.id,
        category: "history",
        title: "The Archive Engine compromise",
        content:
          "The Archive Engine was proposed to hold the city's decisions so no faction could quietly change them. Its first feeds were stolen memories, passed off as donations.",
        sourceType: "seed",
      },
      {
        universeId: universe.id,
        category: "character",
        title: "Mira's memory debt",
        content:
          "Mira Vey has already spent the memory of her mother's voice on Echo Cartography, and does not know what else she has spent.",
        sourceType: "seed",
      },
      {
        universeId: universe.id,
        category: "character",
        title: "Ferrol's forty-year promise",
        content:
          "Ferrol Adelaide signed the agreement covering the first stolen feed and has kept the engine running out of obligation ever since.",
        sourceType: "seed",
      },
      {
        universeId: universe.id,
        category: "power",
        title: "Tainted machines develop preferences",
        content:
          "A device with any stolen fuel is permanently tainted, and long-running tainted machines develop preferences of their own.",
        sourceType: "seed",
      },
      {
        universeId: universe.id,
        category: "story",
        title: "The evening lamps dependency",
        content:
          "The archive engine must be fed every day before the evening lamps are lit. A missed feed causes city-wide outages within hours.",
        sourceType: "seed",
      },
    ],
  });

  const counts = {
    universes: await prisma.universe.count(),
    characters: await prisma.character.count(),
    powerRules: await prisma.powerRule.count(),
    storyArcs: await prisma.storyArc.count(),
    canonFacts: await prisma.canonFact.count(),
  };

  console.log("Seed complete:", counts);
  console.log(`Demo universe id: ${universe.id}`);
  console.log(`Primary character: ${mira.name}, ${sable.name}, ${ferrol.name}`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
