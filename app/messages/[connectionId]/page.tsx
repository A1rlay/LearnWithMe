import Link from "next/link";
import { notFound } from "next/navigation";

import { blockAction, endBuddyAction } from "@/app/buddies/actions";
import { Avatar } from "@/components/people/avatar";
import { ReportForm } from "@/components/people/report-form";
import { BackLink } from "@/components/ui/nav-link";
import { Notice } from "@/components/ui/notice";
import p from "@/components/ui/page.module.css";
import { requireSession } from "@/lib/auth";
import { getThread } from "@/server/data/buddies";

import m from "../messages.module.css";
import { AutoRefresh, Composer, ScrollAnchor } from "./live";

type Props = {
  params: Promise<{ connectionId: string }>;
  searchParams: Promise<{ notice?: string }>;
};

export const metadata = { title: "Messages" };

const time = (d: Date) => d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function ThreadPage({ params, searchParams }: Props) {
  const { userId } = await requireSession();
  const { connectionId } = await params;
  const { notice } = await searchParams;
  const thread = await getThread(userId, connectionId);
  if (!thread) notFound();
  const { peer, connection, messages } = thread;
  const accepted = connection.status === "ACCEPTED";
  const back = `/messages/${connectionId}`;

  return (
    <main className={p.column}>
      <BackLink href="/messages">Messages</BackLink>
      <div className="mt-3 empty:hidden">
        <Notice text={notice} />
      </div>

      <header className={m.head}>
        <Avatar name={peer.name} username={peer.username} size={56} buddy={accepted} />
        <div className={m.who}>
          <h1>{peer.name}</h1>
          <p>
            @{peer.username}
            {peer.subjects.length > 0 ? `, learning ${peer.subjects.join(", ")}` : ""}
          </p>
          {peer.discordHandle && (
            <p>
              Discord: <span className="select-all font-mono text-fg">{peer.discordHandle}</span>
            </p>
          )}
        </div>
        <div className={m.acts}>
          {accepted && (
            <form action={endBuddyAction.bind(null, connectionId)}>
              <button type="submit" className={p.quiet}>End buddy</button>
            </form>
          )}
          <form action={blockAction.bind(null, peer.id)}>
            <button type="submit" className={p.quiet}>Block</button>
          </form>
          <ReportForm reportedId={peer.id} back={back} />
        </div>
      </header>

      {!accepted && (
        <p className={m.closed}>
          {connection.view === "waiting"
            ? "Your request is waiting. You can message each other once it's accepted."
            : connection.view === "incoming"
              ? "Accept the request on the Buddies page to start talking."
              : "This conversation is closed. Messages are kept read-only."}
        </p>
      )}

      <section aria-label="Conversation" aria-live="polite" tabIndex={0} className={m.talk}>
        {messages.length === 0 ? (
          <p className={m.hello}>
            {accepted ? (
              <>Say hi! Tell {peer.name.split(" ")[0]} what you&apos;re studying and when you like to practise.</>
            ) : (
              "No messages yet."
            )}
          </p>
        ) : (
          messages.map((msg) => {
            const mine = msg.senderId === userId;
            return (
              <div key={msg.id} className={`${m.msg} animate-enter`} data-mine={mine ? "" : undefined}>
                <p>{msg.body}</p>
                <div>
                  <time dateTime={msg.createdAt.toISOString()}>{time(msg.createdAt)}</time>
                  {mine && msg.readAt && <span>Seen</span>}
                  {!mine && <ReportForm reportedId={peer.id} messageId={msg.id} back={back} label="Report message" />}
                </div>
              </div>
            );
          })
        )}
        <ScrollAnchor count={messages.length} />
      </section>

      {accepted ? (
        <>
          <Composer connectionId={connectionId} />
          <AutoRefresh />
        </>
      ) : (
        <Link href="/buddies" className="btn btn-ghost">
          Go to Buddies
        </Link>
      )}
    </main>
  );
}
