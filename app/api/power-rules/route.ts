import { handleApi, jsonError, readJsonBody } from "@/lib/api/http";
import { ensureUniverseExists } from "@/lib/db/guards";
import { prisma } from "@/lib/db/prisma";
import { powerRuleInputSchema } from "@/lib/validation/studio";

export async function GET(request: Request) {
  const universeId = new URL(request.url).searchParams.get("universeId");
  if (!universeId) {
    return jsonError("A universeId query parameter is required.", 400, { kind: "invalid_request" });
  }
  return handleApi(async () => ({
    powerRules: await prisma.powerRule.findMany({
      where: { universeId },
      orderBy: { updatedAt: "desc" },
    }),
  }));
}

export async function POST(request: Request) {
  return handleApi(
    async () => {
      const input = powerRuleInputSchema.parse(await readJsonBody(request));
      await ensureUniverseExists(input.universeId);
      const powerRule = await prisma.powerRule.create({ data: input });
      return { powerRule };
    },
    { status: 201 },
  );
}
