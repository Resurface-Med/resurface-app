import { useEffect, useId, useRef, useState } from "react";

/*
 * December theme (2026-12-04, Rafil picked these from mockups): snow on the
 * blue, fairy lights along the top, and /logo-wordmark-xmas*.png in Nav.
 * Session header gets its own snow and lights (QuizShell). Glass baubles hang
 * from a few swags; Wave paints a static snow lip on sheet edges.
 *
 * Reverting after the season — no git revert needed:
 *   1. Flip CHRISTMAS_THEME to false below (instant kill switch), or
 *   2. Do nothing: isChristmas() is false outside December, so the plain
 *      site returns on its own from 1 January.
 * Every Christmas class and asset is gated on isChristmas(); CSS for .xmas-*
 * and .is-xmas is inert when those classes are absent. `?xmas` forces it on
 * for checks in any month; `?xmas=0` forces it off even in December.
 */
export const CHRISTMAS_THEME = true;

export function isChristmas(now = new Date()) {
  if (!CHRISTMAS_THEME) return false;
  if (typeof window !== "undefined") {
    if (/[?&]xmas=0\b/.test(window.location.search)) return false;
    if (/[?&]xmas\b/.test(window.location.search)) return true;
  }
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
 * `fine` is for the quiz header: pinpricks only, no star flakes, so the
 * card stays the focus (2026-12-04).
 */
const LAYERS = [
  { share: 0.5, r: [0.6, 1.1], v: [10, 18], a: 0.42, sway: 5 },
  { share: 0.35, r: [1.1, 1.8], v: [18, 30], a: 0.68, sway: 8 },
  { share: 0.15, r: [1.8, 2.7], v: [30, 46], a: 0.92, sway: 12 },
];
const LAYERS_FINE = [
  { share: 0.65, r: [0.35, 0.55], v: [7, 12], a: 0.2, sway: 2 },
  { share: 0.28, r: [0.5, 0.75], v: [10, 16], a: 0.28, sway: 3 },
  { share: 0.07, r: [0.7, 0.95], v: [14, 20], a: 0.36, sway: 4 },
];

export function Snow({ contained = false, density, fine = false }) {
  const ref = useRef(null);
  const [off] = useState(() => reduceMotion());
  const { w, h } = useBox(ref, contained);
  const dark = useDark();
  const dens = density ?? (fine ? 36 : 14);
  useEffect(() => {
    if (off || !w || !h) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const dpr = (window.devicePixelRatio || 1) * appScale();
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const layers = fine ? LAYERS_FINE : LAYERS;
    const floor = fine ? 8 : 14;
    const ceil = fine ? 40 : 90;
    const total = Math.round(Math.min(ceil, Math.max(floor, (w * Math.min(h, 900)) / (dens * 900))));
    const rand = ([a, b]) => a + Math.random() * (b - a);
    const flakes = [];
    layers.forEach(L => {
      for (let i = 0; i < Math.round(total * L.share); i++) {
        const star = !fine && L === layers[2] && Math.random() < 0.45;
        flakes.push({ L, star, x: Math.random() * w, y: Math.random() * h, r: star ? rand(L.r) * 2.2 : rand(L.r), v: rand(L.v), s: Math.random() * 6.28, k: 0.6 + Math.random() * 0.8, a: Math.random() * 6.28, spin: (Math.random() - 0.5) * 1.2 });
      }
    });
    const rgb = dark ? "222,233,255" : "255,255,255";
    const fade = dark ? 0.85 : 1;
    let last = performance.now(), raf;
    const frame = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const breeze = Math.sin(now / 7000) * (fine ? 2.5 : 6);
      ctx.clearRect(0, 0, w, h);
      let layer = null;
      for (const f of flakes) {
        if (f.L !== layer) {
          layer = f.L;
          ctx.fillStyle = ctx.strokeStyle = `rgba(${rgb},${(layer.a * fade).toFixed(2)})`;
          ctx.lineWidth = 0.9; ctx.lineCap = "round";
          /* At night the nearest flakes catch the light — skip on fine so
             the quiz header doesn't sparkle. */
          ctx.shadowBlur = !fine && dark && layer === layers[2] ? 6 : 0;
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
  }, [off, w, h, dens, dark, fine]);
  if (off) return null;
  return <canvas ref={ref} className={`xmas-snow${contained ? " is-contained" : ""}`} style={{ width: w, height: h }} aria-hidden="true" />;
}

/*
 * Fairy lights: a sagging wire with glass bulbs on sockets, each with a soft
 * glow that dims and brightens on its own slow timer. On the
 * main screens the string starts behind the sidebar card (so it seems to come
 * from it) and runs off the right edge; on a phone, or `contained`, it spans
 * the full width.
 */
const BULBS = ["#ff5a5f", "#ffc94a", "#4fd68a", "#fff1c9"];
/* Glass baubles: deep red, antique gold, clear ice — not lit, just hanging
   from a few swag bottoms so the string isn't only bulbs (2026-12-04). */
const BAUBLES = [
  { fill: ["#fff0f0", "#c43c3c", "#8e1f24"], stroke: "rgba(80,20,24,0.35)" },
  { fill: ["#fff8e6", "#d4a84b", "#9a7420"], stroke: "rgba(80,55,10,0.35)" },
  { fill: ["#f4f8ff", "#c5d0e4", "#7a8aa8"], stroke: "rgba(40,50,70,0.3)" },
];
const SWAG = 140, SAG = 18, TOP = 3, PER_SWAG = 4;
const GLASS = "M-2 3.1 C -4.2 4.6, -4.3 9.6, 0 10.8 C 4.3 9.6, 4.2 4.6, 2 3.1 Z";

function navEdge() {
  if (typeof window === "undefined" || window.innerWidth <= 900) return 0;
  const nav = document.getElementById("app-nav");
  const r = nav?.getBoundingClientRect();
  return r && r.right > 0 ? Math.max(0, r.right / appScale()) : 0;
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
     wall. Kept soft so type near the string still reads (2026-12-04). */
  const glow = dark ? { bloom: 0.32, haze: 0.11 } : { bloom: 0.26, haze: 0.09 };

  /* An even string, as in Rafil's reference (2026-12-04): a nearly straight
     wire in shallow, equal swags, bulbs evenly spaced, the same size and
     hanging straight down, colours in a steady order. Irregular spacing and
     sizes were tried the same day and rejected. */
  /* Beside the sidebar the wire runs out from behind the card, and the
     first bulb hangs clear of it: no bulb half hidden at the edge. */
  const from = start > 0 ? start - 40 : start, to = w + 10, len = Math.max(0, to - from);
  const swags = Math.max(2, Math.round(len / SWAG));
  const span = len / swags;
  let d = `M${from.toFixed(1)} ${TOP}`;
  const bulbs = [];
  const baubles = [];
  for (let k = 0; k < swags; k++) {
    const x0 = from + k * span;
    d += ` Q ${(x0 + span / 2).toFixed(1)} ${TOP + 2 * SAG} ${(x0 + span).toFixed(1)} ${TOP}`;
    for (let b = 0; b < PER_SWAG; b++) {
      const t = (b + 0.5) / PER_SWAG;
      const x = x0 + span * t;
      if (start > 0 && x < start + 16) continue;
      const y = TOP + 2 * (1 - t) * t * 2 * SAG;
      const n = bulbs.length;
      const slope = (2 * (1 - 2 * t) * 2 * SAG) / span;
      bulbs.push({
        x, y, tilt: (Math.atan(slope) * 180 / Math.PI) * 0.5, c: n % BULBS.length, size: 1.45,
        dur: 2.6 + seeded(n + 50) * 3.6, delay: -seeded(n + 99) * 7,
      });
    }
    /* Every other swag, at the lowest point of the wire — sparse so they
       read as ornaments, not another string of lights. */
    if (k % 2 === 1) {
      const x = x0 + span * 0.5;
      if (!(start > 0 && x < start + 20)) {
        const y = TOP + SAG;
        baubles.push({ x, y, c: baubles.length % BAUBLES.length, r: 4.2 + seeded(k + 7) * 1.4 });
      }
    }
  }
  return (
    <svg ref={ref} className={`xmas-lights${contained ? " is-contained" : ""}${twinkle ? " is-twinkling" : ""}`}
      width={w} height="80" viewBox={`0 0 ${w} 80`} style={{ width: w, height: 80 }} aria-hidden="true">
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
        {BAUBLES.map((b, i) => (
          <radialGradient key={i} id={`${uid}o${i}`} cx="0.32" cy="0.28" r="0.78">
            <stop offset="0" stopColor={b.fill[0]} />
            <stop offset="0.45" stopColor={b.fill[1]} />
            <stop offset="1" stopColor={b.fill[2]} />
          </radialGradient>
        ))}
        <filter id={`${uid}bl`} x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>
      <path d={d} fill="none" className="xmas-lights__wire" strokeWidth="1.5" strokeLinecap="round" />
      <path d={d} fill="none" className="xmas-lights__wire-hi" strokeWidth="0.5" transform="translate(0 -0.5)" />
      {baubles.map((o, i) => (
        <g key={`o${i}`} className="xmas-bauble" transform={`translate(${o.x.toFixed(1)} ${o.y.toFixed(1)})`}>
          <line x1="0" y1="0" x2="0" y2="5.5" className="xmas-bauble__string" strokeWidth="0.9" />
          <rect className="xmas-bauble__cap" x="-1.6" y="4.2" width="3.2" height="2.4" rx="0.5" />
          <circle cx="0" cy={5.5 + o.r} r={o.r} fill={`url(#${uid}o${o.c})`} stroke={BAUBLES[o.c].stroke} strokeWidth="0.5" />
          <ellipse cx={-o.r * 0.32} cy={5.5 + o.r * 0.55} rx={o.r * 0.28} ry={o.r * 0.42} fill="#ffffff" opacity="0.45" />
        </g>
      ))}
      {bulbs.map((b, i) => (
        <g key={i} transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.tilt.toFixed(1)}) scale(${b.size.toFixed(2)})`}>
          <g className="xmas-bulb__glow" style={{ animationDuration: `${b.dur.toFixed(2)}s`, animationDelay: `${b.delay.toFixed(2)}s` }}>
            <ellipse cx="0" cy="10" rx="10" ry="13" fill={`url(#${uid}g${b.c})`} opacity={glow.haze} />
            <path d={GLASS} fill={BULBS[b.c]} opacity={glow.bloom} filter={`url(#${uid}bl)`}
              transform="translate(0 7) scale(1.7 1.9) translate(0 -6.6)" />
          </g>
          <rect className="xmas-bulb__socket" x="-2.3" y="-0.6" width="4.6" height="4" rx="0.9" />
          <path className="xmas-bulb__glass" d={GLASS} fill={`url(#${uid}b${b.c})`}
            style={{ animationDuration: `${b.dur.toFixed(2)}s`, animationDelay: `${b.delay.toFixed(2)}s` }} />
          <ellipse cx="-1.3" cy="5.9" rx="0.7" ry="1.5" fill="#ffffff" opacity="0.55" />
        </g>
      ))}
    </svg>
  );
}
