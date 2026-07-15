/**
 * UserData.gs — cloud journal, favorites, collections, settings, stats, daily
 * card history. Depends on helpers defined in Auth.gs (htFindSession_,
 * htSheet_, htFail_) and on the global `SPREADSHEET`/`jsonResponse` already
 * defined in your existing Code.gs — paste all three files into the same
 * Apps Script project.
 *
 * Column order below matches `setupUserDatabase()` exactly. All functions
 * resolve `user_id` from the session token — a client can never pass its own
 * user_id and have it trusted.
 */

function tryHandleExtendedUserDataAction(body, e) {
  var action = body.action;
  var authRequiredActions = [
    'getUserReadings', 'saveUserReading', 'updateUserReading', 'deleteUserReading', 'toggleFavoriteReading',
    'getUserSettings', 'saveUserSettings',
    'getFavoriteCards', 'saveFavoriteCard', 'removeFavoriteCard',
    'getCollections', 'createCollection', 'updateCollection', 'deleteCollection',
    'addReadingToCollection', 'removeReadingFromCollection',
    'getUserStats', 'getReadingCalendar',
    'saveUserDaily', 'getUserDaily',
  ];
  if (authRequiredActions.indexOf(action) === -1) return null;

  var session = htFindSession_(body.session_token);
  if (!session) return jsonResponse(htFail_('Sesi tidak valid atau telah berakhir.'));
  var userId = session.userId;

  switch (action) {
    case 'getUserReadings': return jsonResponse(htGetUserReadings_(userId));
    case 'saveUserReading': return jsonResponse(htSaveReadingForUser_(userId, body.reading));
    case 'updateUserReading': return jsonResponse(htUpdateUserReading_(userId, body.reading_id, body.patch));
    case 'deleteUserReading': return jsonResponse(htDeleteUserReading_(userId, body.reading_id));
    case 'toggleFavoriteReading': return jsonResponse(htUpdateUserReading_(userId, body.reading_id, { favorite: !!body.favorite }));
    case 'getUserSettings': return jsonResponse(htGetUserSettings_(userId));
    case 'saveUserSettings': return jsonResponse(htSaveUserSettings_(userId, body));
    case 'getFavoriteCards': return jsonResponse(htGetFavoriteCards_(userId));
    case 'saveFavoriteCard': return jsonResponse(htSaveFavoriteCard_(userId, body.card_id));
    case 'removeFavoriteCard': return jsonResponse(htRemoveFavoriteCard_(userId, body.card_id));
    case 'getCollections': return jsonResponse(htGetCollections_(userId));
    case 'createCollection': return jsonResponse(htCreateCollection_(userId, body.name, body.description));
    case 'updateCollection': return jsonResponse(htUpdateCollection_(userId, body.collection_id, body.name, body.description));
    case 'deleteCollection': return jsonResponse(htDeleteCollection_(userId, body.collection_id));
    case 'addReadingToCollection': return jsonResponse(htAddReadingToCollection_(userId, body.collection_id, body.reading_id));
    case 'removeReadingFromCollection': return jsonResponse(htRemoveReadingFromCollection_(userId, body.collection_id, body.reading_id));
    case 'getUserStats': return jsonResponse(htGetUserStats_(userId));
    case 'getReadingCalendar': return jsonResponse(htGetReadingCalendar_(userId, body.month));
    case 'saveUserDaily': return jsonResponse(htSaveUserDaily_(userId, body));
    case 'getUserDaily': return jsonResponse(htGetUserDaily_(userId, body.date));
    default: return null;
  }
}

/* ---------------------------------- Readings ---------------------------------- */
// UserReadings columns: reading_id, user_id, created_at, question, category,
// spread, cards, ai_result, favorite, personal_note, mood_before, mood_after
//
// `cards` stores a JSON blob of everything the flat schema has no column for:
// { cards: SelectedCard[], spreadId, clarifyingCard, clarifyingNote, followUps, isOffline }

function htRowToReading_(row) {
  var extra = {};
  try { extra = JSON.parse(row[6]) || {}; } catch (err) { extra = { cards: [] }; }
  return {
    id: row[0],
    date: row[2],
    question: row[3],
    category: row[4],
    spreadName: row[5],
    spreadId: extra.spreadId || '',
    cards: extra.cards || [],
    aiResult: row[7],
    favorite: row[8] === true || row[8] === 'true' || row[8] === 'TRUE',
    personalNote: row[9] || '',
    moodBefore: row[10] || '',
    moodAfter: row[11] || '',
    clarifyingCard: extra.clarifyingCard,
    clarifyingNote: extra.clarifyingNote,
    followUps: extra.followUps || [],
    isOffline: extra.isOffline,
  };
}

function htReadingToRow_(userId, reading, createdAt) {
  var extra = JSON.stringify({
    cards: reading.cards || [],
    spreadId: reading.spreadId || '',
    clarifyingCard: reading.clarifyingCard,
    clarifyingNote: reading.clarifyingNote,
    followUps: reading.followUps || [],
    isOffline: reading.isOffline,
  });
  return [
    reading.id,
    userId,
    createdAt,
    reading.question || '',
    reading.category || 'General',
    reading.spreadName || '',
    extra,
    reading.aiResult || '',
    !!reading.favorite,
    reading.personalNote || '',
    reading.moodBefore || '',
    reading.moodAfter || '',
  ];
}

function htGetUserReadings_(userId) {
  var rows = htSheet_('UserReadings').getDataRange().getValues();
  var readings = [];
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][1] === userId) readings.push(htRowToReading_(rows[i]));
  }
  return { success: true, readings: readings };
}

function htSaveReadingForUser_(userId, reading) {
  if (!reading || !reading.id) return htFail_('Data pembacaan tidak valid.');
  var sheet = htSheet_('UserReadings');
  var rows = sheet.getDataRange().getValues();
  var now = new Date().toISOString();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === reading.id && rows[i][1] === userId) {
      sheet.getRange(i + 1, 1, 1, 12).setValues([htReadingToRow_(userId, reading, rows[i][2])]);
      return { success: true };
    }
  }
  sheet.appendRow(htReadingToRow_(userId, reading, reading.date || now));
  return { success: true };
}

function htUpdateUserReading_(userId, readingId, patch) {
  var sheet = htSheet_('UserReadings');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === readingId && rows[i][1] === userId) {
      var current = htRowToReading_(rows[i]);
      var merged = Object.assign({}, current, patch || {});
      sheet.getRange(i + 1, 1, 1, 12).setValues([htReadingToRow_(userId, merged, rows[i][2])]);
      return { success: true };
    }
  }
  return htFail_('Pembacaan tidak ditemukan.');
}

function htDeleteUserReading_(userId, readingId) {
  var sheet = htSheet_('UserReadings');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === readingId && rows[i][1] === userId) { sheet.deleteRow(i + 1); break; }
  }
  return { success: true }; // idempotent
}

/* ---------------------------------- Settings ---------------------------------- */

function htGetUserSettings_(userId) {
  var rows = htSheet_('UserSettings').getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === userId) {
      return {
        success: true,
        settings: { language: rows[i][1], soundEnabled: rows[i][2], reduceMotion: rows[i][3], animationIntensity: rows[i][4] },
      };
    }
  }
  return { success: true, settings: null };
}

function htSaveUserSettings_(userId, body) {
  var sheet = htSheet_('UserSettings');
  var rows = sheet.getDataRange().getValues();
  var now = new Date().toISOString();
  var row = [userId, body.language, body.sound, body.reduce_motion, body.animation_level, body.theme || 'dark', now];
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === userId) {
      sheet.getRange(i + 1, 1, 1, row.length).setValues([row]);
      return { success: true };
    }
  }
  sheet.appendRow(row);
  return { success: true };
}

/* -------------------------------- Favorite cards -------------------------------- */

function htGetFavoriteCards_(userId) {
  var rows = htSheet_('FavoriteCards').getDataRange().getValues();
  var favorites = [];
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === userId) favorites.push({ card_id: rows[i][1], created_at: rows[i][2] });
  }
  return { success: true, favorites: favorites };
}

function htSaveFavoriteCard_(userId, cardId) {
  var sheet = htSheet_('FavoriteCards');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === userId && String(rows[i][1]) === String(cardId)) return { success: true };
  }
  sheet.appendRow([userId, cardId, new Date().toISOString()]);
  return { success: true };
}

function htRemoveFavoriteCard_(userId, cardId) {
  var sheet = htSheet_('FavoriteCards');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === userId && String(rows[i][1]) === String(cardId)) { sheet.deleteRow(i + 1); break; }
  }
  return { success: true };
}

/* ---------------------------------- Collections ---------------------------------- */

function htGetCollections_(userId) {
  var collectionRows = htSheet_('Collections').getDataRange().getValues();
  var linkRows = htSheet_('CollectionReadings').getDataRange().getValues();
  var collections = [];
  for (var i = 1; i < collectionRows.length; i++) {
    if (collectionRows[i][1] !== userId) continue;
    var collectionId = collectionRows[i][0];
    var readingIds = [];
    for (var j = 1; j < linkRows.length; j++) {
      if (linkRows[j][0] === collectionId) readingIds.push(linkRows[j][1]);
    }
    collections.push({ id: collectionId, name: collectionRows[i][2], description: collectionRows[i][3], createdAt: collectionRows[i][4], readingIds: readingIds });
  }
  return { success: true, collections: collections };
}

function htCreateCollection_(userId, name, description) {
  if (!name) return htFail_('Nama koleksi wajib diisi.');
  var collectionId = Utilities.getUuid();
  var now = new Date().toISOString();
  htSheet_('Collections').appendRow([collectionId, userId, name, description || '', now]);
  return { success: true, collection: { id: collectionId, name: name, description: description || '', createdAt: now, readingIds: [] } };
}

function htUpdateCollection_(userId, collectionId, name, description) {
  var sheet = htSheet_('Collections');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === collectionId && rows[i][1] === userId) {
      sheet.getRange(i + 1, 3, 1, 2).setValues([[name || rows[i][2], description !== undefined ? description : rows[i][3]]]);
      return { success: true };
    }
  }
  return htFail_('Koleksi tidak ditemukan.');
}

function htDeleteCollection_(userId, collectionId) {
  var sheet = htSheet_('Collections');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === collectionId && rows[i][1] === userId) { sheet.deleteRow(i + 1); break; }
  }
  var linkSheet = htSheet_('CollectionReadings');
  var linkRows = linkSheet.getDataRange().getValues();
  for (var j = linkRows.length - 1; j >= 1; j--) {
    if (linkRows[j][0] === collectionId) linkSheet.deleteRow(j + 1);
  }
  return { success: true };
}

function htAddReadingToCollection_(userId, collectionId, readingId) {
  if (!htUserOwnsCollection_(userId, collectionId)) return htFail_('Koleksi tidak ditemukan.');
  var sheet = htSheet_('CollectionReadings');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === collectionId && rows[i][1] === readingId) return { success: true };
  }
  sheet.appendRow([collectionId, readingId]);
  return { success: true };
}

function htRemoveReadingFromCollection_(userId, collectionId, readingId) {
  if (!htUserOwnsCollection_(userId, collectionId)) return htFail_('Koleksi tidak ditemukan.');
  var sheet = htSheet_('CollectionReadings');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === collectionId && rows[i][1] === readingId) { sheet.deleteRow(i + 1); break; }
  }
  return { success: true };
}

function htUserOwnsCollection_(userId, collectionId) {
  var rows = htSheet_('Collections').getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === collectionId && rows[i][1] === userId) return true;
  }
  return false;
}

/* ------------------------------ Daily card history ------------------------------ */
// UserDaily columns: user_id, date, card_id, orientation, reflection, streak

function htSaveUserDaily_(userId, body) {
  var sheet = htSheet_('UserDaily');
  var rows = sheet.getDataRange().getValues();
  var row = [userId, body.date, body.card_id, body.orientation, body.reflection || '', body.streak || 0];
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === userId && rows[i][1] === body.date) {
      sheet.getRange(i + 1, 1, 1, row.length).setValues([row]);
      return { success: true };
    }
  }
  sheet.appendRow(row);
  return { success: true };
}

function htGetUserDaily_(userId, date) {
  var rows = htSheet_('UserDaily').getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === userId && rows[i][1] === date) {
      return { success: true, daily: { date: rows[i][1], card_id: rows[i][2], orientation: rows[i][3], reflection: rows[i][4], streak: rows[i][5] } };
    }
  }
  return { success: true, daily: null };
}

/* ---------------------------------- Stats / calendar ---------------------------------- */

function htGetUserStats_(userId) {
  var readings = htGetUserReadings_(userId).readings;
  var spreadCounts = {}, cardCounts = {}, categoryCounts = {};
  for (var i = 0; i < readings.length; i++) {
    var r = readings[i];
    spreadCounts[r.spreadName] = (spreadCounts[r.spreadName] || 0) + 1;
    categoryCounts[r.category] = (categoryCounts[r.category] || 0) + 1;
    if (r.cards) for (var j = 0; j < r.cards.length; j++) {
      var name = r.cards[j].card ? r.cards[j].card.name : null;
      if (name) cardCounts[name] = (cardCounts[name] || 0) + 1;
    }
  }
  var top = function (obj) {
    var best = null, bestCount = -1;
    for (var key in obj) if (obj[key] > bestCount) { best = key; bestCount = obj[key]; }
    return best;
  };
  return {
    success: true,
    stats: {
      total_readings: readings.length,
      favorite_spread: top(spreadCounts),
      most_frequent_card: top(cardCounts),
      most_common_category: top(categoryCounts),
    },
  };
}

function htGetReadingCalendar_(userId, month) {
  var readings = htGetUserReadings_(userId).readings;
  var byDay = {};
  for (var i = 0; i < readings.length; i++) {
    var day = readings[i].date ? String(readings[i].date).substring(0, 10) : null;
    if (!day || day.substring(0, 7) !== month) continue;
    byDay[day] = (byDay[day] || 0) + 1;
  }
  var days = [];
  for (var key in byDay) days.push({ date: key, reading_count: byDay[key] });
  return { success: true, days: days };
}
