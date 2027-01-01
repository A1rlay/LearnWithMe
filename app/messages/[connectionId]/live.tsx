"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";

import { Spinner } from "@/components/ui/spinner";

import { sendMessageAction, type SendState } from "../actions";
import m from "../messages.module.css";

/** Re-fetches the thread every 5 s while the tab is visible (polling; no websockets at stage 0). */
export function AutoRefresh({ intervalMs = 5000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);
  return null;
}

/** Keeps the newest message in view when the list grows. */
export function ScrollAnchor({ count }: { count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (parent) {
      parent.scrollTop = parent.scrollHeight;
    }
  }, [count]);
  return <div ref={ref} />;
}

export function Composer({ connectionId }: { connectionId: string }) {
  const [state, action, pending] = useActionState<SendState, FormData>(sendMessageAction.bind(null, connectionId), {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.sentAt) formRef.current?.reset();
  }, [state.sentAt]);

  return (
    <form ref={formRef} action={action} className={m.write}>
      {state.error && <p role="alert" className={m.error}>{state.error}</p>}
      <div>
        <label htmlFor="body" className="sr-only">Message</label>
        <textarea
          id="body"
          name="body"
          required
          rows={1}
          maxLength={2000}
          placeholder="Write a message…"
          className="field"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              formRef.current?.requestSubmit();
            }
          }}
        />
        <button type="submit" disabled={pending} aria-busy={pending} className="btn btn-primary">
          {/* "Send" keeps its space while pending so the textarea doesn't reflow. */}
          <span className={pending ? "invisible" : undefined}>Send</span>
          {pending && (
            <span className="absolute inset-0 grid place-items-center">
              <Spinner />
              <span className="sr-only">Sending</span>
            </span>
          )}
        </button>
      </div>
      <p className={m.help}>Enter to send. Shift+Enter for a new line.</p>
    </form>
  );
}
