"use client";

import { useRef, useState } from "react";

import { QuizResults } from "@/components/quiz/quiz-results";
import { QuizScreen } from "@/components/quiz/quiz-screen";
import { startRound, type Round } from "@/lib/quiz-round";
import type { QMQuestionDetail, QMTopicDetail } from "@/server/data/question-maker";

import { submitQuizAction } from "./actions";

type NextQuiz = { id: string; title: string } | null;
type Props = { topic: QMTopicDetail; topicId: string; next: NextQuiz };
type Stage = "asking" | "done";

const SAVE_OFFLINE = "Could not send your answers. Check your connection and try again.";

// ─── Main quiz shell ──────────────────────────────────────────────────────────

export function QuizClient({ topic, topicId, next }: Props) {
  const [questions, setQuestions] = useState<QMQuestionDetail[]>(topic.questions);
  const [round, setRound] = useState<Round>(() => startRound(topic.questions.length, false));
  const [stage, setStage] = useState<Stage>("asking");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A ref, not only `saving`: two presses before the re-render must send once.
  const sending = useRef(false);

  async function finish() {
    // A practice round is never saved.
    if (round.practice) {
      setStage("done");
      return;
    }
    if (sending.current) return;
    sending.current = true;
    setSaving(true);
    setError(null);
    try {
      const result = await submitQuizAction(
        topicId,
        // Only raw answers are sent; the server grades them.
        questions.map((q, i) => ({ questionId: q.id, answer: round.answers[i] })),
      );
      if (result.ok) {
        setStage("done");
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

  function retry(wrong: QMQuestionDetail[]) {
    setQuestions(wrong);
    setRound(startRound(wrong.length, true));
    setStage("asking");
    window.scrollTo(0, 0);
  }

  function again() {
    setQuestions(topic.questions);
    setRound(startRound(topic.questions.length, false));
    setStage("asking");
    window.scrollTo(0, 0);
  }

  if (stage === "done") {
    return (
      <QuizResults
        title={topic.title}
        subjectId={topic.subjectId}
        questions={questions}
        round={round}
        next={next}
        onRetry={retry}
        onAgain={again}
      />
    );
  }

  const intro = topic.instructions?.trim() ? topic.instructions : null;
  return (
    <QuizScreen
      title={topic.title}
      intro={intro}
      exitHref={`/subjects/${topic.subjectId}`}
      questions={questions}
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
