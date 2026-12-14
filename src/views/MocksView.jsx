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

export default function MocksView() {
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
      {result && !review && (
        <MockResults result={result} onOpen={(order, at) => setReview({ order, at })}
          onRetry={order => setReview({ order, at: 0, retry: true })} onClose={() => setResult(null)} />
      )}
      {result && review && <MockReview result={result} {...review} onClose={() => setReview(null)} />}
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

/* ── Results ─────────────────────────────────────────────────────────
   Straight after handing in, and from Review on the list. Drawn the way
   UWorld and Quesmed do theirs (Rafil picked it over three "coach"
   versions, 2026-12-14): a score ring with plain counts, how the year did
   as rows, every question with the share of the year who got it right
   (mock_qstats, 0132), and a subject table under Analysis. Colour is only
   in the data. Any question opens in full; Retry incorrect puts the ones
   you missed back in front of you, unmarked. */

const MARK = {
  ok: <path d="M2.6 6.3l2.2 2.2L9.4 3.6" />,
  bad: <path d="M3.5 3.5l5 5M8.5 3.5l-5 5" />,
  om: <path d="M3.5 6h5" />,
};

function ScoreRing({ value }) {
  const c = 2 * Math.PI * 42;
  return (
    <div className="mres-ring">
      <svg viewBox="0 0 96 96" aria-hidden="true">
        <circle cx="48" cy="48" r="42" className="mres-ring__track" />
        <circle cx="48" cy="48" r="42" className="mres-ring__fill" strokeDasharray={`${(c * value).toFixed(1)} ${c.toFixed(1)}`} />
      </svg>
      <span className="mres-ring__label"><b>{pct(value)}</b>Correct</span>
    </div>
  );
}

function QRows({ list, showYear, onOpen }) {
  return (
    <div className="mres-grp">
      {list.map((it, k) => (
        <button key={it.i} type="button" className="mres-q" onClick={() => onOpen(k)}>
          <span className="mres-q__n">{it.i + 1}</span>
          <span className={`mres-q__m is-${it.state}`} aria-label={it.state === "ok" ? "Correct" : it.state === "bad" ? "Incorrect" : "Omitted"}>
            <svg viewBox="0 0 12 12" aria-hidden="true">{MARK[it.state]}</svg>
          </span>
          <span className="mres-q__s"><span className="mres-q__stem">{it.q.q}</span><span className="mres-q__sec">{it.section}</span></span>
          {showYear && it.year != null && <span className="mres-q__y"><b>{pct(it.year)}</b>year</span>}
        </button>
      ))}
    </div>
  );
}

function MockResults({ result, onOpen, onRetry, onClose }) {
  const { paper, data, picks, seconds } = result;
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
  const many = cohort?.n > 1;
  const [tab, setTab] = useState("results");
  const [show, setShow] = useState("all");
  const [by, setBy] = useState("section");
  const hasTopics = items.some(it => it.topic && it.topic !== it.section);
  const shown = show === "all" ? items : items.filter(it => it.state === show);
  const missed = items.filter(it => it.state !== "ok");
  /* The ones you missed that most of the year got: where marks were
     cheapest to win back. */
  const costly = useMemo(() => [...missed].sort((a, b) => (b.year ?? 0) - (a.year ?? 0)), [missed]);
  const table = useMemo(() => {
    const m = new Map();
    items.forEach(it => {
      const k = by === "topic" ? it.topic || it.section : it.section;
      const r = m.get(k) ?? { name: k, right: 0, total: 0 };
      r.total += 1; if (it.state === "ok") r.right += 1;
      m.set(k, r);
    });
    return [...m.values()].sort((a, b) => a.right / a.total - b.right / b.total || b.total - a.total);
  }, [items, by]);
  const top = many ? Math.max(1, Math.round((1 - (cohort.below ?? 0)) * 100)) : null;

  return (
    <div className="mres" role="dialog" aria-modal="true" aria-label={`${paper.title} results`}>
      <header className="mres__nav">
        <button type="button" className="quiz-shell__close btn-press" onClick={onClose} aria-label="Back to mocks">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <div className="mres__title"><b>{paper.title}</b><span>Handed in{seconds ? ` · ${clock(seconds * 1000)}` : ""}</span></div>
      </header>
      <div className="mres__tabs" role="tablist" aria-label="Results">
        {[["results", "Results"], ["analysis", "Analysis"]].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "is-on" : ""} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      <div className="mres__scroll">
        <div className="mres__inner">
          {result.note && <p className="mres-note">{result.note}</p>}
          {tab === "results" ? (
            <div className="mres__cols">
              <div>
                <div className="mres-grp mres-score">
                  <ScoreRing value={data.correct / total} />
                  <div className="mres-counts">
                    <div>Correct<em>{counts.ok}</em></div>
                    <div>Incorrect<em>{counts.bad}</em></div>
                    <div>Omitted<em>{counts.om}</em></div>
                  </div>
                </div>
                <p className="mres-h">{many ? "Your year" : "Timing"}</p>
                <div className="mres-grp mres-rows">
                  {many && <div><span>Year average</span><b>{pct(cohort.mean)}</b></div>}
                  {many && <div><span>Your position</span><b>Top {top}% of {cohort.n}</b></div>}
                  <div><span>Time used</span><b>{seconds ? clock(seconds * 1000) : "–"} of {paper.minutes}:00</b></div>
                </div>
              </div>
              <div>
                <p className="mres-h">Questions {many && <span>% year correct</span>}</p>
                <div className="mres-seg" role="tablist" aria-label="Show">
                  {[["all", `All ${items.length}`], ["bad", `Incorrect ${counts.bad}`], ["om", `Omitted ${counts.om}`]].map(([k, label]) => (
                    <button key={k} type="button" role="tab" aria-selected={show === k} className={show === k ? "is-on" : ""} onClick={() => setShow(k)}>{label}</button>
                  ))}
                </div>
                {shown.length ? <QRows list={shown} showYear={many} onOpen={k => onOpen(shown.map(it => it.i), k)} />
                  : <p className="mres-empty">None.</p>}
              </div>
            </div>
          ) : (
            <div className="mres__cols">
              <div>
                {hasTopics && (
                  <div className="mres-seg" role="tablist" aria-label="Group by">
                    {[["section", "Subjects"], ["topic", "Topics"]].map(([k, label]) => (
                      <button key={k} type="button" role="tab" aria-selected={by === k} className={by === k ? "is-on" : ""} onClick={() => setBy(k)}>{label}</button>
                    ))}
                  </div>
                )}
                <div className="mres-grp">
                  <table className="mres-tbl">
                    <thead><tr><th>{by === "topic" ? "Topic" : "Subject"}</th><th>Total</th><th>Correct</th></tr></thead>
                    <tbody>
                      {table.map(r => {
                        const p = r.right / r.total, low = p < 0.6;
                        return (
                          <tr key={r.name} className={low ? "is-low" : ""}>
                            <td><span className="mres-tbl__name">{r.name}</span><span className="mres-tbl__bar"><i style={{ width: `${p * 100}%` }} /></span></td>
                            <td>{r.total}</td>
                            <td className="mres-tbl__pc">{r.right} ({pct(p)})</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <div>
                <p className="mres-h">{many ? "Missed, most of the year got right" : "Missed"}</p>
                {costly.length ? <QRows list={costly} showYear={many} onOpen={k => onOpen(costly.map(it => it.i), k)} />
                  : <p className="mres-empty">You didn't miss any.</p>}
              </div>
            </div>
          )}
        </div>
      </div>
      <footer className="mres__foot">
        {missed.length > 0 && (
          <button type="button" className="mres-btn btn-press" onClick={() => onRetry(missed.map(it => it.i))}>Retry incorrect</button>
        )}
        <button type="button" className="mres-btn is-primary btn-press" onClick={() => onOpen(items.map(it => it.i), 0)}>Review answers</button>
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
