"use client";

import { useEffect, useRef } from "react";

import { startWay, type WayHandle } from "./way";

type Props = { total: number; at: number; lit: readonly number[]; className: string; children: React.ReactNode };

export function QuizWay({ total, at, lit, className, children }: Props) {
  const root = useRef<HTMLElement>(null), way = useRef<WayHandle>(null), now = useRef({ at, lit });
  useEffect(() => {
    now.current = { at, lit };
  });
  useEffect(() => {
    const r = root.current;
    if (!r) return;
    const spill = document.documentElement.dataset.theme === "light" ? 0 : 190;
    const h = startWay(r, { total, at: now.current.at, answered: now.current.lit, spill });
    way.current = h;
    return () => h.destroy();
  }, [total]);
  useEffect(() => way.current?.move(at), [at]);
  useEffect(() => way.current?.light(lit), [lit]);
  return (
    <header ref={root} className={`night ${className}`}>
      {children}
    </header>
  );
}
