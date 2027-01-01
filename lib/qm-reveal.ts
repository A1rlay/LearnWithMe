import { readData } from "@/lib/qm-schemas";

export type Reveal = { label: "Answer" | "Reference answer"; lines: string[]; note: string | null };

const MAX_LETTERS = 26;

function none(label: Reveal["label"] = "Answer"): Reveal {
  return { label, lines: [], note: null };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isIndex(v: unknown, length: number): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < length;
}

function isStringList(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((s) => typeof s === "string");
}

function isPair(v: unknown): v is { left: string; right: string } {
  return isRecord(v) && typeof v.left === "string" && typeof v.right === "string";
}

function isClassifierItem(v: unknown): v is { text: string; categoryIndex: number } {
  return isRecord(v) && typeof v.text === "string" && typeof v.categoryIndex === "number";
}

function revealMultipleOption(data: unknown): Reveal {
  if (!isRecord(data)) return none();
  const options = data.options;
  const correct = data.correctIndex;
  if (!isStringList(options) || !isIndex(correct, options.length) || correct >= MAX_LETTERS) {
    return none();
  }
  return {
    label: "Answer",
    lines: [`${String.fromCharCode(65 + correct)}. ${options[correct]}`],
    note: null,
  };
}

function revealOpenAnswer(data: unknown): Reveal {
  const label = "Reference answer";
  if (!isRecord(data) || typeof data.referenceAnswer !== "string") return none(label);
  const reference = data.referenceAnswer;
  if (reference.trim() === "") return none(label);
  return { label, lines: [reference], note: null };
}

function revealMatcher(data: unknown): Reveal {
  if (!isRecord(data) || !Array.isArray(data.pairs) || !data.pairs.every(isPair)) return none();
  return {
    label: "Answer",
    lines: data.pairs.map((pair) => `${pair.left} → ${pair.right}`),
    note: null,
  };
}

function revealClassifier(data: unknown): Reveal {
  if (!isRecord(data) || !isStringList(data.categories)) return none();
  const categories = data.categories;
  if (!Array.isArray(data.items) || !data.items.every(isClassifierItem)) return none();
  const items = data.items;
  if (!items.every((item) => isIndex(item.categoryIndex, categories.length))) return none();
  return {
    label: "Answer",
    lines: categories.map((category, index) => {
      const texts = items.filter((item) => item.categoryIndex === index).map((item) => item.text);
      return `${category}: ${texts.length > 0 ? texts.join(", ") : "(none)"}`;
    }),
    note: null,
  };
}

function revealFillBlank(data: unknown): Reveal {
  const d = readData("FILL_BLANK", data);
  if (!d || !("answer" in d)) return none();
  return {
    label: "Answer",
    lines: [d.sentence.replace(/_{3,}/, () => d.answer)],
    note: d.answer,
  };
}

function revealTrueFalse(data: unknown): Reveal {
  const d = readData("TRUE_FALSE", data);
  if (!d || !("isTrue" in d)) return none();
  return {
    label: "Answer",
    lines: [d.isTrue ? "True" : "False"],
    note: d.explanation ? d.explanation : null,
  };
}

function revealSentenceOrder(data: unknown): Reveal {
  const d = readData("SENTENCE_ORDER", data);
  if (!d || !("words" in d)) return none();
  return { label: "Answer", lines: [d.words.join(" ")], note: null };
}

function revealWordScramble(data: unknown): Reveal {
  const d = readData("WORD_SCRAMBLE", data);
  if (!d || !("word" in d)) return none();
  return { label: "Answer", lines: [d.word], note: null };
}

function revealFlashcard(data: unknown): Reveal {
  const d = readData("FLASHCARD", data);
  if (!d || !("back" in d)) return none();
  return { label: "Answer", lines: [d.back], note: null };
}

export function revealAnswer(question: { type: string; data: unknown }): Reveal {
  switch (question.type) {
    case "MULTIPLE_OPTION":
      return revealMultipleOption(question.data);
    case "OPEN_ANSWER":
      return revealOpenAnswer(question.data);
    case "MATCHER":
      return revealMatcher(question.data);
    case "CLASSIFIER":
      return revealClassifier(question.data);
    case "FILL_BLANK":
      return revealFillBlank(question.data);
    case "TRUE_FALSE":
      return revealTrueFalse(question.data);
    case "SENTENCE_ORDER":
      return revealSentenceOrder(question.data);
    case "WORD_SCRAMBLE":
      return revealWordScramble(question.data);
    case "FLASHCARD":
      return revealFlashcard(question.data);
    default:
      return none();
  }
}
