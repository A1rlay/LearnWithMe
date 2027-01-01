# T-030 — Shared pieces for the learner screens
**Depends on:** T-012, T-014  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
The page frame, faces in three colours, the week in bands, the skills in lamplight and a matching loading page exist, ready for T-031 to T-038.

## Read first
- components/home/home-skills.tsx (the same skill rows, tied to `Today`)
- components/progress/skill-radar.tsx §RadarSkill

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/ui/page.module.css | CREATE (copy of docs/spec/reference/scene/page.module.css) | as the source |
| components/progress/skill-lights.module.css | CREATE (copy of docs/spec/reference/scene/skill-lights.module.css) | as the source |
| components/progress/skill-lights.tsx | CREATE | `SkillLights` |
| components/progress/week-bands.tsx | CREATE | `WeekBands` |
| components/ui/icons.tsx | CREATE | `Arrow`, `Tick` |
| components/people/avatar.tsx | EDIT | `Avatar` |
| components/ui/page-skeleton.tsx | EDIT | `PageSkeleton` |

Touch nothing else.

## Spec
1. Copy both css files with `cp`. Everything here is a server component: no `"use client"`, no state. `SkillRoad` and `SkillLamp` come from `@/components/scene/skill-light`.
2. `Avatar` props: `name`, `username`, `size = 40`, `mine = false`, and new `buddy = false`. Delete the hue loop, every `hsl(` and the `boxShadow`. Colours are in the table. `mine` wins over `buddy`. Initials, sizes, `aria-hidden` and class names stay.
3. `WeekBands({ done, goal, who }: { done: number; goal: number; who: "me" | "him" })`: one `<i>` for each activity of the goal, `data-on=""` on the first `done` of them. `goal` below 1 counts as 1. The words are always there; the bands are decoration.
4. `SkillLights({ skills, title, level = "h3" }: { skills: RadarSkill[]; title: string; level?: "h3" | "h4" })`, `RadarSkill` imported as a type from `./skill-radar`. Skills with `pct !== null` go in the first list, the others in the second, each in the order given. A list with no items is not rendered. `title` is the list's `aria-label`: `{title}: skills`.
5. `<p className={k.key}>` only when a skill has `pct !== null`; its second `<span>` only when one has `pctThen !== null`.
6. In a row, `<small>` and `--was` only when `pctThen !== null`. Numbers are whole already.
7. `PageSkeleton`, only the branch without `studio`: the wrapper becomes `flex flex-col gap-10 px-edge pb-24 pt-10 wide:pt-16`. Its heading bars become `skeleton h-12 w-2/3 max-w-xl` and `skeleton h-5 w-full max-w-lg`; the small bar above them goes. The card grid becomes four rows in `<div className="flex flex-col divide-y divide-line border-y border-line">`, each `<div className="flex items-center gap-4 py-5">` with `skeleton h-11 w-11 shrink-0` and a `flex-1` column (`gap-2`) of `skeleton h-5 w-1/3` and `skeleton h-4 w-2/3`. `LoadingLabel` stays. The `studio` branch looks exactly as before.

## Exact values
| Face | Background | Text |
|---|---|---|
| `mine` | `var(--lwm-accent)` | `var(--lwm-on-accent)` |
| `buddy` | `var(--lwm-buddy)` | `var(--lwm-canvas)` |
| neither (an expert, someone you do not know yet) | `var(--lwm-surface-3)` | `var(--lwm-fg)` |

`p` is page.module.css, `k` is skill-lights.module.css.
```tsx
// WeekBands. met = done >= goal
<span className={p.week}>
  <span className={p.bands} data-who={who} aria-hidden="true">{<i key data-on />}</span>
  <span className={met ? p.met : undefined}>{`${done} of ${goal}`}<span className="sr-only"> activities this week</span>{met ? ", goal met" : ""}</span>
</span>
// SkillLights. H = level
<div className={k.lights}>
  <p className={k.key}><span><SkillLamp state="lit" place="key" />% correct right now</span><span><SkillLamp state="dark" place="key" />30 days ago</span></p>
  <ul className="mt-5" aria-label>{<li className={k.skill}>
    <div className={k.road} style={{ "--was": pctThen } as React.CSSProperties}><SkillRoad now={pct} then={pctThen} index={i} /><small><span className="sr-only">30 days ago </span>{pctThen}</small></div>
    <p className={k.pct}>{pct}<span>%</span></p>
    <H className={k.name}>{name}<span>{total} answers</span></H></li>}</ul>
  <ul className={k.laters} aria-label>{<li className={k.later}><SkillLamp state="dark" place="row" /><H className={k.name}>{name}</H><p>Not enough practice yet</p></li>}</ul>
</div>
```
One answer: `1 answer`. Put a space character between the name and its `<span>`, for screen readers.
Icons, both `aria-hidden="true"`, viewBox `0 0 24 24`, `fill="none"`, `stroke="currentColor"`, round caps and joins: `Arrow()` 24 px, strokeWidth 2.2, path `M5 12h14M13 6l6 6-6 6`. `Tick({ size = 16 }: { size?: number })`, strokeWidth 3.2, path `M5 12.5l4.5 4.5L19 7.5`.

## Forbidden
- A change to skill-radar.tsx, goal-ring.tsx, home-skills.tsx or anything in components/scene/
- `"use client"` in a new file, or a bracket Tailwind value

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/page.module.css components/ui/page.module.css   # prints nothing
cmp docs/spec/reference/scene/skill-lights.module.css components/progress/skill-lights.module.css   # prints nothing
grep -n "hsl(" components/people/avatar.tsx   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
