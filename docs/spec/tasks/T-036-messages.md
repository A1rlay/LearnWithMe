# T-036 — Messages: the list and one conversation
**Depends on:** T-030  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
The conversations stand in the same column as the results page, and in a conversation your words are apricot on the right and your buddy's green on the left.

## Read first
- app/messages/[connectionId]/page.tsx and live.tsx
- docs/spec/reference/scene/messages.module.css

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/messages/messages.module.css | CREATE (copy of docs/spec/reference/scene/messages.module.css) | as the source |
| app/messages/page.tsx | EDIT | default, `metadata` |
| app/messages/[connectionId]/page.tsx | EDIT | default, `metadata` |
| app/messages/[connectionId]/live.tsx | EDIT | `AutoRefresh`, `ScrollAnchor`, `Composer` |
| components/people/report-form.tsx | EDIT | `ReportForm` |

Touch nothing else.

## Spec
1. List, must survive: the queries, the sort, the link to `/buddies` when requests wait, both empty texts with their two buttons, `dateTime`, "You: " before your own message, the unread count.
2. List: the heading is "Messages" (it was "Conversations" under a small "Messages"). A last message that is unread has `data-new=""`. After the count, for screen readers: " unread" in `sr-only`. "Review" without the arrow. "Say hi 👋" becomes "Say hello".
3. Conversation, must survive: `getThread`, `notFound`, `Notice`, `BackLink`, End buddy (only when accepted), Block, Report with `back`, the three sentences for a conversation that is not open, `aria-live="polite"`, `aria-label="Conversation"`, "Seen", the time, `AutoRefresh`, the link "Go to Buddies".
4. Every message from your buddy shows "Report message" all the time. Today it is hidden until hover, and a phone has no hover.
5. The scrolling list gets `tabIndex={0}`, so the keyboard can scroll it.
6. `ScrollAnchor` scrolled the whole page. Instead of `scrollIntoView` it sets `parent.scrollTop = parent.scrollHeight` on `ref.current?.parentElement`, in the same effect, with the same `count`.
7. `Composer`: same action, same keys, `maxLength`, `id` and label, the pending state that keeps the button's width, `role="alert"`. Only classes change; `animate-shake` goes. The help line reads "Enter to send. Shift+Enter for a new line."
8. `ReportForm`: only the `<summary>` changes, from `text-xs` to `text-sm`, and it gets `flex min-h-11 items-center`. Its form, fields and action stay.
9. Faces: `buddy` in both places; on a conversation that is not accepted, neither.

## Exact values
`m` messages.module.css, `p` `@/components/ui/page.module.css`.
```tsx
// list
<main className={p.column}><h1 className={p.title}>Messages</h1><div className="mt-8">
  {incoming: <div className={m.asked}><p>{the sentence}</p><Link href="/buddies" className={p.link} data-who="him">Review</Link></div>}
  {empty: <div className={p.empty}><p>No conversations yet</p><p>…</p><Link … className="btn btn-primary">…</Link></div>}
  <ul className={p.rows}>{<li className={p.row}><Link href className={p.hit}><Avatar … size={48} buddy />
    <span className={p.text}><span className={p.name}>{name}</span><span className={m.last} data-new>{last}</span></span>
    <time className={m.when}>…</time><span className={p.count}>{unread}</span></Link></li>}</ul></div></main>
// conversation
<main className={p.column}>
  <BackLink href="/messages">Messages</BackLink><div className="mt-3 empty:hidden"><Notice text={notice} /></div>
  <header className={m.head}><Avatar … size={56} buddy={accepted} />
    <div className={m.who}><h1>{name}</h1><p>@{username}{", learning " + subjects}</p><p>Discord: <span className="select-all font-mono text-fg">{handle}</span></p></div>
    <div className={m.acts}>{End buddy: p.quiet}{Block: p.quiet}<ReportForm … /></div></header>
  {not accepted: <p className={m.closed}>…</p>}
  <section … tabIndex={0} className={m.talk}>
    {no messages: <p className={m.hello}>…</p>}
    {<div className={`${m.msg} animate-enter`} data-mine={mine ? "" : undefined}><p>{body}</p><div><time>…</time><span>Seen</span> or <ReportForm … label="Report message" /></div></div>}
    <ScrollAnchor count={messages.length} /></section>
  <Composer … /><AutoRefresh /> or <Link href="/buddies" className="btn btn-ghost">Go to Buddies</Link>
</main>
// Composer
<form className={m.write}>{error: <p role="alert" className={m.error}>}<div>{label, textarea className="field", button className="btn btn-primary"}</div><p className={m.help}>…</p></form>
```

## Renders
| Route | Who | Pattern | Expect |
|---|---|---|---|
| /messages | sofia | `<h1[\s>]` | 1 |
| /messages | sofia | `href="/messages/` | >=1 |

The main session checks these on a running server. You do not start one.

## Forbidden
- The words the done-when greps for, also in comments
- A class that is not in the copied css or in `app/globals.css`, a bracket Tailwind value, a change to the copied css
- A new or changed word that is not in this card; any change to what is read, posted or checked

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/messages.module.css app/messages/messages.module.css   # prints nothing
grep -rnE "card|eyebrow|scrollIntoView|opacity-0|text-xs" app/messages   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
