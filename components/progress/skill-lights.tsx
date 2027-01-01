import { SkillLamp, SkillRoad } from "@/components/scene/skill-light";

import k from "./skill-lights.module.css";
import type { RadarSkill } from "./skill-radar";

type Known = RadarSkill & { pct: number };

export function SkillLights({ skills, title, level = "h3" }: { skills: RadarSkill[]; title: string; level?: "h3" | "h4" }) {
  const H = level;
  const known = skills.filter((s): s is Known => s.pct !== null);
  const later = skills.filter((s) => s.pct === null);
  const hasThen = skills.some((s) => s.pctThen !== null);
  const label = `${title}: skills`;
  return (
    <div className={k.lights}>
      {known.length > 0 && (
        <p className={k.key}>
          <span>
            <SkillLamp state="lit" place="key" />% correct right now
          </span>
          {hasThen && (
            <span>
              <SkillLamp state="dark" place="key" />
              30 days ago
            </span>
          )}
        </p>
      )}
      {known.length > 0 && (
        <ul className="mt-5" aria-label={label}>
          {known.map((s, i) => (
            <li key={s.name} className={k.skill}>
              <div
                className={k.road}
                style={s.pctThen === null ? undefined : ({ "--was": s.pctThen } as React.CSSProperties)}
              >
                <SkillRoad now={s.pct} then={s.pctThen} index={i} />
                {s.pctThen !== null && (
                  <small>
                    <span className="sr-only">30 days ago </span>
                    {s.pctThen}
                  </small>
                )}
              </div>
              <p className={k.pct}>
                {s.pct}
                <span>%</span>
              </p>
              <H className={k.name}>
                {s.name}{" "}
                <span>{s.total === 1 ? "1 answer" : `${s.total} answers`}</span>
              </H>
            </li>
          ))}
        </ul>
      )}
      {later.length > 0 && (
        <ul className={k.laters} aria-label={label}>
          {later.map((s) => (
            <li key={s.name} className={k.later}>
              <SkillLamp state="dark" place="row" />
              <H className={k.name}>{s.name}</H>
              <p>Not enough practice yet</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
