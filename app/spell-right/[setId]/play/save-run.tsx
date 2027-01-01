"use client";

import { Spinner } from "@/components/ui/spinner";
import { useEffect, useRef, useState } from "react";

import { recordSpellRightRunAction } from "./actions";

export type RunRows = { wordId: string; answer: string }[];
export type SaveState =
  | { kind: "quiet" }
  | { kind: "failed" | "sending"; message: string; attempt: number }
  | { kind: "sent" };
export type SaveRun = {
  state: SaveState;
  send: (rows: RunRows) => Promise<void>;
  again: () => Promise<void>;
  reset: () => void;
};

const SAVE_FAILED = "Could not save your result.";

type Outcome = { ok: true } | { ok: false; message: string };

export function useSaveRun(setId: string): SaveRun {
  const [state, setState] = useState<SaveState>({ kind: "quiet" });
  const rowsRef = useRef<RunRows | null>(null);
  const counterRef = useRef(0);
  const busyRef = useRef(false);

  // Sends the rows. Returns null when a newer send or a reset happened meanwhile.
  async function deliver(rows: RunRows, n: number): Promise<Outcome | null> {
    let outcome: Outcome;
    try {
      const result = await recordSpellRightRunAction(setId, rows);
      outcome = result.ok ? { ok: true } : { ok: false, message: result.message };
    } catch {
      outcome = { ok: false, message: SAVE_FAILED };
    }
    return n === counterRef.current ? outcome : null;
  }

  async function send(rows: RunRows) {
    rowsRef.current = rows;
    const n = ++counterRef.current;
    const outcome = await deliver(rows, n);
    if (outcome !== null && !outcome.ok) {
      setState({ kind: "failed", message: outcome.message, attempt: n });
    }
  }

  async function again() {
    const rows = rowsRef.current;
    if (state.kind !== "failed" || busyRef.current || rows === null) return;
    const { message, attempt } = state;
    busyRef.current = true;
    const n = ++counterRef.current;
    setState({ kind: "sending", message, attempt });
    try {
      const outcome = await deliver(rows, n);
      if (outcome === null) return;
      setState(
        outcome.ok
          ? { kind: "sent" }
          : { kind: "failed", message: outcome.message, attempt: n },
      );
    } finally {
      busyRef.current = false;
    }
  }

  function reset() {
    counterRef.current++;
    rowsRef.current = null;
    setState({ kind: "quiet" });
  }

  return { state, send, again, reset };
}

export function SaveNotice(p: { save: SaveRun }): React.JSX.Element | null {
  const { state, again } = p.save;
  const sentRef = useRef<HTMLParagraphElement | null>(null);
  const kind = state.kind;

  // The button that had the focus is gone once "Sent." appears, so the text takes it.
  useEffect(() => {
    if (kind === "sent") sentRef.current?.focus();
  }, [kind]);

  if (state.kind === "quiet") return null;

  if (state.kind === "sent") {
    return (
      <p ref={sentRef} role="status" tabIndex={-1} className="text-base text-fg">
        Sent.
      </p>
    );
  }

  const sending = state.kind === "sending";
  return (
    <div className="card animate-enter flex flex-wrap items-center justify-between gap-4 p-5">
      <p
        key={state.attempt}
        role="alert"
        className="min-w-0 flex-1 basis-64 text-base text-danger"
      >
        {state.message}
      </p>
      <button
        type="button"
        className="btn btn-ghost min-w-36"
        onClick={() => void again()}
        aria-disabled={sending ? "true" : undefined}
        aria-busy={sending ? "true" : undefined}
      >
        {sending ? (
          <>
            <Spinner />
            Saving…
          </>
        ) : (
          "Save again"
        )}
      </button>
    </div>
  );
}
