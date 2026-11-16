import { handleApi, jsonError, readJsonBody } from "@/lib/api/http";
import { ensureUniverseExists } from "@/lib/db/guards";
import { prisma } from "@/lib/db/prisma";
import { canonFactInputSchema } from "@/lib/validation/studio";

export async function GET(request: Request) {
  const universeId = new URL(request.url).searchParams.get("universeId");
  if (!universeId) {
    return jsonError("A universeId query parameter is required.", 400, { kind: "invalid_request" });
  }
  return handleApi(async () => ({
    canonFacts: await prisma.canonFact.findMany({
      where: { universeId },
      orderBy: [{ category: "asc" }, { createdAt: "asc" }],
    }),
  }));
}

export async function POST(request: Request) {
  return handleApi(
    async () => {
      const input = canonFactInputSchema.parse(await readJsonBody(request));
      await ensureUniverseExists(input.universeId);
      const canonFact = await prisma.canonFact.create({ data: input });
      return { canonFact };
    },
    { status: 201 },
  );
}
