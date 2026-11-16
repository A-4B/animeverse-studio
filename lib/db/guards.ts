import { NotFoundError } from "@/lib/api/http";
import { prisma } from "@/lib/db/prisma";

/** Guards nested creates so a bad universeId returns 404 instead of a 500. */
export async function ensureUniverseExists(universeId: string): Promise<void> {
  const found = await prisma.universe.findUnique({
    where: { id: universeId },
    select: { id: true },
  });
  if (!found) throw new NotFoundError("That universe no longer exists.");
}
