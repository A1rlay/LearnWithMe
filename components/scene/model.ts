/** What the picture shows, worked out from the learner's real day. No drawing in here. */
import type { Today } from "@/lib/today";

export type LandStep = { number: number; name: string; done: number; total: number };
export type Side = { goal: number; lit: number; days: number[] };
export type SceneModel = {
  /** A window of the path, in order. Empty when there is no path. */
  steps: LandStep[];
  /** Place in `steps` where you stand. */
  here: number;
  /** Every step is done: you stand past the last lamp. */
  finished: boolean;
  /** Your buddy on the land. `at` is a place in `steps`. Null: not drawn. */
  walker: { name: string; at: number; finished: boolean } | null;
  me: Side;
  /** Your buddy's half of the moon. Null: no buddy, or the week is private. */
  buddy: Side | null;
  /** Monday is 0. */
  today: number;
};

const passed = (s: { done: number; total: number }) => s.done >= s.total;

/** The moon has room for seven bands. A bigger goal is drawn in proportion, and is full only when it is met. */
function side(week: NonNullable<Today["myWeek"]>): Side {
  const goal = Math.min(7, Math.max(1, week.goal)), done = Math.max(0, week.done);
  const lit = done >= week.goal ? goal : Math.min(goal - 1, Math.floor((done * goal) / week.goal));
  return { goal, lit, days: week.days.flatMap((d, i) => (d.practised ? [i] : [])) };
}

/** First name, cut so a label never covers the picture. */
export function shortName(name: string, most = 10): string {
  const first = name.trim().split(/\s+/)[0] ?? "";
  const letters = Array.from(first);
  return letters.length > most ? `${letters.slice(0, most - 1).join("")}…` : first;
}

export type View = "walk" | "long";

/** Which steps are drawn. Walk: up to two behind you and six in all. Long: up to eight. */
export function sceneModel(t: Today, view: View): SceneModel {
  const all = t.path?.steps ?? [];
  const open = all.findIndex((s) => !passed(s));
  const finished = all.length > 0 && open === -1;
  const at = finished ? all.length - 1 : Math.max(0, open);
  const most = view === "walk" ? 6 : 8;
  const start = Math.max(0, view === "walk" ? at - 2 : Math.min(at - 3, all.length - most));
  const steps = all.slice(start, start + most).map(({ number, name, done, total }) => ({ number, name, done, total }));
  const b = t.buddy;
  const theirs = b?.step ? (b.step.finished ? all.length - 1 : (b.step.number ?? 0) - 1) - start : -1;
  return {
    steps,
    here: at - start,
    finished,
    walker: b && theirs >= 0 && theirs < steps.length ? { name: shortName(b.person.name), at: theirs, finished: b.step?.finished ?? false } : null,
    me: side(t.myWeek),
    buddy: b?.week ? side(b.week) : null,
    today: Math.max(0, t.myWeek.days.findIndex((d) => d.date === t.today)),
  };
}

/** Both halves are full (or yours, when there is no other half): the moon closes. */
export const closed = (m: SceneModel) => m.me.lit >= m.me.goal && (m.buddy === null || m.buddy.lit >= m.buddy.goal);

/** At most four lamps stand for a step. All burn only when the step is done. */
export function lampsOf(s: LandStep): { count: number; lit: number } {
  const count = Math.min(4, Math.max(0, s.total));
  if (count === 0 || s.done <= 0) return { count, lit: 0 };
  if (s.done >= s.total) return { count, lit: count };
  return { count, lit: Math.min(count - 1, Math.max(count > 1 ? 1 : 0, Math.floor((s.done / s.total) * count))) };
}
