import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Wave from "../ui/Wave";
import { NOTES, searchNotes, looksLikeQuestion, answerFromNotes } from "./notesMockData";
import { apiFetch } from "../lib/api";
import { supabase } from "../lib/supabase";
import { isOnline } from "../lib/online";
import { splitMarks, parseBlocks } from "../lib/formatExplain";

/* Throwaway mockup of a Notes library, calm pass (not for committing). Fake content. */

const band = { maxWidth: 1180, margin: "0 auto", padding: "0 clamp(20px, 3vw, 40px)", width: "100%" };
const qs = new URLSearchParams(location.search);
const GUEST = qs.has("guest");
const MARK = qs.get("mark") || "underline";

/* [title, score or null] */
const RENAL = [
  { name: "Medicine", topics: [
    ["Acute kidney injury", 0.67], ["Chronic kidney disease", 0.8], ["Dialysis", null], ["Kidney transplant", null],
    ["Glomerulonephritis", 0.33], ["Nephrotic syndrome", 0.5], ["Renal tubular acidosis", null], ["Haemolytic uraemic syndrome", 1],
    ["Rhabdomyolysis", 0.75], ["Hyperkalaemia", 0.4], ["Polycystic kidney disease", null],
  ] },
  { name: "Physiology", topics: [
    ["The nephron and filtration", 0.9], ["Renin, angiotensin and aldosterone", 0.6], ["Acid–base balance", 0.25],
    ["Concentrating the urine", null], ["Potassium handling", 0.5],
  ] },
  { name: "Pharmacology", topics: [
    ["Loop and thiazide diuretics", 0.83], ["Drugs to stop in AKI", null], ["Dosing in renal impairment", 0.5],
  ] },
];
const YEARS = [
  { year: 1, name: "Year 1", topics: [
    { name: "Principles", groups: [{ name: "Foundations", topics: [["Inflammation", null], ["Pharmacokinetics", null]] }] },
  ] },
  { year: 2, name: "Year 2", topics: [
    { name: "Respiratory", groups: [{ name: "Airways", topics: [["Asthma", null]] }] },
    { name: "Cardiology", groups: [{ name: "Medicine", topics: [["Heart failure", null]] }] },
    { name: "Renal", mine: true, groups: RENAL },
    { name: "Gastrointestinal", groups: [{ name: "Medicine", topics: [["Coeliac disease", null]] }] },
    { name: "Neurology", groups: [{ name: "Medicine", topics: [["Stroke", null]] }] },
  ] },
];
const ORDER = YEARS.flatMap(y => y.topics.flatMap(b => (b.groups || []).flatMap(g => g.topics.map(([t]) => t))));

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

function Library({ onOpen, done, studyYear }) {
  const [q, setQ] = useState(() => qs.get("q") || "");
  const [open, setOpen] = useState(null);
  const mine = YEARS.some(y => y.year === studyYear) ? studyYear : 2;
  const shown = open ?? new Set([`Year ${mine}`, mine === 1 ? "Principles" : "Renal"]);
  const toggle = n => setOpen(() => { const s = new Set(shown); if (s.has(n)) s.delete(n); else s.add(n); return s; });
  return (
    <>
      <div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(18px, 2.8vh, 28px)" }}>
        <h1 className="nm-title">Notes</h1>
        <label className="nm-search">
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5" /><path d="M13.2 13.2L17 17" /></svg>
          <input placeholder="Search a topic, a phrase, or ask a question" value={q} onChange={e => setQ(e.target.value)} />
        </label>
      </div>
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div style={{ ...band, paddingTop: "clamp(16px, 2.6vh, 28px)", paddingBottom: 56 }}>
          {q.trim() ? (() => {
            const asked = looksLikeQuestion(q.trim());
            const answered = asked ? answerFromNotes(q.trim()) : null;
            const found = asked && answered.lines.length ? { lines: answered.lines, topics: [] } : searchNotes(q.trim());
            return (
            <section className="nm-results">
              {asked && answered.answer && (
                <div className="nm-answer">
                  <h2 className="nm-h2">Answer from the notes</h2>
                  <p>{answered.answer}</p>
                </div>
              )}
              <h2 className="nm-h2">{asked ? "Lines that answer this" : `Lines that mention "${q.trim()}"`}</h2>
              {found.lines.length ? <ul>
                {found.lines.map(([t, sec, line], i) => (
                  <li key={i}>
                    <button type="button" onClick={() => onOpen(t, line)}>
                      <span className="nm-results__line"><Hi text={snippet(line, q.trim())} q={q.trim()} /></span>
                      <span className="nm-results__where">{t}, {sec}</span>
                      <Go />
                    </button>
                  </li>
                ))}
              </ul> : <p className="nm-results__none">{asked ? "The notes do not answer that." : "No line matches that."}</p>}
              {!!found.topics.length && <>
              <h2 className="nm-h2 nm-results__h2">Topics</h2>
              <ul>
                {found.topics.map(([t, block, group]) => (
                  <li key={t}><button type="button" onClick={() => onOpen(t)}><span className="nm-results__line"><Hi text={t} q={q.trim()} /></span><span className="nm-results__where">{block}, {group}</span><Go /></button></li>
                ))}
              </ul>
              </>}
            </section>
            );
          })() : <>
          {YEARS.map(y => {
            const yearOpen = shown.has(y.name);
            return (
              <section key={y.name} className={`nm-year${yearOpen ? " is-open" : ""}`}>
                <button type="button" className="nm-year__btn" aria-expanded={yearOpen} onClick={() => toggle(y.name)}>
                  <Chev open={yearOpen} />
                  <span className="nm-year__name">{y.name}</span>
                  {!GUEST && y.year === studyYear && <span className="nm-block__mine">Your year</span>}
                </button>
                <div className="nm-fold" aria-hidden={!yearOpen}>
                  <div className="nm-year__topics">
                    {y.topics.map(b => {
                      const isOpen = yearOpen && shown.has(b.name) && !!b.groups;
                      return (
                        <section key={b.name} className={`nm-block${isOpen ? " is-open" : ""}`}>
                          <button type="button" className="nm-block__btn" aria-expanded={isOpen} tabIndex={yearOpen ? 0 : -1} onClick={() => b.groups ? toggle(b.name) : null}>
                            <Chev open={isOpen} />
                            <span className="nm-block__name">{b.name}</span>
                            {b.mine && !GUEST && <span className="nm-block__mine">Your block</span>}
                          </button>
                          {b.groups && (
                            <div className="nm-fold" aria-hidden={!isOpen}>
                              <div className="nm-groups">
                                {b.groups.map(g => (
                                  <div key={g.name} className="nm-group">
                                    <h3 className="nm-group__name">{g.name}</h3>
                                    <ul className="nm-topics">
                                      {g.topics.map(([t], i) => (
                                        <li key={t} style={{ "--i": i }}>
                                          <button type="button" className="nm-topic" tabIndex={isOpen ? 0 : -1} onClick={() => onOpen(t)}>
                                            {!GUEST && <Tick on={done.has(t)} />}
                                            <span>{t}</span>
                                            <Go />
                                          </button>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })}
          </>}
        </div>
      </div>
    </>
  );
}

const MISSED = {
  q2: { q: "Which rise in creatinine counts as AKI?", you: "25% within 7 days", right: "50% or more within 7 days" },
  q5: { q: "A catheterised man has blood on his urine dip. What does it tell you?", you: "Glomerulonephritis", right: "Very little: catheters cause it" },
};

const NOTE_PILLS = [
  ["Explain this", "explain"],
  ["Test me on this", "test"],
  ["Explain in simpler terms", "explain"],
];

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

function NoteChat({ passage, partial, topic, onClose, onShow }) {
  const [draft, setDraft] = useState("");
  const [msgs, setMsgs] = useState([]);
  const [test, setTest] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const [closing, setClosing] = useState(false);
  const thread = useRef(null);
  const inputRef = useRef(null);
  const asked = useRef(0);
  const phone = () => window.matchMedia("(max-width: 900px)").matches;
  const close = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(onClose, phone() ? 280 : 400);
  };
  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") close(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  useEffect(() => {
    if (!phone()) inputRef.current?.focus();
  }, []);
  useEffect(() => {
    const el = thread.current;
    if (!el) return;
    const asks = el.querySelectorAll(".ai-dock__msg.is-user");
    if (asks.length > asked.current) {
      const last = asks[asks.length - 1];
      el.scrollTop += last.getBoundingClientRect().top - el.getBoundingClientRect().top - 12;
    }
    asked.current = asks.length;
  }, [msgs, waiting]);
  const askModel = async (label, history) => {
    if (!isOnline() || navigator.onLine === false) {
      setMsgs(m => [...m, { id: `e-${Date.now()}`, role: "assistant", text: "You’re offline. Resurface AI needs a connection.", rating: null }]);
      return;
    }
    setWaiting(true);
    const replyId = `a-${Date.now()}`;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await apiFetch("/api/explain", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${session?.access_token ?? ""}`,
        },
        body: JSON.stringify({
          notes: { passage, topic },
          message: label,
          history,
          stream: true,
        }),
      });
      const streamed = res.ok && (res.headers.get("content-type") || "").startsWith("text/plain");
      if (!res.ok || !streamed) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Couldn't get a reply.");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let text = "";
      let shown = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        if (!text.trim()) continue;
        const draftMsg = { id: replyId, role: "assistant", text, rating: null };
        if (!shown) {
          shown = true;
          setWaiting(false);
          setMsgs(m => [...m, draftMsg]);
        } else {
          setMsgs(m => m.map(msg => msg.id === replyId ? draftMsg : msg));
        }
      }
      text = (text + dec.decode()).trim() || "Couldn't put that into words. Try again.";
      const reply = { id: replyId, role: "assistant", text, rating: null };
      setMsgs(m => m.some(msg => msg.id === replyId) ? m.map(msg => msg.id === replyId ? reply : msg) : [...m, reply]);
    } catch (e) {
      setMsgs(m => [...m.filter(msg => msg.id !== replyId), { id: `e-${Date.now()}`, role: "assistant", text: e.message || "Couldn't get a reply.", rating: null }]);
    } finally {
      setWaiting(false);
      if (!phone()) inputRef.current?.focus();
    }
  };
  const say = (label) => {
    if (waiting) return;
    const history = msgs.filter(m => m.role === "user" || m.role === "assistant").map(m => ({ role: m.role, text: m.text || (m.lines || []).join("\n") }));
    setMsgs(m => [...m, { id: `u-${Date.now()}`, role: "user", text: label }]);
    setDraft("");
    if (label === "Test me on this") setTest(true);
    else setTest(null);
    void askModel(label, history);
  };
  const send = text => {
    const q = text.trim();
    if (!q || waiting) return;
    const history = msgs.filter(m => m.role === "user" || m.role === "assistant").map(m => ({ role: m.role, text: m.text || "" }));
    setMsgs(m => [...m, { id: `u-${Date.now()}`, role: "user", text: q }]);
    setDraft("");
    if (test) setTest(null);
    void askModel(q, history);
  };
  const rate = (id, value) => setMsgs(m => m.map(msg => msg.id === id ? { ...msg, rating: msg.rating === value ? null : value } : msg));
  return createPortal(
    <aside className={`ai-dock nm-chat${closing ? " is-closing" : ""}`} role="dialog" aria-label="Resurface AI">
      <header className="ai-dock__head">
        <h2 className="ai-dock__brand" aria-label="Resurface AI">
          <span className="ai-dock__suffix">
            <span className="ai-dock__name">Resurface </span>
            <span className="ai-dock__ai">AI</span>
          </span>
        </h2>
        <button type="button" className="ai-dock__close btn-press" onClick={close} aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M4 4l8 8M12 4L4 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      <button type="button" className="nm-chat__quote" onClick={onShow}>
        <span className="nm-chat__quote-label">{partial ? "Asking about this selection" : "Asking about this line"}</span>
        <span className="nm-chat__quote-text">{passage}</span>
        <span className="nm-chat__quote-go">Show in the note</span>
      </button>
      <div ref={thread} className="ai-dock__thread">
        {msgs.map(msg => (
          <div key={msg.id} className={`ai-dock__msg is-${msg.role}`}>
            {msg.role === "assistant" ? (
              <div className="ai-dock__reply">
                <div className="ai-dock__bubble">
                  <NoteRich text={msg.text || ""} />
                </div>
                <div className="ai-dock__rate">
                  <button type="button" className={`ai-dock__rate-btn${msg.rating === "up" ? " is-on" : ""}`} aria-label="Helpful" aria-pressed={msg.rating === "up"} onClick={() => rate(msg.id, "up")}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M5 7.5V13H3.2A1.2 1.2 0 012 11.8V8.7A1.2 1.2 0 013.2 7.5H5zm0 0l1.7-4.1A1.4 1.4 0 018.1 2.5h.2c.7 0 1.2.7 1 1.4L8.8 6h3.5a1.7 1.7 0 011.6 2.2l-.8 3.2A2 2 0 0111.2 13H5" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <button type="button" className={`ai-dock__rate-btn${msg.rating === "down" ? " is-on" : ""}`} aria-label="Not helpful" aria-pressed={msg.rating === "down"} onClick={() => rate(msg.id, "down")}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M5 8.5V3H3.2A1.2 1.2 0 002 4.2v3.1A1.2 1.2 0 003.2 8.5H5zm0 0l1.7 4.1a1.4 1.4 0 001.4 1H8.3c.7 0 1.2-.7 1-1.4L8.8 10H12.3a1.7 1.7 0 001.6-2.2l-.8-3.2A2 2 0 0011.2 3H5" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </div>
            ) : (
              <p className="ai-dock__bubble">{msg.text}</p>
            )}
          </div>
        ))}
        {waiting && (
          <p className="ai-dock__wait" aria-live="polite">
            <span className="ai-dock__dots" aria-hidden="true"><span /><span /><span /></span>
            <span className="ai-dock__stage">Reading this line…</span>
          </p>
        )}
      </div>
      <footer className="ai-dock__foot">
        {msgs.length === 0 && !waiting && (
          <div className="ai-dock__pills is-in">
            {NOTE_PILLS.map(([label]) => (
              <button key={label} type="button" className="ai-dock__pill btn-press" onClick={() => say(label)}>{label}</button>
            ))}
          </div>
        )}
        <form className="ai-dock__compose" onSubmit={e => { e.preventDefault(); send(draft); }}>
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder={test ? "Your answer" : msgs.length ? "Ask a follow-up…" : "Ask about this line…"}
            disabled={waiting}
            className="ai-dock__input"
            aria-label={test ? "Your answer" : "Your question"}
          />
          <button type="submit" className="ai-dock__send btn-press" disabled={waiting || !draft.trim()} aria-label="Send">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 12V4M8 4L5 7M8 4l3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </form>
      </footer>
    </aside>,
    document.body
  );
}

function AiLine({ id, tag: Tag = "p", ai, className, children }) {
  if (!ai || GUEST) return <Tag className={className}>{children}</Tag>;
  const on = ai.active === id || ai.landId === id;
  return (
    <Tag
      data-ai={id}
      className={`${className || ""}${on ? " is-ai" : ""}${ai.look && ai.active === id ? " is-look" : ""}`.trim()}
      onClick={e => {
        if (ai.active === id || e.target.closest("button, .nm-miss__line, .nm-ai")) return;
        const picked = window.getSelection()?.toString().trim();
        const whole = e.currentTarget.innerText.trim();
        const partial = !!(picked && picked.length > 2 && picked !== whole);
        ai.pick(id, partial ? picked : whole, partial);
      }}
    >
      {ai.active === id && <span className="nm-askmark">{ai.partial ? "Asking about this selection" : "Asking about this line"}</span>}
      {children}
    </Tag>
  );
}

const WHY = {
  q2: "A rise of 25% in a week can feel like enough, because the creatinine has clearly gone up and the timing fits the 7-day rule. The 7-day rule asks for a rise of 50% or more, not any rise. A rise of 26 micromol/L counts only when it happens within 48 hours, so that smaller percentage is a different rule.",
  q5: "Blood on a dip can come from the glomerulus, which is why glomerulonephritis is a tempting answer. A catheter irritates the bladder and commonly causes blood on the dip, so in a catheterised person that finding tells you very little on its own.",
};

/* A line behind a question you got wrong. Tapping it shows the question. */
function Miss({ id, open, onToggle, children, misses }) {
  const [why, setWhy] = useState(false);
  if (GUEST) return <li>{children}</li>;
  const m = (misses || MISSED)[id];
  return (
    <li className={`nm-miss is-${MARK}`}>
      <span role="button" tabIndex={0} className="nm-miss__line" aria-expanded={open} onClick={onToggle} onKeyDown={e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onToggle())}><span>{children}</span></span>
      <div className={`nm-fold${open ? " is-open" : ""}`} aria-hidden={!open}>
        <div>
          <div className="nm-miss__q">
            <p className="nm-miss__why">This line is marked because you missed a question on it.</p>
            <p>{m.q}</p>
            <p><span className="nm-miss__you">Your answer was {m.you}.</span></p>
            <p>The correct answer is {m.right}.</p>
            {!why && <button type="button" className="nm-miss__ask" onClick={() => setWhy(true)}>Why did my answer seem right?</button>}
            {why && <p className="nm-miss__whyans">{WHY[id] || `Your answer, ${m.you}, is close to the finding in the question, but the line gives the correct answer as ${m.right}.`}</p>}
          </div>
        </div>
      </div>
    </li>
  );
}

function useCurrent(sections) {
  const [cur, setCur] = useState(sections[0][0]);
  const lock = useRef(0);
  const key = sections.map(s => s[0]).join("|");
  useEffect(() => {
    const list = key.split("|");
    const on = () => {
      if (Date.now() < lock.current) return;
      let id = list[0];
      for (const k of list) {
        const el = document.getElementById(k);
        const head = el?.querySelector("h2") || el;
        const line = innerHeight * 0.5;
        if (head && head.getBoundingClientRect().top <= line) id = k;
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

function Rich({ text, onOpen }) {
  const parts = [];
  const re = /\*\*(.+?)\*\*|\[\[(.+?)\]\]/g;
  let last = 0, m, i = 0;
  const src = String(text || "");
  while ((m = re.exec(src))) {
    if (m.index > last) parts.push(src.slice(last, m.index));
    if (m[1]) parts.push(<b key={i++}>{m[1]}</b>);
    else {
      const linked = m[2];
      if (NOTES[linked] && onOpen) parts.push(<button key={i++} type="button" className="nm-link" onClick={() => onOpen(linked)}>{linked}</button>);
      else parts.push(linked);
    }
    last = m.index + m[0].length;
  }
  if (last < src.length) parts.push(src.slice(last));
  return parts;
}

function Blocks({ blocks, shown, tog, misses, onOpen, ai, prefix }) {
  return blocks.map((b, i) => {
    if (b.p) return <AiLine key={i} id={`${prefix}-p${i}`} ai={ai}><Rich text={b.p} onOpen={onOpen} /></AiLine>;
    if (b.h3) return <h3 key={i}>{b.h3}</h3>;
    if (b.ul) return (
      <ul key={i}>
        {b.ul.map((item, j) => {
          if (item && item.miss && misses?.[item.miss]) {
            return <Miss key={j} id={item.miss} misses={misses} open={shown === item.miss} onToggle={() => tog(item.miss)}><Rich text={item.text} onOpen={onOpen} /></Miss>;
          }
          const text = typeof item === "string" ? item : item.text;
          return <AiLine key={j} id={`${prefix}-l${i}-${j}`} tag="li" ai={ai}><Rich text={text} onOpen={onOpen} /></AiLine>;
        })}
      </ul>
    );
    if (b.table) return (
      <div key={i} className={`nm-table${b.table.cmp ? " nm-cmp" : ""}`}>
        <table className={b.table.wide ? "is-wide" : undefined}>
          <thead><tr>{b.table.head.map((h, k) => <th key={k}>{h}</th>)}</tr></thead>
          <tbody>
            {b.table.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}>{cell}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
    );
    return null;
  });
}


const WORD = { underline: "underlined", margin: "marked in the margin", tint: "highlighted" };

function Topic({ onBack, onOpen, done, onToggleDone, name, land }) {
  const [shown, setShown] = useState(() => qs.get("open") || qs.get("from"));
  const tog = id => setShown(s => s === id ? null : id);
  const from = qs.get("from");
  const topicName = !name || name === "aki" ? "Acute kidney injury" : name;
  const note = NOTES[topicName];
  const sections = note
    ? [["key", "Key points"], ...note.sections.map(s => [s.id, s.title]), ...(note.said?.length ? [["said", "What others got wrong"]] : [])]
    : [["key", "Key points"]];
  const [cur, pick] = useCurrent(sections);
  const go = k => e => { e.preventDefault(); pick(k); document.getElementById(k)?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const titleRef = useRef(null);
  const [bar, setBar] = useState(false);
  const idx = ORDER.indexOf(topicName);
  const prev = idx > 0 ? ORDER[idx - 1] : null;
  const next = idx >= 0 && idx < ORDER.length - 1 ? ORDER[idx + 1] : null;
  useEffect(() => {
    window.scrollTo(0, 0);
    document.scrollingElement?.scrollTo(0, 0);
    document.querySelector(".app-main")?.scrollTo(0, 0);
  }, [topicName]);
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setBar(!entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [topicName]);
  useEffect(() => {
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
  }, [topicName]);
  useEffect(() => {
    if (!from) return;
    const t = setTimeout(() => document.querySelector(".nm-miss")?.scrollIntoView({ block: "center" }), 400);
    return () => clearTimeout(t);
  }, [from]);
  const misses = note?.misses;
  const fromMiss = from && (misses?.[from] || MISSED[from]);
  const [spot, setSpot] = useState(null);
  const [landId, setLandId] = useState(null);
  const [look, setLook] = useState(false);
  const showLine = () => {
    const el = document.querySelector(`[data-ai="${spot?.id}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    setLook(true);
    setTimeout(() => setLook(false), 1200);
  };
  const ai = {
    active: spot?.id || null,
    landId,
    passage: spot?.passage || "",
    partial: !!spot?.partial,
    look,
    pick: (id, passage, partial) => { setLandId(null); setLook(false); setSpot({ id, passage, partial }); },
    close: () => setSpot(null),
  };
  useEffect(() => {
    if (!land) return;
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
  }, [land, topicName]);
  return (
    <div className={`nm-page${bar ? " is-bar" : ""}`}>
      {createPortal(
        <div className={`nm-bar${bar ? " is-on" : ""}`} aria-hidden={!bar}>
          <div className="nm-bar__pill">
            <span className="nm-bar__title">{topicName}</span>
            <button type="button" className="nm-bar__cta btn-press" tabIndex={bar ? 0 : -1}>Test yourself</button>
          </div>
        </div>,
        document.body
      )}
      <div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(20px, 3vh, 30px)" }}>
        <div className="nm-head">
          <nav className="nm-crumbs">
            <button type="button" onClick={onBack}>Notes</button><span>/</span>
            <button type="button" onClick={onBack}>{note?.block || "Notes"}</button>
          </nav>
          <h1 ref={titleRef} className="nm-title nm-title--topic">{topicName}</h1>
          <div className="nm-actions">
            <button type="button" className="nm-test btn-press">Test yourself</button>
          </div>
        </div>
      </div>
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <nav className="nm-chips" aria-label="On this page">
          {sections.map(([k, l]) => <a key={k} href={`#${k}`} onClick={go(k)} className={cur === k ? "is-on" : ""}>{l}</a>)}
        </nav>
        {from && fromMiss && (
          <div style={band}>
            <div className="nm-from">
              <span>From the question you just missed: <b>{fromMiss.q}</b></span>
              <button type="button">Back to the question</button>
            </div>
          </div>
        )}
        <div className="nm-frame" style={{ ...band, paddingTop: "clamp(16px, 2.6vh, 28px)", paddingBottom: 64 }}>
          <nav className="nm-toc" aria-label="On this page">
            <span className="nm-toc__h">On this page</span>
            {sections.map(([k, l]) => <a key={k} href={`#${k}`} onClick={go(k)} className={cur === k ? "is-on" : ""}>{l}</a>)}
          </nav>
          <article className="nm-note">
            {!note ? <p>This note has not been written yet.</p> : <>
            <section id="key" className="nm-key">
              <h2>Key points</h2>
              <ul>
                {note.key.map((line, i) => <AiLine key={i} id={`key-${i}`} tag="li" ai={ai}><Rich text={line} onOpen={onOpen} /></AiLine>)}
              </ul>
            </section>
            {note.sections.map(s => (
              <section key={s.id} id={s.id}>
                <h2>{s.title}</h2>
                <Blocks blocks={s.blocks} shown={shown} tog={tog} misses={misses} onOpen={onOpen} ai={ai} prefix={s.id} />
              </section>
            ))}
            {!!note.said?.length && (
              <section className="nm-said" id="said">
                <h2>What others got wrong</h2>
                <ul>
                  {note.said.map((line, i) => <AiLine key={i} id={`said-${i}`} tag="li" ai={ai}>{line}</AiLine>)}
                </ul>
              </section>
            )}
            </>}
            <section className="nm-end">
              {GUEST ? (
                <>
                  <p className="nm-end__lead">Questions on this topic, marked as you go. Free with an account.</p>
                  <button type="button" className="nm-end__btn btn-press">Test yourself</button>
                </>
              ) : (
                <button type="button" className="nm-end__btn btn-press">Test yourself</button>
              )}
              {!GUEST && (
                <button type="button" className={`nm-done__btn${done.has(topicName) ? " is-on" : ""}`} aria-pressed={done.has(topicName)} onClick={() => onToggleDone(topicName)}>
                  {done.has(topicName) && <Tick on />}
                  {done.has(topicName) ? "Completed" : "Mark as completed"}
                </button>
              )}
            </section>
            {!GUEST && (prev || next) && (
              <nav className="nm-pager" aria-label="Nearby topics">
                {prev ? <button type="button" className="nm-prev" onClick={() => onOpen(prev)}>{prev}</button> : <span />}
                {next ? <button type="button" className="nm-next" onClick={() => onOpen(next)}>{next}</button> : <span />}
              </nav>
            )}
            {note && <p className="nm-sources">Reviewed by Dr Amara Okafor, 2 December 2026. Based on {note.sources}. <a href="#" className="nm-report" onClick={e => e.preventDefault()}>Spot a mistake?</a></p>}
          </article>
      {spot && <NoteChat key={spot.passage} passage={spot.passage} partial={spot.partial} topic={topicName} onClose={ai.close} onShow={showLine} />}
        </div>
      </div>
    </div>
  );
}


function WrongAnswer({ onRead }) {
  const opts = [["A", "26 micromol/L or more within 7 days", ""], ["B", "25% within 7 days", " is-wrong"], ["C", "50% or more within 7 days", " is-right"], ["D", "Doubling within 48 hours", ""]];
  return (
    <>
      <div className="page-band" style={{ ...band, paddingTop: "clamp(18px, 3vh, 30px)", paddingBottom: "clamp(16px, 2.4vh, 24px)" }}>
        <div className="nm-head">
          <p className="nm-shared" style={{ margin: 0 }}>Question 2 of 18</p>
          <h1 className="nm-title nm-title--topic" style={{ marginTop: 6 }}>Acute kidney injury</h1>
        </div>
      </div>
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div style={{ ...band, paddingTop: 28, paddingBottom: 64 }}>
          <div className="nm-qa">
            <p className="nm-qa__stem">A 74-year-old woman is admitted with pneumonia. Her creatinine was 80 micromol/L on admission and is 124 micromol/L five days later. Which change meets the definition of acute kidney injury?</p>
            <ul className="nm-qa__opts">
              {opts.map(([k, t, c]) => <li key={k} className={`nm-qa__opt${c}`}><b>{k}</b>{t}</li>)}
            </ul>
            <div className="nm-qa__why">
              <p><b>Not quite.</b> A rise of 50% or more within 7 days counts as AKI, so 80 to 124 is enough. A rise of 26 micromol/L or more counts too, but only within 48 hours.</p>
              <button type="button" className="nm-qa__read" onClick={onRead}>Read the note<span>Acute kidney injury, Diagnosis</span></button>
            </div>
            <button type="button" className="nm-end__btn btn-press nm-qa__next">Next question</button>
          </div>
        </div>
      </div>
    </>
  );
}

const READING = [
  ["Acute kidney injury", "Renal", 3, "50% within 7 days; dipstick blood in a catheterised patient; the most common cause"],
  ["Acid–base balance", "Renal", 3, "Anion gap in vomiting; compensation in COPD"],
  ["Heart failure", "Cardiology", 2, "First-line drugs; which beta blockers"],
  ["Glomerulonephritis", "Renal", 2, "Low complement; red cell casts"],
  ["Dosing in renal impairment", "Renal", 1, "Drugs cleared by the kidney"],
];

function Results({ onOpen }) {
  return (
    <>
      <div className="page-band" style={{ ...band, paddingTop: "clamp(18px, 3vh, 30px)", paddingBottom: "clamp(16px, 2.4vh, 24px)" }}>
        <div className="nm-head">
          <p className="nm-shared" style={{ margin: 0 }}>Year 2, Mock A</p>
          <h1 className="nm-title" style={{ marginTop: 6 }}>34 of 60</h1>
        </div>
      </div>
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div style={{ ...band, paddingTop: 28, paddingBottom: 64 }}>
          <div className="nm-read">
            <h2>Read these next</h2>
            <p className="nm-read__sub">The topics you lost the most marks on, weakest first. Each note opens with the lines you missed marked.</p>
            <ol>
              {READING.map(([t, b, n, lines]) => (
                <li key={t}>
                  <button type="button" onClick={() => onOpen(t)}>
                    <span className="nm-read__t"><b>{t}</b><span>{b}</span></span>
                    <span className="nm-read__lines">{lines}</span>
                    <span className="nm-read__n">{n} missed</span>
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" className="nm-end__btn btn-press">Read the first one</button>
          </div>
        </div>
      </div>
    </>
  );
}

export default function NotesMock({ studyYear }) {
  const view = qs.get("view");
  const [topic, setTopic] = useState(() => qs.get("topic"));
  const [done, setDone] = useState(() => new Set(["Chronic kidney disease", "Haemolytic uraemic syndrome", "The nephron and filtration", "Loop and thiazide diuretics"]));
  const toggleDone = t => setDone(d => { const n = new Set(d); if (n.has(t)) n.delete(t); else n.add(t); return n; });
  const [screen, setScreen] = useState(() => view === "wrong" || view === "results" ? view : null);
  const [land, setLand] = useState(null);
  const open = (t, line) => { setLand(line || null); setTopic(t); setScreen(null); };
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
      <style>{CSS}</style>
      <div key={topic ? "t" + topic : screen || "lib"} className="nm-enter" style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      {topic ? <Topic onBack={() => setTopic(null)} onOpen={open} done={done} onToggleDone={toggleDone} name={topic} land={land} />
        : screen === "wrong" ? <WrongAnswer onRead={() => { history.replaceState(null, "", "?topic=aki&from=q2"); setTopic("aki"); setScreen(null); }} />
        : screen === "results" ? <Results onOpen={open} />
        : <Library onOpen={open} done={done} studyYear={studyYear} />}
      </div>
    </div>
  );
}

const CSS = `
.nm-enter { animation: nm-in .32s cubic-bezier(.2,.7,.2,1) both; }
@keyframes nm-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.nm-title { margin: 0; font-size: clamp(30px, 3.6vw, 42px); font-weight: 600; letter-spacing: -1.1px; line-height: 1.14; color: var(--c-on-field); }
.nm-title--topic { font-size: clamp(30px, 3.6vw, 42px); }
.nm-go { width: 14px; height: 14px; flex: none; margin-left: auto; fill: none; stroke: var(--c-muted); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; opacity: .45; transform: none; transition: opacity .18s ease, transform .18s ease, stroke .18s ease; }
.nm-fold { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .32s cubic-bezier(.2,.7,.2,1); }
.nm-fold > * { overflow: hidden; min-height: 0; }
.nm-block.is-open > .nm-fold, .nm-fold.is-open { grid-template-rows: 1fr; }
.nm-block.is-open .nm-topics li { animation: nm-row .34s cubic-bezier(.2,.7,.2,1) both; animation-delay: calc(var(--i) * 22ms + 60ms); }
@keyframes nm-row { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

.nm-search { display: flex; align-items: center; gap: 10px; max-width: 500px; margin-top: 22px; padding: 0 18px; height: 52px; border-radius: 16px; background: #fff; box-shadow: 0 8px 24px rgba(10, 30, 100, .12); transition: box-shadow .2s ease; }
.nm-search:focus-within { box-shadow: 0 0 0 4px rgba(255,255,255,.35), 0 8px 24px rgba(10, 30, 100, .12); }
.nm-search svg { width: 18px; height: 18px; flex: none; fill: none; stroke: var(--c-muted); stroke-width: 2; stroke-linecap: round; }
.nm-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: none; font: inherit; font-size: 16px; color: #0f1b3d; }
.nm-h2 { margin: 0 0 8px; font-size: 15px; font-weight: 600; color: var(--c-sub); }

.nm-year { border-top: 1px solid var(--c-border); }
.nm-year.is-open > .nm-fold { grid-template-rows: 1fr; }
.nm-year__btn { display: flex; align-items: center; gap: 14px; width: calc(100% + 24px); margin: 0 -12px; padding: 22px 12px; border: 0; border-radius: 12px; background: none; font: inherit; text-align: left; cursor: pointer; color: var(--c-text); transition: background .16s ease; }
@media (hover: hover) { .nm-year__btn:hover { background: var(--c-surface2); } }
.nm-year__name { font-size: 24px; font-weight: 600; letter-spacing: -.02em; }
.nm-year__topics { padding: 0 0 0 18px; }
.nm-year__topics > .nm-block:last-child { margin-bottom: 10px; }
.nm-year .nm-block { border-top-color: color-mix(in srgb, var(--c-border) 80%, transparent); }
.nm-year .nm-block__btn { padding: 16px 12px; }
.nm-year .nm-block__name { font-size: 18px; }
.nm-year__btn:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.nm-block { border-top: 1px solid var(--c-border); }
.nm-block__btn { display: flex; align-items: center; gap: 14px; width: calc(100% + 24px); margin: 0 -12px; padding: 20px 12px; border: 0; border-radius: 12px; background: none; font: inherit; text-align: left; cursor: pointer; color: var(--c-text); transition: background .16s ease; }
@media (hover: hover) { .nm-block__btn:hover { background: var(--c-surface2); } }
.nm-chev { width: 16px; height: 16px; flex: none; fill: none; stroke: var(--c-muted); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; transition: transform .26s cubic-bezier(.2,.7,.2,1); }
.nm-chev.is-open { transform: rotate(90deg); }
.nm-block__name { font-size: 21px; font-weight: 600; letter-spacing: -.01em; }
.nm-block__mine { font-size: 14px; color: var(--c-muted); }

.nm-groups { padding: 0 0 0 30px; display: flex; flex-direction: column; gap: 26px; }
.nm-groups > .nm-group:first-child { margin-top: 4px; }
.nm-groups > .nm-group:last-child { margin-bottom: 30px; }
.nm-group__name { margin: 0 0 6px 12px; font-size: 14px; font-weight: 600; color: var(--c-muted); }
.nm-topics { list-style: none; margin: 0; padding: 0; columns: 2; column-gap: 28px; }
@media (max-width: 760px) { .nm-topics { columns: 1; } .nm-groups { padding-left: 0; } .nm-group__name { margin-left: 12px; } .nm-year__topics { padding-left: 0; } }
.nm-topics li { break-inside: avoid; }
.nm-topic { display: flex; align-items: center; gap: 12px; width: 100%; padding: 11px 12px; border: 0; border-radius: 12px; background: none; font: inherit; font-size: 16.5px; text-align: left; cursor: pointer; color: var(--c-text); transition: background .16s ease, transform .12s ease; }
.nm-topic:active { transform: scale(.985); }
@media (hover: hover) {
  .nm-topic:hover { background: color-mix(in srgb, var(--c-accent) 8%, var(--c-card-solid)); }
  .nm-topic:hover span { color: var(--c-accent); }
  .nm-topic:hover .nm-go { opacity: 1; transform: none; stroke: var(--c-accent); }
}
.nm-topic span { transition: color .16s ease; }
.nm-topic:focus-visible, .nm-block__btn:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.nm-tick { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; flex: none; border-radius: 50%; transition: background .2s ease; }
.nm-done__btn .nm-tick { box-shadow: inset 0 0 0 1.5px var(--c-surface3); }
.nm-tick svg { width: 12px; height: 12px; fill: none; stroke: #fff; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; opacity: 0; transform: scale(.6); transition: opacity .18s ease, transform .22s cubic-bezier(.2,.8,.3,1.3); }
.nm-tick.is-on { background: var(--c-success); box-shadow: none; }
.nm-tick.is-on svg { opacity: 1; transform: none; }
.nm-done__btn { display: inline-flex; align-items: center; gap: 8px; padding: 12px 4px; border: 0; border-radius: 10px; background: none; font: inherit; font-size: 15.5px; font-weight: 600; color: var(--c-sub); cursor: pointer; transition: color .16s ease, transform .12s ease; }
.nm-done__btn:active { transform: scale(.98); }
.nm-done__btn.is-on { color: var(--c-success); }
@media (hover: hover) { .nm-done__btn:hover { color: var(--c-text); } .nm-done__btn.is-on:hover { color: var(--c-success); } }

.app-main:has(.nm-toc) { overflow: visible; }
.app-content:has(.nm-toc) { overflow: clip; }
.nm-frame { display: grid; grid-template-columns: 240px minmax(0, 760px); gap: 72px; justify-content: start; align-items: start; }
.nm-frame > .nm-note { grid-column: 2; }
@media (max-width: 1240px) { .nm-frame { grid-template-columns: minmax(0, 760px); } .nm-frame > .nm-note { grid-column: 1; } .nm-toc { display: none !important; } }
.nm-page { display: flex; flex-direction: column; flex: 1; }
.nm-bar { position: fixed; z-index: 80; top: 0; left: var(--nm-note-l, 276px); width: var(--nm-note-w, 760px); padding: 10px 0 14px; display: flex; justify-content: stretch; pointer-events: none; background: none; }
.nm-bar__pill { pointer-events: none; display: flex; align-items: center; gap: 14px; width: 100%; padding: 5px 5px 5px 16px; background: var(--c-card-solid); border: 1px solid rgba(15, 27, 61, 0.08); border-radius: 999px; box-shadow: 0 1px 2px rgba(15, 27, 61, 0.05), 0 8px 22px rgba(15, 30, 90, 0.12); opacity: 0; transform: translateY(-22px) scale(.97); transition: opacity .22s ease, transform .28s cubic-bezier(.22, 1, .36, 1); }
.nm-bar.is-on .nm-bar__pill { pointer-events: auto; opacity: 1; transform: none; transition: opacity .28s ease, transform .55s cubic-bezier(.34, 1.32, .5, 1); }
.nm-bar__title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 16px; font-weight: 600; letter-spacing: -.02em; color: var(--c-text); }
.nm-bar__cta { flex: none; padding: 8px 16px; border: 0; border-radius: 999px; background: var(--c-accent); color: #fff; font: inherit; font-size: 14.5px; font-weight: 600; cursor: pointer; transition: filter .16s ease, transform .16s ease; }
@media (hover: hover) { .nm-bar__cta:hover { filter: brightness(1.06); transform: translateY(-1px); } }
.nm-bar__cta:active { transform: scale(.98); }
.nm-page.is-bar .nm-toc { top: 28px; }
.nm-toc { position: sticky; top: 28px; display: flex; flex-direction: column; gap: 4px; padding-top: 4px; margin-left: 0; transition: top .28s ease; }
.nm-toc__h { margin-bottom: 16px; font-size: 16.5px; font-weight: 600; letter-spacing: -.02em; color: var(--c-text); }
.nm-toc a { padding: 7px 0 7px 14px; border-left: 2px solid var(--c-border); font-size: 15.5px; line-height: 1.45; color: var(--c-sub); text-decoration: none; transition: color .18s ease, border-color .18s ease; }
.nm-toc a.is-on { border-left-color: var(--c-accent); color: var(--c-text); font-weight: 600; }
@media (hover: hover) { .nm-toc a:hover { color: var(--c-text); border-left-color: color-mix(in srgb, var(--c-accent) 45%, var(--c-border)); } }
.nm-chips { display: none; }
@media (max-width: 1240px) {
  .nm-chips { position: sticky; top: 0; z-index: 2; display: flex; gap: 8px; padding: 10px clamp(20px, 3vw, 40px); overflow-x: auto; scrollbar-width: none; background: var(--c-card-solid); border-bottom: 1px solid var(--c-border); transition: top .28s ease; }
  .nm-page.is-bar .nm-chips { top: 84px; }
  .nm-chips a { flex: none; padding: 8px 14px; border-radius: 999px; background: var(--c-surface2); font-size: 14.5px; color: var(--c-text); text-decoration: none; transition: background .18s ease, color .18s ease; }
  .nm-chips a.is-on { background: var(--c-text); color: var(--c-card-solid); }
}
@media (max-width: 1000px) { .nm-chips { padding-left: 72px; } }
.nm-crumbs { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; font-size: 15px; color: rgba(255,255,255,.65); }
.nm-crumbs button { padding: 0; border: 0; background: none; font: inherit; color: rgba(255,255,255,.9); cursor: pointer; transition: color .15s ease; }
@media (hover: hover) { .nm-crumbs button:hover { color: #fff; } }
.nm-actions { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-top: 22px; }
.nm-test { padding: 13px 24px; border: 0; border-radius: 14px; background: #fff; color: #3562f5; font: inherit; font-size: 16px; font-weight: 600; cursor: pointer; transition: transform .16s ease, box-shadow .16s ease; }
@media (hover: hover) { .nm-test:hover { transform: translateY(-1px); box-shadow: 0 8px 20px rgba(10, 30, 100, .18); } }
.nm-test:active { transform: scale(.98); }
.nm-score { font-size: 15px; color: rgba(255,255,255,.85); }

.nm-note { width: 100%; max-width: 760px; margin: 0; color: var(--c-text); font-size: 18px; line-height: 1.8; }
.nm-note h2 { margin: 68px 0 16px; font-size: 24px; font-weight: 650; letter-spacing: -.01em; line-height: 1.3; scroll-margin-top: 104px; }
.nm-note section { scroll-margin-top: 104px; }
.nm-note h3 { margin: 32px 0 10px; font-size: 19px; font-weight: 600; letter-spacing: -.01em; line-height: 1.35; }
.nm-note section > h2 + h3, .nm-note h2 + h3 { margin-top: 8px; }
.nm-note p { margin: 0 0 16px; }
.nm-note ul { margin: 0 0 8px; padding-left: 22px; }
.nm-note li { margin: 11px 0; }
.nm-note li::marker { color: var(--c-muted); }
.nm-key { padding: 24px 28px 18px; border-radius: 18px; background: var(--c-surface2); }
.nm-key { scroll-margin-top: 104px; }
.nm-key h2 { margin: 0 0 12px; font-size: 18px; }
.nm-key ul { margin: 0; }
.nm-key li { margin: 10px 0; }
.nm-causes { margin: 4px 0 0; display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 20px 28px; }
.nm-causes dt { font-weight: 600; }
.nm-causes dd { margin: 0; }
@media (max-width: 560px) { .nm-causes { grid-template-columns: 1fr; gap: 2px; } .nm-causes dd { margin-bottom: 10px; } }

.nm-link { color: var(--c-accent); text-decoration: none; background-image: linear-gradient(currentColor, currentColor); background-size: 0 1.5px; background-repeat: no-repeat; background-position: 0 100%; transition: background-size .2s ease; }
button.nm-link { padding: 0; border: 0; background-color: transparent; font: inherit; line-height: inherit; cursor: pointer; }
@media (hover: hover) { .nm-link:hover { background-size: 100% 1.5px; } }
.nm-table { margin: 16px 0 8px; overflow-x: auto; }
.nm-table table { width: 100%; border-collapse: collapse; font-size: 16px; line-height: 1.5; }
.nm-table th { padding: 0 16px 9px 0; text-align: left; font-size: 14px; font-weight: 600; color: var(--c-muted); border-bottom: 1px solid var(--c-border); }
.nm-table td { padding: 14px 16px 14px 0; vertical-align: top; border-bottom: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-table td:first-child { width: 60px; font-weight: 600; }
.nm-table table.is-wide td:first-child { width: auto; }
.nm-results__none { margin: 0 0 18px; font-size: 16px; color: var(--c-sub); }
.nm-report { margin-left: 4px; }
.nm-pager { display: flex; align-items: baseline; justify-content: space-between; gap: 24px; margin-top: 32px; }
.nm-prev, .nm-next { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 0; border: 0; background: none; font: inherit; font-size: 16px; font-weight: 600; text-align: left; color: var(--c-text); cursor: pointer; transition: color .16s ease; }
.nm-prev { align-items: flex-start; }
.nm-next { align-items: flex-end; text-align: right; margin-left: auto; }
.nm-prev::before { content: "Previous"; font-size: 13px; font-weight: 500; color: var(--c-muted); }
.nm-next::before { content: "Next"; font-size: 13px; font-weight: 500; color: var(--c-muted); }
.nm-prev::after, .nm-next::after { content: none; }
@media (hover: hover) { .nm-prev:hover, .nm-next:hover { color: var(--c-accent); } }
.nm-said ul { list-style: none; padding: 0 !important; margin: 0 !important; }
.nm-said li { margin: 0 0 12px !important; font-size: 16.5px; color: var(--c-sub); }
.nm-cmp td:first-child { width: auto; font-weight: 500; color: var(--c-sub); white-space: nowrap; }
@media (max-width: 560px) { .nm-cmp td:first-child { white-space: normal; } .nm-cmp table { font-size: 14.5px; } .nm-cmp td, .nm-cmp th { padding-right: 10px; } }
.nm-miss { position: relative; }
.nm-miss__line { display: inline; padding: 0; border: 0; background: none; font: inherit; line-height: inherit; color: inherit; text-align: left; cursor: pointer; border-radius: 4px; transition: background .16s ease; }
@media (hover: hover) { .nm-miss__line:hover { background: color-mix(in srgb, var(--c-danger) 8%, transparent); } }
.nm-miss.is-underline .nm-miss__line span { text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--c-danger) 75%, transparent); text-decoration-thickness: 2px; text-underline-offset: 5px; }
.nm-miss .nm-fold > div { overflow: hidden; }
.nm-miss__q { margin: 8px 0 12px; padding: 14px 18px; border-radius: 14px; background: var(--c-surface2); font-size: 16px; line-height: 1.5; }
.nm-miss__q p { margin: 0; }
.nm-miss__q p + p { margin-top: 6px; }
.nm-miss__why { color: var(--c-sub); }
.nm-miss__you { color: var(--c-danger); }
.nm-miss__ask { display: block; margin-top: 10px; padding: 0; border: 0; background: none; font: inherit; font-size: 15px; font-weight: 600; color: var(--c-accent); cursor: pointer; }
.nm-miss__whyans { margin-top: 8px !important; color: var(--c-sub); }
.nm-note .is-ai { box-shadow: none; outline: 1.5px solid color-mix(in srgb, var(--c-accent) 72%, transparent); outline-offset: 8px; border-radius: 12px; }
.nm-note li.is-ai { margin-left: -28px; padding-left: 28px; outline-offset: 6px; }
.nm-note p, .nm-note li { cursor: text; }
.nm-chat.ai-dock { position: fixed; z-index: 90; top: 16px; right: 16px; bottom: 16px; width: clamp(320px, 30vw, 400px); height: auto; border: 1px solid var(--c-border); box-shadow: 0 8px 28px rgba(15, 30, 90, .08); }
.nm-askmark { display: block; margin: 0 0 6px; font-size: 13px; font-weight: 600; line-height: 1.3; color: var(--c-accent); }
.nm-note .is-look { outline-color: var(--c-accent); outline-width: 2px; }
.nm-chat__quote { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; margin: 2px 20px 8px; padding: 0 0 0 12px; border: 0; border-left: 2px solid var(--c-accent); background: none; text-align: left; cursor: pointer; font: inherit; }
.nm-chat__quote-label { font-size: 13px; font-weight: 600; color: var(--c-accent); }
.nm-chat__quote-text { font-size: 14.5px; line-height: 1.45; color: var(--c-text); display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.nm-chat__quote-go { font-size: 13.5px; font-weight: 600; color: var(--c-accent); }
@media (max-width: 900px) {
  .nm-chat.ai-dock { inset: 0; width: auto; height: auto; border: 0; border-radius: 0; box-shadow: none; z-index: 95; transform-origin: center bottom; animation: ai-sheet-in .46s cubic-bezier(.16, 1, .3, 1) both; }
  .nm-chat.ai-dock.is-closing { animation: ai-sheet-out .28s cubic-bezier(.4, 0, 1, 1) both; }
  .nm-chat.ai-dock .ai-dock__head { padding: calc(12px + var(--safe-t, 0px)) 16px 10px; }
  .nm-chat__quote { margin-left: 16px; margin-right: 16px; }
  .nm-chat__quote-go { display: none; }
}
.nm-answer { margin: 0 0 22px; }
.nm-answer p { margin: 0; max-width: 760px; font-size: 17px; line-height: 1.65; color: var(--c-text); }

.nm-end { display: flex; align-items: center; flex-wrap: wrap; gap: 14px 22px; margin-top: 64px; padding-top: 36px; border-top: 1px solid var(--c-border); }
.nm-end__lead { flex-basis: 100%; margin: 0 !important; font-size: 18px; font-weight: 500; }
.nm-end__btn { padding: 13px 24px; border: 0; border-radius: 14px; background: var(--c-accent); color: #fff; font: inherit; font-size: 16px; font-weight: 600; cursor: pointer; transition: transform .16s ease, filter .16s ease; }
@media (hover: hover) { .nm-end__btn:hover { filter: brightness(1.06); transform: translateY(-1px); } }
.nm-end__btn:active { transform: scale(.98); }
.nm-sources { margin-top: 26px !important; font-size: 14.5px; color: var(--c-muted); }
.nm-sources a { color: var(--c-sub); }
.nm-shared { margin: 8px 0 0; font-size: 15px; color: rgba(255,255,255,.78); }
.nm-from { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-top: 4px; padding: 13px 18px; border-radius: 14px; background: var(--c-surface2); font-size: 15.5px; color: var(--c-text); }
.nm-from button { padding: 0; border: 0; background: none; font: inherit; font-size: 15px; font-weight: 500; color: var(--c-accent); cursor: pointer; }
.nm-results ul, .nm-read ol { list-style: none; margin: 0 0 26px; padding: 0; }
.nm-results li { border-bottom: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-results button { position: relative; display: flex; flex-direction: column; gap: 2px; width: calc(100% + 24px); margin: 0 -12px; padding: 13px 40px 13px 12px; border: 0; border-radius: 12px; background: none; font: inherit; text-align: left; cursor: pointer; color: var(--c-text); transition: background .16s ease; }
.nm-results .nm-go { position: absolute; right: 14px; top: 50%; margin-top: -7px; }
.nm-results__line { font-size: 17.5px; }
.nm-results__where { font-size: 14px; color: var(--c-muted); }
.nm-results__h2 { margin-top: 8px; }
@media (hover: hover) { .nm-results button:hover { background: color-mix(in srgb, var(--c-accent) 8%, var(--c-card-solid)); } .nm-results button:hover .nm-go { opacity: 1; transform: none; } }
.nm-hit { font-weight: 600; color: var(--c-accent); }
.nm-qa, .nm-read { max-width: 720px; color: var(--c-text); }
.nm-qa__stem { margin: 0 0 18px; font-size: 18px; line-height: 1.55; }
.nm-qa__opts { list-style: none; margin: 0 0 20px; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.nm-qa__opt { display: flex; gap: 14px; padding: 14px 16px; border: 1.5px solid var(--c-border); border-radius: 12px; font-size: 16.5px; animation: nm-row .3s ease both; }
.nm-qa__opt b { width: 16px; color: var(--c-muted); font-weight: 600; }
.nm-qa__opt.is-wrong { border-color: var(--c-danger); background: color-mix(in srgb, var(--c-danger) 7%, transparent); }
.nm-qa__opt.is-right { border-color: var(--c-success); background: color-mix(in srgb, var(--c-success) 8%, transparent); }
.nm-qa__why { margin-bottom: 22px; font-size: 16.5px; line-height: 1.6; animation: nm-in .3s ease both; }
.nm-qa__why p { margin: 0 0 14px; }
.nm-qa__read { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; width: 100%; padding: 14px 16px; border: 1.5px solid var(--c-border); border-radius: 12px; background: none; font: inherit; font-size: 16px; font-weight: 600; text-align: left; color: var(--c-accent); cursor: pointer; transition: border-color .16s ease, background .16s ease; }
.nm-qa__read span { font-size: 14px; font-weight: 400; color: var(--c-muted); }
@media (hover: hover) { .nm-qa__read:hover { border-color: var(--c-accent); background: var(--c-surface2); } }
.nm-qa__next { display: block; }
.nm-read h2 { margin: 0 0 6px; font-size: 24px; font-weight: 650; }
.nm-read__sub { margin: 0 0 18px; font-size: 16px; line-height: 1.55; color: var(--c-sub); }
.nm-read li { border-bottom: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-read li:first-child { border-top: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-read button:not(.nm-end__btn) { display: grid; grid-template-columns: 210px minmax(0, 1fr) auto; gap: 18px; align-items: baseline; width: calc(100% + 24px); margin: 0 -12px; padding: 15px 12px; border: 0; border-radius: 12px; background: none; font: inherit; text-align: left; cursor: pointer; color: var(--c-text); transition: background .16s ease; }
@media (hover: hover) { .nm-read button:not(.nm-end__btn):hover { background: var(--c-surface2); } }
.nm-read__t { display: flex; flex-direction: column; }
.nm-read__t b { font-size: 16.5px; font-weight: 600; }
.nm-read__t span { font-size: 14px; color: var(--c-muted); }
.nm-read__lines { font-size: 15px; color: var(--c-sub); }
.nm-read__n { font-size: 14.5px; font-weight: 500; color: var(--c-danger); white-space: nowrap; }
.nm-read .nm-end__btn { margin-top: 4px; }
@media (max-width: 700px) { .nm-read button:not(.nm-end__btn) { grid-template-columns: 1fr auto; } .nm-read__lines { grid-column: 1 / -1; } }
@media (max-width: 900px) {
  .nm-bar { left: 12px; right: 12px; width: auto; top: calc(var(--safe-t, 0px) + 62px); padding-top: 4px; }
  .nm-bar__pill { gap: 10px; padding: 6px 6px 6px 16px; }
  .nm-bar__title { font-size: 15px; }
  .nm-bar__cta { padding: 9px 14px; font-size: 14px; }
  .nm-page.is-bar .nm-chips { top: 124px; }
}
@media (max-width: 1240px) { .nm-note h2, .nm-note section, .nm-key { scroll-margin-top: 150px; } }
@media (max-width: 900px) { .nm-note h2, .nm-note section, .nm-key { scroll-margin-top: 196px; } }
@media (prefers-reduced-motion: reduce) { .nm-enter, .nm-topics li, .nm-qa__opt, .nm-qa__why { animation: none; } .nm-fold, .nm-go, .nm-chev, .nm-topic, .nm-link, .nm-bar__pill, .nm-toc, .nm-chips { transition: none; } }
`;
