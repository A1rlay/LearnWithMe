"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { mainTabs } from "@/components/ui/main-tabs";

const headerLink =
  "relative inline-flex h-16 items-center gap-2 px-3 font-medium text-fg after:absolute after:inset-x-3 after:bottom-3 after:h-0.5 after:bg-accent-text after:opacity-0 after:transition-opacity hover:after:opacity-50 aria-[current=page]:font-semibold aria-[current=page]:after:opacity-100";

/** The section links in the top bar, from `wide:` up. Signed out, only Subjects. */
export function HeaderLinks({
  signedIn,
  unread,
  requests,
  isStaff,
}: {
  signedIn: boolean;
  unread: number;
  requests: number;
  isStaff: boolean;
}) {
  const path = usePathname();
  const tabs = mainTabs({ requests, unread, isStaff }).filter((t) => signedIn || t.href === "/subjects");
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 wide:flex">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.match(path) ? "page" : undefined}
          className={headerLink}
        >
          {t.label}
          {t.badge > 0 && (
            <span className="font-semibold tabular-nums text-buddy">
              {t.badge > 9 ? "9+" : t.badge}
              <span className="sr-only"> {t.badgeWord}</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
