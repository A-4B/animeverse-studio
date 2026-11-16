import { handleApi, jsonError, readJsonBody } from "@/lib/api/http";
import { ensureUniverseExists } from "@/lib/db/guards";
import { prisma } from "@/lib/db/prisma";
import { characterInputSchema } from "@/lib/validation/studio";

export async function GET(request: Request) {
  const universeId = new URL(request.url).searchParams.get("universeId");
  if (!universeId) {
    return jsonError("A universeId query parameter is required.", 400, { kind: "invalid_request" });
  }
  return handleApi(async () => ({
    characters: await prisma.character.findMany({
      where: { universeId },
      orderBy: { updatedAt: "desc" },
    }),
  }));
}

export async function POST(request: Request) {
  return handleApi(
    async () => {
      const input = characterInputSchema.parse(await readJsonBody(request));
      await ensureUniverseExists(input.universeId);
      const character = await prisma.character.create({ data: input });
      return { character };
    },
    { status: 201 },
  );
}
