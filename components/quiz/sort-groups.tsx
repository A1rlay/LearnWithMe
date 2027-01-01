"use client";

import { useState } from "react";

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

export function SortGroups({
  categories,
  items,
  seed,
  value,
  mark,
  onChange,
}: {
  categories: string[];
  items: { text: string; categoryIndex: number }[];
  seed: string;
  value: unknown;
  mark: Mark | null;
  onChange: (value: unknown) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const marked = mark !== null;
  const placed = picksOf(value, items.length, categories.length);
  const shownSelected = marked ? null : selected;
  const bank = shuffledOrder(items.map((item) => item.text), seed).filter((i) => placed[i] === null);

  const move = (item: number, to: number | null) => {
    onChange(placed.map((cur, i) => (i === item ? to : cur)));
  };

  const pressItem = (i: number) => {
    if (marked) return;
    if (placed[i] !== null && selected === i) {
      move(i, null);
      setSelected(null);
      return;
    }
    setSelected(selected === i ? null : i);
  };

  const pressGroup = (cat: number) => {
    if (marked || selected === null) return;
    move(selected, cat);
    setSelected(null);
  };

  const itemButton = (i: number) => {
    const cat = placed[i];
    const verdict = marked && cat !== null ? (cat === items[i].categoryIndex ? "right" : "miss") : undefined;
    return (
      <button
        key={i}
        type="button"
        className={c.word}
        aria-pressed={shownSelected === i}
        aria-disabled={marked || undefined}
        data-mark={verdict}
        onClick={() => pressItem(i)}
      >
        {items[i].text}
        {verdict === "right" && <Tick />}
        {verdict === "right" && <span className="sr-only">Right</span>}
        {verdict === "miss" && <Cross />}
        {verdict === "miss" && <span className="sr-only">Wrong</span>}
      </button>
    );
  };

  return (
    <>
      {!marked && <p className={c.help}>Tap an item, then the group it belongs to.</p>}
      <div className={c.bins}>
        {categories.map((category, cat) => (
          <div className={c.bin} key={cat}>
            <button
              type="button"
              className={c.put}
              aria-disabled={shownSelected === null || undefined}
              onClick={() => pressGroup(cat)}
            >
              <RichText text={category} />
              {shownSelected !== null && <span>Put here</span>}
            </button>
            <div className={c.held}>
              {items.flatMap((_, i) => (placed[i] === cat ? [itemButton(i)] : []))}
            </div>
          </div>
        ))}
      </div>
      {bank.length > 0 && (
        <div role="group" aria-label="Items to sort" className={c.bank}>
          {bank.map((i) => itemButton(i))}
        </div>
      )}
    </>
  );
}
