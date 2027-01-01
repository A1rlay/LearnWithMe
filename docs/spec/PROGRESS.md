# Progress: learning gaps (server side)

Contract: `reference/learning-gaps.md`. Build in this order. All cards are `lane: logic`.
Local database for checks: postgresql://postgres:dev@localhost:5544/lwm

- [x] T-001 grading: new question types (no dependencies)
- [x] T-002 authoring boundary (after T-001)
- [x] T-003 quiz rate limit, answers kept (after T-001)
- [x] T-004 spelling and video rate limit (after T-003)
- [x] T-005 retry and show-answer helpers (after T-001)
- [x] T-006 review inbox data and grading (independent)
- [x] T-007 Today types and selection rules (independent)
- [x] T-008 path and next activity (after T-007)
- [x] T-009 week and buddy (after T-007)
- [x] T-010 getToday (after T-007, T-008, T-009)
- [x] T-011 optional "why" on multiple-choice questions (after T-002)

Screen work (no cards yet, frontend-senior after the look is approved): learning-gaps.md S1 to S6,
and the learner home that reads getToday. S1 must ship before S2.

## Night walk: look, home, quiz

Contract: `reference/design-system.md`, `reference/copy-home-quiz.md`, `reference/scene/`. Cards in one wave share no files.

- [x] T-012 new colours and typeface for the whole app (after T-011, wave 1)
- [x] T-014 the night scene as components (no dependencies, wave 1)
- [x] T-017 quiz rules (after T-011, wave 1)
- [x] T-013 header, tab bar, a page for subjects (after T-012, wave 2)
- [x] T-015 everything the home says (after T-014, wave 2)
- [x] T-018 answer inputs for nine types (after T-012, T-017, wave 2)
- [x] T-016 the learner home (after T-012, T-013, T-014, T-015, wave 3)
- [x] T-019 quiz screen with a verdict after every answer (after T-012, T-014, T-017, T-018, wave 3)
- [x] T-020 results, practice round, self-rated cards (after T-019, wave 4)
- [x] T-021 home: six small faults seen on the real page (after T-016)
- [x] T-022 quiz: four small faults seen on the real page (after T-019, T-020)
- [x] T-023 results page margins, plain right answer, one page edge (after T-020 to T-022)
- [x] T-024 Studio: write and edit the five newer question types
- [x] T-025 team game: show answer (after T-024)
- [x] T-026 Studio: "To review" page and nav item
- [x] T-027 spelling: not-saved message and "Save again"
- [x] T-028 video checkpoint: failure messages
- [x] T-029 inbox item leaves at once; video offline message
- [x] T-030 shared pieces for the learner screens (before T-031 to T-038)
- [x] T-031 signed-out home and the list of subjects
- [x] T-032 sign in and join
- [x] T-033 welcome
- [x] T-034 subject page
- [x] T-035 buddies
- [x] T-036 messages
- [x] T-037 public profile
- [x] T-038 settings
- [x] T-039 a reviewed answer leaves the list by itself
- [x] T-040 calendar: same text on the server and in the browser
