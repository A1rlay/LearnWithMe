# Handoffs

### tech-lead (product → dbms → backend ∥ frontend) — Frame → Build — 2026-11-27
**Did:** Pivoted LearnWithMe from a single English-company app to a general subject platform.
Slices S1–S4 of `product/PRD-subjects-skills-revamp.md`: subjects as the front door (listed only
with ≥1 expert), expert-defined skills + per-subject radar, expert-controlled subtitles per video,
full rebrand and visual revamp (tokens, Geist + Instrument Serif, new mark, removed company logo).
Also: Studio (admin) scoped per subject for experts, WordCatch/SpellRight answers now persisted,
QuestionMaker graded on the server, `middleware.ts` → `proxy.ts` (Next 16).

**Decisions**
- Subject as a new parent of the three activity types — rejected: merging today's topics into one
  list (mixes subjects once non-English content exists). Cost: one more level of navigation.
- Skills tagged on activity containers (ADR 0001) — rejected: per-question tags (authoring cost).
  Cost: coarser attribution.
- Keep enum `TEACHER`, label it "Expert" — rejected: enum rename (one-way door, no user benefit).
- Radar scoring = % correct, first answer per item per UTC day, now vs ≤30 days ago, min 3 answers
  — rejected: recency-weighted mastery (hard to explain). Cost: slower to react.
- Moved QuestionMaker grading to the server (was explicitly out of scope) — forced by red-team #3:
  the radar would otherwise show client-forgeable numbers. Cost: scope grew by one module.
- Dark-only theme, tokens ready for light — rejected: shipping both now (doubles QA).

**Artifacts:** `prisma/schema.prisma`, `prisma/migrations/20261127_subjects_skills/`, `server/data/subjects.ts`,
`server/data/skill-progress.ts`, `lib/auth.ts`, `lib/qm-scoring.ts`, `components/progress/skill-radar.tsx`,
`app/globals.css`, `docs/build/{product,adr,data,frontend}/…`.

**Provides / Requires:** requires the owner to apply the migration (README) and assign experts.

**Verification (non-author):** red-team pass 1 proved 10 defects (3 high); all addressed; pass 2:
8 FIXED, 2 PARTIAL (#5, #6 — see below), 0 regressions; follow-ups N1, N2, N4, N6 then fixed by
author (N1 verified: wrong-then-right on the same day scores as wrong; Listening 10/16).
Local checks: typecheck clean, `next build` passes, lint 13 problems = pre-existing baseline,
migration applied to a db-push'd copy with data → zero drift, English keeps its teacher as expert.
Radar numbers matched hand-computed values for a seeded learner.

**Risks**
- MEDIUM — Answer rows can grow without bound (SpellRight/quiz runs, concurrent video submits).
  Scoring neutralises the effect on the radar; storage is not limited. Signal: row growth per user/day.
- LOW — Pronunciation trusts the browser's transcript (inherent to client speech recognition).
- LOW — Any expert can view any learner's profile radar across subjects (pre-existing profile
  access model; the session detail page is scoped). Signal: experts outside a learner's subjects.
- LOW — Quiz page still ships answer keys to the browser for instant feedback (N5); grading is
  server-side so it can't be forged, but it can be read.
- LOW — Fresh-DB `migrate deploy` still fails (pre-existing drift; needs squashed baseline).

**Named but not implemented**
- App-only invariants: QMAnswer.question ∈ session.topic; SpellRightAnswer.word ∈ session.set
  (write paths filter; raw inserts could violate) — deferred, documented in `data/schema.md`.
- Per-user rate limiting — deferred (stage 0; scoring dedupe covers the radar).
- Create actions insert the activity then tag it in a second statement — a failed tag step would
  leave an untagged activity (not triggered; deferred).
- Older activity screens keep their original layout (colour-swept only) — `frontend/design-system.md`.

**Next:** product — choose the "study peers" solution to test (PRD: opt-in buddies / small groups /
pair challenge) after answering: what may one learner see of another, how do they contact each
other, are minors on the platform?

### tech-lead — Study buddies (PRD-study-buddies) — Frame → Build → Harden — 2026-11-27
**Did:** Open sign-up (username + password; email optional, case-insensitive), Me page (profile,
interests, subjects, Discord, recovery email, password change, blocks, skill charts), study buddies
(opt-in suggestions by shared subjects/interests, request → accept/decline, silent declines),
in-app messages (polling every 5 s, read receipts, unread badge), block/report everywhere,
Studio → Reports, DB-backed rate limits. Migration `20261128_study_buddies`.

**Decisions**
- Username + password only (user) — rejected: required email (friction), email verification (needs a
  provider + domain). Cost: no self-service recovery; owner resets passwords.
- Discord as a plain username field — rejected: Discord OAuth now (app + callback). Revisit on demand.
- Polling instead of websockets — rejected: realtime infra at stage 0. Cost: ≤5 s message latency.
- Silent declines, and blocks look like declines to the blocked side — rejected: explicit "declined"
  (pressure/retaliation risk with possibly-minor users). Cost: more state (`closedById`, `acceptedAt`).
- Rate limits in Postgres (`RateEvent`) — rejected: in-memory (useless on serverless) / Redis (new infra).

**Verification (non-author):** red-team pass 1: 13 proved (2 high: migration username collision,
legacy mixed-case email lockout). Pass 2: 8 fixed, 3 partial, 0 regressions, 1 new leak (cancel
revealed a decline). Author then fixed N1 (verified: cancel/re-request indistinguishable for pending vs
declined; decliner never re-notified), N2 (deleted-user cookies = signed out; tRPC hides internals),
N3 (blocks silent), #2 edge (email login tries each case-variant account). E2E in Chromium: sign-up →
profile → suggestion (no Discord) → request → accept (Discord shown) → messages both ways via polling →
report → admin Reports. Migration verified on PR-1-schema copies with collisions → zero drift.

**Risks / deferred**
- MEDIUM — IP-based limits trust `x-vercel-forwarded-for`/`x-real-ip`/last XFF hop: safe on Vercel,
  spoofable if self-hosted without a header-rewriting proxy.
- LOW — Profile-save email check is a (rate-limited, 20/h) oracle for "is this email registered".
- LOW — Rate limits overshoot by ~1 under concurrent bursts (count-then-insert).
- LOW — Look-alike usernames (`sofia.r` vs `sofia.r.`) allowed.
- Deferred (app-enforced only): message sender ∈ connection; reported message authored by reported user.

**Next:** product — forum (owner to discuss with partner); consider Discord OAuth and email recovery
once there are real users.

### tech-lead — Activity kinds per subject + interest chips — 2026-11-27
**Did:** `Subject.activityTypes` (VIDEO/QUIZ/SPELLING; existing subjects keep all, new default VIDEO+QUIZ).
Studio Activities grouped by subject; lists and New forms scoped with `?subject=`; learner pages,
catalog counts and direct activity URLs honour the kinds. Interests became a chip input. Removed em
dashes from all user-facing copy.
**Decisions:** enum array on Subject — rejected: a join table (no per-kind settings yet). Turning a
kind off hides, never deletes. Moving an activity into a subject requires the kind; staying put doesn't.
**Verification:** migration rehearsed on a Neon branch (zero drift); E2E as owner: chips add/remove/
dedupe/persist, kind off hides in Studio + learner page, back on restores.

### tech-lead — Learner experience batch — Build — 2026-11-27
**Did:** first-run `/welcome` (subjects, interests, weekly goal, buddies opt-in → first activity) and
an activation funnel on Studio Overview; weekly goals shared with buddies (rings, "studied today"),
invite link, buddy-request badge; per-activity instructions + level, per-question hints, level filter,
learner CC toggle (within the expert's setting); class insights (quiet students, most-missed
questions) and classes scoped to their teacher; GitHub-style profile `/u/[username]` (practice
calendar in the learner's timezone, streaks, learning projects, achievements, skills, recent
activity, visibility setting); phone tab bar; legacy screens moved to design-system classes;
submit buttons show pending state; light theme (header toggle, cookie, dark stays default);
migrations squashed into a `pg_dump --schema-only` baseline.
**Decisions**
- Activated = finished an activity within 7 days of sign-up — rejected: sign-up (not value) and
  "has a buddy" (too far for week one; tracked as the next funnel step).
- Profile visible to signed-in members by default, never to anonymous visitors — rejected: public
  web profiles (possibly minors). Owner can choose buddies-only or only-me.
- Heatmap counts answers per local day (user timezone from the browser, validated against
  Intl.supportedValuesOf) — rejected: UTC days (wrong day for Mexico evenings).
- Baseline from pg_dump — rejected: `migrate diff --from-empty` (drops CHECK constraints).
- No automated tests: the owner asked for none unless requested; verified by running the app.
**Verification:** Playwright runs against a seeded Neon branch (welcome flow, profile, projects,
buddies, class insights, light/dark, phone layout); fresh `migrate deploy` on Postgres 17 → zero
drift, 11 CHECKs; production procedure rehearsed on a branch of main → zero drift, data intact.
**Risks**
- LOW — Week boundaries for goals use UTC Mondays while the calendar uses local days.
- LOW — `lastActiveAt` counts completions only; answering without finishing reads as inactive.
- Blocked on owner: email notifications (needs an email provider + domain), error tracking (needs a
  Sentry project/DSN).

### frontend — Motion and loading system — Build + Harden — 2026-11-27
**Did:** CSS-only motion system (ADR 0002): page entrance via `template.tsx` + `.page-enter`;
route skeletons with a labelled spinner (`app/loading.tsx`, Studio `loading.tsx`); top navigation
bar (`NavProgress`); shared `Spinner`/`LoadingLabel` used by every pending button (submit, quiz
submit, welcome finish, message send, profile/project/signup, delete dialog); staggered grids and
lists across learner pages and Studio; question changes slide in; right answers pop, wrong ones
shake (always with a word); scores pop; goal rings sweep; skill radar grows from the centre;
badges pop; hints, notices, new messages and dialogs ease in; tab-bar active indicator; tactile
press on buttons and chips; focus ring glow on fields; theme switch cross-fades (View Transitions).
**Decisions**
- CSS only. Rejected: framer-motion (30–45 KB, forces client components). Cost: no exit animations.
- No React `<ViewTransition>`. Rejected because Next marks it not production-ready. Revisit when it is stable.
- Entrances use fill-mode `backwards`. Rejected `both`, because it pins `transform` and silently kills hover lifts.
- `.stagger` is declared before the feedback utilities so pop/shake win the cascade on staggered children.
**Verification (non-author):** red-team on a prod build: 4 proved, all fixed and re-verified with the
red-team's own scripts. (1) nav bar stuck 15 s when a pending navigation was cancelled by a
same-page click: now finishes, about 460 ms. (2) Theme toggle lost a click inside one frame, plus an
uncaught AbortError: target kept in a ref, rejections handled, OK at 16 ms gaps, 0 errors. (3) Send
button reflowed 20 px while pending: width now constant at 74.5 px. (4) Hover scale snapped: `.press`
now transitions `scale`/`translate`. Held up: CLS 0.0000 on 5 routes × 2 viewports; reduced motion
leaves no long/looping animation and no hidden content; hover/press after entrance; pop/shake on answers;
composer draft survives polling; skip link and route announcer intact; no console/hydration errors.
**Risks**
- LOW: with prefetch + skeleton the URL commits in about 36 ms, so the nav bar mostly shows only for
  un-prefetched or query-only navigations. This is by design: the skeleton is the primary signal.
- LOW: `router.push` and server-action redirects don't drive the bar. The submit spinner covers them.
**Named but not implemented:** "Loading…" announcement was suspected to be suppressed by
`aria-busy`. I removed `aria-busy` from the skeleton, but this has not been checked with a real screen reader.
Studio delete dialog and quiz review-screen pop have not been checked end to end (no staff login; a drag-and-drop question blocked automation).
**Next:** owner: try it on a phone and say if any motion feels too much; tester: check the Studio dialog with a staff account.

### frontend — Profile entry point — Build + Harden — 2026-11-28
**Did:** The header avatar and the phone "Profile" tab now go to your public page `/u/<username>` first.
On that page the same control opens a small menu: Edit profile (`/me#profile`), Settings
(`/me#settings`), Sign out (`components/ui/profile-menu.tsx`). On `/me`, the "Account" card is now
"Settings" and both cards have anchors (`scroll-mt-24`). Your own `/u` page shows Edit profile + Settings buttons.
**Decisions**
- Disclosure (button + `aria-expanded` + list of links), not an ARIA `role="menu"`. Rejected: menu
  role, because it requires arrow-key roving focus for three links. Cost: screen readers hear "expanded", not "menu".
- Settings stays a section of `/me`, not a new `/settings` route. Rejected: new route (nothing to
  put there yet beyond password + blocked users). Revisit when settings grow past one card.
- The control decides link vs menu from `usePathname()` (client). The header stays a server component.
**Verification (non-author):** red-team in a real browser proved 2 issues, both fixed and re-run with
their scripts: (1) Tabbing out left the menu open. (2) On a phone, the header and tab-bar menus could
both be open at once via the keyboard. Both are now closed on focus leaving the menu.
Held up: other users' pages always link to your own; case/encoding/trailing slash; Enter/Space/Escape
and focus return; back/forward; 320px with no clipping; sign out; contrast in light and dark (about 7.5:1); no hydration errors.
**Risks**
- LOW: username comes from the session cookie. If a username changes, the link is stale until the next sign-in (pre-existing for the tab bar).
**Named but not implemented:** no arrow-key navigation (by decision above).
**Next:** owner: try it on a phone; say whether Settings deserves its own page.

### tech-lead — Launch readiness: rules, privacy, Math + Programming, activation — 2026-11-28
**Did**
- `/rules` (Community rules = terms) and `/privacy`, public. A footer on every page links them. Sign-up says
  "13 or older (under 18 with a parent or guardian's okay)" and links both. `components/legal/legal-page.tsx`.
- Content script `prisma/content/math-programming.ts` (idempotent): Math and Programming subjects
  (VIDEO+QUIZ), 5 skills each, one graded Beginner quiz each (8 questions: multiple choice, matcher,
  classifier), expert = `EXPERT_USERNAME` (default `shrimpo`).
- Quiz prompts keep line breaks (`whitespace-pre-wrap`) so code snippets keep their indentation.
- Activation redefined and guardrailed: see `lifecycle/activation.md`.
**Decisions**
- Minimum age 13, under-18 with guardian okay, stated not checked. Rejected: birth-date field (the owner
  rejected personal-info fields; ask before adding) and a checkbox (friction). Cost: self-declared.
- Contact = `NEXT_PUBLIC_CONTACT_EMAIL` if set, else "use Report". Rejected: hard-coding a personal email.
- Activation = activity + reached out, both within 7 days. Rejected: activity only (the old definition) and
  "accepted buddy" (depends on someone else, too slow to read at pilot scale).
- Starter quizzes use only auto-graded types, so they feed the skill radar.
**Verification:** local Postgres 17 + dev server, Playwright. Legal pages 200 while signed out. Footer and
sign-up notice render. New learner sees Math/Programming in welcome and on home; the subject page lists its
skills and quiz; code prompts render with indentation (screenshot). Funnel checked against known rows:
2 completions, 1 request, 1 block → 2/1/1, guardrail 1, 5 min TTV. After accept → reached 2, activated 2.
Script re-run is a no-op. Not red-teamed by a separate agent (copy and query only).
**Risks**
- MEDIUM: the legal text was written without a lawyer. Get it reviewed if the app takes money or grows.
- LOW: the "Use Report" contact fallback doesn't work for signed-out visitors or parents. Set `NEXT_PUBLIC_CONTACT_EMAIL`.
**Named but not implemented:** age is not verified; no self-service account deletion or data export
(the privacy page says "ask us"). Production content run is pending; the owner runs it (command in chat).
**Next:** owner: run the content script on prod, set a contact email, invite 5–10 pilot learners.

### tech-lead — Experts inside subjects — Build — 2026-11-28
**Did:** PRD `product/PRD-experts-in-subjects.md`. Migration `20261201_experts_in_subjects`: `createdById` on
Topic/QMTopic/SpellRightSet (backfilled for single-expert subjects), expert page fields on `SubjectExpert`
(headline, about, qualifications, acceptingLearners), `subjectId` + `note` on `BuddyConnection`.
Subject page: "Taught by" cards, "by <name>" on activities when a subject has 2+ experts, "Prefer company?" card.
New `/subjects/[id]/experts/[username]`: about, qualifications, their activities, their projects in that subject,
and "Ask to learn with …" (note ≤ 500). Buddies page shows the subject + note on incoming learning requests.
Studio → Subject: "Your expert page" editor (`#expert-page`) and, for the owner, "Credit all" for unattributed activities.
Data: `server/data/experts.ts`; `sendLearningRequest` + shared `openConnection` in `server/data/buddies.ts`.
**Decisions**
- Learning requests reuse `BuddyConnection` (one row per pair). Rejected: a separate table and inbox (two messaging systems).
- Under-18s may send requests (owner: experts are checked by hand before assignment). Page says "Expert checked by LearnWithMe".
- Neither side needs buddy opt-in for learning requests; 10/day per learner.
**Verification:** local Postgres 17, fresh `migrate deploy` + no drift; typecheck + lint clean; Playwright flow
(scratchpad, not committed): expert edits page → owner credits English → signed-out view → learner (not opted in)
sends request → expert sees subject + note, accepts → learner gets "Message" → expert turns off accepting → form hidden.
13/14 checks passed; the 14th (HTTP 404 for a non-expert) renders the not-found page with status 200, same as
existing `/subjects/<bad>` and `/u/<bad>` (root `loading.tsx` streams). Not red-teamed by a separate agent.
**Risks**
- LOW: not-found pages return 200 (pre-existing, app-wide).
- LOW: English has two experts, so the migration leaves its activities uncredited; the owner uses "Credit all" in Studio.
**Next:** owner: review, then run the migration on prod (backup branch first), credit English activities, ask experts to fill their pages.

### tech-lead — Sections and expert roadmaps (PRD-expert-roadmaps) — Build — 2026-11-29
**Did:** Subjects get sections (inner topics); each activity can sit in one. Each expert builds a
roadmap from them (order, stages, notes) in Studio → Subject, shown as a timeline on their expert
page with the learner's progress ("x of y done", "Continue here"). The subject page filters by section
and marks finished activities.

**Decisions**
- Sections per subject, shared by experts — rejected: per-expert free-form topics (duplicates, no shared progress).
- New `Section` model — rejected: reusing `Skill` (skills are the radar's few broad axes).
- Activity → section is a plain FK, same-subject rule app-only (`data/schema.md`) — rejected:
  composite FK (its ON DELETE SET NULL would null `subjectId` too).
- "Done" = all videos finished / one completed quiz or spelling session — rejected: a score threshold (harder to explain).

**Artifacts:** `prisma/migrations/20261202_expert_roadmaps/`, `server/data/{subjects,experts,activity-done}.ts`,
`app/admin/(protected)/subjects/[id]/page.tsx`, `app/subjects/[subjectId]/{page.tsx,experts/[username]/page.tsx}`,
`components/studio/subject-skill-picker.tsx`, `product/PRD-expert-roadmaps.md`.

**Verification:** typecheck, `next build`, lint (no new problems). Migration applied to Neon branches
copied from prod: no drift. Data smoke test (duplicates, cross-subject ids, reorder, cascades) and a
Playwright run as a test expert (move step, set stage, screenshots of all four screens, no console errors).

**Risks:** LOW — the done check for video lessons loads each lesson's completed videos per page view; fine at pilot size.

**Next:** owner applies the migration to prod (additive; old code keeps working), then experts add sections and roadmaps.

### product + customer-success — Main goal and pilot (Learn → Frame) — 2026-11-29
**Did:** Picked one main goal for the product and a measured pilot to test it, before any more
feature work. `product/metrics.md`: main measure **Kept going** (practised in ≥3 of the first 4
learner weeks), the bet (learners talking to someone by day 7 keep going more), drivers D1–D3 and
guardrails. `lifecycle/pilot.md`: English + Programming, ~10 learners, soft run in December,
measured pilot 2027-01-25 → 02-28 (moved 2026-12-31, was 01-11 → 02-14), readiness checklist, weekly interview script, cohort list.

**Decisions**
- Main measure = weekly practice over 4 weeks. Rejected: sign-ups, activity counts, connection counts (means, not the goal). Cost: needs 28 days per learner before it reads.
- Learner weeks from sign-up. Rejected: calendar weeks (unfair to Sunday sign-ups). Cost: doesn't line up with the weekly goal's Monday reset.
- "Talking by day 7" = two-way messages. Rejected: `acceptedAt` (reopen/re-accept rewrites it). Cost: an accepted pair that never messages counts as not connected.
- Measured pilot starts 2027-01-25 (owner moved it from 01-11 on 2026-12-31; soft run is now 2027-01-04 → 01-17). Rejected: 2026-12-07 (holidays would land in weeks 3–4). Cost: a month later; the soft run comes first.
- Dropped the roadmap-click measure from PRD-expert-roadmaps. Rejected: an events table at stage 0. D3 covers the intent.
- Feature freeze during the pilot (owner agreed). The activity and math/coding ideas wait for the results.

**Break gate:** a separate red-team agent attacked both docs: 13 findings (4 high, 7 medium, 2 low,
11 proved). All were folded into the docs. Highs: video re-watches overwrite `VideoProgress.completedAt`
(fixed by also counting `VideoAnswer`); learners with no activity had no subject (now from `LearnerSubject`);
`acceptedAt` and `respondedAt` get rewritten (fixed by using messages, a 48h acceptance check, and weekly snapshots).
Held up: dates and weekdays, the `COMPLETIONS` scope, the role exclusion, the day-7 reasoning, the Programming content gap.

**Artifacts:** `docs/build/product/metrics.md`, `docs/build/lifecycle/pilot.md`

**Risks**
- HIGH: Programming has one quiz, no videos and no sections. It needs 12+ activities before invites. Signal: the readiness checklist on 2027-01-24.
- MEDIUM: ~5 learners per subject. Results show a direction, not proof. Read pooled across subjects.
- MEDIUM: with experts accepting every request, there may be no "not talking" group. Covered in the decision table.

**Named but not implemented**
- Re-watching a video with no checkpoints still hides earlier weeks. Deferred: check-ins catch it; making `VideoProgress` append-only is a Measure-step option.
- No query computes Kept going, the bet, D2 or D3 yet. That's the Measure step.
- Organic sign-ups during the pilot aren't blocked, only excluded by the cohort list.

**Next:** backend + frontend (Measure step): a Studio "Pilot" view over the cohort list that shows
Kept going split by talking/not talking, D1–D3 and the guardrails. Question to answer: can every
number in `metrics.md` be computed from the existing tables with no schema change, apart from the
optional append-only video log? Then a non-author checks it against made-up data.
