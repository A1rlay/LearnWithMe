"use client";

import { useEffect, useRef, useState } from "react";

import type { Mark } from "@/lib/quiz-round";
import { shuffledOrder } from "@/lib/qm-text";

import c from "./quiz.module.css";
import { Cross, Tick } from "./marks";

function placedOf(value: unknown, length: number): number[] {
  const list: unknown[] = Array.isArray(value) ? value : [];
  return list.flatMap((v, p) =>
    typeof v === "number" && Number.isInteger(v) && v >= 0 && v < length && list.indexOf(v) === p ? [v] : [],
  );
}

type Focus = { where: "tray" | "bank"; word: number };

export function WordOrder({
  words,
  seed,
  value,
  mark,
  onChange,
}: {
  words: string[];
  seed: string;
  value: unknown;
  mark: Mark | null;
  onChange: (value: unknown) => void;
}) {
  const [focus, setFocus] = useState<Focus | null>(null);
  const nodes = useRef(new Map<string, HTMLButtonElement>());
  const marked = mark !== null;
  const verdict = mark === "right" || mark === "miss" ? mark : undefined;
  const placed = placedOf(value, words.length);
  const bank = marked ? [] : shuffledOrder(words, seed).filter((i) => !placed.includes(i));
  const sentence = placed.map((i) => words[i]).join(" ");

  useEffect(() => {
    if (focus === null) return;
    nodes.current.get(`${focus.where}-${focus.word}`)?.focus();
  }, [focus]);

  const node = (key: string) => (el: HTMLButtonElement | null) => {
    if (el) nodes.current.set(key, el);
    else nodes.current.delete(key);
  };

  const take = (i: number) => {
    if (marked) return;
    onChange([...placed, i]);
    setFocus({ where: "tray", word: i });
  };

  const putBack = (pos: number) => {
    if (marked) return;
    const i = placed[pos];
    const next = placed.filter((_, p) => p !== pos);
    onChange(next.length === 0 ? null : next);
    setFocus({ where: "bank", word: i });
  };

  const clear = () => {
    if (marked) return;
    onChange(null);
  };

  return (
    <>
      {!marked && <p className={c.help}>Tap the words in the right order. Tap a placed word to take it back.</p>}
      <div role="group" aria-label="Your sentence" className={c.tray} data-mark={verdict}>
        {placed.map((i, pos) => (
          <button
            key={i}
            ref={node(`tray-${i}`)}
            type="button"
            className={c.word}
            aria-disabled={marked || undefined}
            onClick={() => putBack(pos)}
          >
            {words[i]}
          </button>
        ))}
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
      </div>
      {placed.length > 0 && (
        <button type="button" className={c.tool} aria-disabled={marked || undefined} onClick={clear}>
          Clear
        </button>
      )}
      <div className={c.bank}>
        {bank.map((i) => (
          <button
            key={i}
            ref={node(`bank-${i}`)}
            type="button"
            className={c.word}
            aria-disabled={marked || undefined}
            onClick={() => take(i)}
          >
            {words[i]}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {sentence}
      </p>
    </>
  );
}
