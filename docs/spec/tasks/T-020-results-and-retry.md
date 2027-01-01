# T-020 — Quiz results, practice round, self-rated cards
**Depends on:** T-019  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
After a quiz the learner sees what was right, can practise only what they missed without changing their progress, and flashcards read "Self-rated" everywhere.

## Read first
- app/question-maker/[topicId]/quiz-client.tsx (whole file, as T-019 left it)
- components/quiz/quiz-screen.tsx (the props), lib/quiz-round.ts §summary, §yourAnswer, §feedback
- docs/spec/reference/copy-home-quiz.md §Results

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/quiz/quiz-results.tsx | CREATE | `QuizResults` |
| components/quiz/quiz-screen.tsx | EDIT | `QuizScreen` |
| app/question-maker/[topicId]/quiz-client.tsx | EDIT | `QuizClient` |
| app/profile/[userId]/sessions/[sessionId]/page.tsx | EDIT | default |
| app/admin/(protected)/question-maker/sessions/[sessionId]/page.tsx | EDIT | default |
| app/admin/(protected)/question-maker/sessions/page.tsx | EDIT | default |

Touch nothing else.

## Spec
1. `QuizClient` holds `{ questions, round, stage: "asking" | "done" }`. It starts with all questions. Delete `ReviewScreen`, every `Review…` part, `ScoredAnswer` and the imports they needed.
2. First round: `onFinish` saves as in T-019; on `ok: true` the stage is `done`. Practice round: `onFinish` only sets the stage to `done`. It never calls `submitQuizAction`.
3. Retry: `questions = summary.wrong`, `round = startRound(wrong.length, true)`, stage `asking`, scroll to the top. From a practice result it takes what is wrong in that practice round.
4. "Do the whole quiz again" (first round results only): all questions, `startRound(n, false)`. It is a new, saved attempt.
5. `QuizScreen`: in a practice round the count reads "Practice, {i} of {n}" and `intro` is not shown.
6. `h1`: practice: none wrong "All fixed.", else "Getting there."; saved: graded > 0 and all right "Every one right.", else "That's {title} done." It gets focus when the results appear. Under it, in `.sum`, done.score, done.wait and, in practice, done.practicenote, joined by one space; leave out what has no value. No percentage.
7. Buttons, in this order; the first one that exists is `btn btn-primary`, the others `btn btn-ghost`: retry (wrong > 0); next quiz; go home; whole quiz again. Then the text link "Back to activities" to `/subjects/{subjectId}`. In practice results leave out "whole quiz again".
8. The list shows every question of the round in order: badge, number and prompt, your answer, and the right answer only when the mark is `miss` and `revealAnswer(question).lines` is not empty. Then `reason` of `feedback` when there is one. No given answer: "No answer".
9. Badge by mark: right "Right" with Tick, miss "Not this time" with Cross, sent "Waiting for your expert", self "Self-rated"; `data-tone` right, miss, wait, self.
10. The site header and tab bar are back on the results: the page has no `data-own-bar`.
11. Session pages: a FLASHCARD answer with `isCorrect === null` shows the badge "Self-rated" in `bg-surface-3 text-muted` with the other classes of the badge it replaces. On the learner's session page it shows for the owner too, not only for staff. In `sessions/page.tsx` a flashcard does not count as pending and not in `total`.
12. `adminGetQMSessions` already returns each answer's `question`, with its `type`: read it from there. No server file changes.

## Stubs
```ts
export function QuizResults(p: {
  title: string; subjectId: string; questions: QMQuestionDetail[]; round: Round;
  next: { id: string; title: string } | null;
  onRetry: (wrong: QMQuestionDetail[]) => void;
  onAgain: () => void;
}): React.JSX.Element
```

## Exact values
Class strings here are decided by the design owner, values in square brackets included. Copy them as written; they are not a reason to block.

```tsx
<main className={`${c.done} animate-enter`}>
  <h1 ref tabIndex={-1}>{title}</h1>
  <p className={c.sum}>{sum}</p>
  <div className={c.acts}>{buttons}</div>
  <h2>Your answers</h2>
  <ol className={c.items}>
    <li className={c.item}>
      <p className={c.verdict} data-tone={tone}>{icon}{words}</p>
      <h3>{i + 1}. <RichText text={prompt} /></h3>
      <dl>
        <div><dt>Your answer</dt><dd>{lines joined by "\n"}</dd></div>
        <div><dt>Answer</dt><dd>{lines joined by "\n"}</dd></div>
        <div><dt>Why</dt><dd>{reason}</dd></div>
      </dl>
    </li>
  </ol>
</main>
```
Link "Back to activities": `className="font-semibold underline decoration-2 underline-offset-[6px]"`. Next quiz: `/question-maker/{next.id}`. Home: `/`.

## Forbidden
- Saving a practice round, or sending its answers anywhere
- Changing `submitQuizAction`, the limit message or anything in `server/`

## Done when
```bash
npm run typecheck && npm run lint
grep -c "submitQuizAction(" "app/question-maker/[topicId]/quiz-client.tsx"   # prints 1
grep -rn "ReviewScreen\|QuestionReview" app components                        # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```
- [ ] `npx next start -p 3953` with DATABASE_URL and DATABASE_URL_UNPOOLED both set to `postgresql://postgres:dev@localhost:5544/lwm` (the throwaway check database; never read `.env`) and `AUTH_SECRET=dev`: `/question-maker/<id>` (`<id>` is `cmycncmr2001jjhwrhrlhgsl2`, a seeded quiz) and `/admin/question-maker/sessions` as `expert` answer 200. Cookies come from `docs/spec/checks/cookie.ts`. Stop the server by its pid.

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
