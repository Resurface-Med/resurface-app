/* "New" beside Notes. Seven days from the day notes ship, or until this
   person opens Notes, whichever comes first. A new key, not one of the
   pq_* ones: renaming those wipes everyone's progress. */

export const NOTES_NEW_FROM = Date.parse("2026-12-16T00:00:00Z");
export const NOTES_NEW_UNTIL = NOTES_NEW_FROM + 7 * 24 * 60 * 60 * 1000;

const keyFor = userId => `rs_notes_opened:${userId}`;

export function notesNewOn(userId, now = Date.now()) {
  if (!userId || now < NOTES_NEW_FROM || now >= NOTES_NEW_UNTIL) return false;
  try { return localStorage.getItem(keyFor(userId)) !== "1"; } catch { return false; }
}

export function markNotesOpened(userId) {
  if (!userId) return;
  try { localStorage.setItem(keyFor(userId), "1"); } catch { /* this visit only */ }
}
