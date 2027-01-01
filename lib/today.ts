export type Person = { id: string; name: string; username: string };
export type ActivityRef = { id: string; kind: "video" | "quiz" | "spelling"; title: string; href: string; size: { count: number; unit: "videos" | "questions" | "words" } };
export type Week = { days: { date: string; practised: boolean }[]; done: number; goal: number };
export type PathStep = { number: number; sectionId: string; name: string; stage: string | null; done: number; total: number };
export type Today = { status: "new" | "ready" | "all_done" | "no_content" | "no_subject"; today: string;
  subject: { id: string; name: string; href: string } | null; otherSubjects: { id: string; name: string; href: string }[];
  next: (ActivityRef & { step: { number: number; total: number; name: string } | null }) | null;
  expert: (Person & { href: string; note: string | null }) | null; path: { expert: Person; steps: PathStep[] } | null; myWeek: Week;
  buddy: { connectionId: string; person: Person; href: string; week: Week | null; step: { number: number | null; finished: boolean } | null;
    lastMessage: { body: string; sentAt: Date; unread: boolean } | null } | null;
  otherBuddies: number; skills: { skillId: string; name: string; now: number | null; then: number | null }[] };

const DAY_MS = 24 * 60 * 60 * 1000;

export function weekDates(today: string): string[] {
  const [y, m, d] = today.split("-").map(Number);
  const base = Date.UTC(y, m - 1, d);
  const sinceMonday = (new Date(base).getUTCDay() + 6) % 7;
  const monday = base - sinceMonday * DAY_MS;
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * DAY_MS).toISOString().slice(0, 10));
}

function latestFirst(a: Date | null, b: Date | null): number {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  return b.getTime() - a.getTime();
}

export function orderSubjects<T extends { lastAt: Date | null }>(s: T[]): T[] {
  return s.slice().sort((a, b) => latestFirst(a.lastAt, b.lastAt));
}

export type ExpertChoice = { id: string; assignedAt: Date; blocked: boolean; hasPath: boolean; connected: boolean; authoredLatest: boolean };

function earliestAssigned<T extends { assignedAt: Date }>(xs: T[]): T | null {
  let best: T | null = null;
  for (const x of xs) {
    if (best === null || x.assignedAt.getTime() < best.assignedAt.getTime()) best = x;
  }
  return best;
}

export function pickPathExpert<T extends ExpertChoice>(experts: T[]): T | null {
  const pool = experts.filter((e) => !e.blocked && e.hasPath);
  const connected = pool.filter((e) => e.connected);
  if (connected.length > 0) return earliestAssigned(connected);
  const authored = pool.filter((e) => e.authoredLatest);
  if (authored.length > 0) return earliestAssigned(authored);
  return earliestAssigned(pool);
}

export function pickNext(steps: string[][], all: string[], done: Set<string>): { id: string; stepIndex: number | null } | null {
  for (let i = 0; i < steps.length; i++) {
    const id = steps[i].find((x) => !done.has(x));
    if (id !== undefined) return { id, stepIndex: i };
  }
  const id = all.find((x) => !done.has(x));
  return id === undefined ? null : { id, stepIndex: null };
}

export type BuddyChoice = { id: string; peer: boolean; lastFromThemAt: Date | null; sharesSubject: boolean; acceptedAt: Date | null };

function compareBuddy(a: BuddyChoice, b: BuddyChoice): number {
  return (Number(b.peer) - Number(a.peer))
    || latestFirst(a.lastFromThemAt, b.lastFromThemAt)
    || (Number(b.sharesSubject) - Number(a.sharesSubject))
    || latestFirst(a.acceptedAt, b.acceptedAt)
    || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function pickBuddy<T extends BuddyChoice>(c: T[]): T | null {
  let best: T | null = null;
  for (const x of c) {
    if (best === null || compareBuddy(x, best) < 0) best = x;
  }
  return best;
}
