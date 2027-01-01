import { Prisma, type ActivityType } from "@prisma/client";

import { getDoneIds } from "@/server/data/activity-done";
import { prisma } from "@/server/db";
import {
  pickNext,
  pickPathExpert,
  type ActivityRef,
  type ExpertChoice,
  type PathStep,
  type Today,
} from "@/lib/today";

/** Latest practice per subject (UTC), over quiz runs, spelling runs, video completions and checkpoint answers. */
export async function getLastPractice(userId: string): Promise<Map<string, Date>> {
  const rows = await prisma.$queryRaw<{ subjectId: string; lastAt: Date }[]>(Prisma.sql`
    SELECT x."subjectId", MAX(x."practisedAt") AS "lastAt"
    FROM (
      SELECT qt."subjectId", qs."completedAt" AT TIME ZONE 'UTC' AS "practisedAt"
        FROM "QMSession" qs
        JOIN "QMTopic" qt ON qt.id = qs."topicId"
        WHERE qs."userId" = ${userId} AND qs."completedAt" IS NOT NULL
      UNION ALL
      SELECT ss."subjectId", sr."completedAt" AT TIME ZONE 'UTC'
        FROM "SpellRightSession" sr
        JOIN "SpellRightSet" ss ON ss.id = sr."setId"
        WHERE sr."userId" = ${userId} AND sr."completedAt" IS NOT NULL
      UNION ALL
      SELECT t."subjectId", vp."completedAt" AT TIME ZONE 'UTC'
        FROM "VideoProgress" vp
        JOIN "Video" v ON v.id = vp."videoId"
        JOIN "Topic" t ON t.id = v."topicId"
        WHERE vp."userId" = ${userId} AND vp."completedAt" IS NOT NULL
      UNION ALL
      SELECT t."subjectId", va."createdAt"
        FROM "VideoAnswer" va
        JOIN "Question" q ON q.id = va."questionId"
        JOIN "Video" v ON v.id = q."videoId"
        JOIN "Topic" t ON t.id = v."topicId"
        WHERE va."userId" = ${userId}
    ) x
    GROUP BY x."subjectId"
  `);
  return new Map(rows.map((r) => [r.subjectId, r.lastAt]));
}

export type SubjectPath = {
  hasContent: boolean;
  next: Today["next"];
  expert: Today["expert"];
  path: Today["path"];
  stepIds: string[][];
};

type Item = { ref: ActivityRef; authorId: string | null; sectionId: string | null };

type RoadmapStepRow = { note: string | null; stage: string | null; sectionId: string; section: { name: string } };

type PathStepData = { sectionId: string; name: string; stage: string | null; note: string | null; items: Item[] };

type ExpertRow = {
  userId: string;
  assignedAt: Date;
  user: { name: string; username: string };
  steps: PathStepData[];
};

type ExpertCandidate = ExpertChoice & { row: ExpertRow };

type LatestRow = { activityId: string; subjectId: string; createdById: string | null; doneAt: Date };

/**
 * For each subject: whether it has any content, the next activity, the expert to show, the learner's
 * path through the chosen expert's roadmap and the activity ids of each path step (T-007 rules, §6.1 and §6.2).
 * Runs a fixed set of queries for any number of subjects; the caller passes the learner's own id.
 */
export async function getSubjectPaths(
  userId: string,
  subjects: { id: string; activityTypes: ActivityType[] }[],
  connectedIds: Set<string>,
  blockedIds: Set<string>,
): Promise<Map<string, SubjectPath>> {
  const result = new Map<string, SubjectPath>();
  if (subjects.length === 0) return result;

  const subjectIds = subjects.map((s) => s.id);
  const allowed = new Map(subjects.map((s) => [s.id, new Set<ActivityType>(s.activityTypes)]));

  const [topics, quizzes, sets, experts, done, latestRows] = await Promise.all([
    prisma.topic.findMany({
      where: { subjectId: { in: subjectIds }, videos: { some: {} } },
      orderBy: { title: "asc" },
      select: {
        id: true,
        title: true,
        subjectId: true,
        sectionId: true,
        createdById: true,
        _count: { select: { videos: true } },
      },
    }),
    prisma.qMTopic.findMany({
      where: { subjectId: { in: subjectIds }, questions: { some: {} } },
      orderBy: [{ order: "asc" }, { title: "asc" }],
      select: {
        id: true,
        title: true,
        subjectId: true,
        sectionId: true,
        createdById: true,
        _count: { select: { questions: true } },
      },
    }),
    prisma.spellRightSet.findMany({
      where: { subjectId: { in: subjectIds }, words: { some: {} } },
      orderBy: [{ mode: "asc" }, { order: "asc" }, { title: "asc" }],
      select: {
        id: true,
        title: true,
        subjectId: true,
        sectionId: true,
        createdById: true,
        _count: { select: { words: true } },
      },
    }),
    prisma.subjectExpert.findMany({
      where: { subjectId: { in: subjectIds }, user: { role: { in: ["TEACHER", "ADMIN"] } } },
      select: {
        subjectId: true,
        userId: true,
        assignedAt: true,
        user: { select: { name: true, username: true } },
        roadmap: {
          orderBy: { order: "asc" },
          select: { note: true, stage: true, sectionId: true, section: { select: { name: true } } },
        },
      },
    }),
    getDoneIds(userId, subjectIds),
    prisma.$queryRaw<LatestRow[]>(Prisma.sql`
      SELECT x."activityId", x."subjectId", x."createdById", MAX(x."doneAt") AS "doneAt"
      FROM (
        SELECT t.id AS "activityId", t."subjectId", t."createdById", vp."completedAt" AT TIME ZONE 'UTC' AS "doneAt"
          FROM "VideoProgress" vp
          JOIN "Video" v ON v.id = vp."videoId"
          JOIN "Topic" t ON t.id = v."topicId"
          WHERE vp."userId" = ${userId} AND vp."completedAt" IS NOT NULL
            AND t."subjectId" IN (${Prisma.join(subjectIds)})
        UNION ALL
        SELECT qt.id, qt."subjectId", qt."createdById", qs."completedAt" AT TIME ZONE 'UTC'
          FROM "QMSession" qs
          JOIN "QMTopic" qt ON qt.id = qs."topicId"
          WHERE qs."userId" = ${userId} AND qs."completedAt" IS NOT NULL
            AND qt."subjectId" IN (${Prisma.join(subjectIds)})
        UNION ALL
        SELECT ss.id, ss."subjectId", ss."createdById", sr."completedAt" AT TIME ZONE 'UTC'
          FROM "SpellRightSession" sr
          JOIN "SpellRightSet" ss ON ss.id = sr."setId"
          WHERE sr."userId" = ${userId} AND sr."completedAt" IS NOT NULL
            AND ss."subjectId" IN (${Prisma.join(subjectIds)})
      ) x
      GROUP BY x."activityId", x."subjectId", x."createdById"
    `),
  ]);

  // Every activity of an allowed kind, in list order: videos by title, quizzes by order then title,
  // spelling by mode then order; empty activities are left out.
  const itemsBy = new Map<string, Item[]>(subjectIds.map((id) => [id, []]));
  const push = (subjectId: string, kind: ActivityType, item: Item) => {
    if (allowed.get(subjectId)?.has(kind)) itemsBy.get(subjectId)?.push(item);
  };
  for (const t of topics) {
    push(t.subjectId, "VIDEO", {
      ref: { id: t.id, kind: "video", title: t.title, href: `/topics/${t.id}`, size: { count: t._count.videos, unit: "videos" } },
      authorId: t.createdById,
      sectionId: t.sectionId,
    });
  }
  for (const q of quizzes) {
    push(q.subjectId, "QUIZ", {
      ref: { id: q.id, kind: "quiz", title: q.title, href: `/question-maker/${q.id}`, size: { count: q._count.questions, unit: "questions" } },
      authorId: q.createdById,
      sectionId: q.sectionId,
    });
  }
  for (const s of sets) {
    push(s.subjectId, "SPELLING", {
      ref: { id: s.id, kind: "spelling", title: s.title, href: `/spell-right/${s.id}/play`, size: { count: s._count.words, unit: "words" } },
      authorId: s.createdById,
      sectionId: s.sectionId,
    });
  }

  // The finished activity with the latest completion in each subject, and who made it.
  const latestBy = new Map<string, { at: number; authorId: string | null }>();
  for (const r of latestRows) {
    if (!done.has(r.activityId)) continue;
    const at = r.doneAt.getTime();
    const cur = latestBy.get(r.subjectId);
    if (cur === undefined || at > cur.at) latestBy.set(r.subjectId, { at, authorId: r.createdById });
  }

  // Each expert's roadmap: one step per roadmap row, holding the expert's own activities in that section.
  const expertsBy = new Map<string, ExpertRow[]>(subjectIds.map((id) => [id, []]));
  for (const e of experts) {
    const items = itemsBy.get(e.subjectId) ?? [];
    expertsBy.get(e.subjectId)?.push({
      userId: e.userId,
      assignedAt: e.assignedAt,
      user: e.user,
      steps: e.roadmap.map((r: RoadmapStepRow) => ({
        sectionId: r.sectionId,
        name: r.section.name,
        stage: r.stage,
        note: r.note,
        items: items.filter((i) => i.authorId === e.userId && i.sectionId === r.sectionId),
      })),
    });
  }

  for (const s of subjects) {
    const items = itemsBy.get(s.id) ?? [];
    const expertRows = expertsBy.get(s.id) ?? [];
    const latest = latestBy.get(s.id);
    const candidates: ExpertCandidate[] = expertRows.map((row) => ({
      id: row.userId,
      assignedAt: row.assignedAt,
      blocked: blockedIds.has(row.userId),
      hasPath: row.steps.some((st) => st.items.length > 0),
      connected: connectedIds.has(row.userId),
      authoredLatest: latest !== undefined && latest.authorId === row.userId,
      row,
    }));
    const picked = pickPathExpert(candidates);
    const pathRow = picked?.row ?? null;
    const steps = pathRow?.steps ?? [];
    const stepIds = steps.map((st) => st.items.map((i) => i.ref.id));

    const found = pickNext(stepIds, items.map((i) => i.ref.id), done);
    const itemById = new Map(items.map((i) => [i.ref.id, i]));
    const nextItem = found === null ? undefined : itemById.get(found.id);

    let next: Today["next"] = null;
    let expert: Today["expert"] = null;
    if (found !== null && nextItem !== undefined) {
      const stepIndex = found.stepIndex;
      const step = stepIndex === null ? null : steps[stepIndex];
      next = {
        ...nextItem.ref,
        step: stepIndex === null || step === null ? null : { number: stepIndex + 1, total: stepIds[stepIndex].length, name: step.name },
      };
      if (pathRow !== null && step !== null) {
        expert = expertView(s.id, pathRow, step.note);
      } else {
        const author = expertRows.find((e) => e.userId === nextItem.authorId);
        if (author !== undefined && !blockedIds.has(author.userId)) expert = expertView(s.id, author, null);
      }
    } else if (pathRow !== null) {
      expert = expertView(s.id, pathRow, null);
    }

    const pathSteps: PathStep[] = steps.map((st, i) => ({
      number: i + 1,
      sectionId: st.sectionId,
      name: st.name,
      stage: st.stage,
      done: st.items.filter((it) => done.has(it.ref.id)).length,
      total: st.items.length,
    }));

    result.set(s.id, {
      hasContent: items.length > 0,
      next,
      expert,
      path: pathRow === null ? null : { expert: { id: pathRow.userId, name: pathRow.user.name, username: pathRow.user.username }, steps: pathSteps },
      stepIds,
    });
  }
  return result;
}

function expertView(subjectId: string, row: ExpertRow, note: string | null): NonNullable<Today["expert"]> {
  return {
    id: row.userId,
    name: row.user.name,
    username: row.user.username,
    href: `/subjects/${subjectId}/experts/${row.user.username}`,
    note,
  };
}
