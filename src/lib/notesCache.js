/* Notes (2026-12-16). The list and a note used to arrive only after their
   own round trip, so the tab opened blank whenever the phone was slow.
   Same shape as Admin: the last copy is shown at once and replaced when
   the server answers. The list is titles only, kept on the device. A note's
   text stays in memory, and only for the ones just opened — never the
   whole bank. */
import { supabase } from "./supabase";
import { readNotesCopy, saveNotesCopy } from "./offlineStore";

const FRESH = 60_000;
const NOTE_FRESH = 5 * 60_000;
const NOTE_CAP = 12;

let want = null;
let index = null; /* { uid, rows, at } */
let indexP = null;
let indexPUid = null;
const bodies = new Map(); /* slug -> { note, at }, oldest first */
const bodyP = new Map();

const fresh = uid => !!(index?.uid === uid && Array.isArray(index.rows) && Date.now() - index.at < FRESH);

export function cachedIndex(uid) {
  return index?.uid === uid ? index.rows : null;
}

export function cachedNote(slug) {
  return bodies.get(slug)?.note ?? null;
}

function remember(slug, note) {
  bodies.delete(slug);
  bodies.set(slug, { note, at: Date.now() });
  while (bodies.size > NOTE_CAP) bodies.delete(bodies.keys().next().value);
}

function startIndex(uid) {
  if (indexP && indexPUid === uid) return indexP;
  indexPUid = uid;
  const p = (async () => {
    const { data, error } = await supabase.rpc("notes_index");
    if (error) throw error;
    const rows = data ?? [];
    if (want === uid) {
      index = { uid, rows, at: Date.now() };
      saveNotesCopy(uid, rows);
    }
    return rows;
  })().finally(() => { if (indexP === p) indexP = null; });
  indexP = p;
  return p;
}

/* Paint whatever is already here, then the device copy, then the server
   once that copy is over a minute old. One fetch is shared. */
export function readyIndex(uid, onRows) {
  if (!uid) return Promise.resolve([]);
  want = uid;
  const have = cachedIndex(uid);
  if (have) onRows(have);
  return (async () => {
    if (!fresh(uid)) {
      const copy = await readNotesCopy(uid).catch(() => null);
      if (want === uid && copy?.rows && (!index || index.uid !== uid || (copy.at || 0) > (index.at || 0))) {
        index = { uid, rows: copy.rows, at: copy.at || 0 };
        onRows(copy.rows);
      }
    }
    if (want !== uid) return cachedIndex(uid) ?? [];
    if (fresh(uid)) return index.rows;
    const rows = await startIndex(uid);
    if (want === uid) onRows(rows);
    return rows;
  })();
}

export function warmNotes(uid) {
  if (!uid) return;
  readyIndex(uid, () => {}).catch(() => {});
}

export function loadNote(slug) {
  const hit = bodies.get(slug);
  if (hit && Date.now() - hit.at < NOTE_FRESH) return Promise.resolve(hit.note);
  const inflight = bodyP.get(slug);
  if (inflight) return inflight;
  const p = supabase.rpc("note_get", { s: slug }).then(({ data, error }) => {
    if (error) throw error;
    if (data) remember(slug, data);
    return data ?? null;
  }).finally(() => { if (bodyP.get(slug) === p) bodyP.delete(slug); });
  bodyP.set(slug, p);
  return p;
}

/* Starts as the finger goes down, so the text is often here by the time
   the page opens. One note, the one being opened. */
export function prefetchNote(slug) {
  if (!slug) return;
  loadNote(slug).catch(() => {});
}

export function patchDone(uid, id, on) {
  if (index?.uid === uid) {
    const rows = index.rows.map(n => n.id === id ? { ...n, done: on } : n);
    index = { ...index, rows };
    saveNotesCopy(uid, rows, index.at);
  }
  for (const [slug, hit] of bodies) {
    if (hit.note?.id === id) bodies.set(slug, { note: { ...hit.note, done: on }, at: hit.at });
  }
}
