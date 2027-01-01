import { readData } from "@/lib/qm-schemas";
import { isTypedCorrect } from "@/lib/qm-text";
import type {
  ClassifierData,
  MatcherData,
  MultipleOptionData,
  QMQuestionData,
} from "@/server/data/question-maker";

/**
 * Pure QuestionMaker grading, shared by the server (authoritative — this is what
 * is stored and charted) and the quiz client (instant feedback only).
 * `null` = needs an expert's review (open answers) or not auto-gradable yet.
 */
export function scoreQMAnswer(
  question: { type: string; data: unknown },
  answer: unknown,
): boolean | null {
  const data = question.data as QMQuestionData;
  switch (question.type) {
    case "MULTIPLE_OPTION":
      return answer === (data as MultipleOptionData).correctIndex;
    case "OPEN_ANSWER":
      return null;
    case "MATCHER": {
      const d = data as MatcherData;
      if (!Array.isArray(answer) || d.pairs.length === 0) return false;
      return d.pairs.every((_, i) => (answer as (number | null)[])[i] === i);
    }
    case "CLASSIFIER": {
      const d = data as ClassifierData;
      if (!Array.isArray(answer) || d.items.length === 0) return false;
      return d.items.every((item, i) => (answer as (number | null)[])[i] === item.categoryIndex);
    }
    case "FILL_BLANK": {
      const d = readData("FILL_BLANK", question.data);
      return d && "answer" in d ? isTypedCorrect(d.answer, answer) : null;
    }
    case "TRUE_FALSE": {
      const d = readData("TRUE_FALSE", question.data);
      return d && "isTrue" in d ? answer === d.isTrue : null;
    }
    case "SENTENCE_ORDER": {
      const d = readData("SENTENCE_ORDER", question.data);
      if (!d || !("words" in d)) return null;
      const words = d.words;
      const n = words.length;
      const picks: unknown[] = Array.isArray(answer) ? answer : [];
      if (picks.length !== n) return false;
      if (!picks.every((i): i is number => typeof i === "number" && Number.isInteger(i) && i >= 0 && i < n)) {
        return false;
      }
      if (new Set(picks).size !== n) return false;
      return picks.every((w, p) => words[w] === words[p]);
    }
    case "WORD_SCRAMBLE": {
      const d = readData("WORD_SCRAMBLE", question.data);
      return d && "word" in d ? isTypedCorrect(d.word, answer) : null;
    }
    case "FLASHCARD":
      return null;
    default:
      return null;
  }
}
