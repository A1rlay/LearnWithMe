import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";
import { SubjectsGrid } from "@/components/subjects/subjects-grid";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/session";
import { getMyOnlySubject, needsOnboarding } from "@/server/data/me";
import { getVisibleSubjects } from "@/server/data/subjects";

export default async function HomePage() {
  const [subjects, session] = await Promise.all([getVisibleSubjects(), getSession()]);
  if (session && (await needsOnboarding(session.userId))) redirect("/welcome");
  const mine = session ? await getMyOnlySubject(session.userId) : null;
  const firstName = session?.name.split(" ")[0];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-4 pb-24 pt-14 sm:px-6 sm:pt-20">
      {/* Hero */}
      <section className="flex flex-col items-start gap-6">
        <span className="chip border-accent-text/25 text-accent-text">
          <LogoMark size={14} /> Learn from people, not just content
        </span>
        <h1 className="max-w-3xl font-display text-5xl leading-[1.02] tracking-tight text-fg sm:text-7xl">
          {firstName ? (
            <>
              Welcome back, <span className="italic text-accent-text">{firstName}</span>.
              <br />
              What are we learning today?
            </>
          ) : (
            <>
              Learn <span className="italic text-accent-text">with</span> people who love
              teaching what they know.
            </>
          )}
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
          Every subject is taught by an expert. Practise with short videos, quizzes and speaking
          drills. Each one trains a specific skill, and your skill chart shows how you grow.
        </p>
        <div className="flex flex-wrap gap-3">
          {mine && (
            <Link href={`/subjects/${mine.id}`} className="btn btn-primary px-6 py-3">
              Continue {mine.name}
            </Link>
          )}
          <a href="#subjects" className={`btn ${mine ? "btn-ghost" : "btn-primary"} px-6 py-3`}>
            Browse subjects
          </a>
          {session ? (
            <Link href="/me" className="btn btn-ghost px-6 py-3">
              See my skills
            </Link>
          ) : (
            <Link href="/signup" className="btn btn-ghost px-6 py-3">
              Join free with just a username
            </Link>
          )}
        </div>
      </section>

      {/* Subjects — the front door */}
      <section id="subjects" aria-labelledby="subjects-h" className="flex scroll-mt-24 flex-col gap-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Subjects</p>
            <h2 id="subjects-h" className="mt-2 font-display text-4xl text-fg">Pick something to learn</h2>
          </div>
          <p className="hidden text-sm text-subtle sm:block">
            {subjects.length} subject{subjects.length === 1 ? "" : "s"} with an expert
          </p>
        </div>

        <SubjectsGrid subjects={subjects} headingLevel="h3" />
      </section>

      {/* How it works — the pedagogy, in plain words */}
      <section aria-labelledby="how-h" className="flex flex-col gap-6">
        <h2 id="how-h" className="eyebrow">How it works</h2>
        <ol className="stagger grid gap-4 sm:grid-cols-3">
          {[
            ["Pick a subject", "Each one is taught by an expert who builds its activities."],
            ["Practise a skill", "Every activity says which skills it trains, so you know why you're doing it."],
            ["Find study buddies", "Learn alongside people studying the same things, and watch your skill chart grow."],
          ].map(([title, body], i) => (
            <li key={title} className="card flex flex-col gap-2 p-5">
              <span className="font-mono text-xs text-subtle">0{i + 1}</span>
              <p className="font-semibold text-fg">{title}</p>
              <p className="text-sm text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
