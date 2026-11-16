import { Compass } from "lucide-react";
import Link from "next/link";

import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <EmptyState
      icon={<Compass aria-hidden="true" className="h-6 w-6" />}
      title="That page or universe does not exist"
      description="It may have been deleted, or the link may be out of date."
      action={
        <Link href="/" className={buttonClasses("primary")}>
          Back to dashboard
        </Link>
      }
      className="py-16"
    />
  );
}
