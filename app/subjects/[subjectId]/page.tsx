import Link from "next/link";
import { notFound } from "next/navigation";

import { SkillLights } from "@/components/progress/skill-lights";
import { QuizWay } from "@/components/scene/quiz-way";
import { Arrow, Tick } from "@/components/ui/icons";
import { BackLink } from "@/components/ui/nav-link";
import { isStaffViewer } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { getDoneActivityIds } from "@/server/data/activity-done";
import { getSkillProgress } from "@/server/data/skill-progress";
import { getSubjectExperts } from "@/server/data/experts";
import { getSubjectForLearner } from "@/server/data/subjects";
import { Avatar } from "@/components/people/avatar";
import p from "@/components/ui/page.module.css";

import s from "./subject.module.css";

type Props = { params: Promise<{ subjectId: string }>; searchParams: Promise<{ level?: string; section?: string }> };

export async function generateMetadata({ params }: Props) {
  const { subjectId } = await params;
  const found = await getSubjectForLearner(subjectId, true);
  return { title: found?.name ?? "Subject" };
}

export default async function SubjectPage({ params, searchParams }: Props) {
  const { subjectId } = await params;
  const { level: levelParam, section: sectionParam } = await searchParams;
  const session = await getSession();
  const isStaff = await isStaffViewer();
  const subject = await getSubjectForLearner(subjectId, isStaff);
  if (!subject) notFound();

  const [progress, experts, done] = await Promise.all([
    session ? getSkillProgress(session.userId).then((all) => all.find((x) => x.subjectId === subject.id)) : undefined,
    getSubjectExperts(subject.id, subject.activityTypes),
    session ? getDoneActivityIds(session.userId, subject.id) : new Set<string>(),
  ]);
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
        kind: "Video lesson",
        href: `/topics/${t.id}`,
        title: t.title,
        level: t.level,
        meta: [t.level, `${t._count.videos} video${t._count.videos === 1 ? "" : "s"}`].filter((x): x is string => !!x),
        skills: t.skills.map((k) => k.skill.name),
        author: author(t.createdById),
        sectionId: t.sectionId,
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
        kind: "Quiz",
        href: `/question-maker/${t.id}`,
        title: t.title,
        level: t.level,
        meta: [t.level, `${t._count.questions} question${t._count.questions === 1 ? "" : "s"}`].filter((x): x is string => !!x),
        skills: t.skills.map((k) => k.skill.name),
        author: author(t.createdById),
        sectionId: t.sectionId,
        done: done.has(t.id),
      })),
    },
    {
      key: "spelling",
      type: "SPELLING",
      title: "Sounds & spelling",
      blurb: "Listen and pick the ending sound, or say the word out loud.",
      items: subject.spellRightSets.map((set) => ({
        id: set.id,
        kind: "Spelling",
        href: `/spell-right/${set.id}/play`,
        title: set.title,
        level: set.level,
        meta: [set.level, set.mode === "TERMINATION" ? "Listening" : "Speaking", `${set._count.words} word${set._count.words === 1 ? "" : "s"}`].filter((x): x is string => !!x),
        skills: set.skills.map((k) => k.skill.name),
        author: author(set.createdById),
        sectionId: set.sectionId,
        done: done.has(set.id),
      })),
    },
  ].filter((g) => g.items.length > 0 && subject.activityTypes.includes(g.type as (typeof subject.activityTypes)[number]));

  // Level filter: levels are free text set by experts, so "A1 - A2" and "a1-a2" are the same level.
  const norm = (l: string | null) => (l ?? "").toLowerCase().replace(/\s+/g, "");
  const levels = [...new Map(groups.flatMap((g) => g.items).flatMap((i) => { const l = i.level?.trim(); return l ? [[norm(l), l] as const] : []; })).values()].sort(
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
  const href = (x: { level?: string | null; section?: string | null }) => {
    const q = new URLSearchParams();
    const l = x.level === undefined ? level : x.level;
    const sec = x.section === undefined ? section?.id : x.section;
    if (l) q.set("level", l);
    if (sec) q.set("section", sec);
    const qs = q.toString();
    return `/subjects/${subject.id}${qs ? `?${qs}` : ""}`;
  };

  // The path: one step for each section in use, with all of its activities in order. Without steps, one lamp for each activity.
  const allItems = groups.flatMap((g) => g.items);
  const steps = sections.map((x) => ({ id: x.id, name: x.name, items: allItems.filter((i) => i.sectionId === x.id) }));
  const inStep = (sectionId: string | null) => steps.some((x) => x.id === sectionId);
  const stops = steps.length > 0 ? steps.map((x) => x.items.every((i) => i.done)) : allItems.map((i) => i.done);
  const lit = stops.flatMap((on, i) => (on ? [i] : []));
  const firstOpen = stops.indexOf(false);
  const at = firstOpen === -1 ? Math.max(stops.length - 1, 0) : firstOpen;

  const shownItems = shown.flatMap((g) => g.items);
  const stepNote = (x: (typeof steps)[number]) => {
    const total = x.items.length;
    if (!session) return total === 1 ? "1 activity" : `${total} activities`;
    const doneCount = x.items.filter((i) => i.done).length;
    return doneCount === total ? <span className={s.done}><Tick />All done</span> : `${doneCount} of ${total} done`;
  };
  const blocks = [
    ...steps.flatMap((x) => {
      const items = shownItems.filter((i) => i.sectionId === x.id);
      return items.length > 0 ? [{ id: `step-${x.id}`, title: x.name, step: true, note: stepNote(x), items }] : [];
    }),
    ...shown.flatMap((g) => {
      const items = g.items.filter((i) => !inStep(i.sectionId));
      return items.length > 0 ? [{ id: `${g.key}-h`, title: g.title, step: false, note: g.blurb, items }] : [];
    }),
  ];

  return (
    <main>
      {stops.length > 0 && (
        <QuizWay className={p.way} total={stops.length} at={at} lit={lit}>
          <span data-hero="" hidden />
        </QuizWay>
      )}
      <div className={p.page} data-under={stops.length > 0 ? "" : undefined}>
        <BackLink href="/subjects">All subjects</BackLink>
        <header className="mt-3">
          <h1 className={p.big}>{subject.name}</h1>
          {subject.description && <p className={p.lead}>{subject.description}</p>}
          {subject.skills.length > 0 && (
            <div className={s.skills}>
              <p>Skills you&apos;ll train: </p>
              <ul className={p.commas}>
                {subject.skills.map((k) => (
                  <li key={k.id}>{k.name}</li>
                ))}
              </ul>
            </div>
          )}
        </header>

        {(sections.length > 0 || levels.length > 1) && (
          <div className={s.filters}>
            {sections.length > 0 && (
              <nav aria-label="Filter by section" className={s.filter}>
                <span>Section</span>
                <Link href={href({ section: null })} aria-current={!section ? "page" : undefined}>
                  All
                </Link>
                {sections.map((x) => (
                  <Link key={x.id} href={href({ section: x.id })} aria-current={section?.id === x.id ? "page" : undefined}>
                    {x.name}
                    <small>{inUse.get(x.id)}</small>
                  </Link>
                ))}
              </nav>
            )}
            {levels.length > 1 && (
              <nav aria-label="Filter by level" className={s.filter}>
                <span>Level</span>
                <Link href={href({ level: null })} aria-current={!level ? "page" : undefined}>
                  All
                </Link>
                {levels.map((l) => (
                  <Link key={l} href={href({ level: l })} aria-current={level === l ? "page" : undefined}>
                    {l}
                  </Link>
                ))}
              </nav>
            )}
          </div>
        )}

        {groups.length === 0 ? (
          <div className={`${p.empty} mt-14`}>
            <p>The expert is still preparing activities for this subject.</p>
          </div>
        ) : shown.length === 0 ? (
          <div className={`${p.empty} mt-14`}>
            <p>
              Nothing matches both filters.{" "}
              <Link href={href({ level: null, section: null })} className={p.link}>
                Show everything
              </Link>
            </p>
          </div>
        ) : (
          blocks.map((b) => (
            <section key={b.id} aria-labelledby={b.id} className={p.part}>
              <div>
                <h2 id={b.id}>{b.title}</h2>
                <p className={p.note}>{b.note}</p>
              </div>
              <ul className={s.line}>
                {b.items.map((it) => {
                  const line = [b.step ? it.kind : null, ...it.meta, it.author && experts.length > 1 ? `by ${it.author.name}` : null]
                    .filter((x): x is string => !!x)
                    .join(", ");
                  return (
                    <li key={it.id} className={s.stop} data-done={it.done ? "" : undefined}>
                      <span className={s.dot} aria-hidden="true">
                        {it.done && <Tick />}
                      </span>
                      <Link href={it.href} className={s.hit}>
                        <span>
                          <h3>{it.title}</h3>
                          {line && <span className={p.small}>{line}</span>}
                          {it.skills.length > 0 && <span className={p.small}>Trains {it.skills.join(", ")}</span>}
                        </span>
                        {it.done ? <span className={s.done}>Done</span> : <Arrow />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}

        <section className={p.part} aria-labelledby="my-skills-h">
          <h2 id="my-skills-h">Your skills in {subject.name}</h2>
          <div>
            {!session ? (
              <>
                <p className={p.note}>Create a free account and your answers will build a skill chart you can watch grow.</p>
                <Link href="/signup" className={p.link}>
                  Join with just a username
                </Link>
              </>
            ) : progress && subject.skills.length > 0 ? (
              <SkillLights
                title={subject.name}
                skills={progress.skills.map((x) => ({ name: x.name, pct: x.pct, pctThen: x.pctThen, total: x.total }))}
              />
            ) : (
              <p className={p.note}>No answers yet. Finish any activity and your skills will appear here.</p>
            )}
          </div>
        </section>

        {experts.length > 0 && (
          <section className={p.part} aria-labelledby="experts-h">
            <div>
              <h2 id="experts-h">Taught by</h2>
              <p className={p.note}>
                The people who make {subject.name} here. Open one to see what they made, who they are, and to ask to learn with them.
              </p>
            </div>
            <ul className={p.rows}>
              {experts.map((e) => (
                <li key={e.id} className={p.row}>
                  <Link href={`/subjects/${subject.id}/experts/${e.username}`} className={p.hit}>
                    <Avatar name={e.name} username={e.username} size={52} />
                    <span className={p.text}>
                      <span className={p.name}>{e.name}</span>
                      {e.headline && <span className={p.small}>{e.headline}</span>}
                      <span className={p.small}>
                        {e.activityCount} {e.activityCount === 1 ? "activity" : "activities"}
                        {e.acceptingLearners ? "" : ", not taking learners right now"}
                      </span>
                    </span>
                    <Arrow />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={p.part} aria-labelledby="company-h">
          <h2 id="company-h">Prefer company?</h2>
          <div>
            <p>Find someone else learning {subject.name} and keep each other going.</p>
            <Link href={session ? "/buddies" : "/signup"} className={p.link} data-who="him">
              {session ? "Find a study buddy" : "Join to find a study buddy"}
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
