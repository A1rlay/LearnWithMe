# T-008 — Path and next activity for a learner
**Depends on:** T-007  **Layer:** data  **Size:** M  **Owner:** backend-senior  **lane: logic**

## Goal
For a set of subjects, one fixed number of queries gives the learner's path, next activity and expert per subject.

## Read first
- docs/spec/reference/learning-gaps.md §6.1, §6.2
- server/data/activity-done.ts (whole file)

## Files
| Path | Action | Must export |
|------|--------|-------------|
| server/data/activity-done.ts | EDIT | `getDoneIds` (new), `getDoneActivityIds` |
| server/data/today-path.ts | CREATE | `getLastPractice`, `getSubjectPaths` |
| docs/spec/checks/T-008.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. `getDoneIds(userId, subjectIds)` is the current body with `subjectId: { in: subjectIds }`. `getDoneActivityIds(userId, subjectId)` returns `getDoneIds(userId, [subjectId])`. Same definition of done.
2. `getLastPractice`: one raw query, latest practice per subject over QMSession and SpellRightSession (`completedAt`), VideoProgress (`completedAt`) and VideoAnswer (`createdAt`), joined to the subject. The first three are `timestamp` holding UTC: read `AT TIME ZONE 'UTC'`. VideoAnswer is already `timestamptz`.
3. `getSubjectPaths` loads, each with one `findMany` over all `subjectIds`: experts with STAFF role and roadmap (ordered by `order`, with section), topics, quizzes, sets; plus one `getDoneIds`. No query inside a loop.
4. Per subject apply §6.2 with `pickPathExpert` and `pickNext`. `connected` = expert id in `connectedIds`; `blocked` = in `blockedIds`; `authoredLatest` = made the finished activity with the latest completion in that subject (none finished: false for all; one extra raw query across all subjects is allowed).
5. `next.step` is the place in the course: `number` is the step (from 1), `total` is how many steps the path has, not how many activities the step holds. `stepIds[i]` lists the activity ids of step i, for computing the buddy's step.
6. `href` of the expert is `/subjects/<subjectId>/experts/<username>`.

## Stubs
```ts
export async function getLastPractice(userId: string): Promise<Map<string, Date>> { throw new Error("NOT_IMPLEMENTED: T-008"); }
export type SubjectPath = { hasContent: boolean; next: Today["next"]; expert: Today["expert"]; path: Today["path"]; stepIds: string[][] };
export async function getSubjectPaths(userId: string, subjects: { id: string; activityTypes: ActivityType[] }[],
  connectedIds: Set<string>, blockedIds: Set<string>): Promise<Map<string, SubjectPath>> { throw new Error("NOT_IMPLEMENTED: T-008"); }
```
## Check script
Read only. For user `sofia` and every subject: print the result; assert each `next.id` is not in `getDoneIds`, step totals equal `stepIds` lengths, and passing the path expert in `blockedIds` changes or removes the path.

## Done when
```bash
npm run typecheck && npm run lint
# check script: this package is CommonJS, so wrap it in `async function main()`; end with prisma.$disconnect() if used
DATABASE_URL=postgresql://postgres:dev@localhost:5544/lwm DATABASE_URL_UNPOOLED=postgresql://postgres:dev@localhost:5544/lwm npx tsx docs/spec/checks/T-008.ts    # prints "T-008 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
