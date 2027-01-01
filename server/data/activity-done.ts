import { prisma } from "@/server/db";

/**
 * Which activities of a subject the learner has finished (PRD-expert-roadmaps R2), as ids:
 * - video lesson: every video in it is completed (a lesson with no videos is never done);
 * - quiz / spelling set: at least one completed session.
 * Ids are cuids, so one Set is safe across the three kinds.
 */
export async function getDoneActivityIds(userId: string, subjectId: string): Promise<Set<string>> {
  return getDoneIds(userId, [subjectId]);
}

/** The same rule as getDoneActivityIds, for several subjects in one set of queries. */
export async function getDoneIds(userId: string, subjectIds: string[]): Promise<Set<string>> {
  const [topics, quizzes, sets] = await Promise.all([
    prisma.topic.findMany({
      where: { subjectId: { in: subjectIds }, videos: { some: {} } },
      select: {
        id: true,
        _count: { select: { videos: true } },
        videos: { where: { progress: { some: { userId, completedAt: { not: null } } } }, select: { id: true } },
      },
    }),
    prisma.qMSession.findMany({
      where: { userId, completedAt: { not: null }, topic: { subjectId: { in: subjectIds } } },
      distinct: ["topicId"],
      select: { topicId: true },
    }),
    prisma.spellRightSession.findMany({
      where: { userId, completedAt: { not: null }, set: { subjectId: { in: subjectIds } } },
      distinct: ["setId"],
      select: { setId: true },
    }),
  ]);
  return new Set([
    ...topics.filter((t) => t.videos.length === t._count.videos).map((t) => t.id),
    ...quizzes.map((q) => q.topicId),
    ...sets.map((s) => s.setId),
  ]);
}
