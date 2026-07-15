/**
 * Auth.gs — Google Sign-In + session handling for The Hidden Table.
 *
 * INTEGRATION (one line, does not touch your existing doPost):
 * At the very top of your existing `doPost(e)` function, before any of your
 * current logic, add:
 *
 *   function doPost(e) {
 *     var params = JSON.parse(e.postData.contents);
 *     var extended = tryHandleExtendedAction(params, e);
 *     if (extended) return extended;
 *     // ...your existing code continues unchanged below...
 *   }
 *
 * `tryHandleExtendedAction` returns `null` for any action it doesn't recognize
 * (i.e. every one of your existing actions: generateReading, getCards,
 * getSpreads, getDailyCard, saveReading), so your current dispatcher keeps
 * working exactly as before. It only intercepts the new auth/user-data actions
 * added by this file and by UserData.gs.
 *
 * SHEET SETUP — create these two tabs in your existing spreadsheet (same file
 * your Code.gs already writes to):
 *
 *   Users            | user_id | email | display_name | photo_url | provider | created_at
 *   Sessions         | session_token | user_id | created_at | expires_at
 *
 * SECURITY NOTES:
 * - Every authenticated action requires a `session_token`. The server looks up
 *   the session row to resolve `user_id` — it NEVER trusts a client-supplied
 *   user_id for anything.
 * - Session tokens are opaque random strings (not JWTs), stored server-side,
 *   and expire after SESSION_TTL_DAYS.
 * - Google ID tokens are verified via Google's tokeninfo endpoint before any
 *   session is created.
 */

var SESSION_TTL_DAYS = 30;

function tryHandleExtendedAction(params, e) {
  var action = params.action;
  switch (action) {
    case 'loginWithGoogle': return htRespond_(htLoginWithGoogle_(params));
    case 'logout': return htRespond_(htLogout_(params));
    case 'getCurrentUser': return htRespond_(htGetCurrentUser_(params));
    case 'syncGuestData': return htRespond_(htSyncGuestData_(params));
    default:
      // Not one of ours — let the caller's existing doPost handle it.
      if (typeof tryHandleExtendedUserDataAction === 'function') {
        return tryHandleExtendedUserDataAction(params, e);
      }
      return null;
  }
}

function htRespond_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function htFail_(message) {
  return { success: false, message: message };
}

function htSheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function htLoginWithGoogle_(params) {
  var idToken = params.id_token;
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
  // IMPORTANT: replace with your actual OAuth Client ID once you have one.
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
    usersSheet.appendRow([googleUserId, email, displayName, photoUrl, 'google', now]);
  } else {
    usersSheet.getRange(userRowIndex + 1, 2, 1, 4).setValues([[email, displayName, photoUrl, 'google']]);
  }

  var sessionToken = Utilities.getUuid() + Utilities.getUuid();
  var expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
  htSheet_('Sessions').appendRow([sessionToken, googleUserId, now, expiresAt]);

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

function htLogout_(params) {
  var session = htFindSession_(params.session_token);
  if (session) htSheet_('Sessions').deleteRow(session.rowIndex);
  return { success: true };
}

function htGetCurrentUser_(params) {
  var session = htFindSession_(params.session_token);
  if (!session) return htFail_('Sesi tidak valid atau telah berakhir.');
  var user = htFindUser_(session.userId);
  if (!user) return htFail_('Pengguna tidak ditemukan.');
  return { success: true, user: user };
}

function htSyncGuestData_(params) {
  var session = htFindSession_(params.session_token);
  if (!session) return htFail_('Sesi tidak valid atau telah berakhir.');
  var readings = params.readings || [];
  var syncedCount = 0;
  for (var i = 0; i < readings.length; i++) {
    htSaveReadingForUser_(session.userId, readings[i]);
    syncedCount++;
  }
  return { success: true, synced_count: syncedCount };
}
