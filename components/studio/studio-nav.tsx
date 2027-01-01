"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; exact?: boolean; count?: number };

export function StudioNav({ items }: { items: Item[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Studio" className="-mb-px flex gap-1 overflow-x-auto">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        const waiting = item.count ?? 0;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
              active
                ? "border-accent-text text-fg"
                : "border-transparent text-muted hover:text-fg"
            }`}
          >
            {item.label}
            {waiting > 0 && (
              <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-sm font-semibold tabular-nums text-on-accent">
                {waiting > 99 ? "99+" : waiting}
                <span className="sr-only"> waiting</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
