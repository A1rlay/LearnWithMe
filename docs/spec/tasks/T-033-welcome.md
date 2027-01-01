# T-033 — Welcome: three lamps, three questions
**Depends on:** T-030  **Layer:** frontend  **Size:** S  **Owner:** frontend-senior  **lane: screen**

## Goal
After joining, the learner walks past one lamp for each of the three questions, and picks subjects the way they pick an answer in the quiz.

## Read first
- app/welcome/welcome-flow.tsx
- components/scene/quiz-way.tsx (the props)

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/welcome/welcome.module.css | CREATE (copy of docs/spec/reference/scene/welcome.module.css) | as the source |
| app/welcome/page.tsx | EDIT | default, `metadata` |
| app/welcome/welcome-flow.tsx | EDIT | `WelcomeFlow` |

Touch nothing else.

## Spec
1. `page.tsx`: the session, the redirect and the query stay. `<main>` loses its classes and holds only `<WelcomeFlow name={name} subjects={subjects} />`.
2. `WelcomeFlow` returns a fragment: `QuizWay` with `total={3} at={step} lit={lit}`, the `<ol>`, the `<form>`. `lit` is the list of steps before the current one, from `useMemo` on `step`, so the picture is not painted again for nothing.
3. Must survive: `finishWelcomeAction`, `skipWelcomeAction` with `formNoValidate`, `TimezoneInput`, the field names `subjectIds`, `interests`, `weeklyGoal`, `lookingForBuddies` with their defaults, hidden steps staying in the DOM, `aria-label="Progress"` and `aria-current="step"`, the `Finish` button with its pending state, every button label and its rule.
4. The three progress bars go; the lamps and the words under them do that work.
5. A subject: the `<label className={w.pick}>` from Exact values. The checkbox stays `sr-only` and controlled. The css shows the chosen state from `:checked`, so no class depends on `on`.
6. "Show me to study buddies" is one more `w.pick` inside `<div className={w.picks}>`, with its checkbox `sr-only` and `defaultChecked`.
7. No subjects: `<p className={w.none}>` with the sentence that is there now.
8. Changed words. Step 1 lead: "Welcome, {name}. Pick one or more. You can change this any time." The small line "Welcome, {name}" above the questions goes. The count line has a comma, not a dot: "{n} activities, {m} learners", with the "one" forms of today.

## Exact values
`w` welcome.module.css, `p` `@/components/ui/page.module.css`.
```tsx
<QuizWay className={p.way} total={3} at={step} lit={lit}><span data-hero="" hidden /></QuizWay>
<ol className={w.steps} aria-label="Progress">{<li aria-current>{s}</li>}</ol>
<form action={finishWelcomeAction} className={w.flow}>
  <TimezoneInput />
  <section hidden aria-labelledby="w1" className="animate-enter">
    <h1 id="w1">What do you want to learn?</h1><p className={w.lead}>…</p>
    <div className={w.picks}>{<label className={w.pick}>
      <input type="checkbox" … className="sr-only" /><Box />
      <span className={w.name}>{s.name}</span><span className={w.about}>{s.description}</span><span className={w.about}>{counts}</span>
    </label>}</div>
  </section>
  <section hidden aria-labelledby="w2" className="animate-enter">
    <h1 id="w2">…</h1><p className={w.lead}>…</p>
    <div className={w.stack}><TagInput … />
      <fieldset><legend className={w.legend}>…</legend><div className={w.goals}>{the toggle-chip labels as they are}</div><p className={w.help}>…</p></fieldset></div>
  </section>
  <section hidden aria-labelledby="w3" className="animate-enter"><h1 id="w3">…</h1><p className={w.lead}>…</p><div className={w.picks}>{spec 6}</div></section>
  <div className={w.foot}><button … className={p.quiet}>Skip for now</button><div>{Back, Next or Finish, classes btn as today}</div></div>
</form>
```
`Box` is a small function in the same file: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5.5 12.5l4 4L18.5 8" /></svg>`.
A description that is null renders no `<span>`.

## Forbidden
- The words the done-when greps for, also in comments
- A class that is not in the copied css or in `app/globals.css`, a bracket Tailwind value, a change to the copied css
- A new or changed word that is not in this card; any change to what is read, posted or checked

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/welcome.module.css app/welcome/welcome.module.css   # prints nothing
grep -nE "card|eyebrow|font-mono|rounded-full|100vh" app/welcome/page.tsx app/welcome/welcome-flow.tsx   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
