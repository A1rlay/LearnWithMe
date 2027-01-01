import { deepStrictEqual } from "node:assert";

import { parseNewTypeForm } from "../../../lib/qm-authoring";

function form(fields: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) fd.set(key, value);
  return fd;
}

async function main() {
  deepStrictEqual(
    parseNewTypeForm("FILL_BLANK", form({ fb_sentence: "  She ___ home.  ", fb_answer: " went " })),
    { ok: true, data: { sentence: "She ___ home.", answer: "went" } },
  );
  deepStrictEqual(
    parseNewTypeForm("FILL_BLANK", form({ fb_sentence: "She ___ and ___ home.", fb_answer: "went" })),
    { ok: false, error: "Write the sentence with one blank, shown as ___." },
  );

  deepStrictEqual(
    parseNewTypeForm("TRUE_FALSE", form({ tf_statement: "The sky is blue.", tf_isTrue: "true", tf_explanation: "" })),
    { ok: true, data: { statement: "The sky is blue.", isTrue: true } },
  );
  deepStrictEqual(
    parseNewTypeForm("TRUE_FALSE", form({ tf_statement: "The sky is blue.", tf_explanation: "" })),
    { ok: false, error: "Choose True or False." },
  );

  deepStrictEqual(
    parseNewTypeForm("SENTENCE_ORDER", form({ so_sentence: "The cat sat." })),
    { ok: true, data: { words: ["The", "cat", "sat."] } },
  );
  deepStrictEqual(
    parseNewTypeForm("SENTENCE_ORDER", form({ so_sentence: "Hello world" })),
    { ok: false, error: "Write a sentence of 3 to 30 words." },
  );

  deepStrictEqual(
    parseNewTypeForm("WORD_SCRAMBLE", form({ ws_word: "cat" })),
    { ok: true, data: { word: "cat" } },
  );
  deepStrictEqual(
    parseNewTypeForm("WORD_SCRAMBLE", form({ ws_word: "cat dog" })),
    { ok: false, error: "Write one word, 2 to 30 letters, no spaces." },
  );

  deepStrictEqual(
    parseNewTypeForm("FLASHCARD", form({ fc_front: "hola", fc_back: "hello", fc_frontLabel: "Spanish", fc_backLabel: "" })),
    { ok: true, data: { front: "hola", back: "hello", frontLabel: "Spanish" } },
  );
  deepStrictEqual(
    parseNewTypeForm("FLASHCARD", form({ fc_front: "  ", fc_back: "hello" })),
    { ok: false, error: "Write the front of the card (up to 200 characters)." },
  );

  console.log("T-002 ok");
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
