/*
 * Opaline - persistence. Everything lives in chrome.storage.local; when sync is on, the same data is
 * mirrored into chrome.storage.sync split into chunks below the 8 KB per-item quota.
 * Uploaded wallpapers live in IndexedDB (never synced).
 */
(function (root) {
  'use strict';

  const KEYS = ['settings', 'folders', 'widgets'];
  const CHUNK = 7000; // characters; sync limits each item to 8192 bytes including the key

  /** { key: obj } -> flat items { key#n: 'part', key#count: n } */
  function toChunks(key, obj) {
    const json = JSON.stringify(obj);
    const out = {}; let n = 0;
    for (let i = 0; i < json.length; i += CHUNK) out[`${key}#${n++}`] = json.slice(i, i + CHUNK);
    out[`${key}#count`] = n;
    return out;
  }
  function fromChunks(key, items) {
    const n = items[`${key}#count`];
    if (!Number.isInteger(n) || n < 1) return undefined;
    let json = '';
    for (let i = 0; i < n; i++) { const part = items[`${key}#${i}`]; if (typeof part !== 'string') return undefined; json += part; }
    try { return JSON.parse(json); } catch (e) { return undefined; }
  }
  /** Keys left over from a previous, longer value. */
  function staleChunkKeys(key, items, newCount) {
    return Object.keys(items).filter((k) => k.startsWith(key + '#') && k !== key + '#count' && Number(k.split('#')[1]) >= newCount);
  }
  function byteSize(items) { return Object.entries(items).reduce((a, [k, v]) => a + k.length + JSON.stringify(v).length, 0); }

  /** Pick the newer of local and synced copies, by updatedAt. */
  function newer(a, b) {
    if (!a) return b; if (!b) return a;
    return (b.updatedAt || 0) > (a.updatedAt || 0) ? b : a;
  }

  function createStore(chromeApi) {
    const local = chromeApi && chromeApi.storage && chromeApi.storage.local;
    const sync = chromeApi && chromeApi.storage && chromeApi.storage.sync;
    const mem = {};
    const getLocal = async (keys) => (local ? local.get(keys) : Object.fromEntries(keys.filter((k) => k in mem).map((k) => [k, mem[k]])));
    const setLocal = async (obj) => (local ? local.set(obj) : Object.assign(mem, obj));
    const timers = {};

    async function load() {
      const data = await getLocal(KEYS);
      const syncOn = data.settings && data.settings.syncEnabled;
      if (syncOn && sync) {
        try {
          const items = await sync.get(null);
          KEYS.forEach((k) => { const remote = fromChunks(k, items); if (remote) data[k] = newer(data[k], remote); });
        } catch (e) { /* offline or quota: keep local */ }
      }
      return data;
    }
    async function pushSync(key, value) {
      if (!sync) return { ok: false, error: 'Sync is not available in this browser.' };
      const chunks = toChunks(key, value);
      if (byteSize(chunks) > 90000) return { ok: false, error: 'Too much data to sync (browser sync allows about 100 KB).' };
      try {
        const existing = await sync.get(null);
        const stale = staleChunkKeys(key, existing, chunks[key + '#count']);
        await sync.set(chunks);
        if (stale.length) await sync.remove(stale);
        return { ok: true };
      } catch (e) { return { ok: false, error: String(e.message || e) }; }
    }
    /** Debounced save; also mirrors to sync when enabled. */
    function save(key, value, syncEnabled, delay = 300) {
      clearTimeout(timers[key]);
      return new Promise((resolve) => {
        timers[key] = setTimeout(async () => {
          if (typeof globalThis !== 'undefined' && globalThis.OpalErasing) return resolve({ ok: true });
          await setLocal({ [key]: value });
          const r = syncEnabled ? await pushSync(key, value) : { ok: true };
          resolve(r);
        }, delay);
      });
    }
    async function pushAll(data) { const res = []; for (const k of KEYS) if (data[k]) res.push(await pushSync(k, data[k])); return res.find((r) => !r.ok) || { ok: true }; }
    async function clearSync() { if (sync) await sync.clear(); }
    return { load, save, pushAll, clearSync, getLocal, setLocal };
  }

  // ---------------------------------------------------------------- wallpaper (IndexedDB)
  const DB = 'opaline'; const STORE = 'images';
  function idb() {
    return new Promise((resolve, reject) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
    });
  }
  async function putImage(id, blob) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(blob, id); tx.oncomplete = () => res(id); tx.onerror = () => rej(tx.error); }); }
  async function getImage(id) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction(STORE, 'readonly'); const q = tx.objectStore(STORE).get(id); q.onsuccess = () => res(q.result || null); q.onerror = () => rej(q.error); }); }
  async function deleteImage(id) { const db = await idb(); return new Promise((res) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete(id); tx.oncomplete = () => res(); }); }

  const api = { KEYS, CHUNK, toChunks, fromChunks, staleChunkKeys, byteSize, newer, createStore, putImage, getImage, deleteImage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpalStore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
