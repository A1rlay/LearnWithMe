# Inherited codebase (survey, 2027-01-01)

Mode B. Class: System. The app is live; `docs/build/` holds its earlier PRDs, ADRs and handoffs and stays the source for product decisions.

- **Stack:** Next.js 16.2.1 (App Router, `proxy.ts`; read `node_modules/next/dist/docs/` before writing code), React 19.2, Prisma 6 + PostgreSQL, tRPC 11 (video checkpoints only), Tailwind v4 tokens in `app/globals.css`, zod 4. No test runner, no UI or motion library.
- **State on 2027-01-01:** `next build` and `eslint` clean. 27 learner and Studio screens load at 1440 and 390 with no console errors and no sideways scroll.
- **Conventions in force:** server components by default; all database access in `server/data/*.ts`; writes through server actions beside the route; authorization in `lib/auth.ts`; colors only through tokens (`bg-surface`, `text-muted`), never hex; CSS-only motion (ADR 0002); plain English copy, no em dashes.
- **Load-bearing, preserve exactly:** `lib/session.ts`, `lib/auth.ts`, `server/data/buddies.ts` (silent declines and blocks), server-side quiz grading (`lib/qm-scoring.ts`, `server/data/question-maker.ts`), `server/data/skill-progress.ts` scoring, `components/video/video-player.tsx` checkpoint logic, the definitions in `docs/build/product/metrics.md`.
- **Seams:** `app/globals.css` tokens and component classes reach every screen; `quiz-client.tsx` (906 lines) has one switch per question type; `qm-question-form.tsx` is its authoring twin.
- **Migrations:** baseline plus hand-written additive SQL under `prisma/migrations/`. Production is migrated by the owner, after a backup branch. Nothing here runs against production.
- **Known gaps to close in this run:** question types FILL_BLANK, TRUE_FALSE, SENTENCE_ORDER, WORD_SCRAMBLE and FLASHCARD exist in the enum but cannot be authored or answered; no retry of wrong answers only; the team game cannot show the answer; experts have no "waiting for review" inbox; no rate limit on answer submissions; returning learners see a sales page as their home.
- **Out of this run (owner, 2027-01-01):** spaced repetition decks, study groups, formulas and numeric answers, "I want to teach", forum, email.
