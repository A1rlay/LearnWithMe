"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { RichText } from "@/components/qm/rich-text";
import { revealAnswer } from "@/lib/qm-reveal";
import { feedback, summary, yourAnswer, type Mark, type Round } from "@/lib/quiz-round";
import type { QMQuestionDetail } from "@/server/data/question-maker";

import { Cross, Tick } from "./marks";
import c from "./quiz.module.css";

type Verdict = { tone: string; words: string; icon: React.ReactNode };

function verdictOf(mark: Mark): Verdict {
  switch (mark) {
    case "right":
      return { tone: "right", words: "Right", icon: <Tick /> };
    case "miss":
      return { tone: "miss", words: "Not this time", icon: <Cross /> };
    case "sent":
      return { tone: "wait", words: "Waiting for your expert", icon: null };
    case "self":
      return { tone: "self", words: "Self-rated", icon: null };
  }
}

function headingOf(title: string, practice: boolean, right: number, graded: number, wrongCount: number): string {
  if (practice) return wrongCount === 0 ? "All fixed." : "Getting there.";
  return graded > 0 && right === graded ? "Every one right." : `That's ${title} done.`;
}

function scoreOf(right: number, graded: number): string | null {
  return graded > 0 ? `${right} of ${graded} right.` : null;
}

function waitOf(waiting: number): string | null {
  if (waiting === 0) return null;
  return waiting === 1 ? "1 answer waits for your expert." : `${waiting} answers wait for your expert.`;
}

/** On a miss, a multiple choice question shows its right option without the letter. */
function missAnswer(question: QMQuestionDetail): string[] {
  if (question.type === "MULTIPLE_OPTION" && "correctIndex" in question.data) {
    return yourAnswer(question, question.data.correctIndex);
  }
  return revealAnswer(question).lines;
}

export function QuizResults(p: {
  title: string; subjectId: string; questions: QMQuestionDetail[]; round: Round;
  next: { id: string; title: string } | null;
  onRetry: (wrong: QMQuestionDetail[]) => void;
  onAgain: () => void;
}): React.JSX.Element {
  const { title, subjectId, questions, round, next, onRetry, onAgain } = p;
  const h1 = useRef<HTMLHeadingElement>(null);
  const { right, graded, waiting, wrong } = summary(questions, round);
  const practice = round.practice;

  useEffect(() => {
    h1.current?.focus();
  }, []);

  const parts = [
    scoreOf(right, graded),
    practice ? null : waitOf(waiting),
    practice ? "This was practice. It does not change your progress." : null,
  ];
  const sum = parts.filter((s): s is string => s !== null).join(" ");

  const primary = wrong.length > 0 ? "retry" : next !== null ? "next" : "home";
  const cls = (key: string) => `btn ${key === primary ? "btn-primary" : "btn-ghost"}`;
  const retryLabel = wrong.length === 1 ? "Retry the one I missed" : `Retry the ${wrong.length} I missed`;

  return (
    <main className={`${c.done} animate-enter`}>
      <h1 ref={h1} tabIndex={-1}>{headingOf(title, practice, right, graded, wrong.length)}</h1>
      {sum !== "" && <p className={c.sum}>{sum}</p>}
      <div className={c.acts}>
        {wrong.length > 0 && (
          <button type="button" className={cls("retry")} onClick={() => onRetry(wrong)}>
            {retryLabel}
          </button>
        )}
        {next !== null && (
          <Link href={`/question-maker/${next.id}`} className={cls("next")}>
            Next: {next.title}
          </Link>
        )}
        <Link href="/" className={cls("home")}>
          Go to Today
        </Link>
        {!practice && (
          <button type="button" className={cls("again")} onClick={onAgain}>
            Do the whole quiz again
          </button>
        )}
        <Link
          href={`/subjects/${subjectId}`}
          className="font-semibold underline decoration-2 underline-offset-[6px]"
        >
          Back to activities
        </Link>
      </div>
      <h2>Your answers</h2>
      <ol className={c.items}>
        {questions.map((question, i) => {
          const mark = round.marks[i];
          const verdict = mark === null ? null : verdictOf(mark);
          const reason = mark === null ? null : feedback(question, mark).reason;
          const given = yourAnswer(question, round.answers[i]);
          const reveal = mark === "miss" ? missAnswer(question) : [];
          return (
            <li key={question.id} className={c.item}>
              {verdict !== null && (
                <p className={c.verdict} data-tone={verdict.tone}>
                  {verdict.icon}
                  {verdict.words}
                </p>
              )}
              <h3>
                {i + 1}. <RichText text={question.prompt} />
              </h3>
              <dl>
                <div>
                  <dt>Your answer</dt>
                  <dd>{given.length > 0 ? given.join("\n") : "No answer"}</dd>
                </div>
                {reveal.length > 0 && (
                  <div>
                    <dt>Answer</dt>
                    <dd>{reveal.join("\n")}</dd>
                  </div>
                )}
                {reason !== null && (
                  <div>
                    <dt>Why</dt>
                    <dd>{reason}</dd>
                  </div>
                )}
              </dl>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
