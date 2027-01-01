"use server";

import { ANSWER_LIMIT_MESSAGE, type SaveResult } from "@/lib/answer-limit";
import { getSession } from "@/lib/session";
import { allowAnswer } from "@/server/data/answer-limits";
import { recordSpellRightRun } from "@/server/data/spell-right";

/**
 * Saves a finished SpellRight run for the signed-in learner (guests: no-op).
 * Only the learner's raw answers are accepted; correctness is computed server-side.
 */
export async function recordSpellRightRunAction(
  setId: string,
  answers: { wordId: string; answer: string }[],
): Promise<SaveResult> {
  const session = await getSession();
  if (!session) return { ok: true };
  if (!Array.isArray(answers) || answers.length > 500) return { ok: true };
  const clean = answers
    .filter((a) => a && typeof a.wordId === "string" && typeof a.answer === "string")
    .map((a) => ({ wordId: a.wordId, answer: a.answer }));
  if (!(await allowAnswer("spell", session.userId))) {
    return { ok: false, error: "rate_limited", message: ANSWER_LIMIT_MESSAGE };
  }
  await recordSpellRightRun(setId, session.userId, clean);
  return { ok: true };
}
