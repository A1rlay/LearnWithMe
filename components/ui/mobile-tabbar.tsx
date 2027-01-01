"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { mainTabs } from "@/components/ui/main-tabs";

/** Bottom tab bar below `wide:`: the same sections as the top bar. */
export function MobileTabbar({ unread, requests, isStaff }: { unread: number; requests: number; isStaff: boolean }) {
  const path = usePathname();
  const tabs = mainTabs({ requests, unread, isStaff });
  return (
    <nav aria-label="Sections" className="site-tabs fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas pb-[env(safe-area-inset-bottom)] wide:hidden">
      <ul className="flex">
        {tabs.map((t) => {
          const on = t.match(path);
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                className="relative flex min-h-16 w-full flex-col items-center justify-center gap-1 text-sm leading-none text-muted aria-[current=page]:text-fg focus-visible:-outline-offset-4 after:absolute after:inset-x-1/4 after:top-0 after:h-0.5 after:bg-accent-text after:opacity-0 aria-[current=page]:after:opacity-100"
              >
                <svg
                  className="size-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={t.d} />
                </svg>
                {t.label}
                {t.badge > 0 && (
                  <span className="absolute left-[calc(50%+15px)] top-2 text-sm font-semibold leading-none tabular-nums text-buddy">
                    {t.badge > 9 ? "9+" : t.badge}
                    <span className="sr-only"> {t.badgeWord}</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
