# T-025 — Team game: Show answer
**Depends on:** T-005, T-024  **Layer:** frontend  **Size:** S  **Owner:** frontend-senior  **lane: screen**

## Goal
On every question of the team game the host can show and hide the right answer, before and after giving points.

## Read first
- app/question-maker/[topicId]/play/game-client.tsx, top of the file and from `// Question screen` to the end
- lib/qm-reveal.ts §Reveal, §revealAnswer; lib/qm-text.ts §shuffledOrder, §scrambleWord; lib/qm-schemas.ts §readData

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/question-maker/[topicId]/play/game-answer.tsx | CREATE | `GameAnswer` |
| app/question-maker/[topicId]/play/game-client.tsx | EDIT | `GameClient` |

Touch nothing else.

## Spec
1. `GameAnswer` holds `open` (`useState(false)`) and shows a button, then, when open, the answer panel. Closed: the panel is not in the page.
2. The button is always the same element. Text "Show answer" when closed, "Hide answer" when open. It has `aria-expanded={open}`, and `aria-controls="game-answer"` only while open. The panel has `id="game-answer"`.
3. Panel content from `revealAnswer(question)`: the `label`, then one `<p>` per line, each through `<RichText text={line} />`, in the order given.
4. `lines` empty: one `<p>` "No answer was saved for this question." under the label. No note.
5. `note`, when not null and `lines` is not empty: for `FILL_BLANK` the text is `Missing: ${note}`; for other types the note itself, through `RichText`.
6. `game-client.tsx`: put `<GameAnswer key={activeCell} question={currentQuestion} />` between the question block and the points block, outside the `awardingTeam` condition. So it shows before and after points, and it is closed again on every new cell.
7. Delete the local `scramble` function with its comment. Use `scrambleWord` from `@/lib/qm-text` in its place.
8. Sentence order has no words on screen today. After the `"front" in data` block add: `const order = readData("SENTENCE_ORDER", currentQuestion.data)`, only when `currentQuestion.type === "SENTENCE_ORDER"`; if it is not null and `"words" in order`, a list of `order.words[i]` for each `i` of `shuffledOrder(order.words, currentQuestion.id)`. When it is null, show nothing. The `key` is the index `i`.
9. Matching and sorting questions show only their prompt today. After the sentence-order block add two blocks, each narrowed on `currentQuestion.data` itself (not on the local `data`), so no cast is needed:
   - `"pairs" in currentQuestion.data`: two lists next to each other in one grid. Left: every `pair.left` in saved order. Right: every `pair.right`, in the order of `shuffledOrder(rights, currentQuestion.id)` with `rights` the array of right sides. The `key` is the index.
   - `"categories" in currentQuestion.data`: first the categories as one line, joined with `" · "`; then a list of every `item.text` in saved order. The `key` is the index.
10. The line above the question shows `QM_TYPE_LABEL[currentQuestion.type]` from `@/lib/qm-labels` instead of the enum text.
11. The question screen starts at the top instead of the middle, so that opening the answer does not move the button. Only the `<main>` of the question screen changes; setup and board stay.

## Stubs
```ts
// game-answer.tsx ("use client"); `import type { QMQuestionDetail } from "@/server/data/question-maker"`
export function GameAnswer(p: { question: QMQuestionDetail }): React.JSX.Element
```

## Exact values
| Element | Classes |
|---|---|
| Question screen `<main>` | `flex min-h-screen flex-col items-center justify-start gap-8 px-6 pb-12 pt-12 sm:pt-24` |
| `GameAnswer` wrapper | `flex w-full max-w-2xl flex-col items-center gap-4` |
| Button | `btn btn-ghost` |
| Panel | `card animate-enter flex w-full flex-col gap-2 p-6 text-left` |
| Label | `text-base text-muted` |
| Line | `whitespace-pre-wrap break-words text-2xl font-semibold text-success` |
| No-answer text | `text-lg text-fg` |
| Note | `whitespace-pre-wrap break-words text-lg text-fg` |
| Scrambled word (replaces its class list) | `mt-4 break-all text-3xl font-semibold tracking-widest text-fg` |
| Flashcard front (replaces its class list) | `mt-4 whitespace-pre-wrap break-words text-2xl font-semibold text-fg` |
| Word list, `<ul>` | `mt-6 flex flex-wrap justify-center gap-2` |
| Pairs: grid, each `<ul>`, each `<li>` | `mt-6 grid grid-cols-2 gap-3 text-left`, `flex flex-col gap-3`, `break-words rounded-xl bg-surface-2 px-4 py-3 text-xl text-fg` |
| Categories line; item list and item | `mt-4 break-words text-2xl font-semibold text-fg`; the same classes as the word list and word |
| Word, `<li>` | `rounded-xl bg-surface-2 px-4 py-2 text-xl text-fg` |

The entrance is `.animate-enter` (8px up and a fade); the reduced-motion rule in `app/globals.css` already covers it. Closing has no motion.

## Forbidden
- Any change to points, teams, the board or the setup screen
- Marking an answer as right for a team by itself: the host gives the points

## Done when
```bash
npm run typecheck && npm run lint
grep -n "function scramble\|justify-center gap-8\|replace(/_/g" "app/question-maker/[topicId]/play/game-client.tsx"   # prints nothing
grep -c "<GameAnswer key={activeCell}" "app/question-maker/[topicId]/play/game-client.tsx"   # prints 1
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
