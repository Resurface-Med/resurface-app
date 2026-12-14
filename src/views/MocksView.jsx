import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PanelLeftClose, PanelLeftOpen, Timer } from "lucide-react";
import { supabase } from "../lib/supabase";
import { h1 } from "../ui/theme";
import Wave from "../ui/Wave";
import NavChevron from "../ui/NavChevron";
import QuestionCard from "../ui/QuestionCard";
import QuestionImage from "../ui/QuestionImage";
import QuestionExhibit from "../ui/QuestionExhibit";
import QuestionNavigator from "../ui/QuestionNavigator";
import { confirm } from "../ui/Confirm";

/**
 * Mocks (2026-12-14): full timed papers in the style of the real ARU SBA
 * mocks, in place of What's new in the sidebar.
 *
 * A paper is sat like the exam: one question at a time, nothing marked
 * until it's handed in, a countdown you can hide (the real exam shows none,
 * the invigilator calls the time), flags, and a list to jump around in.
 * It can't be paused or resumed (Rafil, 2026-12-14): the clock is real
 * time, leaving hands it in, and a paper left open when the tab closed is
 * handed in as it was the next time Mocks opens.
 * Marking happens in the database (mock_submit, 0131): the answers aren't
 * sent until the paper is handed in. Then a score, how the year did, and a
 * review of every question with its explanation.
 */

const band = { maxWidth: 1180, margin: "0 auto", padding: "0 clamp(20px, 3vw, 40px)", width: "100%" };
const LETTERS = "ABCDE";
const saveKey = id => `rs-mock:${id}`;

function readSaved(id) {
  try { return JSON.parse(localStorage.getItem(saveKey(id)) || "null"); } catch { return null; }
}
function writeSaved(id, v) {
  try { if (v) localStorage.setItem(saveKey(id), JSON.stringify(v)); else localStorage.removeItem(saveKey(id)); } catch { /* storage refused */ }
}

async function rpc(name, args) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}

function clock(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const mm = String(m).padStart(h ? 2 : 1, "0"), ss = String(sec).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
const pct = x => `${Math.round(x * 100)}%`;

/* A question from a paper, in the shape the app's question card reads. The
   ids sit far above the bank's, so nothing confuses them with bank questions. */
function toQ(p, i) {
  return { ...p, id: 2_000_000_000 + i, optExp: p.optExp ?? [], featured: false, gen: false };
}

export default function MocksView() {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [sitting, setSitting] = useState(null);    // { paper, startedAt }
  const [result, setResult] = useState(null);      // { paper, data, picks, seconds, note }
  const [report, setReport] = useState(false);     // the in-depth review is open
  const [review, setReview] = useState(null);      // { at } — one question in full

  const load = useCallback(() => {
    rpc("mock_list").then(d => { setList(d ?? []); setError(""); }, e => setError(e.message || "Couldn't load the mocks."));
  }, []);
  useEffect(() => { load(); }, [load]);

  /* A paper still open from last time (the tab closed mid-way) is handed
     in as it was, not resumed. */
  const handling = useRef(false);
  useEffect(() => {
    if (!list || handling.current) return;
    const left = list.find(p => readSaved(p.id));
    if (!left) return;
    handling.current = true;
    const saved = readSaved(left.id);
    const limit = left.minutes * 60_000;
    const secs = Math.round(Math.min(limit, Math.max(0, Date.now() - (saved.startedAt ?? Date.now()))) / 1000);
    rpc("mock_submit", { pid: left.id, picks: saved.picks, secs })
      .then(data => {
        writeSaved(left.id, null);
        setResult({ paper: left, data, picks: saved.picks, seconds: secs, note: "You left this paper part-way through, so it was handed in as it was." });
        load();
      }, e => setError(e.message))
      .finally(() => { handling.current = false; });
  }, [list, load]);

  async function start(p) {
    const go = await confirm({
      title: `Start ${p.title}?`,
      body: `${p.questions} questions in ${p.minutes} minutes. Like the real exam, the clock can't be paused and you can't come back to it later: leaving hands it in.`,
      action: "Start",
      cancel: "Not now",
    });
    if (!go) return;
    try {
      const paper = await rpc("mock_paper", { pid: p.id });
      if (!paper) throw new Error("That paper isn't available.");
      setSitting({ paper, startedAt: Date.now() });
    } catch (e) { setError(e.message); }
  }

  async function openReview(p) {
    try {
      const d = await rpc("mock_review", { pid: p.id });
      if (!d) return;
      setResult({ paper: p, data: { ...d, cohort: null }, picks: d.answers, seconds: d.seconds });
      setReport(true);
    } catch (e) { setError(e.message); }
  }

  const years = useMemo(() => {
    const by = new Map();
    for (const p of list ?? []) { if (!by.has(p.year)) by.set(p.year, []); by.get(p.year).push(p); }
    return [...by.entries()].sort((a, b) => a[0] - b[0]);
  }, [list]);

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
      <div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(18px, 2.8vh, 28px)" }}>
        <h1 data-in="left" style={{ ...h1, margin: 0, "--i": 0 }}>Mocks</h1>
        <p className="mocks-sub" data-in="left" style={{ "--i": 1 }}>Full papers set like the real exam: timed, and marked only when you hand in.</p>
      </div>
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div style={{ ...band, paddingTop: "clamp(16px, 2.6vh, 28px)", paddingBottom: "clamp(36px, 5vh, 56px)" }}>
          {error && <p className="mocks-error" role="alert">{error}</p>}
          {!list ? null : list.length === 0 ? (
            <div className="prog-blank"><div className="prog-blank-inner">
              <h2 className="prog-blank-title">No mocks yet</h2>
              <p className="prog-blank-body">Papers are on their way. They'll appear here, by year.</p>
            </div></div>
          ) : (
            years.map(([year, papers]) => (
              <section key={year} className="mocks-year">
                <h2 className="mocks-year__title">Year {year}</h2>
                <ul className="mocks-list">
                  {papers.map((p, i) => {
                    return (
                      <li key={p.id} className="mock-row" data-in="rise" style={{ "--i": i }}>
                        <div className="mock-row__main">
                          <span className="mock-row__title">
                            {p.title}
                            {!p.published && <span className="mock-row__draft">Draft, admins only</span>}
                          </span>
                          <span className="mock-row__meta">{p.questions} questions · {p.minutes} minutes</span>
                        </div>
                        <div className="mock-row__stat">
                          {p.best != null ? <span className="mock-row__state">Best <b>{pct(p.best)}</b></span>
                            : <span className="mock-row__state is-new">Not sat yet</span>}
                          {p.cohort?.n > 0 && <span className="mock-row__cohort">Year average {pct(p.cohort.mean)} · {p.cohort.n} sat</span>}
                        </div>
                        <div className="mock-row__acts">
                          {p.attempts > 0 && (
                            <button type="button" className="gen-link" onClick={() => openReview(p)}>Review</button>
                          )}
                          <button type="button" className="mock-row__go btn-press" onClick={() => start(p)} disabled={!p.questions}>
                            {p.attempts > 0 ? "Sit again" : "Start"}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>

      {sitting && (
        <MockExam paper={sitting.paper} startedAt={sitting.startedAt}
          onSubmitted={(data, picks, seconds) => { setSitting(null); setResult({ paper: sitting.paper, data, picks, seconds }); load(); }} />
      )}
      {result && !report && (
        <MockResult result={result} onReport={() => setReport(true)} onClose={() => setResult(null)} />
      )}
      {result && report && !review && (
        <MockReport result={result} onOpen={at => setReview({ at })} onClose={() => { setReport(false); setResult(null); }} />
      )}
      {result && review && <MockReview review={{ ...result, at: review.at }} onClose={() => setReview(null)} />}
    </div>
  );
}

/* ── Sitting a paper ─────────────────────────────────────────────── */

function MockExam({ paper, startedAt, onSubmitted }) {
  const qs = paper.questions;
  const n = qs.length;
  const limitMs = paper.minutes * 60_000;
  const [picks, setPicks] = useState(() => Array(n).fill(null));
  const [flags, setFlags] = useState(() => new Set());
  const [idx, setIdx] = useState(0);
  /* Real time from the start, like an exam room: it keeps running if the
     tab is hidden. */
  const [now, setNow] = useState(() => Date.now());
  const elapsed = now - startedAt;
  const [showClock, setShowClock] = useState(true);
  const [railOpen, setRailOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const sent = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  /* Kept on the device only so a paper left open when the tab closed can be
     handed in as it was next time, never to resume it. */
  useEffect(() => {
    if (!sent.current) writeSaved(paper.id, { picks, startedAt });
  }, [paper.id, picks, startedAt]);

  /* Closing or reloading the tab asks first. */
  useEffect(() => {
    const warn = e => { if (!sent.current) { e.preventDefault(); e.returnValue = ""; } };
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, []);

  const submit = useCallback(async () => {
    if (sent.current) return;
    sent.current = true;
    setSending(true);
    try {
      const secs = Math.round(Math.min(elapsed, limitMs) / 1000);
      const data = await rpc("mock_submit", { pid: paper.id, picks, secs });
      writeSaved(paper.id, null);
      onSubmitted(data, picks, secs);
    } catch (e) {
      sent.current = false;
      setSending(false);
      confirm({ title: "Couldn't hand it in", body: `${e.message}. Your answers are kept on this device; try again in a moment.`, action: "OK" });
    }
  }, [elapsed, limitMs, paper.id, picks, onSubmitted]);

  const left = limitMs - elapsed;
  useEffect(() => { if (left <= 0) submit(); }, [left, submit]);

  const answered = picks.filter(p => p !== null).length;
  async function leave() {
    const blank = n - answered;
    const ok = await confirm({
      title: "Leave and hand in?",
      body: `Mocks can't be paused or picked up later, just like the real exam, so leaving hands in your paper as it is${blank ? `, with ${blank} question${blank === 1 ? "" : "s"} unanswered` : ""}.`,
      action: "Hand in and leave",
      cancel: "Keep going",
    });
    if (ok) submit();
  }
  async function finish() {
    const blank = n - answered;
    const flagged = flags.size;
    const ok = await confirm({
      title: "Hand in this paper?",
      body: [
        blank ? `${blank} question${blank === 1 ? " is" : "s are"} unanswered.` : "Every question is answered.",
        flagged ? `${flagged} ${flagged === 1 ? "is" : "are"} flagged.` : "",
        "You can't change answers after this.",
      ].filter(Boolean).join(" "),
      action: "Hand in",
    });
    if (ok) submit();
  }

  const go = i => setIdx(Math.max(0, Math.min(n - 1, i)));
  const pick = i => setPicks(p => { const c = [...p]; c[idx] = c[idx] === i ? null : i; return c; });
  const toggleFlag = () => setFlags(f => { const s = new Set(f); if (s.has(idx)) s.delete(idx); else s.add(idx); return s; });

  useEffect(() => {
    const on = e => {
      if (e.target.closest?.("input, textarea, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      const li = LETTERS.indexOf(k);
      if (li >= 0 && li < (qs[idx]?.opts?.length ?? 0)) { e.preventDefault(); setPicks(p => { const c = [...p]; c[idx] = li; return c; }); }
      else if (e.key === "ArrowRight") { e.preventDefault(); go(idx + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(idx - 1); }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  });

  const q = qs[idx];
  const navQueue = useMemo(() => qs.map((_, i) => ({ id: i })), [qs]);
  const sels = picks.map(p => (p === null ? undefined : p));

  return (
    <div className={`quiz-shell mock-shell${railOpen ? " is-rail" : ""}`} role="dialog" aria-modal="true" aria-label={paper.title}>
      <header className="quiz-shell__header">
        <button type="button" className="quiz-shell__close btn-press" onClick={leave} aria-label="Leave and hand in" title="Leave and hand in">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <div className="quiz-shell__progress-wrap">
          <div className="quiz-shell__progress" aria-hidden="true">
            <div className="quiz-shell__progress-fill" style={{ transform: `scaleX(${answered / n})` }} />
          </div>
          <span className="quiz-shell__count">{idx + 1}/{n}</span>
          <button type="button" className={`mock-clock btn-press${left < 5 * 60_000 ? " is-low" : ""}${showClock ? "" : " is-hidden"}`}
            onClick={() => setShowClock(s => !s)} title={showClock ? "Hide the time" : "Show the time"}
            aria-label={showClock ? `Time left ${clock(left)}. Hide the time` : "Show the time"}>
            <Timer size={15} strokeWidth={2.4} aria-hidden="true" />
            <span>{showClock ? clock(left) : "Time hidden"}</span>
          </button>
          <button type="button" className={`quiz-shell__tool btn-press${flags.has(idx) ? " is-on" : ""}`} onClick={toggleFlag}
            title={flags.has(idx) ? "Unflag" : "Flag for review"} aria-label={flags.has(idx) ? "Unflag" : "Flag for review"} aria-pressed={flags.has(idx)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M7 3.4v17.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M7 5.2h11.2L14.4 9.6l3.8 4.4H7V5.2z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill={flags.has(idx) ? "currentColor" : "none"} />
            </svg>
          </button>
        </div>
      </header>
      <Wave from="var(--c-bg)" to="var(--c-surface2)" height="clamp(16px, min(3.2vw, 4.2vh), 46px)" />

      <div className="quiz-shell__stage">
        {railOpen && (
          <aside className="quiz-rail" aria-label="Questions">
            <div className="quiz-rail__inner">
              <div className="quiz-rail__head">
                <h2 className="quiz-rail__title">Questions</h2>
                <span className="mock-rail__count">{answered} of {n} answered{flags.size ? ` · ${flags.size} flagged` : ""}</span>
              </div>
              <QuestionNavigator queue={navQueue} idx={idx} sels={sels} results={[]} flagged={new Set([...flags])} blind
                onJump={i => { go(i); if (matchMedia("(max-width: 900px)").matches) setRailOpen(false); }} />
            </div>
          </aside>
        )}
        <button type="button" className={`quiz-rail-toggle btn-press${railOpen ? " is-on" : ""}`} onClick={() => setRailOpen(o => !o)}
          title={railOpen ? "Hide the questions list" : "Show the questions list"} aria-expanded={railOpen}
          aria-label={railOpen ? "Hide the questions list" : "Show the questions list"}>
          {railOpen ? <PanelLeftClose size={20} strokeWidth={2} aria-hidden="true" /> : <PanelLeftOpen size={20} strokeWidth={2} aria-hidden="true" />}
        </button>
        {railOpen && <button type="button" className="quiz-rail__scrim" aria-label="Close questions" onClick={() => setRailOpen(false)} />}

        <div className="quiz-shell__body">
          <div className="quiz-shell__main">
            <div key={idx} className={`q-card q-card--focus anim-scale-in${flags.has(idx) ? " is-flagged" : ""}${q.img ? " has-img" : ""}`}>
              <p className="q-stem--focus">{q.q}</p>
              <div className="q-body">
                <QuestionImage key={q.img || "none"} path={q.img} />
                <QuestionExhibit exhibit={q.exhibit} answered={false} />
                {q.ask && <p className="q-ask q-ask--focus">{q.ask}</p>}
                <div className="q-opts" role="radiogroup" aria-label="Options">
                  {q.opts.map((o, i) => (
                    <button key={i} type="button" role="radio" aria-checked={picks[idx] === i}
                      className={`q-opt option-btn ${picks[idx] === i ? "is-pending" : "is-idle"}`} onClick={() => pick(i)}>
                      <div className="q-opt-row">
                        <span className="q-opt-letter" aria-hidden="true">{LETTERS[i]}</span>
                        <span className="q-opt-text">{o}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="quiz-shell__footer">
        <div className="quiz-shell__footer-bar">
          <div className="quiz-shell__nav quiz-pair" role="group" aria-label="Move between questions">
            <button type="button" className="quiz-pair__btn btn-press" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Previous question"><NavChevron back /></button>
            <span className="quiz-pair__rule" aria-hidden="true" />
            <button type="button" className="quiz-pair__btn btn-press" onClick={() => go(idx + 1)} disabled={idx === n - 1} aria-label="Next question"><NavChevron /></button>
          </div>
          <div className="quiz-shell__foot-right">
            {idx < n - 1 && (
              <button type="button" className="mock-finish" onClick={finish} disabled={sending}>Hand in</button>
            )}
            <button type="button" className="quiz-shell__foot-btn quiz-shell__foot-btn--primary btn-press" disabled={sending}
              onClick={() => (idx < n - 1 ? go(idx + 1) : finish())}>
              {sending ? "Marking…" : idx < n - 1 ? "Next" : "Hand in"}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ── The score ───────────────────────────────────────────────────── */

function MockResult({ result, onReport, onClose }) {
  const { paper, data, picks, seconds } = result;
  const total = data.total || 1;
  const score = data.correct / total;
  const blank = (picks ?? []).filter(p => p === null || p === undefined).length;
  const cohort = data.cohort;
  return (
    <div className="mock-result" role="dialog" aria-modal="true" aria-label={`${paper.title} result`}>
      <div className="mock-result__card anim-scale-in">
        {result.note && <p className="mock-result__note">{result.note}</p>}
        <p className="mock-result__paper">{paper.title}</p>
        <p className="mock-result__score">{pct(score)}</p>
        <p className="mock-result__line">{data.correct} of {data.total} right{blank ? ` · ${blank} left blank` : ""}{seconds ? ` · ${clock(seconds * 1000)} taken` : ""}</p>
        {cohort?.n > 1 && (
          <p className="mock-result__cohort">
            You scored higher than <b>{pct(cohort.below)}</b> of attempts. Year average {pct(cohort.mean)} from {cohort.n} students.
          </p>
        )}
        <div className="mock-result__acts">
          <button type="button" className="quiz-shell__foot-btn quiz-shell__foot-btn--primary btn-press" onClick={onReport}>Go through it</button>
          <button type="button" className="np__skip" onClick={onClose}>Back to mocks</button>
        </div>
      </div>
    </div>
  );
}

/* ── The in-depth review ─────────────────────────────────────────────
   Straight after the score (Rafil, 2026-12-14): how each topic went,
   weakest first, then every question you got wrong or left, each saying
   what you picked, why that's wrong, what the answer is and why. Any one
   opens in full, with its topic note, from here. */

function MockReport({ result, onOpen, onClose }) {
  const qs = result.data.questions;
  const picks = result.picks;
  const items = useMemo(() => qs.map((q, i) => {
    const pick = picks?.[i] ?? null;
    return {
      i, q, pick,
      state: pick === null ? "blank" : pick === q.ans ? "right" : "wrong",
      section: q.section || q.topic?.title || "Other",
    };
  }), [qs, picks]);
  const counts = { wrong: 0, blank: 0, right: 0 };
  items.forEach(it => { counts[it.state] += 1; });
  const [show, setShow] = useState(counts.wrong ? "wrong" : counts.blank ? "blank" : "all");
  const sections = useMemo(() => {
    const by = new Map();
    items.forEach(it => {
      const s = by.get(it.section) ?? { name: it.section, right: 0, total: 0 };
      s.total += 1; if (it.state === "right") s.right += 1;
      by.set(it.section, s);
    });
    return [...by.values()].sort((a, b) => a.right / a.total - b.right / b.total || b.total - a.total);
  }, [items]);
  const shown = show === "all" ? items : items.filter(it => it.state === show);
  const total = result.data.total || items.length || 1;

  return (
    <div className="mock-report" role="dialog" aria-modal="true" aria-label={`${result.paper.title}: going through it`}>
      <div className="mock-report__top">
        <div className="mock-report__bar">
          <button type="button" className="quiz-shell__close btn-press" onClick={onClose} aria-label="Back to mocks">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <span className="mock-report__paper">{result.paper.title}</span>
        </div>
        <p className="mock-report__score"><b>{pct(result.data.correct / total)}</b> {result.data.correct} of {total} right</p>
      </div>
      <Wave from="var(--c-bg)" to="var(--c-card-solid)" height="clamp(16px, min(3.2vw, 4.2vh), 46px)" />
      <div className="mock-report__body">
        <section className="mock-report__sec">
          <h2 className="mock-report__h">By topic</h2>
          <ul className="mock-topics">
            {sections.map(s => (
              <li key={s.name} className="mock-topic">
                <span className="mock-topic__name">{s.name}</span>
                <span className="mock-topic__track" aria-hidden="true"><span style={{ width: `${(s.right / s.total) * 100}%` }} /></span>
                <span className="mock-topic__n">{s.right}/{s.total}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mock-report__sec">
          <div className="ax-filters" role="tablist" aria-label="Show">
            {[["wrong", `Wrong · ${counts.wrong}`], ["blank", `Not answered · ${counts.blank}`], ["right", `Right · ${counts.right}`], ["all", "All"]]
              .filter(([k]) => k === "all" || counts[k] > 0)
              .map(([k, label]) => (
                <button key={k} type="button" role="tab" aria-selected={show === k}
                  className={`ax-filter${show === k ? " is-on" : ""}`} onClick={() => setShow(k)}>{label}</button>
              ))}
          </div>
          <ol className="mock-items">
            {shown.map(it => {
              const { q, pick } = it;
              const why = pick !== null && pick !== q.ans ? q.optExp?.[pick] : null;
              return (
                <li key={it.i} className={`mock-item is-${it.state}`}>
                  <p className="mock-item__head">Question {it.i + 1} · {it.section}</p>
                  <p className="mock-item__stem">{q.q}</p>
                  {it.state === "wrong" && (
                    <div className="mock-item__line is-bad">
                      <span className="mock-item__tag">You picked {LETTERS[pick]}</span>
                      <span className="mock-item__opt">{q.opts[pick]}</span>
                      {why && <span className="mock-item__why">{why}</span>}
                    </div>
                  )}
                  {it.state === "blank" && (
                    <div className="mock-item__line is-blank"><span className="mock-item__tag">Not answered</span></div>
                  )}
                  <div className="mock-item__line is-ok">
                    <span className="mock-item__tag">{it.state === "right" ? `You picked ${LETTERS[q.ans]}, the answer` : `Answer ${LETTERS[q.ans]}`}</span>
                    <span className="mock-item__opt">{q.opts[q.ans]}</span>
                    {q.exp && <span className="mock-item__why">{q.exp}</span>}
                  </div>
                  <button type="button" className="gen-link mock-item__open" onClick={() => onOpen(it.i)}>Open the full question</button>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}

/* ── Going through it afterwards ─────────────────────────────────── */

function MockReview({ review, onClose }) {
  const qs = useMemo(() => review.data.questions.map(toQ), [review.data.questions]);
  const picks = review.picks ?? [];
  const [idx, setIdx] = useState(review.at ?? 0);
  const [railOpen, setRailOpen] = useState(false);
  const n = qs.length;
  const sels = qs.map((_, i) => (picks[i] === null || picks[i] === undefined ? undefined : picks[i]));
  const results = qs.map((q, i) => ({ correct: picks[i] === q.ans }));
  const navQueue = useMemo(() => qs.map((_, i) => ({ id: i })), [qs]);
  const go = i => setIdx(Math.max(0, Math.min(n - 1, i)));
  const q = qs[idx];
  const sel = picks[idx] ?? null;

  return (
    <div className={`quiz-shell mock-shell${railOpen ? " is-rail" : ""}`} role="dialog" aria-modal="true" aria-label="Review">
      <header className="quiz-shell__header">
        <button type="button" className="quiz-shell__close btn-press" onClick={onClose} aria-label="Close the review">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <div className="quiz-shell__progress-wrap">
          <div className="quiz-shell__progress" aria-hidden="true">
            <div className="quiz-shell__progress-fill" style={{ transform: `scaleX(${(idx + 1) / n})` }} />
          </div>
          <span className="quiz-shell__count">{idx + 1}/{n}</span>
        </div>
      </header>
      <Wave from="var(--c-bg)" to="var(--c-surface2)" height="clamp(16px, min(3.2vw, 4.2vh), 46px)" />
      <div className="quiz-shell__stage">
        {railOpen && (
          <aside className="quiz-rail" aria-label="Questions">
            <div className="quiz-rail__inner">
              <div className="quiz-rail__head">
                <h2 className="quiz-rail__title">Questions</h2>
                <span className="mock-rail__count">{review.data.correct} of {n} right</span>
              </div>
              <QuestionNavigator queue={navQueue} idx={idx} sels={sels} results={results} flagged={new Set()}
                onJump={i => { go(i); if (matchMedia("(max-width: 900px)").matches) setRailOpen(false); }} />
            </div>
          </aside>
        )}
        <button type="button" className={`quiz-rail-toggle btn-press${railOpen ? " is-on" : ""}`} onClick={() => setRailOpen(o => !o)}
          aria-expanded={railOpen} aria-label={railOpen ? "Hide the questions list" : "Show the questions list"}>
          {railOpen ? <PanelLeftClose size={20} strokeWidth={2} aria-hidden="true" /> : <PanelLeftOpen size={20} strokeWidth={2} aria-hidden="true" />}
        </button>
        {railOpen && <button type="button" className="quiz-rail__scrim" aria-label="Close questions" onClick={() => setRailOpen(false)} />}
        <div className="quiz-shell__body">
          <div className="quiz-shell__main">
            <QuestionCard key={idx} q={q} sel={sel} timedOut={sel === null} blankLabel="Not answered."
              onAnswer={() => {}} onNext={() => go(idx + 1)} onPrev={() => go(idx - 1)}
              isLast={idx === n - 1} focusMode hideActions />
          </div>
        </div>
      </div>
      <footer className="quiz-shell__footer">
        <div className="quiz-shell__footer-bar">
          <div className="quiz-shell__nav quiz-pair" role="group" aria-label="Move between questions">
            <button type="button" className="quiz-pair__btn btn-press" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Previous question"><NavChevron back /></button>
            <span className="quiz-pair__rule" aria-hidden="true" />
            <button type="button" className="quiz-pair__btn btn-press" onClick={() => go(idx + 1)} disabled={idx === n - 1} aria-label="Next question"><NavChevron /></button>
          </div>
          <div className="quiz-shell__foot-right">
            <button type="button" className="quiz-shell__foot-btn quiz-shell__foot-btn--primary btn-press"
              onClick={() => (idx < n - 1 ? go(idx + 1) : onClose())}>
              {idx < n - 1 ? "Next" : "Done"}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
