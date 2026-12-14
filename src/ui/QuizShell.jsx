import { useEffect, useMemo, useRef, useState } from "react";
import { formatClock } from "../lib/timed";
import EditQuestionModal from "./EditQuestionModal";
import { canEdit, persistFor } from "../lib/adminFeatured";
import ExplainChat from "./ExplainChat";
import NavChevron from "./NavChevron";
import { Eye, EyeOff, NotebookPen, PanelLeftClose, PanelLeftOpen, Timer } from "lucide-react";
import { usePref } from "../lib/prefs";
import NoteDock from "./NoteDock";
import { createPortal } from "react-dom";
import { useNotes } from "../lib/notes";
import Wave from "./Wave";
import QuestionCard from "./QuestionCard";
import QuestionNavigator from "./QuestionNavigator";
import LabValues, { BeakerIcon } from "./LabValues";
import { ComboPop, isComboMilestone, COMBO_POP_MS } from "./Nudges";
import SideVideos, { useSideVideos } from "./SubwaySurfers";
import LiveStrip from "./LiveStrip";
import { isChristmas, Snow, FairyLights } from "./Christmas";

/**
 * Full-screen study mode: no sidebar until you ask for the question list.
 */
/** The same chevron the rail and Progress draw, mirrored for back. */

const LIVE_SNOOZE_KEY = "rs-live-snooze";
const LIVE_SNOOZE_MS = 60 * 60 * 1000;
function liveSnoozeLeft() {
  try { return (Number(localStorage.getItem(LIVE_SNOOZE_KEY)) || 0) - Date.now(); } catch { return 0; }
}

export default function QuizShell({
  q,
  idx,
  queue,
  sel,
  sels,
  results,
  isBookmarked,
  isLast,
  onAnswer,
  onNext,
  onPrev,
  onJump,
  onToggleBookmark,
  bookmarks = null,
  onSaveEdit,
  onRequestExit,
  peerSplit = null,
  /* The practice session, so Resurface AI counts its replies per sitting. */
  sessionId = null,
  /* A timed session's clock (lib/timed): { startedAt, limitMs, onUp }. */
  clock = null,
}) {
  const christmas = isChristmas();
  /* Options covered until you've thought of an answer (2026-11-05). Starts
     from the Profile setting; the eye in the bar switches it for this
     session only. */
  const hidePref = usePref("hideOptions");
  const [hideHere, setHideHere] = useState(hidePref);
  /* The flag is saved (2026-11-01): it is the same mark as the old
     Bookmark, kept on your account, so a flagged question shows in a past
     session's Flagged tab and in Study's Flagged pool. It used to belong to
     the sitting alone and vanish when you left. */
  const flagged = useMemo(() => new Set(bookmarks ?? []), [bookmarks]);
  const flaggedHere = Boolean(isBookmarked);
  /* The flag marks a question to come back to; it does not report one.
     Students took it for reporting and nothing reached anyone (2026-10-30),
     so the first time it is used it says where reporting is. */
  const [markHint, setMarkHint] = useState(false);
  useEffect(() => {
    if (!markHint) return;
    const t = setTimeout(() => setMarkHint(false), 4000);
    return () => clearTimeout(t);
  }, [markHint]);
  function toggleFlag() {
    if (!q || !onToggleBookmark) return;
    if (!flaggedHere) {
      try {
        if (localStorage.getItem("rs_mark_hint") !== "1") {
          localStorage.setItem("rs_mark_hint", "1");
          setMarkHint(true);
        }
      } catch { /* no storage: no hint */ }
    }
    onToggleBookmark();
  }
  const [railOpen, setRailOpen] = useState(false);
  /* The live strip (0085). Its cross hides it for an hour on this device,
     then it comes back by itself (2026-12-14: as "off for good" too many
     people lost it by accident). Settings › Study still turns it off for
     good, for anyone who really wants that. */
  const showLive = usePref("showLive");
  const [liveSnoozed, setLiveSnoozed] = useState(() => liveSnoozeLeft() > 0);
  useEffect(() => {
    if (!liveSnoozed) return;
    const t = setTimeout(() => setLiveSnoozed(false), Math.max(1000, liveSnoozeLeft()));
    return () => clearTimeout(t);
  }, [liveSnoozed]);
  const snoozeLive = () => {
    try { localStorage.setItem(LIVE_SNOOZE_KEY, String(Date.now() + LIVE_SNOOZE_MS)); } catch { /* storage refused: hides until reload */ }
    setLiveSnoozed(true);
  };
  const [railMounted, setRailMounted] = useState(false);
  /* The editor is opened from the header here rather than from the card. The
     card's own tools are suppressed in focus mode, and this needs to be
     reachable before an answer as well as after — a typo in the stem is
     usually the thing you notice first. */
  const [editing, setEditing] = useState(false);
  /* Lab values, slid in from the right (ui/LabValues). */
  const [labsOpen, setLabsOpen] = useState(false);
  const videos = useSideVideos();

  /* Declared above the effects, because the Escape handler below closes the
     rail and a const arrow referenced before its declaration is a temporal
     dead zone waiting for someone to move an effect. */
  /* Mount and open are two frames, not one.
   *
   * Done together, the browser lays out the whole navigator — one row per
   * question — in the same frame that begins the column transition, and that
   * first frame overruns. The result is a hitch right at the start and then a
   * clean animation, which is exactly what it looked like.
   *
   * So: mount, let a frame pass so the panel is laid out and painted while
   * nothing is moving, then flip the class. Two rAFs because one still lands
   * inside the same style-and-layout pass in Chrome.
   *
   * The ref guards a fast toggle. Without it a click-close during those two
   * frames is overwritten by the queued open, and the rail reopens itself.
   */
  const railWanted = useRef(false);

  function openRail() {
    railWanted.current = true;
    setRailMounted(true);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (railWanted.current) setRailOpen(true);
    }));
  }
  const closeRail = () => {
    railWanted.current = false;
    setRailOpen(false);
  };

  const [aiOpen, setAiOpen] = useState(false);
  /* Closing is a move, not a disappearance: the dock stays mounted while
     its slot closes, so the question's column widens with it rather than
     jumping the instant the panel unmounts. */
  const [aiMounted, setAiMounted] = useState(false);
  useEffect(() => {
    if (aiOpen) { setAiMounted(true); return; }
    if (!aiMounted) return;
    const t = setTimeout(() => setAiMounted(false), 530);
    return () => clearTimeout(t);
  }, [aiOpen]);

  /* Your note, beside the question where Resurface AI opens (NoteDock).
     One panel at a time: opening either closes the other. */
  const notesCtx = useNotes();
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteMounted, setNoteMounted] = useState(false);
  useEffect(() => {
    if (noteOpen) { setNoteMounted(true); return; }
    if (!noteMounted) return;
    const t = setTimeout(() => setNoteMounted(false), 530);
    return () => clearTimeout(t);
  }, [noteOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const [append, setAppend] = useState(null);       // { text, n }: highlighted text on its way to the note
  const openNote = () => { setAiOpen(false); setNoteOpen(true); };
  const closeNote = () => { setNoteOpen(false); setAppend(null); };
  useEffect(() => { if (aiOpen) setNoteOpen(false); }, [aiOpen]);

  /* Text you mark or select after answering gets a small "Add to note"
     beside it. Marks come from the highlighter (QuestionCard), which takes
     the selection for its stroke; a plain selection (the topic note, the
     options' notes) is read here. */
  const [pick, setPick] = useState(null);           // { text, x, y }
  const answeredNow = sel !== null;
  useEffect(() => {
    if (!notesCtx || !answeredNow) return;
    const show = (text, rect) => {
      const t = String(text || "").replace(/\s+/g, " ").trim();
      if (t.length < 2) return;
      setPick(p => (p && p.text === t.slice(0, 1200) ? p : { text: t.slice(0, 1200), x: rect.x, y: rect.y }));
    };
    const onMarked = e => show(e.detail?.text, { x: e.detail?.x, y: e.detail?.y });
    /* Shown once the selection is finished, and then left where it is
       (2026-11-02: it appeared mid-drag and jumped as the selection grew,
       and again when the highlighter took over). A mouse or pen says it's
       finished on pointer up; a finger adjusting handles doesn't, so touch
       waits for the selection to stop changing. */
    const readSelection = () => {
      const s = window.getSelection();
      if (!s || s.isCollapsed || !s.rangeCount) return;
      const range = s.getRangeAt(0);
      const main = bodyRef.current?.querySelector(".quiz-shell__main");
      if (!main || !main.contains(range.commonAncestorContainer)) return;
      const box = range.getBoundingClientRect();
      show(range.toString(), { x: box.left + box.width / 2, y: box.top });
    };
    let touch = false, timer = null;
    const onDown = e => { touch = e.pointerType === "touch"; if (!e.target.closest?.(".note-pick")) setPick(null); };
    const onUp = e => { if (e.pointerType !== "touch") setTimeout(readSelection, 0); };
    const onChange = () => { if (!touch) return; clearTimeout(timer); timer = setTimeout(readSelection, 600); };
    window.addEventListener("rs:picked-text", onMarked);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("selectionchange", onChange);
    const main = bodyRef.current?.querySelector(".quiz-shell__main");
    const onScroll = () => setPick(null);
    main?.addEventListener("scroll", onScroll);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("rs:picked-text", onMarked);
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("selectionchange", onChange);
      main?.removeEventListener("scroll", onScroll);
    };
  }, [notesCtx, answeredNow, q?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setPick(null); }, [q?.id]);
  function addPicked() {
    if (!pick || pick.added) return;
    setAppend({ text: pick.text, n: Date.now() });
    openNote();
    /* A beat of "Added" before it goes, so the tap feels like it landed. */
    setPick(p => (p ? { ...p, added: true } : p));
    setTimeout(() => setPick(p => (p?.added ? null : p)), 900);
    window.getSelection()?.removeAllRanges();
  }

  const [controls, setControls] = useState({
    pending: null,
    answered: false,
    canSubmit: false,
    submit: null,
    next: null,
  });
  const bodyRef = useRef(null);

  useEffect(() => {
    if (!railOpen) return;
    function onKey(e) {
      if (e.key === "Escape") { closeRail(); return; }

      // Not while a modifier is held — those are browser navigation — and not
      // while someone is typing, or asking Resurface AI a question would move
      // the quiz underneath them every time they pressed left.
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target;
      if (el?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName || "")) return;

      if (e.key === "ArrowLeft" && onPrev) { e.preventDefault(); onPrev(); }
      if (e.key === "ArrowRight" && !isLast) { e.preventDefault(); onNext?.(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [railOpen, onPrev, onNext, isLast]);

  /* The rail has to outlive its own close. Unmounting on the click leaves the
     grid column animating shut around an empty space, which looks like the
     panel was deleted rather than closed — so it stays for the length of the
     transition and goes after.
   *
   * Mounting happens in openRail rather than here. Doing it in an effect would
   * be reacting to a state change the click already knew about, and it costs a
   * render. Only the delayed unmount needs a timer. */
  useEffect(() => {
    if (railOpen) return;
    const t = setTimeout(() => setRailMounted(false), 420);
    return () => clearTimeout(t);
  }, [railOpen]);

  /*
   * Where you are, not how you are doing.
   *
   * This read cleared/distinct — questions got right out of questions chosen
   * — so answering five and getting two right showed 2/15 while you were
   * looking at the sixth. It is the number in the corner of a quiz; people
   * read it as their position, and it told them their score.
   *
   * It was that way because a missed question is put back into the queue, so
   * a position counter would have had a total that climbed as you worked.
   * Repeating wrong ones is off by default now and opt-in when it is on, so
   * for almost everybody the queue is fixed at the length they asked for —
   * and for the person who turned it on, a total that grows is the truth:
   * there really are more cards to see.
   */
  const total = queue?.length ?? 0;
  const position = Math.min(idx + 1, total);
  /* Questions answered, the same count the rail's bar uses. It fills the
     moment you answer, so it agrees with the number beside it once the
     question in front of you is done, and is full only after the last. */
  const answered = Object.keys(sels).length;
  const progress = total > 0 ? Math.min(1, answered / total) : 0;
  /* Right answers in a row (2026-10-27): back from the furthest one
     answered, counting until a wrong one. A session only moves forwards,
     so queue order is answer order. Skipped questions don't break it. */
  let run = 0;
  for (const k of Object.keys(results ?? {}).map(Number).sort((a, b) => b - a)) {
    if (!results[k]?.correct) break;
    run++;
  }
  /* Pops when the run climbs onto a milestone — not on opening a session
     that is already on one. */
  const [comboPop, setComboPop] = useState(null);
  const lastRun = useRef(run);
  useEffect(() => {
    if (run > lastRun.current && isComboMilestone(run)) setComboPop({ n: run, at: Date.now() });
    lastRun.current = run;
  }, [run]);
  useEffect(() => {
    if (!comboPop) return;
    const t = setTimeout(() => setComboPop(null), COMBO_POP_MS);
    return () => clearTimeout(t);
  }, [comboPop]);
  const answeredThis = sel !== null;
  /* The dock is a window you keep open, not a reaction to being wrong: it
     stays across questions and asks about whichever one is in front of
     you, answered or not — a companion while you think, and a tutor once
     you have committed. Unanswered, it is not sent the correct option, so
     it can teach the ground without handing the answer over. */
  const showAi = aiMounted;
  const aiClosing = aiMounted && !aiOpen;
  const showNote = noteMounted && !showAi;
  const noteClosing = noteMounted && !noteOpen;
  const canCheck = !controls.answered && controls.canSubmit;
  const primaryLabel = canCheck
    ? "Check"
    : (isLast ? "Finish" : "Next");

  function handlePrimary() {
    if (canCheck) controls.submit?.();
    else onNext?.();
  }

  return (
    <div className={`quiz-shell${railOpen ? " is-rail" : ""}${showAi ? " is-ai" : ""}${showNote ? " is-note" : ""}${labsOpen ? " is-labs" : ""}`} role="dialog" aria-modal="true" aria-label="Study session">
      <LabValues open={labsOpen} onClose={() => setLabsOpen(false)} />
      {pick && createPortal(
        <button type="button" className={`note-pick${pick.added ? " is-added" : ""}`} style={{ left: pick.x, top: pick.y }}
          onPointerDown={e => e.preventDefault()} onClick={addPicked}>
          {pick.added
            ? <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            : <NotebookPen size={16} strokeWidth={2.2} aria-hidden="true" />}
          {pick.added ? "Added" : "Add to my notes"}
        </button>,
        document.body,
      )}
      <SideVideos videos={videos} railOpen={railOpen} aiOpen={showAi} />
      {clock && createPortal(<SessionClock clock={clock} />, document.body)}
      <header className={`quiz-shell__header${christmas ? " is-xmas" : ""}`}>
        {christmas && <><Snow contained fine /><FairyLights contained /></>}
        <button
          type="button"
          className="quiz-shell__close btn-press"
          onClick={onRequestExit}
          aria-label="Leave session"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>


        <div className="quiz-shell__progress-wrap">
          <div className="quiz-shell__progress" aria-hidden="true">
            <div
              className="quiz-shell__progress-fill"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>
          <span className="quiz-shell__count">
            {position}/{total}
          </span>

          <button
            type="button"
            className={`quiz-shell__tool btn-press${flaggedHere ? " is-on" : ""}`}
            onClick={toggleFlag}
            title={flaggedHere ? "Unmark" : "Mark for later"}
            aria-label={flaggedHere ? "Unmark" : "Mark for later"}
            aria-pressed={flaggedHere}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M7 3.4v17.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M7 5.2h11.2L14.4 9.6l3.8 4.4H7V5.2z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill={flaggedHere ? "currentColor" : "none"} />
            </svg>
          </button>

          <button
            type="button"
            className={`quiz-shell__tool btn-press${hideHere ? " is-on" : ""}`}
            onClick={() => setHideHere(h => !h)}
            title={hideHere ? "Show options straight away" : "Hide options until I'm ready"}
            aria-label={hideHere ? "Show options straight away" : "Hide options until I'm ready"}
            aria-pressed={hideHere}
          >
            {hideHere ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
          </button>

          <button
            type="button"
            className={`quiz-shell__tool btn-press${labsOpen ? " is-on" : ""}`}
            onClick={() => setLabsOpen(o => !o)}
            title="Lab values"
            aria-label="Lab values"
            aria-expanded={labsOpen}
          >
            <BeakerIcon size={17} />
          </button>

          {/* Premade (featured) questions are not yours to edit — unless you
              are an admin, when the edit goes into the deck itself. */}
          {canEdit(q) && <button
            type="button"
            className="quiz-shell__tool btn-press"
            onClick={() => setEditing(true)}
            title="Edit question"
            aria-label="Edit question"
          >
            <svg width="16" height="16" viewBox="0 0 15 15" fill="none" aria-hidden="true">
              <path
                d="M10.5 1.5L13.5 4.5L5 13H2V10L10.5 1.5Z"
                stroke="currentColor" strokeWidth="1.5"
                strokeLinecap="round" strokeLinejoin="round"
              />
            </svg>
          </button>}
        </div>
      </header>

      {/* The waterline: the header is a shade of chrome, the question sits
          below it, and the wave is the edge between them.
       *
       * Drawn as a hairline first, and it read as a straight line. Two periods
       * stretched across a wide screen is a wavelength near 1000px against
       * about 12px of amplitude, and a stroke cannot survive that ratio — the
       * landing's wave only reads at similar proportions because it is filled,
       * so the curve is an edge between two tones rather than a line.
       *
       * Still shorter than a section break — 28 to 46 against the landing's 36
       * to 64 — because this is a boundary inside a view rather than the gap
       * between two of them. Height is the only lever for how wavy it looks:
       * the curve's excursion is a proportion of the viewBox, so a taller wave
       * is a deeper one. Changing the path instead would have made every wave
       * in the app deeper, and the others sit where the landing put them. */}
      <Wave
        from="var(--c-bg)"
        to="var(--c-surface2)"
        height="clamp(16px, min(3.2vw, 4.2vh), 46px)"
      />

      <div className="quiz-shell__stage">
        {comboPop && !showAi && <ComboPop key={comboPop.at} n={comboPop.n} />}
        {markHint && !comboPop && !showAi && (
          <span className="combo mark-hint" role="status">
            <span className="combo__words">Marked for later. To report it, use <strong>Report a problem</strong> under the answer.</span>
          </span>
        )}
        {railMounted && (
          <aside className="quiz-rail" aria-label="Session progress">
            {/* Fixed-width inner, clipped by the aside. Without it the content
                reflows on every frame as the grid column widens — the title
                and the rows re-wrap the whole way open, which is the thing
                that makes an animated panel look cheap. */}
            <div className="quiz-rail__inner">
            <div className="quiz-rail__head">
              <h2 className="quiz-rail__title">Questions</h2>
              <RailScore results={results} />
            </div>
            <div className="quiz-rail__bar" aria-hidden="true">
              <div
                className="quiz-rail__bar-fill"
                style={{ transform: `scaleX(${answered / queue.length})` }}
              />
            </div>
            <QuestionNavigator
              queue={queue}
              idx={idx}
              sels={sels}
              results={results}
              flagged={flagged}
              onJump={onJump}
            />
            </div>
          </aside>
        )}

        {/* The questions list's toggle (Rafil, 2026-11-01): the usual
            sidebar mark, floating at the top left of the page under the
            blue, in place of a "Questions" button in the bottom bar. It
            sits on the question's column, so when the list opens it rides
            across with that edge and stays beside the list. */}
        <button
          type="button"
          className={`quiz-rail-toggle btn-press${railOpen ? " is-on" : ""}`}
          onClick={() => (railOpen ? closeRail() : openRail())}
          title={railOpen ? "Hide the questions list" : "Show the questions list"}
          aria-label={railOpen ? "Hide the questions list" : "Show the questions list"}
          aria-expanded={railOpen}
        >
          {railOpen
            ? <PanelLeftClose size={20} strokeWidth={2} aria-hidden="true" />
            : <PanelLeftOpen size={20} strokeWidth={2} aria-hidden="true" />}
        </button>

        {/* Who else from your year is doing questions (2026-11-14). */}
        {!showAi && !showNote && showLive && !liveSnoozed && <LiveStrip onDismiss={snoozeLive} />}

        {railOpen && (
          <button
            type="button"
            className="quiz-rail__scrim"
            aria-label="Close questions"
            onClick={closeRail}
          />
        )}

        <div ref={bodyRef} className={`quiz-shell__body${showAi ? " has-ai" : ""}${aiClosing ? " is-ai-closing" : ""}${showNote ? " has-note" : ""}${noteClosing ? " is-note-closing" : ""}`}>
          <div className="quiz-shell__main">
            <QuestionCard
              key={q.id}
              coverOptions={hideHere}
              q={q}
              sel={sel}
              onAnswer={onAnswer}
              onNext={onNext}
              onPrev={onPrev}
              onToggleBookmark={onToggleBookmark}
              isBookmarked={isBookmarked}
              isLast={isLast}
              nextLabel="Next question"
              onSaveEdit={onSaveEdit}
              focusMode
              hideActions
              aiOpen={aiOpen}
              onAiOpenChange={setAiOpen}
              onControlsChange={setControls}
              peerSplit={peerSplit}
              onOpenNote={notesCtx ? openNote : null}
            />
          </div>
          {showNote && (
            <div className={`ai-slot${noteClosing ? " is-closing" : ""}`}>
              <NoteDock q={q} append={append} closing={noteClosing} onClose={closeNote} />
            </div>
          )}
          {showAi && (
            /* The slot is what moves: it opens from nothing to the dock's
               width and closes back to nothing, so the question's column
               follows it continuously instead of snapping to a new width
               and sliding into place afterwards. The dock inside keeps its
               own width the whole time and is simply revealed, which is
               what stops its text reflowing on every frame. */
            <div className={`ai-slot${aiClosing ? " is-closing" : ""}`}>
              {/* Stays mounted across questions. The dock itself notices the
                  move: a new question, a cleared thread, new prompts. */}
              <ExplainChat q={q} picked={sel} answered={answeredThis} closing={aiClosing} sitting={sessionId} onClose={() => setAiOpen(false)} />
            </div>
          )}
        </div>
      </div>

      {editing && (
        <EditQuestionModal
          q={q}
          persist={persistFor(q)}
          onClose={() => setEditing(false)}
          onSave={updated => { setEditing(false); onSaveEdit?.(updated); }}
        />
      )}

      <footer className="quiz-shell__footer">
        <div className="quiz-shell__footer-bar">
          {/* Arrows flank the rail toggle rather than sitting by the primary:
              these three are all "which question am I on", and the button on
              the right is "what do I do with this one". Grouping them says so
              without a label.

              Not a duplicate of that button either. While a question is
              unanswered the primary reads "Check", so forward is the only way
              to skip one — and back had no footer control at all, it meant
              opening the rail. */}
          {/* Back and forward as one joined pair (Rafil, 2026-11-01): a solid
              grey pill with a hairline between, in place of two outlined
              circles. */}
          <div className="quiz-shell__nav quiz-pair" role="group" aria-label="Move between questions">
            <button
              type="button"
              className="quiz-pair__btn btn-press"
              onClick={() => onPrev?.()}
              disabled={!onPrev}
              aria-label="Previous question"
            >
              <NavChevron back />
            </button>
            <span className="quiz-pair__rule" aria-hidden="true" />
            <button
              type="button"
              className="quiz-pair__btn btn-press"
              onClick={() => onNext?.()}
              disabled={isLast}
              aria-label="Next question"
            >
              <NavChevron />
            </button>
          </div>
          {/* The dock's name, ruled off and set just left of Next. The
              stretch of bar before it stays empty. */}
          <button
            type="button"
            className={`quiz-ai-toggle${aiOpen ? " is-on" : ""}`}
            onClick={() => setAiOpen(o => !o)}
            title={aiOpen ? "Close Resurface AI" : "Open Resurface AI"}
            aria-pressed={aiOpen}
          >
            <span className="quiz-ai-toggle__label">
              <span className="quiz-ai-toggle__name">Resurface</span>
              <span className="quiz-ai-toggle__ai">AI</span>
            </span>
          </button>
          <div className="quiz-shell__foot-right">
            <button
              type="button"
              className="quiz-shell__foot-btn quiz-shell__foot-btn--primary btn-press"
              onClick={handlePrimary}
            >
              {primaryLabel}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* The time left in a timed session, floating at the top right of the screen.
   It turns red in the last minute and calls onUp once when it reaches zero. */
function SessionClock({ clock }) {
  const [now, setNow] = useState(() => Date.now());
  const started = clock?.startedAt ?? null;
  const onUp = useRef(null);
  useEffect(() => { onUp.current = clock?.onUp ?? null; });
  const fired = useRef(null);
  useEffect(() => {
    if (started == null) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [started]);
  const left = clock ? clock.startedAt + clock.limitMs - now : 0;
  useEffect(() => {
    if (started == null || left > 0 || fired.current === started) return;
    fired.current = started;
    onUp.current?.();
  }, [started, left]);
  if (!clock) return null;
  return (
    <div className={`session-clock${left < 60_000 ? " is-low" : ""}`} role="timer" aria-label={`Time left ${formatClock(left)}`}>
      <Timer size={15} strokeWidth={2.4} aria-hidden="true" />
      <span>{formatClock(left)}</span>
    </div>
  );
}

/*
 * This session's score, beside the list's title (Rafil, 2026-11-10): the
 * percentage and "correct", nothing until the first answer. The eye hides
 * it, on this device, until shown again.
 */
const HIDE_KEY = "rs_hide_score";
const readHidden = () => { try { return localStorage.getItem(HIDE_KEY) === "1"; } catch { return false; } };

function RailScore({ results }) {
  const [hidden, setHidden] = useState(readHidden);
  const done = Object.values(results ?? {}).filter(Boolean);
  if (!done.length) return null;
  const pct = Math.round((done.filter(r => r.correct).length / done.length) * 100);
  const toggle = () => {
    const next = !hidden;
    setHidden(next);
    try { localStorage.setItem(HIDE_KEY, next ? "1" : "0"); } catch { /* private mode: this visit only */ }
  };
  const Icon = hidden ? Eye : EyeOff;
  return (
    <span className="rail-score">
      <span className="rail-score__pct" aria-label={hidden ? "Score hidden" : undefined}>{hidden ? "••" : pct}%</span>
      <span className="rail-score__word">correct</span>
      <button type="button" className="rail-score__eye btn-press" onClick={toggle}
        aria-label={hidden ? "Show score" : "Hide score"} title={hidden ? "Show score" : "Hide score"}>
        <Icon size={15} strokeWidth={1.9} aria-hidden="true" />
      </button>
    </span>
  );
}
