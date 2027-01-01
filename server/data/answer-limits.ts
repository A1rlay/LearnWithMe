import { allow } from "@/server/data/rate-limit";

export const ANSWER_LIMITS = {
  quiz: { limit: 10, windowMs: 600_000 },
  spell: { limit: 20, windowMs: 600_000 },
  video: { limit: 40, windowMs: 300_000 },
} as const;

/** Guests (no user id) are not limited. Errors from the limiter are not caught. */
export async function allowAnswer(kind: keyof typeof ANSWER_LIMITS, userId: string | null): Promise<boolean> {
  if (userId === null) return true;
  const { limit, windowMs } = ANSWER_LIMITS[kind];
  return allow(`answer:${kind}:${userId}`, limit, windowMs);
}
