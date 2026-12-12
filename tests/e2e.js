// node tests/e2e.js [screenshot-dir]
// Drives the real app in headless Chromium (Pixel phone), with Google sign-in
// stubbed and the API answered by apps-script/Code.js running on a fake Sheet.
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { chromium, devices } = require('playwright');
const { load } = require('./fake-apps-script');
const fixture = require('./fixture');

const ROOT = path.join(__dirname, '..', 'docs');
const SHOTS = process.argv[2];
const API = 'https://script.google.com/macros/s/TEST/exec';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]).replace(/^\/spesa/, '');
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/spesa/`;
  const api = load(JSON.parse(JSON.stringify(fixture)));
  let apiCalls = 0;

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], locale: 'it-IT', timezoneId: 'Europe/London' });
  await ctx.route('**/config.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `self.SPESA_CONFIG = { API_URL: '${API}', GOOGLE_CLIENT_ID: 'test-client' };`
  }));
  await ctx.route('https://accounts.google.com/gsi/client', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `window.google = { accounts: { id: {
      initialize(o) { window.__gsi = o; },
      prompt() {},
      renderButton(el) { el.innerHTML = '<button id="fakeGoogle">Continua con Google</button>';
        el.firstChild.onclick = () => window.__gsi.callback({ credential: window.__nextToken }); }
    } } };`
  }));
  await ctx.route(API, async (route) => {
    apiCalls++;
    const body = JSON.parse(route.request().postData());
    route.fulfill({ contentType: 'application/json', body: JSON.stringify(api.post(body)), headers: { 'Access-Control-Allow-Origin': '*' } });
  });

  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const shot = (name) => SHOTS && page.screenshot({ path: path.join(SHOTS, name + '.png') });
  const openAll = async () => { while (await page.$('.aisle.folded .aisle-head')) { await page.click('.aisle.folded .aisle-head'); } await page.waitForTimeout(300); };

  // 1. Stranger is refused
  await page.goto(base);
  await page.evaluate((t) => { window.__nextToken = t; }, api.issueToken('stranger@example.com', 'Stranger'));
  await page.click('#fakeGoogle');
  await page.waitForSelector('.signin-msg.err');
  assert.match(await page.textContent('#signinMsg'), /non ha accesso/);
  await shot('0-refused');

  // 2. Family member signs in and sees the list in aisle order
  await page.evaluate((t) => { window.__nextToken = t; }, api.issueToken('anna@example.com', 'Anna'));
  await page.click('#fakeGoogle');
  await page.waitForSelector('.aisle-head');
  // First sign-in: a short tour, then it never shows again by itself
  await page.waitForSelector('#tour');
  await page.waitForTimeout(300);
  await shot('0b-tour');
  assert.strictEqual(await page.$('[data-tour="back"]'), null); // no Back on the first card
  await page.click('[data-tour="next"]');
  await page.click('[data-tour="back"]');
  assert.match(await page.textContent('#tour h2'), /Benvenuto/);
  await page.click('[data-tour="next"]');
  await page.waitForTimeout(200);
  await shot('0c-tour-2');
  for (let k = 0; k < 3; k++) await page.click('[data-tour="next"]');
  assert.strictEqual(await page.isVisible('[data-tour="skip"]'), false);
  await page.click('[data-tour="next"]');
  assert.strictEqual(await page.$('#tour'), null);
  const aisles = await page.$$eval('.aisle-head', (els) => els.map((e) => e.dataset.aisle));
  assert.deepStrictEqual(aisles, ['🥬 Frutta e verdura', '🧀 Latticini e banco frigo', '🍗 Carne e alternative', '🥣 Dispensa e snack', '🧺 Casa', '❄️ Surgelati (per ultimi)']);
  assert.match(await page.textContent('#subtitle'), /10 da comprare/);
  // Every aisle starts folded
  assert.strictEqual(await page.$$eval('.aisle', (els) => els.every((e) => e.classList.contains('folded'))), true);
  assert.strictEqual(await page.isVisible('.row[data-id="1"]'), false);
  await shot('1a-shop-folded');
  await openAll();
  await shot('1-shop');

  // 2a. Notes: only an icon in the list, the full note in the item panel
  assert.strictEqual(await page.isVisible('.row[data-id="26"] .note-flag'), true);
  assert.doesNotMatch(await page.textContent('.row[data-id="26"]'), /ricomposto/);
  // Tapping the name opens the item panel and does not tick it
  await page.click('.row[data-id="26"] .row-main');
  assert.match(await page.inputValue('#noteInput'), /NON da Aldi/);
  assert.strictEqual(await page.$eval('.row[data-id="26"]', (r) => r.classList.contains('is-done')), false);
  assert.strictEqual(await page.isVisible('[data-sheet="done"]'), false); // no tick button in the panel
  await page.waitForTimeout(400);
  await shot('1c-note-panel');
  await page.fill('#noteInput', 'NON da Aldi, ricomposto. Prendi il piccolo');
  await page.click('[data-sheet="save"]');
  await page.waitForSelector('#sheet', { state: 'hidden' });
  for (let i = 0; i < 50 && !/piccolo/.test(api.sheets.list.data.find((r) => r[0] === 26)[4]); i++) await page.waitForTimeout(100);
  const row26 = api.sheets.list.data.find((r) => r[0] === 26);
  assert.match(row26[4], /piccolo/);
  assert.strictEqual(row26[5], 'open'); // saving a note never ticks

  // 2b. Aisles fold and unfold; after a restart everything is folded again
  const fruit = '.aisle-head[data-aisle="🥬 Frutta e verdura"]';
  await page.click(fruit);
  assert.strictEqual(await page.isVisible('.row[data-id="1"]'), false);
  assert.match(await page.textContent(fruit), /3/);
  await page.reload();
  await page.waitForSelector('.aisle-head');
  assert.strictEqual(await page.isVisible('.row[data-id="18"]'), false);
  await openAll();
  assert.strictEqual(await page.isVisible('.row[data-id="1"]'), true);

  // 3. Tick an item: it goes to the trolley and is written to the Sheet as Anna
  await page.click('.row[data-id="18"] .row-check');
  await page.waitForFunction(() => !document.querySelector('.aisle .row[data-id="18"]:not(.is-done)'));
  await page.waitForFunction(() => document.querySelector('#syncBtn .badge') === null);
  assert.strictEqual(api.sheets.list.data[4][5], 'done');
  assert.strictEqual(api.sheets.list.data[4][6], 'Anna');
  assert.match(await page.textContent('.cart-toggle'), /Nel carrello \(1\)/);

  // 4. Edit sheet: quantity +1, mark "non c'è" with a note
  await page.click('.row[data-id="21"] .row-qty');
  await page.click('[data-sheet="plus"]');
  await page.fill('#noteInput', 'finito oggi');
  await shot('2-edit-sheet');
  await page.click('[data-sheet="missing"]');
  await page.waitForFunction(() => document.querySelector('.row[data-id="21"].is-missing'));
  await page.waitForFunction(() => document.querySelector('#syncBtn .badge') === null);
  const burro = api.sheets.list.data[5];
  assert.deepStrictEqual([burro[3], burro[4], burro[5]], [1, 'finito oggi', 'missing']);

  // 5. Offline: tick two items, reload the app with no signal, still there
  await ctx.setOffline(true);
  await page.click('.row[data-id="1"] .row-check');
  await page.waitForTimeout(400);
  await page.click('.row[data-id="2"] .row-check');
  await page.waitForTimeout(800);
  assert.strictEqual(await page.textContent('#syncBtn .badge'), '2');
  await page.reload();
  await page.waitForSelector('.aisle-head');
  await openAll();
  assert.strictEqual(await page.textContent('#syncBtn .badge'), '2');
  assert.match(await page.textContent('#subtitle'), /7 da comprare · 3 nel carrello/);
  await shot('3-offline');
  assert.strictEqual(api.sheets.list.data[1][5], 'open');

  // 6. Signal back: the queue is sent by itself
  await ctx.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.waitForFunction(() => document.querySelector('#syncBtn .badge') === null, null, { timeout: 5000 });
  assert.strictEqual(api.sheets.list.data[1][5], 'done');
  assert.strictEqual(api.sheets.list.data[2][5], 'done');

  // 6b. Swipe: left = not there, right = got it
  const swipe = async (sel, dir, name, dist = 160) => {
    await page.waitForFunction(() => document.querySelector('#syncBtn .badge') === null);
    await page.waitForTimeout(300);
    await page.locator(sel).scrollIntoViewIfNeeded();
    const b = await page.locator(sel).boundingBox();
    const x0 = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.mouse.move(x0, y);
    await page.mouse.down();
    for (let k = 1; k <= 8; k++) await page.mouse.move(x0 + dir * k * dist / 8, y);
    if (name) await shot(name);
    await page.mouse.up();
  };
  await swipe('.row[data-id="37"]', -1, '3b-swipe-left');
  await page.waitForFunction(() => document.querySelector('.row[data-id="37"].is-missing'));
  assert.strictEqual(await page.isVisible('#sheet'), false); // a swipe is not a tap
  await swipe('.row[data-id="39"]', 1, '3c-swipe-right');
  await page.waitForFunction(() => !document.querySelector('.aisle .row[data-id="39"]:not(.is-done)'));
  for (let i = 0; i < 50 && api.sheets.list.data[9][5] !== 'done'; i++) await page.waitForTimeout(100);
  assert.deepStrictEqual([api.sheets.list.data[8][5], api.sheets.list.data[9][5]], ['missing', 'done']);
  // A short drag does nothing
  await swipe('.row[data-id="44"]', 1, null, 50);
  await page.waitForTimeout(300);
  await page.click('.row[data-id="44"] .row-main'); // a tap right after a swipe still works
  await page.waitForSelector('#sheet');
  await page.mouse.click(180, 30);
  await page.waitForSelector('#sheet', { state: 'hidden' });
  assert.strictEqual(api.sheets.list.data[11][5], 'open');
  assert.strictEqual(await page.isVisible('#sheet'), false);

  // 7. Catalogue: re-add Sale, add a new item through search
  await page.click('.nav-item[data-view="catalogue"]');
  assert.strictEqual(await page.isVisible('.row[data-id="31"]'), false); // catalogue starts folded
  await shot('4a-catalogue-folded');
  await page.click('.aisle-head[data-aisle="🥣 Dispensa e snack"]');
  await page.click('.row[data-id="31"] .row-check');
  await page.fill('#searchInput', 'Ceci (chickpeas)');
  await page.waitForSelector('[data-act="new"]');
  await shot('4b-search');
  await page.waitForSelector('[data-act="new"]');
  await page.click('[data-act="new"]');
  await page.click('#aisleChips [data-aisle="🥣 Dispensa e snack"]');
  await page.click('[data-sheet="plus"]');
  await shot('4-new-item');
  await page.click('[data-sheet="save"]');
  await page.waitForFunction(() => document.querySelector('#syncBtn .badge') === null);
  const ceci = api.sheets.list.data.find((r) => r[2] === 'Ceci (chickpeas)');
  assert.ok(ceci && ceci[5] === 'open' && ceci[3] === 1, JSON.stringify(ceci));
  assert.strictEqual(api.sheets.list.data[7][5], 'open');
  await page.fill('#searchInput', '');
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('5-catalogue');

  // 8. History shows who did what
  await page.click('.nav-item[data-view="history"]');
  await page.waitForSelector('.hist li');
  const hist = await page.textContent('.hist');
  assert.match(hist, /Anna/);
  assert.match(hist, /Ceci \(chickpeas\)/);
  await shot('6-history');

  // 8b. Restore from history: Uva was ticked by mistake, put it back on the list
  const uva = page.locator('.hist li', { hasText: 'Uva' }).first();
  assert.strictEqual(await page.locator('.hist li', { hasText: 'Burro senza sale' }).locator('[data-act="restore"]').count(), 3); // quantity, note and status are separate
  await uva.locator('[data-act="restore"]').click();
  for (let i = 0; i < 50 && api.sheets.list.data[2][5] !== 'open'; i++) await page.waitForTimeout(100);
  assert.strictEqual(api.sheets.list.data[2][5], 'open');
  await page.waitForFunction(() => /da comprare/.test(document.querySelector('.hist li').textContent));
  assert.match(await page.textContent('.hist li'), /Uva/);
  await shot('6b-history-restored');

  // 9. Changes made by someone else show up
  const bea = api.post({ action: 'login', idToken: api.issueToken('bea@example.com', 'Bea') }).session;
  api.post({ action: 'sync', session: bea, ops: [{ opId: 'bea1', type: 'status', id: '44', value: 'done', at: new Date().toISOString() }] });
  await page.click('.nav-item[data-view="shop"]');
  await page.click('#syncBtn');
  await page.waitForFunction(() => !document.querySelector('.aisle:not(:last-child) .row[data-id="44"]:not(.is-done)'));

  // 9b. Profile menu: who you are, share the app, sign out
  await page.click('#avatarBtn');
  assert.match(await page.textContent('#sheet'), /anna@example\.com/);
  assert.strictEqual(await page.isVisible('[data-sheet="share"]'), true);
  await page.waitForTimeout(400);
  await shot('8a-profile');
  await page.mouse.click(180, 30);
  await page.waitForSelector('#sheet', { state: 'hidden' });

  // 10. Theme switch in the account menu: Scuro, survives a restart, back to Automatico
  await page.click('#settingsBtn');
  await page.click('[data-theme-choice="dark"]');
  assert.strictEqual(await page.getAttribute('html', 'data-theme'), 'dark');
  await page.waitForTimeout(400);
  await shot('8-settings-dark');
  await page.mouse.click(180, 30);
  await page.waitForSelector('#sheet', { state: 'hidden' });
  await page.waitForTimeout(200);
  await page.reload();
  await page.waitForSelector('.aisle-head');
  assert.strictEqual(await page.getAttribute('html', 'data-theme'), 'dark');
  await page.click('#settingsBtn');
  await page.click('[data-theme-choice="auto"]');
  assert.strictEqual(await page.getAttribute('html', 'data-theme'), 'light');
  await page.mouse.click(180, 30);

  // 10b. Language switch: English, survives a restart, history translated, back to Italiano
  await page.click('#settingsBtn');
  await page.click('[data-lang-choice="en"]');
  assert.strictEqual(await page.isVisible('#sheet'), true);
  assert.match(await page.textContent('#sheet'), /Language/);
  assert.strictEqual(await page.getAttribute('html', 'lang'), 'en');
  assert.match(await page.textContent('.nav-item[data-view="shop"]'), /Shop/);
  await page.waitForTimeout(400);
  await shot('9-settings-en');
  await page.mouse.click(180, 30);
  await page.waitForSelector('#sheet', { state: 'hidden' });
  await page.waitForTimeout(200);
  await page.reload();
  await page.waitForSelector('.aisle-head');
  assert.match(await page.textContent('#subtitle'), /to buy/);
  await page.click('.nav-item[data-view="history"]');
  await page.waitForSelector('.hist li');
  assert.match(await page.textContent('.hist'), /ticked/);
  await shot('9b-history-en');
  await page.click('.nav-item[data-view="shop"]');
  await page.click('#settingsBtn');
  await page.click('[data-lang-choice="it"]');
  assert.match(await page.textContent('.nav-item[data-view="shop"]'), /Spesa/);
  await page.mouse.click(180, 30);

  // 10c. The tour can be shown again from the cog
  await page.click('#settingsBtn');
  await page.click('[data-sheet="tour"]');
  await page.waitForSelector('#tour');
  await page.click('[data-tour="skip"]');
  assert.strictEqual(await page.$('#tour'), null);

  // 11. Automatic theme follows the phone
  if (SHOTS) {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('#snackbar').classList.remove('show'); });
    await page.waitForTimeout(600);
    await shot('7-dark');
  }

  assert.deepStrictEqual(errors, [], 'console errors: ' + errors.join('\n'));
  console.log(`e2e ok (${apiCalls} API calls)`);
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
