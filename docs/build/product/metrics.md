# Product metrics

Status: agreed with the owner 2026-11-29, red-teamed the same day · Owner: product · Stage: 0 (pilot, <50 learners)

## Main goal
**Learners keep practising a subject week after week, because someone is learning with them.**

Every slice from now on names which part of this it moves (the main measure, a driver or a
guardrail). A slice that moves none of them waits for evidence.

## Main measure: Kept going
**Share of pilot learners who practise in at least 3 of their first 4 weeks.**

| Term | Definition |
|---|---|
| Cohort | Exactly the usernames in the owner's private cohort list (see `lifecycle/pilot.md`), frozen at invite. Organic sign-ups, staff and test accounts are not in it. A cohort learner who deletes their account or gets a different role counts as a drop-out, not as missing. |
| Learner week *n* | `[joined + 7(n−1) days, joined + 7n days)` from the learner's own sign-up time. Legacy `timestamp` columns (`User.createdAt`, `QMSession`, `SpellRightSession`, `VideoProgress`) are read `AT TIME ZONE 'UTC'`, as `server/data/activity.ts` does. |
| Practised in a week | At least one of these in that week: a finished quiz session, a finished sounds/spelling session, a video watched to the end (`COMPLETIONS`), **or a video checkpoint answer (`VideoAnswer.createdAt`)**. |
| Kept going | Practised in ≥ 3 of weeks 1–4. |
| Eligible | 28 days since sign-up. Before that a learner is "in progress" (weeks so far), never a failure. |

Why `VideoAnswer` is in the list: `markVideoComplete` (`server/data/progress.ts:102`) overwrites
`VideoProgress.completedAt` on each re-watch, so a video watched in week 1 and again in week 3 only
shows week 3. `VideoAnswer` is append-only and covers every watch of a video that has checkpoints.
Known gap: re-watching a video **with no checkpoints** still hides the earlier week. The pilot
check-ins catch that; making `VideoProgress` append-only is a Measure-step candidate, not a must.

Rejected main measures:
- **Sign-ups**: say nothing about learning.
- **Activities completed**: rewards grinding, ignores the people side.
- **Buddy connections**: a means to the goal, not the goal.
- **Calendar weeks**: a learner who joins on a Sunday would lose a week. Learner weeks are fairer, at the cost of not lining up with the weekly goal's Monday reset.

### The bet we are testing
**Learners who are talking to someone by day 7 keep going more often than learners who aren't.**

- *Talking by day 7* = in some connection, **both** the learner and the other person have sent at
  least one `Message` before `joined + 7 days`.
- Why messages and not `acceptedAt`: reopening a pair resets `acceptedAt` and `respondedAt`, and
  re-accepting writes a later date (`server/data/buddies.ts:198`, `:226`), so you can't rebuild the
  day-7 state later. Messages are never rewritten, and messaging needs an accepted connection, so
  a two-way exchange implies one. It's also closer to "someone learning with them" than an accepted request.
- Kind (expert or buddy) = whether the other person is an expert of the learner's subject. The
  connection's `subjectId` isn't used, because a reopen can clear it.
- The cut-off is day 7 and not "ever": learners who stay longer collect more connections,
  so "ever" would make the bet look true even if it isn't.

### Learner's subject
The subject the learner picked at welcome (`LearnerSubject`). If none or several, the subject of
most of their activity in weeks 1–4. If that's tied, or they have no activity, the subject of the
first activity, else the first picked. Anything outside English and Programming counts as "other".
Attributing an activity needs joins that `COMPLETIONS` doesn't do today: Video → Topic,
QMSession → QMTopic, SpellRightSession → SpellRightSet, `.subjectId`.

## Drivers
| # | Driver | Measure | Notes |
|---|---|---|---|
| D1 | Someone to learn with | Activated: within 7 days, ≥1 completed activity **and** reached out | Same logic as `getActivationFunnel`, but **run over the cohort list**. The Studio card's rolling 30-day window would drop the first invites by the time results are read. |
| D2a | Experts keep the subject alive | Per subject, activities added in the last 14 days | Count a lesson, quiz or spelling set once (not every `Video`), only if it has a section and ≥1 video, question or word. |
| D2b | Experts answer | Share of learning requests (`subjectId` set) accepted within 48h: `acceptedAt − createdAt ≤ 48h` | Read weekly during the pilot (a later reopen rewrites the row). Declines aren't visible as answers; `respondedAt` isn't used because ending or blocking overwrites it. |
| D3 | Visible progress | Share of eligible learners who finished every activity of at least one step of any expert's roadmap in their subject, **using only activity before day 14** | `activity-done.ts` has no time cut-off, so this needs its own query. |

## Guardrails
| Guardrail | Bad sign |
|---|---|
| Cohort learners reported or blocked | Any, especially alongside a rise in reaching out |
| Learning requests to an expert still `PENDING` 7 days after they were sent | Any. At stage 0, check by hand weekly (a reopen keeps the old `createdAt`). |
| Per subject: pooled % correct of each learner's first answer per item per day, weeks 1–4, week over week | Drops while Kept going rises: activities may have got easier, not better |

## Dropped
- **"Share of expert-page visits that open an activity from the roadmap"** (PRD-expert-roadmaps).
  Nothing records page visits, and an events table isn't worth it at stage 0. D3 measures the same
  intent from data we already store.

## How to read the pilot
About 10 learners won't give statistics: one learner moves a group by 20 points or more. Read the
groups **pooled across both subjects**; per-subject numbers are anecdotes. The interviews explain
the numbers. Decided now, before the data:

| What we see | What it means | Next |
|---|---|---|
| Talking learners keep going (most of them), non-talking ones mostly don't | The bet holds | Invest in getting people talking: matching, then study groups |
| Both groups mostly drop off | A content or habit problem, not a people problem | Activity backlog (new question types, programming exercises), reminders |
| Both mostly keep going | Talking isn't what drives it | Find out what does in interviews before building more social features |
| Almost nobody talks by day 7 | The path to a first conversation is too hard, or the pool is too small | Fix that path first |
| Almost everybody talks by day 7 | No comparison group | Judge from the interviews and Kept going alone |

"Mostly" = at least 3 of 5, or the same share in a smaller group.

## Stage exit
At stage 1 (≈1k learners) these move to a real event pipeline, and Kept going is compared across
monthly cohorts instead of one pilot group.
