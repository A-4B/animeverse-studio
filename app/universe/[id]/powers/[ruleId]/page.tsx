import { ChevronLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonClasses } from "@/components/ui/button";
import { Card, CardHeader, FieldList } from "@/components/ui/card";
import { DeleteAction } from "@/components/ui/delete-action";
import { PageHeader } from "@/components/ui/empty-state";
import { prisma } from "@/lib/db/prisma";
import { formatDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function PowerRuleDetailPage({
  params,
}: {
  params: Promise<{ id: string; ruleId: string }>;
}) {
  const { id, ruleId } = await params;
  const rule = await prisma.powerRule.findUnique({ where: { id: ruleId } });
  if (!rule || rule.universeId !== id) notFound();

  return (
    <div className="space-y-6">
      <Link
        href={`/universe/${id}/powers`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        Back to power system
      </Link>

      <PageHeader
        eyebrow="Power rule"
        title={rule.name}
        actions={
          <>
            <Link
              href={`/universe/${id}/powers/${rule.id}/edit`}
              className={buttonClasses("secondary", "sm")}
            >
              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
              Edit
            </Link>
            <DeleteAction
              endpoint={`/api/power-rules/${rule.id}`}
              itemLabel={rule.name}
              title="Delete this power rule?"
              description={`"${rule.name}" will be permanently removed from this universe.`}
              redirectTo={`/universe/${id}/powers`}
              triggerLabel="Delete"
            />
          </>
        }
      />

      <Card>
        <CardHeader title="The rule" description={`Updated ${formatDateTime(rule.updatedAt)}`} />
        <FieldList
          items={[
            { label: "Description", value: rule.description },
            { label: "Origin", value: rule.origin },
            { label: "Activation", value: rule.activation },
            { label: "Cost", value: rule.cost },
            { label: "Limitations", value: rule.limitations },
            { label: "Counters", value: rule.counters },
            { label: "Progression", value: rule.progression },
          ]}
        />
      </Card>
    </div>
  );
}
