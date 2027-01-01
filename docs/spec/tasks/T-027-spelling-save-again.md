# T-027 — Spelling: say when a result was not saved, and save it again
**Depends on:** T-004  **Layer:** frontend  **Size:** S  **Owner:** frontend-senior  **lane: screen**

## Goal
When the result of a word-endings or speaking round is refused or lost, the results screen says so and one button sends the same answers again.

## Read first
- app/spell-right/[setId]/play/termination-client.tsx, `handleNext`, `handlePlayAgain` and the review screen
- app/spell-right/[setId]/play/pronunciation-client.tsx, the same three places
- app/spell-right/[setId]/play/actions.ts; lib/answer-limit.ts §SaveResult

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/spell-right/[setId]/play/save-run.tsx | CREATE | `useSaveRun`, `SaveNotice` |
| app/spell-right/[setId]/play/termination-client.tsx | EDIT | `TerminationClient` |
| app/spell-right/[setId]/play/pronunciation-client.tsx | EDIT | `PronunciationClient` |

Touch nothing else.

## Spec
1. `useSaveRun(setId)` holds the state in Stubs, starting at `{ kind: "quiet" }`, and a ref with the last rows sent.
2. `send(rows)`: keeps `rows` in the ref, state stays quiet, awaits `recordSpellRightRunAction(setId, rows)`. `ok: true`: stays quiet, because a first save that works needs no words. `ok: false`: `failed` with `result.message`. A thrown error: `failed` with "Could not save your result."
3. `again()`: works only in state `failed`; a second press while it runs does nothing (check a ref). State becomes `sending` with the same message, and it sends the rows from the ref. `ok: true`: `sent`. Otherwise `failed` as in line 2.
4. `reset()`: back to `quiet`, and the rows in the ref are dropped.
5. Each send gets a number from a ref counter, and `reset()` raises the counter too. An answer that comes back for an older number changes nothing. So a slow save of the last round cannot show its message in the next one.
6. `SaveNotice` draws nothing when quiet. `failed` and `sending`: the message and one button. `sent`: only "Sent.", no button.
7. The message is `<p role="alert" key={attempt}>` with `attempt` from the state, so the same message is read out again after a second failure. While `sending` it stays visible.
8. The button is one element in `failed` and `sending`: "Save again", or `<Spinner />` and "Saving…" with `aria-disabled="true"` and `aria-busy`. Never `disabled`.
9. `sent`: the text is `<p role="status" tabIndex={-1}>` and takes the focus once when it appears (effect with a ref), because the button that had the focus is gone.
10. Both clients: call `useSaveRun(setId)` at the top. In `handleNext`, replace `void recordSpellRightRunAction(setId, rows)` and its comment with `void save.send(rows)`; `rows` is built exactly as today. `handlePlayAgain` also calls `save.reset()`. Remove the import of the action there.
11. Both clients: on the results screen put `<SaveNotice save={save} />` between the score block and the word list, so that it is seen without scrolling.
12. Sending again after a lost connection can store the round twice. That is accepted; do not add a check.

## Stubs
```ts
// save-run.tsx ("use client")
export type RunRows = { wordId: string; answer: string }[];
export type SaveState =
  | { kind: "quiet" }
  | { kind: "failed" | "sending"; message: string; attempt: number }
  | { kind: "sent" };
export type SaveRun = { state: SaveState; send: (rows: RunRows) => Promise<void>; again: () => Promise<void>; reset: () => void };
export function useSaveRun(setId: string): SaveRun
export function SaveNotice(p: { save: SaveRun }): React.JSX.Element | null
```

## Exact values
| Element | Classes |
|---|---|
| Box, `failed` and `sending` | `card animate-enter flex flex-wrap items-center justify-between gap-4 p-5` |
| Message | `min-w-0 flex-1 basis-64 text-base text-danger` |
| Button | `btn btn-ghost min-w-36` |
| "Sent." | `text-base text-fg` |

`Spinner` comes from `@/components/ui/spinner`.

## Forbidden
- Any change to scoring, recording, audio, or the look of the rest of both screens
- Sending by itself after a failure: only the button sends again

## Done when
```bash
npm run typecheck && npm run lint
grep -rln "recordSpellRightRunAction" "app/spell-right/[setId]/play"   # prints only actions.ts and save-run.tsx
grep -c "<SaveNotice save={save} />" "app/spell-right/[setId]/play/termination-client.tsx"   # prints 1
grep -c "<SaveNotice save={save} />" "app/spell-right/[setId]/play/pronunciation-client.tsx"   # prints 1
grep -c "save.reset()" "app/spell-right/[setId]/play/termination-client.tsx"   # prints 1
grep -c "save.reset()" "app/spell-right/[setId]/play/pronunciation-client.tsx"   # prints 1
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
