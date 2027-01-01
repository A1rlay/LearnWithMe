"use client";

import Link from "next/link";
import { useState } from "react";

import type { SceneModel } from "@/components/scene/model";
import { NightWalk } from "@/components/scene/night-walk";
import { Arrow } from "@/components/ui/icons";
import p from "@/components/ui/page.module.css";

import v from "./visitor.module.css";

const VISITOR: SceneModel = {
  steps: ["Start", "Choices", "Repeat", "Lists", "Bugs", "Web"].map((name, i) => ({ number: i + 1, name, done: i < 2 ? 2 : i === 2 ? 1 : 0, total: 2 })),
  here: 2, finished: false, walker: { name: "Your buddy", at: 0, finished: false },
  me: { goal: 3, lit: 2, days: [] }, buddy: { goal: 3, lit: 2, days: [] }, today: 4,
};

type Focus = { kind: "day" | "step"; i: number } | null;

function toggle(f: Focus, kind: "day" | "step", i: number): Focus {
  return f !== null && f.kind === kind && f.i === i ? null : { kind, i };
}

export function VisitorTop() {
  const [lit, setLit] = useState(false);
  const [focus, setFocus] = useState<Focus>(null);
  const day = focus?.kind === "day" ? focus.i : null;
  const step = focus?.kind === "step" ? focus.i : null;

  return (
    <section className={`night ${v.top}`} aria-labelledby="top-h">
      <div className={v.scene}>
        <NightWalk
          model={VISITOR}
          day={day}
          step={step}
          lit={lit}
          onDay={(d) => setFocus((f) => toggle(f, "day", d))}
          onStep={(i) => setFocus((f) => toggle(f, "step", i))}
        />
      </div>
      <div className={v.copy}>
        <h1 id="top-h">Learn with people who love teaching what they know.</h1>
        <div className={v.do}>
          <Link
            href="/signup"
            className={v.go}
            onPointerEnter={() => setLit(true)}
            onPointerLeave={(e) => setLit(e.currentTarget.matches(":focus"))}
            onFocus={() => setLit(true)}
            onBlur={(e) => setLit(e.currentTarget.matches(":hover"))}
          >
            <span>Join free with just a username</span>
            <Arrow />
          </Link>
          <div>
            <a href="#subjects" className={p.link}>
              Browse subjects
            </a>
          </div>
        </div>
      </div>
      <p className={v.say}>
        Each subject is a path of short videos, quizzes and speaking drills, made by an expert. You walk it with a study buddy.
      </p>
    </section>
  );
}
