"use client";

import { useRef, useState } from "react";

type Day = { day: string; n: number };

const CELL = 10;
const GAP = 3;
const STEP = CELL + GAP;
const WEEKS = 53;
const LEFT = 26; // weekday labels
const TOP = 16; // month labels

// GitHub-style: an empty cell is a faint tile with a hairline edge; four steps of one hue on top.
const EMPTY = "color-mix(in oklab, var(--color-fg) 6%, transparent)";
const FILL = [
  EMPTY,
  "color-mix(in oklab, var(--color-series-now) 30%, transparent)",
  "color-mix(in oklab, var(--color-series-now) 52%, transparent)",
  "color-mix(in oklab, var(--color-series-now) 76%, transparent)",
  "var(--color-series-now)",
];

/** Like GitHub: levels are quarters of your own busiest day, so a light year still shows contrast. */
const levelFor = (max: number) => (n: number) => (n <= 0 || max <= 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));

const addDays = (iso: string, d: number) => {
  const t = new Date(`${iso}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + d);
  return t.toISOString().slice(0, 10);
};
const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...opts });

type Tip = { x: number; y: number; text: string };

function Grid({
  weeks,
  className,
  today,
  counts,
  level,
  label,
  onTip,
}: {
  weeks: number;
  className: string;
  today: string;
  counts: Map<string, number>;
  level: (n: number) => number;
  label: (c: { day: string; n: number }) => string;
  onTip: (rect: DOMRect, text: string) => void;
}) {
  // Sunday of the current week, then back (weeks - 1) weeks.
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  const start = addDays(today, -dow - (weeks - 1) * 7);

  const cells: { day: string; n: number; x: number; y: number }[] = [];
  const months: { x: number; label: string }[] = [];
  for (let w = 0; w < weeks; w++) {
    const first = addDays(start, w * 7);
    for (let d = 0; d < 7; d++) {
      const day = addDays(first, d);
      if (day > today) continue;
      cells.push({ day, n: counts.get(day) ?? 0, x: LEFT + w * STEP, y: TOP + d * STEP });
    }
    // Label a column when a new month starts in it; skip labels that would crowd the previous one.
    const firstOfMonth = [0, 1, 2, 3, 4, 5, 6].map((d) => addDays(first, d)).find((d) => d.endsWith("-01"));
    // GitHub-style: no label on the last two columns, where it would be cut off.
    if ((firstOfMonth || w === 0) && w < weeks - 2) {
      const x = LEFT + w * STEP;
      const prev = months.at(-1);
      if (prev && x - prev.x < 3 * STEP) {
        if (months.length === 1 && w > 0) months[0] = { x, label: fmt(firstOfMonth ?? first, { month: "short" }) };
      } else months.push({ x, label: fmt(firstOfMonth ?? first, { month: "short" }) });
    }
  }

  const width = LEFT + weeks * STEP - GAP;
  const height = TOP + 7 * STEP - GAP;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Practice calendar. A monthly table follows." className={`h-auto w-full ${className}`}>
      {months.map((m) => (
        <text key={m.x} x={m.x} y={10} className="fill-subtle text-[9px]">{m.label}</text>
      ))}
      {[["Mon", 1], ["Wed", 3], ["Fri", 5]].map(([l, d]) => (
        <text key={l} x={0} y={TOP + (d as number) * STEP + CELL - 1.5} className="fill-subtle text-[9px]">{l}</text>
      ))}
      {cells.map((c) => (
        <rect
          key={c.day}
          x={c.x}
          y={c.y}
          width={CELL}
          height={CELL}
          rx={2}
          fill={FILL[level(c.n)]}
          stroke="var(--color-fg)"
          strokeOpacity={0.06}
          strokeWidth={0.75}
          onMouseEnter={(e) => onTip(e.currentTarget.getBoundingClientRect(), label(c))}
        >
          <title>{label(c)}</title>
        </rect>
      ))}
    </svg>
  );
}

/**
 * GitHub-style practice calendar: one cell per day, columns are weeks starting Sunday,
 * scaled to the card's width (a full year from sm up, the last 6 months on phones).
 * Hover shows the day; a monthly table follows for keyboard and screen-reader users.
 */
export function PracticeHeatmap({ days, today }: { days: Day[]; today: string }) {
  const counts = new Map(days.map((d) => [d.day, d.n]));
  const box = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);

  const max = Math.max(0, ...days.map((d) => d.n));
  const total = days.reduce((s, d) => s + d.n, 0);
  const byMonth = new Map<string, number>();
  for (const d of days) byMonth.set(d.day.slice(0, 7), (byMonth.get(d.day.slice(0, 7)) ?? 0) + d.n);

  const gridProps = {
    today,
    counts,
    level: levelFor(max),
    label: (c: { day: string; n: number }) =>
      `${c.n === 0 ? "No" : c.n} ${c.n === 1 ? "answer" : "answers"} on ${fmt(c.day, { weekday: "short", month: "short", day: "numeric" })}`,
    onTip: (r: DOMRect, text: string) => {
      const b = box.current!.getBoundingClientRect();
      // Keep the tooltip (about 180px wide) inside the card.
      const x = Math.min(Math.max(r.left - b.left + r.width / 2, 90), b.width - 90);
      setTip({ x, y: r.top - b.top, text });
    },
  };

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="text-sm text-muted">
        <span className="font-semibold text-fg">{total.toLocaleString("en-US")}</span> {total === 1 ? "answer" : "answers"} in the last year
      </figcaption>
      <div className="rounded-xl border border-line p-3 sm:p-4" onMouseLeave={() => setTip(null)}>
        <div ref={box} className="relative">
          {/* Full year from sm up; the last 6 months on phones so cells stay tappable without scrolling. */}
          <Grid weeks={WEEKS} className="hidden sm:block" {...gridProps} />
          <Grid weeks={26} className="sm:hidden" {...gridProps} />
          {tip && (
            <div
              role="tooltip"
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-fg px-2 py-1 text-[11px] font-medium text-canvas shadow-[var(--shadow-card)]"
              style={{ left: tip.x, top: tip.y - 6 }}
            >
              {tip.text}
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <details className="text-xs">
            <summary className="cursor-pointer select-none text-subtle hover:text-fg">Show as table</summary>
            <table className="mt-2 text-left">
              <thead className="text-subtle">
                <tr>
                  <th scope="col" className="pr-6 font-medium">Month</th>
                  <th scope="col" className="text-right font-medium">Answers</th>
                </tr>
              </thead>
              <tbody>
                {[...byMonth.entries()].map(([m, n]) => (
                  <tr key={m}>
                    <th scope="row" className="pr-6 font-normal text-fg">{fmt(`${m}-15`, { month: "long", year: "numeric" })}</th>
                    <td className="text-right font-mono text-fg">{n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
          <div className="flex items-center gap-[3px] text-[11px] text-subtle" aria-hidden="true">
            <span className="mr-1">Less</span>
            {FILL.map((f) => (
              <span key={f} className="inline-block h-[10px] w-[10px] rounded-[2px] outline outline-1 -outline-offset-1 outline-fg/5" style={{ background: f }} />
            ))}
            <span className="ml-1">More</span>
          </div>
        </div>
      </div>
    </figure>
  );
}
