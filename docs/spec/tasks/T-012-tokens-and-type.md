# T-012 — New colours and typeface for the whole app
**Depends on:** T-011  **Layer:** frontend  **Size:** M  **Owner:** frontend-senior  **lane: screen**

## Goal
Every page uses the night-walk colours and the Commissioner typeface in both themes. No layout changes in this card.

## Read first
- docs/spec/reference/design-system.md §Tokens
- app/globals.css (whole file)
- app/layout.tsx

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/globals.css | EDIT | nothing |
| app/layout.tsx | EDIT | default, `metadata` |
| app/admin/(protected)/question-maker/sessions/page.tsx | EDIT | same as before |
| app/question-maker/[topicId]/play/game-client.tsx | EDIT | same as before |
| components/admin/qm-question-form.tsx | EDIT | same as before |
| components/progress/goal-ring.tsx | EDIT | same as before |
| components/brand/logo.tsx | EDIT | `LogoMark`, `Wordmark` |

Touch nothing else.

## Spec
1. `globals.css`: replace everything from `@theme inline {` up to the comment `/* Legacy aliases still referenced` with the css block of design-system.md §Tokens, word for word. Keep the `@import` lines above it. Keep the legacy `:root` block below it unchanged.
2. In the rest of the file, from `* { box-sizing` to the end, replace every `var(--color-` with `var(--lwm-`. Reason: `--color-*` keeps the page's theme inside `.night`.
3. Delete the first `@media (min-width: 40rem)` block that sets `padding-bottom: 0` on `body` (it stands before the `body` rule, so a copy there loses). Right after the `body` rule add the block from Exact values A.
4. Delete the `body::before` rule with the dotted texture and its comment ("Neutral texture").
5. Apply table B, one edit for each row.
6. At the very end of the file, outside any `@layer`, add block C.
7. `layout.tsx`: replace the three font constants with block D. The `<html>` class becomes `` `${commissioner.variable} ${geistMono.variable}` ``. Import only `Commissioner` and `Geist_Mono` from `next/font/google`. Change nothing else.
8. Solid accent areas need dark text. In the sessions page (1 place), `game-client.tsx` (1 place) and `qm-question-form.tsx` (4 places) change `bg-accent text-fg` to `bg-accent text-on-accent`. Leave classes like `bg-accent/15 text-fg` alone.
9. `goal-ring.tsx`: a met goal uses `var(--color-success)` instead of `var(--color-series-then)`.
10. `logo.tsx`: block E. `LogoMark` keeps its `size` prop (default 27); both stay server components.

## Exact values
Class strings here are decided by the design owner, values in square brackets included. Copy them as written; they are not a reason to block.

A, after the `body` rule:
```css
@media (min-width: 77.5rem) {
  body {
    padding-bottom: 0;
  }
}
```
B:
| Rule | Was | Becomes |
|---|---|---|
| `body` | the `font-feature-settings` line | `font-size: 1.0625rem; line-height: 1.5; font-variation-settings: "FLAR" 100;` |
| `::selection` | violet background, fg text | `background: var(--lwm-accent); color: var(--lwm-on-accent);` |
| `:focus-visible` | 2px accent-text, offset 2px | `outline: 3px solid var(--lwm-fg); outline-offset: 3px;` radius stays |
| `.card` | gradient background, `--lwm-line` border | `background: var(--lwm-surface); border: 1px solid transparent;` shadow stays |
| `.card-interactive:hover` | its `box-shadow` line | `background: var(--lwm-surface-2);` |
| `.eyebrow` | 0.7rem, 600, 0.18em, uppercase, accent-text | `font-size: 0.9375rem; font-weight: 500; color: var(--lwm-muted);` no letter-spacing, no uppercase |
| `.btn` | pill, `0.7rem 1.4rem`, 0.875rem | `border-radius: var(--radius-btn); padding: 0.7rem 1.25rem; font-size: 1rem;` |
| `.btn:disabled` | `opacity: 0.45` | `background: var(--lwm-off-bg); color: var(--lwm-off-fg); box-shadow: none;` cursor stays |
| `.chip` | pill, line border, `0.2rem 0.65rem`, 0.75rem | `border-radius: 0.375rem; border: 1px solid transparent; padding: 0.15rem 0.55rem; font-size: 0.8125rem;` |
| `.toggle-chip` | pill, 0.75rem | `border-radius: 0.5rem; font-size: 0.875rem;` |
| `.field` | 0.875rem | `font-size: 1rem;` |

C:
```css
/* Outside any layer, so these win over utilities. */
.font-display { font-weight: 500; letter-spacing: -0.025em; text-wrap: balance; }
.font-display .italic, .font-display.italic { font-style: normal; }
/* The learner home draws its night behind the header (dark theme only). */
[data-theme="dark"] body:has([data-hero]) .site-header { position: absolute; inset: 0 0 auto; background: transparent; border-color: transparent; }
/* A screen with its own bars: the quiz. */
body:has([data-own-bar]) { padding-bottom: 0; }
body:has([data-own-bar]) :is(.site-header, .site-tabs, .site-footer) { display: none; }
```
D:
```tsx
const commissioner = Commissioner({ variable: "--font-commissioner", subsets: ["latin"], axes: ["FLAR"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], preload: false });
```
E, the mark (`viewBox="0 0 27 27"`, `aria-hidden="true"`) and the word:
```tsx
<path d="M13 2A11.5 11.5 0 0 0 13 25A15 15 0 0 1 13 2z" fill="var(--lwm-series-now)" />
<path d="M16 5.5A9 9 0 0 1 16 21.5A12 12 0 0 0 16 5.5z" fill="var(--lwm-buddy)" />

<span className="flex items-center gap-2">
  <LogoMark />
  <span className="text-lg font-semibold tracking-[-0.01em] text-fg wide:text-xl">Learn with me</span>
</span>
```

## Renders
| Route | Who | Pattern | Expect |
|---|---|---|---|
| / | out | `viewBox="0 0 27 27"` | >=1 |
| / | out | `Learn with me` | >=1 |
| / | out:light | `<html[^>]*data-theme="light"` | 1 |

## Forbidden
- Renaming or removing any existing token, utility or class name
- A raw colour anywhere outside the token block

## Done when
```bash
npm run typecheck && npm run lint
grep -c "var(--color-" app/globals.css          # prints 9: the legacy :root block only
grep -c "Instrument\|--font-geist)" app/layout.tsx app/globals.css   # 0 in both files
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```
- [ ] Start `npx next start -p 3953` with DATABASE_URL and DATABASE_URL_UNPOOLED on localhost:5544 and `AUTH_SECRET=dev`; `AUTH_SECRET=dev node docs/spec/checks/renders.mjs T-012 3953` (same DATABASE_URL) prints "T-012 renders ok". Stop the server by its pid.

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
