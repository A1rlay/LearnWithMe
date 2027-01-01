import { Prisma } from "@prisma/client";

import { pickBuddy, weekDates, type BuddyChoice, type Person, type Week } from "@/lib/today";
import { prisma } from "@/server/db";

export type TodayBuddy = {
  connectionId: string;
  person: Person;
  goal: number;
  visibility: "MEMBERS" | "BUDDIES" | "ONLY_ME";
  sharesSubject: boolean;
  lastMessage: { body: string; sentAt: Date; unread: boolean } | null;
};

type Candidate = BuddyChoice & {
  person: Person;
  goal: number;
  visibility: TodayBuddy["visibility"];
  subjects: Set<string>;
  lastMessage: TodayBuddy["lastMessage"];
};

const PERSON = Prisma.validator<Prisma.UserSelect>()({
  id: true,
  name: true,
  username: true,
  weeklyGoal: true,
  profileVisibility: true,
  learning: { select: { subjectId: true } },
});

/** Everyone `userId` has a Block row with, in either direction. */
export async function getBlockedIds(userId: string): Promise<Set<string>> {
  const rows = await prisma.block.findMany({
    where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
    select: { blockerId: true, blockedId: true },
  });
  return new Set(rows.map((r) => (r.blockerId === userId ? r.blockedId : r.blockerId)));
}

/**
 * Weeks (weekDates(today), Monday first) for several learners in one query.
 * `done` counts finished quiz, spelling and video runs; `practised` also counts video
 * checkpoint answers. Days are calendar dates in `timezone`.
 * Legacy tables store UTC in `timestamp`, so they are read AT TIME ZONE 'UTC' first.
 */
export async function getWeeks(
  users: { id: string; goal: number }[],
  timezone: string,
  today: string,
): Promise<Map<string, Week>> {
  const dates = weekDates(today);
  const out = new Map<string, Week>();
  if (users.length === 0) return out;
  const ids = users.map((u) => u.id);
  const first = dates[0];
  const last = dates[6];

  const rows = await prisma.$queryRaw<{ userId: string; day: string; done: number }[]>`
    WITH ev AS (
      SELECT q."userId", (q."completedAt" AT TIME ZONE 'UTC') AS at, true AS finished
        FROM "QMSession" q
       WHERE q."userId" = ANY(${ids}::text[]) AND q."completedAt" IS NOT NULL
      UNION ALL
      SELECT s."userId", (s."completedAt" AT TIME ZONE 'UTC'), true
        FROM "SpellRightSession" s
       WHERE s."userId" = ANY(${ids}::text[]) AND s."completedAt" IS NOT NULL
      UNION ALL
      SELECT p."userId", (p."completedAt" AT TIME ZONE 'UTC'), true
        FROM "VideoProgress" p
       WHERE p."userId" = ANY(${ids}::text[]) AND p."completedAt" IS NOT NULL
      UNION ALL
      SELECT a."userId", a."createdAt", false
        FROM "VideoAnswer" a
       WHERE a."userId" = ANY(${ids}::text[])
    )
    SELECT "userId",
           to_char((at AT TIME ZONE ${timezone})::date, 'YYYY-MM-DD') AS day,
           count(*) FILTER (WHERE finished)::int AS done
      FROM ev
     WHERE (at AT TIME ZONE ${timezone})::date BETWEEN ${first}::date AND ${last}::date
     GROUP BY 1, 2
  `;

  const byUser = new Map<string, Map<string, number>>();
  for (const r of rows) {
    const days = byUser.get(r.userId) ?? new Map<string, number>();
    days.set(r.day, r.done);
    byUser.set(r.userId, days);
  }

  for (const u of users) {
    const days = byUser.get(u.id);
    out.set(u.id, {
      days: dates.map((date) => ({ date, practised: days?.has(date) === true })),
      done: dates.reduce((n, date) => n + (days?.get(date) ?? 0), 0),
      goal: u.goal,
    });
  }
  return out;
}

/**
 * The learner's buddies (ACCEPTED, minus blocked either way) in one query. `choose` picks
 * one for a subject with pickBuddy and runs no query. Reading the last message does not
 * mark it read. No visibility rule is applied here; the caller applies it.
 */
export async function getTodayBuddy(
  userId: string,
  blockedIds: Set<string>,
): Promise<{ choose: (subjectId: string | null) => TodayBuddy | null; otherBuddies: number; connectedIds: Set<string> }> {
  const rows = await prisma.buddyConnection.findMany({
    where: { status: "ACCEPTED", OR: [{ userAId: userId }, { userBId: userId }] },
    select: {
      id: true,
      userAId: true,
      subjectId: true,
      acceptedAt: true,
      userA: { select: PERSON },
      userB: { select: PERSON },
      messages: {
        where: { senderId: { not: userId } },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { body: true, createdAt: true, readAt: true },
      },
    },
  });

  const candidates: Candidate[] = [];
  for (const r of rows) {
    const other = r.userAId === userId ? r.userB : r.userA;
    if (blockedIds.has(other.id)) continue;
    const latest = r.messages.at(0) ?? null;
    const lastMessage =
      latest === null ? null : { body: latest.body, sentAt: latest.createdAt, unread: latest.readAt === null };
    candidates.push({
      id: r.id,
      peer: r.subjectId === null,
      lastFromThemAt: lastMessage?.sentAt ?? null,
      sharesSubject: false,
      acceptedAt: r.acceptedAt,
      person: { id: other.id, name: other.name, username: other.username },
      goal: other.weeklyGoal,
      visibility: other.profileVisibility,
      subjects: new Set(other.learning.map((l) => l.subjectId)),
      lastMessage,
    });
  }

  const choose = (subjectId: string | null): TodayBuddy | null => {
    const best = pickBuddy(
      candidates.map((c) => ({ ...c, sharesSubject: subjectId !== null && c.subjects.has(subjectId) })),
    );
    if (best === null) return null;
    return {
      connectionId: best.id,
      person: best.person,
      goal: best.goal,
      visibility: best.visibility,
      sharesSubject: best.sharesSubject,
      lastMessage: best.lastMessage,
    };
  };

  return {
    choose,
    otherBuddies: Math.max(0, candidates.length - 1),
    connectedIds: new Set(candidates.map((c) => c.person.id)),
  };
}
