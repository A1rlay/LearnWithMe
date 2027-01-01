# T-019 — The quiz screen, with a verdict after every answer
**Depends on:** T-012, T-014, T-017, T-018  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
A learner answers a quiz one question at a time, sees right or wrong at once, and the answers are saved one time at the end.

## Read first
- app/question-maker/[topicId]/quiz-client.tsx §QuizClient and §ReviewScreen
- components/quiz/answer-input.tsx (the props), components/scene/quiz-way.tsx (the props), lib/quiz-round.ts (signatures)
- docs/spec/reference/copy-home-quiz.md §Quiz

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/quiz/quiz-screen.tsx | CREATE | `QuizScreen` |
| app/question-maker/[topicId]/quiz-client.tsx | EDIT | `QuizClient` |
| app/question-maker/[topicId]/page.tsx | EDIT | default |

Touch nothing else.

## Spec
1. `page.tsx`: pass the topic with `questions: topic.questions.filter(canShow)`; if none is left, `notFound()`. Nothing else changes.
2. `QuizClient` keeps the round (`useState(() => startRound(n, false))`), `saving` and `error`. It renders `QuizScreen` until the answers are saved, then today's `ReviewScreen` with the same `scored` rows as now (`isCorrect` from `scoreQMAnswer`). Delete from the file the old shell, `QuestionInput`, the four old inputs and `isAnswerReady`. Keep `ReviewScreen` and the `Review…` parts; the next card replaces them.
3. `QuizScreen` never saves and never fetches. Main button, in this order: saving: "Saving…"; no mark and a tap type: "Next", `aria-disabled`; no mark: "Check", `aria-disabled` until `isReady`; marked and not last: "Next"; marked and last: "Finish", or "Try again" when `error` is set.
4. It is one and the same `<button>` in all states (focus stays), never `disabled`. Pressed while `aria-disabled` it shows quiz.pick in the foot; while saving it does nothing. Enter in a typed answer does the same as pressing it.
5. "Finish" and "Try again" call `onFinish`. In `QuizClient` that is `submitQuizAction(topicId, answers)` with every question's raw answer, in quiz order. `ok: true`: results. `ok: false`: show `result.message`. A thrown error: save.offline. In both failures the answers and marks stay. Two fast presses send once (check a ref, not only state).
6. Verdict, in the foot: right "Right.", miss "Not this time.", sent and self their sentence without a headline. The foot text is the live region (`aria-live="polite"`); an error replaces it as `<p role="alert">`.
7. `feedback(question, mark)`: a `reason` of 120 characters or fewer without a line break stands in the foot after the headline. A longer one goes in a `.why` box titled "Why" under the answers. `answer` lines always go in a `.why` box titled "Answer", one line each. Texts go through `RichText`.
8. Hint: `question.hint`, or else `data.hint` of FILL_BLANK and WORD_SCRAMBLE; trimmed, empty is none. The button shows only when there is a hint and no mark (an empty `<span>` holds its place in the grid otherwise), with `aria-expanded`. The open hint follows the same 120 rule, box title "Hint". It closes at the verdict and with the next question.
9. After going on: the question's `h1` gets focus with `preventScroll`, and the page scrolls to the top. Not on the first question.
10. `h1` shows the prompt through `RichText`. It has `data-long=""` when the prompt outside ``` fences is longer than 110 characters.
11. `topic.instructions`, when not empty, stands above the first question of the first round as `<p className={c.intro}>`. No replacement text.
12. `QuizWay`: `at` is the question, `lit` the indexes that have a mark. The lamps show finished questions, not right ones.

## Stubs
```ts
export function QuizScreen(p: {
  title: string; intro: string | null; exitHref: string;
  questions: QMQuestionDetail[]; round: Round; saving: boolean; error: string | null;
  onRound: (next: Round) => void;   // QuizClient also clears `error` here
  onFinish: () => void;
}): React.JSX.Element
```

## Exact values
```tsx
<div className={c.quiz} data-own-bar="">
  <QuizWay className={c.way} …>
    <div className={c.bar}>
      <Link href={exitHref} className={c.tool}><Cross />Exit</Link>
      <p><b>{title}</b><span>{count}</span></p>
      <button type="button" className={c.tool} aria-expanded>Hint</button>
    </div>
  </QuizWay>
  <main className={c.main}>
    <div key={question.id} className="animate-enter">
      {intro}<h1 ref tabIndex={-1} data-long>{prompt}</h1>
      <AnswerInput key={question.id} … />
      {why boxes: <div className={c.why}><b>{title}</b><p>{line}</p></div>}
    </div>
  </main>
  <div className={c.foot}><div>
    <div className={c.say} aria-live="polite">{<b data-tone="right" or "miss">}{text}</div>
    <button type="button" className={c.next} aria-disabled aria-busy={saving}><span>{label}</span><Arrow /></button>
  </div></div>
</div>
```
`exitHref` is `/subjects/{topic.subjectId}`. `data-own-bar` hides the site header, tab bar and footer (T-012), which also keeps Next clear of the tab bar on phones.

## Renders
| Route | Who | Pattern | Expect |
|---|---|---|---|
| /question-maker/QUIZ_ID | sofia | `data-own-bar` | 1 |
| /question-maker/QUIZ_ID | sofia | `<h1[\s>]` | 1 |
| /question-maker/QUIZ_ID | sofia | `<h1[\s>]` | before `aria-disabled="true"` |
| /question-maker/QUIZ_ID | sofia | `Question 1 of ` | 1 |

## Forbidden
- A Previous button, a timer, a score during the quiz, sounds
- Calling `submitQuizAction` anywhere but in `onFinish`

## Done when
```bash
npm run typecheck && npm run lint
grep -c "submitQuizAction(" "app/question-maker/[topicId]/quiz-client.tsx"   # prints 1
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```
- [ ] `npx next start -p 3959` with DATABASE_URL and DATABASE_URL_UNPOOLED on localhost:5544 and `AUTH_SECRET=dev`; `QUIZ_ID=<id> node docs/spec/checks/renders.mjs T-019 3959` with the same variables prints "T-019 renders ok". `<id>` is the quiz id in the home button's link for `sofia` (`/question-maker/<id>`). Stop the server by its pid.

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
