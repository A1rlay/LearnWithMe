# Pilot plan

Status: draft · Owner: customer-success · Date: 2026-11-29 · Measures: `product/metrics.md`

## Shape
- **Subjects:** English and Programming (software engineering). Nothing else is promoted during the pilot.
- **Learners:** 10 invited, about 5 per subject. All invites go out in the same week, so learners
  overlap and can find each other as buddies.
- **Length:** 4 learner weeks per learner, plus one week for the last interviews.
- **Feature freeze:** while the pilot runs, only fix what pilot learners or experts actually hit.
  New ideas go into today's note, not into a branch.

## Dates (confirmed by the owner 2026-12-31)
Moved two weeks later than the first plan: the December soft run has no record, and testers should find
problems before the 10 learners do. Cost: fixes and expert prep get one week instead of three.

Weeks 3–4 of a December start would fall over Christmas and New Year. With about 10 people,
a holiday dip would wipe out the signal.

| Phase | Dates | Who |
|---|---|---|
| Soft run | Starts when the new home and quiz are live (moved from 2027-01-04), ends by 2027-01-17 | 2–3 friendly testers walk the whole journey and report what breaks. Not counted in the numbers. |
| Fixes + expert prep | 2027-01-18 → 01-24 | Fix what the soft run found; experts finish the readiness checklist |
| Measured pilot: invites | 2027-01-25 → 01-31 | All 10 learners sign up this week |
| Measured pilot: runs | → 2027-02-28 | 4 learner weeks each |
| Read the results | 2027-03-01 → 03-07 | Product, using the table in `metrics.md` |

Rejected: starting the measured pilot on 2026-12-07. It's a month sooner, but the holidays
would land in weeks 3–4, exactly where Kept going is decided.

## Readiness checklist (before invites)
Each subject needs:
- [ ] At least one expert assigned, with their expert page filled in (bio, qualifications) and accepting requests
- [ ] Sections and a roadmap with at least 3 steps
- [ ] Enough content for 4 weeks at the default weekly goal (3 activities/week): **12+ activities**
- [ ] Every activity has a level and instructions, and is tagged with skills and a section
- [ ] Experts agree to answer learning requests within 48h during the pilot

Where each subject stands (2026-11-29; prod database not checked):
- **English** (owner-reported, not in the repo): two experts; video lessons, quizzes and spelling sets; sections being added.
- **Programming** (production checked 2026-12-31): 15 quizzes in 6 sections with a 6-step roadmap; every quiz has a level, instructions and skills.
  Still open: the owner's expert page (headline, about, qualifications) and the 48h promise.

## Journey to check (the soft run's script)
Sign up → welcome (pick a subject) → subject page → expert page → first activity → send a
learning request or a buddy request → message → come back the next week.
At each step: does the loading, empty and error state say what to do next? Write down where a tester hesitated.

## Weekly check-in (15 minutes, each learner, weeks 1–4)
Ask for stories, not opinions:
1. Tell me about the last time you practised. What made you open LearnWithMe that day?
2. Was there a day you meant to practise and didn't? What happened?
3. Did you talk to anyone on the site (expert or buddy)? How did it start? How did it go?
4. What did you look for that wasn't there?

Notes go in the owner's daily note, tagged `LearnWithMe pilot`, one line per story.

## Cohort (the measured learners)
The 10 usernames, with subject and sign-up date, go in the owner's private notes ("LearnWithMe pilot
cohort"), never here: this repository is public. All of them must sign up by 2027-01-31 (UTC) to reach
day 28 by 2027-02-28. That list **is** the cohort in `metrics.md`.
Anyone else is not counted: organic sign-ups, staff (`shrimpo`, the English experts) and soft-run
testers. If a cohort learner deletes their account or changes role, note it there as a drop-out.

## Weekly snapshot (owner, every Monday)
Some rows get rewritten later (reopened requests, ended pairs), so write these down weekly:
learning requests still pending and how old they are, requests accepted within 48h, any reports or blocks.
