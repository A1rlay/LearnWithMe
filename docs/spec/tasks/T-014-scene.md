# T-014 — The night scene as components
**Depends on:** none  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
`components/scene/` holds the finished drawing code and five small React components that start and stop it. No page uses them yet.

## Read first
- docs/spec/reference/scene/land.ts §LandHandle (from `type Hooks` to the end of the comment above `startLand`)
- docs/spec/reference/scene/moon.ts §MoonHandle
- docs/spec/reference/scene/way.ts (first 20 lines) and docs/spec/reference/scene/skills.ts (the two exported signatures)

The rest of the drawing code is finished and tested. Do not read it and do not change it.

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/scene/maths.ts | CREATE (copy) | as the source |
| components/scene/figures.ts | CREATE (copy) | as the source |
| components/scene/model.ts | CREATE (copy) | as the source |
| components/scene/land.ts | CREATE (copy) | as the source |
| components/scene/moon.ts | CREATE (copy) | as the source |
| components/scene/way.ts | CREATE (copy) | as the source |
| components/scene/skills.ts | CREATE (copy) | as the source |
| components/scene/scene.module.css | CREATE (copy) | as the source |
| components/scene/night-walk.tsx | CREATE | `NightWalk` |
| components/scene/path-land.tsx | CREATE | `PathLand` |
| components/scene/quiz-way.tsx | CREATE | `QuizWay` |
| components/scene/skill-light.tsx | CREATE | `SkillRoad`, `SkillLamp` |

Touch nothing else.

## Spec
1. Copy the eight files with `cp` from `docs/spec/reference/scene/`. Byte for byte: done-when compares them.
2. All five components are client components. Drawing starts in `useEffect`, and its cleanup calls `destroy()`. Handles live in refs.
3. Callbacks (`onDay`, `onStep`) go through a ref that an effect without a dependency list keeps current, so a new function does not restart the drawing.
4. `NightWalk`: write it exactly as in Exact values.
5. `PathLand` draws the long view behind its children. On mount and when `model` changes: `places` = all `[data-place]` elements inside the root, in order; start with `startLand(model, "long", { root, places, onReady })`. When `step` changes: `pick(step)`.
6. `PathLand` `onReady` runs for every new picture, but only the first time it scrolls: with `place = places[model.here]` and `box = root.parentElement`, set `box.scrollLeft = place.offsetLeft + place.offsetWidth / 2 - box.clientWidth / 2`. If either is missing, do nothing. Never `scrollIntoView`: it would move the page.
7. `PathLand` root: `<div ref className={className} style={{ "--n": model.steps.length } as React.CSSProperties}>{children}</div>`. The children are real text and stay readable before the picture is there.
8. `QuizWay` root is `<header ref className={`night ${className}`}>{children}</header>`. It starts once for each `total` with the current `at` and `lit`; `spill` is 0 when `document.documentElement.dataset.theme === "light"`, else 190. When `at` changes call `move(at)`, when `lit` changes call `light(lit)`. React must not remove the canvases: they are added by `startWay` before the children, and `children` always renders.
9. `SkillRoad` and `SkillLamp` render one `<canvas aria-hidden="true">`. They draw on mount and again when the canvas width changes (one `ResizeObserver`, skip when `clientWidth` is the same as last time). Cleanup disconnects it.

## Stubs
```ts
export function NightWalk(p: { model: SceneModel; day: number | null; step: number | null; lit: boolean; onDay: (day: number) => void; onStep: (step: number) => void }): React.JSX.Element
export function PathLand(p: { model: SceneModel; step: number | null; className: string; children: React.ReactNode }): React.JSX.Element
export function QuizWay(p: { total: number; at: number; lit: readonly number[]; className: string; children: React.ReactNode }): React.JSX.Element
export function SkillRoad(p: { now: number; then: number | null; index: number }): React.JSX.Element
export function SkillLamp(p: { state: "lit" | "dark"; place: "key" | "row" }): React.JSX.Element
```

## Exact values
```tsx
"use client";

import { useEffect, useRef } from "react";

import { startLand, type LandHandle } from "./land";
import type { SceneModel } from "./model";
import { startMoon, type MoonHandle } from "./moon";
import s from "./scene.module.css";

type Props = { model: SceneModel; day: number | null; step: number | null; lit: boolean; onDay: (day: number) => void; onStep: (step: number) => void };

/** Moon, sky and path. Decoration: every fact in it is also text on the page. */
export function NightWalk({ model, day, step, lit, onDay, onStep }: Props) {
  const root = useRef<HTMLDivElement>(null), moon = useRef<HTMLDivElement>(null), marks = useRef<HTMLDivElement>(null);
  const land = useRef<LandHandle>(null), sky = useRef<MoonHandle>(null), on = useRef({ onDay, onStep });
  useEffect(() => {
    on.current = { onDay, onStep };
  });
  useEffect(() => {
    const [r, m, k] = [root.current, moon.current, marks.current];
    if (!r || !m || !k) return;
    const a = startMoon(model, { moon: m, marks: k, onPick: (d) => on.current.onDay(d) });
    const b = startLand(model, "walk", { root: r, moon: m, onPick: (i) => on.current.onStep(i) });
    sky.current = a;
    land.current = b;
    return () => {
      a.destroy();
      b.destroy();
    };
  }, [model]);
  useEffect(() => sky.current?.pick(day), [day, model]);
  useEffect(() => land.current?.pick(step), [step, model]);
  useEffect(() => {
    land.current?.kindle(lit);
    sky.current?.preview(lit);
  }, [lit, model]);
  return (
    <div ref={root} className={s.night} data-hero="" aria-hidden="true">
      <div ref={moon} className={s.moon} />
      <div ref={marks} className={s.marks} />
    </div>
  );
}
```

## Forbidden
- Changing a copied file, also for style or lint
- `aria-hidden` on `PathLand` or `QuizWay`: their children are real content

## Done when
```bash
npm run typecheck && npm run lint
for f in maths.ts figures.ts model.ts land.ts moon.ts way.ts skills.ts scene.module.css; do cmp docs/spec/reference/scene/$f components/scene/$f || echo "DIFFERENT $f"; done   # prints nothing
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
