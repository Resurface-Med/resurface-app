import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Wave from "../ui/Wave";
import NotesView from "./NotesView";
import { apiFetch } from "../lib/api";
import { supabase } from "../lib/supabase";
import { isOnline } from "../lib/online";
import { splitMarks, parseBlocks } from "../lib/formatExplain";
import { Lightbulb, Feather, ListChecks, MessageCircle, ArrowUp, X } from "lucide-react";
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
 * A note's body: { key: [lines], sections: [{ id, title, blocks }], sources }.
 * A block is { p }, { h3 }, { ul: [lines] } or { table: { head, rows } }.
 * Lines take **bold** and [[Another note's title]] links.
 */

const band = { maxWidth: 1180, margin: "0 auto", padding: "0 clamp(20px, 3vw, 40px)", width: "100%" };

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
const Chev = ({ open }) => <svg className={`nm-chev${open ? " is-open" : ""}`} viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5" /></svg>;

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

function Library({ index, error, studyYear, onOpen, tab, onTab }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState(null);
  const [open, setOpen] = useState(null);
  const query = q.trim();

  useEffect(() => {
    if (query.length < 2) return;
    let live = true;
    const t = setTimeout(() => {
      rpc("notes_search", { q: query }).then(d => { if (live) setHits(d ?? []); }, () => { if (live) setHits([]); });
    }, 220);
    return () => { live = false; clearTimeout(t); };
  }, [query]);

  const years = useMemo(() => {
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
      year, blocks: [...blocks.entries()].map(([name, groups]) => ({ name, groups: [...groups.entries()] })),
    }));
  }, [index]);

  const mine = years.some(y => y.year === studyYear) ? studyYear : years[0]?.year;
  const shown = open ?? new Set([`Y${mine}`, ...(years.find(y => y.year === mine)?.blocks.slice(0, 1).map(b => `${mine}:${b.name}`) ?? [])]);
  const toggle = k => setOpen(() => { const s = new Set(shown); if (s.has(k)) s.delete(k); else s.add(k); return s; });
  const titleHits = query.length >= 2 ? (index ?? []).filter(n => n.title.toLowerCase().includes(query.toLowerCase())) : [];

  return (
    <>
      <div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(18px, 2.8vh, 28px)" }}>
        <h1 className="nm-title">Notes</h1>
        <Switcher tab={tab} onTab={onTab} />
        {!!index?.length && (
          <label className="nm-search">
            <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5" /><path d="M13.2 13.2L17 17" /></svg>
            <input placeholder="Search the notes" value={q} onChange={e => setQ(e.target.value)} aria-label="Search the notes" />
          </label>
        )}
      </div>
      <Wave from="transparent" to="var(--c-card-solid)" />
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
                    <li key={n.slug}><button type="button" onClick={() => onOpen(n.slug)}><span className="nm-results__line"><Hi text={n.title} q={query} /></span><span className="nm-results__where">Year {n.year}, {n.block}</span><Go /></button></li>
                  ))}
                </ul>
              </>}
              <h2 className={`nm-h2${titleHits.length ? " nm-results__h2" : ""}`}>{`Lines that mention "${query}"`}</h2>
              {hits === null ? null : hits.length ? (
                <ul>
                  {hits.map((h, i) => (
                    <li key={i}>
                      <button type="button" onClick={() => onOpen(h.slug, plain(h.line))}>
                        <span className="nm-results__line"><Hi text={snippet(plain(h.line), query)} q={query} /></span>
                        <span className="nm-results__where">{h.title}, {h.section}</span>
                        <Go />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="nm-results__none">No line matches that.</p>}
            </section>
          ) : years.map(y => {
            const yOpen = shown.has(`Y${y.year}`);
            return (
              <section key={y.year} className={`nm-year${yOpen ? " is-open" : ""}`}>
                <button type="button" className="nm-year__btn" aria-expanded={yOpen} onClick={() => toggle(`Y${y.year}`)}>
                  <Chev open={yOpen} />
                  <span className="nm-year__name">Year {y.year}</span>
                  {y.year === studyYear && <span className="nm-block__mine">Your year</span>}
                </button>
                <div className="nm-fold" aria-hidden={!yOpen}>
                  <div className="nm-year__topics">
                    {y.blocks.map(b => {
                      const key = `${y.year}:${b.name}`;
                      const bOpen = yOpen && shown.has(key);
                      const count = b.groups.reduce((s, [, ns]) => s + ns.length, 0);
                      return (
                        <section key={key} className={`nm-block${bOpen ? " is-open" : ""}`}>
                          <button type="button" className="nm-block__btn" aria-expanded={bOpen} tabIndex={yOpen ? 0 : -1} onClick={() => toggle(key)}>
                            <Chev open={bOpen} />
                            <span className="nm-block__name">{b.name}</span>
                            <span className="nm-block__mine">{count} {count === 1 ? "note" : "notes"}</span>
                          </button>
                          <div className="nm-fold" aria-hidden={!bOpen}>
                            <div className="nm-groups">
                              {b.groups.map(([g, ns]) => (
                                <div key={g || "-"} className="nm-group">
                                  {g && (() => {
                                    const read = ns.filter(n => n.done).length;
                                    return (
                                      <h3 className="nm-group__name">
                                        <span>{g}</span>
                                        <span className="nm-group__bar" aria-hidden="true"><i style={{ width: `${(read / ns.length) * 100}%` }} /></span>
                                        <span className="nm-group__n">{read} of {ns.length} read</span>
                                      </h3>
                                    );
                                  })()}
                                  <ul className="nm-topics">
                                    {ns.map((n, i) => (
                                      <li key={n.slug} style={{ "--i": i }}>
                                        <button type="button" className="nm-topic" tabIndex={bOpen ? 0 : -1} onClick={() => onOpen(n.slug)}>
                                          <Tick on={n.done} />
                                          <span>{n.title}</span>
                                          {!n.published && <span className="nm-draft">Draft</span>}
                                          <Go />
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </>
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
function AskMenu({ rect, onPick }) {
  const W = 4 * 70 + 12, H = 64;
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
function AiLine({ id, tag: Tag = "p", ai, section, children }) {
  const on = ai.active === id || ai.landId === id;
  return (
    <Tag
      data-ai={id}
      data-sec={section}
      className={`${on ? "is-ai" : ""}${ai.look && ai.active === id ? " is-look" : ""}`.trim() || undefined}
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

/* ── Diagrams ────────────────────────────────────────────────────────
   Three kinds (2026-12-14, being trialled): a real image with caption and
   credit (open-licence or public domain only); a decision pathway (flow);
   and a cascade with where drugs block it (chain). The last two are drawn
   by the app from data, so they match the theme and dark mode. */

function NoteFigure({ f }) {
  return (
    <figure className="nm-fig">
      <div className={`nm-fig__img${f.dark === false ? " is-light" : ""}`}><img src={f.src} alt={f.alt || ""} loading="lazy" /></div>
      {(f.caption || f.credit) && (
        <figcaption>
          {f.caption && <span>{f.caption}</span>}
          {f.credit && <span className="nm-fig__credit">{f.href ? <a href={f.href} target="_blank" rel="noreferrer">{f.credit}</a> : f.credit}</span>}
        </figcaption>
      )}
    </figure>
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
      parts.push(slug ? <button key={i++} type="button" className="nm-link" onClick={() => onOpen(slug)}>{m[2]}</button> : m[2]);
    }
    last = m.index + m[0].length;
  }
  if (last < src.length) parts.push(src.slice(last));
  return parts;
}

const sectionText = s => (s.blocks || []).flatMap(b => b.p ? [b.p] : b.h3 ? [b.h3] : b.ul ? b.ul : b.table ? [b.table.head.join(" | "), ...b.table.rows.map(r => r.join(" | "))] : []).map(plain).join("\n");

function Topic({ slug, land, index, onBack, onOpen, onDone, onTest }) {
  const [note, setNote] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    setNote(null); setError("");
    rpc("note_get", { s: slug }).then(d => { if (live) { if (d) setNote(d); else setError("That note isn't available."); } }, e => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [slug]);

  const meta = index?.find(n => n.slug === slug);
  const done = meta?.done ?? note?.done ?? false;
  const body = note?.body;
  const sections = body ? [["key", "Key points"], ...(body.sections || []).map(s => [s.id, s.title])] : [["key", "Key points"]];
  const [cur, pick] = useCurrent(sections.map(s => s[0]));
  const go = k => e => { e.preventDefault(); pick(k); document.getElementById(k)?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const titleRef = useRef(null);
  const [bar, setBar] = useState(false);
  const bySlugTitle = useMemo(() => new Map((index ?? []).map(n => [n.title.toLowerCase(), n.slug])), [index]);

  /* Previous and next stay inside the block. */
  const siblings = (index ?? []).filter(n => meta && n.year === meta.year && n.block === meta.block);
  const at = siblings.findIndex(n => n.slug === slug);
  const prev = at > 0 ? siblings[at - 1] : null;
  const next = at >= 0 && at < siblings.length - 1 ? siblings[at + 1] : null;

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
  useEffect(() => {
    if (!note) return;
    const place = () => {
      const noteEl = document.querySelector(".nm-note");
      if (!noteEl) return;
      const r = noteEl.getBoundingClientRect();
      document.documentElement.style.setProperty("--nm-note-l", `${Math.round(r.left)}px`);
      document.documentElement.style.setProperty("--nm-note-w", `${Math.round(r.width)}px`);
      const toc = document.querySelector(".nm-toc");
      const frame = document.querySelector(".nm-frame");
      const content = document.querySelector(".app-content");
      if (!toc || !frame || !content || getComputedStyle(toc).display === "none") return;
      const target = content.getBoundingClientRect().left + 28;
      const base = frame.getBoundingClientRect().left + parseFloat(getComputedStyle(frame).paddingLeft);
      toc.style.marginLeft = `${Math.round(target - base)}px`;
    };
    place();
    addEventListener("resize", place);
    return () => { removeEventListener("resize", place); document.documentElement.style.removeProperty("--nm-note-l"); document.documentElement.style.removeProperty("--nm-note-w"); };
  }, [note]);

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
  const pickAction = k => {
    if (!menu) return;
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
    const noteEl = document.querySelector(".nm-note");
    if (!noteEl) return;
    if (docked) {
      noteEl.style.maxWidth = "";
      const r = noteEl.getBoundingClientRect();
      noteEl.style.maxWidth = `${Math.max(320, Math.min(r.width, innerWidth - 400 - 32 - r.left))}px`;
    } else noteEl.style.maxWidth = "";
    dispatchEvent(new Event("resize"));
    /* The text reflows, so bring the line being asked about back into view. */
    if (docked && spot) document.querySelector(`[data-ai="${spot.id}"]`)?.scrollIntoView({ block: "center" });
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

  const context = spot ? (spot.section === "key" ? (body?.key || []).map(plain).join("\n") : sectionText((body?.sections || []).find(s => s.id === spot.section) || {})) : "";
  const rich = t => <Rich text={t} bySlugTitle={bySlugTitle} onOpen={s => onOpen(s)} />;
  const testBtn = (cls, tabIndex) => meta?.deck_id
    ? <button type="button" className={`${cls} btn-press`} tabIndex={tabIndex} onClick={() => onTest(meta.deck_id)}>Test yourself</button>
    : null;
  const title = note?.title || meta?.title || "";

  return (
    <div className={`nm-page${bar ? " is-bar" : ""}${docked ? " is-asking" : ""}`}>
      {createPortal(
        <div className={`nm-bar${bar && !(spot && spot.phone) ? " is-on" : ""}`} aria-hidden={!bar}>
          <div className="nm-bar__pill">
            <span className="nm-bar__title">{title}</span>
            {testBtn("nm-bar__cta", bar ? 0 : -1)}
          </div>
        </div>,
        document.body
      )}
      <div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(20px, 3vh, 30px)" }}>
        <div className="nm-head">
          <nav className="nm-crumbs">
            <button type="button" onClick={onBack}>Notes</button><span>/</span>
            {meta && <><button type="button" onClick={onBack}>Year {meta.year}</button><span>/</span><button type="button" onClick={onBack}>{meta.block}</button></>}
          </nav>
          <h1 ref={titleRef} className="nm-title nm-title--topic">{title}</h1>
          {meta?.deck_id && <div className="nm-actions">{testBtn("nm-test")}</div>}
        </div>
      </div>
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        {body && (
          <nav className="nm-chips" aria-label="On this page">
            {sections.map(([k, l]) => <a key={k} href={`#${k}`} onClick={go(k)} className={cur === k ? "is-on" : ""}>{l}</a>)}
          </nav>
        )}
        <div className="nm-frame" style={{ ...band, paddingTop: "clamp(16px, 2.6vh, 28px)", paddingBottom: 64 }}>
          {body && (
            <nav className="nm-toc" aria-label="On this page">
              <span className="nm-toc__h">On this page</span>
              {sections.map(([k, l]) => <a key={k} href={`#${k}`} onClick={go(k)} className={cur === k ? "is-on" : ""}>{l}</a>)}
            </nav>
          )}
          <article className="nm-note">
            {error ? <p className="mocks-error" role="alert">{error}</p> : !body ? null : <>
              {!note.published && <p className="nm-draftnote">Draft: only admins can see this note until it's published.</p>}
              <section id="key" className="nm-key">
                <h2>Key points</h2>
                <ul>{(body.key || []).map((line, i) => <AiLine key={i} id={`key-${i}`} tag="li" ai={ai} section="key">{rich(line)}</AiLine>)}</ul>
              </section>
              {(body.sections || []).map(s => (
                <section key={s.id} id={s.id}>
                  <h2>{s.title}</h2>
                  {(s.blocks || []).map((b, i) => {
                    if (b.p) return <AiLine key={i} id={`${s.id}-p${i}`} ai={ai} section={s.id}>{rich(b.p)}</AiLine>;
                    if (b.h3) return <h3 key={i}>{b.h3}</h3>;
                    if (b.ul) return <ul key={i}>{b.ul.map((t, j) => <AiLine key={j} id={`${s.id}-l${i}-${j}`} tag="li" ai={ai} section={s.id}>{rich(t)}</AiLine>)}</ul>;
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
                  {prev ? <button type="button" className="nm-prev" onClick={() => onOpen(prev.slug)}>{prev.title}</button> : <span />}
                  {next ? <button type="button" className="nm-next" onClick={() => onOpen(next.slug)}>{next.title}</button> : <span />}
                </nav>
              )}
              {(body.sources || note.updated_at) && (
                <p className="nm-sources">
                  {body.sources && <>Source: {body.sources}</>}
                  {body.sources && note.updated_at && " · "}
                  {note.updated_at && <>Updated {new Date(note.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</>}
                </p>
              )}
            </>}
          </article>
          {menu && !spot && <AskMenu rect={menu.rect} onPick={pickAction} />}
          {spot && <AskPanel key={`${spot.id}:${spot.passage}`} passage={spot.passage} topic={title} context={context} first={spot.first} phone={spot.phone} onClose={() => setSpot(null)} onShow={showLine} />}
        </div>
      </div>
    </div>
  );
}

/* ── The tab ─────────────────────────────────────────────────────── */

export default function StudyNotesView({ studyYear, onStudy, onTest }) {
  const [tab, setTab] = useState("library");
  const [index, setIndex] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);   // { slug, land }

  useEffect(() => {
    rpc("notes_index").then(d => setIndex(d ?? []), e => { setIndex([]); setError(e.message || "Couldn't load the notes."); });
  }, []);

  const setDone = (id, on) => {
    setIndex(ix => ix?.map(n => n.id === id ? { ...n, done: on } : n));
    rpc("note_done_set", { nid: id, on_: on }).catch(() => setIndex(ix => ix?.map(n => n.id === id ? { ...n, done: !on } : n)));
  };

  if (tab === "mine" && !open) return <NotesView onStudy={onStudy} switcher={<Switcher tab={tab} onTab={setTab} />} />;
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
      <div key={open ? `n-${open.slug}` : "lib"} className="nm-enter" style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        {open
          ? <Topic slug={open.slug} land={open.land} index={index} onBack={() => setOpen(null)} onOpen={(s, land) => setOpen({ slug: s, land: land || null })} onDone={setDone} onTest={onTest} />
          : <Library index={index} error={error} studyYear={studyYear} onOpen={(s, land) => setOpen({ slug: s, land: land || null })} tab={tab} onTab={setTab} />}
      </div>
    </div>
  );
}
