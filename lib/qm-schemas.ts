import { z } from "zod";

import type { QMQuestionData } from "@/server/data/question-maker";

export type NewQMType = "FILL_BLANK" | "TRUE_FALSE" | "SENTENCE_ORDER" | "WORD_SCRAMBLE" | "FLASHCARD";

const NEW_TYPES: readonly NewQMType[] = ["FILL_BLANK", "TRUE_FALSE", "SENTENCE_ORDER", "WORD_SCRAMBLE", "FLASHCARD"];

const BLANK_MSG = "Write the sentence with one blank, shown as ___.";
const ANSWER_MSG = "Write the missing word or words (up to 60 characters).";
const STATEMENT_MSG = "Write the statement (3 to 300 characters).";
const TRUE_FALSE_MSG = "Choose True or False.";
export const EXPLANATION_MSG = "Keep the explanation under 500 characters.";
const WORDS_MSG = "Write a sentence of 3 to 30 words.";
const SAME_WORDS_MSG = "The words must not all be the same.";
const SCRAMBLE_MSG = "Write one word, 2 to 30 letters, no spaces.";
const SCRAMBLE_LETTERS_MSG = "Use a word with at least two different letters.";
const FRONT_MSG = "Write the front of the card (up to 200 characters).";
const BACK_MSG = "Write the back of the card (up to 500 characters).";
const LABEL_MSG = "Keep labels under 30 characters.";

const FILL_BLANK = z.object({
  sentence: z
    .string()
    .trim()
    .min(3, BLANK_MSG)
    .max(300, BLANK_MSG)
    .refine((s) => (s.match(/_{3,}/g) ?? []).length === 1, BLANK_MSG),
  answer: z.string().trim().min(1, ANSWER_MSG).max(60, ANSWER_MSG),
  hint: z.string().optional(),
});

const TRUE_FALSE = z.object({
  statement: z.string().trim().min(3, STATEMENT_MSG).max(300, STATEMENT_MSG),
  isTrue: z.boolean(TRUE_FALSE_MSG),
  explanation: z.string().trim().max(500, EXPLANATION_MSG).optional(),
});

const SENTENCE_ORDER = z.object({
  words: z
    .array(z.string().min(1, WORDS_MSG).max(40, WORDS_MSG))
    .min(3, WORDS_MSG)
    .max(30, WORDS_MSG)
    .refine((words) => new Set(words.map((w) => w.toLowerCase())).size >= 2, SAME_WORDS_MSG),
});

const WORD_SCRAMBLE = z.object({
  word: z
    .string()
    .trim()
    .min(2, SCRAMBLE_MSG)
    .max(30, SCRAMBLE_MSG)
    .regex(/^[\p{L}\p{M}\p{N}'-]+$/u, SCRAMBLE_MSG)
    .refine((w) => new Set(w.toLowerCase()).size >= 2, SCRAMBLE_LETTERS_MSG),
  hint: z.string().optional(),
});

const FLASHCARD = z.object({
  front: z.string().trim().min(1, FRONT_MSG).max(200, FRONT_MSG),
  back: z.string().trim().min(1, BACK_MSG).max(500, BACK_MSG),
  frontLabel: z.string().trim().max(30, LABEL_MSG).optional(),
  backLabel: z.string().trim().max(30, LABEL_MSG).optional(),
});

export const NEW_TYPE_SCHEMAS = {
  FILL_BLANK,
  TRUE_FALSE,
  SENTENCE_ORDER,
  WORD_SCRAMBLE,
  FLASHCARD,
};

export function isNewType(type: string): type is NewQMType {
  return NEW_TYPES.some((t) => t === type);
}

export function readData(type: NewQMType, data: unknown): QMQuestionData | null {
  const parsed = NEW_TYPE_SCHEMAS[type].safeParse(data);
  return parsed.success ? parsed.data : null;
}
