# Setup: Login & Cloud Sync for The Hidden Table

This adds Google Sign-In, cloud journal sync, favorites, and collections — all on
top of your **existing** Apps Script + Google Sheets backend. Nothing in your
current `Code.gs` (generateReading, getCards, getSpreads, getDailyCard,
saveReading) is modified.

## 1. Add the two new files to your Apps Script project

In the Apps Script editor (script.google.com), add two new script files named
exactly `Auth.gs` and `UserData.gs`, and paste in the contents of
`artifacts/hidden-table/apps-script/Auth.gs` and `UserData.gs` from this repo.

## 2. Wire one line into your existing `doPost`

At the very top of your current `doPost(e)`, before your existing logic, add:

```js
function doPost(e) {
  var params = JSON.parse(e.postData.contents);
  var extended = tryHandleExtendedAction(params, e);
  if (extended) return extended;
  // ...your existing code continues unchanged from here...
}
```

`tryHandleExtendedAction` returns `null` for every action it doesn't recognize
(all your existing ones), so this is safe to add without touching anything else.

## 3. Create the new sheet tabs

In the same spreadsheet your Code.gs already writes to, add these tabs (the
code will also auto-create empty ones on first use, but pre-creating with
headers is recommended):

| Sheet | Columns |
|---|---|
| `Users` | user_id, email, display_name, photo_url, provider, created_at |
| `Sessions` | session_token, user_id, created_at, expires_at |
| `UserReadings` | reading_id, user_id, data_json, favorite, created_at, updated_at |
| `UserSettings` | user_id, language, sound, reduce_motion, animation_level, theme, updated_at |
| `FavoriteCards` | user_id, card_id, created_at |
| `Collections` | collection_id, user_id, name, description, created_at |
| `CollectionReadings` | collection_id, reading_id |

## 4. Deploy

Re-deploy your Web App (Deploy → Manage deployments → Edit → New version). The
`.exec` URL stays the same, so no frontend config changes are needed.

## 5. Create a Google OAuth Client ID

1. Go to https://console.cloud.google.com/ and create (or select) a project.
2. **APIs & Services → OAuth consent screen** — set up an External consent
   screen with an app name and your email; publish it (or keep in Testing and
   add your own Google account as a test user).
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**,
   Application type: **Web application**.
4. Under **Authorized JavaScript origins**, add your Replit dev domain (and
   later your published production domain).
5. Copy the generated **Client ID** (looks like `xxxx.apps.googleusercontent.com`).

## 6. Add the Client ID to the app

Set it as the `VITE_GOOGLE_CLIENT_ID` environment secret in this Repl (ask the
agent to add it via the environment/secrets flow, or add it yourself from the
Secrets pane). Optionally also set `GOOGLE_CLIENT_ID` as an Apps Script
**Script Property** (Project Settings → Script Properties) with the same value
— `Auth.gs` uses it to double-check the token audience, but works without it too.

Until this is set, the Sign In button shows a "not configured yet" message
instead of crashing — guest mode keeps working normally.
