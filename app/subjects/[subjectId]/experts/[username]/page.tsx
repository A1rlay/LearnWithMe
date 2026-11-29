import Link from "next/link";
import { notFound } from "next/navigation";

import { Avatar } from "@/components/people/avatar";
import { BackLink } from "@/components/ui/nav-link";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { isStaffViewer } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { connectionWith } from "@/server/data/buddies";
import { getDoneActivityIds } from "@/server/data/activity-done";
import { getExpertPage, NOTE_LEN } from "@/server/data/experts";
import { learningRequestAction } from "./actions";

type Props = {
  params: Promise<{ subjectId: string; username: string }>;
  searchParams: Promise<{ notice?: string }>;
};

const STATUS = {
  PLANNED: { label: "Planned", dot: "bg-subtle" },
  ACTIVE: { label: "In progress", dot: "bg-series-now" },
  DONE: { label: "Done", dot: "bg-series-then" },
} as const;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

async function load(subjectId: string, username: string) {
  return getExpertPage(subjectId, decodeURIComponent(username), await isStaffViewer());
}

export async function generateMetadata({ params }: Props) {
  const { subjectId, username } = await params;
  const e = await load(subjectId, username);
  return { title: e ? `${e.user.name} · ${e.subject.name}` : "Expert" };
}

export default async function ExpertPage({ params, searchParams }: Props) {
  const { subjectId, username } = await params;
  const { notice } = await searchParams;
  const [e, session] = await Promise.all([load(subjectId, username), getSession()]);
  if (!e) notFound();

  const [conn, done] = session
    ? await Promise.all([connectionWith(session.userId, e.user.id), getDoneActivityIds(session.userId, e.subject.id)])
    : [null, new Set<string>()];
  const about = e.about ?? e.user.bio;
  const first = e.user.name.split(/\s+/)[0] || e.user.name;

  const groups = [
    {
      key: "videos",
      title: "Video lessons",
      items: e.topics.map((t) => ({
        id: t.id,
        href: `/topics/${t.id}`,
        sectionId: t.sectionId,
        title: t.title,
        meta: [t.level, plural(t._count.videos, "video")].filter(Boolean).join(" · "),
        skills: t.skills.map((k) => k.skill.name),
      })),
    },
    {
      key: "quizzes",
      title: "Quizzes",
      items: e.quizzes.map((t) => ({
        id: t.id,
        href: `/question-maker/${t.id}`,
        sectionId: t.sectionId,
        title: t.title,
        meta: [t.level, plural(t._count.questions, "question")].filter(Boolean).join(" · "),
        skills: t.skills.map((k) => k.skill.name),
      })),
    },
    {
      key: "spelling",
      title: "Sounds & spelling",
      items: e.sets.map((s) => ({
        id: s.id,
        href: `/spell-right/${s.id}/play`,
        sectionId: s.sectionId,
        title: s.title,
        meta: [s.level, s.mode === "TERMINATION" ? "Listening" : "Speaking", plural(s._count.words, "word")].filter(Boolean).join(" · "),
        skills: s.skills.map((k) => k.skill.name),
      })),
    },
  ].filter((g) => g.items.length > 0);
  const total = groups.reduce((n, g) => n + g.items.length, 0);

  // Roadmap: each step lists this expert's activities in that section, with the kind they are.
  const all = groups.flatMap((g) => g.items.map((it) => ({ ...it, kind: g.title })));
  const steps = e.roadmap.map((r, i) => {
    const items = all.filter((it) => it.sectionId === r.section.id).map((it) => ({ ...it, done: done.has(it.id) }));
    const doneCount = items.filter((it) => it.done).length;
    return {
      ...r.section,
      note: r.note,
      // A heading only where the stage changes, so steps in a row share one.
      stageHeading: r.stage && r.stage !== e.roadmap[i - 1]?.stage ? r.stage : null,
      items,
      doneCount,
      complete: items.length > 0 && doneCount === items.length,
    };
  });
  const roadmapItems = steps.reduce((n, st) => n + st.items.length, 0);
  const roadmapDone = steps.reduce((n, st) => n + st.doneCount, 0);
  // Where a signed-in learner should go next: the first step with activities left to do.
  const nextId = session && conn?.view !== "self" ? steps.find((st) => st.items.length > 0 && !st.complete)?.id : undefined;

  const reach = (() => {
    if (!session) {
      return (
        <div className="flex flex-col items-start gap-3 text-sm text-muted">
          <p>Create a free account to ask {first} to teach you.</p>
          <Link href="/signup" className="btn btn-primary px-4 py-2">Join with just a username</Link>
        </div>
      );
    }
    switch (conn?.view) {
      case "self":
        return (
          <div className="flex flex-col items-start gap-3 text-sm text-muted">
            <p>This is your expert page for {e.subject.name}. Learners see it like this.</p>
            <Link href={`/admin/subjects/${e.subject.id}#expert-page`} className="btn btn-ghost px-4 py-2">Edit in Studio</Link>
          </div>
        );
      case "buddy":
        return (
          <div className="flex flex-col items-start gap-3 text-sm text-muted">
            <p>You&apos;re connected with {first}.</p>
            <Link href={`/messages/${conn.id}`} className="btn btn-primary px-4 py-2">Message {first}</Link>
          </div>
        );
      case "waiting":
        return <p className="text-sm text-muted">Request sent. You can message each other once {first} accepts.</p>;
      case "incoming":
        return (
          <div className="flex flex-col items-start gap-3 text-sm text-muted">
            <p>{first} sent you a request.</p>
            <Link href="/buddies" className="btn btn-primary px-4 py-2">Answer it</Link>
          </div>
        );
      case "blocked":
        return <p className="text-sm text-muted">You blocked {first}. Unblock them on your Me page to reach out.</p>;
    }
    if (!e.acceptingLearners) {
      return <p className="text-sm text-muted">{first} isn&apos;t taking new learners right now. Their activities are still open to everyone.</p>;
    }
    return (
      <form action={learningRequestAction.bind(null, e.subject.id, e.user.username)} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-fg">What would you like to learn?</span>
          <textarea
            name="note"
            required
            rows={4}
            maxLength={NOTE_LEN}
            className="field"
            placeholder={`Hi ${first}, I'm a beginner in ${e.subject.name} and I'd like help with…`}
          />
        </label>
        <p className="text-xs text-subtle">
          {first} sees your name, your profile and this note. You can message each other once they accept.
        </p>
        <SubmitButton className="btn btn-primary self-start px-4 py-2" pendingLabel="Sending…">
          Ask to learn with {first}
        </SubmitButton>
      </form>
    );
  })();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-24 pt-10 sm:px-6">
      <BackLink href={`/subjects/${e.subject.id}`}>{e.subject.name}</BackLink>

      <Notice text={notice} />

      <div className="grid items-start gap-10 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-12">
          <header className="flex flex-col gap-4">
            <p className="eyebrow">{e.subject.name} expert</p>
            <div className="flex items-center gap-5">
              <Avatar name={e.user.name} username={e.user.username} size={72} />
              <div className="min-w-0">
                <h1 className="font-display text-5xl leading-none tracking-tight text-fg sm:text-6xl">{e.user.name}</h1>
                <p className="mt-2 text-sm text-subtle">@{e.user.username}</p>
              </div>
            </div>
            {e.headline && <p className="max-w-xl text-lg text-muted">{e.headline}</p>}
            <p className="flex items-center gap-2 text-xs text-subtle">
              <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-success" />
              Expert checked by LearnWithMe
            </p>
          </header>

          {about && (
            <section aria-labelledby="about-h" className="flex flex-col gap-3">
              <h2 id="about-h" className="font-display text-3xl text-fg">About</h2>
              <p className="max-w-2xl whitespace-pre-line text-muted">{about}</p>
            </section>
          )}

          {e.qualifications.length > 0 && (
            <section aria-labelledby="quals-h" className="flex flex-col gap-3">
              <h2 id="quals-h" className="font-display text-3xl text-fg">Qualifications</h2>
              <ul className="flex flex-col gap-2">
                {e.qualifications.map((q, i) => (
                  <li key={i} className="flex items-start gap-3 text-fg">
                    <span aria-hidden="true" className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-accent-text" />
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {steps.length > 0 && (
            <section aria-labelledby="roadmap-h" className="flex flex-col gap-6">
              <div>
                <h2 id="roadmap-h" className="font-display text-3xl text-fg">Roadmap</h2>
                <p className="mt-1 text-sm text-muted">
                  How {first} takes you through {e.subject.name}, step by step.
                  {session && conn?.view !== "self" && roadmapItems > 0 && ` You've done ${roadmapDone} of ${roadmapItems} activities on it.`}
                </p>
              </div>
              <ol className="relative flex flex-col">
                {steps.map((st, i) => {
                  const isNext = st.id === nextId;
                  return (
                    <li key={st.id} className="flex flex-col">
                      {st.stageHeading && (
                        <p className={`eyebrow pb-4 ${i > 0 ? "pt-2" : ""}`}>{st.stageHeading}</p>
                      )}
                      <div className={`relative grid grid-cols-[2.25rem_1fr] gap-4 ${i < steps.length - 1 ? "pb-8" : ""}`}>
                        {i < steps.length - 1 && (
                          <span
                            aria-hidden="true"
                            className={`absolute bottom-0 left-[1.125rem] top-9 w-px -translate-x-1/2 ${st.complete ? "bg-accent-text/60" : "bg-line-strong"}`}
                          />
                        )}
                        <span
                          className={`relative grid h-9 w-9 place-items-center rounded-full border text-sm font-semibold tabular-nums ${
                            st.complete
                              ? "border-accent bg-accent text-on-accent"
                              : isNext
                                ? "border-accent-text bg-canvas text-accent-text"
                                : "border-line-strong bg-canvas text-fg"
                          }`}
                        >
                          {st.complete ? <span aria-label="Done">✓</span> : i + 1}
                        </span>
                        <div className="flex min-w-0 flex-col gap-2 pt-1.5">
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <h3 className="font-semibold text-fg">{st.name}</h3>
                            {session && st.items.length > 0 && (
                              <span className="text-xs text-subtle tabular-nums">
                                {st.doneCount} of {st.items.length} done
                              </span>
                            )}
                            {isNext && (
                              <span className="chip border-accent-text/60 text-accent-text">
                                {roadmapDone === 0 ? "Start here" : "Continue here"}
                              </span>
                            )}
                          </div>
                          {st.description && <p className="text-sm text-muted">{st.description}</p>}
                          {st.note && (
                            <p className="border-l-2 border-line-strong pl-3 text-sm italic text-muted">{st.note}</p>
                          )}
                          {st.items.length > 0 ? (
                            <ul className="mt-1 flex flex-col gap-1.5">
                              {st.items.map((it) => (
                                <li key={it.id}>
                                  <Link href={it.href} className="group flex items-baseline gap-2 text-sm">
                                    <span
                                      aria-hidden="true"
                                      className={`w-3 shrink-0 text-center text-xs ${it.done ? "text-success" : "text-subtle"}`}
                                    >
                                      {it.done ? "✓" : "○"}
                                    </span>
                                    <span className={`group-hover:text-accent-text group-hover:underline ${it.done ? "text-muted" : "text-fg"}`}>
                                      {it.title}
                                    </span>
                                    <span className="text-xs text-subtle">
                                      {it.kind}
                                      {it.done && <span className="sr-only">, done</span>}
                                    </span>
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-subtle">No activities here yet.</p>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          <section aria-labelledby="made-h" className="flex flex-col gap-6">
            <div>
              <h2 id="made-h" className="font-display text-3xl text-fg">What {first} made</h2>
              <p className="mt-1 text-sm text-muted">
                {total === 0 ? `Nothing here yet in ${e.subject.name}.` : `${plural(total, "activity", "activities")} in ${e.subject.name}.`}
              </p>
            </div>
            {groups.map((g) => (
              <div key={g.key} className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-fg">{g.title}</h3>
                <ul className="stagger grid gap-3 sm:grid-cols-2">
                  {g.items.map((it) => (
                    <li key={it.id}>
                      <Link href={it.href} className="card card-interactive group flex h-full flex-col gap-3 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <span className="font-semibold text-fg">{it.title}</span>
                          <span aria-hidden="true" className="text-subtle transition-colors group-hover:text-accent-text">→</span>
                        </div>
                        <p className="text-xs text-subtle">{it.meta}</p>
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
              </div>
            ))}
          </section>

          {e.user.projects.length > 0 && (
            <section aria-labelledby="projects-h" className="flex flex-col gap-4">
              <h2 id="projects-h" className="font-display text-3xl text-fg">Projects</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {e.user.projects.map((p) => (
                  <li key={p.id} className="card flex flex-col gap-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-fg">
                        {p.url ? (
                          <a href={p.url} target="_blank" rel="noopener noreferrer nofollow ugc" className="hover:text-accent-text hover:underline">
                            {p.title}
                          </a>
                        ) : (
                          p.title
                        )}
                      </h3>
                      <span className="flex shrink-0 items-center gap-1.5 text-xs text-subtle">
                        <span aria-hidden="true" className={`inline-block h-2 w-2 rounded-full ${STATUS[p.status].dot}`} />
                        {STATUS[p.status].label}
                      </span>
                    </div>
                    {p.description && <p className="text-sm text-muted">{p.description}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside aria-labelledby="reach-h" className="card order-first flex flex-col gap-4 p-5 lg:sticky lg:top-20 lg:order-none">
          <h2 id="reach-h" className="text-sm font-semibold text-fg">Learn with {first}</h2>
          {reach}
        </aside>
      </div>
    </main>
  );
}
