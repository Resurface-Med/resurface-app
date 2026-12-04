import { useEffect, useRef, useState } from "react";

/*
 * December only (2026-12-04, Rafil picked these from mockups): snow for a few
 * seconds when the app opens, fairy lights along the top, and a hat on the
 * logo (Nav.jsx). Nothing pulses or blinks. `?xmas` shows it in any month.
 */
export function isChristmas(now = new Date()) {
  if (typeof window !== "undefined" && /[?&]xmas\b/.test(window.location.search)) return true;
  return now.getMonth() === 11;
}

const reduceMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* Sparse, slow, white, over everything but taking no clicks. Runs once per
   page load for SNOW_S seconds, fades over the last 1.5, then removes itself. */
const SNOW_S = 8;

export function Snow() {
  const ref = useRef(null);
  const [done, setDone] = useState(() => reduceMotion());
  useEffect(() => {
    if (done) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) { setDone(true); return; }
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, w / 14));
    const flakes = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: -Math.random() * h * 0.6,
      r: 1 + Math.random() * 2.2, v: 22 + Math.random() * 34, s: Math.random() * 6.28,
    }));
    const start = performance.now();
    let last = start, raf;
    const frame = now => {
      const dt = Math.min(0.05, (now - last) / 1000), el = (now - start) / 1000;
      last = now;
      const fade = el < SNOW_S - 1.5 ? 1 : Math.max(0, (SNOW_S - el) / 1.5);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = `rgba(255,255,255,${0.85 * fade})`;
      for (const f of flakes) {
        f.y += f.v * dt; f.s += dt;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        ctx.beginPath(); ctx.arc(f.x + Math.sin(f.s) * 8, f.y, f.r, 0, 6.283); ctx.fill();
      }
      if (fade > 0) raf = requestAnimationFrame(frame); else setDone(true);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [done]);
  if (done) return null;
  return <canvas ref={ref} className="xmas-snow" aria-hidden="true" />;
}

/* A string of still bulbs sagging across the top of the screen, one swag
   about every 110 px. Drawn to the real width so the bulbs stay round. */
const COLOURS = ["#ff6b6b", "#ffd166", "#7ee0a6"];

export function FairyLights() {
  const [w, setW] = useState(() => (typeof window === "undefined" ? 1200 : window.innerWidth));
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const swags = Math.max(3, Math.round(w / 110));
  const span = w / swags, top = 3, sag = 15;
  let d = `M0 ${top}`;
  const bulbs = [];
  for (let s = 0; s < swags; s++) {
    const x0 = s * span;
    d += ` Q ${x0 + span / 2} ${top + 2 * sag} ${x0 + span} ${top}`;
    for (let k = 1; k <= 3; k++) {
      const t = k / 4;
      bulbs.push([x0 + span * t, top + 2 * (1 - t) * t * 2 * sag]);
    }
  }
  return (
    <svg className="xmas-lights" width={w} height="34" viewBox={`0 0 ${w} 34`} aria-hidden="true">
      <path d={d} fill="none" className="xmas-lights__wire" strokeWidth="1.2" />
      {bulbs.map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 1.6} y={y} width="3.2" height="2.6" rx="0.6" className="xmas-lights__cap" />
          <ellipse cx={x} cy={y + 6.2} rx="2.7" ry="4.1" fill={COLOURS[i % COLOURS.length]} />
        </g>
      ))}
    </svg>
  );
}

/* Sits on the R of the wordmark. */
export function LogoHat() {
  return (
    <svg className="xmas-hat" viewBox="0 0 26 20" aria-hidden="true">
      <path d="M3 15 C 6 5, 14 1, 21 4 C 18 6, 17 10, 18 15 Z" fill="#d64545" />
      <circle cx="21.5" cy="4" r="2.6" className="xmas-hat__fur" />
      <rect x="1" y="14" width="19" height="5" rx="2.5" className="xmas-hat__fur" />
    </svg>
  );
}
