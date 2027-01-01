import { deepStrictEqual, strictEqual } from "node:assert";

import type { QMQuestionData, QMQuestionDetail } from "../../../server/data/question-maker";
import {
  canShow,
  checkAnswer,
  feedback,
  forward,
  isOver,
  isReady,
  setAnswer,
  startRound,
  summary,
  verdict,
  yourAnswer,
  type Round,
} from "../../../lib/quiz-round";

function make(order: number, type: QMQuestionDetail["type"], data: QMQuestionData): QMQuestionDetail {
  return { id: `q${order}`, order, type, prompt: "Prompt", hint: null, data };
}

async function main() {
  const mo = make(0, "MULTIPLE_OPTION", {
    options: ["cat", "dog", "fish"],
    correctIndex: 1,
    explanation: "  Dogs bark.  ",
  });
  const open = make(1, "OPEN_ANSWER", { referenceAnswer: "A model answer." });
  const matcher = make(2, "MATCHER", {
    pairs: [
      { left: "cat", right: "chat" },
      { left: "dog", right: "chien" },
    ],
  });
  const classifier = make(3, "CLASSIFIER", {
    categories: ["Animals", "Plants"],
    items: [
      { text: "cat", categoryIndex: 0 },
      { text: "oak", categoryIndex: 1 },
    ],
  });
  const order = make(4, "SENTENCE_ORDER", { words: ["The", "cat", "sat"] });
  const fill = make(5, "FILL_BLANK", { sentence: "Space is ___.", answer: "infinite" });
  const tf = make(6, "TRUE_FALSE", {
    statement: "Water boils at 100 C at sea level.",
    isTrue: true,
    explanation: "  At sea level it does.  ",
  });
  const scramble = make(7, "WORD_SCRAMBLE", { word: "planet" });
  const card = make(8, "FLASHCARD", { front: "Capital of France?", back: "Paris" });
  const questions = [mo, open, matcher, classifier, order, fill, tf, scramble, card];

  const fresh = startRound(questions.length, false);
  const at = (i: number): Round => ({ ...fresh, at: i });

  // tap the right option, then another
  const tapped = setAnswer(fresh, mo, 1);
  strictEqual(tapped.marks[0], "right");
  deepStrictEqual(setAnswer(tapped, mo, 2), tapped);

  // forward
  strictEqual(forward(fresh).at, 0);
  strictEqual(forward(tapped).at, 1);

  // MATCHER with one null, then full and wrong
  const gap = setAnswer(at(2), matcher, [0, null]);
  strictEqual(isReady(matcher, [0, null]), false);
  strictEqual(checkAnswer(gap, matcher).marks[2], null);
  const wrongMatch = checkAnswer(setAnswer(at(2), matcher, [1, 0]), matcher);
  strictEqual(wrongMatch.marks[2], "miss");
  deepStrictEqual(feedback(matcher, "miss").answer, ["cat → chat", "dog → chien"]);
  strictEqual(verdict(matcher, [0, 1]), "right");
  deepStrictEqual(yourAnswer(matcher, [1, null]), ["cat → chien", "dog → …"]);

  // CLASSIFIER and SENTENCE_ORDER right
  const classified = checkAnswer(setAnswer(at(3), classifier, [0, 1]), classifier);
  strictEqual(classified.marks[3], "right");
  deepStrictEqual(feedback(classifier, "right").answer, null);
  const ordered = checkAnswer(setAnswer(at(4), order, [0, 1, 2]), order);
  strictEqual(ordered.marks[4], "right");
  deepStrictEqual(feedback(order, "right").answer, null);
  deepStrictEqual(yourAnswer(order, [2, 0, 1]), ["sat The cat"]);

  // FILL_BLANK: blank is not ready, the typed answer is right
  strictEqual(isReady(fill, "  "), false);
  strictEqual(checkAnswer(setAnswer(at(5), fill, "  "), fill).marks[5], null);
  const filled = checkAnswer(setAnswer(at(5), fill, " Infinite. "), fill);
  strictEqual(filled.marks[5], "right");
  deepStrictEqual(feedback(fill, "right").answer, null);

  // OPEN_ANSWER is sent, not graded
  const sent = checkAnswer(setAnswer(at(1), open, "Some text"), open);
  strictEqual(sent.marks[1], "sent");
  deepStrictEqual(feedback(open, "sent"), { reason: null, answer: null });

  // FLASHCARD is self-rated
  const selfRated = setAnswer(at(8), card, false);
  strictEqual(selfRated.marks[8], "self");
  strictEqual(verdict(card, true), "self");

  // explanation as the reason
  deepStrictEqual(feedback(mo, "right").reason, "Dogs bark.");
  deepStrictEqual(feedback(mo, "miss").reason, "Dogs bark.");
  const noReason = make(0, "MULTIPLE_OPTION", { options: ["cat", "dog"], correctIndex: 0, explanation: "   " });
  deepStrictEqual(feedback(noReason, "right").reason, null);

  // canShow
  strictEqual(canShow({ ...tf, data: {} as QMQuestionData }), false);
  strictEqual(canShow(tf), true);

  // the input round is not changed
  const before = structuredClone(at(1));
  setAnswer(at(1), open, "changed");
  deepStrictEqual(at(1), before);

  // a whole round, in order
  let round = startRound(questions.length, false);
  round = forward(checkAnswer(setAnswer(round, mo, 1), mo));
  round = forward(checkAnswer(setAnswer(round, open, "A model answer."), open));
  round = forward(checkAnswer(setAnswer(round, matcher, [1, 0]), matcher));
  round = forward(checkAnswer(setAnswer(round, classifier, [0, 1]), classifier));
  round = forward(checkAnswer(setAnswer(round, order, [0, 1, 2]), order));
  round = forward(checkAnswer(setAnswer(round, fill, " Infinite. "), fill));
  round = forward(setAnswer(round, tf, false));
  round = forward(checkAnswer(setAnswer(round, scramble, "planet"), scramble));
  round = setAnswer(round, card, false);
  strictEqual(round.at, 8);
  strictEqual(forward(round).at, 8);
  strictEqual(isOver(round), true);
  strictEqual(isOver(fresh), false);

  const result = summary(questions, round);
  strictEqual(result.right, 5);
  strictEqual(result.graded, 7);
  strictEqual(result.waiting, 1);
  deepStrictEqual(
    result.wrong.map((q) => q.id),
    ["q2", "q6", "q8"],
  );

  console.log("T-017 ok");
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
