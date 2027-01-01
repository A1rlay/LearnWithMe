import p from "@/components/ui/page.module.css";

export function WeekBands({ done, goal, who }: { done: number; goal: number; who: "me" | "him" }) {
  const total = Math.max(1, goal);
  const met = done >= total;
  return (
    <span className={p.week}>
      <span className={p.bands} data-who={who} aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <i key={i} data-on={i < done ? "" : undefined} />
        ))}
      </span>
      <span className={met ? p.met : undefined}>
        {`${done} of ${total}`}
        <span className="sr-only"> activities this week</span>
        {met ? ", goal met" : ""}
      </span>
    </span>
  );
}
