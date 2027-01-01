# Design system: the night walk (direction D)

Closed list. A value that is not here does not exist. Tokens live in `app/globals.css`; component styles for the home, the scene and the quiz live in CSS modules beside the component and use only `var(--lwm-…)`.

## Direction
A calm night around one rich thing: the week is a moon of two halves, yours and your buddy's, and it lights the path you walk together. Apricot is you, green is your buddy, lamp amber is a right answer or finished work. Not a dashboard, not cards in rows, not violet glow, not serif headlines, no small capital labels above headings. Changed from the old app: ground, accent, type family, card border and radius, button shape, focus ring, selection, right/wrong colours.

## Tokens (copy this block word for word, T-012)
```css
@theme inline {
  --color-canvas: var(--lwm-canvas);
  --color-surface: var(--lwm-surface);
  --color-surface-2: var(--lwm-surface-2);
  --color-surface-3: var(--lwm-surface-3);
  --color-fg: var(--lwm-fg);
  --color-muted: var(--lwm-muted);
  --color-subtle: var(--lwm-subtle);
  --color-line: var(--lwm-line);
  --color-line-strong: var(--lwm-line-strong);
  --color-accent: var(--lwm-accent);
  --color-accent-hover: var(--lwm-accent-hover);
  --color-accent-text: var(--lwm-accent-text);
  --color-on-accent: var(--lwm-on-accent);
  --color-buddy: var(--lwm-buddy);
  --color-success: var(--lwm-success);
  --color-warning: var(--lwm-warning);
  --color-danger: var(--lwm-danger);
  --color-series-now: var(--lwm-series-now);
  --color-series-then: var(--lwm-series-then);
  --font-sans: var(--font-commissioner), "Segoe UI", ui-sans-serif, sans-serif;
  --font-display: var(--font-commissioner), "Segoe UI", ui-sans-serif, sans-serif;
  --font-serif: var(--font-commissioner), "Segoe UI", ui-sans-serif, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;
  --breakpoint-wide: 77.5rem;
  --spacing-edge: clamp(1.25rem, 5vw, 4.5rem);
  --radius-card: 0.875rem;
  --shadow-card: var(--lwm-shadow-card);
  --shadow-glow: var(--lwm-shadow-glow);
}

/* Night, the default. `.night` keeps a part of a light page in the night. */
:root, [data-theme="dark"], .night {
  color-scheme: dark;
  --lwm-canvas: #0a141b;
  --lwm-surface: #14222b;
  --lwm-surface-2: #1c2d37;
  --lwm-surface-3: #273a45;
  --lwm-fg: #f6eddd;
  --lwm-muted: #bfcacb;
  --lwm-subtle: #93a5ad;
  --lwm-line: rgb(206 222 226 / 0.16);
  --lwm-line-strong: rgb(206 222 226 / 0.34);
  --lwm-accent: #ffb685;
  --lwm-accent-hover: #ffc9a3;
  --lwm-accent-press: #f0a06c;
  --lwm-accent-text: #ffb685;
  --lwm-on-accent: #2a1207;
  --lwm-buddy: #92e0b8;
  --lwm-buddy-hover: #b9f0d2;
  --lwm-success: #ffc46b;
  --lwm-warning: #a9cfe6;
  --lwm-danger: #ff9f96;
  --lwm-series-now: #ffb685;
  --lwm-series-then: #8ba3ae;
  --lwm-ring: #8fa3ab;
  --lwm-right-bg: #3a2f20;
  --lwm-miss-bg: #2a2227;
  --lwm-rest-bg: #121f28;
  --lwm-off-bg: #263640;
  --lwm-off-fg: #b6c3c7;
  --lwm-code-bg: rgb(4 9 13 / 0.55);
  --lwm-halo: #060d12;
  --lwm-shadow-card: inset 0 1px 0 rgb(214 232 238 / 0.07), 0 10px 24px -16px rgb(3 8 12 / 0.9);
  --lwm-shadow-glow: inset 0 1px 0 rgb(255 255 255 / 0.28);
  --lwm-shadow-row: inset 0 1px 0 rgb(214 232 238 / 0.13), 0 2px 0 #070e13, 0 8px 18px -10px rgb(3 8 12 / 0.8);
  --lwm-shadow-right: inset 0 0 0 2px #ffc46b, 0 0 34px -6px rgb(255 196 107 / 0.45);
}

[data-theme="light"] {
  color-scheme: light;
  --lwm-canvas: #edf1f1;
  --lwm-surface: #fbfcfb;
  --lwm-surface-2: #e3eaea;
  --lwm-surface-3: #d6dfe0;
  --lwm-fg: #13222b;
  --lwm-muted: #40515a;
  --lwm-subtle: #536269;
  --lwm-line: rgb(19 34 43 / 0.13);
  --lwm-line-strong: rgb(19 34 43 / 0.34);
  --lwm-accent: #ffb685;
  --lwm-accent-hover: #ffa56b;
  --lwm-accent-press: #f59455;
  --lwm-accent-text: #8f3d12;
  --lwm-on-accent: #2a1207;
  --lwm-buddy: #14603a;
  --lwm-buddy-hover: #0d4a2b;
  --lwm-success: #764d00;
  --lwm-warning: #1b5a78;
  --lwm-danger: #a82828;
  --lwm-series-now: #bd5620;
  --lwm-series-then: #667e89;
  --lwm-ring: #647781;
  --lwm-right-bg: #ffecc9;
  --lwm-miss-bg: #fbe3e0;
  --lwm-rest-bg: #e3eaea;
  --lwm-off-bg: #d6dfe0;
  --lwm-off-fg: #40515a;
  --lwm-code-bg: #dde5e6;
  --lwm-halo: #edf1f1;
  --lwm-shadow-card: 0 1px 2px rgb(19 34 43 / 0.07), 0 10px 24px -16px rgb(19 34 43 / 0.3);
  --lwm-shadow-glow: inset 0 0 0 1px rgb(143 61 18 / 0.4);
  --lwm-shadow-row: 0 0 0 1px rgb(19 34 43 / 0.16), 0 2px 0 rgb(19 34 43 / 0.16);
  --lwm-shadow-right: inset 0 0 0 2px #a66c00, 0 0 24px -6px rgb(166 108 0 / 0.35);
}

/* Theme-wide, never changed by `.night`. --lwm-head: the space the header takes over the home picture. */
:root { --lwm-head: 4rem; --radius-btn: 0.875rem 0.875rem 0.875rem 0.25rem; --dur-fast: 140ms; --dur-base: 240ms; --dur-light: 620ms; }
:root[data-theme="light"] { --lwm-head: 1.25rem; }
.night { background-color: var(--lwm-canvas); color: var(--lwm-fg); }
```
**Trap:** `var(--color-…)` is worked out once, on `:root`. Inside `.night` on a light page it gives the light value. Plain CSS always uses `var(--lwm-…)`. Tailwind utilities (`bg-surface`, `text-muted`) are safe.

## Measured contrast (WCAG ratio, text on canvas / surface / surface-2 / surface-3)
| Text | Night | Light |
|---|---|---|
| fg | 16.0 / 14.0 / 12.2 / 10.2 | 14.3 / 15.8 / 13.3 / 12.0 |
| muted | 11.1 / 9.7 / 8.5 / 7.0 | 7.3 / 8.0 / 6.8 / 6.1 |
| subtle | 7.3 / 6.4 / 5.6 / 4.6 | 5.6 / 6.2 / 5.2 / 4.7 |
| accent-text | 10.9 / 9.5 / 8.3 / 6.9 | 6.5 / 7.2 / 6.1 / 5.4 |
| success | 11.8 / 10.3 / 9.0 / 7.5 | 6.5 / 7.2 / 6.1 / 5.5 |
| warning | 11.3 / 9.9 / 8.6 / 7.2 | 6.6 / 7.3 / 6.2 / 5.6 |
| danger | 9.4 / 8.2 / 7.2 / 6.0 | 6.2 / 6.8 / 5.7 / 5.2 |
| buddy | 12.0 / 10.5 / 9.2 / 7.6 | 6.7 / 7.4 / 6.2 / 5.6 |

on-accent on accent 10.3, on hover 11.9 night and 9.1 light. success on right-bg 8.3 / 6.4, danger on miss-bg 7.9 / 5.7, off-fg on off-bg 6.9 / 6.1, ring on surface-2 5.4 / 3.8 (a shape, needs 3). A 25% tint of danger, success or warning under its own text: 4.5 or more. Words over the picture: at least 4.5 in the mock, measured pixel by pixel; keep the halo.

Meaning is never colour alone: right and wrong always carry an icon and a word.

## Type
Commissioner (variable, `FLAR` 100), one family. Geist Mono for code. Weights 400, 500, 600. Body 17px / 1.5. No text under 14px in the home, the quiz and the shell.

| Use | Size / line / tracking / weight | Phone |
|---|---|---|
| Home h1 | 72 (64 from 1240 to 1400) / 1 / -0.035em / 500 | clamp(34px, 10.2vw, 52px) |
| Section h2 | 48 / 1.05 / -0.028em / 500 | 34 |
| Question h1 | 36 / 1.14 / -0.025em / 500 | 27 (29 from 800px tall) |
| Small h2, h3 | 32 / 1.1 / -0.02em / 500 | 32 |
| Lead, button, quote | 20 / 1.35 / 0 / 400, button 600 | 17 support, 19 button |
| Body 17, small 15 and 16, day cell 15 | 1.3 to 1.5 | day cell 14 |

`text-wrap: balance` on headings. Names in headings and on the picture are cut by `shortName` (10 letters), so the home h1 stays at two lines. Type fit: "Three more this week," is 21 letters × 72 × 0.48 = 726px in 500px, two lines; on 390px 21 × 39.8 × 0.48 = 401px in 350px, and the name joins line two: two lines.

## Space, shape, layout
Spacing: 4, 8, 12, 16, 20, 24, 32, 48, 72, 104. Page edge `clamp(1.25rem, 5vw, 4.5rem)`. Radius: button and answer row `--radius-btn` (one sharp corner, bottom left), card 14, day cell and code 10, small 6. One layout switch for shell and home: 1240px (`wide:`); the quiz switches at 700px. The home hero is full bleed, the only container break.

## Components
| Component | Rest | Hover | Press | Focus | Off / selected |
|---|---|---|---|---|---|
| Button `.btn-primary` | accent, on-accent, 600 | accent-hover, arrow moves 4px | accent-press, down 1px | 3px fg ring, offset 3px | off-bg, off-fg, same size |
| Answer row | surface-2, `--lwm-shadow-row`, 62px tall, empty 24px ring | accent at 10% over it, ring accent | down 2px | ring as above | right: right-bg, shadow-right, tick, word. miss: miss-bg, 2px danger, cross, word. rest: rest-bg, muted, no shadow |
| Day cell | no fill, half-moon mark, 84px tall | line 8% fill | same | ring, offset -1px | selected: surface-2 fill, fg |
| Header link | fg | 2px accent line at 50% | same | ring | current: 600 and full line |
| Tab bar item | muted, icon 24, label 14 | fg | same | ring, offset -4px | current: fg and 2px accent line on top |
| Text link | 600, 2px underline accent, offset 6px | accent-hover (buddy: buddy-hover), offset 8px | same | ring | none |

Class lists: `docs/spec/reference/scene/` holds `scene.module.css`, `home.module.css` and `quiz.module.css`, tested in both themes. Cards copy them unchanged; a new class is added there first.

### Learner screens (T-030 to T-038)
- Two frames only: `page` (page edge, heading left and matter right from 1240px, 3fr 9fr) and `column` (760px, for messages). Both in `scene/page.module.css`.
- One picture for each page: the night walk on the home, signed in or out; the strip of night (`QuizWay`, one lamp for each step) on sign in, join, welcome and a subject; none on buddies, messages, profile and settings.
- Lists are rows with a line between them, 20px names, one link for the whole row. No grid of cards. Lists of words are sentences with commas, not pills.
- A week is a row of bands, one for each activity of the goal: apricot yours, green theirs, always with the words "2 of 3". A done activity is a lit dot with a tick and the word "Done".
- Faces: apricot you, green an accepted buddy, grey everyone else.
- Page h1 72 (64 from 700px), messages and settings h1 48, section h2 32, row name 20, small text 15.

## Motion (this section replaces the "CSS only" decision of ADR 0002 for the picture)
CSS motion of ADR 0002 stays for everything else: transform and opacity, 140 ms feedback, 280 ms entrances. Canvas motion is allowed only in `components/scene/` and only under these rules, which the scene files already follow:
1. Nothing moves by itself for longer than 5 seconds (WCAG 2.2.2). After that only an action moves it, for about a second.
2. `prefers-reduced-motion`: the finished picture, still. Light changes cross-fade in 140 ms.
3. No drawing while the tab is hidden or the moon is off screen. Eight slow frames in a row: still.
4. Painting is cut into 8 ms pieces; no scene task over 100 ms on a laptop (measured: 78 ms, the WebGL start). The picture is decoration: every fact is real text in the server HTML.

| Moment | What moves | Time, easing | Reduced |
|---|---|---|---|
| Home opens | sky, then land fades in; bands light one by one; moon turns into place | 620 ms; 4.2 s ease-out | 140 ms fade, moon still |
| Button hover or focus | next lamp and next band light | 620 ms fade | 140 ms |
| Day or step chosen | band comes forward; pale light on the step | 1.2 s settle, 620 ms fade | still, 140 ms |
| Next question | walker goes to the next lamp; question enters (`animate-enter`) | 620 ms cubic out; 280 ms | jump, no slide |
| Answer checked | row colour, feedback text | 140 ms | 140 ms |
| Wrong, right | no shake, no confetti | none | none |
| Theme switch, route change | as today | 260 ms | instant |
