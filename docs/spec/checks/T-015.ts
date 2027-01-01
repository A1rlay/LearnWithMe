import assert from "node:assert/strict";
import { homeWords, stepWords } from "../../../lib/home-words";
import type { ActivityRef, PathStep, Today, Week } from "../../../lib/today";

const DAY_MS = 24 * 60 * 60 * 1000;
const MONDAY = Date.UTC(2026, 11, 28);
const DATES = Array.from({ length: 7 }, (_, i) => new Date(MONDAY + i * DAY_MS).toISOString().slice(0, 10));

function weekOf(practised: string[], done: number, goal: number): Week {
  return { days: DATES.map((date) => ({ date, practised: practised.includes(date) })), done, goal };
}

const steps: PathStep[] = [
  { number: 1, sectionId: "s1", name: "Loops", stage: null, done: 3, total: 3 },
  { number: 2, sectionId: "s2", name: "Lists", stage: null, done: 2, total: 2 },
  { number: 3, sectionId: "s3", name: "Repeating things", stage: null, done: 0, total: 2 },
  { number: 4, sectionId: "s4", name: "Functions", stage: null, done: 0, total: 3 },
  { number: 5, sectionId: "s5", name: "Strings", stage: null, done: 0, total: 2 },
  { number: 6, sectionId: "s6", name: "Sorting", stage: null, done: 0, total: 2 },
];

const quiz: ActivityRef & { step: { number: number; total: number; name: string } | null } = {
  id: "act-1", kind: "quiz", title: "Counting with for", href: "/activities/act-1",
  size: { count: 6, unit: "questions" }, step: { number: 3, total: 6, name: "Repeating things" },
};

const leo = {
  connectionId: "conn-1",
  person: { id: "u-leo", name: "Leo Park", username: "leo" },
  href: "/buddies/leo",
  week: weekOf(["2026-12-31"], 1, 3),
  step: { number: 3, finished: false },
  lastMessage: null,
};

const base: Today = {
  status: "ready",
  today: "2027-01-01",
  subject: { id: "sub-1", name: "Programming", href: "/subjects/programming" },
  otherSubjects: [{ id: "sub-2", name: "Spelling", href: "/subjects/spelling" }],
  next: quiz,
  expert: null,
  path: { expert: { id: "u-exp", name: "Ada Lum", username: "ada" }, steps },
  myWeek: weekOf(["2026-12-28", "2026-12-30"], 2, 3),
  buddy: leo,
  otherBuddies: 0,
  skills: [],
};

function withWeek(done: number, goal: number): Today {
  return { ...base, myWeek: { ...base.myWeek, done, goal } };
}

async function main() {
  // base, name "Sofia Reyes"
  const b = homeWords(base, "Sofia Reyes");
  assert.equal(b.title, "One more this week, Sofia.");
  assert.equal(b.support, "You've done 2 of 3. Leo has done 1 of 3.");
  assert.equal(b.go.text, "Continue: Counting with for");
  assert.equal(b.go.href, "/activities/act-1");
  assert.equal(b.caption, "Finish this and you'll have 3 of 3.");
  assert.deepEqual(b.where, ["Quiz, 6 questions", "Programming, step 3 of 6, “Repeating things”"]);

  // days
  assert.equal(b.days.length, 7);
  assert.equal(b.days[0].said, "Monday: you practised.");
  assert.equal(b.days[1].said, "Tuesday: no practice.");
  assert.equal(b.days[3].said, "Thursday: Leo practised.");
  assert.equal(b.days[3].theirs, true);
  assert.equal(b.days[4].mark, "open");
  assert.equal(b.days[4].who, "Today");
  assert.equal(b.days[4].said, "Today is still open.");
  assert.equal(b.days[5].said, "Saturday: still to come.");
  assert.equal(b.days[0].short, "Mon");
  assert.equal(b.todayIndex, 4);

  // buddy
  assert.equal(b.buddy.known, true);
  assert.equal(b.buddy.title, "Leo Park");
  assert.equal(b.buddy.line, "Practised yesterday");
  assert.equal(b.buddy.ask, "Say hello and plan a time to practise.");
  assert.equal(b.buddy.link.href, "/buddies/leo");
  assert.equal(b.buddy.more, null);

  // week states
  assert.equal(homeWords(withWeek(0, 3), "Sofia Reyes").title, "Start your week, Sofia.");
  for (const [done, goal] of [[3, 3], [5, 3]]) {
    const w = homeWords(withWeek(done, goal), "Sofia Reyes");
    assert.equal(w.title, "That's your week, Sofia.");
    assert.equal(w.caption, null);
  }
  assert.ok(homeWords(withWeek(5, 3), "Sofia Reyes").support.startsWith("You've done 5. Your goal was 3."));
  assert.equal(homeWords(withWeek(1, 7), "Sofia Reyes").title, "Six more this week, Sofia.");
  assert.equal(homeWords(withWeek(1, 9), "Sofia Reyes").title, "8 more this week, Sofia.");

  // other statuses
  const newT: Today = { ...base, status: "new" };
  assert.equal(homeWords(newT, "Sofia Reyes").title, "Start your first week, Sofia.");
  assert.equal(homeWords(newT, "Sofia Reyes").go.text, "Start: Counting with for");

  const allDone: Today = { ...base, status: "all_done", next: null };
  const ad = homeWords(allDone, "Sofia Reyes");
  assert.equal(ad.title, "You've done it all, Sofia.");
  assert.equal(ad.support, "Every activity in Programming is finished.");
  assert.equal(ad.go.text, "Go to Spelling");
  assert.equal(ad.go.href, "/subjects/spelling");
  assert.deepEqual(ad.where, []);

  const noContent: Today = { ...base, status: "no_content", next: null, otherSubjects: [] };
  const nc = homeWords(noContent, "Sofia Reyes");
  assert.equal(nc.title, "Nothing to practise yet, Sofia.");
  assert.equal(nc.support, "Programming has no activities yet. They will show up here.");
  assert.equal(nc.go.text, "Choose a subject");
  assert.equal(nc.go.href, "/subjects");

  const noSubject: Today = { ...base, status: "no_subject", subject: null, next: null, path: null };
  const ns = homeWords(noSubject, "Sofia Reyes");
  assert.equal(ns.title, "Pick your first subject, Sofia.");
  assert.equal(ns.go.text, "Choose a subject");
  assert.equal(ns.go.href, "/subjects");

  // buddy week null
  const privateBuddy: Today = { ...base, buddy: { ...leo, week: null } };
  const pv = homeWords(privateBuddy, "Sofia Reyes");
  assert.ok(!pv.support.includes("Leo"));
  assert.equal(pv.buddy.line, "Keeps their week private");
  assert.ok(pv.days.every((d) => !d.theirs));

  // no buddy
  const alone: Today = { ...base, buddy: null };
  const al = homeWords(alone, "Sofia Reyes");
  assert.equal(al.buddy.known, false);
  assert.equal(al.buddy.title, "Room for one more");
  assert.equal(al.buddy.link.href, "/buddies");

  // where lines
  const video = homeWords({ ...base, next: { ...quiz, kind: "video", size: { count: 1, unit: "videos" }, step: null } }, "Sofia Reyes");
  assert.equal(video.where[0], "Video lesson");
  const spelling = homeWords({ ...base, next: { ...quiz, kind: "spelling", size: { count: 1, unit: "words" } } }, "Sofia Reyes");
  assert.equal(spelling.where[0], "Spelling, 1 word");

  // long name
  const long = homeWords(base, "Maximiliana-Josephine");
  assert.ok(long.title.includes("Maximilia…"));
  assert.equal(Array.from("Maximilia…").length, 10);

  // stepWords
  const sw = stepWords(base, steps[2]);
  assert.equal(sw.count, "0 of 2 done");
  assert.equal(sw.inside, "Step 3, “Repeating things”: 0 of 2 done. You are here. Leo is here.");
  const empty = stepWords(base, { number: 2, sectionId: "s2", name: "Name", stage: null, done: 0, total: 0 });
  assert.equal(empty.count, "Nothing here yet");
  assert.equal(empty.inside, "Step 2, “Name”: nothing here yet.");

  console.log("T-015 ok");
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
