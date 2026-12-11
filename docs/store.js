// Local storage and sync, shared by the page and the service worker.
// Everything lives in IndexedDB so the service worker can finish a sync
// in the background (Background Sync) after the app has been closed.
(function (g) {
  const DB_NAME = 'spesa';
  const STORE = 'kv';
  let dbPromise;

  function db() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbPromise;
  }

  async function kvGet(key) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const req = d.transaction(STORE).objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function kvSet(key, value) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function kvDel(key) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Serialise queue changes between the page and the service worker.
  function withLock(name, fn) {
    if (g.navigator && g.navigator.locks) return g.navigator.locks.request(name, fn);
    return fn();
  }

  const channel = 'BroadcastChannel' in g ? new BroadcastChannel('spesa') : null;
  function broadcast(msg) {
    if (channel) channel.postMessage(msg);
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // Add a change to the outbox. A not-yet-sent change of the same kind to the
  // same item is replaced (keeping its original prev/base), so tapping
  // tick/untick five times sends one change, not five.
  async function enqueue(op) {
    return withLock('spesa-queue', async () => {
      const queue = (await kvGet('queue')) || [];
      op.opId = newId();
      op.at = new Date().toISOString();
      if (op.type !== 'add') {
        const i = queue.findIndex((o) => o.type === op.type && o.id === op.id);
        if (i !== -1) {
          op.prev = queue[i].prev;
          op.base = queue[i].base;
          queue.splice(i, 1);
        }
      }
      queue.push(op);
      await kvSet('queue', queue);
      return queue;
    });
  }

  async function api(body) {
    const url = g.SPESA_CONFIG && g.SPESA_CONFIG.API_URL;
    if (!url) throw new Error('not_configured');
    // text/plain avoids a CORS preflight, which Apps Script cannot answer.
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      redirect: 'follow'
    });
    if (!res.ok) throw new Error('http_' + res.status);
    return res.json();
  }

  let inFlight = null;

  // Send queued changes and fetch the latest list. Safe to call often.
  function syncNow() {
    if (inFlight) return inFlight;
    inFlight = withLock('spesa-sync', doSync).finally(() => { inFlight = null; });
    return inFlight;
  }

  async function doSync() {
    const session = await kvGet('session');
    if (!session) return { skipped: 'signed_out' };
    const sent = (await kvGet('queue')) || [];
    broadcast({ type: 'sync-start' });
    let data;
    try {
      data = await api({ action: 'sync', session: session.token, ops: sent });
    } catch (err) {
      broadcast({ type: 'sync-error', error: String(err.message || err) });
      throw err;
    }
    if (!data.ok) {
      if (data.error === 'auth') await kvSet('authError', true);
      broadcast({ type: 'sync-error', error: data.error });
      throw new Error(data.error);
    }
    const done = new Set(data.applied.concat(data.rejected.map((r) => r.opId)));
    await withLock('spesa-queue', async () => {
      let queue = (await kvGet('queue')) || [];
      queue = queue.filter((o) => !done.has(o.opId));
      // Changes made to a new item before it had a real id.
      queue.forEach((o) => {
        if (o.id && data.idMap[o.id]) o.id = data.idMap[o.id];
      });
      await kvSet('queue', queue);
    });
    await kvSet('items', data.items);
    await kvSet('history', data.history);
    await kvSet('lastSync', Date.now());
    await kvDel('authError');
    const rejected = data.rejected.filter((r) => r.reason === 'ticked_wins' || r.reason === 'newer_change');
    broadcast({ type: 'synced', rejected: rejected.length });
    return { ok: true, rejected: rejected.length };
  }

  g.SpesaStore = { kvGet, kvSet, kvDel, enqueue, syncNow, api, newId, withLock };
})(self);
