import { cn } from "@/lib/utils/cn";

export function Card({
  className,
  children,
  as: Tag = "section",
}: {
  className?: string;
  children: React.ReactNode;
  as?: "section" | "article" | "div";
}) {
  return <Tag className={cn("studio-card p-5", className)}>{children}</Tag>;
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-slate-100">{title}</h2>
        {description ? <p className="mt-1 text-sm text-slate-400">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

/** Definition list used to render canon fields consistently. */
export function FieldList({
  items,
  className,
}: {
  items: { label: string; value: React.ReactNode }[];
  className?: string;
}) {
  const visible = items.filter((item) => {
    if (typeof item.value === "string") return item.value.trim().length > 0;
    return item.value !== null && item.value !== undefined;
  });

  if (visible.length === 0) {
    return <p className={cn("text-sm text-slate-500", className)}>Nothing recorded yet.</p>;
  }

  return (
    <dl className={cn("grid gap-4 sm:grid-cols-2", className)}>
      {visible.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{item.label}</dt>
          <dd className="prose-lines mt-1 text-sm text-slate-300">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
