export type MainTab = {
  href: string;
  label: string;
  d: string;
  badge: number;
  badgeWord: string;
  match: (path: string) => boolean;
};

/** True for the section's own page and anything under it. */
function inside(path: string, base: string): boolean {
  return path === base || path.startsWith(`${base}/`);
}

const SUBJECT_AREAS = ["/subjects", "/topics", "/question-maker", "/spell-right"];

/** The sections of the app, in the order the header and the tab bar show them. */
export function mainTabs(opts: { requests: number; unread: number; isStaff: boolean }): MainTab[] {
  const tabs: MainTab[] = [
    {
      href: "/",
      label: "Today",
      d: "M3 18h18M6 18a6 6 0 0 1 12 0M12 5v3M4.5 9l2 2M19.5 9l-2 2",
      badge: 0,
      badgeWord: "",
      match: (p) => p === "/",
    },
    {
      href: "/subjects",
      label: "Subjects",
      d: "M4 5.5c3-1 5.5-.5 8 1.5 2.5-2 5-2.5 8-1.5V18c-3-1-5.5-.5-8 1.5C9.5 17.5 7 17 4 18zM12 7v12",
      badge: 0,
      badgeWord: "",
      match: (p) => SUBJECT_AREAS.some((base) => inside(p, base)),
    },
    {
      href: "/buddies",
      label: "Buddies",
      d: "M8.5 4.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4M2.5 19c.4-4 2.5-6 6-6s5.6 2 6 6M15.5 5.2a3.2 3.2 0 0 1 0 5.7M17.5 13.6c2.4.7 3.7 2.5 4 5.4",
      badge: opts.requests,
      badgeWord: opts.requests === 1 ? "new request" : "new requests",
      match: (p) => inside(p, "/buddies"),
    },
    {
      href: "/messages",
      label: "Messages",
      d: "M4 5h16v11.5H10.5L6 20v-3.5H4z",
      badge: opts.unread,
      badgeWord: "unread",
      match: (p) => inside(p, "/messages"),
    },
  ];
  if (opts.isStaff) {
    tabs.push({
      href: "/admin",
      label: "Studio",
      d: "M4 5h16v4H4zM4 13h7v6H4zM15 13h5v6h-5z",
      badge: 0,
      badgeWord: "",
      match: (p) => inside(p, "/admin"),
    });
  }
  return tabs;
}
