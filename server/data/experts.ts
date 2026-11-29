import type { ActivityType } from "@prisma/client";

import { prisma } from "@/server/db";
import { VISIBLE } from "@/server/data/subjects";

/**
 * Experts inside subjects (PRD-experts-in-subjects). An expert = a SubjectExpert row whose user is
 * still staff. Everything here re-applies that rule, so removing or demoting someone hides their
 * page and their "by" credit at once.
 */
const STAFF = { role: { in: ["TEACHER", "ADMIN"] as ("TEACHER" | "ADMIN")[] } };

export const QUALIFICATIONS_MAX = 8;
export const QUALIFICATION_LEN = 120;
export const HEADLINE_LEN = 80;
export const ABOUT_LEN = 1000;
export const NOTE_LEN = 500;
export const STEP_NOTE_LEN = 200;
export const STAGE_LEN = 40;
export const ROADMAP_MAX = 40;

/** Experts shown in "Taught by" on the subject page, with how many activities each made there. */
export async function getSubjectExperts(subjectId: string, kinds: ActivityType[]) {
  const rows = await prisma.subjectExpert.findMany({
    where: { subjectId, user: STAFF },
    orderBy: { assignedAt: "asc" },
    select: {
      headline: true,
      acceptingLearners: true,
      user: {
        select: {
          id: true,
          username: true,
          name: true,
          _count: {
            select: {
              topicsMade: { where: { subjectId } },
              qmTopicsMade: { where: { subjectId } },
              spellRightSetsMade: { where: { subjectId } },
            },
          },
        },
      },
    },
  });
  return rows.map((r) => ({
    id: r.user.id,
    username: r.user.username,
    name: r.user.name,
    headline: r.headline,
    acceptingLearners: r.acceptingLearners,
    activityCount:
      (kinds.includes("VIDEO") ? r.user._count.topicsMade : 0) +
      (kinds.includes("QUIZ") ? r.user._count.qmTopicsMade : 0) +
      (kinds.includes("SPELLING") ? r.user._count.spellRightSetsMade : 0),
  }));
}

/** Expert page data, or null when the subject is hidden or the person isn't a current expert of it. */
export async function getExpertPage(subjectId: string, username: string, includeHidden = false) {
  const row = await prisma.subjectExpert.findFirst({
    where: {
      subject: includeHidden ? { id: subjectId } : { id: subjectId, ...VISIBLE },
      user: { username: username.toLowerCase(), ...STAFF },
    },
    select: {
      headline: true,
      about: true,
      qualifications: true,
      acceptingLearners: true,
      assignedAt: true,
      roadmap: {
        orderBy: { order: "asc" },
        select: { note: true, stage: true, section: { select: { id: true, name: true, description: true } } },
      },
      subject: { select: { id: true, name: true, activityTypes: true } },
      user: {
        select: {
          id: true,
          username: true,
          name: true,
          bio: true,
          projects: {
            where: { subjectId },
            orderBy: [{ order: "asc" }, { createdAt: "desc" }],
            select: { id: true, title: true, description: true, url: true, status: true },
          },
        },
      },
    },
  });
  if (!row) return null;
  const kinds = row.subject.activityTypes;
  const by = { subjectId, createdById: row.user.id };
  const [topics, quizzes, sets] = await Promise.all([
    kinds.includes("VIDEO")
      ? prisma.topic.findMany({
          where: by,
          orderBy: { title: "asc" },
          select: { id: true, title: true, level: true, sectionId: true, _count: { select: { videos: true } }, skills: { select: { skill: { select: { name: true } } } } },
        })
      : [],
    kinds.includes("QUIZ")
      ? prisma.qMTopic.findMany({
          where: by,
          orderBy: [{ order: "asc" }, { title: "asc" }],
          select: { id: true, title: true, level: true, sectionId: true, _count: { select: { questions: true } }, skills: { select: { skill: { select: { name: true } } } } },
        })
      : [],
    kinds.includes("SPELLING")
      ? prisma.spellRightSet.findMany({
          where: by,
          orderBy: [{ mode: "asc" }, { order: "asc" }],
          select: { id: true, title: true, level: true, mode: true, sectionId: true, _count: { select: { words: true } }, skills: { select: { skill: { select: { name: true } } } } },
        })
      : [],
  ]);
  return { ...row, topics, quizzes, sets };
}

/** Ids of current experts of a subject: used to show "by <name>" only for people still teaching it. */
export async function currentExpertNames(subjectId: string): Promise<Map<string, { name: string; username: string }>> {
  const rows = await prisma.subjectExpert.findMany({
    where: { subjectId, user: STAFF },
    select: { user: { select: { id: true, name: true, username: true } } },
  });
  return new Map(rows.map((r) => [r.user.id, { name: r.user.name, username: r.user.username }]));
}

// ─── Studio ───────────────────────────────────────────────────────────────────

export async function getMyExpertProfile(subjectId: string, userId: string) {
  return prisma.subjectExpert.findFirst({
    where: { subjectId, userId, user: STAFF },
    select: { headline: true, about: true, qualifications: true, acceptingLearners: true },
  });
}

/** An expert edits their own page for one subject. Returns false when they aren't an expert of it. */
export async function updateMyExpertProfile(
  subjectId: string,
  userId: string,
  data: { headline: string; about: string; qualifications: string[]; acceptingLearners: boolean },
): Promise<boolean> {
  const r = await prisma.subjectExpert.updateMany({
    where: { subjectId, userId, user: STAFF },
    data: {
      headline: data.headline.trim().slice(0, HEADLINE_LEN) || null,
      about: data.about.trim().slice(0, ABOUT_LEN) || null,
      qualifications: data.qualifications
        .map((q) => q.trim().slice(0, QUALIFICATION_LEN))
        .filter(Boolean)
        .slice(0, QUALIFICATIONS_MAX),
      acceptingLearners: data.acceptingLearners,
    },
  });
  return r.count > 0;
}

export async function unattributedCount(subjectId: string): Promise<number> {
  const w = { subjectId, createdById: null };
  const [a, b, c] = await Promise.all([
    prisma.topic.count({ where: w }),
    prisma.qMTopic.count({ where: w }),
    prisma.spellRightSet.count({ where: w }),
  ]);
  return a + b + c;
}

/** Owner: credit every activity of a subject that has no author to one of its current experts. */
export async function creditUnattributed(subjectId: string, expertId: string): Promise<number> {
  const ok = await prisma.subjectExpert.count({ where: { subjectId, userId: expertId, user: STAFF } });
  if (!ok) return 0;
  const w = { subjectId, createdById: null };
  const d = { createdById: expertId };
  const [a, b, c] = await prisma.$transaction([
    prisma.topic.updateMany({ where: w, data: d }),
    prisma.qMTopic.updateMany({ where: w, data: d }),
    prisma.spellRightSet.updateMany({ where: w, data: d }),
  ]);
  return a.count + b.count + c.count;
}

// ─── Roadmaps (PRD-expert-roadmaps) ───────────────────────────────────────────
// Every write is scoped to (subjectId, the signed-in expert), so nobody edits another expert's roadmap.

export async function getMyRoadmap(subjectId: string, userId: string) {
  return prisma.roadmapStep.findMany({
    where: { subjectId, userId },
    orderBy: { order: "asc" },
    select: { sectionId: true, note: true, stage: true, section: { select: { name: true } } },
  });
}

async function isExpert(subjectId: string, userId: string) {
  return (await prisma.subjectExpert.count({ where: { subjectId, userId, user: STAFF } })) > 0;
}

/** Appends a section to the expert's roadmap. No-op if it's already there or from another subject. */
export async function addRoadmapStep(subjectId: string, userId: string, sectionId: string) {
  if (!(await isExpert(subjectId, userId))) return;
  const section = await prisma.section.count({ where: { id: sectionId, subjectId } });
  if (!section) return;
  const agg = await prisma.roadmapStep.aggregate({ where: { subjectId, userId }, _max: { order: true }, _count: true });
  if (agg._count >= ROADMAP_MAX) return;
  await prisma.roadmapStep.createMany({
    data: [{ subjectId, userId, sectionId, order: (agg._max.order ?? -1) + 1 }],
    skipDuplicates: true,
  });
}

/** Moves a step one place up (-1) or down (+1), renumbering the whole roadmap 0..n. */
export async function moveRoadmapStep(subjectId: string, userId: string, sectionId: string, dir: -1 | 1) {
  await prisma.$transaction(async (tx) => {
    // Lock the expert's row so two quick clicks can't interleave their renumbering.
    await tx.$queryRaw`SELECT 1 FROM "SubjectExpert" WHERE "subjectId" = ${subjectId} AND "userId" = ${userId} FOR UPDATE`;
    const steps = await tx.roadmapStep.findMany({ where: { subjectId, userId }, orderBy: { order: "asc" }, select: { sectionId: true } });
    const ids = steps.map((s) => s.sectionId);
    const i = ids.indexOf(sectionId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    for (const [order, id] of ids.entries()) {
      await tx.roadmapStep.update({ where: { subjectId_userId_sectionId: { subjectId, userId, sectionId: id } }, data: { order } });
    }
  });
}

export async function updateRoadmapStep(
  subjectId: string,
  userId: string,
  sectionId: string,
  data: { note: string; stage: string },
) {
  await prisma.roadmapStep.updateMany({
    where: { subjectId, userId, sectionId },
    data: {
      note: data.note.trim().slice(0, STEP_NOTE_LEN) || null,
      stage: data.stage.trim().slice(0, STAGE_LEN) || null,
    },
  });
}

export async function removeRoadmapStep(subjectId: string, userId: string, sectionId: string) {
  await prisma.roadmapStep.deleteMany({ where: { subjectId, userId, sectionId } });
}
