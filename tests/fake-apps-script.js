// Runs apps-script/Code.js in Node against an in-memory fake of the Google
// services it uses, so the API can be tested without touching the real Sheet.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

function makeSheet(rows) {
  const data = rows.map((r) => r.slice());
  const width = () => Math.max(...data.map((r) => r.length));
  const pad = (r, c) => { while (data.length < r) data.push([]); const row = data[r - 1]; while (row.length < c) row.push(''); };
  return {
    data,
    getDataRange: () => ({ getValues: () => data.map((r) => { const o = r.slice(); while (o.length < width()) o.push(''); return o; }) }),
    getLastRow: () => data.length,
    getRange: (r, c, nr = 1, nc = 1) => ({
      getValues: () => { const out = []; for (let i = 0; i < nr; i++) { pad(r + i, c + nc - 1); out.push(data[r + i - 1].slice(c - 1, c - 1 + nc)); } return out; },
      setValues: (vals) => { vals.forEach((v, i) => { pad(r + i, c + nc - 1); v.forEach((x, j) => { data[r + i - 1][c - 1 + j] = x; }); }); },
      setValue: (v) => { pad(r, c); data[r - 1][c - 1] = v; }
    })
  };
}

function load({ list, history, editors, clientId = 'test-client' }) {
  const sheets = { list: makeSheet(list), history: makeSheet(history) };
  const props = {};
  const cache = {};
  const tokens = {}; // idToken -> payload
  const ctx = {
    console,
    SpreadsheetApp: {
      openById: () => ({
        getSheetByName: (n) => sheets[n],
        getEditors: () => [], // Shared drive file: members are not listed here
        getOwner: () => null
      })
    },
    Drive: {
      Permissions: {
        list: () => ({
          permissions: editors.map((e, i) => ({ emailAddress: e, role: i === 0 ? 'organizer' : 'fileOrganizer', type: 'user' }))
            .concat([{ emailAddress: 'viewer@example.com', role: 'reader', type: 'user' },
              { emailAddress: 'commenter@example.com', role: 'commenter', type: 'user' }])
        })
      }
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k in props ? props[k] : null),
        setProperty: (k, v) => { props[k] = v; },
        deleteProperty: (k) => { delete props[k]; },
        getProperties: () => Object.assign({}, props)
      })
    },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      DigestAlgorithm: { SHA_256: 'sha256' },
      computeDigest: (alg, s) => Array.from(crypto.createHash('sha256').update(s).digest()),
      base64EncodeWebSafe: (bytes) => Buffer.from(bytes).toString('base64url')
    },
    UrlFetchApp: {
      fetch: (url) => {
        const tok = decodeURIComponent(url.split('id_token=')[1] || '');
        const p = tokens[tok];
        return { getResponseCode: () => (p ? 200 : 400), getContentText: () => JSON.stringify(p || {}) };
      }
    },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (s) => ({ setMimeType: () => ({ text: s }) })
    }
  };
  vm.createContext(ctx);
  let code = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.js'), 'utf8');
  code = code.replace(/const CLIENT_ID = '[^']*';/, `const CLIENT_ID = '${clientId}';`);
  vm.runInContext(code, ctx);
  return {
    sheets, props, cache,
    issueToken(email, givenName) {
      const t = 'tok-' + crypto.randomUUID();
      tokens[t] = { aud: clientId, iss: 'https://accounts.google.com', email, email_verified: 'true', given_name: givenName, exp: String(Math.floor(Date.now() / 1000) + 3600) };
      return t;
    },
    post(body) {
      return JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);
    },
    setEditors(list) { editors.splice(0, editors.length, ...list); delete cache.sheet_editors; }
  };
}

module.exports = { load };
