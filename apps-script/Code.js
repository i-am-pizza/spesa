/**
 * Spesa API: the data link between the Spesa app and the Google Sheet.
 *
 * Deployed as a web app ("Execute as: me", "Anyone"). Every call except
 * login needs a session token. A session is only issued after a Google
 * sign-in has been verified AND that Google account can edit the Spesa
 * Sheet (Editor, or Shared drive Manager, Content manager or Contributor). So access is managed by sharing the Sheet:
 * share it to add someone, remove them from the Sheet to lock them out.
 *
 * No email addresses or secrets live in this code. CLIENT_ID below is the
 * public identifier of the app's Google sign-in (Google shows it to every
 * browser that signs in), not a password or key.
 */

const CLIENT_ID = '575937496571-nokflhouvrcp5jjnr43coivdm2i4l1qj.apps.googleusercontent.com'; // OAuth "Web application" client ID, same value as docs/config.js
const SHEET_ID = '1_RLDL6P89J_es3a0MFTGbOw52HmzPdg1fUwyNYeq8FU';
const LIST_TAB = 'list';
const HISTORY_TAB = 'history';
const LIST_COLS = ['id', 'aisle', 'item', 'qty', 'note', 'status', 'updated_by', 'updated_at'];
const SESSION_DAYS = 400;
const HISTORY_RETURNED = 80;
const EDITORS_CACHE_SECONDS = 300; // un-sharing the Sheet locks someone out within 5 minutes

// Higher rank wins a conflict ("ticked wins").
const STATUS_RANK = { open: 0, missing: 1, done: 2 };
const STATUS_LABEL = { open: 'da comprare', missing: 'non trovato', done: 'spuntato' };

/* ---------- entry points ---------- */

function doGet() {
  return json_({ ok: true, app: 'spesa-api' });
}

function doPost(e) {
  let req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'bad_request' });
  }
  try {
    if (req.action === 'login') return json_(login_(req.idToken));
    const user = checkSession_(req.session);
    if (!user) return json_({ ok: false, error: 'auth' });
    if (req.action === 'sync') return json_(sync_(user, req.ops || []));
    if (req.action === 'logout') {
      PropertiesService.getScriptProperties().deleteProperty(sessionKey_(req.session));
      CacheService.getScriptCache().remove(sessionKey_(req.session));
      return json_({ ok: true });
    }
    return json_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

/* ---------- who may use the app: people who can edit the Sheet ---------- */

// Drive roles that can edit. In a Shared drive these are Manager (organizer),
// Content manager (fileOrganizer) and Contributor (writer); on a normal file,
// owner and Editor (writer). Viewers and commenters are not allowed in.
const EDIT_ROLES = ['owner', 'organizer', 'fileOrganizer', 'writer'];

function sheetEditors_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('sheet_editors');
  if (hit) return JSON.parse(hit);
  const emails = [];
  // The Drive permission list includes access inherited from a Shared drive.
  let pageToken;
  do {
    const res = Drive.Permissions.list(SHEET_ID, {
      supportsAllDrives: true, pageSize: 100, pageToken: pageToken,
      fields: 'nextPageToken,permissions(emailAddress,role,type)'
    });
    (res.permissions || []).forEach(function (p) {
      if (p.type === 'user' && EDIT_ROLES.indexOf(p.role) !== -1) emails.push(p.emailAddress);
    });
    pageToken = res.nextPageToken;
  } while (pageToken);
  // Also people added directly to the file (normal My Drive sharing).
  const ss = SpreadsheetApp.openById(SHEET_ID);
  ss.getEditors().forEach(function (u) { emails.push(u.getEmail()); });
  const list = emails.map(function (e) { return String(e || '').toLowerCase(); })
    .filter(function (e, i, a) { return e && a.indexOf(e) === i; });
  cache.put('sheet_editors', JSON.stringify(list), EDITORS_CACHE_SECONDS);
  return list;
}

function isAllowed_(email) {
  return sheetEditors_().indexOf(String(email || '').toLowerCase()) !== -1;
}

/* ---------- sign-in ---------- */

function login_(idToken) {
  if (!idToken) return { ok: false, error: 'no_token' };
  if (!CLIENT_ID) return { ok: false, error: 'server_not_configured' };

  // Google checks the signature for us; we check audience, issuer, expiry, email.
  const res = UrlFetchApp.fetch(
    'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken),
    { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return { ok: false, error: 'bad_token' };
  const t = JSON.parse(res.getContentText());
  const issOk = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
  const email = String(t.email || '').toLowerCase();
  if (t.aud !== CLIENT_ID || !issOk || String(t.email_verified) !== 'true' ||
      Number(t.exp) * 1000 < Date.now()) {
    return { ok: false, error: 'bad_token' };
  }
  if (!isAllowed_(email)) return { ok: false, error: 'not_allowed', email: email };

  const user = { email: email, name: t.given_name || t.name || email.split('@')[0] };
  const token = Utilities.getUuid() + Utilities.getUuid();
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const props = PropertiesService.getScriptProperties();
  props.setProperty(sessionKey_(token), JSON.stringify({ email: user.email, name: user.name, exp: exp }));
  pruneSessions_(props);
  return { ok: true, session: token, user: user };
}

function checkSession_(token) {
  if (!token) return null;
  const key = sessionKey_(token);
  const cache = CacheService.getScriptCache();
  let raw = cache.get(key);
  if (!raw) {
    raw = PropertiesService.getScriptProperties().getProperty(key);
    if (raw) cache.put(key, raw, 3600);
  }
  if (!raw) return null;
  const s = JSON.parse(raw);
  if (s.exp < Date.now()) return null;
  // Removed from the Sheet's sharing = no more access.
  if (!isAllowed_(s.email)) return null;
  return s;
}

function sessionKey_(token) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token));
  return 'session_' + Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, '');
}

function pruneSessions_(props) {
  const all = props.getProperties();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('session_') !== 0) return;
    try {
      if (JSON.parse(all[k]).exp < Date.now()) props.deleteProperty(k);
    } catch (e) {
      props.deleteProperty(k);
    }
  });
}

/* ---------- sync ---------- */

/**
 * Applies queued changes from a phone, then returns the whole list and recent
 * history. Each op: { opId, type, id, value, prev, base, at, ... }.
 *   status: value open|done|missing. Conflict (row changed since `base`): higher rank wins.
 *   qty/note: if someone else changed the field after this op was made, the later change wins.
 *   add: new catalogue item; an existing item with the same name is re-opened instead.
 */
function sync_(user, ops) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const list = ss.getSheetByName(LIST_TAB);
    const hist = ss.getSheetByName(HISTORY_TAB);
    const t = readList_(list);
    const cache = CacheService.getScriptCache();
    const now = new Date();
    const applied = [], rejected = [], idMap = {}, histRows = [], dirty = {};

    ops.forEach(function (op) {
      if (!op || !op.opId) return;
      const seenKey = 'op_' + op.opId;
      const seen = cache.get(seenKey);
      if (seen) {
        // Already handled (the phone lost our previous reply). Replay the id mapping.
        if (op.type === 'add' && seen !== '1') idMap[op.tempId] = seen;
        applied.push(op.opId);
        return;
      }
      const r = applyOp_(t, op, user, now, histRows, idMap, dirty);
      if (r === true) applied.push(op.opId);
      else rejected.push({ opId: op.opId, id: op.id, reason: r });
      cache.put(seenKey, op.type === 'add' ? String(idMap[op.tempId] || '1') : '1', 21600);
    });

    writeList_(list, t, dirty);
    if (histRows.length) {
      hist.getRange(hist.getLastRow() + 1, 1, histRows.length, histRows[0].length).setValues(histRows);
    }

    return {
      ok: true,
      user: { email: user.email, name: user.name },
      items: t.rows.filter(function (r) { return r.item; }).map(rowToItem_),
      history: readHistory_(hist),
      applied: applied,
      rejected: rejected,
      idMap: idMap,
      serverTime: now.toISOString()
    };
  } finally {
    lock.releaseLock();
  }
}

function applyOp_(t, op, user, now, histRows, idMap, dirty) {
  const opAt = Date.parse(op.at) || now.getTime();

  if (op.type === 'add') {
    const name = String(op.item || '').trim();
    if (!name) return 'empty_name';
    const existing = t.rows.filter(function (r) { return norm_(r.item) === norm_(name); })[0];
    if (existing) {
      idMap[op.tempId] = existing.id;
      if (existing.status !== 'open') {
        const before = existing.status;
        setField_(existing, 'status', 'open', user, now, dirty);
        histRows.push(histRow_(now, user, existing, STATUS_LABEL.open, 'era ' + (STATUS_LABEL[before] || before)));
      }
      return true;
    }
    const row = {
      _row: t.nextRow++, id: String(++t.maxId), aisle: String(op.aisle || '').trim(), item: name,
      qty: op.qty === undefined ? '' : op.qty, note: String(op.note || ''), status: 'open'
    };
    t.rows.push(row);
    t.byId[row.id] = row;
    idMap[op.tempId] = row.id;
    setField_(row, 'status', 'open', user, now, dirty);
    histRows.push(histRow_(now, user, row, 'aggiunto', row.aisle));
    return true;
  }

  const row = t.byId[String(op.id)];
  if (!row) return 'unknown_item';
  const changedAt = row.updated_at ? row.updated_at.getTime() : 0;
  // Only a change by someone else can conflict; your own quick undo always applies.
  const byOther = String(row.updated_by || '') !== user.name;

  if (op.type === 'status') {
    const value = op.value;
    if (!(value in STATUS_RANK)) return 'bad_value';
    if (row.status === value) return true;
    const base = Date.parse(op.base) || 0;
    if (byOther && changedAt > base && STATUS_RANK[row.status] > STATUS_RANK[value]) return 'ticked_wins';
    const before = row.status;
    setField_(row, 'status', value, user, now, dirty);
    histRows.push(histRow_(now, user, row, STATUS_LABEL[value], 'era ' + (STATUS_LABEL[before] || before)));
    return true;
  }

  if (op.type === 'qty' || op.type === 'note') {
    const field = op.type;
    const value = field === 'qty' ? cleanQty_(op.value) : String(op.value || '').trim();
    const current = field === 'qty' ? cleanQty_(row.qty) : String(row.note || '');
    if (String(current) === String(value)) return true;
    const prev = field === 'qty' ? cleanQty_(op.prev) : String(op.prev || '');
    if (byOther && String(current) !== String(prev) && changedAt > opAt) return 'newer_change';
    setField_(row, field, value, user, now, dirty);
    const label = field === 'qty' ? 'quantità' : 'nota';
    histRows.push(histRow_(now, user, row, label, (current === '' ? '-' : current) + ' → ' + (value === '' ? '-' : value)));
    return true;
  }

  return 'unknown_type';
}

function setField_(row, field, value, user, now, dirty) {
  row[field] = value;
  row.updated_by = user.name;
  row.updated_at = now;
  dirty[row._row] = row;
}

function cleanQty_(v) {
  if (v === null || v === undefined || v === '') return '';
  const n = Math.round(Number(v));
  return isFinite(n) && n > 0 ? n : '';
}

function norm_(s) {
  return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/* ---------- sheet access ---------- */

function readList_(sheet) {
  const values = sheet.getDataRange().getValues();
  const header = values[0].map(function (h) { return String(h).trim().toLowerCase(); });
  const col = {};
  LIST_COLS.forEach(function (c) {
    col[c] = header.indexOf(c);
    if (col[c] === -1) throw new Error('Missing column "' + c + '" in the list tab');
  });
  const t = { col: col, width: header.length, rows: [], byId: {}, maxId: 0, nextRow: values.length + 1 };
  values.slice(1).forEach(function (v, i) {
    const row = { _row: i + 2 };
    LIST_COLS.forEach(function (c) { row[c] = v[col[c]]; });
    row.id = String(row.id).trim();
    row.item = String(row.item || '').trim();
    row.status = String(row.status || 'open').trim().toLowerCase() || 'open';
    if (!(row.status in STATUS_RANK)) row.status = 'open';
    if (!(row.updated_at instanceof Date)) {
      const d = row.updated_at ? new Date(row.updated_at) : null;
      row.updated_at = d && !isNaN(d) ? d : null;
    }
    const n = Number(row.id);
    if (isFinite(n) && n > t.maxId) t.maxId = n;
    t.rows.push(row);
  });
  // Rows added by hand or by Claude without an id get one now.
  t.rows.forEach(function (row) {
    if (row.item && !row.id) {
      row.id = String(++t.maxId);
      t.missingIds = t.missingIds || [];
      t.missingIds.push(row);
    }
    if (row.id) t.byId[row.id] = row;
  });
  return t;
}

function writeList_(sheet, t, dirty) {
  (t.missingIds || []).forEach(function (row) {
    sheet.getRange(row._row, t.col.id + 1).setValue(Number(row.id));
  });
  Object.keys(dirty).forEach(function (r) {
    const row = dirty[r];
    const out = sheet.getRange(row._row, 1, 1, t.width).getValues()[0];
    LIST_COLS.forEach(function (c) {
      let v = row[c];
      if (c === 'id') v = Number(v);
      out[t.col[c]] = v === undefined ? '' : v;
    });
    sheet.getRange(row._row, 1, 1, t.width).setValues([out]);
  });
}

function rowToItem_(r) {
  return {
    id: r.id,
    aisle: String(r.aisle || ''),
    item: r.item,
    qty: cleanQty_(r.qty),
    note: String(r.note || ''),
    status: r.status,
    updated_by: String(r.updated_by || ''),
    updated_at: r.updated_at ? r.updated_at.toISOString() : ''
  };
}

function histRow_(now, user, row, action, detail) {
  return [now, user.name, Number(row.id), row.item, action, detail || ''];
}

function readHistory_(sheet) {
  const last = sheet.getLastRow();
  if (last < 2) return [];
  const n = Math.min(HISTORY_RETURNED, last - 1);
  return sheet.getRange(last - n + 1, 1, n, 6).getValues().reverse().map(function (v) {
    return {
      time: v[0] instanceof Date ? v[0].toISOString() : String(v[0]),
      user: String(v[1]), item_id: String(v[2]), item: String(v[3]),
      action: String(v[4]), detail: String(v[5])
    };
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- run once from the editor ---------- */

/** Run this once from the Apps Script editor to grant access and check the setup. */
function checkSetup() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const t = readList_(ss.getSheetByName(LIST_TAB));
  UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=x', { muteHttpExceptions: true });
  console.log('Sheet OK: ' + t.rows.length + ' rows in "' + LIST_TAB + '".');
  console.log('CLIENT_ID set: ' + Boolean(CLIENT_ID));
  CacheService.getScriptCache().remove('sheet_editors'); // always a fresh list here
  const allowed = sheetEditors_();
  console.log('People allowed (can edit the Sheet): ' + allowed.length);
  allowed.forEach(function (e) { console.log('  allowed: ' + e); });
}
