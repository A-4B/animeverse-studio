"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils/cn";

/**
 * Workspace tab bar. Active state is derived from the current path so deep
 * links (e.g. a character detail page) still highlight the right section.
 */
export function UniverseTabs({ universeId }: { universeId: string }) {
  const pathname = usePathname();
  const base = `/universe/${universeId}`;

  const tabs = [
    { label: "Overview", href: base, exact: true },
    { label: "Characters", href: `${base}/characters`, exact: false },
    { label: "Power System", href: `${base}/powers`, exact: false },
    { label: "Story", href: `${base}/story`, exact: false },
    { label: "Lore Guardian", href: `${base}/lore`, exact: false },
    { label: "Adaption", href: `${base}/adaption`, exact: false },
  ];

  return (
    <nav aria-label="Universe sections" className="-mx-1 overflow-x-auto">
      <ul className="flex min-w-max items-center gap-1 px-1 pb-1">
        {tabs.map((tab) => {
          const active = tab.exact
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-violet-500/15 text-violet-100 ring-1 ring-violet-400/30"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-200",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
