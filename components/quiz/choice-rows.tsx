"use client";

import type { ReactNode } from "react";

import c from "./quiz.module.css";
import { Cross, Tick } from "./marks";

export function ChoiceRows({
  rows,
  chosen,
  right,
  marked,
  label,
  onPick,
}: {
  rows: ReactNode[];
  chosen: number | null;
  right: number | null;
  marked: boolean;
  label: string;
  onPick: (i: number) => void;
}) {
  return (
    <ul className={c.answers} aria-label={label}>
      {rows.map((row, i) => {
        const mark = !marked
          ? undefined
          : right === null
            ? i === chosen ? "mine" : "rest"
            : i === right ? "right" : i === chosen ? "miss" : "rest";
        return (
          <li key={i}>
            <button
              type="button"
              className={c.answer}
              data-mark={mark}
              aria-disabled={marked || undefined}
              onClick={() => {
                if (!marked) onPick(i);
              }}
            >
              <span className={c.ring}>
                {mark === "right" && <Tick />}
                {mark === "miss" && <Cross />}
                {mark === "right" && <span className="sr-only">Right</span>}
                {mark === "miss" && <span className="sr-only">Wrong</span>}
              </span>
              <span>{row}</span>
              {marked && i === chosen && <span className={c.tell}>Your answer</span>}
              {marked && i !== chosen && i === right && <span className={c.tell}>Right answer</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
