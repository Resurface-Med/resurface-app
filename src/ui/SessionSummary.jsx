import { useState } from "react";
import { timedLine } from "../lib/timed";
import { C, h1, pageSub, sectionH, eyebrowField, primaryBtn, btnGhost } from "./theme";
import ProgressBar from "./ProgressBar";
import Wave from "./Wave";

/**
 * The end of a session.
 *
 * The previous version had four surfaces stacked inside each other — blue
 * field, white sheet, a grey panel, then white cards on top of that — for a
 * screen with three things on it. It also printed the same sentence twice,
 * once under the title and again inside the panel, and led with a praise chip
 * that told you nothing the score did not.
 *
 * This is the same shape as Dashboard, Progress and Leaderboard: eyebrow,
 * result, one line, then sections separated by rules rather than by boxes.
 * Nothing is repeated, and nothing is on the page that has no job.
 */

/**
 * A reaction, not an explanation.
 *
 * Every one of these used to end in the spaced-repetition mechanic — that the
 * misses come back sooner and the rest come back spaced further apart. The
 * landing page says that five times over, which is its job; saying it again
 * after every session, forever, tells someone a fact they learned before they
 * signed up.
 *
 * None of them restate the score either. The count is set in 60px directly
 * above this line, so "All correct" underneath it was the same redundancy in
 * miniature.
 *
 * None of them may be at the reader's expense (Rafil, 2026-11-17: "make the
 * statements less harsh"). "Rough one. Lock in." under a 40% read as a
 * telling-off, and "Nearly perfect. Nearly." took the shine off a good score.
 * Low scores get the most care: they are who is closest to closing the app.
 */
function verdictLine(correct, total) {
  if (total === 0) return "Nothing answered.";
  if (correct === total) return "Clean sweep. Nicely done.";
  const pct = correct / total;
  if (pct >= 0.8) return "Really solid.";
  if (pct >= 0.6) return "Good going.";
  if (pct >= 0.4) return "Decent effort. The misses are below.";
  return "A tough set. That's what practice is for.";
}

const band = {
  maxWidth: 1080,
  margin: "0 auto",
  padding: "0 clamp(20px, 3vw, 40px)",
  width: "100%",
};

export default function SessionSummary({ results, title, onRestart, onChangeSettings, onDrillWrong, onOpenPast = null, reward = null, timed = null }) {
  const [showWrong, setShowWrong] = useState(false);

  /* Skipped questions aren't scored (2026-11-05); they stay in the list of
     ones to look at again. */
  const answered = results.filter(r => !r.skipped);
  const skipped = results.length - answered.length;
  const total = answered.length;
  const correct = answered.filter(r => r.correct).length;
  const pct = total ? Math.round((correct / total) * 100) : null;
  const wrongOnes = results.filter(r => !r.correct);
  const canRedo = Boolean(onDrillWrong) && wrongOnes.length > 0;

  const byCat = {};
  for (const r of answered) {
    if (!byCat[r.cat]) byCat[r.cat] = { correct: 0, total: 0 };
    byCat[r.cat].total += 1;
    if (r.correct) byCat[r.cat].correct += 1;
  }

  /* Only topics that actually lost marks. The old list included every topic in
     the session, sorted, under the heading "Focus next on these topics" — so a
     clean run was told to focus next on a topic it had just scored full marks
     on, with a full green bar underneath saying so. */
  const shaky = Object.entries(byCat)
    .map(([cat, s]) => ({ cat, ...s, pct: Math.round((s.correct / s.total) * 100) }))
    .filter(row => row.correct < row.total)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 5);
  /* Only worth showing when the session mixed lectures: with one, its single
     row repeated the score at the top ("7/10" under "7 of 10 correct") and
     read as nonsense (Rafil, 2026-11-23). */
  const showShaky = shaky.length > 0 && Object.keys(byCat).length > 1;

  /* A clean run has no misses to list, so it lists what you answered
     instead: the screen keeps the same shape either way, rather than two
     buttons floating in an empty sheet (Rafil, 2026-10-20). */
  const clean = wrongOnes.length === 0;
  const listed = clean ? results : wrongOnes;

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
      <div className="page-band-clip"><div className="page-band" style={{ ...band, paddingTop: "clamp(24px, 4vh, 40px)", paddingBottom: "clamp(22px, 3vh, 32px)" }}>
        <span style={eyebrowField} data-in="left">{title}</span>

        {/* The count leads, because it carries the sample size; the
            percentage sits beside it, quieter, for comparing one session with
            the next (Rafil, 2026-11-17). It never wraps away from itself. */}
        <h1 data-in="left" style={{ ...h1, fontSize: "clamp(38px, 5.6vw, 60px)", letterSpacing: "-2.2px", margin: "12px 0 0", "--i": 1 }}>
          {correct} <span className="sum-of">of</span> {total} <span className="sum-of">correct</span>
          {pct !== null && <> <span className="sum-pct"><span className="sum-of">·</span> {pct}%</span></>}
        </h1>

        <p data-in="left" style={{ ...pageSub, maxWidth: "44ch", "--i": 2 }}>
          {verdictLine(correct, total)}
          {skipped > 0 && <> {skipped} skipped, not counted.</>}
          {timed && <> {timedLine(timed)}</>}
        </p>
      </div>

      </div>
      <div className="page-follow">
      <Wave from="transparent" to="var(--c-card-solid)" />

      <div
        className="sum-sheet-wrap"
        style={{ background: "var(--c-card-solid)", flex: 1, paddingBottom: "clamp(28px, 4vh, 56px)" }}
      >
        <div
          className="sum-sheet"
          style={{ ...band, maxWidth: 720, paddingTop: "clamp(18px, 2.8vh, 32px)" }}
        >
          {reward}
          {showShaky && (
            <section className="sum-section" data-in="rise" style={{ "--i": 3 }}>
              <div className="prog-section-head">
                <h2 style={{ ...sectionH, margin: 0 }}>Where you dropped marks</h2>
                <span className="prog-section-note">By lecture, weakest first</span>
              </div>
              <div className="sum-topics">
                {shaky.map(({ cat, correct: c, total: t, pct: p }) => (
                  <div key={cat} className="sum-topic">
                    <div className="sum-topic-line">
                      <span className="sum-topic-name">{cat}</span>
                      <span className="sum-topic-count">{c} of {t} right</span>
                    </div>
                    <ProgressBar value={p} colour={p < 50 ? C.danger : p < 80 ? C.warning : C.accent} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {listed.length > 0 && (
            <section className="sum-section" data-in="rise" style={{ "--i": 4 }}>
              <button
                type="button"
                className="sum-disclose"
                onClick={() => setShowWrong(v => !v)}
                aria-expanded={showWrong}
              >
                <span>
                  <span style={{ ...sectionH, display: "block" }}>{clean ? "Your questions" : "Questions you got wrong"}</span>
                  <span className="prog-section-note">
                    {clean ? (total === 1 ? "You got it right" : total === 2 ? "Both right" : `All ${total} right`) : `${wrongOnes.length} to review`}
                  </span>
                </span>
                <span className={`prog-chevron${showWrong ? " is-open" : ""}`} aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 18 18" fill="none">
                    <path d="M6.5 3.5L12 9l-5.5 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>

              {showWrong && (
                <ol className="sum-missed">
                  {listed.map(r => (
                    <li key={r.id} className="sum-missed-item">
                      <p className="sum-missed-q">{r.q}</p>
                      <p className="sum-missed-row">
                        <span className="sum-missed-lbl is-ok">Answer</span>
                        <span>{r.correctAnswer}</span>
                      </p>
                      {!r.correct && r.yourAnswer && (
                        <p className="sum-missed-row">
                          <span className="sum-missed-lbl is-bad">You put</span>
                          <span>{r.yourAnswer}</span>
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}

          {/* Three tiers, sized to their labels. They used to be stretched by
              flex: 1 1 200px, which set their widths from a basis rather than
              from anything meaningful and handed the longest label the
              smallest one — so "Change settings" wrapped onto two lines while
              the others did not, and the row came out ragged. */}
          {/* Redo wrong leads, in blue, when there is anything to redo, and
              Practice again takes the soft button (Rafil, 2026-11-23). With
              nothing wrong, Practice again is the blue one. */}
          <div className="sum-actions" data-in="rise" style={{ "--i": 5 }}>
            {canRedo && (
              <button
                type="button"
                className="btn-press"
                style={primaryBtn}
                onClick={() => onDrillWrong(wrongOnes.map(r => r.id))}
              >
                Redo wrong
              </button>
            )}

            <button
              type="button"
              className={`btn-press${canRedo ? " sum-btn-soft" : ""}`}
              style={canRedo ? undefined : primaryBtn}
              onClick={onRestart}
            >
              Practice again
            </button>

            {/* Where this goes: the deck list, to pick what is next. It was
                "Change settings", which said nothing about leaving. */}
            {onChangeSettings && (
              <button type="button" className="btn-press" onClick={onChangeSettings} style={btnGhost}>
                Back to Study
              </button>
            )}
          </div>

          {/* For the ones to look at later (a student: "sometimes I cba to go
              through the incorrect ones in that moment"). */}
          {onOpenPast && wrongOnes.length > 0 && (
            <p className="sum-later" data-in="rise" style={{ "--i": 6 }}>
              Not now? They’ll wait for you in{" "}
              <button type="button" className="gen-link" onClick={onOpenPast}>Past sessions</button>.
            </p>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
