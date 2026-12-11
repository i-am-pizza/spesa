// node tests/api.test.js  (no dependencies)
const assert = require('assert');
const { load } = require('./fake-apps-script');
const fixture = require('./fixture');

function fresh() {
  return load(JSON.parse(JSON.stringify(fixture)));
}
const iso = (ms) => new Date(ms).toISOString();
let n = 0;
function test(name, fn) {
  try { fn(); n++; console.log('ok  ', name); } catch (e) { console.error('FAIL', name, '\n', e); process.exitCode = 1; }
}
function login(api, email, name) {
  const r = api.post({ action: 'login', idToken: api.issueToken(email, name) });
  assert.ok(r.ok, JSON.stringify(r));
  return r.session;
}

test('rejects calls without a session', () => {
  const api = fresh();
  assert.deepStrictEqual(api.post({ action: 'sync', ops: [] }), { ok: false, error: 'auth' });
});

test('only people who can edit the Sheet (incl. Shared drive members) can sign in', () => {
  const api = fresh();
  login(api, 'owner@example.com', 'Owner');
  login(api, 'Anna@Example.com', 'Anna');
  for (const who of ['stranger@example.com', 'viewer@example.com', 'commenter@example.com']) {
    const r = api.post({ action: 'login', idToken: api.issueToken(who, 'X') });
    assert.strictEqual(r.error, 'not_allowed', who);
  }
});

test('a token for another app is refused', () => {
  const api = fresh();
  const tok = api.issueToken('anna@example.com', 'Anna');
  // tamper: different audience
  const r = load(Object.assign(JSON.parse(JSON.stringify(fixture)), { clientId: 'other' }));
  assert.strictEqual(r.post({ action: 'login', idToken: tok }).error, 'bad_token');
});

test('removing someone from the Sheet ends their session', () => {
  const api = fresh();
  const s = login(api, 'bea@example.com', 'Bea');
  assert.ok(api.post({ action: 'sync', session: s, ops: [] }).ok);
  api.setEditors(['owner@example.com', 'anna@example.com']);
  assert.strictEqual(api.post({ action: 'sync', session: s, ops: [] }).error, 'auth');
});

test('sync returns the list in Sheet order and gives ids to rows without one', () => {
  const api = fresh();
  const s = login(api, 'anna@example.com', 'Anna');
  const r = api.post({ action: 'sync', session: s, ops: [] });
  assert.strictEqual(r.items.length, 12);
  assert.strictEqual(r.items[0].item, 'Limone');
  const last = r.items[11];
  assert.strictEqual(last.id, '45');
  assert.strictEqual(last.status, 'open');
  assert.strictEqual(api.sheets.list.data[12][0], 45);
});

test('tick writes status, who and when, and logs history', () => {
  const api = fresh();
  const s = login(api, 'anna@example.com', 'Anna');
  const r = api.post({ action: 'sync', session: s, ops: [{ opId: 'a1', type: 'status', id: '18', value: 'done', at: iso(Date.now()), base: '' }] });
  assert.deepStrictEqual(r.applied, ['a1']);
  const row = api.sheets.list.data[4];
  assert.strictEqual(row[5], 'done');
  assert.strictEqual(row[6], 'Anna');
  assert.strictEqual(Object.prototype.toString.call(row[7]), '[object Date]');
  assert.strictEqual(r.history[0].user, 'Anna');
  assert.strictEqual(r.history[0].item, 'Latte intero');
  assert.strictEqual(r.history[0].action, 'spuntato');
});

test('replayed op (lost reply) is not applied twice', () => {
  const api = fresh();
  const s = login(api, 'anna@example.com', 'Anna');
  const op = { opId: 'dup', type: 'status', id: '1', value: 'done', at: iso(Date.now()) };
  api.post({ action: 'sync', session: s, ops: [op] });
  const r = api.post({ action: 'sync', session: s, ops: [op] });
  assert.deepStrictEqual(r.applied, ['dup']);
  assert.strictEqual(api.sheets.history.data.length, 2);
});

test('merge: ticked wins over an offline untick from someone else', () => {
  const api = fresh();
  const anna = login(api, 'anna@example.com', 'Anna');
  const bea = login(api, 'bea@example.com', 'Bea');
  const before = api.post({ action: 'sync', session: bea, ops: [] }).items.find((i) => i.id === '31'); // Sale, done
  // Anna, online, re-adds Sale then ticks it in the shop
  api.post({ action: 'sync', session: anna, ops: [{ opId: 'x1', type: 'status', id: '31', value: 'open', at: iso(Date.now()) }] });
  api.post({ action: 'sync', session: anna, ops: [{ opId: 'x2', type: 'status', id: '2', value: 'done', at: iso(Date.now()) }] });
  // Earlier, offline, Bea had ticked Uva (now done by Anna too) and unticked nothing; now Bea unticks Uva from stale view
  const r = api.post({ action: 'sync', session: bea, ops: [{ opId: 'b1', type: 'status', id: '2', value: 'open', at: iso(Date.now() - 60000), base: before.updated_at }] });
  assert.strictEqual(r.rejected[0].reason, 'ticked_wins');
  assert.strictEqual(r.items.find((i) => i.id === '2').status, 'done');
});

test('merge: your own quick undo always applies', () => {
  const api = fresh();
  const s = login(api, 'anna@example.com', 'Anna');
  api.post({ action: 'sync', session: s, ops: [{ opId: 'u1', type: 'status', id: '1', value: 'done', at: iso(Date.now()) }] });
  const r = api.post({ action: 'sync', session: s, ops: [{ opId: 'u2', type: 'status', id: '1', value: 'open', at: iso(Date.now()), base: '' }] });
  assert.deepStrictEqual(r.applied, ['u2']);
  assert.strictEqual(r.items[0].status, 'open');
});

test('merge: latest quantity wins', () => {
  const api = fresh();
  const anna = login(api, 'anna@example.com', 'Anna');
  const bea = login(api, 'bea@example.com', 'Bea');
  const offlineAt = iso(Date.now() - 120000); // Bea changed it 2 minutes ago, offline
  api.post({ action: 'sync', session: anna, ops: [{ opId: 'q1', type: 'qty', id: '18', value: 4, prev: 2, at: iso(Date.now()) }] });
  const r = api.post({ action: 'sync', session: bea, ops: [{ opId: 'q2', type: 'qty', id: '18', value: 3, prev: 2, at: offlineAt }] });
  assert.strictEqual(r.rejected[0].reason, 'newer_change');
  assert.strictEqual(r.items.find((i) => i.id === '18').qty, 4);
  // A later change from Bea does win
  const r2 = api.post({ action: 'sync', session: bea, ops: [{ opId: 'q3', type: 'qty', id: '18', value: 5, prev: 4, at: iso(Date.now() + 1000) }] });
  assert.strictEqual(r2.items.find((i) => i.id === '18').qty, 5);
  assert.strictEqual(r2.history[0].detail, '4 → 5');
});

test('missing ("non c\'era") with a note', () => {
  const api = fresh();
  const s = login(api, 'anna@example.com', 'Anna');
  const r = api.post({ action: 'sync', session: s, ops: [
    { opId: 'm1', type: 'status', id: '21', value: 'missing', at: iso(Date.now()) },
    { opId: 'm2', type: 'note', id: '21', value: 'finito, riprovare giovedì', prev: '', at: iso(Date.now()) }
  ] });
  const it = r.items.find((i) => i.id === '21');
  assert.strictEqual(it.status, 'missing');
  assert.strictEqual(it.note, 'finito, riprovare giovedì');
});

test('add: new item gets the next id; a duplicate name re-opens the existing one', () => {
  const api = fresh();
  const s = login(api, 'anna@example.com', 'Anna');
  const r = api.post({ action: 'sync', session: s, ops: [
    { opId: 'n1', type: 'add', tempId: 'tmp-1', item: 'Ceci (chickpeas)', aisle: '🥣 Dispensa e snack', qty: 2, note: '', at: iso(Date.now()) },
    { opId: 'n2', type: 'add', tempId: 'tmp-2', item: '  sale ', aisle: '🥣 Dispensa e snack', at: iso(Date.now()) }
  ] });
  assert.strictEqual(r.idMap['tmp-1'], '46');
  assert.strictEqual(r.idMap['tmp-2'], '31');
  assert.strictEqual(r.items.find((i) => i.id === '31').status, 'open');
  assert.strictEqual(r.items.filter((i) => i.item.toLowerCase() === 'sale').length, 1);
  assert.strictEqual(api.sheets.list.data[13][2], 'Ceci (chickpeas)');
});

test('logout ends the session', () => {
  const api = fresh();
  const s = login(api, 'anna@example.com', 'Anna');
  assert.ok(api.post({ action: 'logout', session: s }).ok);
  assert.strictEqual(api.post({ action: 'sync', session: s, ops: [] }).error, 'auth');
});

console.log(`\n${n} tests passed`);
