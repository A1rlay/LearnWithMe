# T-039 — A reviewed answer leaves the list by itself, every time
**Depends on:** T-029  **Layer:** frontend  **Size:** S  **Owner:** frontend-senior  **lane: screen**

## Goal
T-029 was not enough: the refreshed page sometimes stays unshown, so the saved answer stayed in the list. The list now hides it itself. Tried 20 times in a browser, it left 20 times.

## Read first
- app/admin/(protected)/reviews/review-list.tsx §ReviewList

## Files
| Path | Action | Must export |
|------|--------|-------------|
| app/admin/(protected)/reviews/review-list.tsx | EDIT | `ReviewList`, `ReviewItem` |

Touch nothing else.

## Spec
1. In `ReviewList`, replace `const { items, total } = p;` and the whole `useEffect` with the code in Exact values, in the places the order of hooks asks for (state and refs first, then the effect).
2. In `save`, the `saved` branch is `setStatus("Saved.");` and then `setGone((ids) => [...ids, answerId]);`. The `router.refresh()` and its comment there go: the effect refreshes.
3. This replaces "Do not remove it by hand" in T-026 line 10 and the Forbidden line of T-029.

## Exact values
```tsx
// Saved here. The refreshed page can arrive late, so the list hides these itself.
const [gone, setGone] = useState<readonly string[]>([]);
const items = p.items.filter((item) => !gone.includes(item.answerId));
const total = p.total - (p.items.length - items.length);

useEffect(() => {
  if (gone.length === 0) return;
  router.refresh();
  const pending = focusAfterSave.current;
  if (!pending) return;
  focusAfterSave.current = null;
  const next = pending.nextId === null ? null : document.getElementById(`review-${pending.nextId}`);
  (next ?? statusRef.current)?.focus();
}, [gone, router]);
```

## Done when
```bash
npm run typecheck && npm run lint
grep -c "router.refresh()" "app/admin/(protected)/reviews/review-list.tsx"   # prints 1
grep -c "setGone(" "app/admin/(protected)/reviews/review-list.tsx"   # prints 1
npm run build
git status --porcelain -uall -- . ':!docs/spec'   # only the path above
```

## If blocked
Stop. Append the question to docs/spec/BLOCKED.md with this card's ID and spec line. Do not guess or ship a simpler version.
