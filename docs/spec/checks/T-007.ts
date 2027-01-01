import assert from "node:assert/strict";
import {
  orderSubjects,
  pickBuddy,
  pickNext,
  pickPathExpert,
  weekDates,
  type BuddyChoice,
  type ExpertChoice,
} from "../../../lib/today";

function expert(id: string, over: Partial<ExpertChoice> = {}): ExpertChoice {
  return { id, assignedAt: new Date("2026-01-01T00:00:00Z"), blocked: false, hasPath: true, connected: false, authoredLatest: false, ...over };
}

function buddy(id: string, over: Partial<BuddyChoice> = {}): BuddyChoice {
  return { id, peer: false, lastFromThemAt: null, sharesSubject: false, acceptedAt: null, ...over };
}

const day = (n: number) => new Date(Date.UTC(2026, 5, n));

async function main() {
  assert.deepEqual(weekDates("2027-01-01"), [
    "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03",
  ]);
  assert.deepEqual(weekDates("2026-12-28")[0], "2026-12-28");
  assert.deepEqual(weekDates("2026-12-27"), [
    "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27",
  ]);
  assert.deepEqual(weekDates("2028-02-29"), [
    "2028-02-28", "2028-02-29", "2028-03-01", "2028-03-02", "2028-03-03", "2028-03-04", "2028-03-05",
  ]);

  assert.deepEqual(orderSubjects([]), []);
  assert.deepEqual(
    orderSubjects([
      { id: "a", lastAt: null },
      { id: "b", lastAt: day(2) },
      { id: "c", lastAt: null },
      { id: "d", lastAt: day(9) },
      { id: "e", lastAt: day(2) },
    ]).map((s) => s.id),
    ["d", "b", "e", "a", "c"],
  );

  assert.equal(pickPathExpert([]), null);
  assert.equal(pickPathExpert([expert("a", { blocked: true, connected: true }), expert("b", { hasPath: false })]), null);
  assert.equal(pickPathExpert([expert("a", { blocked: true, connected: true }), expert("b", { assignedAt: day(9) })])?.id, "b");
  assert.equal(pickPathExpert([expert("a", { connected: true, hasPath: false }), expert("b")])?.id, "b");
  assert.equal(pickPathExpert([expert("a", { assignedAt: day(1) }), expert("b", { connected: true, assignedAt: day(9) })])?.id, "b");
  assert.equal(pickPathExpert([expert("a", { assignedAt: day(1) }), expert("b", { authoredLatest: true, assignedAt: day(9) })])?.id, "b");
  assert.equal(pickPathExpert([expert("a", { assignedAt: day(5) }), expert("b", { assignedAt: day(2) })])?.id, "b");
  assert.equal(pickPathExpert([expert("a", { connected: true, assignedAt: day(4) }), expert("b", { connected: true, assignedAt: day(2) })])?.id, "b");

  assert.equal(pickNext([], [], new Set()), null);
  assert.equal(pickNext([], ["a"], new Set(["a"])), null);
  assert.deepEqual(pickNext([["a", "b"], ["c"]], ["a", "b", "c", "d"], new Set(["a"])), { id: "b", stepIndex: 0 });
  assert.deepEqual(pickNext([[], ["c"]], ["c"], new Set()), { id: "c", stepIndex: 1 });
  assert.deepEqual(pickNext([["a"], ["b"]], ["a", "b", "x"], new Set(["a", "b"])), { id: "x", stepIndex: null });
  assert.deepEqual(pickNext([], ["a"], new Set()), { id: "a", stepIndex: null });
  assert.deepEqual(pickNext([["a"]], [], new Set()), { id: "a", stepIndex: 0 });

  assert.equal(pickBuddy([]), null);
  assert.equal(pickBuddy([buddy("a"), buddy("p", { peer: true })])?.id, "p");
  assert.equal(pickBuddy([buddy("a", { lastFromThemAt: null }), buddy("b", { lastFromThemAt: day(1) })])?.id, "b");
  assert.equal(pickBuddy([buddy("a", { lastFromThemAt: day(1) }), buddy("b", { lastFromThemAt: day(3) })])?.id, "b");
  assert.equal(pickBuddy([buddy("a"), buddy("b", { sharesSubject: true })])?.id, "b");
  assert.equal(pickBuddy([buddy("a", { acceptedAt: day(1) }), buddy("b", { acceptedAt: day(3) })])?.id, "b");
  assert.equal(pickBuddy([buddy("z", { acceptedAt: day(3) }), buddy("m", { acceptedAt: day(3) }), buddy("q")])?.id, "m");

  console.log("T-007 ok");
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
