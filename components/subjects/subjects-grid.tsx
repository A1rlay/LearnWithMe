import Link from "next/link";

import type { SubjectCard } from "@/server/data/subjects";

/** The subject cards, or the empty state when no expert has opened a subject yet. */
export function SubjectsGrid({ subjects, headingLevel }: { subjects: SubjectCard[]; headingLevel: "h2" | "h3" }) {
  const Heading = headingLevel;
  return subjects.length === 0 ? (
    <div className="card flex flex-col items-center gap-2 p-12 text-center">
      <p className="font-display text-2xl text-fg">No subjects open yet</p>
      <p className="max-w-sm text-sm text-muted">
        Subjects appear here as soon as an expert joins to teach them. Check back soon.
      </p>
    </div>
  ) : (
    <ul className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {subjects.map((s) => {
        const activities = s.videoTopicCount + s.quizCount + s.spellingSetCount;
        return (
          <li key={s.id}>
            <Link
              href={`/subjects/${s.id}`}
              className="card card-interactive group relative flex h-full flex-col gap-5 overflow-hidden p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <Heading className="font-display text-3xl text-fg">{s.name}</Heading>
                <span className="chip font-mono shrink-0 whitespace-nowrap">{activities} {activities === 1 ? "activity" : "activities"}</span>
              </div>
              {s.description && <p className="text-sm leading-relaxed text-muted">{s.description}</p>}
              {s.skills.length > 0 && (
                <ul className="flex flex-wrap gap-1.5" aria-label="Skills you'll train">
                  {s.skills.map((k) => (
                    <li key={k} className="chip">{k}</li>
                  ))}
                </ul>
              )}
              <span className="mt-auto flex items-center gap-1.5 text-sm font-medium text-accent-text">
                Start learning
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
