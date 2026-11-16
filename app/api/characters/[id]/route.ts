import { handleApi, jsonOk, NotFoundError, readJsonBody } from "@/lib/api/http";
import { prisma } from "@/lib/db/prisma";
import { characterUpdateSchema } from "@/lib/validation/studio";

type RouteContext = { params: Promise<{ id: string }> };

async function requireCharacter(id: string) {
  const character = await prisma.character.findUnique({ where: { id } });
  if (!character) throw new NotFoundError("That character no longer exists.");
  return character;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const character = await requireCharacter(id);
  return jsonOk({ character });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleApi(async () => {
    await requireCharacter(id);
    const input = characterUpdateSchema.parse(await readJsonBody(request));
    const character = await prisma.character.update({ where: { id }, data: input });
    return { character };
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleApi(async () => {
    await requireCharacter(id);
    await prisma.character.delete({ where: { id } });
    return { deletedId: id };
  });
}
