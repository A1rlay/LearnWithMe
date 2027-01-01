# T-002 — Accept the new types at the authoring boundary
**Depends on:** T-001  **Layer:** actions  **Size:** M  **Owner:** backend-senior  **lane: logic**

## Goal
The Studio question actions store valid data for the five types and answer invalid input with a message, without losing the form.

## Read first
- docs/spec/reference/learning-gaps.md §1.2
- app/admin/(protected)/question-maker/actions.ts §Questions, §Helpers

## Files
| Path | Action | Must export |
|------|--------|-------------|
| lib/qm-authoring.ts | CREATE | `parseNewTypeForm` |
| app/admin/(protected)/question-maker/actions.ts | EDIT | `createQMQuestionAction`, `updateQMQuestionAction` |
| components/admin/qm-question-form.tsx | EDIT | `QMQuestionForm` |
| docs/spec/checks/T-002.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. `parseNewTypeForm(type, formData)` reads the §1.2 field names, builds the object (split `so_sentence` on `/\s+/`; `tf_isTrue` "true"/"false" to boolean; drop empty optionals), validates with `NEW_TYPE_SCHEMAS[type]`, returns `{ ok: true, data }` or `{ ok: false, error: <first issue message> }`.
2. Both actions return `Promise<{ error: string } | undefined>`. Order stays: authorise first, then read the form.
3. For a new type use `parseNewTypeForm`; on failure return `{ error }` and write nothing. For the four old types keep `parseQuestionData` unchanged.
4. Update: load the question with `adminGetQMQuestion`; if its stored type differs from the submitted type return `{ error: "To change the type, delete this question and add a new one." }`.
5. Success keeps today's `revalidatePath` and `redirect`. Do not wrap `redirect` in try/catch.
6. Form: `action` prop type becomes `(formData: FormData) => Promise<{ error: string } | undefined>`. Replace `<form action={action}>` with `onSubmit`: `preventDefault`, then in `startTransition` await `action(new FormData(form))` (read `event.currentTarget` before the transition) and set the error state. A plain form action would reset the typed fields.
7. Render the error above the submit button as `<p role="alert" className="text-sm text-danger">`. Disable the button while the transition is pending. Add no new type buttons or fields (screen work).

## Stubs
```ts
export function parseNewTypeForm(type: NewQMType, formData: FormData):
  { ok: true; data: QMQuestionData } | { ok: false; error: string } { throw new Error("NOT_IMPLEMENTED: T-002"); }
```

## Check script
Build a `FormData` per type; assert one valid result each (exact object) and these errors: sentence with two blanks, missing `tf_isTrue`, two-word sentence, word with a space, empty flashcard front.

## Done when
```bash
npm run typecheck && npm run lint
# check script: this package is CommonJS, so wrap it in `async function main()`; end with prisma.$disconnect() if used
npx tsx docs/spec/checks/T-002.ts    # prints "T-002 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```
- [ ] `npx next dev -p 3952` with the DATABASE_URL pair and `AUTH_SECRET=dev`, as `expert` (password `expert12345`): adding a multiple-choice question and editing it still redirects to the list.

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
