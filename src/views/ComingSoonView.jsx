import { useState } from "react";
import Wave from "../ui/Wave";
import { h1 } from "../ui/theme";
import { NotePencil } from "../ui/navIcons";

const band = { maxWidth: 820, margin: "0 auto", padding: "0 clamp(20px, 3vw, 40px)", width: "100%" };
const KEY = title => `pq_soon_${String(title || "").toLowerCase()}`;

const COPY = {
  Notes: {
    Icon: NotePencil,
    tag: "Coming soon",
    line: "Revision notes for your course topics",
    body: "Notes on the topics in your decks, written for Resurface. You can open them from a question you got wrong.",
    points: [
      "Same layout as Study: year, block, then topic",
      "Ask Resurface AI about any line",
      "Jump from a missed question to the note that covers it",
    ],
    preview: "notes",
  },
  Mocks: {
    Icon: NotePencil,
    tag: "Coming soon",
    line: "Timed practice papers",
    body: "Full papers timed like the ARU exam. You get a mark when you finish, and a list of topics to revise.",
    points: [
      "One sitting — same length as the real paper",
      "Marked when you hand in",
      "Links to the notes for topics you missed",
    ],
    preview: "mocks",
  },
};

function NotesPreview() {
  return (
    <div className="soon-preview__ui" aria-hidden="true">
      <div className="soon-preview__row is-year">Year 2</div>
      <div className="soon-preview__row is-block">Renal</div>
      <div className="soon-preview__group">Medicine</div>
      <div className="soon-preview__topics">
        <span>Acute kidney injury</span>
        <span>Chronic kidney disease</span>
        <span>Dialysis</span>
        <span>Glomerulonephritis</span>
      </div>
    </div>
  );
}

function MocksPreview() {
  return (
    <div className="soon-preview__ui" aria-hidden="true">
      <div className="soon-preview__row is-year">Year 2</div>
      <div className="soon-preview__papers">
        <div className="soon-preview__paper">
          <b>Mock A</b>
          <span>60 questions · 60 min</span>
        </div>
        <div className="soon-preview__paper">
          <b>Mock B</b>
          <span>60 questions · 60 min</span>
        </div>
        <div className="soon-preview__paper is-dim">
          <b>Mock C</b>
          <span>60 questions · 60 min</span>
        </div>
      </div>
    </div>
  );
}

/** Tease page for a nav item that is nearly ready (Notes, Mocks). */
export default function ComingSoonView({ title }) {
  const copy = COPY[title] || {
    Icon: NotePencil,
    tag: "Coming soon",
    line: "This is nearly ready",
    body: "We’re finishing it now.",
    points: [],
    preview: "notes",
  };
  const Icon = copy.Icon;
  const [joined, setJoined] = useState(() => {
    try { return localStorage.getItem(KEY(title)) === "1"; } catch { return false; }
  });
  const notify = () => {
    try { localStorage.setItem(KEY(title), "1"); } catch { /* private mode */ }
    setJoined(true);
  };

  return (
    <div className="soon-page" style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
      <div className="page-band-clip"><div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(20px, 3.2vh, 34px)" }}>
        <p className="soon-tag" data-in="left" style={{ "--i": 0 }}>{copy.tag}</p>
        <h1 data-in="left" style={{ ...h1, margin: "8px 0 0", "--i": 1 }}>{title}</h1>
        <p className="soon-line" data-in="left" style={{ "--i": 2 }}>{copy.line}</p>
      </div>
      </div>
      <div className="page-follow">
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div className="soon-sheet" style={{ ...band, paddingTop: "clamp(22px, 3.4vh, 36px)", paddingBottom: 72 }}>
          <div className="soon-preview" data-in="rise" style={{ "--i": 3 }}>
            <div className="soon-preview__frame">
              {copy.preview === "mocks" ? <MocksPreview /> : <NotesPreview />}
              <div className="soon-preview__veil">
                <span className="soon-preview__mark"><Icon size={18} active /></span>
                <span>Preview</span>
              </div>
            </div>
          </div>

          <p className="soon-body" data-in="rise" style={{ "--i": 4 }}>{copy.body}</p>

          {!!copy.points.length && (
            <ul className="soon-points" data-in="rise" style={{ "--i": 5 }}>
              {copy.points.map(p => (
                <li key={p}>
                  <span className="soon-points__tick" aria-hidden="true">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.2L4.8 8.5 9.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="soon-cta" data-in="rise" style={{ "--i": 6 }}>
            {joined ? (
              <p className="soon-cta__done" role="status">You’re on the list. We’ll let you know when {title} opens.</p>
            ) : (
              <button type="button" className="prog-blank-cta btn-press" onClick={notify}>
                Notify me when it’s ready
              </button>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
