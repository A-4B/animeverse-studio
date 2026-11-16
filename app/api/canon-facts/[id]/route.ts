import { handleApi, NotFoundError, readJsonBody } from "@/lib/api/http";
import { prisma } from "@/lib/db/prisma";
import { canonFactUpdateSchema } from "@/lib/validation/studio";

type RouteContext = { params: Promise<{ id: string }> };

async function requireCanonFact(id: string) {
  const fact = await prisma.canonFact.findUnique({ where: { id } });
  if (!fact) throw new NotFoundError("That canon fact no longer exists.");
  return fact;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleApi(async () => {
    await requireCanonFact(id);
    const input = canonFactUpdateSchema.parse(await readJsonBody(request));
    const canonFact = await prisma.canonFact.update({ where: { id }, data: input });
    return { canonFact };
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleApi(async () => {
    await requireCanonFact(id);
    await prisma.canonFact.delete({ where: { id } });
    return { deletedId: id };
  });
}
