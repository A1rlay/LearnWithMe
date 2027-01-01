# T-005 — Pure helpers for retry and show answer
**Depends on:** T-001  **Layer:** shared rules  **Size:** S  **Owner:** backend-senior  **lane: logic**

## Goal
`wrongIds` picks the questions to retry and `revealAnswer` describes the answer of any of the nine types.

## Read first
- docs/spec/reference/learning-gaps.md §2, §3
- server/data/question-maker.ts lines 1-95 (data types)

## Files
| Path | Action | Must export |
|------|--------|-------------|
| lib/qm-retry.ts | CREATE | `wrongIds` |
| lib/qm-reveal.ts | CREATE | `revealAnswer`, `Reveal` |
| docs/spec/checks/T-005.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. Both files are pure and client-safe: `import type` only from `server/`.
2. `wrongIds` follows §2 and keeps input order.
3. `revealAnswer` follows the §3 table. For new types read data with `readData`. For old types check arrays and indexes exist; anything unreadable gives `lines: []`, never a throw.
4. Strings are returned as authored (rich text stays as text; the screen renders it).

## Stubs
```ts
export function wrongIds(scored: readonly { question: { id: string; type: string }; studentAnswer: unknown; isCorrect: boolean | null }[]): string[] { throw new Error("NOT_IMPLEMENTED: T-005"); }
export type Reveal = { label: "Answer" | "Reference answer"; lines: string[]; note: string | null };
export function revealAnswer(question: { type: string; data: unknown }): Reveal { throw new Error("NOT_IMPLEMENTED: T-005"); }
```

## Check script
Assert `revealAnswer` once per type (nine), `{}` data for each gives `lines: []` without throwing, and `wrongIds` keeps false and flashcard-`false`, drops true, null and flashcard-`true`.

## Done when
```bash
npm run typecheck && npm run lint
# check script: this package is CommonJS, so wrap it in `async function main()`; end with prisma.$disconnect() if used
npx tsx docs/spec/checks/T-005.ts    # prints "T-005 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
