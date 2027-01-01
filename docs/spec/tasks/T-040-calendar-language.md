# T-040 — The practice calendar writes the same text on the server and in the browser
**Depends on:** T-037  **Layer:** frontend  **Size:** S  **Owner:** main session (one value)  **lane: quick**

## Goal
In a browser that is not set to US English the calendar drew other month names than the server ("Sept" for "Sep"), which React reports as an error and redraws.

## Files
| Path | Action | Must export |
|------|--------|-------------|
| components/profile/practice-heatmap.tsx | EDIT | `PracticeHeatmap` |

## Spec
1. Dates and the answer count are formatted with `"en-US"` instead of the browser's language. The app is in English.

## Done when
```bash
grep -c '"en-US"' components/profile/practice-heatmap.tsx   # prints 2
npm run typecheck && npm run lint
```
