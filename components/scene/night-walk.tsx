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
