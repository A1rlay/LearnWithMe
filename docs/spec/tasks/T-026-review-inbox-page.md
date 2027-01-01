# T-026 — Studio: the "To review" page and its nav item
**Depends on:** T-006, T-018  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
An expert sees every written answer that waits for a verdict in one list, oldest first, and marks each one on the spot; the Studio nav shows how many wait.

## Read first
- server/data/reviews.ts (the exported types and `getPendingReviews`), app/admin/(protected)/reviews/actions.ts
- app/admin/(protected)/layout.tsx and components/studio/studio-nav.tsx
- components/quiz/marks.tsx (`Tick`, `Cross`)

## Files
| Path | Action | Must export |
|------|--------|-------------|
| server/data/reviews.ts | EDIT | same as before, plus `countPendingReviews` |
| app/admin/(protected)/reviews/page.tsx | CREATE | default |
| app/admin/(protected)/reviews/review-list.tsx | CREATE | `ReviewList`, `ReviewItem` |
| app/admin/(protected)/layout.tsx | EDIT | default |
| components/studio/studio-nav.tsx | EDIT | `StudioNav` |

Touch nothing else.

## Spec
1. `reviews.ts`: after `getPendingReviews` add `countPendingReviews(subjectIds: string[] | undefined): Promise<number>`, which returns `prisma.qMAnswer.count({ where: pendingWhere(subjectIds) })`. Nothing else changes.
2. Layout: after the STUDENT redirect, `const viewer = await requireRole("ADMIN", "TEACHER")` and `countPendingReviews(await editableSubjectIds(viewer))`, both from `@/lib/auth`. `{ href: "/admin/reviews", label: "To review", count }` becomes the second item, after "Overview".
3. `StudioNav`: `Item` gets `count?: number`. Above 0 it shows a badge after the label: the number, or "99+" above 99, then `<span className="sr-only"> waiting</span>`. At 0 or undefined: no badge.
4. Page: `requireRole("ADMIN","TEACHER")`, `editableSubjectIds`, `searchParams` is a Promise of `{ cursor?: string | string[] }`; anything but a string is null. Then `getPendingReviews(ids, cursor)`.
5. The page maps each `PendingReview` to a `ReviewItem` (see Stubs). The date is made here, on the server, with the formatter in Exact values, so server and browser show the same text.
6. Page order: eyebrow, `h1`, one sentence, `<ReviewList key={cursor ?? "first"} … />`, then the links. "Older first. Show the next 20" when `nextCursor` is not null, to `/admin/reviews?cursor=${encodeURIComponent(nextCursor)}`. "Back to the first page" when `cursor` is not null, to `/admin/reviews`. With neither, no link row.
7. `ReviewList` is always rendered, also without items, so its status line stays. It shows: the status line `<p role="status" tabIndex={-1}>` (always in the page, empty at first), then the items as `<ul>`, or the empty text. Empty and `total` 0: "Nothing is waiting for review." Empty and `total` above 0 (an old page link): "Nothing more on this page."
8. One item is an `<li>`: a line with subject, quiz title; the prompt as `<h2 id={"review-" + answerId} tabIndex={-1}>` through `RichText`; a line with learner name and date; the learner's answer; the reference answer; the two buttons. Both answers are plain text with their line breaks. Blank reference (after `trim()`): "No reference answer was saved." Blank answer: "(empty)".
9. Buttons "Correct" and "Incorrect" look the same, so the page does not lean to one. Each has its icon and `aria-describedby="review-<answerId>"`. Pressing calls `gradeAnswerAction(answerId, true or false)`. While it runs: both have `aria-disabled="true"` and further presses do nothing (check a ref); the pressed one shows `<Spinner />` and "Saving…" and has `aria-busy`. Never `disabled`: the focus would be lost.
10. Result `saved`: the status line says "Saved." The action refreshes the page data, so the item leaves by itself and the next one moves up. Do not remove it by hand.
11. Result `already_reviewed` or `not_found`: the buttons go, their message stands in their place as `<p role="alert">`. The item stays until the next refresh.
12. Thrown error: "Could not save. Try again." as `<p role="alert">` under the buttons, which work again. A new press removes the message first.
13. Any press clears the status line first, so a second "Saved." is announced too.
14. Focus after "Saved.": on the press, remember the id of the next item in `items`, else the one before it, else none. In an effect on `items`, once the saved id is no longer in `items`, focus that item's `h2` with `getElementById`, or the status line when there is none or it is gone. Do this once per saved answer. Set no state in the effect.

## Stubs
```ts
// review-list.tsx ("use client"); `import type { PendingReview } from "@/server/data/reviews"`
export type ReviewItem = Omit<PendingReview, "answeredAt"> & { answeredIso: string; answeredOn: string };
export function ReviewList(p: { items: ReviewItem[]; total: number }): React.JSX.Element
```

## Exact values
Date: `new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })`, shown as `<time dateTime={answeredIso}>{answeredOn}</time>`.
Words: eyebrow "Studio"; h1 "To review"; sentence "Written answers from finished quizzes. The learner sees your verdict on their profile."; labels "Learner's answer", "Reference answer"; `already_reviewed` "Someone already reviewed this one."; `not_found` "That answer is no longer available."

| Element | Classes |
|---|---|
| Page wrapper | `flex max-w-4xl flex-col gap-6` |
| Eyebrow, h1, sentence (in one `<div>`) | `eyebrow`, `mt-2 font-display text-4xl text-fg`, `mt-2 text-base text-muted` |
| List wrapper, `<ul>` | `flex flex-col gap-3`, `flex flex-col gap-5` |
| Status line | `min-h-6 text-base font-semibold text-fg` |
| Empty text | `rounded-card border border-dashed border-line-strong p-12 text-center text-base text-muted` |
| `<li>` | `card flex flex-col gap-4 p-5 sm:p-6` |
| First line: `{subjectName} · {topicTitle}` | `text-sm text-muted` |
| `h2` | `mt-1 whitespace-pre-wrap break-words text-xl font-semibold text-fg` (in one `<div>` with the first line) |
| Name and date: `{learner.name} · {date}` | `text-sm text-muted` |
| Grid of the two answers | `grid gap-3 md:grid-cols-2` |
| Learner's answer box | `rounded-xl bg-surface-2 p-4` |
| Reference box | `rounded-xl border border-line p-4` |
| Label in a box, text in a box | `text-sm text-muted`, `mt-1 whitespace-pre-wrap break-words text-base text-fg` |
| Button row, button | `flex flex-wrap gap-3`, `btn btn-ghost min-w-36` |
| Icon wrapper, Correct / Incorrect | `inline-flex text-success` / `inline-flex text-danger`, `aria-hidden="true"` |
| Messages (`role="alert"`) | `text-base text-danger` |
| Link row, link | `flex flex-wrap gap-3`, `btn btn-ghost` |
| Nav badge | `ml-2 rounded-full bg-accent px-2 py-0.5 text-sm font-semibold tabular-nums text-on-accent` |

## Renders
| Route | Who | Pattern | Expect |
|---|---|---|---|
| /admin/reviews | admin | `<h1[\s>]` | 1 |
| /admin/reviews | admin | `href="/admin/reviews"` | >=1 |
| /admin/reviews | admin | `role="status"` | >=1 |
| /admin/reviews?cursor=nonsense | admin | `<h1[\s>]` | 1 |

## Done when
```bash
npx next typegen && npm run typecheck && npm run lint
grep -c "gradeAnswerAction(" "app/admin/(protected)/reviews/review-list.tsx"   # prints 1
grep -n " disabled=\|toLocale\|dangerouslySet" "app/admin/(protected)/reviews/review-list.tsx"   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```
The Renders table is checked by the main session after the merge.

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
