import { handleApi, readJsonBody } from "@/lib/api/http";
import { listUniversesWithCounts } from "@/lib/db/queries";
import { prisma } from "@/lib/db/prisma";
import { universeInputSchema } from "@/lib/validation/studio";

export async function GET() {
  return handleApi(async () => ({ universes: await listUniversesWithCounts() }));
}

export async function POST(request: Request) {
  return handleApi(
    async () => {
      const input = universeInputSchema.parse(await readJsonBody(request));
      const universe = await prisma.universe.create({ data: input });
      return { universe };
    },
    { status: 201 },
  );
}
