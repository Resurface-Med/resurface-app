import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { h1 } from "../ui/theme";
import Wave from "../ui/Wave";
import { TopicNote } from "../ui/QuestionCard";
import Popover, { MenuItems } from "../ui/Popover";
import { confirm } from "../ui/Confirm";
import NavChevron from "../ui/NavChevron";
import QuestionImage from "../ui/QuestionImage";
import { QUESTIONS } from "../data";
import { useNotes, notedQuestions, noteTree } from "../lib/notes";

/**
 * My notes (2026-10-30): every note you've written on a question, in one
 * place.
 *
 * Organised by what already exists rather than by anything you have to
 * sort: lecture, then the topic inside it, and only the lectures and topics
 * you've written in — nothing else appears. Your words lead; the question
 * sits under them, small. Tapping one opens the question in full, answered,
 * with your note at the foot to keep editing, and arrows through the rest.
 */

const band = { maxWidth: 1180, margin: "0 auto", padding: "0 clamp(20px, 3vw, 40px)", width: "100%" };


/* Deleting asks first: a note is the student's own writing, gone for good. */
async function askDelete() {
  return confirm({ title: "Delete this note?", body: "It's removed from this question and from My notes.", action: "Delete", danger: true });
}

/* Your note at the top of the window: read, with Edit and Delete beside
   its label, or being edited, with Save and Cancel (2026-11-01: there was
   no visible way to change or remove a note). */
function NoteLead({ body, startEditing = false, onSave, onDelete }) {
  const [editing, setEditing] = useState(startEditing);
  const [text, setText] = useState(body);
  const ref = useRef(null);
  useEffect(() => {
    if (!editing) return;
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [editing]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [text, editing]);
  const save = () => { if (text.trim()) { onSave(text.trim()); setEditing(false); } };
  return (
    <div className="notes-lead">
      <div className="notes-lead__head">
        <span className="notes-lead__label">Your note</span>
        {!editing && (
          <span className="notes-lead__acts">
            <button type="button" className="notes-lead__act" onClick={() => { setText(body); setEditing(true); }}>Edit</button>
            <button type="button" className="notes-lead__act is-danger" onClick={onDelete}>Delete</button>
          </span>
        )}
      </div>
      {editing ? (
        <>
          <textarea ref={ref} className="notes-lead__field" value={text} maxLength={4000} aria-label="Your note"
            onChange={e => setText(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); }
              if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setEditing(false); setText(body); }
            }} />
          <div className="notes-lead__row">
            <button type="button" className="note-dock__save btn-press" disabled={!text.trim()} onClick={save}>Save</button>
            <button type="button" className="np__skip" onClick={() => { setEditing(false); setText(body); }}>Cancel</button>
          </div>
        </>
      ) : (
        <p className="notes-lead__text">{body}</p>
      )}
    </div>
  );
}

function Viewer({ list, at, startEditing = false, onMove, onClose, onGone }) {
  const item = list[at];
  const ctx = useNotes();
  useEffect(() => {
    const onKey = e => {
      if (e.target.closest?.("textarea, input")) return;
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && at < list.length - 1) onMove(at + 1);
      else if (e.key === "ArrowLeft" && at > 0) onMove(at - 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [at, list.length, onMove, onClose]);
  if (!item) return null;
  const where = (item.q.path ?? []).map(p => p.name).join(" › ");
  return createPortal(
    <div className="np-scrim pss-scrim" role="presentation" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="pss notes-view" role="dialog" aria-modal="true" aria-label="Note">
        <button type="button" className="pss-x" onClick={onClose} aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
        </button>
        <div className="notes-view__bar">
          <span className="notes-view__where">{where}</span>
          {list.length > 1 && (
            <span className="notes-view__step">
              <button type="button" className="quiz-shell__arrow notes-view__arrow btn-press" disabled={at === 0} onClick={() => onMove(at - 1)} aria-label="Previous note"><NavChevron back size={15} /></button>
              <span>{at + 1} of {list.length}</span>
              <button type="button" className="quiz-shell__arrow notes-view__arrow btn-press" disabled={at === list.length - 1} onClick={() => onMove(at + 1)} aria-label="Next note"><NavChevron size={15} /></button>
            </span>
          )}
        </div>
        {/* Your note first and large — it's what you came to read; the
            question under it, smaller, for context (Rafil, 2026-10-30). */}
        <div className="notes-view__body" key={item.q.id}>
          <NoteLead body={ctx?.notes?.[item.q.id]?.body ?? item.note.body} startEditing={startEditing}
            onSave={body => ctx?.setNote(item.q.id, body)}
            onDelete={async () => { if (await askDelete()) { ctx?.setNote(item.q.id, ""); onGone(item.q.id); } }} />
          <section className="notes-view__q" aria-label="The question">
            <p className="notes-view__label">The question</p>
            <p className="notes-view__stem">{item.q.q}</p>
            {item.q.img && <div className="notes-view__img"><QuestionImage path={item.q.img} /></div>}
            <p className="notes-view__ans">
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              {item.q.opts?.[item.q.ans]}
            </p>
            {item.q.exp && <p className="notes-view__exp">{item.q.exp}</p>}
            {item.q.topic?.title && item.q.topic?.body && (
              <TopicNote topic={item.q.topic} hl={item.q.hl} qid={item.q.id} deckId={item.q.deckId} />
            )}
          </section>
        </div>
      </div>
    </div>,
    document.body,
  );
}

const STEP = 26, PAD = 14;

function Chevron({ open }) {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"
      style={{ display: "block", transform: open ? "rotate(90deg)" : "rotate(0deg)", transition: "transform 0.15s ease" }}>
      <path d="M6.5 3.5L12 9l-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* One folder row, drawn with Study's deck-tree classes so the two read as
   the same thing; under it its sub-folders, or, for a lecture, its notes. */
/* A note's own menu in the list, the same ⋯ as a deck's. */
function NoteMenu({ onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  return (
    <span className="deck-menu notes__menu">
      <button ref={ref} type="button" className="deck-menu-btn" aria-label="Note options" aria-haspopup="menu" aria-expanded={open}
        onClick={() => setOpen(o => !o)}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="3.25" cy="8" r="1.2" fill="currentColor" />
          <circle cx="8" cy="8" r="1.2" fill="currentColor" />
          <circle cx="12.75" cy="8" r="1.2" fill="currentColor" />
        </svg>
      </button>
      <Popover anchorRef={ref} open={open} onClose={() => setOpen(false)}>
        <MenuItems items={[{ label: "Edit", onSelect: onEdit }, { label: "Delete", danger: true, onSelect: onDelete }]}
          onPick={it => { setOpen(false); it.onSelect(); }} />
      </Popover>
    </span>
  );
}

function Folder({ n, depth, isLast, isOpen, onToggle, onOpen, onDelete }) {
  const open = isOpen(n.key);
  const rowCls = `topic-row ${depth <= 1 ? "topic-row-roomy" : "is-child"}${depth === 0 ? " is-block" : ""}`;
  return (
    <div className={`tree-node${depth === 0 ? " topic-block" : ""}${depth > 0 ? " is-nested" : ""}${isLast ? " is-last" : ""}`}>
      <div className={rowCls} style={{ paddingLeft: PAD + depth * STEP, "--depth": depth }}>
        <span className="topic-twist">
          <button type="button" onClick={() => onToggle(n.key)} aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} ${n.name}`} className={`topic-expand${open ? " is-open" : ""}`}>
            <Chevron open={open} />
          </button>
        </span>
        <button type="button" className="topic-hit notes-tree__hit" onClick={() => onToggle(n.key)} aria-expanded={open}>
          <span className={`topic-name${depth === 0 ? " is-block" : depth >= 2 ? " is-child" : ""}`}>{n.name}</span>
          <span className="notes-tree__count">{n.count} {n.count === 1 ? "note" : "notes"}</span>
        </button>
      </div>
      {open && (
        <div className="tree-kids">
          {n.kids.map((k, i) => (
            <Folder key={k.key} n={k} depth={depth + 1} isLast={i === n.kids.length - 1 && n.topics.length === 0}
              isOpen={isOpen} onToggle={onToggle} onOpen={onOpen} onDelete={onDelete} />
          ))}
          {n.topics.length > 0 && (
            <div className="notes-tree__notes" style={{ paddingLeft: PAD + (depth + 1) * STEP + 30 }}>
              {n.topics.map(t => (
                <div key={t.title ?? "_"} className="notes__topic">
                  {/* No topic heading when it only repeats the lecture's name. */}
                  {t.title && t.title.toLowerCase() !== String(n.name).toLowerCase() && <h3 className="notes__topic-h">{t.title}</h3>}
                  <ul className="notes__list">
                    {t.items.map(({ q, note }) => (
                      <li key={q.id} className="notes__row">
                        <button type="button" className="notes__item" onClick={() => onOpen(q.id)}>
                          {/* Just your words (Rafil, 2026-10-30): the question and when
                              you wrote it are there when you open it. */}
                          <span className="notes__note">{note.body}</span>
                          <span className="notes__go" aria-hidden="true"><NavChevron size={14} /></span>
                        </button>
                        <NoteMenu onEdit={() => onOpen(q.id, true)} onDelete={() => onDelete(q.id)} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function NotesView({ onStudy, switcher = null }) {
  const ctx = useNotes();
  const [query, setQuery] = useState("");
  /* The list as it was when a note was opened: editing one makes it the
     newest, and the arrows shouldn't reshuffle under you. */
  const [view, setView] = useState(null);           // { list, at }
  const all = useMemo(() => notedQuestions(ctx?.notes, QUESTIONS), [ctx?.notes]);
  const shown = useMemo(() => {
    const t = query.trim().toLowerCase();
    if (!t) return all;
    return all.filter(({ q, note }) => note.body.toLowerCase().includes(t) || String(q.q).toLowerCase().includes(t)
      || (q.topic?.title ?? "").toLowerCase().includes(t) || (q.path ?? []).some(p => String(p.name).toLowerCase().includes(t)));
  }, [all, query]);
  const tree = useMemo(() => noteTree(shown), [shown]);
  /* The viewer steps through notes in the order they're listed. */
  const order = useMemo(() => {
    const out = [];
    const walk = n => { n.topics.forEach(t => out.push(...t.items)); n.kids.forEach(walk); };
    tree.forEach(walk);
    return out;
  }, [tree]);
  /* Folders, as on Study: shut ones remembered by key. Everything starts
     open — only folders with notes in them exist — and a search opens all. */
  const [shut, setShut] = useState(() => new Set());
  const searching = query.trim().length > 0;
  const toggle = key => setShut(s => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n; });

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
      <div className="page-band-clip"><div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(18px, 2.8vh, 28px)" }}>
        <h1 data-in="left" style={{ ...h1, margin: 0, "--i": 0 }}>{switcher ? "Notes" : "My notes"}</h1>
        {switcher}
      </div>
      </div>
      <div className="page-follow">
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div style={{ ...band, paddingTop: "clamp(16px, 2.6vh, 28px)", paddingBottom: "clamp(36px, 5vh, 56px)" }}>
          {all.length === 0 ? (
            <div className="prog-blank">
              <div className="prog-blank-inner">
                <h2 className="prog-blank-title">No notes yet</h2>
                <p className="prog-blank-body">After you answer a question, tap Add a note under the explanation. Your notes collect here, by lecture.</p>
                {onStudy && <button type="button" className="prog-blank-cta btn-press" onClick={onStudy}>Go to Study</button>}
              </div>
            </div>
          ) : (
            <div className="notes">
              <input className="notes__search" type="search" value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Search your notes" aria-label="Search your notes" />
              {tree.length === 0 && <p className="notes__none">No notes match “{query.trim()}”.</p>}
              <div className="notes-tree">
                {tree.map((n, i) => (
                  <Folder key={n.key} n={n} depth={0} isLast={i === tree.length - 1}
                    isOpen={k => searching || !shut.has(k)} onToggle={toggle}
                    onOpen={(id, edit = false) => setView({ list: order, at: order.findIndex(x => x.q.id === id), edit })}
                    onDelete={async id => { if (await askDelete()) ctx?.setNote(id, ""); }} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      {view && <Viewer list={view.list} at={view.at} startEditing={view.edit}
        onMove={i => setView(v => ({ ...v, at: i, edit: false }))} onClose={() => setView(null)}
        onGone={id => setView(v => {
          /* The deleted note leaves the window's list; the next one takes its place. */
          const list = v.list.filter(x => x.q.id !== id);
          return list.length ? { list, at: Math.min(v.at, list.length - 1), edit: false } : null;
        })} />}
      </div>
    </div>
  );
}
