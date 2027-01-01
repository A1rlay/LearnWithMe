import { deepStrictEqual, notStrictEqual, strictEqual } from "node:assert";

import { scoreQMAnswer } from "../../../lib/qm-scoring";
import { readData } from "../../../lib/qm-schemas";
import { isTypedCorrect, scrambleWord, shuffledOrder } from "../../../lib/qm-text";

async function main() {
  const typed: [string, unknown, boolean][] = [
    ["went", "  Went.", true],
    ["don't", "don\u2019t", true],
    ["caf\u00e9", "cafe", false],
    ["ice cream", "ice   cream", true],
    ["print()", "print", false],
    ["Stop!", "stop", false],
    ["x", "", false],
    ["x", ".", false],
    ["went", 5, false],
  ];
  for (const [expected, got, want] of typed) {
    strictEqual(isTypedCorrect(expected, got), want, `isTypedCorrect(${JSON.stringify(expected)}, ${JSON.stringify(got)})`);
  }

  const fill = { type: "FILL_BLANK", data: { sentence: "She ___ home.", answer: "went" } };
  strictEqual(scoreQMAnswer(fill, "  Went."), true);
  strictEqual(scoreQMAnswer(fill, "came"), false);
  strictEqual(scoreQMAnswer({ type: "FILL_BLANK", data: {} }, "went"), null);
  strictEqual(readData("FILL_BLANK", {}), null);

  const tf = (isTrue: boolean) => ({ type: "TRUE_FALSE", data: { statement: "The sky is blue.", isTrue } });
  strictEqual(scoreQMAnswer(tf(true), true), true);
  strictEqual(scoreQMAnswer(tf(true), false), false);
  strictEqual(scoreQMAnswer(tf(true), "true"), false);

  const order = { type: "SENTENCE_ORDER", data: { words: ["the", "cat", "the", "end"] } };
  strictEqual(scoreQMAnswer(order, [2, 1, 0, 3]), true);
  strictEqual(scoreQMAnswer(order, [0, 1, 2]), false);
  strictEqual(scoreQMAnswer(order, [0, 0, 2, 3]), false);

  const scramble = { type: "WORD_SCRAMBLE", data: { word: "cat" } };
  strictEqual(scoreQMAnswer(scramble, "Cat"), true);
  strictEqual(scoreQMAnswer(scramble, "act"), false);

  const card = { type: "FLASHCARD", data: { front: "hola", back: "hello" } };
  strictEqual(scoreQMAnswer(card, true), null);
  strictEqual(scoreQMAnswer(card, false), null);

  notStrictEqual(scrambleWord("ab"), "ab");
  strictEqual(scrambleWord("cat"), scrambleWord("cat"));

  const items = ["a", "b", "c", "d", "e"];
  deepStrictEqual(shuffledOrder(items, "seed"), shuffledOrder(items, "seed"));
  deepStrictEqual([...shuffledOrder(items, "seed")].sort(), [0, 1, 2, 3, 4]);
  deepStrictEqual(shuffledOrder([], "seed"), []);

  console.log("T-001 ok");
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
