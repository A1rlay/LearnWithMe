import Link from "next/link";
import { notFound } from "next/navigation";

import { requestBuddyAction } from "@/app/buddies/actions";
import { Avatar } from "@/components/people/avatar";
import { PracticeHeatmap } from "@/components/profile/practice-heatmap";
import { ProjectCard } from "@/components/profile/project-card";
import { ProjectForm } from "@/components/profile/project-form";
import { SkillLights } from "@/components/progress/skill-lights";
import { WeekBands } from "@/components/progress/week-bands";
import p from "@/components/ui/page.module.css";
import { SubmitButton } from "@/components/ui/submit-button";
import { ROLE_LABEL } from "@/lib/roles";
import { getSession } from "@/lib/session";
import { getUserRole } from "@/server/data/subjects";
import { getWeekProgress } from "@/server/data/activity";
import { getPickableSubjects } from "@/server/data/me";
import {
  buddyCount,
  canViewProfile,
  completedActivityCount,
  getPracticeDays,
  getProfileByUsername,
  getRecentActivity,
  MAX_PROJECTS,
  streaks,
} from "@/server/data/profile";
import { getSkillProgress } from "@/server/data/skill-progress";
import { prisma } from "@/server/db";

import u from "./profile.module.css";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props) {
  const { username } = await params;
  return { title: `@${username}` };
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;
  const session = await getSession();
  const profile = await getProfileByUsername(decodeURIComponent(username));
  if (!profile || !session) notFound();
  const role = (await getUserRole(session.userId)) ?? "STUDENT";
  if (!(await canViewProfile({ userId: session.userId, role }, profile))) notFound();

  const isMe = session.userId === profile.id;
  const [practice, recent, buddies, completed, skills, week, connection, pickable] = await Promise.all([
    getPracticeDays(profile.id, profile.timezone),
    getRecentActivity(profile.id),
    buddyCount(profile.id),
    completedActivityCount(profile.id),
    getSkillProgress(profile.id),
    getWeekProgress([profile.id]),
    isMe
      ? null
      : prisma.buddyConnection.findFirst({
          where: {
            ...(session.userId < profile.id
              ? { userAId: session.userId, userBId: profile.id }
              : { userAId: profile.id, userBId: session.userId }),
          },
          select: { id: true, status: true },
        }),
    isMe ? getPickableSubjects() : [],
  ]);
  const streak = streaks(practice.days, practice.today);
  const isBuddy = connection?.status === "ACCEPTED";
  const canRequest = !isMe && !isBuddy && profile.lookingForBuddies && !connection;
  const showActs = isMe || (isBuddy && connection) || canRequest;
  const thisWeek = week.get(profile.id) ?? { done: 0, goal: profile.weeklyGoal, lastActiveAt: null };
  const joined = profile.createdAt.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const charted = skills.filter((s) => s.skills.some((k) => k.pct !== null));

  const badges = [
    { on: completed >= 1, name: "First steps", hint: "Finished a first activity" },
    { on: streak.longest >= 7, name: "On a roll", hint: "Practised 7 days in a row" },
    { on: streak.longest >= 30, name: "Unstoppable", hint: "Practised 30 days in a row" },
    { on: buddies >= 1, name: "Study buddy", hint: "Has a study buddy" },
    { on: completed >= 25, name: "Regular", hint: "Finished 25 activities" },
    { on: profile.projects.some((project) => project.status === "DONE"), name: "Shipped it", hint: "Finished a learning project" },
  ];
  const earned = badges.filter((b) => b.on);

  return (
    <main className={`${p.page} ${u.cols}`}>
      <aside>
        <div className={u.face}>
          <Avatar name={profile.name} username={profile.username} size={96} mine={isMe} buddy={isBuddy} />
          <div>
            <h1>{profile.name}</h1>
            <p>@{profile.username}</p>
          </div>
        </div>

        {profile.bio && <p className={u.bio}>{profile.bio}</p>}

        {showActs && (
          <div className={u.acts}>
            {isMe ? (
              <>
                <Link href="/me#profile" className={p.link}>Edit profile</Link>
                <Link href="/me#settings" className={p.link}>Settings</Link>
              </>
            ) : isBuddy && connection ? (
              <Link href={`/messages/${connection.id}`} className="btn btn-primary">Message</Link>
            ) : (
              <form action={requestBuddyAction.bind(null, profile.id)}>
                <SubmitButton className="btn btn-primary">Send buddy request</SubmitButton>
              </form>
            )}
          </div>
        )}

        <ul className={u.facts}>
          <li><b>{buddies}</b> {buddies === 1 ? "buddy" : "buddies"}</li>
          <li>Joined {joined}</li>
          {profile.role !== "STUDENT" && <li>{ROLE_LABEL[profile.role]}</li>}
          {(isMe || isBuddy) && profile.discordHandle && (
            <li>Discord <b>{profile.discordHandle}</b></li>
          )}
        </ul>

        {profile.learning.length > 0 && (
          <section aria-labelledby="learning-h" className={u.side}>
            <h2 id="learning-h">Learning</h2>
            <ul className={p.commas}>
              {profile.learning.map((l) => (
                <li key={l.subject.id}>
                  <Link href={`/subjects/${l.subject.id}`}>{l.subject.name}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {profile.interests.length > 0 && (
          <section aria-labelledby="interests-h" className={u.side}>
            <h2 id="interests-h">Interests</h2>
            <ul className={p.commas}>
              {profile.interests.map((i) => <li key={i}>{i}</li>)}
            </ul>
          </section>
        )}

        <section aria-labelledby="badges-h" className={u.side}>
          <h2 id="badges-h">Achievements</h2>
          {earned.length === 0 ? (
            <p className={p.small}>{isMe ? "Finish your first activity to earn one." : "None yet."}</p>
          ) : (
            <ul className={u.won}>
              {earned.map((b) => (
                <li key={b.name}>
                  <span aria-hidden="true">★</span>
                  <span>
                    {b.name}
                    <small>{b.hint}</small>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>

      <div>
        <dl className={u.stats}>
          <Stat label="Current streak" value={`${streak.current} ${streak.current === 1 ? "day" : "days"}`}>
            {streak.current > 0 && !streak.practicedToday && isMe ? "Practise today to keep it" : streak.practicedToday ? "Practised today" : null}
          </Stat>
          <Stat label="Longest streak" value={`${streak.longest} ${streak.longest === 1 ? "day" : "days"}`} />
          <Stat label="Activities finished" value={String(completed)} />
          <div>
            <dt>This week</dt>
            <dd data-week="">
              <WeekBands done={thisWeek.done} goal={thisWeek.goal} who={isMe ? "me" : "him"} />
            </dd>
          </div>
        </dl>

        <section aria-labelledby="projects-h" className={u.block}>
          <div className={u.bar}>
            <h2 id="projects-h">Learning projects</h2>
            {isMe && <span>{profile.projects.length} / {MAX_PROJECTS}</span>}
          </div>
          {profile.projects.length > 0 ? (
            <ul className={p.rows}>
              {profile.projects.map((project) => (
                <ProjectCard key={project.id} p={project} editable={isMe} subjects={pickable} />
              ))}
            </ul>
          ) : (
            <p className={p.small}>No projects yet.</p>
          )}
          {isMe && profile.projects.length < MAX_PROJECTS && (
            <details className={u.add}>
              <summary className={p.link}>
                {profile.projects.length === 0 ? "Pin your first learning project" : "Add a project"}
              </summary>
              <p>
                Something you&apos;re working toward: an exam, a book in another language, a song on the guitar.
              </p>
              <div><ProjectForm subjects={pickable} /></div>
            </details>
          )}
        </section>

        <section aria-labelledby="practice-h" className={u.block}>
          <h2 id="practice-h">Practice calendar</h2>
          <div><PracticeHeatmap days={practice.days} today={practice.today} /></div>
        </section>

        {charted.length > 0 && (
          <section aria-labelledby="skills-h" className={u.block}>
            <h2 id="skills-h">Skills</h2>
            <div>
              {charted.map((s) => (
                <div key={s.subjectId} className={u.subject}>
                  <h3>{s.subjectName}</h3>
                  <SkillLights
                    level="h4"
                    title={s.subjectName}
                    skills={s.skills.map((k) => ({ name: k.name, pct: k.pct, pctThen: k.pctThen, total: k.total }))}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="recent-h" className={u.block}>
          <h2 id="recent-h">Recent activity</h2>
          {recent.length === 0 ? (
            <p>
              {isMe ? (
                <>Nothing yet. <Link href="/subjects" className={p.link}>Pick an activity</Link>.</>
              ) : (
                "Nothing yet."
              )}
            </p>
          ) : (
            <ol className={u.recent}>
              {recent.map((r, i) => (
                <li key={i}>
                  <p>
                    Finished {r.kind === "Video" ? "the video" : r.kind === "Quiz" ? "the quiz" : "the sounds set"}{" "}
                    <Link href={r.href}>{r.title}</Link> in {r.subject}
                  </p>
                  <time>
                    {new Date(r.at).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                  </time>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </main>
  );
}

function Stat({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
      {children && <dd data-more="">{children}</dd>}
    </div>
  );
}
