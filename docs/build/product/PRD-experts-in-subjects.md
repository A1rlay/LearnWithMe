# PRD: Experts inside subjects

Status: in build · Owner: product · Date: 2026-11-28 · Depends on: PRD-subjects-skills-revamp, PRD-study-buddies

## Why
The site needs content before it has peers. Experts make the content, so we show them: a learner
opens a subject, sees who teaches it, opens an expert, sees what they made and who they are, and
can ask to learn with them. Study buddies stay as the other path: learn **from** an expert or
**with** a peer.

This reverses the 2026-11-27 "no expert profile pages" decision (owner, 2026-11-28).

## Outcome
**Learners reach out to the people who made the content.** Measure: share of active learners who
send a learning request within 14 days; share of requests accepted. Guardrails: reports against
experts; requests left unanswered after 7 days.

## Decisions (owner, 2026-11-28)
- Under-18 accounts may send learning requests too. The owner checks every expert by hand before
  giving them the Expert role, so assignment = verification. No age gate (age is self-declared anyway).
- Qualifications are shown as written by the expert. The owner's manual check is what makes them
  trustworthy, so expert pages say "Expert checked by LearnWithMe", not "self-described".
- Free. No payments in this slice.

## Slices
### E1: Authorship
- Video topics, quizzes and spelling sets record `createdById` (who created them in Studio).
- Migration backfill: subjects with exactly one expert credit that expert with their unattributed activities.
- Studio → Subject: the owner can credit all unattributed activities of a subject to one of its experts.
- Activity cards show "by <name>" when the author is still an expert of that subject.

### E2: Expert page `/subjects/[id]/experts/[username]`
- Header: name, @username, headline, "Expert checked by LearnWithMe".
- About (subject-specific text, falls back to the profile bio), qualifications (list), the
  expert's learning projects in this subject, and their activities in this subject (grouped like
  the subject page, only kinds the subject offers).
- 404 unless the subject is visible and the user is a current expert of it.
- Public (signed-out visitors see it, like the subject page). Never shows email or Discord.

### E3: Subject page "Taught by" + "Study with someone"
- A "Taught by" section lists the experts (name, headline, number of activities) linking to E2.
- The sidebar gets a "Prefer company?" card linking to Study buddies.

### E4: Learning requests
- On E2, a signed-in learner writes a short note (≤ 500 chars) and sends "Ask to learn with <name>".
- It reuses buddy connections: one connection per pair, `subjectId` + `note` mark it as a
  learning request. The expert accepts or declines on the Buddies page, sees the subject and note.
  After accepting, messaging and Discord work like with buddies.
- Unlike buddy requests, the learner does **not** need to be opted in to buddy discovery, and the
  expert doesn't either. Blocks, silent declines and reports work exactly as for buddies.
- Experts can stop taking requests per subject ("Accepting learners" toggle). The page then says so.
- Limit: 10 learning requests per day per learner.

### E5: Studio "Your expert page"
- On Studio → Subject, each expert of that subject edits their headline (≤ 80), about (≤ 1000),
  qualifications (one per line, ≤ 8, each ≤ 120) and the accepting toggle, with a link to the live page.

## AC
- Given a user who is no longer an expert of the subject, their expert page is a 404 and their
  activities show no "by" line.
- Given an expert who turned off "Accepting learners", the request form is replaced by a notice and
  a forged request is refused.
- Given B blocked A, A's learning request to B is silently swallowed (looks like waiting).
- Given a learner not opted in to buddies, they can still send a learning request; the expert does
  not appear in buddy suggestions unless they opted in.
- Given an accepted learning request, both can message; Discord shows only after acceptance.

## Out
Payments, scheduling or booking sessions, ratings/reviews of experts, expert search across subjects,
editing another expert's page (the owner can ask them or edit the DB).
