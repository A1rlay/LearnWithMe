import { notFound } from "next/navigation";

import { assertSubjectViewable } from "@/lib/auth";

import { getSession } from "@/lib/session";
import { getDoneActivityIds } from "@/server/data/activity-done";
import { getNextQuiz, getQMTopicDetail } from "@/server/data/question-maker";
import { canShow } from "@/lib/quiz-round";
import { QuizClient } from "./quiz-client";

type Props = { params: Promise<{ topicId: string }> };

export default async function QuizPage({ params }: Props) {
  const { topicId } = await params;
  const topic = await getQMTopicDetail(topicId);
  if (!topic) notFound();
  await assertSubjectViewable(topic.subjectId, "QUIZ");
  const shown = { ...topic, questions: topic.questions.filter(canShow) };
  if (shown.questions.length === 0) notFound();

  const session = await getSession();
  const done = session ? await getDoneActivityIds(session.userId, topic.subjectId) : new Set<string>();
  const next = await getNextQuiz(topic.subjectId, topicId, done);

  // Keyed: "Next" goes to this same route, and the new quiz must not inherit the finished one's state.
  return <QuizClient key={topicId} topic={shown} topicId={topicId} next={next} />;
}
