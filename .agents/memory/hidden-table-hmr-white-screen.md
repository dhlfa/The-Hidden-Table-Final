---
name: Hidden Table HMR white-screen false alarm
description: A user-reported "white screen" turned out to be stale Vite HMR state from live hook edits, not a real app bug.
---

While actively editing React hooks (adding new state/effects mid-file) in a
running dev session, the browser console showed "React has detected a change in
the order of Hooks" and "Invalid hook call" errors, which the app's error
boundary caught and rendered as a themed fallback (not a bare white screen, but
visually similar/alarming). This was Vite HMR trying to hot-patch a component
whose hook call order changed across edits — not a logic bug.

**Why:** Vite's Fast Refresh does its best to preserve state across hot updates,
but editing hook order/count inside a hook file (e.g. `useJournal`, `useSettings`)
while components using it are mounted can desync the fiber tree until a full
reload happens.

**How to apply:** if a hook-order or invalid-hook-call error appears in browser
console logs during/right after a batch of edits to shared hooks, don't assume
a code defect — restart the workflow (full reload) first and recheck logs before
digging further. Only investigate as a real bug if the error persists after a
clean restart.
