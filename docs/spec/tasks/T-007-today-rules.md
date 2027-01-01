# T-007 — Today types and selection rules
**Depends on:** none  **Layer:** shared rules  **Size:** M  **Owner:** backend-senior  **lane: logic**

## Goal
The `Today` type exists and every choice getToday makes is a tested pure function.

## Read first
- docs/spec/reference/learning-gaps.md §6.1, §6.2, §6.3

## Files
| Path | Action | Must export |
|------|--------|-------------|
| lib/today.ts | CREATE | types below, `weekDates`, `orderSubjects`, `pickPathExpert`, `pickNext`, `pickBuddy` |
| docs/spec/checks/T-007.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. Pure file, no imports from `server/`.
2. `weekDates("2027-01-01")` = Monday 2026-12-28 to Sunday 2027-01-03; do date arithmetic in UTC on `YYYY-MM-DD`.
3. `orderSubjects`: `lastAt` descending, nulls after, ties and nulls keep input order.
4. `pickPathExpert`: drop `blocked` and `!hasPath`; then `connected`, else `authoredLatest`, else smallest `assignedAt`; none: null. Ties by `assignedAt`.
5. `pickNext(steps, all, done)`: first id not in `done` scanning steps in order, returned with its 0-based step index; if none, first id of `all` not done with `stepIndex: null`; else null.
6. `pickBuddy`: order of §6.3 (peer, latest message from them with null last, sharesSubject, `acceptedAt` latest, `id` smallest); empty: null.

## Types and stubs
```ts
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
export function weekDates(today: string): string[] { throw new Error("NOT_IMPLEMENTED: T-007"); }
export function orderSubjects<T extends { lastAt: Date | null }>(s: T[]): T[] { throw new Error("NOT_IMPLEMENTED: T-007"); }
export type ExpertChoice = { id: string; assignedAt: Date; blocked: boolean; hasPath: boolean; connected: boolean; authoredLatest: boolean };
export function pickPathExpert<T extends ExpertChoice>(experts: T[]): T | null { throw new Error("NOT_IMPLEMENTED: T-007"); }
export function pickNext(steps: string[][], all: string[], done: Set<string>): { id: string; stepIndex: number | null } | null { throw new Error("NOT_IMPLEMENTED: T-007"); }
export type BuddyChoice = { id: string; peer: boolean; lastFromThemAt: Date | null; sharesSubject: boolean; acceptedAt: Date | null };
export function pickBuddy<T extends BuddyChoice>(c: T[]): T | null { throw new Error("NOT_IMPLEMENTED: T-007"); }
```
## Check script: one assert per rule in lines 2-6, including empty inputs and a Sunday for `weekDates`.

## Done when
```bash
npm run typecheck && npm run lint
# check script: this package is CommonJS, so wrap it in `async function main()`; end with prisma.$disconnect() if used
npx tsx docs/spec/checks/T-007.ts    # prints "T-007 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
