# T-013 — Header, tab bar and a page for subjects
**Depends on:** T-012  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
Header and tab bar have the new look and switch at 1240 px, `/subjects` exists, and nothing links to `/#subjects` any more.

## Read first
- components/ui/site-header.tsx and components/ui/mobile-tabbar.tsx
- app/page.tsx §Subjects
- docs/spec/reference/copy-home-quiz.md §Header and tabs

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/ui/site-header.tsx | EDIT | `SiteHeader` |
| components/ui/header-links.tsx | CREATE | `HeaderLinks` |
| components/ui/main-tabs.ts | CREATE | `mainTabs`, `MainTab` |
| components/ui/mobile-tabbar.tsx | EDIT | `MobileTabbar` |
| components/legal/legal-page.tsx | EDIT | same as before |
| components/subjects/subjects-grid.tsx | CREATE | `SubjectsGrid` |
| app/subjects/page.tsx | CREATE | default, `metadata` |
| app/error.tsx | CREATE | default |
| app/page.tsx | EDIT | default |
| app/icon.svg | EDIT | nothing |
| app/learn/page.tsx | EDIT | default |
| app/topics/page.tsx | EDIT | default |
| app/question-maker/page.tsx | EDIT | default |
| app/spell-right/page.tsx | EDIT | default |
| app/welcome/actions.ts | EDIT | same as before |
| app/buddies/page.tsx | EDIT | same as before |
| app/messages/page.tsx | EDIT | same as before |
| app/me/page.tsx | EDIT | same as before |
| app/u/[username]/page.tsx | EDIT | same as before |
| app/subjects/[subjectId]/page.tsx | EDIT | same as before |

Touch nothing else.

## Spec
1. `mainTabs(opts: { requests: number; unread: number; isStaff: boolean })` returns, in this order: Today `/`, Subjects `/subjects`, Buddies `/buddies` (badge: requests), Messages `/messages` (badge: unread), and for staff Studio `/admin`. Each has `href`, `label`, `d` (icon path), `badge` (0 when none), `badgeWord` and `match(path: string): boolean`.
2. `match`: Today only for `/`. Subjects for `/subjects`, `/topics`, `/question-maker` and `/spell-right`, each exactly or followed by `/`. The others for their href, exactly or followed by `/`.
3. `HeaderLinks` is a client component (`usePathname`). Signed in it lists `mainTabs`, signed out only Subjects. The current link has `aria-current="page"`. It is hidden below `wide:`.
4. Header, classes from Exact values. `site-header` must be on the `<header>`. Right side: theme switch, then signed in: the avatar in `ProfileMenu` (label "{full name}, your profile", avatar 36) and "Sign out" (only from `wide:`), signed out: "Sign in" and "Join" as today. The data calls stay as they are.
5. `MobileTabbar` renders `mainTabs`, hidden from `wide:` up. Its props become `unread`, `requests`, `isStaff`. The profile tab goes: the face in the header is always there.
6. A badge shows the number (over 9: "9+") and, in an `sr-only` span, `badgeWord` from the copy file. No badge at 0.
7. `FooterLinks`: `<footer className="site-footer border-t border-line">`. The space for the tab bar comes from `body` already.
8. `SubjectsGrid({ subjects, headingLevel })` holds the list and the empty state that `app/page.tsx` has today, moved without changing words. `subjects` is the return type of `getVisibleSubjects`; `headingLevel` is `"h2" | "h3"` for the subject names. `app/page.tsx` uses it with `"h3"` and keeps its `#subjects` section.
9. `/subjects`: `main` as in Exact values, `h1`, lead, then `SubjectsGrid` with `"h2"`. No session needed. Title "Subjects".
10. Every `/#subjects` in the files above becomes `/subjects`.
11. `app/error.tsx` is a client component with props `{ error: Error & { digest?: string }; reset: () => void }`; it shows the error words, a button that calls `reset`, and a link to `/`. It never shows `error.message`.
12. `icon.svg`: viewBox `0 0 64 64`, a 64 px square with `rx="14"` in `#0a141b`, and the two paths of `LogoMark` in `#ffb685` and `#92e0b8` inside `<g transform="translate(5 5) scale(2)">`.

## Exact values
Class strings here are decided by the design owner, values in square brackets included. Copy them as written; they are not a reason to block.

```tsx
// header
<header className="site-header sticky top-0 z-40 border-b border-line bg-canvas">
  <div className="flex h-16 items-center justify-between gap-4 px-[clamp(1.25rem,5vw,4.5rem)]">
// header link; the line is the ::after
"relative inline-flex h-16 items-center gap-2 px-3 font-medium text-fg after:absolute after:inset-x-3 after:bottom-3 after:h-0.5 after:bg-accent-text after:opacity-0 after:transition-opacity hover:after:opacity-50 aria-[current=page]:font-semibold aria-[current=page]:after:opacity-100"
// header badge
"font-semibold tabular-nums text-buddy"
// tab bar
"site-tabs fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas pb-[env(safe-area-inset-bottom)] wide:hidden"
// one tab
"relative flex min-h-16 w-full flex-col items-center justify-center gap-1 text-sm leading-none text-muted aria-[current=page]:text-fg focus-visible:-outline-offset-4 after:absolute after:inset-x-1/4 after:top-0 after:h-0.5 after:bg-accent-text after:opacity-0 aria-[current=page]:after:opacity-100"
// tab badge
"absolute left-[calc(50%+15px)] top-2 text-sm font-semibold leading-none tabular-nums text-buddy"
// /subjects and error
<main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 pb-24 pt-12 wide:pt-16">
<h1 className="font-display text-4xl leading-[1.05] text-fg wide:text-5xl">
<p className="max-w-xl text-lg text-muted">
```
Icons: 24 px, `fill="none" stroke="currentColor" strokeWidth="1.8"` round caps and joins, `aria-hidden`.
| Label | d |
|---|---|
| Today | `M3 18h18M6 18a6 6 0 0 1 12 0M12 5v3M4.5 9l2 2M19.5 9l-2 2` |
| Subjects | `M4 5.5c3-1 5.5-.5 8 1.5 2.5-2 5-2.5 8-1.5V18c-3-1-5.5-.5-8 1.5C9.5 17.5 7 17 4 18zM12 7v12` |
| Buddies | `M8.5 4.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4M2.5 19c.4-4 2.5-6 6-6s5.6 2 6 6M15.5 5.2a3.2 3.2 0 0 1 0 5.7M17.5 13.6c2.4.7 3.7 2.5 4 5.4` |
| Messages | `M4 5h16v11.5H10.5L6 20v-3.5H4z` |
| Studio | `M4 5h16v4H4zM4 13h7v6H4zM15 13h5v6h-5z` |

## Renders
| Route | Who | Pattern | Expect |
|---|---|---|---|
| /subjects | out | `<h1[\s>]` | 1 |
| /subjects | sofia | `aria-current="page"` | 2 |
| / | sofia | `href="/#subjects"` | 0 |
| /buddies | sofia | `site-tabs` | 1 |
| /buddies | sofia | `>Studio<` | 0 |
| /buddies | expert | `>Studio<` | 2 |

## Done when
```bash
npm run typecheck && npm run lint
grep -rn "/#subjects" app components    # prints nothing
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```
- [ ] `npx next start -p 3953` with DATABASE_URL and DATABASE_URL_UNPOOLED on localhost:5544 and `AUTH_SECRET=dev`; then `node docs/spec/checks/renders.mjs T-013 3953` with the same variables prints "T-013 renders ok". Stop the server by its pid.

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
