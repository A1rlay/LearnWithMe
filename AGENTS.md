<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Building from cards

Work described in `docs/spec/tasks/` is built one card at a time.

- The card decides. Touch only the files in its Files table, plus your own row in `docs/spec/PROGRESS.md`. If the card does not tell you something, stop and write it in `docs/spec/BLOCKED.md`.
- Database access lives in `server/data/`. Writes go through server actions or tRPC. Check permission on the server with `lib/auth.ts`.
- TypeScript strict: no `any`, `@ts-ignore`, `as unknown as` or `!` assertions. No new dependencies.
- Colors only through the tokens in `app/globals.css`. No new user-facing words beyond the card.
- Never edit `prisma/migrations/`, never connect to any database except `localhost:5544`, never use `pkill`.
- One commit per card, subject `<ID> <card title>`. Never push.
