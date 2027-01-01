# T-006 — Review inbox data and grading
**Depends on:** none  **Layer:** data and actions  **Size:** M  **Owner:** backend-senior  **lane: logic**

## Goal
An expert can list pending open answers of their own subjects, oldest first, and grade each exactly once.

## Read first
- docs/spec/reference/learning-gaps.md §4
- lib/auth.ts (`requireRole`, `editableSubjectIds`)

## Files
| Path | Action | Must export |
|------|--------|-------------|
| server/data/reviews.ts | CREATE | `REVIEW_PAGE_SIZE`, `getPendingReviews`, `gradeOpenAnswer` |
| app/admin/(protected)/reviews/actions.ts | CREATE | `gradeAnswerAction` |
| docs/spec/checks/T-006.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. One `where` builder used by list, count and grade: `isCorrect: null`, question type OPEN_ANSWER, session `completedAt` not null and `userId` not null, and `session.topic.subjectId in subjectIds`.
2. `subjectIds === undefined` means all (owner). `[]` means none. Never treat `[]` as all.
3. List per §4: take 21, return 20, `nextCursor` only if a 21st exists. `total` is the count without the cursor. `answer` is the stored string (non-string: `JSON.stringify`). `referenceAnswer` is `""` if missing. One `findMany` with nested selects plus one `count`: no query per item.
4. `gradeOpenAnswer`: one `updateMany` with that `where` plus `id`, setting `isCorrect` and `reviewedAt: new Date()`. Count 1: `saved`. Count 0: same `where` without `isCorrect` finds the row: `already_reviewed`; else `not_found`.
5. Action (`"use server"`): `requireRole("ADMIN","TEACHER")`, then `editableSubjectIds`. If `answerId` is not a non-empty string or `isCorrect` is not a boolean return `not_found`. On `saved` call `revalidatePath("/admin", "layout")`.
6. Do not change `reviewQMAnswerAction` or `adminReviewQMAnswer`.

## Stubs
```ts
export const REVIEW_PAGE_SIZE = 20;
export type PendingReview = { answerId: string; sessionId: string; answeredAt: Date; answer: string; prompt: string; referenceAnswer: string;
  subjectId: string; subjectName: string; topicId: string; topicTitle: string; learner: { id: string; name: string; username: string } };
export async function getPendingReviews(subjectIds: string[] | undefined, cursor: string | null): Promise<{ items: PendingReview[]; nextCursor: string | null; total: number }> { throw new Error("NOT_IMPLEMENTED: T-006"); }
export type GradeResult = "saved" | "already_reviewed" | "not_found";
export async function gradeOpenAnswer(answerId: string, isCorrect: boolean, subjectIds: string[] | undefined): Promise<GradeResult> { throw new Error("NOT_IMPLEMENTED: T-006"); }
```

## Check script
Create `chk_t006` subject, topic, OPEN_ANSWER question, user, completed session, 21 answers. Assert: page 1 has 20 oldest first, page 2 has 1; `[]` gives nothing; grading with another id list gives `not_found`; first grade `saved`, second `already_reviewed`. Delete what it made (answers, session, topic, subject, user) in `finally`.

## Done when
```bash
npm run typecheck && npm run lint
# check script: this package is CommonJS, so wrap it in `async function main()`; end with prisma.$disconnect() if used
DATABASE_URL=postgresql://postgres:dev@localhost:5544/lwm DATABASE_URL_UNPOOLED=postgresql://postgres:dev@localhost:5544/lwm npx tsx docs/spec/checks/T-006.ts    # prints "T-006 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
