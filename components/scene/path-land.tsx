"use client";

import { useEffect, useRef } from "react";

import { startLand, type LandHandle } from "./land";
import type { SceneModel } from "./model";

type Props = { model: SceneModel; step: number | null; className: string; children: React.ReactNode };

export function PathLand({ model, step, className, children }: Props) {
  const root = useRef<HTMLDivElement>(null), land = useRef<LandHandle>(null), scrolled = useRef(false);
  useEffect(() => {
    const r = root.current;
    if (!r) return;
    const places = Array.from(r.querySelectorAll<HTMLElement>("[data-place]"));
    const h = startLand(model, "long", {
      root: r,
      places,
      onReady: () => {
        if (scrolled.current) return;
        const place = places[model.here], box = r.parentElement;
        if (!place || !box) return;
        box.scrollLeft = place.offsetLeft + place.offsetWidth / 2 - box.clientWidth / 2;
        scrolled.current = true;
      },
    });
    land.current = h;
    return () => h.destroy();
  }, [model]);
  useEffect(() => land.current?.pick(step), [step, model]);
  return (
    <div ref={root} className={className} style={{ "--n": model.steps.length } as React.CSSProperties}>
      {children}
    </div>
  );
}
