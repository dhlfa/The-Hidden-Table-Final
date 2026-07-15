/**
 * UserData.gs — cloud journal, favorites, collections, settings, stats.
 * Depends on the session helpers defined in Auth.gs (htFindSession_, htSheet_,
 * htRespond_, htFail_) — paste both files into the same Apps Script project.
 *
 * SHEET SETUP — create these tabs alongside Users/Sessions:
 *
 *   UserReadings        | reading_id | user_id | data_json | favorite | created_at | updated_at
 *   UserSettings        | user_id | language | sound | reduce_motion | animation_level | theme | updated_at
 *   FavoriteCards       | user_id | card_id | created_at
 *   Collections         | collection_id | user_id | name | description | created_at
 *   CollectionReadings  | collection_id | reading_id
 *
 * All functions below resolve `user_id` from the session token — a client can
 * never pass its own user_id and have it trusted.
 */

function tryHandleExtendedUserDataAction(params, e) {
  var action = params.action;
  var session = null;
  var authRequiredActions = [
    'getUserReadings', 'saveUserReading', 'updateUserReading', 'deleteUserReading', 'toggleFavoriteReading',
    'getUserSettings', 'saveUserSettings',
    'getFavoriteCards', 'saveFavoriteCard', 'removeFavoriteCard',
    'getCollections', 'createCollection', 'updateCollection', 'deleteCollection',
    'addReadingToCollection', 'removeReadingFromCollection',
    'getUserStats', 'getReadingCalendar',
  ];
  if (authRequiredActions.indexOf(action) === -1) return null;

  session = htFindSession_(params.session_token);
  if (!session) return htRespond_(htFail_('Sesi tidak valid atau telah berakhir.'));
  var userId = session.userId;

  switch (action) {
    case 'getUserReadings': return htRespond_(htGetUserReadings_(userId));
    case 'saveUserReading': return htRespond_(htSaveReadingForUser_(userId, params.reading));
    case 'updateUserReading': return htRespond_(htUpdateUserReading_(userId, params.reading_id, params.patch));
    case 'deleteUserReading': return htRespond_(htDeleteUserReading_(userId, params.reading_id));
    case 'toggleFavoriteReading': return htRespond_(htToggleFavoriteReading_(userId, params.reading_id, params.favorite));
    case 'getUserSettings': return htRespond_(htGetUserSettings_(userId));
    case 'saveUserSettings': return htRespond_(htSaveUserSettings_(userId, params));
    case 'getFavoriteCards': return htRespond_(htGetFavoriteCards_(userId));
    case 'saveFavoriteCard': return htRespond_(htSaveFavoriteCard_(userId, params.card_id));
    case 'removeFavoriteCard': return htRespond_(htRemoveFavoriteCard_(userId, params.card_id));
    case 'getCollections': return htRespond_(htGetCollections_(userId));
    case 'createCollection': return htRespond_(htCreateCollection_(userId, params.name, params.description));
    case 'updateCollection': return htRespond_(htUpdateCollection_(userId, params.collection_id, params.name, params.description));
    case 'deleteCollection': return htRespond_(htDeleteCollection_(userId, params.collection_id));
    case 'addReadingToCollection': return htRespond_(htAddReadingToCollection_(userId, params.collection_id, params.reading_id));
    case 'removeReadingFromCollection': return htRespond_(htRemoveReadingFromCollection_(userId, params.collection_id, params.reading_id));
    case 'getUserStats': return htRespond_(htGetUserStats_(userId));
    case 'getReadingCalendar': return htRespond_(htGetReadingCalendar_(userId, params.month));
    default: return null;
  }
}

/* ---------------------------------- Readings ---------------------------------- */

function htGetUserReadings_(userId) {
  var rows = htSheet_('UserReadings').getDataRange().getValues();
  var readings = [];
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][1] === userId) {
      try { readings.push(JSON.parse(rows[i][2])); } catch (err) { /* skip corrupt row */ }
    }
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
      sheet.getRange(i + 1, 3, 1, 4).setValues([[JSON.stringify(reading), !!reading.favorite, rows[i][4], now]]);
      return { success: true };
    }
  }
  sheet.appendRow([reading.id, userId, JSON.stringify(reading), !!reading.favorite, now, now]);
  return { success: true };
}

function htUpdateUserReading_(userId, readingId, patch) {
  var sheet = htSheet_('UserReadings');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === readingId && rows[i][1] === userId) {
      var current = {};
      try { current = JSON.parse(rows[i][2]); } catch (err) { /* start fresh */ }
      var merged = Object.assign({}, current, patch || {});
      sheet.getRange(i + 1, 3, 1, 4).setValues([[JSON.stringify(merged), !!merged.favorite, rows[i][4], new Date().toISOString()]]);
      return { success: true };
    }
  }
  return htFail_('Pembacaan tidak ditemukan.');
}

function htDeleteUserReading_(userId, readingId) {
  var sheet = htSheet_('UserReadings');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === readingId && rows[i][1] === userId) {
      sheet.deleteRow(i + 1);
      return { success: true };
    }
  }
  return { success: true }; // idempotent
}

function htToggleFavoriteReading_(userId, readingId, favorite) {
  return htUpdateUserReading_(userId, readingId, { favorite: !!favorite });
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

function htSaveUserSettings_(userId, params) {
  var sheet = htSheet_('UserSettings');
  var rows = sheet.getDataRange().getValues();
  var now = new Date().toISOString();
  var row = [userId, params.language, params.sound, params.reduce_motion, params.animation_level, params.theme || 'dark', now];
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
    if (rows[i][0] === userId && rows[i][1] === cardId) return { success: true }; // already favorited
  }
  sheet.appendRow([userId, cardId, new Date().toISOString()]);
  return { success: true };
}

function htRemoveFavoriteCard_(userId, cardId) {
  var sheet = htSheet_('FavoriteCards');
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === userId && rows[i][1] === cardId) { sheet.deleteRow(i + 1); break; }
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

/* ---------------------------------- Stats / calendar ---------------------------------- */

function htGetUserStats_(userId) {
  var readings = htGetUserReadings_(userId).readings;
  var spreadCounts = {}, cardCounts = {}, categoryCounts = {};
  var dates = [];
  for (var i = 0; i < readings.length; i++) {
    var r = readings[i];
    spreadCounts[r.spreadName] = (spreadCounts[r.spreadName] || 0) + 1;
    categoryCounts[r.category] = (categoryCounts[r.category] || 0) + 1;
    if (r.cards) for (var j = 0; j < r.cards.length; j++) {
      var name = r.cards[j].card.name;
      cardCounts[name] = (cardCounts[name] || 0) + 1;
    }
    dates.push(r.date);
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
    var day = readings[i].date ? readings[i].date.substring(0, 10) : null;
    if (!day || day.substring(0, 7) !== month) continue;
    byDay[day] = (byDay[day] || 0) + 1;
  }
  var days = [];
  for (var key in byDay) days.push({ date: key, reading_count: byDay[key], has_daily_reflection: false });
  return { success: true, days: days };
}
