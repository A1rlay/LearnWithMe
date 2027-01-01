"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { RichText } from "@/components/qm/rich-text";
import { QuizScreen } from "@/components/quiz/quiz-screen";
import { scoreQMAnswer } from "@/lib/qm-scoring";
import { startRound, type Round } from "@/lib/quiz-round";
import type {
  ClassifierData,
  MatcherData,
  MultipleOptionData,
  QMQuestionData,
  QMQuestionDetail,
  QMTopicDetail,
} from "@/server/data/question-maker";

import { submitQuizAction } from "./actions";

type NextQuiz = { id: string; title: string } | null;
type Props = { topic: QMTopicDetail; topicId: string; next: NextQuiz };

type ScoredAnswer = {
  question: QMQuestionDetail;
  studentAnswer: unknown;
  isCorrect: boolean | null;
};

const SAVE_OFFLINE = "Could not send your answers. Check your connection and try again.";

// ─── Main quiz shell ──────────────────────────────────────────────────────────

export function QuizClient({ topic, topicId, next }: Props) {
  const total = topic.questions.length;
  const [round, setRound] = useState<Round>(() => startRound(total, false));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<ScoredAnswer[] | null>(null);
  // A ref, not only `saving`: two presses before the re-render must send once.
  const sending = useRef(false);

  async function finish() {
    if (sending.current) return;
    sending.current = true;
    setSaving(true);
    setError(null);
    const scored: ScoredAnswer[] = topic.questions.map((q, i) => ({
      question: q,
      studentAnswer: round.answers[i],
      isCorrect: scoreQMAnswer(q, round.answers[i]),
    }));
    try {
      const result = await submitQuizAction(
        topicId,
        // Only raw answers are sent; the server grades them.
        scored.map((s) => ({ questionId: s.question.id, answer: s.studentAnswer })),
      );
      if (result.ok) {
        setReview(scored);
      } else {
        setError(result.message);
      }
    } catch {
      setError(SAVE_OFFLINE);
    } finally {
      sending.current = false;
      setSaving(false);
    }
  }

  function retry() {
    setRound(startRound(total, false));
    setReview(null);
    window.scrollTo(0, 0);
  }

  if (review) return <ReviewScreen topic={topic} scored={review} next={next} onRetry={retry} />;

  const intro = topic.instructions?.trim() ? topic.instructions : null;
  return (
    <QuizScreen
      title={topic.title}
      intro={intro}
      exitHref={`/subjects/${topic.subjectId}`}
      questions={topic.questions}
      round={round}
      saving={saving}
      error={error}
      onRound={(nextRound) => {
        setError(null);
        setRound(nextRound);
      }}
      onFinish={finish}
    />
  );
}

// ─── Review screen (shown after submit) ──────────────────────────────────────

function ReviewScreen({
  topic,
  scored,
  next,
  onRetry,
}: {
  topic: QMTopicDetail;
  scored: ScoredAnswer[];
  next: NextQuiz;
  onRetry: () => void;
}) {
  const correct = scored.filter((s) => s.isCorrect === true).length;
  const pending = scored.filter((s) => s.isCorrect === null).length;
  const total = scored.length;
  const autoGraded = total - pending;
  const pct = autoGraded > 0 ? Math.round((correct / autoGraded) * 100) : 0;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-6 py-12 sm:py-16">
      {/* Score card */}
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.32em] text-subtle">
          {topic.title}
        </p>
        <h1 className="mt-2 text-4xl font-extrabold text-fg">Quiz complete!</h1>
      </div>

      <div className="animate-enter flex flex-col items-center gap-2 card px-10 py-8 text-center">
        <p className="animate-pop text-6xl font-extrabold text-success">{pct}%</p>
        <p className="text-sm text-muted">
          {correct} correct out of {autoGraded} auto-graded
          {pending > 0 && (
            <span className="ml-1 text-warning">
              · {pending} pending teacher review
            </span>
          )}
        </p>
        {next && (
          <Link href={`/question-maker/${next.id}`} className="btn btn-primary mt-4">
            Next: {next.title}
          </Link>
        )}
      </div>

      {/* Per-question review */}
      <div className="flex flex-col gap-3">
        <h2 className="text-base font-bold uppercase tracking-[0.2em] text-subtle">
          Review
        </h2>
        <div className="stagger flex flex-col gap-3">
        {scored.map((s, i) => (
          <QuestionReview key={s.question.id} index={i} scored={s} />
        ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        {next && (
          <Link href={`/question-maker/${next.id}`} className="btn btn-primary">
            Next: {next.title}
          </Link>
        )}
        <button type="button" onClick={onRetry} className={`btn ${next ? "btn-ghost" : "btn-primary"}`}>
          Try again
        </button>
        <Link
          href={`/subjects/${topic.subjectId}`}
          className="flex items-center gap-1.5 rounded-full border border-line-strong px-6 py-3 text-sm font-semibold text-muted transition-colors hover:border-fg hover:text-fg"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
          Back to topics
        </Link>
      </div>
    </main>
  );
}

function QuestionReview({ index, scored }: { index: number; scored: ScoredAnswer }) {
  const { question, studentAnswer, isCorrect } = scored;
  const data = question.data as QMQuestionData;

  return (
    <div className="flex flex-col gap-3 card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-text">
            {index + 1}. {question.type.replace("_", " ")}
          </p>
          <p className="mt-1 whitespace-pre-wrap font-semibold text-fg"><RichText text={question.prompt} /></p>
        </div>
        {isCorrect === true && (
          <span className="shrink-0 rounded-full bg-accent/20 px-3 py-1 text-xs font-bold text-accent-text">
            Correct ✓
          </span>
        )}
        {isCorrect === false && (
          <span className="shrink-0 rounded-full bg-danger/20 px-3 py-1 text-xs font-bold text-danger">
            Wrong ✗
          </span>
        )}
        {isCorrect === null && (
          <span className="shrink-0 rounded-full bg-warning/20 px-3 py-1 text-xs font-bold text-warning">
            Pending
          </span>
        )}
      </div>

      {question.type === "MULTIPLE_OPTION" && <ReviewMultipleOption data={data as MultipleOptionData} answer={studentAnswer} />}
      {question.type === "OPEN_ANSWER" && <ReviewOpenAnswer answer={studentAnswer} />}
      {question.type === "MATCHER" && <ReviewMatcher data={data as MatcherData} answer={studentAnswer} />}
      {question.type === "CLASSIFIER" && <ReviewClassifier data={data as ClassifierData} answer={studentAnswer} />}
    </div>
  );
}

function ReviewMultipleOption({ data, answer }: { data: MultipleOptionData; answer: unknown }) {
  const chosen = typeof answer === "number" ? answer : -1;
  return (
    <div className="flex flex-col gap-1">
      {data.options.map((opt, i) => (
        <div
          key={i}
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${
            i === data.correctIndex
              ? "bg-accent/12 text-accent-text"
              : i === chosen
              ? "bg-danger/10 text-danger"
              : "text-subtle"
          }`}
        >
          <span className="w-4 shrink-0 text-center font-bold text-xs">
            {i === data.correctIndex ? "✓" : i === chosen ? "✗" : ""}
          </span>
          <span className="flex-1"><RichText text={opt} /></span>
          {i === chosen && i !== data.correctIndex && (
            <span className="text-xs opacity-60">your answer</span>
          )}
          {i === data.correctIndex && i === chosen && (
            <span className="text-xs opacity-60">your answer</span>
          )}
        </div>
      ))}
    </div>
  );
}

function ReviewOpenAnswer({ answer }: { answer: unknown }) {
  const text = typeof answer === "string" ? answer : "";
  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-xl border border-line px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-subtle">
          Your answer
        </p>
        <p className="mt-1 text-sm text-fg">
          {text || <em className="opacity-40">No answer given</em>}
        </p>
      </div>
      <p className="text-xs text-warning/70">
        Your teacher will review this and mark it as correct or incorrect.
      </p>
    </div>
  );
}

function ReviewMatcher({ data, answer }: { data: MatcherData; answer: unknown }) {
  const arr = Array.isArray(answer) ? (answer as (number | null)[]) : [];
  return (
    <div className="flex flex-col gap-1.5">
      {data.pairs.map((pair, i) => {
        const studentRight = arr[i] ?? null;
        const isCorrect = studentRight === i;
        const studentRightLabel =
          studentRight !== null && studentRight < data.pairs.length
            ? data.pairs[studentRight].right
            : null;
        return (
          <div
            key={i}
            className={`grid grid-cols-[1fr_16px_1fr] items-center gap-2 rounded-xl px-3 py-2 text-sm ${
              isCorrect ? "bg-success/10" : "bg-danger/8"
            }`}
          >
            <span className="text-fg">{pair.left}</span>
            <span className={`text-center text-xs font-bold ${isCorrect ? "text-success" : "text-danger"}`}>
              {isCorrect ? "→" : "✗"}
            </span>
            <div className="flex flex-col gap-0.5">
              {!isCorrect && studentRightLabel && (
                <span className="text-xs text-danger line-through">{studentRightLabel}</span>
              )}
              <span className={isCorrect ? "text-success" : "text-xs text-success/70"}>
                {pair.right}
                {!isCorrect && " (correct)"}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ReviewClassifier({ data, answer }: { data: ClassifierData; answer: unknown }) {
  const arr = Array.isArray(answer) ? (answer as (number | null)[]) : [];
  const catCols = Math.min(data.categories.length, 2);

  return (
    <div
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${catCols}, minmax(0, 1fr))` }}
    >
      {data.categories.map((cat, ci) => {
        // Items that belong here OR were placed here by student
        const relevantItems = data.items
          .map((item, ii) => ({ item, ii }))
          .filter(({ item, ii }) => item.categoryIndex === ci || arr[ii] === ci);

        return (
          <div key={ci} className="rounded-xl border border-line p-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.15em] text-accent-text">
              {cat}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {relevantItems.map(({ item, ii }) => {
                const studentCat = arr[ii];
                const correctCat = item.categoryIndex;
                const placedHere = studentCat === ci;
                const belongsHere = correctCat === ci;
                const isCorrect = placedHere && belongsHere;

                return (
                  <span
                    key={ii}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      isCorrect
                        ? "bg-accent/20 text-accent-text"
                        : placedHere && !belongsHere
                        ? "bg-danger/20 text-danger"    // wrong placement
                        : "border border-dashed border-success/35 text-success/55" // missed (belongs here but not placed)
                    }`}
                    title={
                      placedHere && !belongsHere
                        ? `Should be in "${data.categories[correctCat]}"`
                        : !placedHere && belongsHere
                        ? "You missed this one"
                        : undefined
                    }
                  >
                    {item.text}
                    {placedHere && !belongsHere && " ✗"}
                    {!placedHere && belongsHere && " (missed)"}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

