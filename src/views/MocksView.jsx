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
 * sent until the paper is handed in. Then the results (MockResults) and every
 * question in full with its explanation.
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

export default function MocksView({ studyYear }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [sitting, setSitting] = useState(null);    // { paper, startedAt }
  const [result, setResult] = useState(null);      // { paper, data, picks, seconds, note }
  const [review, setReview] = useState(null);      // { order, at, retry } — questions in full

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
      setResult({ paper: p, data: d, picks: d.answers, seconds: d.seconds });
    } catch (e) { setError(e.message); }
  }

  const years = useMemo(() => {
    const by = new Map();
    for (const p of list ?? []) { if (!by.has(p.year)) by.set(p.year, []); by.get(p.year).push(p); }
    return [...by.entries()].sort((a, b) => a[0] - b[0]);
  }, [list]);

  /* Each year folds (Rafil, 2026-12-14). Your own year starts open and the
     rest closed; with no year of yours on the list, the first one opens. */
  const [opened, setOpened] = useState(null);
  const shownOpen = opened ?? new Set([years.some(([y]) => y === studyYear) ? studyYear : years[0]?.[0]]);
  const toggleYear = y => setOpened(() => {
    const s = new Set(shownOpen);
    if (s.has(y)) s.delete(y); else s.add(y);
    return s;
  });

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
            years.map(([year, papers]) => {
              const isOpen = shownOpen.has(year);
              const sat = papers.filter(p => p.attempts > 0).length;
              return (
                <section key={year} className={`mocks-year${isOpen ? " is-open" : ""}`}>
                  <h2 className="mocks-year__head">
                    <button type="button" className="mocks-year__btn" aria-expanded={isOpen} aria-controls={`mocks-y${year}`} onClick={() => toggleYear(year)}>
                      <svg className="mocks-year__chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5" /></svg>
                      <span className="mocks-year__title">Year {year}</span>
                      {year === studyYear && <span className="mocks-year__mine">Your year</span>}
                      <span className="mocks-year__meta">
                        {papers.length} paper{papers.length === 1 ? "" : "s"}{sat ? ` · ${sat} sat` : ""}
                      </span>
                    </button>
                  </h2>
                  {isOpen && (
                    <ul className="mocks-grid" id={`mocks-y${year}`}>
                      {papers.map((p, i) => <MockCard key={p.id} p={p} i={i} onStart={() => start(p)} onResults={() => openReview(p)} />)}
                    </ul>
                  )}
                </section>
              );
            })
          )}
        </div>
      </div>

      {sitting && (
        <MockExam paper={sitting.paper} startedAt={sitting.startedAt}
          onSubmitted={(data, picks, seconds) => { setSitting(null); setResult({ paper: sitting.paper, data, picks, seconds }); load(); }} />
      )}
      {result && !review && (
        <MockResults result={result} onOpen={(order, at) => setReview({ order, at })}
          onRetry={order => setReview({ order, at: 0, retry: true })} onClose={() => setResult(null)} />
      )}
      {result && review && <MockReview result={result} {...review} onClose={() => setReview(null)} />}
    </div>
  );
}

/* A paper on the list (2026-12-14, from LeetCode's profile tiles): name
   and length, your best in a small ring (dashed and empty until you've sat
   it), then when you last sat it. Once sat, Results is as prominent as Sit
   again (Rafil), and the ring opens it too. */
function MockCard({ p, i, onStart, onResults }) {
  const sat = p.attempts > 0 && p.best != null;
  const r = 25.5, c = 2 * Math.PI * r;
  const ring = (
    <span className={`mock-card__ring${sat ? "" : " is-empty"}`}>
      <svg viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="28" cy="28" r={r} className="mock-card__track" />
        {sat && p.best > 0 && <circle cx="28" cy="28" r={r} className="mock-card__fill" strokeDasharray={`${(c * p.best).toFixed(1)} ${c.toFixed(1)}`} />}
      </svg>
      <b>{sat ? pct(p.best) : "–"}</b>
    </span>
  );
  const last = p.last_at ? new Date(p.last_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : null;
  return (
    <li className="mock-card" data-in="rise" style={{ "--i": i }}>
      <div className="mock-card__top">
        <div className="mock-card__main">
          <span className="mock-card__title">
            {p.title}
            {!p.published && <span className="mock-card__draft">Draft</span>}
          </span>
          <span className="mock-card__meta">{p.questions} questions · {p.minutes} min</span>
          {sat && last && <span className="mock-card__when">Last sat {last}</span>}
        </div>
        {sat ? <button type="button" className="mock-card__ringbtn" onClick={onResults} aria-label={`Best ${pct(p.best)}. See results`}>{ring}</button> : ring}
      </div>
      {sat ? (
        <div className="mock-card__foot is-split">
          <button type="button" className="mock-card__btn is-primary btn-press" onClick={onResults}>Results</button>
          <button type="button" className="mock-card__btn btn-press" onClick={onStart} disabled={!p.questions}>Sit again</button>
        </div>
      ) : (
        <div className="mock-card__foot">
          <span className="mock-card__when">Not sat yet</span>
          <button type="button" className="mock-card__btn is-primary btn-press" onClick={onStart} disabled={!p.questions}>Start</button>
        </div>
      )}
    </li>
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

/* ── Results ─────────────────────────────────────────────────────────
   Straight after handing in, and from Review on the list. Built like
   every other page (Rafil, 2026-12-14, option B): the score large in the
   band with two figures under it, a wave, then one sheet with a single
   row of tabs (All, Incorrect, Omitted, By subject) and the list. How the
   year did, overall and per question (mock_qstats, 0132), only shows once
   YEAR_MIN students have sat the paper; before that it would mislead.
   Any question opens in full; Retry incorrect puts the ones you missed
   back in front of you, unmarked. */

const YEAR_MIN = 10;

const MARK = {
  ok: <path d="M2.6 6.3l2.2 2.2L9.4 3.6" />,
  bad: <path d="M3.5 3.5l5 5M8.5 3.5l-5 5" />,
  om: <path d="M3.5 6h5" />,
};

function QRows({ list, showYear, onOpen, inTopic = false }) {
  return (
    <div className="mres-list">
      {list.map((it, k) => (
        <button key={it.i} type="button" className="mres-q" onClick={() => onOpen(k)}>
          <span className="mres-q__n">{it.i + 1}</span>
          <span className={`mres-q__m is-${it.state}`} aria-label={it.state === "ok" ? "Correct" : it.state === "bad" ? "Incorrect" : "Omitted"}>
            <svg viewBox="0 0 12 12" aria-hidden="true">{MARK[it.state]}</svg>
          </span>
          <span className="mres-q__s"><span className="mres-q__stem">{it.q.q}</span>{!inTopic && <span className="mres-q__sec">{it.topic || it.section}</span>}</span>
          {showYear && it.year != null && <span className="mres-q__y" title="Of your year, got it right">{pct(it.year)}</span>}
        </button>
      ))}
    </div>
  );
}

function SubjectRow({ r, level, open, onToggle }) {
  const p = r.right / r.total;
  return (
    <button type="button" className={`mres-sr is-l${level}${p < 0.6 ? " is-low" : ""}`} aria-expanded={open} onClick={onToggle}>
      <svg className="mres-sr__chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5" /></svg>
      <span className="mres-sr__main">
        <span className="mres-sr__name">{r.name}</span>
        <span className="mres-sr__bar" aria-hidden="true"><i style={{ width: `${p * 100}%` }} /></span>
      </span>
      <span className="mres-sr__n"><b>{r.right} of {r.total}</b>{pct(p)}</span>
    </button>
  );
}

function MockResults({ result, onOpen, onRetry, onClose }) {
  const { paper, data, picks } = result;
  const items = useMemo(() => (data.questions ?? []).map((q, i) => {
    const pick = picks?.[i] ?? null;
    return {
      i, q,
      state: pick === null ? "om" : pick === q.ans ? "ok" : "bad",
      section: q.section || q.topic?.title || "Other",
      topic: q.topic?.title || null,
      year: data.qstats?.[i] ?? null,
    };
  }), [data.questions, data.qstats, picks]);
  const counts = { ok: 0, bad: 0, om: 0 };
  items.forEach(it => { counts[it.state] += 1; });
  const total = data.total || items.length || 1;
  const cohort = data.cohort;
  const showYear = (cohort?.n ?? 0) >= YEAR_MIN;
  const top = showYear ? Math.max(1, Math.round((1 - (cohort.below ?? 0)) * 100)) : null;
  const [tab, setTab] = useState("all");
  const shown = tab === "all" ? items : items.filter(it => it.state === tab);
  const missed = items.filter(it => it.state !== "ok");
  /* By subject: each subject opens to its topics, each topic to its
     questions (Rafil, 2026-12-14). Weakest first at every level. */
  const subjects = useMemo(() => {
    const order = (a, b) => a.right / a.total - b.right / b.total || b.total - a.total;
    const m = new Map();
    items.forEach(it => {
      const ok = it.state === "ok";
      const sub = m.get(it.section) ?? { name: it.section, right: 0, total: 0, topics: new Map(), loose: [] };
      sub.total += 1; if (ok) sub.right += 1;
      const tk = it.topic && it.topic !== it.section ? it.topic : null;
      if (tk) {
        const t = sub.topics.get(tk) ?? { name: tk, right: 0, total: 0, items: [] };
        t.total += 1; if (ok) t.right += 1; t.items.push(it);
        sub.topics.set(tk, t);
      } else sub.loose.push(it);
      m.set(it.section, sub);
    });
    return [...m.values()].sort(order).map(sub => ({ ...sub, topics: [...sub.topics.values()].sort(order) }));
  }, [items]);
  const [open, setOpen] = useState(() => new Set());
  const toggle = k => setOpen(o => { const n = new Set(o); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const retry = () => onRetry(missed.map(it => it.i));
  const review = () => onOpen(items.map(it => it.i), 0);

  return (
    <div className="mres" role="dialog" aria-modal="true" aria-label={`${paper.title} results`}>
      <div className="mres__band">
        <div className="mres__in">
          <div className="mres__bar">
            <button type="button" className="quiz-shell__close btn-press" onClick={onClose} aria-label="Back to mocks">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <span className="mres__paper">{paper.title}</span>
          </div>
          <div className="mres__hero">
            <div>
              <p className="mres__big">{pct(data.correct / total)}</p>
              <div className="mres__pair">
                <div><b>{data.correct} of {total}</b><span>correct</span></div>
                {showYear && <div><b>Top {top}%</b><span>of your year</span></div>}
              </div>
            </div>
            <div className="mres__acts">
              {missed.length > 0 && <button type="button" className="mres-btn is-ghost btn-press" onClick={retry}>Retry incorrect</button>}
              <button type="button" className="mres-btn is-white btn-press" onClick={review}>Review answers</button>
            </div>
          </div>
        </div>
      </div>
      <Wave from="var(--c-bg)" to="var(--c-card-solid)" height="clamp(18px, min(3.2vw, 4.2vh), 46px)" />
      <div className="mres__sheet">
        <div className="mres__in">
          {result.note && <p className="mres-note">{result.note}</p>}
          <div className="mres-tabs" role="tablist" aria-label="Show">
            {[["all", "All", items.length], ["bad", "Incorrect", counts.bad], ["om", "Omitted", counts.om], ["subject", "By subject", null]].map(([k, label, n]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "is-on" : ""} onClick={() => setTab(k)}>
                {label}{n != null && <b>{n}</b>}
              </button>
            ))}
          </div>
          {tab === "subject" ? (
            <div className="mres-subj">
              {subjects.map(sub => {
                const so = open.has(sub.name);
                return (
                  <div key={sub.name} className="mres-subj__grp">
                    <SubjectRow r={sub} level={0} open={so} onToggle={() => toggle(sub.name)} />
                    {so && (
                      <div className="mres-subj__kids">
                        {sub.topics.map(t => {
                          const k = `${sub.name}\u0000${t.name}`;
                          const to = open.has(k);
                          return (
                            <div key={k}>
                              <SubjectRow r={t} level={1} open={to} onToggle={() => toggle(k)} />
                              {to && <div className="mres-subj__qs"><QRows list={t.items} inTopic showYear={showYear} onOpen={j => onOpen(t.items.map(it => it.i), j)} /></div>}
                            </div>
                          );
                        })}
                        {sub.loose.length > 0 && <div className="mres-subj__qs"><QRows list={sub.loose} showYear={showYear} onOpen={j => onOpen(sub.loose.map(it => it.i), j)} /></div>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : shown.length ? (
            <QRows list={shown} showYear={showYear} onOpen={k => onOpen(shown.map(it => it.i), k)} />
          ) : (
            <p className="mres-empty">None.</p>
          )}
        </div>
      </div>
      <footer className="mres__foot">
        {missed.length > 0 && <button type="button" className="mres-btn btn-press" onClick={retry}>Retry incorrect</button>}
        <button type="button" className="mres-btn is-primary btn-press" onClick={review}>Review answers</button>
      </footer>
    </div>
  );
}

/* ── A question in full ──────────────────────────────────────────────
   order is the list it was opened from (all, incorrect, omitted…), so
   Next walks that list. retry: the missed ones again, answered afresh and
   marked as you go; nothing is saved. */

function MockReview({ result, order, at = 0, retry = false, onClose }) {
  const all = useMemo(() => result.data.questions.map(toQ), [result.data.questions]);
  const picks = result.picks ?? [];
  const [pos, setPos] = useState(at);
  const [mine, setMine] = useState({});
  const [railOpen, setRailOpen] = useState(false);
  const n = order.length;
  const i = order[pos];
  const q = all[i];
  const pickOf = k => (retry ? mine[k] ?? null : picks[k] ?? null);
  const navQueue = useMemo(() => order.map(k => ({ id: k })), [order]);
  const sels = order.map(k => pickOf(k) ?? undefined);
  const results = order.map(k => ({ correct: pickOf(k) === all[k].ans }));
  const go = p => setPos(Math.max(0, Math.min(n - 1, p)));
  const sel = pickOf(i);
  const doneN = Object.keys(mine).length;
  const rightN = Object.entries(mine).filter(([k, v]) => v === all[k].ans).length;

  return (
    <div className={`quiz-shell mock-shell${railOpen ? " is-rail" : ""}`} role="dialog" aria-modal="true" aria-label={retry ? "Retry incorrect" : "Review"}>
      <header className="quiz-shell__header">
        <button type="button" className="quiz-shell__close btn-press" onClick={onClose} aria-label="Back to the results">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <div className="quiz-shell__progress-wrap">
          <div className="quiz-shell__progress" aria-hidden="true">
            <div className="quiz-shell__progress-fill" style={{ transform: `scaleX(${(pos + 1) / n})` }} />
          </div>
          <span className="quiz-shell__count">{pos + 1}/{n}</span>
        </div>
      </header>
      <Wave from="var(--c-bg)" to="var(--c-surface2)" height="clamp(16px, min(3.2vw, 4.2vh), 46px)" />
      <div className="quiz-shell__stage">
        {railOpen && (
          <aside className="quiz-rail" aria-label="Questions">
            <div className="quiz-rail__inner">
              <div className="quiz-rail__head">
                <h2 className="quiz-rail__title">{retry ? "Retry" : "Questions"}</h2>
                <span className="mock-rail__count">
                  {retry ? `${rightN} of ${doneN} right so far` : `${result.data.correct} of ${result.data.total} right`}
                </span>
              </div>
              <QuestionNavigator queue={navQueue} idx={pos} sels={sels} results={results} flagged={new Set()}
                onJump={p => { go(p); if (matchMedia("(max-width: 900px)").matches) setRailOpen(false); }} />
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
            {retry ? (
              <QuestionCard key={i} q={q} sel={sel} timedOut={false}
                onAnswer={v => setMine(m => ({ ...m, [i]: v }))}
                onNext={() => (pos < n - 1 ? go(pos + 1) : onClose())} onPrev={pos > 0 ? () => go(pos - 1) : undefined}
                isLast={pos === n - 1} focusMode hideActions={sel !== null} />
            ) : (
              <QuestionCard key={i} q={q} sel={sel} timedOut={sel === null} blankLabel="Not answered."
                onAnswer={() => {}} onNext={() => go(pos + 1)} onPrev={() => go(pos - 1)}
                isLast={pos === n - 1} focusMode hideActions />
            )}
          </div>
        </div>
      </div>
      <footer className="quiz-shell__footer">
        <div className="quiz-shell__footer-bar">
          <div className="quiz-shell__nav quiz-pair" role="group" aria-label="Move between questions">
            <button type="button" className="quiz-pair__btn btn-press" onClick={() => go(pos - 1)} disabled={pos === 0} aria-label="Previous question"><NavChevron back /></button>
            <span className="quiz-pair__rule" aria-hidden="true" />
            <button type="button" className="quiz-pair__btn btn-press" onClick={() => go(pos + 1)} disabled={pos === n - 1} aria-label="Next question"><NavChevron /></button>
          </div>
          {(!retry || sel !== null) && (
            <div className="quiz-shell__foot-right">
              <button type="button" className="quiz-shell__foot-btn quiz-shell__foot-btn--primary btn-press"
                onClick={() => (pos < n - 1 ? go(pos + 1) : onClose())}>
                {pos < n - 1 ? "Next" : "Done"}
              </button>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
