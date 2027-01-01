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
