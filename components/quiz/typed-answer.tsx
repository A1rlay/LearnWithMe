"use client";

import type { Mark } from "@/lib/quiz-round";
import { scrambleWord } from "@/lib/qm-text";
import { RichText } from "@/components/qm/rich-text";

import c from "./quiz.module.css";
import { Cross, Tick } from "./marks";

type Typed = {
  value: unknown;
  mark: Mark | null;
  onChange: (value: unknown) => void;
  onEnter: () => void;
};

function typedText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function Single({ className, value, mark, onChange, onEnter }: Typed & { className: string }) {
  const marked = mark !== null;
  const verdict = mark === "right" || mark === "miss" ? mark : null;
  return (
    <>
      <input
        type="text"
        className={className}
        aria-label="Your answer"
        value={typedText(value)}
        readOnly={marked}
        maxLength={200}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="done"
        data-mark={verdict ?? undefined}
        onChange={(e) => {
          if (!marked) onChange(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") onEnter();
        }}
      />
      {verdict === "right" && (
        <>
          <Tick />
          <span className="sr-only">Right</span>
        </>
      )}
      {verdict === "miss" && (
        <>
          <Cross />
          <span className="sr-only">Wrong</span>
        </>
      )}
    </>
  );
}

export function FillBlank({ sentence, ...typed }: Typed & { sentence: string }) {
  const blank = /_{3,}/.exec(sentence);
  if (blank === null) return null;
  const before = sentence.slice(0, blank.index);
  const after = sentence.slice(blank.index + blank[0].length);
  return (
    <div className={c.typed}>
      <p>
        <RichText text={before} />
        <Single {...typed} className={`${c.input} ${c.blank}`} />
        <RichText text={after} />
      </p>
    </div>
  );
}

export function Scramble({ word, ...typed }: Typed & { word: string }) {
  const scrambled = scrambleWord(word);
  return (
    <div className={c.typed}>
      <p className={c.letters} aria-label={Array.from(scrambled).join(" ")}>
        {scrambled}
      </p>
      <Single {...typed} className={c.input} />
    </div>
  );
}

export function OpenAnswer({
  value,
  mark,
  onChange,
}: {
  value: unknown;
  mark: Mark | null;
  onChange: (value: unknown) => void;
}) {
  const marked = mark !== null;
  return (
    <div className={c.typed}>
      <textarea
        rows={4}
        className={c.input}
        aria-label="Your answer"
        value={typedText(value)}
        readOnly={marked}
        onChange={(e) => {
          if (marked) return;
          const text = e.target.value;
          onChange(text === "" ? null : text);
        }}
      />
      <p className={c.help}>Your expert will read this.</p>
    </div>
  );
}
