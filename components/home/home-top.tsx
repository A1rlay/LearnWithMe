"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { sceneModel } from "@/components/scene/model";
import { NightWalk } from "@/components/scene/night-walk";
import { homeWords, stepWords, type HomeDay } from "@/lib/home-words";
import type { Today } from "@/lib/today";

import c from "./home.module.css";

type Focus = { kind: "day" | "step"; i: number } | null;

const ME = "M11 2A10 10 0 0 0 11 22A13 13 0 0 1 11 2z";
const HIM = "M13 2A10 10 0 0 1 13 22A13 13 0 0 0 13 2z";

function toggle(f: Focus, kind: "day" | "step", i: number): Focus {
  return f !== null && f.kind === kind && f.i === i ? null : { kind, i };
}

function Picture({ mark }: { mark: HomeDay["mark"] }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      {(mark === "me" || mark === "both") && <path d={ME} fill="var(--lwm-accent)" />}
      {(mark === "him" || mark === "both") && <path d={HIM} fill="var(--lwm-buddy)" />}
      {mark === "open" && (
        <path d={ME} fill="none" stroke="var(--lwm-accent)" strokeWidth={1.5} strokeDasharray="2.5 2.5" />
      )}
      {mark === "none" && <circle cx={5} cy={12} r={1.8} fill="var(--lwm-muted)" opacity={0.6} />}
    </svg>
  );
}

function Arrow() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function HomeTop({ today, name }: { today: Today; name: string }) {
  const words = useMemo(() => homeWords(today, name), [today, name]);
  const model = useMemo(() => sceneModel(today, "walk"), [today]);
  const [focus, setFocus] = useState<Focus>(null);
  const [hot, setHot] = useState(false);
  const lit = hot && words.caption !== null;

  const stepAt = (i: number) => {
    const s = model.steps[i];
    return s && today.path ? today.path.steps[s.number - 1] : undefined;
  };

  let said = words.days[words.todayIndex]?.said ?? "";
  if (lit && words.caption !== null) said = words.caption;
  else if (focus?.kind === "day") said = words.days[focus.i]?.said ?? said;
  else if (focus?.kind === "step") {
    const p = stepAt(focus.i);
    if (p) said = stepWords(today, p).inside;
  }

  const day = focus?.kind === "day" ? focus.i : null;
  const step = focus?.kind === "step" ? focus.i : null;
  const shown = lit || focus !== null ? said : "";

  return (
    <section className={`night ${c.top}`} aria-labelledby="home-h">
      <div className={c.scene}>
        <NightWalk
          model={model}
          day={day}
          step={step}
          lit={lit}
          onDay={(d) => setFocus((f) => toggle(f, "day", d))}
          onStep={(i) => setFocus((f) => toggle(f, "step", i))}
        />
      </div>
      <div className={c.copy}>
        <h1 id="home-h">{words.title}</h1>
        <p className={c.support}>{words.support}</p>
        <div className={c.do}>
          <p className={c.caption} aria-hidden="true">
            {shown}
          </p>
          <Link
            href={words.go.href}
            className={c.go}
            onPointerEnter={() => setHot(true)}
            onPointerLeave={(e) => setHot(e.currentTarget.matches(":focus"))}
            onFocus={() => setHot(true)}
            onBlur={(e) => setHot(e.currentTarget.matches(":hover"))}
          >
            <span>{words.go.text}</span>
            <Arrow />
          </Link>
          <p className={c.where}>
            {words.where.map((line, i) => (
              <span key={i}>{line}</span>
            ))}
          </p>
        </div>
      </div>
      <section className={c.leo} aria-labelledby="buddy-h">
        <h2 id="buddy-h">{words.buddy.title}</h2>
        <p className={c.who}>{words.buddy.line}</p>
        {words.buddy.quote !== null ? (
          <q>{words.buddy.quote}</q>
        ) : (
          words.buddy.ask !== null && <p className={c.ask}>{words.buddy.ask}</p>
        )}
        <div className="flex flex-wrap gap-x-6">
          <Link className={c.link} href={words.buddy.link.href}>
            {words.buddy.link.text}
          </Link>
          {words.buddy.more !== null && (
            <Link className={c.link} href="/buddies">
              {words.buddy.more}
            </Link>
          )}
        </div>
      </section>
      <section className={c.week} aria-label="This week">
        <ol>
          {words.days.map((d, i) => (
            <li key={i}>
              <button
                type="button"
                className={c.day}
                aria-pressed={focus?.kind === "day" && focus.i === i}
                onClick={() => setFocus((f) => toggle(f, "day", i))}
              >
                <Picture mark={d.mark} />
                <span>{d.short}</span>
                <b data-who={d.mark === "me" ? "me" : d.mark === "him" ? "him" : undefined}>{d.who}</b>
              </button>
            </li>
          ))}
        </ol>
        <p className={c.said} aria-live="polite">
          {said}
        </p>
      </section>
      {today.expert !== null && (
        <section className={c.ana} aria-label="From your expert">
          {today.expert.note !== null && <q>{today.expert.note}</q>}
          <p>
            Made by{" "}
            <Link className="underline underline-offset-4" href={today.expert.href}>
              {today.expert.name}
            </Link>
            , your {today.subject?.name ?? ""} expert
          </p>
        </section>
      )}
    </section>
  );
}
