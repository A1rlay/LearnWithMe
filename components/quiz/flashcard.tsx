"use client";

import { useEffect, useRef, useState } from "react";

import { RichText } from "@/components/qm/rich-text";
import type { Mark } from "@/lib/quiz-round";
import type { FlashcardData } from "@/server/data/question-maker";

import c from "./quiz.module.css";
import { ChoiceRows } from "./choice-rows";

export function Flashcard({
  data,
  prompt,
  value,
  mark,
  onChange,
}: {
  data: FlashcardData;
  prompt: string;
  value: unknown;
  mark: Mark | null;
  onChange: (value: unknown) => void;
}) {
  const [turned, setTurned] = useState(false);
  const back = useRef<HTMLElement>(null);
  const marked = mark !== null;
  const chosen = typeof value === "boolean" ? (value ? 0 : 1) : null;

  useEffect(() => {
    if (turned) back.current?.focus();
  }, [turned]);

  return (
    <>
      {data.front !== prompt && (
        <p className={c.help}>
          {data.frontLabel ? <b>{data.frontLabel}</b> : null}
          <RichText text={data.front} />
        </p>
      )}
      {!turned && (
        <ul className={c.answers}>
          <li>
            <button type="button" className={c.answer} onClick={() => setTurned(true)}>
              <span>Show the back</span>
            </button>
          </li>
        </ul>
      )}
      {turned && (
        <>
          <div className={c.why}>
            <b tabIndex={-1} ref={back}>
              {data.backLabel ?? "Back"}
            </b>
            <p>
              <RichText text={data.back} />
            </p>
          </div>
          <ChoiceRows
            rows={["I knew it", "Not yet"]}
            chosen={chosen}
            right={null}
            marked={marked}
            label="Your answer"
            onPick={(i) => onChange(i === 0)}
          />
        </>
      )}
    </>
  );
}
