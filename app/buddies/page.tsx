import Link from "next/link";

import { Avatar } from "@/components/people/avatar";
import { InviteButton } from "@/components/people/invite-button";
import { ReportForm } from "@/components/people/report-form";
import { WeekBands } from "@/components/progress/week-bands";
import { Notice } from "@/components/ui/notice";
import p from "@/components/ui/page.module.css";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireSession } from "@/lib/auth";
import { activityLabel, getWeekProgress } from "@/server/data/activity";
import { getMyConnections, getSuggestions } from "@/server/data/buddies";
import { getMe } from "@/server/data/me";
import {
  acceptAction,
  blockAction,
  cancelAction,
  declineAction,
  requestBuddyAction,
} from "./actions";
import b from "./buddies.module.css";

export const metadata = { title: "Study buddies" };

type Props = { searchParams: Promise<{ notice?: string }> };

export default async function BuddiesPage({ searchParams }: Props) {
  const session = await requireSession();
  const { userId } = session;
  const { notice } = await searchParams;
  const [me, suggestions, conn] = await Promise.all([getMe(userId), getSuggestions(userId), getMyConnections(userId)]);
  // Weekly progress is shared only between accepted buddies.
  const week = await getWeekProgress([userId, ...conn.buddies.map((c) => c.user.id)]);
  const mine = week.get(userId) ?? { done: 0, goal: 3, lastActiveAt: null };
  const together = conn.buddies.reduce(
    (acc, c) => {
      const w = week.get(c.user.id);
      return w ? { done: acc.done + Math.min(w.done, w.goal), goal: acc.goal + w.goal } : acc;
    },
    { done: Math.min(mine.done, mine.goal), goal: mine.goal },
  );
  const left = together.goal - together.done;

  return (
    <main className={p.page}>
      <header>
        <h1 className={p.big}>Learning is easier together.</h1>
        <p className={p.lead}>
          Find people learning the same subjects. Send a request. Once they accept, you can message each other
          here, see each other&apos;s Discord, and cheer each other on toward your weekly goals.
        </p>
        <div className={p.acts}>
          <InviteButton className="btn btn-ghost" />
        </div>
      </header>

      <div className="mt-6 empty:hidden">
        <Notice text={notice} />
      </div>

      {!me?.lookingForBuddies && (
        <div className={`${p.empty} mt-10`}>
          <p>You&apos;re not visible to other learners yet</p>
          <p>Turn on “Show me to study buddies” and pick your subjects on your Me page to see suggestions.</p>
          <Link href="/me" className="btn btn-primary">Set up my profile</Link>
        </div>
      )}

      {conn.incoming.length > 0 && (
        <section className={p.part} aria-labelledby="incoming-h">
          <div>
            <h2 id="incoming-h">Requests for you</h2>
            <p className={p.note}>{`${conn.incoming.length} new ${conn.incoming.length === 1 ? "request" : "requests"}`}</p>
          </div>
          <ul className={p.rows}>
            {conn.incoming.map((c) => (
              <li key={c.id} className={`${p.row} ${b.ask}`}>
                <PersonHeader user={c.user} />
                {c.ask?.iAmExpert ? (
                  <div className={b.wish}>
                    <p>Wants to learn {c.ask.subject} with you</p>
                    {c.ask.note && <p>{c.ask.note}</p>}
                  </div>
                ) : (
                  c.user.bio && <p className={b.bio}>{c.user.bio}</p>
                )}
                <div className={b.acts}>
                  <form action={acceptAction.bind(null, c.id)}>
                    <SubmitButton className="btn btn-primary">Accept</SubmitButton>
                  </form>
                  <form action={declineAction.bind(null, c.id)}>
                    <SubmitButton className="btn btn-ghost">Decline</SubmitButton>
                  </form>
                  <div>
                    <form action={blockAction.bind(null, c.user.id)}>
                      <button type="submit" className={p.quiet}>Block</button>
                    </form>
                    <ReportForm reportedId={c.user.id} back="/buddies" />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {conn.buddies.length > 0 && (
        <section className={p.part} aria-labelledby="week-h">
          <h2 id="week-h">This week, together</h2>
          <div>
            <p className={b.say}>
              <span className="sr-only">{`Together ${together.done} of ${together.goal} activities this week. `}</span>
              {together.done >= together.goal
                ? "Everyone hit their goal. Nice work."
                : `${left} more ${left === 1 ? "activity" : "activities"} between you and your buddies to hit everyone's goal.`}
            </p>
            <ul className={`${p.rows} ${b.people}`} aria-label="Your buddies">
              <li className={`${p.row} ${b.person}`}>
                <Avatar name={session.name} username={session.username} size={44} mine />
                <div>
                  <p className={b.name} data-who="me">You</p>
                  <Link href="/me#goal" className={p.quiet}>Change my goal</Link>
                </div>
                <WeekBands done={mine.done} goal={mine.goal} who="me" />
              </li>
              {conn.buddies.map((c) => {
                const w = week.get(c.user.id);
                return (
                  <li key={c.id} className={p.row}>
                    <Link href={`/messages/${c.id}`} className={`${p.hit} ${b.person}`}>
                      <Avatar name={c.user.name} username={c.user.username} size={44} buddy />
                      <span className={p.text}>
                        <span className={b.name} data-who="him">{c.user.name}</span>
                        <span className={p.small}>
                          @{c.user.username}
                          {c.user.discordHandle ? `, Discord ${c.user.discordHandle}` : ""}
                        </span>
                        <span className={p.small}>
                          {activityLabel(w?.lastActiveAt ?? null)}
                          {c.unread > 0 && (
                            <span className={b.new}>{`, ${c.unread} new ${c.unread === 1 ? "message" : "messages"}`}</span>
                          )}
                        </span>
                      </span>
                      {w && <WeekBands done={w.done} goal={w.goal} who="him" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className={p.acts}>
              <Link href="/subjects" className="btn btn-primary">Do an activity</Link>
            </div>
          </div>
        </section>
      )}

      {me?.lookingForBuddies && (
        <section className={p.part} aria-labelledby="suggest-h">
          <div>
            <h2 id="suggest-h">People you might learn with</h2>
            <p className={p.note}>Ranked by shared subjects, then shared interests.</p>
          </div>
          {suggestions.length === 0 ? (
            <div className={p.empty}>
              <p>No one new to suggest yet</p>
              <p>
                The fastest way to get a study buddy is to bring one. Send a friend the link, then add each other here.
                You can also add more subjects or interests on your{" "}
                <Link href="/me" className={p.link}>Me page</Link>.
              </p>
              <div>
                <InviteButton />
              </div>
            </div>
          ) : (
            <ul className={p.rows}>
              {suggestions.map((s) => {
                const shared = [...s.sharedSubjects, ...s.sharedInterests];
                return (
                  <li key={s.id} className={`${p.row} ${b.meet}`}>
                    <PersonHeader user={s} />
                    <div>
                      {shared.length > 0 && (
                        <p className={b.shared}>
                          In common: <b>{shared.join(", ")}</b>
                        </p>
                      )}
                      {s.bio && <p className={`${b.bio} line-clamp-3`}>{s.bio}</p>}
                      {s.interests.length > 0 && (
                        <ul aria-label="Interests" className={`${p.small} ${p.commas}`}>
                          {s.interests.map((i) => (
                            <li key={i} data-shared={s.sharedInterests.includes(i) ? "" : undefined}>{i}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <form action={requestBuddyAction.bind(null, s.id)}>
                      <SubmitButton className="btn btn-primary">Send buddy request</SubmitButton>
                    </form>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {conn.outgoing.length > 0 && (
        <section className={p.part} aria-labelledby="out-h">
          <h2 id="out-h">Waiting for an answer</h2>
          <ul className={p.rows}>
            {conn.outgoing.map((c) => (
              <li key={c.id} className={`${p.row} ${p.body}`}>
                <Avatar name={c.user.name} username={c.user.username} size={44} />
                <span className={p.text}>
                  <span className={p.name}>{c.user.name}</span>
                  <span className={p.small}>@{c.user.username}</span>
                  {c.ask && !c.ask.iAmExpert && <span className={p.small}>Asked to learn {c.ask.subject}</span>}
                </span>
                <form action={cancelAction.bind(null, c.id)}>
                  <button type="submit" className={p.quiet}>Cancel request</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function PersonHeader({ user }: { user: { name: string; username: string; subjects: string[] } }) {
  return (
    <div className={b.who}>
      <Avatar name={user.name} username={user.username} size={44} />
      <div>
        <Link href={`/u/${user.username}`}>{user.name}</Link>
        <p className={p.small}>
          @{user.username}
          {user.subjects.length > 0 ? `, learning ${user.subjects.join(", ")}` : ""}
        </p>
      </div>
    </div>
  );
}
