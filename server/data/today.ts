import { type ActivityType } from "@prisma/client";

import { normalizeTimezone } from "@/lib/identity";
import { orderSubjects, type Today, type Week } from "@/lib/today";
import { getDoneIds } from "@/server/data/activity-done";
import { getSkillProgress } from "@/server/data/skill-progress";
import { getLastPractice, getSubjectPaths, type SubjectPath } from "@/server/data/today-path";
import { getBlockedIds, getTodayBuddy, getWeeks, type TodayBuddy } from "@/server/data/today-buddy";
import { VISIBLE } from "@/server/data/subjects";
import { prisma } from "@/server/db";

type Candidate = { id: string; name: string; activityTypes: ActivityType[]; lastAt: Date | null };

type Ranked = { subject: Candidate; path: SubjectPath };

function todayIn(timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
}

function subjectRef(s: Candidate): { id: string; name: string; href: string } {
  return { id: s.id, name: s.name, href: `/subjects/${s.id}` };
}

/**
 * The learner's home for today: subjects, next activity, path, week, buddy and skills.
 * The caller passes the signed-in user's own id. Errors from the database propagate.
 */
export async function getToday(userId: string): Promise<Today> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      timezone: true,
      weeklyGoal: true,
      learning: {
        where: { subject: VISIBLE },
        orderBy: { createdAt: "asc" },
        select: { subject: { select: { id: true, name: true, activityTypes: true } } },
      },
    },
  });
  if (user === null) throw new Error("getToday: no such user");

  const timezone = normalizeTimezone(user.timezone);
  const today = todayIn(timezone);
  const lastPractice = await getLastPractice(userId);

  let candidates: Candidate[];
  if (user.learning.length > 0) {
    candidates = orderSubjects(
      user.learning.map((l) => ({
        id: l.subject.id,
        name: l.subject.name,
        activityTypes: l.subject.activityTypes,
        lastAt: lastPractice.get(l.subject.id) ?? null,
      })),
    );
  } else {
    const practised = [...lastPractice.keys()];
    const rows =
      practised.length === 0
        ? []
        : await prisma.subject.findMany({
            where: { AND: [VISIBLE, { id: { in: practised } }] },
            orderBy: [{ order: "asc" }, { name: "asc" }],
            select: { id: true, name: true, activityTypes: true },
          });
    candidates = orderSubjects(
      rows.map((s) => ({ id: s.id, name: s.name, activityTypes: s.activityTypes, lastAt: lastPractice.get(s.id) ?? null })),
    );
  }

  const blockedIds = await getBlockedIds(userId);
  const buddy = await getTodayBuddy(userId, blockedIds);
  const paths = await getSubjectPaths(userId, candidates, buddy.connectedIds, blockedIds);

  const ranked: Ranked[] = candidates.flatMap((c) => {
    const path = paths.get(c.id);
    return path === undefined ? [] : [{ subject: c, path }];
  });
  const primary: Ranked | null =
    ranked.find((r) => r.path.next !== null) ?? ranked.find((r) => r.path.hasContent) ?? ranked.at(0) ?? null;

  let status: Today["status"];
  if (primary === null) status = "no_subject";
  else if (primary.path.next !== null) status = lastPractice.size === 0 ? "new" : "ready";
  else status = primary.path.hasContent ? "all_done" : "no_content";

  const buddyPick = buddy.choose(primary?.subject.id ?? null);

  const weekUsers = [{ id: userId, goal: user.weeklyGoal }];
  if (buddyPick !== null && buddyPick.visibility !== "ONLY_ME") {
    weekUsers.push({ id: buddyPick.person.id, goal: buddyPick.goal });
  }
  const weeks: Map<string, Week> = await getWeeks(weekUsers, timezone, today);
  const myWeek = weeks.get(userId);
  if (myWeek === undefined) throw new Error("getToday: no week");

  const buddyWeek = buddyPick !== null && buddyPick.visibility !== "ONLY_ME" ? (weeks.get(buddyPick.person.id) ?? null) : null;
  const buddyStep = await stepOfBuddy(buddyPick, primary);

  const skills = await skillsFor(userId, primary?.subject.id ?? null);

  return {
    status,
    today,
    subject: primary === null ? null : subjectRef(primary.subject),
    otherSubjects: candidates.filter((c) => c.id !== primary?.subject.id).map(subjectRef),
    next: primary?.path.next ?? null,
    expert: primary?.path.expert ?? null,
    path: primary?.path.path ?? null,
    myWeek,
    buddy: buddyPick === null ? null : buddyView(buddyPick, buddyWeek, buddyStep),
    otherBuddies: buddy.otherBuddies,
    skills,
  };
}

/** The buddy's first unfinished step on the primary path, from their own finished activities. */
async function stepOfBuddy(
  buddyPick: TodayBuddy | null,
  primary: Ranked | null,
): Promise<{ number: number | null; finished: boolean } | null> {
  if (buddyPick === null || primary === null || primary.path.path === null) return null;
  if (!buddyPick.sharesSubject || buddyPick.visibility === "ONLY_ME") return null;

  const done = await getDoneIds(buddyPick.person.id, [primary.subject.id]);
  const index = primary.path.stepIds.findIndex((ids) => ids.some((id) => !done.has(id)));
  return index === -1 ? { number: null, finished: true } : { number: index + 1, finished: false };
}

function buddyView(
  pick: TodayBuddy,
  week: Week | null,
  step: { number: number | null; finished: boolean } | null,
): NonNullable<Today["buddy"]> {
  return {
    connectionId: pick.connectionId,
    person: pick.person,
    href: `/messages/${pick.connectionId}`,
    week,
    step,
    lastMessage: pick.lastMessage,
  };
}

async function skillsFor(userId: string, subjectId: string | null): Promise<Today["skills"]> {
  if (subjectId === null) return [];
  const progress = (await getSkillProgress(userId)).find((p) => p.subjectId === subjectId);
  if (progress === undefined || !progress.hasAnswers) return [];
  return progress.skills.map((s) => ({ skillId: s.skillId, name: s.name, now: s.pct, then: s.pctThen }));
}
