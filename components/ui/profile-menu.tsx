"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { logoutAction } from "@/app/login/actions";

/** True when the current page is the viewer's own public profile. */
export function useOnOwnProfile(username: string) {
  const path = usePathname();
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {}
  return decoded.toLowerCase() === `/u/${username}`.toLowerCase();
}

/**
 * The profile entry point. Away from your public page it is a plain link to `/u/<you>`;
 * on that page the same control opens a menu with Edit profile and Settings.
 */
export function ProfileMenu({
  username,
  label,
  children,
  linkClassName,
  placement,
}: {
  username: string;
  label: string;
  children: ReactNode;
  linkClassName: string;
  /** Where the menu opens relative to the control. */
  placement: "below" | "above";
}) {
  const onOwn = useOnOwnProfile(username);
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(path);
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // Close when the route changes (computed during render, no effect needed).
  if (open && openedAt !== path) setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!onOwn) {
    return (
      <Link href={`/u/${username}`} className={linkClassName} aria-label={label}>
        {children}
      </Link>
    );
  }

  const item =
    "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-fg transition-colors hover:bg-surface-2 focus-visible:bg-surface-2";

  return (
    <div
      ref={root}
      className="relative"
      // Close when keyboard focus leaves (Tab out, or focus moves to the other profile control).
      onBlur={(e) => {
        if (e.relatedTarget && !root.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className={linkClassName}
        aria-label={label}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          setOpenedAt(path);
          setOpen((o) => !o);
        }}
      >
        {children}
      </button>
      {open && (
        <div
          id={menuId}
          className={`animate-enter card absolute right-0 z-50 w-48 p-1.5 ${
            placement === "below" ? "top-full mt-2" : "bottom-full mb-2"
          }`}
        >
          <ul className="flex flex-col">
            <li>
              <Link href="/me#profile" className={item} onClick={() => setOpen(false)}>
                <Icon d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                Edit profile
              </Link>
            </li>
            <li>
              <Link href="/me#settings" className={item} onClick={() => setOpen(false)}>
                <Icon d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
                Settings
              </Link>
            </li>
            <li className="mt-1 border-t border-line pt-1">
              <form action={logoutAction}>
                <button type="submit" className={`${item} text-muted`}>
                  <Icon d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                  Sign out
                </button>
              </form>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-muted">
      <path d={d} />
    </svg>
  );
}
