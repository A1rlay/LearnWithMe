import type { QMQuestionDetail } from "@/server/data/question-maker";

import { revealAnswer } from "@/lib/qm-reveal";
import { wrongIds } from "@/lib/qm-retry";
import { isNewType, readData } from "@/lib/qm-schemas";
import { scoreQMAnswer } from "@/lib/qm-scoring";

export type Mark = "right" | "miss" | "sent" | "self";
export type Round = { practice: boolean; at: number; answers: unknown[]; marks: (Mark | null)[] };
export type Summary = { right: number; graded: number; waiting: number; wrong: QMQuestionDetail[] };

/** Types that show their answer on a miss. The other types show it in their rows. */
const REVEAL_ON_MISS: readonly string[] = ["FILL_BLANK", "WORD_SCRAMBLE", "SENTENCE_ORDER", "MATCHER", "CLASSIFIER"];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function field(data: unknown, key: string): unknown {
  return isRecord(data) ? data[key] : undefined;
}

function textField(data: unknown, key: string): string | null {
  const v = field(data, key);
  return typeof v === "string" ? v : null;
}

function listField(data: unknown, key: string): unknown[] | null {
  const v = field(data, key);
  return Array.isArray(v) ? v : null;
}

function strings(list: unknown[] | null): string[] | null {
  if (list === null) return null;
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== "string") return null;
    out.push(item);
  }
  return out;
}

function pairsOf(data: unknown): { left: string; right: string }[] | null {
  const list = listField(data, "pairs");
  if (list === null) return null;
  const out: { left: string; right: string }[] = [];
  for (const pair of list) {
    const left = textField(pair, "left");
    const right = textField(pair, "right");
    if (left === null || right === null) return null;
    out.push({ left, right });
  }
  return out;
}

function itemTexts(data: unknown): string[] | null {
  const list = listField(data, "items");
  if (list === null) return null;
  const out: string[] = [];
  for (const item of list) {
    const text = textField(item, "text");
    if (text === null) return null;
    out.push(text);
  }
  return out;
}

function lengthOf(data: unknown, key: string): number | null {
  return listField(data, key)?.length ?? null;
}

/** A whole number in range `0..length-1`, or null. */
function indexIn(picked: unknown, length: number): number | null {
  return typeof picked === "number" && Number.isInteger(picked) && picked >= 0 && picked < length ? picked : null;
}

/** An array as long as `length` with no gap (null or missing) in it. */
function allPicked(value: unknown, length: number | null): boolean {
  if (!Array.isArray(value) || length === null || value.length !== length) return false;
  const picks: unknown[] = value;
  for (let i = 0; i < picks.length; i++) {
    if (picks[i] === null || picks[i] === undefined) return false;
  }
  return true;
}

/** The round may take an answer only while the current question has no mark. */
function isOpen(round: Round): boolean {
  return round.at >= 0 && round.at < round.marks.length && round.marks[round.at] === null;
}

function withMark(round: Round, mark: Mark): Round {
  return { ...round, marks: round.marks.map((m, i) => (i === round.at ? mark : m)) };
}

export function startRound(total: number, practice: boolean): Round {
  return {
    practice,
    at: 0,
    answers: Array.from({ length: total }, () => null),
    marks: Array.from({ length: total }, () => null),
  };
}

export function isTap(question: QMQuestionDetail): boolean {
  return question.type === "MULTIPLE_OPTION" || question.type === "TRUE_FALSE" || question.type === "FLASHCARD";
}

export function canShow(question: QMQuestionDetail): boolean {
  if (isNewType(question.type)) {
    return readData(question.type, question.data) !== null;
  }
  return true;
}

export function isReady(question: QMQuestionDetail, value: unknown): boolean {
  switch (question.type) {
    case "MULTIPLE_OPTION":
      return typeof value === "number";
    case "TRUE_FALSE":
    case "FLASHCARD":
      return typeof value === "boolean";
    case "OPEN_ANSWER":
    case "FILL_BLANK":
    case "WORD_SCRAMBLE":
      return typeof value === "string" && value.trim() !== "";
    case "MATCHER":
      return allPicked(value, lengthOf(question.data, "pairs"));
    case "CLASSIFIER":
      return allPicked(value, lengthOf(question.data, "items"));
    case "SENTENCE_ORDER":
      return Array.isArray(value) && value.length === lengthOf(question.data, "words");
    default:
      return false;
  }
}

export function verdict(question: QMQuestionDetail, value: unknown): Mark {
  if (question.type === "FLASHCARD") return "self";
  const graded = scoreQMAnswer(question, value);
  if (graded === true) return "right";
  if (graded === false) return "miss";
  return "sent";
}

export function setAnswer(round: Round, question: QMQuestionDetail, value: unknown): Round {
  if (!isOpen(round)) return round;
  const answers = round.answers.map((answer, i) => (i === round.at ? value : answer));
  const next: Round = { ...round, answers };
  return isTap(question) && isReady(question, value) ? withMark(next, verdict(question, value)) : next;
}

export function checkAnswer(round: Round, question: QMQuestionDetail): Round {
  if (!isOpen(round)) return round;
  const value = round.answers[round.at];
  if (!isReady(question, value)) return round;
  return withMark(round, verdict(question, value));
}

export function forward(round: Round): Round {
  if (round.at >= round.marks.length - 1 || round.marks[round.at] === null) return round;
  return { ...round, at: round.at + 1 };
}

export function isOver(round: Round): boolean {
  return round.marks.every((mark) => mark !== null);
}

function reasonOf(question: QMQuestionDetail): string | null {
  if (question.type !== "MULTIPLE_OPTION" && question.type !== "TRUE_FALSE") return null;
  const text = textField(question.data, "explanation");
  if (text === null || text.trim() === "") return null;
  return text.trim();
}

export function feedback(
  question: QMQuestionDetail,
  mark: Mark,
): { reason: string | null; answer: string[] | null } {
  const reason = mark === "right" || mark === "miss" ? reasonOf(question) : null;
  const lines = mark === "miss" && REVEAL_ON_MISS.includes(question.type) ? revealAnswer(question).lines : [];
  return { reason, answer: lines.length > 0 ? [...lines] : null };
}

export function yourAnswer(question: QMQuestionDetail, value: unknown): string[] {
  switch (question.type) {
    case "MULTIPLE_OPTION": {
      const options = strings(listField(question.data, "options"));
      if (options === null) return [];
      const i = indexIn(value, options.length);
      return i === null ? [] : [options[i]];
    }
    case "TRUE_FALSE":
      return typeof value === "boolean" ? [value ? "True" : "False"] : [];
    case "FLASHCARD":
      if (value === true) return ["I knew it"];
      if (value === false) return ["Not yet"];
      return [];
    case "OPEN_ANSWER":
    case "FILL_BLANK":
    case "WORD_SCRAMBLE":
      return typeof value === "string" && value.trim() !== "" ? [value] : [];
    case "SENTENCE_ORDER": {
      const words = strings(listField(question.data, "words"));
      if (words === null || !Array.isArray(value)) return [];
      const picks: unknown[] = value;
      const shown: string[] = [];
      for (const pick of picks) {
        const i = indexIn(pick, words.length);
        if (i !== null) shown.push(words[i]);
      }
      return shown.length > 0 ? [shown.join(" ")] : [];
    }
    case "MATCHER": {
      const pairs = pairsOf(question.data);
      if (pairs === null || !Array.isArray(value)) return [];
      const picks: unknown[] = value;
      return pairs.map((pair, i) => {
        const j = indexIn(picks[i], pairs.length);
        return `${pair.left} → ${j === null ? "…" : pairs[j].right}`;
      });
    }
    case "CLASSIFIER": {
      const categories = strings(listField(question.data, "categories"));
      const texts = itemTexts(question.data);
      if (categories === null || texts === null || !Array.isArray(value)) return [];
      const picks: unknown[] = value;
      return texts.map((text, i) => {
        const j = indexIn(picks[i], categories.length);
        return `${text} → ${j === null ? "…" : categories[j]}`;
      });
    }
    default:
      return [];
  }
}

export function summary(questions: QMQuestionDetail[], round: Round): Summary {
  const marks = questions.map((_, i) => round.marks[i] ?? null);
  const rows = questions.map((question, i) => ({
    question: { id: question.id, type: question.type },
    studentAnswer: round.answers[i],
    isCorrect: marks[i] === "right" ? true : marks[i] === "miss" ? false : null,
  }));
  const retry = new Set(wrongIds(rows));
  return {
    right: marks.filter((m) => m === "right").length,
    graded: marks.filter((m) => m === "right" || m === "miss").length,
    waiting: marks.filter((m) => m === "sent").length,
    wrong: questions.filter((question) => retry.has(question.id)),
  };
}
