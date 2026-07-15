---
name: Google Sign-In has no Replit integration
description: Confirms there is no Replit connector/integration that auto-provisions a Google OAuth Client ID for "Sign in with Google" (Google Identity Services).
---

Checked `searchIntegrations` for Google-related connectors: only Gmail, Calendar,
Docs, Sheets, and Drive connectors exist. None of them provision an OAuth Client ID
usable for frontend "Sign in with Google" (Google Identity Services) buttons.

**Why this matters:** don't assume a `ProposeIntegration` flow can hand the user a
ready-made client ID for GIS-based sign-in — it can't yet.

**How to apply:** when a user wants Google Sign-In (GIS) in their own app (not an
integration acting on their behalf), guide them manually: Google Cloud Console →
create/select project → OAuth consent screen → Credentials → OAuth client ID →
Web application → add the Replit dev domain (and later prod domain) as an
authorized JavaScript origin. Store the resulting Client ID as an env var
(e.g. `VITE_GOOGLE_CLIENT_ID`) via the environment-secrets flow, never hardcoded.
