# T-034 — The subject page as the way through it
**Depends on:** T-030  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
`/subjects/{id}` reads as the path: a strip with one lamp for each step, then every step with its activities on a line that is lit where the learner has been.

## Read first
- app/subjects/[subjectId]/page.tsx
- docs/spec/reference/scene/subject.module.css

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/subjects/[subjectId]/subject.module.css | CREATE (copy of docs/spec/reference/scene/subject.module.css) | as the source |
| app/subjects/[subjectId]/page.tsx | EDIT | default, `generateMetadata` |

Touch nothing else.

## Spec
1. Must survive: `generateMetadata`, `notFound`, the staff rule, every query, the two filters with their links (`href`), names and `aria-current`, the rule that "by {name}" shows only with more than one expert, both empty messages with "Show everything", the links to experts, `/buddies` and `/signup`.
2. Each item gets `kind`: "Video lesson", "Quiz" or "Spelling", by its group. Each `meta` becomes a list of its parts without the joined string; the page joins with ", ".
3. `levels` is rewritten without the `!`: the code is in Exact values.
4. `steps`: the `sections` list of today (sections in use, in order). Each has all its items, in the order videos, quizzes, spelling.
5. The strip. `stops` is a list of booleans: with steps, one for each step, true when all its items are done; without steps, one for each item of `groups`. `lit` is the indexes that are true. `at` is the first index that is false, or the last one when all are true. Signed out nothing is done, so `at` is 0. No stops: no strip, and no `data-under`. Filters never change the strip.
6. The list. `blocks` is built from the shown items, after the filters: first one block for each step with shown items; then one for each group (Video lessons, Quizzes, Sounds & spelling) with the shown items that have no step. Empty blocks are left out. Without sections this gives the three groups of today.
7. The line under a step's name, signed in: all items of the step done: a `Tick` and "All done"; else "{done} of {total} done", counted over all its items, not the shown ones. Signed out: "1 activity" or "{n} activities". Under a group's name stands its blurb.
8. A row: title; then `kind` (only in a step), the meta parts and "by {name}" joined with ", "; then "Trains {skills}" joined with ", " when there are skills. Done: the word "Done" and a tick in the dot, and `data-done=""`. Not done: `Arrow`, and an empty dot.
9. Your skills: signed out, the sentence of today and the link "Join with just a username"; `progress` and skills: `<SkillLights title={subject.name} skills={…} />` with the same mapping as the old chart; else the sentence "No answers yet. Finish any activity and your skills will appear here."
10. Order of the page: header, filters, blocks (or the empty message), your skills, taught by (only with experts), prefer company.
11. What goes: "Subject" above the name, all cards, chips, the sticky side column, the arrows typed as text.

## Exact values
`s` subject.module.css, `p` `@/components/ui/page.module.css`, `Arrow` and `Tick` from `@/components/ui/icons`, `QuizWay` from `@/components/scene/quiz-way`, `SkillLights` from `@/components/progress/skill-lights`.
```tsx
const levels = [...new Map(groups.flatMap((g) => g.items).flatMap((i) => { const l = i.level?.trim(); return l ? [[norm(l), l] as const] : []; })).values()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

<main>
  <QuizWay className={p.way} total={stops.length} at lit><span data-hero="" hidden /></QuizWay>
  <div className={p.page} data-under={stops.length > 0 ? "" : undefined}>
    <BackLink href="/subjects">All subjects</BackLink>
    <header className="mt-3"><h1 className={p.big}>{name}</h1><p className={p.lead}>{description}</p>
      <div className={s.skills}><p>Skills you&apos;ll train: </p><ul className={p.commas}>{<li>{skill}</li>}</ul></div></header>
    <div className={s.filters}>{<nav aria-label="Filter by section" className={s.filter}><span>Section</span>{links; the count in <small>}</nav>}{the same for level}</div>
    {blocks: <section className={p.part} aria-labelledby={id}>
      <div><h2 id={id}>{title}</h2><p className={p.note}>{<span className={s.done}><Tick />All done</span> or text}</p></div>
      <ul className={s.line}>{<li className={s.stop} data-done><span className={s.dot} aria-hidden="true">{done && <Tick />}</span>
        <Link href className={s.hit}><span><h3>{title}</h3><span className={p.small}>{meta}</span><span className={p.small}>Trains {skills}</span></span>{done ? <span className={s.done}>Done</span> : <Arrow />}</Link></li>}</ul></section>}
    <section className={p.part} aria-labelledby="my-skills-h"><h2 id="my-skills-h">Your skills in {name}</h2>{spec 9; text and link in one <div>}</section>
    <section className={p.part} aria-labelledby="experts-h"><div><h2 id="experts-h">Taught by</h2><p className={p.note}>{the sentence}</p></div>
      <ul className={p.rows}>{<li className={p.row}><Link href className={p.hit}><Avatar name username size={52} /><span className={p.text}><span className={p.name}>{name}</span><span className={p.small}>{headline}</span><span className={p.small}>{n} activities{", not taking learners right now"}</span></span><Arrow /></Link></li>}</ul></section>
    <section className={p.part} aria-labelledby="company-h"><h2 id="company-h">Prefer company?</h2><div><p>{the sentence}</p><Link href className={p.link} data-who="him">{the words, without the arrow}</Link></div></section>
  </div>
</main>
```
Block ids: `step-{sectionId}` and `{group key}-h`. `s.filters` only when one of the two navs shows; each nav keeps its condition. Empty messages: `<div className={`${p.empty} mt-14`}><p>…</p></div>`, "Show everything" and "Join with just a username" with `p.link`.

## Forbidden
- The words the done-when greps for, also in comments
- A class that is not in the copied css or in `app/globals.css`, a bracket Tailwind value, a change to the copied css
- A new or changed word that is not in this card; any change to what is read, posted or checked
- Step numbers: the numbers on the home belong to one expert's path, this list is the whole subject
- `as any`, or a `!` after an expression

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/subject.module.css "app/subjects/[subjectId]/subject.module.css"   # prints nothing
grep -nE "card|chip|eyebrow|SkillRadar|sticky|text-xs" "app/subjects/[subjectId]/page.tsx"   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
