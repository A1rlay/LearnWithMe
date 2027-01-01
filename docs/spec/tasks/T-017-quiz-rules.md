# T-017 — Quiz rules: one round, answer by answer
**Depends on:** T-011  **Layer:** logic  **Size:** M  **Owner:** frontend-senior  **lane: logic**

## Goal
`lib/quiz-round.ts` decides, without any screen, when an answer may be checked, what its verdict is, when the learner may go on, and what the results say.

## Read first
- lib/qm-scoring.ts, lib/qm-retry.ts, lib/qm-reveal.ts §revealAnswer
- lib/qm-schemas.ts §readData
- server/data/question-maker.ts (the types at the top)

## Files
| Path | Action | Must export |
|------|--------|-------------|
| lib/quiz-round.ts | CREATE | everything in Stubs |
| docs/spec/checks/T-017.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. Pure functions that return new objects and never change their input. Types from `server/data/question-maker` only through `import type`.
2. `isTap`: true for MULTIPLE_OPTION, TRUE_FALSE and FLASHCARD. These are checked by the tap itself. All others need the Check button.
3. `canShow`: for FILL_BLANK, TRUE_FALSE, SENTENCE_ORDER, WORD_SCRAMBLE and FLASHCARD true when `readData(type, data)` is not null; true for the four older types.
4. `isReady(question, value)`: MULTIPLE_OPTION a number; TRUE_FALSE and FLASHCARD a boolean; OPEN_ANSWER, FILL_BLANK and WORD_SCRAMBLE a string that is not empty after `trim`; MATCHER an array as long as `pairs` with no null; CLASSIFIER the same for `items`; SENTENCE_ORDER an array as long as `words`.
5. `verdict`: FLASHCARD is `self`. Otherwise `scoreQMAnswer`: true is `right`, false is `miss`, null is `sent`.
6. `setAnswer(round, question, value)`: if the current question already has a mark, return the round unchanged (an answer is final). Else store the value; for a tap type that is ready, set the mark too.
7. `checkAnswer(round, question)`: sets the mark of the current question when it has none and is ready; else unchanged.
8. `forward(round)`: next question only when the current one has a mark and it is not the last; else unchanged. There is no way back.
9. `isOver`: every question has a mark.
10. `feedback(question, mark)`: `reason` is the trimmed `explanation` of MULTIPLE_OPTION or TRUE_FALSE data, null when missing or empty, and null for `sent` and `self`. `answer` is the list of lines of `revealAnswer`, only for `miss` on FILL_BLANK, WORD_SCRAMBLE, SENTENCE_ORDER, MATCHER and CLASSIFIER; otherwise null (the rows show it), and null when there are no lines.
11. `yourAnswer(question, value)`: what the learner gave, as lines. Null, undefined or unreadable data: `[]`. MULTIPLE_OPTION the option text; TRUE_FALSE `True`/`False`; FLASHCARD `I knew it`/`Not yet`; text types the text; SENTENCE_ORDER one line, the words joined by spaces; MATCHER `left → right` for each pair, `…` for a missing one; CLASSIFIER `text → category` for each item, `…` for a missing one.
12. `summary`: `right` and `graded` count only marks right and miss. `waiting` counts `sent`. `wrong` is the list of questions to retry, from `wrongIds`, in quiz order; so a flashcard answered "Not yet" is in it, although it is not graded.

## Stubs
```ts
import type { QMQuestionDetail } from "@/server/data/question-maker";

export type Mark = "right" | "miss" | "sent" | "self";
export type Round = { practice: boolean; at: number; answers: unknown[]; marks: (Mark | null)[] };
export type Summary = { right: number; graded: number; waiting: number; wrong: QMQuestionDetail[] };

export function startRound(total: number, practice: boolean): Round   // at 0, answers and marks all null
export function isTap(question: QMQuestionDetail): boolean
export function canShow(question: QMQuestionDetail): boolean
export function isReady(question: QMQuestionDetail, value: unknown): boolean
export function verdict(question: QMQuestionDetail, value: unknown): Mark
export function setAnswer(round: Round, question: QMQuestionDetail, value: unknown): Round
export function checkAnswer(round: Round, question: QMQuestionDetail): Round
export function forward(round: Round): Round
export function isOver(round: Round): boolean
export function feedback(question: QMQuestionDetail, mark: Mark): { reason: string | null; answer: string[] | null }
export function yourAnswer(question: QMQuestionDetail, value: unknown): string[]
export function summary(questions: QMQuestionDetail[], round: Round): Summary
```

## Check script
One question of each of the nine types, then assert:
| Case | Expected |
|---|---|
| tap the right option, then another | mark `right`; the second tap changes nothing |
| `forward` before a mark | `at` stays 0; after the mark it is 1; on the last question it stays |
| MATCHER with one null | not ready; `checkAnswer` leaves mark null; full and wrong gives `miss` and answer lines like `cat → chat` |
| CLASSIFIER `[0, 1]` right; SENTENCE_ORDER in order | `right`, `answer` null |
| FILL_BLANK `"  "` / `" Infinite. "` for "infinite" | not ready / `right` |
| OPEN_ANSWER | `sent`, no reason, no answer; `graded` does not count it, `waiting` is 1 |
| FLASHCARD false | `self`, not graded, but in `wrong` |
| MULTIPLE_OPTION with an explanation | `reason` for `right` and for `miss`; empty explanation gives null |
| TRUE_FALSE with broken data `{}` | `canShow` false |
| input round after `setAnswer` | the old object is unchanged (`deepStrictEqual` with a copy) |

## Done when
```bash
npm run typecheck && npm run lint
# this package is CommonJS: wrap the script in `async function main()`
npx tsx docs/spec/checks/T-017.ts    # prints "T-017 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only lib/quiz-round.ts
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
