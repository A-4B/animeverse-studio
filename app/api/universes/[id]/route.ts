import { handleApi, jsonOk, NotFoundError, readJsonBody } from "@/lib/api/http";
import { prisma } from "@/lib/db/prisma";
import { universeUpdateSchema } from "@/lib/validation/studio";

type RouteContext = { params: Promise<{ id: string }> };

async function requireUniverse(id: string) {
  const universe = await prisma.universe.findUnique({ where: { id } });
  if (!universe) throw new NotFoundError("That universe no longer exists.");
  return universe;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const universe = await requireUniverse(id);
  return jsonOk({ universe });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleApi(async () => {
    await requireUniverse(id);
    const input = universeUpdateSchema.parse(await readJsonBody(request));
    const universe = await prisma.universe.update({ where: { id }, data: input });
    return { universe };
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleApi(async () => {
    await requireUniverse(id);
    // Characters, power rules, story arcs and canon facts cascade.
    await prisma.universe.delete({ where: { id } });
    return { deletedId: id };
  });
}
