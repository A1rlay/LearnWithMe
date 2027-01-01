import { getPendingReviews, gradeOpenAnswer } from "@/server/data/reviews";
import { prisma } from "@/server/db";

const TAG = "chk_t006";

function expect(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`T-006 failed: ${msg}`);
}

async function cleanup() {
  await prisma.qMAnswer.deleteMany({ where: { session: { topic: { subject: { name: TAG } } } } });
  await prisma.qMSession.deleteMany({ where: { topic: { subject: { name: TAG } } } });
  await prisma.qMTopic.deleteMany({ where: { subject: { name: TAG } } });
  await prisma.subject.deleteMany({ where: { name: TAG } });
  await prisma.user.deleteMany({ where: { username: TAG } });
}

async function main() {
  await cleanup();
  try {
    const subject = await prisma.subject.create({ data: { name: TAG } });
    const topic = await prisma.qMTopic.create({ data: { subjectId: subject.id, title: TAG } });
    const question = await prisma.qMQuestion.create({
      data: { topicId: topic.id, order: 1, type: "OPEN_ANSWER", prompt: "Explain it", data: { referenceAnswer: "Reference" } },
    });
    const user = await prisma.user.create({
      data: { username: TAG, name: "Check learner", passwordHash: "not-a-login" },
    });
    const session = await prisma.qMSession.create({
      data: { topicId: topic.id, userId: user.id, completedAt: new Date() },
    });

    // 21 answers; inserted newest first so the list order cannot come from insertion order.
    const base = Date.UTC(2026, 0, 1);
    const ids: string[] = [];
    for (let i = 20; i >= 0; i--) {
      const row = await prisma.qMAnswer.create({
        data: { sessionId: session.id, questionId: question.id, answer: `answer ${i}`, createdAt: new Date(base + i * 1000) },
      });
      ids[i] = row.id;
    }

    const page1 = await getPendingReviews([subject.id], null);
    expect(page1.items.length === 20, "page 1 has 20 items");
    expect(page1.nextCursor !== null, "page 1 has a next cursor");
    expect(page1.total === 21, "total counts all 21 without the cursor");
    expect(
      page1.items.every((item, i) => item.answerId === ids[i]),
      "page 1 holds the 20 oldest, oldest first",
    );
    const first = page1.items[0];
    expect(first.answer === "answer 0", "answer is the stored string");
    expect(first.referenceAnswer === "Reference", "reference answer comes from the question data");
    expect(first.subjectId === subject.id && first.topicId === topic.id, "subject and topic ids are set");
    expect(first.learner.username === TAG, "learner is the signed-in user");

    const page2 = await getPendingReviews([subject.id], page1.nextCursor);
    expect(page2.items.length === 1 && page2.items[0].answerId === ids[20], "page 2 has the newest answer");
    expect(page2.nextCursor === null, "page 2 has no next cursor");

    const none = await getPendingReviews([], null);
    expect(none.items.length === 0 && none.total === 0 && none.nextCursor === null, "empty id list gives nothing");

    const unparsable = await getPendingReviews([subject.id], "not-a-cursor");
    expect(unparsable.items[0]?.answerId === ids[0], "unparsable cursor means the first page");

    const other = await gradeOpenAnswer(ids[0], true, ["nobody-else"]);
    expect(other === "not_found", "grading with another subject list gives not_found");
    const stillPending = await getPendingReviews([subject.id], null);
    expect(stillPending.items[0].answerId === ids[0], "the refused grade changed nothing");

    const firstGrade = await gradeOpenAnswer(ids[0], true, [subject.id]);
    expect(firstGrade === "saved", "first grade is saved");
    const secondGrade = await gradeOpenAnswer(ids[0], false, [subject.id]);
    expect(secondGrade === "already_reviewed", "second grade is already_reviewed");
    const row = await prisma.qMAnswer.findUniqueOrThrow({ where: { id: ids[0] } });
    expect(row.isCorrect === true && row.reviewedAt !== null, "the first grade is the one stored");

    const missing = await gradeOpenAnswer("no-such-answer", true, undefined);
    expect(missing === "not_found", "unknown answer is not_found");

    const afterGrade = await getPendingReviews([subject.id], null);
    expect(afterGrade.total === 20 && afterGrade.items[0].answerId === ids[1], "graded answer leaves the inbox");
  } finally {
    await cleanup();
  }
}

main()
  .then(() => {
    console.log("T-006 ok");
  })
  .catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
