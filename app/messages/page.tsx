import Link from "next/link";

import { Avatar } from "@/components/people/avatar";
import p from "@/components/ui/page.module.css";
import { requireSession } from "@/lib/auth";
import { getMyConnections } from "@/server/data/buddies";

import m from "./messages.module.css";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  const { userId } = await requireSession();
  const { buddies, incoming, outgoing } = await getMyConnections(userId);
  const sorted = [...buddies].sort(
    (a, b) => (b.lastMessage?.createdAt.getTime() ?? 0) - (a.lastMessage?.createdAt.getTime() ?? 0),
  );

  return (
    <main className={p.column}>
      <h1 className={p.title}>Messages</h1>

      <div className="mt-8">
        {incoming.length > 0 && (
          <div className={m.asked}>
            <p>
              {incoming.length} buddy request{incoming.length === 1 ? "" : "s"} waiting for you
            </p>
            <Link href="/buddies" className={p.link} data-who="him">
              Review
            </Link>
          </div>
        )}

        {sorted.length === 0 ? (
          <div className={p.empty}>
            <p>No conversations yet</p>
            <p>
              {outgoing.length > 0
                ? `Waiting for ${outgoing.length === 1 ? outgoing[0].user.name : `${outgoing.length} people`} to accept your request. You can talk here as soon as they do.`
                : "When someone accepts your buddy request, you can talk here."}
            </p>
            {outgoing.length > 0 ? (
              <Link href="/subjects" className="btn btn-primary">
                Do an activity meanwhile
              </Link>
            ) : (
              <Link href="/buddies" className="btn btn-primary">
                Find study buddies
              </Link>
            )}
          </div>
        ) : (
          <ul className={p.rows}>
            {sorted.map((c) => {
              const lastIsTheirs = c.lastMessage ? c.lastMessage.senderId !== userId : false;
              return (
                <li key={c.id} className={p.row}>
                  <Link href={`/messages/${c.id}`} className={p.hit}>
                    <Avatar name={c.user.name} username={c.user.username} size={48} buddy />
                    <span className={p.text}>
                      <span className={p.name}>{c.user.name}</span>
                      <span className={m.last} data-new={c.unread > 0 && lastIsTheirs ? "" : undefined}>
                        {c.lastMessage
                          ? `${c.lastMessage.senderId === userId ? "You: " : ""}${c.lastMessage.body}`
                          : "Say hello"}
                      </span>
                    </span>
                    {c.lastMessage && (
                      <time className={m.when} dateTime={c.lastMessage.createdAt.toISOString()}>
                        {c.lastMessage.createdAt.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                      </time>
                    )}
                    {c.unread > 0 && (
                      <>
                        <span className={p.count}>{c.unread}</span>
                        <span className="sr-only"> unread</span>
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
