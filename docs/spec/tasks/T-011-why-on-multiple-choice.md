# T-011 — Optional "why" on multiple-choice questions
**Depends on:** T-002  **Layer:** actions  **Size:** S  **Owner:** backend-senior  **lane: logic**

## Goal
An expert can write, change and remove a short reason on a multiple-choice question in Studio. Learner screens do not change in this card.

## Read first
- lib/qm-authoring.ts (whole file)
- app/admin/(protected)/question-maker/actions.ts §Helpers
- components/admin/qm-question-form.tsx §Multiple Option, §Open Answer

## Files
| Path | Action | Must export |
|------|--------|-------------|
| server/data/question-maker.ts | EDIT | `MultipleOptionData` |
| lib/qm-schemas.ts | EDIT | `EXPLANATION_MSG` |
| lib/qm-authoring.ts | EDIT | `readExplanation` |
| app/admin/(protected)/question-maker/actions.ts | EDIT | same exports as before |
| components/admin/qm-question-form.tsx | EDIT | `QMQuestionForm` |
| docs/spec/checks/T-011.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. `MultipleOptionData` gains `explanation?: string`. Change no other type.
2. In `lib/qm-schemas.ts` only add `export` to the existing `EXPLANATION_MSG`.
3. `readExplanation(formData)` in `lib/qm-authoring.ts` reads the field `mo_explanation`, replaces `\r\n` with `\n`, then trims. Missing or empty gives `{ ok: true }` with no `explanation` key. Over 500 characters gives `{ ok: false, error: EXPLANATION_MSG }`. Otherwise `{ ok: true, explanation }`.
4. In `readTypedData`, for `MULTIPLE_OPTION` only: call `readExplanation` first and return its error unchanged if it fails. On success return the object from `parseQuestionData`, plus the `explanation` key only when there is one. `parseQuestionData` itself does not change.
5. Saving an edit with the field emptied removes the reason: the stored object has no `explanation` key.
6. Form: inside the `MultipleOptionFields` fieldset, after the options list, add the block from Exact values. Do not set `maxLength`: the server message handles long text.

## Stubs
```ts
export function readExplanation(formData: FormData):
  { ok: true; explanation?: string } | { ok: false; error: string } { throw new Error("NOT_IMPLEMENTED: T-011"); }
```

## Exact values
```tsx
<div className="flex flex-col gap-1.5">
  <label htmlFor="mo_explanation" className={labelClass}>Why is this right? (optional)</label>
  <textarea id="mo_explanation" name="mo_explanation" defaultValue={defaults?.explanation ?? ""} rows={2} className={inputClass} />
  <p className="text-xs text-subtle">Learners see this after they answer.</p>
</div>
```

## Check script
Assert `readExplanation` for: field missing; only spaces; `"  a\r\nb  "` gives `"a\nb"`; exactly 500 characters passes; 501 fails with `EXPLANATION_MSG`. For the first two also assert `"explanation" in result` is false.

## Done when
```bash
npm run typecheck && npm run lint
# this package is CommonJS: wrap the script in `async function main()`
npx tsx docs/spec/checks/T-011.ts    # prints "T-011 ok", exits 0
npx tsx docs/spec/checks/T-002.ts    # still prints "T-002 ok"
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```
- [ ] `npx next dev -p 3953` with DATABASE_URL and DATABASE_URL_UNPOOLED on localhost:5544 and `AUTH_SECRET=dev`, as `expert` (password `expert12345`); wait for the page to be idle before typing. Add a multiple-choice question with a reason, open its edit page and see the reason, empty it, save, open it again and see it empty. Delete that question and stop the server by its pid.

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
