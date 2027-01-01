# T-009 — Week and buddy for the learner home
**Depends on:** T-007  **Layer:** data  **Size:** M  **Owner:** backend-senior  **lane: logic**

## Goal
The learner's week and one buddy (respecting blocks, ended connections and visibility) can be read in a fixed number of queries.

## Read first
- docs/spec/reference/learning-gaps.md §6.3
- prisma/schema.prisma (`BuddyConnection`, `Message`, `Block`)

## Files
| Path | Action | Must export |
|------|--------|-------------|
| server/data/today-buddy.ts | CREATE | `getBlockedIds`, `getWeeks`, `getTodayBuddy` |
| docs/spec/checks/T-009.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. `getBlockedIds`: other party of every `Block` row involving the user, either direction.
2. `getWeeks(users, timezone, today)`: one raw query. Sources: finished QMSession, SpellRightSession, VideoProgress (read `AT TIME ZONE 'UTC'`) and VideoAnswer. Local date = `(at AT TIME ZONE <timezone>)::date`, keep dates inside `weekDates(today)`. `practised` counts all four; `done` counts only the first three. `goal` from the input.
3. `getTodayBuddy(userId, blockedIds)`, called once: ACCEPTED connections of the user, drop blocked others; one `findMany` with both users, each user's `LearnerSubject`, and the newest message from the other person (`where senderId: { not: userId }`, take 1).
4. `choose(subjectId)` runs no query: `pickBuddy` with `peer` = connection `subjectId` null and `sharesSubject` = they picked `subjectId` (false when null).
5. Do not mark messages read. Select no email and no Discord handle.
6. Apply no visibility rule here; return `visibility` and let getToday apply it.

## Stubs
```ts
export async function getBlockedIds(userId: string): Promise<Set<string>> { throw new Error("NOT_IMPLEMENTED: T-009"); }
export async function getWeeks(users: { id: string; goal: number }[], timezone: string, today: string): Promise<Map<string, Week>> { throw new Error("NOT_IMPLEMENTED: T-009"); }
export type TodayBuddy = { connectionId: string; person: Person; goal: number; visibility: "MEMBERS" | "BUDDIES" | "ONLY_ME";
  sharesSubject: boolean; lastMessage: { body: string; sentAt: Date; unread: boolean } | null };
export async function getTodayBuddy(userId: string, blockedIds: Set<string>):
  Promise<{ choose: (subjectId: string | null) => TodayBuddy | null; otherBuddies: number; connectedIds: Set<string> }> { throw new Error("NOT_IMPLEMENTED: T-009"); }
```
## Check script
Create users `chk_t009a/b`, an ACCEPTED connection (`userAId < userBId`) and one message from b. Assert `choose(null)` is b with `unread: true` and `readAt` still null afterwards; status DECLINED gives null; with b in `blockedIds` gives null; every week has 7 days Monday first. Delete them in `finally`.

## Done when
```bash
npm run typecheck && npm run lint
# check script: this package is CommonJS, so wrap it in `async function main()`; end with prisma.$disconnect() if used
DATABASE_URL=postgresql://postgres:dev@localhost:5544/lwm DATABASE_URL_UNPOOLED=postgresql://postgres:dev@localhost:5544/lwm npx tsx docs/spec/checks/T-009.ts    # prints "T-009 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
