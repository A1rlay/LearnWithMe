# T-024 — Studio: write and edit the five newer question types
**Depends on:** T-002, T-018  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
An expert can add and edit all nine question types in Studio, and the questions list names every type.

## Read first
- components/admin/qm-question-form.tsx, lines 1 to 120 (the form, `MultipleOptionFields` shows the field style)
- lib/qm-schemas.ts §NewQMType, §readData; server/data/question-maker.ts lines 29 to 68 (the data types)
- app/admin/(protected)/question-maker/[topicId]/questions/page.tsx §typeLabel

## Files
| Path | Action | Must export |
|------|--------|-------------|
| lib/qm-labels.ts | CREATE | `QM_TYPE_LABEL`, `QM_TYPES`, `PROMPT_EXAMPLE` |
| components/admin/qm-new-type-fields.tsx | CREATE | `NewTypeFields` |
| components/admin/qm-question-form.tsx | EDIT | `QMQuestionForm` |
| app/admin/(protected)/question-maker/[topicId]/questions/page.tsx | EDIT | default |

Touch nothing else.

## Spec
1. `lib/qm-labels.ts` is the block in Exact values, copied.
2. Questions list page: delete `typeLabel`, show `QM_TYPE_LABEL[q.type]`.
3. Form, new question (no `defaults`): the type buttons come from `QM_TYPES`, in that order, text `QM_TYPE_LABEL[t]`. Their wrapper gets `role="group"` and `aria-labelledby="type-label"`; the "Question type" span gets `id="type-label"`. Each button has `aria-pressed={type === t}`. Pressing one also calls `setError(null)`.
4. Form, edit (`defaults` given): no buttons. In their place the type name and the sentence from Exact values. The hidden `type` input stays in both cases.
5. The prompt textarea gets `placeholder={PROMPT_EXAMPLE[type]}`. The four older types have no entry, so no placeholder.
6. After `ClassifierFields` add `{isNewType(type) && <NewTypeFields key={type} type={type} data={defaults?.data ?? null} />}`. `isNewType` comes from `@/lib/qm-schemas`. The fields of the four older types do not change.
7. Submit button: add `aria-busy={pending}`. While pending it shows `<Spinner />` from `@/components/ui/spinner` and then "Saving…"; otherwise `submitLabel`.
8. `NewTypeFields` switches on `type`. Stored values: `const saved = data === null ? null : readData(type, data);` and then narrow with `in` (`"sentence" in saved`, `"statement" in saved`, `"words" in saved`, `"word" in saved`, `"front" in saved`). When `saved` is null the fields start empty. All fields are uncontrolled (`defaultValue`, `defaultChecked`); no state in this file.
9. Fields per type: the table in Exact values. `id` equals the field name. `label` has `htmlFor`. A field with help text has `aria-describedby="<name>-help"` and the help `<p>` has that id.
10. Required fields carry `aria-required="true"` and the same accent star as "Prompt". They do not carry `required`, `minLength` or `maxLength`: the server sentence in the `role="alert"` line is the one place for these errors.
11. True or false: a `<fieldset>` with two radio labels `toggle-chip toggle-chip-lg`, each holding `<input type="radio" name="tf_isTrue" value="true" or "false" className="sr-only" />`. On a new question neither is chosen.

## Stubs
```ts
// components/admin/qm-new-type-fields.tsx ("use client"); every import from server/data is `import type`
export function NewTypeFields(p: { type: NewQMType; data: QMQuestionData | null }): React.JSX.Element
```

## Exact values
```ts
// lib/qm-labels.ts
import type { QMQuestionType } from "@/server/data/question-maker";

export const QM_TYPE_LABEL: Record<QMQuestionType, string> = {
  MULTIPLE_OPTION: "Multiple option",
  OPEN_ANSWER: "Open answer",
  MATCHER: "Matcher",
  CLASSIFIER: "Classifier",
  FILL_BLANK: "Fill the blank",
  TRUE_FALSE: "True or false",
  SENTENCE_ORDER: "Sentence order",
  WORD_SCRAMBLE: "Word scramble",
  FLASHCARD: "Flashcard",
};

export const QM_TYPES: readonly QMQuestionType[] = [
  "MULTIPLE_OPTION", "OPEN_ANSWER", "MATCHER", "CLASSIFIER", "FILL_BLANK",
  "TRUE_FALSE", "SENTENCE_ORDER", "WORD_SCRAMBLE", "FLASHCARD",
];

/** Example prompts for the newer types: what the learner is asked to do. */
export const PROMPT_EXAMPLE: Partial<Record<QMQuestionType, string>> = {
  FILL_BLANK: "e.g. Write the missing word.",
  TRUE_FALSE: "e.g. Is this true?",
  SENTENCE_ORDER: "e.g. Put the words in order.",
  WORD_SCRAMBLE: "e.g. Put the letters in order.",
  FLASHCARD: "e.g. What does this word mean?",
};
```
| Field (in this order) | Element | Label | Placeholder | Help |
|---|---|---|---|---|
| `fb_sentence`, required | textarea, 2 rows | Sentence with the blank | e.g. She ___ to school yesterday. | Type three underscores (___) where the blank goes. |
| `fb_answer`, required | input | Missing word or words | e.g. went | Capital letters do not matter. Accents do. |
| `tf_statement`, required | textarea, 2 rows | Statement | e.g. Water boils at 100 °C at sea level. | none |
| `tf_isTrue`, required | two radios, "True" then "False" | legend: This statement is | none | none |
| `tf_explanation` | textarea, 2 rows | Why? (optional) | none | Learners see this after they answer. |
| `so_sentence`, required; value `saved.words.join(" ")` | textarea, 2 rows | Sentence in the right order | e.g. I have never been to Japan. | Learners get these words mixed up. 3 to 30 words, split at the spaces. |
| `ws_word`, required | input, `autoCapitalize="none"` | Word | e.g. library | Learners get the letters mixed up. One word, 2 to 30 letters. |
| `fc_front`, required | textarea, 2 rows | Front | none | none |
| `fc_back`, required | textarea, 3 rows | Back | none | Learners rate themselves, so a flashcard never counts as right or wrong. |
| `fc_frontLabel` | input | Name of the front (optional) | Front | none |
| `fc_backLabel` | input | Name of the back (optional) | Back | none |

| Element | Classes |
|---|---|
| Type button grid | `grid grid-cols-2 gap-2 sm:grid-cols-3` |
| Type button, always | `press rounded-xl border px-3 py-3 text-sm font-semibold` |
| Type button, chosen / not chosen | `border-accent bg-accent text-on-accent` / `border-line-strong text-muted hover:border-fg hover:text-fg` |
| Edit: type name, then sentence | `text-base font-semibold text-fg`, then `text-sm text-muted` |
| Form | replace `p-8` with `p-5 sm:p-8` (room for the buttons on phones) |
| Wrapper of all fields of one type | `flex flex-col gap-5 rounded-2xl border border-line p-5` |
| One field: wrapper, label, control, help | `flex flex-col gap-1.5`, `text-sm font-medium text-fg`, `field`, `text-sm text-muted` |
| Fieldset, legend, row of radios | `flex flex-col`, `mb-2 text-sm font-medium text-fg`, `flex flex-wrap gap-2` |
| The two flashcard names | `grid gap-5 sm:grid-cols-2` around both |
| Star | `<span aria-hidden="true" className="text-accent-text">*</span>` |

Edit sentence: "To change the type, delete this question and add a new one."

## Forbidden
- Any change to `onSubmit`, the server actions or the validation rules
- Moving, renaming or restyling the fields of the four older types

## Done when
```bash
npm run typecheck && npm run lint
grep -c "typeLabel" "app/admin/(protected)/question-maker/[topicId]/questions/page.tsx"   # prints 0
grep -no "maxLength\|minLength\|useState\| as [A-Z]" components/admin/qm-new-type-fields.tsx   # prints nothing
for f in fb_sentence fb_answer tf_statement tf_isTrue tf_explanation so_sentence ws_word fc_front fc_back fc_frontLabel fc_backLabel; do grep -q "\"$f\"" components/admin/qm-new-type-fields.tsx || echo "missing $f"; done   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
