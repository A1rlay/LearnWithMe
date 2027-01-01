import type { Prisma } from "@prisma/client";

import { prisma } from "@/server/db";

export const REVIEW_PAGE_SIZE = 20;

export type PendingReview = {
  answerId: string;
  sessionId: string;
  answeredAt: Date;
  answer: string;
  prompt: string;
  referenceAnswer: string;
  subjectId: string;
  subjectName: string;
  topicId: string;
  topicTitle: string;
  learner: { id: string; name: string; username: string };
};

export type GradeResult = "saved" | "already_reviewed" | "not_found";

/** Everything that makes an open answer reviewable, except whether it is graded yet. */
function reviewScope(subjectIds: string[] | undefined): Prisma.QMAnswerWhereInput {
  return {
    question: { type: "OPEN_ANSWER" },
    session: {
      completedAt: { not: null },
      userId: { not: null },
      topic: subjectIds === undefined ? {} : { subjectId: { in: subjectIds } },
    },
  };
}

/** The one inbox filter: list, count and grade all use it. `undefined` = every subject; `[]` = none. */
function pendingWhere(subjectIds: string[] | undefined): Prisma.QMAnswerWhereInput {
  return { ...reviewScope(subjectIds), isCorrect: null };
}

type Cursor = { createdAt: Date; id: string };

/** `<createdAt ISO>_<answerId>`. Anything that does not parse means the first page. */
function parseCursor(cursor: string | null): Cursor | null {
  if (!cursor) return null;
  const sep = cursor.indexOf("_");
  if (sep <= 0) return null;
  const iso = cursor.slice(0, sep);
  const id = cursor.slice(sep + 1);
  const createdAt = new Date(iso);
  if (Number.isNaN(createdAt.getTime()) || createdAt.toISOString() !== iso || id.length === 0) return null;
  return { createdAt, id };
}

export async function getPendingReviews(
  subjectIds: string[] | undefined,
  cursor: string | null,
): Promise<{ items: PendingReview[]; nextCursor: string | null; total: number }> {
  const after = parseCursor(cursor);
  const where = pendingWhere(subjectIds);
  const [rows, total] = await Promise.all([
    prisma.qMAnswer.findMany({
      where: after
        ? {
            ...where,
            AND: [
              {
                OR: [
                  { createdAt: { gt: after.createdAt } },
                  { createdAt: after.createdAt, id: { gt: after.id } },
                ],
              },
            ],
          }
        : where,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: REVIEW_PAGE_SIZE + 1,
      select: {
        id: true,
        createdAt: true,
        answer: true,
        question: { select: { prompt: true, data: true } },
        session: {
          select: {
            id: true,
            user: { select: { id: true, name: true, username: true } },
            topic: {
              select: {
                id: true,
                title: true,
                subject: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    }),
    prisma.qMAnswer.count({ where }),
  ]);

  const page = rows.slice(0, REVIEW_PAGE_SIZE);
  const items = page.flatMap((row): PendingReview[] => {
    const learner = row.session.user;
    if (!learner) return [];
    const data = row.question.data;
    const referenceAnswer =
      typeof data === "object" && data !== null && !Array.isArray(data) && typeof data.referenceAnswer === "string"
        ? data.referenceAnswer
        : "";
    return [
      {
        answerId: row.id,
        sessionId: row.session.id,
        answeredAt: row.createdAt,
        answer: typeof row.answer === "string" ? row.answer : JSON.stringify(row.answer),
        prompt: row.question.prompt,
        referenceAnswer,
        subjectId: row.session.topic.subject.id,
        subjectName: row.session.topic.subject.name,
        topicId: row.session.topic.id,
        topicTitle: row.session.topic.title,
        learner: { id: learner.id, name: learner.name, username: learner.username },
      },
    ];
  });

  const last = page[page.length - 1];
  const nextCursor = rows.length > REVIEW_PAGE_SIZE && last ? `${last.createdAt.toISOString()}_${last.id}` : null;
  return { items, nextCursor, total };
}

export async function countPendingReviews(subjectIds: string[] | undefined): Promise<number> {
  return prisma.qMAnswer.count({ where: pendingWhere(subjectIds) });
}

export async function gradeOpenAnswer(
  answerId: string,
  isCorrect: boolean,
  subjectIds: string[] | undefined,
): Promise<GradeResult> {
  const saved = await prisma.qMAnswer.updateMany({
    where: { ...pendingWhere(subjectIds), id: answerId },
    data: { isCorrect, reviewedAt: new Date() },
  });
  if (saved.count === 1) return "saved";
  const exists = await prisma.qMAnswer.count({ where: { ...reviewScope(subjectIds), id: answerId } });
  return exists > 0 ? "already_reviewed" : "not_found";
}
