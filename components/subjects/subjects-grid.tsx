import Link from "next/link";

import { Arrow } from "@/components/ui/icons";
import p from "@/components/ui/page.module.css";
import type { SubjectCard } from "@/server/data/subjects";

import l from "./subject-list.module.css";

/** The subjects as a list of places to go, or the empty state when no expert has opened a subject yet. */
export function SubjectsGrid({ subjects, headingLevel }: { subjects: SubjectCard[]; headingLevel: "h2" | "h3" }) {
  const Heading = headingLevel;
  return subjects.length === 0 ? (
    <div className={p.empty}>
      <p>No subjects open yet</p>
      <p>Subjects appear here as soon as an expert joins to teach them. Check back soon.</p>
    </div>
  ) : (
    <ul className={l.list}>
      {subjects.map((s) => {
        const activities = s.videoTopicCount + s.quizCount + s.spellingSetCount;
        return (
          <li key={s.id}>
            <Link href={`/subjects/${s.id}`} className={l.item}>
              <Heading>{s.name}</Heading>
              <div className={l.about}>
                {s.description && <p>{s.description}</p>}
                {s.skills.length > 0 && (
                  <ul aria-label="Skills you'll train">
                    {s.skills.map((k) => (
                      <li key={k}>{k}</li>
                    ))}
                  </ul>
                )}
              </div>
              <span className={l.many}>
                {activities} {activities === 1 ? "activity" : "activities"}
              </span>
              <Arrow />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
