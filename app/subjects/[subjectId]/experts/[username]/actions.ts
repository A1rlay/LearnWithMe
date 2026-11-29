"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireSession } from "@/lib/auth";
import { BuddyError, sendLearningRequest } from "@/server/data/buddies";
import { prisma } from "@/server/db";

/** A learner asks an expert of this subject to teach them. Rules live in sendLearningRequest. */
export async function learningRequestAction(subjectId: string, username: string, formData: FormData) {
  const { userId } = await requireSession();
  const back = `/subjects/${encodeURIComponent(subjectId)}/experts/${encodeURIComponent(username)}`;
  const expert = await prisma.user.findUnique({ where: { username: username.toLowerCase() }, select: { id: true } });
  if (!expert) redirect(back);
  try {
    await sendLearningRequest(userId, expert.id, subjectId, formData.get("note")?.toString() ?? "");
  } catch (e) {
    if (e instanceof BuddyError) redirect(`${back}?notice=${encodeURIComponent(e.message)}`);
    throw e;
  }
  revalidatePath("/buddies");
  revalidatePath(back);
  redirect(`${back}?notice=${encodeURIComponent("Request sent. You can message each other once they accept.")}`);
}
