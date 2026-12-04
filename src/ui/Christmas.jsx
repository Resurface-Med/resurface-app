import { useEffect, useId, useRef, useState } from "react";

/*
 * December only (2026-12-04, Rafil picked these from mockups): snow falling
 * on the blue behind the cards, fairy lights along the top, and a hat on the
 * logo (Nav.jsx). The session screen's blue header gets its own snow and
 * lights (QuizShell.jsx). `?xmas` shows it in any month.
 */
export function isChristmas(now = new Date()) {
  if (typeof window !== "undefined" && /[?&]xmas\b/.test(window.location.search)) return true;
  return now.getMonth() === 11;
}

const reduceMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* Dark mode gets its own look, not the light one dimmed: lights that glow
   against a wire you barely see, cool blue-white snow with a soft halo, and a
   deeper red hat whose fur doesn't glare off the dark card. */
function useDark() {
  const read = () => typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "dark";
  const [dark, setDark] = useState(read);
  useEffect(() => {
    const mo = new MutationObserver(() => setDark(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

/* #root carries a zoom on short laptop screens (--app-scale, index.css), so
   the window measured in its units is larger than innerWidth says. */
function appScale() {
  if (typeof window === "undefined") return 1;
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--app-scale"));
  return v > 0 ? v : 1;
}

/* The size of the box a contained piece is drawn into, or the window. */
function useBox(ref, contained) {
  const [box, setBox] = useState(() => ({
    w: typeof window === "undefined" ? 1200 : window.innerWidth,
    h: typeof window === "undefined" ? 800 : window.innerHeight,
  }));
  useEffect(() => {
    const el = contained ? ref.current?.parentElement : null;
    const read = () => {
      const k = appScale();
      setBox(el ? { w: el.clientWidth, h: el.clientHeight } : { w: Math.ceil(window.innerWidth / k), h: Math.ceil(window.innerHeight / k) });
    };
    read();
    window.addEventListener("resize", read);
    const ro = el && typeof ResizeObserver !== "undefined" ? new ResizeObserver(read) : null;
    ro?.observe(el);
    return () => { window.removeEventListener("resize", read); ro?.disconnect(); };
  }, [ref, contained]);
  return box;
}

/*
 * Snow in three depths: far flakes small, faint and slow, near ones larger,
 * brighter and quicker, all swaying with one slow breeze. It sits behind the
 * sidebar and the white sheets (index.css), so it only shows on the blue.
 * `contained` draws it inside its parent instead of over the window.
 */
const LAYERS = [
  { share: 0.5, r: [0.6, 1.1], v: [10, 18], a: 0.42, sway: 5 },
  { share: 0.35, r: [1.1, 1.8], v: [18, 30], a: 0.68, sway: 8 },
  { share: 0.15, r: [1.8, 2.7], v: [30, 46], a: 0.92, sway: 12 },
];

export function Snow({ contained = false, density = 14 }) {
  const ref = useRef(null);
  const [off] = useState(() => reduceMotion());
  const { w, h } = useBox(ref, contained);
  const dark = useDark();
  useEffect(() => {
    if (off || !w || !h) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const dpr = (window.devicePixelRatio || 1) * appScale();
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const total = Math.round(Math.min(90, Math.max(14, (w * Math.min(h, 900)) / (density * 900))));
    const rand = ([a, b]) => a + Math.random() * (b - a);
    const flakes = [];
    LAYERS.forEach(L => {
      for (let i = 0; i < Math.round(total * L.share); i++) {
        const star = L === LAYERS[2] && Math.random() < 0.45;
        flakes.push({ L, star, x: Math.random() * w, y: Math.random() * h, r: star ? rand(L.r) * 2.2 : rand(L.r), v: rand(L.v), s: Math.random() * 6.28, k: 0.6 + Math.random() * 0.8, a: Math.random() * 6.28, spin: (Math.random() - 0.5) * 1.2 });
      }
    });
    const rgb = dark ? "222,233,255" : "255,255,255";
    const fade = dark ? 0.85 : 1;
    let last = performance.now(), raf;
    const frame = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const breeze = Math.sin(now / 7000) * 6;
      ctx.clearRect(0, 0, w, h);
      let layer = null;
      for (const f of flakes) {
        if (f.L !== layer) {
          layer = f.L;
          ctx.fillStyle = ctx.strokeStyle = `rgba(${rgb},${(layer.a * fade).toFixed(2)})`;
          ctx.lineWidth = 0.9; ctx.lineCap = "round";
          /* At night the nearest flakes catch the light. */
          ctx.shadowBlur = dark && layer === LAYERS[2] ? 6 : 0;
          ctx.shadowColor = "rgba(170,200,255,0.7)";
        }
        f.y += f.v * dt; f.s += dt * f.k;
        f.x += breeze * dt * (f.v / 30);
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        if (f.x > w + 6) f.x = -6; else if (f.x < -6) f.x = w + 6;
        const fx = f.x + Math.sin(f.s) * f.L.sway;
        if (f.star) {
          /* A six-armed flake with a short branch on each arm, turning slowly. */
          f.a += f.spin * dt;
          ctx.beginPath();
          for (let arm = 0; arm < 6; arm++) {
            const a = f.a + arm * 1.0472, ca = Math.cos(a), sa = Math.sin(a);
            ctx.moveTo(fx, f.y); ctx.lineTo(fx + ca * f.r, f.y + sa * f.r);
            const bx = fx + ca * f.r * 0.6, by = f.y + sa * f.r * 0.6, br = f.r * 0.32;
            ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + 0.7) * br, by + Math.sin(a + 0.7) * br);
            ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a - 0.7) * br, by + Math.sin(a - 0.7) * br);
          }
          ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(fx, f.y, f.r, 0, 6.283); ctx.fill();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [off, w, h, density, dark]);
  if (off) return null;
  return <canvas ref={ref} className={`xmas-snow${contained ? " is-contained" : ""}`} style={{ width: w, height: h }} aria-hidden="true" />;
}

/*
 * Fairy lights: a sagging wire with glass bulbs on sockets, each with a soft
 * halo that dims and brightens on its own slow timer, and every few seconds
 * a gentle wave of light running along the string. On the
 * main screens the string starts behind the sidebar card (so it seems to come
 * from it) and runs off the right edge; on a phone, or `contained`, it spans
 * the full width.
 */
const BULBS = ["#ff5a5f", "#ffc94a", "#4fd68a", "#fff1c9"];
const SWAG = 140, SAG = 18, TOP = 10, PER_SWAG = 4;
const GLASS = "M-2 3.1 C -4.2 4.6, -4.3 9.6, 0 10.8 C 4.3 9.6, 4.2 4.6, 2 3.1 Z";

function navEdge() {
  if (typeof window === "undefined" || window.innerWidth <= 900) return 0;
  const nav = document.getElementById("app-nav");
  const r = nav?.getBoundingClientRect();
  return r && r.right > 0 ? Math.max(0, r.right / appScale() + 16) : 0;
}

/* Fixed per bulb, so a re-render never reshuffles colours or timings. */
const seeded = i => {
  const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
  return x - Math.floor(x);
};

export function FairyLights({ contained = false }) {
  const uid = useId().replace(/:/g, "");
  const ref = useRef(null);
  const { w } = useBox(ref, contained);
  const [start, setStart] = useState(0);
  useEffect(() => {
    if (contained) return;
    const read = () => setStart(navEdge());
    read();
    const nav = document.getElementById("app-nav");
    const ro = nav && typeof ResizeObserver !== "undefined" ? new ResizeObserver(read) : null;
    ro?.observe(nav);
    window.addEventListener("resize", read);
    /* Back from a session the sidebar slides in with a transform, which no
       ResizeObserver sees, so the string kept the session's full width.
       Read again as that settles and whenever the sidebar's motion ends. */
    const timers = [60, 200, 450, 800, 1300].map(t => setTimeout(read, t));
    nav?.addEventListener("transitionend", read);
    nav?.addEventListener("animationend", read);
    return () => {
      window.removeEventListener("resize", read); ro?.disconnect();
      timers.forEach(clearTimeout);
      nav?.removeEventListener("transitionend", read);
      nav?.removeEventListener("animationend", read);
    };
  }, [contained]);
  const twinkle = !reduceMotion();
  const dark = useDark();
  /* Each bulb's light is a blurred bloom in the bulb's own shape, not a
     disc, plus a faint haze cast further down than up, as light falls on a
     wall. Gentle at night so it glows without pulling the eye. */
  const glow = dark ? { bloom: 0.42, haze: 0.16 } : { bloom: 0.36, haze: 0.14 };

  /* An even string, as in Rafil's reference (2026-12-04): a nearly straight
     wire in shallow, equal swags, bulbs evenly spaced, the same size and
     hanging straight down, colours in a steady order. Irregular spacing and
     sizes were tried the same day and rejected. */
  const from = start, to = w + 10, len = Math.max(0, to - from);
  const swags = Math.max(2, Math.round(len / SWAG));
  const span = len / swags;
  let d = `M${from.toFixed(1)} ${TOP}`;
  const bulbs = [];
  for (let k = 0; k < swags; k++) {
    const x0 = from + k * span;
    d += ` Q ${(x0 + span / 2).toFixed(1)} ${TOP + 2 * SAG} ${(x0 + span).toFixed(1)} ${TOP}`;
    for (let b = 0; b < PER_SWAG; b++) {
      const t = (b + 0.5) / PER_SWAG;
      const x = x0 + span * t;
      const y = TOP + 2 * (1 - t) * t * 2 * SAG;
      const n = bulbs.length;
      const slope = (2 * (1 - 2 * t) * 2 * SAG) / span;
      bulbs.push({
        x, y, tilt: (Math.atan(slope) * 180 / Math.PI) * 0.5, c: n % BULBS.length, size: 1.45,
        dur: 2.6 + seeded(n + 50) * 3.6, delay: -seeded(n + 99) * 7,
        wave: ((x - from) / Math.max(1, len)) * 2.6,
      });
    }
  }
  return (
    <svg ref={ref} className={`xmas-lights${contained ? " is-contained" : ""}${twinkle ? " is-twinkling" : ""}`}
      width={w} height="88" viewBox={`0 0 ${w} 88`} style={{ width: w, height: 88 }} aria-hidden="true">
      <defs>
        {BULBS.map((c, i) => (
          <radialGradient key={c} id={`${uid}g${i}`}>
            {/* A long, eased falloff so the halo has no visible edge. */}
            {[0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map(o => (
              <stop key={o} offset={o} stopColor={c} stopOpacity={Math.pow(1 - o, 2.2).toFixed(3)} />
            ))}
          </radialGradient>
        ))}
        {BULBS.map((c, i) => (
          <radialGradient key={c} id={`${uid}b${i}`} cx="0.38" cy="0.4" r="0.75">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="0.35" stopColor={c} />
            <stop offset="1" stopColor={c} />
          </radialGradient>
        ))}
        <filter id={`${uid}bl`} x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>
      <path d={d} fill="none" className="xmas-lights__wire" strokeWidth="1.5" strokeLinecap="round" />
      {/* Where the string starts beside the sidebar it is tied off with a
         small bow, rather than a bulb half hidden behind the card. */}
      {from > 0 && (
        <g className="xmas-bow" transform={`translate(${from.toFixed(1)} ${TOP + 1}) scale(1.25)`}>
          <path className="xmas-bow__tail" d="M-0.6 0.8 C -1.6 3.4, -3 6, -4.6 8.4 L -2.6 8 L -1.6 9.6 C -0.6 7, 0 4, 0.4 1.2 Z" />
          <path className="xmas-bow__tail" d="M0.6 0.8 C 1.8 3.2, 3.4 5.6, 5 7.8 L 3 7.6 L 2.2 9.2 C 1 6.8, 0.2 4, -0.2 1.2 Z" />
          <path className="xmas-bow__loop" d="M0 0 C -2.4 -4.4, -8 -5.4, -8.4 -1.4 C -8.6 2.4, -3.4 2.6, 0 0 Z" />
          <path className="xmas-bow__loop" d="M0 0 C 2.4 -4.4, 8 -5.4, 8.4 -1.4 C 8.6 2.4, 3.4 2.6, 0 0 Z" />
          <path className="xmas-bow__fold" d="M-0.6 -0.2 C -2.6 -2.6, -5.6 -3.2, -6.4 -1.6 C -4.6 -2, -2.6 -1.4, -0.6 -0.2 Z" />
          <path className="xmas-bow__fold" d="M0.6 -0.2 C 2.6 -2.6, 5.6 -3.2, 6.4 -1.6 C 4.6 -2, 2.6 -1.4, 0.6 -0.2 Z" />
          <ellipse className="xmas-bow__knot" cx="0" cy="0" rx="1.9" ry="2.3" />
        </g>
      )}
      <path d={d} fill="none" className="xmas-lights__wire-hi" strokeWidth="0.5" transform="translate(0 -0.5)" />
      {bulbs.map((b, i) => (
        <g key={i} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.tilt.toFixed(1)}) scale(${b.size.toFixed(2)})`}>
          <g className="xmas-bulb__glow" style={{ animationDuration: `${b.dur.toFixed(2)}s`, animationDelay: `${b.delay.toFixed(2)}s` }}>
            <ellipse cx="0" cy="10" rx="10" ry="13" fill={`url(#${uid}g${b.c})`} opacity={glow.haze} />
            <path d={GLASS} fill={BULBS[b.c]} opacity={glow.bloom} filter={`url(#${uid}bl)`}
              transform="translate(0 7) scale(1.7 1.9) translate(0 -6.6)" />
          </g>
          {/* A soft wave of light that runs along the string every few seconds. */}
          <path className="xmas-bulb__wave" d={GLASS} fill={BULBS[b.c]} filter={`url(#${uid}bl)`}
            transform="translate(0 7) scale(2 2.2) translate(0 -6.6)" style={{ animationDelay: `${b.wave.toFixed(2)}s` }} />
          <rect className="xmas-bulb__socket" x="-2.3" y="-0.6" width="4.6" height="4" rx="0.9" />
          <path className="xmas-bulb__glass" d={GLASS} fill={`url(#${uid}b${b.c})`}
            style={{ animationDuration: `${b.dur.toFixed(2)}s`, animationDelay: `${b.delay.toFixed(2)}s` }} />
          <ellipse cx="-1.3" cy="5.9" rx="0.7" ry="1.5" fill="#ffffff" opacity="0.55" />
        </g>
      ))}
    </svg>
  );
}

/* Sits on the final e of the wordmark, leaning out to the right: a shaded
   body that folds over to a bobble, and a fluffy brim. */
export function LogoHat() {
  const uid = useId().replace(/:/g, "");
  const dark = useDark();
  const red = dark ? ["#e04848", "#c43636", "#8e2121"] : ["#ef4b4b", "#d93636", "#a82525"];
  const fur = dark ? ["#eef2f9", "#c9d1e0"] : ["#ffffff", "#e6ebf5"];
  return (
    <svg className="xmas-hat" viewBox="0 0 40 32" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}r`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor={red[0]} />
          <stop offset="0.6" stopColor={red[1]} />
          <stop offset="1" stopColor={red[2]} />
        </linearGradient>
        <radialGradient id={`${uid}f`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor={fur[0]} />
          <stop offset="1" stopColor={fur[1]} />
        </radialGradient>
      </defs>
      <path d="M6 24 C 7 14, 13 5.5, 21 4.2 C 27.5 3.4, 32.6 7.4, 34.6 13.4 C 31.2 10.8, 27.6 11.6, 26.8 16.2 L 30 24 Z" fill={`url(#${uid}r)`} />
      <path d="M21 4.2 C 27.5 3.4, 32.6 7.4, 34.6 13.4 C 31.2 10.8, 27.6 11.6, 26.8 16.2 L 30 24 L 24.6 24 C 25.6 16, 24.6 9, 21 4.2 Z" fill="#7d1a1a" opacity="0.28" />
      <path d="M8.2 21 C 9.4 13.6, 13.6 7.4, 19.6 5.6" fill="none" stroke="#ffffff" strokeOpacity={dark ? 0.2 : 0.35} strokeWidth="1" strokeLinecap="round" />
      <g className="xmas-hat__fur" fill={`url(#${uid}f)`}>
        <path d="M3.6 24.2 c 0 -2, 1.6 -3, 3.2 -2.6 c 1 -1.4, 3 -1.4, 4 -0.2 c 1.2 -1.2, 3.2 -1.2, 4.2 0 c 1.2 -1.2, 3.2 -1.2, 4.2 0 c 1.2 -1.2, 3.2 -1.2, 4.2 0 c 1.2 -1.2, 3.4 -1, 4.2 0.4 c 1.8 -0.2, 3.2 1, 3.2 2.6 c 0 1.8, -1.2 3.2, -3 3.4 c -0.8 1.2, -2.8 1.4, -4 0.4 c -1.2 1, -3.2 1, -4.2 0 c -1.2 1, -3.2 1, -4.2 0 c -1.2 1, -3.2 1, -4.2 0 c -1.2 1, -3.2 0.8, -4 -0.4 c -1.8 -0.2, -3.2 -1.6, -3.2 -3.6 Z" />
        <circle cx="35" cy="14.4" r="3.9" />
      </g>
      <circle cx="33.8" cy="13.2" r="1.2" fill="#ffffff" opacity={dark ? 0.6 : 0.9} />
    </svg>
  );
}
