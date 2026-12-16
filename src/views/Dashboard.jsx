import { useEffect, useMemo, useRef } from "react";
import StreakFlame from "../ui/StreakFlame";
import { C, V, h1, sectionH, eyebrowField, OF } from "../ui/theme";
import Wave from "../ui/Wave";
import GoArrow from "../ui/GoArrow";
import ActivityHeatmap from "../ui/ActivityHeatmap";
import YearStanding from "../ui/YearStanding";
import { QUESTIONS } from "../data";
import { Rich } from "../ui/Announcements";
import { seenCount, share } from "../lib/progress";
import { formatStudyTime } from "../lib/studyTime";

/**
 * The home screen.
 *
 * Two panes of comparable weight below the wave: where you stand in the bank,
 * and what you have been doing. Topic-level detail lives on Progress — this
 * page answers "how far am I and am I keeping at it", and hands off anything
 * that needs reading rather than glancing.
 *
 * Every number sits inside the block it describes. The version that kept a
 * strip of figures across the foot of the page had them belonging to nothing,
 * which is both the reason it looked wrong and the reason nobody read it.
 */


export default function Dashboard({ displayName = "",
  pStats, streak, dueCount, setView,
  activity = {}, srCards: _srCards = {}, dailyGoal: _dailyGoal = 20, studySeconds = null, onGoalChange: _onGoalChange, onStudy,
  welcome = null,
  studyYear = null, userId = null,
  /* The note's ways in, from App: [{ label, primary, run }]. */
  welcomeActions = null,
  onReplayWelcome = null,
  /* Which questions count towards "attempted": your year and your decks. */
  inBank = null,
}) {
  const totalT = Object.values(pStats).reduce((s, v) => s + v.total, 0);
  const totalC = Object.values(pStats).reduce((s, v) => s + v.correct, 0);
  const acc = totalT > 0 ? Math.round(totalC / totalT * 100) : null;
  const total = QUESTIONS.length;
  const seen = seenCount(QUESTIONS, pStats);
  /* The bank you're measured against (2026-11-04): your own year's
     Resurface decks and your own decks, not every year's. Without a year
     set, everything. */
  const bank = useMemo(() => (inBank ? QUESTIONS.filter(inBank) : QUESTIONS), [inBank, pStats]); // eslint-disable-line react-hooks/exhaustive-deps
  const bankTotal = bank.length;
  const bankSeen = useMemo(() => seenCount(bank, pStats), [bank, pStats]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = String(displayName || "").trim().split(/\s+/)[0] || "";
  const todayLabel = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  // Two actions, max: reviews that are due, and open practice. Wrong-answer
  // drilling lives inside Practice as a scope — it does not need a third door.
  /* Nothing to study yet. The app shipped 506 questions until October, and
     this screen still spoke as if it did: "Start studying" into an empty
     list, "All 0 questions are waiting." Three of the first nine accounts
     signed up here and did nothing else. Without questions it has one job,
     which is to get your first lecture in. */
  /* ?firstrun on a preview build: this screen as a brand-new account sees
     it, film and all, without making one. Nothing is saved. */
  const previewFirstRun = __PREVIEW_TOOLS__ && new URLSearchParams(window.location.search).has("firstrun");
  /* "New" means none of your own yet. Featured decks (Year 2 by Jacob) give
     everyone questions from the first minute, which had hidden this screen —
     film and all — from every new account (2026-10-18). Those can be
     practised from here too, so Practice sits beside the first step. */
  const ownCount = QUESTIONS.filter(q => !q.featured).length;
  /* …and only until they have answered something: one answer and Home goes
     back to showing their progress, Jacob's deck or not. */
  const empty = (ownCount === 0 && totalT === 0) || previewFirstRun;


  /* With the welcome note on the sheet, the band holds the two ways to
     start and nothing else — the note says the rest. */
  const actions = empty && welcome && welcomeActions
    ? welcomeActions.map((a, i) => ({ ...a, scope: `welcome-${i}` }))
    : empty
    ? [
        { scope: "generate", label: "Turn your content into questions", primary: true },
        ...(total > 0 ? [{ scope: "all", label: "Practice", primary: false }] : []),
      ]
    : dueCount > 0
    ? [
        { scope: "due", label: `Review ${dueCount} due`, primary: true },
        { scope: "all", label: "Practice", primary: false },
      ]
    : [
        { scope: "all", label: seen === 0 ? "Start studying" : "Practice", primary: true },
      ];

  const band = {
    maxWidth: 1180,
    margin: "0 auto",
    padding: "0 clamp(20px, 3vw, 40px)",
    width: "100%",
  };

  const showWelcome = empty && welcome;
  const sheetRef = useRef(null);
  const tileRef = useRef(null);

  /* The note is the whole sheet on a tall screen. On a short one it is
     scaled down to fit under the greeting, the same way the reveal fits
     it to the window, rather than the home page scrolling to the signature. */
  useEffect(() => {
    if (!showWelcome) return;
    const measure = () => {
      const sheet = sheetRef.current;
      const tile = tileRef.current;
      if (!sheet || !tile) return;
      tile.style.zoom = "1";
      const cs = getComputedStyle(sheet);
      const room = sheet.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (room <= 0 || tile.offsetHeight <= 0) return;
      const inner = sheet.firstElementChild;
      const chrome = inner ? Math.max(0, inner.offsetHeight - tile.offsetHeight) : 0;
      const allowed = room - chrome;
      const s = tile.offsetHeight > allowed ? Math.max(0.7, allowed / tile.offsetHeight) : 1;
      tile.style.zoom = String(s);
    };
    measure();
    document.fonts?.ready?.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [showWelcome, welcome]);

  return (
    <div className={showWelcome ? "home-welcome" : undefined} style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
      {/* ── Blue field: who you are, and the one thing to do ───────── */}
      <div className="page-band-clip"><div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(20px, 3vh, 30px)" }}>
        <header style={{
          display: "flex", justifyContent: "space-between", alignItems: "flex-end",
          gap: 20, flexWrap: "wrap",
        }}>
          <div data-in="left" style={{ "--i": 0 }}>
            <span style={{ ...eyebrowField, background: "none", padding: 0, borderRadius: 0, fontSize: 15, fontWeight: 500, color: OF.soft }}>{todayLabel}</span>
            {/* By name (Rafil, 2026-11-02): the first word of their display
                name, so "Zain Arghandawi" is greeted as Zain. */}
            <h1 style={{ ...h1, marginTop: 10 }}>{greeting}{firstName ? `, ${firstName}` : ""}.</h1>
            <YearStanding studyYear={studyYear} userId={userId} onOpen={() => setView(V.LEADERBOARD)} />
          </div>

          {streak.streak > 0 && (
            <div data-in="right" style={{ flexShrink: 0, "--i": 1 }}>
              <StreakFlame className="streak--home" days={streak.streak} best={streak.longest} />
            </div>
          )}
        </header>

        <div style={{
          display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
          marginTop: "clamp(16px, 2.4vh, 24px)",
        }}>
          {actions.map((a, i) => (
            <button
              key={a.scope}
              onClick={() => (a.run ? a.run() : a.scope === "generate" ? setView?.(V.GENERATE) : onStudy?.(a.scope))}
              className="btn-press"
              data-in="pop"
              style={{ "--i": 2 + i, ...(a.primary ? {
                background: "var(--c-field-object)", color: "var(--c-field-object-ink)", border: "none",
                borderRadius: "var(--r-pill)", padding: "11px 22px",
                fontFamily: "inherit", fontSize: 15, fontWeight: 600, cursor: "pointer",
                boxShadow: "none",
                display: "flex", alignItems: "center", gap: 7,
              } : {
                background: "var(--c-field-ghost)", color: OF.text,
                border: "1px solid var(--c-field-ghost-line)",
                borderRadius: "var(--r-pill)", padding: "11px 20px",
                fontFamily: "inherit", fontSize: 15, fontWeight: 500, cursor: "pointer",
              }) }}
            >
              {a.label}{a.primary ? <GoArrow /> : null}
            </button>
          ))}
        </div>
        {empty && !welcome && (
          <p data-in="rise" style={{ "--i": 3, margin: "12px 0 0", fontSize: 15, color: OF.soft, maxWidth: 520, lineHeight: 1.5 }}>
            Drop in your slides, a PDF or an Anki deck, and get exam-style questions in about thirty seconds.
          </p>
        )}
      </div>

      </div>
      <div className="page-follow">
      <Wave className="page-wave" from="transparent" to="var(--c-card-solid)" height="clamp(28px, min(4vw, 6vh), 64px)" />

      {/* ── Sheet: where you stand, and what you've been doing ─────── */}
      <div ref={sheetRef} className={`home-sheet${empty ? "" : " is-dash"}`} style={{ background: "var(--c-card-solid)", flex: 1, paddingBottom: showWelcome ? 12 : "clamp(24px, 4vh, 48px)" }}>
        <div style={{ ...band, paddingTop: "clamp(16px, 2.6vh, 28px)" }}>
          {empty ? (
            /* The welcome note, whole, on a sheet of paper on the app's blue
               (Rafil, 2026-10-20). Clicking it plays the reveal again. */
            welcome ? (
              <section data-in="rise" style={{ "--i": 5 }}>
                {/* A div, not a button: the note has links in it (an email
                    address), which a button cannot hold. Clicking a link
                    follows it; anywhere else plays the reveal. */}
                <div ref={tileRef} className="note-tile" role="button" tabIndex={0} aria-label="Read the welcome note"
                  onClick={e => { if (!e.target.closest("a")) onReplayWelcome?.(); }}
                  onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onReplayWelcome?.(); } }}>
                  {(() => {
                    const blocks = String(welcome.body || "").trim().split(/\n{2,}/);
                    const last = blocks[blocks.length - 1]?.trim() ?? "";
                    const sig = blocks.length > 1 && last.length <= 24 && !/[.!?:]$/.test(last) ? last : null;
                    const text = sig ? blocks.slice(0, -1).join("\n\n") : welcome.body;
                    return (
                      <span className="note-paper ruled">
                        <span className="note-paper__title">{welcome.title}</span>
                        <Rich text={text} />
                        {sig && <span className="note-paper__sig">{sig}</span>}
                      </span>
                    );
                  })()}
                  <span className="note-tile__cue">Read the note again <GoArrow /></span>
                </div>
              </section>
            ) : null
          ) : (
          <div className="dash-split">

            <section data-in="rise" style={{ "--i": 5 }}>
              <h2 style={sectionH}>Your progress</h2>
              {/* No card (2026-11-04): a box showed every pixel it didn't fill
                  beside the calendar; open, ending earlier reads naturally. */}
              <div className="dash-card is-open">
              {/* How much of the bank you've been through (2026-11-04): the
                  share large, the counts beside it, one slim bar under. */}
              <div className="home-bank" data-in="rise" style={{ "--i": 6 }}>
                <span className="home-bank__pct">{bankSeen === 0 ? "0%" : `${Math.max(1, Math.round((bankSeen / bankTotal) * 100))}%`}</span>
                <span className="home-bank__of">{bankSeen.toLocaleString()} of {bankTotal.toLocaleString()} questions attempted</span>
              </div>
              <div className="home-bank__bar" data-in="grow" style={{ "--i": 7 }} aria-hidden="true">
                <span style={{ width: `${bankSeen === 0 ? 0 : Math.max(1.2, share(bankSeen, bankTotal) * 100)}%` }} />
              </div>

              {/* The three figures that matter, large (Rafil, 2026-11-04);
                  mastered and seen are in the bar above and on Progress. */}
              <div className="home-figs">
                <div data-in="rise" style={{ "--i": 7 }}>
                  <span className="home-fig__n">{totalT.toLocaleString()}</span>
                  <span className="home-fig__l">Questions answered</span>
                </div>
                <div data-in="rise" style={{ "--i": 8 }}>
                  <span className="home-fig__n">{studySeconds == null ? "—" : formatStudyTime(studySeconds)}</span>
                  <span className="home-fig__l">Time studied</span>
                </div>
                <div data-in="rise" style={{ "--i": 9 }}>
                  <span className="home-fig__n">{acc === null ? "—" : `${acc}%`}</span>
                  <span className="home-fig__l">Accuracy</span>
                </div>
              </div>
              </div>
            </section>

            <section data-in="rise" style={{ "--i": 7 }}>
              <ActivityHeatmap activity={activity} />

            </section>

          </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
