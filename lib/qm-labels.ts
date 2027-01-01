import type { QMQuestionType } from "@/server/data/question-maker";

export const QM_TYPE_LABEL: Record<QMQuestionType, string> = {
  MULTIPLE_OPTION: "Multiple option",
  OPEN_ANSWER: "Open answer",
  MATCHER: "Matcher",
  CLASSIFIER: "Classifier",
  FILL_BLANK: "Fill the blank",
  TRUE_FALSE: "True or false",
  SENTENCE_ORDER: "Sentence order",
  WORD_SCRAMBLE: "Word scramble",
  FLASHCARD: "Flashcard",
};

export const QM_TYPES: readonly QMQuestionType[] = [
  "MULTIPLE_OPTION", "OPEN_ANSWER", "MATCHER", "CLASSIFIER", "FILL_BLANK",
  "TRUE_FALSE", "SENTENCE_ORDER", "WORD_SCRAMBLE", "FLASHCARD",
];

/** Example prompts for the newer types: what the learner is asked to do. */
export const PROMPT_EXAMPLE: Partial<Record<QMQuestionType, string>> = {
  FILL_BLANK: "e.g. Write the missing word.",
  TRUE_FALSE: "e.g. Is this true?",
  SENTENCE_ORDER: "e.g. Put the words in order.",
  WORD_SCRAMBLE: "e.g. Put the letters in order.",
  FLASHCARD: "e.g. What does this word mean?",
};
