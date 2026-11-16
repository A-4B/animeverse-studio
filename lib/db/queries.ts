import { prisma } from "@/lib/db/prisma";

/**
 * All database reads used by server components live here, so pages never talk
 * to Prisma directly and the data access surface stays easy to review.
 */

export async function listUniversesWithCounts() {
  return prisma.universe.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { characters: true, powerRules: true, storyArcs: true, canonFacts: true } },
    },
  });
}

export async function countUniverses(): Promise<number> {
  return prisma.universe.count();
}

export async function getUniverseShell(universeId: string) {
  return prisma.universe.findUnique({
    where: { id: universeId },
    select: {
      id: true,
      title: true,
      logline: true,
      genre: true,
      tone: true,
      status: true,
      updatedAt: true,
      _count: { select: { characters: true, powerRules: true, storyArcs: true, canonFacts: true } },
    },
  });
}

export async function getUniverse(universeId: string) {
  return prisma.universe.findUnique({ where: { id: universeId } });
}

export async function listCharacters(universeId: string) {
  return prisma.character.findMany({
    where: { universeId },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getCharacter(characterId: string) {
  return prisma.character.findUnique({
    where: { id: characterId },
    include: { universe: { select: { id: true, title: true } } },
  });
}

export async function listPowerRules(universeId: string) {
  return prisma.powerRule.findMany({
    where: { universeId },
    orderBy: { updatedAt: "desc" },
  });
}

export async function listStoryArcs(universeId: string) {
  return prisma.storyArc.findMany({
    where: { universeId },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
}

export async function listCanonFacts(universeId: string) {
  return prisma.canonFact.findMany({
    where: { universeId },
    orderBy: [{ category: "asc" }, { createdAt: "asc" }],
  });
}
