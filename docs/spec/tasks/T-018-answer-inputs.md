# T-018 — Answer inputs for all nine question types
**Depends on:** T-012, T-017  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
`AnswerInput` shows the right input for any question, before and after the verdict, by touch, mouse and keyboard alike. No page uses it yet.

## Read first
- lib/quiz-round.ts (the exported types and signatures)
- lib/qm-text.ts §shuffledOrder, §scrambleWord; lib/qm-schemas.ts §readData
- docs/spec/reference/copy-home-quiz.md §Quiz
- components/qm/rich-text.tsx
- server/data/question-maker.ts §JSON data shapes per question type, and the `QMQuestionDetail` type

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/quiz/quiz.module.css | CREATE (copy of docs/spec/reference/scene/quiz.module.css) | as the source |
| components/quiz/marks.tsx | CREATE | `Tick`, `Cross`, `Arrow` |
| components/quiz/answer-input.tsx | CREATE | `AnswerInput`, `AnswerInputProps` |
| components/quiz/choice-rows.tsx | CREATE | `ChoiceRows` |
| components/quiz/typed-answer.tsx | CREATE | `FillBlank`, `Scramble`, `OpenAnswer` |
| components/quiz/word-order.tsx | CREATE | `WordOrder` |
| components/quiz/match-pairs.tsx | CREATE | `MatchPairs` |
| components/quiz/sort-groups.tsx | CREATE | `SortGroups` |
| components/quiz/flashcard.tsx | CREATE | `Flashcard` |

Touch nothing else.

## Spec
1. `AnswerInput` switches on `question.type`. For the five newer types it parses with `readData` and draws nothing when that is null; for the older four it reads `const data = question.data as QMQuestionData;` and then `data as MultipleOptionData` (or `MatcherData`, `ClassifierData`), types imported with `import type` from `@/server/data/question-maker`. These two single assertions are allowed. Right answers: `data.correctIndex` for multiple choice (the `right` of `ChoiceRows`), `isTrue` for true or false (row 0 is True, row 1 is False), `value[i] === i` for pair `i`, `value[i] === data.items[i].categoryIndex` for item `i`. Options, prompts and hints go through `RichText`; typed and sorted texts are plain.
2. The parent owns the value. An input keeps only what is not part of the answer: which item is being moved, whether the card is turned. `mark === null`: open. Otherwise locked: nothing calls `onChange`, buttons get `aria-disabled="true"` (never `disabled`, so focus stays), text fields get `readOnly`.
3. Everything that can be pressed is a `<button type="button">`. No drag and drop, no `Math.random`. Orders come from `shuffledOrder(texts, question.id)`.
4. `ChoiceRows({ rows, chosen, right, marked, label, onPick })`: `<ul className={c.answers} aria-label={label}>` of `.answer` rows, as in Exact values. `rows: React.ReactNode[]`, `right: number | null`. When marked: the right row gets `data-mark="right"` and the tick, a chosen wrong row `miss` and the cross, others `rest`; `right === null` (flashcards): the chosen row is `mine`, others `rest`. Words: the chosen row "Your answer", the right row when not chosen "Right answer".
5. MULTIPLE_OPTION: value is the index. TRUE_FALSE: two rows "True", "False", value is a boolean; `data.statement` stands above as `<p className={c.help}>` only when it differs from `question.prompt`.
6. FILL_BLANK: `data.sentence` split at the first run of three or more `_`; the input stands between the parts, `aria-label` "Your answer". WORD_SCRAMBLE: `scrambleWord(data.word)` in `.letters` (`aria-label`: its letters separated by spaces), then a labelled input. Both: `maxLength={200}`, `autoComplete="off"`, `autoCorrect="off"`, `autoCapitalize="off"`, `spellCheck={false}`, `enterKeyHint="done"`; Enter calls `onEnter`. Marked: `data-mark` right or miss on the input.
7. OPEN_ANSWER: labelled `<textarea rows={4} className={c.input}>` and "Your expert will read this." below it. Enter makes a new line. Empty text calls `onChange(null)`.
8. SENTENCE_ORDER: value is the list of word indexes placed so far, null when empty. Tray (`role="group"`, label "Your sentence") with placed words, bank with the rest. A bank word is added at the end, a placed word goes back. "Clear" from one word on (class `c.tool`). After a move focus goes to the same word in its new place. An `aria-live="polite"` `sr-only` line holds the sentence so far. Marked: `data-mark` on the tray, the bank is empty.
9. MATCHER: value is an array, `value[left] = right` or null. Left items in order, right items shuffled, in one grid that alternates left and right. Press a left item (`aria-pressed`), then a right one: they are tied, and both show the same number in `.tie`: the position of the left item + 1. A right item that was tied elsewhere moves. Pressing a tied left item unties and selects it. Pressing a right item with nothing selected does nothing. The button's name ends with an `sr-only` ", tied to {text}" when tied. Marked: each left item right or miss with its icon, right items `mine`.
10. CLASSIFIER: value is an array, `value[item] = category` or null. Press an item (`aria-pressed`), then the group's header button: the item moves there and the selection ends. "Put here" shows only while an item is selected; otherwise the header is `aria-disabled`. Pressing a placed item selects it, pressing it again puts it back in the bank. The bank is a `role="group"` "Items to sort" and is left out when empty. Marked: each item right or miss with its icon.
11. FLASHCARD: the front (`data.front`) stands above only when it differs from `question.prompt`, with `frontLabel` when set. "Show the back" is one `.answer` row without a ring. Then the back: `.why` with `<b tabIndex={-1}>{backLabel ?? "Back"}</b>`, which gets focus, and the rows "I knew it" (true) and "Not yet" (false).
12. Right and wrong always have an icon and, for screen readers, a word: rows through "Your answer"/"Right answer" and the icon's `sr-only` "Right" or "Wrong"; items through the same `sr-only` word.

## Stubs
```ts
export type AnswerInputProps = {
  question: QMQuestionDetail;
  value: unknown;
  mark: Mark | null;
  onChange: (value: unknown) => void;
  onEnter: () => void;
};
```
The parent gives `AnswerInput` a `key` of the question id, so inner state never crosses questions.

## Exact values
```tsx
<li><button type="button" className={c.answer} data-mark={…} aria-disabled={marked || undefined}>
  <span className={c.ring}>{icon}</span><span>{row}</span>{tell && <span className={c.tell}>{tell}</span>}
</button></li>
// matching, sorting, ordering
<p className={c.help}>{help words}</p>
<div className={c.pairs}><button className={c.word}><span className={c.tie} data-on={…}>{n}</span>{text}{icon}</button>…</div>
<div className={c.bins}><div className={c.bin}><button className={c.put}>{category}<span>Put here</span></button><div className={c.held}>{items}</div></div>…</div>
<div className={c.tray}>…</div><div className={c.bank}>…</div>
// fill the blank
<div className={c.typed}><p>{before}<input className={`${c.input} ${c.blank}`} />{after}</p></div>
```
Icons, `aria-hidden`, round caps and joins: Tick 15 px, stroke 3, `M5 12.5l4.5 4.5L19 7.5`; Cross 15 px, stroke 3, `M6.5 6.5l11 11M17.5 6.5l-11 11`; Arrow 24 px, stroke 2.2, `M5 12h14M13 6l6 6-6 6`. `data-mark` and `data-on` are left out (`undefined`) when there is none. The help line is hidden once marked.

## Forbidden
- Any class that is not in quiz.module.css or `sr-only`; any change to the copied css
- Grading inside an input: it only reads `mark` and, for single parts, compares with the data

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/quiz.module.css components/quiz/quiz.module.css   # prints nothing
grep -rn "Math.random\|draggable\|<div[^>]*onClick" components/quiz              # prints nothing
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
