import Link from "next/link";
import { notFound } from "next/navigation";

import { SkillRadar } from "@/components/progress/skill-radar";
import { BackLink } from "@/components/ui/nav-link";
import { isStaffViewer } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { getDoneActivityIds } from "@/server/data/activity-done";
import { getSkillProgress } from "@/server/data/skill-progress";
import { getSubjectExperts } from "@/server/data/experts";
import { getSubjectForLearner } from "@/server/data/subjects";
import { Avatar } from "@/components/people/avatar";

type Props = { params: Promise<{ subjectId: string }>; searchParams: Promise<{ level?: string; section?: string }> };

export async function generateMetadata({ params }: Props) {
  const { subjectId } = await params;
  const s = await getSubjectForLearner(subjectId, true);
  return { title: s?.name ?? "Subject" };
}

export default async function SubjectPage({ params, searchParams }: Props) {
  const { subjectId } = await params;
  const { level: levelParam, section: sectionParam } = await searchParams;
  const session = await getSession();
  const isStaff = await isStaffViewer();
  const subject = await getSubjectForLearner(subjectId, isStaff);
  if (!subject) notFound();

  const [progress, experts, done] = await Promise.all([
    session ? getSkillProgress(session.userId).then((all) => all.find((p) => p.subjectId === subject.id)) : undefined,
    getSubjectExperts(subject.id, subject.activityTypes),
    session ? getDoneActivityIds(session.userId, subject.id) : new Set<string>(),
  ]);
  const sectionName = new Map(subject.sections.map((x) => [x.id, x.name]));
  // "by <name>" only while the author still teaches this subject.
  const expertById = new Map(experts.map((e) => [e.id, e]));
  const author = (id: string | null) => (id ? (expertById.get(id) ?? null) : null);

  const groups = [
    {
      key: "videos",
      type: "VIDEO",
      title: "Video lessons",
      blurb: "Watch, and answer a question at each checkpoint.",
      items: subject.topics.map((t) => ({
        id: t.id,
        href: `/topics/${t.id}`,
        title: t.title,
        level: t.level,
        meta: [t.level, `${t._count.videos} video${t._count.videos === 1 ? "" : "s"}`].filter(Boolean).join(" · "),
        skills: t.skills.map((k) => k.skill.name),
        author: author(t.createdById),
        sectionId: t.sectionId,
        section: t.sectionId ? (sectionName.get(t.sectionId) ?? null) : null,
        done: done.has(t.id),
      })),
    },
    {
      key: "quizzes",
      type: "QUIZ",
      title: "Quizzes",
      blurb: "Multiple choice, matching, sorting and open answers.",
      items: subject.qmTopics.map((t) => ({
        id: t.id,
        href: `/question-maker/${t.id}`,
        title: t.title,
        level: t.level,
        meta: [t.level, `${t._count.questions} question${t._count.questions === 1 ? "" : "s"}`].filter(Boolean).join(" · "),
        skills: t.skills.map((k) => k.skill.name),
        author: author(t.createdById),
        sectionId: t.sectionId,
        section: t.sectionId ? (sectionName.get(t.sectionId) ?? null) : null,
        done: done.has(t.id),
      })),
    },
    {
      key: "spelling",
      type: "SPELLING",
      title: "Sounds & spelling",
      blurb: "Listen and pick the ending sound, or say the word out loud.",
      items: subject.spellRightSets.map((s) => ({
        id: s.id,
        href: `/spell-right/${s.id}/play`,
        title: s.title,
        level: s.level,
        meta: [s.level, s.mode === "TERMINATION" ? "Listening" : "Speaking", `${s._count.words} word${s._count.words === 1 ? "" : "s"}`].filter(Boolean).join(" · "),
        skills: s.skills.map((k) => k.skill.name),
        author: author(s.createdById),
        sectionId: s.sectionId,
        section: s.sectionId ? (sectionName.get(s.sectionId) ?? null) : null,
        done: done.has(s.id),
      })),
    },
  ].filter((g) => g.items.length > 0 && subject.activityTypes.includes(g.type as (typeof subject.activityTypes)[number]));

  // Level filter: levels are free text set by experts, so "A1 - A2" and "a1-a2" are the same level.
  const norm = (l: string | null) => (l ?? "").toLowerCase().replace(/\s+/g, "");
  const levels = [...new Map(groups.flatMap((g) => g.items).filter((i) => i.level?.trim()).map((i) => [norm(i.level), i.level!.trim()])).values()].sort(
    (a, b) => a.localeCompare(b, undefined, { numeric: true }),
  );
  const level = levels.find((l) => norm(l) === norm(levelParam ?? null)) ?? null;

  // Section filter: only sections that have at least one activity of a kind this subject offers.
  const inUse = new Map<string, number>();
  for (const it of groups.flatMap((g) => g.items)) if (it.sectionId) inUse.set(it.sectionId, (inUse.get(it.sectionId) ?? 0) + 1);
  const sections = subject.sections.filter((x) => inUse.has(x.id));
  const section = sections.find((x) => x.id === sectionParam) ?? null;

  const shown = groups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => (!level || norm(i.level) === norm(level)) && (!section || i.sectionId === section.id)),
    }))
    .filter((g) => g.items.length > 0);
  // Filter links keep the other filter.
  const href = (p: { level?: string | null; section?: string | null }) => {
    const q = new URLSearchParams();
    const l = p.level === undefined ? level : p.level;
    const x = p.section === undefined ? section?.id : p.section;
    if (l) q.set("level", l);
    if (x) q.set("section", x);
    const qs = q.toString();
    return `/subjects/${subject.id}${qs ? `?${qs}` : ""}`;
  };

  const skillsCard = (
    <aside aria-labelledby="my-skills-h" className="card p-5">
      <h2 id="my-skills-h" className="mb-3 text-sm font-semibold text-fg">Your skills in {subject.name}</h2>
      {!session ? (
        <div className="flex flex-col items-start gap-3 text-sm text-muted">
          <p>Create a free account and your answers will build a skill chart you can watch grow.</p>
          <Link href="/signup" className="btn btn-ghost px-4 py-2">Join with just a username</Link>
        </div>
      ) : progress && subject.skills.length > 0 ? (
        <SkillRadar
          title={subject.name}
          skills={progress.skills.map((s) => ({ name: s.name, pct: s.pct, pctThen: s.pctThen, total: s.total }))}
        />
      ) : (
        <p className="text-sm text-muted">No answers yet. Finish any activity and your chart will appear here.</p>
      )}
    </aside>
  );

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-24 pt-10 sm:px-6">
      <BackLink href="/#subjects">All subjects</BackLink>

      <div className="grid items-start gap-10 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-12">
          <header className="flex flex-col gap-4">
            <p className="eyebrow">Subject</p>
            <h1 className="font-display text-6xl leading-none tracking-tight text-fg sm:text-7xl">{subject.name}</h1>
            {subject.description && <p className="max-w-xl text-lg text-muted">{subject.description}</p>}
            {subject.skills.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-xs text-subtle">Skills you&apos;ll train</p>
                <ul className="flex flex-wrap gap-1.5">
                  {subject.skills.map((k) => (
                    <li key={k.id} className="chip">{k.name}</li>
                  ))}
                </ul>
              </div>
            )}
          </header>

          {experts.length > 0 && (
            <section aria-labelledby="experts-h" className="flex flex-col gap-4">
              <div>
                <h2 id="experts-h" className="font-display text-3xl text-fg">Taught by</h2>
                <p className="mt-1 text-sm text-muted">
                  The people who make {subject.name} here. Open one to see what they made, who they are, and to ask to learn with them.
                </p>
              </div>
              <ul className="stagger grid gap-3 sm:grid-cols-2">
                {experts.map((e) => (
                  <li key={e.id}>
                    <Link
                      href={`/subjects/${subject.id}/experts/${e.username}`}
                      className="card card-interactive group flex h-full items-center gap-4 p-5"
                    >
                      <Avatar name={e.name} username={e.username} size={48} />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate font-semibold text-fg">{e.name}</span>
                        {e.headline && <span className="line-clamp-2 text-sm text-muted">{e.headline}</span>}
                        <span className="text-xs text-subtle">
                          {e.activityCount} {e.activityCount === 1 ? "activity" : "activities"}
                          {e.acceptingLearners ? "" : " · not taking learners right now"}
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-subtle transition-colors group-hover:text-accent-text">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {sections.length > 0 && (
            <nav aria-label="Filter by section" className="-mb-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs text-subtle">Section</span>
              <Link href={href({ section: null })} aria-current={!section ? "page" : undefined} className={`chip ${!section ? "border-accent-text/60 bg-accent/25 text-fg" : "hover:text-fg"}`}>
                All
              </Link>
              {sections.map((x) => (
                <Link
                  key={x.id}
                  href={href({ section: x.id })}
                  aria-current={section?.id === x.id ? "page" : undefined}
                  className={`chip ${section?.id === x.id ? "border-accent-text/60 bg-accent/25 text-fg" : "hover:text-fg"}`}
                >
                  {x.name}
                  <span className="ml-1.5 text-subtle tabular-nums">{inUse.get(x.id)}</span>
                </Link>
              ))}
            </nav>
          )}

          {levels.length > 1 && (
            <nav aria-label="Filter by level" className="-mb-4 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs text-subtle">Level</span>
              <Link href={href({ level: null })} aria-current={!level ? "page" : undefined} className={`chip ${!level ? "border-accent-text/60 bg-accent/25 text-fg" : "hover:text-fg"}`}>
                All
              </Link>
              {levels.map((l) => (
                <Link
                  key={l}
                  href={href({ level: l })}
                  aria-current={level === l ? "page" : undefined}
                  className={`chip ${level === l ? "border-accent-text/60 bg-accent/25 text-fg" : "hover:text-fg"}`}
                >
                  {l}
                </Link>
              ))}
            </nav>
          )}

          {groups.length === 0 ? (
            <div className="card p-10 text-center text-sm text-muted">
              The expert is still preparing activities for this subject.
            </div>
          ) : shown.length === 0 ? (
            <div className="card p-10 text-center text-sm text-muted">
              Nothing matches both filters. <Link href={href({ level: null, section: null })} className="text-accent-text hover:underline">Show everything</Link>
            </div>
          ) : (
            shown.map((g) => (
              <section key={g.key} aria-labelledby={`${g.key}-h`} className="flex flex-col gap-4">
                <div>
                  <h2 id={`${g.key}-h`} className="font-display text-3xl text-fg">{g.title}</h2>
                  <p className="mt-1 text-sm text-muted">{g.blurb}</p>
                </div>
                <ul className="stagger grid gap-3 sm:grid-cols-2">
                  {g.items.map((it) => (
                    <li key={it.id}>
                      <Link href={it.href} className="card card-interactive group flex h-full flex-col gap-3 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-semibold text-fg">{it.title}</h3>
                          {it.done ? (
                            <span className="shrink-0 text-xs font-medium text-success">✓ Done</span>
                          ) : (
                            <span aria-hidden="true" className="text-subtle transition-colors group-hover:text-accent-text">→</span>
                          )}
                        </div>
                        <p className="text-xs text-subtle">
                          {it.section && !section ? `${it.section} · ` : ""}
                          {it.meta}
                          {it.author && experts.length > 1 ? ` · by ${it.author.name}` : ""}
                        </p>
                        {it.skills.length > 0 && (
                          <p className="mt-auto text-xs text-muted">
                            <span className="text-subtle">Trains </span>
                            {it.skills.join(" · ")}
                          </p>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>

        <div className="order-first flex flex-col gap-4 lg:sticky lg:top-20 lg:order-none">
          {skillsCard}
          <aside aria-labelledby="company-h" className="card flex flex-col items-start gap-2 p-5">
            <h2 id="company-h" className="text-sm font-semibold text-fg">Prefer company?</h2>
            <p className="text-sm text-muted">Find someone else learning {subject.name} and keep each other going.</p>
            <Link href={session ? "/buddies" : "/signup"} className="mt-1 text-sm font-medium text-accent-text hover:underline">
              {session ? "Find a study buddy" : "Join to find a study buddy"} →
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
