import { SkillLamp, SkillRoad } from "@/components/scene/skill-light";
import type { Today } from "@/lib/today";

import c from "./home.module.css";

type Skill = Today["skills"][number];
type Known = Skill & { now: number };

export function HomeSkills({ today }: { today: Today }) {
  const known = today.skills.filter((s): s is Known => s.now !== null);
  const later = today.skills.filter((s) => s.now === null);
  return (
    <section className={c.skills} aria-labelledby="skills-h">
      <div>
        <h2 id="skills-h">Your skills</h2>
        <p className={c.key}>
          <span>
            <SkillLamp state="lit" place="key" />% correct right now
          </span>
          <span>
            <SkillLamp state="dark" place="key" />
            30 days ago
          </span>
        </p>
      </div>
      <div>
        <ul>
          {known.map((s, i) => (
            <li key={s.skillId} className={c.skill}>
              <div
                className={c.road}
                style={s.then === null ? undefined : ({ "--was": s.then } as React.CSSProperties)}
              >
                <SkillRoad now={s.now} then={s.then} index={i} />
                {s.then !== null && (
                  <small>
                    <span className="sr-only">30 days ago </span>
                    {s.then}
                  </small>
                )}
              </div>
              <p className={c.pct}>
                {s.now}
                <span>%</span>
              </p>
              <h3>{s.name}</h3>
            </li>
          ))}
        </ul>
        <ul className={c.laters}>
          {later.map((s) => (
            <li key={s.skillId} className={c.later}>
              <SkillLamp state="dark" place="row" />
              <h3>{s.name}</h3>
              <p>Not enough practice yet</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
