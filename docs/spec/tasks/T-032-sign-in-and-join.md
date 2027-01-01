# T-032 — Sign in and join
**Depends on:** T-030  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
`/login` and `/signup` open at the start of the way: a strip of night with lamps, a large heading, and a plain form without a box.

## Read first
- components/scene/quiz-way.tsx (the props)
- docs/spec/reference/scene/gate.module.css

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/ui/gate.module.css | CREATE (copy of docs/spec/reference/scene/gate.module.css) | as the source |
| app/login/page.tsx | EDIT | default, `metadata` |
| app/signup/page.tsx | EDIT | default, `metadata` |
| app/signup/signup-form.tsx | EDIT | `SignupForm` |

Touch nothing else.

## Spec
1. Both pages stay server components. `<main>` has no classes; its first child is `QuizWay`, its second the `<div className={g.gate}>`. The empty `<span data-hero="" hidden />` inside `QuizWay` lets the header lie on the picture.
2. Login strip: `total={5} at={2} lit={[0, 1]}`. Signup strip: `total={3} at={0} lit={[]}`, the same three lamps the welcome page shows next.
3. Login, must survive: `loginAction`, `error` from `searchParams` with both messages (`locked` and the other), `role="alert"`, the names `login` and `password`, `required`, `autoComplete`, `autoCapitalize`, `spellCheck`, `SubmitButton`, the link to `/signup`.
4. The error is the first child of the `<form>`, class `g.error`.
5. Signup, must survive: the redirect to `/me` with a session; in the form `useActionState` with `signupAction`, `state.error` with `role="alert"`, `defaultValue={state.username}`, the username pattern, `minLength={8}`, all `autoComplete` values, Show and Hide, `disabled={pending}` and its words, `MIN_AGE`, the links to `/rules` and `/privacy`.
6. The Show/Hide button goes out of the `<label>`: the label text is tied to the input with `htmlFor="password"` and `id="password"`, so the button is no part of the field's name. Username keeps its wrapping label.
7. What goes: the logo mark in the middle, the cards, the coloured word in the headings.
8. Only these words change: under "Welcome back" stands "Your path is where you left it." All other sentences stay.

## Exact values
`g` gate.module.css, `p` `@/components/ui/page.module.css`.
```tsx
// app/login/page.tsx
<main>
  <QuizWay className={p.way} total at lit><span data-hero="" hidden /></QuizWay>
  <div className={g.gate}>
    <div className={g.say}><h1>Welcome back</h1><p>Your path is where you left it.</p></div>
    <form action={loginAction} className={g.form}>
      {error && <p role="alert" className={g.error}>…</p>}
      <label className={g.label}><span>Username or email</span><input … className="field" /></label>
      <label className={g.label}><span>Password</span><input … className="field" /></label>
      <SubmitButton className={`btn btn-primary ${g.send}`}>Sign in</SubmitButton>
    </form>
    <div className={g.foot}><p className={g.other}>New here? <Link href="/signup" className={p.link}>Create an account</Link></p></div>
  </div>
</main>
// app/signup/page.tsx: the same frame
<div className={g.say}><h1>Learn with us</h1><p>Just a username and a password. That&apos;s it.</p></div>
<div className={g.right}><SignupForm /></div>
<div className={g.foot}><p className={g.other}>Already have an account? <Link href="/login" className={p.link}>Sign in</Link></p><p className={g.tip}>{the tip}</p></div>
// SignupForm: <form className={g.form}>
<label className={g.label}><span>Username</span><span className={g.at}><span aria-hidden="true">@</span><input … className="field" /></span><span className={g.help}>{the rule}</span></label>
<div className={g.label}>
  <span><label htmlFor="password">Password</label><button type="button" className={g.show} aria-label={show ? "Hide password" : "Show password"}>{show ? "Hide" : "Show"}</button></span>
  <input id="password" … className="field" aria-describedby="password-help" /><span id="password-help" className={g.help}>At least 8 characters.</span>
</div>
<button … className={`btn btn-primary ${g.send}`}>…</button>
<p className={g.terms}>{the sentence, its links without classes}</p>
```
`g.right` only places the form in the second column, from 900 px.

## Renders
| Route | Who | Pattern | Expect |
|---|---|---|---|
| /login | out | `<h1[\s>]` | 1 |
| /login | out | `data-hero` | 1 |
| /login?error=locked | out | `role="alert"` | 1 |
| /login | out | `name="password"` | 1 |
| /signup | out | `name="username"` | 1 |
| /signup | out | `href="/privacy"` | >=2 |

The main session checks these on a running server. You do not start one.

## Forbidden
- The words the done-when greps for, also in comments
- A class that is not in the copied css or in `app/globals.css`, a bracket Tailwind value, a change to the copied css
- A new or changed word that is not in this card; any change to what is read, posted or checked
- A change to app/login/actions.ts

## Done when
```bash
npm run typecheck && npm run lint
cmp docs/spec/reference/scene/gate.module.css components/ui/gate.module.css   # prints nothing
grep -nE "card|italic|text-xs|LogoMark|100vh" app/login/page.tsx app/signup/page.tsx app/signup/signup-form.tsx   # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
