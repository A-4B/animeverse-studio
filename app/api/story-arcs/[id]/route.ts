import { handleApi, jsonOk, NotFoundError, readJsonBody } from "@/lib/api/http";
import { prisma } from "@/lib/db/prisma";
import { storyArcUpdateSchema } from "@/lib/validation/studio";

type RouteContext = { params: Promise<{ id: string }> };

async function requireStoryArc(id: string) {
  const arc = await prisma.storyArc.findUnique({ where: { id } });
  if (!arc) throw new NotFoundError("That story arc no longer exists.");
  return arc;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const storyArc = await requireStoryArc(id);
  return jsonOk({ storyArc });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleApi(async () => {
    await requireStoryArc(id);
    const input = storyArcUpdateSchema.parse(await readJsonBody(request));
    const storyArc = await prisma.storyArc.update({ where: { id }, data: input });
    return { storyArc };
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleApi(async () => {
    await requireStoryArc(id);
    await prisma.storyArc.delete({ where: { id } });
    return { deletedId: id };
  });
}
