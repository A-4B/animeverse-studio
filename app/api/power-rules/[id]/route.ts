import { handleApi, jsonOk, NotFoundError, readJsonBody } from "@/lib/api/http";
import { prisma } from "@/lib/db/prisma";
import { powerRuleUpdateSchema } from "@/lib/validation/studio";

type RouteContext = { params: Promise<{ id: string }> };

async function requirePowerRule(id: string) {
  const rule = await prisma.powerRule.findUnique({ where: { id } });
  if (!rule) throw new NotFoundError("That power rule no longer exists.");
  return rule;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const powerRule = await requirePowerRule(id);
  return jsonOk({ powerRule });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleApi(async () => {
    await requirePowerRule(id);
    const input = powerRuleUpdateSchema.parse(await readJsonBody(request));
    const powerRule = await prisma.powerRule.update({ where: { id }, data: input });
    return { powerRule };
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  return handleApi(async () => {
    await requirePowerRule(id);
    await prisma.powerRule.delete({ where: { id } });
    return { deletedId: id };
  });
}
