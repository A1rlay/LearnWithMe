import Link from "next/link";

import { editableSubjectIds, requireRole } from "@/lib/auth";
import { adminGetDashboardCounts } from "@/server/data/admin";
import { getActivationFunnel } from "@/server/data/activity";
import { adminGetSubjects } from "@/server/data/subjects";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default async function StudioOverviewPage() {
  const session = await requireRole("ADMIN", "TEACHER");
  const isAdmin = session.role === "ADMIN";
  const [counts, subjects, funnel] = await Promise.all([
    adminGetDashboardCounts(),
    adminGetSubjects(await editableSubjectIds(session)),
    isAdmin ? getActivationFunnel(30) : null,
  ]);

  const hidden = subjects.filter((s) => s.experts.length === 0);

  return (
    <div className="flex flex-col gap-10">
      <div>
        <p className="eyebrow">Studio</p>
        <h1 className="mt-2 font-display text-4xl text-fg sm:text-5xl">
          Welcome back, <span className="italic text-accent-text">{session.name.split(" ")[0]}</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          {isAdmin
            ? "Create subjects, invite experts, and keep an eye on what learners see."
            : "Build activities for your subjects and tag them with the skills they train."}
        </p>
      </div>

      {isAdmin && hidden.length > 0 && (
        <div role="status" className="card flex flex-wrap items-center justify-between gap-3 border-warning/30 p-5">
          <p className="text-sm text-fg">
            <span className="font-semibold text-warning">Hidden from learners:</span>{" "}
            {hidden.map((s) => s.name).join(", ")}: no expert assigned yet.
          </p>
          <Link href="/admin/subjects" className="btn btn-ghost">
            Assign experts
          </Link>
        </div>
      )}

      <section aria-labelledby="subjects-h" className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 id="subjects-h" className="text-sm font-semibold text-fg">
            {isAdmin ? "Subjects" : "Your subjects"}
          </h2>
          {isAdmin && (
            <Link href="/admin/subjects/new" className="btn btn-primary px-4 py-2">
              New subject
            </Link>
          )}
        </div>
        {subjects.length === 0 ? (
          <div className="card p-8 text-center text-sm text-muted">
            {isAdmin
              ? "No subjects yet. Create one, then assign an expert so learners can find it."
              : "You're not assigned to a subject yet. Ask the owner to add you as an expert."}
          </div>
        ) : (
          <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((s) => (
              <Link key={s.id} href={`/admin/subjects/${s.id}`} className="card card-interactive flex flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-2xl text-fg">{s.name}</h3>
                  {s.experts.length === 0 ? (
                    <span className="chip border-warning/30 text-warning">Hidden</span>
                  ) : (
                    <span className="chip border-success/30 text-success">Live</span>
                  )}
                </div>
                <p className="text-xs text-muted">
                  {[
                    plural(s._count.topics, "video topic"),
                    plural(s._count.qmTopics, "quiz", "quizzes"),
                    plural(s._count.spellRightSets, "spelling set"),
                    plural(s._count.skills, "skill"),
                  ].join(" · ")}
                </p>
                <p className="text-xs text-subtle">
                  {s.experts.length > 0 ? `Experts: ${s.experts.map((e) => e.user.name).join(", ")}` : "No experts"}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {funnel && <ActivationFunnel f={funnel} />}

      {isAdmin && (
        <section aria-labelledby="totals-h" className="flex flex-col gap-4">
          <h2 id="totals-h" className="text-sm font-semibold text-fg">
            Platform totals
          </h2>
          <dl className="stagger grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Subjects", counts.subjectCount],
              ["Videos", counts.videoCount],
              ["Quiz questions", counts.qmQuestionCount],
              ["People", counts.userCount],
            ].map(([label, n]) => (
              <div key={label} className="card p-4">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-1 font-mono text-2xl text-fg">{n}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}

function ActivationFunnel({ f }: { f: NonNullable<Awaited<ReturnType<typeof getActivationFunnel>>> }) {
  const pct = (n: number) => (f.signedUp === 0 ? "-" : `${Math.round((n / f.signedUp) * 100)}%`);
  const steps: [string, number, string, boolean?][] = [
    ["Signed up", f.signedUp, "New learner accounts"],
    ["Finished welcome", f.onboarded, "Picked subjects or skipped"],
    ["First activity", f.firstActivity7d, "Finished an activity within 7 days"],
    ["Reached out", f.reachedOut7d, "Sent or accepted a buddy request within 7 days"],
    ["Activated", f.activated, "Both of the above, within 7 days", true],
    ["Came back", f.returnedWeek2, "Finished an activity in their second week"],
  ];
  const hours = f.medianHoursToFirstActivity;
  const ttv = hours === null ? "-" : hours < 1 ? `${Math.max(1, Math.round(hours * 60))} min` : hours < 48 ? `${Math.round(hours)} h` : `${Math.round(hours / 24)} days`;
  return (
    <section aria-labelledby="funnel-h" className="flex flex-col gap-4">
      <div>
        <h2 id="funnel-h" className="text-sm font-semibold text-fg">New learners, last {f.windowDays} days</h2>
        <p className="mt-1 text-xs text-muted">
          The number to grow is <span className="text-fg">Activated</span>: they practised and found someone to learn with.
          Percentages are of everyone who signed up.
        </p>
      </div>
      <ol className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {steps.map(([label, n, hint, key]) => (
          <li key={label} className={`card flex flex-col gap-1 p-4 ${key ? "border-accent-text/40" : ""}`}>
            <span className={`text-xs ${key ? "font-semibold text-fg" : "text-muted"}`}>{label}</span>
            <span className="font-mono text-2xl text-fg">{n}</span>
            <span className="font-mono text-xs text-subtle">{label === "Signed up" ? "100%" : pct(n)}</span>
            <span className="mt-1 text-[11px] leading-snug text-subtle">{hint}</span>
          </li>
        ))}
      </ol>
      <dl className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <dt className="text-xs text-muted">Time to first activity (median)</dt>
          <dd className="mt-1 font-mono text-2xl text-fg">{ttv}</dd>
        </div>
        <div className="card p-4">
          <dt className="text-xs text-muted">Have a buddy (any time)</dt>
          <dd className="mt-1 font-mono text-2xl text-fg">{f.withBuddy} <span className="text-xs text-subtle">{pct(f.withBuddy)}</span></dd>
        </div>
        <div className={`card p-4 ${f.reportedOrBlocked > 0 ? "border-danger/40" : ""}`}>
          <dt className="text-xs text-muted">Guardrail: reported or blocked</dt>
          <dd className="mt-1 font-mono text-2xl text-fg">
            {f.reportedOrBlocked} <span className="text-xs text-subtle">{pct(f.reportedOrBlocked)}</span>
          </dd>
          <p className="mt-1 text-[11px] leading-snug text-subtle">
            If this climbs while Activated climbs, people are being pushed to reach out too hard.{" "}
            {f.reportedOrBlocked > 0 && <Link href="/admin/reports" className="text-accent-text hover:underline">Open reports</Link>}
          </p>
        </div>
      </dl>
    </section>
  );
}
