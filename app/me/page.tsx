import Link from "next/link";
import { redirect } from "next/navigation";

import { Avatar } from "@/components/people/avatar";
import { SkillLights } from "@/components/progress/skill-lights";
import p from "@/components/ui/page.module.css";
import { requireSession } from "@/lib/auth";
import { ROLE_BADGE, ROLE_LABEL } from "@/lib/roles";
import { getMyBlocks, getMyConnections } from "@/server/data/buddies";
import { getMe, getPickableSubjects } from "@/server/data/me";
import { getSkillProgress } from "@/server/data/skill-progress";
import { unblockAction } from "./actions";
import e from "./settings.module.css";
import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";

export const metadata = { title: "Me" };

type Props = { searchParams: Promise<{ welcome?: string }> };

export default async function MePage({ searchParams }: Props) {
  const session = await requireSession();
  const { welcome } = await searchParams;
  const me = await getMe(session.userId);
  if (!me) redirect("/login");

  const [subjects, progress, connections, blocks] = await Promise.all([
    getPickableSubjects(),
    getSkillProgress(me.id),
    getMyConnections(me.id),
    getMyBlocks(me.id),
  ]);

  return (
    <main className={p.page}>
      {welcome && (
        <div role="status" className={e.hello}>
          <p>
            <strong>Welcome, @{me.username}!</strong>{" "}
            Pick the subjects you&apos;re learning and
            turn on “Show me to study buddies” to find people to learn with.
          </p>
          <Link href="/subjects" className="btn btn-ghost">Browse subjects</Link>
        </div>
      )}

      <header className={e.top}>
        <Avatar name={me.name} username={me.username} size={72} mine />
        <div>
          <h1 className={p.title}>
            {me.name}
            {me.role !== "STUDENT" && <span className={`chip ${e.role} ${ROLE_BADGE[me.role]}`}>{ROLE_LABEL[me.role]}</span>}
          </h1>
          <p>@{me.username}</p>
        </div>
        <nav aria-label="Your pages">
          <Link href={`/u/${me.username}`} className={p.link}>View my profile</Link>
          <Link href="/buddies" className={p.link}>
            {connections.buddies.length} {connections.buddies.length === 1 ? "buddy" : "buddies"}
            {connections.incoming.length > 0 && (
              <span className={`${p.count} ml-2`}>{connections.incoming.length} new</span>
            )}
          </Link>
          <Link href="/messages" className={p.link}>Messages</Link>
        </nav>
      </header>

      {/* Profile */}
      <section id="profile" aria-labelledby="profile-h" className={p.part}>
        <h2 id="profile-h">Your profile</h2>
        <ProfileForm
          me={{
            name: me.name,
            bio: me.bio,
            interests: me.interests,
            discordHandle: me.discordHandle,
            email: me.email,
            lookingForBuddies: me.lookingForBuddies,
            weeklyGoal: me.weeklyGoal,
            profileVisibility: me.profileVisibility,
            learning: me.learning.map((l) => l.subjectId),
          }}
          subjects={subjects}
        />
      </section>

      {/* Buddies at a glance */}
      <section aria-labelledby="buddies-h" className={p.part}>
        <div>
          <h2 id="buddies-h">Study buddies</h2>
          <Link href="/buddies" className={p.link} data-who="him">Find more</Link>
        </div>
        {connections.buddies.length === 0 ? (
          <p className={p.note}>
            {me.lookingForBuddies
              ? "No buddies yet. Send a request from the Buddies page."
              : "Turn on “Show me to study buddies” to find people learning the same things."}
          </p>
        ) : (
          <ul className={p.rows}>
            {connections.buddies.slice(0, 6).map((b) => (
              <li key={b.id} className={p.row}>
                <Link href={`/messages/${b.id}`} className={p.hit}>
                  <Avatar name={b.user.name} username={b.user.username} size={44} buddy />
                  <span className={p.text}>
                    <span className={p.name}>{b.user.name}</span>
                    <span className={p.small}>@{b.user.username}</span>
                  </span>
                  {b.unread > 0 && (
                    <span className={p.count}>
                      {b.unread}
                      <span className="sr-only"> unread</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Account */}
      <section id="settings" aria-labelledby="account-h" className={p.part}>
        <h2 id="account-h">Settings</h2>
        <div>
          <PasswordForm />
          {blocks.length > 0 && (
            <div className={e.blocked}>
              <h3>Blocked</h3>
              <ul>
                {blocks.map((b) => (
                  <li key={b.blocked.id}>
                    <span>@{b.blocked.username}</span>
                    <form action={unblockAction.bind(null, b.blocked.id)}>
                      <button type="submit" className={p.quiet}>Unblock</button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Skills */}
      <section aria-labelledby="skills-h" className={p.part}>
        <div>
          <h2 id="skills-h">My skills</h2>
          <p className={p.note}>% correct per skill, now vs 30 days ago.</p>
        </div>
        {progress.length === 0 ? (
          <div>
            <p className={p.note}>Finish an activity in any subject and your skills will appear here.</p>
            <Link href="/subjects" className={p.link}>Pick a subject</Link>
          </div>
        ) : (
          <div>
            {progress.map((s) => (
              <div key={s.subjectId} className={e.subject}>
                <header>
                  <h3>{s.subjectName}</h3>
                  <Link href={`/subjects/${s.subjectId}`} className={p.link}>Practise</Link>
                </header>
                <SkillLights
                  level="h4"
                  title={s.subjectName}
                  skills={s.skills.map((k) => ({ name: k.name, pct: k.pct, pctThen: k.pctThen, total: k.total }))}
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
