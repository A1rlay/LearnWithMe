"use client";

import { useState } from "react";

import { RichText } from "@/components/qm/rich-text";
import { revealAnswer } from "@/lib/qm-reveal";

import type { QMQuestionDetail } from "@/server/data/question-maker";

export function GameAnswer({ question }: { question: QMQuestionDetail }) {
  const [open, setOpen] = useState(false);
  const reveal = revealAnswer(question);
  const hasLines = reveal.lines.length > 0;

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-4">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={open ? "game-answer" : undefined}
        className="btn btn-ghost"
      >
        {open ? "Hide answer" : "Show answer"}
      </button>

      {open && (
        <div
          id="game-answer"
          className="card animate-enter flex w-full flex-col gap-2 p-6 text-left"
        >
          <p className="text-base text-muted">{reveal.label}</p>
          {hasLines ? (
            reveal.lines.map((line, i) => (
              <p
                key={i}
                className="whitespace-pre-wrap break-words text-2xl font-semibold text-success"
              >
                <RichText text={line} />
              </p>
            ))
          ) : (
            <p className="text-lg text-fg">No answer was saved for this question.</p>
          )}
          {hasLines && reveal.note !== null && (
            <p className="whitespace-pre-wrap break-words text-lg text-fg">
              {question.type === "FILL_BLANK" ? (
                `Missing: ${reveal.note}`
              ) : (
                <RichText text={reveal.note} />
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
