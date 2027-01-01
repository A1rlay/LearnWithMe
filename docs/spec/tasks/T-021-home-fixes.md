# T-021 — Home: six small faults seen on the real page
**Depends on:** T-016  **Layer:** frontend  **Size:** S  **Owner:** frontend-senior  **lane: screen**

## Goal
Labels on the night walk never cover each other, the lower path shows its colours and its chosen step, and the small spacing faults are gone.

## Read first
- components/scene/land.ts §startLand, from `labels.forEach((n) => n.remove())` to the end of `m.steps.forEach`
- components/home/home.module.css, the lines named below
- components/people/avatar.tsx

## Files
| Path | Action | Must export |
|------|--------|-------------|
| docs/spec/reference/scene/land.ts | EDIT | same as before |
| components/scene/land.ts | EDIT (same bytes) | same as before |
| docs/spec/reference/scene/home.module.css | EDIT | same as before |
| components/home/home.module.css | EDIT (same bytes) | same as before |
| components/people/avatar.tsx | EDIT | `Avatar` |
| components/ui/site-header.tsx | EDIT | `SiteHeader` |
| components/subjects/subjects-grid.tsx | EDIT | `SubjectsGrid` |

Touch nothing else.

## Spec
1. `land.ts`: a step number that touches a name label moves sideways, away from it. Apply block A. Change nothing else in the file.
2. `home.module.css`: apply block B.
3. Make each edit in the file under `docs/spec/reference/scene/` first, then `cp` it over the one in `components/`. Done-when compares them.
4. `Avatar` gets an optional prop `mine?: boolean` (default false). When true the three colours are: background `var(--lwm-accent)`, color `var(--lwm-on-accent)`, boxShadow `none`. Otherwise nothing changes.
5. `SiteHeader` passes `mine` to its `Avatar`. No other page does.
6. `SubjectsGrid`: the activity count chip gets `shrink-0 whitespace-nowrap` added to its classes.

## Exact values
Class strings here are decided by the design owner. Copy them as written; they are not a reason to block.

A, in `build()`. Before the line `m.steps.forEach((s, i) => {` add:
```ts
    const names = labels.map((n) => n.getBoundingClientRect());
```
and after the line `b.dataset.step = String(i);` add:
```ts
      const a = b.getBoundingClientRect(), hit = names.find((n) => a.left < n.right && n.left < a.right && a.top < n.bottom && n.top < a.bottom);
      if (hit) b.style.translate = `${round(a.left + a.right < hit.left + hit.right ? hit.left - a.right - 2 : hit.right - a.left + 2)}px 0`;
```
B:
| Rule | Change |
|---|---|
| `.name` (the one-line rule with `-webkit-line-clamp: 3`) | add `padding-bottom: 8px;` at its end: the clipped box was cutting the underline |
| `.count` (the rule that starts `display: block; margin-top: 7px`) | `margin-top: 7px` becomes `margin-top: -1px` |
| after the `.count` rule | add the three lines below |
| after the `.skill + .skill` rule | add the `@media` line below |
```css
.long [data-part] { font-size: 15px; line-height: 1.2; font-weight: 600; text-shadow: 0 0 2px var(--lwm-halo), 0 0 4px var(--lwm-halo), 0 0 9px var(--lwm-halo); }
.long [data-who="me"] { color: var(--lwm-accent); }
.long [data-who="him"] { color: var(--lwm-buddy); }
```
```css
@media (max-width: 699px) { .skill { padding-top: 24px; } }
```

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/land.ts components/scene/land.ts && cmp docs/spec/reference/scene/home.module.css components/home/home.module.css   # print nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
