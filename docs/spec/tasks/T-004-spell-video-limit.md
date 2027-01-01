# T-004 — Rate limit spelling runs and video checkpoints
**Depends on:** T-003  **Layer:** actions  **Size:** S  **Owner:** backend-senior  **lane: logic**

## Goal
Spelling and checkpoint submissions are limited per user with the shared message.

## Read first
- docs/spec/reference/learning-gaps.md §5
- server/api/routers/video.ts §submitAnswer

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/spell-right/[setId]/play/actions.ts | EDIT | `recordSpellRightRunAction` |
| server/api/routers/video.ts | EDIT | `videoRouter.submitAnswer` |
| docs/spec/checks/T-004.ts | CREATE | nothing (script) |

Touch nothing else.

## Spec
1. `recordSpellRightRunAction` returns `Promise<SaveResult>`. Guest or bad shape: store nothing, return `{ ok: true }`.
2. After cleaning the answers, if `allowAnswer("spell", session.userId)` is false return `{ ok: false, error: "rate_limited", message: ANSWER_LIMIT_MESSAGE }`. Else record as today and return `{ ok: true }`.
3. Video: inside the mutation, only when `canSee` passed, before `submitSingleAnswer`: if `allowAnswer("video", ctx.session?.userId ?? null)` is false throw `new TRPCError({ code: "TOO_MANY_REQUESTS", message: ANSWER_LIMIT_MESSAGE })`.
4. Do not touch `submitSingleAnswer` (its 30 s throttle stays), `video-player.tsx` or the spelling clients (screen work; `void recordSpellRightRunAction(...)` still compiles).

## Check script
For kinds `spell` and `video` with user id `chk_t004`: exactly `ANSWER_LIMITS[kind].limit` calls are true, the next false. Delete those `rateEvent` rows before and after.

## Done when
```bash
npm run typecheck && npm run lint
# check script: this package is CommonJS, so wrap it in `async function main()`; end with prisma.$disconnect() if used
DATABASE_URL=postgresql://postgres:dev@localhost:5544/lwm DATABASE_URL_UNPOOLED=postgresql://postgres:dev@localhost:5544/lwm npx tsx docs/spec/checks/T-004.ts    # prints "T-004 ok", exits 0
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```
- [ ] Browser (`npx next dev -p 3954` with the DATABASE_URL pair and `AUTH_SECRET=dev`), as a new test learner: one video checkpoint answer still shows right or wrong.

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
