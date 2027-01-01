# Handoffs (docs/spec)

### main session - Inherit and direction - 2027-01-01
**Did:** surveyed the live app (`INHERITED.md`), took the owner's scope, and had three directions drawn for the returning learner's home: A two lights, B the night walk, C already started (`mock/directions/{a,b,c}/index.html`).
**Decisions (owner):** full redesign; core learning gaps only (list in `INHERITED.md`), other features wait for the pilot; keep the name and dark as default; $40 ceiling. Finish before the 2027-01-25 invites.
**Open:** C rejected, A and B mixed (owner, 2027-01-01; see `reference/DIRECTION-INPUT.md`). Then: light theme, tokens, the other screens, and specs for the learning gaps.
**Risks:** the soft run is planned for 2027-01-04, before the redesign can be live.
**Spend:** $5.42 measured after the three directions.

### main session - Build, learning gaps logic (T-001 to T-010) - 2027-01-01
**Did:** ten logic cards built in parallel worktrees, each diff read, checks re-run on the branch. `next build`, lint and all ten check scripts pass together. Browser at 390: a quiz submits and shows its review; over the limit the message shows, the answers stay, nothing is stored, and the same submit works once the limit lifts.
**Found while merging:** `next.step.total` counted the activities of a step instead of the steps of the path (card T-008 was ambiguous). Card, code and check fixed.
**Not checked in a browser:** the video checkpoint and spelling limits, and Studio errors for the new question types (they have no screens yet).
**Next:** owner approves direction D (path and moon), then screen cards for S1 to S6 and the home on `getToday`. S1 ships before S2.

### frontend-senior - direction D to cards - 2027-01-01
**Did:** tokens, words, finished drawing code and style files, and nine cards (T-012 to T-020) for the learner home and the quiz.
**Decisions:** drawing code and styles are reference files copied unchanged (rejected: the implementer ports the mock). Old token names keep their names with new values (rejected: renaming). Canvas motion only in components/scene/, at most 5 s by itself. Matching and sorting work by pressing, no drag and drop. Results show counts, no percentage.
**Not checked yet:** finished screens, Firefox with the ported code, a real phone, a screen reader. Profile the home again after T-016; click through quiz taps, save failure and practice after T-020.
