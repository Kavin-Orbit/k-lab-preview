// K-Lab local-first storage (spec section 6). IndexedDB on the device only; no accounts, no network.
// Backup = one JSON file; restore replaces local data after validation and migration.

export const DB_NAME = 'klab';
export const SCHEMA = 1;              // bump when the stored data format changes; add a migration below
export const STORES = ['experiments', 'notes', 'settings', 'progress'];

/** Migrations transform a backup's data object from schema n to n+1. */
export const MIGRATIONS = {
  // 0 → 1: pre-release format had experiments without timestamps and no 'progress' store
  0: d => ({
    ...d,
    experiments: (d.experiments || []).map(e => ({ createdAt: e.createdAt || 0, ...e })),
    progress: d.progress || []
  })
};

let idb = typeof indexedDB !== 'undefined' ? indexedDB : null;
export const _useIDB = impl => { idb = impl; }; // for automated tests

function open() {
  return new Promise((res, rej) => {
    const r = idb.open(DB_NAME, SCHEMA);
    r.onupgradeneeded = () => { const db = r.result; for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx(store, mode, fn) {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode), s = t.objectStore(store); let out;
    Promise.resolve(fn(s)).then(v => { out = v; });
    t.oncomplete = () => { db.close(); res(out); }; t.onerror = () => { db.close(); rej(t.error); };
  });
}
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

let beforeSave = null;
/** The app registers a hook that adds graph data and a thumbnail to each saved experiment. */
export const setBeforeSave = f => { beforeSave = f; };
export const put = (store, item) => { if (store === 'experiments' && beforeSave) { try { item = { ...item, ...beforeSave(item) }; } catch (e) { } } return tx(store, 'readwrite', s => req(s.put(item))); };
export const get = (store, id) => tx(store, 'readonly', s => req(s.get(id)));
export const all = store => tx(store, 'readonly', s => req(s.getAll()));
export const del = (store, id) => tx(store, 'readwrite', s => req(s.delete(id)));
export const clear = store => tx(store, 'readwrite', s => req(s.clear()));

/** Export everything as a single backup object (stringify to save as a file). */
export async function exportBackup(appVersion) {
  const data = {};
  for (const s of STORES) data[s] = await all(s);
  return { app: 'K-Lab', appVersion, schema: SCHEMA, exportedAt: new Date().toISOString(), data };
}

/** Validate, migrate and restore a backup object. Replaces all local data. Returns item counts. */
export async function restoreBackup(backup) {
  if (!backup || backup.app !== 'K-Lab' || typeof backup.schema !== 'number' || typeof backup.data !== 'object')
    throw new Error('This file is not a K-Lab backup.');
  if (backup.schema > SCHEMA) throw new Error('This backup is from a newer version of K-Lab. Update the app first.');
  let data = backup.data;
  for (let v = backup.schema; v < SCHEMA; v++) data = MIGRATIONS[v](data);
  const counts = {};
  for (const s of STORES) {
    await clear(s);
    const items = Array.isArray(data[s]) ? data[s] : [];
    for (const it of items) await put(s, it);
    counts[s] = items.length;
  }
  return counts;
}

/** Ask the browser not to evict K-Lab's data (best effort). */
export async function requestPersistence() {
  try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) { }
  return false;
}
