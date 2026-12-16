import { useEffect, useState } from "react";
import { fetchLeaderboardWeek } from "../lib/remote";
import { yearStanding } from "../lib/progressPage";

/**
 * Where you are in your year this week, as a line under Home's greeting
 * (Rafil, 2026-11-23: "more like a title" than a section at the bottom).
 * It opens the leaderboard.
 *
 * It went through a rank track, a percentile bar and an average mark on
 * 2026-11-22/23 before Rafil settled on the sentence alone: what you
 * answered this week and whether that is the top or bottom share of your
 * year. Nothing without a year, or until the board has answered.
 */
const n = v => v.toLocaleString("en-GB");

/* The sentence lives in the blue band. Home remounts on every visit, and
   waiting for the board again grew the band after the sheet had already
   landed, so the white edge jumped down at the end of the switch. The last
   sentence is shown on the first paint; the fetch only replaces it. */
const standingCache = new Map();
const standingKey = (userId, studyYear) => `${userId}:${studyYear}`;

function readStanding(userId, studyYear) {
  const key = standingKey(userId, studyYear);
  const mem = standingCache.get(key);
  if (mem) return mem;
  try {
    const raw = sessionStorage.getItem(`rs_year_line:${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    standingCache.set(key, parsed);
    return parsed;
  } catch { return null; }
}

function keepStanding(userId, studyYear, year) {
  const key = standingKey(userId, studyYear);
  standingCache.set(key, year);
  try { sessionStorage.setItem(`rs_year_line:${key}`, JSON.stringify(year)); } catch { /* storage refused */ }
}

export default function YearStanding({ studyYear, userId, onOpen }) {
  const [year, setYear] = useState(() => (studyYear && userId ? readStanding(userId, studyYear) : null));
  useEffect(() => {
    if (!studyYear || !userId) return;
    let live = true;
    fetchLeaderboardWeek(studyYear).then(r => {
      const next = yearStanding(r, userId);
      keepStanding(userId, studyYear, next);
      if (live) setYear(prev => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    }, () => {});
    return () => { live = false; };
  }, [studyYear, userId]);
  if (!studyYear || !year) return null;

  return (
    <button type="button" className="home-year" onClick={onOpen} aria-label={`Your place in Year ${studyYear} this week. Opens the leaderboard.`}>
      {!year.onBoard ? (
        <>Answer a question to join Year {studyYear}’s board this week.</>
      ) : year.people < 2 ? (
        <>You’re the only one in Year {studyYear} answering this week, with <b>{n(year.mine)}</b> questions answered.</>
      ) : (
        <>You’re in the <b>{year.share.side} {year.share.pct}%</b> of Year {studyYear} this week, with <b>{n(year.mine)}</b> questions answered.</>
      )}
    </button>
  );
}
