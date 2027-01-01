# T-038 — Me: a plain page of settings
**Depends on:** T-030  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
`/me` is one calm list of settings with the heading left and the fields right, without boxes inside boxes.

## Read first
- app/me/page.tsx, app/me/profile-form.tsx and app/me/password-form.tsx
- docs/spec/reference/scene/settings.module.css

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/me/settings.module.css | CREATE (copy of docs/spec/reference/scene/settings.module.css) | as the source |
| app/me/page.tsx | EDIT | default, `metadata` |
| app/me/profile-form.tsx | EDIT | `ProfileForm` |
| app/me/password-form.tsx | EDIT | `PasswordForm` |

Touch nothing else.

## Spec
1. Must survive: every query, the redirect, `?welcome` with its block, the links `/u/{username}`, `/buddies`, `/messages`, `/messages/{id}`, `/subjects`, `/subjects/{id}`; the ids `profile`, `settings` and `goal` (other pages link to them); `unblockAction`; the role chip; at most six buddies; `aria-labelledby` and its ids.
2. `ProfileForm`, must survive: `saveProfileAction`, `TimezoneInput`, `TagInput`, the field names `lookingForBuddies`, `name`, `discordHandle`, `bio`, `interests`, `weeklyGoal`, `subjectIds`, `profileVisibility`, `email`, all defaults, limits and placeholders, the pending state, `role="status"`. No words change.
3. `PasswordForm`: the same action, names, `minLength` and `autoComplete`. The button reads "Change password" as today and is `disabled={pending}`.
4. The status `<span>` has `data-bad=""` when it shows an error. It is always in the DOM, also when it is empty.
5. Order: welcome block, top, your profile, study buddies, settings, my skills.
6. Top: your face with `mine`, size 72. The three buttons become three links in `<nav aria-label="Your pages">`; the buddies link keeps "{n} new" after the count as `<span className={`${p.count} ml-2`}>`.
7. Buddies: rows with `buddy` faces. Unread count in `p.count`, then " unread" in `sr-only`.
8. "Blocked" becomes an `<h3>`.
9. Skills: `SkillLights` with `level="h4"` and the mapping of today. "Find more", "Practise" and "Pick a subject" lose the typed arrow. The sentence without progress reads "Finish an activity in any subject and your skills will appear here."
10. The recovery email stays in its `<details>`, closed.

## Exact values
`e` settings.module.css, `p` `@/components/ui/page.module.css`, `SkillLights` from `@/components/progress/skill-lights`.
```tsx
// page.tsx
<main className={p.page}>
  {welcome: <div role="status" className={e.hello}><p>…</p><Link href="/subjects" className="btn btn-ghost">Browse subjects</Link></div>}
  <header className={e.top}><Avatar … /><div><h1 className={p.title}>{name}{role: <span className={`chip ${e.role} ${ROLE_BADGE[me.role]}`}>…</span>}</h1><p>@{username}</p></div>
    <nav aria-label="Your pages">{three Links, p.link}</nav></header>
  <section id="profile" className={p.part} …><h2>Your profile</h2><ProfileForm … /></section>
  <section className={p.part} …><div><h2>Study buddies</h2><Link href="/buddies" className={p.link} data-who="him">Find more</Link></div>
    <ul className={p.rows}>{<li className={p.row}><Link className={p.hit}><Avatar … size={44} buddy /><span className={p.text}><span className={p.name}>{name}</span><span className={p.small}>@{username}</span></span><span className={p.count}>{unread}</span></Link></li>}</ul> or <p>…</p></section>
  <section id="settings" className={p.part} …><h2>Settings</h2><div><PasswordForm />
    <div className={e.blocked}><h3>Blocked</h3><ul>{<li><span>@{username}</span><form><button className={p.quiet}>Unblock</button></form></li>}</ul></div></div></section>
  <section className={p.part} …><div><h2>My skills</h2><p className={p.note}>…</p></div>
    <div>{<div className={e.subject}><header><h3>{subjectName}</h3><Link className={p.link}>Practise</Link></header><SkillLights … /></div>}</div> or <div><p>…</p><Link className={p.link}>Pick a subject</Link></div></section>
</main>
// ProfileForm: <form className={e.form}>
<label className={e.seen}><input type="checkbox" … /><b>Show me to study buddies</b><span className={e.help}>…</span></label>
<div className={e.pair}>{two <label className={e.label}><span>{text}</span><input className="field" /></label>}</div>
<label className={e.label}><span>About you</span><textarea className="field" /></label><TagInput … />
{three <fieldset><legend className={e.legend}>…</legend><div>{toggle-chip labels as today}</div><span className={e.help}>…</span></fieldset>; the first has id="goal"}
<details className={e.more}><summary>Recovery email <span>(optional)</span></summary><label className={e.label}><span className={e.help}>…</span><input className="field" /></label></details>
<div className={e.save}><button className="btn btn-primary">…</button><span role="status" data-bad>…</span></div>
// PasswordForm: <form className={e.form}>
<div className={e.pair}>{two labels}</div><div className={e.save}><button className="btn btn-ghost">Change password</button><span role="status" data-bad>…</span></div>
```

## Renders
| Route | Who | Pattern | Expect |
|---|---|---|---|
| /me | sofia | `<h1[\s>]` | 1 |
| /me | sofia | `id="goal"` | 1 |
| /me | sofia | `id="settings"` | 1 |
| /me | sofia | `name="profileVisibility"` | 3 |

The main session checks these on a running server. You do not start one.

## Forbidden
- The words the done-when greps for, also in comments
- A class that is not in the copied css or in `app/globals.css`, a bracket Tailwind value, a change to the copied css
- A new or changed word that is not in this card; any change to what is read, posted or checked

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/settings.module.css app/me/settings.module.css   # prints nothing
grep -rnE "card|eyebrow|SkillRadar|font-mono|text-xs" app/me   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
