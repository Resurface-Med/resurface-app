/**
 * Offline (2026-10-19): what the app keeps on the device so it works with no
 * connection.
 *
 * Two things, in IndexedDB rather than localStorage — a few thousand
 * questions is megabytes, past what localStorage reliably holds:
 *
 *   snapshots  everything loadAll returns, for the signed-in account, kept up
 *              to date with what you do (App.jsx saves it as the state
 *              changes), so the app opens from it at once and works from it
 *              when the server cannot be reached.
 *   images     question images, which live in a private bucket behind links
 *              that expire — so the image itself is kept, not the link.
 *
 * This is the one deliberate exception to "the browser holds nothing": the
 * server is still the truth. This copy is only ever read into the screen and
 * never written back over the server; what you do offline reaches the server
 * through the write queue (lib/remote), as before. One account's copy at a
 * time, and all of it is wiped on sign-out.
 *
 * Every call fails soft: no IndexedDB (a private window in some browsers,
 * storage full) means no offline copy, never a broken app.
 */
const DB = "resurface-offline";
const VERSION = 2;
export const SNAPSHOT_VERSION = 1;

let dbPromise = null;
function db() {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("no indexedDB"));
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains("snapshots")) d.createObjectStore("snapshots");
        if (!d.objectStoreNames.contains("images")) d.createObjectStore("images");
        /* The featured decks as downloaded (2026-10-29): public, the same for
           everyone, so kept across sign-out and shared by every account. */
        if (!d.objectStoreNames.contains("shared")) d.createObjectStore("shared");
      };
      req.onsuccess = () => {
        const d = req.result;
        /* Another tab upgrading the database closes this connection. */
        d.onversionchange = () => { d.close(); dbPromise = null; };
        resolve(d);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error("blocked"));
    }).catch(e => { dbPromise = null; throw e; });
  }
  return dbPromise;
}

function run(store, mode, fn) {
  return db().then(d => new Promise((resolve, reject) => {
    const tx = d.transaction(store, mode);
    let out;
    Promise.resolve(fn(tx.objectStore(store))).then(r => { out = r; });
    tx.oncomplete = () => resolve(out);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}
const req2p = r => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });

/* ── Snapshots ─────────────────────────────────────────────────────── */

export async function readSnapshot(userId) {
  if (!userId) return null;
  try {
    const row = await run("snapshots", "readonly", s => req2p(s.get(userId)));
    if (!row || row.v !== SNAPSHOT_VERSION || row.userId !== userId || !row.data) return null;
    return row;
  } catch { return null; }
}

/* Only one account's copy is ever kept: saving yours removes any other. */
export async function saveSnapshot(userId, data) {
  if (!userId || !data) return false;
  try {
    await run("snapshots", "readwrite", async s => {
      const keys = await req2p(s.getAllKeys());
      for (const k of keys) if (k !== userId) s.delete(k);
      s.put({ v: SNAPSHOT_VERSION, userId, savedAt: Date.now(), data }, userId);
    });
    return true;
  } catch { return false; }
}

/* Admin's last data (2026-11-22), so the tab opens on it at once while it
   refreshes. In the snapshots store, which sign-out wipes: it holds every
   account's email address. */
export async function readAdminCopy(userId) {
  if (!userId) return null;
  try { return (await run("snapshots", "readonly", s => req2p(s.get(`admin:${userId}`))))?.data ?? null; }
  catch { return null; }
}

export async function saveAdminCopy(userId, data) {
  if (!userId || !data) return false;
  try { await run("snapshots", "readwrite", s => { s.put({ data, at: Date.now() }, `admin:${userId}`); }); return true; }
  catch { return false; }
}

/* The notes list, titles only (2026-12-16). Same store as Admin, so sign-out
   wipes it. `at` is kept as passed so a tick does not look like a fresh fetch. */
export async function readNotesCopy(userId) {
  if (!userId) return null;
  try {
    const row = await run("snapshots", "readonly", s => req2p(s.get(`notes:${userId}`)));
    if (!row?.data) return null;
    return { rows: row.data, at: row.at || 0 };
  } catch { return null; }
}

export async function saveNotesCopy(userId, rows, at = Date.now()) {
  if (!userId || !rows) return false;
  try { await run("snapshots", "readwrite", s => { s.put({ data: rows, at }, `notes:${userId}`); }); return true; }
  catch { return false; }
}

/* ── Featured decks ───────────────────────────────────────────────── */

export async function readBundle() {
  try { return (await run("shared", "readonly", s => req2p(s.get("featured")))) ?? null; }
  catch { return null; }
}

export async function saveBundle(bundle) {
  if (!bundle) return false;
  try { await run("shared", "readwrite", s => { s.put(bundle, "featured"); }); return true; }
  catch { return false; }
}

/* The bundle's pieces (0099): each root's shard, { root, hash, body },
   under "shard:<root>". The "featured" key then holds only the list of
   pieces ({ manifest: true, version, parts }), not the whole bundle a
   second time. */
export async function readShard(root) {
  try { return (await run("shared", "readonly", s => req2p(s.get(`shard:${root}`)))) ?? null; }
  catch { return null; }
}

export async function saveShard(shard) {
  if (!shard?.root) return false;
  try { await run("shared", "readwrite", s => { s.put(shard, `shard:${shard.root}`); }); return true; }
  catch { return false; }
}

/** Drops kept shards of roots no longer listed. */
export async function pruneShards(keepRoots) {
  const keep = new Set((keepRoots ?? []).map(r => `shard:${r}`));
  try {
    await run("shared", "readwrite", async s => {
      const keys = await req2p(s.getAllKeys());
      for (const k of keys) if (typeof k === "string" && k.startsWith("shard:") && !keep.has(k)) s.delete(k);
    });
  } catch { /* kept as they were */ }
}

/* ── Question images ───────────────────────────────────────────────── */

export async function readImage(path) {
  try { return (await run("images", "readonly", s => req2p(s.get(path))))?.blob ?? null; }
  catch { return null; }
}

export async function hasImage(path) {
  try { return (await run("images", "readonly", s => req2p(s.count(path)))) > 0; }
  catch { return false; }
}

/* Cap offline image cache: oldest by `at` go first once over the limit. */
const IMAGE_MAX = 250;

export async function saveImage(path, blob) {
  try {
    await run("images", "readwrite", async s => {
      s.put({ blob, at: Date.now() }, path);
      const keys = await req2p(s.getAllKeys());
      if (keys.length <= IMAGE_MAX) return;
      const rows = await Promise.all(keys.map(async k => ({ k, at: (await req2p(s.get(k)))?.at ?? 0 })));
      rows.sort((a, b) => a.at - b.at);
      for (const row of rows.slice(0, rows.length - IMAGE_MAX)) s.delete(row.k);
    });
    return true;
  } catch { return false; }
}

export async function deleteImage(path) {
  try { await run("images", "readwrite", s => { s.delete(path); }); } catch { /* nothing kept */ }
}

/** Drops kept images not in the active set (after a study-deck prefetch). */
export async function pruneImages(keepPaths) {
  const keep = new Set(keepPaths ?? []);
  try {
    await run("images", "readwrite", async s => {
      const keys = await req2p(s.getAllKeys());
      for (const k of keys) if (!keep.has(k)) s.delete(k);
    });
  } catch { /* kept as they were */ }
}

/* ── Sign-out ──────────────────────────────────────────────────────── */

export async function clearOffline() {
  try {
    const { clearLocalImageUrls } = await import("./questionImage.js");
    clearLocalImageUrls();
  } catch { /* circular / unavailable */ }
  try {
    await run("snapshots", "readwrite", s => { s.clear(); });
    await run("images", "readwrite", s => { s.clear(); });
  } catch { /* nothing kept */ }
}
