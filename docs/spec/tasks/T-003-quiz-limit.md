# T-003 — Rate limit quiz submissions without losing answers
**Depends on:** T-001  **Layer:** actions  **Size:** M  **Owner:** backend-senior  **lane: logic**

## Goal
A signed-in learner over the limit gets a clear message on the quiz, keeps every answer, and nothing is stored.

## Read first
- docs/spec/reference/learning-gaps.md §5, §1 (null answers)
- app/question-maker/[topicId]/quiz-client.tsx lines 35-175 only

## Files
| Path | Action | Must export |
|------|--------|-------------|
| lib/answer-limit.ts | CREATE | `ANSWER_LIMIT_MESSAGE`, `SaveResult` |
| server/data/answer-limits.ts | CREATE | `ANSWER_LIMITS`, `allowAnswer` |
| app/question-maker/[topicId]/actions.ts | EDIT | `submitQuizAction` |
| app/question-maker/[topicId]/quiz-client.tsx | EDIT | `QuizClient` only |
| server/data/question-maker.ts | EDIT | `recordQMRun` |
| docs/spec/checks/T-003.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. `allowAnswer(kind, userId)`: `userId` null returns true; else `allow("answer:<kind>:<userId>", limit, windowMs)` from `server/data/rate-limit.ts`. Do not catch errors.
2. `submitQuizAction` returns `Promise<SaveResult>`. Bad input shape still stores nothing and returns `{ ok: true }` (today it returns silently).
3. After the shape check and `getSession`, if `allowAnswer("quiz", userId)` is false return `{ ok: false, error: "rate_limited", message: ANSWER_LIMIT_MESSAGE }`. Otherwise `recordQMRun` as today and return `{ ok: true }`, also when it returns null.
4. In `recordQMRun`, skip any answer whose `answer` is `null` or `undefined` (add to the existing skip condition, before `seen.add`).
5. `handleSubmit`: clear the error; call `setReview` only when `ok`. On `ok: false` show `message`; in a `catch` show "Could not send your answers. Check your connection and try again." Never clear `answers` or `step`.
6. Show it above the nav buttons as `<p role="alert" className="text-sm text-danger">`. Clear it when an answer changes.

## Stubs
```ts
export type SaveResult = { ok: true } | { ok: false; error: "rate_limited"; message: string };
export const ANSWER_LIMITS = { quiz: { limit: 10, windowMs: 600_000 }, spell: { limit: 20, windowMs: 600_000 }, video: { limit: 40, windowMs: 300_000 } } as const;
export async function allowAnswer(kind: keyof typeof ANSWER_LIMITS, userId: string | null): Promise<boolean> { throw new Error("NOT_IMPLEMENTED: T-003"); }
```

## Check script
With user id `chk_t003`: 10 calls of `allowAnswer("quiz", id)` are true, the 11th false, `allowAnswer("quiz", null)` true. Delete `rateEvent` rows with that key before and after.

## Done when
```bash
npm run typecheck && npm run lint
# check script: this package is CommonJS, so wrap it in `async function main()`; end with prisma.$disconnect() if used
DATABASE_URL=postgresql://postgres:dev@localhost:5544/lwm DATABASE_URL_UNPOOLED=postgresql://postgres:dev@localhost:5544/lwm npx tsx docs/spec/checks/T-003.ts    # prints "T-003 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```
- [ ] Browser (`npx next dev -p 3953` with the DATABASE_URL pair and `AUTH_SECRET=dev`), signed in as a new test learner: submitting a quiz still shows the review screen.

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
