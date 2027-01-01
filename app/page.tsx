import { LearnerHome } from "@/components/home/learner-home";
import { VisitorTop } from "@/components/home/visitor-top";
import v from "@/components/home/visitor.module.css";
import { SubjectsGrid } from "@/components/subjects/subjects-grid";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/session";
import { needsOnboarding } from "@/server/data/me";
import { getToday } from "@/server/data/today";
import { getVisibleSubjects } from "@/server/data/subjects";

export default async function HomePage() {
  const session = await getSession();
  if (session && (await needsOnboarding(session.userId))) redirect("/welcome");
  if (session) return <LearnerHome today={await getToday(session.userId)} name={session.name} />;
  const subjects = await getVisibleSubjects();

  return (
    <main>
      <VisitorTop />

      <section id="subjects" aria-labelledby="subjects-h" className={v.subjects}>
        <div>
          <h2 id="subjects-h">Pick something to learn</h2>
          {subjects.length > 0 && (
            <p className={v.note}>
              {subjects.length} subject{subjects.length === 1 ? "" : "s"} with an expert
            </p>
          )}
        </div>
        <SubjectsGrid subjects={subjects} headingLevel="h3" />
      </section>

      <section aria-labelledby="how-h" className={v.how}>
        <div>
          <h2 id="how-h">How it works</h2>
        </div>
        <ol>
          {[
            ["Pick a subject", "Each one is taught by an expert who builds its activities."],
            ["Practise a skill", "Every activity says which skills it trains, so you know why you're doing it."],
            ["Find study buddies", "Learn alongside people studying the same things, and watch your skills grow."],
          ].map(([title, body]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
