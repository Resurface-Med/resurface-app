import { useState, useEffect, useRef } from "react";
/* Inline so a blocked domain can't leave a broken image on the button. */
import aiMark from "../assets/ai-mark.png?inline";
import { usePref, setPref } from "../lib/prefs";
import { C, qcard, qstem, primaryBtn } from "./theme";
import BmBtn from "./BmBtn";
import ExplainChat from "./ExplainChat";
import FlagQuestion from "./FlagQuestion";
import NotePrompt from "./NotePrompt";
import { useNotes } from "../lib/notes";
import { QUESTIONS } from "../data";
import EditQuestionModal from "./EditQuestionModal";
import { canEdit, persistFor } from "../lib/adminFeatured";
import QuestionImage from "./QuestionImage";
import QuestionExhibit from "./QuestionExhibit";
import EditorialNote, { readTime, NoteImage } from "./EditorialNote";
import { BookOpen, Eye } from "lucide-react";
import { exhibitBeside, exhibitText } from "../lib/exhibits";
import { focusNote, stripImages, IMAGE_LINE } from "../lib/formatExplain";

/* One paint list for every question. The stroke is drawn on the letters
   themselves, so the words are never split into a separate box. */
const markerStrokes = typeof CSS !== "undefined" && CSS.highlights
  ? new Highlight()
  : null;
if (markerStrokes) CSS.highlights.set("qhl", markerStrokes);

/* The page is zoomed, and a caret lookup from the click misses the letters.
   The stroke's own box is in the same coordinates as the click. */
function strokeUnder(ranges, x, y) {
  return ranges.find(range => {
    for (const rect of range.getClientRects()) {
      if (x >= rect.left && x <= rect.right && y >= rect.top - 3 && y <= rect.bottom + 3) return true;
    }
    return false;
  });
}

/**
 * A drag across the words leaves a highlighter stroke. It is the same paint
 * as the selection under the cursor: the letters stay where they were, and
 * only the yellow is left behind when the pointer comes up.
 */
function Highlighter({ as: Tag = "span", text, children, className, style, onMarked }) {
  const ref = useRef(null);
  const owned = useRef([]);
  const skipClick = useRef(false);

  useEffect(() => () => {
    if (!markerStrokes) return;
    for (const range of owned.current) markerStrokes.delete(range);
    owned.current = [];
  }, []);

  function paint(e) {
    if (!markerStrokes) return;
    const root = ref.current;
    const sel = window.getSelection();
    if (!root || !sel || sel.isCollapsed || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return;
    if (!range.toString().trim()) return;
    e.stopPropagation();
    const live = range.cloneRange();
    /* The session offers to add what you marked to your note (QuizShell). */
    const box = range.getBoundingClientRect();
    window.dispatchEvent(new CustomEvent("rs:picked-text", { detail: { text: range.toString().trim(), x: box.left + box.width / 2, y: box.top } }));
    markerStrokes.add(live);
    owned.current.push(live);
    skipClick.current = true;
    onMarked?.();
    sel.removeAllRanges();
  }

  function erase(e) {
    if (!markerStrokes || !owned.current.length) return;
    if (skipClick.current) { skipClick.current = false; return; }
    const hit = strokeUnder(owned.current, e.clientX, e.clientY);
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    onMarked?.();
    markerStrokes.delete(hit);
    owned.current = owned.current.filter(range => range !== hit);
    CSS.highlights.set("qhl", markerStrokes);
  }

  return (
    <Tag ref={ref} className={className} style={style} onPointerUp={paint} onClick={erase}>
      {children ?? text}
    </Tag>
  );
}

/**
 * The question is the only solid object on the field.
 *
 * Options are a short list of peers — select, then submit — so the permanent
 * eliminate control on every row is hidden until hover/focus. Mid-answer chrome
 * (icons, “selected” labels) stays quiet so the stem and five choices dominate.
 * Accuracy feedback lives after the commit, not as a second dashboard.
 */
/*
 * The topic this question belongs to, as a note under the explanation
 * (test, 2026-10-28; after Passmed's library). One quiet line until
 * tapped, then the whole topic in place. Several questions can share a
 * note, so one question teaches the topic around the fact it tested.
 */
const TIP_KEY = "rs_topic_tip_seen";
const tipSeen = () => { try { return localStorage.getItem(TIP_KEY) === "1"; } catch { return true; } };
const markTipSeen = () => { try { localStorage.setItem(TIP_KEY, "1"); } catch { /* fine */ } };

/* Long stems step down in size (Rafil, 2026-11-10): a clinical case set at
   the headline size filled the screen and pushed the options below it. */
export const stemSize = text => {
  const n = String(text ?? "").length;
  return n > 320 ? " is-longest" : n > 180 ? " is-long" : "";
};

export function TopicNote({ topic, hl, qid, deckId }) {
  const [open, setOpen] = useState(false);
  /* Your notes on the other questions from this topic, at the foot of the
     note (2026-10-30): the revision sheet with your own additions on it.
     Same topic and same lecture; this question's own note is just above. */
  const notes = useNotes();
  const mine = open && notes?.notes ? QUESTIONS.filter(x => x.id !== qid && x.deckId === deckId
    && x.topic?.title === topic.title && notes.notes[x.id]?.body?.trim()) : [];
  /* Once, the first time anyone meets a note (2026-10-29): what it is. */
  const [tip, setTip] = useState(() => !tipSeen());
  /* A taste of the note while it's shut, fading out: cut-off text says
     there is more without a button saying so. The first paragraph,
     without its markup. */
  const teaser = stripImages(topic.body).trim().split(/\n\s*\n/)[0].replace(/\*\*|==/g, "").trim();
  const toggle = () => {
    setOpen(o => !o);
    if (tip) { setTip(false); markTipSeen(); }
  };
  return (
    <div className={`q-topic${open ? " is-open" : ""}`}>
      {tip && (
        <p className="q-topic__tip">
          <strong>New:</strong> each question now has a topic note on the whole topic. Tap it to read.
          <button type="button" onClick={() => { setTip(false); markTipSeen(); }}>Got it</button>
        </p>
      )}
      <button type="button" className="q-topic__head" onClick={toggle} aria-expanded={open}>
        <span className="q-topic__row">
          <BookOpen className="q-topic__icon" size={17} strokeWidth={2} aria-hidden="true" />
          <span className="q-topic__title">{topic.title}</span>
          <span className="q-topic__cta">{open ? "Close" : "Read the full note"}
            <span className={`q-allopts-chev${open ? " is-open" : ""}`} aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          </span>
        </span>
        {!open && teaser && <span className="q-topic__teaser">{teaser}</span>}
      </button>
      {open && (
        <div className="q-topic__body">
          <p className="q-topic__time">{readTime(topic.body)}</p>
          <EditorialNote text={focusNote(topic.body, hl)} />
          {mine.length > 0 && (
            <div className="q-topic__mine">
              <p className="q-topic__mine-h">Your notes on this topic</p>
              {mine.map(x => (
                <div key={x.id} className="q-topic__mine-item">
                  <p className="q-topic__mine-note">{notes.notes[x.id].body}</p>
                  <p className="q-topic__mine-q">{x.q}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function QuestionCard({ q, sel, timedOut, onAnswer, onNext, onPrev, onToggleBookmark, isBookmarked, isLast, nextLabel, onSaveEdit, focusMode = false, hideActions = false, aiOpen = false, onAiOpenChange, onControlsChange, peerSplit = null, onOpenNote = null, coverOptions = false, bare = false }) {
  const showSource = usePref("showSource");
  const answered = sel !== null || timedOut;
  /* Covered until you've thought of your answer (2026-11-05); one tap or
     Space shows them. The card is keyed by question, so each starts covered. */
  const [revealed, setRevealed] = useState(false);
  const covered = coverOptions && !answered && !revealed;

  const [pending, setPending] = useState(null);
  const [eliminated, setEliminated] = useState(new Set());
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  /* My note (lib/notes): shown once there is one; "Add a note" opens it. */
  const notes = useNotes();
  const myNote = notes?.notes?.[q.id]?.body?.trim() ? notes.notes[q.id] : null;
  const [noteOpenFor, setNoteOpenFor] = useState(null);
  const noteOpen = noteOpenFor === q.id;
  /* In a session the note opens beside the question (QuizShell); anywhere
     else, in its own popup. */
  const openNote = () => (onOpenNote ? onOpenNote() : setNoteOpenFor(q.id));
  /* Every option, or just the right one and yours. Remembered rather than
     reset per question: someone who wants to see them all wants it on every
     question, and someone who doesn't was closing it on every one. */
  const showAll = usePref("showAllOptions");
  const [explainingLocal, setExplainingLocal] = useState(false);
  /* Set when a drag just became a mark, so that same gesture does not also
     pick the option the words sit in. */
  const justMarked = useRef(false);
  const explaining = onAiOpenChange ? aiOpen : explainingLocal;
  const setExplaining = onAiOpenChange ?? setExplainingLocal;

  function handleCopy() {
    const letters = "ABCDE";
    let text = q.q + "\n\n";
    if (q.exhibit) text += exhibitText(q.exhibit) + "\n\n";
    if (q.ask) text += q.ask + "\n\n";
    text += q.opts.map((o, i) => `${letters[i]}. ${o}`).join("\n");

    if (answered) {
      text += `\n\n✓ Correct answer: ${letters[q.ans]} — ${q.opts[q.ans]}`;
      text += `\n\nExplanation: ${q.exp}`;
      if (q.optExp) {
        const wrongNotes = q.opts
          .map((_, i) => i !== q.ans && q.optExp[i] ? `${letters[i]}: ${q.optExp[i]}` : null)
          .filter(Boolean);
        if (wrongNotes.length) text += "\n\nWhy the others are wrong:\n" + wrongNotes.join("\n");
      }
    }

    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  useEffect(() => {
    setPending(null);
    setEliminated(new Set());
    /* The dock's open state lives on the session. Resetting it here closed
       Resurface AI on every new question. */
    if (!onAiOpenChange) setExplainingLocal(false);
  }, [q?.id, onAiOpenChange]);

  useEffect(() => {
    if (!onControlsChange) return;
    const answeredNow = sel !== null || timedOut;
    onControlsChange({
      pending,
      answered: answeredNow,
      canSubmit: pending !== null && !answeredNow,
      submit: () => {
        if (pending !== null && !answeredNow) onAnswer(pending);
      },
      next: () => {
        if (answeredNow) onNext?.();
      },
    });
  }, [pending, sel, timedOut, onAnswer, onNext, onControlsChange]);

  useEffect(() => {
    if (!q) return;

    function handleKey(e) {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

      if (e.key === "ArrowRight") { e.preventDefault(); onNext?.(); return; }
      if (e.key === "ArrowLeft")  { e.preventDefault(); onPrev?.(); return; }

      if (answered) {
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); onNext?.(); }
        return;
      }
      if (covered) {
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); setRevealed(true); }
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setPending(prev => {
          const next = prev === null ? 0 : Math.min(q.opts.length - 1, prev + 1);
          return eliminated.has(next) ? prev : next;
        });
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setPending(prev => {
          const next = prev === null ? q.opts.length - 1 : Math.max(0, prev - 1);
          return eliminated.has(next) ? prev : next;
        });
        return;
      }

      const num = parseInt(e.key);
      if (!isNaN(num) && num >= 1 && num <= q.opts.length) {
        e.preventDefault();
        const i = num - 1;
        if (!eliminated.has(i)) setPending(i);
        return;
      }

      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (pending !== null) onAnswer(pending);
      }
    }

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [q, answered, covered, pending, eliminated, onAnswer, onNext, onPrev]);

  if (!q) return null;

  function handleOptionClick(i) {
    if (justMarked.current) { justMarked.current = false; return; }
    if (answered || eliminated.has(i)) return;
    setPending(i);
  }

  // Tap the x. A long-press was tried and reverted: on iOS the same gesture
  // raises the system selection callout, so holding an option offered to copy
  // its text at the same time as ruling it out. Competing with the OS for a
  // gesture it already owns is not a fight worth having for a shortcut.
  function toggleEliminate(e, i) {
    e.stopPropagation();
    if (answered) return;
    setEliminated(prev => {
      const s = new Set(prev);
      if (s.has(i)) { s.delete(i); }
      else { s.add(i); if (pending === i) setPending(null); }
      return s;
    });
  }

  const toolBtn = (active) => ({
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 6,
    borderRadius: 8,
    lineHeight: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: active ? C.success : C.mutedDim,
    transition: "color 0.15s, background 0.15s",
  });

  return (
    <>
    {editing && <EditQuestionModal q={q} persist={persistFor(q)} onClose={() => setEditing(false)} onSave={(updated) => { setEditing(false); onSaveEdit?.(updated); }} />}
    <div
      style={focusMode ? undefined : qcard}
      className={`q-card anim-scale-in${focusMode ? " q-card--focus" : ""}${focusMode && isBookmarked && onToggleBookmark ? " is-flagged" : ""}${q.img ? " has-img" : ""}${q.exhibit && !q.img && exhibitBeside(q.exhibit) ? " has-exhibit" : ""}`}
    >
      {/* Flagged, shown on the card itself (Rafil, 2026-11-01), so it's
          seen with the questions list shut. Tapping it unflags. */}
      {focusMode && isBookmarked && onToggleBookmark && (
        <button type="button" className="q-flagged btn-press" onClick={onToggleBookmark} title="Unflag" aria-label="Flagged. Tap to unflag">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7 3.4v17.2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M7 5.2h11.2L14.4 9.6l3.8 4.4H7V5.2z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" fill="currentColor" />
          </svg>
          Flagged
        </button>
      )}
      {!focusMode && (
      <div className="q-card-meta">
        {/* A premade question says where it is from; your own say nothing.
            Not yours to edit either, so no pencil — Report is under it. */}
        <div className="q-card-tools">
          <span className="q-tool-extra">
          {canEdit(q) && <button
            type="button"
            onClick={() => setEditing(true)}
            title="Edit question"
            aria-label="Edit question"
            style={toolBtn(false)}
            className="q-tool"
          >
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
              <path d="M10.5 1.5L13.5 4.5L5 13H2V10L10.5 1.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>}
          <button
            type="button"
            onClick={handleCopy}
            title="Copy question"
            aria-label="Copy question"
            style={toolBtn(copied)}
            className="q-tool"
          >
            {copied ? (
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
                <path d="M2 8L6 12L13 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
                <rect x="5" y="1" width="9" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.4"/>
                <path d="M5 4H3.5A1.5 1.5 0 002 5.5v8A1.5 1.5 0 003.5 15h6A1.5 1.5 0 0011 13.5V13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
            )}
          </button>
          </span>
          {onToggleBookmark && <BmBtn active={isBookmarked} onClick={onToggleBookmark} />}
        </div>
      </div>
      )}

      {/* Where it is from, when they have asked to see it (Settings › Study,
          2026-11-13): the deck path, top to bottom, on one quiet line. */}
      {showSource && q.path?.length > 0 && (
        <p className={`q-source${focusMode ? " q-source--focus" : ""}`} title={q.path.map(s => s.name).join(" › ")}>
          {q.path.map(s => s.name).join(" › ")}
        </p>
      )}
      <Highlighter
        as="p"
        text={q.q}
        className={`anim-fade-up delay-0${focusMode ? " q-stem--focus" : ""}${stemSize(q.q)}`}
        style={focusMode ? undefined : { ...qstem, marginBottom: 20 }}
      />

      {/* The image and the options are wrapped together so that a wide enough
          card can set them side by side — the image stays large and the options
          stay on screen, which stacked they cannot both do. The wrapper is
          display:contents everywhere else, so a question without an image lays
          out exactly as it did before it existed. */}
      <div className="q-body">
      {/* Between the stem and the options, because it is part of the question
          being asked rather than decoration above it. */}
      <QuestionImage key={q.img || "none"} path={q.img} />
      {/* Results can be marked too (2026-12-04, a student could not
          highlight the numbers). display:contents keeps the table in the
          q-body layout as if the wrapper were not there. */}
      <Highlighter as="div" style={{ display: "contents" }}>
        <QuestionExhibit exhibit={q.exhibit} answered={answered} />
      </Highlighter>

      {/* `ask` is the sentence the paper puts after the results ("Which is
          the most likely diagnosis?"). On a wide screen it stays with the
          options, beside a table. display:contents keeps it between the
          results and the options when the card is stacked. */}
      <div className={q.ask ? "q-follow" : undefined} style={q.ask ? undefined : { display: "contents" }}>
      {q.ask && (
        <Highlighter
          as="p"
          text={q.ask}
          className={`q-ask${focusMode ? " q-ask--focus" : ""}`}
        />
      )}
      {covered ? (
        <button type="button" className="q-cover" onClick={() => setRevealed(true)}>
          <Eye size={17} strokeWidth={2} aria-hidden="true" />
          <span>Show {q.opts.length} options</span>
          <kbd className="q-cover__key">Space</kbd>
        </button>
      ) : (
      <div
        className={`q-opts${answered ? " is-review" : ""}${answered && !showAll ? " is-collapsed" : ""}`}
        role="listbox"
        aria-label="Answers"
      >
        {q.opts.map((opt, i) => {
          const ok = i === q.ans;
          const picked = i === sel;
          const isPending = !answered && pending === i;
          const isElim = !answered && eliminated.has(i);

          let state = "idle";
          let animClass = `anim-fade-up delay-${(i + 1) * 50}`;
          if (answered) {
            animClass = "";
            if (ok) { state = "correct"; if (picked) animClass = "anim-pop"; }
            else if (picked) { state = "wrong"; animClass = "anim-shake"; }
            else state = "faded";
          } else if (isPending) {
            state = "pending";
          } else if (isElim) {
            state = "elim";
            animClass = "";
          } else {
            animClass += " option-btn";
          }

          const pct = answered && Number.isInteger(peerSplit?.pcts?.[i]) ? peerSplit.pcts[i] : null;
          const wrongNote = answered && !ok && q.optExp?.[i];
          // Collapsed review shows two rows: what you said, and what was right.
          const hidden = answered && !showAll && !ok && !picked;

          return (
            <button
              key={i}
              type="button"
              role="option"
              aria-selected={isPending || picked}
              onClick={() => handleOptionClick(i)}
              hidden={hidden}
              className={`q-opt is-${state} ${animClass}`.trim()}
            >
              {/* After answering, the row fills from the left to the share of
                  people who chose it (2026-12-11, "split fills"). */}
              {pct != null && <span className="q-opt-fill" style={{ "--share": pct / 100 }} aria-hidden="true" />}
              <div className="q-opt-row">
                <span className="q-opt-letter" aria-hidden="true">{"ABCDE"[i]}</span>
                <Highlighter
                  text={opt}
                  className="q-opt-text"
                  onMarked={() => { justMarked.current = true; }}
                />

                {answered && (ok || (picked && !ok) || pct != null) && (
                  <span className="q-opt-end">
                    {pct != null && (
                      <span className="q-opt-share">
                        <span className="q-opt-pct" title={`${pct}% of ${peerSplit.total} people chose this`}>{pct}%</span>
                      </span>
                    )}
                    {ok && <span className="q-opt-mark ok anim-pop" aria-hidden="true">✓</span>}
                    {picked && !ok && <span className="q-opt-mark bad" aria-hidden="true">✗</span>}
                  </span>
                )}

                {!answered && (
                  <button
                    type="button"
                    className={`q-elim${isElim ? " is-on" : ""}`}
                    onClick={(e) => toggleEliminate(e, i)}
                    title="Rule out"
                    aria-label={isElim ? "Restore option" : "Rule out option"}
                    aria-pressed={isElim}
                  >
                    {isElim ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 7L5 11l4 4" /><path d="M5 11h9a5 5 0 0 1 0 10h-2" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                        <path d="M7 7l10 10M17 7L7 17" />
                      </svg>
                    )}
                  </button>
                )}
              </div>

              {wrongNote && (picked || showAll) && (
                <Highlighter as="div" text={wrongNote} className={`q-opt-note${picked ? " is-picked" : ""}`} />
              )}
            </button>
          );
        })}
      </div>
      )}
      </div>
      </div>

      {timedOut && sel === null && (
        <div className="q-feedback is-timeout anim-shake">
          <b>Time&apos;s up.</b> Correct answer was <b>{"ABCDE"[q.ans]} — {q.opts[q.ans]}</b>
        </div>
      )}

      {/* The rows above already say which was right and which you took, in
          colour, with a tick and a cross. A red heading repeating it in words
          was the same fact a third time, and it competed with the green row for
          the eye. What is left is the part that teaches. */}
      {answered && (
        <div className="q-review anim-fade-up">
          <Highlighter as="p" text={stripImages(q.exp).replace(/\n{3,}/g, "\n\n").trim()} className="q-exp" />
          {/* A picture in the explanation (2026-11-05): a line of its own,
              ![caption](path), drawn as the notes draw theirs. */}
          {String(q.exp ?? "").split(/\r?\n/).map(l => l.trim().match(IMAGE_LINE)).filter(Boolean).map((m, i) => (
            <div key={i} className="q-exp-fig"><NoteImage src={m[2]} alt={m[1]} n={i + 1} /></div>
          ))}

          {/* Under the explanation, not buried under the topic note.
              Shown on your own questions too: a featured deck's owner
              studies those as theirs (gen, not featured), and the old
              branch swapped this for Edit, so the owner never saw it. */}
          {/* `bare`: the admin review (ReviewQueue) shows the question and
              nothing a student does with it. */}
          {!bare && <div className="q-review-acts">
            <FlagQuestion questionId={q.id} />
            {notes && !myNote && (
              <button type="button" className="q-flag-open btn-press" onClick={openNote}>Add a note</button>
            )}
          </div>}
          {/* Your note, read as something you wrote, not a field to fill:
              a rule down the side, your words, and Edit (2026-10-30). */}
          {notes && myNote && !bare && (
            <div className="q-mynote-read">
              <div className="q-mynote-read__head">
                <span className="q-mynote-read__label">Your note</span>
                <button type="button" className="q-mynote-read__edit" onClick={openNote}>Edit</button>
              </div>
              <p className="q-mynote-read__text">{myNote.body}</p>
            </div>
          )}
          {notes && noteOpen && (
            <NotePrompt question={q.q} initial={myNote?.body ?? ""}
              onSave={body => notes.setNote(q.id, body)} onDelete={() => notes.setNote(q.id, "")}
              onClose={() => setNoteOpenFor(null)} />
          )}

          {q.topic?.title && q.topic?.body && <TopicNote key={q.id} topic={q.topic} hl={q.hl} qid={q.id} deckId={q.deckId} />}

          {explaining && !onAiOpenChange && (
            <ExplainChat q={q} picked={sel} onClose={() => setExplaining(false)} />
          )}

          {/* Its own line, above the two utility links rather than sharing
              theirs. Sitting in that row meant matching their size to sit in
              it, and the thing you reach for when you are stuck ended up the
              quietest item on the card. Size gives it the prominence the
              tinted pill used to, without a container to do it. */}
          {/* The offer is for the case that needs it — a wrong answer with
              the tutor shut. Right answers are asked about from the header,
              which is always there. */}
          {sel !== q.ans && !explaining && !bare && (
            <div className="q-review-ask">
            <button
              type="button"
              className="q-review-ai btn-press"
              onClick={() => setExplaining(true)}
            >
              {/* icon-192, not books.webp. Same mark, but this is the one
                  drawn as an icon — flat, high contrast, made to survive
                  being small. The hero render put detail at 26px that had
                  nowhere to go and came out looking like an emoji. */}
              <img
                src={aiMark}
                alt=""
                width="96"
                height="96"
                className="q-review-ai__mark"
              />
              Ask Resurface AI
              <svg className="q-review-ai__arrow" width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            </div>
          )}

          <div className="q-review-meta">
            <button
              type="button"
              className="q-allopts"
              onClick={() => setPref("showAllOptions", !showAll)}
              aria-expanded={showAll}
            >
              {showAll ? "Hide other options" : `Show all ${q.opts.length} options`}
              <span className={`q-allopts-chev${showAll ? " is-open" : ""}`} aria-hidden="true">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                  <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </button>
            {peerSplit && (
              <span className="q-peer-n">{peerSplit.total} people have answered this</span>
            )}
            {/* Yours is also edited here. A premade question is edited from
                the pencil in the header, and only by an admin. */}
            {q.gen && !q.featured && (
              <button type="button" className="q-fix" onClick={() => setEditing(true)}>Edit question</button>
            )}
          </div>
        </div>
      )}

      {/* One home for whatever the card is asking you to do next.
          On a phone this sticks to the bottom of the viewport: once an answer
          is submitted the explanation expands above it, and leaving the button
          at the end of the card meant scrolling past an explanation you may
          not want in order to reach the only way forward. */}
      {(answered || pending !== null) && !hideActions && (
        <div className="q-actions">
          {answered ? (
            <>
              {onPrev && (
                <button type="button" className="q-back btn-press" onClick={onPrev}>
                  ← Back
                </button>
              )}
              <button
                type="button"
                className="hover-lift btn-press q-actions-primary"
                style={{ ...primaryBtn, flex: 1 }}
                onClick={onNext}
              >
                {isLast ? "Finish" : nextLabel || "Next →"}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="hover-lift btn-press q-actions-primary"
              style={{ ...primaryBtn, flex: 1 }}
              onClick={() => onAnswer(pending)}
            >
              Submit answer
            </button>
          )}
        </div>
      )}
    </div>
    </>
  );
}
