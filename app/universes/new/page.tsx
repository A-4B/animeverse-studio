import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/empty-state";
import { UniverseBuilder } from "@/components/universe/universe-builder";
import { getAiPublicStatus } from "@/lib/ai/config";

export const dynamic = "force-dynamic";

export default function NewUniversePage() {
  const aiStatus = getAiPublicStatus();

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Dashboard
      </Link>

      <PageHeader
        eyebrow="Universe builder"
        title="Create a universe"
        description="Only the title, logline, genre, tone, premise and world rules are required. You can refine everything later — saved data is yours to edit."
        actions={
          <Link href="/" className={buttonClasses("ghost", "sm")}>
            Back to dashboard
          </Link>
        }
      />

      <UniverseBuilder mode="create" aiMode={aiStatus.mode} />
    </div>
  );
}
