# T-028 — Video checkpoint: say why an answer was not checked
**Depends on:** T-004  **Layer:** frontend  **Size:** S  **Owner:** frontend-senior  **lane: screen**

## Goal
When a checkpoint answer is refused or lost, the question stays with the chosen option and a sentence says what to do.

## Read first
- components/video/video-player.tsx: `submitMutation`, `handleRelisten`, `handleSubmit`, and the block `quizPhase === "answering"`

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/video/video-player.tsx | EDIT | `VideoPlayer` |

Touch nothing else.

## Spec
1. Before the `return` of the component, work out `submitError: string | null` during render (no state, no effect):
   - null when `submitMutation.error` is null, or when `submitMutation.variables?.questionId !== activeQuestion?.id` (an error of an earlier question never shows on this one);
   - `submitMutation.error.message` when `submitMutation.error.data?.code === "TOO_MANY_REQUESTS"`;
   - otherwise "Could not check your answer. Try again."
2. In the `answering` block, between the options and the row with "Submit" and "Re-watch": when `submitError` is not null, `<p role="alert" className="mt-4 text-base text-danger">{submitError}</p>`.
3. The chosen option stays as it is: `onError` already goes back to `answering` and keeps `selectedOptionId`. Do not change `handleSubmit`. A new submit clears the error by itself.
4. The "Submit" button gets `autoFocus={submitError !== null}`. It leaves the page while "Checking…" shows, so without this the keyboard focus is lost after a failure.
5. `handleRelisten` calls `submitMutation.reset()` as its first line, so that an old message is gone when the question comes back.

## Forbidden
- Any change to checkpoint timing, phases, polling, the player effect or its dependency list
- Sending the answer again by itself

## Done when
```bash
npm run typecheck && npm run lint
grep -c "TOO_MANY_REQUESTS" components/video/video-player.tsx   # prints 1
grep -c "submitMutation.reset()" components/video/video-player.tsx   # prints 1
grep -c 'role="alert"' components/video/video-player.tsx   # prints 1
git diff --stat -- components/video/video-player.tsx   # about 15 added lines, 2 or fewer removed
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
