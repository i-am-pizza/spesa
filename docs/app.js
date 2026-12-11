/* Spesa app: offline-first shopping list. Plain JS, no build step. */
(function () {
  'use strict';
  const { kvGet, kvSet, kvDel, enqueue, syncNow, api, newId } = self.SpesaStore;
  const CFG = self.SPESA_CONFIG || {};
  const CART_HOURS = 12; // ticked within this time = "in the trolley" for this shop

  /* ---------- icons (Material Symbols paths) ---------- */
  const P = {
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
    shopFolded: new Set(readSet('spesa.shopFolded')), catOpen: new Set(readSet('spesa.catOpen'))
  };
  function readSet(key) {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; }
  }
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
      snack(`${existing.item} è già nel catalogo: rimesso in lista`);
      return;
    }
    S.queue = await enqueue({ type: 'add', tempId: 'tmp-' + newId(), item: fields.item, aisle: fields.aisle, qty: fields.qty, note: fields.note });
    render();
    scheduleSync();
    snack(`${fields.item} aggiunto`);
  }

  function tick(id, rowEl) {
    const it = findItem(id);
    if (!it) return;
    const target = it.status === 'done' ? 'open' : 'done';
    if (navigator.vibrate) navigator.vibrate(12);
    const commit = () => {
      change(id, 'status', target);
      const left = viewItems().filter((i) => i.aisle === it.aisle && i.status !== 'done' && String(i.id) !== String(id)).length;
      const msg = target === 'done'
        ? (left ? `${it.item}: preso` : `✓ ${splitAisle(it.aisle)[1]} finita!`)
        : `${it.item}: di nuovo da comprare`;
      snack(msg, 'Annulla', () => change(id, 'status', it.status));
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
    if (navigator.vibrate) navigator.vibrate(8);
    change(id, 'status', target);
    snack(target === 'open' ? `${it.item}: in lista` : `${it.item}: tolto dalla lista`, 'Annulla', () => change(id, 'status', it.status));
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
      if (r && r.rejected) snack(r.rejected === 1 ? 'Una modifica è stata superata da una più recente' : `${r.rejected} modifiche superate da altre più recenti`);
    } catch (err) {
      S.syncError = String(err.message || err);
    }
    S.syncing = false;
    await loadLocal();
    if (S.authError) return showSignin('Accesso scaduto o revocato. Accedi di nuovo: le modifiche in attesa non vanno perse.');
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
    renderBar();
    renderNav();
    const main = $('#main');
    if (S.view === 'shop') main.innerHTML = shopView();
    else if (S.view === 'catalogue') main.innerHTML = catalogueView();
    else main.innerHTML = historyView();
    const fab = $('#fab');
    fab.hidden = S.view !== 'catalogue';
    fab.innerHTML = icon('add') + '<span>Nuovo</span>';
    if (S.view === 'catalogue') {
      const input = $('#searchInput');
      if (input && document.activeElement !== input && S.focusSearch) { input.focus(); S.focusSearch = false; }
    }
  }

  function renderBar() {
    const items = viewItems();
    const needed = items.filter((i) => i.status !== 'done').length;
    const cart = items.filter(inCart).length;
    $('#title').textContent = { shop: 'Spesa', catalogue: 'Catalogo', history: 'Storico' }[S.view];
    $('#subtitle').textContent =
      S.view === 'shop' ? (needed ? `${needed} da comprare${cart ? ` · ${cart} nel carrello` : ''}` : 'Tutto fatto')
        : S.view === 'catalogue' ? `${items.length} prodotti · ${needed} in lista`
          : 'Chi ha cambiato cosa';

    const btn = $('#syncBtn');
    const pending = S.queue.length;
    let ic = 'cloudDone', label = 'Sincronizzato';
    if (!navigator.onLine) { ic = 'cloudOff'; label = 'Offline: le modifiche restano sul telefono'; }
    else if (S.syncing) { ic = 'sync'; label = 'Sincronizzazione in corso'; }
    else if (pending) { ic = 'cloudUp'; label = `${pending} modifiche da inviare`; }
    else if (S.syncError) { ic = 'cloudOff'; label = 'Errore di sincronizzazione'; }
    btn.innerHTML = icon(ic) + (pending ? `<span class="badge">${pending}</span>` : '');
    btn.classList.toggle('spin', S.syncing);
    btn.setAttribute('aria-label', label);
    btn.title = label;
    $('#avatarBtn').textContent = (me() || '?').charAt(0).toUpperCase();
  }

  function renderNav() {
    const needed = viewItems().filter((i) => i.status !== 'done').length;
    const defs = { shop: ['cart', 'Spesa'], catalogue: ['list', 'Catalogo'], history: ['history', 'Storico'] };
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
    return m ? [m[1], m[2]] : ['🛒', a || 'Altro'];
  }
  const aisleIndex = (a) => Math.max(0, aisles(S.items).indexOf(a)) % 6;

  // Collapsed aisles. Shop: open unless folded. Catalogue: folded unless opened.
  function isFolded(a) {
    if (S.view === 'catalogue' && norm(S.search)) return false;
    return S.view === 'catalogue' ? !S.catOpen.has(a) : S.shopFolded.has(a);
  }
  function toggleAisle(a) {
    const set = S.view === 'catalogue' ? S.catOpen : S.shopFolded;
    if (set.has(a)) set.delete(a); else set.add(a);
    try {
      localStorage.setItem('spesa.shopFolded', JSON.stringify([...S.shopFolded]));
      localStorage.setItem('spesa.catOpen', JSON.stringify([...S.catOpen]));
    } catch (e) { /* private mode: fine */ }
    render();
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
    const inner = i.qty ? `<span class="qty"><span class="qty-num">${esc(i.qty)}</span><span class="qty-x">pz</span></span>` : `<span class="qty-none">${icon('more')}</span>`;
    return `<button class="row-qty" data-act="edit" aria-label="${i.note ? 'Leggi la nota, quantità' : 'Quantità e nota'}: ${esc(i.item)}">${inner}</button>`;
  }

  function rowText(i) {
    return `<span class="row-text"><span class="name">${esc(i.item)}${i.note ? `<span class="note-flag" title="C'è una nota">${icon('note')}</span>` : ''}${i.pending ? '<span class="pending-dot" title="Da inviare"></span>' : ''}</span>

      ${i.status === 'missing' ? `<span class="chip">${icon('block')}Non c'era</span>` : ''}</span>`;
  }

  function shopRow(i) {
    const cls = ['row', i.status === 'done' ? 'is-done' : '', i.status === 'missing' ? 'is-missing' : ''].join(' ');
    return `<li><div class="${cls}" data-id="${esc(i.id)}">
      <button class="row-main" data-act="tick" aria-pressed="${i.status === 'done'}" aria-label="${esc(i.item)}${i.status === 'done' ? ', preso' : ''}">
        <span class="check">${icon('check')}</span>${rowText(i)}
      </button>${qtyCell(i)}</div></li>`;
  }

  function shopView() {
    const items = viewItems();
    const needed = items.filter((i) => i.status !== 'done');
    const cart = items.filter(inCart);
    if (!S.items.length && !S.queue.length) {
      return `<div class="empty"><div class="big">🛒</div><h2>Caricamento…</h2><p>${S.syncError ? 'Non riesco a raggiungere il foglio. Riprova quando c\'è segnale.' : 'Scarico la lista per la prima volta.'}</p></div>`;
    }
    const total = needed.length + cart.length;
    let html = total ? `<div class="progress" aria-hidden="true"><div style="width:${Math.round((cart.length / total) * 100)}%"></div></div>` : '';
    if (!needed.length) {
      html += `<div class="empty"><div class="big">🎉</div><h2>Tutto preso!</h2><p>Niente da comprare. Aggiungi prodotti dal Catalogo.</p>
        <button class="btn tonal" data-go="catalogue">${icon('list')}Apri il Catalogo</button></div>`;
    }
    for (const a of aisles(needed)) {
      const rows = needed.filter((i) => i.aisle === a);
      rows.sort((x, y) => (x.status === 'missing') - (y.status === 'missing'));
      html += `<section class="aisle c${aisleIndex(a)} ${isFolded(a) ? 'folded' : ''}">${aisleHead(a, `<span class="count">${rows.length}</span>`)}
        <ul class="rows">${rows.map(shopRow).join('')}</ul></section>`;
    }
    if (cart.length) {
      html += `<button class="cart-toggle ${S.cartOpen ? 'open' : ''}" data-act="cart">${icon('cart')}<span>Nel carrello (${cart.length})</span>${icon('expand')}</button>`;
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
      <input id="searchInput" type="search" placeholder="Cerca o aggiungi" value="${esc(S.search)}" autocomplete="off" enterkeyhint="search" aria-label="Cerca">
      ${S.search ? `<button class="clear" data-act="clear-search" aria-label="Cancella">${icon('close')}</button>` : ''}</label></div>`;
    if (q && !items.some((i) => norm(i.item) === q)) {
      html += `<div class="card"><button class="btn tonal block" data-act="new" data-name="${esc(S.search.trim())}">${icon('add')}Aggiungi «${esc(S.search.trim())}»</button></div>`;
    }
    if (!match.length && !q) html += `<div class="empty"><div class="big">📋</div><h2>Catalogo vuoto</h2></div>`;
    html += '<div class="cat">';
    for (const a of aisles(match)) {
      const rows = match.filter((i) => i.aisle === a);
      const inList = rows.filter((i) => i.status !== 'done').length;
      const count = inList ? `<span class="count">${inList} in lista</span>` : '';
      html += `<section class="aisle c${aisleIndex(a)} ${isFolded(a) ? 'folded' : ''}">${aisleHead(a, count)}<ul class="rows">` +
        rows.map((i) => {
          const on = i.status !== 'done';
          return `<li><div class="row ${on ? 'in-list' : ''}" data-id="${esc(i.id)}">
            <button class="row-main" data-act="toggle" aria-pressed="${on}" aria-label="${esc(i.item)}${on ? ', in lista' : ''}">
              <span class="check">${icon(on ? 'check' : 'add')}</span>${rowText(i)}
            </button>${qtyCell(i)}</div></li>`;
        }).join('') + '</ul></section>';
    }
    return html + '</div>';
  }

  function dayLabel(d) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const day = new Date(d); day.setHours(0, 0, 0, 0);
    const diff = Math.round((today - day) / 864e5);
    if (diff === 0) return 'Oggi';
    if (diff === 1) return 'Ieri';
    return d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function historyView() {
    let html = '';
    if (S.queue.length) {
      html += `<div class="card warn">${icon('cloudUp')} ${S.queue.length === 1 ? '1 modifica' : S.queue.length + ' modifiche'} in attesa di invio. Partono da sole appena c'è segnale.</div>`;
    }
    if (!S.history.length) return html + '<div class="empty"><div class="big">🕘</div><h2>Ancora niente</h2><p>Qui vedrai chi ha spuntato o cambiato cosa.</p></div>';
    let current = '';
    let open = false;
    for (const h of S.history) {
      const d = new Date(h.time);
      const label = isNaN(d) ? '' : dayLabel(d);
      if (label !== current) {
        if (open) html += '</ul>';
        html += `<div class="day">${esc(label)}</div><ul class="hist">`;
        current = label; open = true;
      }
      const t = isNaN(d) ? '' : d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
      html += `<li><span class="who">${esc((h.user || '?').charAt(0).toUpperCase())}</span>
        <span class="what"><b>${esc(h.user)}</b> · ${esc(h.action)}<br>${esc(h.item)}${h.detail ? `<small>${esc(h.detail)}</small>` : ''}</span>
        <time>${esc(t)}</time></li>`;
    }
    if (open) html += '</ul>';
    if (S.lastSync) html += `<p class="empty" style="padding:24px">Ultimo aggiornamento: ${new Date(S.lastSync).toLocaleString('it-IT', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}</p>`;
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
      ? `<button class="btn ${it.status === 'missing' ? 'outlined' : 'warn'}" data-sheet="missing">${icon('block')}${it.status === 'missing' ? 'Invece c\'è' : 'Non c\'è'}</button>`
      : '';
    const mainBtn = it.status === 'done'
      ? `<button class="btn tonal" data-sheet="open">${icon('add')}Rimetti in lista</button>`
      : `<button class="btn filled" data-sheet="done">${icon('check')}Preso</button>`;
    openSheet(`
      <h2>${esc(it.item)}</h2>
      <div class="sub">${esc(it.aisle)}${it.updated_by ? ` · ultima modifica: ${esc(it.updated_by)}` : ''}</div>
      <div class="label">${icon('note')}Nota</div>
      <textarea id="noteInput" class="field note-field ${startNote ? 'has-note' : ''}" rows="${startNote ? 3 : 2}" placeholder="Es. solo se è buona, va bene simile…">${esc(startNote)}</textarea>
      <div class="label">Quantità</div>
      <div class="stepper">
        <button data-sheet="minus" aria-label="Meno">${icon('remove')}</button>
        <output id="qtyOut">${qty || '–'}</output>
        <button data-sheet="plus" aria-label="Più">${icon('add')}</button>
      </div>
      <div class="actions">${statusBtns}${mainBtn}</div>`,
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
        if (navigator.vibrate) navigator.vibrate(6);
        return;
      }
      if (a === 'missing') change(id, 'status', it.status === 'missing' ? 'open' : 'missing');
      if (a === 'done' || a === 'open') change(id, 'status', a);
      closeSheet();
    };
  }

  function newItemSheet(name) {
    const list = aisles(viewItems()).filter(Boolean);
    let aisle = list[0] || '';
    let qty = 0;
    openSheet(`
      <h2>Nuovo prodotto</h2>
      <div class="sub">Nome in italiano; tra parentesi il nome inglese se in negozio non è ovvio.</div>
      <input id="newName" class="field" placeholder="Es. Sovracosce di pollo (chicken thighs)" value="${esc(name || '')}" autocomplete="off" enterkeyhint="done">
      <div class="label">Corsia</div>
      <div class="chips" id="aisleChips">${list.map((a, n) => `<button data-aisle="${esc(a)}" aria-pressed="${n === 0}">${esc(a)}</button>`).join('')}</div>
      <div class="label">Quantità</div>
      <div class="stepper">
        <button data-sheet="minus" aria-label="Meno">${icon('remove')}</button>
        <output id="qtyOut">–</output>
        <button data-sheet="plus" aria-label="Più">${icon('add')}</button>
      </div>
      <div class="label">Nota</div>
      <textarea id="newNote" class="field" rows="2"></textarea>
      <div class="actions"><button class="btn text" data-sheet="cancel">Annulla</button><button class="btn filled" data-sheet="save">${icon('add')}Aggiungi alla lista</button></div>`);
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

  function accountSheet() {
    const u = (S.session && S.session.user) || {};
    const when = S.lastSync ? new Date(S.lastSync).toLocaleString('it-IT', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }) : 'mai';
    openSheet(`
      <h2>${esc(u.name || '')}</h2>
      <div class="sub">${esc(u.email || '')}<br>Ultimo aggiornamento: ${esc(when)}${S.queue.length ? ` · ${S.queue.length} modifiche in attesa` : ''}</div>
      <div class="label">Tema</div>
      <div class="segmented" role="radiogroup" aria-label="Tema">
        ${[['auto', 'Automatico'], ['light', 'Chiaro'], ['dark', 'Scuro']].map(([v, l]) =>
          `<button role="radio" data-theme-choice="${v}" aria-checked="${self.SpesaTheme.get() === v}">${l}</button>`).join('')}
      </div>
      <ul class="menu-list">
        <li><button data-sheet="sync">${icon('sync')}Aggiorna ora</button></li>
        <li><button data-sheet="logout">${icon('logout')}Esci</button></li>
      </ul>`);
    $('#sheet').onclick = async (e) => {
      const t = e.target.closest('[data-theme-choice]');
      if (t) {
        self.SpesaTheme.set(t.dataset.themeChoice);
        $('#sheet').querySelectorAll('[data-theme-choice]').forEach((x) => x.setAttribute('aria-checked', String(x === t)));
        return;
      }
      const b = e.target.closest('[data-sheet]');
      if (!b) return;
      closeSheet();
      if (b.dataset.sheet === 'sync') runSync();
      if (b.dataset.sheet === 'logout') {
        if (S.queue.length && !confirm(`Ci sono ${S.queue.length} modifiche non ancora inviate. Uscendo andranno perse. Uscire comunque?`)) return;
        const token = S.session && S.session.token;
        await kvDel('session'); await kvDel('queue'); await kvDel('items'); await kvDel('history');
        if (token && navigator.onLine) api({ action: 'logout', session: token }).catch(() => {});
        S.session = null;
        showSignin();
      }
    };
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
    $('#app').hidden = true;
    $('#signin').hidden = false;
    const msg = $('#signinMsg');
    msg.className = 'signin-msg' + (message ? ' err' : '');
    msg.textContent = message || '';
    if (!CFG.API_URL || !CFG.GOOGLE_CLIENT_ID) {
      msg.className = 'signin-msg err';
      msg.textContent = 'App non ancora configurata: manca API_URL o GOOGLE_CLIENT_ID in config.js.';
      return;
    }
    if (!navigator.onLine) {
      msg.textContent = 'Serve la connessione solo per il primo accesso.';
      window.addEventListener('online', () => showSignin(message), { once: true });
      return;
    }
    try {
      await loadGsi();
    } catch (e) {
      msg.textContent = 'Non riesco a caricare l\'accesso Google. Controlla la connessione.';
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
      theme: 'filled_blue', size: 'large', shape: 'pill', text: 'continue_with', locale: 'it', width: 280
    });
    google.accounts.id.prompt();
  }

  async function onCredential(resp) {
    const msg = $('#signinMsg');
    msg.className = 'signin-msg';
    msg.textContent = 'Accesso in corso…';
    try {
      const r = await api({ action: 'login', idToken: resp.credential });
      if (!r.ok) {
        msg.className = 'signin-msg err';
        msg.textContent = r.error === 'not_allowed'
          ? `L'account ${r.email} non ha accesso. Chiedi di condividere con te il foglio Spesa, poi riprova.`
          : 'Accesso non riuscito (' + r.error + '). Riprova.';
        return;
      }
      await kvSet('session', { token: r.session, user: r.user });
      await kvDel('authError');
      await start();
    } catch (e) {
      msg.className = 'signin-msg err';
      msg.textContent = 'Non riesco a raggiungere il server. Riprova tra poco.';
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
        case 'clear-search': S.search = ''; S.focusSearch = true; return render();
      }
    });
    $('#main').addEventListener('input', (e) => {
      if (e.target.id !== 'searchInput') return;
      S.search = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const input = $('#searchInput');
      input.focus();
      input.setSelectionRange(pos, pos);
    });
    document.querySelectorAll('.nav-item').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
    $('#fab').addEventListener('click', () => newItemSheet(S.search.trim()));
    $('#syncBtn').addEventListener('click', () => runSync());
    $('#avatarBtn').addEventListener('click', accountSheet);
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
    if (!S.session || S.authError) return showSignin(S.authError ? 'Accesso scaduto o revocato. Accedi di nuovo.' : '');
    $('#signin').hidden = true;
    $('#app').hidden = false;
    render();
    runSync();
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  const hash = location.hash.slice(1);
  if (['shop', 'catalogue', 'history'].includes(hash)) S.view = hash;
  bind();
  start();
})();
