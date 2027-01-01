# T-022 — Quiz: four small faults seen on the real page
**Depends on:** T-019, T-020  **Layer:** frontend  **Size:** S  **Owner:** frontend-senior  **lane: screen**

## Goal
The hint always opens, typed and word-order answers show their verdict without a loose icon, and the space under the question stays the same after Check.

## Read first
- components/quiz/quiz-screen.tsx, the Hint button and `pick`
- components/quiz/typed-answer.tsx §Single
- components/quiz/word-order.tsx, from `return (` to the end

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/quiz/quiz-screen.tsx | EDIT | `QuizScreen` |
| components/quiz/typed-answer.tsx | EDIT | same as before |
| components/quiz/word-order.tsx | EDIT | `WordOrder` |
| docs/spec/reference/scene/quiz.module.css | EDIT | same as before |
| components/quiz/quiz.module.css | EDIT (same bytes) | same as before |

Touch nothing else.

## Spec
1. `quiz-screen.tsx`: pressing Hint also calls `setPick(false)`. Today the message "Pick an answer first." stays and hides the hint.
2. `typed-answer.tsx`: in `Single` remove the visible `<Tick />` and `<Cross />`. The `sr-only` words "Right" and "Wrong" stay. Remove the import that becomes unused. The verdict words in the foot already say it in text.
3. `word-order.tsx`: remove the visible `<Tick />` and `<Cross />` from the tray in the same way. The `sr-only` words stay.
4. `word-order.tsx`: show "Clear" only while `marked` is false. Its `aria-disabled` is then not needed: remove it.
5. `quiz.module.css`: add the line from Exact values right after the `.bins` rule that starts `display: grid; gap: 12px`. Edit the file under `docs/spec/reference/scene/` first, then `cp` it over the one in `components/quiz/`.

## Exact values
```css
.main h1 + :is(.pairs, .bins, .tray) { margin-top: 22px; }
```

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/quiz.module.css components/quiz/quiz.module.css   # prints nothing
grep -n "Tick\|Cross" components/quiz/typed-answer.tsx components/quiz/word-order.tsx   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
