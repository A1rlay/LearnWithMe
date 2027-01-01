# T-016 — The learner home
**Depends on:** T-012, T-013, T-014, T-015  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
A signed-in learner sees the night walk with their own week, buddy, path and skills at `/`. Signed-out visitors keep the page they have.

## Read first
- lib/home-words.ts (the types) and components/scene/model.ts (`SceneModel`, `sceneModel`)
- components/scene/night-walk.tsx, path-land.tsx, skill-light.tsx (the props)
- docs/spec/reference/copy-home-quiz.md §Home, week, §Home, expert, path, skills

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/home/home.module.css | CREATE (copy of docs/spec/reference/scene/home.module.css) | as the source |
| components/home/learner-home.tsx | CREATE | `LearnerHome` |
| components/home/home-top.tsx | CREATE | `HomeTop` |
| components/home/home-trail.tsx | CREATE | `HomeTrail` |
| components/home/home-skills.tsx | CREATE | `HomeSkills` |
| app/page.tsx | EDIT | default |

Touch nothing else.

## Spec
1. `app/page.tsx`: keep the session and onboarding lines. With a session: `return <LearnerHome today={await getToday(session.userId)} name={session.name} />` before any subject is loaded. Without one: today's page, minus everything that only a signed-in visitor saw (`mine`, `firstName`, their buttons) and minus the imports that became unused.
2. `LearnerHome` is a server component: `<main>` with `HomeTop`, then `HomeTrail` only when `today.path` has steps, then `HomeSkills` only when `today.skills` is not empty.
3. `HomeTop` (client) and `HomeTrail` (client) get the whole `today`. `homeWords` and `sceneModel` run in `useMemo`.
4. `HomeTop` keeps `focus: { kind: "day" | "step"; i: number } | null` and `lit: boolean`. Choosing the focused thing again clears it. `NightWalk` gets `day`/`step` from `focus`, and its `onDay`/`onStep` set it.
5. `said` is one string: `lit` and a caption exists: the caption; a day: `days[i].said`; a step: `stepWords` of `today.path.steps[model.steps[i].number - 1]` (if that is missing, as if nothing were chosen); nothing: `days[todayIndex].said`.
6. `lit` is true while the main button is hovered or focused, and only when `caption` is not null.
7. Under 1240 px `.caption` shows `said` while `lit` or `focus` is set, otherwise it is empty. It is `aria-hidden`; `.said` is the live text.
8. Day cell: `aria-pressed` is true for the chosen day. Its picture is a 24 px svg: me and him are the half moons, `open` the left half moon as a dashed outline, `none` a dot. `data-who` on `<b>`: `me` for `me`, `him` for `him`, absent otherwise.
9. Expert block only when `today.expert` is not null; the quote only when `note` is not null. The name links to `expert.href`.
10. `HomeTrail`: `sceneModel(today, "long")`. The chosen step starts at `model.here`. Each place is a button with `data-place` and `aria-pressed`. Under it `inside` of the chosen step and the link: more than 8 steps: path.long to `today.expert?.href`, or else path.all to `today.subject?.href`; neither: no link.
11. `HomeSkills({ today })` is a server component. Skills with `now` go in the first list, in the order given; those with `now === null` in `.laters`. `then` null: no small number, `--was` left out. Rounding: the numbers are whole already.
12. Any text from people (names, quotes, titles) is plain text in React, never HTML.

## Exact values
The nesting is the layout. Write it as it stands; `c` is the css module, `w` the words.
```tsx
// HomeTop
<section className={`night ${c.top}`} aria-labelledby="home-h">
  <div className={c.scene}><NightWalk … /></div>
  <div className={c.copy}>
    <h1 id="home-h">{w.title}</h1>
    <p className={c.support}>{w.support}</p>
    <div className={c.do}>
      <p className={c.caption} aria-hidden="true">{…}</p>
      <Link href={w.go.href} className={c.go} onPointerEnter onPointerLeave onFocus onBlur><span>{w.go.text}</span><Arrow /></Link>
      <p className={c.where}>{one <span> for each line}</p>
    </div>
  </div>
  <section className={c.leo} aria-labelledby="buddy-h">
    <h2 id="buddy-h">{title}</h2><p className={c.who}>{line}</p>
    <q>{quote}</q> or <p className={c.ask}>{ask}</p>
    <div className="flex flex-wrap gap-x-6"><Link className={c.link} href={link.href}>{link.text}</Link>{more}</div>
  </section>
  <section className={c.week} aria-label="This week">
    <ol>{days: <li><button type="button" className={c.day} aria-pressed><svg /><span>{short}</span><b data-who>{who}</b></button></li>}</ol>
    <p className={c.said} aria-live="polite">{said}</p>
  </section>
  <section className={c.ana} aria-label="From your expert"><q>{note}</q><p>Made by <Link className="underline underline-offset-4">{name}</Link>, your {s} expert</p></section>
</section>
// HomeTrail
<section className={`night ${c.trail}`} aria-labelledby="path-h">
  <header><h2 id="path-h">{title}</h2></header>
  <div className={c.reach}><PathLand className={c.long} …><ol>{<li><button type="button" data-place="" className={c.place} aria-pressed><span className={c.name} /><span className={c.count} /></button></li>}</ol></PathLand></div>
  <div className={c.inside}><p aria-live="polite">{inside}</p>{link, className c.link}</div>
</section>
// HomeSkills
<section className={c.skills} aria-labelledby="skills-h">
  <div><h2 id="skills-h">…</h2><p className={c.key}><span><SkillLamp state="lit" place="key" />…</span><span><SkillLamp state="dark" place="key" />…</span></p></div>
  <div>
    <ul>{<li className={c.skill}><div className={c.road} style={--was}><SkillRoad /><small><span className="sr-only">30 days ago </span>{then}</small></div><p className={c.pct}>{now}<span>%</span></p><h3>{name}</h3></li>}</ul>
    <ul className={c.laters}>{<li className={c.later}><SkillLamp state="dark" place="row" /><h3 /><p /></li>}</ul>
  </div>
</section>
```
Half moons (viewBox `0 0 24 24`): me `M11 2A10 10 0 0 0 11 22A13 13 0 0 1 11 2z` fill `var(--lwm-accent)`; him `M13 2A10 10 0 0 1 13 22A13 13 0 0 0 13 2z` fill `var(--lwm-buddy)`; open: the first path, `fill="none"`, stroke `var(--lwm-accent)` 1.5, dash `2.5 2.5`; dot: circle 5 12 r 1.8, fill `var(--lwm-muted)`, opacity 0.6. Arrow: 24 px, stroke 2.2, round, `M5 12h14M13 6l6 6-6 6`.

## Renders
| Route | Who | Pattern | Expect |
|---|---|---|---|
| / | sofia | `<h1[\s>]` | 1 |
| / | sofia | `<h1[\s>]` | before `aria-labelledby="buddy-h"` |
| / | sofia | `data-hero` | 1 |
| / | sofia | `aria-label="This week"` | 1 |
| / | sofia | `data-place` | >=1 |
| / | out | `data-hero` | 0 |
| / | out | `id="subjects"` | 1 |

## Forbidden
- New class names, inline styles other than `--was`, or a change to the copied css
- Reading `getMyOnlySubject`, `getVisibleSubjects` or the database for a signed-in learner; only `getToday` and `needsOnboarding`

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/home.module.css components/home/home.module.css   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```
- [ ] `npx next start -p 3953` with DATABASE_URL and DATABASE_URL_UNPOOLED on localhost:5544 and `AUTH_SECRET=dev`; `node docs/spec/checks/renders.mjs T-016 3953` with the same variables prints "T-016 renders ok"; `curl` of `/` as `expert` and as `leo` gives status 200. Stop the server by its pid.

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
