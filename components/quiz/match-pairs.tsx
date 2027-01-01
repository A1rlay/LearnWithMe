"use client";

import { Fragment, useState } from "react";

import { RichText } from "@/components/qm/rich-text";
import type { Mark } from "@/lib/quiz-round";
import { shuffledOrder } from "@/lib/qm-text";

import c from "./quiz.module.css";
import { Cross, Tick } from "./marks";

function picksOf(value: unknown, length: number, range: number): (number | null)[] {
  const list: unknown[] = Array.isArray(value) ? value : [];
  return Array.from({ length }, (_, i) => {
    const v = list[i];
    return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < range ? v : null;
  });
}

export function MatchPairs({
  pairs,
  seed,
  value,
  mark,
  onChange,
}: {
  pairs: { left: string; right: string }[];
  seed: string;
  value: unknown;
  mark: Mark | null;
  onChange: (value: unknown) => void;
}) {
  const [picking, setPicking] = useState<number | null>(null);
  const marked = mark !== null;
  const picks = picksOf(value, pairs.length, pairs.length);
  const order = shuffledOrder(pairs.map((pair) => pair.right), seed);
  const selected = marked ? null : picking;

  const pressLeft = (k: number) => {
    if (marked) return;
    if (picks[k] !== null) {
      onChange(picks.map((r, i) => (i === k ? null : r)));
    }
    setPicking(k);
  };

  const pressRight = (j: number) => {
    if (marked || picking === null) return;
    const next = picks.map((r) => (r === j ? null : r));
    next[picking] = j;
    onChange(next);
    setPicking(null);
  };

  return (
    <>
      {!marked && <p className={c.help}>Tap one on the left, then its match on the right.</p>}
      <div className={c.pairs}>
        {order.map((j, p) => {
          const k = p;
          const r = picks[k];
          const leftTied = r !== null;
          const leftRight = r === k;
          const rightOf = picks.indexOf(j);
          const rightTied = rightOf !== -1;
          return (
            <Fragment key={p}>
              <button
                type="button"
                className={c.word}
                aria-pressed={selected === k}
                aria-disabled={marked || undefined}
                data-mark={marked ? (leftRight ? "right" : "miss") : undefined}
                onClick={() => pressLeft(k)}
              >
                <span className={c.tie} data-on={leftTied ? "on" : undefined}>
                  {leftTied ? k + 1 : null}
                </span>
                <RichText text={pairs[k].left} />
                {marked && (leftRight ? <Tick /> : <Cross />)}
                {marked && <span className="sr-only">{leftRight ? "Right" : "Wrong"}</span>}
                {r !== null && <span className="sr-only">{`, tied to ${pairs[r].right}`}</span>}
              </button>
              <button
                type="button"
                className={c.word}
                aria-disabled={marked || undefined}
                data-mark={marked && rightTied ? "mine" : undefined}
                onClick={() => pressRight(j)}
              >
                <span className={c.tie} data-on={rightTied ? "on" : undefined}>
                  {rightTied ? rightOf + 1 : null}
                </span>
                <RichText text={pairs[j].right} />
                {rightTied && <span className="sr-only">{`, tied to ${pairs[rightOf].left}`}</span>}
              </button>
            </Fragment>
          );
        })}
      </div>
    </>
  );
}
