# T-031 — The home for visitors, and the list of subjects
**Depends on:** T-030  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
A visitor who is not signed in meets the night walk with the promise on it, then the subjects as a list of places to go. `/subjects` shows the same list.

## Read first
- components/scene/night-walk.tsx and components/scene/model.ts (`SceneModel`, the props)
- components/home/home-top.tsx (how `lit` and `focus` drive the picture)

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/home/visitor.module.css | CREATE (copy of docs/spec/reference/scene/visitor.module.css) | as the source |
| components/subjects/subject-list.module.css | CREATE (copy of docs/spec/reference/scene/subject-list.module.css) | as the source |
| components/home/visitor-top.tsx | CREATE | `VisitorTop` |
| components/subjects/subjects-grid.tsx | EDIT | `SubjectsGrid` |
| app/page.tsx | EDIT | default |
| app/subjects/page.tsx | EDIT | default |

Touch nothing else.

## Spec
1. `app/page.tsx`: the session, onboarding, `LearnerHome` and `getVisibleSubjects` lines stay as they are. Only the returned page for a visitor changes: `<main>` with no classes, `<VisitorTop />`, then the sections from Exact values. Remove imports that became unused.
2. `VisitorTop` is a client component without props. `VISITOR` is a constant outside it, typed `SceneModel`. State: `lit: boolean` and `focus: { kind: "day" | "step"; i: number } | null`. `NightWalk` gets `day` and `step` from `focus`; `onDay` and `onStep` set it, and the same one again clears it.
3. `lit` is true while the link "Join free with just a username" is hovered or focused (`onPointerEnter`, `onPointerLeave`, `onFocus`, `onBlur`).
4. The picture is an example and says so to nobody: it is `aria-hidden`. Every fact is in the text.
5. `SubjectsGrid` keeps its props, its name and its rule for counting activities. The cards become the list. The whole row is one link to `/subjects/{id}`. The description `<p>` only when there is one, the skills `<ul>` only when there are skills.
6. Empty state of `SubjectsGrid`: `<div className={p.empty}>` with the two sentences that are there now, as two `<p>`.
7. `/subjects`: `metadata` and the words stay; classes as in Exact values.
8. What goes: the chip above the heading, the coloured "with", the two small labels above headings, the numbers 01 to 03, "Start learning". What stays: `id="subjects"`, the links `#subjects` and `/signup`, `aria-labelledby`, the label "Skills you'll train".

## Exact values
`v` visitor.module.css, `l` subject-list.module.css, `p` `@/components/ui/page.module.css`, `Arrow` from `@/components/ui/icons`.
```tsx
const VISITOR: SceneModel = {
  steps: ["Start", "Choices", "Repeat", "Lists", "Bugs", "Web"].map((name, i) => ({ number: i + 1, name, done: i < 2 ? 2 : i === 2 ? 1 : 0, total: 2 })),
  here: 2, finished: false, walker: { name: "Your buddy", at: 0, finished: false },
  me: { goal: 3, lit: 2, days: [] }, buddy: { goal: 3, lit: 2, days: [] }, today: 4,
};
// VisitorTop
<section className={`night ${v.top}`} aria-labelledby="top-h">
  <div className={v.scene}><NightWalk … /></div>
  <div className={v.copy}>
    <h1 id="top-h">Learn with people who love teaching what they know.</h1>
    <div className={v.do}>
      <Link href="/signup" className={v.go} …><span>Join free with just a username</span><Arrow /></Link>
      <div><a href="#subjects" className={p.link}>Browse subjects</a></div>
    </div>
  </div>
  <p className={v.say}>Each subject is a path of short videos, quizzes and speaking drills, made by an expert. You walk it with a study buddy.</p>
</section>
// app/page.tsx, after <VisitorTop />
<section id="subjects" aria-labelledby="subjects-h" className={v.subjects}>
  <div><h2 id="subjects-h">Pick something to learn</h2><p className={v.note}>{the count line that is there now; only when subjects.length > 0}</p></div>
  <SubjectsGrid subjects={subjects} headingLevel="h3" />
</section>
<section aria-labelledby="how-h" className={v.how}>
  <div><h2 id="how-h">How it works</h2></div>
  <ol>{<li><h3>{title}</h3><p>{body}</p></li>}</ol>
</section>
// SubjectsGrid
<ul className={l.list}>{<li><Link href className={l.item}>
  <Heading>{name}</Heading>
  <div className={l.about}><p>{description}</p><ul aria-label="Skills you'll train">{<li>{skill}</li>}</ul></div>
  <span className={l.many}>{n} activities</span><Arrow />
</Link></li>}</ul>
// app/subjects/page.tsx
<main className={p.page}><h1 className={p.big}>Subjects</h1><p className={p.lead}>{the lead}</p><div className="mt-10"><SubjectsGrid … /></div></main>
```
The three steps keep their titles and texts, except the last text: "Learn alongside people studying the same things, and watch your skills grow."

## Renders
| Route | Who | Pattern | Expect |
|---|---|---|---|
| / | out | `data-hero` | 1 |
| / | out | `<h1[\s>]` | 1 |
| / | out | `id="subjects"` | 1 |
| / | out | `href="/signup"` | >=2 |
| / | out | `href="/subjects/` | >=1 |
| / | sofia | `aria-label="This week"` | 1 |
| /subjects | out | `<h1[\s>]` | 1 |

The main session checks these on a running server. You do not start one.

## Forbidden
- The words the done-when greps for, also in comments
- A class that is not in the copied css or in `app/globals.css`, a bracket Tailwind value, a change to the copied css
- A new or changed word that is not in this card; any change to what is read, posted or checked

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/visitor.module.css components/home/visitor.module.css   # prints nothing
cmp docs/spec/reference/scene/subject-list.module.css components/subjects/subject-list.module.css   # prints nothing
grep -nE "chip|card|eyebrow|italic|max-w-6xl" app/page.tsx app/subjects/page.tsx components/subjects/subjects-grid.tsx   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
