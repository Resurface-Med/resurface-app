import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Wave from "../ui/Wave";
import NotesView from "./NotesView";
import { apiFetch } from "../lib/api";
import { supabase } from "../lib/supabase";
import { cachedIndex, cachedNote, readyIndex, loadNote, prefetchNote, patchDone } from "../lib/notesCache";
import { isOnline } from "../lib/online";
import { remote, flushBatch } from "../lib/remote";
import { useStudyClock, NOTE_IDLE_MS } from "../lib/studyTime";
import { splitMarks, parseBlocks } from "../lib/formatExplain";
import { Lightbulb, Feather, ListChecks, MessageCircle, ArrowUp, X, Flag, List, Maximize2, Minimize2, Search, BookOpen, ChevronLeft } from "lucide-react";
import lecturesFile from "../../content/note-videos.json";
import { BlockIcon } from "../ui/blockIcons";
import "./StudyNotes.css";

/**
 * Notes (2026-12-14): in-depth written notes, a step beyond the topic notes
 * on questions. Their own list, not a copy of the deck tree (Rafil: not
 * every deck needs one), so the library shows only notes that exist,
 * grouped by year, block and heading. Notes live in study_notes (0134) and
 * load one at a time; drafts are admins only. A note can point at a deck,
 * and Test yourself practises that deck's questions. My notes, the private
 * per-question notes, sits beside it behind a switch.
 *
 * A note's body: { intro, sections: [{ id, title, blocks }], sources }.
 * intro is the opening under the title. key was the old summary box.
 * A block is { p }, { h3 }, { ul: [lines] } or { table: { head, rows } }.
 * Lines take **bold** and [[Another note's title]] links.
 * A lecture, when the note has one, sits in the header on the right of the
 * title: the video's own still, its title, and who made it. It opens on
 * YouTube. Notes with no lecture are unchanged.
 */

const youtubeId = url => {
  try { return new URL(url).searchParams.get("v") || ""; }
  catch { return ""; }
};
const lectureBySlug = new Map(
  (lecturesFile.notes || []).flatMap(n => {
    const id = n.video?.url ? youtubeId(n.video.url) : "";
    return n.video && id ? [[n.slug, { ...n.video, id }]] : [];
  }),
);

const band = { maxWidth: 1180, margin: "0 auto", padding: "0 clamp(20px, 3vw, 40px)", width: "100%" };
/* Block list: roomy column, centred so it doesn’t hug either edge. */
const blockBand = { maxWidth: 760, margin: "0 auto", width: "100%" };

async function rpc(name, args) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}

const Tick = ({ on }) => (
  <span className={`nm-tick${on ? " is-on" : ""}`} aria-hidden="true">
    <svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
  </span>
);
const Go = () => <svg className="nm-go" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5" /></svg>;

const words = q => q.toLowerCase().split(/\s+/).filter(w => w.length > 1);
function snippet(line, q) {
  if (line.length <= 190) return line;
  const w = words(q)[0] || "";
  const i = Math.max(0, line.toLowerCase().indexOf(w));
  const start = Math.max(0, i - 70);
  return `${start ? "…" : ""}${line.slice(start, start + 190)}${start + 190 < line.length ? "…" : ""}`;
}
function Hi({ text, q }) {
  const ws = words(q);
  if (!ws.length) return text;
  const re = new RegExp(`(${ws.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "ig");
  return text.split(re).map((part, i) => i % 2 ? <b key={i} className="nm-hit">{part}</b> : part);
}
const plain = t => String(t || "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[\[(.+?)\]\]/g, "$1");

function Switcher({ tab, onTab }) {
  return (
    <div className="nm-switch" role="tablist" aria-label="Notes">
      {[["library", "Notes"], ["mine", "My notes"]].map(([k, label]) => (
        <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "is-on" : ""} onClick={() => onTab(k)}>{label}</button>
      ))}
    </div>
  );
}

/* ── The library ─────────────────────────────────────────────────── */

/* Each block's icon lives in ui/blockIcons.jsx (Health Icons, CC0). */
/* Each block's own colour on the topic screens: the block list and the
   block page (Rafil, 2026-12-15). The notes themselves stay in the app's
   blue. Colours live in StudyNotes.css, with lighter values for dark mode. */
const BLOCK_COLOR = {
  Cardiology: "card", Respiratory: "resp", Gastrointestinal: "gi", Principles: "prin",
  Endocrine: "endo", Haematology: "haem", MSK: "msk", Renal: "renal",
  Neurology: "neuro", Psychiatry: "psych", "Sexual Health & Reproduction": "shr", "Child & Family": "cf",
};
const bc = name => (BLOCK_COLOR[name] ? { "--bc": `var(--b-${BLOCK_COLOR[name]})` } : {});
/* Blocks follow the course, not the alphabet. */
const BLOCK_ORDER = [
  "Principles", "Respiratory", "Cardiology", "Gastrointestinal",
  "Renal", "Endocrine", "MSK", "Haematology",
  "Neurology", "Psychiatry", "Sexual Health & Reproduction", "Child & Family",
];
const blockRank = name => {
  const i = BLOCK_ORDER.indexOf(name);
  return i === -1 ? BLOCK_ORDER.length : i;
};

/* NICE guideline codes in a note's sources link straight to the guideline. */
function Sources({ text }) {
  const parts = String(text).split(/(\bNICE\s+(?:NG|CG|QS|TA|DG|IPG|PH|NM)\s?\d{1,4}\b|\b(?:NG|CG|QS|TA|DG|IPG|PH)\d{1,4}\b)/);
  return parts.map((p, i) => {
    const m = i % 2 && p.match(/(NG|CG|QS|TA|DG|IPG|PH|NM)\s?(\d{1,4})/);
    return m ? <a key={i} href={`https://www.nice.org.uk/guidance/${m[1].toLowerCase()}${m[2]}`} target="_blank" rel="noreferrer">{p}</a> : p;
  });
}

const ChevR = () => <svg className="nm-chevr" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5" /></svg>;
const readOf = ns => ns.filter(n => n.done).length;

function useTree(index) {
  return useMemo(() => {
    const out = new Map();
    for (const n of index ?? []) {
      if (!out.has(n.year)) out.set(n.year, new Map());
      const blocks = out.get(n.year);
      if (!blocks.has(n.block)) blocks.set(n.block, new Map());
      const groups = blocks.get(n.block);
      const g = n.grp || "";
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(n);
    }
    return [...out.entries()].sort((a, b) => a[0] - b[0]).map(([year, blocks]) => ({
      year, blocks: [...blocks.entries()].sort((a, b) => blockRank(a[0]) - blockRank(b[0]) || a[0].localeCompare(b[0])).map(([name, groups]) => {
        const gs = [...groups.entries()];
        return { name, groups: gs, all: gs.flatMap(([, ns]) => ns) };
      }),
    }));
  }, [index]);
}

/* Year switch: the white pill slides to the chosen year, as in iOS. */
function YearSwitch({ years, on, onPick }) {
  const ref = useRef(null);
  const [pill, setPill] = useState(null);
  useLayoutEffect(() => {
    const place = () => {
      const b = ref.current?.querySelector(".is-on");
      if (b) setPill({ x: b.offsetLeft, w: b.offsetWidth });
    };
    place();
    document.fonts?.ready.then(place);
  }, [on, years.length]);
  return (
    <div className="nm-years" role="tablist" aria-label="Year" ref={ref}>
      {pill && <span className="nm-years__pill" style={{ transform: `translateX(${pill.x - 3}px)`, width: pill.w }} aria-hidden="true" />}
      {years.map(y => (
        <button key={y} type="button" role="tab" aria-selected={y === on} className={y === on ? "is-on" : ""} onClick={() => onPick(y)}>Year {y}</button>
      ))}
    </div>
  );
}

function Library({ index, error, studyYear, place, onPlace, onOpen, tab, onTab }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState(null);
  const query = q.trim();

  useEffect(() => {
    if (query.length < 2) return;
    let live = true;
    const t = setTimeout(() => {
      rpc("notes_search", { q: query }).then(d => { if (live) setHits(d ?? []); }, () => { if (live) setHits([]); });
    }, 220);
    return () => { live = false; clearTimeout(t); };
  }, [query]);

  const years = useTree(index);
  const year = place.year ?? (years.some(y => y.year === studyYear) ? studyYear : years[0]?.year);
  const shownYear = years.find(y => y.year === year) ?? years[0];
  const block = place.block && shownYear?.blocks.find(b => b.name === place.block);
  const titleHits = query.length >= 2 ? (index ?? []).filter(n => n.title.toLowerCase().includes(query.toLowerCase())) : [];

  if (block) return <BlockPage key={`${shownYear.year}:${block.name}`} block={block} onBack={() => onPlace({ year: shownYear.year, block: null })} onOpen={onOpen} />;

  return (
    <>
      <div className="page-band-clip"><div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(18px, 2.8vh, 28px)" }}>
        <h1 className="nm-title">Notes</h1>
        <Switcher tab={tab} onTab={onTab} />
        {/* Search stays in the band even while loading so the wave lands on
            the same line as other tabs during the view swap. */}
        <label className="nm-search">
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5" /><path d="M13.2 13.2L17 17" /></svg>
          <input placeholder="Search the notes" value={q} onChange={e => setQ(e.target.value)} aria-label="Search the notes" disabled={!index?.length} />
        </label>
      </div>
      </div>
      <div className="page-follow">
      <Wave className="page-wave" from="transparent" to="var(--c-card-solid)" height="clamp(28px, min(4vw, 6vh), 64px)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div style={{ ...band, paddingTop: "clamp(16px, 2.6vh, 28px)", paddingBottom: 56 }}>
          {error && <p className="mocks-error" role="alert">{error}</p>}
          {!index ? null : !index.length ? (
            <div className="prog-blank"><div className="prog-blank-inner">
              <h2 className="prog-blank-title">Notes are on their way</h2>
              <p className="prog-blank-body">In-depth notes on the topics that come up most. They'll appear here as they're written.</p>
            </div></div>
          ) : query.length >= 2 ? (
            <section className="nm-results">
              {!!titleHits.length && <>
                <h2 className="nm-h2">Notes</h2>
                <ul>
                  {titleHits.map(n => (
                    <li key={n.slug}><button type="button" onPointerDown={() => prefetchNote(n.slug)} onClick={() => onOpen(n.slug)}><span className="nm-results__line"><Hi text={n.title} q={query} /></span><span className="nm-results__where">Year {n.year}, {n.block}</span><Go /></button></li>
                  ))}
                </ul>
              </>}
              <h2 className={`nm-h2${titleHits.length ? " nm-results__h2" : ""}`}>{`Lines that mention "${query}"`}</h2>
              {hits === null ? null : hits.length ? (
                <ul>
                  {hits.map((h, i) => (
                    <li key={i}>
                      <button type="button" onPointerDown={() => prefetchNote(h.slug)} onClick={() => onOpen(h.slug, plain(h.line))}>
                        <span className="nm-results__line"><Hi text={snippet(plain(h.line), query)} q={query} /></span>
                        <span className="nm-results__where">{h.title}, {h.section}</span>
                        <Go />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="nm-results__none">No line matches that.</p>}
            </section>
          ) : <>
            {years.length > 1 && (
              <YearSwitch years={years.map(y => y.year)} on={shownYear.year} onPick={y => onPlace({ year: y, block: null })} />
            )}
            <div className="nm-blocks" key={shownYear.year}>
              {shownYear.blocks.map((b, i) => {
                const read = readOf(b.all);
                return (
                  <button key={b.name} type="button" className="nm-brow" style={{ "--i": i, ...bc(b.name) }} onClick={() => onPlace({ year: shownYear.year, block: b.name })}>
                    <BlockIcon name={b.name} />
                    <span className="nm-brow__txt">
                      <span className="nm-brow__name">{b.name}</span>
                      <span className="nm-brow__n">{b.all.length} {b.all.length === 1 ? "note" : "notes"}{read ? ` · ${read} read` : ""}</span>
                    </span>
                    <span className="nm-brow__bar" aria-hidden="true"><i style={{ width: `${(read / b.all.length) * 100}%` }} /></span>
                    <ChevR />
                  </button>
                );
              })}
            </div>
          </>}
        </div>
      </div>
      </div>
    </>
  );
}

/* One block: groups stacked in a single scroll list (Rafil, 2026-12-15 —
   clearer than packing every topic into columns at once). */
function BlockPage({ block, onBack, onOpen }) {
  const read = readOf(block.all);
  const groups = [...block.groups].sort((a, b) => a[0].localeCompare(b[0]));
  useEffect(() => { window.scrollTo(0, 0); document.querySelector(".app-main")?.scrollTo(0, 0); }, [block.name]);
  useEffect(() => {
    const key = e => {
      if (e.key !== "Escape" || e.target.closest?.("input, textarea")) return;
      /* Burger drawer owns Escape while it’s open. */
      if (document.body.classList.contains("is-nav-open")) return;
      onBack();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [onBack]);

  /* Search within this block only (Jacob, 2026-12-15): note titles here,
     then lines from this block's notes. */
  const [q, setQ] = useState("");
  const [hits, setHits] = useState(null);
  const query = q.trim();
  useEffect(() => {
    if (query.length < 2) return;
    let live = true;
    const t = setTimeout(() => {
      rpc("notes_search", { q: query }).then(d => { if (live) setHits((d ?? []).filter(h => h.block === block.name)); }, () => { if (live) setHits([]); });
    }, 220);
    return () => { live = false; clearTimeout(t); };
  }, [query, block.name]);
  const titleHits = query.length >= 2 ? block.all.filter(n => n.title.toLowerCase().includes(query.toLowerCase())) : [];

  return (
    <div className="nm-block" style={bc(block.name)}>
      <div className="page-band-clip"><div className="page-band nm-block-band" style={{ ...blockBand, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(18px, 2.8vh, 28px)" }}>
        <button type="button" className="nm-bandback" onClick={onBack}><ChevronLeft size={18} strokeWidth={2.6} aria-hidden="true" />Notes</button>
        <div className="nm-bhead">
          <div>
            <h1 className="nm-title">{block.name}</h1>
            <p className="nm-bandsub">{block.all.length} {block.all.length === 1 ? "note" : "notes"}{read ? ` · ${read} read` : ""}</p>
          </div>
        </div>
        <label className="nm-search">
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5" /><path d="M13.2 13.2L17 17" /></svg>
          <input placeholder={`Search ${block.name}`} value={q} onChange={e => setQ(e.target.value)} aria-label={`Search ${block.name}`} />
        </label>
      </div>
      </div>
      <div className="page-follow">
      <Wave className="page-wave" from="transparent" to="var(--c-card-solid)" height="clamp(28px, min(4vw, 6vh), 64px)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div className="nm-blist nm-block-band" style={{ ...blockBand, paddingTop: "clamp(16px, 2.6vh, 28px)", paddingBottom: 64 }}>
          {query.length >= 2 ? (
            <section className="nm-results">
              {!!titleHits.length && <>
                <h2 className="nm-h2">Notes</h2>
                <ul>{titleHits.map(n => <li key={n.slug}><button type="button" onClick={() => onOpen(n.slug)}><span className="nm-results__line"><Hi text={n.title} q={query} /></span><span className="nm-results__where">{n.grp}</span><Go /></button></li>)}</ul>
              </>}
              <h2 className={`nm-h2${titleHits.length ? " nm-results__h2" : ""}`}>{`Lines that mention "${query}"`}</h2>
              {hits === null ? null : hits.length ? (
                <ul>{hits.map((h, i) => <li key={i}><button type="button" onClick={() => onOpen(h.slug, plain(h.line))}><span className="nm-results__line"><Hi text={snippet(plain(h.line), query)} q={query} /></span><span className="nm-results__where">{h.title}, {h.section}</span><Go /></button></li>)}</ul>
              ) : <p className="nm-results__none">No line in {block.name} matches that.</p>}
            </section>
          ) : (
            /* One group after another down the page. Note titles as plain
               links; read notes go grey with a tick. */
            <div className="nm-index">
              {groups.map(([g, ns], i) => (
                <section key={g || i} className="nm-index__grp" style={{ "--i": i }}>
                  {(g || groups.length > 1) && <h2>{g || "Other"}</h2>}
                  <ul>
                    {ns.map(n => (
                      <li key={n.slug}>
                        <button type="button" className={n.done ? "is-done" : ""} onPointerDown={() => prefetchNote(n.slug)} onClick={() => onOpen(n.slug)}>
                          <span>{n.title}</span>
                          {n.done && <svg viewBox="0 0 16 16" aria-label="Read"><path d="M3.5 8.5l3 3 6-6.5" /></svg>}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}

/* ── Resurface AI on a line ──────────────────────────────────────────
   Design A (Rafil, 2026-12-14), after Kindle: select words, or tap a line,
   and a small menu appears over them (Explain, Simpler, Test me, Ask). The
   answer opens in a column beside the note on a laptop, which narrows to
   make room, and in a sheet from the bottom on a phone. Built from the
   app's own parts so it sits with the rest of Resurface AI. */

const ACTIONS = [
  { k: "explain", label: "Explain", Icon: Lightbulb, msg: "Explain this" },
  { k: "simpler", label: "Simplify", Icon: Feather, msg: "Explain this in simpler terms" },
  { k: "test", label: "Test me", Icon: ListChecks, msg: "Test me on this" },
  { k: "ask", label: "Ask", Icon: MessageCircle, msg: null },
  { k: "report", label: "Report", Icon: Flag, msg: null },
];
const ACTION = Object.fromEntries(ACTIONS.map(a => [a.k, a]));

function NoteRich({ text }) {
  return (
    <div className="ai-md">
      {parseBlocks(text).map((b, i) => (
        b.type === "p" ? <p key={i}><NoteMarks text={b.text} /></p>
          : b.type === "ul" ? <ul key={i}>{b.items.map((t, j) => <li key={j}><NoteMarks text={t} /></li>)}</ul>
          : <ol key={i}>{b.items.map((t, j) => <li key={j}><NoteMarks text={t} /></li>)}</ol>
      ))}
    </div>
  );
}
function NoteMarks({ text }) {
  return splitMarks(text).map((part, i) => {
    if (part.kind === "strong") return <strong key={i}>{part.text}</strong>;
    if (part.kind === "em") return <em key={i}>{part.text}</em>;
    return <span key={i}>{part.text}</span>;
  });
}

const phoneNow = () => window.matchMedia("(max-width: 900px)").matches;

/* The menu over a selection or a tapped line. Above it, or below when
   there's no room above. */
/* Reporting a mistake in a note (0135): from the menu over a line, which
   names that line, or from the end of the note for the note as a whole.
   The NamePrompt layout, like every popup. One tap on a reason sends it;
   "Something else" asks for words, as question reports do. */
const NOTE_REASONS = [
  { k: "wrong", label: "Wrong or out of date" },
  { k: "unclear", label: "Unclear" },
  { k: "typo", label: "Typo" },
  { k: "other", label: "Something else" },
];
function ReportPrompt({ noteId, title, passage, section, onClose }) {
  const [reason, setReason] = useState(null);
  const [text, setText] = useState("");
  const [state, setState] = useState("ask");   // ask | sending | sent
  const [err, setErr] = useState("");
  useEffect(() => {
    const k = e => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose]);
  const send = async () => {
    if (!reason || (reason === "other" && !text.trim())) return;
    setState("sending"); setErr("");
    try { await rpc("note_report", { nid: noteId, reason_: reason, passage_: passage || null, section_: section || null, note_: text.trim() || null }); setState("sent"); }
    catch (e) { setErr(e?.message?.includes("lot of reports") ? e.message : "That didn't go through. Check your connection and try again."); setState("ask"); }
  };
  return createPortal(
    <div className="np-scrim" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      {state === "sent" ? (
        <div className="np nm-rep" role="dialog" aria-modal="true" aria-label="Report sent">
          <span className="nm-rep__ok" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-6.5" /></svg></span>
          <h2 className="np__title">Thanks for telling us</h2>
          <p className="np__sub">We'll check it against the guidance and fix the note if it's wrong.</p>
          <div className="np__row"><button type="button" className="np__save btn-press" autoFocus onClick={onClose}>Done</button></div>
        </div>
      ) : (
        <form className="np nm-rep" role="dialog" aria-modal="true" aria-label="Report a mistake" onSubmit={e => { e.preventDefault(); send(); }}>
          <h2 className="np__title">Report a mistake</h2>
          <p className="np__sub">{passage ? `In ${title}${section ? `, ${section}` : ""}:` : `Something wrong in ${title}?`}</p>
          {passage && <blockquote className="nm-rep__line">{passage.length > 240 ? `${passage.slice(0, 238)}…` : passage}</blockquote>}
          <div className="nm-rep__reasons" role="radiogroup" aria-label="What's wrong">
            {NOTE_REASONS.map(r => (
              <button key={r.k} type="button" role="radio" aria-checked={reason === r.k} className={`nm-rep__reason${reason === r.k ? " is-on" : ""}`} onClick={() => setReason(r.k)}>{r.label}</button>
            ))}
          </div>
          <textarea className="np__field nm-rep__text" rows={3} maxLength={500} value={text} onChange={e => setText(e.target.value)}
            placeholder={reason === "other" ? "What's wrong?" : "Add a detail, or what it should say (optional)"} aria-label="Details" />
          {err && <p className="name-err" role="alert">{err}</p>}
          <div className="np__row">
            <button type="button" className="np__skip" onClick={onClose}>Cancel</button>
            <button type="submit" className="np__save btn-press" disabled={!reason || (reason === "other" && !text.trim()) || state === "sending"}>Send report</button>
          </div>
        </form>
      )}
    </div>,
    document.body
  );
}

function AskMenu({ rect, onPick }) {
  const W = ACTIONS.length * 70 + 12, H = 64;
  const left = Math.max(12, Math.min(innerWidth - W - 12, rect.left + rect.width / 2 - W / 2));
  const above = rect.top - H - 12 > 70;
  const top = above ? rect.top - H - 12 : rect.bottom + 12;
  const arrow = Math.max(18, Math.min(W - 18, rect.left + Math.min(rect.width, 320) / 2 - left));
  return createPortal(
    <div className={`nm-askmenu${above ? "" : " is-below"}`} style={{ left, top, "--ax": `${arrow}px` }} role="menu" aria-label="Ask Resurface AI"
      onMouseDown={e => e.preventDefault()}>
      {ACTIONS.map(({ k, label, Icon }) => (
        <button key={k} type="button" role="menuitem" onClick={() => onPick(k)}><Icon aria-hidden="true" />{label}</button>
      ))}
    </div>,
    document.body
  );
}

/* The answer: a column beside the note on a laptop, a sheet on a phone. It
   sends the line, the note's title and the section the line sits in. */
function AskPanel({ passage, topic, context, first, phone, onClose, onShow }) {
  const [msgs, setMsgs] = useState([]);
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [closing, setClosing] = useState(false);
  const thread = useRef(null);
  const inputRef = useRef(null);
  const started = useRef(false);

  const close = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(onClose, 220);
  };
  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") close(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  useEffect(() => {
    const el = thread.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, waiting]);

  async function ask(text, history) {
    if (!isOnline() || navigator.onLine === false) {
      setMsgs(m => [...m, { id: `e-${Date.now()}`, role: "assistant", text: "You’re offline. Resurface AI needs a connection." }]);
      return;
    }
    setWaiting(true);
    const replyId = `a-${Date.now()}`;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await apiFetch("/api/explain", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${session?.access_token ?? ""}` },
        body: JSON.stringify({ notes: { passage, topic, context }, message: text, history, stream: true }),
      });
      const streamed = res.ok && (res.headers.get("content-type") || "").startsWith("text/plain");
      if (!res.ok || !streamed) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Couldn't get a reply.");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let out = "", shown = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        out += dec.decode(value, { stream: true });
        if (!out.trim()) continue;
        const msg = { id: replyId, role: "assistant", text: out };
        if (!shown) { shown = true; setWaiting(false); setMsgs(m => [...m, msg]); }
        else setMsgs(m => m.map(x => x.id === replyId ? msg : x));
      }
      out = (out + dec.decode()).trim() || "Couldn't put that into words. Try again.";
      const reply = { id: replyId, role: "assistant", text: out };
      setMsgs(m => m.some(x => x.id === replyId) ? m.map(x => x.id === replyId ? reply : x) : [...m, reply]);
    } catch (e) {
      setMsgs(m => [...m.filter(x => x.id !== replyId), { id: `e-${Date.now()}`, role: "assistant", text: e.message || "Couldn't get a reply." }]);
    } finally {
      setWaiting(false);
    }
  }
  /* An action (from the menu or the chips under an answer) or a typed
     follow-up. While being tested, what's typed is the answer. */
  const send = (text, action = null) => {
    const q = text.trim();
    if (!q || waiting) return;
    const history = msgs.map(m => ({ role: m.role, text: m.text || "" }));
    setMsgs(m => [...m, { id: `u-${Date.now()}`, role: "user", text: q, action }]);
    setDraft("");
    setTesting(action === "test");
    void ask(q, history);
  };
  const act = k => {
    if (k === "ask") { inputRef.current?.focus(); return; }
    send(ACTION[k].msg, k);
  };
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (first && first !== "ask") send(ACTION[first].msg, first);
    else if (!phoneNow()) inputRef.current?.focus();
  });

  const lastAction = [...msgs].reverse().find(m => m.role === "user")?.action;
  const chips = ACTIONS.filter(a => a.k !== "ask" && a.k !== lastAction);
  const body = (
    <>
      <button type="button" className="nm-ask__quote" onClick={onShow} title="Show in the note">{passage}</button>
      <div ref={thread} className="nm-ask__thread" aria-live="polite">
        {msgs.map(m => m.role === "user" ? (
          m.action
            ? <p key={m.id} className="nm-ask__label">{(() => { const I = ACTION[m.action].Icon; return <I aria-hidden="true" />; })()}{ACTION[m.action].label}</p>
            : <p key={m.id} className="nm-ask__you">{m.text}</p>
        ) : (
          <div key={m.id} className="nm-ask__ans"><NoteRich text={m.text} /></div>
        ))}
        {waiting && <p className="nm-ask__wait"><span className="ai-dock__dots" aria-hidden="true"><span /><span /><span /></span>Reading this line…</p>}
      </div>
      <div className="nm-ask__foot">
        {msgs.length > 0 && !waiting && (
          <div className="nm-ask__chips">
            {chips.map(({ k, label, Icon }) => <button key={k} type="button" className="btn-press" onClick={() => act(k)}><Icon aria-hidden="true" />{label}</button>)}
          </div>
        )}
        {msgs.length === 0 && !waiting && (
          <div className="nm-ask__chips">
            {ACTIONS.filter(a => a.k !== "ask").map(({ k, label, Icon }) => <button key={k} type="button" className="btn-press" onClick={() => act(k)}><Icon aria-hidden="true" />{label}</button>)}
          </div>
        )}
        <form className="nm-ask__compose" onSubmit={e => { e.preventDefault(); send(draft); }}>
          <input ref={inputRef} type="text" value={draft} onChange={e => setDraft(e.target.value)} disabled={waiting}
            placeholder={testing ? "Your answer" : msgs.length ? "Ask a follow-up" : "Ask about this line"}
            aria-label={testing ? "Your answer" : "Your question"} />
          <button type="submit" className="btn-press" disabled={waiting || !draft.trim()} aria-label="Send"><ArrowUp aria-hidden="true" /></button>
        </form>
      </div>
    </>
  );

  if (phone) return createPortal(
    <>
      <div className={`nm-ask__scrim${closing ? " is-closing" : ""}`} onClick={close} />
      <aside className={`nm-ask nm-ask--sheet${closing ? " is-closing" : ""}`} role="dialog" aria-label="Resurface AI">
        <span className="nm-ask__grab" aria-hidden="true" />
        <header className="nm-ask__head is-sheet"><span /><b>Resurface AI</b><button type="button" onClick={close}>Done</button></header>
        {body}
      </aside>
    </>,
    document.body
  );
  return createPortal(
    <aside className={`nm-ask nm-ask--dock${closing ? " is-closing" : ""}`} role="dialog" aria-label="Resurface AI">
      <header className="nm-ask__head"><b>Resurface AI</b><button type="button" className="nm-ask__x btn-press" onClick={close} aria-label="Close"><X aria-hidden="true" /></button></header>
      {body}
    </aside>,
    document.body
  );
}

/* A line you can ask about. Tapping it with nothing selected opens the menu
   for the whole line; selecting words in it is handled by the note. */
function AiLine({ id, tag: Tag = "p", ai, section, className, children }) {
  const on = ai.active === id || ai.landId === id;
  return (
    <Tag
      data-ai={id}
      data-sec={section}
      className={`${className || ""} ${on ? "is-ai" : ""}${ai.look && ai.active === id ? " is-look" : ""}`.trim() || undefined}
      onClick={e => {
        if (e.target.closest("button, a")) return;
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && sel.toString().trim().length > 2) return;
        ai.openMenu(id, e.currentTarget.innerText.trim(), false, section, e.currentTarget.getBoundingClientRect());
      }}
    >
      {children}
    </Tag>
  );
}

/* The lecture's own still, in the empty space to the right of the opening.
   It is taken out of the flow, so the writing keeps its place. Opens on YouTube. */
function LectureStill({ video }) {
  return (
    <a className="nm-lecture" href={video.url} target="_blank" rel="noreferrer" aria-label={`${video.title}. ${video.by}, ${video.minutes} minutes. Opens on YouTube.`}>
      <span className="nm-lecture__still">
        <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" />
        <span className="nm-lecture__play" aria-hidden="true">
          <svg viewBox="0 0 68 48">
            <path fill="#FF0033" d="M66.52 7.74a8.3 8.3 0 0 0-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55a8.3 8.3 0 0 0-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26a8.3 8.3 0 0 0 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55a8.3 8.3 0 0 0 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z" />
            <path fill="#fff" d="M45 24 27 14v20z" />
          </svg>
        </span>
      </span>
      <span className="nm-lecture__cap">
        {video.title}
        <small>{video.by} · {video.minutes} min</small>
      </span>
    </a>
  );
}

/* ── Diagrams ────────────────────────────────────────────────────────
   A labelled diagram can carry srcPhone: the same art stacked, with
   numbered dots and a key, so its labels stay legible on a phone.
   Three kinds (2026-12-14, being trialled): a real image with caption and
   credit (open-licence or public domain only); a decision pathway (flow);
   and a cascade with where drugs block it (chain). The last two are drawn
   by the app from data, so they match the theme and dark mode. */

function NoteFigure({ f }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);
  const caption = (
    <>
      {f.caption && <span>{f.caption}</span>}
      {f.credit && <span className="nm-fig__credit">{f.href ? <a href={f.href} target="_blank" rel="noreferrer">{f.credit}</a> : f.credit}</span>}
    </>
  );
  return (
    <>
      <figure className={`nm-fig${f.kind === "diagram" ? " nm-fig--diagram" : ""}`}>
        {f.title && <div className="nm-fig__title">{f.title}</div>}
        <div className={`nm-fig__img${f.dark === false ? " is-light" : ""}`}>
          <button type="button" className="nm-fig__open" onClick={() => setOpen(true)} aria-label="Expand image">
            <picture>
              {f.srcPhone && <source media="(max-width: 600px)" srcSet={f.srcPhone} />}
              <img src={f.src} alt={f.alt || ""} loading="lazy" />
            </picture>
            <span className="nm-fig__expand" aria-hidden="true"><Maximize2 size={16} strokeWidth={2.4} /></span>
          </button>
        </div>
        {(f.caption || f.credit) && <figcaption>{caption}</figcaption>}
      </figure>
      {open && createPortal(
        <div className="nm-figx" role="dialog" aria-modal="true" aria-label={f.title || f.alt || f.caption || "Expanded image"}>
          <button type="button" className="nm-figx__scrim" aria-label="Close" onClick={() => setOpen(false)} />
          <div className="nm-figx__panel">
            <button type="button" className="nm-figx__close" aria-label="Close" onClick={() => setOpen(false)}><X size={20} strokeWidth={2.4} /></button>
            <picture>
              {f.srcPhone && <source media="(max-width: 600px)" srcSet={f.srcPhone} />}
              <img src={f.src} alt={f.alt || ""} />
            </picture>
            {(f.title || f.caption || f.credit) && <div className="nm-figx__cap">{f.title && <strong className="nm-figx__title">{f.title}</strong>}{caption}</div>}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

function NoteFlow({ f, rich }) {
  return (
    <div className="nm-flow" role="group" aria-label={f.title || "Pathway"}>
      {f.title && <p className="nm-diag__title">{f.title}</p>}
      <div className="nm-flow__start">{rich(f.start)}</div>
      <div className="nm-flow__split" style={{ "--n": f.branches.length }}>
        {f.branches.map((b, k) => (
          <div key={k} className="nm-flow__col">
            <span className="nm-flow__label">{b.label}</span>
            {b.steps.map((st, j) => <div key={j} className="nm-flow__step">{rich(st)}</div>)}
          </div>
        ))}
      </div>
    </div>
  );
}

function NoteChain({ c, rich }) {
  return (
    <div className="nm-chain" role="group" aria-label={c.title || "Pathway"}>
      {c.title && <p className="nm-diag__title">{c.title}</p>}
      {c.trigger && <p className="nm-chain__trigger">{rich(c.trigger)}</p>}
      <ol className="nm-chain__row">
        {c.nodes.map((n, k) => (
          <li key={k} className="nm-chain__item">
            {k > 0 && (
              <span className="nm-chain__link">
                <span className="nm-chain__arrow" aria-hidden="true" />
                {c.links[k - 1]?.label && <span className="nm-chain__via">{c.links[k - 1].label}</span>}
                {c.links[k - 1]?.blocked && <span className="nm-chain__block">Blocked by {c.links[k - 1].blocked}</span>}
                {c.links[k - 1]?.acts && <span className="nm-chain__acts">{c.links[k - 1].acts}</span>}
              </span>
            )}
            <span className="nm-chain__node"><b>{n.t}</b>{n.sub && <small>{n.sub}</small>}</span>
          </li>
        ))}
      </ol>
      {c.after && <p className="nm-chain__after">{rich(c.after)}</p>}
      {c.effects && (
        <ul className="nm-chain__effects">
          {c.effects.map((e, k) => (
            <li key={k}><span>{rich(e.t)}</span>{e.blocked && <span className="nm-chain__block">Blocked by {e.blocked}</span>}{e.acts && <span className="nm-chain__acts">{e.acts}</span>}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ── One note ────────────────────────────────────────────────────── */

function useCurrent(ids) {
  const [cur, setCur] = useState(ids[0]);
  const lock = useRef(0);
  const key = ids.join("|");
  useEffect(() => {
    const list = key.split("|");
    const on = () => {
      if (Date.now() < lock.current) return;
      let id = list[0];
      for (const k of list) {
        const el = document.getElementById(k);
        const head = el?.querySelector("h2") || el;
        if (head && head.getBoundingClientRect().top <= innerHeight * 0.5) id = k;
      }
      const root = document.scrollingElement || document.documentElement;
      if (root.scrollTop + root.clientHeight >= root.scrollHeight - 4) id = list.at(-1);
      setCur(id);
    };
    on(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, [key]);
  const pick = k => { lock.current = Date.now() + 1000; setCur(k); };
  return [cur, pick];
}

function Rich({ text, bySlugTitle, onOpen }) {
  const parts = [];
  const re = /\*\*(.+?)\*\*|\[\[(.+?)\]\]/g;
  let last = 0, m, i = 0;
  const src = String(text || "");
  while ((m = re.exec(src))) {
    if (m.index > last) parts.push(src.slice(last, m.index));
    if (m[1]) parts.push(<b key={i++}>{m[1]}</b>);
    else {
      const slug = bySlugTitle.get(m[2].toLowerCase());
      parts.push(slug ? <button key={i++} type="button" className="nm-link" onPointerDown={() => prefetchNote(slug)} onClick={() => onOpen(slug)}>{m[2]}</button> : m[2]);
    }
    last = m.index + m[0].length;
  }
  if (last < src.length) parts.push(src.slice(last));
  return parts;
}

const sectionText = s => (s.blocks || []).flatMap(b => b.p ? [b.p] : b.h3 ? [b.h3] : b.ul ? b.ul : b.ol ? b.ol : b.table ? [b.table.head.join(" | "), ...b.table.rows.map(r => r.join(" | "))] : []).map(plain).join("\n");

function Topic({ slug, land, index, focus, onFocus, onBack, onOpen, onDone, onTest }) {
  const [note, setNote] = useState(() => cachedNote(slug));
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    const hit = cachedNote(slug);
    setNote(hit);
    setError("");
    loadNote(slug).then(d => {
      if (!live) return;
      if (d) setNote(d);
      else if (!cachedNote(slug)) setError("That note isn't available.");
    }, e => { if (live && !cachedNote(slug)) setError(e.message); });
    return () => { live = false; };
  }, [slug]);

  const meta = index?.find(n => n.slug === slug);
  const lecture = lectureBySlug.get(slug) || null;
  const done = meta?.done ?? note?.done ?? false;
  const body = note?.body;
  const sections = (body?.sections || []).map(s => [s.id, s.title]);
  const intro = body?.intro || (body?.key || [])[0] || "";
  const [cur, pick] = useCurrent(sections.map(s => s[0]));
  const titleRef = useRef(null);
  const [bar, setBar] = useState(false);
  const bySlugTitle = useMemo(() => new Map((index ?? []).map(n => [n.title.toLowerCase(), n.slug])), [index]);

  /* Previous and next stay inside the block. */
  const siblings = (index ?? []).filter(n => meta && n.year === meta.year && n.block === meta.block);
  const at = siblings.findIndex(n => n.slug === slug);
  const prev = at > 0 ? siblings[at - 1] : null;
  const next = at >= 0 && at < siblings.length - 1 ? siblings[at + 1] : null;
  useEffect(() => {
    if (prev?.slug) prefetchNote(prev.slug);
    if (next?.slug) prefetchNote(next.slug);
  }, [prev?.slug, next?.slug]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.scrollingElement?.scrollTo(0, 0);
  }, [slug]);
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setBar(!entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [slug, note]);

  const [menu, setMenu] = useState(null);   // { id, passage, section, rect } — the menu over a line
  const [spot, setSpot] = useState(null);   // { id, passage, section, first, phone } — the answer open
  const [landId, setLandId] = useState(null);
  const [look, setLook] = useState(false);
  const showLine = () => {
    document.querySelector(`[data-ai="${spot?.id}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    setLook(true);
    setTimeout(() => setLook(false), 1200);
  };
  const ai = {
    active: spot?.id || (menu?.whole ? menu.id : null), landId, look,
    openMenu: (id, passage, partial, section, rect) => { setLandId(null); setMenu({ id, passage, section, rect, whole: true }); },
  };
  const [report, setReport] = useState(null);   // { passage, section } while reporting a mistake
  const pickAction = k => {
    if (!menu) return;
    if (k === "report") {
      const sec = menu.section === "intro" ? "Introduction" : (body?.sections || []).find(s => s.id === menu.section)?.title;
      setReport({ passage: plain(menu.passage), section: sec || null });
      setMenu(null);
      window.getSelection()?.removeAllRanges();
      return;
    }
    setSpot({ id: menu.id, passage: menu.passage, section: menu.section, first: k, phone: phoneNow() });
    setMenu(null);
    window.getSelection()?.removeAllRanges();
  };
  /* Words selected inside the note open the menu over them. selectionchange
     covers a long-press on a phone, where there's no mouseup. */
  useEffect(() => {
    if (!note) return;
    let t;
    const check = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) return;
        const text = sel.toString().trim();
        if (text.length < 3) return;
        const range = sel.getRangeAt(0);
        const host = range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
        const line = host?.closest?.("[data-ai]");
        if (!line || !line.closest(".nm-note")) return;
        setMenu({ id: line.dataset.ai, passage: text, section: line.dataset.sec, rect: range.getBoundingClientRect() });
      }, 220);
    };
    const away = e => { if (!e.target.closest?.(".nm-askmenu, [data-ai]")) setMenu(null); };
    const gone = () => setMenu(null);
    document.addEventListener("selectionchange", check);
    document.addEventListener("mousedown", away);
    addEventListener("scroll", gone, { passive: true });
    return () => { clearTimeout(t); document.removeEventListener("selectionchange", check); document.removeEventListener("mousedown", away); removeEventListener("scroll", gone); };
  }, [note]);
  /* On a laptop the answer is a column on the right, so the note narrows to
     end before it rather than sitting underneath. */
  const docked = !!spot && !spot.phone;
  useEffect(() => {
    /* The column narrows the note (CSS, .is-asking), so the text reflows:
       bring the line being asked about back into view. */
    if (docked && spot) requestAnimationFrame(() => document.querySelector(`[data-ai="${spot.id}"]`)?.scrollIntoView({ block: "center" }));
    // Only when the column opens or closes, not on every new question in it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docked]);
  /* Opened from a search result: scroll to that line and mark it. */
  useEffect(() => {
    if (!land || !note) return;
    let n = 0;
    let t = setTimeout(function find() {
      const needle = land.slice(0, 42);
      const el = [...document.querySelectorAll(".nm-note p, .nm-note li")].find(node => node.innerText.includes(needle));
      if (!el && n++ < 15) { t = setTimeout(find, 80); return; }
      if (!el) return;
      el.scrollIntoView({ block: "center" });
      setLandId(el.getAttribute("data-ai"));
    }, 200);
    return () => clearTimeout(t);
  }, [land, note]);

  const context = spot ? (spot.section === "intro" ? plain(intro) : sectionText((body?.sections || []).find(s => s.id === spot.section) || {})) : "";
  const rich = t => <Rich text={t} bySlugTitle={bySlugTitle} onOpen={s => onOpen(s)} />;
  const testBtn = (cls, tabIndex) => meta?.deck_id
    ? <button type="button" className={`${cls} btn-press`} tabIndex={tabIndex} onClick={() => onTest(meta.deck_id)}>Test yourself</button>
    : null;
  const title = note?.title || meta?.title || "";

  /* Focus reader, N1 (Rafil's pick, 2026-12-15): no band, one centred
     column, and the app's sidebar hidden while focus is on. */
  /* Contents is a jump search (P4, Rafil's pick, 2026-12-15): a box in the
     middle of the screen over the blurred note, listing the sections and
     the block's other notes, filtered as you type. */
  const [toc, setToc] = useState(false);
  const [tocOut, setTocOut] = useState(false);   // playing the close animation
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const words = body ? JSON.stringify(body).split(/\s+/).length : 0;
  const mins = Math.max(1, Math.round(words / 200));
  const ql = q.trim().toLowerCase();
  const hitSecs = sections.filter(([, l]) => !ql || l.toLowerCase().includes(ql));
  const hitNotes = (index ?? []).filter(n => meta && n.year === meta.year && n.block === meta.block && n.slug !== slug && (!ql || n.title.toLowerCase().includes(ql)));
  const picks = [...hitSecs.map(([k]) => ({ k })), ...hitNotes.map(n => ({ slug: n.slug }))];
  const closeToc = () => {
    if (!toc) return;
    setToc(false); setTocOut(true);
    setTimeout(() => { setTocOut(false); setQ(""); setHi(0); }, 170);
  };
  const landed = useRef(0);
  const jump = k => {
    pick(k);
    const el = document.getElementById(k);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    const head = el.querySelector("h2");
    if (!head) return;
    head.classList.remove("is-landed");
    void head.offsetWidth;
    head.classList.add("is-landed");
    clearTimeout(landed.current);
    landed.current = setTimeout(() => head.classList.remove("is-landed"), 1700);
  };
  const choose = p => {
    if (!p) return;
    closeToc();
    if (p.slug) onOpen(p.slug);
    else jump(p.k);
  };
  useEffect(() => {
    if (!toc) return;
    const key = e => {
      if (e.key === "Escape") closeToc();
      else if (e.key === "ArrowDown") { e.preventDefault(); setHi(h => Math.min(h + 1, picks.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setHi(h => Math.max(h - 1, 0)); }
      else if (e.key === "Enter") { e.preventDefault(); choose(picks[hi]); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  useEffect(() => { document.querySelector(".nm-cmd .is-hi")?.scrollIntoView({ block: "nearest" }); }, [hi]);
  /* Outline in the margin (F4, 2026-12-15): a short line per section, the
     one being read longer and named. Ticks sit in the left gutter. Names
     grow toward the column and stop short of the text. */
  const [rail, setRail] = useState(null);   // { left, room } or null when the gutter can't hold the marks
  useEffect(() => {
    if (!body) return;
    const place = () => {
      /* Leaving for a question: keep the marks where they are. Moving them
         with the reflow is what sent the lines across the screen. */
      if (document.querySelector(".nm-page")?.closest(".is-leaving")) return;
      const content = document.querySelector(".app-content");
      const note = document.querySelector(".nm-reader .nm-note");
      if (!content || !note) return setRail(null);
      const cr = content.getBoundingClientRect();
      const nr = note.getBoundingClientRect();
      const gap = nr.left - cr.left;
      if (gap < 120) return setRail(null);
      const left = Math.round(cr.left + 18);
      /* Clear of the column. The names are small, so the gutter can be too. */
      const room = Math.min(180, Math.round(nr.left - 28 - left));
      if (room < 28) return setRail(null);
      setRail({ left, room, tight: room < 110 });
    };
    place();
    /* Follows the content area frame by frame while the sidebar slides. */
    const ro = new ResizeObserver(place);
    const content = document.querySelector(".app-content");
    const note = document.querySelector(".nm-reader .nm-note");
    if (content) ro.observe(content);
    if (note) ro.observe(note);
    addEventListener("resize", place);
    return () => { ro.disconnect(); removeEventListener("resize", place); };
  }, [body]);
  const curAt = sections.findIndex(([k]) => k === cur);
  const railGo = k => e => { e.preventDefault(); jump(k); };
  const updated = note?.updated_at ? new Date(note.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null;

  return (
    <div className={`nm-page${focus ? " is-focus" : ""}${docked ? " is-asking" : ""}`}>
      <header className="nm-top">
        <button type="button" className="nm-backbtn" onClick={onBack}><ChevronLeft size={18} strokeWidth={2.4} aria-hidden="true" /><span>{meta?.block || "Notes"}</span></button>
        <span className={`nm-top__title${bar ? " is-on" : ""}`} aria-hidden={!bar}>{title}</span>
        <div className="nm-top__r">
          {body && <button type="button" className={`nm-top__icon${toc ? " is-on" : ""}`} aria-label="Contents" aria-expanded={toc} title="Contents" onClick={() => (toc ? closeToc() : setToc(true))}><List size={19} aria-hidden="true" /></button>}
          <button type="button" className="nm-top__icon nm-top__focus" aria-label={focus ? "Show the sidebar" : "Focus mode"} title={focus ? "Show the sidebar" : "Focus mode"} onClick={onFocus}>
            {focus ? <Minimize2 size={18} aria-hidden="true" /> : <Maximize2 size={18} aria-hidden="true" />}
          </button>
          {testBtn("nm-top__test")}
        </div>
      </header>
      {(toc || tocOut) && createPortal(<>
        <div className={`nm-cmd__scrim${tocOut ? " is-out" : ""}`} onMouseDown={closeToc} />
        <div className={`nm-cmd${tocOut ? " is-out" : ""}`} role="dialog" aria-label="Contents">
          <label className="nm-cmd__s">
            <Search size={18} aria-hidden="true" />
            <input autoFocus placeholder="Jump to a section or another note" value={q} onChange={e => { setQ(e.target.value); setHi(0); }} aria-label="Jump to a section or another note" />
            <kbd>Esc</kbd>
          </label>
          <div className="nm-cmd__list">
            {!!hitSecs.length && <p className="nm-cmd__h">Sections</p>}
            {hitSecs.map(([k, l], i) => (
              <a key={k} href={`#${k}`} style={{ "--i": i }} className={`nm-cmd__row${i === hi ? " is-hi" : ""}`} onMouseEnter={() => setHi(i)} onClick={e => { e.preventDefault(); choose({ k }); }}>
                <span className="nm-cmd__hash" aria-hidden="true">#</span><span className="nm-cmd__t">{l}</span>{cur === k && <small>You're here</small>}
              </a>
            ))}
            {!!hitNotes.length && <p className="nm-cmd__h">Notes in {meta?.block}</p>}
            {hitNotes.map((n, j) => {
              const i = hitSecs.length + j;
              return (
                <button key={n.slug} type="button" style={{ "--i": Math.min(i, 14) }} className={`nm-cmd__row${i === hi ? " is-hi" : ""}`} onMouseEnter={() => setHi(i)} onClick={() => choose({ slug: n.slug })}>
                  <BookOpen size={16} aria-hidden="true" /><span className="nm-cmd__t">{n.title}</span>{n.grp && <small>{n.grp}</small>}
                </button>
              );
            })}
            {!picks.length && <p className="nm-cmd__none">Nothing matches that.</p>}
          </div>
        </div>
      </>, document.body)}
      {body && rail !== null && !docked && createPortal(
        <nav className={`nm-rail${rail.tight ? " is-tight" : ""}`} style={{ left: rail.left, maxWidth: rail.room }} aria-label="Outline">
          {sections.map(([k, l], i) => (
            <a key={k} href={`#${k}`} onClick={railGo(k)} style={{ "--i": i }} className={i === curAt ? "is-on" : i < curAt ? "is-past" : ""}><i aria-hidden="true" /><span>{l}</span></a>
          ))}
        </nav>,
        document.body
      )}
      {meta && (
        <header className="nm-hero">
          <div className="nm-hero__in">
            <div className="nm-hero__copy">
              <p className="nm-kicker">{[meta.block, meta.grp].filter(Boolean).join(" · ")}</p>
              <h1 ref={titleRef} className="nm-h1">{title}</h1>
              <div className="nm-hero__row">
                {body ? <>
                  <span className="nm-hero__meta">{mins} min read</span>
                  {updated ? <>
                    <span className="nm-hero__dot" aria-hidden="true">·</span>
                    <span className="nm-hero__meta">Updated {updated}</span>
                  </> : null}
                </> : null}
                <button type="button" className={`nm-done__btn nm-done__btn--hero${done ? " is-on" : ""}`} aria-pressed={done} onClick={() => meta && onDone(meta.id, !done)}>
                  {done && <Tick on />}
                  {done ? "Completed" : "Mark as completed"}
                </button>
              </div>
            </div>
          </div>
        </header>
      )}
      <div className="nm-reader">
        <article className="nm-note">
          {!meta && <h1 ref={titleRef} className="nm-h1">{title}</h1>}
          {error ? <p className="mocks-error" role="alert">{error}</p> : !body ? null : <>
            {lecture ? <LectureStill video={lecture} /> : null}
            {intro ? <AiLine id="intro" className="nm-intro" ai={ai} section="intro">{rich(intro)}</AiLine> : null}
            {(body.sections || []).map(s => (
              <section key={s.id} id={s.id}>
                <h2>{s.title}</h2>
                {(s.blocks || []).map((b, i) => {
                  if (b.p) return <AiLine key={i} id={`${s.id}-p${i}`} ai={ai} section={s.id}>{rich(b.p)}</AiLine>;
                  if (b.h3) return <h3 key={i}>{b.h3}</h3>;
                  if (b.ul) return <ul key={i}>{b.ul.map((t, j) => <AiLine key={j} id={`${s.id}-l${i}-${j}`} tag="li" ai={ai} section={s.id}>{rich(t)}</AiLine>)}</ul>;
                  if (b.ol) return <ol key={i} className="nm-steps">{b.ol.map((t, j) => <AiLine key={j} id={`${s.id}-o${i}-${j}`} tag="li" ai={ai} section={s.id}>{rich(t)}</AiLine>)}</ol>;
                  if (b.figure) return <NoteFigure key={i} f={b.figure} />;
                  if (b.flow) return <NoteFlow key={i} f={b.flow} rich={rich} />;
                  if (b.chain) return <NoteChain key={i} c={b.chain} rich={rich} />;
                  if (b.table) return (
                    <div key={i} className={`nm-table${b.table.cmp ? " nm-cmp" : ""}`}>
                      <table className={b.table.wide ? "is-wide" : undefined}>
                        <thead><tr>{b.table.head.map((h, k) => <th key={k}>{h}</th>)}</tr></thead>
                        <tbody>{b.table.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}>{rich(cell)}</td>)}</tr>)}</tbody>
                      </table>
                    </div>
                  );
                  return null;
                })}
              </section>
            ))}
            <section className="nm-end">
              {testBtn("nm-end__btn")}
              <button type="button" className={`nm-done__btn${done ? " is-on" : ""}`} aria-pressed={done} onClick={() => meta && onDone(meta.id, !done)}>
                {done && <Tick on />}
                {done ? "Completed" : "Mark as completed"}
              </button>
            </section>
            {(prev || next) && (
              <nav className="nm-pager" aria-label="Nearby notes">
                {prev ? <button type="button" className="nm-prev" onPointerDown={() => prefetchNote(prev.slug)} onClick={() => onOpen(prev.slug)}>{prev.title}</button> : <span />}
                {next ? <button type="button" className="nm-next" onPointerDown={() => prefetchNote(next.slug)} onClick={() => onOpen(next.slug)}>{next.title}</button> : <span />}
              </nav>
            )}
            {body.sources && <p className="nm-sources">Source: <Sources text={body.sources} /></p>}
            <button type="button" className="nm-reportlink" onClick={() => setReport({ passage: null, section: null })}><Flag size={15} aria-hidden="true" />Report a mistake</button>
          </>}
        </article>
        {menu && !spot && <AskMenu rect={menu.rect} onPick={pickAction} />}
        {report && note && <ReportPrompt noteId={note.id} title={title} passage={report.passage} section={report.section} onClose={() => setReport(null)} />}
        {spot && <AskPanel key={`${spot.id}:${spot.passage}`} passage={spot.passage} topic={title} context={context} first={spot.first} phone={spot.phone} onClose={() => setSpot(null)} onShow={showLine} />}
      </div>
    </div>
  );
}

/* ── The tab ─────────────────────────────────────────────────────── */

export default function StudyNotesView({ userId, studyYear, onStudy, onTest }) {
  const [tab, setTab] = useState("library");
  const [index, setIndex] = useState(() => cachedIndex(userId));
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);   // { slug, land }
  const [place, setPlace] = useState({ year: null, block: null });   // the library: which year, and the block page if one is open
  const [focus, setFocus] = useState(true);   // the note reader hides the sidebar (this session only)

  /* The same clock as a question, with a longer pause: a note can be read
     for five minutes without a scroll. It stops when this tab unmounts,
     and the last slice is sent then rather than waiting out the quiet timer. */
  useEffect(() => () => { flushBatch(); }, []);
  useStudyClock(Boolean(userId), secs => { if (userId) remote.noteTime(userId, secs); }, NOTE_IDLE_MS);

  useEffect(() => {
    let live = true;
    readyIndex(userId, rows => { if (live) setIndex(rows ?? []); }).catch(() => {
      if (live && !cachedIndex(userId)) { setIndex([]); setError("Couldn't load the notes."); }
    });
    rpc("note_opened", { slug: "" }).catch(() => {});
    return () => { live = false; };
  }, [userId]);
  useEffect(() => {
    if (open?.slug) rpc("note_opened", { slug: open.slug }).catch(() => {});
  }, [open?.slug]);

  const setDone = (id, on) => {
    setIndex(ix => ix?.map(n => n.id === id ? { ...n, done: on } : n));
    patchDone(userId, id, on);
    rpc("note_done_set", { nid: id, on_: on }).catch(() => {
      setIndex(ix => ix?.map(n => n.id === id ? { ...n, done: !on } : n));
      patchDone(userId, id, !on);
    });
  };

  if (tab === "mine" && !open) return <NotesView onStudy={onStudy} switcher={<Switcher tab={tab} onTab={setTab} />} />;
  /* Library: the band in its clip, then page-follow (wave + sheet) as one
     mass, same shape as Home, so the tab swap measures one edge. nm-enter
     only wraps an open note. */
  if (!open) {
    return (
      <div style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
        <Library index={index} error={error} studyYear={studyYear} place={place} onPlace={setPlace} onOpen={(s, land) => setOpen({ slug: s, land: land || null })} tab={tab} onTab={setTab} />
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
      <div key={`n-${open.slug}`} className="nm-enter" style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <Topic slug={open.slug} land={open.land} index={index} focus={focus} onFocus={() => setFocus(f => !f)}
          onBack={() => { const n = index?.find(x => x.slug === open.slug); if (n) setPlace({ year: n.year, block: n.block }); setOpen(null); }} onOpen={(s, land) => setOpen({ slug: s, land: land || null })} onDone={setDone} onTest={onTest} />
      </div>
    </div>
  );
}
