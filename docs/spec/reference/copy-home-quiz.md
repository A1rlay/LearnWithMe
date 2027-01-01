# Words: header, home and quiz

One line for each key: `key` | when | words. `{…}` is filled in. Write the words exactly, without the quote marks of this table. Curly quotes “ ” and the arrow → are part of the words. Dates and day names come from `Intl.DateTimeFormat("en", …)` in UTC.
`{me}` and `{b}`: first names through `shortName`. `{s}` subject name. `{done}`, `{goal}`: my week. `{left}` = goal − done. `{num}`: One, Two, Three, Four, Five, Six; from 7 on the figure. Where a count is 1, use the "one" form.

## Header and tabs (T-013)
| Key | When | Words |
|---|---|---|
| nav.today / subjects / buddies / messages | always (signed out: only Subjects) | Today / Subjects / Buddies / Messages |
| nav.studio | expert or admin | Studio |
| nav.requests | requests > 0, for screen readers after the number | new request (one) / new requests |
| nav.unread | unread > 0, for screen readers after the number | unread |
| nav.profile | label of the face | {full name}, your profile |
| nav.signout, signin, join | as today | Sign out, Sign in, Join |
| subjects.title | page `/subjects` | Subjects |
| subjects.lead | under it | Each subject is taught by an expert. Pick one and start. |
| error.title, error.body, error.again, error.home | a page fails to load | Something went wrong. / Your work is safe. Try again in a moment. / Try again / Go to Today |

## Home, top (T-015 makes the words, T-016 shows them)
| Key | When | Words |
|---|---|---|
| title.subject | `no_subject` | Pick your first subject, {me}. |
| title.empty | `no_content` | Nothing to practise yet, {me}. |
| title.all | `all_done` | You've done it all, {me}. |
| title.new | `new` | Start your first week, {me}. |
| title.start | `ready`, done 0 | Start your week, {me}. |
| title.more | `ready`, done ≥ 1, left ≥ 1 | {num} more this week, {me}. |
| title.met | `ready`, left ≤ 0 | That's your week, {me}. |
| say.subject | `no_subject` | Each subject is taught by an expert, in short activities. |
| say.empty | `no_content` | {s} has no activities yet. They will show up here. |
| say.all | `all_done` | Every activity in {s} is finished. |
| say.week | `new`, `ready`, done ≤ goal | You've done {done} of {goal}. |
| say.over | `new`, `ready`, done > goal | You've done {done}. Your goal was {goal}. |
| say.buddy | after say.week or say.over, buddy week not null | {b} has done {their done} of {their goal}. |
| go.start / go.more / go.extra | `new` / `ready`, left ≥ 1 / `ready`, left ≤ 0 | Start: {title} / Continue: {title} / Keep going: {title} |
| go.other | `all_done`, `no_content`, another subject exists | Go to {first other subject} |
| go.pick | `no_subject`; or no other subject | Choose a subject |
| where.quiz | next is a quiz | Quiz, 1 question / Quiz, {n} questions |
| where.spelling | next is spelling | Spelling, 1 word / Spelling, {n} words |
| where.video | next is a video | Video lesson / {n} video lessons |
| where.step | next has a step, second line | {s}, step {number} of {total}, “{step name}” |
| where.subject | next has no step, second line | {s} |
| caption.go | button hovered or focused, `new` or `ready`, left ≥ 1 | Finish this and you'll have {done + 1} of {goal}. |

## Home, week
| Key | When | Words |
|---|---|---|
| week.label | name of the section for screen readers | This week |
| day.short | every cell | Mon to Sun |
| day.who | under the day | You / {b} / Both; today and nobody yet: Today; else nothing |
| said.both / me / him | day practised | {Monday}: you and {b} practised. / {Monday}: you practised. / {Monday}: {b} practised. |
| said.today | today, nobody yet | Today is still open. |
| said.later | a day after today, nobody | {Monday}: still to come. |
| said.none | a past day, nobody | {Monday}: no practice. |

## Home, buddy
| Key | When | Words |
|---|---|---|
| buddy.today / yesterday / day | their last practised day this week | Practised today / Practised yesterday / Practised on {Thursday} |
| buddy.none | week known, no practised day | No practice yet this week |
| buddy.private | week null | Keeps their week private |
| buddy.ask | no message from them | Say hello and plan a time to practise. |
| buddy.reply / write | their last message is unread / anything else | Reply to {b} / Write to {b} |
| buddy.more | otherBuddies > 0, second link to `/buddies` | See all your buddies |
| alone.title / ask / link | buddy null | Room for one more / A buddy lights the other half of this moon. / Find a buddy |

## Home, expert, path, skills
| Key | When | Words |
|---|---|---|
| expert.label | name of the section for screen readers | From your expert |
| expert.by | expert not null; the name is a link | Made by {name}, your {s} expert |
| path.title | path has steps | Your path in {s} |
| place.name / count / empty | every step; empty: total 0 | {number} {name} / {done} of {total} done / Nothing here yet |
| inside | chosen step | Step {number}, “{name}”: {done} of {total} done. |
| inside.you / him | added when it is your step / your buddy's step | You are here. / {b} is here. |
| path.all / path.long | always / more than 8 steps | See all activities / See all {n} steps |
| skills.title, skills.now, skills.then | skills not empty | Your skills, % correct right now, 30 days ago |
| skills.wait | `now` is null | Not enough practice yet |

## Quiz (T-017 makes the rules, T-018 and T-019 show them)
| Key | When | Words |
|---|---|---|
| quiz.exit, quiz.hint | always; hint only when there is one and no verdict yet | Exit, Hint |
| quiz.count / practice | first round / practice round | Question {i} of {n} / Practice, {i} of {n} |
| quiz.check / next / finish | not checked yet, type with a check / checked / checked, last question | Check / Next / Finish |
| quiz.pick | Next or Check pressed too early | Pick an answer first. / Finish your answer first. (types with a check) |
| quiz.saving | while saving | Saving… |
| mark.yours / mark.right | on a row | Your answer / Right answer |
| say.right / say.miss | verdict | Right. / Not this time. |
| say.sent | open answer, or a question that cannot be graded | Your expert will read this one and mark it. |
| say.self | flashcard | Noted. Flashcards don't change your score. |
| why.answer | box with the answer, after a miss | Answer |
| why.reason / why.hint | long reason / long hint | Why / Hint |
| input.label | typed answers | Your answer |
| input.expert | under the open answer | Your expert will read this. |
| choice.true, choice.false | true or false | True, False |
| card.show / card.back | flashcard; back: `backLabel` when set | Show the back / Back |
| card.knew / card.not | flashcard | I knew it / Not yet |
| help.order | sentence order | Tap the words in the right order. Tap a placed word to take it back. |
| order.line / order.clear | name of the line for screen readers / one word or more placed | Your sentence / Clear |
| help.match | matching | Tap one on the left, then its match on the right. |
| help.sort | sorting | Tap an item, then the group it belongs to. |
| sort.put / sort.bank | on a group while an item is chosen / name of the loose items | Put here / Items to sort |
| save.offline | the request fails | Could not send your answers. Check your connection and try again. |
| save.again | button after any failed save (limit message comes from the server, unchanged) | Try again |

## Results (T-020)
| Key | When | Words |
|---|---|---|
| done.title / done.allright / done.practice / done.fixed | saved round / saved, all graded right / practice, some wrong / practice, none wrong | That's {title} done. / Every one right. / Getting there. / All fixed. |
| done.score | graded > 0 | {right} of {graded} right. |
| done.wait | answers waiting > 0, first round only | 1 answer waits for your expert. / {n} answers wait for your expert. |
| done.practicenote | practice round | This was practice. It does not change your progress. |
| done.retry | wrong answers > 0 | Retry the one I missed / Retry the {n} I missed |
| done.next, done.again, done.home, done.back | next quiz exists / first round / always / always | Next: {title} / Do the whole quiz again / Go to Today / Back to activities |
| done.review | heading of the list | Your answers |
| item.right / miss / wait / self | badge with icon | Right / Not this time / Waiting for your expert / Self-rated |
| item.yours / item.answer / item.none | list of each item | Your answer / Answer / No answer |
| self.badge | the three session pages | Self-rated |
