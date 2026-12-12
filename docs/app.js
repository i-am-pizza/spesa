/* Spesa app: offline-first shopping list. Plain JS, no build step. */
(function () {
  'use strict';
  const { kvGet, kvSet, kvDel, enqueue, syncNow, api, newId } = self.SpesaStore;
  const CFG = self.SPESA_CONFIG || {};
  const t = self.SpesaI18n.t;
  const CART_HOURS = 12; // ticked within this time = "in the trolley" for this shop

  /* ---------- icons (Material Symbols paths) ---------- */
  const P = {
    undo: 'M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z',
    settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
    share: 'M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z',
    help: 'M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z',
    back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    remove: 'M19 13H5v-2h14v2z',
    edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
    cart: 'M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42a.25.25 0 0 1-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20.01 4H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z',
    list: 'M4 10.5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5zm0-6c-.83 0-1.5.67-1.5 1.5S3.17 7.5 4 7.5 5.5 6.83 5.5 6 4.83 4.5 4 4.5zm0 12c-.83 0-1.5.68-1.5 1.5s.68 1.5 1.5 1.5 1.5-.68 1.5-1.5-.67-1.5-1.5-1.5zM7 19h14v-2H7v2zm0-6h14v-2H7v2zm0-8v2h14V5H7z',
    history: 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
    cloudDone: 'M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM10 17l-3.5-3.5 1.41-1.41L10 14.17 15.18 9l1.41 1.41L10 17z',
    cloudOff: 'M19.35 10.04A7.49 7.49 0 0 0 12 4c-1.48 0-2.85.43-4.01 1.17l1.46 1.46A5.497 5.497 0 0 1 17.5 11v.5H19c1.66 0 3 1.34 3 3 0 1.13-.64 2.11-1.56 2.62l1.45 1.45C23.16 17.16 24 15.68 24 14c0-2.64-2.05-4.78-4.65-4.96zM3 5.27l2.75 2.74C2.56 8.15 0 10.77 0 14c0 3.31 2.69 6 6 6h11.73l2 2L21 20.73 4.27 4 3 5.27zM7.73 10l8 8H6c-2.21 0-4-1.79-4-4s1.79-4 4-4h1.73z',
    cloudUp: 'M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z',
    sync: 'M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0 0 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74A7.93 7.93 0 0 0 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z',
    search: 'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    expand: 'M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z',
    block: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9A7.902 7.902 0 0 1 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1A7.902 7.902 0 0 1 20 12c0 4.42-3.58 8-8 8z',
    more: 'M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
    note: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z',
    info: 'M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z',
    logout: 'M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5-5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z'
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[name]}"/></svg>`;

  /* ---------- state ---------- */
  const S = {
    session: null, items: [], queue: [], history: [], lastSync: 0,
    view: 'shop', search: '', cartOpen: false, syncing: false, syncError: '',
    online: navigator.onLine, authError: false,
    // Every aisle starts folded each time the app opens; taps open them for this session.
    shopOpen: new Set(), catOpen: new Set()
  };
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

  // Server list with not-yet-synced changes applied on top.
  function viewItems() {
    const items = S.items.map((i) => Object.assign({}, i));
    const byId = new Map(items.map((i) => [String(i.id), i]));
    for (const op of S.queue) {
      if (op.type === 'add') {
        const existing = items.find((i) => norm(i.item) === norm(op.item));
        if (existing) { existing.status = 'open'; existing.pending = true; existing.updated_at = op.at; continue; }
        const it = { id: op.tempId, aisle: op.aisle, item: op.item, qty: op.qty || '', note: op.note || '', status: 'open', updated_at: op.at, updated_by: me(), pending: true };
        items.push(it); byId.set(op.tempId, it);
        continue;
      }
      const it = byId.get(String(op.id));
      if (!it) continue;
      if (op.type === 'status') it.status = op.value;
      if (op.type === 'qty') it.qty = op.value;
      if (op.type === 'note') it.note = op.value;
      it.updated_at = op.at; it.updated_by = me(); it.pending = true;
    }
    return items;
  }
  // Short buzz; some phones ignore very short ones, so keep these above ~15 ms.
  const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not supported */ } };
  const me = () => (S.session && S.session.user && S.session.user.name) || '';
  const findItem = (id) => viewItems().find((i) => String(i.id) === String(id));
  const serverItem = (id) => S.items.find((i) => String(i.id) === String(id));

  function aisles(items) {
    const order = [];
    for (const i of items) if (i.aisle && !order.includes(i.aisle)) order.push(i.aisle);
    if (items.some((i) => !i.aisle)) order.push('');
    return order;
  }
  const inCart = (i) => i.status === 'done' && (i.pending || (Date.now() - Date.parse(i.updated_at || 0)) < CART_HOURS * 3600e3);

  /* ---------- changes ---------- */
  async function change(id, type, value) {
    const srv = serverItem(id);
    const op = { type, id: String(id), value, prev: srv ? srv[type === 'status' ? 'status' : type] : '', base: srv ? srv.updated_at : '' };
    S.queue = await enqueue(op);
    render();
    scheduleSync();
  }

  async function addItem(fields) {
    const existing = viewItems().find((i) => norm(i.item) === norm(fields.item));
    if (existing) {
      if (existing.status !== 'open') await change(existing.id, 'status', 'open');
      if (fields.qty !== '' && fields.qty !== existing.qty) await change(existing.id, 'qty', fields.qty);
      if (fields.note && fields.note !== existing.note) await change(existing.id, 'note', fields.note);
      snack(t('already', existing.item));
      return;
    }
    S.queue = await enqueue({ type: 'add', tempId: 'tmp-' + newId(), item: fields.item, aisle: fields.aisle, qty: fields.qty, note: fields.note });
    render();
    scheduleSync();
    snack(t('added', fields.item));
  }

  function tick(id, rowEl) {
    const it = findItem(id);
    if (!it) return;
    const target = it.status === 'done' ? 'open' : 'done';
    buzz(30);
    const commit = () => {
      change(id, 'status', target);
      const left = viewItems().filter((i) => i.aisle === it.aisle && i.status !== 'done' && String(i.id) !== String(id)).length;
      const msg = target === 'done'
        ? (left ? t('taken', it.item) : t('aisleDone', splitAisle(it.aisle)[1]))
        : t('backOnList', it.item);
      if (target === 'done' && !left) openNextAisle(it.aisle);
      snack(msg, t('undo'), () => change(id, 'status', it.status));
    };
    if (rowEl && target === 'done' && S.view === 'shop') {
      rowEl.classList.add('ticking');
      setTimeout(commit, 220);
    } else commit();
  }

  function catalogueToggle(id) {
    const it = findItem(id);
    if (!it) return;
    const target = it.status === 'done' ? 'open' : 'done';
    buzz(20);
    change(id, 'status', target);
    snack(target === 'open' ? t('inList', it.item) : t('offList', it.item), t('undo'), () => change(id, 'status', it.status));
  }

  /* ---------- sync ---------- */
  let syncTimer = null;
  function scheduleSync(delay) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(runSync, delay == null ? 600 : delay);
    // If the app is closed before signal returns, Chrome finishes the job.
    navigator.serviceWorker && navigator.serviceWorker.ready
      .then((reg) => reg.sync && reg.sync.register('spesa-sync')).catch(() => {});
  }

  async function runSync() {
    if (!S.session || !CFG.API_URL) return;
    if (!navigator.onLine) { S.online = false; renderBar(); return; }
    S.syncing = true; renderBar();
    try {
      const r = await syncNow();
      S.syncError = '';
      if (r && r.rejected) snack(t('rejected', r.rejected));
    } catch (err) {
      S.syncError = String(err.message || err);
    }
    S.syncing = false;
    await loadLocal();
    if (S.authError) return showSignin(t('authExpired'));
    render();
  }

  async function loadLocal() {
    S.session = (await kvGet('session')) || null;
    S.items = (await kvGet('items')) || [];
    S.queue = (await kvGet('queue')) || [];
    S.history = (await kvGet('history')) || [];
    S.lastSync = (await kvGet('lastSync')) || 0;
    S.authError = Boolean(await kvGet('authError'));
  }

  /* ---------- rendering ---------- */
  function render() {
    renderStatic();
    renderBar();
    renderNav();
    const main = $('#main');
    // Keep the search box focused (and the cursor in place) if a sync redraws while typing
    const typing = document.activeElement && document.activeElement.id === 'searchInput' ? document.activeElement.selectionStart : null;
    if (S.view === 'shop') main.innerHTML = shopView();
    else if (S.view === 'catalogue') main.innerHTML = catalogueView();
    else main.innerHTML = historyView();
    const fab = $('#fab');
    fab.hidden = S.view !== 'catalogue';
    fab.innerHTML = icon('add') + `<span>${t('fabNew')}</span>`;
    if (S.view === 'catalogue') {
      const input = $('#searchInput');
      if (input && typing !== null) { input.focus(); input.setSelectionRange(typing, typing); }
      else if (input && document.activeElement !== input && S.focusSearch) { input.focus(); S.focusSearch = false; }
    }
  }

  function renderStatic() {
    $('#avatarBtn').setAttribute('aria-label', t('account'));
    $('#settingsBtn').setAttribute('aria-label', t('settings'));
    $('#settingsBtn').innerHTML = icon('settings');
    $('.signin-sub').textContent = t('tagline');
  }

  function renderBar() {
    const items = viewItems();
    const needed = items.filter((i) => i.status !== 'done').length;
    const cart = items.filter(inCart).length;
    $('#title').textContent = { shop: t('titleShop'), catalogue: t('titleCat'), history: t('titleHist') }[S.view];
    $('#subtitle').textContent =
      S.view === 'shop' ? t('subShop', needed, cart)
        : S.view === 'catalogue' ? t('subCat', items.length, needed)
          : t('subHist');

    const btn = $('#syncBtn');
    const pending = S.queue.length;
    let ic = 'cloudDone', label = t('syncOk');
    if (!navigator.onLine) { ic = 'cloudOff'; label = t('syncOffline'); }
    else if (S.syncing) { ic = 'sync'; label = t('syncing'); }
    else if (pending) { ic = 'cloudUp'; label = t('syncPending', pending); }
    else if (S.syncError) { ic = 'cloudOff'; label = t('syncError'); }
    btn.innerHTML = icon(ic) + (pending ? `<span class="badge">${pending}</span>` : '');
    btn.classList.toggle('spin', S.syncing);
    btn.setAttribute('aria-label', label);
    btn.title = label;
    $('#avatarBtn').textContent = (me() || '?').charAt(0).toUpperCase();
  }

  function renderNav() {
    const needed = viewItems().filter((i) => i.status !== 'done').length;
    const defs = { shop: ['cart', t('navShop')], catalogue: ['list', t('navCat')], history: ['history', t('navHist')] };
    document.querySelectorAll('.nav-item').forEach((b) => {
      const [ic, label] = defs[b.dataset.view];
      const badge = b.dataset.view === 'shop' && needed ? `<span class="badge">${needed}</span>` : '';
      b.innerHTML = `<span class="pill">${icon(ic)}${badge}</span><span>${label}</span>`;
      b.classList.toggle('active', b.dataset.view === S.view);
      b.setAttribute('aria-current', b.dataset.view === S.view ? 'page' : 'false');
    });
  }

  // "🥬 Frutta e verdura" -> ["🥬", "Frutta e verdura"]
  function splitAisle(a) {
    const m = String(a || '').match(/^(\p{Extended_Pictographic}️?)\s*(.*)$/u);
    return m ? [m[1], m[2]] : ['🛒', a || t('other')];
  }
  const aisleIndex = (a) => Math.max(0, aisles(S.items).indexOf(a)) % 6;

  // Collapsed aisles. Shop: open unless folded. Catalogue: folded unless opened.
  function isFolded(a) {
    if (S.view === 'catalogue' && norm(S.search)) return false;
    return !(S.view === 'catalogue' ? S.catOpen : S.shopOpen).has(a);
  }
  function toggleAisle(a) {
    const set = S.view === 'catalogue' ? S.catOpen : S.shopOpen;
    if (set.has(a)) set.delete(a); else set.add(a);
    render();
  }
  // When the last item of an aisle is ticked, open the next aisle that still has items.
  function openNextAisle(done) {
    const order = aisles(viewItems().filter((i) => i.status !== 'done' || i.aisle === done));
    const next = order.slice(order.indexOf(done) + 1)
      .find((a) => viewItems().some((i) => i.aisle === a && i.status !== 'done'));
    if (next) S.shopOpen.add(next);
  }

  function aisleHead(a, countHtml) {
    const [emoji, name] = splitAisle(a);
    const folded = isFolded(a);
    return `<button class="aisle-head" data-act="aisle" data-aisle="${esc(a)}" aria-expanded="${!folded}">
      <span class="aisle-emoji" aria-hidden="true">${emoji}</span><span class="aisle-name">${esc(name)}</span>
      ${countHtml}<span class="chev">${icon('expand')}</span></button>`;
  }

  // Right-hand column: quantity (or "…" when none). Tapping it opens the item panel.
  function qtyCell(i) {
    const inner = i.qty ? `<span class="qty"><span class="qty-num">${esc(i.qty)}</span><span class="qty-x">${t('pcs')}</span></span>` : `<span class="qty-none">${icon('more')}</span>`;
    return `<button class="row-qty" data-act="edit" aria-label="${t('qtyAria', Boolean(i.note))}: ${esc(i.item)}">${inner}</button>`;
  }

  function rowText(i) {
    return `<span class="row-text"><span class="name">${esc(i.item)}${i.note ? `<span class="note-flag" title="${t('hasNote')}">${icon('note')}</span>` : ''}${i.pending ? `<span class="pending-dot" title="${t('pendingDot')}"></span>` : ''}</span>

      ${i.status === 'missing' ? `<span class="chip">${icon('block')}${t('missingChip')}</span>` : ''}</span>`;
  }

  function shopRow(i) {
    const cls = ['row', i.status === 'done' ? 'is-done' : '', i.status === 'missing' ? 'is-missing' : ''].join(' ');
    const right = i.status === 'done' ? `${icon('add')}${t('swipeBack')}` : `${icon('check')}${t('swipeDone')}`;
    const left = i.status === 'done' ? '' : `<span class="swipe-bg swipe-left">${i.status === 'missing' ? `${icon('add')}${t('swipeBack')}` : `${t('swipeMissing')}${icon('block')}`}</span>`;
    return `<li class="swipeable"><span class="swipe-bg swipe-right">${right}</span>${left}<div class="${cls}" data-id="${esc(i.id)}">
      <button class="row-check" data-act="tick" aria-pressed="${i.status === 'done'}" aria-label="${esc(t('tickAria', i.item))}${i.status === 'done' ? t('ariaTaken') : ''}">
        <span class="check">${icon('check')}</span></button>
      <button class="row-main" data-act="edit" aria-label="${esc(t('detailsAria', i.item))}">${rowText(i)}</button>${qtyCell(i)}</div></li>`;
  }

  function shopView() {
    const items = viewItems();
    const needed = items.filter((i) => i.status !== 'done');
    const cart = items.filter(inCart);
    if (!S.items.length && !S.queue.length) {
      return `<div class="empty"><div class="big">🛒</div><h2>${t('loading')}</h2><p>${S.syncError ? t('loadErr') : t('loadFirst')}</p></div>`;
    }
    const total = needed.length + cart.length;
    let html = total ? `<div class="progress" aria-hidden="true"><div style="width:${Math.round((cart.length / total) * 100)}%"></div></div>` : '';
    if (!needed.length) {
      html += `<div class="empty"><div class="big">🎉</div><h2>${t('allTaken')}</h2><p>${t('allTakenP')}</p>
        <button class="btn tonal" data-go="catalogue">${icon('list')}${t('openCat')}</button></div>`;
    }
    for (const a of aisles(needed)) {
      const rows = needed.filter((i) => i.aisle === a);
      rows.sort((x, y) => (x.status === 'missing') - (y.status === 'missing'));
      html += `<section class="aisle c${aisleIndex(a)} ${isFolded(a) ? 'folded' : ''}">${aisleHead(a, `<span class="count">${rows.length}</span>`)}
        <ul class="rows">${rows.map(shopRow).join('')}</ul></section>`;
    }
    if (cart.length) {
      html += `<button class="cart-toggle ${S.cartOpen ? 'open' : ''}" data-act="cart">${icon('cart')}<span>${t('inCart', cart.length)}</span>${icon('expand')}</button>`;
      if (S.cartOpen) {
        html += `<section class="aisle cart"><ul class="rows">${cart.map(shopRow).join('')}</ul></section>`;
      }
    }
    return html;
  }

  function catalogueView() {
    const items = viewItems();
    const q = norm(S.search);
    const match = q ? items.filter((i) => norm(i.item).includes(q) || norm(i.note).includes(q)) : items;
    let html = `<div class="search"><label>${icon('search')}
      <input id="searchInput" type="search" placeholder="${t('searchPh')}" value="${esc(S.search)}" autocomplete="off" enterkeyhint="search" aria-label="${t('search')}">
      ${S.search ? `<button class="clear" data-act="clear-search" aria-label="${t('clear')}">${icon('close')}</button>` : ''}</label></div>`;
    if (q && !items.some((i) => norm(i.item) === q)) {
      html += `<div class="card"><button class="btn tonal block" data-act="new" data-name="${esc(S.search.trim())}">${icon('add')}${esc(t('addQ', S.search.trim()))}</button></div>`;
    }
    if (!match.length && !q) html += `<div class="empty"><div class="big">📋</div><h2>${t('catEmpty')}</h2></div>`;
    html += '<div class="cat">';
    for (const a of aisles(match)) {
      const rows = match.filter((i) => i.aisle === a);
      const inList = rows.filter((i) => i.status !== 'done').length;
      const count = inList ? `<span class="count">${t('catInList', inList)}</span>` : '';
      html += `<section class="aisle c${aisleIndex(a)} ${isFolded(a) ? 'folded' : ''}">${aisleHead(a, count)}<ul class="rows">` +
        rows.map((i) => {
          const on = i.status !== 'done';
          return `<li><div class="row ${on ? 'in-list' : ''}" data-id="${esc(i.id)}">
            <button class="row-check" data-act="toggle" aria-pressed="${on}" aria-label="${esc(i.item)}${on ? t('ariaInList') : ''}">
              <span class="check">${icon(on ? 'check' : 'add')}</span></button>
            <button class="row-main" data-act="edit" aria-label="${esc(t('detailsAria', i.item))}">${rowText(i)}</button>${qtyCell(i)}</div></li>`;
        }).join('') + '</ul></section>';
    }
    return html + '</div>';
  }

  function dayLabel(d) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const day = new Date(d); day.setHours(0, 0, 0, 0);
    const diff = Math.round((today - day) / 864e5);
    if (diff === 0) return t('today');
    if (diff === 1) return t('yesterday');
    return d.toLocaleDateString(t('locale'), { weekday: 'long', day: 'numeric', month: 'long' });
  }

  // What a history entry changed, and what it was before, so it can be put back.
  const STATUS_OF = { spuntato: 'done', 'da comprare': 'open', 'non trovato': 'missing' };
  function histChange(h) {
    const detail = String(h.detail || '');
    if (h.action === 'aggiunto') return { field: 'status', after: 'open', before: 'done' };
    if (STATUS_OF[h.action]) {
      const m = detail.match(/^era (.*)$/);
      return m && STATUS_OF[m[1]] ? { field: 'status', after: STATUS_OF[h.action], before: STATUS_OF[m[1]] } : null;
    }
    if (h.action === 'quantità' || h.action === 'nota') {
      const parts = detail.split(' → ');
      if (parts.length !== 2) return null;
      const v = (x) => (x === '-' ? '' : x);
      return { field: h.action === 'quantità' ? 'qty' : 'note', after: v(parts[1]), before: v(parts[0]) };
    }
    return null;
  }
  // Only the latest change to each item and field can be restored, and only while it still stands.
  function restorable(h, seen) {
    const c = histChange(h);
    if (!c) return null;
    const key = h.item_id + '|' + c.field;
    if (seen.has(key)) return null;
    seen.add(key);
    const it = findItem(h.item_id);
    if (!it || String(it[c.field] == null ? '' : it[c.field]) !== String(c.after)) return null;
    return c;
  }
  function restore(h) {
    const c = histChange(h);
    const it = c && findItem(h.item_id);
    if (!it) return;
    change(it.id, c.field, c.field === 'qty' && c.before !== '' ? Number(c.before) || c.before : c.before);
    snack(c.field === 'status' && c.before !== 'done' ? t('backOnList', it.item) : t('restored', it.item));
  }

  function historyView() {
    let html = '';
    if (S.queue.length) {
      html += `<div class="card warn">${icon('cloudUp')} ${t('pendingCard', S.queue.length)}</div>`;
    }
    if (!S.history.length) return html + `<div class="empty"><div class="big">🕘</div><h2>${t('histEmpty')}</h2><p>${t('histEmptyP')}</p></div>`;
    let current = '';
    let open = false;
    const seen = new Set();
    S.history.forEach((h, n) => {
      const d = new Date(h.time);
      const label = isNaN(d) ? '' : dayLabel(d);
      if (label !== current) {
        if (open) html += '</ul>';
        html += `<div class="day">${esc(label)}</div><ul class="hist">`;
        current = label; open = true;
      }
      const tm = isNaN(d) ? '' : d.toLocaleTimeString(t('locale'), { hour: '2-digit', minute: '2-digit' });
      html += `<li><span class="who">${esc((h.user || '?').charAt(0).toUpperCase())}</span>
        <span class="what"><b>${esc(h.user)}</b> · ${esc(t('action', h.action))}<br>${esc(h.item)}${h.detail ? `<small>${esc(t('detail', h.detail))}</small>` : ''}</span>
        <span class="hist-side"><time>${esc(tm)}</time>${restorable(h, seen) ? `<button class="btn text small" data-act="restore" data-n="${n}">${icon('undo')}${t('restore')}</button>` : ''}</span></li>`;
    });
    if (open) html += '</ul>';
    if (S.lastSync) html += `<p class="empty" style="padding:24px">${t('lastUpdate')}: ${new Date(S.lastSync).toLocaleString(t('locale'), { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}</p>`;
    return html;
  }

  /* ---------- bottom sheets ---------- */
  let sheetOnClose = null;
  function openSheet(html, onClose) {
    const sheet = $('#sheet');
    sheet.innerHTML = '<div class="handle"></div>' + html;
    sheet.hidden = false; $('#scrim').hidden = false;
    $('#snackbar').classList.remove('show');
    sheetOnClose = onClose || null;
    history.pushState({ sheet: true }, '');
  }
  function closeSheet(fromPop) {
    if ($('#sheet').hidden) return;
    const cb = sheetOnClose; sheetOnClose = null;
    if (cb) cb();
    $('#sheet').hidden = true; $('#scrim').hidden = true;
    if (!fromPop && history.state && history.state.sheet) history.back();
  }

  function editSheet(id) {
    const it = findItem(id);
    if (!it) return;
    let qty = it.qty === '' ? 0 : Number(it.qty);
    const startNote = it.note || '';
    const statusBtns = S.view === 'shop' || it.status !== 'done'
      ? `<button class="btn ${it.status === 'missing' ? 'outlined' : 'warn'}" data-sheet="missing">${icon('block')}${it.status === 'missing' ? t('missingUndo') : t('missingBtn')}</button>`
      : '';
    // Ticking happens only with the circle on the row; this panel saves.
    const putBack = it.status === 'done' ? `<button class="btn tonal" data-sheet="open">${icon('add')}${t('putBack')}</button>` : '';
    const mainBtn = `<button class="btn filled" data-sheet="save">${icon('check')}${t('save')}</button>`;
    openSheet(`
      <h2>${esc(it.item)}</h2>
      <div class="sub">${esc(it.aisle)}${it.updated_by ? ` · ${t('lastChange')}: ${esc(it.updated_by)}` : ''}</div>
      <div class="label">${icon('note')}${t('note')}</div>
      <textarea id="noteInput" class="field note-field ${startNote ? 'has-note' : ''}" rows="${startNote ? 3 : 2}" placeholder="${t('notePh')}">${esc(startNote)}</textarea>
      <div class="label">${t('qty')}</div>
      <div class="stepper">
        <button data-sheet="minus" aria-label="${t('less')}">${icon('remove')}</button>
        <output id="qtyOut">${qty || '–'}</output>
        <button data-sheet="plus" aria-label="${t('more')}">${icon('add')}</button>
      </div>
      <div class="actions">${statusBtns}${putBack}${mainBtn}</div>`,
    () => {
      const note = $('#noteInput').value.trim();
      if (note !== startNote) change(id, 'note', note);
    });
    const sheet = $('#sheet');
    sheet.onclick = (e) => {
      const b = e.target.closest('[data-sheet]');
      if (!b) return;
      const a = b.dataset.sheet;
      if (a === 'plus' || a === 'minus') {
        qty = Math.max(0, Math.min(99, qty + (a === 'plus' ? 1 : -1)));
        $('#qtyOut').textContent = qty || '–';
        change(id, 'qty', qty || '');
        buzz(15);
        return;
      }
      if (a === 'missing') change(id, 'status', it.status === 'missing' ? 'open' : 'missing');
      if (a === 'open') change(id, 'status', a);
      closeSheet(); // the note is saved as the panel closes ('save' just closes)
    };
  }

  function newItemSheet(name) {
    const list = aisles(viewItems()).filter(Boolean);
    let aisle = list[0] || '';
    let qty = 0;
    openSheet(`
      <h2>${t('newTitle')}</h2>
      <div class="sub">${t('newHint')}</div>
      <input id="newName" class="field" placeholder="Es. Sovracosce di pollo (chicken thighs)" value="${esc(name || '')}" autocomplete="off" enterkeyhint="done">
      <div class="label">${t('aisle')}</div>
      <div class="chips" id="aisleChips">${list.map((a, n) => `<button data-aisle="${esc(a)}" aria-pressed="${n === 0}">${esc(a)}</button>`).join('')}</div>
      <div class="label">${t('qty')}</div>
      <div class="stepper">
        <button data-sheet="minus" aria-label="${t('less')}">${icon('remove')}</button>
        <output id="qtyOut">–</output>
        <button data-sheet="plus" aria-label="${t('more')}">${icon('add')}</button>
      </div>
      <div class="label">${t('note')}</div>
      <textarea id="newNote" class="field" rows="2"></textarea>
      <div class="actions"><button class="btn text" data-sheet="cancel">${t('cancel')}</button><button class="btn filled" data-sheet="save">${icon('add')}${t('addToList')}</button></div>`);
    const sheet = $('#sheet');
    if (!name) setTimeout(() => $('#newName').focus(), 250);
    sheet.onclick = (e) => {
      const chip = e.target.closest('[data-aisle]');
      if (chip) {
        aisle = chip.dataset.aisle;
        sheet.querySelectorAll('[data-aisle]').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
        return;
      }
      const b = e.target.closest('[data-sheet]');
      if (!b) return;
      const a = b.dataset.sheet;
      if (a === 'plus' || a === 'minus') {
        qty = Math.max(0, Math.min(99, qty + (a === 'plus' ? 1 : -1)));
        $('#qtyOut').textContent = qty || '–';
        return;
      }
      if (a === 'cancel') return closeSheet();
      if (a === 'save') {
        const item = $('#newName').value.trim();
        if (!item) { $('#newName').focus(); return; }
        addItem({ item, aisle, qty: qty || '', note: $('#newNote').value.trim() });
        S.search = '';
        closeSheet();
      }
    };
  }

  function settingsHtml() {
    return `
      <h2>${t('settings')}</h2>
      <div class="label">${t('language')}</div>
      <div class="segmented" role="radiogroup" aria-label="${t('language')}">
        ${[['it', 'Italiano'], ['en', 'English']].map(([v, l]) =>
          `<button role="radio" data-lang-choice="${v}" aria-checked="${self.SpesaI18n.get() === v}" lang="${v}">${l}</button>`).join('')}
      </div>
      <div class="label">${t('theme')}</div>
      <div class="segmented" role="radiogroup" aria-label="${t('theme')}">
        ${[['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]].map(([v, l]) =>
          `<button role="radio" data-theme-choice="${v}" aria-checked="${self.SpesaTheme.get() === v}">${l}</button>`).join('')}
      </div>
      <ul class="menu-list">
        <li><button data-sheet="tour">${icon('help')}${t('tourAgain')}</button></li>
      </ul>`;
  }

  function settingsSheet() {
    openSheet(settingsHtml());
    $('#sheet').onclick = (e) => {
      const th = e.target.closest('[data-theme-choice]');
      if (th) {
        self.SpesaTheme.set(th.dataset.themeChoice);
        $('#sheet').querySelectorAll('[data-theme-choice]').forEach((x) => x.setAttribute('aria-checked', String(x === th)));
        return;
      }
      const lg = e.target.closest('[data-lang-choice]');
      if (lg) {
        self.SpesaI18n.set(lg.dataset.langChoice);
        render();
        $('#sheet').innerHTML = '<div class="handle"></div>' + settingsHtml(); // redraw in the new language
        return;
      }
      const b = e.target.closest('[data-sheet]');
      if (b && b.dataset.sheet === 'tour') { closeSheet(); showTour(); }
    };
  }

  function accountSheet() {
    const u = (S.session && S.session.user) || {};
    const when = S.lastSync ? new Date(S.lastSync).toLocaleString(t('locale'), { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }) : t('never');
    openSheet(`
      <h2>${esc(u.name || '')}</h2>
      <div class="sub">${esc(u.email || '')}<br>${t('lastUpdate')}: ${esc(when)}${S.queue.length ? ` · ${t('waiting', S.queue.length)}` : ''}</div>
      <ul class="menu-list">
        <li><button data-sheet="share">${icon('share')}${t('share')}</button></li>
        <li><button data-sheet="logout">${icon('logout')}${t('logout')}</button></li>
      </ul>
      <p class="sub">${t('shareHint')}</p>`);
    $('#sheet').onclick = async (e) => {
      const b = e.target.closest('[data-sheet]');
      if (!b) return;
      if (b.dataset.sheet === 'share') return shareApp();
      closeSheet();
      if (b.dataset.sheet === 'logout') {
        if (S.queue.length && !confirm(t('logoutConfirm', S.queue.length))) return;
        const token = S.session && S.session.token;
        await kvDel('session'); await kvDel('queue'); await kvDel('items'); await kvDel('history');
        if (token && navigator.onLine) api({ action: 'logout', session: token }).catch(() => {});
        S.session = null;
        showSignin();
      }
    };
  }

  // The phone's share menu (WhatsApp, messages...), or copy the link where there is none.
  async function shareApp() {
    const url = new URL('.', location.href).href;
    if (navigator.share) {
      try { await navigator.share({ title: 'Spesa', text: t('shareText'), url }); } catch (e) { /* cancelled */ }
      return;
    }
    try { await navigator.clipboard.writeText(url); snack(t('linkCopied')); } catch (e) { snack(url); }
  }

  /* ---------- swipe (shop) ---------- */
  // Right: got it (or put back). Left: not there (or there after all).
  function setMissing(id) {
    const it = findItem(id);
    if (!it || it.status === 'done') return;
    const target = it.status === 'missing' ? 'open' : 'missing';
    change(id, 'status', target);
    snack(target === 'missing' ? t('missingSnack', it.item) : t('backOnList', it.item), t('undo'), () => change(id, 'status', it.status));
  }

  function bindSwipe() {
    const main = $('#main');
    let s = null;
    let swallowClick = false;
    const reset = (row, li) => {
      row.style.transition = 'transform .2s';
      row.style.transform = '';
      setTimeout(() => { row.style.transition = ''; li.classList.remove('swipe-r', 'swipe-l', 'armed'); }, 200);
    };
    main.addEventListener('pointerdown', (e) => {
      if (S.view !== 'shop' || e.button > 0) return;
      const li = e.target.closest('li.swipeable');
      if (!li) return;
      s = { li, row: li.querySelector('.row'), x: e.clientX, y: e.clientY, id: e.pointerId, active: false, armed: false };
    });
    main.addEventListener('pointermove', (e) => {
      if (!s || e.pointerId !== s.id) return;
      let dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (!s.active) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { s = null; return; } // scrolling
        if (Math.abs(dx) < 12) return;
        s.active = true;
        try { s.li.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
      if (dx < 0 && !s.li.querySelector('.swipe-left')) dx = 0;
      s.dx = dx;
      s.row.style.transform = `translateX(${dx}px)`;
      s.li.classList.toggle('swipe-r', dx > 0);
      s.li.classList.toggle('swipe-l', dx < 0);
      const armed = Math.abs(dx) > Math.max(80, s.li.offsetWidth * 0.3);
      if (armed && !s.armed) buzz(35);
      s.armed = armed;
      s.li.classList.toggle('armed', armed);
    });
    const end = (e) => {
      if (!s || e.pointerId !== s.id) return;
      const { li, row, active, armed, dx } = s;
      s = null;
      if (!active) return;
      swallowClick = true; // the browser sends a click straight after; ignore just that one
      setTimeout(() => { swallowClick = false; }, 60);
      reset(row, li);
      if (!armed || e.type === 'pointercancel') return;
      const id = row.dataset.id;
      if (dx > 0) tick(id, row); else setMissing(id);
    };
    main.addEventListener('pointerup', end);
    main.addEventListener('pointercancel', end);
    // A swipe must not also count as a tap on the row.
    main.addEventListener('click', (e) => {
      if (swallowClick) { swallowClick = false; e.stopPropagation(); e.preventDefault(); }
    }, true);
  }

  /* ---------- tour ---------- */
  const TOUR_KEY = 'spesa.tour';
  function showTour() {
    let n = 0;
    const el = document.createElement('div');
    el.id = 'tour';
    el.className = 'tour';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    const done = () => { localStorage.setItem(TOUR_KEY, '1'); el.remove(); };
    const draw = () => {
      const steps = t('tour');
      const st = steps[n];
      const last = n === steps.length - 1;
      el.innerHTML = `<div class="tour-card">
        ${last ? '' : `<button class="tour-skip" data-tour="skip">${t('tourSkip')}</button>`}
        <div class="tour-emoji" aria-hidden="true">${st.e}</div>
        <h2>${esc(st.h)}</h2>
        <p>${esc(st.p)}</p>
        <div class="tour-dots" aria-label="${esc(t('tourStep', n + 1, steps.length))}">${steps.map((x, k) => `<span class="${k === n ? 'on' : ''}"></span>`).join('')}</div>
        <div class="tour-actions">
          ${n ? `<button class="btn text" data-tour="back">${icon('back')}${t('tourBack')}</button>` : '<span></span>'}
          <button class="btn filled" data-tour="next">${last ? t('tourEnd') : t('tourNext')}</button>
        </div></div>`;
      el.querySelector('[data-tour="next"]').focus();
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tour]');
      if (!b) return;
      if (b.dataset.tour === 'skip') return done();
      if (b.dataset.tour === 'back') { n = Math.max(0, n - 1); return draw(); }
      if (n === t('tour').length - 1) return done();
      n++; draw();
    });
    document.body.appendChild(el);
    draw();
  }

  /* ---------- snackbar ---------- */
  let snackTimer = null;
  function snack(text, actionLabel, action) {
    const el = $('#snackbar');
    el.innerHTML = `<span>${esc(text)}</span>` + (actionLabel ? `<button>${esc(actionLabel)}</button>` : '');
    el.classList.add('show');
    const btn = el.querySelector('button');
    if (btn) btn.onclick = () => { el.classList.remove('show'); action(); };
    clearTimeout(snackTimer);
    snackTimer = setTimeout(() => el.classList.remove('show'), actionLabel ? 5000 : 3500);
  }

  /* ---------- sign-in (Google Identity Services) ---------- */
  function loadGsi() {
    return new Promise((resolve, reject) => {
      if (self.google && google.accounts && google.accounts.id) return resolve();
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error('gsi_load'));
      document.head.appendChild(s);
    });
  }

  async function showSignin(message) {
    renderStatic();
    $('#app').hidden = true;
    $('#signin').hidden = false;
    const msg = $('#signinMsg');
    msg.className = 'signin-msg' + (message ? ' err' : '');
    msg.textContent = message || '';
    if (!CFG.API_URL || !CFG.GOOGLE_CLIENT_ID) {
      msg.className = 'signin-msg err';
      msg.textContent = t('notConfigured');
      return;
    }
    if (!navigator.onLine) {
      msg.textContent = t('firstOnline');
      window.addEventListener('online', () => showSignin(message), { once: true });
      return;
    }
    try {
      await loadGsi();
    } catch (e) {
      msg.textContent = t('gsiErr');
      return;
    }
    google.accounts.id.initialize({
      client_id: CFG.GOOGLE_CLIENT_ID,
      callback: onCredential,
      auto_select: true,
      itp_support: true,
      use_fedcm_for_prompt: true
    });
    google.accounts.id.renderButton($('#gsiButton'), {
      theme: 'filled_blue', size: 'large', shape: 'pill', text: 'continue_with', locale: t('gsi'), width: 280
    });
    google.accounts.id.prompt();
  }

  async function onCredential(resp) {
    const msg = $('#signinMsg');
    msg.className = 'signin-msg';
    msg.textContent = t('signingIn');
    try {
      const r = await api({ action: 'login', idToken: resp.credential });
      if (!r.ok) {
        msg.className = 'signin-msg err';
        msg.textContent = r.error === 'not_allowed'
          ? t('notAllowed', r.email)
          : t('loginFail', r.error);
        return;
      }
      await kvSet('session', { token: r.session, user: r.user });
      await kvDel('authError');
      await start();
    } catch (e) {
      msg.className = 'signin-msg err';
      msg.textContent = t('serverErr');
    }
  }

  /* ---------- events ---------- */
  function bind() {
    $('#main').addEventListener('click', (e) => {
      const go = e.target.closest('[data-go]');
      if (go) return setView(go.dataset.go);
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const row = b.closest('.row');
      const id = row && row.dataset.id;
      switch (b.dataset.act) {
        case 'tick': return tick(id, row);
        case 'toggle': return catalogueToggle(id);
        case 'edit': return editSheet(id);
        case 'cart': S.cartOpen = !S.cartOpen; return render();
        case 'aisle': return toggleAisle(b.dataset.aisle);
        case 'new': return newItemSheet(b.dataset.name);
        case 'restore': return restore(S.history[Number(b.dataset.n)]);
        case 'clear-search': S.search = ''; S.focusSearch = true; return render();
      }
    });
    $('#main').addEventListener('input', (e) => {
      if (e.target.id !== 'searchInput') return;
      S.search = e.target.value;
      render();
    });
    document.querySelectorAll('.nav-item').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
    $('#fab').addEventListener('click', () => newItemSheet(S.search.trim()));
    $('#syncBtn').addEventListener('click', () => runSync());
    $('#avatarBtn').addEventListener('click', accountSheet);
    $('#settingsBtn').addEventListener('click', settingsSheet);
    $('#scrim').addEventListener('click', () => closeSheet());
    window.addEventListener('popstate', () => closeSheet(true));
    window.addEventListener('online', () => { S.online = true; renderBar(); runSync(); });
    window.addEventListener('offline', () => { S.online = false; renderBar(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) runSync(); });
    window.addEventListener('scroll', () => $('.topbar').classList.toggle('scrolled', window.scrollY > 4), { passive: true });
    // Pull in others' changes every 30 seconds while the app is open.
    setInterval(() => { if (!document.hidden && navigator.onLine && S.session) runSync(); }, 30000);
    if ('BroadcastChannel' in self) {
      new BroadcastChannel('spesa').onmessage = async (e) => {
        if (e.data && e.data.type === 'synced') { await loadLocal(); render(); }
      };
    }
  }

  function setView(v) {
    if (S.view === v) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    S.view = v;
    S.cartOpen = false;
    history.replaceState(null, '', v === 'shop' ? location.pathname : '#' + v);
    render();
    window.scrollTo(0, 0);
  }

  /* ---------- start ---------- */
  async function start() {
    await loadLocal();
    if (!S.session || S.authError) return showSignin(S.authError ? t('authExpired') : '');
    $('#signin').hidden = true;
    $('#app').hidden = false;
    render();
    runSync();
    if (!localStorage.getItem(TOUR_KEY) && !document.getElementById('tour')) showTour();
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  const hash = location.hash.slice(1);
  if (['shop', 'catalogue', 'history'].includes(hash)) S.view = hash;
  bind();
  bindSwipe();
  start();
})();
