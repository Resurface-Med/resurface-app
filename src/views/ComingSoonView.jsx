import { useState } from "react";
import Wave from "../ui/Wave";
import { h1 } from "../ui/theme";
import { NotePencil, Exam } from "../ui/navIcons";

const band = { maxWidth: 820, margin: "0 auto", padding: "0 clamp(20px, 3vw, 40px)", width: "100%" };
const KEY = title => `pq_soon_${String(title || "").toLowerCase()}`;

const COPY = {
  Notes: {
    Icon: NotePencil,
    tag: "Coming soon",
    line: "The notes that match how you revise",
    body: "In-depth notes on the topics that come up most, written for this app — so a missed question can open the line that explains it.",
    points: [
      "Organised like your decks: year, block, then topic",
      "Open a line and ask Resurface AI right there",
      "Missed questions land on the note that covers them",
    ],
    preview: "notes",
  },
  Mocks: {
    Icon: Exam,
    tag: "Coming soon",
    line: "Sit a paper before the real one",
    body: "Full timed papers in the style of the ARU exam. You hand in once, get a mark, and see which topics to read next.",
    points: [
      "Timed like the real paper — no pause, no pick-up later",
      "Marked when you hand in, with where you lost marks",
      "Opens the notes for the topics you missed",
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
      <div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(20px, 3.2vh, 34px)" }}>
        <p className="soon-tag" data-in="left" style={{ "--i": 0 }}>{copy.tag}</p>
        <h1 data-in="left" style={{ ...h1, margin: "8px 0 0", "--i": 1 }}>{title}</h1>
        <p className="soon-line" data-in="left" style={{ "--i": 2 }}>{copy.line}</p>
      </div>
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div className="soon-sheet" style={{ ...band, paddingTop: "clamp(22px, 3.4vh, 36px)", paddingBottom: 72 }}>
          <div className="soon-preview" data-in="rise" style={{ "--i": 3 }}>
            <div className="soon-preview__frame">
              {copy.preview === "mocks" ? <MocksPreview /> : <NotesPreview />}
              <div className="soon-preview__veil">
                <span className="soon-preview__mark"><Icon size={18} active /></span>
                <span>Almost ready</span>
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
  );
}
