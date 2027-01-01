export type SaveResult = { ok: true } | { ok: false; error: "rate_limited"; message: string };

export const ANSWER_LIMIT_MESSAGE =
  "Too many answers in a short time. Wait a few minutes and send again. Your answers are still here.";
