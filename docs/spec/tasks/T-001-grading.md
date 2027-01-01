# T-001 — Grade the five new question types
**Depends on:** none  **Layer:** shared rules  **Size:** M  **Owner:** backend-senior  **lane: logic**

## Goal
The server grades FILL_BLANK, TRUE_FALSE, SENTENCE_ORDER, WORD_SCRAMBLE and FLASHCARD, and the review display agrees with it.

## Read first
- docs/spec/reference/learning-gaps.md §1, §1.1, §1.2 (limits)
- lib/qm-scoring.ts (whole file)

## Files
| Path | Action | Must export |
|------|--------|-------------|
| lib/qm-text.ts | CREATE | `normalizeTyped`, `isTypedCorrect`, `shuffledOrder`, `scrambleWord` |
| lib/qm-schemas.ts | CREATE | `NEW_TYPE_SCHEMAS`, `readData`, `isNewType` |
| lib/qm-scoring.ts | EDIT | `scoreQMAnswer` |
| components/qm/answer-display.tsx | EDIT | `AnswerDisplay` |
| docs/spec/checks/T-001.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. `qm-text.ts` is pure and client-safe. `normalizeTyped` and `isTypedCorrect` follow §1.1 exactly.
2. `shuffledOrder(items, seed)` returns a permutation of indexes, the same for the same input (no `Math.random`). If `items` read in that order equal `items`, rotate the permutation by one.
3. `scrambleWord(word)` = the characters of `Array.from(word)` in `shuffledOrder` order (seed = word).
4. `qm-schemas.ts` (zod 4, client-safe): `NEW_TYPE_SCHEMAS` keyed by the five type names, rules and messages from §1.2, output exactly the declared data types. `readData(type, data)` returns the parsed object or `null`.
5. In `scoreQMAnswer`, add the five cases per the §1 table. Read data with `readData`; `null` data returns `null`. Existing four cases unchanged.
6. In `AnswerDisplay`, change only the `sentence`, `word` and `words` branches: correctness from `isTypedCorrect` / `scoreQMAnswer`; in `words`, a chip is right when `words[wi] === words[pos]`, and a non-array or out-of-range answer renders no chips and no crash. Change no class names.

## Stubs
```ts
export function normalizeTyped(s: string): string { throw new Error("NOT_IMPLEMENTED: T-001"); }
export function isTypedCorrect(expected: string, got: unknown): boolean { throw new Error("NOT_IMPLEMENTED: T-001"); }
export function shuffledOrder(items: readonly string[], seed: string): number[] { throw new Error("NOT_IMPLEMENTED: T-001"); }
export function scrambleWord(word: string): string { throw new Error("NOT_IMPLEMENTED: T-001"); }
export type NewQMType = "FILL_BLANK" | "TRUE_FALSE" | "SENTENCE_ORDER" | "WORD_SCRAMBLE" | "FLASHCARD";
export function isNewType(type: string): type is NewQMType { throw new Error("NOT_IMPLEMENTED: T-001"); }
export function readData(type: NewQMType, data: unknown): QMQuestionData | null { throw new Error("NOT_IMPLEMENTED: T-001"); }
```

## Check script
`node:assert` only, relative imports. Assert every row of the §1.1 table; TRUE_FALSE with `"true"` is false; SENTENCE_ORDER with words `["the","cat","the","end"]`: `[2,1,0,3]` true, `[0,1,2]` false, `[0,0,2,3]` false; FLASHCARD `true` gives null; FILL_BLANK with data `{}` gives null; `scrambleWord("ab") !== "ab"`.

## Done when
```bash
npm run typecheck && npm run lint
# check script: this package is CommonJS, so wrap it in `async function main()`; end with prisma.$disconnect() if used
npx tsx docs/spec/checks/T-001.ts    # prints "T-001 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
