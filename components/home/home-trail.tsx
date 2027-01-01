"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { sceneModel } from "@/components/scene/model";
import { PathLand } from "@/components/scene/path-land";
import { stepWords } from "@/lib/home-words";
import type { Today } from "@/lib/today";

import c from "./home.module.css";

export function HomeTrail({ today }: { today: Today }) {
  const model = useMemo(() => sceneModel(today, "long"), [today]);
  const [step, setStep] = useState(model.here);
  const subject = today.subject?.name ?? "";
  const total = today.path?.steps.length ?? 0;

  const wordsAt = (i: number): { count: string; inside: string } | null => {
    const s = model.steps[i];
    const p = s && today.path ? today.path.steps[s.number - 1] : undefined;
    return p ? stepWords(today, p) : null;
  };
  const chosen = wordsAt(step);

  const link =
    total > 8 && today.expert !== null
      ? { text: `See all ${total} steps`, href: today.expert.href }
      : today.subject !== null
        ? { text: "See all activities", href: today.subject.href }
        : null;

  return (
    <section className={`night ${c.trail}`} aria-labelledby="path-h">
      <header>
        <h2 id="path-h">{`Your path in ${subject}`}</h2>
      </header>
      <div className={c.reach}>
        <PathLand model={model} step={step} className={c.long}>
          <ol>
            {model.steps.map((s, i) => (
              <li key={s.number}>
                <button
                  type="button"
                  data-place=""
                  className={c.place}
                  aria-pressed={i === step}
                  onClick={() => setStep(i)}
                >
                  <span className={c.name}>{`${s.number} ${s.name}`}</span>
                  <span className={c.count}>{wordsAt(i)?.count ?? ""}</span>
                </button>
              </li>
            ))}
          </ol>
        </PathLand>
      </div>
      <div className={c.inside}>
        <p aria-live="polite">{chosen?.inside ?? ""}</p>
        {link !== null && (
          <Link className={c.link} href={link.href}>
            {link.text}
          </Link>
        )}
      </div>
    </section>
  );
}
