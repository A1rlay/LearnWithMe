"use server";

import { ANSWER_LIMIT_MESSAGE, type SaveResult } from "@/lib/answer-limit";
import { getSession } from "@/lib/session";
import { allowAnswer } from "@/server/data/answer-limits";
import { recordQMRun } from "@/server/data/question-maker";

/**
 * Stores a finished quiz. Only raw answers are accepted: the server grades them
 * (lib/qm-scoring), drops questions that aren't in this topic, and refuses
 * topics whose subject is hidden (no expert).
 */
export async function submitQuizAction(
  topicId: string,
  answers: { questionId: string; answer: unknown }[],
): Promise<SaveResult> {
  if (typeof topicId !== "string" || !Array.isArray(answers) || answers.length > 200) return { ok: true };
  const session = await getSession();
  const userId = session?.userId ?? null;
  if (!(await allowAnswer("quiz", userId))) {
    return { ok: false, error: "rate_limited", message: ANSWER_LIMIT_MESSAGE };
  }
  await recordQMRun(topicId, userId, answers);
  return { ok: true };
}
