---
name: Apps Script single dispatcher constraint
description: How to add new backend actions to an existing Google Apps Script Web App without breaking it.
---

A Google Apps Script project can only have one global `doPost(e)` (and one `doGet(e)`).
You cannot add a second one in a separate `.gs` file to extend an existing deployed
Web App — it will conflict/override.

**Pattern that works:** write new functionality as a router function (e.g.
`tryHandleExtendedAction(params, e)`) in its own file(s), have it return `null` for
any action it doesn't recognize, and ask the project owner to add ONE line at the
very top of their existing `doPost`:

```js
var extended = tryHandleExtendedAction(params, e);
if (extended) return extended;
```

This lets you ship new server-side features (auth, user data sync, etc.) as
additive files without ever seeing or editing the owner's original dispatcher
source — as long as they're willing to paste in that one integration line.

**Why:** avoids requiring the project owner to share their full backend source,
and avoids accidentally clobbering their existing `doPost`.

**How to apply:** any time a user asks to extend an external Apps Script backend
you don't have direct access to/can't deploy yourself.
