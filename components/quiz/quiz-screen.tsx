"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { RichText } from "@/components/qm/rich-text";
import { QuizWay } from "@/components/scene/quiz-way";
import {
  checkAnswer,
  feedback,
  forward,
  isReady,
  isTap,
  setAnswer,
  type Round,
} from "@/lib/quiz-round";
import { readData } from "@/lib/qm-schemas";
import type { QMQuestionDetail } from "@/server/data/question-maker";

import { AnswerInput } from "./answer-input";
import { Arrow, Cross } from "./marks";
import c from "./quiz.module.css";

const SHORT_TEXT = 120;
const LONG_PROMPT = 110;

function isShort(text: string): boolean {
  return text.length <= SHORT_TEXT && !text.includes("\n");
}

function isLongPrompt(prompt: string): boolean {
  return prompt.replace(/```\w*\n[\s\S]*?\n?```/g, "").trim().length > LONG_PROMPT;
}

/** The question's hint, or the hint in its data for the two typed types. Trimmed; empty is none. */
function hintOf(question: QMQuestionDetail): string | null {
  const own = question.hint?.trim() ?? "";
  if (own !== "") return own;
  if (question.type !== "FILL_BLANK" && question.type !== "WORD_SCRAMBLE") return null;
  const data = readData(question.type, question.data);
  if (data === null || !("hint" in data) || typeof data.hint !== "string") return null;
  const text = data.hint.trim();
  return text === "" ? null : text;
}

export function QuizScreen(p: {
  title: string; intro: string | null; exitHref: string;
  questions: QMQuestionDetail[]; round: Round; saving: boolean; error: string | null;
  onRound: (next: Round) => void;   // QuizClient also clears `error` here
  onFinish: () => void;
}): React.JSX.Element {
  const { title, intro, exitHref, questions, round, saving, error, onRound, onFinish } = p;
  const [pick, setPick] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const h1 = useRef<HTMLHeadingElement>(null);

  const total = questions.length;
  const at = round.at;
  const question = questions[at];
  const value = round.answers[at];
  const mark = round.marks[at];
  const last = at === total - 1;
  const tap = isTap(question);
  const ready = isReady(question, value);
  const blocked = saving || (mark === null && !ready);
  const label = saving
    ? "Saving…"
    : mark === null
      ? tap ? "Next" : "Check"
      : last
        ? error !== null ? "Try again" : "Finish"
        : "Next";
  const lit = useMemo(
    () => round.marks.flatMap((m, n) => (m === null ? [] : [n])),
    [round.marks],
  );

  // After going on, the new question's heading takes focus. The first question keeps the page as it is.
  useEffect(() => {
    if (round.at === 0) return;
    h1.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [round.at]);

  function update(next: Round) {
    setPick(false);
    if (next.at !== round.at || next.marks[next.at] !== round.marks[next.at]) setHintOpen(false);
    onRound(next);
  }

  function press() {
    if (saving) return;
    if (mark === null) {
      if (ready) update(checkAnswer(round, question));
      else setPick(true);
      return;
    }
    if (!last) {
      update(forward(round));
      return;
    }
    onFinish();
  }

  const count = round.practice ? `Practice, ${at + 1} of ${total}` : `Question ${at + 1} of ${total}`;
  const hint = mark === null ? hintOf(question) : null;
  const hintShort = hint !== null && hintOpen && isShort(hint) ? hint : null;
  const hintLong = hint !== null && hintOpen && !isShort(hint) ? hint : null;

  const fb = mark === null ? null : feedback(question, mark);
  const reason = fb?.reason ?? null;
  const reasonShort = reason !== null && isShort(reason) ? reason : null;
  const reasonLong = reason !== null && !isShort(reason) ? reason : null;
  const answerLines = fb?.answer ?? null;

  let say: React.ReactNode = null;
  if (error !== null) {
    say = <p role="alert">{error}</p>;
  } else if (pick) {
    say = tap ? "Pick an answer first." : "Finish your answer first.";
  } else if (mark !== null) {
    say = (
      <>
        {(mark === "right" || mark === "miss") && (
          <b data-tone={mark}>{mark === "right" ? "Right." : "Not this time."}</b>
        )}
        {reasonShort !== null && <RichText text={reasonShort} />}
        {mark === "sent" && "Your expert will read this one and mark it."}
        {mark === "self" && "Noted. Flashcards don't change your score."}
      </>
    );
  } else if (hintShort !== null) {
    say = <RichText text={hintShort} />;
  }

  return (
    <div className={c.quiz} data-own-bar="">
      <QuizWay className={c.way} total={total} at={at} lit={lit}>
        <div className={c.bar}>
          <Link href={exitHref} className={c.tool}>
            <Cross />
            Exit
          </Link>
          <p>
            <b>{title}</b>
            <span>{count}</span>
          </p>
          {hint !== null && mark === null ? (
            <button
              type="button"
              className={c.tool}
              aria-expanded={hintOpen}
              onClick={() => {
                setPick(false);
                setHintOpen((open) => !open);
              }}
            >
              Hint
            </button>
          ) : (
            <span />
          )}
        </div>
      </QuizWay>
      <main className={c.main}>
        <div key={question.id} className="animate-enter">
          {intro !== null && at === 0 && !round.practice && <p className={c.intro}>{intro}</p>}
          <h1
            ref={h1}
            tabIndex={-1}
            data-long={isLongPrompt(question.prompt) ? "" : undefined}
          >
            <RichText text={question.prompt} />
          </h1>
          <AnswerInput
            key={question.id}
            question={question}
            value={value}
            mark={mark}
            onChange={(v) => update(setAnswer(round, question, v))}
            onEnter={press}
          />
          {answerLines !== null && (
            <div className={c.why}>
              <b>Answer</b>
              {answerLines.map((line, n) => (
                <p key={n}>
                  <RichText text={line} />
                </p>
              ))}
            </div>
          )}
          {reasonLong !== null && (
            <div className={c.why}>
              <b>Why</b>
              <p>
                <RichText text={reasonLong} />
              </p>
            </div>
          )}
          {hintLong !== null && (
            <div className={c.why}>
              <b>Hint</b>
              <p>
                <RichText text={hintLong} />
              </p>
            </div>
          )}
        </div>
      </main>
      <div className={c.foot}>
        <div>
          <div className={c.say} aria-live="polite">
            {say}
          </div>
          <button
            type="button"
            className={c.next}
            aria-disabled={blocked}
            aria-busy={saving}
            onClick={press}
          >
            <span>{label}</span>
            <Arrow />
          </button>
        </div>
      </div>
    </div>
  );
}
