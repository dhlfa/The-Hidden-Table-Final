# Setup: Login & Cloud Sync for The Hidden Table

This adds Google Sign-In, cloud journal sync, favorites, and collections on top
of your **existing** Apps Script + Sheets backend. Your current `Code.gs`
(generateReading, getCards, getSpreads, getDailyCard, saveReading) is untouched.

## 1. Add the two new files

In the Apps Script editor, add two new files named exactly `Auth.gs` and
`UserData.gs`, and paste in the contents from
`artifacts/hidden-table/apps-script/` in this repo.

## 2. Wire one line into your existing `doPost`

Your current dispatcher is:

```js
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    const action = body.action;

    if (action === "generateReading") {
      return jsonResponse(generateReading(body));
    }
    // ...
```

Add a single check right after `const action = body.action;`:

```js
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    const action = body.action;

    const extended = tryHandleExtendedAction(body, e);
    if (extended) return extended;

    if (action === "generateReading") {
      return jsonResponse(generateReading(body));
    }
    // ...unchanged from here
```

`tryHandleExtendedAction` returns `null` for `generateReading`/`saveReading`
(and anything else it doesn't recognize), so your existing actions are
completely unaffected.

## 3. Sheets

Already covered — `setupUserDatabase()` (which you've already run) creates
every sheet/column `Auth.gs`/`UserData.gs` expect: `Users`, `Sessions`,
`UserReadings`, `UserSettings`, `UserDaily`, `FavoriteCards`, `Collections`,
`CollectionReadings`. No changes needed there.

## 4. Script Property for token verification (recommended)

Project Settings → Script Properties → add `GOOGLE_CLIENT_ID` with your OAuth
Client ID (the same one already set as `VITE_GOOGLE_CLIENT_ID` in this Repl).
This makes `Auth.gs` double-check that sign-in tokens were actually issued for
this app. It works without it too, just slightly less strict.

**Never add a Client Secret anywhere in this project** — the sign-in flow used
here (Google Identity Services, ID-token based) only needs the Client ID. A
Client Secret is for a different (server-side authorization-code) OAuth flow
this app doesn't use.

## 5. Re-deploy

Deploy → Manage deployments → Edit → New version. The `.exec` URL stays the
same, so no frontend config changes are needed.

## 6. Frontend Client ID

Already set as `VITE_GOOGLE_CLIENT_ID` in this Repl's environment — nothing
more to do here once step 2 is deployed.
