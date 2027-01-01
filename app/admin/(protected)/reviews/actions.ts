"use server";

import { revalidatePath } from "next/cache";

import { editableSubjectIds, requireRole } from "@/lib/auth";
import { gradeOpenAnswer, type GradeResult } from "@/server/data/reviews";

export async function gradeAnswerAction(answerId: string, isCorrect: boolean): Promise<GradeResult> {
  const session = await requireRole("ADMIN", "TEACHER");
  if (typeof answerId !== "string" || answerId.length === 0 || typeof isCorrect !== "boolean") return "not_found";
  const subjectIds = await editableSubjectIds(session);
  const result = await gradeOpenAnswer(answerId, isCorrect, subjectIds);
  if (result === "saved") revalidatePath("/admin", "layout");
  return result;
}
