# PRD: Sections and expert roadmaps

Status: in build · Owner: product · Date: 2026-11-29 · Depends on: PRD-experts-in-subjects

## Why
A subject is a flat list of activities today. Learners can't see what a subject is made of, or
how an expert would take them through it. Each subject gets **sections** (its inner topics), and
each expert lays out the sections they teach as a **roadmap** on their expert page. The roadmap
also helps a learner pick between experts: it shows what they'll learn with each one, in order.

## Outcome
**Learners follow an expert's path instead of picking activities at random.** Measure: share of
expert-page visits that open an activity from the roadmap; learning requests per expert-page visit.

## Decisions
- Sections belong to the **subject**, not to each expert, so "Past tense" is one section that
  every expert can reuse. Per-expert free-form topics would fragment ("Past tense" / "Simple
  past") and make shared progress impossible later.
- Sections are not skills. Skills stay the few broad axes of the radar (Listening, Grammar…);
  sections are finer (Past tense, Phrasal verbs). An activity can train several skills but sits
  in **at most one** section.
- A roadmap is an ordered selection of the subject's sections, with an optional note per step.
  Each expert edits only their own. No prerequisites or locked steps in v1.
- The model is called `Section` because `Topic` already means a video lesson in the code.

## Slices
### R1: Sections and roadmaps (this branch)
- Studio → Subject: owner and the subject's experts add, rename, describe and delete sections.
  Deleting a section keeps its activities (they become "no section") and removes its roadmap steps.
- Activity create/edit forms: choose a section (optional), next to subject and skills.
- Studio → Subject → "Your roadmap": add sections, reorder (↑/↓), add a note, remove.
- Expert page: "Roadmap" timeline above "What <name> made". Each step shows the section, its
  description, the expert's note and that expert's activities in the section.

### R2: Progress, stages, subject page (this branch)
- "Done" per activity, from the learner's own records (`server/data/activity-done.ts`): a video
  lesson when every video in it is completed, a quiz or spelling set after one completed session.
- Expert page: "x of y done" per step, a filled ✓ node for finished steps, "Start here" /
  "Continue here" on the first step with activities left, and a total in the intro.
- Stages: each step has an optional stage label; steps in a row with the same label are grouped
  under one heading (e.g. Foundations → Intermediate). Studio suggests stages already used.
- Subject page: filter by section (combines with the level filter), section name on each card,
  "✓ Done" on finished activities.

### Later
- Prerequisites / locked steps; a learner's "my roadmap" across experts; drag-and-drop ordering.
