# T-037 — A person's page
**Depends on:** T-030  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
`/u/{username}` shows the person on the left and what they have done on the right, in numbers, rows and lamplight instead of boxes.

## Read first
- app/u/[username]/page.tsx
- components/profile/project-card.tsx

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/u/[username]/profile.module.css | CREATE (copy of docs/spec/reference/scene/profile.module.css) | as the source |
| app/u/[username]/page.tsx | EDIT | default, `generateMetadata` |
| components/profile/project-card.tsx | EDIT | `ProjectCard`, `Project` |

Touch nothing else.

## Spec
1. Must survive: `canViewProfile` and both `notFound`, every query, `streaks`, `badges` with their rules, the links `/me#profile`, `/me#settings`, `/messages/{id}`, `/subjects/{id}`, `/subjects`, each activity link, `requestBuddyAction` and its condition, Discord only for you and buddies, the role line, `MAX_PROJECTS`, each `aria-labelledby` and its id, the dates.
2. One `Avatar` of size 96: `mine={isMe} buddy={isBuddy}`. The second one and the `Icon` function go.
3. The message link without `!`: render it when `isBuddy && connection`.
4. Learning and Interests are lists read as a sentence (`p.commas`). Achievements show their hint as visible text, so `title` and the `sr-only` copy go.
5. `Stat` follows the markup below; its `accent` prop goes. The week is `WeekBands` with `who={isMe ? "me" : "him"}` instead of `GoalRing`.
6. "Practice calendar" becomes a visible heading. `PracticeHeatmap` is unchanged and has no card around it.
7. Skills: for each subject `SkillLights` with `level="h4"` and the mapping of today.
8. "Add a project" is always closed at first: a profile opens with the person, not with a form.
9. `ProjectCard`: reading view from Exact values; editing view: `<li className={`${p.row} py-5`}>` with the same `ProjectForm`. The state, the actions and the link with its `rel` stay. `STATUS` keeps only the labels; the icon and the dots go. `DONE` has `data-done=""` on its `<b>`.

## Exact values
`u` profile.module.css (in project-card: `@/app/u/[username]/profile.module.css`), `p` `@/components/ui/page.module.css`, `SkillLights` from `@/components/progress/skill-lights`, `WeekBands` from `@/components/progress/week-bands`.
```tsx
<main className={`${p.page} ${u.cols}`}>
  <aside>
    <div className={u.face}><Avatar … /><div><h1>{name}</h1><p>@{username}</p></div></div>
    <p className={u.bio}>{bio}</p>
    <div className={u.acts}>{me: two Links p.link} {buddy: <Link className="btn btn-primary">Message</Link>} {else: the form, <SubmitButton className="btn btn-primary">}</div>
    <ul className={u.facts}><li><b>{n}</b> buddies</li><li>Joined {joined}</li><li>{role}</li><li>Discord <b>{handle}</b></li></ul>
    <section className={u.side} …><h2>Learning</h2><ul className={p.commas}>{<li><Link>{name}</Link></li>}</ul></section>
    <section className={u.side} …><h2>Interests</h2><ul className={p.commas}>…</ul></section>
    <section className={u.side} …><h2>Achievements</h2><ul className={u.won}>{<li><span aria-hidden="true">★</span><span>{name}<small>{hint}</small></span></li>}</ul> or <p className={p.small}>…</p></section>
  </aside>
  <div>
    <dl className={u.stats}>{Stat: <div><dt>{label}</dt><dd>{value}</dd><dd data-more="">{children}</dd></div>}<div><dt>This week</dt><dd data-week=""><WeekBands … /></dd></div></dl>
    <section className={u.block} …><div className={u.bar}><h2>Learning projects</h2><span>{n} / {max}</span></div>
      <ul className={p.rows}>{ProjectCard}</ul> or <p className={p.small}>No projects yet.</p>
      <details className={u.add}><summary className={p.link}>…</summary><p>…</p><div><ProjectForm … /></div></details></section>
    <section className={u.block} …><h2>Practice calendar</h2><div><PracticeHeatmap … /></div></section>
    <section className={u.block} …><h2>Skills</h2><div>{<div className={u.subject}><h3>{subjectName}</h3><SkillLights … /></div>}</div></section>
    <section className={u.block} …><h2>Recent activity</h2><ol className={u.recent}>{<li><p>Finished the quiz <Link>{title}</Link> in {subject}</p><time>{date}</time></li>}</ol> or <p>…</p></section>
  </div>
</main>
// ProjectCard, reading
<li className={`${p.row} ${u.project}`}><h3>{link or title}</h3><p>{description}</p>
  <div className={u.meta}><b data-done>{status}</b><span>{subject or "Personal"}</span>{editable && <span>{Edit: p.quiet}{Delete: p.quiet}</span>}</div></li>
```
The projects `<ul>` only when there are projects. `<div className={u.acts}>` only when it has something in it. The link in "Pick an activity" gets `p.link`.

## Renders
| Route | Who | Pattern | Expect |
|---|---|---|---|
| /u/sofia | sofia | `<h1[\s>]` | 1 |
| /u/sofia | sofia | `id="practice-h"` | 1 |
| /u/sofia | sofia | `href="/me#settings"` | 1 |
| /u/leo | sofia | `href="/messages/` | >=1 |

The main session checks these on a running server. You do not start one.

## Forbidden
- The words the done-when greps for, also in comments
- A class that is not in the copied css or in `app/globals.css`, a bracket Tailwind value, a change to the copied css
- A new or changed word that is not in this card; any change to what is read, posted or checked
- A `!` after an expression; a change to practice-heatmap.tsx or project-form.tsx

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/profile.module.css "app/u/[username]/profile.module.css"   # prints nothing
grep -nE "card |chip|GoalRing|SkillRadar|font-mono|text-xs" "app/u/[username]/page.tsx" components/profile/project-card.tsx   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
