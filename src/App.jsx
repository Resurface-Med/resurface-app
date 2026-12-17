import { useState, useEffect, useLayoutEffect, useMemo, useRef, Component, lazy, Suspense } from "react";
import { flushSync } from "react-dom";

class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 40, fontFamily: "Poppins, sans-serif", color: "#d64545", background: "#3562f5", minHeight: "100vh" }}>
          <div style={{ fontSize: 20, marginBottom: 16, color: "#fff", fontWeight: 600 }}>Runtime error</div>
          <div style={{ fontSize: 14, color: "#d64545", whiteSpace: "pre-wrap", background: "#fff", padding: 20, borderRadius: 18, border: "1px solid rgba(214,69,69,0.25)", boxShadow: "0 22px 48px rgba(20,44,130,0.2)" }}>
            {this.state.error.toString()}
            {"\n\n"}
            {this.state.error.stack}
          </div>
          <button onClick={() => this.setState({ error: null })} style={{ marginTop: 20, padding: "10px 20px", background: "#fff", border: "none", borderRadius: 999, color: "#3562f5", cursor: "pointer", fontSize: 14, fontWeight: 600 }}>
            Dismiss
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
import { V, C, NAV, card } from "./ui/theme";
import { NotesContext } from "./lib/notes";
import { GEN_ID_BASE, QUESTIONS, loadDecks, setUserQuestions, setQuestionEdits, getQuestionEdits } from "./data";
import { sm2Review, isReviewDue } from "./lib/sm2";
import { themeStore, readCustomColor, writeCustomColor, clearCustomColor, todayKey, nextStreak, liveStreak } from "./lib/storage";
import { themeField, themeLight } from "./lib/themes";
import { noteImages } from "./lib/formatExplain";
import { applyThemeColor, clearThemeColor, normalizeHex } from "./lib/themeColor";
import { useAuth } from "./lib/auth";
import { supabase } from "./lib/supabase";
import { loadAll, remote, flushQueue, fetchIsAdmin, setQueueOwner, adminDeleteFeatured, adminAddFeatured, adminRenameFeatured,
  fetchAnnouncements, markAnnouncementsSeen, adminPostAnnouncement, adminDeleteAnnouncement,
  adminSetAnnouncementPublished, adminUpdateAnnouncement, adminSetWelcome, pendingOps, onWrite, logStep,
  liteFeatured, hydrateFeatured, addFriend, fetchResolvedReports, markReportsSeen } from "./lib/remote";
import { readSnapshot, saveSnapshot } from "./lib/offlineStore";
import { overlayOps } from "./lib/overlay";
import { mergeSessions } from "./lib/pastSessions";
import { setOnline, useOnline, probe } from "./lib/online";
import { SUPABASE_URL } from "./lib/supabase";
import { keepImagesOffline } from "./lib/questionImage";
import OfflineBar, { NeedsConnection } from "./ui/OfflineBar";
import { setFeaturedAdmin } from "./lib/adminFeatured";
import { deckCodeFromLocation, decorateUserQuestion, indexDecks, questionsInDeck, shelve, servedTree } from "./lib/decks";
import { moveDeckTo, nextPosition } from "./lib/deckOrder";
import { loadPrefs, getPrefs } from "./lib/prefs";
import { chunk, chunkLoadedOk } from "./lib/chunk";
import ReceiveDeck from "./views/ReceiveDeck";
import { rememberShare, pendingShare, forgetShare } from "./lib/pendingShare";
import { friendCodeFromPath, rememberFriend, pendingFriend, forgetFriend } from "./lib/friendLink";
import LoginPage from "./views/LoginPage";
import NewPasswordPage from "./views/NewPasswordPage";
import MarketingPrompt from "./views/MarketingPrompt";
import { Sidebar } from "./views/Nav";
import NamePrompt from "./ui/NamePrompt";
import NotesLaunch, { notesLaunchSeen, markNotesLaunchSeen } from "./ui/NotesLaunch";
import { NOTES_NEW_UNTIL, markNotesOpened, notesNewOn } from "./ui/notesNew";
import ReviewPicker from "./ui/ReviewPicker";
import { reviewGroups } from "./lib/reviewGroups";
import { YearPrompt } from "./ui/YearSelect";
import WelcomeReveal from "./ui/WelcomeReveal";
import ReportResolved from "./ui/ReportResolved";
import NudgeCenter, { PreviewHost, StreakNudge, FlamesNudge, LeaderNudge, MilestoneNudge, ImproveNudge, HomeScreenNudge, InviteNudge, DayOneNudge, PassedNudge, BestNudge } from "./ui/Nudges";

const NUDGES_LIVE = true;
import { personalNote, starterIds, yearFolder, yearDecks } from "./lib/firstRun";
import PullToRefresh from "./ui/PullToRefresh";
import UndoToast from "./ui/UndoToast";
import UpdateNotice from "./ui/UpdateNotice";
import { offer as offerUndo } from "./lib/undo";
import { mark, report } from "./lib/loadTiming";
import { ConfirmHost, confirm } from "./ui/Confirm";
import Dashboard from "./views/Dashboard";
import { avatarSrc, ownAvatar } from "./lib/avatar";
import { setLiveMe } from "./lib/live";
import { isChristmas, Snow, FairyLights } from "./ui/Christmas";

/* How long the outgoing view is held behind the arriving one. Must outlast
   `view-enter` in index.css — drop it early and the hole comes back. */
const VIEW_SWAP_MS = 560;
/* Long enough for the question to finish rising over a note. */
const SESSION_ARRIVE_MS = 760;
/* Sidebar slides back (0.55s), then How much? rises (0.68s). The phone
   button is the shorter of the two leads. Dropping the note early cuts
   the rise off. */
const NOTE_ARRIVE_MS = 1320;
const NOTE_ARRIVE_PHONE_MS = 1160;

/* How long to keep the page being left. A note with no band rises as one
   piece, and on the way out of focus the sidebar slides back before that
   rise starts. */
function swapHoldMs() {
  const note = document.querySelector(".view-swap.is-leaving .nm-page");
  const fromNote = note && !document.querySelector(".view-swap.is-leaving .page-band");
  const intoQuiz = document.querySelector(".view-swap.is-entering .quiz-shell");
  if (intoQuiz) return SESSION_ARRIVE_MS;
  if (!fromNote) return VIEW_SWAP_MS;
  const phone = window.matchMedia("(max-width: 900px)").matches;
  const navFirst = phone || note.classList.contains("is-focus");
  if (!navFirst) return SESSION_ARRIVE_MS;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
  return phone ? NOTE_ARRIVE_PHONE_MS : NOTE_ARRIVE_MS;
}
const RESUME_VIEW = "pq_resume_view";
const EMPTY_NOTES = {};

/* Kept as named loaders rather than inline, because navigation waits on
   them as well as `lazy` — see `go`. Calling one twice is free: an import
   already in flight or already done hands back the same promise. */
const CHUNK = {
  [V.STUDY]:       chunk(() => import("./modes/PracticeMode")),
  [V.PROGRESS]:    chunk(() => import("./views/StatsView")),
  [V.LEADERBOARD]: chunk(() => import("./views/LeaderboardView")),
  [V.PROFILE]:     chunk(() => import("./views/ProfileView")),
  [V.GENERATE]:    chunk(() => import("./views/GenerateMode")),
  [V.ADMIN]:       chunk(() => import("./views/AdminView")),
  [V.NEWS]:        chunk(() => import("./views/AnnouncementsView")),
  [V.NOTES]:       chunk(() => import("./views/StudyNotesView")),
  soon:            chunk(() => import("./views/ComingSoonView")),
};
const StudyMode       = lazy(CHUNK[V.STUDY]);
const ProgressView    = lazy(CHUNK[V.PROGRESS]);
const LeaderboardView = lazy(CHUNK[V.LEADERBOARD]);
const ProfileView     = lazy(CHUNK[V.PROFILE]);
const GenerateMode    = lazy(CHUNK[V.GENERATE]);
const AdminView       = lazy(CHUNK[V.ADMIN]);
const AnnouncementsView = lazy(CHUNK[V.NEWS]);
const StudyNotesView = lazy(CHUNK[V.NOTES]);
const ComingSoonView = lazy(CHUNK.soon);

/* Notes in the nav with “Soon”, opening a tease page. The real
   page stays on ?soon=0 while the mockup is reviewed. */
const TEASE_SOON = new URLSearchParams(location.search).get("soon") !== "0";

const PRACTICE_SESSION_KEY = "pq_practice_session";

/* Away at least this long, the app refreshes when brought back. */
const WAKE_REFRESH_MS = 60_000;
/* How long a load from the server may take before the app treats itself as
   offline: shorter when there is a copy on screen to carry on from, longer
   for a first sign-in, where the only alternative is the retry screen. */
const LOAD_TIMEOUT = 15000;
const FIRST_LOAD_TIMEOUT = 30000;
function withTimeout(p, ms) {
  let t;
  return Promise.race([p, new Promise((_, reject) => { t = setTimeout(() => reject(new Error("timeout")), ms); })])
    .finally(() => clearTimeout(t));
}

function isGoogleUser(user) {
  const providers = user?.app_metadata?.providers;
  if (Array.isArray(providers) && providers.includes("google")) return true;
  return user?.app_metadata?.provider === "google";
}

function googleName(user) {
  const m = user?.user_metadata || {};
  return String(m.full_name || m.name || "").trim();
}

/** Shared by both buttons in the leave-session dialog, so they cannot drift
 *  apart in height. nowrap because a wrapped label is what made them fat. */

export default function App() {
  const { user, loading: authLoading, configured, signOut, recovering } = useAuth();

  /* Where a stale-chunk reload was headed (see `go`): that screen, not Home,
     which is where a reload otherwise lands and read as being thrown out. */
  const [view, setView] = useState(() => {
    /* A reminder notification opens the app on Study (?view=study); a link
       can open Profile the same way (?view=profile). */
    try {
      const asked = new URLSearchParams(window.location.search).get("view");
      if (asked === "study" || asked === "profile") {
        window.history.replaceState(null, "", window.location.pathname);
        return asked === "study" ? V.STUDY : V.PROFILE;
      }
      /* An admin alert (0107) opens Admin, on its Reported tab for a report.
         Only an admin sees anything there: every list checks the admins
         table itself. */
      if (asked === "admin") {
        const tab = new URLSearchParams(window.location.search).get("tab");
        try { if (tab) sessionStorage.setItem("rs-admin-tab", tab); } catch { /* opens on Activity */ }
        window.history.replaceState(null, "", window.location.pathname);
        return V.ADMIN;
      }
    } catch { /* fall through */ }
    try {
      const v = sessionStorage.getItem(RESUME_VIEW);
      sessionStorage.removeItem(RESUME_VIEW);
      return v && Object.values(V).includes(v) ? v : V.DASH;
    } catch { return V.DASH; }
  });
  const [pendingView, setPendingView] = useState(null);
  /* Generate has questions that leaving would lose (see GenerateMode). */
  const [generateBusy, setGenerateBusy] = useState(false);
  const [practiceSessionActive, setPracticeSessionActive] = useState(false);

  // Server-first: these start empty and are filled from Postgres on sign-in.
  const [pStats, setPStats] = useState({});
  /* Read by the image keeping below without re-running it on every answer. */
  const pStatsRef = useRef(pStats);
  pStatsRef.current = pStats;
  const [srCards, setSrCards] = useState({});
  const [bookmarks, setBookmarks] = useState([]);
  /* My notes (lib/notes, migration 0063): { [questionId]: { body, at } }.
     Held with the account they belong to: notes are private, so another
     account signing in on this device sees none of the last person's while
     its own are on their way. */
  const [notesHeld, setNotesHeld] = useState({ uid: null, map: {} });
  const notes = notesHeld.uid && notesHeld.uid === user?.id ? notesHeld.map : EMPTY_NOTES;
  const [streak, setStreak] = useState({ streak: 0, longest: 0, lastDate: null });
  const [activity, setActivity] = useState({});
  const [dailyGoal, setDailyGoal] = useState(20);
  /* Seconds studied (migration 0056). The ref is the total writes use, so a
     flush during unload is not waiting on a render. Trusted once a snapshot
     that actually has the number has been applied — a copy from before the
     column existed must not be saved back as zero. */
  const [studySeconds, setStudySeconds] = useState(0);
  const [studyReady, setStudyReady] = useState(false);
  const studyTotal = useRef(0);
  const studyTrusted = useRef(false);
  const studyPending = useRef(0);
  const [displayName, setDisplayName] = useState("");
  /* False while the name is still the one invented from their email address,
     which is the only case the welcome prompt is for. */
  const [nameChosen, setNameChosen] = useState(true);
  const [showOnLeaderboard, setShowOnLeaderboard] = useState(true);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  /* Year of study (migration 0031). Undefined until known — an offline copy
     from before it existed must not read as "never asked". */
  const [studyYear, setStudyYear] = useState(undefined);
  /* The welcome note's reveal (ui/WelcomeReveal): once, after a new
     account's first pop-up; or on demand with ?reveal, to see it. */
  const [reveal, setReveal] = useState(() => {
    try {
      if (!new URLSearchParams(window.location.search).has("reveal")) return false;
      window.history.replaceState(null, "", window.location.pathname);
      return true;
    } catch { return false; }
  });
  /* New: nothing answered and nothing of their own yet — Home's own test
     for the welcome note. */
  const isNewAccount = () => Object.keys(pStats).length === 0 && genRowsRef.current.length === 0;
  const [avatarV, setAvatarV] = useState(null);
  /* Announcements (ui/Announcements): the list, when you last looked, and
     — while the panel is open — what counted as new when you opened it. */
  const [announcements, setAnnouncements] = useState([]);
  const [annSeenAt, setAnnSeenAt] = useState(null);
  const [annNewSince, setAnnNewSince] = useState(null);
  const [generated, setGenerated] = useState([]);
  /* Past sessions (lib/pastSessions), newest first. */
  const [sessions, setSessions] = useState([]);
  /* Your decks, as rows; the tree is built where it is shown. */
  const [decks, setDecks] = useState([]);
  /* A deck to land on in Study — after a share link, or after Generate. */
  const [openDeckId, setOpenDeckId] = useState(null);
  const [revealDeckId, setRevealDeckId] = useState(null);
  /* "Start Year N questions" opens your year once. Kept, it opened Year N
     on every later visit to Study, and on every rebuild of the list. */
  useEffect(() => { if (view !== V.STUDY) setRevealDeckId(null); }, [view]);
  /* The deck Generate should file its next questions into. */
  const [generateInto, setGenerateInto] = useState(null);
  /* Set only by the dashboard's own button, so Study reached from the
     sidebar still opens the picker. */
  const [autoStart, setAutoStart] = useState(false);
  /* Bumped by practise() so Study remounts, and so starts, even when it is
     already the view on screen. */
  const [startNonce, setStartNonce] = useState(0);
  /* Topics to choose from before a review starts (ReviewPicker). */
  const [reviewPick, setReviewPick] = useState(null);

  /* Every screen that shows or serves a question reads QUESTIONS, and this
     is the one place anything gets into it — there is no shipped bank any
     more, so what you have uploaded is all of it. Rows are given their deck
     path here, so decks and questions are always applied together. */
  const genRowsRef = useRef([]);
  /* The deck list as it is now, not as it was when a callback was made.
     Generate creates a deck and saves questions into it in one go: the
     save's callback closed over the deck list from before the create, so
     the new questions were filed against a deck that list had never heard
     of and arrived as "Unfiled" — until a reload, which is what made it
     look like the questions had not saved. */
  const decksRef = useRef([]);
  /* Featured decks (lib/remote loadFeatured): someone else's, read live.
     Kept apart from `decks` — that list is yours, and is what Generate files
     into and Move offers — but their questions join the one pool. A hidden
     one is left out of both. */
  const [featured, setFeatured] = useState({ roots: [], decks: [], questions: [] });
  const featuredRef = useRef(featured);
  const hiddenRoots = new Set(featured.roots.filter(r => r.hidden).map(r => r.id));
  /* Your year's heading first among the ready-made decks (Rafil,
     2026-11-06): a Year 1 student sees Year 1 above Year 2. The rest keep
     the order they were published in. */
  const featuredDecks = featured.decks.filter(d => !hiddenRoots.has(d.root))
    .map(d => (d.folder && !d.parentId && studyYear && d.name === `Year ${studyYear}` ? { ...d, position: d.position - 1e9 } : d));
  /* Yours, less any served back to you as ready-made (lib/decks servedTree). */
  const served = servedTree(decks, featured.roots);
  const shownDecks = served.size ? decks.filter(d => !served.has(d.id)) : decks;
  function applyGenerated(rows, deckRows = decksRef.current) {
    genRowsRef.current = rows;
    const f = featuredRef.current;
    /* A folder of yours can sit inside a ready-made deck (2026-10-23), so
       your questions' paths run through those decks too — or they would
       count as a deck of their own at the top. Not through a hidden one. */
    const hiddenIds = new Set(f.roots.filter(r => r.hidden).map(r => r.id));
    const shown = f.decks.filter(d => !hiddenIds.has(d.root));
    const byId = indexDecks([...shelve(deckRows, shown), ...shown]);
    const served = servedTree(deckRows, f.roots);
    const decorated = rows.filter(r => !served.has(r.deckId)).map(r => decorateUserQuestion(r, byId));
    const hidden = new Set(f.roots.filter(r => r.hidden).map(r => r.top ?? r.id));
    const fById = indexDecks(f.decks);
    const shared = f.questions
      .map(r => decorateUserQuestion(r, fById))
      .filter(q => q.rootId !== "orphan" && !hidden.has(q.rootId));
    setUserQuestions([...decorated, ...shared]);
    setGenerated(decorated);
  }
  /* The welcome note with your year filled in, and where its button goes:
     your year's ready-made decks, open (lib/firstRun). */
  const rawWelcome = announcements.find(a => a.welcome && a.published_at) ?? null;
  const welcomeNote = useMemo(() => personalNote(rawWelcome, featured, studyYear), [rawWelcome, featured, studyYear]);
  useEffect(() => { if (reveal && welcomeNote && user) logStep(user.id, "note_shown"); }, [reveal, Boolean(welcomeNote)]); // eslint-disable-line react-hooks/exhaustive-deps
  const firstFolder = yearFolder(featured, studyYear);
  /* Home's "attempted" counts your year's Resurface decks and your own
     decks; another year's ready-made decks are left out (2026-11-04), and
     so is your own copy of one (2026-11-07): a Year 2 student with a kept
     copy of a Year 1 deck saw it counted in their progress. */
  const inBank = useMemo(() => {
    const ids = new Set(yearDecks(featured, studyYear).map(d => d.id));
    if (!ids.size) return null;
    const otherCopies = new Set((featured.roots ?? []).filter(r => r.copyId && !ids.has(r.id)).map(r => r.copyId));
    return q => (q.featured
      ? (q.path ?? []).some(p => ids.has(p.id))
      : !(q.path ?? []).some(p => otherCopies.has(p.id)));
  }, [featured, studyYear]);
  /* The note's way in: Study, with your year's ready-made decks expanded
     (Rafil, 2026-10-26, after trying a taster picker that muddied it). */
  const welcomeStart = { label: firstFolder ? `Start Year ${studyYear} questions` : "Start practising", primary: true, run: () => startFirst() };
  function startFirst() {
    if (user) logStep(user.id, "note_start");
    const folder = firstFolder;
    /* Three easy questions for your year, straight away (lib/firstRun
       STARTERS); the deck list, with your year open, is where Study lands
       after them. */
    const starters = starterIds(studyYear, QUESTIONS, GEN_ID_BASE);
    if (starters.length) {
      setRevealDeckId(folder ?? null);
      practise(starters);
      return;
    }
    setLaunchFilter({ deck: "All", cat: "All" });
    setStudyScope("all");
    setAutoStart(false);
    /* The whole list, with your year expanded: opening the year on its own
       hid everything else, which confused more than it saved (Rafil). */
    setRevealDeckId(folder ?? null);
    setStartNonce(n => n + 1);
    go(V.STUDY);
  }
  /* Progress reads every deck you practise from, featured ones included. */
  const progressDecks = useMemo(() => [...shelve(shownDecks, featuredDecks), ...featuredDecks], [decks, featured]); // eslint-disable-line react-hooks/exhaustive-deps
  function applyFeatured(next) {
    const f = next ?? { roots: [], decks: [], questions: [] };
    featuredRef.current = f;
    setFeatured(f);
    applyGenerated(genRowsRef.current);
    retryIfStale(next);
  }
  /* An older bundle stood in for the new one (lib/remote loadFeatured):
     fetched again shortly, a few times, further apart each time. Without
     this it stayed until a reload, with nothing to say so (2026-11-22). */
  const staleRetry = useRef({ timer: null, tries: 0 });
  function retryIfStale(f) {
    const s = staleRetry.current;
    if (!f) return;
    if (!f.stale) { s.tries = 0; return; }
    if (s.timer || s.tries >= 4) return;
    s.tries += 1;
    s.timer = setTimeout(() => { s.timer = null; refreshData(); }, 15000 * s.tries);
  }
  /* The featured decks when the load went on without them (lib/remote
     loadAll): applied when they land, with any hide still queued laid on. */
  function applyFeaturedLater(d, isCurrent = () => true) {
    d?.featuredLater?.then(f => {
      if (!f || !isCurrent()) return;
      applyFeatured(overlayOps({ featured: f }, pendingOps()).featured ?? f);
    }).catch(() => { /* the next load */ });
  }
  /* An admin's changes to a Resurface deck's questions (Manage questions on
     it). Deletes go to the deck itself, for everyone, then the pool is
     reloaded; there is no Move — its questions stay in it. */
  const featuredActions = {
    /* A ready-made deck renamed by an admin, for everyone (2026-11-22):
       shown at once, then the decks are reloaded with it. */
    renameDeck: async (id, name) => {
      const f = featuredRef.current;
      applyFeatured({
        ...f,
        decks: f.decks.map(d => (d.id === id ? { ...d, name } : d)),
        roots: f.roots.map(r => (r.id === id ? { ...r, name } : r)),
      });
      try { await adminRenameFeatured(id, name); }
      catch (e) { confirm({ title: "Couldn’t rename that deck", body: e?.message || "Try again in a moment.", action: "OK", cancel: null }); }
      finally { await refreshData(); }
    },
    deleteQuestions: async ids => {
      try { await adminDeleteFeatured(ids); } finally { await refreshData(); }
    },
    moveQuestions: null,
    /* Uploaded questions (ui/UploadQuestions), into the deck for everyone. */
    addQuestions: async (deckId, payloads) => {
      const ids = await adminAddFeatured(deckId, payloads);
      await refreshData();
      return ids;
    },
    /* After a suggested question is added to a deck: it is in the deck now. */
    refresh: () => refreshData(),
  };
  function hideFeatured(id, hide) {
    const f = featuredRef.current;
    applyFeatured({ ...f, roots: f.roots.map(r => (r.id === id ? { ...r, hidden: hide } : r)) });
    remote.hideFeatured(id, hide).catch(() => {});
  }

  function applyDecks(deckRows) {
    decksRef.current = deckRows;
    setDecks(deckRows);
    applyGenerated(genRowsRef.current, deckRows);
  }
  /* A share code in the address, held until the receive screen has finished
     with it. Read once at startup and the address cleared, so a reload does
     not re-run it — but also kept in storage (lib/pendingShare), because
     signing in reloads the page: Google sign-in comes back to the home
     address, and an email confirmation link opens a new tab. Either used to
     lose the deck a friend had sent. */
  const [shareCode, setShareCodeState] = useState(() => {
    const code = deckCodeFromLocation();
    if (code) {
      window.history.replaceState(null, "", "/");
      rememberShare(code);
      return code;
    }
    return pendingShare();
  });
  /* Answered (added, skipped, or a featured deck opened): forgotten. */
  function setShareCode(code) {
    if (!code) forgetShare();
    setShareCodeState(code);
  }
  /* A friend link (/f/<code>, migration 0080): read and kept the same way,
     and used once they are signed in and the app has loaded. */
  const [friendCode, setFriendCode] = useState(() => {
    const code = friendCodeFromPath(window.location.pathname);
    if (code) {
      window.history.replaceState(null, "", "/");
      rememberFriend(code);
      return code;
    }
    return pendingFriend();
  });
  const [dataLoading, setDataLoading] = useState(true);
  /* Reports of theirs that have been resolved (ui/ReportResolved). Asked
     once per opening of the app, after the data is in. */
  const [resolvedReports, setResolvedReports] = useState(null);
  /* Notes launch: once per account on this device, after the app is up. */
  const [notesLaunchOn, setNotesLaunchOn] = useState(false);
  /* "New" beside Notes: the launch week, and only until this person opens
     Notes. Opening the tab is what clears it, including a visit that starts
     there. */
  const [notesNew, setNotesNew] = useState(false);
  useEffect(() => {
    if (!user?.id) { setNotesNew(false); return; }
    if (view === V.NOTES) {
      markNotesOpened(user.id);
      setNotesNew(false);
      return;
    }
    setNotesNew(notesNewOn(user.id));
    const left = NOTES_NEW_UNTIL - Date.now();
    if (left <= 0) return;
    const t = setTimeout(() => setNotesNew(false), left);
    return () => clearTimeout(t);
  }, [user?.id, view]);
  const askedResolved = useRef(false);
  /* Set when the sign-in snapshot could not be fetched. Without this the
     effect had no catch at all, so a throw left the app on "Loading your
     progress…" for ever. */
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Theme is the one thing still read locally, so the page doesn't paint the
  // wrong colour for a frame while auth resolves.
  const [theme, setTheme] = useState(() => themeStore.get());
  const [customColor, setCustomColor] = useState(() => readCustomColor());

  /* The app rendered, so whatever reload may have happened worked. Clearing
     the guard here rather than never means a tab left open across two
     deploys recovers from the second as well as the first. */
  useEffect(() => { chunkLoadedOk(); }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    themeStore.set(theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (theme === "custom" && customColor) {
      applyThemeColor(customColor);
      if (meta) meta.content = customColor;
    } else {
      clearThemeColor();
      if (themeLight(theme)) document.documentElement.setAttribute("data-field", "light");
      if (meta) meta.content = themeField(theme);
    }
  }, [theme, customColor]);

  function chooseCustom(hex) {
    const v = normalizeHex(hex);
    if (!v) return;
    writeCustomColor(v);
    setCustomColor(v);
    setTheme("custom");
  }

  function resetCustom() {
    clearCustomColor();
    setCustomColor("");
    setTheme("light");
  }

  /* Everything loadAll returns, onto the screen. Shared by sign-in and by
     pull-to-refresh, so a refresh cannot miss something the first load set. */
  function applySnapshot(d) {
    genAtRef.current = d.generatedAt ?? null;
    setPStats(d.pStats);
    setSrCards(d.srCards);
    setBookmarks(d.bookmarks);
    setStreak(liveStreak(d.streak));
    setActivity(d.activity);
    setDailyGoal(d.dailyGoal);
    applyStudySeconds(d);
    setDisplayName(d.displayName || "");
    setAvatarV(d.avatarV ?? null);
    setAnnouncements(d.announcements ?? []);
    setAnnSeenAt(d.announcementsSeenAt ?? null);
    setNameChosen(d.nameChosen !== false);
    setShowOnLeaderboard(d.showOnLeaderboard !== false);
    setMarketingOptIn(d.marketingOptIn);
    setStudyYear(d.studyYear);
    /* null: they could not be loaded this time — keep what is shown. */
    if (Array.isArray(d.sessions)) setSessions(d.sessions);
    if (d.notes && typeof d.notes === "object") setNotesHeld({ uid: user.id, map: d.notes });
    loadPrefs({ showAllOptions: d.showAllOptions, hideOptions: d.hideOptions, showSource: d.showSource, showLive: d.showLive, introSeen: d.introSeen }, patch => remote.profile(user.id, patch));
    // Before the questions, so the pool is only rebuilt with both in hand.
    setQuestionEdits(d.questionEdits);
    featuredRef.current = d.featured ?? featuredRef.current;
    setFeatured(featuredRef.current);
    applyDecks(d.decks ?? []);
    applyGenerated(d.generated, d.decks ?? []);
  }

  /* A snapshot that carries study seconds is the base. One that does not
     (a copy saved before the column existed) is ignored, and any time
     studied since this open is added on top once a real base arrives. */
  function applyStudySeconds(d) {
    const has = typeof d.studySeconds === "number" && Number.isFinite(d.studySeconds);
    if (!studyTrusted.current) {
      if (!has) return;
      const extra = studyPending.current;
      studyPending.current = 0;
      studyTrusted.current = true;
      studyTotal.current = d.studySeconds + extra;
      setStudySeconds(studyTotal.current);
      setStudyReady(true);
      if (extra > 0 && user?.id) {
        remote.studyTime(user.id, studyTotal.current);
        remote.studyDay(user.id, extra);
      }
      return;
    }
    if (has && d.studySeconds > studyTotal.current) {
      studyTotal.current = d.studySeconds;
      setStudySeconds(studyTotal.current);
    }
  }

  function addStudySeconds(n) {
    const add = Math.round(Number(n) || 0);
    if (add < 1) return;
    if (!studyTrusted.current) {
      studyPending.current += add;
      studyTotal.current = studyPending.current;
      setStudySeconds(studyTotal.current);
      return;
    }
    studyTotal.current += add;
    setStudySeconds(studyTotal.current);
    if (user?.id) {
      remote.studyTime(user.id, studyTotal.current);
      remote.studyDay(user.id, add);
    }
  }

  /* Pull-to-refresh on a phone: the same fetch, without the loading screen.
     Writes still queued go first, so a refresh never shows them undone. A
     failure leaves what is on screen alone. */
  async function refreshData() {
    if (!user?.id) return false;
    lastLoadAt.current = Date.now();
    try {
      const d = await withTimeout(fetchFresh(user.id), LOAD_TIMEOUT);
      applySnapshot(d);
      retryIfStale(d.featured);
      applyFeaturedLater(d);
      sourceRef.current = "server";
      setOnline(true);
      setLoadError(null);
      setDataLoading(false);
      return true;
    } catch {
      /* Offline, say: nothing is replaced. */
      if (typeof navigator !== "undefined" && navigator.onLine === false) setOnline(false);
      return false;
    }
  }

  /* From the server, with the writes it may not have yet laid back on —
     everything still queued, and anything sent while this was in flight
     (lib/overlay). Without that, an answer given offline showed as undone
     until the next load, and answering again counted from the old total. */
  /* The queue drains alongside the load, not before it: a long queue, or a
     slow write, held every load behind it (15 to 90 s on some phones,
     2026-11-10), which the app then reported as being offline. Every op
     overlays absolute values, so one sent during the load is laid over it
     either way — except new questions (generated-add), which the overlay
     cannot rebuild, so a queue holding those still goes first. */
  async function fetchFresh(uid) {
    const since = Date.now();
    const queued = pendingOps();
    const flush = flushQueue().catch(() => {}).then(() => mark("flush"));
    if (queued.some(op => op.kind === "generated-add")) await flush;
    const d = await loadAll(uid);
    return overlayOps(d, [...queued, ...pendingOps(since)].sort((a, b) => (a.at ?? 0) - (b.at ?? 0)));
  }

  /* A link to a featured deck has nothing to add: it is already on
     everyone's list. Straight to it, instead of a copy that would stop
     following it. */
  useEffect(() => {
    if (!shareCode || dataLoading) return;
    const r = featured.roots.find(x => x.shareCode === shareCode);
    if (!r) return;
    if (r.hidden) hideFeatured(r.id, false);
    setOpenDeckId(r.top ?? r.id);
    setView(V.STUDY);
    setShareCode(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareCode, dataLoading, featured]);

  /* Copies of a featured deck are replaced by it, without asking (Rafil,
     2026-10-18). People who were sent Jacob's deck before it was featured
     had a copy that stopped following him; on their first load of this
     version the copy goes and the live deck takes its place. Progress on
     those questions moves across, and questions they added to the copy
     themselves stay (switch_to_featured, migration 0014). Once per copy per
     load; a failure leaves the copy alone and tries again next time. A
     hidden featured deck is left be — they would lose the copy and see
     nothing. */
  const switchedRef = useRef(new Set());
  useEffect(() => {
    if (dataLoading) return;
    const todo = featured.roots.filter(r => r.copyId && !r.hidden && !switchedRef.current.has(r.copyId));
    if (!todo.length) return;
    todo.forEach(r => switchedRef.current.add(r.copyId));
    (async () => {
      let moved = false;
      for (const r of todo) {
        try { if (await remote.switchToFeatured(r.copyId)) moved = true; } catch { /* next load */ }
      }
      if (moved) await refreshData();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featured, dataLoading]);

  // Pull the snapshot once per signed-in user. Depend on user.id — not the
  // user object — so a tab-focus token refresh doesn't remount the whole app
  // and wipe an in-progress practice session.
  /* Where what is on screen came from: null until this account's data is
     applied, then "device" (the offline copy) or "server". */
  const sourceRef = useRef(null);
  /* When the server was last asked for everything (refreshData), for the
     refresh on focus below. */
  const lastLoadAt = useRef(Date.now());
  const userIdRef = useRef(null);
  userIdRef.current = user?.id ?? null;

  /*
   * Offline (2026-10-19): the device's copy first, then the server.
   *
   * The copy (lib/offlineStore) is everything below as it was when you last
   * used the app here, so it opens at once — no "Loading your progress…" —
   * and opens at all with no connection. The server is then asked in the
   * background and replaces it when it answers. If it does not, you carry on
   * from the copy, marked offline, and what you do waits in the write queue.
   *
   * With no copy (a first sign-in on this device) it is the server or the
   * retry screen, as it always was.
   */
  useEffect(() => {
    if (!user?.id || recovering) { setDataLoading(false); return; }
    let cancelled = false;
    sourceRef.current = null;
    studyTrusted.current = false;
    studyPending.current = 0;
    studyTotal.current = 0;
    setStudySeconds(0);
    setStudyReady(false);
    setDataLoading(true);
    setLoadError(null);
    setQueueOwner(user.id);
    (async () => {
      await loadDecks();
      const cached = await readSnapshot(user.id);
      if (cached?.data?.featured?.lite) {
        cached.data = { ...cached.data, featured: await hydrateFeatured(cached.data.featured) };
      }
      if (cancelled) return;
      if (cached) {
        applySnapshot(overlayOps(cached.data, pendingOps()));
        sourceRef.current = "device";
        mark("data");
        setDataLoading(false);
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        setOnline(false);
        if (!cached) { setLoadError("offline"); setDataLoading(false); }
        return;
      }
      /* Said at once if the server cannot be reached, while the load below
         takes its time to fail. */
      probe(SUPABASE_URL).then(ok => {
        if (ok || cancelled || sourceRef.current === "server") return;
        setOnline(false);
        /* No copy to show: say so now rather than after the load's timeout.
           The load carries on, and replaces this if it gets through. */
        if (!cached) { setLoadError("offline"); setDataLoading(false); }
      });
      try {
        const d = await withTimeout(fetchFresh(user.id), cached ? LOAD_TIMEOUT : FIRST_LOAD_TIMEOUT);
        if (cancelled) return;
        if (!cached) mark("data");
        applySnapshot(d);
        retryIfStale(d.featured);
        applyFeaturedLater(d, () => !cancelled);
        sourceRef.current = "server";
        setOnline(true);
        setLoadError(null);
        setDataLoading(false);
        /* Ask the browser not to clear the offline copy to free up space.
           Granted or refused without a prompt in Chrome and Safari. */
        try { navigator.storage?.persist?.().catch(() => {}); } catch { /* unsupported */ }
      } catch (e) {
        if (cancelled) return;
        /* Nothing is applied on this path, so the pool keeps whatever it had
           rather than being replaced with the empty results of a failed
           fetch. A slow or failed load is not being offline: only if the
           server cannot be reached at all is it called that — otherwise
           Admin and everything server-only was shut off on a good network. */
        const reachable = await probe(SUPABASE_URL);
        if (cancelled) return;
        if (!reachable) setOnline(false);
        /* Reachable with the device's copy on screen: try again shortly,
           without the loading screen (offline is retried by the timer). */
        else if (cached) setTimeout(() => { if (!cancelled) refreshData(); }, 3000);
        if (cached) return;
        setLoadError(prev => (prev === "offline" ? prev : e?.message || "Could not reach the server."));
        setDataLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id, recovering, reloadKey]);

  /* The device's copy, kept up to date with what is on screen — after every
     change, every write, and as the page is put away (a phone may never come
     back to it). Only once this account's own data is on screen, so one
     account's state is never saved under another's name. */
  const snapshotRef = useRef(null);
  /* Server time of the last full or delta read of your own questions
     (lib/remote loadGenerated), kept with the device copy. */
  const genAtRef = useRef(null);
  snapshotRef.current = () => ({
    pStats, srCards, bookmarks, notes, activity, streak, dailyGoal, displayName, avatarV,
    announcements, announcementsSeenAt: annSeenAt, nameChosen, showOnLeaderboard, marketingOptIn, studyYear,
    ...(studyTrusted.current ? { studySeconds: studyTotal.current } : {}),
    showAllOptions: getPrefs().showAllOptions, hideOptions: getPrefs().hideOptions, showSource: getPrefs().showSource, showLive: getPrefs().showLive, introSeen: getPrefs().introSeen,
    generated: genRowsRef.current, generatedAt: genAtRef.current, questionEdits: getQuestionEdits(),
    decks: decksRef.current, featured: liteFeatured(featuredRef.current), sessions,
  });
  const saveTimer = useRef(null);
  function saveSoon(delay = 8000) {
    clearTimeout(saveTimer.current);
    const uid = userIdRef.current;
    saveTimer.current = setTimeout(() => {
      if (!uid || uid !== userIdRef.current || !sourceRef.current) return;
      saveSnapshot(uid, snapshotRef.current());
    }, delay);
  }
  useEffect(() => {
    if (!user?.id || dataLoading || loadError || !sourceRef.current) return;
    saveSoon();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, dataLoading, loadError, pStats, srCards, bookmarks, notes, activity, streak, dailyGoal, displayName, avatarV,
    announcements, annSeenAt, nameChosen, showOnLeaderboard, marketingOptIn, studyYear, studySeconds, generated, decks, featured, sessions]);
  useEffect(() => {
    if (!user?.id) return;
    const off = onWrite(() => saveSoon(8000));
    const now = () => {
      const uid = userIdRef.current;
      if (uid && sourceRef.current) saveSnapshot(uid, snapshotRef.current());
    };
    const onHide = () => { if (document.visibilityState === "hidden") now(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", now);
    return () => {
      off();
      clearTimeout(saveTimer.current);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", now);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  /* Question images, kept on the device once the server has answered
     (lib/questionImage): your own questions', and a ready-made deck's only
     where you have answered something in it (2026-11-22). Keeping every
     ready-made image on every device was 50 MB a student once Year 3's
     859 came, and took Supabase past its monthly egress in a day. Any other
     image is fetched, and kept, when its question is first shown. */
  useEffect(() => {
    if (!user?.id || dataLoading || sourceRef.current !== "server") return;
    const t = setTimeout(() => {
      const studied = new Set(QUESTIONS.filter(q => pStatsRef.current[q.id]?.total > 0).map(q => q.leaf));
      keepImagesOffline(QUESTIONS
        .filter(q => !q.featured || studied.has(q.leaf))
        .flatMap(q => [q.img, ...noteImages(q.topic?.body)])
        .filter(p => typeof p === "string" && p));
    }, 4000);
    return () => clearTimeout(t);
  }, [user?.id, dataLoading, generated, featured]);

  /* Timings of this load (lib/loadTiming), sent once the first screen is
     drawn — the frame after, so "shown" includes the paint. */
  useEffect(() => {
    if (!user?.id || dataLoading || loadError) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(report));
    return () => cancelAnimationFrame(id);
  }, [user?.id, dataLoading, loadError]);

  // ── Decks ─────────────────────────────────────────────────────────────
  // Optimistic like everything else. Creating waits for the id.
  async function createDeck(name, parentId = null) {
    /* At the end of its parent: order is manual, and a new deck turning up in
       the middle of a list you arranged would be moving your things for you. */
    const position = nextPosition(decksRef.current, parentId);
    const row = await remote.createDeck(user.id, name, parentId, position);
    const d = { id: row.id, name, parentId, position, shareCode: row.share_code, createdAt: row.created_at };
    /* decksRef, not the render's decks: a batch makes several decks between
       renders, and building on the stale list dropped all but the last. */
    applyDecks([...decksRef.current, d]);
    return d;
  }
  /* Each change below offers an undo (lib/undo, ui/UndoToast). `quiet`
     is for changes nobody chose as such — naming a deck that was made a
     moment ago, or throwing it away unnamed. */
  function renameDeck(id, name, { quiet = false } = {}) {
    const before = decksRef.current.find(d => d.id === id)?.name;
    applyDecks(decksRef.current.map(d => d.id === id ? { ...d, name } : d));
    remote.updateDeck(id, { name });
    if (!quiet && before != null && before !== name) {
      offerUndo({ label: `Renamed to “${name}”`, undo: () => renameDeck(id, before, { quiet: true }) });
    }
  }
  /* Deleting a deck deletes what is under it — its sub-decks and their
     questions — the way a deck does. The database cascades; the pool is
     pruned here so nothing lingers until the next load. */
  /* Gone from the screen at once; gone from the server only when the undo
     has passed, so undoing is putting the rows back, nothing more. */
  function deleteDeck(id, { quiet = false } = {}) {
    const all = decksRef.current;
    const gone = new Set();
    (function collect(x) { gone.add(x); all.filter(d => d.parentId === x).forEach(d => collect(d.id)); })(id);
    const name = all.find(d => d.id === id)?.name ?? "deck";
    const removedDecks = all.filter(d => gone.has(d.id));
    const removedRows = genRowsRef.current.filter(r => gone.has(r.deckId));
    const keptDecks = all.filter(d => !gone.has(d.id));
    const keptRows = genRowsRef.current.filter(r => !gone.has(r.deckId));
    decksRef.current = keptDecks;
    setDecks(keptDecks);
    applyGenerated(keptRows, keptDecks);
    if (quiet) { remote.deleteDeck(id); return; }
    offerUndo({
      label: `Deleted “${name}”`,
      commit: () => remote.deleteDeck(id),
      undo: () => {
        const back = [...decksRef.current, ...removedDecks];
        decksRef.current = back;
        setDecks(back);
        applyGenerated([...genRowsRef.current, ...removedRows], back);
      },
    });
  }
  /* Copy bank topics into a deck: each becomes a sub-deck holding copies of
     the topic's questions — yours, with fresh ids, like an import. */
  /* Put a deck under parentId (null: the top level), just before sibling
     beforeId (null: at the end). Refused if the target is the deck itself or
     under it. Usually one write — see lib/deckOrder.js. Reads decksRef, not
     the render's decks, so two moves in quick succession build on each other. */
  function moveDeck(id, parentId = null, beforeId = null) {
    const prev = decksRef.current;
    /* Into a ready-made deck (yours stays yours, inside it), or under one
       of their headings ("Year 2" — there is no deck behind it, so yours
       stays at the top and remembers the heading: shelf). Their decks are
       not yours to renumber, so yours goes after them, in one write. */
    const feat = featuredRef.current.decks;
    const own = parentId && prev.some(d => d.id === parentId);
    const host = parentId && !own ? feat.find(d => d.id === parentId) : null;
    if (parentId && !own && !host) return false;
    const moving = prev.find(d => d.id === id);
    let r;
    if (host) {
      const drawn = shelve(prev, feat);
      const sibs = [...drawn, ...feat].filter(d => d.parentId === parentId && d.id !== id);
      const position = (sibs.length ? Math.max(...sibs.map(d => d.position ?? 0)) : 0) + 1024;
      const patch = { parent_id: host.folder ? null : parentId, position, shelf: host.folder ? host.name : null };
      r = {
        decks: prev.map(d => (d.id === id ? { ...d, parentId: patch.parent_id, position, shelf: patch.shelf } : d)),
        changes: [{ id, patch }],
      };
    } else {
      r = moveDeckTo(prev, id, parentId ?? null, beforeId ?? null);
      /* Out from under a heading: it is no longer filed there. */
      if (r && moving?.shelf) {
        const c = r.changes.find(x => x.id === id) ?? (r.changes.push({ id, patch: {} }), r.changes[r.changes.length - 1]);
        c.patch = { ...c.patch, shelf: null };
        r.decks = r.decks.map(d => (d.id === id ? { ...d, shelf: null } : d));
      }
    }
    if (!r || r.changes.length === 0) return false;
    applyDecks(r.decks);
    for (const c of r.changes) remote.updateDeck(c.id, c.patch);
    /* Undone by writing back what each changed row held before. */
    const was = r.changes.map(c => {
      const d = prev.find(x => x.id === c.id);
      return { id: c.id, parentId: d?.parentId ?? null, position: d?.position ?? null, shelf: d?.shelf ?? null };
    });
    const name = prev.find(d => d.id === id)?.name ?? "deck";
    const into = parentId ? (prev.find(d => d.id === parentId) ?? host)?.name : null;
    const movedParent = (prev.find(d => d.id === id)?.parentId ?? null) !== (parentId ?? null);
    offerUndo({
      label: movedParent ? `Moved “${name}” ${into ? `into “${into}”` : "to the top"}` : `Moved “${name}”`,
      undo: () => {
        applyDecks(decksRef.current.map(d => {
          const w = was.find(x => x.id === d.id);
          return w ? { ...d, parentId: w.parentId, position: w.position, shelf: w.shelf } : d;
        }));
        for (const w of was) remote.updateDeck(w.id, { parent_id: w.parentId, position: w.position, shelf: w.shelf });
      },
    });
    return true;
  }
  /* Questions, one or many (the question manager). Like decks: gone from the
     screen at once, from the server once the undo has passed. */
  function deleteQuestions(ids) {
    const gone = new Set(ids);
    const removed = genRowsRef.current.filter(r => gone.has(r.id));
    if (!removed.length) return;
    applyGenerated(genRowsRef.current.filter(r => !gone.has(r.id)));
    offerUndo({
      label: removed.length === 1 ? "Deleted a question" : `Deleted ${removed.length} questions`,
      commit: () => removed.forEach(r => remote.removeGenerated(user.id, r.id)),
      undo: () => applyGenerated([...genRowsRef.current, ...removed].sort((a, b) => a.id - b.id)),
    });
  }
  /* Moves are saved at once and undone by moving each back. */
  function moveQuestions(ids, deckId, { quiet = false } = {}) {
    const moving = new Set(ids);
    const was = new Map(genRowsRef.current.filter(r => moving.has(r.id)).map(r => [r.id, r.deckId]));
    if (!was.size) return;
    const rows = genRowsRef.current.map(r => (moving.has(r.id) ? { ...r, deckId } : r));
    applyGenerated(rows);
    for (const r of rows) if (moving.has(r.id)) remote.moveGenerated(user.id, r, deckId);
    if (quiet) return;
    const to = decksRef.current.find(d => d.id === deckId)?.name ?? "deck";
    offerUndo({
      label: was.size === 1 ? `Moved a question to “${to}”` : `Moved ${was.size} questions to “${to}”`,
      undo: () => {
        const back = genRowsRef.current.map(r => (was.has(r.id) ? { ...r, deckId: was.get(r.id) } : r));
        applyGenerated(back);
        for (const r of back) if (was.has(r.id)) remote.moveGenerated(user.id, r, r.deckId);
      },
    });
  }
  const deleteQuestion = id => deleteQuestions([id]);
  const moveQuestion = (id, deckId) => moveQuestions([id], deckId);
  /* Uploaded questions into one of your own decks (ui/UploadQuestions). */
  async function addQuestions(deckId, payloads) {
    /* null: offline, so they're queued on this device and added when the
       connection is back — not a failure, and not to be retried. */
    const ids = await remote.addGenerated(user.id, payloads, deckId);
    if (ids) await refreshData();
    return ids;
  }
  const deckActions = { createDeck, renameDeck, deleteDeck, moveDeck, deleteQuestion, moveQuestion, deleteQuestions, moveQuestions, addQuestions };

  /* The launch popup waits for this, so a resolved report keeps the visit
     instead of both appearing. */
  const [reportsChecked, setReportsChecked] = useState(false);
  useEffect(() => {
    if (!user || dataLoading || askedResolved.current) return;
    askedResolved.current = true;
    fetchResolvedReports().then(
      rows => { if (rows?.length) setResolvedReports(rows); setReportsChecked(true); },
      () => setReportsChecked(true),
    );
  }, [user, dataLoading]);
  /* Seen whichever way it was closed, so it shows once. If the write fails
     it shows again next time, which is the better way to be wrong. */
  function closeResolved() {
    const ids = (resolvedReports ?? []).map(r => r.questionId);
    setResolvedReports(null);
    if (ids.length) markReportsSeen(ids).catch(() => {});
  }
  /* One popup a visit: not over a session, the name or year prompts, the
     welcome reveal, or a nudge card already up. Held back, it waits for the
     next opening of the app, since it is only marked seen once shown. */
  const blockedResolved = practiceSessionActive || !nameChosen || studyYear === null || reveal
    || (isGoogleUser(user) && marketingOptIn === null);
  useEffect(() => {
    if (resolvedReports && !blockedResolved && document.querySelector(".nudge")) setResolvedReports(null);
  }, [resolvedReports, blockedResolved]);

  /* Straight into a session on these questions (see PracticeMode.startWith). */
  function practise(ids, limit = null) {
    if (!ids?.length) return;
    setLaunchFilter({ deck: "All", cat: "All" });
    setStudyScope("all");
    setAutoStart({ ids, limit });
    setStartNonce(n => n + 1);
    go(V.STUDY);
  }

  /* Test yourself, from a note. The deck is already chosen; How much? is the
     same screen Study uses, so a lecture is not one sitting. No questions
     in the deck: nowhere to send them, as with practise(). */
  function practiseDeck(deckId) {
    if (!deckId || !QUESTIONS.some(q => q.path?.some(p => p.id === deckId))) return;
    setLaunchFilter({ deck: "All", cat: "All" });
    setStudyScope("all");
    setAutoStart({ deckId });
    setStartNonce(n => n + 1);
    go(V.STUDY);
  }

  useEffect(() => {
    if (!user) return;
    /* Not wrapped in chunk(): these run in the background with nobody
       waiting, and a stale one must not reload the page out from under
       somebody mid-sentence. The reload belongs to the press that needs the
       chunk now. Swallowed so a failure is not an unhandled rejection. */
    const warm = () => {
      const quiet = () => {};
      import("./modes/PracticeMode").catch(quiet);
      import("./views/StatsView").catch(quiet);
      import("./views/LeaderboardView").catch(quiet);
      import("./views/ProfileView").catch(quiet);
      import("./views/GenerateMode").catch(quiet);
      import("./views/AnnouncementsView").catch(quiet);
      import("./views/StudyNotesView").catch(quiet);
      import("./lib/notesCache").then(m => m.warmNotes(user.id)).catch(quiet);
    };
    const ric = window.requestIdleCallback;
    const id = ric ? ric(warm, { timeout: 3000 }) : setTimeout(warm, 1500);
    return () => (ric ? window.cancelIdleCallback(id) : clearTimeout(id));
  }, [user]);

  /* A tab that was open while the network went out gets a chance to catch up.
     Offline, it also keeps trying — every 20 seconds, and at once when the
     browser says the network is back or the app is brought forward — and a
     load that works sends what was queued, brings in anything new, and takes
     the offline bar away. */
  const online = useOnline();
  /* Opening a friend's link makes you friends, then offers their board.
     A failure that is not about the link (offline, a timeout) keeps the code
     to try again on the next load. */
  useEffect(() => {
    if (!user || dataLoading || !friendCode || !online) return;
    let cancelled = false;
    (async () => {
      try {
        const { name } = await addFriend(friendCode);
        if (cancelled) return;
        forgetFriend(); setFriendCode(null);
        const first = String(name || "").trim().split(/\s+/)[0] || "your friend";
        const see = await confirm({
          title: `You and ${first} are friends`,
          body: "You’ll each see the other on the Friends leaderboard.",
          action: "See the board",
          cancel: "Later",
        });
        if (see) {
          try { localStorage.setItem("lb-year", "friends"); } catch { /* storage refused */ }
          go(V.LEADERBOARD);
        }
      } catch (e) {
        if (cancelled || !e?.reason) return;
        forgetFriend(); setFriendCode(null);
        await confirm(e.reason === "own"
          ? { title: "That’s your own friend link", body: "Send it to friends. When they open it, you’ll be friends.", action: "OK", cancel: null }
          : { title: "That friend link doesn’t work", body: "Ask your friend to send it again.", action: "OK", cancel: null });
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, dataLoading, friendCode, online]);
  /* Woken up (2026-10-29). Most people leave the app open and put the
     phone to sleep, so coming back after a while is the usual way in, not
     a fresh load: queued writes go, the sign-in token is renewed if it ran
     out while asleep, and everything is fetched again quietly — new due
     cards, today's streak, edits to the featured decks (their download is
     skipped when the version has not changed). Not in the middle of a
     practice session, which is left exactly as it was. */
  const hiddenAtRef = useRef(null);
  const sessionActiveRef = useRef(false);
  sessionActiveRef.current = practiceSessionActive;
  useEffect(() => {
    if (!user) return;
    const onBack = () => {
      if (document.visibilityState === "hidden") { hiddenAtRef.current = Date.now(); return; }
      if (document.visibilityState !== "visible") return;
      const away = hiddenAtRef.current ? Date.now() - hiddenAtRef.current : 0;
      hiddenAtRef.current = null;
      if (!online) { refreshData(); return; }
      if (away >= WAKE_REFRESH_MS && !sessionActiveRef.current) {
        supabase.auth.getSession().catch(() => {}).then(() => refreshData());
      } else {
        flushQueue();
      }
    };
    /* Two windows side by side are both visible, so going back to one
       never fires visibilitychange: on focus too, a quiet refresh when the
       last was a minute or more ago (Jacob, 2026-11-22: a deck made through
       the connector never reached his other window). */
    const onFocus = () => {
      if (!online || sessionActiveRef.current) return;
      if (Date.now() - lastLoadAt.current >= WAKE_REFRESH_MS) refreshData();
    };
    const onOffline = () => setOnline(false);
    document.addEventListener("visibilitychange", onBack);
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onBack);
    window.addEventListener("offline", onOffline);
    const tick = online ? null : setInterval(async () => {
      if (document.visibilityState !== "visible" || navigator.onLine === false) return;
      if (await probe(SUPABASE_URL)) refreshData();
    }, 20000);
    return () => {
      document.removeEventListener("visibilitychange", onBack);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onBack);
      window.removeEventListener("offline", onOffline);
      if (tick) clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, online]);

  /** Every answer counts once toward today's activity and the streak. */
  function countStudied() {
    const day = todayKey();
    setActivity(prev => {
      const next = { ...prev, [day]: (prev[day] || 0) + 1 };
      remote.activity(user.id, day, next[day]);
      return next;
    });
    setStreak(prev => {
      const next = nextStreak(prev);
      if (next !== prev) remote.streak(user.id, next);
      return next;
    });
  }

  /**
   * Every answer both records the attempt and schedules the question.
   *
   * There is no separate flashcard rating any more, so the quality comes from
   * the answer itself: right is a Good, wrong is an Again. That keeps the SM-2
   * engine — questions still resurface before you forget them — without asking
   * anyone to grade their own recall on a four-point scale.
   */
  function recordAnswer(id, correct, optionText, ms) {
    /* Skips (marked wrong for leaving them) are not answers, so not logged. */
    if (typeof optionText === "string") {
      const t = Number.isFinite(ms) ? Math.min(3600000, Math.max(0, Math.round(ms))) : null;
      remote.answer(user.id, id, correct, t);
    }
    /* Which option, for how other people answered. Only the first time this
       person has ever answered it: a second go, after the explanation, would
       pile onto the right answer. Skips have no pick. */
    if (typeof optionText === "string" && !(pStats[id]?.total > 0)) remote.pick(user.id, id, optionText);
    setPStats(prev => {
      const s = prev[id] || { correct: 0, total: 0 };
      const row = { correct: s.correct + (correct ? 1 : 0), total: s.total + 1 };
      remote.practice(user.id, id, row.correct, row.total);
      return { ...prev, [id]: row };
    });

    setSrCards(prev => {
      const card = sm2Review(prev[id], correct ? 3 : 1);
      remote.sr(user.id, id, card);
      return { ...prev, [id]: card };
    });

    countStudied();
  }

  function setNote(id, body) {
    remote.setNote(user.id, id, body);
    const uid = user.id;
    setNotesHeld(h => {
      const next = { ...(h.uid === uid ? h.map : {}) };
      if (body.trim()) next[id] = { body, at: new Date().toISOString() };
      else delete next[id];
      return { uid, map: next };
    });
  }
  const notesCtx = useMemo(() => ({ notes, setNote }), [notes]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggleBookmark(id) {
    setBookmarks(b => {
      const has = b.includes(id);
      if (has) remote.removeBookmark(user.id, id);
      else remote.addBookmark(user.id, id);
      return has ? b.filter(x => x !== id) : [...b, id];
    });
  }


  const [launchFilter, setLaunchFilter] = useState({ deck: "All", cat: "All" });
  const [studyScope, setStudyScope] = useState("all");

  // Scheduled reviews only. isDue() calls an unseen card due, which is right
  // for the study queue but told a brand-new account that 497 questions were
  // "ready to review" directly beneath "Seen: 0".
  const dueCount = useMemo(() => QUESTIONS.filter(q => isReviewDue(srCards[q.id])).length, [srCards]);

  /**
   * One door for every navigation, so the keyed wrapper always remounts.
   *
   * Every view but the dashboard is a chunk of its own, and the switch
   * animates whatever the arriving view renders — so a view that has not
   * been fetched animates its Suspense fallback, which has no band and no
   * sheet, and the real page drops into place when the chunk lands. That is
   * the first visit to each tab, every session. Warming them on idle helps
   * only if you wait, and the first thing anyone does is start tapping.
   *
   * So the view changes once its chunk is in hand. Already loaded, that is
   * a microtask and nothing is delayed; not loaded, the page you are on
   * stays put a moment longer instead of animating an empty one. The token
   * keeps a slow chunk from landing on top of a later tap.
   */
  const navToken = useRef(0);
  function go(next) {
    const chunk = CHUNK[next];
    if (!chunk) { setView(next); return; }
    const mine = ++navToken.current;
    /* If this load finds the tab out of date, `chunk` reloads the page;
       this says where to come back to. Cleared once the screen is here. */
    try { sessionStorage.setItem(RESUME_VIEW, next); } catch { /* storage refused */ }
    const arrive = () => {
      try { sessionStorage.removeItem(RESUME_VIEW); } catch { /* storage refused */ }
      if (navToken.current === mine) setView(next);
    };
    chunk().then(arrive, arrive);
  }

  /*
   * Switching views, without the screen ever being empty.
   *
   * A keyed swap unmounts the old view in the same frame the new one
   * mounts. Whatever the new view then did — fade, sweep, rise — it did
   * over a blank page, and it was the blank page that read as a flash.
   * No entrance animation can fix that, because the entrance is not the
   * problem: the hole in front of it is.
   *
   * So the old view stays. It is held, still and fully opaque, behind the
   * arriving one while that one comes up over it, and dropped only once
   * the new page covers it — which is not a moment you can see. Nothing
   * underneath is ever exposed, so there is nothing left to blink.
   *
   * `shown` is [leaving, current] through a switch, and [current] at rest.
   */
  const [leaving, setLeaving] = useState(null);
  const [shownFor, setShownFor] = useState(view);
  /* The roll waits for these. A class added on the node would be wiped the
     next time this renders, and the animation would restart mid-slide. */
  const [swapMeasured, setSwapMeasured] = useState(false);
  const [swapHold, setSwapHold] = useState(false);
  if (shownFor !== view) {
    /* Set during render rather than in an effect: an effect would let one
       frame of the new view paint alone before the old one was put behind
       it, which is the hole we are here to close. */
    setLeaving(shownFor);
    setShownFor(view);
  }
  useEffect(() => {
    if (leaving === null) return;
    const t = setTimeout(() => {
      /* The parked entrances restart if .is-entering simply comes off.
         Freeze the ones already painted; a row that mounts later still plays. */
      document.querySelectorAll(".view-swap.is-entering [data-in]").forEach(el => {
        el.style.animation = "none";
      });
      setLeaving(null);
    }, swapHoldMs());
    return () => clearTimeout(t);
  }, [leaving, view, swapMeasured]);

  const switching = leaving !== null && leaving !== view;
  /*
   * Where the wave ends up is set by the height of the band above it, and
   * that differs from view to view. The arriving sheet rises to its own
   * wave line, and if that line is higher than the one it is replacing all
   * is well — it covers the old sheet on the way past.
   *
   * If it is lower, the strip between the two lines belongs to the new
   * page's blue field, and the old sheet is still sitting in it. Being
   * behind and never moved, it stays white through the whole switch and
   * turns blue the instant the old page is dropped — the page changing
   * after the animation has finished.
   *
   * So the old sheet settles too, by exactly the difference between the
   * two band heights, which lands its wave on the same line as the new
   * one. Both waves arrive together, the strip above them is blue before
   * anything is dropped, and letting go of the old page changes nothing.
   * It has to be measured: no stylesheet knows the height of two bands.
   */
  const stackRef = useRef(null);
  /* The wheel scrolls the page from anywhere around it (Rafil, 2026-11-06).
     The page scrolls inside .app-main, so the strip between the sidebar and
     the content, and the empty sidebar, had nothing under the pointer to
     scroll: you had to move onto the content first. A wheel that nothing
     else would use now scrolls the page. Dialogs and a running session are
     left alone. */
  useEffect(() => {
    const canScroll = (el, dy) => {
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        if (n.classList?.contains("app-main")) return true;
        const oy = getComputedStyle(n).overflowY;
        if ((oy === "auto" || oy === "scroll") && n.scrollHeight > n.clientHeight + 1) {
          if (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0) return true;
        }
      }
      return false;
    };
    const onWheel = e => {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const t = e.target instanceof Element ? e.target : null;
      if (!t || !t.closest(".app-shell") || t.closest('[role="dialog"], .quiz-shell, .app-shell.is-session')) return;
      /* Study keeps one scroller, the deck list. The wheel used to move the
         page as well, so the list and the window fought and Continue this
         session slid away. Over the list, the browser scrolls it. Anywhere
         else on that screen, the same list moves and the page stays put. */
      const list = t.closest(".app-shell")?.querySelector(".setup-frame .topic-scroll:not(.is-plain)");
      if (list && !t.closest(".app-nav")) {
        if (t.closest(".topic-scroll")) return;
        const room = list.scrollHeight - list.clientHeight;
        if (room > 1) {
          const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * list.clientHeight : e.deltaY;
          const next = Math.min(room, Math.max(0, list.scrollTop + dy));
          if (next !== list.scrollTop) list.scrollTop = next;
          return;
        }
      }
      if (canScroll(t, e.deltaY)) return;
      const main = document.querySelector(".app-main");
      if (main) main.scrollBy({ top: e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * main.clientHeight : e.deltaY });
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, []);
  useLayoutEffect(() => {
    if (!switching) {
      setSwapMeasured(false);
      setSwapHold(false);
      return;
    }
    let done = false;
    const apply = (sync) => {
    if (done) return;
    const root = stackRef.current;
    const out = root?.querySelector(".view-swap.is-leaving");
    const arriving = root?.querySelector(".view-swap.is-entering");
    /*
     * Wait for the arriving view to exist, but only for that.
     *
     * `lazy` renders its fallback once even when the module is already in
     * hand — it needs a pass to read its own settled promise — and running
     * against that commit and stopping is what once left the old sheet
     * sitting where it was, to jump when the page was dropped. The fallback
     * is null, so a wrapper with no children at all is that commit, and the
     * observer below waits it out.
     *
     * A view that has rendered something but has no band is a different
     * thing — a study session has none — and waiting for one would never
     * end. That case falls through and is handled below.
     *
     * The roll does not start until this has run. The classes that play it
     * are rendered from swapMeasured, so the first frame already has the
     * measured distance. Starting at zero and correcting is a hitch.
     */
    if (!out || !arriving || !arriving.firstElementChild) return;
    done = true;

    const outBand = out.querySelector(".page-band");
    const inBand = arriving.querySelector(".page-band");
    const edgeOf = band => {
      const clip = band.closest(".page-band-clip") || band;
      const next = clip.nextElementSibling;
      return next ? next.getBoundingClientRect().top : band.getBoundingClientRect().bottom;
    };

    /*
     * Send the arriving view to the top, and hold the one leaving where it
     * was while that happens.
     *
     * Switching tabs never reset the scroller, so a new view opened at
     * whatever offset the last one was left at. Worse, the two views share
     * a grid cell, so the scroller stays as tall as the taller of them for
     * the length of the switch: leave a long list scrolled down for a short
     * page and the height collapses when the old view is dropped, the
     * browser clamps the offset, and the whole page jumps at the very end
     * of the animation. Measured at 1900px on a 3000px list.
     *
     * Resetting alone would drag the outgoing page up the screen with it,
     * so it is pushed back down by exactly what was taken off. It ends up
     * painted where it already was, and the page you are going to starts
     * at its top, which is where a tab should start.
     */
    const scroller = root.closest(".app-main");
    let hold = false;
    if (scroller && scroller.scrollTop > 0) {
      out.style.setProperty("--scroll-hold", `${-scroller.scrollTop}px`);
      hold = true;
      scroller.scrollTop = 0;
    } else {
      out.style.removeProperty("--scroll-hold");
    }

    /* A session has no band. The page roll needs both, and it needs the
       distance in place before the class that plays it is rendered. The
       wave tops, not the band heights: the waves are not all the same
       height, and an integer offsetHeight is up to a pixel off. */
    if (outBand && inBand) {
      const px = n => `${Math.round(n * 100) / 100}px`;
      out.style.setProperty("--band-delta", px(edgeOf(inBand) - edgeOf(outBand)));
      arriving.style.setProperty("--sheet-rise", `${Math.round(window.innerHeight)}px`);
    }
    /* The variables are on the nodes already. Publish the class in the same
       turn, before paint: a frame of the page at rest and then the roll
       starting is the stutter. The observer is past React's commit, so it
       has to flush itself. The layout effect's own setState is flushed
       before paint without that. */
    const publish = () => {
      setSwapHold(hold);
      setSwapMeasured(true);
    };
    try {
      if (sync) flushSync(publish);
      else publish();
    } catch { publish(); }
    };
    apply(false);
    if (done) return;
    /* Watched rather than polled: the band appears when React commits the
       real view, which is its own event, not a matter of time passing. */
    const seen = new MutationObserver(() => {
      apply(true);
      if (done) seen.disconnect();
    });
    if (stackRef.current) seen.observe(stackRef.current, { childList: true, subtree: true });
    return () => seen.disconnect();
  }, [switching, leaving, view]);

  /* After the measured render, so a re-render cannot wipe it first. The
     old sheet shows through as a wedge along the new wave, and views do
     not all use the same white. Borrowing the arriving colour makes that
     wedge the same paint. */
  useLayoutEffect(() => {
    if (!switching || !swapMeasured) return;
    const root = stackRef.current;
    const out = root?.querySelector(".view-swap.is-leaving .page-follow");
    const inn = root?.querySelector(".view-swap.is-entering .page-follow");
    if (!out || !inn) return;
    [...out.children].forEach((el, i) => {
      const ref = inn.children[i];
      if (!ref) return;
      el.style.backgroundColor = getComputedStyle(ref).backgroundColor;
      const path = el.querySelector("svg path");
      const refPath = ref.querySelector("svg path");
      if (path && refPath) path.setAttribute("fill", getComputedStyle(refPath).fill);
    });
  }, [switching, swapMeasured, leaving, view]);

  /* The outgoing page first and the arriving one second, so the arriving
     one paints in front: it closes over the page you were on, which sits
     still underneath until it is covered. Nothing is ever uncovered, so
     there is nothing that can flash. */
  const shown = switching ? [leaving, view] : [view];
  /* Both marks last exactly as long as the switch does. Nothing they turn
     on may outlive it: a stacking context would trap a modal's z-index
     inside the view, and a page held still would stop anything that mounts
     in it later — an expanded section, a deck's rows — from ever arriving. */

  async function handleNav(newView) {
    if (view === V.STUDY && newView !== V.STUDY && practiceSessionActive) {
      setPendingView(newView);
      return;
    }
    if (view === V.GENERATE && newView !== V.GENERATE && generateBusy) {
      const leave = await confirm({
        title: "Leave without saving?",
        body: "The questions you have not added to a deck will be lost.",
        action: "Leave",
        cancel: "Stay",
        danger: true,
      });
      if (!leave) return;
    }
    /* Study from the sidebar is always every question. A review started
       from Home sets the scope to Due, and it used to stay that way: the
       next visit to Study counted only due questions, with nothing on the
       deck list saying so. */
    if (newView === V.STUDY && view !== V.STUDY) {
      setStudyScope("all");
      setAutoStart(false);
    }
    go(newView);
  }

  /* Asked once per session. The answer only decides whether a nav item is
     drawn — every function behind it checks the admins table itself. The
     last answer is kept on the device (2026-11-24), so Admin is in the nav
     from the first paint instead of after a round trip queued behind the
     load; the server's answer then confirms or takes it away. An admin's
     Admin is warmed while the app is idle: its code and its data are ready
     before the first click. */
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    if (!user) { setIsAdmin(false); return; }
    const key = `rs-admin:${user.id}`;
    const apply = ok => {
      setIsAdmin(ok);
      setFeaturedAdmin(ok);
      try { if (ok) localStorage.setItem(key, "1"); else localStorage.removeItem(key); } catch { /* storage refused */ }
    };
    let kept = false;
    try { kept = localStorage.getItem(key) === "1"; } catch { /* storage refused */ }
    if (kept) { setIsAdmin(true); setFeaturedAdmin(true); }
    let cancelled = false;
    fetchIsAdmin().then(ok => { if (!cancelled) apply(ok); });
    return () => { cancelled = true; };
  }, [user]);
  useEffect(() => {
    if (!isAdmin || !user || !online) return;
    /* A plain import, like the other warm-ups: nobody is waiting on it. */
    const warm = () => { import("./views/AdminView").then(m => m.warmAdmin(user.id), () => {}); };
    const ric = window.requestIdleCallback;
    const id = ric ? ric(warm, { timeout: 2000 }) : setTimeout(warm, 800);
    return () => (ric ? window.cancelIdleCallback(id) : clearTimeout(id));
  }, [isAdmin, user, online]);

  /*
   * The sidebar is `display: none` through a session and comes back the
   * instant one ends — and being sticky, it is positioned, so it paints
   * above the session shell still sliding away beneath it. It arrived
   * fully formed on top of a transition in progress, which is the one
   * thing on this screen that had no animation at all.
   *
   * Marked for as long as it takes to come back, so the nav can be given
   * an arrival without every page load growing one.
   */
  const [navReturning, setNavReturning] = useState(false);
  const wasInSession = useRef(practiceSessionActive);
  useEffect(() => {
    const left = wasInSession.current && !practiceSessionActive;
    wasInSession.current = practiceSessionActive;
    if (!left) return;
    setNavReturning(true);
    const t = setTimeout(() => setNavReturning(false), VIEW_SWAP_MS);
    return () => clearTimeout(t);
  }, [practiceSessionActive]);

  /* Notes launch, once, for someone signed in. Same rules as the other
     popups: not during a session, and not on top of the name, year,
     welcome, marketing, or a resolved report. If this opening is already
     taken, it waits for the next one. Dismissing is what marks it seen. */
  const notesLaunchGate = useRef({});
  notesLaunchGate.current = {
    nameChosen, studyYear, reveal,
    marketing: isGoogleUser(user) && marketingOptIn === null,
    reports: (resolvedReports?.length ?? 0) > 0,
  };
  const notesLaunchTaken = useRef(false);
  const notesLaunchDecided = useRef(false);
  const notesLaunchUser = useRef(user?.id ?? null);
  useEffect(() => {
    const id = user?.id ?? null;
    if (notesLaunchUser.current === id) return;
    notesLaunchUser.current = id;
    notesLaunchDecided.current = false;
    notesLaunchTaken.current = false;
    setNotesLaunchOn(false);
  }, [user?.id]);
  useEffect(() => {
    if (practiceSessionActive || autoStart || (resolvedReports?.length ?? 0) > 0) {
      notesLaunchTaken.current = true;
      setNotesLaunchOn(false);
    }
  }, [practiceSessionActive, autoStart, resolvedReports]);
  useEffect(() => {
    if (!user?.id || dataLoading || !reportsChecked || notesLaunchDecided.current) return;
    if (notesLaunchSeen(user.id)) { notesLaunchDecided.current = true; return; }
    const t = setTimeout(() => {
      notesLaunchDecided.current = true;
      const g = notesLaunchGate.current;
      if (notesLaunchTaken.current || notesLaunchSeen(user.id)) return;
      if (!g.nameChosen || g.studyYear === null || g.reveal || g.marketing || g.reports) return;
      if (document.querySelector(".nudge, .update-note")) return;
      setNotesLaunchOn(true);
    }, 500);
    return () => clearTimeout(t);
  }, [user?.id, dataLoading, reportsChecked]);

  /* New means newer than when you last opened the panel — or, if you never
     have, than when your account was made, so a new account is not greeted
     by a backlog. */
  const annSince = annSeenAt ?? user?.created_at ?? null;
  /* Drafts never count; a post is new from when it was published. */
  const unreadAnnouncements = announcements.filter(a => a.published_at && (!annSince || a.published_at > annSince)).length;
  function openAnnouncements() {
    setAnnNewSince(annSince ?? "");   // "" — never looked: everything is new
    handleNav(V.NEWS);
    if (unreadAnnouncements > 0 && user?.id) {
      setAnnSeenAt(new Date().toISOString());
      markAnnouncementsSeen(user.id).then(setAnnSeenAt, () => {});
    }
    fetchAnnouncements().then(setAnnouncements, () => {});
  }
  async function postAnnouncement(post) {
    await adminPostAnnouncement(post);
    const list = await fetchAnnouncements();
    setAnnouncements(list);
    setAnnSeenAt(new Date().toISOString());
    if (user?.id) markAnnouncementsSeen(user.id).then(setAnnSeenAt, () => {});
  }
  async function updateAnnouncement(id, post) {
    await adminUpdateAnnouncement(id, post);
    setAnnouncements(await fetchAnnouncements());
  }
  async function setWelcomeAnnouncement(id) {
    await adminSetWelcome(id);
    setAnnouncements(await fetchAnnouncements());
  }
  async function publishAnnouncement(id, publish) {
    await adminSetAnnouncementPublished(id, publish);
    setAnnouncements(await fetchAnnouncements());
    if (publish && user?.id) markAnnouncementsSeen(user.id).then(setAnnSeenAt, () => {});
  }
  async function deleteAnnouncement(id) {
    await adminDeleteAnnouncement(id);
    setAnnouncements(list => list.filter(a => a.id !== id));
  }

  /* Who you are to the live strip in a session (lib/live). */
  setLiveMe(user?.id && !dataLoading ? {
    id: user.id, name: displayName || "Someone", avatar: avatarSrc(user.id, ownAvatar(avatarV)),
    year: studyYear ?? 0, show: showOnLeaderboard,
  } : null);

  const nav = {
    view, setView: handleNav, dueCount, isAdmin,
    /* My notes only gets its tab once you've written one (Rafil,
       2026-10-30); still shown while you're on it, so deleting your last
       note doesn't pull the page out from under you. */
    showNotes: true,
    notesNew,
    teaseSoon: TEASE_SOON,
    email: user?.email,
    displayName,
    avatar: avatarSrc(user?.id, ownAvatar(avatarV)),
    unreadAnnouncements,
    onOpenAnnouncements: openAnnouncements,
    onSignOut: signOut,
  };


  // Auth gates the whole app. `configured` is false when the Supabase env vars
  // are missing, in which case sign-in can't work at all and saying so beats
  // an empty login form that silently fails.
  if (!configured) {
    return (
      <div style={{ minHeight: "var(--app-vh)", display: "grid", placeItems: "center", padding: 32 }}>
        <div style={{ ...card, maxWidth: 460, textAlign: "center" }}>
          <div style={{ fontSize: 18, fontWeight: 600, color: C.text, marginBottom: 8 }}>Sign-in isn't configured</div>
          <div style={{ fontSize: 14.5, color: C.sub, lineHeight: 1.6 }}>
            Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, then reload.
          </div>
        </div>
      </div>
    );
  }

  // Before the loading gate on purpose: a recovery session makes `user` truthy,
  // which starts the data load, which used to replace this screen mid-flow.
  if (user && recovering) return <NewPasswordPage />;

  // Only block on the first auth/data bootstrap. Later token refreshes must
  // not tear down StudyMode — that was ending practice sessions on tab-away.
  if (user && loadError) {
    return (
      <div style={{ minHeight: "var(--app-vh)", display: "grid", placeItems: "center", padding: 24 }}>
        <div style={{ maxWidth: 340, textAlign: "center" }}>
          <p style={{ margin: 0, fontSize: 17, fontWeight: 600, color: "var(--c-on-field)" }}>
            {loadError === "offline" ? "You’re offline" : "Couldn’t load your work"}
          </p>
          <p style={{ margin: "8px 0 0", fontSize: 14.5, lineHeight: 1.5, color: "var(--c-on-field)", opacity: 0.75 }}>
            {loadError === "offline"
              ? "Open Resurface once with a connection on this device, and after that it works offline too."
              : "Nothing is lost — it’s all on the server. Check your connection and try again."}
          </p>
          <button
            type="button"
            onClick={() => setReloadKey(k => k + 1)}
            style={{
              marginTop: 20, background: "var(--c-field-object)", color: "var(--c-field-object-ink)",
              border: "none", borderRadius: "var(--r-pill)", padding: "11px 24px",
              fontFamily: "inherit", fontSize: 15, fontWeight: 600, cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (authLoading || (user && dataLoading)) {
    return (
      <div style={{ minHeight: "var(--app-vh)", display: "grid", placeItems: "center" }}>
        <div style={{ color: "var(--c-on-field)", fontSize: 15, fontWeight: 500, opacity: 0.9 }}>
          Loading your progress…
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage sentDeck={Boolean(shareCode)} sentFriend={Boolean(friendCode) && !shareCode} />;

  /* Before the app proper: somebody following a link is here to answer one
     question, and the nav behind it is noise until they have. After the data
     load, so adding a deck can apply straight into the pool rather than
     racing it. */
  if (shareCode && featured.roots.some(r => r.shareCode === shareCode)) return null;
  if (shareCode) {
    return (
      <ReceiveDeck
        code={shareCode}
        onSkip={() => setShareCode(null)}
        onAdded={async (id) => {
          const fresh = await loadAll(user.id);
          applyDecks(fresh.decks ?? []);
          applyGenerated(fresh.generated, fresh.decks ?? []);
          setOpenDeckId(id);
          /* A deck someone sent you is a deck to practise, not to file.
             Three to start (2026-11-16, was ten): most new accounts answer
             about three questions before leaving, so the first session ends
             on the results page instead of halfway through. The rest are in
             the deck, which is now open. */
          const ids = questionsInDeck(id).map(q => q.id);
          if (ids.length) practise(ids, 3);
          else setView(V.STUDY);
          setShareCode(null);
        }}
      />
    );
  }

  return (
    <ErrorBoundary>
    <NotesContext.Provider value={notesCtx}>
    <>
    {/* Asked once, after they are in, and only of the people whose name was
        made up from their email — anyone who used Google already has their
        own. Dismissing settles it: a prompt that keeps coming back is worse
        than the sign-up field it replaced. */}
    {/* Not over a session: someone who followed a friend's link is put
        straight into ten of its questions, and this used to cover the first. */}
    {!nameChosen && !practiceSessionActive && (
      <NamePrompt
        suggestion={displayName}
        onSave={(name, year) => {
          if (isNewAccount()) setReveal(true);
          setDisplayName(name);
          setNameChosen(true);
          if (year !== null) setStudyYear(year);
          remote.profile(user.id, { displayName: name, nameChosen: true, ...(year !== null ? { studyYear: year } : {}) });
        }}
      />
    )}
    {/* The year, once, for anyone not asked it in a pop-up above — accounts
        from before the question, and anyone who left it unchosen there. */}
    {studyYear === null && nameChosen && !(isGoogleUser(user) && marketingOptIn === null) && !practiceSessionActive && (
      <YearPrompt onAnswer={y => { setStudyYear(y); remote.profile(user.id, { studyYear: y }); }} />
    )}
    {reveal && welcomeNote && (
      <WelcomeReveal
        welcome={welcomeNote}
        actions={[welcomeStart]}
        onClose={() => setReveal(false)}
        onAction={a => { setReveal(false); a.run(); }}
      />
    )}
    {resolvedReports && !blockedResolved && (
      <ReportResolved
        reports={resolvedReports}
        canOpen={id => QUESTIONS.some(q => q.id === id)}
        onOpen={id => { closeResolved(); practise([id]); }}
        onClose={closeResolved}
      />
    )}
    {notesLaunchOn && nameChosen && studyYear !== null && !practiceSessionActive && !autoStart && !reveal
      && !(isGoogleUser(user) && marketingOptIn === null)
      && !(resolvedReports?.length && !blockedResolved) && !pendingView && (
      <NotesLaunch
        onOpen={() => { markNotesLaunchSeen(user.id); setNotesLaunchOn(false); go(V.NOTES); }}
        onClose={() => { markNotesLaunchSeen(user.id); setNotesLaunchOn(false); }}
      />
    )}
    <PullToRefresh onRefresh={refreshData} />
    <UndoToast />
    <UpdateNotice hold={practiceSessionActive} />
    {/* Off until the timings are settled (Rafil, 2026-10-26); every card can
        still be previewed in Admin > Popups. Flip NUDGES_LIVE to turn on. */}
    {NUDGES_LIVE && <NudgeCenter userId={user?.id} me={{ name: displayName, src: user ? avatarSrc(user.id, ownAvatar(avatarV)) : null }} ready={!dataLoading} sessionActive={practiceSessionActive}
      streak={streak} activity={activity} studyYear={studyYear}
      /* The session just finished, as the results page counts it. */
      lastSession={sessions.reduce((a, b) => (!a || String(b.updated_at) > String(a.updated_at) ? b : a), null)}
      answered={Object.values(pStats).reduce((a, x) => a + (Number(x?.total) || 0), 0)}
      onStudy={() => { setLaunchFilter({ deck: "All", cat: "All" }); setStudyScope("all"); setAutoStart(false); go(V.STUDY); }} />}
    {/* Admin > Popups' "Show over the app": stays up across pages until closed. */}
    {isAdmin && <PreviewHost render={(p, close) => {
      const C = { streak: StreakNudge, flames: FlamesNudge, leader: LeaderNudge, milestone: MilestoneNudge, improve: ImproveNudge, home: HomeScreenNudge, invite: InviteNudge, dayone: DayOneNudge, passed: PassedNudge, best: BestNudge }[p.kind];
      if (C) return <C {...p.props} onAction={close} onClose={close} onDone={close} />;
      if (p.kind === "notes") return <NotesLaunch onOpen={() => { close(); go(V.NOTES); }} onClose={close} />;
      if (p.kind === "welcome" && welcomeNote) return <WelcomeReveal welcome={welcomeNote} actions={[welcomeStart]} onAction={close} onClose={close} />;
      if (p.kind === "name") return <NamePrompt suggestion={displayName || "Preview"} onSave={close} />;
      if (p.kind === "resolved") return <ReportResolved reports={p.props.reports} canOpen={() => !p.props.gone} onOpen={close} onClose={close} />;
      return null;
    }} />}
    <OfflineBar hold={practiceSessionActive} />
    <div className={`app-shell${practiceSessionActive ? " is-session" : ""}${navReturning ? " is-nav-returning" : ""}${isChristmas() && !practiceSessionActive ? " is-xmas" : ""}`}>
      {isChristmas() && !practiceSessionActive && <><FairyLights /><Snow /></>}
      <Sidebar {...nav} />
      {isGoogleUser(user) && marketingOptIn === null && !practiceSessionActive && (
        <MarketingPrompt
          googleName={displayName || googleName(user)}
          onContinue={({ displayName: nextName, marketingOptIn: emails, studyYear: year }) => {
            if (isNewAccount()) setReveal(true);
            if (year !== null) setStudyYear(year);
            remote.profile(user.id, {
              ...(year !== null ? { studyYear: year } : {}),
              marketingOptIn: emails,
              ...(nextName ? { displayName: nextName } : {}),
            });
            setMarketingOptIn(emails);
            if (nextName) setDisplayName(nextName);
          }}
        />
      )}
      <ConfirmHost />
      {reviewPick && (
        <ReviewPicker groups={reviewPick} onClose={() => setReviewPick(null)}
          onStart={ids => {
            setReviewPick(null);
            setLaunchFilter({ deck: "All", cat: "All" });
            setStudyScope("due");
            setAutoStart({ ids, limit: null });
            setStartNonce(n => n + 1);
            go(V.STUDY);
          }} />
      )}
      {/* Leaving a session, in the standard popup (NamePrompt's np-*
          layout, 2026-11-01) rather than a card of its own on a blurred
          blue backdrop. "Save and leave" says what happens. */}
      {pendingView && (
        <div className="np-scrim" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setPendingView(null); }}>
          <div className="np leave-prompt" role="dialog" aria-modal="true" aria-labelledby="leave-title">
            <h2 className="np__title" id="leave-title">Leave session?</h2>
            <p className="np__sub">Your progress is saved. You can pick up exactly where you left off from Past sessions.</p>
            <div className="np__row">
              <button type="button" className="np__save btn-press" autoFocus onClick={() => { go(pendingView); setPendingView(null); }}>
                Save and leave
              </button>
              <button type="button" className="np__skip" onClick={() => setPendingView(null)}>Stay</button>
            </div>
          </div>
        </div>
      )}


      <div className="app-content">
        <div className="app-main">
          {/* Two views only while one is replacing the other: the outgoing
              one behind, the arriving one over it. Keyed, so React keeps the
              outgoing instance alive rather than rebuilding it. */}
          <div className="view-stack" ref={stackRef}>
          {shown.map(v => {
          const out = switching && v === leaving;
          const cls = ["view-swap",
            out && "is-leaving",
            switching && !out && "is-entering",
            switching && swapMeasured && "is-measured",
            out && swapHold && "is-held"].filter(Boolean).join(" ");
          return (
          <div key={v} className={cls}
            aria-hidden={out ? "true" : undefined}
            inert={out ? "" : undefined}>
          {/* Nothing, rather than a word. Navigation waits for the chunk (see
              `go`), so this shows for at most the single commit `lazy` needs
              to read its own resolved promise — and the page being left is
              still behind it, which is a better thing to be looking at than
              "Loading…" appearing and vanishing in a frame. */}
          <Suspense fallback={null}>
          {v === V.DASH && <Dashboard inBank={inBank} pStats={pStats} streak={streak} dueCount={dueCount} setView={go} displayName={displayName}
            studyYear={studyYear} userId={user.id}
            welcome={welcomeNote}
            welcomeActions={[welcomeStart, { label: "Make my own questions", primary: false, run: () => go(V.GENERATE) }]}
            onReplayWelcome={() => setReveal(true)}
            activity={activity}
            srCards={srCards}
            dailyGoal={dailyGoal}
            studySeconds={studyReady ? studySeconds : null}
            onGoalChange={g => { setDailyGoal(g); remote.goal(user.id, g); }}
            onStudy={s => {
              /* "Review N due" asks which topics first, unless they are all
                 in one lecture and there is nothing to choose (2026-11-13). */
              if (s === "due") {
                const groups = reviewGroups(QUESTIONS.filter(q => isReviewDue(srCards[q.id])));
                if (groups.length > 1 || groups[0]?.children.length > 1) { setReviewPick(groups); return; }
              }
              setLaunchFilter({ deck: "All", cat: "All" });
              setStudyScope(s);
              /* "Review N due" starts the review; "Practice" opens Study on
                 the deck list. Dropping someone into questions from a word
                 that sounds like a place was confusing. */
              setAutoStart(s !== "all");
              go(V.STUDY);
            }} />}

          {v === V.STUDY && <StudyMode key={`${studyScope}|${launchFilter.deck}|${launchFilter.cat}|${(launchFilter.leaves ?? []).join(",")}|${startNonce}`} scope={studyScope}
            pStats={pStats} srCards={srCards} bookmarks={bookmarks}
            onAnswer={recordAnswer} onToggleBookmark={toggleBookmark}
            launchFilter={launchFilter} onSessionActive={setPracticeSessionActive}
            decks={shownDecks} deckActions={deckActions}
            featured={featured.roots} featuredDecks={featuredDecks}
            onHideFeatured={hideFeatured}
            featuredActions={isAdmin ? featuredActions : null}
            openDeckId={openDeckId} onOpenDeckConsumed={() => setOpenDeckId(null)}
            revealDeckId={revealDeckId}
            autoStart={autoStart} onAutoStartConsumed={() => setAutoStart(false)}
            onGenerateInto={id => { setGenerateInto(id); go(V.GENERATE); }}
            sessions={sessions}
            onSessionSave={rec => { setSessions(list => mergeSessions(list, rec)); remote.saveSession(user.id, rec); }}
            onStudyTime={addStudySeconds}
            onRequestExit={() => setPendingView(V.DASH)} />}

          {v === V.PROGRESS && <ProgressView pStats={pStats} decks={progressDecks} setView={go}
            setLaunchFilter={setLaunchFilter} setStudyScope={setStudyScope}
            onClearP={() => { remote.clearPractice(user.id); setPStats({}); }}
            onClearSR={() => { remote.clearSR(user.id); setSrCards({}); }} />}

          {v === V.LEADERBOARD && <LeaderboardView userId={user.id} />}

          {v === V.NOTES && (
            <StudyNotesView userId={user.id} studyYear={studyYear} onStudy={() => go(V.STUDY)}
              onTest={practiseDeck} />
          )}

          {v === V.ADMIN && (online ? <AdminView userId={user?.id ?? null} me={{ name: displayName, src: user ? avatarSrc(user.id, ownAvatar(avatarV)) : null }} /> : <NeedsConnection title="Admin">Admin reads everything live from the server, so it opens when you’re back online.</NeedsConnection>)}

          {v === V.NEWS && <AnnouncementsView
            /* Everyone reads the welcome post filled in; an edit opens it as
               written, {decks} and all, so the template is what gets saved. */
            items={announcements} fill={a => (welcomeNote && a.id === welcomeNote.id ? welcomeNote : a)} newSince={annNewSince}
            isAdmin={isAdmin} onPost={postAnnouncement} onDelete={deleteAnnouncement} onPublish={publishAnnouncement} onUpdate={updateAnnouncement} onSetWelcome={setWelcomeAnnouncement} />}

          {v === V.PROFILE && (
            <ProfileView
              key={user.id}
              userId={user.id}
              email={user.email}
              displayName={displayName}
              avatarV={avatarV}
              onAvatarChange={setAvatarV}
              showOnLeaderboard={showOnLeaderboard}
              marketingOptIn={marketingOptIn}
              dailyGoal={dailyGoal}
              studyYear={studyYear}
              theme={theme}
              customColor={customColor}
              onThemeChange={setTheme}
              onCustomColor={chooseCustom}
              onResetColor={resetCustom}
              onProfileChange={p => {
                if (p.displayName !== undefined) setDisplayName(p.displayName);
                if (p.showOnLeaderboard !== undefined) setShowOnLeaderboard(p.showOnLeaderboard);
                if (p.marketingOptIn !== undefined) setMarketingOptIn(p.marketingOptIn);
                if (p.dailyGoal !== undefined) setDailyGoal(p.dailyGoal);
                if (p.studyYear !== undefined) setStudyYear(p.studyYear);
              }}
              onResetProgress={() => {
                remote.clearPractice(user.id);
                remote.clearSR(user.id);
                setPStats({});
                setSrCards({});
              }}
              onSignOut={signOut}
            />
          )}

          {v === V.GENERATE && <GenerateMode savedGenerated={generated} onGeneratedChange={applyGenerated}
            onBusyChange={setGenerateBusy}
            onPractise={ids => practise(ids)}
            decks={shownDecks} deckActions={deckActions}
            targetDeckId={generateInto}
            onTargetDeckChange={id => setGenerateInto(id)}
            onOpenDeck={id => { setOpenDeckId(id); go(V.STUDY); }}
            />}


          </Suspense>
          </div>
          );})}
          </div>
        </div>
      </div>
    </div>
    </>
    </NotesContext.Provider>
    </ErrorBoundary>
  );
}
