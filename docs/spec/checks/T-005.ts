import { deepStrictEqual, strictEqual } from "node:assert";

import { revealAnswer } from "../../../lib/qm-reveal";
import { wrongIds } from "../../../lib/qm-retry";

async function main() {
  deepStrictEqual(
    revealAnswer({ type: "MULTIPLE_OPTION", data: { options: ["Red", "Blue", "Green"], correctIndex: 1 } }),
    { label: "Answer", lines: ["B. Blue"], note: null },
  );
  deepStrictEqual(
    revealAnswer({ type: "MULTIPLE_OPTION", data: { options: ["Red"], correctIndex: 3 } }),
    { label: "Answer", lines: [], note: null },
  );
  deepStrictEqual(
    revealAnswer({ type: "OPEN_ANSWER", data: { referenceAnswer: "Paris" } }),
    { label: "Reference answer", lines: ["Paris"], note: null },
  );
  deepStrictEqual(
    revealAnswer({ type: "OPEN_ANSWER", data: { referenceAnswer: "  " } }),
    { label: "Reference answer", lines: [], note: null },
  );
  deepStrictEqual(
    revealAnswer({
      type: "MATCHER",
      data: { pairs: [{ left: "cat", right: "chat" }, { left: "dog", right: "chien" }] },
    }),
    { label: "Answer", lines: ["cat \u2192 chat", "dog \u2192 chien"], note: null },
  );
  deepStrictEqual(
    revealAnswer({
      type: "CLASSIFIER",
      data: {
        categories: ["Fruit", "Veg"],
        items: [
          { text: "apple", categoryIndex: 0 },
          { text: "kale", categoryIndex: 1 },
          { text: "pear", categoryIndex: 0 },
        ],
      },
    }),
    { label: "Answer", lines: ["Fruit: apple, pear", "Veg: kale"], note: null },
  );
  deepStrictEqual(
    revealAnswer({
      type: "CLASSIFIER",
      data: { categories: ["Fruit", "Veg"], items: [{ text: "apple", categoryIndex: 0 }] },
    }),
    { label: "Answer", lines: ["Fruit: apple", "Veg: (none)"], note: null },
  );
  deepStrictEqual(
    revealAnswer({ type: "FILL_BLANK", data: { sentence: "She ___ home.", answer: "went" } }),
    { label: "Answer", lines: ["She went home."], note: "went" },
  );
  deepStrictEqual(
    revealAnswer({ type: "TRUE_FALSE", data: { statement: "Ice is hot.", isTrue: false, explanation: "Ice is cold." } }),
    { label: "Answer", lines: ["False"], note: "Ice is cold." },
  );
  deepStrictEqual(
    revealAnswer({ type: "TRUE_FALSE", data: { statement: "Ice is cold.", isTrue: true } }),
    { label: "Answer", lines: ["True"], note: null },
  );
  deepStrictEqual(
    revealAnswer({ type: "SENTENCE_ORDER", data: { words: ["the", "cat", "sat"] } }),
    { label: "Answer", lines: ["the cat sat"], note: null },
  );
  deepStrictEqual(
    revealAnswer({ type: "WORD_SCRAMBLE", data: { word: "cat" } }),
    { label: "Answer", lines: ["cat"], note: null },
  );
  deepStrictEqual(
    revealAnswer({ type: "FLASHCARD", data: { front: "hola", back: "hello" } }),
    { label: "Answer", lines: ["hello"], note: null },
  );

  const types = [
    "MULTIPLE_OPTION",
    "OPEN_ANSWER",
    "MATCHER",
    "CLASSIFIER",
    "FILL_BLANK",
    "TRUE_FALSE",
    "SENTENCE_ORDER",
    "WORD_SCRAMBLE",
    "FLASHCARD",
  ];
  strictEqual(types.length, 9);
  for (const type of types) {
    const reveal = revealAnswer({ type, data: {} });
    deepStrictEqual(reveal.lines, [], `revealAnswer(${type}, {}) lines`);
  }

  deepStrictEqual(
    wrongIds([
      { question: { id: "q1", type: "MULTIPLE_OPTION" }, studentAnswer: 0, isCorrect: false },
      { question: { id: "q2", type: "MULTIPLE_OPTION" }, studentAnswer: 1, isCorrect: true },
      { question: { id: "q3", type: "OPEN_ANSWER" }, studentAnswer: "text", isCorrect: null },
      { question: { id: "q4", type: "FLASHCARD" }, studentAnswer: false, isCorrect: null },
      { question: { id: "q5", type: "FLASHCARD" }, studentAnswer: true, isCorrect: null },
      { question: { id: "q6", type: "FILL_BLANK" }, studentAnswer: "came", isCorrect: false },
    ]),
    ["q1", "q4", "q6"],
  );
  deepStrictEqual(wrongIds([]), []);

  console.log("T-005 ok");
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
