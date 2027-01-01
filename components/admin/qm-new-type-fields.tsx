"use client";

import { readData, type NewQMType } from "@/lib/qm-schemas";
import type { QMQuestionData } from "@/server/data/question-maker";

const labelClass = "text-sm font-medium text-fg";
const helpClass = "text-sm text-muted";

function Star() {
  return <span aria-hidden="true" className="text-accent-text">*</span>;
}

function Field({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-1.5">{children}</div>;
}

function FieldLabel({ htmlFor, required, children }: { htmlFor: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className={labelClass}>
      {children}
      {required && <> <Star /></>}
    </label>
  );
}

function Help({ id, children }: { id: string; children: React.ReactNode }) {
  return <p id={id} className={helpClass}>{children}</p>;
}

export function NewTypeFields({ type, data }: { type: NewQMType; data: QMQuestionData | null }) {
  const saved = data === null ? null : readData(type, data);

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-line p-5">
      {type === "FILL_BLANK" && <FillBlankFields saved={saved} />}
      {type === "TRUE_FALSE" && <TrueFalseFields saved={saved} />}
      {type === "SENTENCE_ORDER" && <SentenceOrderFields saved={saved} />}
      {type === "WORD_SCRAMBLE" && <WordScrambleFields saved={saved} />}
      {type === "FLASHCARD" && <FlashcardFields saved={saved} />}
    </div>
  );
}

function FillBlankFields({ saved }: { saved: QMQuestionData | null }) {
  const fb = saved !== null && "sentence" in saved ? saved : null;
  return (
    <>
      <Field>
        <FieldLabel htmlFor="fb_sentence" required>Sentence with the blank</FieldLabel>
        <textarea
          id="fb_sentence"
          name="fb_sentence"
          rows={2}
          aria-required="true"
          aria-describedby="fb_sentence-help"
          placeholder="e.g. She ___ to school yesterday."
          defaultValue={fb?.sentence ?? ""}
          className="field"
        />
        <Help id="fb_sentence-help">Type three underscores (___) where the blank goes.</Help>
      </Field>
      <Field>
        <FieldLabel htmlFor="fb_answer" required>Missing word or words</FieldLabel>
        <input
          id="fb_answer"
          name="fb_answer"
          aria-required="true"
          aria-describedby="fb_answer-help"
          placeholder="e.g. went"
          defaultValue={fb?.answer ?? ""}
          className="field"
        />
        <Help id="fb_answer-help">Capital letters do not matter. Accents do.</Help>
      </Field>
    </>
  );
}

function TrueFalseFields({ saved }: { saved: QMQuestionData | null }) {
  const tf = saved !== null && "statement" in saved ? saved : null;
  return (
    <>
      <Field>
        <FieldLabel htmlFor="tf_statement" required>Statement</FieldLabel>
        <textarea
          id="tf_statement"
          name="tf_statement"
          rows={2}
          aria-required="true"
          placeholder="e.g. Water boils at 100 °C at sea level."
          defaultValue={tf?.statement ?? ""}
          className="field"
        />
      </Field>
      <fieldset className="flex flex-col">
        <legend className="mb-2 text-sm font-medium text-fg">
          This statement is <Star />
        </legend>
        <div className="flex flex-wrap gap-2">
          <label className="toggle-chip toggle-chip-lg">
            <input
              type="radio"
              name="tf_isTrue"
              value="true"
              defaultChecked={tf?.isTrue === true}
              className="sr-only"
            />
            True
          </label>
          <label className="toggle-chip toggle-chip-lg">
            <input
              type="radio"
              name="tf_isTrue"
              value="false"
              defaultChecked={tf?.isTrue === false}
              className="sr-only"
            />
            False
          </label>
        </div>
      </fieldset>
      <Field>
        <FieldLabel htmlFor="tf_explanation">Why? (optional)</FieldLabel>
        <textarea
          id="tf_explanation"
          name="tf_explanation"
          rows={2}
          aria-describedby="tf_explanation-help"
          defaultValue={tf?.explanation ?? ""}
          className="field"
        />
        <Help id="tf_explanation-help">Learners see this after they answer.</Help>
      </Field>
    </>
  );
}

function SentenceOrderFields({ saved }: { saved: QMQuestionData | null }) {
  const so = saved !== null && "words" in saved ? saved : null;
  return (
    <Field>
      <FieldLabel htmlFor="so_sentence" required>Sentence in the right order</FieldLabel>
      <textarea
        id="so_sentence"
        name="so_sentence"
        rows={2}
        aria-required="true"
        aria-describedby="so_sentence-help"
        placeholder="e.g. I have never been to Japan."
        defaultValue={so?.words.join(" ") ?? ""}
        className="field"
      />
      <Help id="so_sentence-help">Learners get these words mixed up. 3 to 30 words, split at the spaces.</Help>
    </Field>
  );
}

function WordScrambleFields({ saved }: { saved: QMQuestionData | null }) {
  const ws = saved !== null && "word" in saved ? saved : null;
  return (
    <Field>
      <FieldLabel htmlFor="ws_word" required>Word</FieldLabel>
      <input
        id="ws_word"
        name="ws_word"
        autoCapitalize="none"
        aria-required="true"
        aria-describedby="ws_word-help"
        placeholder="e.g. library"
        defaultValue={ws?.word ?? ""}
        className="field"
      />
      <Help id="ws_word-help">Learners get the letters mixed up. One word, 2 to 30 letters.</Help>
    </Field>
  );
}

function FlashcardFields({ saved }: { saved: QMQuestionData | null }) {
  const fc = saved !== null && "front" in saved ? saved : null;
  return (
    <>
      <Field>
        <FieldLabel htmlFor="fc_front" required>Front</FieldLabel>
        <textarea
          id="fc_front"
          name="fc_front"
          rows={2}
          aria-required="true"
          defaultValue={fc?.front ?? ""}
          className="field"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="fc_back" required>Back</FieldLabel>
        <textarea
          id="fc_back"
          name="fc_back"
          rows={3}
          aria-required="true"
          aria-describedby="fc_back-help"
          defaultValue={fc?.back ?? ""}
          className="field"
        />
        <Help id="fc_back-help">Learners rate themselves, so a flashcard never counts as right or wrong.</Help>
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="fc_frontLabel">Name of the front (optional)</FieldLabel>
          <input
            id="fc_frontLabel"
            name="fc_frontLabel"
            placeholder="Front"
            defaultValue={fc?.frontLabel ?? ""}
            className="field"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="fc_backLabel">Name of the back (optional)</FieldLabel>
          <input
            id="fc_backLabel"
            name="fc_backLabel"
            placeholder="Back"
            defaultValue={fc?.backLabel ?? ""}
            className="field"
          />
        </Field>
      </div>
    </>
  );
}
