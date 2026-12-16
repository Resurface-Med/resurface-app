import { useEffect } from "react";
import "./NotesLaunch.css";

/* Once per account on this device. A new key, not one of the pq_* ones. */
const keyFor = userId => `rs_notes_launch:${userId}`;
export const notesLaunchSeen = userId => {
  try { return localStorage.getItem(keyFor(userId)) === "1"; } catch { return false; }
};
export const markNotesLaunchSeen = userId => {
  try { localStorage.setItem(keyFor(userId), "1"); } catch { /* this visit only */ }
};

const CARDS = [
  { title: "ECG: sinus rhythm and AF", src: "/ndiag/card-ecg-af.webp" },
  { title: "The layers of the adrenal gland", src: "/ndiag/endo-adrenal-layers.webp" },
  { title: "Chest X-ray: pulmonary TB", src: "/ndiag/resp-x-tb.webp" },
];

/* The notes launch. Plays once when it mounts. Open Notes and Not now both
   leave; the caller decides what either one does. */
export default function NotesLaunch({ onOpen, onClose }) {
  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="np-scrim nl-scrim" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="nl" role="dialog" aria-modal="true" aria-labelledby="nl-title">
        <div className="nl__hero">
          <span className="nl__new">New in Resurface</span>
          <div className="nl__fan">
            {CARDS.map(c => (
              <figure key={c.src} className="nl__card">
                <b>{c.title}</b>
                <img src={c.src} alt="" />
              </figure>
            ))}
          </div>
        </div>
        <div className="nl__body">
          <h2 className="nl__title" id="nl-title">Notes are here</h2>
          <p className="nl__sub">We’ve done the hard work and prepared notes across all your blocks, with labelled diagrams, <span className="nl__keep">X-rays</span>, ECGs and more.</p>
          <div className="nl__row">
            <button type="button" className="nl__go btn-press" onClick={onOpen}>Open Notes</button>
            <button type="button" className="nl__later" onClick={onClose}>Not now</button>
          </div>
        </div>
      </div>
    </div>
  );
}
