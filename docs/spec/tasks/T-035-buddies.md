# T-035 — Buddies: your week beside theirs
**Depends on:** T-030  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
`/buddies` shows requests first, then one list of weeks with yours in apricot and your buddies in green, then people to meet as rows.

## Read first
- app/buddies/page.tsx
- components/progress/week-bands.tsx

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/buddies/buddies.module.css | CREATE (copy of docs/spec/reference/scene/buddies.module.css) | as the source |
| app/buddies/page.tsx | EDIT | default, `metadata` |

Touch nothing else.

## Spec
1. Must survive: every query, `together`, all six actions with their bound values, `Notice`, `InviteButton`, `ReportForm` with `back="/buddies"`, `SubmitButton`, `line-clamp-3` on a bio, every link (`/messages/{id}`, `/me#goal`, `/me`, `/subjects`, `/u/{username}`), every condition for showing a section, each `aria-labelledby` and its id.
2. Order: header, notice, "not visible" block, requests, this week together, people you might learn with, waiting.
3. "Your buddies" joins "This week, together": one list, `aria-label="Your buddies"`. First row: you. `session.name` and `session.username` come from `requireSession()`. Then one row for each buddy, the whole row a link to the conversation.
4. A buddy without a week in the map: no `WeekBands`. Read `week.get(id)` once into a constant; no `!`.
5. In the buddy row: first small line "@{username}" and ", Discord {handle}" when there is one; second small line the activity label, and ", {n} new messages" (or "1 new message") in `b.new` when `unread > 0`.
6. The sentence on top of the list is the one of today. Before it, for screen readers, what the ring said: "Together {done} of {goal} activities this week. " in `sr-only`. `GoalRing` is no longer used here.
7. Requests: under the heading "{n} new request" or "{n} new requests"; the round badge goes. A learning request shows `b.wish`; any other shows the bio when there is one.
8. Faces: `buddy` on accepted buddies only, `mine` on you, neither on requests, suggestions and waiting.
9. Interests stay a list with `aria-label="Interests"`; a shared one has `data-shared=""`.
10. What goes: "Study buddies" above the heading, the coloured "together", all cards and chips. The heading reads "Learning is easier together."

## Exact values
`b` buddies.module.css, `p` `@/components/ui/page.module.css`.
```tsx
<main className={p.page}>
  <header><h1 className={p.big}>…</h1><p className={p.lead}>…</p><div className={p.acts}><InviteButton className="btn btn-ghost" /></div></header>
  <div className="mt-6 empty:hidden"><Notice text={notice} /></div>
  {not visible: <div className={`${p.empty} mt-10`}><p>…</p><p>…</p><Link href="/me" className="btn btn-primary">Set up my profile</Link></div>}
  <section className={p.part} aria-labelledby="incoming-h"><div><h2 id="incoming-h">Requests for you</h2><p className={p.note}>{n} new requests</p></div>
    <ul className={p.rows}>{<li className={`${p.row} ${b.ask}`}><PersonHeader user />
      <div className={b.wish}><p>Wants to learn {subject} with you</p><p>{note}</p></div> or <p className={b.bio}>{bio}</p>
      <div className={b.acts}>{Accept: btn btn-primary}{Decline: btn btn-ghost}<div>{Block: p.quiet}<ReportForm … /></div></div></li>}</ul></section>
  <section className={p.part} aria-labelledby="week-h"><h2 id="week-h">This week, together</h2><div>
    <p className={b.say}>…</p>
    <ul className={`${p.rows} ${b.people}`} aria-label="Your buddies">
      <li className={`${p.row} ${b.person}`}><Avatar … size={44} mine /><div><p className={b.name} data-who="me">You</p><Link href="/me#goal" className={p.quiet}>Change my goal</Link></div><WeekBands … who="me" /></li>
      {<li className={p.row}><Link className={`${p.hit} ${b.person}`}><Avatar … size={44} buddy /><span className={p.text}><span className={b.name} data-who="him">{name}</span><span className={p.small} /><span className={p.small} /></span><WeekBands … who="him" /></Link></li>}
    </ul><div className={p.acts}><Link href="/subjects" className="btn btn-primary">Do an activity</Link></div></div></section>
  <section className={p.part} aria-labelledby="suggest-h"><div><h2 id="suggest-h">…</h2><p className={p.note}>…</p></div>
    <ul className={p.rows}>{<li className={`${p.row} ${b.meet}`}><PersonHeader user />
      <div><p className={b.shared}>In common: <b>{joined with ", "}</b></p><p className={`${b.bio} line-clamp-3`}>{bio}</p><ul aria-label="Interests" className={`${p.small} ${p.commas}`}>{<li data-shared>}</ul></div>
      <form>…<SubmitButton className="btn btn-primary">Send buddy request</SubmitButton></form></li>}</ul></section>
  <section className={p.part} aria-labelledby="out-h"><h2 id="out-h">Waiting for an answer</h2>
    <ul className={p.rows}>{<li className={`${p.row} ${p.body}`}><Avatar … size={44} /><span className={p.text}><span className={p.name}>{name}</span><span className={p.small}>@{username}</span><span className={p.small}>Asked to learn {subject}</span></span><form><button className={p.quiet}>Cancel request</button></form></li>}</ul></section>
</main>
// PersonHeader
<div className={b.who}><Avatar … size={44} /><div><Link href>{name}</Link><p className={p.small}>@{username}{", learning " + subjects}</p></div></div>
```
The middle `<div>` of a suggestion is always there, also when it is empty. No suggestions: `p.empty` with the title, the text (its link `p.link`) and `<div><InviteButton /></div>`.

## Renders
| Route | Who | Pattern | Expect |
|---|---|---|---|
| /buddies | sofia | `<h1[\s>]` | 1 |
| /buddies | sofia | `aria-label="Your buddies"` | 1 |
| /buddies | sofia | `data-who="him"` | >=2 |
| /buddies | sofia | `href="/messages/` | >=1 |

The main session checks these on a running server. You do not start one.

## Forbidden
- The words the done-when greps for, also in comments
- A class that is not in the copied css or in `app/globals.css`, a bracket Tailwind value, a change to the copied css
- A new or changed word that is not in this card; any change to what is read, posted or checked
- A `!` after an expression

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/buddies.module.css app/buddies/buddies.module.css   # prints nothing
grep -nE "card|chip|eyebrow|italic|GoalRing|text-xs" app/buddies/page.tsx   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
