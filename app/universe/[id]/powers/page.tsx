import { Plus, Swords } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonClasses } from "@/components/ui/button";
import { DeleteAction } from "@/components/ui/delete-action";
import { EmptyState, PageHeader, SectionTitle } from "@/components/ui/empty-state";
import { getUniverseShell, listPowerRules } from "@/lib/db/queries";
import { formatDateTime } from "@/lib/utils/format";
import { truncate } from "@/lib/utils/text";

export const dynamic = "force-dynamic";

export default async function PowerSystemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [universe, rules] = await Promise.all([getUniverseShell(id), listPowerRules(id)]);
  if (!universe) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Power System Designer"
        title="Power system"
        description="Rules, costs, limitations and counters. These are treated as hard constraints, so the assistant proposes abilities that fit inside them."
        actions={
          <Link href={`/universe/${id}/powers/new`} className={buttonClasses("primary", "sm")}>
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            New power rule
          </Link>
        }
      />

      <section>
        <SectionTitle count={rules.length}>Rules</SectionTitle>

        {rules.length === 0 ? (
          <EmptyState
            icon={<Swords aria-hidden="true" className="h-6 w-6" />}
            title="No power rules yet"
            description="Start with one ability, its cost, and one way to counter it. That single rule already makes fights in this world readable."
            action={
              <Link href={`/universe/${id}/powers/new`} className={buttonClasses("primary", "sm")}>
                Create a power rule
              </Link>
            }
          />
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {rules.map((rule) => (
              <li key={rule.id} className="studio-card flex flex-col p-4">
                <h3 className="text-base font-semibold text-slate-100">{rule.name}</h3>
                <p className="mt-2 text-sm text-slate-400">
                  {truncate(rule.description, 220) || "No description recorded."}
                </p>

                <dl className="mt-3 space-y-2 text-sm">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Cost</dt>
                    <dd className="text-slate-300">{truncate(rule.cost, 140)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      Limitations
                    </dt>
                    <dd className="text-slate-300">{truncate(rule.limitations, 140)}</dd>
                  </div>
                </dl>

                <p className="mt-3 text-xs text-slate-500">Updated {formatDateTime(rule.updatedAt)}</p>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/5 pt-3">
                  <Link
                    href={`/universe/${id}/powers/${rule.id}`}
                    className="text-sm font-medium text-violet-300 hover:text-violet-200"
                  >
                    Open rule
                  </Link>
                  <DeleteAction
                    endpoint={`/api/power-rules/${rule.id}`}
                    itemLabel={rule.name}
                    title="Delete this power rule?"
                    description={`"${rule.name}" will be permanently removed. Characters that reference it may need updating.`}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
