import { isChristmas } from "./Christmas";

/**
 * The landing page's section boundary, ported verbatim.
 *
 * Self-contained on purpose: the element paints `from` (the band above) and the
 * path paints `to` (the band below), so a call site never has to reason about
 * which neighbour owns the edge.
 *
 * The path closes past the 90 baseline to 96. The viewBox clips the excess,
 * which guarantees the fill reaches the bottom edge instead of leaving a
 * hairline when the scaled height lands on a subpixel.
 *
 * In December a static snow lip sits on the crest (see Christmas.jsx) — settled
 * snow on the sheet edge, not falling flakes.
 */
const CREST = "M0,44 C240,6 480,82 720,44 C960,6 1200,82 1440,44";
/* A thin ribbon just above the crest, plus a few mound bumps — white against
   the blue band so it reads as snow that landed on the sheet. */
const SNOW_LIP = `${CREST} L1440,36 C1200,74 960,-2 720,36 C480,74 240,-2 0,36 Z`;

export default function Wave({ from, to, flip = false, height, className }) {
  /* The sheet below is pulled up a pixel so the two always overlap. Through
     a view switch the wave and the sheet are transformed together but
     composited apart, and two layers landing on different sides of a
     device pixel leave a hairline of the field between them — a blue
     stitch across the page, right under the swoosh. An overlap has nowhere
     to show: the bottom pixel of the wave is already the sheet's colour. */
  const xmas = isChristmas();
  return (
    <div className={`${className || ""}${xmas ? " is-xmas-wave" : ""}`.trim()} style={{ lineHeight: 0, background: from, marginBottom: -1 }} aria-hidden="true">
      <svg
        viewBox="0 0 1440 90"
        preserveAspectRatio="none"
        style={{
          display: "block",
          width: "100%",
          /* Section breaks want the full 36-64; a boundary inside a view wants
             far less. Same curve either way. */
          height: height ?? "clamp(36px, 4vw, 64px)",
          transform: flip ? "scaleX(-1)" : undefined,
          overflow: "visible",
        }}
      >
        <path
          fill={to}
          d={`${CREST} L1440,96 L0,96 Z`}
        />
        {xmas && (
          <g className="xmas-snow-lip" style={{ pointerEvents: "none" }}>
            {/* Ribbon + mounds just above the crest, so they sit on the blue
                against the sheet edge rather than vanishing into the fill. */}
            <path fill="currentColor" d={SNOW_LIP} opacity="0.88" />
            <ellipse cx="90" cy="32" rx="36" ry="10" fill="currentColor" />
            <ellipse cx="240" cy="2" rx="50" ry="12" fill="currentColor" />
            <ellipse cx="400" cy="48" rx="34" ry="10" fill="currentColor" />
            <ellipse cx="480" cy="74" rx="44" ry="11" fill="currentColor" />
            <ellipse cx="620" cy="40" rx="36" ry="10" fill="currentColor" />
            <ellipse cx="720" cy="32" rx="48" ry="11" fill="currentColor" />
            <ellipse cx="860" cy="18" rx="34" ry="9" fill="currentColor" />
            <ellipse cx="960" cy="2" rx="50" ry="12" fill="currentColor" />
            <ellipse cx="1120" cy="48" rx="36" ry="10" fill="currentColor" />
            <ellipse cx="1200" cy="74" rx="44" ry="11" fill="currentColor" />
            <ellipse cx="1360" cy="34" rx="40" ry="10" fill="currentColor" />
          </g>
        )}
      </svg>
    </div>
  );
}
