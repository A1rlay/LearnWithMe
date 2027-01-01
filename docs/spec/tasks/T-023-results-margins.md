# T-023 — Results page margins, plain right answer, one page edge
**Depends on:** T-020, T-021, T-022  **Layer:** frontend  **Size:** S  **Owner:** frontend-senior  **lane: screen**

## Goal
The results page stands in the same column as the quiz, its right answers read like the options the learner saw, and the home text lines up with the logo at every width.

## Read first
- components/quiz/quiz-results.tsx
- lib/quiz-round.ts §yourAnswer
- components/legal/legal-page.tsx §FooterLinks

## Files
| Path | Action | Must export |
|------|--------|-------------|
| docs/spec/reference/scene/quiz.module.css | EDIT | same as before |
| components/quiz/quiz.module.css | EDIT (same bytes) | same as before |
| docs/spec/reference/scene/home.module.css | EDIT | same as before |
| components/home/home.module.css | EDIT (same bytes) | same as before |
| components/quiz/quiz-results.tsx | EDIT | `QuizResults` |
| components/legal/legal-page.tsx | EDIT | same as before |
| components/ui/site-header.tsx | EDIT | `SiteHeader` |
| app/globals.css | EDIT | nothing |
| docs/spec/reference/design-system.md | EDIT | nothing |

Touch nothing else.

## Spec
1. `quiz.module.css`: the `.done` rule that starts `width: var(--col)` gets `--col: min(700px, 100vw - 40px);` as its first declaration. Cause: `--col` was only set on `.quiz`.
2. `home.module.css`: in every rule outside an `@media` block, a left and right value of `20px` in `padding`, `margin`, `margin-left` or `margin-right` becomes `var(--edge)` when that value is the distance to the page edge: the rules `.copy`, `.leo`, `.week`, `.ana` and `.skills`. `--edge` is 20px on phones, so phones do not change. Leave `.go`, and top and bottom values, alone. A rule in this list without such a value stays as it is.
3. Make each css edit in the file under `docs/spec/reference/scene/` first, then `cp` it over the one in `components/`.
4. `quiz-results.tsx`: for a MULTIPLE_OPTION question with mark `miss`, the "Answer" line is the option text without a letter: `yourAnswer(question, question.data.correctIndex)`, after checking `"correctIndex" in question.data`. All other types keep `revealAnswer(question).lines`.
5. `legal-page.tsx`: in `FooterLinks` the `<nav>` classes `mx-auto`, `max-w-6xl`, `px-4` and `sm:px-6` go, and `px-edge` comes in, so the footer starts under the logo.
6. The page edge gets a name. In `app/globals.css` and in the css block of `design-system.md` §Tokens add the line from Exact values right after the line `--breakpoint-wide: 77.5rem;`. It gives the utility `px-edge`.
7. `site-header.tsx`: replace the class that starts `px-[clamp(` with `px-edge`. Nothing else changes there.

## Exact values
```css
  --spacing-edge: clamp(1.25rem, 5vw, 4.5rem);
```

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/quiz.module.css components/quiz/quiz.module.css && cmp docs/spec/reference/scene/home.module.css components/home/home.module.css   # print nothing
grep -rn "px-\[clamp(" components/ui/site-header.tsx components/legal/legal-page.tsx   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
