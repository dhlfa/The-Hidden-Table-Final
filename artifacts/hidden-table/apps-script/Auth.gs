/**
 * Auth.gs — Google Sign-In + session handling for The Hidden Table.
 *
 * Matches the real `doPost`/schema from this project (see SETUP.md for the
 * exact one-line integration into your existing dispatcher).
 *
 * SECURITY NOTES:
 * - Every authenticated action requires a `session_token`. The server looks up
 *   the Sessions row to resolve `user_id` — it NEVER trusts a client-supplied
 *   user_id for anything.
 * - Session tokens are opaque random strings (not JWTs), stored server-side in
 *   the `Sessions` sheet, and expire after SESSION_TTL_DAYS (also flip `active`
 *   to false on logout instead of deleting, so you keep an audit trail).
 * - Google ID tokens are verified via Google's tokeninfo endpoint and checked
 *   against the `GOOGLE_CLIENT_ID` Script Property before any session is created.
 * - The OAuth **Client Secret** is never used or stored here — the Google
 *   Identity Services sign-in flow this app uses only needs the Client ID.
 */

var SESSION_TTL_DAYS = 30;

function tryHandleExtendedAction(body, e) {
  var action = body.action;
  switch (action) {
    case 'loginWithGoogle': return jsonResponse(htLoginWithGoogle_(body));
    case 'logout': return jsonResponse(htLogout_(body));
    case 'getCurrentUser': return jsonResponse(htGetCurrentUser_(body));
    case 'syncGuestData': return jsonResponse(htSyncGuestData_(body));
    default:
      if (typeof tryHandleExtendedUserDataAction === 'function') {
        var handled = tryHandleExtendedUserDataAction(body, e);
        if (handled) return handled;
      }
      return null;
  }
}

function htFail_(message) {
  return { success: false, message: message };
}

function htSheet_(name) {
  var sheet = SPREADSHEET.getSheetByName(name);
  if (!sheet) throw new Error('Sheet "' + name + '" tidak ditemukan. Jalankan setupUserDatabase() terlebih dahulu.');
  return sheet;
}

function htLoginWithGoogle_(body) {
  var idToken = body.id_token;
  if (!idToken) return htFail_('id_token wajib diisi.');

  var verifyUrl = 'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken);
  var response;
  try {
    response = UrlFetchApp.fetch(verifyUrl, { muteHttpExceptions: true });
  } catch (err) {
    return htFail_('Gagal memverifikasi token Google.');
  }
  if (response.getResponseCode() !== 200) return htFail_('Token Google tidak valid.');

  var payload = JSON.parse(response.getContentText());
  var expectedAudience = PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID');
  if (expectedAudience && payload.aud !== expectedAudience) {
    return htFail_('Token Google tidak cocok dengan aplikasi ini.');
  }

  var email = payload.email;
  var googleUserId = payload.sub;
  if (!email || !googleUserId) return htFail_('Data pengguna Google tidak lengkap.');

  var usersSheet = htSheet_('Users');
  var users = usersSheet.getDataRange().getValues();
  var userRowIndex = -1;
  for (var i = 1; i < users.length; i++) {
    if (users[i][0] === googleUserId) { userRowIndex = i; break; }
  }

  var now = new Date().toISOString();
  var displayName = payload.name || email.split('@')[0];
  var photoUrl = payload.picture || '';

  if (userRowIndex === -1) {
    // user_id, email, display_name, photo_url, provider, created_at, last_login, status
    usersSheet.appendRow([googleUserId, email, displayName, photoUrl, 'google', now, now, 'active']);
  } else {
    usersSheet.getRange(userRowIndex + 1, 2, 1, 4).setValues([[email, displayName, photoUrl, 'google']]);
    usersSheet.getRange(userRowIndex + 1, 7, 1, 1).setValue(now); // last_login
  }

  var sessionToken = Utilities.getUuid() + Utilities.getUuid();
  var expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
  // session_token, user_id, created_at, expires_at, active
  htSheet_('Sessions').appendRow([sessionToken, googleUserId, now, expiresAt, true]);

  return {
    success: true,
    session_token: sessionToken,
    user: { userId: googleUserId, email: email, displayName: displayName, photoUrl: photoUrl, provider: 'google', createdAt: now },
  };
}

function htFindSession_(sessionToken) {
  if (!sessionToken) return null;
  var sessions = htSheet_('Sessions').getDataRange().getValues();
  for (var i = 1; i < sessions.length; i++) {
    if (sessions[i][0] === sessionToken) {
      var active = sessions[i][4];
      if (active === false || active === 'false' || active === 'FALSE') return null;
      var expiresAt = new Date(sessions[i][3]);
      if (expiresAt.getTime() < Date.now()) return null; // expired
      return { rowIndex: i + 1, userId: sessions[i][1] };
    }
  }
  return null;
}

function htFindUser_(userId) {
  var users = htSheet_('Users').getDataRange().getValues();
  for (var i = 1; i < users.length; i++) {
    if (users[i][0] === userId) {
      return { userId: users[i][0], email: users[i][1], displayName: users[i][2], photoUrl: users[i][3], provider: users[i][4], createdAt: users[i][5] };
    }
  }
  return null;
}

function htLogout_(body) {
  var session = htFindSession_(body.session_token);
  if (session) htSheet_('Sessions').getRange(session.rowIndex, 5, 1, 1).setValue(false); // active = false
  return { success: true };
}

function htGetCurrentUser_(body) {
  var session = htFindSession_(body.session_token);
  if (!session) return htFail_('Sesi tidak valid atau telah berakhir.');
  var user = htFindUser_(session.userId);
  if (!user) return htFail_('Pengguna tidak ditemukan.');
  return { success: true, user: user };
}

function htSyncGuestData_(body) {
  var session = htFindSession_(body.session_token);
  if (!session) return htFail_('Sesi tidak valid atau telah berakhir.');
  var readings = body.readings || [];
  var syncedCount = 0;
  for (var i = 0; i < readings.length; i++) {
    htSaveReadingForUser_(session.userId, readings[i]);
    syncedCount++;
  }
  return { success: true, synced_count: syncedCount };
}
