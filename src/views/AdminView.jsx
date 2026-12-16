import { useCallback, useEffect, useMemo, useState, useLayoutEffect, useRef } from "react";
import { h1, OF } from "../ui/theme";
import Wave from "../ui/Wave";
import PopupPreview from "./PopupPreview";
import { QUESTIONS } from "../data";
import {
  fetchOverview, fetchOverviewDaily, fetchStorage, fetchPeople, fetchPeopleDaily, fetchGeneratedDaily, fetchNotesDaily,
  setAdmin, fetchIsOwner, fetchFlags, fetchResolvedFlags, fetchNoteReports, resolveNoteReport, clearFlags, fetchAiQuota, adminDeleteFeatured, fetchLeaderboardWeek,
  fetchAdminDashboard, kickAdminDashboard,
} from "../lib/remote";
import { readAdminCopy, saveAdminCopy } from "../lib/offlineStore";
import EditQuestionModal from "../ui/EditQuestionModal";
import NavChevron from "../ui/NavChevron";
import { persistFor } from "../lib/adminFeatured";
import { TrendChart, Spark } from "../ui/Chart";
import { confirm } from "../ui/Confirm";
import Popover, { MenuItems } from "../ui/Popover";
import { StreakNudge, FlamesNudge, LeaderNudge, InviteNudge, MilestoneNudge, MILESTONES, HomeScreenNudge, ImproveNudge, DayOneNudge, ComboPreview, PassedNudge, BestNudge, showPreview } from "../ui/Nudges";
import { formatNoteTime } from "../lib/studyTime";

/**
 * Admin, redone for where Resurface is now (2026-10-26): a few dozen
 * students, one founder, and three questions asked every day. How is it
 * going? Who should I message? Is anything broken or about to be?
 *
 * Overview answers the first in four numbers and one chart you can scrub,
 * with who studied on the day you pick; then the people worth a message
 * (gone quiet, never started); then the limits that would stop the app
 * (AI allowances, storage). People is everyone, filterable, with their
 * emails a click away. Reported is the questions students flagged.
 *
 * Sharing, Resurface decks, Generating, AI usage and Mailing list were
 * folded in or dropped. Activity is its own tab: the calendar of who did what. Everything reads SECURITY DEFINER functions
 * that check the admins table themselves; nothing here is a permission.
 */

const REASONS = {
  "wrong-answer": "Wrong answer",
  "bad-explanation": "Explanation is off",
  "unclear": "Unclear wording",
  "duplicate": "Seen this already",
  "other": "Something else",
};

const DAY = 864e5;
const dayKey = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const dmy = iso => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—");
const nf = n => Number(n || 0).toLocaleString("en-GB");
const daysSince = key => (key ? Math.floor((new Date(dayKey(Date.now())) - new Date(key)) / DAY) : null);
function ago(key) {
  const n = daysSince(key);
  if (n == null) return "Never";
  if (n <= 0) return "Today";
  if (n === 1) return "Yesterday";
  if (n < 14) return `${n} days ago`;
  return dmy(key);
}
/* How long ago someone joined: minutes, then hours up to two days, then the
   time of day (the calendar already says which day). */
function joinedAgo(iso) {
  const t = new Date(iso);
  const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (mins < 60) return mins <= 1 ? "Just now" : `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 48) return `${hrs} h ago`;
  return t.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
/* "Today, 14:32": the day from activity, the time of the last answer
   (answer_log, 0079) when it fell on that same day. */
function lastStudied(p) {
  const base = ago(p.last_active);
  if (!p.last_at || !p.last_active || dayKey(p.last_at) !== String(p.last_active).slice(0, 10)) return base;
  return `${base}, ${new Date(p.last_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}
const nameOf = p => p.display_name || p.email?.split("@")[0] || "Unknown";

/** Where someone stands, from when they last studied and on how many days. */
function statusOf(p) {
  const since = daysSince(p.last_active);
  if (!Number(p.answered)) return "new";
  if (since != null && since < 7) return "active";
  if (Number(p.active_days) >= 2) return "quiet";
  return "tried";
}
const STATUS = {
  active: { label: "Active", hint: "Studied in the last 7 days" },
  quiet: { label: "Gone quiet", hint: "Studied on 2 or more days, nothing for a week" },
  tried: { label: "Tried once", hint: "Studied on one day, nothing since" },
  new: { label: "Not started", hint: "Hasn't answered a question" },
};

/*
 * Admin data, kept between tabs (2026-11-10).
 *
 * Each tab used to fetch on opening and drop it on leaving, so every switch
 * started from a blank tab and a round trip, and People and Activity each
 * fetched the same list. Now a section's rows are kept by key for the
 * session: a tab opens on what was last fetched, and refetches in the
 * background once that is over a minute old. Requests for the same key
 * share one fetch. All of Admin is warmed when it opens (prefetchAdmin).
 */
const FRESH_MS = 60_000;
const store = new Map(); /* key -> { rows, at } | { p } while in flight */
const storeSubs = new Set();
const notifyStore = () => storeSubs.forEach(fn => fn());

function fetchSection(key, load) {
  const hit = store.get(key);
  if (hit?.p) return hit.p;
  const p = load().then(
    rows => { store.set(key, { rows, at: Date.now() }); notifyStore(); return rows; },
    err => { if (hit) store.set(key, hit); else store.delete(key); throw err; },
  );
  store.set(key, { ...hit, p });
  return p;
}

/*
 * Every tab's data at once, so switching never waits (2026-11-22: in one
 * request, admin_dashboard, migration 0100). The nine requests this used to
 * send at once each took over a second on the free plan's CPU; together
 * they take a tenth of one. Each key still has its own fetch, used if the
 * one request fails. Errors stay for the tab itself to show.
 *
 * Started while Admin first renders, not in an effect: the tabs' own
 * effects run before their parent's, and would each have sent their own.
 */
/* The calendar's span in days (Activity, below); Admin fetches its days
   up front with the rest. */
const CAL_SPAN = 180;
const SECTIONS = [
  ["overview", "overview", fetchOverview],
  ["overviewDaily:30", "overviewDaily:30", () => fetchOverviewDaily(30)],
  ["aiQuota", "aiQuota", fetchAiQuota, v => v ?? null],
  ["storage", "storage", fetchStorage, v => Number(v) || 0],
  ["people", "people", fetchPeople],
  ["peopleDaily:30", "peopleDaily:30", () => fetchPeopleDaily(30)],
  [`peopleDaily:${CAL_SPAN + 2}`, "peopleDaily:cal", () => fetchPeopleDaily(CAL_SPAN + 2)],
  [`generatedDaily:${CAL_SPAN + 2}`, "generatedDaily:cal", () => fetchGeneratedDaily(CAL_SPAN + 2)],
  [`notesDaily:${CAL_SPAN + 2}`, "notesDaily:cal", () => fetchNotesDaily(CAL_SPAN + 2)],
  ["flags", "flags", fetchFlags],
];
const asRows = v => v ?? [];

function applyDash(userId, d) {
  if (!d) return;
  saveAdminCopy(userId, d);
  for (const [key, field, , shape = asRows] of SECTIONS) {
    if (!(field in d)) continue;
    store.set(key, { rows: shape(d[field]), at: Date.now() });
  }
  notifyStore();
}

function prefetchAdmin(userId) {
  const stale = SECTIONS.filter(([key]) => { const h = store.get(key); return !h?.p && !(h?.at && Date.now() - h.at < FRESH_MS); });
  if (!stale.length) return;
  /* Snapshot first (ms). Then kick a rebuild if older than ~20s and replace
     the store when it lands — open stays fast, numbers catch up. */
  const dash = fetchAdminDashboard(CAL_SPAN + 2);
  dash.then(d => applyDash(userId, d), () => {});
  for (const [key, field, own, shape = asRows] of stale) {
    fetchSection(key, () => dash.then(d => (field in d ? shape(d[field]) : own()), () => own())).catch(() => {});
  }
  dash.then(async d => {
    const built = d?.builtAt ? new Date(d.builtAt).getTime() : 0;
    if (built && Date.now() - built < 20_000) return;
    try {
      const kick = await kickAdminDashboard();
      if (!kick?.refreshed) return;
      const fresh = await fetchAdminDashboard(CAL_SPAN + 2);
      applyDash(userId, fresh);
    } catch { /* kick is best-effort; cron still refreshes every minute */ }
  }, () => {});
}

/* From the app while it is idle (App.jsx): the device's copy into the
   store, then a fetch, so the first open of Admin shows data at once. */
export function warmAdmin(userId) {
  prefetchAdmin(userId);
  readAdminCopy(userId).then(restoreAdminCopy, () => {});
}

/* The last data, from the device, under what is being fetched: shown at
   once, and replaced when the fetch lands. Never over anything newer. */
function restoreAdminCopy(copy) {
  if (!copy) return;
  for (const [key, field, , shape = asRows] of SECTIONS) {
    if (!(field in copy)) continue;
    const h = store.get(key);
    if (h && "rows" in h) continue;
    store.set(key, { ...h, rows: shape(copy[field]), at: 0 });
  }
}

function useSection(key, load) {
  const kept = k => { const h = store.get(k); return { key: k, rows: h && "rows" in h ? h.rows : null, error: "" }; };
  const [state, setState] = useState(() => kept(key));
  const loadRef = useRef(load);
  useLayoutEffect(() => { loadRef.current = load; });
  useEffect(() => {
    let cancelled = false;
    const h = store.get(key);
    if (h?.at && Date.now() - h.at < FRESH_MS) return;
    fetchSection(key, () => loadRef.current())
      .then(rows => { if (!cancelled) setState({ key, rows, error: "" }); })
      .catch(err => { if (!cancelled && !(h && "rows" in h)) setState({ key, rows: null, error: err.message || "Couldn’t load that." }); });
    return () => { cancelled = true; };
  }, [key]);
  /* Snapshot kick / warm updates the store after first paint — pull in. */
  useEffect(() => {
    const on = () => {
      const h = store.get(key);
      if (h && "rows" in h) setState({ key, rows: h.rows, error: "" });
    };
    storeSubs.add(on);
    return () => { storeSubs.delete(on); };
  }, [key]);
  /* A change made on screen (admin granted, a flag cleared) is kept too. */
  const update = useCallback(fn => setState(s => {
    const cur = s.key === key ? s : kept(key);
    const next = { ...(typeof fn === "function" ? fn(cur) : fn), key };
    const h = store.get(key);
    if (h && "rows" in h) store.set(key, { ...h, rows: next.rows });
    return next;
  }), [key]);
  /* Another key (Overview's range) shows what is kept for it until its own
     fetch lands. */
  const shown = state.key === key ? state : kept(key);
  return [{ rows: shown.rows, error: shown.error }, update];
}

function Empty({ children }) {
  return <p className="ax-empty">{children}</p>;
}

function CopyEmails({ people, label = "Copy emails" }) {
  const [done, setDone] = useState(false);
  if (!people.length) return null;
  async function copy() {
    const list = people.map(p => p.email).filter(Boolean).join(", ");
    try { await navigator.clipboard.writeText(list); setDone(true); setTimeout(() => setDone(false), 1600); }
    catch { window.prompt("Copy these", list); }
  }
  return <button type="button" className="ax-link" onClick={copy}>{done ? "Copied" : label}</button>;
}

/* ── Overview ─────────────────────────────────────────────────────── */

const METRICS = [
  { k: "active", label: "Studying", unit: "people", sub: "people this week" },
  { k: "answers", label: "Questions answered", unit: "answered", sub: "this week" },
  { k: "accounts", label: "Sign-ups", unit: "sign-ups", sub: "this week" },
  { k: "generated", label: "Questions generated", unit: "generated", sub: "this week" },
];

function Delta({ now, before }) {
  const d = Number(now) - Number(before);
  if (!Number(before) && !Number(now)) return <span className="ax-delta">—</span>;
  if (d === 0) return <span className="ax-delta">Same as last week</span>;
  const pct = Number(before) ? Math.round((d / Number(before)) * 100) : null;
  return (
    <span className={`ax-delta ${d > 0 ? "is-up" : "is-down"}`}>
      {d > 0 ? "↑" : "↓"} {pct != null ? `${Math.abs(pct)}%` : nf(Math.abs(d))} on last week
    </span>
  );
}

/* What the chart can show. Each is one line per day over the range;
   "Answers per person" and "Total accounts" are worked out from the others. */
const SERIES = [
  { k: "active", label: "Studying", unit: "studying", title: "People studying per day" },
  { k: "answers", label: "Answered", unit: "answered", title: "Questions answered per day" },
  { k: "per", label: "Per person", unit: "per person", title: "Questions answered per person studying" },
  { k: "accounts", label: "Sign-ups", unit: "sign-ups", title: "Sign-ups per day" },
  { k: "total", label: "Total accounts", unit: "accounts", title: "Total accounts" },
  { k: "generated", label: "Generated", unit: "generated", title: "Questions generated per day" },
];

function Overview() {
  const [totals] = useSection("overview", fetchOverview);
  const [range, setRange] = useState(30);
  const [candles, setCandles] = useState(() => { try { return localStorage.getItem("rs_admin_candles") === "1"; } catch { return false; } });
  const [daily] = useSection(`overviewDaily:${range}`, () => fetchOverviewDaily(range));
  const [show, setShow] = useState("active");
  const [picked, setPicked] = useState(null);

  const { days, series } = useMemo(() => {
    const series = new Map();
    const days = [];
    for (const r of daily.rows ?? []) {
      if (!series.has(r.key)) series.set(r.key, []);
      series.get(r.key).push(Number(r.value) || 0);
      if (r.key === "accounts") days.push(String(r.day).slice(0, 10));
    }
    const active = series.get("active") ?? [], answers = series.get("answers") ?? [];
    series.set("per", answers.map((n, i) => (active[i] ? Math.round((n / active[i]) * 10) / 10 : 0)));
    /* Running total: everyone before the window, then each day's sign-ups. */
    const signups = series.get("accounts") ?? [];
    const all = Number((totals.rows ?? []).find(r => r.key === "accounts")?.total ?? 0);
    let run = Math.max(0, all - signups.reduce((x, y) => x + y, 0));
    series.set("total", signups.map(n => (run += n)));
    return { days, series };
  }, [daily.rows, totals.rows]);

  if (totals.error) return <Empty>{totals.error}</Empty>;
  if (!totals.rows) return <Empty>&nbsp;</Empty>;
  const row = k => totals.rows.find(r => r.key === k) ?? { last7: 0, prev7: 0 };
  const chosen = SERIES.find(x => x.k === show);

  return (
    <>
      <Limits />
      <div className="ax-metrics">
        {METRICS.map(m => (
          <div key={m.k} className="ax-metric">
            <span className="ax-metric__label">{m.label}</span>
            <span className="ax-metric__value">{nf(row(m.k).last7)}</span>
            <span className="ax-metric__sub">{m.sub}</span>
            <Delta now={row(m.k).last7} before={row(m.k).prev7} />
          </div>
        ))}
      </div>

      <section className="ax-chart">
        <div className="ax-chart__head">
          <h3 className="ax-h3">{chosen.title}</h3>
          <div className="ax-range" role="group" aria-label="Range">
            {[7, 30, 90].map(n => (
              <button key={n} type="button" aria-pressed={range === n}
                className={range === n ? "is-on" : ""} onClick={() => { setRange(n); setPicked(null); }}>{n} days</button>
            ))}
            {/* A joke (Rafil, 2026-11-01): the graph as a trading chart. */}
            <button type="button" aria-pressed={candles} className={`ax-candles-btn${candles ? " is-on" : ""}`}
              onClick={() => setCandles(c => { const v = !c; try { localStorage.setItem("rs_admin_candles", v ? "1" : ""); } catch { /* fine */ } return v; })}>
              Candles
            </button>
          </div>
        </div>
        <div className="ax-series" role="tablist" aria-label="What the chart shows">
          {SERIES.map(x => (
            <button key={x.k} type="button" role="tab" aria-selected={show === x.k}
              className={`ax-filter${show === x.k ? " is-on" : ""}`} onClick={() => { setShow(x.k); setPicked(null); }}>{x.label}</button>
          ))}
        </div>
        {daily.error ? <Empty>{daily.error}</Empty> : !daily.rows ? <div className="ax-chart__ph" /> : (
          <TrendChart points={series.get(show) ?? []} days={days} unit={chosen.unit} candles={candles}
            picked={picked != null && picked < days.length ? picked : null} onPick={setPicked} />
        )}
      </section>
    </>
  );
}

/* What would stop the app if it ran out, in one strip at the top: the two
   daily AI allowances (500 requests each, reset 8am here) and the free
   database's 500 MB. Red when one gets close. */
function Meter({ label, used, of, fmt = nf, sub, warnAt = 0.8 }) {
  const pct = Math.min(100, (used / of) * 100);
  const high = used >= of * warnAt;
  return (
    <div className={`ax-limit${high ? " is-high" : ""}`}>
      <span className="ax-metric__label">{label}</span>
      <span className="ax-metric__value">{fmt(used)}</span>
      <span className="ax-metric__sub">of {fmt(of)}{sub ? ` · ${sub}` : ""}</span>
      <span className="ax-limit__bar" aria-hidden="true"><span style={{ width: `${Math.max(pct, 1.5)}%` }} /></span>
    </div>
  );
}
function Limits() {
  const [quota] = useSection("aiQuota", fetchAiQuota);
  const [size] = useSection("storage", fetchStorage);
  const q = quota.rows ?? {};
  const resets = q.resets_at ? new Date(q.resets_at).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" }) : "8:00";
  const MB = 1024 * 1024;
  const mb = b => `${Math.round(b / MB)} MB`;
  return (
    <section className="ax-limits" aria-label="Limits">
      {!quota.error && <Meter label="Generating today" used={Number(q.generate ?? 0)} of={500} sub={`resets ${resets}`} />}
      {!quota.error && <Meter label="Resurface AI today" used={Number(q.explain ?? 0)} of={500} sub={`resets ${resets}`} />}
      {!size.error && size.rows != null && (
        <Meter label="Database" used={size.rows} of={500 * MB} fmt={mb} warnAt={0.6}
          sub={size.rows >= 300 * MB ? "over 60%: shorten history or move to Pro" : "free plan"} />
      )}
    </section>
  );
}

/* ── Activity ─────────────────────────────────────────────────────────
   Who studied, signed up, generated or opened Notes on a day: a month at
   a time, Monday first, back through six months, with the day's people
   beside it. The day is the student's own local day. Search narrows that
   list by name or email, for whichever category is selected. Questions
   and Notes show the count and, from the day it started being recorded,
   how long that screen was open. A day before that has the count only. */
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const parseDay = key => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
function monthCells(year, month) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const cells = Array(lead).fill(null);
  for (let d = 1; d <= count; d += 1) cells.push(dayKey(new Date(year, month, d)));
  while (cells.length % 7) cells.push(null);
  return cells;
}
const dayTitle = key => parseDay(key).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const MODES = [
  { k: "studied", label: "Questions", none: "Nobody answered a question.", col: "Answered" },
  { k: "notes", label: "Notes", none: "Nobody opened Notes.", col: "Opened" },
  { k: "signed", label: "Signed up", none: "Nobody signed up.", col: "Answered since" },
  { k: "generated", label: "Generated", none: "Nobody generated a question.", col: "Generated" },
];

function Activity() {
  const [{ rows, error }] = useSection("people", fetchPeople);
  const [daily] = useSection(`peopleDaily:${CAL_SPAN + 2}`, () => fetchPeopleDaily(CAL_SPAN + 2));
  const [generated] = useSection(`generatedDaily:${CAL_SPAN + 2}`, () => fetchGeneratedDaily(CAL_SPAN + 2));
  const [notes] = useSection(`notesDaily:${CAL_SPAN + 2}`, () => fetchNotesDaily(CAL_SPAN + 2));
  const today = dayKey(Date.now());
  const todayDate = parseDay(today);
  const earliest = parseDay(dayKey(Date.now() - (CAL_SPAN - 1) * DAY));
  const earliestKey = dayKey(earliest);
  const [cursor, setCursor] = useState({ y: todayDate.getFullYear(), m: todayDate.getMonth() });
  const [day, setDay] = useState(today);
  const [mode, setMode] = useState("studied");
  const [find, setFind] = useState("");
  const cells = useMemo(() => monthCells(cursor.y, cursor.m), [cursor]);
  const at = cursor.y * 12 + cursor.m;
  const canPrev = at > earliest.getFullYear() * 12 + earliest.getMonth();
  const canNext = at < todayDate.getFullYear() * 12 + todayDate.getMonth();

  const index = rowsIn => {
    const all = new Map();
    for (const r of rowsIn ?? []) {
      const key = String(r.day).slice(0, 10);
      if (!all.has(key)) all.set(key, new Map());
      all.get(key).set(r.user_id, Number(r.answers ?? r.questions ?? r.notes) || 0);
    }
    return all;
  };
  const studiedBy = useMemo(() => {
    const all = new Map();
    for (const r of daily.rows ?? []) {
      const key = String(r.day).slice(0, 10);
      if (!all.has(key)) all.set(key, new Map());
      all.get(key).set(r.user_id, { n: Number(r.answers) || 0, seconds: Number(r.seconds) || 0 });
    }
    return all;
  }, [daily.rows]);
  const generatedBy = useMemo(() => index(generated.rows), [generated.rows]);
  const notesBy = useMemo(() => {
    const all = new Map();
    for (const r of notes.rows ?? []) {
      const key = String(r.day).slice(0, 10);
      if (!all.has(key)) all.set(key, new Map());
      all.get(key).set(r.user_id, { notes: Number(r.notes) || 0, seconds: Number(r.seconds) || 0 });
    }
    return all;
  }, [notes.rows]);
  const signedBy = useMemo(() => {
    const all = new Map();
    for (const p of rows ?? []) {
      const key = dayKey(p.joined);
      if (!all.has(key)) all.set(key, new Map());
      all.get(key).set(p.user_id, Number(p.answered) || 0);
    }
    return all;
  }, [rows]);
  const source = mode === "signed" ? signedBy : mode === "generated" ? generatedBy : mode === "notes" ? notesBy : studiedBy;
  const countOn = key => source.get(key)?.size ?? 0;

  const byId = useMemo(() => new Map((rows ?? []).map(p => [p.user_id, p])), [rows]);
  const timed = mode === "notes" || mode === "studied";
  const list = [...(source.get(day) ?? new Map())]
    .map(([id, val]) => ({
      p: byId.get(id),
      n: mode === "notes" ? val.notes : mode === "studied" ? val.n : val,
      seconds: timed ? val.seconds || 0 : 0,
    })).filter(x => x.p)
    /* Sign-ups newest first, by when they joined (Rafil, 2026-11-10).
       Questions and Notes by time on screen, then by how much they did.
       The rest by how much they did. */
    .sort((a, b) => (mode === "signed" ? new Date(b.p.joined) - new Date(a.p.joined) : 0)
      || (timed ? (b.seconds - a.seconds) || (b.n - a.n) : (b.n - a.n))
      || nameOf(a.p).localeCompare(nameOf(b.p)));
  const total = list.reduce((a, x) => a + x.n, 0);
  const timeTotal = list.reduce((a, x) => a + x.seconds, 0);
  const m = MODES.find(x => x.k === mode);
  const q = find.trim().toLowerCase();
  const shown = q
    ? list.filter(({ p }) => [p.display_name, p.email].some(t => (t ?? "").toLowerCase().includes(q)))
    : list;

  if (error || daily.error) return <Empty>{error || daily.error}</Empty>;
  if (!rows || !daily.rows) return <Empty>&nbsp;</Empty>;

  return (
    <>
      <div className="ax-filters" role="tablist" aria-label="Show">
        {MODES.map(x => (
          <button key={x.k} type="button" role="tab" aria-selected={mode === x.k}
            className={`ax-filter${mode === x.k ? " is-on" : ""}`} onClick={() => setMode(x.k)}>{x.label}</button>
        ))}
      </div>
      <div className="ax-act">
        <section className="ax-cal">
          <div className="ax-cal__bar">
            <h3 className="ax-cal__month">{new Date(cursor.y, cursor.m, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h3>
            <span className="ax-cal__nav">
              <button type="button" aria-label="Previous month" disabled={!canPrev}
                onClick={() => setCursor(c => { const d = new Date(c.y, c.m - 1, 1); return { y: d.getFullYear(), m: d.getMonth() }; })}><NavChevron back size={15} /></button>
              <button type="button" aria-label="Next month" disabled={!canNext}
                onClick={() => setCursor(c => { const d = new Date(c.y, c.m + 1, 1); return { y: d.getFullYear(), m: d.getMonth() }; })}><NavChevron size={15} /></button>
            </span>
          </div>
          <div className="ax-cal__grid" role="listbox" aria-label="Day">
            {WEEKDAYS.map(w => <span key={w} className="ax-cal__wd">{w}</span>)}
            {cells.map((key, i) => {
              if (!key) return <span key={`gap-${i}`} />;
              const open = key >= earliestKey && key <= today;
              const n = open ? countOn(key) : 0;
              return (
                <button key={key} type="button" role="option" aria-selected={key === day} disabled={!open}
                  aria-label={`${dayTitle(key)}, ${n}`}
                  className={`ax-cal__day${key === day ? " is-on" : ""}${key === today ? " is-today" : ""}${!open ? " is-out" : n ? "" : " is-zero"}`}
                  onClick={() => open && setDay(key)}>
                  <span className="ax-cal__n">{parseDay(key).getDate()}</span>
                  {n > 0 && <span className="ax-cal__c">{n}</span>}
                </button>
              );
            })}
          </div>
        </section>
        <section className="ax-act__day">
          <h3 className="ax-act__title">{day === today ? "Today" : dayTitle(day)}</h3>
          {day === today && <p className="ax-note">{dayTitle(day)}</p>}
          <div className="ax-act__stats">
            <span><strong>{list.length}</strong> {mode === "signed" ? (list.length === 1 ? "sign-up" : "sign-ups") : list.length === 1 ? "person" : "people"}</span>
            {mode !== "signed" && <span><strong>{nf(total)}</strong> {mode === "generated" ? "generated" : mode === "notes" ? "opened" : "answered"}</span>}
            {timed && timeTotal > 0 && <span><strong>{formatNoteTime(timeTotal)}</strong> {mode === "notes" ? "in notes" : "on questions"}</span>}
          </div>
          <input className="ax-search ax-act__search" type="search" value={find} onChange={e => setFind(e.target.value)}
            placeholder="Search names and emails" aria-label="Search names and emails" />
          {(mode === "generated" && generated.error) || (mode === "notes" && notes.error) ? <Empty>{mode === "notes" ? notes.error : generated.error}</Empty> : list.length === 0 ? <p className="ax-quiet">{m.none}</p> : shown.length === 0 ? <p className="ax-quiet">Nobody matches.</p> : (
            <ul className="ax-rows">
              {shown.map(({ p, n, seconds }) => (
                <li key={p.user_id}>
                  <span className="ax-who">{nameOf(p)}{p.study_year ? <span className="ax-year">Y{p.study_year}</span> : null}</span>
                  {mode === "signed" && <span className="ax-when" title={new Date(p.joined).toLocaleString("en-GB")}>{joinedAgo(p.joined)}</span>}
                  {mode === "notes" || (mode === "studied" && seconds > 0) ? (
                    <span className="ax-figs">
                      {seconds > 0 && <span className="ax-num">{formatNoteTime(seconds)}</span>}
                      <span className={mode === "notes" && !n ? "ax-meta" : "ax-num"}>{mode === "notes" && !n ? "Library" : nf(n)}</span>
                    </span>
                  ) : (
                    <span className={mode === "signed" && !n ? "ax-meta" : "ax-num"}>{mode === "signed" && !n ? "Not started" : nf(n)}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

/* ── People ───────────────────────────────────────────────────────── */

function SortTh({ k, sort, onSort, num, children }) {
  return (
    <th className={num ? "ax-num" : undefined}>
      <button type="button" className={`ax-sort${sort === k ? " is-on" : ""}`} onClick={() => onSort(k)}>{children}</button>
    </th>
  );
}

/* Status sits in a menu beside the search; the tabs are the years, the way
   Rafil looks at people first (2026-11-04). */
const FILTERS = [
  { k: "all", label: "Any status", test: () => true },
  { k: "active", label: "Active", test: p => statusOf(p) === "active" },
  { k: "quiet", label: "Gone quiet", test: p => statusOf(p) === "quiet" },
  { k: "tried", label: "Tried once", test: p => statusOf(p) === "tried" },
  { k: "new", label: "Not started", test: p => statusOf(p) === "new" },
  { k: "mail", label: "Mailing list", test: p => p.marketing },
];

function People() {
  const [{ rows, error }, setState] = useSection("people", fetchPeople);
  const [daily] = useSection("peopleDaily:30", () => fetchPeopleDaily(30));
  const [filter, setFilter] = useState("all");
  const [year, setYear] = useState("all");
  const [statusOpen, setStatusOpen] = useState(false);
  const statusRef = useRef(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("seen");
  const [busy, setBusy] = useState(null);
  const [owner, setOwner] = useState(false);
  useEffect(() => { fetchIsOwner().then(setOwner); }, []);

  const trend = useMemo(() => {
    const days = [];
    for (let i = 29; i >= 0; i--) days.push(dayKey(Date.now() - i * DAY));
    const index = new Map(days.map((d, i) => [d, i]));
    const by = new Map();
    for (const r of daily.rows ?? []) {
      if (!by.has(r.user_id)) by.set(r.user_id, Array(30).fill(0));
      const i = index.get(String(r.day).slice(0, 10));
      if (i != null) by.get(r.user_id)[i] = Number(r.answers) || 0;
    }
    return by;
  }, [daily.rows]);
  const week = useMemo(() => {
    const m = new Map();
    for (const [id, pts] of trend) m.set(id, pts.slice(-7).reduce((a, b) => a + b, 0));
    return m;
  }, [trend]);

  async function toggleAdmin(p) {
    const making = !p.is_admin;
    if (!making && !await confirm({ title: `Remove ${nameOf(p)} as an admin?`, body: "They lose the Admin tab and everything behind it.", action: "Remove", danger: true })) return;
    if (making && !await confirm({ title: `Make ${nameOf(p)} an admin?`, body: "They’ll see this page, including everyone’s email address.", action: "Make admin" })) return;
    setBusy(p.user_id);
    try {
      await setAdmin(p.user_id, making);
      setState(s => ({ ...s, rows: s.rows.map(r => (r.user_id === p.user_id ? { ...r, is_admin: making } : r)) }));
    } finally { setBusy(null); }
  }

  if (error) return <Empty>{error}</Empty>;
  if (!rows) return <Empty>&nbsp;</Empty>;

  const f = FILTERS.find(x => x.k === filter);
  const q = query.trim().toLowerCase();
  const years = [...new Set(rows.map(p => p.study_year).filter(Boolean))].sort((a, b) => a - b);
  const YEARS = [
    { k: "all", label: "Everyone", test: () => true },
    ...years.map(y => ({ k: String(y), label: `Year ${y}`, test: p => p.study_year === y })),
    ...(rows.some(p => !p.study_year) ? [{ k: "none", label: "No year", test: p => !p.study_year }] : []),
  ];
  const yf = YEARS.find(x => x.k === year) ?? YEARS[0];
  const inYear = rows.filter(yf.test);
  const shown = inYear.filter(f.test).filter(p => !q || [p.display_name, p.email].some(t => (t ?? "").toLowerCase().includes(q)));
  const sorted = [...shown].sort((a, b) =>
    sort === "seen" ? String(b.last_active ?? "").localeCompare(String(a.last_active ?? "")) || String(b.last_at ?? "").localeCompare(String(a.last_at ?? ""))
    : sort === "week" ? (week.get(b.user_id) ?? 0) - (week.get(a.user_id) ?? 0)
    : sort === "total" ? Number(b.answered) - Number(a.answered)
    : String(b.joined).localeCompare(String(a.joined)));

  return (
    <>
      <div className="ax-filters" role="tablist" aria-label="Year">
        {YEARS.map(x => (
          <button key={x.k} type="button" role="tab" aria-selected={yf.k === x.k}
            className={`ax-filter${yf.k === x.k ? " is-on" : ""}`} onClick={() => setYear(x.k)}>
            {x.label}<span>{rows.filter(x.test).length}</span>
          </button>
        ))}
      </div>
      <div className="ax-toolbar">
        <input className="ax-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search names and emails" aria-label="Search" />
        <button ref={statusRef} type="button" className={`ax-status${filter !== "all" ? " is-on" : ""}`}
          aria-haspopup="menu" aria-expanded={statusOpen} onClick={() => setStatusOpen(o => !o)}>
          {f.label}
          <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <Popover anchorRef={statusRef} open={statusOpen} onClose={() => setStatusOpen(false)} align="left">
          <MenuItems items={FILTERS.map(x => ({ label: `${x.label} · ${inYear.filter(x.test).length}`, k: x.k }))}
            onPick={it => { setFilter(it.k); setStatusOpen(false); }} />
        </Popover>
        <CopyEmails people={shown} label={`Copy ${shown.length} ${shown.length === 1 ? "email" : "emails"}`} />
      </div>
      {filter !== "all" && filter !== "mail" && <p className="ax-note">{STATUS[filter]?.hint}.</p>}

      {sorted.length === 0 ? <Empty>Nobody here.</Empty> : (
        <table className="ax-table">
          <thead>
            <tr>
              <th>Person</th>
              <SortTh sort={sort} onSort={setSort} k="joined">Joined</SortTh>
              <SortTh sort={sort} onSort={setSort} k="seen">Last studied</SortTh>
              <SortTh sort={sort} onSort={setSort} k="week" num>This week</SortTh>
              <SortTh sort={sort} onSort={setSort} k="total" num>Answered</SortTh>
              <th className="ax-trend">Last 30 days</th>
              <th><span className="sr-only">Admin</span></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(p => {
              const st = statusOf(p);
              return (
                <tr key={p.user_id}>
                  <th scope="row">
                    <span className="ax-person">
                      <span className={`ax-dot is-${st}`} title={STATUS[st].label} aria-label={STATUS[st].label} />
                      <span>
                        <span className="ax-name">
                          {nameOf(p)}
                          {p.study_year ? <span className="ax-year">Year {p.study_year}</span> : null}
                          {p.is_admin && <span className="ax-year">Admin</span>}
                        </span>
                        <span className="ax-email">{p.email}</span>
                      </span>
                    </span>
                  </th>
                  <td className="ax-dim" data-label="Joined">{dmy(p.joined)}</td>
                  <td className={p.last_active ? "" : "ax-dim"} data-label="Last studied">{lastStudied(p)}</td>
                  <td className="ax-num" data-label="This week">{nf(week.get(p.user_id) ?? 0)}</td>
                  <td className="ax-num ax-dim" data-label="Answered">{nf(p.answered)}</td>
                  <td className="ax-trend"><Spark points={trend.get(p.user_id) ?? Array(30).fill(0)} /></td>
                  <td className="ax-row-act">
                    {owner && (
                      <button type="button" className="ax-link" disabled={busy === p.user_id} onClick={() => toggleAdmin(p)}>
                        {busy === p.user_id ? "…" : p.is_admin ? "Remove admin" : "Make admin"}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}

/* ── Reported ─────────────────────────────────────────────────────── */

function FlagRow({ row, index, onCleared, resolved = false }) {
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [edits, bump] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const q = useMemo(() => QUESTIONS.find(x => x.id === row.question_id), [row.question_id, edits]);
  const notes = (row.notes ?? []).filter(n => String(n || "").trim());
  const reporters = Array.isArray(row.reporters) ? row.reporters : [];
  const where = q?.path?.map(p => p.name).join(" › ");

  async function clear() {
    if (!await confirm({
      title: "Clear these flags?",
      body: "The question stays as it is — this only marks the reports as dealt with.",
      action: "Clear",
    })) return;
    setBusy(true);
    try { await clearFlags(row.question_id); onCleared(row.question_id); }
    finally { setBusy(false); }
  }

  /* A reported Resurface question can be fixed or removed from here; the
     change goes into the deck itself, for everyone. */
  async function remove() {
    if (!await confirm({
      title: "Delete this question?",
      body: "It is removed from the Resurface deck for everyone, and from its owner’s deck too.",
      action: "Delete", danger: true,
    })) return;
    setBusy(true);
    try { await adminDeleteFeatured([row.question_id]); await clearFlags(row.question_id); onCleared(row.question_id); }
    finally { setBusy(false); }
  }

  return (
    <li className="flagq" data-in="rise" style={{ "--i": index }}>
      {editing && q && (
        <EditQuestionModal q={q} persist={persistFor(q)}
          onClose={() => setEditing(false)} onSave={() => { setEditing(false); bump(n => n + 1); }} />
      )}
      <div className="flagq__head">
        <span className="flagq__count">{row.flags} {Number(row.flags) === 1 ? "report" : "reports"}</span>
        <span className="flagq__reasons">{(row.reasons ?? []).map(r => REASONS[r] ?? r).join(" · ")}</span>
        <span className="flagq__acts">
          {(q?.featured || q?.gen) && <button type="button" className="gen-link" onClick={() => setEditing(true)} disabled={busy}>Edit question</button>}
          {resolved ? (
            <span className="adm-dim">Resolved {new Date(row.resolved_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
          ) : (
            <>
              {q?.featured && <button type="button" className="gen-link adm-danger-link" onClick={remove} disabled={busy}>Delete</button>}
              <button type="button" className="gen-link" onClick={clear} disabled={busy}>
                {busy ? "…" : "Mark as dealt with"}
              </button>
            </>
          )}
        </span>
      </div>
      <p className="flagq__stem">
        {q ? q.q : <span className="flagq__missing">Question #{row.question_id} — not in the bank on this device</span>}
      </p>
      {where && <p className="flagq__where">{where}</p>}
      {reporters.length > 0 ? (
        <>
        <p className="flagq__who-label">Reported by</p>
        <ul className="flagq__who">
          {reporters.map((p, i) => (
            <li key={`${p.email || "report"}-${i}`}>
              <span className="flagq__who-name">{p.name || <span className="adm-dim">No name yet</span>}</span>
              {p.email && <span className="flagq__who-email">{p.email}</span>}
              {p.note && <span className="flagq__who-note">“{p.note}”</span>}
            </li>
          ))}
        </ul>
        </>
      ) : notes.length > 0 && (
        <ul className="flagq__notes">{notes.map((n, i) => <li key={i}>“{n}”</li>)}</ul>
      )}
    </li>
  );
}

/* Mistakes reported in notes (0135): the note, the line if one was
   picked, the reason and words, and who sent it. */
const NOTE_REASON = { wrong: "Wrong or out of date", unclear: "Unclear", typo: "Typo", other: "Something else" };
function NoteReports({ rows, onResolved }) {
  const [busy, setBusy] = useState(null);
  if (!rows.length) return <Empty>No note reports. A note shows up here when a student reports a mistake in it.</Empty>;
  return (
    <ul className="flagq-list">
      {rows.map((r, i) => (
        <li key={r.id} className="flagq" data-in="rise" style={{ "--i": i }}>
          <div className="flagq__head">
            <span className="flagq__count">{r.title}</span>
            <span className="flagq__reasons">{NOTE_REASON[r.reason] ?? r.reason}</span>
            <span className="flagq__acts">
              <button type="button" className="gen-link" disabled={busy === r.id}
                onClick={async () => { setBusy(r.id); try { await resolveNoteReport(r.id); onResolved(r.id); } finally { setBusy(null); } }}>
                {busy === r.id ? "…" : "Mark as dealt with"}
              </button>
            </span>
          </div>
          {r.passage ? <p className="flagq__stem">“{r.passage}”</p> : <p className="flagq__stem adm-dim">The note as a whole</p>}
          <p className="flagq__where">Year {r.year} › {r.block}{r.section ? ` › ${r.section}` : ""}</p>
          <p className="flagq__who-label">Reported by</p>
          <ul className="flagq__who">
            <li>
              <span className="flagq__who-name">{r.name || <span className="adm-dim">No name yet</span>}</span>
              <span className="flagq__who-email">{new Date(r.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
              {r.note && <span className="flagq__who-note">“{r.note}”</span>}
            </li>
          </ul>
        </li>
      ))}
    </ul>
  );
}

/* Due and Resolved (2026-12-14): the history of reports already dealt with
   sits behind a switch, so the due list stays the default. */
function Flags({ onCount }) {
  const [view, setView] = useState("due");
  const [{ rows, error }, setState] = useSection("flags", fetchFlags);
  const [{ rows: done, error: doneError }, setDone] = useSection("flagsResolved", fetchResolvedFlags);
  const [{ rows: noteRows, error: noteError }, setNotes] = useSection("noteReports", fetchNoteReports);
  useEffect(() => { if (rows) onCount?.(rows.length + (noteRows?.length ?? 0)); }, [rows, noteRows, onCount]);

  const switcher = (
    <div className="ax-filters" role="tablist" aria-label="Reports">
      {[["due", `Due${rows ? ` · ${rows.length}` : ""}`], ["notes", `Notes${noteRows?.length ? ` · ${noteRows.length}` : ""}`], ["resolved", "Resolved"]].map(([k, label]) => (
        <button key={k} type="button" role="tab" aria-selected={view === k}
          className={`ax-filter${view === k ? " is-on" : ""}`} onClick={() => setView(k)}>{label}</button>
      ))}
    </div>
  );

  if (view === "notes") {
    return (
      <>
        {switcher}
        {noteError ? <Empty>{noteError}</Empty> : !noteRows ? <Empty>&nbsp;</Empty>
          : <NoteReports rows={noteRows} onResolved={id => setNotes(s => ({ ...s, rows: s.rows.filter(x => x.id !== id) }))} />}
      </>
    );
  }
  if (view === "resolved") {
    return (
      <>
        {switcher}
        {doneError ? <Empty>{doneError}</Empty>
          : !done ? <Empty>&nbsp;</Empty>
          : done.length === 0 ? <Empty>Nothing resolved yet. Reports you mark as dealt with show up here.</Empty>
          : (
            <ul className="flagq-list">
              {done.map((r, i) => <FlagRow key={r.question_id} row={r} index={i} resolved />)}
            </ul>
          )}
      </>
    );
  }
  return (
    <>
      {switcher}
      {error ? <Empty>{error}</Empty>
        : !rows ? <Empty>&nbsp;</Empty>
        : rows.length === 0 ? <Empty>Nothing reported. A question shows up here when a student reports it.</Empty>
        : (
          <ul className="flagq-list">
            {rows.map((r, i) => (
              <FlagRow key={r.question_id} row={r} index={i}
                onCleared={id => {
                  setState(s => ({ ...s, rows: s.rows.filter(x => x.question_id !== id) }));
                  // The newly resolved one joins the history straight away.
                  fetchResolvedFlags().then(r => setDone(s => ({ ...s, rows: r, error: "" })), () => {});
                }} />
            ))}
          </ul>
        )}
    </>
  );
}

/* ── Popups ─────────────────────────────────────────────────────────
   Every popup a student can get, to look at without waiting for the
   moment it's for. The nudges are drawn here as they appear; "Show" puts
   the real one up over the page. Nothing here saves anything. */
const SAMPLE_ME = { user_id: "me", display_name: "You", week_count: 212, rank: 4 };
const SAMPLE_RIVAL = { user_id: "rival", display_name: "Omar Arif", week_count: 249, rank: 3 };
const SAMPLE_BEHIND = { user_id: "behind", display_name: "Zain A", week_count: 168, rank: 5 };

/* A popup on the screen it really appears on (views/PopupPreview), drawn
   at the size of the screen Admin is open on and scaled into a box. The
   layout follows the real window, so a box can't fake a phone on a laptop:
   open Admin on a phone to see the phone version. The transform makes the
   box the frame for anything fixed-position inside it (the quiz screen, a
   floating card), so nothing escapes onto the Admin page. */
function ScreenFrame({ kind, v }) {
  const box = useRef(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const W = window.innerWidth, H = Math.min(window.innerHeight, 900);
  const k = Math.min(1, Math.max(0, w - 24) / W);
  return (
    <div ref={box} className="pp-frame-box">
      {w > 0 && (
        <div className="pp-frame" style={{ width: W * k, height: H * k }}>
          <div className="pp-frame__vp" style={{ width: W, height: H, transform: `scale(${k})`, "--app-vh": `${H}px` }}>
            <PopupPreview kind={kind} v={v} />
          </div>
        </div>
      )}
    </div>
  );
}

function Popups({ me = null }) {
  /* The leaderboard card from this week's real board: you and whoever is
     just ahead of you, photos and all. Made-up names until it loads, or if
     you're not on it. */
  const [board, setBoard] = useState(null);
  useEffect(() => { fetchLeaderboardWeek().then(r => setBoard((r ?? []).filter(x => x.week_count > 0)), () => setBoard([])); }, []);
  const at = (board ?? []).findIndex(r => r.user_id === me?.id);
  const real = at >= 0 && board.length > 1;
  const meRow = real ? { ...board[at], src: me?.src } : { ...SAMPLE_ME, display_name: me?.name || "You", src: me?.src ?? null };
  const rivalRow = real ? (at === 0 ? board[1] : board[at - 1]) : SAMPLE_RIVAL;
  const myRank = real ? Number(board[at].rank) || at + 1 : 4;
  const around = (real ? board.slice(Math.max(0, at - 1), at + 2) : [SAMPLE_RIVAL, meRow, SAMPLE_BEHIND]).map(r => (r.user_id === meRow.user_id ? meRow : r));

  const [pick, setPick] = useState("milestone");
  /* How to look at it: on its screen (at this device's size), or the card alone. */
  const [view, setView] = useState("screen");
  const [replay, setReplay] = useState(0);
  const [variant, setVariant] = useState({ milestone: 500, home: "ios" });
  const noop = () => {};
  const ITEMS = [
    { group: "Cards" },
    { k: "flames", label: "Streak flames", short: "The flames a streak unlocks",
      when: "After a finished session, the first time a streak reaches 7, 14, 30, 50, 100 or 365 days. Once per level, ahead of the question milestones.",
      variants: [[14, "14 days"], [7, "7 days"], [30, "30 days"], [100, "100 days"], [365, "365 days"]],
      props: v => ({ days: Number(v) || 14 }), El: FlamesNudge },
    { k: "milestone", label: "Milestone", short: "100, 250, 500… questions answered",
      when: "After the session that passes 100, 250, 500, 1,000, 2,500, 5,000, 7,500, 10,000, 15,000, 20,000, 25,000 or 50,000 questions answered. Each one once, after Day 1 and a new streak flame.",
      variants: MILESTONES.map(([m]) => [m, m.toLocaleString("en-GB")]),
      props: v => ({ n: v }), El: MilestoneNudge },
    { k: "improve", label: "Getting better", short: "A deck 10+ points better",
      when: "After a session, when someone’s latest 15 answers on a deck are 10+ points better than their first 15 (30+ answers, 50%+ now). Every 5 days at most; the same deck only again after another 10 points.",
      props: () => ({ deck: "Renal", before: 54, after: 78 }), El: ImproveNudge },
    { k: "streak", label: "Streak", short: "Opening the app on a streak",
      when: "On opening the app, with a streak of 3 or more that today hasn’t kept yet. Twice a week at most.",
      props: () => ({ days: 6 }), El: StreakNudge },
    { k: "leader", label: "Leaderboard", short: "After a session",
      when: "After a session, for someone on their year’s leaderboard, when the person just ahead is within 150. Twice a week at most. Uses this week’s real board here.",
      props: () => ({ me: meRow, rival: rivalRow, rank: myRank, around }), El: LeaderNudge },
    { k: "home", label: "Add to Home Screen", short: "Phone browser, not installed",
      when: "An ask. After a session, on a phone browser that hasn’t installed Resurface, from someone’s 2nd study day. Back after 5 days; gone after 3, or once it’s added. Shares one slot a week with Invite.",
      variants: [["ios", "iPhone"], ["prompt", "Android"], ["android", "Other Android"], ["inapp", "In-app browser"]],
      props: v => ({ forceKind: v }), El: HomeScreenNudge },
    { k: "invite", label: "Invite", short: "After a session",
      when: "An ask. After a session, from someone’s 4th study day. Back 10 days after ✕, gone after 3; 21 days after a share. Shares one slot a week with Home Screen.",
      props: () => ({ me }), El: InviteNudge },
    { k: "combo", label: "Combo", short: "Right answers in a row",
      when: "During a session, when a run of right answers reaches 3, 5, 10, 15, 20…: drops in at the top, holds for a moment and lifts away. Separate from the cards.",
      noShow: true, props: () => ({}), El: ComboPreview },
    { k: "dayone", label: "Day 1", short: "End of the very first session",
      when: "At the end of someone’s very first session. Once ever, and first in line.",
      props: () => ({}), El: DayOneNudge },

    { k: "passed", label: "Passed someone", short: "A session moved you up the board",
      when: "After a session that moved someone up their year’s leaderboard (their rank at the start against the end). Once a day at most.",
      props: () => ({ me: { ...meRow, week_count: Number(rivalRow.week_count) + 6 }, them: rivalRow, rank: Math.max(1, myRank - 1) }), El: PassedNudge },
    { k: "best", label: "Personal best", short: "Most questions in a day",
      when: "After a session that beats someone’s most questions in a day, when the old best was 30 or more. Once a week at most.",
      props: () => ({ today: 92, best: 64 }), El: BestNudge },
    { group: "After a report" },
    { k: "resolved", label: "Report resolved", short: "Their reported question was dealt with",
      when: "Once, on opening the app, after an admin resolves a question they reported or deletes it. Always says fixed. Waits for a visit with no other popup. Full screen.",
      full: true,
      variants: [["one", "One"], ["gone", "Deleted"], ["several", "Several"]],
      props: v => {
        const a = { questionId: 1, reason: "unclear", stem: "A pregnant woman presents with external genital warts. Which treatment is contraindicated in her pregnancy?" };
        const b = { questionId: 2, reason: "wrong-answer", stem: "Which statement about ovarian masses is correct?" };
        const c = { questionId: 3, reason: "bad-explanation", stem: "Which orthotic is used to offload the tendon origin in epicondylitis?" };
        return { reports: v === "several" ? [a, b, c] : [a], gone: v === "gone" };
      } },
    { group: "Once, for new accounts" },
    { k: "name", label: "Name and year", short: "The first thing they see", when: "Once, the first thing a new account sees. Full screen.", full: true },
    { k: "welcome", label: "Welcome note", short: "Straight after name and year", when: "Once, straight after a new account picks its name and year. Full screen.", full: true },
    { group: "Once, for everyone" },
    { k: "notes", label: "Notes are here", short: "The notes launch", full: true,
      when: "Once, on opening the app, after name and year, when no other popup is up and a session is not running. Open Notes goes to Notes. Either button dismisses it on this device." },
  ];
  const item = ITEMS.find(x => x.k === pick);
  const v = variant[pick] ?? item.variants?.[0]?.[0];
  const props = item.props ? item.props(v) : {};

  return (
    <div className="pp">
      <nav className="pp-list" aria-label="Popups">
        {ITEMS.map((x, i) => x.group
          ? <p key={`g${i}`} className="pp-group">{x.group}</p>
          : (
            <button key={x.k} type="button" className={`pp-item${pick === x.k ? " is-on" : ""}`} onClick={() => setPick(x.k)}>
              <span className="pp-item__name">{x.label}</span>
              <span className="pp-item__short">{x.short}</span>
            </button>
          ))}
      </nav>

      <section className="pp-detail">
        <div className="pp-head">
          <h3 className="pp-title">{item.label}</h3>
          {!item.noShow && <button type="button" className="pp-show btn-press" onClick={() => showPreview({ kind: pick, props })}>Show over the app</button>}
        </div>
        <p className="pp-when">{item.when}</p>
        {item.variants && (
          <div className="ax-range pp-variants" role="group" aria-label="Version">
            {item.variants.map(([k, l]) => (
              <button key={k} type="button" className={v === k ? "is-on" : ""} onClick={() => setVariant(x => ({ ...x, [pick]: k }))}>{l}</button>
            ))}
          </div>
        )}
        {!item.full && (
          <div className="pp-views">
            <div className="ax-range" role="group" aria-label="View">
              {[["screen", "On its screen"], ["card", "Card only"]].map(([k, l]) => (
                <button key={k} type="button" className={view === k ? "is-on" : ""} onClick={() => setView(k)}>{l}</button>
              ))}
            </div>
            {view !== "card" && <button type="button" className="pp-replay" onClick={() => setReplay(n => n + 1)}>Replay</button>}
          </div>
        )}
        {item.full ? (
          <div className="pp-stage"><p className="pp-stage__note">This one fills the screen. Press <strong>Show over the app</strong> to see it.</p></div>
        ) : view === "card" ? (
          <div className="pp-stage">
            <item.El key={`${pick}-${v}-${real}`} {...props} inline onAction={noop} onClose={noop} onDone={noop} />
          </div>
        ) : (
          <ScreenFrame key={`${pick}-${v}-${replay}`} kind={pick} v={v} />
        )}
        <p className="pp-foot">One card per visit at most, bottom right (compact at the bottom on a phone): after a finished session (not one left halfway), or on opening the app for the streak. Rewards come before the two asks.</p>
      </section>
    </div>
  );
}

const TABS = [
  { k: "activity", label: "Activity" },
  { k: "overview", label: "Overview" },
  { k: "people", label: "People" },
  { k: "flags", label: "Reported" },
  { k: "popups", label: "Popups" },
];

export default function AdminView({ me = null, userId = null }) {
  /* An admin alert can open a tab (App, ?view=admin&tab=flags). */
  const [tab, setTab] = useState(() => {
    try {
      const t = sessionStorage.getItem("rs-admin-tab");
      sessionStorage.removeItem("rs-admin-tab");
      if (t && TABS.some(x => x.k === t)) return t;
    } catch { /* the default */ }
    return "activity";
  });
  const [flagCount, setFlagCount] = useState(null);
  /* The fetch first, then the device's copy to show while it runs; the
     tabs render once the copy is read (a few milliseconds), or at once
     when this session already has data. */
  useState(() => prefetchAdmin(userId));
  const [warm, setWarm] = useState(() => store.size > 0 && SECTIONS.every(([k]) => "rows" in (store.get(k) ?? {})));
  useEffect(() => {
    if (warm) return;
    let live = true;
    const done = () => { if (live) setWarm(true); };
    readAdminCopy(userId).then(restoreAdminCopy, () => {}).then(done);
    const t = setTimeout(done, 400);
    return () => { live = false; clearTimeout(t); };
  }, [warm, userId]);
  const band = { maxWidth: 1180, margin: "0 auto", padding: "0 clamp(20px, 3vw, 40px)", width: "100%" };

  /* The Reported count on its tab, whichever tab is open. */
  useEffect(() => {
    const kept = store.get("flags");
    if (kept && "rows" in kept) setFlagCount(kept.rows.length);
    fetchSection("flags", fetchFlags).then(r => setFlagCount(r.length), () => {});
  }, [warm]);

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
      <div className="page-band-clip"><div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(18px, 2.8vh, 28px)" }}>
        <h1 data-in="left" style={{ ...h1, margin: 0, "--i": 0 }}>Admin</h1>
        <p style={{ marginTop: 8, fontSize: 15, color: OF.soft, fontWeight: 500, letterSpacing: -0.2 }}>Only you and the other admins can see this.</p>
      </div>

      </div>
      <div className="page-follow">
      <Wave from="transparent" to="var(--c-card-solid)" />

      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div className="ax" style={{ ...band, paddingTop: "clamp(18px, 2.6vh, 26px)", paddingBottom: "clamp(40px, 6vh, 64px)" }}>
          <nav className="ax-tabs" role="tablist" aria-label="Admin">
            {TABS.map(t => (
              <button key={t.k} type="button" role="tab" aria-selected={tab === t.k}
                className={`ax-tab${tab === t.k ? " is-on" : ""}`} onClick={() => setTab(t.k)}>
                {t.label}
                {t.k === "flags" && flagCount > 0 && <span className="ax-tab__n">{flagCount}</span>}
              </button>
            ))}
          </nav>
          {warm && <div key={tab} className="ax-body">
            {tab === "overview" && <Overview />}
            {tab === "activity" && <Activity />}
            {tab === "people" && <People />}
            {tab === "flags" && <Flags onCount={setFlagCount} />}
            {tab === "popups" && <Popups me={me} />}
          </div>}
        </div>
      </div>
      </div>
    </div>
  );
}
