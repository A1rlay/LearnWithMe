"use client";

import { useEffect, useRef } from "react";

import { paintLamp, paintRoad } from "./skills";

export function SkillRoad({ now, then, index }: { now: number; then: number | null; index: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    let last = c.clientWidth;
    paintRoad(c, { now, then, index });
    const ro = new ResizeObserver(() => {
      if (c.clientWidth === last) return;
      last = c.clientWidth;
      paintRoad(c, { now, then, index });
    });
    ro.observe(c);
    return () => ro.disconnect();
  }, [now, then, index]);
  return <canvas ref={cv} aria-hidden="true" />;
}

export function SkillLamp({ state, place }: { state: "lit" | "dark"; place: "key" | "row" }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    let last = c.clientWidth;
    paintLamp(c, state, place);
    const ro = new ResizeObserver(() => {
      if (c.clientWidth === last) return;
      last = c.clientWidth;
      paintLamp(c, state, place);
    });
    ro.observe(c);
    return () => ro.disconnect();
  }, [state, place]);
  return <canvas ref={cv} aria-hidden="true" />;
}
