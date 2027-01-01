# T-029 — A reviewed answer leaves at once; the video says when it is offline
**Depends on:** T-026, T-028  **Layer:** frontend  **Size:** S  **Owner:** frontend-senior  **lane: screen**

## Goal
Two faults seen in the browser: after "Saved." the answer stayed in the list, and an answer given without a connection showed no message.

## Read first
- app/admin/(protected)/reviews/review-list.tsx §ReviewList
- components/video/video-player.tsx §submitMutation

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/admin/(protected)/reviews/review-list.tsx | EDIT | `ReviewList`, `ReviewItem` |
| components/video/video-player.tsx | EDIT | `VideoPlayer` |

Touch nothing else.

## Spec
1. `ReviewList`: `const router = useRouter();` from `next/navigation`. In `save`, when the result is `saved`, call `router.refresh()` right after `setStatus("Saved.")`. Cause: the page the action sends back is not shown until something else happens; an explicit refresh is. This replaces "the action refreshes the page data" in T-026 line 10.
2. Add one comment line above the call: `// The action's own refresh can stay unshown until the next event.`
3. `submitMutation`: add `networkMode: "always",` after the spread. Without it the library holds the answer back while the browser is offline and reports nothing. The existing fallback message then shows.

## Exact values
No new words, no class changes.

## Forbidden
- Removing items by hand, or any other change to focus, status or buttons

## Done when
```bash
npm run typecheck && npm run lint
grep -c "router.refresh()" "app/admin/(protected)/reviews/review-list.tsx"   # prints 1
grep -c 'networkMode: "always"' components/video/video-player.tsx   # prints 1
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the paths above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
