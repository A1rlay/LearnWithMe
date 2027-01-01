import { shortName } from "@/components/scene/model";
import type { PathStep, Today, Week } from "@/lib/today";

export type HomeDay = { short: string; mine: boolean; theirs: boolean; mark: "both" | "me" | "him" | "open" | "none"; who: string; said: string };
export type HomeWords = {
  title: string; support: string; go: { text: string; href: string }; caption: string | null; where: string[];
  days: HomeDay[]; todayIndex: number;
  buddy: { known: boolean; title: string; line: string | null; quote: string | null; ask: string | null; link: { text: string; href: string }; more: string | null };
};

const DAY_MS = 24 * 60 * 60 * 1000;
const NUMBERS = ["", "One", "Two", "Three", "Four", "Five", "Six"];
const LONG_DAY = new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "UTC" });
const SHORT_DAY = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });

function fromIso(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function shift(date: string, days: number): string {
  return new Date(fromIso(date).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

function weekday(date: string, short: boolean): string {
  return (short ? SHORT_DAY : LONG_DAY).format(fromIso(date));
}

function titleWords(t: Today, me: string): string {
  const { done, goal } = t.myWeek;
  const left = goal - done;
  switch (t.status) {
    case "no_subject": return `Pick your first subject, ${me}.`;
    case "no_content": return `Nothing to practise yet, ${me}.`;
    case "all_done": return `You've done it all, ${me}.`;
    case "new": return `Start your first week, ${me}.`;
    case "ready": {
      if (left <= 0) return `That's your week, ${me}.`;
      if (done === 0) return `Start your week, ${me}.`;
      const count = left <= 6 ? NUMBERS[left] : String(left);
      return `${count} more this week, ${me}.`;
    }
  }
}

function supportWords(t: Today): string {
  const { done, goal } = t.myWeek;
  const subject = t.subject?.name ?? "";
  switch (t.status) {
    case "no_subject": return "Each subject is taught by an expert, in short activities.";
    case "no_content": return `${subject} has no activities yet. They will show up here.`;
    case "all_done": return `Every activity in ${subject} is finished.`;
    case "new":
    case "ready": {
      const own = done <= goal ? `You've done ${done} of ${goal}.` : `You've done ${done}. Your goal was ${goal}.`;
      const theirs = t.buddy?.week ?? null;
      if (t.buddy === null || theirs === null) return own;
      return `${own} ${shortName(t.buddy.person.name)} has done ${theirs.done} of ${theirs.goal}.`;
    }
  }
}

function goWords(t: Today): { text: string; href: string } {
  const other = t.otherSubjects.length > 0 ? t.otherSubjects[0] : null;
  if (t.status === "no_subject") return { text: "Choose a subject", href: "/subjects" };
  const next = t.next;
  if ((t.status === "new" || t.status === "ready") && next !== null) {
    if (t.status === "new") return { text: `Start: ${next.title}`, href: next.href };
    const left = t.myWeek.goal - t.myWeek.done;
    if (left >= 1) return { text: `Continue: ${next.title}`, href: next.href };
    return { text: `Keep going: ${next.title}`, href: next.href };
  }
  if (other === null) return { text: "Choose a subject", href: "/subjects" };
  return { text: `Go to ${other.name}`, href: other.href };
}

function captionWords(t: Today): string | null {
  const { done, goal } = t.myWeek;
  if ((t.status !== "new" && t.status !== "ready") || goal - done < 1) return null;
  return `Finish this and you'll have ${done + 1} of ${goal}.`;
}

function whereWords(t: Today): string[] {
  const next = t.next;
  if ((t.status !== "new" && t.status !== "ready") || next === null) return [];
  const n = next.size.count;
  const subject = t.subject?.name ?? "";
  const first = next.kind === "quiz"
    ? (n === 1 ? "Quiz, 1 question" : `Quiz, ${n} questions`)
    : next.kind === "spelling"
      ? (n === 1 ? "Spelling, 1 word" : `Spelling, ${n} words`)
      : (n === 1 ? "Video lesson" : `${n} video lessons`);
  const second = next.step === null
    ? subject
    : `${subject}, step ${next.step.number} of ${next.step.total}, “${next.step.name}”`;
  return [first, second];
}

function practisedLine(today: string, week: Week): string {
  let last: string | null = null;
  for (const d of week.days) {
    if (d.practised && d.date <= today && (last === null || d.date > last)) last = d.date;
  }
  if (last === null) return "No practice yet this week";
  if (last === today) return "Practised today";
  if (last === shift(today, -1)) return "Practised yesterday";
  return `Practised on ${weekday(last, false)}`;
}

function buddyWords(t: Today): HomeWords["buddy"] {
  const more = t.otherBuddies > 0 ? "See all your buddies" : null;
  const b = t.buddy;
  if (b === null) {
    return {
      known: false, title: "Room for one more", line: null, quote: null,
      ask: "A buddy lights the other half of this moon.", link: { text: "Find a buddy", href: "/buddies" }, more,
    };
  }
  const name = shortName(b.person.name);
  const quote = b.lastMessage === null ? null : b.lastMessage.body;
  return {
    known: true,
    title: b.person.name,
    line: b.week === null ? "Keeps their week private" : practisedLine(t.today, b.week),
    quote,
    ask: quote === null ? "Say hello and plan a time to practise." : null,
    link: { text: b.lastMessage?.unread ? `Reply to ${name}` : `Write to ${name}`, href: b.href },
    more,
  };
}

function daysWords(t: Today): HomeDay[] {
  const theirWeek = t.buddy?.week ?? null;
  const buddyName = t.buddy === null ? "" : shortName(t.buddy.person.name);
  return t.myWeek.days.map((d) => {
    const mine = d.practised;
    const theirs = theirWeek === null ? false : theirWeek.days.some((x) => x.date === d.date && x.practised);
    const full = weekday(d.date, false);
    const nobody = !mine && !theirs;
    const mark: HomeDay["mark"] = mine && theirs ? "both" : mine ? "me" : theirs ? "him" : d.date === t.today ? "open" : "none";
    const who = mine && theirs ? "Both" : mine ? "You" : theirs ? buddyName : nobody && d.date === t.today ? "Today" : "";
    let said: string;
    if (mine && theirs) said = `${full}: you and ${buddyName} practised.`;
    else if (mine) said = `${full}: you practised.`;
    else if (theirs) said = `${full}: ${buddyName} practised.`;
    else if (d.date === t.today) said = "Today is still open.";
    else if (d.date > t.today) said = `${full}: still to come.`;
    else said = `${full}: no practice.`;
    return { short: weekday(d.date, true), mine, theirs, mark, who, said };
  });
}

export function homeWords(t: Today, name: string): HomeWords {
  const me = shortName(name);
  const index = t.myWeek.days.findIndex((d) => d.date === t.today);
  return {
    title: titleWords(t, me),
    support: supportWords(t),
    go: goWords(t),
    caption: captionWords(t),
    where: whereWords(t),
    days: daysWords(t),
    todayIndex: index < 0 ? 0 : index,
    buddy: buddyWords(t),
  };
}

export function stepWords(t: Today, step: PathStep): { count: string; inside: string } {
  const count = step.total === 0 ? "Nothing here yet" : `${step.done} of ${step.total} done`;
  const sentence = step.total === 0
    ? `Step ${step.number}, “${step.name}”: nothing here yet.`
    : `Step ${step.number}, “${step.name}”: ${step.done} of ${step.total} done.`;
  const parts = [sentence];
  const first = t.path === null ? undefined : t.path.steps.find((s) => s.done < s.total);
  if (first !== undefined && first.number === step.number) parts.push("You are here.");
  if (t.buddy !== null && t.buddy.step !== null && t.buddy.step.number === step.number) {
    parts.push(`${shortName(t.buddy.person.name)} is here.`);
  }
  return { count, inside: parts.join(" ") };
}
