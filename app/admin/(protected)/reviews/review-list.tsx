"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { RichText } from "@/components/qm/rich-text";
import { Cross, Tick } from "@/components/quiz/marks";
import { Spinner } from "@/components/ui/spinner";
import type { GradeResult, PendingReview } from "@/server/data/reviews";

import { gradeAnswerAction } from "./actions";

export type ReviewItem = Omit<PendingReview, "answeredAt"> & { answeredIso: string; answeredOn: string };

type Save = (answerId: string, isCorrect: boolean) => Promise<GradeResult>;

export function ReviewList(p: { items: ReviewItem[]; total: number }): React.JSX.Element {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const statusRef = useRef<HTMLParagraphElement>(null);
  const focusAfterSave = useRef<{ savedId: string; nextId: string | null } | null>(null);
  // Saved here. The refreshed page can arrive late, so the list hides these itself.
  const [gone, setGone] = useState<readonly string[]>([]);
  const items = p.items.filter((item) => !gone.includes(item.answerId));
  const total = p.total - (p.items.length - items.length);

  useEffect(() => {
    if (gone.length === 0) return;
    router.refresh();
    const pending = focusAfterSave.current;
    if (!pending) return;
    focusAfterSave.current = null;
    const next = pending.nextId === null ? null : document.getElementById(`review-${pending.nextId}`);
    (next ?? statusRef.current)?.focus();
  }, [gone, router]);

  async function save(answerId: string, isCorrect: boolean): Promise<GradeResult> {
    setStatus("");
    const index = items.findIndex((item) => item.answerId === answerId);
    const next = items[index + 1] ?? items[index - 1] ?? null;
    focusAfterSave.current = { savedId: answerId, nextId: next?.answerId ?? null };
    try {
      const result = await gradeAnswerAction(answerId, isCorrect);
      if (result === "saved") {
        setStatus("Saved.");
        setGone((ids) => [...ids, answerId]);
      } else focusAfterSave.current = null;
      return result;
    } catch (error) {
      focusAfterSave.current = null;
      throw error;
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p ref={statusRef} role="status" tabIndex={-1} className="min-h-6 text-base font-semibold text-fg">
        {status}
      </p>
      {items.length === 0 ? (
        <p className="rounded-card border border-dashed border-line-strong p-12 text-center text-base text-muted">
          {total === 0 ? "Nothing is waiting for review." : "Nothing more on this page."}
        </p>
      ) : (
        <ul className="flex flex-col gap-5">
          {items.map((item) => (
            <ReviewRow key={item.answerId} item={item} onSave={save} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ReviewRow({ item, onSave }: { item: ReviewItem; onSave: Save }) {
  const [busy, setBusy] = useState<boolean | null>(null);
  const [closedMessage, setClosedMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const busyRef = useRef(false);
  const headingId = `review-${item.answerId}`;
  const learnerAnswer = item.answer.trim() === "" ? "(empty)" : item.answer;
  const referenceAnswer = item.referenceAnswer.trim() === "" ? "No reference answer was saved." : item.referenceAnswer;

  async function press(isCorrect: boolean) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(isCorrect);
    setFailed(false);
    try {
      const result = await onSave(item.answerId, isCorrect);
      if (result === "saved") return;
      setClosedMessage(
        result === "already_reviewed" ? "Someone already reviewed this one." : "That answer is no longer available.",
      );
    } catch {
      setFailed(true);
    }
    busyRef.current = false;
    setBusy(null);
  }

  return (
    <li className="card flex flex-col gap-4 p-5 sm:p-6">
      <div>
        <p className="text-sm text-muted">
          {item.subjectName} · {item.topicTitle}
        </p>
        <h2 id={headingId} tabIndex={-1} className="mt-1 whitespace-pre-wrap break-words text-xl font-semibold text-fg">
          <RichText text={item.prompt} />
        </h2>
      </div>
      <p className="text-sm text-muted">
        {item.learner.name} · <time dateTime={item.answeredIso}>{item.answeredOn}</time>
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl bg-surface-2 p-4">
          <p className="text-sm text-muted">Learner&apos;s answer</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-base text-fg">{learnerAnswer}</p>
        </div>
        <div className="rounded-xl border border-line p-4">
          <p className="text-sm text-muted">Reference answer</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-base text-fg">{referenceAnswer}</p>
        </div>
      </div>
      {closedMessage !== null ? (
        <p role="alert" className="text-base text-danger">
          {closedMessage}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="btn btn-ghost min-w-36"
              aria-describedby={headingId}
              aria-disabled={busy === null ? undefined : true}
              aria-busy={busy === true ? true : undefined}
              onClick={() => press(true)}
            >
              {busy === true ? (
                <Spinner />
              ) : (
                <span className="inline-flex text-success" aria-hidden="true">
                  <Tick />
                </span>
              )}
              {busy === true ? "Saving…" : "Correct"}
            </button>
            <button
              type="button"
              className="btn btn-ghost min-w-36"
              aria-describedby={headingId}
              aria-disabled={busy === null ? undefined : true}
              aria-busy={busy === false ? true : undefined}
              onClick={() => press(false)}
            >
              {busy === false ? (
                <Spinner />
              ) : (
                <span className="inline-flex text-danger" aria-hidden="true">
                  <Cross />
                </span>
              )}
              {busy === false ? "Saving…" : "Incorrect"}
            </button>
          </div>
          {failed && (
            <p role="alert" className="text-base text-danger">
              Could not save. Try again.
            </p>
          )}
        </>
      )}
    </li>
  );
}
