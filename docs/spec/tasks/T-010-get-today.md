# T-010 — getToday composes the learner home
**Depends on:** T-007, T-008, T-009  **Layer:** data  **Size:** S  **Owner:** backend-senior  **lane: logic**

## Goal
`getToday(userId)` returns the complete `Today` object for every case in the contract.

## Read first
- docs/spec/reference/learning-gaps.md §6 (all, including the case table)
- server/data/skill-progress.ts (`getSkillProgress` return type)

## Files
| Path | Action | Must export |
|------|--------|-------------|
| server/data/today.ts | CREATE | `getToday` |
| docs/spec/checks/T-010.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. Load the user (`timezone`, `weeklyGoal`, `learning` with subjects filtered by `VISIBLE`, pick order). Missing: `throw new Error("getToday: no such user")`.
2. `timezone` through `normalizeTimezone` (lib/identity); `today` = local date via `Intl.DateTimeFormat("en-CA", { timeZone })`.
3. Candidates and ordering per §6.1 with `getLastPractice` and `orderSubjects`. No picks: load visible subjects among the practised ids.
4. Order of calls: `getBlockedIds`; `getTodayBuddy` once; `getSubjectPaths` for all candidates with its `connectedIds`; choose primary; then `choose(primaryId)`. `new` means `getLastPractice` is empty.
5. `getWeeks` once for the user and the buddy together. Buddy `ONLY_ME`: do not request their week; `week` and `step` null.
6. Buddy step per §6.3: only if path exists and `sharesSubject`: `getDoneIds(buddyId, [subjectId])` against `stepIds`, skipping empty steps.
7. `href`s: subject `/subjects/<id>`, buddy `/messages/<connectionId>`.
8. Skills per §6.3. Let database errors propagate; no try/catch, no caching.

## Stubs
```ts
export async function getToday(userId: string): Promise<Today> { throw new Error("NOT_IMPLEMENTED: T-010"); }
```
## Check script
Read only except the counter. Before importing `server/data/today` (use dynamic `import()`), set `globalThis.prisma` to a `new PrismaClient({ log: [{ emit: "event", level: "query" }] })` and count `query` events. For `sofia`, `leo`, `mika`, `expert`, `admin`: print the result; assert week length 7, `buddy.week === null` when that user is `ONLY_ME`, `next === null` unless status is `new` or `ready`, and at most 40 queries each. An unknown id rejects.

## Done when
```bash
npm run typecheck && npm run lint
# check script: this package is CommonJS, so wrap it in `async function main()`; end with prisma.$disconnect() if used
DATABASE_URL=postgresql://postgres:dev@localhost:5544/lwm DATABASE_URL_UNPOOLED=postgresql://postgres:dev@localhost:5544/lwm npx tsx docs/spec/checks/T-010.ts    # prints "T-010 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
