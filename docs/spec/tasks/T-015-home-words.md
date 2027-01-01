# T-015 — Everything the home says, as one tested function
**Depends on:** T-014 (uses `shortName`)  **Layer:** logic  **Size:** S  **Owner:** frontend-senior  **lane: logic**

## Goal
`homeWords(today, name)` turns any `Today` into the finished words of the home, for every status.

## Read first
- lib/today.ts (the types at the top)
- docs/spec/reference/copy-home-quiz.md §Home, top, §Home, week, §Home, buddy, §Home, expert, path, skills

## Files
| Path | Action | Must export |
|------|--------|-------------|
| lib/home-words.ts | CREATE | `homeWords`, `stepWords`, `HomeWords` |
| docs/spec/checks/T-015.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. Pure functions: no clock, no database, no React. "Today" is `t.today`. Import `shortName` from `@/components/scene/model`.
2. Words come from the copy file, letter for letter, straight apostrophes as written there.
3. `title`, `support`, `go` and `caption` follow `status` and my week as in the table "Home, top". In `new` and `ready`, `support` is say.week or say.over, then say.buddy when the buddy's week is not null, joined by one space. In the other statuses it is only the one sentence.
4. `go.href`: `next.href` in `new` and `ready`; else the first of `otherSubjects`; else `/subjects`. In `no_subject` always `/subjects`.
5. If `status` is `new` or `ready` but `next` is null, use the title and support of that status with go.pick or go.other.
6. `where` has two lines in `new` and `ready`, and is empty otherwise.
7. `days` has seven entries in the order of `myWeek.days`. `mine` and `theirs` come from `practised` (theirs is false when there is no buddy or their week is null). The buddy's day is the one with the same `date`, not the same position.
8. `mark`: both, me, him; nobody and it is today: `open`; else `none`. `who` and `said` as in the table. Compare dates as strings (`"2027-01-01" < "2027-01-02"`).
9. `todayIndex` is the position of `t.today` in `myWeek.days`, or 0 if it is not there.
10. `buddy` is never null: without a buddy it holds the alone words with `known: false`. `line` uses their last practised day that is not after today. `quote` is the last message, or null; `ask` is null when there is a quote.
11. `more` (buddy.more) only when `otherBuddies > 0`.
12. `stepWords(t, step)` gives `count` (or place.empty when `total` is 0) and `inside`. inside = the sentence, then inside.you when it is the first step with `done < total`, then inside.him when `buddy.step.number === step.number`; joined by one space. With total 0 the sentence is `Step 2, “Name”: nothing here yet.`

## Stubs
```ts
export type HomeDay = { short: string; mine: boolean; theirs: boolean; mark: "both" | "me" | "him" | "open" | "none"; who: string; said: string };
export type HomeWords = {
  title: string; support: string; go: { text: string; href: string }; caption: string | null; where: string[];
  days: HomeDay[]; todayIndex: number;
  buddy: { known: boolean; title: string; line: string | null; quote: string | null; ask: string | null; link: { text: string; href: string }; more: string | null };
};
export function homeWords(t: Today, name: string): HomeWords
export function stepWords(t: Today, step: PathStep): { count: string; inside: string }
```
`buddy.title` is the full name (`person.name`), `buddy.link.href` is `buddy.href`; alone: `/buddies`. `more` goes to `/buddies`.

## Check script
Build one base `Today` (today `2027-01-01`, a Friday; week from `2026-12-28`; goal 3, done 2, Monday and Wednesday practised; buddy "Leo Park", goal 3, done 1, Thursday; step 3 of 6 "Repeating things"; next: quiz "Counting with for", 6 questions; subject Programming) and change it with spreads. Assert at least:
| Case | Expected |
|---|---|
| base, name "Sofia Reyes" | title `One more this week, Sofia.`; support `You've done 2 of 3. Leo has done 1 of 3.`; go `Continue: Counting with for`; caption `Finish this and you'll have 3 of 3.`; where `Quiz, 6 questions` and `Programming, step 3 of 6, “Repeating things”` |
| base | days[0].said `Monday: you practised.`; days[3].said `Thursday: Leo practised.`; days[4].mark `open`, who `Today`; days[1].said `Tuesday: no practice.`; days[5].said `Saturday: still to come.` |
| base | buddy.line `Practised yesterday` |
| done 0 | `Start your week, Sofia.` |
| done 3 and done 5 | title `That's your week, Sofia.`, caption null; done 5 support starts `You've done 5. Your goal was 3.` |
| goal 7, done 1 | `Six more this week, Sofia.`; goal 9, done 1: `8 more this week, Sofia.` |
| each of `new`, `all_done`, `no_content`, `no_subject` | title and go; `no_subject` with subject, next, path null does not throw |
| buddy week null | support has no "Leo"; line `Keeps their week private`; no day is "theirs" |
| buddy null | title `Room for one more`, href `/buddies` |
| next video, count 1 / spelling, count 1 | `Video lesson` / `Spelling, 1 word` |
| name "Maximiliana-Josephine" | the title holds a name of 10 characters ending in `…` |
| stepWords, step 3 with the buddy there | `Step 3, “Repeating things”: 0 of 2 done. You are here. Leo is here.` |

## Done when
```bash
npm run typecheck && npm run lint
# this package is CommonJS: wrap the script in `async function main()`
npx tsx docs/spec/checks/T-015.ts    # prints "T-015 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only lib/home-words.ts
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
