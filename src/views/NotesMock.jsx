import { useEffect, useRef, useState } from "react";
import { h1 } from "../ui/theme";
import Wave from "../ui/Wave";

/* Throwaway mockup of a Notes library, calm pass (not for committing). Fake content. */

const band = { maxWidth: 1040, margin: "0 auto", padding: "0 clamp(20px, 3vw, 40px)", width: "100%" };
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
const BLOCKS = [
  { name: "Principles", n: 141, tried: 80 },
  { name: "Respiratory", n: 69, tried: 30 },
  { name: "Cardiology", n: 95, tried: 19 },
  { name: "Renal", n: 19, tried: 14, mine: true, groups: RENAL },
  { name: "Gastrointestinal", n: 208, tried: 0 },
  { name: "Neurology", n: 226, tried: 0 },
];
const FOCUS = [
  ["Acid–base balance", "Missed 3 in Mock A"],
  ["Glomerulonephritis", "3 questions due"],
  ["Heart failure", "Missed 2 in Mock A"],
];

const Chev = ({ open }) => <svg className={`nm-chev${open ? " is-open" : ""}`} viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5" /></svg>;
const dot = p => p == null ? "" : p < 0.6 ? " is-low" : " is-ok";

const RESULTS = [
  ["Acute kidney injury", "Diagnosis", "Creatinine up by 50% or more within 7 days"],
  ["Chronic kidney disease", "Diagnosis", "Lasting 3 months or more, unlike the rise over days in acute injury"],
  ["Acute kidney injury", "Staging", "Stage 1: 1.5 to 1.9 times baseline, or up 26 micromol/L"],
];
const words = q => q.toLowerCase().split(/\s+/).filter(w => w.length > 1);
function Hi({ text, q }) {
  const ws = words(q);
  if (!ws.length) return text;
  const re = new RegExp(`(${ws.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "ig");
  return text.split(re).map((part, i) => i % 2 ? <b key={i} className="nm-hit">{part}</b> : part);
}

function Library({ onOpen }) {
  const [q, setQ] = useState(() => qs.get("q") || "");
  const [open, setOpen] = useState(() => new Set(["Renal"]));
  const toggle = n => setOpen(o => { const s = new Set(o); if (s.has(n)) s.delete(n); else s.add(n); return s; });
  return (
    <>
      <div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(18px, 2.8vh, 28px)" }}>
        <h1 style={{ ...h1, margin: 0 }}>Notes</h1>
        <label className="nm-search">
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5" /><path d="M13.2 13.2L17 17" /></svg>
          <input placeholder="Search 909 topics, or a phrase like 50% creatinine" value={q} onChange={e => setQ(e.target.value)} />
        </label>
      </div>
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div style={{ ...band, paddingTop: "clamp(16px, 2.6vh, 28px)", paddingBottom: 56 }}>
          {q.trim() ? (
            <section className="nm-results">
              <h2 className="nm-h2">Lines that mention "{q.trim()}"</h2>
              <ul>
                {RESULTS.filter(([, , line]) => words(q).some(w => line.toLowerCase().includes(w))).map(([t, sec, line], i) => (
                  <li key={i}>
                    <button type="button" onClick={() => onOpen(t)}>
                      <span className="nm-results__line"><Hi text={line} q={q.trim()} /></span>
                      <span className="nm-results__where">{t}, {sec}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <h2 className="nm-h2 nm-results__h2">Topics</h2>
              <ul>
                <li><button type="button" onClick={() => onOpen("Acute kidney injury")}><span className="nm-results__line">Acute kidney injury</span><span className="nm-results__where">Renal, Medicine</span></button></li>
              </ul>
            </section>
          ) : <>
          {!GUEST && (
            <section className="nm-focus">
              <h2 className="nm-h2">Worth another read</h2>
              <ul className="nm-focus__list">
                {FOCUS.map(([t, why]) => (
                  <li key={t}><button type="button" onClick={() => onOpen(t)}><span>{t}</span><span className="nm-focus__why">{why}</span></button></li>
                ))}
              </ul>
            </section>
          )}

          {BLOCKS.map(b => {
            const isOpen = open.has(b.name);
            return (
              <section key={b.name} className="nm-block">
                <button type="button" className="nm-block__btn" aria-expanded={isOpen} onClick={() => toggle(b.name)}>
                  <Chev open={isOpen} />
                  <span className="nm-block__name">{b.name}</span>
                  {b.mine && <span className="nm-block__mine">Your block</span>}
                  <span className="nm-block__n">{!GUEST && b.tried ? `${b.tried} of ${b.n} read` : `${b.n} topics`}</span>
                </button>
                {isOpen && b.groups && (
                  <div className="nm-groups">
                    {b.groups.map(g => (
                      <div key={g.name} className="nm-group">
                        <h3 className="nm-group__name">{g.name}</h3>
                        <ul className="nm-topics">
                          {g.topics.map(([t, p]) => (
                            <li key={t}>
                              <button type="button" className="nm-topic" onClick={() => onOpen(t)}>
                                {!GUEST && <i className={`nm-dot${dot(p)}`} aria-hidden="true" />}
                                <span>{t}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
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

/* A line behind a question you got wrong. Tapping it shows the question. */
function Miss({ id, open, onToggle, children }) {
  if (GUEST) return <li>{children}</li>;
  const m = MISSED[id];
  return (
    <li className={`nm-miss is-${MARK}`}>
      <span role="button" tabIndex={0} className="nm-miss__line" aria-expanded={open} onClick={onToggle} onKeyDown={e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onToggle())}><span>{children}</span></span>
      {open && (
        <div className="nm-miss__q">
          <p>{m.q}</p>
          <p><span className="nm-miss__you">You said {m.you}.</span> {m.right}.</p>
        </div>
      )}
    </li>
  );
}

const SECTIONS = [["key", "Key points"], ["diagnosis", "Diagnosis"], ["staging", "Staging"], ["causes", "Causes"], ["investigations", "Investigations"], ["management", "Management"], ["marks", "Where marks are lost"], ["vs", "AKI or CKD?"]];

function useCurrent() {
  const [cur, setCur] = useState(SECTIONS[0][0]);
  const lock = useRef(0);
  useEffect(() => {
    const on = () => {
      if (Date.now() < lock.current) return;
      let id = SECTIONS[0][0];
      for (const [k] of SECTIONS) { const el = document.getElementById(k); if (el && el.getBoundingClientRect().top < 140) id = k; }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) id = SECTIONS.at(-1)[0];
      setCur(id);
    };
    on(); addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  const pick = k => { lock.current = Date.now() + 1000; setCur(k); };
  return [cur, pick];
}

const Topic_ = ({ children }) => <a href="#" className="nm-link" onClick={e => e.preventDefault()}>{children}</a>;


const WORD = { underline: "underlined", margin: "marked in the margin", tint: "highlighted" };

function Topic({ onBack }) {
  const [shown, setShown] = useState(() => qs.get("open") || qs.get("from"));
  const tog = id => setShown(s => s === id ? null : id);
  const [cur, pick] = useCurrent();
  const go = k => e => { e.preventDefault(); pick(k); document.getElementById(k)?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const from = qs.get("from");
  useEffect(() => {
    if (!from) return;
    const t = setTimeout(() => document.querySelector(".nm-miss")?.scrollIntoView({ block: "center" }), 400);
    return () => clearTimeout(t);
  }, [from]);
  return (
    <>
      <div className="page-band" style={{ ...band, paddingTop: "clamp(18px, 3vh, 30px)", paddingBottom: "clamp(16px, 2.4vh, 24px)" }}>
        <div className="nm-head">
          <nav className="nm-crumbs">
            <button type="button" onClick={onBack}>Notes</button><span>/</span>
            <button type="button" onClick={onBack}>Renal</button>
          </nav>
          <h1 style={{ ...h1, margin: 0 }}>Acute kidney injury</h1>
          <p className="nm-shared">Covered in 3 lectures: Renal 4, Fluids and electrolytes, and the Renal CBL.</p>
          <div className="nm-actions">
            <button type="button" className="nm-test btn-press">Test yourself</button>
            {!GUEST && <span className="nm-score">4 of 6 right. The 2 you missed are {WORD[MARK]}.</span>}
          </div>
        </div>
      </div>
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <nav className="nm-chips" aria-label="On this page">
          {SECTIONS.map(([k, l]) => <a key={k} href={`#${k}`} onClick={go(k)} className={cur === k ? "is-on" : ""}>{l}</a>)}
        </nav>
        {from && (
          <div style={band}>
            <div className="nm-from">
              <span>From the question you just missed: <b>{MISSED[from]?.q}</b></span>
              <button type="button">Back to the question</button>
            </div>
          </div>
        )}
        <div className="nm-frame" style={{ ...band, paddingTop: "clamp(16px, 2.6vh, 28px)", paddingBottom: 64 }}>
          <nav className="nm-toc" aria-label="On this page">
            <span className="nm-toc__h">On this page</span>
            {SECTIONS.map(([k, l]) => <a key={k} href={`#${k}`} onClick={go(k)} className={cur === k ? "is-on" : ""}>{l}</a>)}
          </nav>
          <article className="nm-note">
            <section id="key" className="nm-key">
              <h2>Key points</h2>
              <ul>
                <li>A fall in kidney function over hours to days, seen as rising creatinine or falling urine output.</li>
                <li>Most cases are pre-renal: the kidney is fine but under-perfused.</li>
                <li><Topic_>Hyperkalaemia</Topic_> is what makes it dangerous; check potassium every time.</li>
              </ul>
            </section>

            <h2 id="diagnosis">Diagnosis</h2>
            <p>Any one of these is enough:</p>
            <ul>
              <li id="line-26">Creatinine up by <b>26 micromol/L or more within 48 hours</b></li>
              <Miss id="q2" open={shown === "q2"} onToggle={() => tog("q2")}>Creatinine up by <b>50% or more within 7 days</b></Miss>
              <li>Urine output <b>below 0.5 ml/kg/hour for more than 6 hours</b></li>
            </ul>

            <h2 id="staging">Staging</h2>
            <p>KDIGO stages by whichever is worse, creatinine or urine output.</p>
            <div className="nm-table">
              <table>
                <thead><tr><th>Stage</th><th>Creatinine</th><th>Urine output</th></tr></thead>
                <tbody>
                  <tr><td>1</td><td>1.5 to 1.9 times baseline, or up 26 micromol/L</td><td>Below 0.5 ml/kg/hour for 6 to 12 hours</td></tr>
                  <tr><td>2</td><td>2 to 2.9 times baseline</td><td>Below 0.5 ml/kg/hour for 12 hours or more</td></tr>
                  <tr><td>3</td><td>3 times baseline, over 354 micromol/L, or on dialysis</td><td>Below 0.3 ml/kg/hour for 24 hours, or none for 12</td></tr>
                </tbody>
              </table>
            </div>

            <h2 id="causes">Causes</h2>
            <dl className="nm-causes">
              <dt>Before the kidney</dt><dd>Too little blood reaching it: dehydration, sepsis, bleeding, heart failure. The most common group by far.</dd>
              <dt>In the kidney</dt><dd>Damage to the kidney itself: acute tubular necrosis, <Topic_>glomerulonephritis</Topic_>, interstitial nephritis from drugs, <Topic_>rhabdomyolysis</Topic_>.</dd>
              <dt>After the kidney</dt><dd>Urine can't get out: stones, an enlarged prostate, a blocked catheter, a pelvic tumour.</dd>
            </dl>

            <h2 id="investigations">Investigations</h2>
            <ul>
              <Miss id="q5" open={shown === "q5"} onToggle={() => tog("q5")}>Urine dip before anything else. Blood and protein without infection point towards nephritis.</Miss>
              <li>Ultrasound within 24 hours if obstruction is possible.</li>
              <li>Potassium on every set of bloods.</li>
            </ul>

            <h2 id="management">Management</h2>
            <ul>
              <li>Fluids if the patient is dry; reassess often.</li>
              <li>Stop or hold nephrotoxic drugs: NSAIDs, ACE inhibitors, ARBs, metformin, gentamicin.</li>
              <li>Relieve any obstruction, often with a catheter.</li>
              <li>Refer for <Topic_>dialysis</Topic_> if potassium, acidosis or fluid overload don't respond.</li>
            </ul>

            <h2 id="marks">Where marks are lost</h2>
            <ul>
              <li>Calling the most common cause "renal". It's pre-renal.</li>
              <li>Forgetting that ACE inhibitors are stopped in AKI, even in heart failure.</li>
              <li>Reading blood on a dip as nephritis in a catheterised patient.</li>
            </ul>

            <h2 id="vs">AKI or CKD?</h2>
            <p>The two look alike on bloods. What separates them:</p>
            <div className="nm-table nm-cmp">
              <table>
                <thead><tr><th></th><th>AKI</th><th><Topic_>CKD</Topic_></th></tr></thead>
                <tbody>
                  <tr><td>Onset</td><td>Hours to days</td><td>Months or more</td></tr>
                  <tr><td>Previous creatinine</td><td>Was normal</td><td>Already high</td></tr>
                  <tr><td>Kidney size on ultrasound</td><td>Normal</td><td>Often small</td></tr>
                  <tr><td>Anaemia, low calcium</td><td>Uncommon</td><td>Common</td></tr>
                </tbody>
              </table>
            </div>
            <section className="nm-said">
              <h2>What others got wrong</h2>
              <ul>
                <li>Half of students call the most common cause "renal".</li>
                <li>A third keep ACE inhibitors going in a dehydrated patient.</li>
              </ul>
            </section>

            <section className="nm-end">
              {GUEST ? (
                <>
                  <p className="nm-end__lead">6 questions on this topic, marked as you go. Free with an account.</p>
                  <button type="button" className="nm-end__btn btn-press">Test yourself</button>
                </>
              ) : (
                <button type="button" className="nm-end__btn btn-press">Test yourself</button>
              )}
            </section>
            {!GUEST && (
              <nav className="nm-pager" aria-label="Nearby topics">
                <button type="button" className="nm-prev">Nephrotic syndrome</button>
                <button type="button" className="nm-next">Hyperkalaemia</button>
              </nav>
            )}
            <p className="nm-sources">Reviewed by Dr Amara Okafor, 2 December 2026. Based on <a href="#">NICE NG148</a> and <a href="#">KDIGO 2012</a>. <a href="#" className="nm-report">Spot a mistake?</a></p>
          </article>
        </div>
      </div>
    </>
  );
}


function WrongAnswer({ onRead }) {
  const opts = [["A", "26 micromol/L or more within 7 days", ""], ["B", "25% within 7 days", " is-wrong"], ["C", "50% or more within 7 days", " is-right"], ["D", "Doubling within 48 hours", ""]];
  return (
    <>
      <div className="page-band" style={{ ...band, paddingTop: "clamp(18px, 3vh, 30px)", paddingBottom: "clamp(16px, 2.4vh, 24px)" }}>
        <div className="nm-head">
          <p className="nm-shared" style={{ margin: 0 }}>Renal, lecture 4. Question 2 of 18.</p>
          <h1 style={{ ...h1, margin: "6px 0 0", fontSize: 28 }}>Acute kidney injury</h1>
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
          <h1 style={{ ...h1, margin: "6px 0 0" }}>34 of 60</h1>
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

export default function NotesMock() {
  const view = qs.get("view");
  const [topic, setTopic] = useState(() => qs.get("topic"));
  const [screen, setScreen] = useState(() => view === "wrong" || view === "results" ? view : null);
  const open = t => { setTopic(t); setScreen(null); };
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
      <style>{CSS}</style>
      {topic ? <Topic onBack={() => setTopic(null)} />
        : screen === "wrong" ? <WrongAnswer onRead={() => { history.replaceState(null, "", "?topic=aki&from=q2"); setTopic("aki"); setScreen(null); }} />
        : screen === "results" ? <Results onOpen={open} />
        : <Library onOpen={setTopic} />}
    </div>
  );
}

const CSS = `
.nm-search { display: flex; align-items: center; gap: 10px; max-width: 460px; margin-top: 18px; padding: 0 16px; height: 48px; border-radius: 14px; background: #fff; }
.nm-search svg { width: 18px; height: 18px; flex: none; fill: none; stroke: var(--c-muted); stroke-width: 2; stroke-linecap: round; }
.nm-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: none; font: inherit; font-size: 15px; color: #0f1b3d; }
.nm-h2 { margin: 0 0 6px; font-size: 15px; font-weight: 600; color: var(--c-sub); }

.nm-focus { margin-bottom: 30px; }
.nm-focus__list { list-style: none; margin: 0; padding: 0; }
.nm-focus__list button { display: flex; align-items: baseline; gap: 14px; width: 100%; padding: 9px 0; border: 0; background: none; font: inherit; font-size: 17px; font-weight: 500; text-align: left; cursor: pointer; color: var(--c-text); }
.nm-focus__why { font-size: 14.5px; font-weight: 400; color: var(--c-muted); }
@media (hover: hover) { .nm-focus__list button:hover > span:first-child { color: var(--c-accent); } }

.nm-block { border-top: 1px solid var(--c-border); }
.nm-block__btn { display: flex; align-items: center; gap: 12px; width: 100%; padding: 18px 0; border: 0; background: none; font: inherit; text-align: left; cursor: pointer; color: var(--c-text); }
.nm-chev { width: 14px; height: 14px; flex: none; fill: none; stroke: var(--c-muted); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; transition: transform .18s ease; }
.nm-chev.is-open { transform: rotate(90deg); }
.nm-block__name { font-size: 20px; font-weight: 600; }
.nm-block__mine { font-size: 14px; color: var(--c-muted); }
.nm-block__n { margin-left: auto; font-size: 14px; color: var(--c-muted); font-variant-numeric: tabular-nums; }

.nm-groups { padding: 0 0 28px 26px; display: flex; flex-direction: column; gap: 22px; }
.nm-group__name { margin: 0 0 4px; font-size: 13.5px; font-weight: 500; color: var(--c-muted); }
.nm-topics { list-style: none; margin: 0; padding: 0; columns: 2; column-gap: 56px; }
@media (max-width: 760px) { .nm-topics { columns: 1; } .nm-groups { padding-left: 0; } }
.nm-topics li { break-inside: avoid; }
.nm-topic { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 0; border: 0; background: none; font: inherit; font-size: 16px; text-align: left; cursor: pointer; color: var(--c-text); }
@media (hover: hover) { .nm-topic:hover span { color: var(--c-accent); } }
.nm-dot { width: 8px; height: 8px; flex: none; border-radius: 50%; box-shadow: inset 0 0 0 1.5px var(--c-surface3); }
.nm-dot.is-ok { box-shadow: none; background: var(--c-success); }
.nm-dot.is-low { box-shadow: none; background: var(--c-danger); }

.app-main:has(.nm-toc) { overflow: visible; }
.app-content:has(.nm-toc) { overflow: clip; }
.nm-frame { display: grid; grid-template-columns: 180px minmax(0, 680px); gap: 56px; justify-content: center; align-items: start; }
.nm-frame { justify-content: start; }
.nm-frame > .nm-note { grid-column: 2; }
@media (max-width: 1240px) { .nm-frame { grid-template-columns: minmax(0, 680px); } .nm-frame > .nm-note { grid-column: 1; } .nm-toc { display: none !important; } }
.nm-toc { position: sticky; top: 28px; display: flex; flex-direction: column; padding-top: 4px; }
.nm-toc__h { margin-bottom: 10px; font-size: 13.5px; font-weight: 600; color: var(--c-muted); }
.nm-toc a { padding: 7px 0 7px 14px; border-left: 2px solid var(--c-border); font-size: 15px; color: var(--c-sub); text-decoration: none; transition: color .15s, border-color .15s; }
.nm-toc a.is-on { border-left-color: var(--c-accent); color: var(--c-text); font-weight: 600; }
@media (hover: hover) { .nm-toc a:hover { color: var(--c-text); } }
.nm-chips { display: none; }
@media (max-width: 1000px) {
  .nm-chips { position: sticky; top: 0; z-index: 2; display: flex; gap: 8px; padding: 10px clamp(20px, 3vw, 40px) 10px 72px; overflow-x: auto; scrollbar-width: none; background: var(--c-card-solid); border-bottom: 1px solid var(--c-border); }
  .nm-chips a { flex: none; padding: 7px 12px; border-radius: 999px; background: var(--c-surface2); font-size: 14px; color: var(--c-text); text-decoration: none; }
  .nm-chips a.is-on { background: var(--c-text); color: var(--c-card-solid); }
}
.nm-crumbs { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; font-size: 14.5px; color: rgba(255,255,255,.6); }
.nm-crumbs button { padding: 0; border: 0; background: none; font: inherit; color: rgba(255,255,255,.85); cursor: pointer; }
.nm-actions { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-top: 18px; }
.nm-test { padding: 12px 22px; border: 0; border-radius: 14px; background: #fff; color: #3562f5; font: inherit; font-size: 15.5px; font-weight: 600; cursor: pointer; }
.nm-score { font-size: 15px; color: rgba(255,255,255,.85); }

.nm-note { width: 100%; max-width: 680px; margin: 0; color: var(--c-text); font-size: 16.5px; line-height: 1.7; }
.nm-note h2 { margin: 36px 0 8px; font-size: 20px; font-weight: 600; line-height: 1.3; scroll-margin-top: 72px; }
.nm-note p { margin: 0 0 10px; }
.nm-note ul { margin: 0 0 10px; padding-left: 20px; }
.nm-note li { margin: 4px 0; }
.nm-note li::marker { color: var(--c-muted); }
.nm-key { padding: 14px 22px 6px; border-radius: 16px; background: var(--c-surface2); }
.nm-key { scroll-margin-top: 72px; }
.nm-key h2 { margin: 0 0 4px; font-size: 16px; }
.nm-key ul { margin: 0 0 8px; }
.nm-causes { margin: 0; display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 10px 20px; }
.nm-causes dt { font-weight: 600; }
.nm-causes dd { margin: 0; }
@media (max-width: 560px) { .nm-causes { grid-template-columns: 1fr; gap: 2px; } .nm-causes dd { margin-bottom: 10px; } }

.nm-link { color: var(--c-accent); text-decoration: none; }
@media (hover: hover) { .nm-link:hover { text-decoration: underline; text-underline-offset: 3px; } }
.nm-table { margin: 6px 0 4px; overflow-x: auto; }
.nm-table table { width: 100%; border-collapse: collapse; font-size: 15px; line-height: 1.5; }
.nm-table th { padding: 0 14px 8px 0; text-align: left; font-size: 13.5px; font-weight: 600; color: var(--c-muted); border-bottom: 1px solid var(--c-border); }
.nm-table td { padding: 10px 14px 10px 0; vertical-align: top; border-bottom: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-table td:first-child { width: 56px; font-weight: 600; }
.nm-mine textarea { display: block; width: 100%; box-sizing: border-box; padding: 12px 14px; border: 1.5px solid var(--c-border); border-radius: 12px; background: none; font: inherit; font-size: 15.5px; line-height: 1.55; color: var(--c-text); resize: vertical; }
.nm-mine textarea:focus { outline: none; border-color: var(--c-accent); }
.nm-lect ul { list-style: none; padding: 0 !important; margin: 0 !important; }
.nm-lect li { margin: 0 !important; border-bottom: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-lect li:first-child { border-top: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-lect button { display: flex; align-items: center; gap: 16px; width: 100%; padding: 12px 0; border: 0; background: none; font: inherit; text-align: left; cursor: pointer; color: var(--c-text); }
.nm-lect__t { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.4; }
.nm-lect__t b { font-size: 15.5px; font-weight: 500; }
.nm-lect__t span { font-size: 13.5px; color: var(--c-muted); }
.nm-lect__q { font-size: 14px; color: var(--c-accent); font-weight: 500; }
.nm-report { margin-left: 4px; }
.nm-pager { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 22px; }
.nm-prev { padding: 0; border: 0; background: none; font: inherit; font-size: 15.5px; font-weight: 500; color: var(--c-muted); cursor: pointer; }
.nm-prev::before { content: "\\2190  "; }
.nm-qs ul, .nm-said ul { list-style: none; padding: 0 !important; margin: 0 !important; }
.nm-qs li { display: flex; align-items: baseline; gap: 14px; margin: 0 !important; padding: 9px 0; border-bottom: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); font-size: 15.5px; }
.nm-qs li:first-child { border-top: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-qs__r { flex: none; width: 62px; font-size: 13.5px; font-weight: 500; color: var(--c-muted); }
.nm-qs__r.is-ok { color: var(--c-success); }
.nm-qs__r.is-low { color: var(--c-danger); }
.nm-qs__src { margin-left: 4px; font-size: 13.5px; color: var(--c-muted); }
.nm-qs__all { margin-top: 10px; padding: 0; border: 0; background: none; font: inherit; font-size: 14.5px; font-weight: 500; color: var(--c-accent); cursor: pointer; }
.nm-said li { margin: 0 0 4px !important; font-size: 15.5px; color: var(--c-sub); }
.nm-cmp td:first-child { width: auto; font-weight: 500; color: var(--c-sub); white-space: nowrap; }
@media (max-width: 560px) { .nm-cmp td:first-child { white-space: normal; } .nm-cmp table { font-size: 14px; } .nm-cmp td, .nm-cmp th { padding-right: 10px; } }
.nm-miss { position: relative; }
.nm-miss__line { display: inline; padding: 0; border: 0; background: none; font: inherit; line-height: inherit; color: inherit; text-align: left; cursor: pointer; }
.nm-miss.is-underline .nm-miss__line span { text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--c-danger) 75%, transparent); text-decoration-thickness: 2px; text-underline-offset: 5px; }
.nm-miss.is-tint .nm-miss__line span { padding: 1px 4px; margin: 0 -4px; border-radius: 4px; background: color-mix(in srgb, var(--c-danger) 11%, transparent); -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.nm-miss.is-margin::before { content: ""; position: absolute; left: -38px; top: 5px; bottom: 5px; width: 3px; border-radius: 2px; background: var(--c-danger); }
@media (max-width: 760px) { .nm-miss.is-margin::before { left: -34px; } }
.nm-miss__q { margin: 8px 0 12px; padding: 12px 16px; border-radius: 12px; background: var(--c-surface2); font-size: 15px; line-height: 1.5; }
.nm-miss__q p { margin: 0; }
.nm-miss__q p + p { margin-top: 4px; }
.nm-miss__you { color: var(--c-danger); }

.nm-end { display: flex; align-items: center; flex-wrap: wrap; gap: 14px 22px; margin-top: 44px; padding-top: 28px; border-top: 1px solid var(--c-border); }
.nm-end__lead { flex-basis: 100%; margin: 0 !important; font-size: 17px; font-weight: 500; }
.nm-end__btn { padding: 12px 22px; border: 0; border-radius: 14px; background: var(--c-accent); color: #fff; font: inherit; font-size: 15.5px; font-weight: 600; cursor: pointer; }
.nm-next { padding: 0; border: 0; background: none; font: inherit; font-size: 15.5px; font-weight: 500; color: var(--c-accent); cursor: pointer; }
.nm-next::after { content: " \\2192"; }
.nm-sources { margin-top: 26px !important; font-size: 14px; color: var(--c-muted); }
.nm-sources a { color: var(--c-sub); }
.nm-shared { margin: 8px 0 0; font-size: 14.5px; color: rgba(255,255,255,.75); }
.nm-from { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-top: 4px; padding: 12px 16px; border-radius: 12px; background: var(--c-surface2); font-size: 15px; color: var(--c-text); }
.nm-from button { padding: 0; border: 0; background: none; font: inherit; font-size: 14.5px; font-weight: 500; color: var(--c-accent); cursor: pointer; }
.nm-results ul, .nm-read ol { list-style: none; margin: 0 0 26px; padding: 0; }
.nm-results li { border-bottom: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-results li:first-child { border-top: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-results button { display: flex; flex-direction: column; gap: 2px; width: 100%; padding: 12px 0; border: 0; background: none; font: inherit; text-align: left; cursor: pointer; color: var(--c-text); }
.nm-results__line { font-size: 16.5px; }
.nm-results__where { font-size: 13.5px; color: var(--c-muted); }
.nm-results__h2 { margin-top: 8px; }
.nm-hit { font-weight: 600; color: var(--c-accent); }
.nm-qa, .nm-read { max-width: 680px; color: var(--c-text); }
.nm-qa__stem { margin: 0 0 18px; font-size: 17.5px; line-height: 1.55; }
.nm-qa__opts { list-style: none; margin: 0 0 20px; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.nm-qa__opt { display: flex; gap: 14px; padding: 13px 16px; border: 1.5px solid var(--c-border); border-radius: 12px; font-size: 16px; }
.nm-qa__opt b { width: 16px; color: var(--c-muted); font-weight: 600; }
.nm-qa__opt.is-wrong { border-color: var(--c-danger); background: color-mix(in srgb, var(--c-danger) 7%, transparent); }
.nm-qa__opt.is-right { border-color: var(--c-success); background: color-mix(in srgb, var(--c-success) 8%, transparent); }
.nm-qa__why { margin-bottom: 22px; font-size: 16px; line-height: 1.6; }
.nm-qa__why p { margin: 0 0 14px; }
.nm-qa__read { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; width: 100%; padding: 13px 16px; border: 1.5px solid var(--c-border); border-radius: 12px; background: none; font: inherit; font-size: 15.5px; font-weight: 600; text-align: left; color: var(--c-accent); cursor: pointer; }
.nm-qa__read span { font-size: 13.5px; font-weight: 400; color: var(--c-muted); }
.nm-qa__next { display: block; }
.nm-read h2 { margin: 0 0 6px; font-size: 22px; font-weight: 600; }
.nm-read__sub { margin: 0 0 18px; font-size: 15.5px; line-height: 1.55; color: var(--c-sub); }
.nm-read li { border-bottom: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-read li:first-child { border-top: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent); }
.nm-read button:not(.nm-end__btn) { display: grid; grid-template-columns: 200px minmax(0, 1fr) auto; gap: 18px; align-items: baseline; width: 100%; padding: 14px 0; border: 0; background: none; font: inherit; text-align: left; cursor: pointer; color: var(--c-text); }
.nm-read__t { display: flex; flex-direction: column; }
.nm-read__t b { font-size: 16px; font-weight: 600; }
.nm-read__t span { font-size: 13.5px; color: var(--c-muted); }
.nm-read__lines { font-size: 14.5px; color: var(--c-sub); }
.nm-read__n { font-size: 14px; font-weight: 500; color: var(--c-danger); white-space: nowrap; }
.nm-read .nm-end__btn { margin-top: 4px; }
@media (max-width: 700px) { .nm-read button:not(.nm-end__btn) { grid-template-columns: 1fr auto; } .nm-read__lines { grid-column: 1 / -1; } }
`;
