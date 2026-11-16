import { handleApi, jsonError, readJsonBody } from "@/lib/api/http";
import { ensureUniverseExists } from "@/lib/db/guards";
import { prisma } from "@/lib/db/prisma";
import { storyArcInputSchema } from "@/lib/validation/studio";

export async function GET(request: Request) {
  const universeId = new URL(request.url).searchParams.get("universeId");
  if (!universeId) {
    return jsonError("A universeId query parameter is required.", 400, { kind: "invalid_request" });
  }
  return handleApi(async () => ({
    storyArcs: await prisma.storyArc.findMany({
      where: { universeId },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    }),
  }));
}

export async function POST(request: Request) {
  return handleApi(
    async () => {
      const input = storyArcInputSchema.parse(await readJsonBody(request));
      await ensureUniverseExists(input.universeId);
      const storyArc = await prisma.storyArc.create({
        data: {
          ...input,
          // Default a new arc to the end of the existing sequence.
          order: input.order > 0 ? input.order : (await prisma.storyArc.count({
            where: { universeId: input.universeId },
          })) + 1,
        },
      });
      return { storyArc };
    },
    { status: 201 },
  );
}
