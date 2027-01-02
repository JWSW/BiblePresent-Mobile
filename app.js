/* Bible Present Lists — prepare a list of Bible passages and sermon quotes on an iPad (or any
   device) and send it to Bible Present on the computer. Works offline for the Bible; sermons
   come from Message Hub (search.messagehub.info). */
"use strict";

// ---------------------------------------------------------------- book names & references
const BOOKS_NL = ["Genesis", "Exodus", "Leviticus", "Numeri", "Deuteronomium", "Jozua", "Richteren", "Ruth",
  "1 Samuël", "2 Samuël", "1 Koningen", "2 Koningen", "1 Kronieken", "2 Kronieken", "Ezra", "Nehemia",
  "Esther", "Job", "Psalmen", "Spreuken", "Prediker", "Hooglied", "Jesaja", "Jeremia", "Klaagliederen",
  "Ezechiël", "Daniël", "Hosea", "Joël", "Amos", "Obadja", "Jona", "Micha", "Nahum", "Habakuk", "Sefanja",
  "Haggaï", "Zacharia", "Maleachi", "Mattheüs", "Markus", "Lukas", "Johannes", "Handelingen", "Romeinen",
  "1 Korinthe", "2 Korinthe", "Galaten", "Efeze", "Filippenzen", "Kolossenzen", "1 Thessalonicenzen",
  "2 Thessalonicenzen", "1 Timotheüs", "2 Timotheüs", "Titus", "Filemon", "Hebreeën", "Jakobus", "1 Petrus",
  "2 Petrus", "1 Johannes", "2 Johannes", "3 Johannes", "Judas", "Openbaring"];
const BOOKS_EN = ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth",
  "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther",
  "Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations",
  "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah",
  "Haggai", "Zechariah", "Malachi", "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians",
  "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians",
  "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John",
  "3 John", "Jude", "Revelation"];
const BOOKS_FR = ["Genèse", "Exode", "Lévitique", "Nombres", "Deutéronome", "Josué", "Juges", "Ruth",
  "1 Samuel", "2 Samuel", "1 Rois", "2 Rois", "1 Chroniques", "2 Chroniques", "Esdras", "Néhémie", "Esther",
  "Job", "Psaumes", "Proverbes", "Ecclésiaste", "Cantique des cantiques", "Ésaïe", "Jérémie", "Lamentations",
  "Ézéchiel", "Daniel", "Osée", "Joël", "Amos", "Abdias", "Jonas", "Michée", "Nahum", "Habacuc", "Sophonie",
  "Aggée", "Zacharie", "Malachie", "Matthieu", "Marc", "Luc", "Jean", "Actes", "Romains", "1 Corinthiens",
  "2 Corinthiens", "Galates", "Éphésiens", "Philippiens", "Colossiens", "1 Thessaloniciens",
  "2 Thessaloniciens", "1 Timothée", "2 Timothée", "Tite", "Philémon", "Hébreux", "Jacques", "1 Pierre",
  "2 Pierre", "1 Jean", "2 Jean", "3 Jean", "Jude", "Apocalypse"];
const NAMES = { nl: BOOKS_NL, en: BOOKS_EN, fr: BOOKS_FR };
const EXTRA_ALIASES = { revelationofjohn: 65, openbaringen: 65, apocalyps: 65, songofsongs: 21, canticles: 21,
  qohelet: 20, psalm: 18, ps: 18, mattheus: 39, matteus: 39, mat: 39, efeziers: 48, korintiers: 45,
  handelingenderapostelen: 43 };

function fold(text) {
  return (text || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
function normalizeBook(text) {
  let t = fold(text).trim();
  const m = t.match(/^(iii|ii|i)\s+(.*)$/);
  if (m) t = { iii: "3", ii: "2", i: "1" }[m[1]] + m[2];
  return t.replace(/[\s.\-_']/g, "");
}
const LOOKUP = [];
for (let i = 0; i < 66; i++) for (const n of [BOOKS_NL[i], BOOKS_EN[i], BOOKS_FR[i]]) LOOKUP.push([normalizeBook(n), i]);
for (const [alias, i] of Object.entries(EXTRA_ALIASES)) LOOKUP.push([alias, i]);
const LOOKUP_BY_BOOK = [...LOOKUP].sort((a, b) => a[1] - b[1]);

function findBook(name) {
  if (/^\s*\d+\s*$/.test(name)) { const n = +name; return n >= 1 && n <= 66 ? n - 1 : null; }
  const key = normalizeBook(name);
  if (!key) return null;
  for (const [norm, i] of LOOKUP) if (norm === key) return i;
  for (const [norm, i] of LOOKUP_BY_BOOK) if (norm.startsWith(key)) return i;
  return null;
}
/** "joh 3:16-18" -> {b: 42, c: 3, v1: 16, v2: 18};  "ps 23" -> whole chapter (v2 null) */
function parsePassage(text) {
  const m = text.match(/^\s*([1-3]?\s*[^\d:]+?)\s*(\d+)?\s*(?:[:.,\s]\s*(\d+))?\s*(?:[-–]\s*(\d+))?\s*$/);
  if (!m) return null;
  const b = findBook(m[1]);
  if (b === null) return null;
  const c = +(m[2] || 1);
  if (m[3]) { const v1 = +m[3]; return { b, c, v1, v2: m[4] ? Math.max(v1, +m[4]) : v1 }; }
  return { b, c, v1: 1, v2: null };
}
const SERMON_RE = /^\s*(\d{2}-\d{4}[A-Za-z]?|CAB-\d+)\s*(?:[¶:,]?\s*(\d+)(?:\s*[-–]\s*(\d+))?)?\s*$/i;

// ---------------------------------------------------------------- state & storage
/* Testing only (tools/test_server.py on a laptop, opened with ?relay): Message Hub through that laptop, for when a
   device refuses Message Hub's certificate. Never on the published (https) app. */
const MH_RELAY = location.protocol === "http:" && (/[?&]relay\b/.test(location.search) || localStorage.getItem("bp.mhRelay") === "1");
if (MH_RELAY) try { localStorage.setItem("bp.mhRelay", "1"); } catch { }
const MH_API = MH_RELAY ? new URL("mhrelay/api/languages/", location.href).href : "https://search.messagehub.info/api/languages/";
let API = MH_API;  // when connected, sermons go through the laptop (works without internet too)
/* Sermon languages: Message Hub has about 70; the ones shown are chosen in ⋯ → Sermon languages (this device).
   Message Hub has French twice: "fr" (Français, about 130 sermons) and "fra" (Français-A, nearly all). Here they are one
   language, "fra": a sermon that exists in "fr" is taken from there, the others from "fra" (the paragraphs have the same numbers).
   frCodes: the sermons of "fr"; these, until its list has been loaded. */
const FR_ORIGINAL = (
  "47-1102 52-0725 53-0509 53-1110 53-1130 54-0217 54-0304 54-0306 54-0320 54-0719E 54-0721 54-1204 58-0330A 60-0221 " +
  "60-0228 60-0303 60-0310 60-0329 60-0417M 60-0604 60-0606 60-0626 60-0729 60-0804 60-0807 60-0911M 60-1231 61-0112 " +
  "63-0317E 63-0317M 63-0318 63-0319 63-0320 63-0321 63-0322 63-0323 63-0324E 63-0324M 63-0421 63-0601 63-0628E 63-0707M " +
  "63-0714E 63-0714M 63-0721 63-0724 63-0728 63-0801 63-0803E 63-0804A 63-0818 63-0825E 63-0825M 63-0901M 63-1110E " +
  "63-1110M 63-1115 63-1117 63-1130B 63-1201E 63-1222 63-1226 63-1229E 63-1229M 64-0112 64-0125 64-0126 64-0206E 64-0209 " +
  "64-0304 64-0305 64-0306 64-0307 64-0308 64-0311 64-0312 64-0315 64-0319 64-0320 64-0321B 64-0402 64-0411 64-0412 " +
  "64-0415 64-0614E 64-0614M 64-0617 64-0618 64-0620E 64-0629 64-0705 64-0719E 64-0719M 64-0726E 64-0726M 64-0802 64-1221 " +
  "65-0118 65-0119 65-0120 65-0125 65-0217 65-0218 65-0220 65-0221E 65-0221M 65-0418E 65-0418M 65-0426 65-0427 65-0429E " +
  "65-0718M 65-0725E 65-0725M 65-0801E 65-0801M 65-0815 65-0822M 65-0829 65-0919 65-1031A 65-1031M 65-1121 65-1125 " +
  "65-1127B 65-1128E 65-1204 65-1212").split(" ");
let frCodes = new Set(FR_ORIGINAL);
/** Message Hub's language to take this sermon from (connected, the laptop sees to it). */
const mhSource = (lang, code) => (lang === "fra" && !conn.info && frCodes.has(code) ? "fr" : lang);
const DEFAULT_SERMON_LANGS = ["nl", "en", "fra"];
let SERMON_LANGS = DEFAULT_SERMON_LANGS;  // set from this device's choice below (connected: the laptop's)
const mhLang = (l) => (l === "fr" ? "fra" : l);  // a Bible / export language → its sermon language
const langTag = (l) => (l === "fra" ? "FR" : String(l).toUpperCase());
const LANG_NAMES = { nl: "Dutch", en: "English", fra: "French", fr: "French", de: "German", es: "Spanish" };
let BIBLES = [{ id: "SV", name: "Statenvertaling", lang: "nl" },
              { id: "KJV", name: "King James Version", lang: "en" },
              { id: "LSG", name: "Louis Segond 1910", lang: "fr" }];
/* Connected mode: when this page is opened from a laptop running Bible Present (on the same
   Wi-Fi), it becomes the presenting console for that laptop. */
const conn = { info: null, token: null, remote: null, events: null, ret: null, retList: null, handoff: null };
const $ = (id) => document.getElementById(id);
const store = {
  get(key, fallback) { try { const v = localStorage.getItem("bp." + key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem("bp." + key, JSON.stringify(value)); } catch { /* full or blocked */ } },
};
{ const l = store.get("sermonLangs", null); if (Array.isArray(l) && l.length) SERMON_LANGS = [...new Set(l.map(mhLang))]; }
{ const l = store.get("frCodes", null); if (Array.isArray(l) && l.length) frCodes = new Set(l); }
/** "German" for de: from Message Hub's own list (kept on the device), else the code. */
function langName(l) {
  const mh = (store.get("mhLanguages", null) || []).find((x) => x.code === l);
  return LANG_NAMES[l] || (mh && (mh.englishName || mh.name)) || langTag(l);
}

const state = {
  bibleId: store.get("bible", "SV"),
  bible: null,             // {books: [...]} of the selected Bible
  book: 42, chapter: 3,
  tab: "bible",
  sel: null,               // {kind: "bible", b, c, start, end} or {kind: "sermon", code, lang, start, end}
  sermonIndex: {},         // code -> {nl: [title, place, date], en: [...]}
  sermon: null,            // {code, lang, paras: [[num, text], ...]}
  sermonLang: mhLang(store.get("sermonLang", { KJV: "en", LSG: "fra" }[store.get("bible", "SV")] || "nl")),  // the language last chosen
  hits: null,              // current search results
  lists: store.get("lists", null),
  current: store.get("current", null),
};
if (!state.lists || !state.lists.length) state.lists = [startList()];
if (!state.lists.find((l) => l.id === state.current)) state.current = state.lists[0].id;

function newList(name) {
  return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name || "", items: [] };
}
/** A list the user starts: with its title slide, which shows its name, date and place (see titleHead). */
function startList(name) {
  const l = newList(name);
  l.items.push(titleItem());
  return l;
}
function titleItem() { return { kind: "note", title: true, text: "", screen: true, tid: Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4) }; }
/** Nothing of the user's own in it: no name, date or place, and at most its empty title slide. */
const blankList = (l) => !l.name && !l.date && !l.place && l.items.every((it) => it.title && !noteText(it.text));
/** Something besides the title slide (or something written on that). */
const hasItems = (l) => l.items.some((it) => !it.title || noteText(it.text));
const currentList = () => state.lists.find((l) => l.id === state.current);
function saveLists() { stampChanged(); store.set("lists", state.lists); store.set("current", state.current); scheduleSync(); }
/** When each list was last changed (for My lists): l.changed, from a fingerprint of each list. */
const listMemo = new Map();
function stampChanged() {
  for (const l of state.lists) {
    ensureUids(l);  // new items get their id here
    const h = listHash(l);
    if (listMemo.get(l.id) !== h && (listMemo.has(l.id) || !l.changed)) l.changed = Date.now();
    listMemo.set(l.id, h);
  }
}
for (const l of state.lists) { ensureUids(l); listMemo.set(l.id, listHash(l)); }

/** Presenter mode keeps a log on this device: connecting, the live updates dropping and coming back, every
    command with how long the laptop took, and errors. To find out afterwards what happened during a service.
    Help (?) → Download log / Send log to the laptop. Kept in localStorage: the last LOG_MAX lines. The laptop keeps all, per day. */
const LOG_MAX = 3000, LOG_MAX_DETAIL = 15000;
/** Kept in pieces of LOG_PART lines (bp.logp.0, .1, …), so saving writes only the last piece, however long the log.
    lines[0] is line number `first`; the laptop has all lines before number `sent`. All of it survives a reload. */
const LOG_PART = 250;
const plog = { lines: null, first: 0, sent: 0, dirty: new Set(), timer: 0, worker: null };
/** The detailed log (Help → Detailed, on at first): every touch in this app and what it hit, scrolling, every piece of
    news from the laptop. Not what is typed. */
const logDetail = () => !!store.get("logDetail", true);  // on unless switched off
function loadLog() {
  if (plog.lines) return plog.lines;
  plog.lines = [];
  const parts = Object.keys(localStorage).filter((k) => /^bp\.logp\.\d+$/.test(k)).map((k) => +k.slice(8)).sort((a, b) => a - b);
  // only the last unbroken run of pieces: the line numbers must be right
  let from = parts.length - 1;
  while (from > 0 && parts[from - 1] === parts[from] - 1) from--;
  for (const k of parts.slice(Math.max(0, from))) plog.lines.push(...store.get(`logp.${k}`, []));
  plog.first = parts.length ? parts[from] * LOG_PART : 0;
  plog.sent = Math.min(Math.max(store.get("logSent", 0), plog.first), plog.first + plog.lines.length);
  if (!parts.length) {  // from a version before 1.71: one long list
    plog.lines = store.get("log", []);
    plog.sent = plog.lines.length;
    for (let i = 0; i < plog.lines.length; i += LOG_PART) plog.dirty.add(i / LOG_PART);
  }
  localStorage.removeItem("bp.log");
  return plog.lines;
}
function blog(text) {
  if (!conn.info) return;  // only when presenting
  const lines = loadLog(), d = new Date();
  const p2 = (n) => String(n).padStart(2, "0");
  const line = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:` +
               `${p2(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, "0")}  ${String(text).replace(/\s*\n\s*/g, " | ")}`;
  plog.dirty.add(Math.floor((plog.first + lines.length) / LOG_PART));
  lines.push(line);
  if (plog.worker) plog.worker.postMessage({ lines: [line] });  // at once: it is safe there if the page freezes now
  const max = logDetail() ? LOG_MAX_DETAIL : LOG_MAX;
  while (lines.length > max + LOG_PART) dropLogPart();
  if (!plog.timer) plog.timer = setTimeout(saveLog, 2000);  // not a write for every line
}
function dropLogPart() {  // the oldest piece
  const k = plog.first / LOG_PART;
  plog.lines.splice(0, LOG_PART);
  plog.first += LOG_PART;
  plog.dirty.delete(k);
  localStorage.removeItem(`bp.logp.${k}`);
}
function saveLog() {
  clearTimeout(plog.timer);
  plog.timer = 0;
  if (!plog.lines) return;
  for (const k of [...plog.dirty]) {
    const at = k * LOG_PART - plog.first;
    if (at >= 0) {
      const part = JSON.stringify(plog.lines.slice(at, at + LOG_PART));
      try { localStorage.setItem(`bp.logp.${k}`, part); }
      catch {  // the storage is full: the lists and notes need it more than an old log
        for (let i = 0; i < 20 && plog.lines.length > LOG_PART; i++) dropLogPart();
        try { localStorage.setItem(`bp.logp.${k}`, part); } catch { /* the laptop has it */ }
      }
    }
    plog.dirty.delete(k);
  }
}
const logHead = () => `Bible Present Notetaker ${appVersion()} · laptop: ${(conn.info && conn.info.name) || "?"} ` +
  `(Bible Present ${(conn.info && conn.info.version) || "?"}) · device ${deviceId()} · ${navigator.userAgent}`;
function logText() {
  return `${logHead()}\n\n${loadLog().join("\n")}\n`;
}
function logFileName() {
  const d = new Date();
  const p2 = (n) => String(n).padStart(2, "0");
  return `bible-present-ipad-log ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}${p2(d.getMinutes())}.txt`;
}
/** The log as a file: the share sheet where there is one (Save to Files, AirDrop, Mail), else a download. */
async function downloadLog() {
  const name = logFileName();
  const file = new File([logText()], name, { type: "text/plain" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; }
    catch (e) { if (e && e.name === "AbortError") return; }
  }
  const a = el("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000);
}
/** While presenting, every line goes to the laptop by itself (docs/log-worker.js): one log per day there, also
    after a reload or a time without connection (what the laptop does not have yet is sent then). */
function autoSendLog() {
  if (!conn.info.day_logs) return;  // laptops from 1.8.5 on
  const hello = { hello: { url: new URL("api/log", location.href).href, token: conn.token || "", device: deviceId(), head: logHead() } };
  if (plog.worker) return plog.worker.postMessage(hello);  // connected again, perhaps with a new code
  let w;
  try { w = new Worker(`log-worker.js?v=${appVersion()}`); } catch (e) { return blog(`the log is not sent by itself: ${e.message}`); }
  w.onerror = (e) => { plog.worker = null; blog(`the log is no longer sent by itself: ${e.message || "error"}`); };
  w.onmessage = (e) => { if (e.data.sent) { plog.sent += e.data.sent; store.set("logSent", plog.sent); } };
  w.postMessage(hello);
  const rest = loadLog().slice(plog.sent - plog.first);
  if (rest.length) w.postMessage({ lines: rest });
  plog.worker = w;
  // how the page before this one ended: a page that hung cannot tell it itself
  const was = store.get("alive", null);
  if (was && was.front && !was.closed) blog(`the page before this one did not close normally (it hung, or iPadOS ended it): last sign of life ${new Date(was.at).toLocaleTimeString("nl")}`);
  let noted = 0;
  const front = () => document.visibilityState === "visible";
  const beat = () => {
    w.postMessage({ beat: true, visible: front() });
    if (Date.now() - noted > 4000) { noted = Date.now(); store.set("alive", { at: noted, front: front() }); }
  };
  beat();
  addEventListener("pagehide", () => { store.set("alive", { at: Date.now(), front: false, closed: true }); tellAway(false); });
  setInterval(beat, 500);
  document.addEventListener("visibilitychange", () => { noted = 0; tellAway(front()); beat(); w.postMessage({ flush: true }); });
}
/** To the background or screen off (or back): told at once, in a way that still goes out when iPadOS stops the app right
    after. Then the laptop knows that the silence that follows is fine, and warns only when something is wrong. */
function tellAway(front) {
  if (!conn.token) return;
  try { navigator.sendBeacon(`api/away?token=${encodeURIComponent(conn.token)}`, JSON.stringify({ device: deviceId(), front, at: Date.now() })); }
  catch { /* the laptop then hears it from the log, or not */ }
}
/** Hold a finger on the laptop's name in the bar for a second: "something went wrong just now" in the log,
    sent to the laptop at once. For whoever reads the log later: the moment to look at. */
function watchMark() {
  let timer = 0, down = 0;
  const pill = $("conn-pill");
  pill.onclick = () => { if (Date.now() - marked > 1500) { if (conn.info) showCheck(); else if (keptPlace()) placeDialog(); else connectDialog(false); } };
  let marked = 0;
  const mark = (late) => {
    marked = Date.now();
    clearTimeout(timer);
    down = 0;
    blog(`★★★ MARKED: the user says something went wrong just now ★★★${late ? ` (the finger was there ${(late / 1000).toFixed(1)} s ago: the page hung)` : ""}`);
    toast("Marked in the log. Thank you!");
    if (plog.worker) plog.worker.postMessage({ flush: true });
  };
  pill.addEventListener("pointerdown", (e) => {
    clearTimeout(timer);
    if (!conn.info) return;  // not presenting: nothing to mark
    down = e.timeStamp;
    timer = setTimeout(() => mark(0), 900);
  });
  // the page hung meanwhile: both ends of the touch come in together afterwards, with their own times
  pill.addEventListener("pointerup", (e) => {
    clearTimeout(timer);
    if (down && e.timeStamp - down >= 900) mark(performance.now() - down);
    down = 0;
  });
  for (const t of ["pointercancel", "pointerleave"]) pill.addEventListener(t, () => { clearTimeout(timer); down = 0; });
}
function newerOrSame(v, min) {
  const a = String(v || "0").split(".").map(Number), b = min.split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  return true;
}
/** What a touch hit, in a few words: "list row 3 Job 2:1–8 · grip", "button Next", "#live-card". */
function describeNode(t) {
  if (!t || !t.closest) return t ? t.nodeName : "nothing";
  const part = t.closest(".grip") ? "grip" : t.closest(".num-toggle") ? "number" : t.closest(".att-note") ? "note line"
    : t.closest("button") ? `button ${t.closest("button").textContent.trim().slice(0, 24)}` : "";
  const li = t.closest("#list-items li");
  if (li) {
    const label = li.querySelector(".label, .note-text");
    return `list row ${li.dataset.n || "(note)"} ${label ? label.textContent.trim().slice(0, 40) : ""}${part ? " · " + part : ""}`;
  }
  if (part) return part;
  const near = t.closest("[id]");
  const cls = String(t.className || "").split(" ")[0];
  return `${t.tagName.toLowerCase()}${cls ? "." + cls : ""}${near ? " in #" + near.id : ""}`;
}
/* Dead taps. After a long time in the background (seen on 2027-01-01: 112 minutes, and turned meanwhile) iPadOS can give the
   page a wrong size (846 high instead of 1280, even -86). The page then runs, shows everything and scrolls, but every touch
   lands on <html>, the bare page behind it all, and no click comes. That never happens otherwise: <body> fills the page.
   So for a tap that lands there, this page finds out by itself what is at that place, and passes the tap on to it. Loading the
   page again does not help (seen in the log, and WebKit bug 313800): iPadOS measures again only when its window really changes,
   so the user is asked to turn the iPad and back. */
/** What is drawn at this place, from where everything is (not from elementFromPoint, which can be wrong just then). */
function whatIsAt(x, y, again = false) {
  let best = null, n = 0;
  const above = (a, b) => {  // keys: [z-index, order] of each layer, from the outside in
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if (!a[i]) return b[i][0] < 0;
      if (!b[i]) return a[i][0] >= 0;
      if (a[i][0] !== b[i][0]) return a[i][0] > b[i][0];
      if (a[i][1] !== b[i][1]) return a[i][1] > b[i][1];
    }
    return true;  // the same layer: what comes later, or is inside it
  };
  const within = (r) => x >= r.left && x < r.right && y >= r.top && y < r.bottom;
  const walk = (node, layer, paint, flex) => {
    const st = getComputedStyle(node);
    if (st.display === "none" || +st.opacity === 0) return;
    const placed = st.position !== "static" || (flex && st.zIndex !== "auto"), z = parseInt(st.zIndex, 10), at = ++n;
    if ((placed && !isNaN(z)) || +st.opacity < 1 || st.transform !== "none") layer = paint = [...layer, [placed && z || 0, at]];
    else if (placed) paint = [...layer, [0, at]];
    const inside = st.display === "inline" ? [...node.getClientRects()].some(within) : within(node.getBoundingClientRect());
    if (inside && st.visibility === "visible" && st.pointerEvents !== "none" && (!best || above(paint, best.paint))) best = { node, paint };
    if (!inside && node !== document.body && st.display !== "inline" && st.overflowY !== "visible") return;  // cut off there
    const kids = node.nodeName === "DETAILS" && !node.open ? [...node.children].filter((k) => k.nodeName === "SUMMARY").slice(0, 1) : node.children;
    if (!(node instanceof HTMLElement)) return;  // a drawing: as a whole
    for (const k of kids) walk(k, layer, paint, /flex|grid/.test(st.display));
  };
  walk(document.body, [], [], false);
  if (best && best.node.id === "list-items" && !again) return whatIsAt(x, y - 5, true);  // the gap under a row is the row's (li::after)
  return best && best.node !== document.body ? best.node : null;
}
const deadTaps = { down: null, sent: 0, count: 0, bars: null, wrong: false };
const TURN_IT = "The iPad gave this page a wrong size. Your taps still work. To put it right: turn the iPad on its side and back.";
/** How much of the screen's height is not the page's (Safari's bars), when this page has the full width of an iPad; else null. */
function barsHeight() {
  const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height);
  if (a < 700) return null;  // a phone: its bars come and go
  const wide = Math.abs(innerWidth - b) < 2;
  return wide || Math.abs(innerWidth - a) < 2 ? (wide ? a : b) - innerHeight : null;
}
/** The page is told a height that cannot be right: none at all, or far less than when taps last worked at full width. */
function sizeIsWrong() {
  if (innerHeight <= 0) return true;
  const ae = document.activeElement, bars = barsHeight();
  if (ae && (ae.isContentEditable || /^(INPUT|TEXTAREA)$/.test(ae.tagName))) return false;  // the keyboard
  return bars !== null && deadTaps.bars !== null && bars - deadTaps.bars > 150;
}
function watchDeadTaps() {
  const root = document.documentElement;
  addEventListener("pointerdown", (e) => {
    if (!e.isTrusted) return;
    deadTaps.down = null;
    if (e.target !== root) {
      if (!sizeIsWrong()) deadTaps.bars = barsHeight();
      if (deadTaps.count) blog(`taps arrive again (${deadTaps.count} passed on, page ${innerWidth}×${innerHeight})`);
      deadTaps.count = 0;
    } else if (e.pointerType !== "mouse" && e.isPrimary && !root.dataset.cover)
      deadTaps.down = { id: e.pointerId, x: e.clientX, y: e.clientY, at: Date.now() };
  }, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    setTimeout(() => {  // the size has settled by then
      if (document.visibilityState !== "visible" || deadTaps.wrong || !sizeIsWrong()) return;
      deadTaps.wrong = true;
      blog(`back in front with a wrong size (page ${innerWidth}×${innerHeight}, screen ${screen.width}×${screen.height})`);
      toast(TURN_IT);
    }, 1500);
  });
  addEventListener("resize", () => setTimeout(() => {
    if (!deadTaps.wrong || sizeIsWrong()) return;
    deadTaps.wrong = false;
    blog(`the size is right again (page ${innerWidth}×${innerHeight})`);
  }, 600));
  addEventListener("pointercancel", () => { deadTaps.down = null; }, { capture: true, passive: true });
  addEventListener("pointerup", (e) => {
    const d = deadTaps.down;
    if (!e.isTrusted || !d || d.id !== e.pointerId) return;
    deadTaps.down = null;
    if (e.target !== root || Date.now() - d.at > 900 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 30) return;  // a swipe (scrolling cancels it anyway), a long press
    passTapOn(d.x, d.y);
  }, { capture: true, passive: true });
  addEventListener("click", (e) => {  // the real one after all: once is enough
    if (!e.isTrusted || e.target === root || Date.now() - deadTaps.sent > 700) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    blog(`the click came after all, on ${describeNode(e.target)}: already done`);
  }, { capture: true });
}
function passTapOn(x, y) {
  const node = whatIsAt(x, y), vv = window.visualViewport, under = document.elementFromPoint(x, y);
  if (!node) return;
  const first = !deadTaps.count++, drag = node.closest(".grip, .splitter");
  blog(`A TAP DID NOT ARRIVE at ${Math.round(x)},${Math.round(y)} (page ${innerWidth}×${innerHeight}, visible ${vv ? `${Math.round(vv.width)}×${Math.round(vv.height)}` : "?"}, ` +
       `screen ${screen.width}×${screen.height}, iPadOS sees ${under ? describeNode(under) : "nothing"}): ${drag ? "not passed on to" : "passed on to"} ${describeNode(node)}`);
  if (first) { deadTaps.wrong = true; setTimeout(() => toast(TURN_IT), 400); }
  if (drag) return;
  deadTaps.sent = Date.now();
  const at = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, view: window };
  const pointer = { ...at, pointerId: 987654, pointerType: "touch", isPrimary: true };
  node.dispatchEvent(new PointerEvent("pointerdown", pointer));
  node.dispatchEvent(new PointerEvent("pointerup", pointer));
  if (!node.isConnected) return;  // its own handler did it, and drew it again
  const field = node.closest("input:not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable='true']");
  if (field) field.focus();
  node.dispatchEvent(new MouseEvent("click", at));
  if (field && field.nodeName === "SELECT") { try { field.showPicker(); } catch { /* not on this iPad */ } }
}
watchDeadTaps();

/** The detailed log: every touch (where, what it hit, and how it ended: tap, scroll or click), scrolling of the
    list, and the page's and keyboard's state when something is off. */
function watchDetail() {
  const on = () => conn.info && logDetail();
  const r = (n) => Math.round(n);
  const view = () => {
    const vv = window.visualViewport, out = [];
    if (window.scrollY) out.push(`page scrolled ${r(window.scrollY)}`);
    if (vv && (vv.offsetTop || Math.abs(vv.scale - 1) > 0.01)) out.push(`view offset ${r(vv.offsetTop)} zoom ${vv.scale.toFixed(2)}`);
    if (document.documentElement.classList.contains("kb")) out.push("keyboard open");
    if (dragging) out.push("a drag is on");
    if (listBusy()) out.push("list busy");
    return out.length ? ` [${out.join(", ")}]` : "";
  };
  const downs = new Map();
  addEventListener("pointerdown", (e) => {
    if (!on() || !e.isTrusted) return;
    downs.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: false });
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const differs = under && under !== e.target && !e.target.contains(under) ? ` (on top there: ${describeNode(under)})` : "";
    blog(`· touch ${e.pointerId} down ${r(e.clientX)},${r(e.clientY)} on ${describeNode(e.target)}${differs}${view()}`);
  }, { capture: true, passive: true });
  addEventListener("pointermove", (e) => {
    const d = downs.get(e.pointerId);
    if (!on() || !d || d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) return;
    d.moved = true;
    blog(`· touch ${e.pointerId} moves`);
  }, { capture: true, passive: true });
  for (const type of ["pointerup", "pointercancel"]) {
    addEventListener(type, (e) => {
      const d = downs.get(e.pointerId);
      downs.delete(e.pointerId);
      if (!on() || !d) return;
      blog(`· touch ${e.pointerId} ${type === "pointerup" ? "up" : "cancelled (scrolling)"} ${r(e.clientX)},${r(e.clientY)}` +
           `${type === "pointerup" ? " on " + describeNode(e.target) : ""}`);
    }, { capture: true, passive: true });
  }
  addEventListener("click", (e) => { if (on()) blog(`· click on ${describeNode(e.target)}`); }, { capture: true, passive: true });
  let st = 0;
  $("list-items").addEventListener("scroll", () => {
    if (!on()) return;
    clearTimeout(st);
    st = setTimeout(() => blog(`· list scrolled to ${r($("list-items").scrollTop)}`), 250);
  }, { passive: true });
  let nt = 0;
  $("note-body").addEventListener("scroll", () => {
    if (!on()) return;
    clearTimeout(nt);
    nt = setTimeout(() => blog(`· notes scrolled to ${r($("note-body").scrollTop)} of ${r($("note-body").scrollHeight - $("note-body").clientHeight)}`), 250);
  }, { passive: true });
  let kb = false;
  setInterval(() => {
    const now = document.documentElement.classList.contains("kb");
    if (on() && now !== kb) blog(`· keyboard ${now ? "open" : "closed"}`);
    kb = now;
  }, 500);
}

async function sendLogToLaptop() {
  try {
    const res = await fetch("api/log", { method: "POST", cache: "no-store",
      headers: { "Content-Type": "application/json", "X-BP-Token": conn.token || "" },
      body: JSON.stringify({ device: deviceId(), name: logFileName(), text: logText() }) });
    if (res.status === 404) return toast("This laptop needs Bible Present 1.8.4 or later for that. Download the log instead.");
    toast(res.ok ? "The log is on the laptop: Settings → App → Open the logs." : "The laptop did not accept the log.");
  } catch { toast("The laptop does not answer."); }
}
window.addEventListener("error", (e) => blog(`ERROR ${e.message} (${String(e.filename || "").split("/").pop()}:${e.lineno})`));
window.addEventListener("unhandledrejection", (e) => blog(`ERROR (promise) ${(e.reason && (e.reason.stack || e.reason.message)) || e.reason}`));
window.addEventListener("online", () => blog("network: online"));
/** A frozen page: this timer ticks 4 times a second; a much later tick means iPadOS did not run the page in
    between (nothing on it could be tapped). Not counted: time in the background or with the screen off. */
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => { hiddenAt = performance.now(); });
{
  let last = performance.now();
  setInterval(() => {
    const now = performance.now(), gap = now - last;
    last = now;
    if (gap > 1200 && hiddenAt < now - gap && document.visibilityState === "visible" && conn.info)
      blog(`THE PAGE WAS FROZEN for ${(gap / 1000).toFixed(1)} s (iPadOS did not run it: taps then could not work)`);
  }, 250);
}
/** Zooming the page (a pinch: a double tap does not zoom, see touch-action in style.css) moves everything: worth a line. */
if (window.visualViewport) {
  let zoomed = 1, zt = 0;
  visualViewport.addEventListener("resize", () => {
    clearTimeout(zt);
    zt = setTimeout(() => {
      const z = Math.round(visualViewport.scale * 100) / 100;
      if (conn.info && Math.abs(z - zoomed) > 0.02) blog(z > 1.02 ? `the page is zoomed in (${z}×): everything has moved` : "the page is back at normal size");
      zoomed = z;
    }, 300);
  }, { passive: true });
}
window.addEventListener("offline", () => blog("network: OFFLINE"));
window.addEventListener("pagehide", saveLog);
document.addEventListener("visibilitychange", () => {
  blog(`app ${document.visibilityState === "visible" ? "back in front" : "in the background (or screen off)"}`);
  if (document.visibilityState === "hidden") saveLog();
});

function toast(text) {
  blog(`message: ${text}`);
  const t = $("toast");
  t.textContent = text;
  t.classList.remove("undo");
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 2200);
}
/** A small × inside a text field that empties it (shown while there is text). Safari's own one
    only appears now and then. */
function addClearButton(input) {
  const wrap = el("span", "clearable");
  input.replaceWith(wrap);
  wrap.append(input);
  const btn = el("button", "clear-btn", "×");
  btn.type = "button";
  btn.tabIndex = -1;
  btn.setAttribute("aria-label", "Clear");
  wrap.append(btn);
  input.syncClear = () => wrap.classList.toggle("has-text", Boolean(input.value));
  input.addEventListener("input", input.syncClear);
  btn.addEventListener("pointerdown", (e) => e.preventDefault());  // keeps the keyboard as it is
  btn.onclick = () => {
    input.value = "";
    input.syncClear();
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("search"));
    input.focus();
  };
  input.syncClear();
}
/** Set a field's text from code (keeps its × right). */
function setField(id, value) {
  const input = $(id);
  input.value = value;
  if (input.syncClear) input.syncClear();
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
/** In front of a row, instead of its number: not on the screen (a note, a study-only passage). A crossed-out eye. */
const HIDDEN_ICON = `<svg class="ic" width="18" height="18" aria-hidden="true"><use href="#i-hidden"/></svg>`;
function hiddenMark(num) {
  num.innerHTML = HIDDEN_ICON;
  num.classList.add("off");
  num.setAttribute("role", "button");
  num.setAttribute("aria-label", "Not on the screen. Tap to show it");
}
const bibleLang = () => (BIBLES.find((b) => b.id === state.bibleId) || BIBLES[0]).lang;
const bookName = (b, lang) => NAMES[lang || bibleLang()][b];
const range = (v1, v2) => (v2 && v2 !== v1 ? `${v1}-${v2}` : `${v1}`);

// ---------------------------------------------------------------- Bible
const bibleCache = {};
/* Bibles added from a file on this iPad (e.g. the HSV from the laptop): kept in this device's own
   storage only, never uploaded or published. ownBibles: [{id, name, lang}]. */
const OWN_BIBLES = "bp-own-bibles";  // the Cache Storage that holds them (kept across versions, see sw.js)
const ownBibles = () => store.get("ownBibles", []);
async function loadBible(id) {
  if (!bibleCache[id]) {
    $("verse-list").innerHTML = '<li class="info">Loading the Bible…</li>';
    await loadBibleData(id);
  }
  state.bibleId = id;
  state.bible = bibleCache[id];
  store.set("bible", id);
}
const chapterCount = (b) => (state.bible ? state.bible.books[b].length : 0);
const verseCount = (b, c) => (state.bible && state.bible.books[b][c - 1] ? state.bible.books[b][c - 1].length : 0);
const verseText = (b, c, v) => (state.bible && state.bible.books[b][c - 1] ? state.bible.books[b][c - 1][v - 1] || "" : "");

function renderBooks() {
  const ul = $("book-list"), sel = $("book-select");
  ul.innerHTML = ""; sel.innerHTML = "";
  for (let b = 0; b < 66; b++) {
    if (b === 0 || b === 39) {
      const lang = bibleLang();
      const t = { nl: ["OUDE TESTAMENT", "NIEUWE TESTAMENT"], fr: ["ANCIEN TESTAMENT", "NOUVEAU TESTAMENT"] }[lang]
        || ["OLD TESTAMENT", "NEW TESTAMENT"];
      ul.appendChild(el("li", "group", t[b === 0 ? 0 : 1]));
    }
    const li = el("li", b === state.book ? "active" : "", bookName(b));
    li.onclick = () => openChapter(b, 1);
    ul.appendChild(li);
    const o = el("option", "", bookName(b)); o.value = b; sel.appendChild(o);
  }
  sel.value = state.book;
}
function renderChapters() {
  const grid = $("chapter-grid"), sel = $("chapter-select");
  grid.innerHTML = ""; sel.innerHTML = "";
  for (let c = 1; c <= chapterCount(state.book); c++) {
    const btn = el("button", c === state.chapter ? "active" : "", c);
    btn.onclick = () => openChapter(state.book, c);
    grid.appendChild(btn);
    const o = el("option", "", `${bookName(state.book)} ${c}`); o.value = c; sel.appendChild(o);
  }
  sel.value = state.chapter;
}
function renderVerses() {
  const ol = $("verse-list");
  ol.innerHTML = "";
  $("verse-title").textContent = `${bookName(state.book).toUpperCase()} ${state.chapter}`;
  for (let v = 1; v <= verseCount(state.book, state.chapter); v++) {
    const li = el("li");
    li.dataset.n = v;
    li.append(el("span", "n", v), el("span", "t", verseText(state.book, state.chapter, v)));
    li.onclick = () => tapItem({ kind: "bible", b: state.book, c: state.chapter }, v);
    ol.appendChild(li);
  }
  paintSelection();
}
function openChapter(b, c, selectRange) {
  state.book = b;
  state.chapter = Math.max(1, Math.min(c, chapterCount(b) || 1));
  if (selectRange) state.sel = chosen({ kind: "bible", b, c: state.chapter, ...(selectRange.from ? { from: selectRange.from } : {}) }, selectRange.ns || upTo(selectRange.start, selectRange.end));
  else if (state.sel && state.sel.kind === "bible") state.sel = null;
  renderBooks(); renderChapters(); renderVerses();
  const ul = $("book-list").querySelector("li.active");
  if (ul) scrollInList(ul, "nearest");
  const g = $("chapter-grid").querySelector("button.active");
  if (g) scrollInList(g, "nearest");
  if (selectRange) scrollToItem("verse-list", state.sel.start);
  else $("verse-list").scrollTop = 0;
}
/** Another Bible: the same place in it. The verses that were selected stay selected (where that Bible numbers them differently,
    the ones with the same text), at the same height; nothing selected: the verse at the top stays there. */
async function switchBible(id) {
  try {
    if (!bibleCache[id]) toast("Opening the Bible…");
    await Promise.all([loadVerseTables(), loadBibleData(id)]);
  } catch (e) {
    blog(`the Bible ${id} can't be opened (${(e && e.message) || e})`);
    if ($("bible-select").value === id) $("bible-select").value = state.bibleId;
    return toast("This Bible can't be opened now. It needs internet the first time.");
  }
  if ($("bible-select").value !== id) return;  // another one chosen meanwhile
  const was = state.bibleId, list = $("verse-list"), b = state.book, c = state.chapter, sel = state.sel && state.sel.kind === "bible" ? state.sel : null;
  const top = list.getBoundingClientRect().top, rows = [...list.querySelectorAll("li[data-n]")], y = (li) => li.getBoundingClientRect().top - top;
  const seen = (li) => li && y(li) + li.offsetHeight > 1 && y(li) < list.clientHeight;
  const mine = sel && rows[sel.start - 1], row = !list.offsetParent ? null : seen(mine) ? mine : sel ? null : list.scrollTop > 4 && rows.find(seen);
  const n = row ? +row.dataset.n : 0, height = row ? y(row) : 0;
  await loadBible(id);
  // from the Bible it was selected in, so that going to and fro always gives the same verses again
  const from = sel && (sel.from || { id: was, c, ns: sel.ns });
  const same = (x, ch, v1, v2) => {
    const A = bibleCache[x], got = x === id ? [] : convertVerses(A, state.bible, b, ch, v1, v2);
    if (got.length) return got;
    const C = Math.max(1, Math.min(ch, chapterCount(b))), last = Math.max(1, verseCount(b, C));  // the heading of a psalm: to its first verse
    const one = b === 18 && x !== id && numbering(A, b, ch) === "org" && numbering(state.bible, b, C) === "eng";
    return one ? [[C, 1]] : Array.from({ length: v2 - v1 + 1 }, (_, i) => [C, Math.min(v1 + i, last)]);
  };
  let to = null, chapter = c;
  if (from) {
    const got = runs(from.ns).flatMap(([v1, v2]) => same(from.id, from.c, v1, v2)), per = new Map();
    for (const [ch, v] of got) per.set(ch, [...(per.get(ch) || []), v]);
    const [ch, vs] = [...per].sort((p, q) => q[1].length - p[1].length || p[0] - q[0])[0];  // a selection is in one chapter
    chapter = ch;
    to = { ns: vs, start: Math.min(...vs), from };
    if (per.size > 1) toast(`In the ${id}, a part of this is in ${bookName(b)} ${[...per.keys()].filter((k) => k !== ch).join(", ")}.`);
  }
  const at = !n ? null : from && n === sel.start ? [chapter, to.start] : same(was, c, n, n)[0];
  if (!to && at) chapter = at[0];
  openChapter(b, chapter, to);
  const li = at && at[0] === state.chapter && list.querySelector(`li[data-n="${at[1]}"]`);
  if (li) list.scrollTop += li.getBoundingClientRect().top - list.getBoundingClientRect().top - height;
  if (to) clearOfAddbar("verse-list", to.start);
  renderList();
}
function scrollToItem(listId, n) {
  const li = $(listId).querySelector(`li[data-n="${n}"]`);
  if (li) scrollInList(li);
}
/** Bring a row into sight by scrolling only the list it is in. scrollIntoView also moves the boxes around that list
    (the whole page, when the row is near the end of its list); on the iPad a page moved like that can make taps land
    beside what they aim at. */
function scrollInList(node, how = "center") {
  let box = node.parentElement;
  while (box && box !== document.body &&
         !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  if (!box || box === document.body) return;
  const r = node.getBoundingClientRect(), b = box.getBoundingClientRect();
  if (how === "center") box.scrollTop += r.top - b.top - (b.height - r.height) / 2;
  else if (r.top < b.top) box.scrollTop += r.top - b.top;
  else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom;
}
/** Boxes that are not meant to scroll (the page, its panes), scrolled anyway (by Safari for the keyboard, or by the
    browser bringing something into sight): back in place, so a tap lands where it aims. Not while the keyboard is
    open: Safari moves the page for it. Presenting only. */
function unshiftPage(why = "") {
  if (!conn.info || document.documentElement.classList.contains("kb")) return;
  const moved = [];
  if (window.scrollY || window.scrollX) {
    moved.push(`page ${Math.round(window.scrollY)} px`);
    window.scrollTo(0, 0);
  }
  const seen = new Set();
  for (const id of ["list-items", "verse-list", "para-list", "live-card"]) {
    for (let n = $(id) && $(id).parentElement; n && n !== document.documentElement; n = n.parentElement) {
      if (seen.has(n) || !(n.scrollTop || n.scrollLeft)) continue;
      seen.add(n);
      const st = getComputedStyle(n);
      if (/auto|scroll/.test(st.overflowY + st.overflowX)) continue;  // a box that scrolls: it may
      moved.push(`${n.id || String(n.className).split(" ")[0] || n.tagName.toLowerCase()} ${Math.round(n.scrollTop || n.scrollLeft)} px`);
      n.scrollTop = 0;
      n.scrollLeft = 0;
    }
  }
  if (moved.length) blog(`the page was out of place (${moved.join(", ")})${why ? " " + why : ""}: put back`);
}

// ---------------------------------------------------------------- Bible references in a text (the notes)
/* Which words are a book: its name in Dutch, English or French, the start of it (3 letters or more), or one of these. */
const REF_SHORT = { ps: 18, pss: 18, ex: 1, gn: 0, lv: 2, dt: 4, mt: 39, mk: 40, mc: 40, mrk: 40, lk: 41, lc: 41, jh: 42, jn: 42, jhn: 42,
  hnd: 43, rm: 44, ef: 48, ep: 48, am: 29, ob: 30, mi: 32, is: 22, jr: 23, ez: 25, ezk: 25, hb: 57, op: 65, zef: 35, php: 49, phm: 56,
  phlm: 56, jas: 58, jdg: 6 };
const REF_LOWER2 = new Set(["ps", "ex", "gn", "dt", "mt", "mk", "lk", "jh", "jn"]);  // two small letters: only these
const REF_WORDS = new Set(["dan", "mal", "mar", "est", "pro"]);                       // small letters: a word ("dan 10:30")
const REF_NOT_ALONE = new Set([...REF_WORDS, "song", "mic", "act", "open", "hand"]);  // "Song 3", "Mic 2": not a chapter
const REF_RE = new RegExp("(?<![\\p{L}\\p{N}.:])(?:([1-3]|I{1,3})\\s?)?"
  + "(song of (?:solomon|songs)|cantique des cantiques|handelingen der apostelen|\\p{L}{2,})(\\.?)\\s?(\\d{1,3})"
  + "(?:(?:\\s?:\\s?|\\.|,?\\s?(?:versets?|verse|vers|vs|v)\\.?\\s?)(\\d{1,3})(?:\\s?[-–]\\s?(\\d{1,3})(?![\\d:]))?(?:[a-d]|ff?)?)?(?![\\p{L}\\d]|[:.]\\d)", "giu");
const REF_MORE = /\s?[,;]\s?(\d{1,3}):(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?(?![\d:\p{L}])/uy;   // "; 4:2"
const REF_ALSO = /\s?,\s?(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?(?=\s*(?:$|[\n,;.)\]]|(?:en|and|et)\s))/uy;  // ", 18"
const REF_TIME = /^\s?(?:uur|u|h|am|pm|o['’]clock|min)(?![\p{L}])/iu;                    // "Is 10:30 uur"
function refBook(num, word, dot) {
  const small = word === word.toLowerCase(), w = normalizeBook(word), key = (num ? (/^\d$/.test(num) ? num : String(num.length)) : "") + w;
  if (!num) {
    if (small && REF_WORDS.has(w)) return null;
    if (w === "op" && !dot) return null;                                                   // Dutch "op 10:15"
    if (w.length < 3 && (!(w in REF_SHORT) || (small && !REF_LOWER2.has(w)))) return null;
    if (w in REF_SHORT) return REF_SHORT[w];
  }
  for (const [name, i] of LOOKUP) if (name === key) return i;
  const lang = bibleLang();
  for (const l of [lang, ...Object.keys(NAMES).filter((x) => x !== lang)]) {
    const i = NAMES[l].findIndex((n) => normalizeBook(n).startsWith(key));
    if (i >= 0) return i;
  }
  return null;
}
/** The Bible references in a text: [{s, e, b, c, v1, v2}], only those that exist. "Joh 3:16-18", "1 Kor. 13:4; 14:1",
    "Psalm 23" (a chapter alone: with a capital). */
function findRefs(text) {
  const out = [];
  if (!state.bible) return out;
  const add = (s, e, b, c, v1, v2) => {
    const n = verseCount(b, c);
    if (!n || v1 < 1 || v1 > n) return false;
    out.push({ s, e, b, c, v1, v2: v2 && v2 >= v1 ? Math.min(v2, n) : v1 });
    return true;
  };
  REF_RE.lastIndex = 0;
  for (let m; (m = REF_RE.exec(text));) {
    let [, num, word, dot] = m, s = m.index, b = refBook(num, word, dot);
    if (b === null && num) { b = refBook("", word, dot); s += m[0].indexOf(word, num.length); }  // "2 Rom 8:28": Rom 8:28
    const c = +m[4], end = m.index + m[0].length;
    if (b === null) { REF_RE.lastIndex = m.index + m[0].search(/\d{1,3}\D*$/) || end; if (REF_RE.lastIndex <= m.index) REF_RE.lastIndex = end; continue; }
    if (!m[5]) {
      const w = normalizeBook(word);
      if ((word === word.toLowerCase() && !/^ps(s|alm(en|s)?)?$/.test(w)) || (!dot && REF_NOT_ALONE.has(w)) || REF_TIME.test(text.slice(end))) continue;
      if (chapterCount(b) === 1) add(s, end, b, 1, c, c);  // "Judas 5"
      else add(s, end, b, c, 1, verseCount(b, c));
      continue;
    }
    if (REF_TIME.test(text.slice(end)) || !add(s, end, b, c, +m[5], +m[6] || 0)) continue;
    let at = end, ch = c;
    for (;;) {  // what follows, in the same book or chapter
      REF_MORE.lastIndex = REF_ALSO.lastIndex = at;
      const x = REF_MORE.exec(text), y = x ? null : REF_ALSO.exec(text), z = x || y;
      if (!z) break;
      const from = at + z[0].search(/\d/);
      if (!(x ? add(from, at + z[0].length, b, +x[1], +x[2], +x[3] || 0) : add(from, at + z[0].length, b, ch, +y[1], +y[2] || 0))) break;
      if (x) ch = +x[1];
      at += z[0].length;
    }
    REF_RE.lastIndex = at;
  }
  return out;
}

// ---------------------------------------------------------------- searching the Bible text
/* In the Bible that is open: verses with the words next to each other first, then with all the words, then (when there
   are few) with all but one. A word also finds longer ones that start with it (hart: harten).
   Exact: only the whole words, right after each other in this order; when no verse has that, the search above. */
/** "all" or "exact": its own choice, apart from the one for the sermons (searchMode). This device. */
const bibleMode = () => (store.get("bibleMode", "all") === "exact" ? "exact" : "all");
function paintBibleMode() {
  const b = $("bible-exact"), exact = bibleMode() === "exact";
  b.textContent = exact ? "Exact" : "All words";
  b.classList.toggle("on", exact);
  b.title = exact ? "Exact: the whole words right after each other, in this order. Tap for: all the words, anywhere in the verse"
    : "All words: anywhere in the verse, also as the start of a longer word. Tap for: exact (the whole words right after each other)";
}
const bibleFold = (t) => fold(t).replace(/œ/g, "oe").replace(/æ/g, "ae");
const bibleWords = (t) => bibleFold(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const bibleIndex = {};  // id → {at: [[b, c, v], …], text: [" in the beginning …", …]}
function indexBible(id = state.bibleId) {
  if (bibleIndex[id]) return bibleIndex[id];
  const at = [], raw = [];
  bibleCache[id].books.forEach((chapters, b) => chapters.forEach((verses, c) => verses.forEach((t, v) => {
    if (t) { at.push([b, c + 1, v + 1]); raw.push(t.replace(/\n/g, " ")); }
  })));
  const text = bibleFold(raw.join("\n")).replace(/[^\p{L}\p{N}\n]+/gu, " ").split("\n").map((t) => ` ${t}`);
  return (bibleIndex[id] = { at, text });
}
const BIBLE_STEP = 100;  // verses drawn at a time (more while scrolling)
let bibleHits = null;    // {words, groups: [[title, [index, …]], …], shown}
function searchBible(text) {
  const words = bibleWords(text), ix = indexBible(), exact = bibleMode() === "exact";
  if (exact) {
    const whole = ` ${words.join(" ")} `, found = [];
    ix.text.forEach((t, i) => { if (`${t} `.includes(whole)) found.push(i); });
    if (found.length) return { words, exact, shown: BIBLE_STEP, groups: [["", found]] };
  }
  const together = [], all = [], nearly = [], phrase = ` ${words.join(" ")}`;
  const has = words.map(() => 0), some = [];
  ix.text.forEach((t, i) => {
    if (t.includes(phrase)) { together.push(i); return; }
    let miss = 0, gone = -1;
    words.forEach((w, k) => { if (t.includes(` ${w}`)) has[k]++; else { miss++; gone = k; } });
    if (!miss) all.push(i); else if (miss === 1 && words.length > 2) some.push([i, gone]);
  });
  if (together.length + all.length < 20) {  // remembered not quite right: the verses that miss the most common word first
    nearly.push(...some.sort((a, b) => has[b[1]] - has[a[1]] || a[0] - b[0]).slice(0, 30).map((x) => x[0]));
  }
  const one = words.length < 2;
  return { words, loose: exact, shown: BIBLE_STEP,
           groups: [[one ? "" : "The words together", together], ["All the words", all], ["All but one of the words", nearly]].filter((g) => g[1].length) };
}
/** A verse with the found words marked (exact: only where they stand together). */
function markBible(text, words, exact) {
  const toks = [...text.matchAll(/[\p{L}\p{N}]+/gu)], f = toks.map((m) => bibleFold(m[0])), on = new Set();
  f.forEach((x, i) => {
    if (!exact) { if (words.some((w) => x.startsWith(w))) on.add(i); }
    else if (words.every((w, j) => f[i + j] === w)) words.forEach((_, j) => on.add(i + j));
  });
  let out = "", last = 0;
  for (const i of on) {
    const m = toks[i];
    out += esc(text.slice(last, m.index)) + `<mark>${esc(m[0])}</mark>`;
    last = m.index + m[0].length;
  }
  return out + esc(text.slice(last));
}
function onBibleSearch() {
  const q = $("bible-search").value.trim(), on = bibleWords(q).join("").length > 1;
  document.querySelector(".bible-cols").classList.toggle("searching", on);
  document.querySelector(".bible-cols").classList.remove("picked");
  if (!on) { bibleHits = null; $("bible-hits").innerHTML = ""; return; }
  bibleHits = searchBible(q);
  const ref = findRefs(q.replace(/^\p{L}/u, (x) => x.toUpperCase()))[0];
  bibleHits.ref = ref && ref.s === 0 && ref.e === q.length ? ref : null;
  const n = new Array(66).fill(0), sel = $("bible-hits-in"), was = sel.value, ix = indexBible();
  for (const [, list] of bibleHits.groups) for (const i of list) n[ix.at[i][0]]++;
  const sum = (a, b) => n.slice(a, b).reduce((x, y) => x + y, 0);
  sel.innerHTML = "";
  sel.add(new Option(`Whole Bible (${sum(0, 66)})`, "0-66"));
  for (const [label, a, b] of [["Old Testament", 0, 39], ["New Testament", 39, 66]]) if (sum(a, b)) sel.add(new Option(`${label} (${sum(a, b)})`, `${a}-${b}`));
  n.forEach((k, b) => { if (k) sel.add(new Option(`${bookName(b)} (${k})`, `${b}-${b + 1}`)); });
  sel.value = [...sel.options].some((o) => o.value === was) ? was : "0-66";
  sel.classList.toggle("hidden", !sum(0, 66));
  renderBibleHits();
  $("bible-hits").scrollTop = 0;
}
function renderBibleHits() {
  const ol = $("bible-hits"), h = bibleHits, ix = indexBible();
  if (!h) return;
  const [from, to] = ($("bible-hits-in").value || "0-66").split("-").map(Number);
  const groups = h.groups.map(([t, list]) => [t, list.filter((i) => ix.at[i][0] >= from && ix.at[i][0] < to)]).filter((g) => g[1].length);
  const total = groups.reduce((a, g) => a + g[1].length, 0);
  $("bible-hits-title").textContent = total === 1 ? "1 VERSE" : `${total} VERSES`;
  ol.innerHTML = "";
  if (h.ref) {
    const li = el("li", "go", `Go to ${itemLabel({ kind: "bible", ...h.ref })}`);
    li.onclick = () => { setField("bible-search", ""); onBibleSearch(); openChapter(h.ref.b, h.ref.c, { start: h.ref.v1, end: h.ref.v2 }); };
    ol.append(li);
  }
  if (h.loose && total) ol.append(el("li", "info", `Not found exactly like this. ${h.words.length > 1 ? "Verses with these words" : "Longer words that start with it"}:`));
  let left = h.shown;
  for (const [title, list] of groups) {
    if (left <= 0) break;
    if (title && (groups.length > 1 || title !== "The words together")) ol.append(el("li", "group", `${title} · ${list.length}`));
    for (const i of list.slice(0, left)) {
      const [b, c, v] = ix.at[i], li = el("li", "hit"), t = el("div", "t");
      t.innerHTML = markBible(verseText(b, c, v), h.words, h.exact);
      li.append(el("b", "", `${bookName(b)} ${c}:${v}`), t);
      li.classList.toggle("active", h.at === i);
      li.onclick = () => {
        h.at = i;
        for (const x of ol.querySelectorAll(".active")) x.classList.remove("active");
        li.classList.add("active");
        $("bible-search").blur();
        document.querySelector(".bible-cols").classList.add("picked");  // phones: the chapter comes under the results
        openChapter(b, c, { start: v, end: v });
      };
      ol.append(li);
    }
    left -= list.length;
  }
  if (total > h.shown) {
    const more = el("li", "more", `${total - h.shown} more…`);
    more.onclick = () => { h.shown += BIBLE_STEP; const y = ol.scrollTop; renderBibleHits(); ol.scrollTop = y; };
    ol.append(more);
  }
  if (!total && !h.ref) {
    ol.append(el("li", "info", `No verse with these words in the ${(BIBLES.find((b) => b.id === state.bibleId) || BIBLES[0]).name}.`));
    for (const b of BIBLES) if (b.id !== state.bibleId) {
      const li = el("li", "go", `Search in the ${b.name}`);
      li.onclick = async () => { $("bible-select").value = b.id; await $("bible-select").onchange(); };
      ol.append(li);
    }
  }
}
function initBibleSearch() {
  let timer = 0;
  $("bible-search").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(onBibleSearch, $("bible-search").value ? 220 : 0); });
  $("bible-search-form").addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(timer); $("bible-search").blur(); onBibleSearch(); });
  paintBibleMode();
  $("bible-exact").onclick = () => {
    store.set("bibleMode", bibleMode() === "exact" ? "all" : "exact");
    paintBibleMode();
    clearTimeout(timer);
    onBibleSearch();
  };
  $("bible-hits-in").onchange = () => { if (bibleHits) bibleHits.shown = BIBLE_STEP; renderBibleHits(); $("bible-hits").scrollTop = 0; };
  $("bible-hits").addEventListener("scroll", () => {
    const ol = $("bible-hits"), more = ol.querySelector(".more");
    if (more && ol.scrollTop + ol.clientHeight > ol.scrollHeight - 300) more.onclick();
  }, { passive: true });
}

// ---------------------------------------------------------------- selection (verses & paragraphs)
const upTo = (a, b) => Array.from({ length: Math.max(1, (b || a) - a + 1) }, (_, i) => a + i);
/** What is chosen: {...ctx, ns: the numbers in order, start, end: the first and the last of them}; null for none. */
function chosen(ctx, numbers) {
  const ns = [...new Set(numbers)].sort((p, q) => p - q);
  return ns.length ? { ...ctx, ns, start: ns[0], end: ns[ns.length - 1] } : null;
}
/** [[first, last]…] of the numbers that are next to each other. all: every number there is (a sermon can skip one). */
function runs(ns, all = null) {
  const out = [], place = new Map((all || []).map((n, i) => [n, i])), at = (n) => (place.has(n) ? place.get(n) : n);
  for (const n of ns) {
    const last = out[out.length - 1];
    if (last && at(n) === at(last[1]) + 1) last[1] = n; else out.push([n, n]);
  }
  return out;
}
const runsOf = (s) => runs(s.ns, s.kind === "sermon" ? (paraCache[`${s.lang}/${s.code}`] || []).map(([n]) => n) : null);
const runsText = (s) => runsOf(s).map(([a, b]) => range(a, b)).join(", ");
/** A tap chooses a verse or paragraph; a tap on a chosen one takes it out again. */
function tapItem(ctx, n) {
  const s = state.sel;
  const same = s && s.kind === ctx.kind && (ctx.kind === "bible" ? s.b === ctx.b && s.c === ctx.c : s.code === ctx.code);
  state.sel = chosen(ctx, !same ? [n] : s.ns.includes(n) ? s.ns.filter((x) => x !== n) : [...s.ns, n]);
  paintSelection();
  if (state.sel) clearOfAddbar(ctx.kind === "bible" ? "verse-list" : "para-list", n);
}
/** The bar with Clear / Copy / Add floats over the list: room for it at the end of the list (so the last verses
    can be scrolled clear of it), and the verse just tapped is moved out from under it. */
function placeAddbar() {
  const bar = $("addbar"), top = !!store.get("addbarTop", false);
  bar.classList.toggle("top", top);
  $("addbar-move").textContent = top ? "↓" : "↑";
  $("addbar-move").title = top ? "Move this bar to the bottom" : "Move this bar to the top";
  const shown = !bar.classList.contains("hidden");
  document.body.classList.toggle("sel-on", shown);
  document.body.classList.toggle("addbar-at-top", top);
  if (!shown) return;
  const list = ["verse-list", "para-list"].map($).find((e) => e.offsetParent);
  if (top && list) {  // at the top of the list, not over the search box and tabs
    const pane = bar.offsetParent || bar.parentElement;
    bar.style.top = `${list.getBoundingClientRect().top - pane.getBoundingClientRect().top + 8}px`;
  } else bar.style.top = "";
  document.documentElement.style.setProperty("--addbar-space", `${bar.offsetHeight + 20}px`);
}
function clearOfAddbar(listId, n) {
  const bar = $("addbar"), list = $(listId), li = list.querySelector(`li[data-n="${n}"]`);
  if (!li || bar.classList.contains("hidden")) return;
  const b = bar.getBoundingClientRect(), r = li.getBoundingClientRect();
  if (r.bottom > b.top - 6 && r.top < b.bottom + 6)  // under the bar: move it into the free part of the list
    list.scrollTop += bar.classList.contains("top") ? r.top - (b.bottom + 8) : r.bottom - (b.top - 8);
}
function paintSelection() {
  const s = state.sel, ns = new Set(s ? s.ns : []);
  for (const [listId, kind] of [["verse-list", "bible"], ["para-list", "sermon"]]) {
    const here = s && s.kind === kind && (kind === "bible" ? s.b === state.book && s.c === state.chapter : state.sermon && s.code === state.sermon.code);
    for (const li of $(listId).children) {
      const n = +li.dataset.n, on = !!here && ns.has(n);
      li.classList.toggle("sel", on);
    }
  }
  if (conn.info) paintLive();  // connected: also the coral frame on what is live
  const bar = $("addbar");
  if (!s) { bar.classList.add("hidden"); placeAddbar(); return; }
  bar.classList.remove("hidden");
  $("addbar-label").textContent = s.kind === "bible"
    ? `${bookName(s.b)} ${s.c}:${runsText(s)}`
    : `${s.code} ¶${runsText(s)}  ${sermonTitle(s.code, s.lang)}`;
  placeAddbar();
}
function addSelection() {
  const s = state.sel;
  if (!s) return;
  // verses that are not next to each other: an item for each group
  addItem(...runsOf(s).map(([v1, v2]) => (s.kind === "bible" ? { kind: "bible", b: s.b, c: s.c, v1, v2 } : { kind: "sermon", code: s.code, v1, v2, lang: s.lang })));
  state.sel = null;
  paintSelection();
}
/** The selected verses / paragraphs as text, with the reference, to paste elsewhere. */
async function copySelection() {
  const s = state.sel;
  if (!s) return;
  let head, lines = [];
  if (s.kind === "bible") {
    head = `${bookName(s.b)} ${s.c}:${runsText(s)} (${state.bibleId})`;
    for (const v of s.ns) lines.push(s.start === s.end ? verseText(s.b, s.c, v) : `${v} ${verseText(s.b, s.c, v)}`);
  } else {
    head = `${s.code} ¶${runsText(s)} ${sermonTitle(s.code, s.lang)}`.trim();
    const paras = new Map(paraCache[`${s.lang}/${s.code}`] || (state.sermon ? state.sermon.paras : []));
    for (const n of s.ns) if (paras.has(n)) lines.push(s.start === s.end ? paras.get(n) : `${n} ${paras.get(n)}`);
  }
  const text = `${head}\n${lines.join("\n")}`;
  try {
    await navigator.clipboard.writeText(text);
  } catch {  // older browsers
    const ta = el("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (!ok) return toast("Copying is not possible here.");
  }
  toast(`Copied: ${head}`);
}
/** Connected: put the selected verse / paragraph on the screen right away. Next goes through the chosen ones, then to the next item. */
function presentSelection() {
  const s = state.sel;
  if (!s) return;
  const ref = s.kind === "bible" ? { kind: "bible", b: s.b, c: s.c, v1: s.start }
                                 : { kind: "sermon", code: s.code, v1: s.start };
  if (!canControl()) return;
  cmd("present", { ref, vs: s.ns });
  toast(`Live: ${$("addbar-label").textContent}`);
}

// ---------------------------------------------------------------- sermons
async function api(path) {
  const m = path.match(/^fra\/sermons\/([^/?]+)\/blocks$/), code = m && decodeURIComponent(m[1]).toUpperCase();
  if (m && mhSource("fra", code) === "fr") {
    try {
      const data = await mhGet(`fr/sermons/${code}/blocks`);
      if ((data.blocks || []).length) return data;
    } catch { /* not now (no internet): the other French, which may be on this device */ }
  }
  return mhGet(path);
}
async function mhGet(path) {
  const res = await fetch(API + path, conn.info ? { headers: { "X-BP-Token": conn.token || "" } } : undefined);
  if (!res.ok) throw new Error(`Message Hub: ${res.status}`);
  return res.json();
}
/** Message Hub's markup out of a paragraph: "@@" starts a Scripture line and "%#" / "%%" a song line
    (both become a new line), "^^word^^" marks the KJV's italics, "++word++" emphasis, "**title**" a title,
    "==" a heading, and a stray "\" is a typo in the source. */
function cleanText(t) {
  return (t || "").replace(/[\u0002\u0003\u001f]/g, "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ")
    .replace(/\^\^|\+\+|\*\*|==/g, "").replace(/\\/g, "").replace(/\s*(@@|%[#%])\s*/g, "\n").replace(/ {2,}/g, " ").trim();
}
function sermonTitle(code, lang) {
  const info = state.sermonIndex[code] || {};
  return ((lang && (info[lang] || (moreTitles[lang] || {})[code])) || sermonInfo(info) || [""])[0];
}
/** Message Hub's list of the sermons in a language (French: both lists as one). */
async function mhList(lang) {
  if (lang !== "fra") return api(`${lang}/sermons`);
  const [all, first] = await Promise.all([api("fra/sermons"), api("fr/sermons").catch(() => [])]), of = (s) => s.dateCode.toUpperCase();
  if (!first.length) return all;
  frCodes = new Set(first.map(of));
  store.set("frCodes", [...frCodes]);
  return [...all.filter((s) => !frCodes.has(of(s))), ...first];
}
/** [title, place, date] of an index entry: in the language last chosen, else the first language shown that has it. */
function sermonInfo(info, lang = state.sermonLang) {
  return info[lang] || SERMON_LANGS.map((l) => info[l]).find(Boolean) || Object.values(info)[0];
}
/** The titles of the sermons in one more language (All notes or an outline in French, say, while the laptop or this device
    only has the lists in Dutch and English). Kept for a month, so they are also there without internet. */
const titlesTried = new Set();
async function loadTitles(lang) {
  if (titlesTried.has(lang)) return false;
  titlesTried.add(lang);
  const key = `titles.${lang}`, kept = store.get(key, null), had = kept && kept.data;
  let data = had;
  if (!had || Date.now() - kept.t > 30 * 24 * 3600 * 1000) {
    try {
      data = {};
      for (const s of await mhList(lang)) data[s.dateCode.toUpperCase()] = [s.title, s.location, s.date];
      store.set(key, { t: Date.now(), data });
    } catch (e) {
      blog(`titles of the sermons (${lang}): not loaded (${(e && e.message) || e})`);
      if (!had) { setTimeout(() => titlesTried.delete(lang), 60000); return false; }
      data = had;
    }
  }
  if (conn.info && sermonIndexReady) await sermonIndexReady;  // it would take the place of this
  moreTitles[lang] = data;
  return true;
}
const moreTitles = {};  // language → {code: [title, place, date]}
let sermonIndexReady = null;  // connected: done when the laptop's list of sermons is here (see loadSermonParas)
function loadSermonIndex() {
  const job = readSermonIndex();
  if (conn.info) sermonIndexReady = job;
  return job;
}
async function readSermonIndex() {
  if (conn.info) {  // the laptop's own list, in the languages the laptop has
    for (let i = 0; i < 4; i++) {
      try {
        const res = await fetch("data/sermons-index.json", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        state.sermonIndex = await res.json();
        break;
      } catch (e) {
        blog(`list of sermons: not loaded (${(e && e.message) || e})`);
        await new Promise((r) => setTimeout(r, 400 * (i + 1)));
      }
    }
    const there = new Set(Object.values(state.sermonIndex).flatMap((x) => Object.keys(x)));
    SERMON_LANGS = [...DEFAULT_SERMON_LANGS, "fr", ...there].filter((l, i, a) => there.has(l) && a.indexOf(l) === i);
    if (!SERMON_LANGS.includes(state.sermonLang) && state.sermonLang === "fra" && there.has("fr")) state.sermonLang = "fr";
    renderSermonList();
    return;
  }
  const cached = store.get("sermonIndex", null);
  if (cached) state.sermonIndex = cached.data;
  else {
    try { state.sermonIndex = await (await fetch("data/sermons-index.json")).json(); } catch { /* offline first start */ }
  }
  renderSermonList();
  renderList();  // the list shows sermon titles
  const week = 7 * 24 * 3600 * 1000;
  // v4: the two French translations as one
  if (!cached || cached.v !== 4 || cached.langs !== SERMON_LANGS.join() || Date.now() - cached.t > week) refreshSermonIndex();
}
async function refreshSermonIndex() {
  const langs = SERMON_LANGS.slice();
  try {
    const lists = await Promise.all(langs.map(mhList));
    if (langs.join() !== SERMON_LANGS.join()) return;  // the choice changed meanwhile: that one fetches its own
    const index = {};
    langs.forEach((lang, k) => {
      for (const s of lists[k]) (index[s.dateCode.toUpperCase()] ||= {})[lang] = [s.title, s.location, s.date];
    });
    state.sermonIndex = index;
    for (const k of Object.keys(cabMemo)) delete cabMemo[k];
    store.set("sermonIndex", { t: Date.now(), v: 4, langs: langs.join(), data: index });
    if (!state.hits) renderSermonList();
    renderList();
  } catch { /* offline or slow server: keep the copy we have */ }
}
// ---------------------------------------------------------------- sermon years, finding and marking words
/** 1947 for 47-0412; 9999 for codes without a year (CAB-01), which Message Hub also sorts last. */
const yearOf = (code) => (/^\d\d-/.test(code) ? 1900 + Number(code.slice(0, 2)) : 9999);
const wantedYear = () => Number($("year-select").value) || 0;  // 0 = all years

function fillYearSelect() {
  const sel = $("year-select");
  const years = [...new Set(Object.keys(state.sermonIndex).map(yearOf))].sort((a, b) => a - b);
  const want = ["", ...years.map(String)];
  if ([...sel.options].map((o) => o.value).join() === want.join()) return;
  const cur = sel.value;
  sel.innerHTML = "";
  const other = Object.keys(state.sermonIndex).every((c) => yearOf(c) !== 9999 || c.startsWith("CAB-")) ? "Church Age Book" : "Other";
  for (const y of want) sel.add(new Option(y === "" ? "All years" : y === "9999" ? other : y, y));
  sel.value = want.includes(cur) ? cur : "";
}

/** "Find in this sermon": all the words, or a paragraph number ("14", "¶14"; 140-149 … while typing). */
function paraMatches(n, text) {
  const q = fold($("para-find").value).trim();
  if (!q) return true;
  const hay = fold(text);
  const m = q.match(/^¶?\s*(\d+)$/);
  if (m) return String(n).startsWith(m[1]) || new RegExp(`\\b${m[1]}\\b`).test(hay);
  return q.split(/\s+/).every((w) => hay.includes(w));
}
/** The words to mark: from "Find in this sermon", otherwise from the text search the sermon was opened from. */
function markTerms() {
  const q = fold($("para-find").value).trim();
  const m = q.match(/^¶?\s*(\d+)$/);
  if (m) return [m[1]];
  const src = q || fold((state.sermon && state.sermon.searchText) || "");
  return src.replace(/["“”„]/g, " ").split(/\s+/).filter((w) => w.length > 1);
}
/** The text as HTML with the terms in <mark> (accents and case ignored). */
function markHtml(text, terms) {
  if (!terms.length) return esc(text);
  let folded = "";
  const at = [];  // index in text for each character of folded
  for (let i = 0; i < text.length; i++) {
    const f = fold(text[i]);
    for (let k = 0; k < f.length; k++) at.push(i);
    folded += f;
  }
  const ranges = [];
  for (const t of terms) {
    for (let i = folded.indexOf(t); i >= 0; i = folded.indexOf(t, i + t.length)) {
      ranges.push([at[i], at[i + t.length - 1] + 1]);
    }
  }
  if (!ranges.length) return esc(text);
  ranges.sort((a, b) => a[0] - b[0]);
  let out = "", pos = 0;
  for (const [s, e] of ranges) {
    if (e <= pos) continue;
    const from = Math.max(s, pos);
    out += esc(text.slice(pos, from)) + "<mark>" + esc(text.slice(from, e)) + "</mark>";
    pos = e;
  }
  return out + esc(text.slice(pos));
}
/** The same sermon in the other language (same paragraph numbers): Find in this sermon looks there too. */
const otherLang = (lang) => (lang === "en" ? SERMON_LANGS.find((l) => l !== "en") || "nl" : "en");  // others: English
function otherParas() {
  const s = state.sermon, paras = s && paraCache[`${otherLang(s.lang)}/${s.code}`];
  return paras ? new Map(paras) : null;
}
async function loadOtherLang(code, lang) {
  const other = otherLang(lang), key = `${other}/${code}`;
  if (paraCache[key] || !(state.sermonIndex[code] || {})[other]) return;
  try {
    const data = await api(`${other}/sermons/${code}/blocks`);
    paraCache[key] = (data.blocks || []).map((b) => [b.blockNumber, cleanText(b.blockText)]);
  } catch { return; }
  if (state.sermon && state.sermon.code === code && $("para-find").value.trim()) applyParaFind();
}
function applyParaFind() {
  if (!state.sermon) return;
  const terms = markTerms(), other = otherParas();
  const otherTag = langTag(otherLang(state.sermon.lang));
  const ol = $("para-list");
  // search emptied: stay at the selected paragraph (or the one at the top), not back to ¶1
  let anchor = null;
  if (!$("para-find").value.trim() && ol.querySelector("li.hidden")) {
    const top = ol.getBoundingClientRect().top;
    anchor = ol.querySelector("li.sel") ||
      [...ol.children].find((li) => li.dataset.n && !li.classList.contains("hidden") && li.getBoundingClientRect().bottom > top);
  }
  let shown = 0, total = 0;
  for (const li of ol.children) {
    if (!li.dataset.n) continue;
    const text = li.dataset.text, n = Number(li.dataset.n);
    let ok = paraMatches(n, text);
    const there = !ok && other && other.has(n) && paraMatches(n, other.get(n));  // found in the other language
    ok = ok || there;
    li.classList.toggle("hidden", !ok);
    li.querySelector(".t").innerHTML = markHtml(text, terms) + (there ? ` <span class="found-in">found in ${otherTag}</span>` : "");
    total++;
    shown += ok;
  }
  $("para-count").textContent = $("para-find").value.trim() && total ? `${shown} of ${total}` : "";
  if (anchor) ol.scrollTop += anchor.getBoundingClientRect().top - ol.getBoundingClientRect().top
    - (anchor.classList.contains("sel") ? ol.clientHeight / 3 : 0);
}
/** Enter in "Find in this sermon": select the first match. */
function firstParaMatch() {
  const li = [...$("para-list").children].find((x) => x.dataset.n && !x.classList.contains("hidden"));
  if (!li || !state.sermon) return;
  const n = Number(li.dataset.n);
  state.sel = chosen({ kind: "sermon", code: state.sermon.code, lang: state.sermon.lang }, [n]);
  paintSelection();
  scrollInList(li);
}

function renderSermonList() {
  state.hits = null;
  fillYearSelect();
  const ul = $("sermon-list");
  const words = fold($("sermon-find").value).split(/\s+/).filter(Boolean);
  const year = wantedYear();
  const codes = Object.keys(state.sermonIndex).sort((a, b) => (a.startsWith("CAB") - b.startsWith("CAB")) || a.localeCompare(b));
  ul.innerHTML = "";
  let shown = 0;
  for (const code of codes) {
    const info = state.sermonIndex[code];
    if (year && yearOf(code) !== year) continue;
    if (!SERMON_LANGS.some((l) => info[l])) continue;  // only in languages not shown (an older copy of the list)
    if (words.length) {
      const hay = fold([code, ...Object.values(info).flat()].join(" "));
      if (!words.every((w) => hay.includes(w))) continue;
    }
    if (++shown > 400) continue;  // keep the list light; filtering narrows it down
    const [title, place, date] = sermonInfo(info);
    const li = el("li", state.sermon && state.sermon.code === code ? "active" : "");
    const l1 = el("div", "line1"); l1.append(el("span", "code", code), el("span", "name", title));
    const about = code.startsWith("CAB-") ? ["Church Age Book", cabSermon(code)] : [place, date];
    const meta = el("div", "meta"); meta.append(el("span", "place", about.filter(Boolean).join(" · ")));
    for (const lang of SERMON_LANGS) {
      if (!info[lang]) continue;
      const have = onDevice && onDevice.has(`${lang}/${code}`);
      const tag = el("span", have ? "tag have" : "tag", langTag(lang));
      tag.title = langName(lang);
      if (have) tag.title += ": on this device, opens without internet";
      meta.append(tag);
    }
    li.append(l1, meta);
    li.onclick = () => openSermon(code);
    ul.appendChild(li);
  }
  $("sermon-list-title").textContent = shown > 400 ? `SERMONS · 400 of ${shown}` : `SERMONS · ${shown}`;
  $("sermon-list-title").title = shown > 400 ? "Type a code, title or place to find the others" : "";
  if (!codes.length) ul.innerHTML = '<li class="info">The sermon list is loading…</li>';
}
const paraCache = {};
let sermonOpening = 0;  // only the sermon (language) asked for last is shown, also when an earlier one loads slower
/** flash: a coral flash on paragraph num (when jumping to it); not when only the language is switched. */
async function openSermon(code, num, lang, searchText = null, flash = true) {
  const ticket = ++sermonOpening;
  code = code.toUpperCase();
  const info = state.sermonIndex[code] || {};
  lang = lang || (info[state.sermonLang] ? state.sermonLang : SERMON_LANGS.find((l) => info[l]) || "en");
  for (const li of $("sermon-list").querySelectorAll("li.active")) li.classList.remove("active");
  $("para-title").textContent = `${code} · ${sermonTitle(code, lang) || ""}`.toUpperCase();
  renderParaLangs(code, lang);
  const ol = $("para-list");
  ol.innerHTML = '<li class="info">Loading…</li>';
  const key = `${lang}/${code}`;
  try {
    if (!paraCache[key]) {
      const data = await api(`${lang}/sermons/${code}/blocks`);
      paraCache[key] = (data.blocks || []).map((b) => [b.blockNumber, cleanText(b.blockText)]);
      if (onDevice && !conn.info) onDevice.add(key);  // the service worker keeps an opened sermon
    }
  } catch (e) {
    if (ticket === sermonOpening) ol.innerHTML = `<li class="info">Could not load this sermon (${navigator.onLine ? e.message : "no internet"}).</li>`;
    return;
  }
  if (ticket !== sermonOpening) return;  // another sermon or language was chosen meanwhile
  state.sermon = { code, lang, paras: paraCache[key], searchText };
  const keep = state.sel && state.sel.kind === "sermon" && state.sel.code === code && num === state.sel.start ? state.sel.ns : [num];
  if (state.sel && state.sel.kind === "sermon" && (state.sel.code !== code || state.sel.lang !== lang)) state.sel = null;
  if (num) state.sel = chosen({ kind: "sermon", code, lang }, keep);
  ol.innerHTML = "";
  for (const [n, text] of state.sermon.paras) {
    const li = el("li");
    li.dataset.n = n;
    li.dataset.text = text;
    li.append(el("span", "n", n), el("span", "t", text));
    li.onclick = () => tapItem({ kind: "sermon", code, lang }, n);
    ol.appendChild(li);
  }
  applyParaFind();
  loadOtherLang(code, lang);
  // a paragraph asked for by number must be visible
  if (num && ol.querySelector(`li[data-n="${num}"].hidden`)) { setField("para-find", ""); applyParaFind(); }
  paintSelection();
  paintLive();  // the coral frame of what is live on the laptop (console), in either language
  if (num) {
    scrollToItem("para-list", num);
    const li = ol.querySelector(`li[data-n="${num}"]`);
    if (li && flash) { li.classList.add("flash"); setTimeout(() => li.classList.remove("flash"), 1600); }
  } else ol.scrollTop = 0;
}
function renderParaLangs(code, lang) {
  const box = $("para-lang");
  box.innerHTML = "";
  const info = state.sermonIndex[code] || {};
  for (const l of SERMON_LANGS) {
    if (!info[l]) continue;
    const b = el("button", l === lang ? "active" : "", langTag(l));
    b.title = langName(l);
    b.onclick = () => {
      state.sermonLang = l;
      store.set("sermonLang", l);
      openSermon(code, state.sel && state.sel.code === code ? state.sel.start : null, l, state.sermon && state.sermon.searchText, false);
    };
    box.appendChild(b);
  }
}

// full-text search on the Message Hub server (all sermons, no download needed)
const hitYear = (hit) => yearOf((hit.dateCode || "").toUpperCase());

/** Message Hub cannot filter on a year, but it sorts the hits by date. Find the first page that
    reaches the year by looking at several pages at once: about 4 rounds instead of 10 one by one. */
async function seekYear(fetchPage, year, first, pages) {
  const lastYear = (r) => { const qs = r.quotes || []; return qs.length ? hitYear(qs[qs.length - 1]) : 9999; };
  const seen = new Map([[1, first]]);
  let lo = 1, hi = pages;  // the answer is in [lo, hi]
  while (lo < hi) {
    const n = Math.min(6, hi - lo), probes = [];
    for (let k = 0; k < n; k++) probes.push(lo + Math.floor(((hi - lo) * k) / n));
    const res = await Promise.all(probes.map((p) => seen.get(p) || fetchPage(p)));
    probes.forEach((p, i) => seen.set(p, res[i]));
    for (let i = 0; i < probes.length; i++) {
      if (lastYear(res[i]) < year) lo = probes[i] + 1;
      else { hi = probes[i]; break; }
    }
  }
  return { page: lo, pages, cached: seen.get(lo) };
}

// full-text search: on this device for a language whose sermons are all here, otherwise on the Message Hub server
/** Message Hub's search, remembered for a few minutes (the count shown while typing is the first page of results). */
const mhMemo = new Map();
function mhSearch(lang, text, match, page) {
  const key = `${lang}|${match}|${page}|${text}`, hit = mhMemo.get(key);
  if (hit && Date.now() - hit.t < 5 * 60e3) return hit.p;
  const p = api(`${lang}/sermons/search?` + new URLSearchParams({
    searchText: text, fullText: "false", languageCode: lang, filter: 0, match, pageNumber: page, sermonId: 0 }));
  mhMemo.set(key, { t: Date.now(), p });
  p.catch(() => mhMemo.delete(key));
  if (mhMemo.size > 200) mhMemo.delete(mhMemo.keys().next().value);
  return p;
}
/* French is searched in both translations: in "fr", and in "fra" without the sermons that "fr" has. How many that leaves is
   only known when all is on one page; else about as many as "fra" finds in all its sermons. */
const frRest = (r) => (r.offline ? r.quotes || [] : (r.quotes || []).filter((x) => !frCodes.has(x.dateCode.toUpperCase())));
function frTotal(r, first) {
  const all = (r.pageInfo && r.pageInfo.totalHits) || 0, one = ((r.pageInfo && r.pageInfo.pageCount) || 0) <= 1;
  return { total: one || r.offline ? (r.offline ? all : frRest(r).length) : Math.max(all - first, frRest(r).length), about: !one && !r.offline };
}
const asFrench = (quotes) => quotes.map((x) => ({ ...x, languageCode: "fra" }));
/** A page of Message Hub's search, for French of both translations together. */
async function mhSearchAll(lang, text, match, page) {
  if (lang !== "fra") return mhSearch(lang, text, match, page);
  const [r, f] = await Promise.all([mhSearch("fra", text, match, page), mhSearch("fr", text, match, page).catch(() => ({}))]);
  const n = (f.pageInfo && f.pageInfo.totalHits) || 0;
  return { quotes: asFrench([...(f.quotes || []), ...frRest(r)]),
           pageInfo: { totalHits: n + frTotal(r, n).total, pageCount: Math.max(...[r, f].map((x) => (x.pageInfo && x.pageInfo.pageCount) || 0)) } };
}
async function searchSermons(text, more = false) {
  const year = wantedYear();
  const q = (lang, match, page) => mhSearch(lang, text, match, page);
  const ul = $("sermon-list");
  if (!more) {
    ul.innerHTML = `<li class="info">Searching${year ? ` in ${year === 9999 ? "the other items" : year}` : ""}…</li>`;
    state.hits = { text, year, items: [], total: 0, next: {}, langs: SERMON_LANGS.slice(), local: {}, mode: searchMode() };
    remember(text);
  }
  const h = state.hits, SEARCH_LANGS = h.langs, words = searchWords(text);
  try {
    if (!more) {
      // on this device: a language whose sermons are all here (or any that has some, without internet)
      for (const l of SEARCH_LANGS) {
        if (!isComplete(l) && (navigator.onLine || !onDeviceCount(l))) continue;
        const job = localIndex(l);
        if (!(lidx[l] && lidx[l].n === onDeviceCount(l))) {
          ul.innerHTML = `<li class="info">Loading the search on this device (${esc(langName(l))})… <span class="idx-pct"></span></li>`;
          paintIndexProgress();
        }
        try { h.local[l] = await job; } catch { /* then online */ }
      }
      if (SEARCH_LANGS.includes("fra") && !h.local.fra) SEARCH_LANGS.splice(SEARCH_LANGS.indexOf("fra"), 0, "fr");  // both translations
      const first = async (l, match) => {
        const ix = h.local[l];
        if (ix) {
          const ks = localFind(ix, words, match === 1, year);
          return { total: ks.length, next: ks.length ? { ks, page: 0 } : null };
        }
        let r;
        try { r = await q(l, match, 1); } catch (e) {
          if (l === "fr") return { total: 0, pages: 0 };
          if (!onDeviceCount(l)) throw e;
          h.local[l] = await localIndex(l);  // no connection: the sermons on this device
          h.partial = true;
          return first(l, match);
        }
        return { total: (r.pageInfo && r.pageInfo.totalHits) || 0, r, pages: (r.pageInfo && r.pageInfo.pageCount) || 0 };
      };
      // Exact: the words right after each other, in this order (if nothing is found that way: all the words, anywhere
      // in the paragraph, and the title says so). All words: straight away.
      let match = h.mode === "exact" ? 1 : 0;
      let res = await Promise.all(SEARCH_LANGS.map((l) => first(l, match)));
      if (match === 1 && res.every((x) => !x.total)) {
        match = 0;
        res = await Promise.all(SEARCH_LANGS.map((l) => first(l, match)));
      }
      h.match = match;
      const both = SEARCH_LANGS.indexOf("fr"), rest = res[SEARCH_LANGS.indexOf("fra")];
      if (both >= 0 && rest && rest.r) {
        const n = frTotal(rest.r, res[both].total);
        rest.total = n.total;
        h.about = n.about;
      }
      h.total = res.reduce((n, x) => n + x.total, 0);
      // all on this device: also the count of the other way (exact / all words), to see the difference
      h.other = words.length > 1 && SEARCH_LANGS.every((l) => h.local[l])
        ? SEARCH_LANGS.reduce((n, l) => n + localFind(h.local[l], words, match !== 1, year).length, 0) : null;
      await Promise.all(SEARCH_LANGS.map(async (l, i) => {
        const x = res[i];
        if (h.local[l]) { h.next[l] = x.next; return; }
        h.next[l] = !x.pages ? null : year ? await seekYear((p) => q(l, match, p), year, x.r, x.pages)
                                           : { page: 1, pages: x.pages, cached: x.r };
      }));
      noteResult(h);
    }
    // one page per language
    const got = await Promise.all(SEARCH_LANGS.map(async (l) => {
      const n = h.next[l];
      if (!n) return [];
      if (n.ks) {  // on this device: 50 at a time
        h.next[l] = (n.page + 1) * 50 < n.ks.length ? { ks: n.ks, page: n.page + 1 } : null;
        return localQuotes(l, h.local[l], n.ks.slice(n.page * 50, n.page * 50 + 50), words, h.match === 1);
      }
      const r = n.cached || await q(l, h.match, n.page);
      let quotes = r.quotes || [];
      const past = year && quotes.length && hitYear(quotes[quotes.length - 1]) > year;
      h.next[l] = n.page < n.pages && !past ? { page: n.page + 1, pages: n.pages } : null;
      if (l === "fr" || (l === "fra" && SEARCH_LANGS.includes("fr"))) quotes = asFrench(l === "fr" ? quotes : frRest(r));
      return year ? quotes.filter((x) => hitYear(x) === year) : quotes;
    }));
    for (const g of got) h.items.push(...g);
    h.more = SEARCH_LANGS.some((l) => h.next[l]);
  } catch (e) {
    ul.innerHTML = `<li class="info">${navigator.onLine ? "Search failed: " + esc(e.message) : "Searching needs internet (or the sermons on this device: Download all…)."}</li>`;
    return;
  }
  // with a year, a page can hold few hits of that year: read on until there is something to show
  if (h.year && h.more && h.items.length < 20) return searchSermons(text, true);
  renderHits();
}
function renderHits() {
  const h = state.hits, ul = $("sermon-list");
  ul.innerHTML = "";
  const count = h.year ? `${h.items.length}${h.more ? "+" : ""}` : `${h.about ? "about " : ""}${h.total}`;
  const n = h.year ? h.items.length : h.total;
  $("sermon-list-title").textContent = `FOUND · ${count} paragraph${n === 1 ? "" : "s"}` +
    (h.year ? ` in ${h.year === 9999 ? "other" : h.year}` : "") +
    (!n || h.text.trim().split(/\s+/).length < 2 ? "" : h.match === 1 ? " · exact" :
      h.mode === "exact" ? " · not exact: all words" : " · all words") +
    (n && h.other != null && h.match === 1 ? ` (all words: ${h.other})` : n && h.other != null && h.mode !== "exact" ? ` (exact: ${h.other})` : "") +
    (h.partial ? " · only the sermons on this device" : h.langs.every((l) => h.local[l]) ? " · on this device" : "");
  for (const q of h.items) {
    const li = el("li");
    const code = q.dateCode.toUpperCase();
    const l1 = el("div", "line1");
    l1.append(el("span", "code", `${code} ¶${q.blockNumber}`), el("span", "name", q.title), el("span", "tag", langTag(q.languageCode)));
    const snip = el("div", "snippet");
    const safe = (q.blockText || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    snip.innerHTML = safe.replace(/\u0002/g, "<mark>").replace(/\u0003/g, "</mark>").replace(/[\u001f\r\n]+/g, " ")
      .replace(/@@|%[#%]/g, " ").replace(/\^\^|\\/g, "");
    li.append(l1, snip);
    li.onclick = () => {
      for (const x of ul.querySelectorAll("li.active")) x.classList.remove("active");
      li.classList.add("active");
      openSermon(code, q.blockNumber, q.languageCode, h.text);
    };
    ul.appendChild(li);
  }
  if (!h.items.length) ul.innerHTML = '<li class="info">Nothing found.</li>';
  if (h.more) {
    const more = el("li", "more", "More results…");
    more.onclick = () => { more.textContent = "Loading…"; searchSermons(h.text, true); };
    ul.appendChild(more);
  }
}
/** "exact" (the words right after each other) or "all" (all the words, anywhere in the paragraph). This device. */
const searchMode = () => (store.get("searchMode", "exact") === "all" ? "all" : "exact");
function paintSearchMode() {
  const b = $("sermon-exact");
  b.textContent = searchMode() === "exact" ? "Exact" : "All words";
  b.classList.toggle("on", searchMode() === "exact");
  b.title = searchMode() === "exact" ? "Exact: the words right after each other, in this order. Tap for: all the words, anywhere in the paragraph"
    : "All words: anywhere in the paragraph, in any order. Tap for: exact (the words right after each other)";
}

/* The searches done (Search the text of all sermons): kept on this device until Clear history, newest first.
   Each: {t: the words, m: "exact" | "all", at: when (ms), n: paragraphs found (null: not known)}. */
function searchHistory() {
  return store.get("searchHistory", []).map((x) => (typeof x === "string" ? { t: x, m: "exact", at: 0, n: null } : x));
}
const histKey = (x) => `${x.m}|${fold(x.t)}`;
function remember(text) {
  const t = text.trim();
  if (!t) return;
  const e = { t, m: searchMode(), at: Date.now(), n: null };
  store.set("searchHistory", [e, ...searchHistory().filter((x) => histKey(x) !== histKey(e))].slice(0, 1000));
}
/** The number found, with the search in the history (not for a search in one year). */
function noteResult(h) {
  if (h.year) return;
  const all = searchHistory(), e = all.find((x) => x.t === h.text.trim() && x.m === h.mode);
  if (!e) return;
  e.n = h.total;
  if (h.match === 0 && h.mode === "exact") e.loose = true;  // nothing exact: all the words
  store.set("searchHistory", all);
}
const histLabel = (x) => (x.m === "exact" && x.t.trim().includes(" ") ? `“${x.t}”` : x.t);
const histWhen = (x) => (x.at ? new Date(x.at).toLocaleString([], { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const histFound = (x) => (x.n == null ? "" : `${x.n} paragraph${x.n === 1 ? "" : "s"}${x.loose ? " (all words)" : ""}`);
/** Search again as then: the same words and the same kind (exact / all words). */
function searchAgain(x) {
  $("sermon-search").value = x.t;
  if (x.m !== searchMode()) { store.set("searchMode", x.m); paintSearchMode(); }
  $("search-history").classList.add("hidden");
  $("sermon-search").blur();
  setTab("sermons");
  searchSermons(x.t);
}
function clearHistory(after) {
  const kept = store.get("searchHistory", []);
  store.set("searchHistory", []);
  toastUndo("Search history cleared", () => { store.set("searchHistory", kept); if (after) after(); });
  if (after) after();
}

/** The search history as a page of its own: when, how many found; find in it, search again, remove. */
function showHistoryDialog() {
  $("search-history").classList.add("hidden");
  showDialog(`<div class="hist-head"><button id="hd-clear" class="ghost small">Clear</button>
      <h2>Search history</h2><button id="hd-close" class="ghost small" aria-label="Close">✕</button></div>
    <input id="hd-find" type="search" autocomplete="off" spellcheck="false" placeholder="Find in your searches…">
    <ul class="hist-list" id="hd-list"></ul>`, (d) => {
    d.classList.add("wide", "hist-dialog");
    const paint = () => {
      const typed = fold(d.querySelector("#hd-find").value.trim()), ul = d.querySelector("#hd-list");
      const all = searchHistory(), shown = all.filter((x) => !typed || fold(x.t).includes(typed));
      ul.innerHTML = "";
      d.querySelector("#hd-clear").disabled = !all.length;
      if (!shown.length) ul.innerHTML = `<li class="info">${all.length ? "No search with these words." : "No searches yet. They are kept here until you tap Clear."}</li>`;
      for (const x of shown.slice(0, 400)) {
        const li = el("li");
        const body = el("div", "hd-body");
        body.append(el("div", "hd-q", histLabel(x)),
                    el("div", "hd-meta", [histWhen(x), histFound(x), x.m === "exact" ? "exact" : "all words"].filter(Boolean).join("  ·  ")));
        const del = el("button", "sh-x", "✕");
        del.title = "Remove from the history";
        del.onclick = (e) => {
          e.stopPropagation();
          store.set("searchHistory", searchHistory().filter((y) => !(y.t === x.t && y.m === x.m)));
          paint();
        };
        li.append(body, del);
        li.onclick = () => { closeDialog(); searchAgain(x); };
        ul.append(li);
      }
    };
    d.querySelector("#hd-find").addEventListener("input", paint);
    d.querySelector("#hd-close").onclick = closeDialog;
    d.querySelector("#hd-clear").onclick = () => clearHistory(paint);
    paint();
  });
}

/* While typing in Search the text: suggestions with the number of paragraphs that have them (from the search on
   this device: at once; else Message Hub's count for the whole phrase, after a short pause), and earlier searches. */
let suggestTimer = 0, onlineTimer = 0, suggestSeq = 0;
function showSuggest() {
  clearTimeout(suggestTimer);
  suggestTimer = setTimeout(paintSuggest, 60);
}
function paintSuggest() {
  const box = $("search-history"), input = $("sermon-search"), seq = ++suggestSeq;
  if (document.activeElement !== input) { box.classList.add("hidden"); return; }
  const typed = input.value, words = searchWords(typed), hist = searchHistory();
  box.innerHTML = "";
  const section = (title, extra = []) => {
    const head = el("div", "sh-head");
    head.append(el("span", "", title), ...extra);
    box.append(head);
    const ul = el("ul");
    box.append(ul);
    return ul;
  };
  const row = (ul, label, count, onTap, cls = "") => {
    const li = el("li", cls);
    li.append(el("span", "sh-t", label));
    const c = el("span", "sh-n", count == null ? "" : String(count));
    li.append(c);
    li.onclick = onTap;
    ul.append(li);
    return c;
  };
  const histRows = (ul, items) => {
    for (const x of items) {
      const li = el("li");
      li.append(el("span", "sh-t", histLabel(x)), el("span", "sh-n", x.n == null ? "" : String(x.n)));
      const del = el("button", "sh-x", "✕");
      del.type = "button";
      del.title = "Remove from the history";
      del.onclick = (e) => {
        e.stopPropagation();
        store.set("searchHistory", searchHistory().filter((y) => !(y.t === x.t && y.m === x.m)));
        paintSuggest();
      };
      li.append(del);
      li.onclick = () => searchAgain(x);
      ul.append(li);
    }
  };
  const allBtn = () => { const b = el("button", "ghost small", "All…"); b.type = "button"; b.onclick = showHistoryDialog; return b; };
  if (!words.length) {  // nothing typed yet: the latest searches
    if (!hist.length) { box.classList.add("hidden"); return; }
    histRows(section(`Earlier searches · ${hist.length}`, [allBtn()]), hist.slice(0, 12));
    box.classList.remove("hidden");
    return;
  }
  // on this device, with the counts
  const local = SERMON_LANGS.filter((l) => lidx[l] && lidx[l].n === onDeviceCount(l));
  const waiting = SERMON_LANGS.filter((l) => !local.includes(l) && isComplete(l));
  for (const l of waiting) localIndex(l).then(() => { if (seq === suggestSeq) paintSuggest(); }).catch(() => {});
  const ul = section(local.length ? "Paragraphs on this device" : "Suggestions");
  const phrase = words.join(" ");
  const ending = /\s$/.test(typed);
  // what is typed, the way the button next to the field says: exact, or all the words anywhere (its count and its search)
  const exact = words.length < 2 || searchMode() === "exact";
  let localExact = 0;
  for (const l of local) localExact += localFind(lidx[l], words, exact, 0).length;
  const online = SERMON_LANGS.filter((l) => !local.includes(l) && !waiting.includes(l));
  const comps = !ending && local.length ? completions(local, words).filter(([w]) => w !== words[words.length - 1]).slice(0, 10) : [];
  // what is typed, exactly (not when only a half-typed word was found nowhere, while it can be completed)
  const exactCount = online.length || localExact || !comps.length
    ? row(ul, words.length > 1 && exact ? `“${phrase}”` : words.length > 1 ? `${phrase} (all words)` : phrase,
          online.length ? (local.length ? `${localExact} + …` : "…") : localExact,
          () => searchAgain({ t: typed.trim(), m: searchMode() }), "sh-main")
    : el("span");
  if (waiting.length) {
    const p = row(ul, `Loading the search on this device (${waiting.map(langName).join(", ")})…`, null, () => {}, "sh-wait");
    p.classList.add("idx-pct");
    paintIndexProgress();
  }
  for (const [w, n] of comps) {  // the last word, completed (with the words before it in the sermons), most found first
    const full = [...words.slice(0, -1), w].join(" ");
    // (the count: these words together; the search: the way the button says)
    row(ul, words.length > 1 ? `“${full}”` : full, exact ? n : null, () => searchAgain({ t: full, m: searchMode() }));
  }
  // Message Hub's count of the exact phrase, after a short pause in typing (also the first page of the results)
  clearTimeout(onlineTimer);
  if (online.length && navigator.onLine && phrase.length >= 3) {
    onlineTimer = setTimeout(async () => {
      try {
        const rs = await Promise.all(online.map((l) => mhSearchAll(l, typed.trim(), exact ? 1 : 0, 1)));
        if (seq !== suggestSeq) return;
        const n = rs.reduce((s, r) => s + ((r.pageInfo && r.pageInfo.totalHits) || 0), 0);
        exactCount.textContent = String(localExact + n);
      } catch { if (seq === suggestSeq) exactCount.textContent = local.length ? String(localExact) : ""; }
    }, 700);
  } else if (online.length) exactCount.textContent = local.length ? String(localExact) : "";
  const key = fold(typed.trim());
  const earlier = hist.filter((x) => fold(x.t).includes(key) && fold(x.t) !== key).slice(0, 5);
  if (earlier.length) histRows(section("Earlier searches", [allBtn()]), earlier);
  box.classList.remove("hidden");
}

// ---------------------------------------------------------------- searching on this device
/* With a language's sermons on this device (Download all), its text search runs here: at once, without internet,
   with suggestions and their counts while typing. The index of a language: all its paragraphs as one long text of
   plain words (lower case, no accents or punctuation), " \n " between paragraphs, and where each paragraph starts.
   It is built from the downloaded sermons once (some seconds) and kept in a cache of its own, so it loads at once later. */
const IDX_CACHE = "bp-search-index", IDX_VERSION = 1;
const lidx = {}, lidxJob = {}, lidxProgress = {};
const WORD_RE = /[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu;
const plainWords = (t) => (fold(t).replace(/[’‘`]/g, "'").match(WORD_RE) || []).join(" ");
const searchWords = (t) => plainWords(t).split(" ").filter(Boolean);
const onDeviceCount = (lang) => (onDevice && !conn.info ? sermonsIn(lang).filter((c) => onDevice.has(`${lang}/${c}`)).length : 0);
/** All (or nearly all: a few Message Hub cannot deliver) sermons of the language are on this device. */
function isComplete(lang) {
  const all = sermonsIn(lang).length;
  return all > 0 && onDeviceCount(lang) >= all * 0.98;
}
function paintIndexProgress() {
  const vals = Object.values(lidxProgress);
  // building an index (the first time): how far, and that it is once
  const pct = vals.length ? `preparing it once (later it loads in a moment): ${Math.round(100 * Math.min(...vals))}%` : "";
  if (pct) for (const x of document.querySelectorAll(".idx-pct")) x.textContent = pct;
}
/** The index of a language: loaded from its cache; when sermons were added since (one opened, or fetched for Ask),
    only those are added to it; built from all of them the first time (or when sermons were removed). */
const codesOnDevice = (lang) => sermonsIn(lang).filter((c) => onDevice && onDevice.has(`${lang}/${c}`));
function localIndex(lang) {
  if (lidx[lang] && lidx[lang].n === onDeviceCount(lang)) return Promise.resolve(lidx[lang]);
  if (!lidxJob[lang]) {
    lidxJob[lang] = (async () => {
      try {
        await loadOnDevice();  // (also the sermons the service worker kept since: opened, or fetched for Ask)
        const c = await caches.open(IDX_CACHE);
        let text = lidx[lang] && lidx[lang].text, meta = lidx[lang] && lidx[lang].meta;  // in memory already: only the new ones
        if (!meta) {
          const m = await c.match(`idx/${lang}/meta`), t = m && await c.match(`idx/${lang}/text`);
          if (t) { meta = await m.json(); text = await t.text(); }
        }
        if (meta && meta.v === IDX_VERSION && onDevice && lang === "fra") text = idxReplaced(text, meta);
        if (meta && meta.v === IDX_VERSION && onDevice) {
          const now = codesOnDevice(lang), had = new Set(meta.codes);
          const gone = meta.codes.some((x) => x && !onDevice.has(`${lang}/${x}`)), add = now.filter((x) => !had.has(x));
          if (!gone && add.length < 300) {
            if (add.length) {
              ({ text, meta } = await indexSermons(lang, add, { text, meta }));
              saveIndex(lang, text, meta);  // (in the background)
            }
            return (lidx[lang] = makeIndex(text, meta));
          }
        }
        const built = await indexSermons(lang, codesOnDevice(lang).sort(), null);
        await saveIndex(lang, built.text, built.meta);
        return (lidx[lang] = makeIndex(built.text, built.meta));
      } finally { delete lidxJob[lang]; delete lidxProgress[lang]; paintIndexProgress(); }
    })();
  }
  return lidxJob[lang];
}
/** French sermons whose other translation is here since: what the index had of them is wiped (and the new text added, as for a
    sermon that came later). */
function idxReplaced(text, meta) {
  const own = new Set(meta.own || []), old = new Set();
  meta.codes.forEach((x, i) => { if (x && !own.has(x) && frCodes.has(x) && onDevice.has(`fr/${x}`)) old.add(i); });
  if (!old.size) return text;
  const out = [];
  let from = 0;
  meta.starts.forEach((at, k) => {
    if (!old.has(meta.sermon[k])) return;
    const end = k + 1 < meta.starts.length ? meta.starts[k + 1] - 3 : text.length - 3;
    out.push(text.slice(from, at), " ".repeat(end - at));
    from = end;
  });
  for (const i of old) meta.codes[i] = "";
  return out.join("") + text.slice(from);
}
/** The index of these sermons (the plain words of their paragraphs), or an index (from) with them added at its end. */
async function indexSermons(lang, codes, from) {
  const cache = await caches.open(SERMON_STORE);
  const m = from ? from.meta : { codes: [], starts: [], sermon: [], nums: [], df: [] };
  const chunks = [from ? from.text : " "], starts = m.starts.slice(), sermon = m.sermon.slice(), nums = m.nums.slice();
  const df = new Map(m.df), all = m.codes.slice(), own = (m.own || []).slice();  // own: French sermons in the other translation
  let pos = from ? from.text.length : 1;
  if (!from) lidxProgress[lang] = 0;
  for (let i = 0; i < codes.length; i++) {
    let data = null;
    try { const res = await storedBlocks(cache, lang, codes[i]); if (res) data = await res.json(); } catch { /* skip it */ }
    if (mhSource(lang, codes[i]) !== lang && onDevice && onDevice.has(`fr/${codes[i]}`)) own.push(codes[i]);
    const s = all.length;
    all.push(codes[i]);
    for (const b of (data && data.blocks) || []) {
      const w = plainWords(b.blockText || "");
      if (!w) continue;
      starts.push(pos); sermon.push(s); nums.push(b.blockNumber);
      chunks.push(w, " \n ");
      pos += w.length + 3;
      for (const word of new Set(w.split(" "))) df.set(word, (df.get(word) || 0) + 1);
    }
    if (i % 20 === 19) {  // keep the app responsive
      if (!from) { lidxProgress[lang] = i / codes.length; paintIndexProgress(); }
      await new Promise((r) => setTimeout(r));
    }
  }
  // added at the end: no longer in date order (the results are sorted then)
  const meta = { v: IDX_VERSION, n: all.filter(Boolean).length, codes: all, own, starts, sermon, nums, df: [...df], sorted: !from || (m.sorted !== false && !codes.length) };
  return { text: chunks.join(""), meta };
}
async function saveIndex(lang, text, meta) {
  try {
    const c = await caches.open(IDX_CACHE);
    await c.put(`idx/${lang}/text`, new Response(text, { headers: { "Content-Type": "text/plain" } }));
    await c.put(`idx/${lang}/meta`, new Response(JSON.stringify(meta), { headers: { "Content-Type": "application/json" } }));
  } catch { /* storage full: it is built again next time */ }
}
function makeIndex(text, meta) {
  return { text, meta, n: meta.n, codes: meta.codes, sorted: meta.sorted !== false, starts: Uint32Array.from(meta.starts),
           sermon: Uint16Array.from(meta.sermon), nums: Uint16Array.from(meta.nums), df: new Map(meta.df),
           words: meta.df.map((x) => x[0]).sort() };
}
/** The search on this device ready before it is needed: after the start, the index of each language whose sermons
    are all here, one after the other (loaded in a moment; built only the first time). */
async function preloadIndexes() {
  for (const l of SERMON_LANGS) if (isComplete(l)) { try { await localIndex(l); } catch { /* when searching */ } }
}
/** The paragraph (its index) a position in the text is in. */
function paraAt(ix, pos) {
  let lo = 0, hi = ix.starts.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (ix.starts[mid] <= pos) lo = mid; else hi = mid - 1; }
  return lo;
}
/** The paragraphs (in date order) with the words: exact = right after each other; else all of them, anywhere. */
function localFind(ix, words, exact, year) {
  const hits = [], T = ix.text;
  if (!words.length) return hits;
  const okYear = (k) => !year || yearOf(ix.codes[ix.sermon[k]]) === year;
  let needle = ` ${words.join(" ")} `, others = [];
  if (!exact && words.length > 1) {  // go through the paragraphs of the rarest word, check the others there
    const uniq = [...new Set(words)].sort((a, b) => (ix.df.get(a) || 0) - (ix.df.get(b) || 0));
    if (!ix.df.get(uniq[0])) return hits;
    needle = ` ${uniq[0]} `;
    others = uniq.slice(1).map((w) => ` ${w} `);
  }
  let last = -1;
  for (let at = T.indexOf(needle); at >= 0; at = T.indexOf(needle, at + 1)) {
    const k = paraAt(ix, at + 1);
    if (k === last) continue;
    last = k;
    if (!okYear(k)) continue;
    if (others.length) {
      const s = T.slice(ix.starts[k] - 1, k + 1 < ix.starts.length ? ix.starts[k + 1] - 2 : T.length);
      if (!others.every((o) => s.includes(o))) continue;
    }
    hits.push(k);
  }
  // sermons added later stand at the end of the index: the results in date order again
  if (!ix.sorted) hits.sort((a, b) => ix.codes[ix.sermon[a]].localeCompare(ix.codes[ix.sermon[b]]) || ix.nums[a] - ix.nums[b]);
  return hits;
}
/** [word, paragraphs] that complete the last (unfinished) word of what is typed, most found first. */
function completions(langs, words) {
  const prefix = words[words.length - 1], before = words.slice(0, -1), counts = new Map();
  for (const l of langs) {
    const ix = lidx[l];
    if (!before.length) {  // one word: from the words of all sermons
      let lo = 0, hi = ix.words.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (ix.words[mid] < prefix) lo = mid + 1; else hi = mid; }
      for (let i = lo; i < ix.words.length && ix.words[i].startsWith(prefix); i++) {
        counts.set(ix.words[i], (counts.get(ix.words[i]) || 0) + ix.df.get(ix.words[i]));
      }
      continue;
    }
    // several words: the words that follow them in the sermons (counted once per paragraph)
    const needle = ` ${before.join(" ")} ${prefix}`, T = ix.text, lastPara = new Map();
    let seen = 0;
    for (let at = T.indexOf(needle); at >= 0 && seen < 200000; at = T.indexOf(needle, at + 1), seen++) {
      const s = at + needle.length - prefix.length, e = T.indexOf(" ", s);
      const w = T.slice(s, e);
      const k = paraAt(ix, at + 1);
      if (lastPara.get(w) === k) continue;
      lastPara.set(w, k);
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
/** Results from this device, like Message Hub's: the paragraph's text with the words marked. */
async function localQuotes(lang, ix, ks, words, exact) {
  const out = [];
  for (const k of ks) {
    const code = ix.codes[ix.sermon[k]], num = ix.nums[k];
    const p = (await cachedParas(lang, code)).find(([n]) => n === num);
    out.push({ dateCode: code, blockNumber: num, title: sermonTitle(code, lang), languageCode: lang,
               blockText: markWords(p ? p[1] : "", words, exact) });
  }
  return out;
}
async function cachedParas(lang, code) {
  const key = `${lang}/${code}`;
  if (!paraCache[key]) {
    const res = await storedBlocks(await caches.open(SERMON_STORE), lang, code);
    const data = res ? await res.json() : { blocks: [] };
    paraCache[key] = (data.blocks || []).map((b) => [b.blockNumber, cleanText(b.blockText)]);
  }
  return paraCache[key];
}
/** The text with the found words between \u0002 and \u0003 (exact: only where they stand together). */
function markWords(text, words, exact) {
  const toks = [...text.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)];
  const f = toks.map((m) => fold(m[0]).replace(/’/g, "'"));
  const on = new Array(toks.length).fill(false);
  if (exact && words.length > 1) {
    for (let i = 0; i + words.length <= f.length; i++) {
      if (words.every((w, j) => f[i + j] === w)) for (let j = 0; j < words.length; j++) on[i + j] = true;
    }
  } else {
    const set = new Set(words);
    f.forEach((w, i) => { if (set.has(w)) on[i] = true; });
  }
  let out = "", last = 0;
  for (let i = 0; i < toks.length; i++) {
    if (!on[i]) continue;
    let j = i;
    while (exact && j + 1 < toks.length && on[j + 1]) j++;
    const s = toks[i].index, e = toks[j].index + toks[j][0].length;
    out += text.slice(last, s) + "\u0002" + text.slice(s, e) + "\u0003";
    last = e;
    i = j;
  }
  return out + text.slice(last);
}

// ---------------------------------------------------------------- the list
/* A list holds passages ({kind: "bible" | "sermon", …, note?}) and free notes ({kind: "note", text})
   that sit between them. Notes stay on the iPad: the laptop only ever gets the passages. */
const isNote = (it) => it.kind === "note";
const passages = (items) => items.filter((it) => !isNote(it));
/* A passage can be "study only" (it.study): it stays in the list and the notes, but never goes to the laptop's
   screen (not in its service list, not numbered). A note can be shown on the screen (it.screen, with an id of its
   own, it.tid): then it goes to the laptop as a text slide. Tapping the number in the list switches either. */
const onScreen = (it) => (isNote(it) ? !!it.screen && !!(it.pic || (it.title ? titleText(it) : noteText(it.text))) : !it.study);
const screenItems = (items) => items.filter(onScreen);
/** A note for the screen: its lines (bullets as •) and, like a verse formatted with Aa, its bold, italic, underline,
    text colours and marker (headings show as normal text). {text, fmt}: fmt = {src: "text", units: {"1": html}} or null. */
const NOTE_SCREEN_COLORS = { red: "red", orange: "orange", green: "green", blue: "blue", purple: "purple" };
function noteScreen(html) {
  const t = document.createElement("template");
  t.innerHTML = String(html || "");
  const raw = [];
  const add = (text, f) => raw.push([text, !!f.b, !!f.i, !!f.u, f.c || null, f.m || null]);
  const walk = (node, f) => {
    for (const c of node.childNodes) {
      if (c.nodeType === 3) { add(c.data.replace(/\u00a0/g, " ").replace(/\s*\n\s*/g, " "), f); continue; }
      if (c.nodeType !== 1) continue;
      const tag = c.tagName;
      if (tag === "BR") { add("\n", {}); continue; }
      const g = { ...f }, cls = String(c.className || "");
      if (/^(B|STRONG)$/.test(tag)) g.b = true;
      if (/^(I|EM)$/.test(tag)) g.i = true;
      if (tag === "U") g.u = true;
      const col = (cls.match(/\bc-(\w+)/) || [])[1];
      if (col) g.c = NOTE_SCREEN_COLORS[col] || null;
      const mk = (cls.match(/\bm-(\w+)/) || [])[1];
      if (tag === "MARK" || (mk && MARKERS[mk])) g.m = mk && MARKERS[mk] ? mk : "yellow";
      const block = /^(DIV|P|H1|H2|H3|H4|LI|UL|OL|BLOCKQUOTE)$/.test(tag);
      if (block) add("\r", {});  // a block starts and ends on a line of its own (an empty line only where written)
      if (tag === "LI") add(listDepth(c) ? "– " : "• ", {});
      walk(c, g);
      if (block) add("\r", {});
    }
  };
  walk(t.content, {});
  // lines without spaces at their ends, at most one empty line between, none at the start or end
  const segs = [];
  let nl = 0, started = false;
  const put = (ch, s) => {
    const last = segs[segs.length - 1];
    if (last && last.slice(1).every((v, k) => v === s[k + 1])) last[0] += ch; else segs.push([ch, ...s.slice(1)]);
  };
  const trimEnd = () => {
    while (segs.length) {
      const last = segs[segs.length - 1], cut = last[0].replace(/[ \t]+$/, "");
      if (cut) { last[0] = cut; return; }
      segs.pop();
    }
  };
  for (const s of raw) {
    for (const ch of s[0]) {
      if (ch === "\n") { nl++; trimEnd(); continue; }
      if (ch === "\r") { if (started && !nl) { nl = 1; trimEnd(); } continue; }
      if (/[ \t]/.test(ch) && (!started || nl)) continue;
      if (started && nl) put("\n".repeat(Math.min(nl, 2)), ["", false, false, false, null, null]);
      nl = 0; started = true;
      put(ch, s);
    }
  }
  trimEnd();
  const text = fmtPlain(segs);
  return { text, fmt: text && fmtFormatted(segs) ? { src: "text", units: { 1: fmtHtml(segs, false) } } : null };
}
const noteToScreen = (html) => noteScreen(html).text;
const textToNoteHtml = (text) => String(text || "").split("\n").map((l) => `<div>${esc(l) || "<br>"}</div>`).join("");
const newTid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const withNote = (it, note) => (note ? { ...it, note } : it);

/* The title slide: a note with title: true. What it shows comes from its list: the name, and the date and the place; its text
   has the lines the user adds. In presenter mode there is no list around it, so these travel along as head: {name, when}. */
const DATE_LANGS = { nl: "nl-NL", en: "en-GB", fr: "fr-FR" };
const isDate = (d) => /^\d{4}-\d\d-\d\d$/.test(d || "") && !isNaN(new Date(`${d}T12:00`));
/** "Sunday 3 Jan 2027"; short: "Sun 3 Jan 2027"; month "long": "Sunday 3 January 2027" (for searching). */
function dateText(d, lang = bibleLang(), short = false, month = "short") {
  if (!isDate(d)) return "";
  const t = new Date(`${d}T12:00`).toLocaleDateString(DATE_LANGS[lang] || "en-GB", { weekday: short ? "short" : "long", day: "numeric", month, year: "numeric" });
  return t[0].toUpperCase() + t.slice(1);
}
const whenText = (l, short = false) => [dateText(l.date, bibleLang(), short), l.place].filter(Boolean).join("  ·  ");
function titleHead(it) {
  if (it.head) return it.head;
  const l = state.lists.find((x) => x.items.includes(it));
  return l ? { name: l.name || "", when: whenText(l) } : { name: "", when: "" };
}
const titleText = (it) => { const h = titleHead(it); return [h.name.trim(), h.when, noteToScreen(it.text)].filter(Boolean).join("\n"); };
/** For the laptop: all of it as text (what a laptop before 1.10.0 shows), and what of it is the name and the date and place. */
function titleSlide(it) {
  const h = titleHead(it), own = noteScreen(it.text), segs = [], add = (text, bold) => text && segs.push([(segs.length ? "\n" : "") + text, !!bold, false, false, null, null]);
  add(h.name.trim(), true); add(h.when);
  if (own.text) { if (segs.length) segs.push(["\n", false, false, false, null, null]); segs.push(...(own.fmt ? fmtSegments(own.fmt.units[1]) : [[own.text, false, false, false, null, null]])); }
  return withFmt({ kind: "text", text: titleText(it), tid: it.tid, head: [h.name.trim(), h.when] }, segs.length ? { src: "text", units: { 1: fmtHtml(segs, false) } } : null);
}
/** The places of all lists, the one used last first. but: not of this list (its place may be half typed). */
function knownPlaces(but = null) {
  const all = new Map();
  for (const l of state.lists.filter((x) => x !== but).sort((a, b) => (b.changed || 0) - (a.changed || 0))) if (l.place && !all.has(fold(l.place))) all.set(fold(l.place), l.place);
  return [...all.values()];
}
/** The line under the name of the list: its date and place, or how to add them. */
function paintListInfo() {
  // the year only when it says something: another one, and not within half a year
  const l = currentList(), d = isDate(l.date) && new Date(`${l.date}T12:00`), near = d && (d.getFullYear() === new Date().getFullYear() || Math.abs(d - Date.now()) < 183 * 864e5);
  const day = dateText(l.date, bibleLang(), true), t = [near ? day.replace(/,? \d{4}$/, "") : day, l.place].filter(Boolean).join("  ·  "), b = $("list-info");
  b.textContent = t || "＋ Date";
  b.classList.toggle("empty", !t);
}
/** Name, date, place and title slide of a list. */
function showListInfo(l = currentList()) {
  closeNoteEditor();
  showDialog(`<h2>About this list</h2>
    <label class="field">Title<input id="li-name" type="text" autocomplete="off" maxlength="120" value="${esc(l.name)}" placeholder="Name of this list"></label>
    <div class="field"><label for="li-date">Date</label><div class="li-row"><input id="li-date" type="date" value="${isDate(l.date) ? l.date : ""}"><button id="li-today" class="ghost small">Today</button><button id="li-sunday" class="ghost small">Sunday</button><button id="li-nodate" class="ghost small" aria-label="No date">✕</button></div></div>
    <label class="field">Place<input id="li-place" type="text" autocomplete="off" maxlength="80" value="${esc(l.place || "")}" autocapitalize="words" spellcheck="false" enterkeyhint="done" role="combobox" aria-autocomplete="list" aria-controls="li-places" aria-expanded="false" placeholder="Type a place"></label>
    <div class="li-places" id="li-places"></div>
    <label class="o-texts"><input type="checkbox" id="li-slide"> Title slide: shows these at the start, on the big screen</label>
    <div class="buttons"><button id="li-close" class="primary">Done</button></div>`, (d) => {
    const q = (s) => d.querySelector(s), slide = () => l.items.find((it) => it.title);
    const save = () => { saveLists(); renderList(); };
    // while typing: the places used before with a word that starts so (none: those that have it anywhere); else the few used last
    const all = knownPlaces(l), RECENT = 4, MOST = 5;
    let at = -1;  // the suggestion chosen with the arrow keys
    const choose = (p) => { l.place = q("#li-place").value = p; save(); places(false); };
    const places = (typing) => {
      const box = q("#li-places"), typed = fold(q("#li-place").value.trim()), find = typing && typed;
      const words = (s) => ` ${s.replace(/[^\p{L}\p{N}]+/gu, " ").trimStart()}`, starts = (p) => words(fold(p)).includes(words(typed));
      const others = find ? all.filter((p) => fold(p) !== typed) : all, fit = find ? others.filter(starts) : all;
      const show = find ? (fit.length ? fit : others.filter((p) => fold(p).includes(typed))).slice(0, MOST) : all.slice(0, RECENT);
      at = -1;
      box.innerHTML = "";
      box.classList.toggle("suggest", !!find);
      box.classList.toggle("hidden", !show.length);
      q("#li-place").setAttribute("aria-expanded", String(!!find && show.length > 0));
      for (const p of show) {
        const b = el("button", !find && fold(p) === typed ? "active" : "ghost", p);
        b.onclick = () => choose(p);
        box.append(b);
      }
    };
    const date = (v) => { if (isDate(v)) l.date = v; else delete l.date; q("#li-date").value = l.date || ""; save(); };
    const day = (add) => { const t = new Date(); t.setDate(t.getDate() + add); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
    q("#li-name").oninput = (e) => { l.name = e.target.value; save(); };
    q("#li-date").onchange = (e) => date(e.target.value);
    q("#li-today").onclick = () => date(day(0));
    q("#li-sunday").onclick = () => date(day((7 - new Date().getDay()) % 7));
    q("#li-nodate").onclick = () => date("");
    q("#li-place").oninput = (e) => { const v = e.target.value.trim(); if (v) l.place = v; else delete l.place; save(); places(true); };
    q("#li-place").onchange = () => {  // written as before: "ede" is Ede
      const same = all.find((p) => fold(p) === fold(l.place || ""));
      if (same && same !== l.place) { l.place = q("#li-place").value = same; save(); }
    };
    q("#li-place").onkeydown = (e) => {
      if (e.isComposing) return;
      const rows = q("#li-places").classList.contains("suggest") ? [...q("#li-places").children] : [];
      if (e.key === "Enter") { e.preventDefault(); if (rows[at]) choose(rows[at].textContent); else e.target.blur(); return; }
      if (!rows.length || !/^Arrow(Down|Up)$/.test(e.key)) return;
      e.preventDefault();
      at = e.key === "ArrowDown" ? Math.min(at + 1, rows.length - 1) : Math.max(at - 1, -1);
      rows.forEach((b, i) => b.classList.toggle("on", i === at));
    };
    q("#li-slide").checked = !!slide() && !!slide().screen;
    q("#li-slide").onchange = (e) => {
      const it = slide();
      if (!it && e.target.checked) l.items.unshift(titleItem());
      else if (it && e.target.checked) { it.screen = true; it.tid = it.tid || newTid(); } else if (it) delete it.screen;
      save();
    };
    q("#li-close").onclick = closeDialog;
    places(false);
  });
}

function itemLabel(it) {
  if (it.kind === "sermon") return `${it.code} ¶${range(it.v1, it.v2)}  ${sermonTitle(it.code, it.lang)}`;
  return `${bookName(it.b)} ${it.c}:${range(it.v1, it.v2)}`;
}
function itemSnippet(it) {
  if (it.kind === "sermon") return it.snippet || "";
  return verseText(it.b, it.c, it.v1);
}
function addItem(...its) {
  const names = its.length > 3 ? `${its.length} items` : its.map((it) => (isNote(it) ? `the ${noteWord(it)}` : itemLabel(it))).join(" and ");
  if (conn.info) {  // connected: straight into the laptop's service list
    cmd("list", { mode: "append", service: its.map(toService) });
    toast(`Added to the laptop: ${names}`);
    return;
  }
  let first = null;
  for (const it of its) {
    if (it.kind === "sermon") {
      const p = state.sermon && state.sermon.code === it.code ? state.sermon.paras.find(([n]) => n === it.v1) : null;
      it.snippet = p ? p[1].slice(0, 160) : "";
      if (!p) fillSnippet(it);
    }
    const after = putInList(it);
    if (it === its[0]) first = after;
  }
  toast(`Added ${names}${first ? ` after ${isNote(first) ? `the ${noteWord(first)}` : itemLabel(first)}` : ""}`);
}
/* The item chosen last in a list (tapped, added, or its note written in) has a blue line under it: what is added comes
   there, and is then the chosen one itself, so several in a row keep their order. Nothing chosen: at the end. Per list,
   until the app is opened again. */
const picked = new Map();
function pickedAt(list = currentList()) {
  const it = picked.get(list.id);
  if (!it) return -1;
  const at = list.items.indexOf(it);
  return at >= 0 || !it.u ? at : list.items.findIndex((x) => x.u === it.u);  // another object after a sync
}
function pick(it, list = currentList()) {
  if (conn.info || (it && !list.items.includes(it))) return;
  if (it) picked.set(list.id, it); else picked.delete(list.id);
  paintPicked();
}
function paintPicked() {
  const list = currentList(), at = pickedAt(list);
  [...$("list-items").children].forEach((li, i) => li.classList.toggle("picked", !conn.info && i === at));
}
/** Puts a new item in the list being prepared. Returns the item it came after, when that is not simply the end. */
function putInList(it, list = currentList()) {
  const at = pickedAt(list), end = at < 0 || at === list.items.length - 1, after = end ? null : list.items[at];
  list.items.splice(end ? list.items.length : at + 1, 0, it);
  picked.set(list.id, it);
  saveLists(); renderList();
  const row = $("list-items").querySelector("li.picked");
  if (row && row.getBoundingClientRect().height) scrollInList(row, "nearest");
  return after;
}
/** Sermon added by typing its code: fetch the first paragraph's text for the preview line. */
async function fillSnippet(it) {
  const info = state.sermonIndex[it.code] || {};
  const lang = it.lang || (info.nl ? "nl" : "en");
  try {
    const key = `${lang}/${it.code}`;
    if (!paraCache[key]) {
      const data = await api(`${lang}/sermons/${it.code}/blocks`);
      paraCache[key] = (data.blocks || []).map((b) => [b.blockNumber, cleanText(b.blockText)]);
    }
    const p = paraCache[key].find(([n]) => n === it.v1);
    if (p) { it.snippet = p[1].slice(0, 160); it.lang = lang; saveLists(); clearTimeout(fillSnippet.timer); fillSnippet.timer = setTimeout(renderList, 150); }  // several: drawn once
  } catch { /* offline: no preview text */ }
}
fillSnippet.tried = new WeakSet();
function renderLists() {
  const sel = $("list-select");
  sel.innerHTML = "";
  state.lists.forEach((l, i) => {
    const o = el("option", "", `${l.name || dateText(l.date, bibleLang(), true) || "List " + (i + 1)}  (${passages(l.items).length})`);
    o.value = l.id;
    sel.appendChild(o);
  });
  sel.value = state.current;
  if ($("list-name").value !== currentList().name) $("list-name").value = currentList().name;  // (not under the cursor)
  paintListInfo();
}
function deleteList(l) {
  closeNoteEditor(); closeFormat();
  const kept = blankList(l) ? null : trashPut({ type: "list", list: l });
  const at = state.lists.indexOf(l);
  state.lists = state.lists.filter((x) => x !== l);
  if (!state.lists.length) state.lists.push(startList());
  if (state.current === l.id) state.current = state.lists[Math.max(0, at - 1)].id;
  saveLists(); renderList();
  if (!blankList(l)) toastUndo(`Deleted “${l.name || "List"}”`, () => {
    trashDrop(kept);
    if (state.lists.some((x) => x.id === l.id)) return;
    state.lists = state.lists.filter((x) => !blankList(x));  // the empty one made in its place
    state.lists.splice(Math.min(at, state.lists.length), 0, l);
    state.current = l.id;
    saveLists(); renderList();
  });
}
/** All lists at a glance, the last changed first: tap one to continue with it. */
function showMyLists() {
  const what = (l) => {
    const notes = l.items.map((it) => [it.pic ? picName(it) : "", noteText(noteOf(it))].filter(Boolean).join(" ")).filter(Boolean);
    return { refs: passages(l.items).map(itemLabel).join(" · "), notes: notes.join(" · ") };
  };
  showDialog(`<h2>My lists</h2>
    <input id="ml-find" type="search" autocomplete="off" placeholder="Find a list: its name, date, place, a passage or words from a note">
    <div class="ml-filter"><select id="ml-date" aria-label="Date"></select><select id="ml-place" aria-label="Place"></select></div>
    <ul class="my-lists" id="ml"></ul>
    <div class="buttons"><button id="ml-new" class="ghost">＋ New list</button>
      <button id="ml-close" class="primary">Close</button></div>`, (d) => {
    d.classList.add("wide");
    const ul = d.querySelector("#ml"), find = d.querySelector("#ml-find");
    const dates = d.querySelector("#ml-date"), places = d.querySelector("#ml-place"), now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const years = [...new Set(state.lists.filter((l) => isDate(l.date)).map((l) => l.date.slice(0, 4)))].sort().reverse();
    const option = (sel, value, text) => { const o = el("option", "", text); o.value = value; sel.append(o); };
    for (const [v, t] of [["", "All dates"], ["next", "Today and later"], ["past", "Before today"], ...years.map((y) => [y, y]), ["none", "Without a date"]]) option(dates, v, t);
    option(places, "", "All places");
    for (const p of knownPlaces().sort((a, b) => a.localeCompare(b))) option(places, fold(p), p);
    d.querySelector(".ml-filter").classList.toggle("hidden", !years.length && places.length < 2);
    const inTime = (l) => { const v = dates.value, D = isDate(l.date) ? l.date : ""; return !v || (v === "none" ? !D : !!D && (v === "next" ? D >= today : v === "past" ? D < today : D.startsWith(v))); };
    const fill = () => {
      const words = fold(find.value).split(/\s+/).filter(Boolean);
      ul.innerHTML = "";
      // as changed last; chosen by date: by date, the nearest first
      const lists = [...state.lists].sort((a, b) => (b.changed || 0) - (a.changed || 0));
      if (dates.value && dates.value !== "none") lists.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) * (dates.value === "next" ? 1 : -1));
      for (const l of lists) {
        const w = what(l);
        if (!inTime(l) || (places.value && fold(l.place || "") !== places.value)) continue;
        const day = isDate(l.date) ? `${Object.keys(DATE_LANGS).map((k) => `${dateText(l.date, k)} ${dateText(l.date, k, false, "long")}`).join(" ")} ${l.date} ${l.date.split("-").reverse().join("-")}` : "";
        if (words.length && !words.every((x) => fold(`${l.name} ${l.place || ""} ${day} ${w.refs} ${w.notes}`).includes(x))) continue;
        const li = el("li", l.id === state.current ? "current" : "");
        const body = el("div", "body");
        body.append(el("div", "label", l.name || "Unnamed list"));
        if (whenText(l)) body.append(el("div", "when", whenText(l, true)));
        body.append(el("div", "meta", countText(l.items) + (l.changed ? ` · changed ${ago(l.changed)}` : "")));
        if (w.refs) body.append(el("div", "snip", w.refs));
        if (w.notes) body.append(el("div", "snip note", w.notes.slice(0, 200)));
        li.append(body);
        li.onclick = () => {
          closeNoteEditor(); closeFormat();
          state.current = l.id; saveLists(); renderList(); closeDialog();
          setMode("list");
        };
        ul.append(li);
      }
      if (!ul.children.length) ul.append(el("li", "info", "No list found."));
    };
    find.addEventListener("input", fill);
    dates.onchange = places.onchange = fill;
    fill();
    d.querySelector("#ml-new").onclick = () => { closeDialog(); $("list-new").click(); };
    d.querySelector("#ml-close").onclick = closeDialog;
  });
}
let listTop = 0;  // where the list was scrolled to (on a phone it can be drawn again while Browse is open)
/** at: the row whose number was tapped. The row you look at stays where it is; another list starts at its top. */
function renderList(at = null) {
  if (conn.info) return renderRemote();
  if (dragging) return;  // redrawn when the drag ends
  const list = currentList(), ul = $("list-items"), same = ul._list === list.id;
  const back = same ? listPlace(at) : () => { ul.scrollTop = listTop = 0; };
  ul._list = list.id;
  ul.innerHTML = "";
  let num = 0;
  list.items.forEach((it, i) => {
    if (it.kind === "sermon" && !it.snippet && !fillSnippet.tried.has(it)) {
      fillSnippet.tried.add(it);  // one try per item and session (e.g. offline)
      fillSnippet(it);
    }
    const li = el("li", isNote(it) ? (onScreen(it) ? "note screen" : "note") : it.study ? "study" : "");
    li._it = it;
    li.classList.toggle("editing", (!!noteSession && noteSession.target === it) || (!!fmtSession && fmtSession.item === it));
    const grip = el("span", "grip", "⠿");
    grip.title = "Drag to change the order";
    grip.addEventListener("pointerdown", (e) => startDrag(e, li, grip, (from, to) => {
      list.items.splice(to, 0, list.items.splice(from, 1)[0]);
      saveLists();
      if (noteSession && noteSession.all) setTimeout(() => reopenAllNotes(), 200);  // the document follows the list
    }));
    li.addEventListener("click", (e) => { if (!e.target.closest(".grip, .num-toggle, .del:not(.note-btn, .fmt-btn)")) pick(it, list); }, true);
    const body = el("div", "body");
    const buttons = [];
    if (it.title) {
      li.classList.add("title");
      const h = titleHead(it), more = noteText(it.text);
      body.append(el("div", "label", h.name.trim() || "Title slide"), el("div", "snip", h.when || (h.name.trim() ? "No date or place yet" : "Give the list a title, a date and a place")));
      if (more) body.append(el("div", "note-text", more));
      body.append(el("div", "screen-tag", onScreen(it) ? "Title slide" : it.screen ? "Title slide, once there is a title" : "Title slide, not on the screen"));
      body.onclick = () => inAllNotes(it, true) || showListInfo(list);
      const edit = el("button", "del note-btn", "✎");
      edit.title = "Extra lines on the title slide";
      edit.onclick = () => editListNote(it);
      buttons.push(edit);
    } else if (it.pic) {
      li.classList.add("picture");
      body.append(picRow(it, onScreen(it)));
      if (it.note) body.append(noteLine(it.note, () => inAllNotes(it, true) || editListNote(it)));
      body.onclick = () => inAllNotes(it, true) || editListNote(it);
    } else if (isNote(it)) {
      body.append(el("div", "note-text", noteText(it.text) || "Empty note"));
      if (onScreen(it)) body.append(el("div", "screen-tag", "On the screen, as text"));
      body.onclick = () => inAllNotes(it, true) || editListNote(it);
    } else {
      body.append(el("div", "label", itemLabel(it)), el("div", "snip", itemSnippet(it) || "\u00a0"));  // still to come: its line is there already
      if (it.note) body.append(noteLine(it.note, () => inAllNotes(it, true) || editListNote(it)));
      body.onclick = () => showItem(it);
      buttons.push(formatButton(it, () => openFormat({ item: it, save: (fmt) => { setFmt(it, fmt); saveLists(); renderList(); } })));
      const edit = el("button", "del note-btn", "✎");
      edit.title = "Note on this passage";
      edit.onclick = () => editListNote(it);
      buttons.push(edit);
    }
    const del = el("button", "del", "✕");
    del.title = "Remove";
    del.onclick = () => {
      if (noteSession && noteSession.target === it) { noteSession = null; $("note-pane").classList.add("hidden"); }
      const kept = it.pic || noteText(noteOf(it))
        ? trashPut({ type: "item", listId: list.id, listName: list.name, item: it, index: i }) : null;
      if (picked.get(list.id) === it) { if (i) picked.set(list.id, list.items[i - 1]); else picked.delete(list.id); }
      list.items.splice(i, 1); saveLists(); renderList();
      if (noteSession && noteSession.all) reopenAllNotes();  // the document follows the list
      toastUndo(`Removed: ${it.title ? "title slide" : isNote(it) ? noteWord(it) : itemLabel(it)}`, () => {
        trashDrop(kept);
        const l = state.lists.find((x) => x.id === list.id);
        if (!l || l.items.includes(it)) return;
        l.items.splice(Math.min(i, l.items.length), 0, it);
        state.current = l.id;
        saveLists(); renderList();
        if (noteSession && noteSession.all) reopenAllNotes();
      });
    };
    const shown = isNote(it) ? onScreen(it) : !it.study;
    const numEl = el("span", "num", shown ? ++num : "");
    if (!shown) hiddenMark(numEl);
    if (isNote(it)) {
      numEl.classList.add("num-toggle", "note-toggle");
      numEl.title = it.pic ? (it.screen ? "Shown on the screen. Tap to keep it in your list only" : "Tap to show this picture on the laptop's screen")
        : onScreen(it) ? "Shown on the screen as text. Tap to keep it as a note only"
        : "Tap to show this note on the laptop's screen, as text (e.g. a Strong's description)";
      numEl.onclick = (e) => {
        e.stopPropagation();
        if (!it.screen && !it.title && !it.pic && !noteText(it.text)) return toast("Write the note first: then it can be shown on the screen.");
        if (it.screen) delete it.screen; else { it.screen = true; it.tid = it.tid || newTid(); }
        saveLists(); renderList(i);
        if (it.title) return toast(it.screen ? "The title slide is shown on the screen" : "The title slide is not shown on the screen (tap the crossed-out eye to change)");
        if (it.pic) return toast(it.screen ? "The picture is shown on the screen (tap its number to change)" : "The picture is not shown on the screen (tap the crossed-out eye to change)");
        toast(it.screen ? "This note is shown on the screen as text (tap its number to change)" : "This note is a note only again: not on the screen (tap the crossed-out eye to change)");
      };
    } else {
      numEl.classList.add("num-toggle");
      numEl.title = it.study ? "Study only: not on the laptop's screen. Tap to show it on the screen again"
        : "Tap to make this study only: it stays in your list and notes, but is not shown on the screen";
      numEl.onclick = (e) => {
        e.stopPropagation();
        if (it.study) delete it.study; else it.study = true;
        saveLists(); renderList(i);
        toast(it.study ? `Study only: ${itemLabel(it)} is not shown on the screen (tap the crossed-out eye to change)` : `${itemLabel(it)} is shown on the screen again`);
      };
    }
    li.append(grip, numEl, body, ...buttons, del);
    ul.appendChild(li);
  });
  $("list-empty").classList.toggle("hidden", hasItems(list));
  paintPicked();
  back();
  $("mode-count").textContent = num || "";
  renderLists();
}
// ---------------------------------------------------------------- formatting the text on the screen
/* Bold, italic, underline and colours for the text of one list item, as it will be shown on the
   laptop's screen (screen_format.py there). it.fmt = {src: Bible id or sermon language,
   units: {"3:16" or "14": html}}; the html only has <b> <i> <u> <span class="s-yellow"> <mark class="m-yellow"> <br>.
   Only the formatting changes, never the words. Other languages: see "formatting in the other languages" below. */
const SCREEN_COLORS = { yellow: "#FFD60A", orange: "#FF9F0A", red: "#FF453A", green: "#30D158", blue: "#64D2FF", purple: "#BF5AF2" };
// the same colours, darker, for the editor in light mode (bright yellow cannot be read on white)
const SCREEN_COLORS_LIGHT = { yellow: "#A07800", orange: "#C25E00", red: "#D70015", green: "#1E7B34", blue: "#0067A3", purple: "#8944AB" };
const editorColor = (name) => (matchMedia("(prefers-color-scheme: dark)").matches ? SCREEN_COLORS : SCREEN_COLORS_LIGHT)[name];
const setFmt = (it, fmt) => { if (fmt) it.fmt = fmt; else delete it.fmt; };
function formatButton(it, onClick) {
  const b = el("button", "del fmt-btn" + (it.fmt ? " on" : ""), "Aa");
  b.title = "Format the text on the screen (bold, underline, colour)";
  b.onclick = onClick;
  return b;
}
/** Segments [text, bold, italic, underline, colour, marker] of html: the stored form, or what the editor made. */
function fmtSegments(html) {
  const t = document.createElement("template");
  t.innerHTML = html;
  const segs = [];
  const add = (text, f) => {
    if (!text) return;
    const last = segs[segs.length - 1];
    if (last && last[1] === !!f.b && last[2] === !!f.i && last[3] === !!f.u && last[4] === (f.c || null) && last[5] === (f.m || null)) last[0] += text;
    else segs.push([text, !!f.b, !!f.i, !!f.u, f.c || null, f.m || null]);
  };
  const walk = (n, f, top) => {
    n.childNodes.forEach((c, idx) => {
      if (c.nodeType === 3) return add(c.data.replace(/ /g, " "), f);
      if (c.nodeType !== 1) return;
      if (c.tagName === "BR") return add("\n", f);
      const g = { ...f }, st = c.style || {};
      if (/^(B|STRONG)$/.test(c.tagName) || Number(st.fontWeight) >= 600 || st.fontWeight === "bold") g.b = true;
      if (/^(I|EM)$/.test(c.tagName) || st.fontStyle === "italic") g.i = true;
      if (c.tagName === "U" || /underline/.test(st.textDecoration || st.textDecorationLine || "")) g.u = true;
      const cls = (c.className || "").match && (c.className.match(/\bs-(\w+)/) || [])[1];
      if (cls && SCREEN_COLORS[cls]) g.c = cls;
      const col = c.style && c.style.color ? screenColorName(c.style.color) : undefined;
      if (col !== undefined) g.c = col;
      const mk = (c.className || "").match && (c.className.match(/\bm-(\w+)/) || [])[1];
      if (mk && MARKERS[mk]) g.m = mk;
      else if (c.tagName === "MARK") g.m = "yellow";
      if (c.style && c.style.backgroundColor) g.m = markerName(c.style.backgroundColor);  // made in the editor (null: none)
      if (top && idx > 0 && /^(DIV|P)$/.test(c.tagName)) add("\n", f);  // a new line made by the editor
      walk(c, g, false);
    });
  };
  walk(t.content, {}, true);
  return segs;
}
/** A css colour → one of the screen colours (either shade), null for any other (the normal colour; undefined: no colour). */
function screenColorName(css) {
  const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(css);
  if (!m) return undefined;
  const hex = "#" + [m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, "0")).join("").toUpperCase();
  return Object.keys(SCREEN_COLORS).find((k) => SCREEN_COLORS[k] === hex || SCREEN_COLORS_LIGHT[k] === hex) || null;
}
function fmtHtml(segs, forEditor) {
  return segs.map(([text, b, i, u, c, m]) => {
    let t = esc(text).replace(/\n/g, "<br>");
    if (u) t = `<u>${t}</u>`;
    if (i) t = `<i>${t}</i>`;
    if (b) t = `<b>${t}</b>`;
    if (c) t = forEditor ? `<span style="color:${editorColor(c)}">${t}</span>` : `<span class="s-${c}">${t}</span>`;
    if (m) t = forEditor ? `<span style="background-color:${markerCss(m)}">${t}</span>` : `<mark class="m-${m}">${t}</mark>`;
    return t;
  }).join("");
}
const fmtPlain = (segs) => segs.map((s) => s[0]).join("");
const fmtFormatted = (segs) => segs.some((s) => s[1] || s[2] || s[3] || s[4] || s[5]);
const normWs = (t) => String(t).split(/\s+/).filter(Boolean).join(" ");
/** [[key, label, text]] of an item in a text (Bible id or sermon language); null: not here. */
function fmtRows(it, text) {
  if (it.kind === "sermon") {
    const paras = paraCache[`${text}/${it.code}`];
    return paras ? paras.filter(([n]) => n >= it.v1 && n <= (it.v2 || it.v1)).map(([n, t]) => [String(n), `¶${n}`, t]) : null;
  }
  const bible = bibleCache[text];
  if (!bible) return null;
  // the numbers of the list are those of this device's Bible
  const refs = text === state.bibleId || !verseTables ? Array.from({ length: (it.v2 || it.v1) - it.v1 + 1 }, (_, k) => [it.c, it.v1 + k])
    : convertVerses(state.bible, bible, it.b, it.c, it.v1, it.v2);
  return refs.map(([c, v]) => [`${c}:${v}`, c === it.c ? String(v) : `${c}:${v}`, ((bible.books[it.b][c - 1] || [])[v - 1]) || ""]).filter((r) => r[2]);
}
/** The texts an item can be formatted in: this device's first, then the other languages (presenting: those on the screen). */
function fmtTexts(it) {
  const sermon = it.kind === "sermon", onScreen = conn.remote && conn.remote.texts && conn.remote.texts[sermon ? "sermon" : "bible"];
  const main = sermon ? it.lang || sermonLang(it) : state.bibleId;
  let others;
  if (sermon) {
    const has = state.sermonIndex[it.code];
    others = (onScreen || SERMON_LANGS).filter((l) => ["nl", "en", "fr", "fra"].includes(l) && (!has || has[l]));
  } else others = onScreen || [...new Set(BIBLES.map((b) => b.lang))].filter((l) => l !== bibleLang()).map((l) => bibleFor(l).id);
  if (it.fmt && (sermon ? SERMON_LANGS.includes(it.fmt.src) : BIBLES.some((b) => b.id === it.fmt.src))) others = [it.fmt.src, ...others];
  return [...new Set([main, ...others])];
}

/** The format pane over the left side: s = {item, label, save(fmt)}. */
let fmtSession = null;
async function openFormat(s) {
  const it = s.item, main = fmtTexts(it)[0];
  if (it.kind === "sermon" && !paraCache[`${main}/${it.code}`]) {
    toast("Loading the sermon…");
    await loadSermonParas(it, main);
  }
  if (!(fmtRows(it, main) || []).length) return toast("The text of this item is not here (offline?).");
  const back = noteSession ? noteSession.backMode : fmtSession ? fmtSession.backMode : $("layout").dataset.mode;
  closeNoteEditor(true);
  closeFormat(true);
  fmtSession = { ...s, fmt: it.fmt || null, main, texts: fmtTexts(it), text: null, backMode: back };
  $("fmt-title").textContent = `Format · ${s.label || itemLabel(it)}`;
  $("fmt-pane").classList.remove("hidden");
  $("fmt-colors").classList.add("hidden");
  $("fmt-markers").classList.add("hidden");
  setMode("browse");  // phones: the pane is on the left side
  showFormatText(main);
  renderList();       // marks the item that is open
}
/** The item in one of its texts, with its formatting (as made there, checked, or suggested). */
async function showFormatText(text) {
  const s = fmtSession, it = s.item;
  leaveFormatText();
  const sermonHere = () => it.kind !== "sermon" || paraCache[`${text}/${it.code}`];
  const needs = carryNeeds({ ...it, fmt: s.fmt || { src: s.main, units: {} } }, text, true);  // also without formatting: the text itself
  if (!sermonHere()) needs.push(loadSermonParas(it, text));
  if (it.kind !== "sermon" && !bibleCache[text]) needs.push(loadBibleData(text).catch(() => null));
  if (it.kind !== "sermon" && text !== s.main && !verseTables) needs.push(loadVerseTables());
  s.text = null;
  s.want = text;
  $("fmt-body").innerHTML = "";
  if (needs.length) {
    paintFormatTabs();
    $("fmt-hint").textContent = "Loading…";
    await Promise.all(needs);
    if (fmtSession !== s || s.want !== text) return;  // closed, or another language tapped meanwhile
  }
  s.text = text;
  paintFormatTabs();
  fillFormatText();
}
const fmtTextName = (it, text) => (it.kind === "sermon" ? langTag(text) : text);
/** The languages above the text; a dot: suggested there, not looked at yet. */
function paintFormatTabs() {
  const s = fmtSession, box = $("fmt-texts");
  box.innerHTML = "";
  box.classList.toggle("hidden", s.texts.length < 2);
  for (const t of s.texts) {
    const b = el("button", t === (s.text || s.want) ? "active" : "", fmtTextName(s.item, t));
    b.type = "button";
    const open = s.fmt && s.fmt.src !== t && Object.keys(s.fmt.units).some((k) => fmtKeys(s.item, s.fmt.src, k, t).some((x) => fmtChecked(s.item, s.fmt, t, x) === null));
    b.classList.toggle("unseen", !!open && t !== s.text);
    b.setAttribute("aria-label", `${fmtTextName(s.item, t)}${open && t !== s.text ? ", suggested, not checked yet" : ""}`);
    b.onclick = () => { if (t !== (s.text || s.want)) showFormatText(t); };
    box.append(b);
  }
}
function fillFormatText() {
  const { item: it, text: dst, main, texts, fmt } = fmtSession, name = fmtTextName(it, dst), body = $("fmt-body");
  const rows = fmtRows(it, dst) || [];
  $("fmt-hint").textContent = !rows.length ? `The ${name} text is not here (offline?).`
    : texts.length < 2 ? "Shown on the laptop's screen."
    : dst === main ? `What you mark here is also shown on the matching words in the other languages. Tap ${texts.slice(1).map((t) => fmtTextName(it, t)).join(" or ")} to check it there.`
    : `A change here stays in the ${name}.`;
  body.innerHTML = "";
  for (const [key, label, text] of rows) {
    const row = el("div", "fmt-unit");
    const ed = el("div", "fmt-text");
    ed.contentEditable = "true";
    ed.setAttribute("inputmode", "none");  // no keyboard: only selecting and formatting
    ed.spellcheck = false;
    const [segs, state] = fmtUnit(it, fmt, dst, key, text);
    ed.innerHTML = fmtHtml(segs, true);
    ed._unit = { key, text };
    const side = el("div", "fmt-n");
    const clear = el("button", "fmt-unclear", "Clear");  // this verse / paragraph back to plain text
    clear.type = "button";
    clear.setAttribute("aria-label", `Clear the formatting of ${label}`);
    clear.onclick = () => { ed.innerHTML = esc(text).replace(/\n/g, "<br>"); formatChanged(ed); };
    side.append(el("span", "", label), clear);
    const box = el("div", "fmt-box");
    box.append(ed);
    if (state === "suggested") box.append(el("p", "fmt-said", "Suggested: is it on the right words?"));
    if (state === "unsure") box.append(el("p", "fmt-said", "Not everything could be placed: mark it here yourself."));
    row.append(side, box);
    body.append(row);
  }
  fmtMarkRows();
}
/** {verse: formatting or ""} as it is in the pane now. */
function formatShown(only = null) {
  const out = {};
  for (const ed of $("fmt-body").querySelectorAll(".fmt-text")) {
    if (only && ed !== only) continue;
    const segs = fmtSegments(ed.innerHTML);
    if (normWs(fmtPlain(segs)) === normWs(ed._unit.text)) out[ed._unit.key] = fmtFormatted(segs) ? fmtHtml(segs, false) : "";
  }
  return out;
}
/** Formatting was changed in this verse / paragraph: kept, and in the first text passed on to the other languages. */
function formatChanged(ed) {
  const s = fmtSession;
  if (!s || !s.text || !ed) return;
  fmtMarkRows();
  const said = ed.parentElement.querySelector(".fmt-said");
  if (said) said.remove();
  s.fmt = fmtEdited(s.item, s.fmt, s.text, formatShown(s.text === s.main ? null : ed), [ed._unit.key], s.main);
  s.save(s.fmt);
  paintFormatTabs();
}
/** This language was looked at: what it shows is no longer only a suggestion. (Nothing is saved when nothing is new.) */
function leaveFormatText() {
  const s = fmtSession;
  if (!s || !s.text || !s.fmt || s.fmt.src === s.text) return;
  const shown = formatShown();
  if (!Object.keys(shown).some((k) => fmtChecked(s.item, s.fmt, s.text, k) === null && Object.keys(fmtBasis(s.item, s.fmt, s.text, k)).length)) return;
  s.fmt = fmtEdited(s.item, s.fmt, s.text, shown, [], s.main);
  s.save(s.fmt);
}
/** The Clear button of a verse / paragraph only shows while it has formatting. */
function fmtMarkRows() {
  for (const ed of $("fmt-body").querySelectorAll(".fmt-text")) {
    ed.closest(".fmt-unit").classList.toggle("formatted", fmtFormatted(fmtSegments(ed.innerHTML)));
  }
}
function closeFormat(switching) {
  const s = fmtSession;
  if (!s) return;
  leaveFormatText();
  fmtSession = null;
  scheduleSync(500);
  $("fmt-pane").classList.add("hidden");
  $("fmt-body").innerHTML = "";
  if (!switching) { setMode(s.backMode || "browse"); renderList(); }
}
/** No formatting on the selected words: rebuilt from the segments, so it works the same everywhere. */
const clearSelected = (sel) => restyleSelected(sel, () => [false, false, false, null, null]);
/** A marker (name, or null: none) on the selected words, the same way. */
const markSelected = (sel, name) => restyleSelected(sel, (b, i, u, c) => [b, i, u, c, name]);
/** The selected stretch of a verse / paragraph gets new formatting: change(b, i, u, c, m) → [b, i, u, c, m]. */
function restyleSelected(sel, change) {
  const a = sel.anchorNode, ed = a && (a.nodeType === 1 ? a : a.parentElement).closest(".fmt-text");
  if (!ed || !ed.contains(sel.focusNode)) return toast("Select words within one verse or paragraph.");
  const r = sel.getRangeAt(0);
  // a position in the text as fmtSegments counts it (a line break is one character)
  const offset = (container, off) => {
    let n = 0, done = false;
    const walk = (node) => {
      for (let k = 0; k < node.childNodes.length && !done; k++) {
        const c = node.childNodes[k];
        if (node === container && k === off) { done = true; return; }
        if (c.nodeType === 3) { if (c === container) { n += off; done = true; return; } n += c.data.length; }
        else if (c.tagName === "BR") n += 1;
        else walk(c);
      }
      if (node === container && !done) done = true;
    };
    walk(ed);
    return n;
  };
  const from = offset(r.startContainer, r.startOffset), to = offset(r.endContainer, r.endOffset);
  const segs = fmtSegments(ed.innerHTML), out = [];
  let pos = 0;
  for (const [text, b, i, u, c, m] of segs) {  // the selected stretch of each segment changes, the rest stays
    const a = pos, z = pos + text.length;
    const cut = [[a, Math.max(a, Math.min(z, from)), true], [Math.max(a, from), Math.min(z, to), false], [Math.max(a, Math.min(z, to)), z, true]];
    for (const [s, e, keep] of cut) if (e > s) out.push([text.slice(s - a, e - a), ...(keep ? [b, i, u, c, m] : change(b, i, u, c, m))]);
    pos = z;
  }
  ed.innerHTML = fmtHtml(out, true);
  // the same words selected again (to add bold, another colour…)
  const at = (n) => {
    const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let count = 0, node;
    while ((node = w.nextNode())) {
      if (node.nodeType === 3) { if (count + node.data.length >= n) return [node, n - count]; count += node.data.length; }
      else if (node.tagName === "BR") count += 1;
    }
    return [ed, ed.childNodes.length];
  };
  const [sn, so] = at(from), [en, eo] = at(to), nr = document.createRange();
  nr.setStart(sn, so); nr.setEnd(en, eo);
  sel.removeAllRanges(); sel.addRange(nr);
}
function initFormatPane() {
  const body = $("fmt-body");
  // only formatting: typing, deleting, pasting and dropping are not let through
  body.addEventListener("beforeinput", (e) => {
    if (!/^(format|history)/.test(e.inputType)) e.preventDefault();
  });
  body.addEventListener("paste", (e) => e.preventDefault());
  body.addEventListener("drop", (e) => e.preventDefault());
  body.addEventListener("input", (e) => formatChanged(e.target.closest(".fmt-text")));
  // a tap on a word selects that word (the handles then make the selection bigger)
  body.addEventListener("click", () => {
    const sel = getSelection();
    if (!sel.rangeCount || !sel.isCollapsed || sel.anchorNode.nodeType !== 3 || !body.contains(sel.anchorNode)) return;
    const node = sel.anchorNode, t = node.data, at = sel.anchorOffset;
    let start = at, end = at;
    while (start > 0 && /\S/.test(t[start - 1])) start--;
    while (end < t.length && /\S/.test(t[end])) end++;
    if (start === end) return;
    // without the punctuation around it
    while (start < end && /[«“"'‘(\[]/.test(t[start])) start++;
    while (end > start && /[.,;:!?»”"'’)\]…]/.test(t[end - 1])) end--;
    const r = document.createRange();
    r.setStart(node, start);
    r.setEnd(node, end);
    sel.removeAllRanges();
    sel.addRange(r);
  });
  for (const sw of $("fmt-colors").querySelectorAll("[data-color]")) {  // the swatches in this mode's shades
    sw.style.color = sw.dataset.color ? editorColor(sw.dataset.color) : "var(--text)";
  }
  for (const b of $("fmt-tools").querySelectorAll("button")) {
    b.addEventListener("pointerdown", (e) => e.preventDefault());  // keep the selection
    b.onclick = () => {
      if (b.dataset.cmd === "colors") { $("fmt-colors").classList.toggle("hidden"); $("fmt-markers").classList.add("hidden"); return; }
      if (b.dataset.cmd === "markers") { $("fmt-markers").classList.toggle("hidden"); $("fmt-colors").classList.add("hidden"); return; }
      const sel = getSelection();
      if (!sel.rangeCount || sel.isCollapsed || !body.contains(sel.anchorNode)) return toast("First tap a word (or select words).");
      if (b.dataset.cmd === "clear") clearSelected(sel);
      else if (b.dataset.cmd) document.execCommand(b.dataset.cmd);
      else if ("mark" in b.dataset) markSelected(sel, b.dataset.mark || null);  // the marker (none: taken off)
      else {
        document.execCommand("styleWithCSS", false, true);
        // the normal colour: any colour that is not a screen colour counts as "no colour" when saved
        document.execCommand("foreColor", false, b.dataset.color ? editorColor(b.dataset.color) : getComputedStyle(body).color);
        document.execCommand("styleWithCSS", false, false);
      }
      const at = getSelection().anchorNode;
      formatChanged(at && (at.nodeType === 1 ? at : at.parentElement).closest(".fmt-text"));
    };
  }
  $("fmt-clear").onclick = () => {
    if (!fmtSession || !confirm(`Remove all formatting of this item${fmtSession.texts.length > 1 ? ", in all languages" : ""}?`)) return;
    fmtSession.fmt = null;
    fmtSession.save(null);
    if (fmtSession.text) { paintFormatTabs(); fillFormatText(); }
  };
  $("fmt-done").onclick = () => closeFormat();
}

// ---------------------------------------------------------------- formatting in the other languages
/* What is marked in one text is shown on the matching words in every other Bible or sermon language. The same calculation
   as format_carry.py on the laptop (explained there): change both together. The word lists (data/words-*.txt) say which
   words belong together. it.fmt.other: what was checked or corrected in another text; it.fmt.lang: the language of src. */
const CARRY_SURE = 0.33, CARRY_OTHERS = 0.8, CARRY_LOOSE = 0.06;
const WORD_PAIRS = ["nl-en", "nl-fr", "en-fr"];
const carryLists = {};  // "nl-en" → {to, back}: Map word → [[word, there, back]]; null: could not be loaded
function readWords(text) {
  const to = new Map(), back = new Map();
  for (const line of text.split("\n")) {
    const f = line.split(" "), row = [];
    if (f.length < 4) continue;
    for (let i = 1; i < f.length - 2; i += 3) {
      const p = Number(f[i + 1]) / 100, q = Number(f[i + 2]) / 100;
      row.push([f[i], p, q]);
      if (!back.has(f[i])) back.set(f[i], []);
      back.get(f[i]).push([f[0], q, p]);
    }
    to.set(f[0], row);
  }
  return { to, back };
}
/** The word lists needed from language a to b. */
function wordPairs(a, b) {
  if (!a || !b) return [];
  if (a === b) b = a !== "en" ? "en" : "nl";  // two Bibles in one language: by way of another language
  return WORD_PAIRS.filter((p) => p === `${a}-${b}` || p === `${b}-${a}`);
}
const loadWords = (pair) => loadWords[pair] || (loadWords[pair] = (async () => {
  try {
    const res = await fetch(`data/words-${pair}.txt`);
    if (!res.ok) throw new Error(res.status);
    carryLists[pair] = readWords(await res.text());
  } catch { carryLists[pair] = null; delete loadWords[pair]; }
})());
/** (word) → [[word in language b, there, back]], or null when these languages can't be linked. */
function wordRows(a, b) {
  if (a === b) {
    const other = a !== "en" ? "en" : "nl", there = wordRows(a, other), back = wordRows(other, a), known = new Map();
    if (!there || !back) return () => [];
    return (w) => {
      if (!known.has(w)) {
        const out = new Map();
        for (const [x, p, q] of there(w)) for (const [y, r, s] of back(x)) {
          const old = out.get(y) || [0, 0];
          out.set(y, [old[0] + p * r, old[1] + s * q]);
        }
        known.set(w, [...out].map(([y, [p, q]]) => [y, p, q]));
      }
      return known.get(w);
    };
  }
  for (const [pair, side] of [[`${a}-${b}`, "to"], [`${b}-${a}`, "back"]]) {
    if (carryLists[pair]) { const table = carryLists[pair][side]; return (w) => table.get(w) || []; }
  }
  return null;
}
const carryTokens = (text) => [...text.matchAll(/[\p{L}\p{N}]+/gu)].map((m) =>
  [m.index, m.index + m[0].length, fold(m[0]).replace(/œ/g, "oe").replace(/æ/g, "ae")]);
/** [[i, j, 0-1]]: how surely word i of the one text is word j of the other. */
function carryLinks(ta, tb, row) {
  const n = ta.length, m = tb.length, at = new Map(), pairs = [];
  tb.forEach(([, , w], j) => { if (!at.has(w)) at.set(w, []); at.get(w).push(j); });
  ta.forEach(([, , w], i) => {
    const known = row(w);
    for (const [x, p, q] of known) for (const j of at.get(x) || []) pairs.push([i, j, p, q]);
    if (!known.some(([x]) => x === w)) for (const j of at.get(w) || []) pairs.push([i, j, 0.9, 0.9]);  // a name, a number
  });
  const score = (near) => {
    const a = new Array(n).fill(1e-3), b = new Array(m).fill(1e-3);
    const out = pairs.map(([i, j, p, q]) => {
      const w = near(i, j);
      b[j] += p * w;
      a[i] += q * w;
      return [i, j, p * w, q * w];
    });
    return out.map(([i, j, p, q]) => [i, j, Math.sqrt((p / b[j]) * (q / a[i]))]);
  };
  const bestA = new Map(), bestB = new Map();
  for (const [i, j, g] of score((i, j) => Math.exp(-5 * Math.abs((i + 0.5) / n - (j + 0.5) / m)))) {
    if (g > (bestA.get(i) || [0, 0])[1]) bestA.set(i, [j, g]);
    if (g > (bestB.get(j) || [0, 0])[1]) bestB.set(j, [i, g]);
  }
  const sure = [...bestA].filter(([i, [j, g]]) => g > 0.3 && bestB.get(j)[0] === i).sort((x, y) => x[0] - y[0]);
  const place = ta.map((_, i) => {  // where word i should be, by the sure words around it
    let total = 0.02, sum = 0.02 * ((i + 0.5) * m / n - 0.5);
    for (const [k, [j, g]] of sure) if (k !== i) {
      const w = g * g * Math.exp(-Math.abs(k - i) / 1.5);
      total += w;
      sum += w * (j + (i - k));
    }
    return sum / total;
  });
  return score((i, j) => Math.exp(-Math.abs(j - place[i]) / 3) + 0.02);
}
/** [first, last, how sure] of the words of the other text that belong to the words from–to (not included), or null. */
function carryStretch(links, ta, m, from, to) {
  const inn = new Array(m).fill(0), out = new Array(m).fill(0);
  const mine = links.filter(([i]) => i >= from && i < to);
  for (const [i, j, g] of links) { const l = i >= from && i < to ? inn : out; if (g > l[j]) l[j] = g; }
  let best = 0, start = 0, total = 0, found = null;
  for (let j = 0; j < m; j++) {  // the run of words with the highest sum
    if (total <= 0) { start = j; total = 0; }
    total += inn[j] - CARRY_OTHERS * out[j] - CARRY_LOOSE;
    if (total > best + 1e-9) { best = total; found = [start, j]; }
  }
  if (!found) return null;
  let sum = 0, all = 0;
  for (let i = from; i < to; i++) {
    const w = ta[i][2].length <= 3 ? 1 : 3;  // "de", "the": they say little
    sum += w * Math.max(0, ...mine.filter(([k, j]) => k === i && j >= found[0] && j <= found[1]).map((l) => l[2]));
    all += w;
  }
  return [...found, sum / all];
}
/** segs: the formatted text; dst: the plain other text; whole: the two are the same verses.
    → [segments of dst, how many stretches could not be placed]. */
function carryFormat(segs, dst, row, whole = true) {
  const ta = carryTokens(fmtPlain(segs)), tb = carryTokens(dst);
  if (!ta.length || !tb.length || !row) return [[[dst, false, false, false, null, null]], 1];
  const style = [];
  let pos = 0;
  for (const s of segs) {  // the formatting of each word: that of its first letter
    pos += s[0].length;
    while (style.length < ta.length && ta[style.length][0] < pos) style.push(s.slice(1));
  }
  const marks = Array.from({ length: dst.length }, () => [false, false, false, null, null]);
  let links = null, missed = 0;
  for (let k = 0; k < 5; k++) {  // bold, italic, underline, colour, marker: each its own stretches
    for (let i = 0, z; i < ta.length; i = z) {
      const v = style[i][k];
      z = i;
      while (z < ta.length && style[z][k] === v) z++;
      if (!v) continue;
      let a = 0, b = dst.length;
      if (!whole || z - i !== ta.length) {
        links = links || carryLinks(ta, tb, row);
        const to = carryStretch(links, ta, tb.length, i, z);
        if (to && to[2] >= CARRY_SURE) { a = tb[to[0]][0]; b = tb[to[1]][1]; } else { b = 0; missed++; }
      }
      for (let c = a; c < b; c++) marks[c][k] = v;
    }
  }
  return [carrySegments(dst, marks), missed];
}
/** What was corrected by hand (fix) while the formatting it was made for changed: only what is different between the
    suggestion before and now changes in it. All but text: segments. */
function carryMerge(text, before, now, fix, srcBefore, srcNow) {
  const layers = (segs) => segs.flatMap((s) => Array.from({ length: s[0].length }, () => s.slice(1)));
  const [a, b, f] = [before, now, fix].map(layers), n = text.length;
  if (!n || [a, b, f].some((x) => x.length !== n)) return now;
  for (let k = 0; k < 5; k++) {
    const still = new Set(srcNow.map((s) => s[k + 1])), gone = new Set(srcBefore.map((s) => s[k + 1]).filter((v) => !still.has(v)));
    for (let i = 0, z; i < n; i = z) {
      const v = f[i][k];
      z = i;
      let away = gone.has(v);
      while (z < n && f[z][k] === v) { if (a[z][k] === v && b[z][k] !== v) away = true; z++; }
      if (v && away) for (let c = i; c < z; c++) f[c][k] = b[c][k];  // its mark was taken away
    }
    for (let c = 0; c < n; c++) if (a[c][k] !== b[c][k]) f[c][k] = b[c][k];
  }
  return carrySegments(text, f);
}
function carrySegments(text, marks) {
  const out = [];
  for (let c = 0; c < text.length; c++) {
    const last = out[out.length - 1];
    if (last && marks[c].every((v, k) => v === last[k + 1])) last[0] += text[c]; else out.push([text[c], ...marks[c]]);
  }
  return out;
}
/** A short mark for the formatting of a verse: the same for the same formatting (spaces don't count). */
function fmtSign(html) {
  const runs = [];
  for (const [text, b, i, u, c, m] of fmtSegments(html)) {
    const n = Array.from(text.replace(/\s+/g, "")).length, f = `${b ? "b" : ""}${i ? "i" : ""}${u ? "u" : ""}.${c || ""}.${m || ""}`;
    if (n && runs.length && runs[runs.length - 1][1] === f) runs[runs.length - 1][0] += n; else if (n) runs.push([n, f]);
  }
  let h = 0x811C9DC5;  // FNV-1a
  for (const ch of runs.map(([n, f]) => n + f).join("|")) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}
/** The language of a text of an item: a Bible id or sermon language → "nl", "en", "fr"… or null. */
function fmtLang(it, text) {
  const own = it.kind === "sermon" ? (text === "fra" ? "fr" : text)
    : (BIBLES.find((b) => b.id === text) || {}).lang || { HSV: "nl", SV: "nl", KJV: "en", LSG: "fr" }[text];
  return own || (it.fmt && it.fmt.src === text && it.fmt.lang) || null;
}
/** The verses of text b that belong to verse `key` of text a (Bibles number some verses differently). */
function fmtKeys(it, a, key, b) {
  if (it.kind === "sermon" || a === b) return [key];
  const from = bibleCache[a], to = bibleCache[b];
  if (!from || !to || !verseTables) return it.b === 18 && fmtLang(it, a) !== fmtLang(it, b) ? [] : [key];  // a psalm: better none than the wrong verse
  const [c, v] = key.split(":").map(Number);
  return convertVerses(from, to, it.b, c, v, v).map((r) => r.join(":"));
}
/** The formatting that verse `key` of dst goes by: {verse in src: html}. */
function fmtBasis(it, fmt, dst, key) {
  return Object.fromEntries(fmtKeys(it, dst, key, fmt.src).filter((k) => fmt.units[k]).map((k) => [k, fmt.units[k]]));
}
/** What was checked by hand for this verse ("": no formatting), or null (nothing, or the formatting changed since). */
function fmtChecked(it, fmt, dst, key) {
  const fix = ((fmt.other || {})[dst] || {})[key];
  if (!fix) return null;
  const now = fmtBasis(it, fmt, dst, key), of = Object.entries(fix.of);
  return of.every(([k, h]) => now[k] && fmtSign(now[k]) === fmtSign(h)) && (of.length || !Object.keys(now).length) ? fix.html : null;
}
/** One verse / paragraph of a text with the item's formatting: [segments, state]. state: "" (none), "own" (made in this
    text), "checked", "suggested", or "unsure" (some of it could not be placed). */
function fmtUnit(it, fmt, dst, key, text) {
  const bare = [[text, false, false, false, null, null]], same = (segs) => normWs(fmtPlain(segs)) === normWs(text);
  if (!fmt || !fmt.units) return [bare, ""];
  if (fmt.src === dst) {
    const segs = fmt.units[key] ? fmtSegments(fmt.units[key]) : null;
    if (!segs || same(segs) || dst !== "fra") return segs && same(segs) ? [segs, "own"] : [bare, ""];
  }
  const item = { ...it, fmt }, lang = fmtLang(item, dst);
  const carried = (html, a, whole) => {
    const known = JSON.stringify([html, text, a, lang, whole, wordPairs(a, lang).every((p) => carryLists[p])]);
    if (!carryKnown.has(known)) {
      if (carryKnown.size > 400) carryKnown.clear();
      carryKnown.set(known, carryFormat(fmtSegments(html), text, a && lang ? wordRows(a, lang) : null, whole));
    }
    return carryKnown.get(known);
  };
  if (fmt.src === dst) {  // made in the other French translation
    const [segs, missed] = carried(fmt.units[key], lang, true);
    return [segs, missed ? "unsure" : "suggested"];
  }
  const fix = ((fmt.other || {})[dst] || {})[key], fixed = fix && (fix.html ? fmtSegments(fix.html) : bare);
  if (fix && same(fixed)) {
    if (fmtChecked(it, fmt, dst, key) !== null) return [fixed, "checked"];
    // corrected, and then the formatting changed: the difference on top of it
    const count = fmtKeys(it, dst, key, fmt.src).length, a = fmtLang(item, fmt.src);
    const was = Object.values(fix.of), will = Object.values(fmtBasis(it, fmt, dst, key));
    const before = was.length ? carried(was.join(" "), a, was.length === count)[0] : bare;
    const [after, missed] = will.length ? carried(will.join(" "), a, will.length === count) : [bare, 0];
    const segs = carryMerge(text, before, after, fixed, fmtSegments(was.join(" ")), fmtSegments(will.join(" ")));
    return [segs, missed ? "unsure" : will.length || fmtFormatted(segs) ? "suggested" : ""];
  }
  let src = fmt.src, units = fmt.units;
  if (fmtLang(item, src) !== lang) {  // checked in another Bible of this language: that is nearer
    for (const other of Object.keys(fmt.other || {})) {
      if (other === dst || fmtLang(item, other) !== lang) continue;
      const got = fmtKeys(it, dst, key, other).map((k) => [k, fmtChecked(it, fmt, other, k)]);
      if (got.length && got.every(([, h]) => h !== null)) { src = other; units = Object.fromEntries(got.filter(([, h]) => h)); break; }
    }
  }
  const keys = fmtKeys(it, dst, key, src), used = keys.filter((k) => units[k]).map((k) => units[k]);
  if (!used.length) return [bare, ""];
  const [segs, missed] = carried(used.join(" "), fmtLang(item, src), used.length === keys.length);
  return [segs, missed ? "unsure" : "suggested"];
}
const carryKnown = new Map();
/** The item's formatting after text dst was looked at or changed. shown: {verse: formatting or ""}; changed: the verses changed
    just now; main: the text the others follow. A change in the main text goes on to the others; one in another stays there. */
function fmtEdited(it, fmt, dst, shown, changed, main) {
  fmt = fmt || { src: main, units: {} };
  const old = fmt.other || {}, filled = Object.fromEntries(Object.entries(shown).filter(([, h]) => h));
  let next, other = {};
  if (fmt.src === dst || (dst === main && changed.length)) {
    next = { src: dst, units: filled, other };
    if (fmt.src === dst) {
      next.units = { ...Object.fromEntries(Object.entries(fmt.units).filter(([k]) => !(k in shown))), ...filled };
      other = { ...old };
    } else {  // made in another text: from now on this one leads; what did not change stays as it was there
      const texts = { };
      for (const [t, kept] of Object.entries(old)) if (t !== dst) texts[t] = Object.fromEntries(Object.keys(kept).map((k) => [k, fmtChecked(it, fmt, t, k)]));
      texts[fmt.src] = fmt.units;
      for (const [t, kept] of Object.entries(texts)) for (const [k, html] of Object.entries(kept)) {
        if (html === null || fmtKeys(it, t, k, dst).some((x) => changed.includes(x))) continue;
        (other[t] = other[t] || {})[k] = { html, of: fmtBasis(it, next, t, k) };
      }
    }
  } else {
    next = { ...fmt };
    const mine = { ...old[dst] };
    for (const [k, html] of Object.entries(shown)) {
      const of = fmtBasis(it, fmt, dst, k);
      delete mine[k];
      if (html || Object.keys(of).length) mine[k] = { html, of };
    }
    other = { ...old, [dst]: mine };
  }
  const lang = fmtLang({ ...it, fmt }, next.src);
  if (lang) next.lang = lang;
  next.other = Object.fromEntries(Object.entries(other).filter(([, kept]) => Object.keys(kept).length));
  if (!Object.keys(next.other).length) delete next.other;
  return Object.keys(next.units).length || Object.values(next.other || {}).some((kept) => Object.values(kept).some((x) => x.html)) ? next : null;
}
/** What must be loaded to show an item's formatting in text dst: promises (empty: all here). Each is tried once, until the
    format pane asks again (again). */
const carryTried = new Set();
function carryNeeds(it, dst, again = false) {
  const jobs = [], fmt = it.fmt;
  if (!fmt || !fmt.units || fmt.src === dst || fmt.src === "text") return jobs;
  const once = (key, job) => { if (again || !carryTried.has(key)) { carryTried.add(key); jobs.push(job()); } };
  for (const p of wordPairs(fmtLang(it, fmt.src), fmtLang(it, dst))) if (!carryLists[p]) once(p, () => loadWords(p));
  if (it.kind !== "sermon") {
    if (!verseTables) once("tables", loadVerseTables);
    for (const id of [fmt.src, dst]) if (!bibleCache[id] && BIBLES.some((b) => b.id === id)) once(id, () => loadBibleData(id).catch(() => null));
  }
  return jobs;
}
/** The formatting could not be shown yet: loaded now, then what is open is drawn once more. */
function carryLater(jobs) {
  Promise.all(jobs).then(() => {
    clearTimeout(carryLater.timer);
    carryLater.timer = setTimeout(() => {
      if (noteSession && noteSession.all && !$("note-body").contains(document.activeElement)) reopenAllNotes();
    }, 50);
  });
}

/** The note on a passage, shown under it; tapping it opens the note. */
function noteLine(html, onEdit) {
  const line = el("div", "att-note", noteText(html));
  line.onclick = (e) => { e.stopPropagation(); onEdit(); };
  return line;
}

// ---------------------------------------------------------------- notes: formatted text, like Apple Notes
/* A note is HTML with a few kinds of formatting (titles, bold…, lists, checklists). Notes written
   before formatting existed are plain text. */
const NOTE_TAGS = new Set(["DIV", "P", "BR", "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "MARK", "UL", "OL", "LI", "H1", "H2", "H3"]);
/* The marker, in colours as in Apple Notes: in the editor a coloured background (so Safari can switch
   it off again), saved as <mark> (yellow) or <mark class="m-green"> etc. */
const MARKERS = { yellow: [255, 204, 0, 0.45], green: [52, 199, 89, 0.4], blue: [10, 132, 255, 0.4],
                  pink: [255, 45, 145, 0.38], orange: [255, 149, 0, 0.42] };
const markerCss = (name, alpha) => { const [r, g, b, a] = MARKERS[name]; return `rgba(${r}, ${g}, ${b}, ${alpha ?? a})`; };
function markerName(color) {
  const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(color || "");
  if (!m) return null;
  const hit = Object.entries(MARKERS).find(([, [r, g, b]]) => +m[1] === r && +m[2] === g && +m[3] === b);
  return hit ? hit[0] : null;
}
/* Text colours and fonts, the same way: inline styles in the editor, saved as classes (c-red, f-serif). */
const TEXT_COLORS = { red: [255, 59, 48], orange: [255, 149, 0], green: [52, 199, 89], blue: [10, 132, 255],
                      purple: [175, 82, 222], gray: [142, 142, 147] };
const FONTS = { serif: 'ui-serif, Georgia, "Times New Roman", serif',
                rounded: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif',
                mono: 'ui-monospace, Menlo, Consolas, "Courier New", monospace',
                hand: 'Noteworthy, "Bradley Hand", "Segoe Print", cursive' };
const FONT_LABELS = { "": "Standard", serif: "Serif", rounded: "Rounded", mono: "Typewriter", hand: "Handwriting" };
const colorCss = (name) => `rgb(${TEXT_COLORS[name].join(", ")})`;
function colorName(color) {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color || "");
  const m = hex ? [0, ...hex.slice(1).map((h) => parseInt(h, 16))] : /(\d+),\s*(\d+),\s*(\d+)/.exec(color || "");
  const hit = m && Object.entries(TEXT_COLORS).find(([, [r, g, b]]) => +m[1] === r && +m[2] === g && +m[3] === b);
  return hit ? hit[0] : null;
}
const firstFamily = (f) => String(f || "").split(",")[0].replace(/["']/g, "").trim().toLowerCase();
function fontKey(family) {
  const first = firstFamily(family);
  return (first && Object.keys(FONTS).find((k) => firstFamily(FONTS[k]) === first)) || null;
}
const classOf = (c, prefix, known) => {
  const x = [...c.classList].find((k) => k.startsWith(prefix) && known[k.slice(prefix.length)]);
  return x ? x.slice(prefix.length) : null;
};
/** The marker, text colour and font of an element: from its style (the editor) or its classes (saved). */
function inlineStyle(c) {
  let marker = markerName(c.style.backgroundColor) || classOf(c, "m-", MARKERS);
  if (!marker && c.tagName === "MARK") marker = "yellow";
  return { marker, color: colorName(c.style.color || c.getAttribute("color")) || classOf(c, "c-", TEXT_COLORS),
           font: fontKey(c.style.fontFamily || c.getAttribute("face")) || classOf(c, "f-", FONTS) };
}
/** A saved note made ready for the editor: <mark> and the coloured spans become inline styles again. */
function editableNote(html) {
  const t = document.createElement("template");
  t.innerHTML = cleanNote(noteHtml(html));
  for (const m of t.content.querySelectorAll("mark, span")) {
    const s = document.createElement("span"), st = inlineStyle(m);
    if (st.marker) s.style.backgroundColor = markerCss(st.marker);
    if (st.color) s.style.color = colorCss(st.color);
    if (st.font) s.style.fontFamily = FONTS[st.font];
    s.append(...m.childNodes);
    m.replaceWith(s);
  }
  return t.innerHTML;
}
const noteHtml = (s) => (!s ? "" : /^\s*</.test(s) ? s
  : s.split("\n").map((l) => `<div>${l ? esc(l) : "<br>"}</div>`).join(""));
/** Only the formatting a note can have: no scripts, links, pictures or styles (e.g. from pasting). */
function cleanNote(html) {
  const t = document.createElement("template");
  t.innerHTML = html;
  const walk = (n) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) continue;
      if (c.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|SVG|MATH)$/i.test(c.tagName)) { c.remove(); continue; }
      walk(c);
      if (/^(SPAN|FONT|MARK)$/.test(c.tagName)) {  // marker, colour, font: <mark class="m-green c-red f-serif">
        if (!c.textContent) { c.remove(); continue; }
        const st = inlineStyle(c);
        if (!st.marker && !st.color && !st.font) { c.replaceWith(...c.childNodes); continue; }
        const m = document.createElement(st.marker ? "mark" : "span");
        const cls = [st.marker && st.marker !== "yellow" && `m-${st.marker}`, st.color && `c-${st.color}`, st.font && `f-${st.font}`];
        if (cls.some(Boolean)) m.className = cls.filter(Boolean).join(" ");
        m.append(...c.childNodes);
        c.replaceWith(m);
        continue;
      }
      if (!NOTE_TAGS.has(c.tagName)) { c.replaceWith(...c.childNodes); continue; }
      for (const a of [...c.attributes]) {
        if (a.name !== "class") c.removeAttribute(a.name);
      }
      if (c.hasAttribute("class")) {
        const keep = [...c.classList].filter((x) => x === "checklist" || x === "checked");
        if (keep.length) c.className = keep.join(" "); else c.removeAttribute("class");
      }
    }
  };
  walk(t.content);
  return t.innerHTML;
}
/** The note as plain text (list previews, sharing): bullets, numbers and ☐/☑ in front of list items. */
function noteText(s) {
  const t = document.createElement("template");
  t.innerHTML = cleanNote(noteHtml(s));
  const out = [];
  let cur = "";
  const flush = () => { out.push(cur); cur = ""; };
  const walk = (n) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { cur += c.textContent; continue; }
      if (c.tagName === "BR") { flush(); continue; }
      if (c.tagName === "LI") {
        if (cur) flush();
        cur = `${"   ".repeat(listDepth(c))}${listMark(c)} `;
        const n = out.length;
        walk(c);
        if (cur || out.length === n) flush();
        continue;
      }
      const block = /^(DIV|P|H1|H2|H3|UL|OL)$/.test(c.tagName);
      if (block && cur) flush();
      walk(c);
      if (block && cur) flush();
    }
  };
  walk(t.content);
  if (cur) flush();
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/* What is open on the left: one note, or all notes of the list as one document (noteSession.all).
   A note: {target, title, html, passage, heading, sub, save, remove, trash}; every editor element
   on the left carries its own note as ._note. */
let noteSession = null;
let noteRender = 0;
let lastEditor = null;
function makeEditor(n) {
  const ed = el("div", "note-editor note-doc");
  ed.contentEditable = inService() ? "false" : "true";  // display view: to read along, no keyboard coming up
  ed.spellcheck = true;
  ed.innerHTML = editableNote(n.html) || "<div><br></div>";
  ed._note = n;
  markEmpty(ed);
  return ed;
}
const markEmpty = (ed) => ed.classList.toggle("empty", !noteText(ed.innerHTML));
function openNoteEditor(s) {
  const back = noteSession ? noteSession.backMode : $("layout").dataset.mode;
  closeFormat(true);
  closeNoteEditor(true);
  noteSession = s;
  s.backMode = back;
  $("note-title").textContent = s.title;
  $("note-delete").classList.toggle("hidden", !!s.all || !!(s.pic && s.itemId));  // (on the laptop's list: ✕ there)
  for (const id of ["note-word", "note-pdf"]) $(id).classList.toggle("hidden", !s.all);
  $("note-fold").classList.toggle("hidden", !(s.all && s.sessions.some((n) => n.passage)));
  $("note-fold").textContent = store.get("notesUnfold", false) ? "▴ Hide texts" : "▾ Show texts";
  if (s.all && s.exportList) prepareExport(s.exportList());  // the Bible texts etc. ready for Word / PDF
  const body = $("note-body");
  body.innerHTML = "";
  body.classList.toggle("all", !!s.all);
  if (s.all) {
    const lang = notesLang(), count = {};
    for (const n of s.sessions) {
      const ed = n.save ? makeEditor(n) : null;
      // which one it is, also when it is drawn again: the laptop's ids and the plan's items are made anew at a change
      const k = n.passage ? refKey(n.passage) : n.heading ? `O ${n.heading}` : "N";
      n.place = `${k}#${count[k] = (count[k] || 0) + 1}`;
      if (ed) ed._place = n.place;
      if (n.heading) {
        // in another language: the reference and the first words in that language (the rest of the heading stays)
        const lp = lang && n.passage ? itemIn(n.passage, lang) : null;
        const heading = lp ? lp.label + (/ · study only$/.test(n.heading) ? " · study only" : "") : n.heading;
        const sub = lp && lp.paras && lp.paras.length ? lp.paras[0][1] : n.sub;
        const h = el("div", "all-ref"), ref = el("span", "ref", heading);
        h.append(ref, n.passage ? passageFold(n.passage, sub, (conn.info ? "" : `${currentList().id} `) + n.place, n.itemId, n.itemId || n.target) : el("span", "sub", n.sub || ""));
        h._place = n.place;
        h._key = n.itemId || n.target;  // to find it again (the item tapped in the list, the one on the screen)
        if (ed && !inService()) h.onclick = () => placeCaretAtEnd(ed);
        if (n.passage) {  // the reference, tapped: that passage on the left (Bible / Sermons), selected
          ref.classList.add("ref-link");
          ref.title = n.passage.kind === "sermon" ? "Open this sermon at this paragraph" : "Open this passage in the Bible";
          ref.onclick = (e) => { e.stopPropagation(); showPassageFromNotes(n.passage, h); };
        }
        body.append(h);
        if (n.pic) body.append(picBox(n));
      }
      if (ed && !n.heading) { ed.classList.add("free"); ed._key = n.itemId || n.target; }  // a note of its own, not under a passage
      if (ed) body.append(ed);
    }
    fillOpenTexts();  // now, not a moment later: the notes have their full height before they are scrolled
  } else body.append(...(s.pic ? [picBox(s)] : []), makeEditor(s));
  $("note-lang").classList.toggle("hidden", !(s.all && s.sessions.some((n) => n.passage)));
  $("note-lang").value = notesLang();
  if (s.all && notesLang()) {  // the texts of that language not here yet: load them, then show All notes again
    // the Bible first (quick), the sermons from Message Hub after: each shown as soon as it is here
    const again = () => { if (noteSession && noteSession.all && !$("note-body").contains(document.activeElement)) reopenAllNotes(); };
    const { bibles, sermons } = notesLangNeeds(s, notesLang());
    if (bibles.length) Promise.all(bibles).then(again);
    if (sermons.length) Promise.all(sermons).then(again);
  }
  s.numStart = s.all || !s.before ? { h2: 0, h3: 0 } : headingCounts(s.before());
  renumberHeadings();
  paintFolds(true);
  showNotePassage(s.all ? {} : s);
  $("note-pane").classList.remove("hidden");
  setMode("browse");  // phones: the editor is on the left side
  body.scrollTop = 0;
  if (s.all && s.scrollTo) scrollNotesTo(s.scrollTo, false, s.toNote);
  if (s.focus) placeCaretAtEnd(body.querySelector(".note-editor"));
  paintNotesButtons();
  paintRefs();
  findInNotes();
  renderList();       // marks the note that is open
}
/** All notes is open: go to this item there (true), instead of opening its note on its own. note: its note was tapped. */
const inAllNotes = (key, note = false) => !!(noteSession && noteSession.all && (chooseInNotes(key), scrollNotesTo(key, true, note)));
/** All notes: scroll to a passage's heading or a note of its own (key: the list item, or the laptop's item id).
    note: to the note under the passage, not to its heading. */
let notesScrolled = null;  // {key, at}: the last passage scrolled to (asked again right after: not scrolled twice)
function scrollNotesTo(key, smooth = true, note = false) {
  const h = [...$("note-body").querySelectorAll(".all-ref, .note-editor.free")].find((x) => x._key === key || (x._key && key && x._key === key.id));
  if (!h) return false;
  unfoldFor(h);
  if (note) return scrollToNoteOf(h, smooth);
  if (smooth && notesScrolled && notesScrolled.key === h._key && Date.now() - notesScrolled.at < 1500) return true;
  notesScrolled = { key: h._key, at: Date.now() };
  const body = $("note-body");
  // the whole chapter open: to the passage in it, not to the heading far above. Already in sight: it stays there.
  const p = h.querySelector("details.whole[open] .pf-text p:not(.rest)");
  if (!smooth || !inSight(body, p || h, p ? 44 : 0, body.clientHeight * 0.4)) {
    const top = body.scrollTop + h.getBoundingClientRect().top - body.getBoundingClientRect().top - 6;
    glideTo(body, p ? spotIn(body, p, 0.25) : Math.max(0, Math.min(top, body.scrollHeight - body.clientHeight)), smooth);
  }
  flashNote(h);
  return true;
}
/** The note of this passage (h: its heading in All notes; a note of its own: that note). With its reference at the top
    when that is just above it, otherwise with the last lines of the passage. In sight already: it stays there. */
function scrollToNoteOf(h, smooth) {
  const body = $("note-body");
  if (!body.clientHeight) setMode("browse");  // phones, with the list in front: a note is tapped to read it
  const n = [...body.querySelectorAll(".note-editor")].find((x) => x._place === h._place) || h;
  notesScrolled = { key: h._key, at: Date.now() };
  const tall = n.getBoundingClientRect().height, above = n.getBoundingClientRect().top - h.getBoundingClientRect().top;
  if (!smooth || !inSight(body, n, 0, Math.max(0, Math.min(tall - 60, body.clientHeight * 0.4)))) {
    glideTo(body, above <= body.clientHeight * 0.3 ? Math.max(0, spotIn(body, h, 0) - 6) : spotIn(body, n, 0.2), smooth);
  }
  flashNote(n);
  return true;
}
function flashNote(x) {
  x.classList.remove("flash");
  void x.offsetWidth;  // start the flash again
  x.classList.add("flash");
  setTimeout(() => x.classList.remove("flash"), 1600);
}
/** Scroll a box to a place in one even movement (a new target takes over from where it is; a touch stops it). */
function glideTo(box, target, smooth = true) {
  cancelAnimationFrame(box._glide || 0);
  box._to = null;
  if (!smooth || Math.abs(target - box.scrollTop) < 2) { box.scrollTop = target; return; }
  const from = box.scrollTop, dist = target - from, dur = Math.min(650, 260 + Math.abs(dist) / 6), t0 = performance.now();
  if (!box._glideStop) {
    box._glideStop = () => { cancelAnimationFrame(box._glide || 0); box._to = null; };
    for (const ev of ["touchstart", "wheel", "pointerdown"]) box.addEventListener(ev, box._glideStop, { passive: true });
  }
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    box.scrollTop = from + dist * e;
    if (p < 1) box._glide = requestAnimationFrame(step); else box._to = null;
  };
  box._to = target;  // where it is going
  box._glide = requestAnimationFrame(step);
}
/* On the iPad a box can stop scrolling by finger after its text suddenly became much longer (the whole sermon opened),
   until something in it is drawn again. Two things against that: the box starts scrolling afresh after such a change
   (freshScroll), and a swipe that moves nothing although there is room is noticed, carried out and put right. */
function freshScroll(box) {
  if (box._finger) { box._freshLater = true; return; }  // not under a finger: that swipe would get lost
  clearTimeout(box._fresh);
  box.style.overflowY = "hidden";  // for a moment (it keeps its place): iPadOS then makes its scrolling anew
  box._fresh = setTimeout(() => { box.style.overflowY = ""; }, 60);
}
/* A swipe that iPadOS does not carry out is noticed while the finger is still moving (STUCK_MS after it set off): from then
   on this page moves the box along with the finger, to where it would have been. If iPadOS was only late, that is the same
   place, and it takes over again. */
const STUCK_MS = 120;
function watchStuckScroll(box) {
  let s = null;
  const max = () => box.scrollHeight - box.clientHeight;
  const selecting = () => { const sel = getSelection(); return !!sel && !sel.isCollapsed; };
  const innerBox = (n) => {  // a box in this one that scrolls by itself
    for (; n && n !== box; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return true;
    return false;
  };
  const drive = (y, now) => {
    box.scrollTop = Math.max(0, Math.min(s.top - (y - s.y), max()));
    s.set = box.scrollTop;
    s.track = [...s.track.filter((p) => now - p[0] < 100), [now, y]];
  };
  box.addEventListener("scroll", () => { if (s && !s.drive) s.moved = true; }, { passive: true });
  box.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    box._finger = true;
    s = e.touches.length === 1 && !e.target.closest(".grip") && !innerBox(e.target)
      ? { x: t.clientX, y: t.clientY, top: box.scrollTop, moved: false, since: 0, drive: false, set: 0, track: [] } : null;
  }, { passive: true });
  box.addEventListener("touchmove", (e) => {
    if (!s || s.moved) return;
    if (e.touches.length !== 1) { s = null; return; }
    const t = e.touches[0], dy = t.clientY - s.y, now = performance.now();
    if (s.drive) {
      if (Math.abs(box.scrollTop - s.set) > 3) { s.drive = false; s.moved = true; blog("· iPadOS scrolls by itself again"); return; }
      return drive(t.clientY, now);
    }
    if (Math.abs(dy) < 14 || Math.abs(dy) < Math.abs(t.clientX - s.x)) return;
    if (!s.since) { s.since = now; return; }
    if (now - s.since < STUCK_MS || Math.abs(box.scrollTop - s.top) >= 1 || (dy < 0 ? max() - s.top : s.top) < 10) return;
    if (dragging || selecting() || document.documentElement.classList.contains("kb-edit")) return;  // (typing: perhaps the cursor is moved)
    s.drive = true;
    blog(`SCROLLING WAS STUCK (${box.id}, at ${Math.round(s.top)} of ${max()}): moved along with the finger after ${Math.round(now - s.since)} ms`);
    drive(t.clientY, now);
  }, { passive: true });
  const end = (e) => {
    const was = s, t = e.changedTouches[0];
    if (!e.touches.length) {
      box._finger = false;
      if (box._freshLater) { box._freshLater = false; freshScroll(box); }
    }
    if (!was || !t) return;
    if (was.drive) {  // on a little, as after any swipe
      s = null;
      const [t0, y0] = was.track[0] || [0, 0], [t1, y1] = was.track[was.track.length - 1] || [0, 0];
      const speed = t1 > t0 ? (y1 - y0) / (t1 - t0) : 0;
      freshScroll(box);
      if (Math.abs(speed) > 0.2) glideTo(box, Math.max(0, Math.min(box.scrollTop - Math.max(-3, Math.min(3, speed)) * 320, max())));
      return;
    }
    const dy = t.clientY - was.y, room = dy < 0 ? max() - was.top : was.top;
    if (Math.abs(dy) < 40 || Math.abs(dy) < Math.abs(t.clientX - was.x) || room < 10 || dragging) return;
    setTimeout(() => {
      if (was.moved || s !== was || Math.abs(box.scrollTop - was.top) >= 1 || selecting()) return;
      blog(`SCROLLING WAS STUCK (${box.id}, at ${Math.round(was.top)} of ${max()}): put right`);
      freshScroll(box);
      glideTo(box, Math.max(0, Math.min(was.top - dy * 1.5, max())));
    }, 100);
  };
  box.addEventListener("touchend", end, { passive: true });
  box.addEventListener("touchcancel", end, { passive: true });
}
/** Is `node` in sight in this box (or will it be, once it stops gliding)? above, below: what must be free there. */
function inSight(box, node, above = 0, below = 0) {
  const b = box.getBoundingClientRect(), r = node.getBoundingClientRect(), d = box._to == null ? 0 : box.scrollTop - box._to;
  return r.height > 0 && r.top + d >= b.top + above && Math.min(r.bottom, r.top + 60) + d <= b.bottom - below;
}

// ---------------------------------------------------------------- in the notes: outlines (levels in lists, folding)
/* A level in a list is a list in the list: that is saved. What is folded is not: it only is how this device shows the
   notes. A heading in a note of its own folds everything up to the next heading that is as high (the passages after it
   too); a heading in the note on a passage only folds in that note. */
const foldedHeads = new Set();  // to have them folded again when the notes are drawn again
const headLevel = (x) => (/^H[123]$/.test(x.tagName) ? +x.tagName[1] : 0);
/** The headings of the open notes, each with a key: the list, its text, and which one with that text. */
function foldKeys() {
  const n = {}, list = (noteSession && noteSession.numList && noteSession.numList.id) || "";
  return noteEditors().flatMap((ed) => [...ed.children]).filter(headLevel).map((h) => {
    const k = `${list} ${h.tagName} ${h.textContent.trim()}`;
    n[k] = (n[k] || 0) + 1;
    return [h, `${k} #${n[k]}`];
  });
}
function paintFolds(drawn = false) {
  if (!noteSession) return;
  if (drawn) for (const [h, key] of foldKeys()) if (foldedHeads.has(key)) h.dataset.fold = "1";
  const hide = (x, cut) => { x.classList.toggle("f-hide", !!cut); x._cut = cut ? cut.head : null; };
  const under = new Map();  // heading → how many passages it hides
  let across = null, before = null;  // the heading that is folded; the heading just before (does it have anything under it?)
  const has = new Set();
  const notes = (ed, state) => {
    for (const c of ed.children) {
      const level = headLevel(c), empty = !c.textContent.trim();
      if (level && state.cut && level <= state.cut.level) state.cut = null;
      if (!empty) { if (state.before && (!level || level > headLevel(state.before))) has.add(state.before); state.before = level ? c : null; }
      hide(c, state.cut);
      if (level && !state.cut && c.dataset.fold && !empty) state.cut = { level, head: c };
    }
  };
  for (const x of $("note-body").children) {
    const own = x.classList.contains("note-editor");
    if (own && (x.classList.contains("free") || !noteSession.all)) {
      const state = { cut: across, before }, was = across;
      notes(x, state);
      across = state.cut; before = state.before;
      hide(x, was && [...x.children].every((c) => c._cut) ? was : null);  // nothing of it to be seen
    } else {
      if (before) { has.add(before); before = null; }
      hide(x, across);
      if (across && !own) under.set(across.head, (under.get(across.head) || 0) + 1);
      if (own) notes(x, { cut: null, before: null });
    }
  }
  for (const [h, key] of foldKeys()) {
    h.classList.toggle("can-fold", has.has(h));
    if (!has.has(h)) delete h.dataset.fold;  // nothing under it (any more)
    const n = under.get(h) || 0, mark = h.dataset.fold ? `${n ? `${n} ${n === 1 ? "passage" : "passages"} ` : ""}▸` : "▾";
    if (h.dataset.mark !== mark) h.dataset.mark = mark;
    if (h.dataset.fold) foldedHeads.add(key); else foldedHeads.delete(key);
  }
}
/** What must be seen now (gone to, found, being typed in) is not left folded away. */
function unfoldFor(node) {
  let x = node && (node.nodeType === 1 ? node : node.parentElement), any = false;
  for (let i = 0; x && i < 8; i++) {
    const hidden = x.closest(".f-hide");
    if (!hidden || !hidden._cut) break;
    delete hidden._cut.dataset.fold;
    any = true;
    paintFolds();
  }
  return any;
}
function toggleFold(h) {
  if (h.dataset.fold) delete h.dataset.fold; else h.dataset.fold = "1";
  const sel = getSelection(), body = $("note-body");
  paintFolds();
  // the cursor isn't left in what is folded now
  if (h.dataset.fold && sel.rangeCount && sel.anchorNode && body.contains(sel.anchorNode)
      && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement).closest(".f-hide")) {
    if (document.activeElement) document.activeElement.blur();
    sel.removeAllRanges();
  }
  if (!h.dataset.fold) freshScroll(body);  // much longer at once
}
/** Before the browser changes the text: nothing that is folded away may go with it unseen. */
function beforeFoldEdit(e) {
  const ed = e.target.closest && e.target.closest(".note-editor"), sel = getSelection();
  if (!ed || !sel.rangeCount || !ed.querySelector(":scope > [data-fold]") || /^(format|history)/.test(e.inputType)) return;
  const r = sel.getRangeAt(0), kids = [...ed.children];
  if (!r.collapsed) {  // selected across it: first show what would go
    const hidden = kids.find((c) => c._cut && r.intersectsNode(c));
    if (hidden && unfoldFor(hidden)) { e.preventDefault(); toast("Part of this was folded. It is open now, so you see what you change."); }
    return;
  }
  const top = kids.find((c) => c.contains(r.startContainer));
  if (!top) return;
  const side = (start) => { const x = document.createRange(); x.selectNodeContents(top); if (start) x.setEnd(r.startContainer, r.startOffset); else x.setStart(r.endContainer, r.endOffset); return !x.toString(); };
  const back = /^delete.*Backward$/.test(e.inputType) && side(true) && top.previousElementSibling;
  const on = /^delete.*Forward$/.test(e.inputType) && side(false) && top.nextElementSibling;
  if (back && back._cut) { unfoldFor(back); e.preventDefault(); }
  else if (on && on._cut) { unfoldFor(on); e.preventDefault(); }
}
/** The arrow at the right of a heading, under a finger or the mouse. */
function foldAt(target, x) {
  const h = target.closest && target.closest(".note-editor > .can-fold");
  return h && x > h.getBoundingClientRect().right - (h.dataset.fold ? Math.max(48, h.dataset.mark.length * 9) : 48) ? h : null;
}
/** How deep a list item is: 0 is the first level. */
function listDepth(li) {
  let d = -1;
  for (let n = li.parentElement; n; n = n.parentElement) if (/^(UL|OL)$/.test(n.tagName)) d++;
  return Math.max(0, d);
}
const ROMAN = [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
/** What stands in front of a list item: ☐ / ☑, 1. → a. → i. (as in Word), or the bullet of its level. */
function listMark(li, bullets = ["•"]) {
  const list = li.parentElement;
  if (list.classList.contains("checklist")) return li.classList.contains("checked") ? "☑" : "☐";
  if (list.tagName !== "OL") return bullets[listDepth(li) % bullets.length];
  let ols = 0, n = [...list.children].filter((x) => x.tagName === "LI").indexOf(li) + 1, t = "";
  for (let p = list; p; p = p.parentElement) if (p.tagName === "OL") ols++;
  if (ols % 3 === 1) return `${n}.`;
  if (ols % 3 === 2) { for (; n > 0; n = Math.floor((n - 1) / 26)) t = String.fromCharCode(97 + ((n - 1) % 26)) + t; return `${t}.`; }
  for (const [v, r] of ROMAN) while (n >= v) { t += r; n -= v; }
  return `${t}.`;
}
/** A line of a list one level in (1) or out (-1). A line that isn't in a list becomes a bullet with "in". */
function moveLevel(d) {
  const { block, list, ed } = editorBlock();
  if (!ed) return;
  if (!list) { if (d > 0 && !(block && headLevel(block))) applyList("ul"); return; }
  const sel = getSelection(), at = sel.getRangeAt(0).startContainer;
  const li = (at.nodeType === 1 ? at : at.parentElement).closest("li"), kind = listKind(list);
  if (!li) return;
  if (d < 0) return void document.execCommand("outdent");
  if (!li.previousElementSibling) return toast("The first line of a list has nothing above it to go under.");
  if (listDepth(li) >= 4) return toast("Five levels is the most.");
  document.execCommand("indent");
  const now = editorBlock().list;
  if (kind === "check" && now && now.tagName === "UL") now.classList.add("checklist");
}

// ---------------------------------------------------------------- in the notes: references as links, and Find
/* Both only colour the text (CSS highlights): nothing in the note itself changes, so what is saved, copied and undone
   stays plain text. A browser without them (before iPadOS 17.2) shows no links; Find still goes to the word. */
const canHighlight = typeof Highlight === "function" && !!(window.CSS && CSS.highlights);
const noteEditors = () => [...$("note-body").querySelectorAll(".note-editor")];
/** A note's text as one string (a new line for every block), and the range for a part of it. */
function noteChars(ed) {
  const pieces = [], walk = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let text = "", last = null;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.nodeType === 1) { if (n.tagName === "BR") text += "\n"; continue; }
    const block = n.parentElement.closest("div, p, h1, h2, h3, li");
    if (last && block !== last && !text.endsWith("\n")) text += "\n";
    last = block;
    pieces.push([n, text.length]);
    text += n.data;
  }
  const range = (s, e) => {
    const r = document.createRange(), a = pieces.findLast(([, at]) => at <= s), z = pieces.findLast(([, at]) => at < e);
    r.setStart(a[0], s - a[1]);
    r.setEnd(z[0], e - z[1]);
    return r;
  };
  return { text, range };
}
function paintRefs(only = null) {
  if (!canHighlight) return;
  for (const ed of only ? [only] : noteEditors()) {
    const { text, range } = noteChars(ed);
    ed._refs = /\d/.test(text) ? findRefs(text).map((r) => ({ ...r, range: range(r.s, r.e) })) : [];
  }
  CSS.highlights.set("note-ref", new Highlight(...noteEditors().flatMap((ed) => (ed._refs || []).map((r) => r.range))));
}
/** The reference under a finger or the mouse. */
function refAt(target, x, y) {
  const ed = target.closest && target.closest(".note-editor");
  return (ed && ed._refs || []).find((r) => [...r.range.getClientRects()].some((q) =>
    x >= q.left - 3 && x <= q.right + 3 && y >= q.top - 4 && y <= q.bottom + 4)) || null;
}
let refCard = null;  // {box, key}
const refKey2 = (r) => [r.b, r.c, r.v1, r.v2, Math.round(r.range.getBoundingClientRect().top)].join(":");
function closeRefCard() { if (refCard) refCard.box.remove(); refCard = null; }
/** A reference in a note, tapped: its text, and what to do with it. It only is on the list or the screen after a button here. */
function openRefCard(r, ed) {
  closeRefCard();
  const box = el("div", "ref-card"), it = { kind: "bible", b: r.b, c: r.c, v1: r.v1, v2: r.v2 };
  const head = el("div", "ref-card-head"), close = el("button", "ghost small", "✕");
  close.setAttribute("aria-label", "Close");
  close.onclick = closeRefCard;
  head.append(el("b", "", itemLabel(it)), el("span", "", state.bibleId), close);
  const text = el("div", "ref-card-text scroll");
  for (let v = r.v1; v <= r.v2; v++) {
    const p = el("p");
    if (r.v1 !== r.v2) p.append(el("span", "n", v), " ");
    p.append(verseText(r.b, r.c, v));
    text.append(p);
  }
  const row = el("div", "ref-card-row");
  const btn = (label, cls, fn) => { const b = el("button", cls, label); b.onclick = () => { closeRefCard(); fn(); }; row.append(b); };
  btn("Open in the Bible", "ghost", () => {
    const h = ed.previousElementSibling, all = noteSession && noteSession.all;
    showPassageFromNotes(it, { _key: all ? ed._key || (h && h._place === ed._place ? h._key : null) : null });
  });
  btn(conn.info ? "＋ Add to service list" : "＋ Add to list", "ghost", () => addFromNote(it, ed));
  if (conn.info) btn("● Go live", "live", () => {
    if (!canControl()) return;
    cmd("present", { ref: { kind: "bible", b: it.b, c: it.c, v1: it.v1 }, vs: upTo(it.v1, it.v2) });
    toast(`Live: ${itemLabel({ ...it, v2: it.v1 })}`);
  });
  box.append(head, text, row);
  document.body.append(box);
  const q = r.range.getClientRects()[0], pane = $("note-pane").getBoundingClientRect(), vv = window.visualViewport;
  const width = Math.min(460, pane.width - 16), bottom = vv ? vv.offsetTop + vv.height : innerHeight;
  box.style.width = `${width}px`;
  box.style.left = `${Math.max(pane.left + 8, Math.min(q.left - 20, pane.right - width - 8))}px`;
  const below = bottom - q.bottom - 16, above = q.top - Math.max(pane.top, 0) - 16, h = box.offsetHeight;
  if (below >= h || below >= above) { box.style.top = `${q.bottom + 8}px`; box.style.maxHeight = `${Math.max(140, below)}px`; }
  else { box.style.maxHeight = `${Math.max(140, above)}px`; box.style.top = `${q.top - 8 - Math.min(h, Math.max(140, above))}px`; }
  refCard = { box, key: refKey2(r) };
}
/** Preparing: the verse comes right after the note (or its passage) it is in. Presenting: on the laptop's list, at the end. */
function addFromNote(it, ed) {
  if (conn.info) return addItem(it);
  const list = currentList(), at = list.items.indexOf(ed._note && ed._note.target);
  list.items.splice(at < 0 ? list.items.length : at + 1, 0, it);
  picked.set(list.id, it);
  saveLists();
  renderList();
  if (noteSession && noteSession.all) reopenAllNotes();
  toast(`Added ${itemLabel(it)}${at < 0 ? "" : ", after this note"}`);
}
function initNoteLinks() {
  const body = $("note-body");
  let t = null, touched = 0;
  const tap = (e, x, y) => {  // true: the tap was for the link or the arrow of a heading (no cursor, no keyboard)
    const h = foldAt(e.target, x);
    if (h) { closeRefCard(); toggleFold(h); return true; }
    const r = refAt(e.target, x, y);
    if (!r) return false;
    if (refCard && refCard.key === refKey2(r)) { closeRefCard(); return false; }  // once more: the cursor goes there
    openRefCard(r, e.target.closest(".note-editor"));
    return true;
  };
  body.addEventListener("touchstart", (e) => {
    const p = e.touches[0];
    t = e.touches.length === 1 ? { x: p.clientX, y: p.clientY, at: Date.now(), top: body.scrollTop } : null;
  }, { passive: true });
  body.addEventListener("touchend", (e) => {
    const s = t, p = e.changedTouches[0];
    t = null;
    if (!s || Date.now() - s.at > 450 || Math.hypot(p.clientX - s.x, p.clientY - s.y) > 10 || body.scrollTop !== s.top) return;
    touched = Date.now();
    if (tap(e, p.clientX, p.clientY)) e.preventDefault();
  });
  body.addEventListener("click", (e) => {  // a mouse (a finger was handled above)
    if (Date.now() - touched > 900 && getSelection().isCollapsed) tap(e, e.clientX, e.clientY);
  });
  document.addEventListener("pointerdown", (e) => {
    if (!refCard || refCard.box.contains(e.target)) return;
    const r = $("note-body").contains(e.target) && refAt(e.target, e.clientX, e.clientY);
    if (!r || refKey2(r) !== refCard.key) closeRefCard();
  });
  body.addEventListener("scroll", closeRefCard, { passive: true });
  body.addEventListener("input", closeRefCard);
  addEventListener("resize", closeRefCard);
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeRefCard(); });
}

/* Find (the magnifying glass above the notes): in all notes of the list when they are shown, else in the open note. */
let noteFind = null;  // {hits: [{ed, range}], at}
/** Lower case without accents, and for each character where it was. */
function foldMap(text) {
  let folded = "";
  const at = [];
  for (let i = 0; i < text.length; i++) {
    const f = fold(text[i]);
    for (let k = 0; k < f.length; k++) at.push(i);
    folded += f;
  }
  return { folded, at };
}
function toggleNoteFind(on = !noteFind) {
  $("note-find").classList.toggle("hidden", !on);
  for (const id of ["note-find-btn", "note-find-btn2"]) $(id).classList.toggle("on", on);
  if (on) {
    noteFind = noteFind || { hits: [], at: -1 };
    findInNotes(true);
    $("note-find-text").focus();
    $("note-find-text").select();
  } else {
    noteFind = null;
    if (canHighlight) for (const k of ["note-find", "note-find-on"]) CSS.highlights.delete(k);
  }
}
/** go: to the first one from where you are; otherwise only marked again (the notes changed). */
function findInNotes(go = false) {
  if (!noteFind) return;
  const q = fold($("note-find-text").value.replace(/\s+/g, " ")), hits = [];
  if (q.trim()) for (const ed of noteEditors()) {
    const { text, range } = noteChars(ed), { folded, at } = foldMap(text);
    for (let i = folded.indexOf(q); i >= 0; i = folded.indexOf(q, i + q.length)) hits.push({ ed, range: range(at[i], at[i + q.length - 1] + 1) });
  }
  noteFind.hits = hits;
  if (go) {
    const top = $("note-body").getBoundingClientRect().top;
    noteFind.at = Math.max(0, hits.findIndex((h) => h.range.getBoundingClientRect().top >= top - 2));
  } else noteFind.at = Math.max(0, Math.min(noteFind.at, hits.length - 1));
  paintNoteFind(go);
}
function paintNoteFind(go) {
  const { hits, at } = noteFind, hit = hits[at], q = $("note-find-text").value.trim();
  $("note-find-count").textContent = !q ? "" : hits.length ? `${at + 1} of ${hits.length}` : "not found";
  for (const id of ["note-find-prev", "note-find-next", "note-replace-one", "note-replace-all"]) $(id).disabled = !hits.length;
  if (canHighlight) {
    CSS.highlights.set("note-find", new Highlight(...hits.filter((h) => h !== hit).map((h) => h.range)));
    const on = new Highlight(...(hit ? [hit.range] : []));
    on.priority = 2;
    CSS.highlights.set("note-find-on", on);
  }
  if (!go || !hit) return;
  unfoldFor(hit.range.startContainer);
  const body = $("note-body"), r = hit.range.getBoundingClientRect(), b = body.getBoundingClientRect();
  if (r.top < b.top + 10 || r.bottom > b.bottom - 40) {
    glideTo(body, Math.max(0, Math.min(body.scrollTop + r.top - b.top - body.clientHeight * 0.3, body.scrollHeight - body.clientHeight)));
  }
}
function stepNoteFind(d) {
  if (!noteFind || !noteFind.hits.length) return;
  noteFind.at = (noteFind.at + d + noteFind.hits.length) % noteFind.hits.length;
  paintNoteFind(true);
}
function replaceInNotes(all) {
  if (!noteFind || !noteFind.hits.length || inService()) return;
  const hits = all ? noteFind.hits : [noteFind.hits[noteFind.at]], value = $("note-replace-text").value;
  const before = new Map(hits.map((h) => [h.ed, h.ed.innerHTML]));
  for (const { range } of [...hits].reverse()) {  // from the end: the places before it stay right
    const n = range.startContainer, s = range.startOffset;
    if (range.endContainer === n) n.replaceData(s, range.endOffset - s, value);
    else { range.deleteContents(); n.insertData(s, value); }
  }
  for (const ed of before.keys()) { noteChanged(ed); paintRefs(ed); }
  findInNotes();
  paintNoteFind(true);
  toastUndo(hits.length === 1 ? "Replaced once" : `Replaced ${hits.length} times`, () => {
    for (const [was, html] of before) {
      const ed = was.isConnected ? was : noteEditors().find((x) => x._note && x._note.target === was._note.target);  // drawn again since
      if (!ed) { was._note.save(cleanNote(html)); renderList(); continue; }
      ed.innerHTML = html;
      noteChanged(ed);
      paintRefs(ed);
    }
    findInNotes();
  });
}
/** Are the notes what you see (not under a dialog, or behind the list on a phone)? */
function notesInFront() {
  const pane = $("note-pane"), r = pane.getBoundingClientRect();
  return !!noteSession && r.width > 0 && pane.contains(document.elementFromPoint(r.left + 24, r.top + 24));
}
function initNoteFind() {
  let timer = 0;
  addEventListener("keydown", (e) => {  // Ctrl+F (Cmd+F): this Find when the notes are open, else the browser's own
    if (e.key.toLowerCase() !== "f" || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || !notesInFront()) return;
    e.preventDefault();
    if (!noteFind) return toggleNoteFind(true);
    $("note-find-text").focus();  // already open: you stay at the one you were at
    $("note-find-text").select();
  });
  for (const id of ["note-find-btn", "note-find-btn2"]) $(id).onclick = () => toggleNoteFind();
  $("note-find-close").onclick = () => toggleNoteFind(false);
  $("note-find-text").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => findInNotes(true), 150); });
  $("note-find-text").addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); stepNoteFind(e.shiftKey ? -1 : 1); }
    if (e.key === "Escape") toggleNoteFind(false);
  });
  for (const [id, d] of [["note-find-prev", -1], ["note-find-next", 1]]) {
    $(id).addEventListener("pointerdown", (e) => e.preventDefault());  // the keyboard stays as it is
    $(id).onclick = () => stepNoteFind(d);
  }
  $("note-replace-one").onclick = () => replaceInNotes(false);
  $("note-replace-all").onclick = () => replaceInNotes(true);
  $("note-body").addEventListener("input", () => { if (noteFind) { clearTimeout(timer); timer = setTimeout(() => findInNotes(), 300); } });
}

/* All notes is drawn again when the list changes, when going from the display view to the edit view, in another
   language…, and texts in it open and shut. What you were looking at then stays at the same place on the screen: its
   place is taken before (notesPlace) and put back after (backToPlace), found again by what it is, not by how far the
   notes were scrolled. */
const noteBlocks = () => [...$("note-body").children].filter((x) => x._place);
const versesIn = (h) => [...h.querySelectorAll(".pf-text p")];
const verseKey = (p) => (p._at ? `${p._at.c}:${p._at.v}` : null);
/** prefer: the place of the item it is about (its number was tapped), when that is in sight. */
function notesPlace(prefer = null) {
  const body = $("note-body"), b = body.getBoundingClientRect(), line = b.top + b.height * 0.3;
  const spots = [];
  for (const x of noteBlocks()) if (!x.classList.contains("empty")) for (const node of x.classList.contains("all-ref") ? [x, ...versesIn(x)] : [x]) {
    const r = node.getBoundingClientRect();
    if (r.height && r.bottom > b.top + 8 && r.top < b.bottom - 8) spots.push({ node, block: x, y: r.top });
  }
  if (!spots.length) return null;
  const own = prefer ? spots.filter((x) => x.block._place === prefer) : [];
  const from = own.length ? own : spots;
  const at = own.find((x) => x.node === x.block && x.y >= b.top) || from.find((x) => x.node.classList.contains("live-verse"))
    || from.filter((x) => x.y <= line).pop() || from[0];
  const verses = at.node === at.block ? [] : versesIn(at.block), key = verseKey(at.node);
  const head = noteBlocks().find((x) => x._place === at.block._place);  // of a note: the heading above it
  return { place: at.block._place, note: at.block.classList.contains("note-editor"), y: at.y, headY: head.getBoundingClientRect().top,
           verse: verses.length ? { key, i: verses.indexOf(at.node), nth: verses.filter((p) => verseKey(p) === key).indexOf(at.node) } : null,
           others: spots.filter((x) => x.node === x.block).map((x) => ({ place: x.block._place, y: x.y })) };
}
function backToPlace(at) {
  const body = $("note-body"), b = body.getBoundingClientRect(), blocks = noteBlocks();
  const shown = (n) => (n && n.getBoundingClientRect().height ? n : null);
  const head = (place) => blocks.find((x) => x._place === place && shown(x));
  let node = at.note ? shown(blocks.find((x) => x._place === at.place && x.classList.contains("note-editor"))) : head(at.place), y = at.y;
  if (node && at.verse) {
    const all = versesIn(node), key = at.verse.key, same = key ? all.filter((p) => verseKey(p) === key) : [];
    const no = (k) => k.split(":").reduce((a, n) => a * 1000 + (+n || 0), 0);
    const near = () => all.filter((p) => p._at).reduce((a, p) =>  // the rest of the chapter is shut: the verse nearest to it
      (!a || Math.abs(no(verseKey(p)) - no(key)) < Math.abs(no(verseKey(a)) - no(key)) ? p : a), null);
    const p = shown(same[at.verse.nth] || same[0] || (key ? near() : all[at.verse.i]));
    if (p) node = p; else y = Math.max(b.top + 6, at.headY);  // its text is shut now: its heading
  }
  if (!node && at.note && (node = head(at.place))) y = Math.max(b.top + 6, at.headY);
  if (!node) for (const o of at.others) if ((node = head(o.place))) { y = o.y; break; }  // gone: what stood next to it
  if (!node) return;
  body.scrollTop += node.getBoundingClientRect().top - y;
  notesKept = { at: { ...at, y }, node, y: node.getBoundingClientRect().top };
}
let notesKept = null;  // not scrolled since: the same place again (to the edit view and back ends exactly where it was)
/** Do something that draws All notes again or changes its height; what you were looking at stays where it was. */
function keepNotesPlace(change, prefer = null) {
  if (!noteSession || !noteSession.all) return change();
  const body = $("note-body"), mode = $("layout").dataset.mode;
  if (!body.clientHeight) setMode("browse");  // phones, with the list in front: only to measure
  if (body._to != null) { const to = body._to; body._glideStop(); body.scrollTop = to; }
  const k = notesKept, still = k && k.node.isConnected && Math.abs(k.node.getBoundingClientRect().top - k.y) < 2;
  const at = !prefer && still ? k.at : notesPlace(prefer), top = body.scrollTop;
  change();
  if (noteSession && noteSession.all) {
    if (at) backToPlace(at); else body.scrollTop = top;
    if ($("layout").dataset.mode !== mode) setMode(mode);
  }
}
let fillingTexts = false;  // several at once: what is live is marked once, at the end
function fillOpenTexts() {
  fillingTexts = true;
  try { for (const d of $("note-body").querySelectorAll("details.passage-full")) if (d.open) d._load(); }
  finally { fillingTexts = false; }
  paintLive();
}
/** The All notes buttons show whether All notes is open: tapped again, they close it (back to the Bible / Sermons). For who presents
    it is then "Live search": something else is looked up, and the people don't keep looking at the old text meanwhile. */
function paintNotesButtons() {
  const open = !!(noteSession && noteSession.all);
  for (const id of ["list-all-notes", "remote-notes"]) {
    const b = $(id);
    if (!b) continue;
    const live = open && id === "remote-notes" && inControl();
    b.textContent = live ? "Live search" : open ? "Hide notes" : "Show notes";
    b.title = live ? "Makes the screen blank, and shows the Bible and the sermons to look something up" : "";
    b.classList.toggle("on", open);
  }
}
function liveSearch() {
  const L = conn.remote && conn.remote.live, search = inControl();
  closeNoteEditor();
  if (!search || !L || !L.on_air) return;
  blog("live search: the screen blank");
  cmd("blank_on");
  toast("The screen is blank. Choose a verse or paragraph and tap Go live.");
}
const toggleAllNotes = (open) => () => (!(noteSession && noteSession.all) ? open() : conn.info ? liveSearch() : closeNoteEditor());
/** A reference in All notes, tapped: All notes closes and the passage opens on the left, selected (Go live, Add…).
    All notes, opened again, comes back at this passage. */
async function showPassageFromNotes(it, h) {
  const scrollTo = h._key;
  closeNoteEditor();
  notesReturn = scrollTo;
  pick(scrollTo);
  if (it.kind === "sermon") {
    setTab("sermons");
    await openSermon(it.code, it.v1, it.lang || undefined);
    const there = new Set(state.sermon.paras.map(([n]) => n)), ns = upTo(it.v1, it.v2).filter((n) => there.has(n));
    state.sel = chosen({ kind: "sermon", code: state.sermon.code, lang: state.sermon.lang }, ns.length ? ns : [it.v1]);
  } else {
    setTab("bible");
    openChapter(it.b, it.c, { start: it.v1, end: it.v2 || it.v1 });
  }
  paintSelection();
}
let notesReturn = null;  // where All notes opens again after a reference in it was tapped
/** All notes once more (another language, the list changed), at the same place.
    prefer: the place (see notesPlace) of the item that changed. */
function reopenAllNotes(prefer = null) {
  if (!noteSession || !noteSession.all) return;
  keepNotesPlace(() => { if (conn.remote) openAllConsoleNotes(false); else openAllNotes(false); }, prefer);
}
const langTried = new Set();  // once per session: a sermon Message Hub does not have in that language is not asked again
/** What is still to be loaded for All notes in this language: the Bible, the verse tables, the sermons' texts. */
function notesLangNeeds(s, lang) {
  const bibles = [], sermons = [];
  const once = (key, job, into = bibles) => { if (!langTried.has(key)) { langTried.add(key); into.push(job()); } };
  if (!verseTables) once("tables", loadVerseTables);
  const titles = mhLang(lang), sermonItems = s.sessions.map((n) => n.passage).filter((it) => it && it.kind === "sermon");
  if (!moreTitles[titles] && !titlesTried.has(titles) && sermonItems.some((it) => !(state.sermonIndex[String(it.code).toUpperCase()] || {})[titles])) bibles.push(loadTitles(titles));
  for (const n of s.sessions) {
    const it = n.passage;
    if (!it) continue;
    if (it.kind === "sermon") {
      const sl = mhLang(lang);
      if (sermonLang(it) !== sl && !paraCache[`${sl}/${it.code}`]) once(`${sl}/${it.code}`, () => loadSermonParas(it, sl), sermons);
    } else {
      const b = bibleForItem(it, lang);
      if (b && !bibleCache[b.id]) once(`bible/${b.id}`, () => loadBibleData(b.id).catch(() => null));
    }
  }
  return { bibles, sermons };
}
/** Done (or another note opened): empty notes are removed. */
function closeNoteEditor(switching) {
  const s = noteSession;
  if (!s) return;
  blog(s.all ? "All notes: closed" : "note closed");
  noteSession = null;
  closeToolMenu();
  scheduleSync(500);  // what other devices changed meanwhile comes in now
  for (const ed of $("note-body").querySelectorAll(".note-editor")) if (!noteText(ed.innerHTML) && ed._note && ed._note.remove && !ed._note.pic) ed._note.remove();
  $("note-pane").classList.add("hidden");
  if (document.activeElement) document.activeElement.blur();
  $("note-body").innerHTML = "";
  lastEditor = null;
  closeRefCard();
  if (!switching) toggleNoteFind(false);
  if (!switching) { setMode(s.backMode || "browse"); renderList(); }
  paintNotesButtons();
}
function deleteOpenNote() {
  const s = noteSession, ed = $("note-body").querySelector(".note-editor");
  if (!s || s.all || !ed) return;
  const html = cleanNote(ed.innerHTML);
  const kept = (s.pic || noteText(html)) && s.trash ? s.trash(html) : null;
  const undo = s.remove(html);
  ed.innerHTML = "";
  closeNoteEditor();
  if (undo && (s.pic || noteText(html))) toastUndo(s.pic ? "Picture deleted" : "Note deleted", () => { trashDrop(kept); undo(); });
}
function noteChanged(ed) {
  if (!noteSession || !ed || !ed._note) return;
  ed._note.save(cleanNote(ed.innerHTML));
  markEmpty(ed);
  renumberHeadings();
  clearTimeout(ed._foldsLater);
  ed._foldsLater = setTimeout(() => {  // once the cursor is where it goes: typing goes on in sight
    if (!ed.isConnected) return;
    const at = getSelection().anchorNode;
    paintFolds();
    if (at && ed.contains(at)) unfoldFor(at);
  }, 0);
  clearTimeout(noteRender);
  noteRender = setTimeout(renderList, 400);  // the preview in the list
  clearTimeout(ed._refsLater);
  ed._refsLater = setTimeout(() => { if (ed.isConnected) paintRefs(ed); }, 350);
}
/** A note on a passage: the passage's text stays visible above the note. */
function showNotePassage(s) {
  const box = $("note-passage"), it = s.passage;
  box.classList.toggle("hidden", !it);
  if (!it) return;
  $("note-passage-ref").textContent = it.kind === "sermon" ? "QUOTE" : "BIBLE TEXT";
  if (it.kind !== "sermon") $("note-passage-ref").append(strongsToggle());
  const text = $("note-passage-text");
  const fill = () => {
    text.innerHTML = "";
    if (it.kind !== "sermon" && strongsOn()) {
      return fillStrongs(text, it, () => { if (noteSession === s) fill(); }, () => $("note-body").querySelector(".note-editor"));
    }
    const paras = passageParas(it);
    if (paras) for (const [n, t] of paras) { const p = el("p"); p.append(el("span", "n", n), " " + t); text.append(p); }
    else text.append(el("p", "", it.snippet || "Loading…"));
  };
  fill();
  if (!passageParas(it)) loadSermonParas(it).then(() => { if (noteSession === s) fill(); });
}
function placeCaretAtEnd(ed) {
  if (!ed) return;
  ed.focus();
  const r = document.createRange();
  r.selectNodeContents(ed);
  r.collapse(false);
  const sel = getSelection();
  sel.removeAllRanges();
  sel.addRange(r);
}

// the toolbar
/** Where the cursor is: its editor, block (paragraph, heading, list item) and list. */
function editorBlock() {
  const sel = getSelection();
  let n = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
  const found = {};
  while (n && !(n.nodeType === 1 && n.classList.contains("note-editor"))) {
    if (n.nodeType === 1) {
      if (!found.block && /^(DIV|P|H1|H2|H3|LI)$/.test(n.tagName)) found.block = n;
      if (!found.list && /^(UL|OL)$/.test(n.tagName)) found.list = n;
    }
    n = n.parentNode;
  }
  return n ? { ...found, ed: n } : {};
}
const listKind = (list) => (list.tagName === "OL" ? "ol" : list.classList.contains("checklist") ? "check" : "ul");
function applyList(kind) {
  const { list, ed } = editorBlock();
  if (!ed) return;
  const was = new Map([...ed.querySelectorAll("li")].map((li) => [li, listKind(li.parentElement)]));
  if (kind === "check") {
    if (list && list.classList.contains("checklist")) { document.execCommand("insertUnorderedList"); return; }  // off
    if (!list || list.tagName === "OL") document.execCommand("insertUnorderedList");
    const now = editorBlock().list;
    if (now) now.classList.add("checklist");
  } else if (kind === "ul" && list && list.classList.contains("checklist")) list.classList.remove("checklist");
  else document.execCommand(kind === "ol" ? "insertOrderedList" : "insertUnorderedList");
  // A new list right below or above another one gets joined to it: keep bullets and checklists apart
  if (!list) for (const l of [...ed.querySelectorAll("ul")]) splitByKind(l, was, kind);
}
function splitByKind(list, was, fresh) {
  const items = [...list.children];
  const kinds = [];
  for (const x of items) kinds.push(x.tagName === "LI" || !kinds.length ? was.get(x) || fresh : kinds[kinds.length - 1]);  // a list in it goes along
  if (new Set(kinds).size < 2) { if (kinds.length) list.classList.toggle("checklist", kinds[0] === "check"); return; }
  const sel = getSelection(), r = sel.rangeCount ? sel.getRangeAt(0) : null;
  const caret = r && [r.startContainer, r.startOffset];
  let anchor = list, cur = null, curKind = null;
  items.forEach((li, i) => {
    if (kinds[i] !== curKind) {
      cur = document.createElement("ul");
      if (kinds[i] === "check") cur.className = "checklist";
      anchor.after(cur);
      anchor = cur;
      curKind = kinds[i];
    }
    cur.append(li);
  });
  list.remove();
  if (caret) { const nr = document.createRange(); nr.setStart(...caret); nr.collapse(true); sel.removeAllRanges(); sel.addRange(nr); }
}
function applyBlock(tag) {
  const { block, list } = editorBlock();
  if (list) applyList(list.tagName === "OL" ? "ol" : list.classList.contains("checklist") ? "check" : "ul");  // out of the list first
  const same = block && block.tagName === tag.toUpperCase();
  document.execCommand("formatBlock", false, `<${same ? "div" : tag}>`);
}
/** The menus of the toolbar (text styles, lists): under their button, over the text, so nothing moves. */
let toolMenu = null;  // the button of the menu that is open
function closeToolMenu() {
  if (!toolMenu) return;
  $(toolMenu.dataset.menu).classList.add("hidden");
  toolMenu.setAttribute("aria-expanded", "false");
  toolMenu = null;
}
function toggleToolMenu(b) {
  const again = toolMenu === b;
  closeToolMenu();
  if (again) return;
  const menu = $(b.dataset.menu), bar = $("note-tools").getBoundingClientRect(), r = b.getBoundingClientRect();
  menu.classList.remove("hidden");
  menu.style.left = Math.max(0, Math.min(r.left - bar.left, bar.width - menu.offsetWidth)) + "px";
  menu.style.top = r.bottom - bar.top + 4 + "px";
  menu.style.maxHeight = Math.max(120, $("note-pane").getBoundingClientRect().bottom - r.bottom - 12) + "px";
  b.setAttribute("aria-expanded", "true");
  toolMenu = b;
}
/** Ctrl+Alt+1, 2, 3 and 0 (Mac, iPad: Cmd+Option): the text style. The Alt Gr key (right Alt) keeps typing its own signs, such as @ and #. */
let rightAlt = false;
function styleKey(e) {
  const tag = { Digit1: "h1", Digit2: "h2", Digit3: "h3", Digit0: "div" }[e.code];
  const ctrlAlt = (e.ctrlKey && e.altKey) || (e.getModifierState && e.getModifierState("AltGraph"));
  return tag && !e.shiftKey && ((e.metaKey && e.altKey) || (ctrlAlt && !rightAlt)) ? tag : null;
}
function initToolMenus() {
  if (/Mac|iPad|iPhone/.test(navigator.platform)) {
    for (const k of $("style-menu").querySelectorAll("kbd")) k.textContent = k.textContent.replace("Ctrl+Alt+", "\u2325\u2318");
    for (const b of document.querySelectorAll("#note-tools [title*='Ctrl+'], .find-btn")) b.title = b.title.replace("Ctrl+Y", "Shift+Cmd+Z").replace("Ctrl+", "Cmd+");
  }
  for (const m of document.querySelectorAll(".tool-menu")) m.addEventListener("pointerdown", (e) => e.preventDefault());
  document.addEventListener("pointerdown", (e) => {  // a tap anywhere else shuts it
    if (toolMenu && !toolMenu.contains(e.target) && !$(toolMenu.dataset.menu).contains(e.target)) closeToolMenu();
  }, true);
  addEventListener("keydown", (e) => { if (e.code === "AltRight") rightAlt = true; else if (!/^(Alt|Control|Shift|Meta)/.test(e.key)) closeToolMenu(); }, true);
  addEventListener("keyup", (e) => { if (e.code === "AltRight") rightAlt = false; }, true);
  addEventListener("blur", () => { rightAlt = false; });
  addEventListener("resize", closeToolMenu);
}
function updateToolbar() {
  if (!noteSession) return;
  const { block, list } = editorBlock();
  const tag = block ? block.tagName : "";
  const marker = currentMarker(), color = currentColor(), font = currentFont();
  for (const b of $("note-tools").querySelectorAll("button")) {
    let on = false;
    if (b.id === "note-num") on = numberedHeadings();
    else if (b.dataset.cmd === "hilite") on = !!marker;
    else if (b.dataset.cmd === "textstyle") on = !!(color || font || document.queryCommandState("strikeThrough"));
    else if (b.dataset.marker) on = b.dataset.marker === (marker || "none");
    else if (b.dataset.color !== undefined) on = b.dataset.color === (color || "");
    else if (b.dataset.font !== undefined) on = b.dataset.font === (font || "");
    else if (b.dataset.cmd) { try { on = document.queryCommandState(b.dataset.cmd); } catch { } }
    else if (b.dataset.block === "div") on = !list && /^(DIV|P|)$/.test(tag);
    else if (b.dataset.block) on = tag === b.dataset.block.toUpperCase();
    else if (b.dataset.list) {
      on = !!list && b.dataset.list === listKind(list);
    }
    b.classList.toggle("active", on);
  }
  $("style-now").textContent = { H1: "Title", H2: "Heading", H3: "Subheading" }[tag] || "Body";
  $("list-btn").classList.toggle("active", !!list);  // and the kind of list the cursor is in
  $("list-btn").querySelector("use").setAttribute("href", "#i-" + (list ? listKind(list) : "ul"));
  $("list-none").classList.toggle("hidden", !list);
}
/** "- " or "* " starts a bullet list, "1. " a numbered list and "[] " a checklist, as in Notes. */
function autoList(e) {
  if (e.inputType !== "insertText" || e.data !== " ") return;
  const sel = getSelection(), node = sel.anchorNode, { ed } = editorBlock();
  if (!ed || !node || node.nodeType !== 3 || node.previousSibling) return;
  const m = node.data.replace(/ /g, " ").match(/^(?:([-*•])|(1[.)])|(\[\]))\s$/);
  const parent = node.parentNode;
  if (!m || parent === ed || !ed.contains(parent) || !/^(DIV|P)$/.test(parent.tagName) || parent.closest("ul, ol")) return;
  if (node.nextSibling && !(node.nextSibling.tagName === "BR" && !node.nextSibling.nextSibling)) return;
  // through the editing commands, so that Undo takes it back step by step
  const r = document.createRange();
  r.selectNodeContents(node);
  sel.removeAllRanges();
  sel.addRange(r);
  document.execCommand("delete");
  applyList(m[1] ? "ul" : m[2] ? "ol" : "check");
}
/** The marker colour under the cursor (or null): from the words themselves (the first selected ones), else
    what the browser will type next. */
function currentMarker() {
  const sel = getSelection(), { ed } = editorBlock();
  if (ed && sel.rangeCount) {
    const r = sel.getRangeAt(0), first = r.collapsed ? (r.startContainer.nodeType === 3 ? r.startContainer : null) : textsIn(ed, r)[0];
    if (first) return markersOf(first, ed)[0] || null;
  }
  try { return markerName(document.queryCommandValue("hiliteColor")) || markerName(document.queryCommandValue("backColor")); }
  catch { return null; }
}
function applyMarker(name) {
  const css = name === "none" ? "transparent" : markerCss(name), want = name === "none" ? null : name;
  document.execCommand("styleWithCSS", false, true);
  document.execCommand("hiliteColor", false, css);
  document.execCommand("styleWithCSS", false, false);
  // The browser's own command (Undo can take it back) does not do it everywhere the same: Safari may leave
  // words out or colour the paragraph. Then the words get the marker here.
  const { ed } = editorBlock(), sel = getSelection();
  if (ed && sel.rangeCount && !sel.isCollapsed && !markedAs(ed, sel.getRangeAt(0), want)) markRange(ed, sel, want);
  if (name !== "none") { store.set("marker", name); paintMarkerButton(); }
}
/** The markers around a text node in the editor, the nearest first (more than one: one over another). */
function markersOf(t, ed) {
  const out = [];
  for (let n = t.parentElement; n && n !== ed; n = n.parentElement) {
    if (/^(SPAN|MARK|FONT)$/.test(n.tagName)) { const m = inlineStyle(n).marker; if (m) out.push(m); }
  }
  return out;
}
/** The text nodes of the editor in a range (whitespace between list items and the like left out). */
function textsIn(ed, r) {
  const out = [], w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
  for (let t; (t = w.nextNode());) {
    if (!t.data.length || !r.intersectsNode(t)) continue;
    if (t === r.endContainer && r.endOffset === 0) continue;
    if (t === r.startContainer && r.startOffset >= t.data.length) continue;
    if (/^\s*$/.test(t.data) && /^(UL|OL)$/.test(t.parentElement.tagName)) continue;
    out.push(t);
  }
  return out;
}
/** Every selected word has exactly this marker (none: no marker), not one colour over another (Safari does that). */
const markedAs = (ed, r, want) => textsIn(ed, r).every((t) => { const m = markersOf(t, ed); return want ? m.length === 1 && m[0] === want : !m.length; });
/** The marker `want` (null: none) on the selected words, without the editing commands. */
function markRange(ed, sel, want) {
  const r = sel.getRangeAt(0);
  let { startContainer: sc, startOffset: so, endContainer: ec, endOffset: eo } = r;
  // whole text nodes: the selected part of the first and last one split off
  if (ec.nodeType === 3 && eo > 0 && eo < ec.data.length) ec.splitText(eo);
  if (sc.nodeType === 3 && so > 0 && so < sc.data.length) { const rest = sc.splitText(so); if (ec === sc) { ec = rest; eo -= so; } sc = rest; so = 0; }
  const nr = document.createRange();
  nr.setStart(sc, so);
  nr.setEnd(ec, ec.nodeType === 3 ? Math.min(eo, ec.data.length) : eo);
  const texts = textsIn(ed, nr);
  for (const t of texts) {
    // out of any marker around it: that span is split, the parts before and after keep their marker
    for (let n = t.parentElement; n && n !== ed && !/^(DIV|P|LI|H1|H2|H3|UL|OL)$/.test(n.tagName); n = n.parentElement) {
      if (!/^(SPAN|MARK|FONT)$/.test(n.tagName) || !inlineStyle(n).marker) continue;
      isolate(n, t);
      n.style.backgroundColor = "";
      if (n.tagName === "MARK") {
        const s = document.createElement("span");
        s.style.cssText = n.style.cssText;
        for (const c of n.classList) if (!c.startsWith("m-")) s.classList.add(c);
        s.append(...n.childNodes);
        n.replaceWith(s);
        n = s;
      } else n.classList.remove(...[...n.classList].filter((c) => c.startsWith("m-")));
    }
    if (want) {
      const s = document.createElement("span");
      s.style.backgroundColor = markerCss(want);
      t.replaceWith(s);
      s.append(t);
    }
  }
  for (const b of ed.querySelectorAll("div, p, li, h1, h2, h3")) b.style.backgroundColor = "";  // never a whole paragraph
  for (const x of ed.querySelectorAll("span, mark, font")) {  // what is left empty or without a style
    if (!x.textContent) x.remove();
    else if (x.tagName === "SPAN" && !x.getAttribute("style") && !x.className) x.replaceWith(...x.childNodes);
  }
  if (texts.length) {  // the same words selected again
    const last = texts[texts.length - 1], back = document.createRange();
    back.setStart(texts[0], 0); back.setEnd(last, last.data.length);
    sel.removeAllRanges(); sel.addRange(back);
  }
}
/** Splits element `outer` so that it holds only (the inline elements around) node `t`: what comes before
    and after goes into copies of the elements, put before and after them. */
function isolate(outer, t) {
  let x = t;
  while (x !== outer) {
    const p = x.parentNode;
    if (x.previousSibling) { const c = p.cloneNode(false); while (p.firstChild !== x) c.append(p.firstChild); p.before(c); }
    if (x.nextSibling) { const c = p.cloneNode(false); while (x.nextSibling) c.append(x.nextSibling); p.after(c); }
    x = p;
  }
}
function currentColor() {
  try { return colorName(document.queryCommandValue("foreColor")); } catch { return null; }
}
function currentFont() {
  try { return fontKey(document.queryCommandValue("fontName")); } catch { return null; }
}
/** Text colour or font of the selection; "" goes back to the normal one (the editor's own). */
function applyTextStyle(kind, name, ed) {
  const own = getComputedStyle(ed);
  document.execCommand("styleWithCSS", false, true);
  if (kind === "color") document.execCommand("foreColor", false, name ? colorCss(name) : own.color);
  else document.execCommand("fontName", false, name ? FONTS[name] : own.fontFamily);
  document.execCommand("styleWithCSS", false, false);
}
function paintMarkerButton() {
  document.querySelector(".marker-icon").style.background = markerCss(store.get("marker", "yellow"), 0.8);
}
function initNoteEditor() {
  const body = $("note-body");
  try { document.execCommand("defaultParagraphSeparator", false, "div"); document.execCommand("styleWithCSS", false, false); } catch { }
  body.addEventListener("input", (e) => { autoList(e); noteChanged(e.target.closest(".note-editor")); updateToolbar(); });
  body.addEventListener("focusin", (e) => {
    if (!e.target.classList.contains("note-editor")) return;
    lastEditor = e.target;
    if (e.target._note && e.target._note.target) pick(e.target._note.target);  // ＋ Note: after the one you write in
  });
  body.addEventListener("beforeinput", beforeFoldEdit);
  body.addEventListener("keydown", (e) => {
    const tag = e.target.isContentEditable && editorBlock().ed && styleKey(e);
    if (!tag) return;
    e.preventDefault();
    applyBlock(tag);
    noteChanged(editorBlock().ed);
    updateToolbar();
  });
  body.addEventListener("keydown", (e) => {  // a keyboard: Tab and Shift+Tab in a list
    if (e.key !== "Tab" || e.ctrlKey || e.altKey || e.metaKey || !editorBlock().list) return;
    e.preventDefault();
    moveLevel(e.shiftKey ? -1 : 1);
    noteChanged(editorBlock().ed);
    updateToolbar();
  });
  body.addEventListener("paste", (e) => {  // pasted text comes in as text (no fonts or colours from elsewhere)
    e.preventDefault();
    document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text/plain"));
  });
  body.addEventListener("click", (e) => {  // tap the circle of a checklist item: done / not done
    const li = e.target.closest && e.target.closest("ul.checklist > li");
    if (li && e.clientX - li.getBoundingClientRect().left < 30) { li.classList.toggle("checked"); noteChanged(li.closest(".note-editor")); }
  });
  document.addEventListener("selectionchange", updateToolbar);
  paintMarkerButton();
  initToolMenus();
  for (const b of $("note-tools").querySelectorAll("button")) {
    b.addEventListener("pointerdown", (e) => e.preventDefault());  // keep the cursor (and keyboard) in the note
    b.onclick = () => {
      if (b.dataset.menu) return toggleToolMenu(b);
      closeToolMenu();
      if (b.id === "note-num") {  // numbered headings on / off: saved with the list (synced)
        const l = noteSession && noteSession.numList;
        if (l && l.id) { l.numbered = !l.numbered; if (!l.numbered) delete l.numbered; saveLists(); }
        else store.set("numberedHeadings", !numberedHeadings());
        renumberHeadings(); updateToolbar();
        toast(numberedHeadings() ? "Numbered headings: 1., 1.1 … through all notes of the list" : "Headings without numbers");
        return;
      }
      const panel = { hilite: "marker-colors", textstyle: "text-styles" }[b.dataset.cmd];
      if (panel) {  // the colours (and fonts) to choose from
        for (const id of ["marker-colors", "text-styles"]) $(id).classList.toggle("hidden", id !== panel || !$(id).classList.contains("hidden"));
        return;
      }
      let { ed } = editorBlock();
      if (!ed && (b.dataset.marker || b.dataset.color !== undefined) && noteWords && body.contains(noteWords.ed)
          && noteWords.ed.contains(noteWords.range.startContainer)) {  // the tap took the selection away: the same words again
        ed = noteWords.ed;
        ed.focus();
        getSelection().removeAllRanges();
        getSelection().addRange(noteWords.range);
      }
      if (!ed) { ed = (lastEditor && body.contains(lastEditor)) ? lastEditor : body.querySelector(".note-editor"); placeCaretAtEnd(ed); }
      if (b.dataset.marker) applyMarker(b.dataset.marker);  // the colours stay open (A closes them)
      else if (b.dataset.color !== undefined) applyTextStyle("color", b.dataset.color, ed);
      else if (b.dataset.font !== undefined) applyTextStyle("font", b.dataset.font, ed);
      else if (b.dataset.cmd) document.execCommand(b.dataset.cmd);
      else if (b.dataset.block) applyBlock(b.dataset.block);
      else if (b.dataset.level) moveLevel(+b.dataset.level);
      else if (b.dataset.list !== "none") applyList(b.dataset.list);
      else for (let i = 0, l; i < 6 && (l = editorBlock().list); i++) applyList(listKind(l));  // out of every level
      noteChanged(editorBlock().ed || ed);
      updateToolbar();
    };
  }
  $("note-done").onclick = () => closeNoteEditor();
  $("note-delete").onclick = deleteOpenNote;
}

/** The note of an item of the list being prepared: a free note (kind "note") or the note on a passage. */
function listNote(it, list) {
  if (it.pic) return picNote(it, list);
  const free = isNote(it);
  return {
    target: it, title: it.title ? "Title slide: extra lines" : free ? "Note" : itemLabel(it), html: free ? it.text : it.note, passage: free ? null : it,
    heading: it.title ? titleHead(it).name.trim() || "Title slide" : free ? null : itemLabel(it), sub: it.title ? titleHead(it).when : free ? "" : itemSnippet(it),
    save: (h) => { if (free) it.text = h; else it.note = h; saveLists(); },
    trash: (h) => trashPut(free ? { type: "item", listId: list.id, listName: list.name, item: { kind: "note", text: h } }
                                : { type: "note", listId: list.id, listName: list.name, label: itemLabel(it), html: h }),
    /** Removes the note; returns how to put it back (Undo). */
    remove: (h) => {
      const at = list.items.indexOf(it);
      if (it.title) it.text = "";  // (the slide itself stays)
      else if (!free) delete it.note;
      else if (at >= 0) list.items.splice(at, 1);
      saveLists();
      return () => {
        if (it.title) it.text = h;
        else if (!free) it.note = h;
        else if (!list.items.includes(it)) { it.text = h; list.items.splice(Math.min(at, list.items.length), 0, it); }
        state.current = list.id;
        saveLists(); renderList();
      };
    },
  };
}
/** A picture of the list: shown above what is written with it. */
function picNote(it, list) {
  return {
    target: it, pic: it, title: "Picture", html: it.note || "", passage: null, heading: picName(it), sub: onScreen(it) ? "Picture" : "Picture, not on the screen",
    save: (h) => { if (noteText(h)) it.note = h; else delete it.note; saveLists(); },
    rename: (name) => { it.name = name; saveLists(); },
    trash: () => trashPut({ type: "item", listId: list.id, listName: list.name, item: it, index: list.items.indexOf(it) }),
    remove: () => {
      const at = list.items.indexOf(it);
      if (at >= 0) list.items.splice(at, 1);
      saveLists();
      return () => {
        if (!list.items.includes(it)) list.items.splice(Math.min(at, list.items.length), 0, it);
        state.current = list.id;
        saveLists(); renderList();
      };
    },
  };
}
function editListNote(it) {
  const list = currentList(), n = listNote(it, list);
  n.focus = !n.html && !n.pic;
  n.numList = list;
  n.before = () => list.items.slice(0, Math.max(0, list.items.indexOf(it))).map(noteOf);
  openNoteEditor(n);
}

/* Numbered headings: Heading 1., 2., …; Subheading 1.1, 1.2, …; the Title is not numbered. The numbers run on
   through all notes of the list, in the order of the list, so a single note shows the same numbers as All
   notes and the outline. On or off is saved with the list (and so synced to the other devices); the numbers
   themselves are worked out when shown, so they stay right when items move. Notes of the laptop's service
   list (console) use a choice of this device. */
function numberedHeadings(list = noteSession && noteSession.numList) {
  return list && list.id ? Boolean(list.numbered) : store.get("numberedHeadings", false);
}
function headingNumber(tag, c) {
  if (tag === "H2") { c.h2++; c.h3 = 0; return `${c.h2}.`; }
  if (tag === "H3") { c.h3++; return c.h2 ? `${c.h2}.${c.h3}` : `${c.h3}.`; }
  return "";
}
/** The counts after these notes (html), to go on from. */
function headingCounts(htmls) {
  const c = { h2: 0, h3: 0 }, t = document.createElement("template");
  for (const h of htmls) {
    if (!h) continue;
    t.innerHTML = noteHtml(h);
    for (const x of t.content.querySelectorAll("h2, h3")) headingNumber(x.tagName, c);
  }
  return c;
}
/** The numbers in front of the headings of the open note(s). */
function renumberHeadings() {
  const heads = $("note-body").querySelectorAll(".note-editor h2, .note-editor h3");
  if (!noteSession || !numberedHeadings()) { for (const h of heads) delete h.dataset.num; return; }
  const c = { ...(noteSession.numStart || { h2: 0, h3: 0 }) };
  for (const h of heads) h.dataset.num = headingNumber(h.tagName, c);
}
/** All notes of the list as one document, in the order of the list; the passages are headings in it. */
function openAllNotes(go = true) {
  const list = currentList();
  if (!list.items.length) return toast("The list is empty.");
  const scrollTo = go ? notesReturn : null;
  notesReturn = null;
  openNoteEditor({ all: true, title: `Notes · ${list.name || "this list"}`, sessions: list.items.map((it) => listNote(it, list)),
                   exportList: () => list, numList: list, scrollTo });
}
/** All notes as a Word document or a PDF: the references and the notes, without the texts. */
function exportAllNotes(kind) {
  if (!noteSession || !noteSession.exportList) return;
  const list = noteSession.exportList();
  exportFile(null, list, "Outline", kind === "pdf" ? ".pdf" : ".docx", () => {
    textsOverride = false;
    exportLangOverride = notesLang();  // the references as All notes shows them
    try { return kind === "pdf" ? outlinePdf(list) : outlineDocx(list); }
    finally { textsOverride = null; exportLangOverride = null; }
  });
}
function addFreeNote() {
  const it = { kind: "note", text: "" };
  putInList(it);
  editListNote(it);
}

// ---------------------------------------------------------------- keeping lists and notes safe
/* Everything is saved on this device straight away (a note after every letter). What can still go
   wrong: deleting something by mistake (Recently deleted, 30 days), and Safari clearing the data of
   a website that is not on the Home Screen (a backup file, and the advice to add it there). */
const TRASH_DAYS = 30;
const trashGet = () => store.get("trash", []).filter((x) => Date.now() - x.t < TRASH_DAYS * 864e5);
function trashPut(entry) {
  const x = { t: Date.now() + Math.random(), ...JSON.parse(JSON.stringify(entry)) };
  store.set("trash", [x, ...trashGet()].slice(0, 300));
  return x;
}
/** Undone: out of Recently deleted again. */
function trashDrop(x) {
  if (x) store.set("trash", trashGet().filter((y) => y.t !== x.t));
}
/** A message with an Undo button, for a few seconds. */
function toastUndo(text, undo) {
  const t = $("toast");
  t.textContent = text + " ";
  const b = el("button", "toast-undo", "Undo");
  b.onclick = () => { t.classList.remove("show"); undo(); };
  t.append(b);
  t.classList.add("show", "undo");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 6000);
}
function trashLabel(x) {
  if (x.type === "list") return [`List “${x.list.name || "unnamed"}”`, countText(x.list.items) + (x.why ? ` · ${x.why}` : "")];
  if (x.type === "note") return [`Note on ${x.label}`, noteText(x.html)];
  const it = x.item;
  return [it.title ? "Title slide" : it.pic ? `Picture: ${picName(it)}` : isNote(it) ? "Note" : itemLabel(it), noteText(noteOf(it)) + (x.why ? ` · ${x.why}` : "")];
}
function restoreTrash(x) {
  if (x.type === "list") {
    const taken = state.lists.some((l) => l.id === x.list.id);
    const list = { ...x.list, id: taken ? newList().id : x.list.id, name: taken ? `${x.list.name || "List"} (restored)` : x.list.name };
    state.lists.push(list);
    state.current = list.id;
  } else {
    const list = state.lists.find((l) => l.id === x.listId) || currentList();
    state.current = list.id;
    if (x.type === "note") {  // back on its passage, or as a note of its own if the passage has another note now
      const p = list.items.find((it) => !isNote(it) && itemLabel(it) === x.label && !it.note);
      if (p) p.note = x.html;
      else list.items.push({ kind: "note", text: `<h3>${esc(x.label)}</h3>${noteHtml(x.html)}` });
    } else list.items.splice(x.index ?? list.items.length, 0, x.item);  // where it was, if it can
  }
  store.set("trash", trashGet().filter((y) => y.t !== x.t));
  saveLists(); renderList();
}
function ago(t) {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago`
    : `${Math.round(m / 1440)} day${Math.round(m / 1440) === 1 ? "" : "s"} ago`;
}
function showTrash() {
  const items = trashGet();
  showDialog(`<h2>Recently deleted</h2>
    <p>Deleted notes, passages with a note, and lists stay here for ${TRASH_DAYS} days.</p>
    <ul class="trash" id="trash"></ul>
    <div class="buttons"><button id="t-close" class="primary">Close</button></div>`, (d) => {
    d.classList.add("wide");
    const ul = d.querySelector("#trash");
    if (!items.length) ul.append(el("li", "info", "Nothing was deleted recently."));
    for (const x of items) {
      const [title, sub] = trashLabel(x);
      const li = el("li"), body = el("div", "body");
      body.append(el("div", "label", title), el("div", "snip", sub), el("div", "when", `Deleted ${ago(x.t)}`));
      const b = el("button", "ghost small", "Restore");
      b.onclick = () => { restoreTrash(x); li.remove(); toast(`Restored: ${title}`); };
      li.append(body, b);
      ul.append(li);
    }
    d.querySelector("#t-close").onclick = closeDialog;
  });
}

/** All lists with their notes in one file, to keep in Files, iCloud Drive, mail… */
async function backupLists() {
  const date = new Date().toISOString().slice(0, 10);
  const pictures = await picsOf(state.lists.flatMap((l) => l.items));
  const data = { app: "bible-present-mobile", saved: new Date().toISOString(), lists: state.lists, ...(Object.keys(pictures).length ? { pictures } : {}) };
  const file = new File([JSON.stringify(data, null, 1)], `Bible Present backup ${date}.json`, { type: "application/json" });
  if (await sendFile(file, "Bible Present backup")) store.set("lastBackup", Date.now());
}
/** Lists from a backup file are added; a list that is here already is never overwritten. */
function restoreBackup() {
  const input = el("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.onchange = async () => {
    const f = input.files[0];
    if (!f) return;
    let data;
    try { data = JSON.parse(await f.text()); } catch { return toast("That file is not a backup."); }
    if (!data || !Array.isArray(data.lists)) return toast("That file is not a Bible Present Notetaker backup.");
    await picsUnpack(data.pictures);
    importLists(data.lists);
  };
  input.click();
}
function importLists(lists) {
  const valid = (it) => it && (it.kind === "note" || (it.kind === "sermon" && it.code) || Number.isInteger(it.b));
  let added = 0, same = 0;
  for (const l of lists) {
    if (!l || !Array.isArray(l.items)) continue;
    const items = l.items.filter(valid);
    const mine = state.lists.find((x) => x.id === l.id);
    if (mine && mine.name === l.name && (mine.date || "") === (l.date || "") && (mine.place || "") === (l.place || "") && JSON.stringify(mine.items) === JSON.stringify(items)) { same++; continue; }
    state.lists.push({ id: mine || !l.id ? newList().id : String(l.id),
                       name: mine ? `${l.name || "List"} (from backup)` : String(l.name || ""), items });
    setListInfo(state.lists[state.lists.length - 1], l);
    added++;
  }
  saveLists(); renderList(); closeDialog();
  toast(added ? `Added ${added} list${added === 1 ? "" : "s"} from the backup` + (same ? `; ${same} already here` : "")
              : "Everything in this backup is here already.");
}

/* Automatic backups on the laptop: every time the iPad connects, all lists and notes go along and
   the laptop keeps them (its data folder, the last 30 per iPad). An iPad cannot save files by itself. */
function deviceId() {
  let id = store.get("device", null);
  if (!id) { id = Math.random().toString(36).slice(2, 10); store.set("device", id); }
  return id;
}
const hasLists = () => state.lists.some((l) => !blankList(l));
/** Data for in an address (#…=): gzipped when the browser can, marked with a leading "z". */
async function pack(obj) {
  if (!window.CompressionStream) return b64enc(obj);
  const stream = new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return "z" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function unpack(s) {
  if (s[0] !== "z") return b64dec(s);
  const bin = atob(s.slice(1).replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return JSON.parse(await new Response(stream).text());
}
/** Once a week at most: a reminder when there has been no backup for two weeks. */
function remindBackup() {
  const last = Math.max(store.get("lastBackup", 0), store.get("laptopBackup", 0));
  const asked = store.get("backupAsked", 0);
  if (!state.lists.some((l) => l.items.some((it) => isNote(it) || it.note))) return;
  if (!asked) { store.set("backupAsked", Date.now()); return; }  // the first reminder comes a week later
  if (Date.now() - last < 14 * 864e5 || Date.now() - asked < 7 * 864e5) return;
  store.set("backupAsked", Date.now());
  showDialog(`<h2>Time for a backup?</h2>
    <p>${last ? `Your last backup was ${ago(last)}.` : "Your lists and notes have not been backed up yet."}
       Save a backup in Files or iCloud Drive, or start presenter mode once: the laptop keeps a backup by itself.</p>
    <div class="buttons"><button id="r-later" class="ghost">Later</button>
      <button id="r-now" class="primary">Back up now</button></div>`, (d) => {
    d.querySelector("#r-later").onclick = closeDialog;
    d.querySelector("#r-now").onclick = () => { closeDialog(); backupLists(); };
  });
}
const installed = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;

// ---------------------------------------------------------------- syncing one's own devices
/* The lists of one person's devices (iPad, laptop, phone) are kept the same through a small server
   (sync-server/worker.js in the laptop's repository). Everything is encrypted here with the sync code,
   which never leaves the devices; the server only sees a group number (a hash of the code) and
   unreadable records, one per list. Connecting to a laptop to present has nothing to do with this.
   store "sync": {code, device, since, recs: {listId: {ver, hash} | {ver, deleted: true}}, last, error} */
const SYNC_URL = "https://bp-sync.joshua-eijbersen.workers.dev";  // sync-server/worker.js
const syncUrl = () => store.get("syncUrl", SYNC_URL);
const syncState = () => store.get("sync", null);
const CODE_CHARS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";  // no I, L, O, U: they look like other characters
const newSyncCode = () => [...crypto.getRandomValues(new Uint8Array(20))].map((x) => CODE_CHARS[x & 31]).join("");
const cleanSyncCode = (t) => (t || "").toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1")
  .split("").filter((c) => CODE_CHARS.includes(c)).join("");
const showSyncCode = (code) => code.match(/.{1,4}/g).join("-");
const sync = { running: false, again: false, timer: 0, keys: null, keysFor: "" };

function b64u(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function syncKeys(code) {
  if (sync.keysFor !== code) {
    const enc = new TextEncoder();
    const group = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode("bp-sync-group:" + code)));
    const raw = await crypto.subtle.digest("SHA-256", enc.encode("bp-sync-key:" + code));
    sync.keys = { group: [...group].map((x) => x.toString(16).padStart(2, "0")).join(""),
                  key: await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]) };
    sync.keysFor = code;
  }
  return sync.keys;
}
async function gz(bytes, how) {
  const stream = new Blob([bytes]).stream().pipeThrough(how === "in" ? new CompressionStream("gzip") : new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
/** obj -> text the server keeps: [1][gzipped?][iv 12 bytes][AES-GCM] in base64url. */
async function syncSeal(obj, key) {
  let bytes = new TextEncoder().encode(JSON.stringify(obj));
  const packed = Boolean(window.CompressionStream);
  if (packed) bytes = await gz(bytes, "in");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes));
  const out = new Uint8Array(14 + ct.length);
  out.set([1, packed ? 1 : 0]); out.set(iv, 2); out.set(ct, 14);
  return b64u(out);
}
async function syncOpen(text, key) {
  const all = unb64u(text);
  if (all[0] !== 1) throw new Error("unknown format");
  let bytes = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.subarray(2, 14) }, key, all.subarray(14)));
  if (all[1]) bytes = await gz(bytes, "out");
  return JSON.parse(new TextDecoder().decode(bytes));
}
/* What counts as a change: not the preview line of a sermon item (each device fills that in itself). */
function syncJson(v) { return JSON.stringify(v, (k, x) => (k === "snippet" ? undefined : x)); }
/** A short fingerprint of a list: tells whether it changed here since the last sync. */
function listHash(l) { return strHash(syncJson([l.name || "", l.items, ...(l.numbered ? [1] : []), ...(l.date || l.place ? [[l.date || "", l.place || ""]] : [])])); }
/** The date and the place of a list, as another copy of it has them. */
function setListInfo(l, from) {
  const place = String((from && from.place) || "").trim().slice(0, 80);
  if (from && isDate(from.date)) l.date = from.date; else delete l.date;
  if (place) l.place = place; else delete l.place;
}
/** Every item gets a lasting id (u), so two versions of a list can be merged item by item. Made from the
    item itself, so devices that have the same list give its items the same ids. */
function ensureUids(list) {
  const used = new Set(list.items.map((it) => it.u).filter(Boolean));
  for (const it of list.items) {
    if (it.u) continue;
    const base = "h" + strHash(syncJson(it));
    let n = 0;
    while (used.has(`${base}.${n}`)) n++;
    it.u = `${base}.${n}`;
    used.add(it.u);
  }
}
/** Three-way merge of a list changed on two devices since `base` (the last version both had; null: unknown).
    Changed on one side: that change. Added or deleted on either side: kept so. The same item changed on
    both: the newer list's version; the other one is returned in `lost` (for Recently deleted). */
function mergeLists(base, local, remote) {
  const same = (a, b) => syncJson(a) === syncJson(b);
  const B = new Map(((base && base.items) || []).map((it) => [it.u, it]));
  const L = new Map(local.items.map((it) => [it.u, it])), R = new Map(remote.items.map((it) => [it.u, it]));
  const localNewer = (local.changed || 0) > (remote.changed || 0);
  const out = [], lost = [];
  for (const r of remote.items) {
    const b = B.get(r.u), l = L.get(r.u);
    if (!l) { if (!(b && same(b, r))) out.push(r); continue; }  // deleted here and not changed there: stays deleted
    if (same(l, r) || (b && same(b, l))) out.push(r);         // the same, or only changed there
    else if (b && same(b, r)) out.push(l);                     // only changed here
    else { out.push(localNewer ? l : r); lost.push(localNewer ? r : l); }  // changed on both
  }
  local.items.forEach((l, i) => {  // added here (or changed here while deleted there): in its place
    if (R.has(l.u)) return;
    const b = B.get(l.u);
    if (b && same(b, l)) return;  // deleted there and not changed here
    let at = 0;
    for (let j = i - 1; j >= 0; j--) {
      const k = out.findIndex((o) => o.u === local.items[j].u);
      if (k >= 0) { at = k + 1; break; }
    }
    out.splice(at, 0, l);
  });
  const bn = base ? base.name : null;
  const name = local.name === remote.name || bn === local.name ? remote.name : bn === remote.name ? local.name
    : localNewer ? local.name : remote.name;
  const bo = base ? Boolean(base.numbered) : null, lo = Boolean(local.numbered), ro = Boolean(remote.numbered);
  const numbered = lo === ro || bo === lo ? ro : bo === ro ? lo : localNewer ? lo : ro;  // as the name
  const info = (k) => { const a = local[k] || "", b = remote[k] || "", was = base ? base[k] || "" : null; return a === b || was === a ? b : was === b ? a : localNewer ? a : b; };
  return { name, numbered, date: info("date"), place: info("place"), items: out, lost };
}
const syncCopy = (l) => JSON.parse(JSON.stringify({ name: l.name || "", items: l.items, ...(l.numbered ? { numbered: true } : {}), ...(l.date ? { date: l.date } : {}), ...(l.place ? { place: l.place } : {}) }));
/** Numbered headings on (true) or off (no field) for a list. */
function setNumbered(l, on) { if (on) l.numbered = true; else delete l.numbered; }
function strHash(s) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
}
const validItem = (it) => it && (it.kind === "note" || (it.kind === "sermon" && it.code) || Number.isInteger(it.b));
/** How this device is called on the laptop and on the other devices. */
const myName = () => (store.get("deviceName", "") || guessDevice()).slice(0, 40);
/** A name somebody gave it ("iPad Anna"), not just what kind of device it is. */
const realName = (name) => (name && !/^(iPad|iPhone|Android|Mac|Laptop)$/.test(name) ? name : "");
function guessDevice() {
  const ua = navigator.userAgent;
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iPad";
  if (/iPhone/.test(ua)) return "iPhone";
  if (/Android/.test(ua)) return "Android";
  if (/Macintosh/.test(ua)) return "Mac";
  return "Laptop";
}

function scheduleSync(ms = 3000) {
  if (!syncState() || conn.info || !syncUrl()) return;
  clearTimeout(sync.timer);
  sync.timer = setTimeout(runSync, ms);
}
/** Fetch what the other devices changed, then send what changed here. */
async function runSync() {
  let st = syncState();
  if (!st || conn.info || !syncUrl() || !navigator.onLine) return;
  if (sync.running) { sync.again = true; return; }
  sync.running = true;
  let changed = false;
  try {
    const { key, group } = await syncKeys(st.code);
    const editing = Boolean(noteSession || fmtSession);  // an open note or format pane: only send, take in later
    const joining = !st.since;
    if (!editing) changed = await syncPull(st, key, group);
    if (joining && changed) {  // just joined: the empty starter list of this device is not needed
      const keep = state.lists.filter((l) => !blankList(l) || st.recs[l.id]);
      if (keep.length) state.lists = keep;
    }
    changed = (await syncPush(st, key, group, editing)) || changed;
    await syncPics(st, key, group, editing).catch((e) => blog(`pictures not synced: ${(e && e.message) || e}`));  // the lists are
    st.last = Date.now();
    st.error = "";
  } catch (e) {
    st.error = e.message || String(e);
  } finally {
    sync.running = false;
    const now = syncState();
    if (now && now.code === st.code) store.set("sync", st);  // not when sync was stopped meanwhile
    if (changed) {
      if (!state.lists.length) state.lists.push(startList());
      if (!state.lists.some((l) => l.id === state.current)) state.current = state.lists[0].id;
      store.set("lists", state.lists); store.set("current", state.current);
      renderList();
    }
    if (sync.again) { sync.again = false; scheduleSync(500); }
    const s = document.getElementById("sync-status");
    if (s) s.textContent = syncStatusText();
  }
}
async function syncPull(st, key, group) {
  let changed = false;
  for (;;) {
    const res = await fetch(`${syncUrl()}/v1/${group}?since=${st.since}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`the sync server answered ${res.status}`);
    const { items, more } = await res.json();
    for (const r of items) {
      changed = (await syncTakeIn(st, key, r.id, r.ver, r.data)) || changed;
      st.since = Math.max(st.since, r.ver);
    }
    if (!more || !items.length) return changed;
  }
}
/** A list from another device. Changed here too since the last sync: both are kept. */
async function syncTakeIn(st, key, id, ver, data) {
  const rec = st.recs[id];
  if (rec && rec.ver >= ver) return false;  // sent from here, or had already
  let p;
  try { p = await syncOpen(data, key); } catch { return false; }
  if (p.pic && id === `pic${p.pic}`) {  // a picture
    await picsUnpack({ [p.pic]: p.data });
    (st.pics = st.pics || {})[p.pic] = ver;
    return state.lists.some((l) => l.items.some((it) => it.pic === p.pic));
  }
  if (p.deleted && st.pics && id.startsWith("pic")) delete st.pics[id.slice(3)];  // no list has it any more
  const local = state.lists.find((l) => l.id === id);
  const dirty = local && (!rec || rec.deleted || rec.hash !== listHash(local));
  if (p.deleted) {
    if (dirty) { st.recs[id] = { ver, hash: "" }; return false; }  // changed here after all: kept (and sent again)
    if (local) {
      if (!blankList(local)) trashPut({ type: "list", list: local, why: `deleted on the ${p.device || "other device"}` });
      state.lists = state.lists.filter((l) => l !== local);
    }
    st.recs[id] = { ver, deleted: true };
    return Boolean(local);
  }
  const list = { id, name: String((p.list && p.list.name) || ""), items: ((p.list && p.list.items) || []).filter(validItem),
                 changed: (p.list && p.list.changed) || p.t || Date.now() };
  setNumbered(list, p.list && p.list.numbered);
  setListInfo(list, p.list);
  ensureUids(list);
  const hash = listHash(list);
  if (!local) state.lists.push(list);
  else if (!dirty || listHash(local) === hash) {
    keepSnippets(list.items, local.items);
    local.name = list.name; local.items = list.items; local.changed = list.changed;
    setNumbered(local, list.numbered);
    setListInfo(local, list);
  } else {  // changed on both devices: merged (see mergeLists); the merged list is sent back
    ensureUids(local);
    const m = mergeLists(rec && !rec.deleted ? rec.base : null, local, list);
    keepSnippets(m.items, local.items);
    local.name = m.name;
    setNumbered(local, m.numbered);
    setListInfo(local, m);
    local.items = m.items;
    local.changed = Math.max(local.changed || 0, list.changed || 0);
    for (const old of m.lost) {
      trashPut({ type: "item", listId: id, listName: local.name, item: old, why: "changed on two devices; the newer version was kept" });
    }
    if (m.lost.length) toast(`“${local.name || "List"}” was changed on two devices at once: merged (the older version of ` +
                             `${m.lost.length === 1 ? "one item" : `${m.lost.length} items`} is in Recently deleted)`);
    sync.again = true;
  }
  listMemo.set(id, listHash(local || list));
  st.recs[id] = { ver, hash, base: syncCopy(list) };
  return true;
}
/** The preview lines this device already filled in stay (they are not synced as changes). */
function keepSnippets(items, from) {
  const had = new Map(from.filter((it) => it.snippet).map((it) => [it.u, it.snippet]));
  for (const it of items) if (!it.snippet && had.has(it.u)) it.snippet = had.get(it.u);
}
async function syncSend(group, id, base, data) {
  const res = await fetch(`${syncUrl()}/v1/${group}`, { method: "POST", headers: { "Content-Type": "text/plain" },
    body: JSON.stringify({ id, base, data }) });
  if (res.status === 409) return { conflict: await res.json() };
  if (res.status === 413) { toast("A list is too big to sync."); return {}; }
  if (!res.ok) throw new Error(`the sync server answered ${res.status}`);
  return res.json();
}
async function syncPush(st, key, group, editing) {
  let changed = false;
  const handle = async (r, id) => {
    if (r.conflict && !editing && r.conflict.data) changed = (await syncTakeIn(st, key, id, r.conflict.ver, r.conflict.data)) || changed;
  };
  for (const l of [...state.lists]) {
    const rec = st.recs[l.id];
    if (!rec && blankList(l)) continue;  // a new, empty list: once it has something
    ensureUids(l);
    const hash = listHash(l);
    if (rec && !rec.deleted && rec.hash === hash) continue;
    const sent = syncCopy(l);  // as it is now (it may change while this is on its way)
    const data = await syncSeal({ list: { ...sent, changed: l.changed }, device: st.device, t: Date.now() }, key);
    const r = await syncSend(group, l.id, rec ? rec.ver : 0, data);
    if (r.ver) st.recs[l.id] = { ver: r.ver, hash: listHash(sent), base: sent };
    else await handle(r, l.id);
  }
  for (const [id, rec] of Object.entries(st.recs)) {  // deleted here
    if (rec.deleted || state.lists.some((l) => l.id === id)) continue;
    const r = await syncSend(group, id, rec.ver, await syncSeal({ deleted: true, device: st.device, t: Date.now() }, key));
    if (r.ver) st.recs[id] = { ver: r.ver, deleted: true };
    else await handle(r, id);
  }
  return changed;
}
function syncStatusText() {
  const st = syncState();
  if (!st) return "";
  if (st.error) return `Not synced: ${st.error}. It tries again by itself.`;
  return st.last ? `Last synced ${ago(st.last)}.` : "Not synced yet.";
}
function startSync(code, device) {
  store.set("sync", { code, device: device || guessDevice(), since: 0, recs: {}, last: 0, error: "" });
  runSync();
}
/** ⋯ → Sync with my other devices: start, join, or see the code. */
function syncDialog(joinCode) {
  const st = syncState();
  if (st && !joinCode) {
    const link = `${location.origin}${location.pathname}#sync=${st.code}`;
    showDialog(`<h2>Sync with my other devices</h2>
      <p>This ${esc(st.device)} keeps the same lists and notes as your other devices with this sync code.
         <span id="sync-status">${esc(syncStatusText())}</span></p>
      <div class="sync-code">${showSyncCode(st.code)}</div>
      <p class="hint">On another device: ⋯ → <b>Sync with my other devices…</b> → <b>Join</b>, and type this code.
         Or open the link from <b>Copy link</b> there. Keep the code to yourself: it opens your lists.</p>
      <div class="buttons"><button id="s-stop" class="ghost">Stop syncing on this device</button>
        <button id="s-link" class="ghost">Copy link</button>
        <button id="s-now" class="ghost">Sync now</button>
        <button id="s-close" class="primary">Close</button></div>`, (d) => {
      d.querySelector("#s-close").onclick = closeDialog;
      d.querySelector("#s-now").onclick = () => { d.querySelector("#sync-status").textContent = "Syncing…"; runSync(); };
      d.querySelector("#s-link").onclick = async () => {
        try { await navigator.clipboard.writeText(link); toast("Link copied"); } catch { prompt("The link:", link); }
      };
      d.querySelector("#s-stop").onclick = () => {
        if (!confirm("Stop syncing on this device? Its lists stay here, but no longer change along with your other devices.")) return;
        store.set("sync", null);
        closeDialog();
        toast("Syncing stopped on this device");
      };
    });
    return;
  }
  showDialog(`<h2>Sync with my other devices</h2>
    <p>Keep the same lists and notes on your iPad, laptop and phone: write at home, present from the iPad.
       Everything is encrypted with a sync code that only your devices know.
       Connecting to a laptop to present has nothing to do with this.</p>
    <label class="field-label" for="s-device">Name of this device</label>
    <input id="s-device" type="text" value="${esc((st && st.device) || guessDevice())}">
    <label class="field-label" for="s-code">Joining? The sync code from your other device</label>
    <input id="s-code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false"
           placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" value="${joinCode ? showSyncCode(joinCode) : ""}">
    <p class="hint"><b>With the camera:</b> on an iPad or iPhone, tap the box above, then <b>Scan Text</b> (the icon with the
       square brackets above the keyboard, or touch and hold the box) and point the camera at the code on your other device.</p>
    <p class="hint">The lists on this device are added to the synced ones; nothing is overwritten.</p>
    <div class="buttons"><button id="s-cancel" class="ghost">Cancel</button>
      <button id="s-new" class="ghost">Start syncing (new code)</button>
      <button id="s-join" class="primary">Join</button></div>`, (d) => {
    const device = () => d.querySelector("#s-device").value.trim().slice(0, 30) || guessDevice();
    d.querySelector("#s-cancel").onclick = closeDialog;
    d.querySelector("#s-new").onclick = () => {
      if (st && !confirm("This device already syncs. Start a new group with a new code?")) return;
      startSync(newSyncCode(), device());
      syncDialog();
    };
    d.querySelector("#s-join").onclick = () => {
      const code = cleanSyncCode(d.querySelector("#s-code").value);
      if (code.length !== 20) return toast("A sync code has 20 letters and digits.");
      if (st && st.code !== code && !confirm("This device already syncs with another code. Switch to this one?")) return;
      startSync(code, device());
      syncDialog();
      toast("Joined: your lists are coming in");
    };
  });
}

function showMenu() {
  const last = store.get("lastBackup", 0), onLaptop = store.get("laptopBackup", 0), n = trashGet().length;
  showDialog(`<h2>Lists and notes</h2>
    <p>Everything is saved on this device straight away, a note after every letter you type.
       <span id="m-persist"></span></p>
    ${installed() ? "" : `<p class="warn">Add Bible Present to the Home Screen (Share <b>⎙</b> → <b>Add to Home Screen</b>).
      Safari may clear the data of a website you have not opened for a while; an app on the Home Screen is kept.</p>`}
    <div class="menu">
      ${syncUrl() ? `<button id="m-sync">Sync with my other devices…${syncState() ? " (on)" : ""}</button>` : ""}
      <button id="m-trash">Recently deleted${n ? ` (${n})` : ""}</button>
      <button id="m-backup">Back up all lists and notes</button>
      <button id="m-restore">Restore from a backup file…</button>
      <button id="m-laptop">Restore from the laptop…</button>
      <button id="m-look">Presentation layout…${lkAny(lkOpts()) ? lkOpts().on ? " (on)" : " (off)" : ""}</button>
      <button id="m-langs">Sermon languages… (${SERMON_LANGS.map(langTag).join(", ")})</button>
      <button id="m-bible">Add a Bible from a file…</button>
      ${ownBibles().map((b) => `<button class="m-own" data-id="${esc(b.id)}">Remove ${esc(b.id)} (${esc(b.name)}) from this iPad</button>`).join("")}
      <button id="m-help">Help</button>
    </div>
    <p class="hint">Last backup file: ${last ? ago(last) : "never"} (save it in Files or iCloud Drive).<br>
      Last automatic backup on the laptop: ${onLaptop ? ago(onLaptop) : "never"} (made every time you connect).</p>
    <div class="buttons"><button id="m-close" class="primary">Close</button></div>`, (d) => {
    if (navigator.storage && navigator.storage.persisted) {
      navigator.storage.persisted().then((kept) => {
        const p = d.querySelector("#m-persist");
        if (p && kept) p.textContent = "This device keeps the data permanently: it is not cleared to make room.";
      }).catch(() => {});
    }
    if (d.querySelector("#m-sync")) d.querySelector("#m-sync").onclick = () => syncDialog();
    d.querySelector("#m-trash").onclick = showTrash;
    d.querySelector("#m-backup").onclick = () => { closeDialog(); backupLists(); };
    d.querySelector("#m-restore").onclick = restoreBackup;
    d.querySelector("#m-laptop").onclick = () => connectDialog(true);
    d.querySelector("#m-bible").onclick = addBibleFromFile;
    d.querySelector("#m-langs").onclick = sermonLangsDialog;
    d.querySelector("#m-look").onclick = () => showScreenLook();
    for (const b of d.querySelectorAll(".m-own")) b.onclick = () => removeOwnBible(b.dataset.id);
    d.querySelector("#m-help").onclick = showHelp;
    d.querySelector("#m-close").onclick = closeDialog;
  });
}

/** ⋯ → Sermon languages: which of Message Hub's languages the sermon list, the language buttons and the search use. */
async function sermonLangsDialog() {
  let all = store.get("mhLanguages", null);
  showDialog(`<h2>Sermon languages</h2>
    <p>The languages of the sermon list, the language buttons above a sermon, and <b>Search the text of all sermons</b>.
       Paragraph numbers are the same in every language. Fewer languages search faster.</p>
    <input id="sl-find" type="search" placeholder="Find a language…" autocomplete="off" spellcheck="false">
    <div class="sl-list" id="sl-list"><p class="hint">Loading Message Hub's languages…</p></div>
    <p class="hint" id="sl-count"></p>
    <div class="buttons"><button id="sl-cancel" class="ghost">Cancel</button><button id="sl-ok" class="primary">Done</button></div>`, (d) => {
    d.classList.add("wide");
    const chosen = new Set(SERMON_LANGS);
    const paint = () => {
      const box = d.querySelector("#sl-list"), q = fold(d.querySelector("#sl-find").value.trim());
      if (!all) return;
      box.innerHTML = "";
      // the chosen ones first (in their order), then the others as Message Hub lists them
      const rows = [...SERMON_LANGS.map((c) => all.find((x) => x.code === c) || { code: c, name: c }),
                    ...all.filter((x) => !SERMON_LANGS.includes(x.code) && x.code !== "fr")];  // (French: both as one)
      for (const x of rows) {
        const label = x.code === "fra" ? "Français · French" : `${x.name}${x.englishName && x.englishName !== x.name ? ` · ${x.englishName}` : ""}`;
        if (q && !fold(`${label} ${x.code}`).includes(q)) continue;
        const row = el("label", "check");
        const cb = el("input");
        cb.type = "checkbox";
        cb.checked = chosen.has(x.code);
        cb.onchange = () => { if (cb.checked) chosen.add(x.code); else chosen.delete(x.code); count(); };
        const span = el("span", "", label);
        span.append(el("span", "sub", x.code === "fra" ? `nearly all sermons: ${frCodes.size} in Message Hub's “Français”, the others in “Français-A”` : langTag(x.code)));
        row.append(cb, span);
        box.append(row);
      }
    };
    const count = () => {
      d.querySelector("#sl-count").textContent = chosen.size ? `${chosen.size} chosen: ${[...chosen].map(langTag).join(", ")}` : "Choose at least one language.";
      d.querySelector("#sl-ok").disabled = !chosen.size;
    };
    d.querySelector("#sl-find").addEventListener("input", paint);
    d.querySelector("#sl-cancel").onclick = closeDialog;
    d.querySelector("#sl-ok").onclick = () => {
      const order = [...SERMON_LANGS.filter((c) => chosen.has(c)), ...[...chosen].filter((c) => !SERMON_LANGS.includes(c))];
      closeDialog();
      if (order.join() === SERMON_LANGS.join()) return;
      SERMON_LANGS = order;
      store.set("sermonLangs", order);
      if (!order.includes(state.sermonLang)) state.sermonLang = order[0];
      renderSermonList();
      toast(`Sermon languages: ${order.map(langName).join(", ")}. Loading the sermon list…`);
      refreshSermonIndex();
    };
    count();
    paint();
    fetch(MH_API.replace(/\/$/, "")).then((r) => r.json()).then((list) => {
      all = list.map((x) => ({ code: x.code, name: x.name, englishName: x.englishName }));
      store.set("mhLanguages", all);
      paint();
    }).catch(() => {
      if (!all) d.querySelector("#sl-list").innerHTML = '<p class="hint">Message Hub cannot be reached (no internet?). Try again later.</p>';
    });
  });
}

// ---------------------------------------------------------------- sermons on this device (Download all)
/* Sermons are kept in the same cache the service worker keeps opened sermons in, under Message Hub's
   own address, so they open from the device without internet (also in the console's notes). */
const SERMON_STORE = "bp-lists-sermons";
const blocksUrl = (lang, code) => `${MH_API}${mhSource(lang, code)}/sermons/${code}/blocks`;
/** A sermon kept on this device (French: also when only the African translation is here). */
const storedBlocks = async (cache, lang, code) => await cache.match(blocksUrl(lang, code)) || (mhSource(lang, code) !== lang ? cache.match(`${MH_API}${lang}/sermons/${code}/blocks`) : undefined);
/** Not on this device yet, or only the other French translation. */
const toDownload = (lang, code) => !onDevice.has(`${lang}/${code}`) || !onDevice.has(`${mhSource(lang, code)}/${code}`);
let onDevice = null;  // Set of "lang/CODE" on this device (null until known)
async function loadOnDevice() {
  if (!("caches" in window) || conn.info) return;
  try {
    const keys = await (await caches.open(SERMON_STORE)).keys();
    const set = new Set();
    for (const r of keys) {
      const m = r.url.match(/\/languages\/([a-z]+)\/sermons\/([^/?]+)\/blocks/);
      if (!m) continue;
      const code = decodeURIComponent(m[2]).toUpperCase();
      set.add(`${m[1]}/${code}`);
      if (m[1] === "fr" && frCodes.has(code)) set.add(`fra/${code}`);
    }
    onDevice = set;
  } catch { onDevice = new Set(); }
}
/** The Church Age Book chapter's sermon with the same title (CAB-03 → 60-1205), or "". */
const cabMemo = {};
function cabSermon(code) {
  if (code in cabMemo) return cabMemo[code];
  const norm = (t) => fold(t || "").replace(/[^a-z0-9]/g, "");
  const titles = new Set(Object.values(state.sermonIndex[code] || {}).map((v) => norm(v[0])).filter(Boolean));
  const hit = Object.keys(state.sermonIndex).filter((c) => /^\d\d-/.test(c) &&
    Object.values(state.sermonIndex[c]).some((v) => titles.has(norm(v[0])))).sort()[0] || "";
  if (Object.keys(state.sermonIndex).length) cabMemo[code] = hit;
  return hit;
}

const dl = { running: false, stop: false, done: 0, total: 0, failed: 0, msg: "" };
const dlLangs = () => store.get("dlLangs", ["nl", "en"]).map(mhLang);
const sermonsIn = (lang) => Object.keys(state.sermonIndex).filter((c) => state.sermonIndex[c][lang]);
const KB_PER_SERMON = 65;  // measured: about 60 KB of text per sermon

async function downloadDialog() {
  await loadOnDevice();
  const langs = SERMON_LANGS.filter((l) => sermonsIn(l).length);
  const row = (l) => {
    const all = sermonsIn(l), have = all.filter((c) => onDevice.has(`${l}/${c}`)).length;
    return `<label class="check"><input type="checkbox" class="dl-lang" value="${l}" ${dlLangs().includes(l) ? "checked" : ""}>
      <span>${esc(langName(l))}<span class="sub">${have} of ${all.length} on this device</span></span></label>`;
  };
  showDialog(`<h2>Sermons on this device</h2>
    <p>Download the sermons, so they open without internet: for reading, notes and Export anywhere.
       Sermons you opened are already kept (their language is shown in blue in the list).</p>
    ${langs.map(row).join("")}
    <p class="hint" id="dl-size"></p>
    <div class="dl-bar"><div id="dl-fill"></div></div>
    <p class="hint" id="dl-status"></p>
    <p class="hint">Keep Bible Present open (and the screen on) while it downloads; it takes about 1 to 2 minutes per hundred sermons.
       Stopped or interrupted? Tap <b>Download</b> again: it continues where it stopped.
       With all sermons of a language on this device, searching their text works here too: at once, and without internet.</p>
    <div class="buttons"><button id="dl-close" class="ghost">Close</button><button id="dl-go" class="primary">Download</button></div>`, (d) => {
    const chosen = () => [...d.querySelectorAll(".dl-lang:checked")].map((x) => x.value);
    const size = () => {
      const todo = chosen().reduce((n, l) => n + sermonsIn(l).filter((c) => toDownload(l, c)).length, 0);
      const mb = Math.max(1, Math.round(todo * KB_PER_SERMON / 1024));
      d.querySelector("#dl-size").textContent = todo ? `To download: ${todo} sermon${todo === 1 ? "" : "s"}, about ${mb} MB.` :
        chosen().length ? "All chosen sermons are on this device." : "Choose a language.";
    };
    for (const x of d.querySelectorAll(".dl-lang")) x.onchange = () => { store.set("dlLangs", chosen()); size(); };
    size();
    dlShow();
    d.querySelector("#dl-close").onclick = closeDialog;
    d.querySelector("#dl-go").onclick = () => (dl.running ? (dl.stop = true) : downloadSermons(chosen()));
  });
}
/** Progress in the dialog, if it is open. */
function dlShow() {
  const fill = $("dl-fill"), status = $("dl-status"), go = $("dl-go");
  if (!fill) return;
  fill.style.width = dl.running && dl.total ? `${Math.round(100 * dl.done / dl.total)}%` : `${dl.pct || 0}%`;
  status.textContent = dl.running ? `Downloading… ${dl.done} of ${dl.total}` + (dl.failed ? ` (${dl.failed} could not be loaded)` : "") : dl.msg;
  go.textContent = dl.running ? "Stop" : "Download";
}
async function downloadSermons(langs) {
  if (dl.running || !langs.length) return;
  await loadOnDevice();
  const todo = [];
  for (const l of langs) for (const c of sermonsIn(l)) if (toDownload(l, c)) todo.push([l, c]);
  todo.sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));
  Object.assign(dl, { running: true, stop: false, done: 0, total: todo.length, failed: 0, msg: "", pct: 0 });
  let lock = null;
  try { if (navigator.wakeLock) lock = await navigator.wakeLock.request("screen"); } catch { /* not allowed: fine */ }
  const cache = await caches.open(SERMON_STORE);
  let unreachable = 0;
  dlShow();
  for (const [lang, code] of todo) {
    if (dl.stop) break;
    const url = blocksUrl(lang, code);
    let ok = false, missing = false;
    for (let attempt = 0; attempt < 3 && !ok && !dl.stop; attempt++) {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.status === 404) { missing = true; break; }  // Message Hub does not have it (any more)
        if (!res.ok) throw new Error(String(res.status));
        const body = await res.text();
        JSON.parse(body);  // the server sometimes cuts a response short: then try again
        await cache.put(url, new Response(body, { headers: { "Content-Type": "application/json" } }));
        onDevice.add(`${lang}/${code}`);
        if (mhSource(lang, code) !== lang) {  // in the place of the other French translation
          onDevice.add(`${mhSource(lang, code)}/${code}`);
          delete paraCache[`${lang}/${code}`];
          delete lidx[lang];  // (loaded again, with this text)
          await cache.delete(`${MH_API}${lang}/sermons/${code}/blocks`).catch(() => {});
        }
        ok = true;
        unreachable = 0;
      } catch (e) {
        await cache.delete(url).catch(() => {});  // never keep a broken copy
        // no connection at all (offline, or the site refused, e.g. an expired certificate): try once more only
        if (!navigator.onLine || (e instanceof TypeError && attempt >= 1)) attempt = 3;
        else await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    }
    if (!ok && !dl.stop) { dl.failed++; if (!missing) unreachable++; }
    dl.done++;
    dlShow();
    if (unreachable >= 3) {  // several in a row: no internet, or Message Hub has a problem
      dl.msg = (navigator.onLine ? "Message Hub cannot be reached right now (its website may have a problem)." : "No internet.") +
        " What was downloaded is kept; tap Download later to continue.";
      break;
    }
    await new Promise((r) => setTimeout(r, 150));  // be gentle with Message Hub
  }
  dl.running = false;
  if (!dl.msg) dl.msg = dl.stop ? `Stopped: ${dl.done - dl.failed} downloaded. Tap Download to continue.` :
    `Done: ${dl.total - dl.failed} sermon${dl.total - dl.failed === 1 ? "" : "s"} downloaded` + (dl.failed ? `, ${dl.failed} could not be loaded (try again later).` : ".");
  dl.pct = dl.total ? Math.round(100 * (dl.done - dl.failed) / dl.total) : 0;  // what was downloaded
  dl.total = 0;
  try { if (lock) await lock.release(); } catch { }
  dlShow();
  if (!$("dl-fill")) toast(dl.msg);
  const size = $("dl-size");
  if (size) size.textContent = "";
  if (!state.hits) renderSermonList();
  for (const l of langs) if (isComplete(l)) localIndex(l).catch(() => {});  // the search on this device (in the background)
}

// ---------------------------------------------------------------- help
const HELP = [
  ["Getting started", `
    <p>Bible Present Notetaker prepares lists of Bible passages and sermon quotes for Bible Present on the laptop.
       It works without internet, except for opening a sermon that is not on the iPad yet
       (<b>Download all…</b> in Sermons puts them all on it, and then searching them works offline too).</p>
    <p><b>Add it to the Home Screen</b> (Safari: Share → Add to Home Screen). It then opens as an app, works offline,
       and Safari keeps your lists and notes.</p>`],
  ["Finding Bible verses", `
    <ul><li>Choose a book, a chapter and the verses: tap each verse you want. Tap a selected verse again to take it out. They don't have to be next to each other.
        Many verses in a row go faster with <b>Go to…</b>: <code>ps 119:1-24</code> selects them all at once.</li>
    <li><b>Copy</b> in the bar at the bottom copies the selected verses (or sermon paragraphs) with the reference, to paste in another app.</li>
    <li>Or type in <b>Go to…</b>: <code>joh 3:16-18</code>, <code>ps 23</code>, <code>1 kor 13</code>. Dutch, English and French book names work.</li>
    <li><b>Search the Bible text</b>: type words you remember. Verses with the words together come first, then verses with all the words,
        then (when there are few) with all but one. <i>hart</i> also finds <i>harten</i>. The box above the results limits it to a Testament or a book.
        Tap <b>All words</b> next to the field for <b>Exact</b>: only the whole words, right after each other in that order (<i>hart</i>, not <i>harten</i>).
        Tap a verse to open its chapter next to the results; × closes the search. It searches the Bible in the box at the top, and works without internet.</li>
    <li>The box next to <b>Go to…</b> switches the Bible (SV, KJV, LSG). That is only for reading on the iPad.</li>
    <li>Another Bible, such as the HSV, can be added: see <i>Adding a Bible (e.g. the HSV)</i> below.</li></ul>
    <p class="note-box"><b>Two languages on the screen?</b> That happens on the laptop, by itself: Bible Present shows every passage
       in the laptop's two Bibles (for example Dutch on top, English below), whichever Bible you read on the iPad.
       They are chosen on the laptop: Settings → Presentation → Top half / Bottom half → Bible.</p>`],
  ["Adding a Bible (e.g. the HSV)", `
    <p>SV, KJV and LSG are built in. A Bible you have as a file (for example the HSV) can be added to this iPad.
       It stays on this iPad only: it is never uploaded or shared.</p>
    <ol><li><b>Put the file on the iPad.</b> That is the Bible file you have (an <code>.xml</code> file, e.g. <i>HSV.xml</i>).
        If it was added to Bible Present on the laptop, the laptop also has a copy: in Windows Explorer, type
        <code>%APPDATA%\\BiblePresent\\bibles</code> in the address bar and press Enter; the file is <i>HSV.json</i>.
        To get it on the iPad, the easiest way is to <b>mail it to yourself</b>: open the mail on the iPad, tap and hold the attachment,
        then <b>Save to Files</b>. iCloud Drive or OneDrive work too.</li>
    <li>In Bible Present, tap <b>⋯</b> at the top of the list (next to <i>Delete</i>) → <b>Add a Bible from a file…</b></li>
    <li>Find the file (in <i>Downloads</i>, <i>iCloud Drive</i> or <i>On My iPad</i>; <b>Browse</b> at the bottom shows all places) and tap it.</li>
    <li>Check the short name (e.g. <b>HSV</b>), the full name and the language, and tap <b>Add</b>.</li>
    <li>The app opens again with the new Bible. The box next to <i>Go to…</i> switches between the Bibles.</li></ol>
    <p>Each iPad needs it added once. To remove it: ⋯ → <b>Remove … from this iPad</b>.
       Connected to the laptop, the console uses the laptop's Bibles anyway.</p>`],
  ["Sermon quotes", `
    <ul><li><b>Find sermon</b>: a code (<code>56-0401M</code>), words from the title or the place. The year box shows one year.
        <i>Church Age Book</i> (at the end) holds the chapters of the book <i>An Exposition of the Seven Church Ages</i> (CAB-01 … CAB-10);
        each names the 1960 sermon with the same title (the book's text is not the same as the sermon).</li>
    <li><b>Download all…</b> (above the list) puts the sermons on this iPad, so they open without internet: for notes and
        Export on the go. Choose the languages (Dutch about 40 MB, English and French about 80 MB each) and keep the app open while it downloads;
        it continues where it stopped if it is interrupted. A language in blue in the list (<span class="tag have">NL</span>)
        is on the iPad. Sermons you opened are kept anyway. Once a whole language is on the iPad, searching it works
        offline and almost at once (see Search below). (Download all is in the notetaker; when presenting, the sermons come from the laptop.)</li>
    <li><b>Search the text</b> of all sermons and tap a result to open the sermon at that paragraph. The words are marked.
        <b>Exact</b> (next to the field) finds the words right after each other, in that order (<code>the token</code>);
        tap it for <b>All words</b>: all the words, anywhere in the paragraph. If nothing is found exactly, Exact shows the
        paragraphs with all the words, and the title says so.</li>
    <li><b>Suggestions while you type</b>, with how many paragraphs have them: the words as typed, and ways to finish the last
        word (<code>the seven s</code> → “the seven seals” 13, “the seven stars” 2). Tap one to search it.
        The numbers come from the sermons on this iPad; with internet, the first line also counts all of Message Hub.</li>
    <li><b>On this iPad, without internet</b>: a language whose sermons are all downloaded is searched on the iPad itself,
        in a fraction of a second, also offline. The first search after downloading prepares it (a minute or so; it shows how far).
        Without internet, a language with only some sermons downloaded searches those, and the title says so.
        Otherwise the search goes to Message Hub, which needs internet.</li>
    <li><b>History</b> (next to Exact) shows all your searches: the words (quoted when exact), when, and how many paragraphs were found.
        Tap one to search it again, type above to find one, ✕ removes one, <b>Clear</b> removes all (Undo brings them back).
        Tapping the empty search field also shows the last ones.</li>
    <li><b>Sermon languages</b>: ⋯ → <b>Sermon languages…</b> chooses which of Message Hub's languages are shown and searched
        (Dutch, English and French at first; also German, Spanish and many more). French comes from Message Hub's “Français” where that has the sermon (about 130), and from “Français-A” for all the others.</li>
    <li><b>Find in this sermon</b>: words or a paragraph number (<code>14</code>). It also looks in the other language:
        English words find the paragraph while you read Dutch (marked “found in EN”), and the other way round.</li>
    <li>Clear <b>Find in this sermon</b> (×) to see all paragraphs again: the list stays at the paragraph you selected.</li>
    <li>NL / EN / FR above the paragraphs switches the language you read on the iPad (the iPad remembers it for the next sermon).
        A language button shows where Message Hub has that sermon. Tap paragraphs to select them, and again to take them out, like verses;
        <b>Copy</b> copies them with the sermon code and title.</li></ul>
    <p class="note-box">On the screen the laptop shows the paragraph in its own two languages, whichever language you read here
       (Settings → App → Sermons on the laptop). Paragraph numbers are the same in every language.</p>
    <img class="help-anim" data-src="help/sermon-quote.webp" alt="Finding sermon 47-0412, finding “zuiver geloof” in it and adding paragraph 38 to the list">`],
  ["Making a list", `
    <ul><li>Select verses or paragraphs and tap <b>＋ Add to list</b>. Verses that are not next to each other become separate items. Typing several in Go to… adds them all: <code>joh 3:16; ps 23:1-4; 56-0401M 12</code>.</li>
    <li>Drag <b>⠿</b> to change the order, <b>✕</b> removes (<b>Undo</b> in the message at the bottom puts it back, note and all). Tap an item to see it on the left.</li>
    <li>Keep as many lists as you like, each with its notes: one per service, Bible study or topic. <b>New list</b> starts one.</li>
    <li><b>My lists</b> shows all of them, the last changed first, with their passages and the start of the notes.
        Find one by its name, a passage or words from a note, and tap it to continue with it. The box at the top switches quickly too.</li>
    <li><b>Delete</b> deletes the list shown; <b>Undo</b> brings it back, and ⋯ → Recently deleted keeps it for 30 days.</li>
    <li><b>Study only</b>: tap a passage's <b>number</b> to keep it in the list and your notes, but not on the laptop's screen (it shows ${HIDDEN_ICON}).
        It does not go to the laptop's service list (nor in the file or text for the laptop), and comes back with your list. Tap the crossed-out eye to show it on the screen again.</li>
    <li><b>A note on the screen</b>: a note between the passages (＋ Note) can be shown on the laptop's screen as text, e.g. a welcome or the
        songs. A note shows ${HIDDEN_ICON} in front of it, like a study-only passage; tap it and the note gets a number and goes to the laptop like a passage (“Text · …”).
        Its bold, italic, underline, text colours and marker go along (headings show as normal text). A long note is shown in parts, like a long paragraph.
        Tap the number to make it only a note again.</li>
    <li><b>A picture on the screen</b>: tap the picture button next to <b>＋ Note</b> and choose a photo or an image (several at once is fine). It is an item of
        the list like the others and fills the laptop's screen. Tap it to give it a name, or to write a note with it; that note stays with you.</li>
    <li><b>The dividers</b> between the parts (e.g. between the sermons and their paragraphs, and before the list) can be dragged
        to make a part wider. Double-tap a divider to put it back. On a phone the divider between sermons and paragraphs moves up and down.</li></ul>
    <img class="help-anim" data-src="help/add-passage.webp" alt="Selecting John 3:16 to 18 and adding it to the list">
    <img class="help-anim" data-src="help/reorder.webp" alt="Dragging Psalm 23:4 higher up in the list">`],
  ["Formatting the text on the screen", `
    <p>Make words of a verse or sermon quote <b>bold</b>, <i>italic</i>, <u>underlined</u>, coloured or <mark class="m-yellow">marked</mark> on the laptop's screen,
       only for that item in the list.</p>
    <ul><li>Tap <b>Aa</b> on the item. Its text opens on the left, each verse (or paragraph) in its own box.</li>
    <li><b>Tap a word</b> to select it; drag the blue handles to select more. Then tap <b>B</b>, <b>I</b>, <b>U</b>, <b>Colour</b> or
        <b>Marker</b> (a coloured band behind the words, like a highlighter; ✕ there takes it off). Tap B, I or U again to undo it. <b>Clear selected</b> removes the formatting of the selected words,
        <b>Clear</b> under a verse number that of the whole verse (or paragraph), and <b>Clear all</b> that of the whole item.</li>
    <li>Only the formatting can be changed, not the words.</li>
    <li><b>The other languages</b> follow by themselves: the matching words get the same formatting in every other Bible and in the
        other sermon languages (Dutch, English and French). Tap a language above the text (e.g. <b>KJV</b>) to look at it there. Is a word
        missing or wrong, correct it there: that stays in that language. A dot: not looked at yet. This works without internet;
        only a sermon that is not on this device yet has to be loaded.</li>
    <li>It goes along to the laptop with the list. The laptop shows it when that item is presented from the service list.
        (A laptop before Bible Present 1.9.0 shows it only in the Bible or sermon language it was made in.)</li>
    <li>In the console, <b>Aa</b> on an item of the laptop's service list changes it on the laptop right away.
        On the laptop itself: right-click an item in the service list → <b>Format text…</b></li>
    <li><b>Aa</b> in blue: the item has formatting.</li>
    <li>To show everything plain for a while (another occasion, the same list): on the laptop, Service list <b>⋯</b> →
        <b>Show formatting on the screen</b> switches it off and on again (also in Settings → Presentation, or the key <b>F</b>).</li>
    <li>Formatting also shows in <b>Export</b> (and Word and PDF) and when a passage's text is unfolded in the notes (<b>Show notes</b>).</li></ul>
    <img class="help-anim" data-src="help/format.webp" alt="Making words of John 3:16 bold and orange with Aa">`],
  ["Notes", `
    <ul><li><b>＋ Note</b> adds a note between the passages, for an introduction, a bridge or a reminder. Drag it into place.</li>
    <li><b>✎</b> on a passage gives that passage its own note; the verse or quote is shown above it while you write.</li>
    <li>A note opens on the left. Tap another note in the list to switch; <b>Done</b> closes it. An empty note is removed.</li>
    <li><b>Show notes</b> (under the list) shows every note of the list as one document, in the order of the list, with the passages as headings in between.
        <b>▾ show text</b> next to a passage unfolds all its verses or paragraphs (with their formatting); <b>▴ hide text</b> folds them again.
        <b>▾ chapter</b> next to a Bible passage (<b>▾ sermon</b> next to sermon paragraphs) shows the rest around it too, in grey; the blue button that stays in sight goes back.
        <b>▾ Show texts</b> at the top unfolds every passage at once (<b>▴ Hide texts</b> folds them all); the notes open that way again next time. Write anywhere: under a passage that has no note yet too (“Add a note…”).
        <b>Word</b> and <b>PDF</b> at the top make a document of it (the references and your notes; for the full texts too, use Export).
        Tap <b>Hide notes</b> (the same button; <b>Live search</b> while you present) to see the Bible or sermon again.</li>
    <li>The language box at the top of the notes (<b>As added</b>, <b>NL</b>, <b>EN</b>, <b>FR</b>) shows the passages in another language:
        the reference, the first words and the unfolded text. Dutch uses the Dutch Bible the passage was formatted in, else an added one (e.g. the HSV) before the SV;
        English the KJV, French the Louis Segond. A sermon shows in that language when Message Hub has it, otherwise as added.
        Your notes stay as they are; Word and PDF of the notes use the same language. With <b>KJV · Strong's</b> on, Dutch and French show
        the verses in that language with the KJV and its Strong's numbers under them.</li>
    <li>In the notes, tap a passage's <b>reference</b> (dotted underline): the notes close and that passage opens on the left,
        selected (a sermon at its paragraph). <b>Show notes</b> opens them again at that passage. While the notes are open, tapping an item in the list
        (a passage, a note, or the note under a passage) goes to it there, with a short glow.</li>
    <li><b>Bible references are links</b>: type <code>Joh 3:16</code>, <code>1 Kor. 13:4-7</code> or <code>Psalm 23</code> in a note and it turns blue. Tap it to read the verse,
        open it in the Bible, or add it to the list (right after that note); in presenter mode also to put it on the screen. The link itself is only text in your note:
        nothing goes to the list or the screen until you tap one of those buttons. Tap the reference once more to change it.</li>
    <li><b>Find</b> (the magnifying glass) finds a word in all your notes of the list and jumps to it with ‹ and ›. <b>Replace</b> changes one, <b>All</b> changes all of them; <b>Undo</b> takes it back.</li>
    <li><b>Outlines</b>: the two arrows in the toolbar move a line of a list one level in or out (keyboard: Tab, Shift+Tab). The <b>▾</b> at the right of a heading folds up
        everything under it, <b>▸</b> opens it again. Nothing is removed: folding is only how this device shows your notes.</li>
    <li><b>−</b> and <b>+</b> at the top make the text of the notes smaller or larger (this device); tap the percentage between them for the normal size.</li>
    <li>The toolbar: the button that says <b>Body</b> (or the style the cursor is in) opens Title, Heading, Subheading and Body, with a keyboard also Ctrl+Alt+1, 2, 3 and 0
        (Mac, iPad: Cmd+Option); <b>B</b> <i>I</i> <u>U</u>; the marker (tap <b>A</b>: the colours stay open, so you can select other words and tap a colour again; ✕ removes it; <b>A</b> closes them);
        <b>Aa</b> for the colour of the text, the font (Serif, Rounded, Typewriter, Handwriting) and <s>strikethrough</s>; the list button for bullets, numbers and a checklist (tap the circle to tick it off).
        Select text first, or choose before you type.
        <b>1.1 Number the headings</b>, under the text styles, numbers them (Heading 1., 2. …, Subheading 1.1, 1.2 …) through all notes of the list in its order, so a single note,
        all notes together and the Word / PDF have the same numbers. The Title is not numbered. It is saved with the list, so
        your other devices show the numbers too.</li>
    <li>Quicker: start a line with <code>- </code> for bullets, <code>1. </code> for numbers or <code>[] </code> for a checklist. Return on an empty line ends the list.</li>
    <li><b>Undo</b> and redo: the two curved arrows at the left of the toolbar, the undo key above the keyboard, or swipe left with three fingers (right to redo).</li>
    <li><b>KJV · Strong's</b> above a note on a Bible text: the Greek and Hebrew behind the words (see <i>Greek and Hebrew words</i>).</li></ul>
    <img class="help-anim" data-src="help/note.webp" alt="Writing a note on John 3:16 to 18 with a title, bullets, a checklist and a green marker">
    <img class="help-anim" data-src="help/all-notes.webp" alt="All notes of the list as one document, and writing under Hebrews 11:1">`],
  ["Greek and Hebrew words", `
    <p>For study in your notes: the Hebrew (Old Testament) or Greek (New Testament) word behind a word of the King James
       Version, with its meaning, to add to the note. Only here, never on the screen.</p>
    <ol><li><b>Open a note on a Bible passage</b>: <b>✎</b> on the passage in the list (or <b>Show notes</b>, and tap
        <b>▾ show text</b> at the passage).</li>
    <li>Tap <b>KJV · Strong's</b> next to <i>BIBLE TEXT</i> above the note (in all notes together: at the top of the unfolded text), so it is blue.
        The passage now shows in the KJV, whatever Bible you use, with a dotted line under the words that have a Greek or Hebrew word.
        The first time it loads about 12 MB (then it also works offline). Tap it again to go back to your own Bible.</li>
    <li><b>Tap a dotted word.</b> A window shows the original word (<b style="color:var(--blue)">Greek</b> blue,
        <b style="color:var(--coral)">Hebrew</b> coral), how to say it, its Strong's number and meaning, where it comes from and how the KJV translates it.</li>
    <li>Below that, the <b>numbered meanings</b> from a fuller lexicon: Brown-Driver-Briggs for Hebrew, Abbott-Smith for Greek
        (it often says which Hebrew word the old Greek Old Testament used). <b>Short</b> shows only the meanings;
        <b>Complete</b> also the Greek examples, and <b>Bible references</b> adds the places.</li>
    <li><b>Related words</b>: the word it comes from and the words that come from it (chriō → chrisma, Christos → Christianos).
        Tap one to open it; <b>‹ Back</b> or the trail at the top takes you back.</li>
    <li><b>Bible references</b> in the lexicon (blue, dotted): tap one to read the verse right there (tap again to close).</li>
    <li><b>Where it is used</b> (the right half of the window; on a narrow screen the second tab at the top): every verse of the KJV with this
        Greek or Hebrew word, whole, with the word marked, like a concordance. Scroll through them; tap a book at the top to see only its verses
        (the number is how many). Tap a reference for the verses around it; <b>+</b> at a verse adds it to the note too.</li>
    <li>Tap <b>+</b> at the meanings and related words you want in the note too, choose how under <b>Add as</b>
        (the preview shows exactly what goes in), and tap <b>Add to note</b>: it goes where your cursor was in the note. <b>Copy</b> copies it instead.</li></ol>
    <p>Tap next to the window to close it. Sources: KJV with Strong's numbers (CrossWire / eBible.org), Strong's dictionaries
       (Open Scriptures), the lexicons from Tyndale House / STEPBible.org.</p>
    <img class="help-anim" data-src="help/strongs.webp" alt="The Greek word behind “loved” in John 3:16, with a meaning added to the note">`],
  ["Ask (AI, beta)", `
    <p>The <b>Ask</b> tab (next to Bible and Sermons) is a chat about the sermons and the Bible.</p>
    <ol><li>Choose above the question where to look: <b>Sermons</b>, <b>Bible</b> or <b>Both</b> (the answer then has two parts, so what
        the Bible says and what was preached stay apart).</li>
    <li>Type a question (Dutch, English or French) and tap <b>↑</b>, or tap one of the example questions. The first time: the access
        code of the Ask server, once on this device.</li>
    <li>The AI picks search words, the app searches the sermons at Message Hub (in this device's sermon languages), and the AI
        answers only from the best 12 paragraphs found. With a language's sermons on this device (Download all), every paragraph
        of them is searched and ranked here, which finds better paragraphs than the search at Message Hub.
        The sermon titles in the answer (like <i>The Seventh Seal ¶20</i>) are its sources: tap one to read that paragraph,
        then <b>Open paragraph</b> (it opens in the Sermons tab; tap <b>Ask</b> to go back) or <b>＋ Add to list</b>.
        A reference crossed out was not among the paragraphs or verses found: do not trust it.</li>
    <li><b>Bible:</b> the AI names passages and words, the app looks them up in the Bible on this device, and the AI answers only from
        those verses. Tap a reference to read it, open it in its chapter or add it to the list. The verses are shown in the
        Bible you have open, when it is in the language of the question: with the HSV open you read the HSV.</li>
    <li><b>Sources</b> under an answer lists all the paragraphs it was made from.</li>
    <li>Ask on in the same chat (“what does he mean by that?”), or tap a suggested follow-up question. <b>＋ New chat</b> starts over.</li>
    <li><b>＋ Add as note</b> puts the question and the answer in the list as a note; <b>Copy</b> copies them.</li>
    <li>The earlier chats on this device (the last 15): on the left when there is room, else under <b>Chats</b>. A tap opens one
        again, without asking again; ✕ forgets one.</li></ol>
    <ul><li>Asking needs internet. Without it, <b>↑</b> is grey; you can still read your earlier chats.</li>
    <li>Check what it says: an AI can be wrong. Read the paragraphs themselves before you use a quote.</li>
    <li>Sent to the AI: your question, the earlier questions and answers of the same chat, and the paragraphs and verses found; nothing of your notes or lists.
        Verses are always sent from the SV, KJV or LSG. The text of a Bible you added yourself, like the HSV, never leaves this device.</li>
    <li>“All verses about …” gives the most important ones found, not surely every one. For every verse with a word: the search box in the Bible tab.</li>
    <li><b>NotebookLM ↗</b> at the bottom opens the shared NotebookLM notebook (Google account) in a new tab.</li></ul>`],
  ["Export: Word, PDF and slides", `
    <p><b>Export</b> (under the list) shows the whole list as you will go through it: your notes, the references and the full texts.
       Choose what goes in: <i>Bible and sermon texts</i>, <i>Their formatting</i> (bold, colours as made with <b>Aa</b>) and
       <i>My notes</i>. Word, PDF and Share follow the same choices; for example only the verses and quotes, without notes.</p>
    <p><b>Language</b> puts the book names, the Bible text (SV, KJV or LSG) and the sermon texts in that language; your notes stay as you wrote them.
       Verse numbers are converted where Bibles count differently (SV Psalm 51:3 is Psalm 51:1 in the KJV).
       A sermon that Message Hub does not have in that language keeps its own language.</p>
    <ul><li><b>Slides…</b> makes a PowerPoint file (.pptx), which Keynote opens too. You see the slides before you make it. Choose how many verses go on a slide,
         below each other, with bullet points or running on; in what parts long sermon paragraphs are cut; and the <b>Background</b>: dark, light, a picture of your own
         (the text goes on its calm part, or where you put it), or the design of a PowerPoint file of your own (choose which of its slides yours look like; a Keynote file: export it to PowerPoint first). With a <b>second language</b> each slide has the same verses in both. Your notes stay out, unless you tick
         <b>My notes as speaker notes</b>.</li>
    <li><b>File name</b>: the name of the list, or type another one. When you made a file with that name before, the app asks first.</li>
    <li><b>Word</b> makes a Word document (.docx) with the formatting of your notes; save it in Files or open it in Word or Pages.</li>
    <li><b>PDF</b> makes a PDF file and opens the share sheet: Print, Save to Files, Mail…</li>
    <li>In Safari (not the app on the Home Screen, where the iPad does not allow it) there is also <b>Print</b>,
        the print screen with a preview.</li>
    <li><b>Share</b> sends it as plain text (mail, messages…).</li></ul>`],
  ["Getting the list to the laptop", `
    <ul><li><b>Start presenter mode</b> (at the bottom left; on a phone at the top: <b>Present</b>; same Wi-Fi as the laptop): on the laptop, Bible Present → <b>iPad</b> → switch it on, then enter the address and the 4-digit code.
       Your list goes along and takes the place of the laptop's service list (the laptop keeps the old one under Lists → Recent), and the iPad
       becomes the presenting console: tap an item to put it on the screen, Next/Previous, languages. At the end of an item <b>Next</b> goes to the next item.
       Tap the <b>live box</b> (■) to make the screen blank; tap it again (▶) to show the text.</li>
    <li><b>Again with one tap:</b> for a day after you presented, that same button goes straight there. Another laptop, or another name for
       this device: tap <i>Not connected</i>.</li>
    <li><b>Connected or not?</b> The box next to <b>Start presenter mode</b> and <b>Back to notetaker</b> says so: grey <i>Not connected</i>, green <i>Connected</i> or <i>Standby</i> with the laptop's name. In the notetaker you stay connected; to stop, tap the laptop's name and then <b>Disconnect</b>.</li>
    <li><b>Several iPads or phones:</b> one of them has control. Connecting while another one is presenting? You see its name, and choose
       <b>Follow along</b> or <b>Take over</b>. After taking over, what the other one put on the screen stops (from Bible Present 1.9.0 on). (Without that question, a setting on the laptop, the last one that connects has control.) Who follows along (yellow) can look around freely; <b>Go to live</b> in the bar goes to what is on the screen now, and <b>Take control</b> takes over. When the list of the other one is another list than yours, your own list and notes are kept out of it; what you write meanwhile comes at the end of your list. The laptop shows the names of the connected devices: to change yours, tap the name of the laptop at the top.
       When another device put its list on the laptop, your own list stays as it is on your iPad.</li>
    <li><b>Display view</b>: for during the service; the iPad starts in it when you connect. Your notes on the left to read along, the list on the right: tap an item
       or a note to go there. Nothing can be removed, moved or changed by accident. <b>Live search</b> makes the screen blank and gives the Bible and the sermons, to look something up;
       choose a verse and tap <b>● Go live</b>. <b>Show notes</b> brings your notes back.
       <b>Edit view</b> (above the list) lets you change things.</li>
    <li><b>Back to an earlier verse:</b> with a passage's text open in the notes (<b>▾ show text</b>), tap a <b>verse number</b> (or a sermon's paragraph number) to put
       that one on the screen. <b>▾ chapter</b> or <b>▾ sermon</b> shows the rest of the chapter or sermon in grey; those numbers can be tapped too. The verse on the screen is coloured.
       A long sermon paragraph that is shown in parts has the letters <b>a</b>, <b>b</b>, <b>c</b> in it: tap one to put that part on the screen.</li>
    <li><b>Is everything ready?</b> Tap the laptop's name next to <b>Back to notetaker</b>: it checks the connection, the second screen, the list and the versions,
       and says what doesn't work when the laptop has an older version. An orange <b>!</b> at the name means that is so.</li>
    <li>Removed something? <b>Undo</b> stands at the bottom of the list for half a minute.</li>
    <li>A <b>red bar</b> at the top: no connection to the laptop. The screen stays as it is, and the iPad reconnects by itself.</li>
    <li>The languages on the screen are the laptop's (see <i>Finding Bible verses</i>). The three language buttons in the console choose
       whether the screen shows both, or only the top or the bottom one. From Bible Present 1.9.0 on, the laptop can give sermons their own choice (Settings → Presentation → Show sermons); then this is for what is on the screen now.</li>
    <li>Your notes stay on the iPad: the console shows them in their places in the service list, only for you.
        Under the list are the same buttons as in the notetaker: <b>＋ Note</b>, <b>Show notes</b> and <b>Export</b>.
        With the notes open, tapping an item to present it goes to that passage in the notes,
        and so does tapping a study-only item.</li>
    <li>During presenting you can still change what goes on the screen: tap an item's <b>number</b> to take it off the laptop's list
        (it stays in your notes as study only, ${HIDDEN_ICON}); tap the crossed-out eye to put it back in its place, or to show a note as text.
        <b>✎</b> at a note on the screen changes its text; the laptop shows the change straight away.
        Every row can be dragged by <b>⠿</b>, the notes and study-only passages too.</li>
    <li><b>‹ Back to notetaker</b> (at the left of the bar) brings the list back, with the changes and your notes. You stay connected, and <b>Back to presenter</b> takes you back with one tap.</li>
    <li>Without Wi-Fi: <b>Export</b> → <b>Send as file</b> (AirDrop, mail) and open it on the laptop with Service list ⋯ → Open list, or <b>Share as text</b> and Paste list.</li></ul>`],
  ["Keeping your notes safe", `
    <ul><li>Everything is saved straight away, a note after every letter you type.</li>
    <li>Deleted notes, passages with a note and lists go to <b>⋯ → Recently deleted</b> for 30 days.</li>
    <li><b>Automatic backup on the laptop:</b> every time you connect, the laptop keeps a copy of all your lists and notes (the last 30).
        <b>⋯ → Restore from the laptop</b> brings a backup back. The laptop needs Bible Present 1.6.2 or later.</li>
    <li><b>⋯ → Back up all lists and notes</b> makes one file; save it in Files or iCloud Drive. <b>Restore from a backup file</b> adds the lists from such a file again (nothing is overwritten).
        If there has been no backup for two weeks, the app reminds you.</li>
    <li>Keep the app on the Home Screen: Safari may clear the data of websites you have not opened for a while.</li>
    <li>Deleted something just now? Tap <b>Undo</b> in the message at the bottom.</li>
    <li>Syncing with your other devices (below) also keeps a copy of everything on each of them.</li></ul>`],
  ["Syncing your iPad, laptop and phone", `
    <p>Write notes on your laptop at home and have them on your iPad (and the other way round): your own devices keep the
       same lists and notes. This is separate from connecting to a laptop to present: that never changes your lists.</p>
    <ol><li>On the first device: <b>⋯ → Sync with my other devices… → Start syncing</b>. You get a <b>sync code</b>.</li>
    <li>On the other device: open Bible Present Notetaker (on a laptop: <i>jwsw.github.io/BiblePresent-Mobile</i> in Chrome, Edge or Safari),
        then <b>⋯ → Sync with my other devices… → Join</b> and type the code. On an iPad you can also scan it:
        tap the code box, then <b>Scan Text</b> above the keyboard, and point the camera at the code on the other screen.
        On a laptop, opening the link from <b>Copy link</b> works too.</li>
    <li>That's all: changes go along by themselves within seconds when there is internet, and otherwise as soon as there is.</li></ol>
    <ul><li>Lists that were already on a device are added; nothing is overwritten.</li>
    <li>If the same list was changed on two devices before they could sync, the changes are put together: a note added on one
        and a passage added on the other both end up in the list. Only when the very same item was changed on both does the newer
        version win; the other one goes to <b>Recently deleted</b>, so nothing is lost.</li>
    <li>A list deleted on one device is deleted on the others too, and goes to their <b>Recently deleted</b>.</li>
    <li>Everything is encrypted with your sync code before it leaves the device: the server cannot read it.
        Anyone with the code can, so keep it to yourself.</li>
    <li>Each person starts their own sync and gets their own code: other people's lists never mix with yours.
        Someone you work with can start their own, or join yours to share all lists.</li>
    <li>It also works as a backup: a new or reset iPad gets everything back by joining with the code (write it down somewhere safe).</li>
    <li>On a laptop, Chrome and Edge can install it as an app (the install icon in the address bar): its own window, and it works offline.</li></ul>`, "sync"],
];
/* Ask (beta): a chat about the sermons and the Bible (see ASK_SCOPES), in the Ask tab. The AI (through the Ask server, ask-server/worker.js, which
   holds its key) suggests search words, the app finds paragraphs at Message Hub, and the AI answers only from those
   paragraphs, naming them; the names become numbered citations (tap: the paragraph). Sent: the question, the
   earlier questions and answers of the same chat (for follow-up questions) and the paragraphs; nothing of the notes.
   The shared NotebookLM notebook is linked at the bottom. */
const NOTEBOOK_URL = "https://notebook.google.com/notebook/c48021a1-6900-486f-8b4c-58461d5091f2";
const askUrl = () => store.get("askUrl", "") || SYNC_URL.replace("//bp-sync.", "//bp-ask.");
async function askPost(body) {
  const model = store.get("askModel", "");  // chosen in the picker (otherwise the server's default)
  // Wi-Fi without internet: the browser says it is online, and the request fails, or hangs (then: no longer than 40 s for
  // the first, short step; an answer may take its time)
  const stop = new AbortController(), timer = body.op === "terms" ? setTimeout(() => stop.abort(), 40000) : 0;
  let res;
  try {
    res = await fetch(`${askUrl()}/ask`, { method: "POST", headers: { "Content-Type": "application/json" }, signal: stop.signal,
                                           body: JSON.stringify({ code: store.get("askCode", ""), ...(model ? { model } : {}), ...body }) });
  } catch (e) {
    console.warn("Ask: no answer from the server:", e);
    throw new Error(navigator.onLine ? "The Ask server can't be reached. Is there internet on this Wi-Fi?" : "The internet connection was lost. Try again when it is back.");
  } finally { clearTimeout(timer); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 403) { store.set("askCode", ""); throw new Error("The access code is not right. Enter it again."); }
  if (!res.ok) throw new Error(data.error || `The Ask server answered ${res.status}.`);
  if (data.models && Array.isArray(data.models.list)) { store.set("askModels", data.models); renderAskModels(); }
  if (data.server) askServer = data.server;
  if (data.usage) askUsageAdd(data.usage, body.op);
  return data;
}
/** The model picker: the models the Ask server has a key for (its "usage" answer; kept for when offline).
    Claude's models need a Claude key at the server (ask-server/SETUP.md); a newer one: its CLAUDE_MODELS setting. */
let askServer = null;  // the server's state from its "usage" answer: {version, kv, credit}
const askModels = () => { const m = store.get("askModels", null); return m && Array.isArray(m.list) ? m : { list: [], default: "" }; };
function askModelNow() {
  const m = askModels(), c = store.get("askModel", "");
  return m.list.some((x) => x.id === c) ? c : m.default;
}
function renderAskModels() {
  const sel = $("ask-model");
  if (!sel) return;
  const { list } = askModels();
  $("ask-model-box").classList.toggle("hidden", !list.length);
  sel.innerHTML = list.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}${x.paid ? ", paid" : ""}</option>`).join("");
  sel.value = askModelNow();
  sel.disabled = list.length < 2;
  $("ask-model-box").title = list.length < 2 ? "The Ask server has one model set up. With a Claude key there (ask-server/SETUP.md), Claude's models can be chosen here."
    : "Which AI answers. Claude's models are paid per question: Haiku about $0.002, Sonnet about $0.03, Opus about $0.06.";
}
/** The free plan's tokens used today (Groq counts per day, UTC): counted on this device, or for all devices
    when the server keeps count. A question takes two calls: search words (terms), then the answer. */
const askDay = () => new Date().toISOString().slice(0, 10);
function askUsageAdd(u, op) {
  let s = store.get("askUsage", null);
  if (!s || s.day !== askDay()) s = { day: askDay(), tokens: 0, cur: 0, last: s && s.last };  // a new day: the size of a question stays
  const t = +u.tokens || 0;
  s.tokens += t;
  if (op === "terms") s.cur = 0;
  if (op !== "usage") s.cur = (s.cur || 0) + t;
  if (op === "answer") s.last = s.cur;
  s.perDay = +u.tokensPerDay || null;
  s.all = Number.isFinite(+u.tokensToday) && u.tokensToday != null ? +u.tokensToday : null;
  if (u.cost != null) {  // a paid model (Claude): dollars instead of a free allowance
    s.paid = true;
    s.cost = (s.cost || 0) + (+u.cost || 0);
    s.costToday = u.costToday != null ? +u.costToday : null;
    s.costMonth = u.costMonth != null ? +u.costMonth : null;
    s.credit = +u.credit > 0 ? +u.credit : null;  // the server's CLAUDE_CREDIT, and what it counted since
    s.creditSpent = s.credit ? +u.creditSpent || 0 : null;
    if (op === "terms") s.curCost = 0;
    if (op !== "usage") s.curCost = (s.curCost || 0) + (+u.cost || 0);
    if (op === "answer") s.lastCost = s.curCost;
  } else if (op !== "usage" || s.perDay) s.paid = false;
  store.set("askUsage", s);
  renderAskUsage();
}
function renderAskUsage() {
  const box = $("ask-usage"), meter = $("ask-meter");
  if (!box) return;
  const s = store.get("askUsage", null);
  if (s && s.day === askDay() && s.paid) {  // Claude: what it cost, no allowance
    const usd = (x) => `$${x < 1 ? x.toFixed(3) : x.toFixed(2)}`;
    const today = s.costToday != null ? s.costToday : s.cost || 0;
    const left = s.credit ? Math.max(0, s.credit - s.creditSpent) : null;
    const detail = `Claude (paid per use), estimated: `
      + (s.credit ? `${usd(left)} of ${usd(s.credit)} credit left · ` : "")
      + `${usd(today)} today${s.costToday != null ? "" : " (this device)"}`
      + (s.costMonth != null ? ` · ${usd(s.costMonth)} this month` : "") + (s.lastCost ? ` · the last question ${usd(s.lastCost)}` : "")
      + (s.credit && s.lastCost ? ` · about ${Math.floor(left / s.lastCost).toLocaleString()} more like it` : "")
      + (s.credit ? ". The exact balance: platform.claude.com → Billing." : ".");
    // why no credit is shown: CLAUDE_CREDIT missing or not readable, no KV, or an older worker.js
    const why = s.credit ? "" : !askServer ? " (Credit left: the Ask server's worker.js is older than this app.)"
      : !askServer.kv ? " (Credit left: needs the KV binding.)" : askServer.credit !== "ok" ? ` (Credit left: CLAUDE_CREDIT is ${askServer.credit}.)` : "";
    box.textContent = detail + why;
    meter.classList.remove("hidden", "low", "empty");
    meter.title = detail;
    if (s.credit) {  // the credit as a bar, like the free plan's
      const part = left / s.credit;
      meter.classList.remove("paid");
      meter.classList.toggle("low", part < 0.25);
      meter.classList.toggle("empty", part < 0.1);
      $("ask-meter-fill").style.width = `${Math.round(part * 100)}%`;
      $("ask-meter-text").textContent = `${usd(s.creditSpent)} of ${usd(s.credit)} used`;
    } else {
      meter.classList.add("paid");
      $("ask-meter-text").textContent = `${usd(today)} today` + (s.costMonth != null ? ` · ${usd(s.costMonth)} this month` : "");
    }
    return;
  }
  meter.classList.remove("paid");
  if (!s || s.day !== askDay() || !s.perDay) { box.textContent = ""; meter.classList.add("hidden"); return; }
  const n = (x) => Math.round(x).toLocaleString();
  const used = s.all != null ? s.all : s.tokens, left = Math.max(0, s.perDay - used);
  const per = s.last || 7000, questions = Math.floor(left / per), part = left / s.perDay;
  const detail = `Free plan today${s.all != null ? "" : " (this device)"}: ${n(used)} of ${n(s.perDay)} tokens used`
    + ` · about ${n(questions)} questions left` + (s.last ? ` · the last one took ${n(s.last)}` : "")
    + ". It starts again at midnight UTC (01:00 in winter, 02:00 in summer here).";
  box.textContent = detail;
  // the bar: what is left today, like a battery
  meter.classList.remove("hidden");
  meter.title = detail;
  meter.classList.toggle("low", part < 0.4);
  meter.classList.toggle("empty", part < 0.15);
  $("ask-meter-fill").style.width = `${Math.round(part * 100)}%`;
  $("ask-meter-text").textContent = questions ? `${n(questions)} question${questions === 1 ? "" : "s"} left today` : "Used up for today";
}
/** The day's count from the server (all devices, with its KV), when the Ask tab is opened: at most every 20 s. */
let askUsageAt = 0;
async function askUsageRefresh() {
  if (!store.get("askCode", "") || !navigator.onLine || Date.now() - askUsageAt < 20000) return;
  askUsageAt = Date.now();
  try { await askPost({ op: "usage", question: "-" }); } catch { /* an older server: the bar comes after a question */ }
}
/** A search result's paragraph as plain text (Message Hub's marks and line codes out). */
const hitText = (t) => String(t || "").replace(/[\u0002\u0003]/g, "").replace(/[\u001f\r]+/g, " ").replace(/@@|%[#%]/g, " ")
  .replace(/\^\^|\\/g, "").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
const ASK_STOP = new Set((
  "the a an and or of to in on at for is are was were be been what which who whom whose why how when where does do did can could " +
  "would should will shall about with from that this these those there their his her its it he she they we you me my our your not " +
  "no as by into than then so if but also any some all more most very just say said says mean means meant tell explain brother branham " +
  "de het een en van te op aan voor zijn was waren wat welke wie waarom hoe wanneer waar doet deed kan kun kunnen zou zal over met uit " +
  "dat dit deze die er hun haar hij zij wij jij ik mij mijn ons onze jouw niet geen als door dan ook alle meer zeer zegt zei betekent " +
  "bedoelt wordt worden broeder vertel leg uit " +
  "le la les un une des et ou du au aux pour est sont était que qui quoi quel quelle pourquoi comment quand où fait peut sur avec dans " +
  "ce cette ces il elle ils nous vous je mon ma mes pas ne plus très dit frère").split(" ").map(fold));
/** Search words from the question itself (when the AI gave none): its longest words, at most 4. */
function askOwnWords(q) {
  const words = (q.toLowerCase().match(/[\p{L}\p{N}'’-]+/gu) || []).map((w) => w.replace(/^['’-]+|['’-]+$/g, ""))
    .filter((w) => w.length > 2 && !ASK_STOP.has(w));
  return [...new Set(words)].sort((a, b) => b.length - a.length).slice(0, 4);
}
/* Choosing the paragraphs for a question. A language whose sermons are all on this device (Download all): every
   paragraph is scored here, as search engines do (BM25): a rare word counts more than a common one, a paragraph with
   more of the words, or with a whole phrase, scores higher, and a long paragraph does not win just by being long.
   Otherwise Message Hub's results for each search word (its first pages) are scored the same way. The best 12 go to the
   AI, at most 2 per sermon; a paragraph found in more languages ranks higher; its text in the question's language. */
const ASK_MAX = 16, ASK_WIDE = 40, ASK_PARAS = 180000;  // the server may use fewer (Groq's free plan: 8)  // about the number of paragraphs in a language (to weigh Message Hub's counts)
const askIdf = (df, n) => Math.log(1 + (n - df + 0.5) / (df + 0.5));
const askKeyWords = (t) => searchWords(t).filter((w) => w.length > 2 && !ASK_STOP.has(w));
async function askLocal(ix, terms) {
  const T = ix.text, P = ix.starts.length, avg = T.length / P, k1 = 1.2, b = 0.75;
  const len = (k) => (k + 1 < P ? ix.starts[k + 1] : T.length) - ix.starts[k];
  const words = [...new Set(terms.flatMap(askKeyWords))], phrases = terms.map(searchWords).filter((x) => x.length > 1);
  const score = new Map(), found = new Map();
  for (const w of words) {
    const df = ix.df.get(w);
    if (!df || (P > 1000 && df > P * 0.2)) continue;  // not there, or in a fifth of all paragraphs: it says little
    const idf = askIdf(df, P), tf = new Map(), needle = ` ${w} `;
    for (let at = T.indexOf(needle); at >= 0; at = T.indexOf(needle, at + 1)) { const k = paraAt(ix, at + 1); tf.set(k, (tf.get(k) || 0) + 1); }
    for (const [k, f] of tf) {
      score.set(k, (score.get(k) || 0) + idf * f * (k1 + 1) / (f + k1 * (1 - b + b * len(k) / avg)));
      found.set(k, (found.get(k) || 0) + 1);
    }
    await new Promise((r) => setTimeout(r));  // keep the app responsive
  }
  for (const ph of phrases) {  // the whole phrase: the weight of its words once more
    const bonus = ph.reduce((t, w) => t + (ix.df.get(w) ? askIdf(ix.df.get(w), P) : 0), 0), needle = ` ${ph.join(" ")} `;
    let last = -1;
    for (let at = T.indexOf(needle); at >= 0; at = T.indexOf(needle, at + 1)) {
      const k = paraAt(ix, at + 1);
      if (k !== last && score.has(k)) score.set(k, score.get(k) + bonus);
      last = k;
    }
  }
  const nw = words.length || 1;
  return [...score].filter(([k]) => len(k) >= 80)  // not the one-line ones ("Amen.")
    .map(([k, sc]) => ({ code: ix.codes[ix.sermon[k]], n: ix.nums[k], score: sc * (0.5 + 0.5 * found.get(k) / nw) }))
    .sort((x, y) => y.score - x.score).slice(0, 60);
}
async function askOnline(lang, terms, pages) {
  const pool = new Map(), weights = [];
  await Promise.all(terms.map(async (t) => {
    let match = searchWords(t).length > 1 ? 1 : 0;
    let r = await mhSearchAll(lang, t, match, 1).catch(() => null);
    if (match && r && !(r.quotes || []).length) { match = 0; r = await mhSearchAll(lang, t, 0, 1).catch(() => null); }
    if (!r || !(r.quotes || []).length) return;
    const hits = (r.pageInfo && r.pageInfo.totalHits) || r.quotes.length;
    weights.push({ t, w: askIdf(Math.min(hits, ASK_PARAS - 1), ASK_PARAS) });
    const rs = [r];
    for (let pg = 2; pg <= Math.min(pages, (r.pageInfo && r.pageInfo.pageCount) || 1); pg++) rs.push(await mhSearchAll(lang, t, match, pg).catch(() => null));
    for (const x of rs) for (const q of (x && x.quotes) || []) {
      const code = q.dateCode.toUpperCase(), key = `${code}/${q.blockNumber}`;
      if (!pool.has(key)) pool.set(key, { code, n: q.blockNumber, title: q.title, text: hitText(q.blockText) });
    }
  }));
  const out = [];
  for (const x of pool.values()) {  // scored by all the search words (Message Hub's counts as their weights)
    if (x.text.length < 80) continue;
    const plain = ` ${plainWords(x.text)} `;
    let sc = 0, f = 0;
    for (const { t, w } of weights) {
      const ws = askKeyWords(t), all = searchWords(t);
      if (all.length > 1 && plain.includes(` ${all.join(" ")} `)) { sc += 2 * w; f++; continue; }
      if (!ws.length) continue;
      const share = ws.filter((y) => plain.includes(` ${y} `)).length / ws.length;
      sc += share * w; f += share;
    }
    if (sc) out.push({ ...x, score: sc * 2.2 / (1 + 1.2 * x.text.length / 700) * (0.5 + 0.5 * f / weights.length) });
  }
  return out.sort((x, y) => y.score - x.score).slice(0, 60);
}
async function askSources(terms, langs, byMeaning = [], max = ASK_MAX) {
  const per = await Promise.all(langs.map(async (l, i) => {
    const ts = terms[l] || [];
    if (!ts.length) return [];
    if (isComplete(l) || (!navigator.onLine && onDeviceCount(l))) {
      try { return await askLocal(await localIndex(l), ts); } catch { /* then at Message Hub */ }
    }
    return askOnline(l, ts, i === 0 ? 2 : 1);
  }));
  // each language's word search scored from 0 to 1 (its best: 1), their average; plus meaning search (0 to 1)
  const all = new Map(), lists = per.filter((list) => list.length).length || 1;
  const entry = (x) => { const key = `${x.code}/${x.n}`; if (!all.has(key)) all.set(key, { code: x.code, n: x.n, score: 0, byLang: {} }); return all.get(key); };
  per.forEach((list, i) => {
    const top = list.length ? list[0].score : 1;
    for (const x of list) {
      const a = entry(x);
      a.score += x.score / top / lists;
      a.byLang[langs[i]] = x;
    }
  });
  for (const x of byMeaning) entry(x).score += x.score;
  const ranked = [...all.values()].sort((a, b) => b.score - a.score), best = ranked.length ? ranked[0].score : 0;
  const perSermon = new Map(), picked = [];  // at most 2 per sermon; a few more than needed (a text may be missing)
  for (const f of ranked) {
    if (picked.length >= max + 6 || f.score < best * (max > ASK_MAX ? 0.08 : 0.15)) break;
    if ((perSermon.get(f.code) || 0) >= (max > ASK_MAX ? 3 : 2)) continue;
    perSermon.set(f.code, (perSermon.get(f.code) || 0) + 1);
    picked.push(f);
  }
  const texts = await Promise.all(picked.map(async (f) => {
    for (const l of langs) {  // the text in the first language (the question's) that has it
      const x = f.byLang[l];
      if (x && x.text) return { lang: l, text: x.text, title: x.title };
    }
    // found by meaning only: from this device, else from Message Hub (the question's language first, else English)
    for (const l of [...langs, "en"].filter((y, i, a) => a.indexOf(y) === i)) {
      if (!(state.sermonIndex[f.code] || {})[l] && l !== "en") continue;
      const text = await askParaText(l, f.code, f.n).catch(() => "");
      if (text) return { lang: l, text, title: "" };
    }
    return null;
  }));
  const out = [];
  picked.forEach((f, i) => {
    const t = texts[i];
    if (!t || out.length >= max) return;
    out.push({ ref: `${f.code} ¶${f.n}`, code: f.code, n: f.n, lang: t.lang, title: t.title || sermonTitle(f.code, t.lang) || "",
               text: t.text.slice(0, 2500) });
  });
  return out;
}
const askFetching = new Map();  // sermons being fetched (one fetch per sermon)
let askSlots = 0;
const askWaiting = [];
/** At most 6 sermons fetched at a time. */
async function askSlot(job) {
  if (askSlots >= 6) await new Promise((r) => askWaiting.push(r));
  askSlots++;
  try { return await job(); } finally { askSlots--; const next = askWaiting.shift(); if (next) next(); }
}
/** One paragraph's text: from this device, else from Message Hub (the sermon is then kept, as when it is opened). */
async function askParaText(lang, code, n) {
  const key = `${lang}/${code}`;
  let paras = onDevice && !conn.info && onDevice.has(key) ? await cachedParas(lang, code).catch(() => []) : [];
  if (!paras.length && navigator.onLine) {
    if (!(paraCache[key] || []).length) {
      if (!askFetching.has(key)) askFetching.set(key, askSlot(async () => {
        const res = await fetch(blocksUrl(lang, code));
        if (res.ok) paraCache[key] = ((await res.json()).blocks || []).map((b) => [b.blockNumber, cleanText(b.blockText)]);
      }).finally(() => askFetching.delete(key)));
      await askFetching.get(key);
    }
    paras = paraCache[key] || [];
  }
  const p = paras.find(([m]) => m === n);
  return p && p[1].length >= 80 ? p[1] : "";
}

/* Meaning search: a "meaning fingerprint" of every English paragraph (tools/build_meaning.py), made smaller (384 numbers
   of 1 byte), downloaded once (about 38 MB) and kept on the device. The question's fingerprint comes from the Ask server
   (the same model, bge-m3; it is multilingual, so a Dutch question finds English paragraphs about the same).
   Paragraphs that mean the same are found too when they use other words than the question. */
const MEANING_FILE = "data/meaning-en-1.bin", MEANING_CACHE = "bp-meaning";
const meaningUrl = () => new URL(MEANING_FILE, conn.info ? "https://jwsw.github.io/BiblePresent-Mobile/" : location.href).href;
let meaning = null, meaningJob = null;
const meaningDl = { got: 0, total: 0, error: "" };
function meaningParse(buf) {
  const dv = new DataView(buf);
  if (new TextDecoder().decode(new Uint8Array(buf, 0, 4)) !== "BPM1") throw new Error("not a meaning file");
  const hl = dv.getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  const k = h.k, n = h.n;
  let at = 8 + hl;
  const P = new Float32Array(buf, at, 1024 * k); at += 4096 * k;
  const scale = new Float32Array(buf, at, k); at += 4 * k;
  const sermon = new Uint16Array(buf, at, n); at += 2 * n;
  const num = new Uint16Array(buf, at, n); at += 2 * n;
  return { ...h, P, scale, sermon, num, x: new Int8Array(buf, at, n * k) };
}
function meaningShow() {
  const el = $("ask-meaning");
  if (!el) return;
  el.textContent = meaning ? "" : meaningDl.error ? `Searching by meaning is not available yet (${meaningDl.error}).`
    : meaningDl.total ? `Downloading the meaning search: ${Math.round(meaningDl.got / 1e6)} of ${Math.round(meaningDl.total / 1e6)} MB…` : "";
}
/** The meaning file: from the device, else downloaded (once). */
function meaningLoad() {
  if (meaning) return Promise.resolve(meaning);
  if (!meaningJob) meaningJob = (async () => {
    const url = meaningUrl(), cache = await caches.open(MEANING_CACHE);
    let res = await cache.match(url), blob;
    if (res) blob = await res.blob();
    else {
      meaningDl.error = "";
      res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`the file: ${res.status}`);
      meaningDl.total = +res.headers.get("Content-Length") || 38e6;
      meaningDl.got = 0;
      const parts = [], rd = res.body.getReader();
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        parts.push(value);
        meaningDl.got += value.length;
        meaningShow();
      }
      blob = new Blob(parts);
      await cache.put(url, new Response(blob));
      for (const r of await cache.keys()) if (r.url !== url) await cache.delete(r);  // an older version
    }
    meaning = meaningParse(await blob.arrayBuffer());
    meaningShow();
    return meaning;
  })().catch((e) => { meaningJob = null; meaningDl.error = e.message || String(e); meaningShow(); throw e; });
  return meaningJob;
}
const meaningOnDevice = async () => !!meaning || !!(await (await caches.open(MEANING_CACHE)).match(meaningUrl()));
/** The paragraphs closest in meaning to q (the question's fingerprint): the best `top`, scored 0 (the last) to 1 (the best). */
function meaningSearch(m, q, top = 60) {
  const k = m.k, w = new Float32Array(k);
  for (let i = 0; i < 1024; i++) {  // the question in the same main directions
    const qi = q[i], row = i * k;
    for (let j = 0; j < k; j++) w[j] += qi * m.P[row + j];
  }
  for (let j = 0; j < k; j++) w[j] *= m.scale[j];
  const n = m.n, x = m.x, s = new Float32Array(n);
  for (let i = 0, o = 0; i < n; i++, o += k) {
    let t = 0;
    for (let j = 0; j < k; j++) t += x[o + j] * w[j];
    s[i] = t;
  }
  const best = [];  // the best `top`, kept sorted (fast: most paragraphs are below the last one)
  for (let i = 0; i < n; i++) {
    if (best.length === top && s[i] <= s[best[top - 1]]) continue;
    let at = best.length < top ? best.length : top - 1;
    while (at > 0 && s[best[at - 1]] < s[i]) at--;
    best.splice(at, 0, i);
    if (best.length > top) best.pop();
  }
  const hi = s[best[0]], lo = s[best[best.length - 1]], span = hi - lo || 1;
  return best.map((i) => ({ code: m.codes[m.sermon[i]], n: m.num[i], score: (s[i] - lo) / span }));
}
/** Meaning search for a question: [] while the file is not on the device yet (it is then downloaded meanwhile).
    The precise step (on unless switched off): the best 200 checked against their full fingerprints at the Ask server;
    when that does not answer within 4 seconds, the device's own order. */
const askPreciseOn = () => store.get("askPrecise", true);
let askMeaningLast = null;  // how the last meaning search went (shown under Ask)
async function askMeaning(text) {
  if (!("caches" in window)) return [];
  if (!(await meaningOnDevice())) { meaningLoad().catch(() => {}); return []; }
  const t0 = performance.now();
  const [m, emb] = await Promise.all([meaningLoad(), askPost({ op: "embed", texts: [text] })]);
  const q = emb.vectors && emb.vectors[0];
  if (!q || q.length !== 1024) return [];
  const own = meaningSearch(m, q, 200);
  askMeaningLast = { precise: false, ms: 0, changed: 0 };
  if (!askPreciseOn()) return own.slice(0, 60);
  const t1 = performance.now();
  try {
    const r = await Promise.race([
      askPost({ op: "rerank", vector: q.map((x) => Math.round(x * 1e5) / 1e5), ids: own.map((x) => `${x.code}/${x.n}`) }),
      new Promise((_, no) => setTimeout(() => no(new Error("no answer within 4 s")), 4000))]);
    const ranked = (r.ranked || []).slice(0, 60);
    if (ranked.length < 16) throw new Error("the full fingerprints are not (all) at the server");
    const hi = ranked[0].score, lo = ranked[ranked.length - 1].score, span = hi - lo || 1;
    const out = ranked.map((x) => { const [code, n] = x.id.split("/"); return { code, n: +n, score: (x.score - lo) / span }; });
    const before = new Set(own.slice(0, 16).map((x) => `${x.code}/${x.n}`));
    askMeaningLast = { precise: true, ms: Math.round(performance.now() - t1), total: Math.round(performance.now() - t0),
                       changed: out.slice(0, 16).filter((x) => !before.has(`${x.code}/${x.n}`)).length };
    return out;
  } catch (e) {
    askMeaningLast = { precise: false, error: e.message || String(e) };
    return own.slice(0, 60);
  }
}
function askPreciseShow() {
  const box = $("ask-precise");
  if (!box) return;
  const L = askMeaningLast;
  box.checked = askPreciseOn();
  $("ask-precise-info").textContent = !L ? "" : L.precise ? `last question: ${(L.ms / 1000).toFixed(1)} s, ${L.changed} of the best 16 changed`
    : L.error ? "last question: it did not work, the device's own order was used" : "";
  $("ask-precise-info").title = L && L.error ? L.error : "";
}
/* Questions about the Bible (the choice above the question: Sermons, Bible or Both). The AI names places and words, the app
   looks them up here (a place that does not exist drops out), and the AI answers from those verses only.
   What is SHOWN is this device's own Bible for the question's language, also one added from a file (the HSV). What is SENT is
   always the SV, KJV or LSG: the text of an added Bible never leaves the device, but it is searched here for the words.
   Where an answer has a verse's words, the AI writes [TEXT Johannes 3:16] and the app fills in the shown Bible's text. */
const ASK_SCOPES = {
  sermons: { hint: "Ask about the sermons…", title: "Ask about the sermons",
    text: "The answer comes only from paragraphs found in the sermons, with their sources: tap one to read the paragraph.",
    starters: ["What is the seventh seal?", "What does it mean to be born again?", "Wat wordt er gezegd over het teken?", "Qu'est-ce que le baptême du Saint-Esprit ?"] },
  bible: { hint: "Ask about the Bible…", title: "Ask about the Bible",
    text: "The answer comes only from Bible verses found on this device, with their references: tap one to read the verse.",
    starters: ["Welke teksten gaan over vergeving?", "Wat zegt de Bijbel over de Heilige Geest?", "What does Paul say about grace?", "Que dit la Bible sur la prière ?"] },
  both: { hint: "Ask about the Bible and the sermons…", title: "Ask about the Bible and the sermons",
    text: "The answer has two parts: what the Bible says, and what is preached about it. Tap a reference to read the verse or the paragraph.",
    starters: ["What is the seventh seal?", "Wat is het teken van de profeet Jona?", "What is said about divine healing?", "Que signifie naître de nouveau ?"] },
};
const askScope = () => { const s = store.get("askScope", "sermons"); return ASK_SCOPES[s] ? s : "sermons"; };
/** The verses [[c, v], …] in Bible `to` of verses in Bible `from`, in one chapter. */
function askVersesIn(from, to, b, c, v1, v2) {
  let out = [];
  if (from === to) { for (let v = v1; v <= v2; v++) if ((to.books[b][c - 1] || [])[v - 1]) out.push([c, v]); }
  else out = convertVerses(from, to, b, c, v1, v2);
  return out.filter(([x]) => x === out[0][0]);
}
/** A place as the AI gives it: "John 3:16-18" (the English numbering) → {b, c, v1, v2}, at most 15 verses. */
function askPlaceOf(ref) {
  const r = parsePassage(String(ref).replace(/[-–]\s*\d+\s*:\s*\d+.*$/, "").replace(/:(\d+)\s*,\s*(\d+)$/, (all, a, z) => (+z === +a + 1 ? `:${a}-${z}` : `:${a}`)).replace(/[;,].*$/, ""));
  if (!r) return null;
  if (r.v2 === null && (verseTables.eng[r.b] || []).length === 1 && r.c > 1) return { b: r.b, c: 1, v1: r.c, v2: r.c };  // "Jude 5"
  return { b: r.b, c: r.c, v1: r.v1, v2: Math.min(r.v2 === null ? 999 : r.v2, r.v1 + 14) };
}
/** The verses with these words in a Bible, the best first: rare words count more; a phrase counts as its words together;
    a short verse, and one in a book the AI named (books), a little more. */
function askBibleWords(id, words, books) {
  const ix = indexBible(id), N = ix.text.length, score = new Map();
  for (const t of words) {
    const ws = bibleWords(t);
    if (!ws.length) continue;
    const short = ws.length === 1 && ws[0].length < 4, find = ` ${ws.join(" ")}`, near = [], apart = [];
    ix.text.forEach((x, i) => {
      if (short ? `${x} `.includes(`${find} `) : x.includes(find)) near.push(i);
      else if (ws.length > 1 && ws.every((w) => x.includes(` ${w}`))) apart.push(i);
    });
    for (const [list, part] of [[near, 1], [apart, 0.5]]) {
      if (!list.length || list.length > N * 0.03) continue;  // in very many verses: it says little
      const w = Math.log(N / list.length) * part;
      for (const i of list) score.set(i, (score.get(i) || 0) + w);
    }
  }
  for (const [i, sc] of score) score.set(i, sc * (books.has(ix.at[i][0]) ? 1.2 : 1) / (0.8 + 0.2 * ix.text[i].length / 130));
  return [...score].sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, 80).map(([i, sc]) => ({ at: ix.at[i], score: sc }));
}
/** The Bible passages for a question: [{source (shown), text (sent)}], the AI's places first, then verses found by the words. */
async function askBible(refs, words, lang, max, wide) {
  const read = BIBLES.find((x) => x.lang === lang && BUILT_IN.has(x.id)) || BIBLES.find((x) => BUILT_IN.has(x.id));
  if (!read) throw new Error("Questions about the Bible need the SV, KJV or LSG (on the laptop: Bibles → Download).");
  let own = bibleFor(read.lang) || read;
  const [sent, mine] = await Promise.all([loadBibleData(read.id), loadBibleData(own.id).catch(() => null), loadVerseTables()]);
  if (!mine) own = read;
  const shown = mine || sent;
  const english = { books: Array.from({ length: 66 }, (_, b) => (verseTables.eng[b] || []).map((n) => ({ length: n }))) };  // only its numbering
  const out = [], had = new Set();
  const add = (from, b, c, v1, v2) => {
    const s = askVersesIn(from, sent, b, c, v1, v2), key = ([x, v]) => `${b}.${x}.${v}`;
    if (!s.length || s.every((x) => had.has(key(x)))) return;
    let m = askVersesIn(from, shown, b, c, v1, v2), of = own, books = shown;
    if (!m.length) { m = s; of = read; books = sent; }  // not in the added Bible: as in the SV
    s.forEach((x) => had.add(key(x)));
    const ch = m[0][0], a = m[0][1], z = m[m.length - 1][1];
    const text = s.map(([x, v], i) => `${s.length > 1 ? `${s.length === m.length ? m[i][1] : v} ` : ""}${sent.books[b][x - 1][v - 1]}`).join(" ");
    out.push({ text, source: { kind: "bible", ref: `${bookName(b, of.lang)} ${ch}:${range(a, z)}`, src: of.id, read: read.id, lang: of.lang,
                               b, c: ch, v1: a, v2: z, verses: m.map(([x, v]) => [v, books.books[b][x - 1][v - 1].replace(/\s+/g, " ").trim()]) } });
  };
  const places = refs.flatMap((r) => {  // "Colossians 1:14; 3:13": two places
    const [first, ...more] = String(r).split(";").map((x) => x.trim()), book = (first.match(/^[1-3]?\s*[^\d]+/) || [""])[0];
    return [first, ...more.filter(Boolean).map((x) => (/\p{L}/u.test(x) ? x : book + x))];
  }).map(askPlaceOf).filter(Boolean);
  const books = new Set(places.map((p) => p.b));
  // the words, in the Bible that is sent and in the one that is shown (another translation: other words)
  const found = new Map();
  for (const id of new Set([read.id, own.id])) {
    const list = askBibleWords(id, words, books), best = list.length ? list[0].score : 1;
    for (const x of list) {
      const [b, c, v] = x.at, k = askVersesIn(bibleCache[id], sent, b, c, v, v)[0];
      if (k && x.score > best * 0.3) found.set(`${b}.${k[0]}.${k[1]}`, Math.max(found.get(`${b}.${k[0]}.${k[1]}`) || 0, x.score / best));
    }
  }
  // each next verse of the same book counts a little less: not ten times Leviticus because it comes first
  const inBook = new Map();
  const byWord = [...found].sort((x, y) => y[1] - x[1]).map(([k, sc]) => {
    const at = k.split(".").map(Number), n = inBook.get(at[0]) || 0;
    inBook.set(at[0], n + 1);
    return [at, sc * 0.8 ** n];
  }).sort((x, y) => y[1] - x[1]).map(([at]) => at);
  const room = Math.min(byWord.length, Math.ceil(max / (wide ? 3 : 4)));  // kept free for them
  for (const p of places) {
    if (out.length >= max - room) break;
    add(english, p.b, p.c, p.v1, p.v2);
  }
  const most = wide ? max : Math.min(max, out.length ? out.length + room : max);
  for (const [b, c, v] of byWord) { if (out.length >= most) break; add(sent, b, c, v, v); }
  return out;
}
/** A place in an answer ("Johannes 3:16-18", "Joh 3:16, 18; 4:2") → [{i: which source, v1, v2, text}]; null: not a place. */
function askPlaces(text, sources) {
  const out = [];
  let b = null, c = 0;
  for (const piece of text.split(/[;,]/).map((x) => x.trim()).filter(Boolean)) {
    let m, v1 = 0, v2 = 0;
    if ((m = piece.match(/^([1-3]?\s*[^\d:]+?)\s*(\d+)\s*[:.]\s*(\d+)(?:\s*[-–]\s*(\d+))?$/))) { b = findBook(m[1]); c = +m[2]; v1 = +m[3]; v2 = +m[4] || v1; }
    else if ((m = piece.match(/^(\d+)\s*[:.]\s*(\d+)(?:\s*[-–]\s*(\d+))?$/))) { c = +m[1]; v1 = +m[2]; v2 = +m[3] || v1; }
    else if (c && (m = piece.match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/))) { v1 = +m[1]; v2 = +m[2] || v1; }
    else if ((m = piece.match(/^([1-3]?\s*[^\d:]+?)\s*(\d+)$/))) { b = findBook(m[1]); c = +m[2]; v1 = 1; v2 = 999; }  // a whole chapter
    else return null;
    if (b === null) return null;
    const fits = (s) => s.kind === "bible" && s.b === b && s.c === c;
    let i = sources.findIndex((s) => fits(s) && v1 >= s.v1 && v2 <= s.v2);
    if (i < 0) i = sources.findIndex((s) => fits(s) && v1 <= s.v2 && v2 >= s.v1);
    if (i < 0 && v2 === 999) return null;
    out.push(i < 0 ? { i, text: piece } : { i, v1: Math.max(v1, sources[i].v1), v2: Math.min(v2, sources[i].v2) });
  }
  return out.length ? out : null;
}
const askPlaceLabel = (s, p) => `${bookName(s.b, s.lang)} ${s.c}:${range(p.v1, p.v2)}`;
const askPlaceVerses = (s, p) => s.verses.filter(([v]) => v >= p.v1 && v <= p.v2);
/** [TEXT Johannes 3:16], without quotation marks around it or the same reference once more after it. */
const ASK_TEXT = /["“”„«]?\[TEXT:?\s+([^\]\n]+)\]["“”»]?(?:[ \t]*\[\1\])?/gi;
/** An answer as plain text, with the verses filled in (Copy, ＋ Add as note). */
const askFilled = (x) => x.text.replace(ASK_TEXT, (all, ref) => {
  const ps = askPlaces(ref, x.sources);
  if (!ps || ps.some((p) => p.i < 0)) return ref;
  return ps.map((p) => { const s = x.sources[p.i]; return `“${askPlaceVerses(s, p).map((v) => v[1]).join(" ")}” (${askPlaceLabel(s, p)}, ${s.src})`; }).join(" ");
});
/** What goes along of an earlier answer with a follow-up question: only what the AI wrote itself (no verse of the shown Bible). */
const askSaid = (t) => t.text.replace(/\s*\[[^\]]*¶[^\]]*\]/g, "").replace(/\[(?:TEXT:?\s+)?([^\]\n]*\d)\]/gi, "($1)");
/** The place of a source in the Bible that is open (which may count its verses differently). */
async function askOpenPlace(s) {
  if (s.src !== state.bibleId) {
    try {
      const [from] = await Promise.all([loadBibleData(s.src), loadVerseTables()]);
      const at = askVersesIn(from, state.bible, s.b, s.c, s.v1, s.v2);
      if (at.length) return { b: s.b, c: at[0][0], v1: at[0][1], v2: at[at.length - 1][1] };
    } catch { /* that Bible is gone: the same numbers */ }
  }
  return { b: s.b, c: s.c, v1: s.v1, v2: s.v2 };
}
const askAdd = async (s) => addItem(s.kind === "bible" ? { kind: "bible", ...await askOpenPlace(s) }
  : { kind: "sermon", code: s.code, v1: s.n, v2: s.n, lang: s.lang });
const askKey = (s) => (s.kind === "bible" ? `${s.src}/${s.b}.${s.c}.${s.v1}-${s.v2}` : `${s.code}/${s.n}`);
const askVerseHtml = (verses) => (verses.length > 1 ? verses.map(([v, t]) => `<sup>${v}</sup> ${esc(t)}`).join(" ") : esc((verses[0] || [0, ""])[1]));

/** The answer as html: paragraphs, **bold**, and [47-0412 ¶14] as numbered citations (the number of the source). */
/** References as [47-0412 ¶14]: some models write them as 【47-0412 ¶14】 (and other brackets). */
const askBrackets = (text) => String(text || "").replace(/[【〔［]([^】〕］\n]*¶[^】〕］\n]*)[】〕］]/g, "[$1]");
function askHtml(answer, sources, scope = "sermons") {
  const idx = new Map(sources.map((s, i) => [`${String(s.code).toUpperCase()}/${s.n}`, i]));
  if (scope !== "sermons") {  // the verses' own words, and headings on a line of their own
    answer = answer.replace(ASK_TEXT, "[TEXT $1]").replace(/^#{1,4}\s*(?:\*\*)?(.+?)(?:\*\*)?\s*$/gm, "**$1**")
      .replace(/^(\*\*[^*\n]+\*\*:?)[ \t]*$/gm, "\n\n$1\n\n").trim();
  }
  const places = (all, inner) => {
    const words = inner.match(/^TEXT:?\s+(.*)$/i), ps = askPlaces(words ? words[1] : inner, sources);
    if (!ps) return words ? words[1] : all;
    return ps.map((p) => {
      if (p.i < 0) return `<span class="ask-bad" title="Not one of the verses found: check it">${p.text}</span>`;
      const s = sources[p.i], cite = `<button class="cite" data-i="${p.i}" title="${esc(s.ref)}">${esc(askPlaceLabel(s, p))}</button>`;
      return words ? `<span class="ask-verse">${askVerseHtml(askPlaceVerses(s, p))} ${cite}</span>` : cite;
    }).join("");
  };
  return esc(askBrackets(answer)).split(/\n{2,}/).map((p) => (scope !== "sermons" && /^\*\*[^*]+\*\*:?$/.test(p)
    ? `<h4>${p.replace(/\*\*/g, "")}</h4>` : `<p>${(scope === "sermons" ? p : p.replace(/\[([^\][]*\d)\]/g, (all, inner) => (/\d{2}-\d{4}|CAB-\d/i.test(inner) ? all : places(all, inner))))
    .replace(/\n/g, "<br>").replace(/(?:<br>)?\s*(<span class="ask-verse">.*?<\/span>)\s*(?:<br>)?/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\[([^\]]*(?:\d{2}-\d{4}|CAB-\d+)[^\]]*)\]/gi, (all, inner) => {
      const refs = [...inner.matchAll(/(\d{2}-\d{4}[A-Za-z]?|CAB-\d+)\s*¶\s*(\d+)/gi)];
      if (!refs.length) return all;
      return refs.map(([m, code, n]) => {
        const i = idx.get(`${code.toUpperCase()}/${n}`);
        return i == null ? `<span class="ask-bad" title="Not one of the paragraphs found: check it">${m}</span>`
                         : `<button class="cite" data-i="${i}" title="${sources[i].ref}">${esc(sources[i].title || sources[i].code)} ¶${sources[i].n}</button>`;
      }).join("");
    })}</p>`)).join("");
}
/** A paragraph or verse from an answer: it opens in the Sermons or Bible tab (the Ask tab keeps the chat: tap Ask to go back). */
async function askOpen(s) {
  askPopClose();
  setMode("browse");
  if (s.kind === "bible") {
    const p = await askOpenPlace(s);
    if ($("bible-search").value) { setField("bible-search", ""); onBibleSearch(); }
    setTab("bible");
    return openChapter(p.b, p.c, { start: p.v1, end: p.v2 });
  }
  setTab("sermons");
  await openSermon(s.code, s.n, s.lang);
}
/* The chat shown, and earlier chats (this device, the last 15; the paragraphs' texts shortened). */
let askChat = null;      // {id, turns: [{question, text, sources, followups, model}]}
let askPending = null;   // {question, status, error}: the question being answered
const askChats = () => store.get("askChats", []);
function askSaveChat() {
  if (!askChat || !askChat.turns.length) return;
  const slim = { id: askChat.id, t: Date.now(), turns: askChat.turns.map((x) => ({ question: x.question, text: x.text, followups: x.followups || [], model: x.model || "", took: x.took, ...(x.scope && x.scope !== "sermons" ? { scope: x.scope } : {}),
    sources: x.sources.map((s) => (s.kind === "bible" ? s : slimSource(s))) })) };
  function slimSource({ ref, code, n, lang, title, text }) { return { ref, code, n, lang, title, text: String(text || "").slice(0, 500) }; }
  // the last 30 chats; fewer when the device's storage for the app is full (the oldest go first)
  const all = [slim, ...askChats().filter((c) => c.id !== slim.id)].slice(0, 30);
  for (let n = all.length; n >= 1; n = n > 5 ? n - 5 : n - 1) {
    try { localStorage.setItem("bp.askChats", JSON.stringify(all.slice(0, n))); return; } catch { /* full: fewer */ }
  }
}
const askNoteHtml = (x) => [`<div><b>${esc(x.question)}</b></div>`,
  ...askFilled(x).split(/\n{2,}/).map((p) => `<div>${esc(p).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>")}</div>`)].join("");

/* The popup of a citation: the paragraph (as found), Open and ＋ list. A tap (or click) shows it, a second one closes it;
   with a mouse it also shows while the pointer rests on the reference (a click then keeps it open). */
const askMouse = matchMedia("(hover: hover) and (pointer: fine)");
let askHoverTimer = 0;
function askPopClose() { clearTimeout(askHoverTimer); const p = document.querySelector(".ask-pop"); if (p) p.remove(); }
function askHoverEnd() {
  clearTimeout(askHoverTimer);
  askHoverTimer = setTimeout(() => { const p = document.querySelector(".ask-pop"); if (p && !p.dataset.pinned && !p.matches(":hover")) p.remove(); }, 300);
}
function askHover(btn, s, i) {
  btn.addEventListener("mouseenter", () => {
    if (!askMouse.matches) return;
    clearTimeout(askHoverTimer);
    askHoverTimer = setTimeout(() => askCite(btn, s, i, true), 250);
  });
  btn.addEventListener("mouseleave", () => { if (askMouse.matches) askHoverEnd(); });
}
function askCite(btn, s, i, hover = false) {
  const had = document.querySelector(`.ask-pop[data-for="${askKey(s)}"]`);
  if (had) {
    if (hover) return;
    if (!had.dataset.pinned && askMouse.matches) { had.dataset.pinned = "1"; return; }  // shown by the mouse: a click keeps it
    askPopClose();  // a second tap closes it
    return;
  }
  askPopClose();
  const pop = el("div", "ask-pop");
  pop.dataset.for = askKey(s);
  if (!hover) pop.dataset.pinned = "1";
  pop.addEventListener("mouseenter", () => clearTimeout(askHoverTimer));
  pop.addEventListener("mouseleave", askHoverEnd);
  pop.innerHTML = s.kind === "bible" ? `<div class="ask-pop-head"><b>${esc(s.ref)}</b><span class="name"></span><span class="tag">${esc(s.src)}</span></div>
    <div class="ask-pop-text">${askVerseHtml(s.verses)}</div>` : `<div class="ask-pop-head"><b>${esc(s.title || s.code)} ¶${s.n}</b>
    <span class="name">${s.code}</span><span class="tag">${langTag(s.lang)}</span></div>
    <div class="ask-pop-text">${esc(s.text || "")}${(s.text || "").length >= 500 ? "…" : ""}</div>`;
  const bar = el("div", "ask-bar"), open = el("button", "primary small", s.kind === "bible" ? "Open in the Bible" : "Open paragraph"), add = el("button", "ghost small", "＋ Add to list");
  open.onclick = () => askOpen(s);
  add.onclick = () => { askAdd(s); askPopClose(); };
  bar.append(open, add);
  pop.append(bar);
  document.body.append(pop);
  const r = btn.getBoundingClientRect(), w = Math.min(440, innerWidth - 16);
  pop.style.width = `${w}px`;
  pop.style.left = `${Math.max(8, Math.min(r.left - 20, innerWidth - w - 8))}px`;
  const below = r.bottom + 6, h = pop.offsetHeight;
  pop.style.top = `${below + h < innerHeight - 8 ? below : Math.max(8, r.top - h - 6)}px`;
}
document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".ask-pop, .cite")) askPopClose(); });

function askTurnEl(x, last) {
  const wrap = el("div", "ask-turn");
  wrap.append(el("div", "ask-user", x.question));
  const card = el("div", "ask-card");
  const a = el("div", "ask-a");
  a.innerHTML = askHtml(x.text, x.sources, x.scope);
  for (const b of a.querySelectorAll(".cite")) {
    b.onclick = () => askCite(b, x.sources[+b.dataset.i], +b.dataset.i);
    askHover(b, x.sources[+b.dataset.i], +b.dataset.i);
  }
  const bar = el("div", "ask-bar");
  const copy = el("button", "ghost small", "Copy"), add = el("button", "ghost small", "＋ Add as note");
  copy.onclick = () => navigator.clipboard.writeText(`${x.question}\n\n${askFilled(x)}`).then(() => toast("Copied"), () => toast("Could not copy"));
  add.title = "The question and the answer as a note in the list (with its references)";
  add.onclick = () => addItem({ kind: "note", text: askNoteHtml(x) });
  bar.append(copy, add);
  const src = el("details", "ask-src");
  const sec = (ms) => `${(ms / 1000).toFixed(1)} s`;
  const took = x.took && x.took.answer ? ` · ${sec(x.took.terms + x.took.search + x.took.answer)} (search words ${sec(x.took.terms)}, searching ${sec(x.took.search)}, answer ${sec(x.took.answer)})` : "";
  src.append(el("summary", "", `Sources · ${x.sources.length}${x.model ? ` · answered by ${x.model}` : ""}${took}`));
  const verse = x.sources.find((s) => s.kind === "bible");
  if (verse && verse.src !== verse.read) src.append(el("p", "hint", `The verses are shown from the ${verse.src} on this device. The AI read them in the ${verse.read}.`));
  x.sources.forEach((s, i) => {
    const row = el("div", "ask-src-row");
    row.innerHTML = s.kind === "bible" ? `<a class="ask-ref name">${esc(s.ref)}</a><span class="tag">${esc(s.src)}</span>` : `<a class="ask-ref name">${esc(s.title || s.code)} ¶${s.n}</a>
      <span class="code">${s.code}</span><span class="tag">${langTag(s.lang)}</span>`;
    row.querySelector(".ask-ref").onclick = () => askOpen(s);
    askHover(row.querySelector(".ask-ref"), s, i);
    const plus = el("button", "ghost small ask-add", "＋");
    plus.title = s.kind === "bible" ? "Add this passage to the list" : "Add this paragraph to the list";
    plus.onclick = () => askAdd(s);
    row.append(plus);
    src.append(row);
  });
  card.append(a, bar, src);
  wrap.append(card);
  if (last && !askPending && (x.followups || []).length) {
    const f = el("div", "ask-chips");
    for (const q of x.followups) { const c = el("button", "chip", q); c.onclick = () => askQuestion(q); f.append(c); }
    wrap.append(f);
  }
  return wrap;
}
/** The choice above the question: Sermons, Bible or Both. */
function renderAskScope() {
  const scope = askScope();
  for (const b of $("ask-scope").querySelectorAll("button")) {
    b.classList.toggle("active", b.dataset.scope === scope);
    b.setAttribute("aria-pressed", b.dataset.scope === scope);
  }
  $("ask-q").placeholder = ASK_SCOPES[scope].hint;
  for (const id of ["ask-precise-box", "ask-precise-info"]) $(id).classList.toggle("hidden", scope === "bible");  // about the sermons
}
/** Without a connection: said above the question, and what asks is grey. Earlier chats and typing go on. */
function renderAskNet() {
  const off = !navigator.onLine;
  $("ask-offline").classList.toggle("hidden", !off);
  for (const b of $("ask-pane").querySelectorAll("#ask-go, .chip, .ask-again")) b.disabled = off;
}
function renderAsk() {
  askPopClose();
  renderAskScope();
  const ready = !!store.get("askCode", "");
  $("ask-code-box").classList.toggle("hidden", ready);
  $("ask-form").classList.toggle("hidden", !ready);
  $("ask-scope").classList.toggle("hidden", !ready);
  $("ask-new").disabled = !(askChat && askChat.turns.length) && !askPending;
  renderAskChats($("ask-side-list"));
  const out = $("ask-out");
  out.innerHTML = "";
  const turns = askChat ? askChat.turns : [];
  if (!turns.length && !askPending) {
    const w = el("div", "ask-welcome"), about = ASK_SCOPES[askScope()];
    w.innerHTML = `<h3>${about.title}</h3><p class="hint">Ask in your own words, in Dutch, English or French. ${about.text}
      Ask a follow-up question in the same chat.</p>`;
    const chips = el("div", "ask-chips");
    for (const q of about.starters) { const c = el("button", "chip", q); c.onclick = () => askQuestion(q); chips.append(c); }
    w.append(chips);
    out.append(w);
  }
  turns.forEach((x, i) => out.append(askTurnEl(x, i === turns.length - 1)));
  if (askPending) {
    const wrap = el("div", "ask-turn");
    wrap.append(el("div", "ask-user", askPending.question));
    const card = el("div", "ask-card");
    if (askPending.error) {
      card.append(el("p", "ask-err", askPending.error));
      const bar = el("div", "ask-bar"), again = el("button", "ghost small ask-again", "Try again"), drop = el("button", "ghost small", "Dismiss");
      const q = askPending.question;
      const scope = askPending.scope;
      again.onclick = () => { askPending = null; askQuestion(q, scope); };
      drop.onclick = () => { askPending = null; $("ask-q").value = q; renderAsk(); };
      bar.append(again, drop);
      card.append(bar);
    } else card.append(el("div", "ask-wait", askPending.status));
    wrap.append(card);
    out.append(wrap);
  }
  renderAskNet();
}
/** The last question at the top of the view (like a chat). */
function askScroll() {
  const out = $("ask-out"), t = out.querySelector(".ask-turn:last-child");
  out.scrollTop = t ? t.offsetTop - out.offsetTop - 6 : 0;
}
async function askQuestion(qIn, scope = askScope()) {
  const question = (typeof qIn === "string" ? qIn : $("ask-q").value).trim();
  if (!question || (askPending && !askPending.error)) return;
  if (!store.get("askCode", "")) { renderAsk(); return toast("First enter the access code."); }
  if (!navigator.onLine) return toast("No internet: asking doesn't work now.");
  if (!askChat) askChat = { id: Date.now().toString(36), turns: [] };
  $("ask-q").value = "";
  askGrow();
  askPending = { question, scope, status: "Choosing what to search for…" };
  const step = (s) => { askPending.status = s; renderAsk(); askScroll(); };
  step(askPending.status);
  // the last questions and answers of this chat: for a follow-up question ("what does he mean by that?")
  // (the server uses the last 4, each answer up to 4,000 characters; with Groq's free plan 2 and 1,200)
  const history = askChat.turns.slice(-4).map((t) => ({ q: t.question, a: askSaid(t).slice(0, 4000) }));
  const t0 = performance.now(), took = {};
  try {
    const langs = SERMON_LANGS.slice(0, 3);  // the languages searched (this device's sermon languages)
    // meaning search alongside (a follow-up question with the one before it: "what does he mean by that?")
    const byMeaning = scope === "bible" ? [] : askMeaning(history.length ? `${history[history.length - 1].q}\n${question}` : question)
      .catch((e) => { console.warn("Ask: meaning search:", e); return []; });
    const got = await askPost({ op: "terms", scope, question, langs, history });
    if (scope !== "sermons" && got.scope !== scope) {
      throw new Error("The Ask server does not know questions about the Bible yet: paste the new worker.js at Cloudflare (ask-server/SETUP.md). Questions about the sermons work as before.");
    }
    took.terms = performance.now() - t0;
    const terms = got.terms || {};
    if (langs.includes(got.lang)) langs.sort((x, y) => (y === got.lang) - (x === got.lang));  // the question's language first
    const own = askOwnWords(question), wide = ["list", "quotes", "overview"].includes(got.kind);
    let verses = [], looked = [];
    if (scope !== "sermons") {
      const lang = got.lang === "fra" ? "fr" : NAMES[got.lang] ? got.lang : got.lang ? "en" : bibleLang();
      looked = (got.bible || []).length ? got.bible : own;
      step(`Searching the Bible: ${[...(got.refs || []).slice(0, 4), ...looked].join(", ")}…`);
      verses = await askBible(got.refs || [], looked, lang, Math.min(+got.maxBible || 20, 60), wide);
    }
    if (scope === "bible") for (const l of langs) terms[l] = [];
    else if (!langs.some((l) => (terms[l] || []).length)) {  // the AI gave no search words: the question's own words, in every language
      if (got.raw) console.warn("Ask: no search words from the AI:", got.raw);
      for (const l of langs) terms[l] = own;
    } else terms[langs[0]] = [...new Set([...(terms[langs[0]] || []), ...own])];  // and its own words, in its language
    const shown = [...new Set(langs.flatMap((l) => terms[l] || []))];
    const here = langs.filter((l) => isComplete(l));
    if (scope !== "bible") step(`Searching the sermons${here.length ? ` (${here.map(langTag).join(", ")}: every paragraph, on this device)` : ""}: ${shown.join(", ")}…`);
    // a list, quotes or an overview: more paragraphs (the server may use fewer: Groq's free plan 8)
    const most = +got.maxSources || (wide ? ASK_WIDE : ASK_MAX);  // what the server reads (a few more: some may lack a text)
    const sources = scope === "bible" ? [] : await askSources(terms, langs, await byMeaning, Math.min(wide ? ASK_WIDE : ASK_MAX, Math.max(most, 8)));
    took.search = performance.now() - t0 - took.terms;
    askPreciseShow();
    const where = { sermons: "the sermons", bible: "the Bible", both: "the Bible and the sermons" }[scope];
    if (!sources.length && !verses.length) throw new Error(`Nothing was found in ${where} for: ${[...new Set([...looked, ...shown])].map((w) => `“${w}”`).join(", ") || "(no search words)"}. Try other words.`);
    step(`Reading ${[verses.length && `${verses.length} Bible passages`, sources.length && `${sources.length} paragraphs`].filter(Boolean).join(" and ")} and writing the answer…`);
    const { answer, used, usedBible, followups, model } = await askPost({ op: "answer", scope, question, history, lang: got.lang, wide,
      ...(scope === "sermons" ? {} : { bible: verses.map((x) => ({ ref: x.source.ref, text: x.text })) }),
      sources: sources.map(({ ref, title, text }) => ({ ref, title, text })) });
    askChat.turns.push({ question, text: askBrackets(answer), scope,  // the server may use only the best ones
                         sources: [...verses.slice(0, usedBible ?? verses.length).map((x) => x.source), ...sources.slice(0, used || sources.length)],
                         followups: Array.isArray(followups) ? followups.filter((f) => typeof f === "string").slice(0, 3) : [],
                         model: typeof model === "string" ? model.slice(0, 80) : "",
                         took: { ...took, answer: performance.now() - t0 - took.terms - took.search } });
    askPending = null;
    askSaveChat();
  } catch (e) {
    askPending.error = e.message || String(e);
  }
  renderAsk();
  askScroll();
}
function askGrow() { const t = $("ask-q"); t.style.height = "auto"; t.style.height = `${Math.min(t.scrollHeight + 2, 140)}px`; }
function renderAskChats(box = $("ask-chats")) {
  box.innerHTML = "";
  const list = askChats();
  if (!list.length) box.append(el("p", "hint", "No earlier chats on this device yet."));
  for (const c of list) {
    const row = el("div", "ask-chat-row");
    if (askChat && askChat.id === c.id) row.classList.add("active");
    const q = el("a", "ask-chat-q", c.turns[0].question);
    q.title = c.turns[0].question;
    q.onclick = () => { askChat = JSON.parse(JSON.stringify(c)); askPending = null; $("ask-chats").classList.add("hidden"); renderAsk(); askScroll(); };
    const n = c.turns.length > 1 ? ` · ${c.turns.length} questions` : "";
    const del = el("button", "ghost small", "✕");
    del.title = "Forget this chat";
    del.onclick = () => {
      store.set("askChats", askChats().filter((y) => y.id !== c.id));
      if (askChat && askChat.id === c.id) askChat = null;
      renderAsk();
      if (box.id === "ask-chats") renderAskChats();
    };
    row.append(q, el("span", "when", new Date(c.t).toLocaleDateString() + n), del);
    box.append(row);
  }
}
function initAsk() {
  { // earlier questions (1.45) become chats
    const old = store.get("askHistory", null);
    if (Array.isArray(old) && old.length && !askChats().length) {
      store.set("askChats", old.slice(0, 15).map((h, i) => ({ id: `old${i}`, t: h.t, turns: [{ question: h.question, text: h.text, followups: [], sources: h.sources || [] }] })));
    }
    try { localStorage.removeItem("bp.askHistory"); } catch { }
  }
  $("ask-go").onclick = () => askQuestion();
  addEventListener("offline", renderAskNet);
  addEventListener("online", () => { renderAskNet(); if (state.tab === "ask") { askUsageAt = 0; askUsageRefresh(); } });
  for (const b of $("ask-scope").querySelectorAll("button")) b.onclick = () => {
    store.set("askScope", b.dataset.scope);
    if (askPending || (askChat && askChat.turns.length)) renderAskScope(); else renderAsk();  // the examples go along
  };
  $("ask-q").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); askQuestion(); } });
  $("ask-q").addEventListener("input", askGrow);
  $("ask-code-ok").onclick = () => {
    const v = $("ask-code").value.trim();
    if (!v) return;
    store.set("askCode", v);
    $("ask-code").value = "";
    renderAsk();
    $("ask-q").focus();
  };
  $("ask-recode").onclick = (e) => { e.preventDefault(); $("ask-code-box").classList.toggle("hidden"); };
  $("ask-precise").onchange = () => {  // to compare: the same question with and without the precise step
    store.set("askPrecise", $("ask-precise").checked);
    askMeaningLast = null;
    askPreciseShow();
    toast(askPreciseOn() ? "Precise meaning search on: the best 200 are checked at the Ask server (about a second)."
      : "Precise meaning search off: the device's own order (a little faster, slightly less precise).");
  };
  $("ask-model").onchange = () => {
    const sel = $("ask-model");
    store.set("askModel", sel.value);
    askUsageAt = 0;
    askUsageRefresh();  // the bar or the costs of this model
    toast(`Questions now go to ${sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : sel.value}.`);
  };
  renderAskModels();
  $("ask-new").onclick = () => { askChat = null; askPending = null; $("ask-chats").classList.add("hidden"); renderAsk(); $("ask-q").focus(); };
  $("ask-chats-btn").onclick = () => { const b = $("ask-chats"); b.classList.toggle("hidden"); if (!b.classList.contains("hidden")) renderAskChats(); };
  $("ask-out").addEventListener("scroll", askPopClose, { passive: true });
  $("ask-nb").href = NOTEBOOK_URL;
  renderAsk();
  renderAskUsage();
  $("ask-meter").onclick = () => { askUsageAt = 0; askUsageRefresh(); toast($("ask-usage").textContent); };
}
/** Where each part of the help goes on in the manual. */
const HELP_MANUAL = { "Getting started": "m-screen", "Finding Bible verses": "m-bible-search", "Adding a Bible (e.g. the HSV)": "m-safe", "Sermon quotes": "m-sermons",
  "Making a list": "m-select", "Formatting the text on the screen": "m-format", "Notes": "m-notes", "Ask (AI, beta)": "m-ask", "Export: Word, PDF and slides": "m-lists",
  "Getting the list to the laptop": "m-present", "Keeping your notes safe": "m-safe", "Syncing your iPad, laptop and phone": "m-laptop-sync" };
/* The manual, in the app (docs/manual, made by tools/build_web_manual.py). It fills the screen, with a search of its own: an app on
   the Home Screen has no Find on page. The place where it was closed is kept until the app closes. */
let manualAt = 0;
function openManual(anchor = "") {
  if ($("manual")) return;
  blog(`manual opened${anchor ? ` (${anchor})` : ""}`);
  const box = el("div", "manual");
  box.id = "manual";
  box.innerHTML = `<div class="manual-bar"><b>Manual</b><button class="ghost small" id="man-top">Contents</button>
      <input id="man-find" type="search" placeholder="Search the manual…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
      <span id="man-count"></span><button class="ghost small" id="man-prev" aria-label="Previous result" disabled>‹</button><button class="ghost small" id="man-next" aria-label="Next result" disabled>›</button>
      <button class="primary small" id="man-close">Close</button></div>
    <p class="manual-wait" id="man-wait">Opening the manual…</p><iframe id="man-page" title="Manual"></iframe>`;
  document.body.append(box);
  const page = $("man-page"), find = $("man-find");
  let hits = [], at = -1;
  const doc = () => page.contentDocument, ready = () => !!(doc() && doc().getElementById("contents"));
  const go = (id) => { const t = ready() && doc().getElementById(id); if (t) t.scrollIntoView({ block: "start" }); };
  const close = () => {
    if (ready()) manualAt = page.contentWindow.scrollY;
    removeEventListener("keydown", keys, true);
    box.remove();
    blog("manual closed");
  };
  const keys = (e) => {  // while it is open, no key does anything to the app behind it
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "f") { e.preventDefault(); find.focus(); find.select(); }
    e.stopPropagation();
  };
  const show = (k) => {
    for (const h of doc().querySelectorAll(".hit")) h.classList.remove("hit");
    at = hits.length ? (k + hits.length) % hits.length : -1;
    if (at >= 0) { hits[at].classList.add("hit"); hits[at].scrollIntoView({ block: "center" }); }
    $("man-count").textContent = find.value.trim().length < 2 ? "" : hits.length ? `${at + 1} of ${hits.length}` : "Not found";
    $("man-prev").disabled = $("man-next").disabled = hits.length < 2;
  };
  const search = () => {
    if (!ready()) return;
    const plain = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").toLowerCase(), q = plain(find.value.trim());
    // the smallest pieces of text with all of it; in the headings first, the release notes last
    const all = q.length < 2 ? [] : [...doc().querySelectorAll("h2, h3, h4, p, li, td, th, .tip, .note")].filter((x) => !x.closest("nav") && !x.querySelector("p, li") && plain(x.textContent).includes(q));
    const rank = (x) => (/^H/.test(x.tagName) && !x.closest(".rel") ? 0 : x.closest(".rel") ? 2 : 1);
    hits = all.map((x, i) => [rank(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
    show(0);
  };
  let timer = 0;
  find.oninput = () => { clearTimeout(timer); timer = setTimeout(search, 200); };
  find.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); if (hits.length) show(at + (e.shiftKey ? -1 : 1)); } };
  $("man-prev").onclick = () => show(at - 1);
  $("man-next").onclick = () => show(at + 1);
  $("man-top").onclick = () => go("contents");
  $("man-close").onclick = close;
  addEventListener("keydown", keys, true);
  page.onload = () => {
    if (!ready()) { $("man-wait").textContent = "The manual is not on this device yet. Open it once with internet; after that it also works without."; page.remove(); return; }
    $("man-wait").remove();
    page.contentWindow.addEventListener("keydown", keys, true);
    if (anchor) go(anchor); else page.contentWindow.scrollTo(0, manualAt);
  };
  page.src = "manual/index.html";
}
/** Keeps the manual on this device for when there is no internet: what is new of it, in the background. */
async function keepManual() {
  if (!("caches" in window) || !navigator.onLine) return;  // no Cache Storage on the laptop's page (http)
  try {
    const cache = await caches.open("bp-manual"), res = await fetch("manual/index.html", { cache: "no-cache" });
    if (!res.ok) return;
    const page = new URL("manual/index.html", location.href), html = await res.clone().text();
    const want = new Set([...html.matchAll(/src="(img\/[^"]+)"/g)].map((m) => new URL(m[1], page).href));
    let added = 0;
    for (const url of want) {
      if (await cache.match(url)) continue;
      const r = await fetch(url);
      if (r.ok) { await cache.put(url, r); added++; }
    }
    await cache.put(page.href, res);  // last: the page never gets ahead of its pictures
    for (const k of await cache.keys()) if (k.url !== page.href && !want.has(k.url)) await cache.delete(k);
    if (added) blog(`manual kept on this device (${added} new pictures)`);
  } catch (e) { blog(`manual not kept: ${(e && e.message) || e}`); }  // tried again at the next start
}
function showHelp() {
  showDialog(`<h2>Help</h2><button class="manual-open" id="h-manual"><b>Open the manual</b><span>Everything step by step, with pictures, for the iPad and the laptop</span></button>
    <div class="help" id="help"></div>
    <div class="buttons"><button id="h-close" class="primary">Close</button></div>`, (d) => {
    d.classList.add("wide");
    const box = d.querySelector("#help");
    for (const [title, html, need] of HELP) {
      if (need === "sync" && !syncUrl()) continue;
      const sec = el("details");
      const sum = el("summary", "", title);
      const body = el("div", "help-body");
      body.innerHTML = html;
      if (HELP_MANUAL[title]) {
        const more = el("button", "link-btn manual-more", "More in the manual ›");
        more.onclick = () => openManual(HELP_MANUAL[title]);
        body.append(more);
      }
      sec.append(sum, body);
      sec.addEventListener("toggle", () => {  // the animations load only when their part is opened
        if (sec.open) for (const img of body.querySelectorAll("img[data-src]")) { img.src = img.dataset.src; img.removeAttribute("data-src"); }
      });
      box.append(sec);
    }
    const ver = el("p", "hint app-version", `Bible Present Notetaker ${appVersion()}` +
      (conn.info && conn.info.version ? ` · laptop: Bible Present ${conn.info.version}` : ""));
    box.after(ver);
    const lines = loadLog().length;
    if (conn.info || lines) {  // presenting: the log, for when something went wrong
      const row = el("p", "hint log-row", `Log of presenting: ${lines} line${lines === 1 ? "" : "s"} `);
      const dl = el("button", "ghost small", "Download log");
      dl.onclick = downloadLog;
      row.append(dl);
      if (conn.info) {
        const send = el("button", "ghost small", "Send to laptop");
        send.onclick = sendLogToLaptop;
        row.append(" ", send);
      }
      const det = el("label", "log-detail");
      const box = el("input");
      box.type = "checkbox";
      box.checked = logDetail();
      box.onchange = () => { store.set("logDetail", box.checked); blog(`detailed log: ${box.checked ? "on" : "off"}`); };
      det.append(box, " Detailed (every touch)");
      row.append(" ", det);
      ver.after(row);
    }
    d.querySelector("#h-manual").onclick = () => openManual();
    d.querySelector("#h-close").onclick = closeDialog;
  });
}
/** This app's version: the ?v= of the script (raised with every published version). */
function appVersion() {
  const s = document.querySelector('script[src*="app.js"]');
  return (s && new URL(s.src, location.href).searchParams.get("v")) || "";
}
/** Drag an item by its grip. The item lifts and follows the finger (it is only moved visually,
    so iPadOS keeps tracking the finger); the other items glide out of the way; on release it
    settles into its new place. Near the top/bottom edge the list scrolls along. */
let dragging = false, dragEnd = null, dragPointer = { id: null, last: 0 };
function startDrag(e, li, grip, onDrop) {
  if (dragging && dragEnd) dragEnd();  // a drag whose finger was lost: ended now, not stuck for ever
  if (dragging) return;
  e.preventDefault();
  dragging = true;
  dragPointer = { id: e.pointerId, last: Date.now() };
  try { grip.setPointerCapture(e.pointerId); } catch { /* the drag works without it */ }
  const ul = $("list-items");
  const items = [...ul.children];
  const from = items.indexOf(li);
  // positions inside the list (independent of scrolling and of the transforms we set)
  const tops = items.map((x) => x.offsetTop);
  const heights = items.map((x) => x.offsetHeight);
  const step = from + 1 < items.length ? tops[from + 1] - tops[from] : heights[from] + 4;
  const startY = e.clientY, startScroll = ul.scrollTop;
  let lastY = startY, to = from, frame = 0;
  ul.classList.add("sorting");
  li.classList.add("dragging");

  const offset = () => lastY - startY + (ul.scrollTop - startScroll);
  const render = () => {
    frame = 0;
    const dy = offset();
    li.style.transform = `translateY(${dy}px) scale(1.02)`;
    const center = tops[from] + heights[from] / 2 + dy;
    to = 0;
    items.forEach((x, i) => { if (i !== from && tops[i] + heights[i] / 2 < center) to++; });
    items.forEach((x, i) => {
      if (i === from) return;
      const shift = from < to && i > from && i <= to ? -step : from > to && i >= to && i < from ? step : 0;
      x.style.transform = shift ? `translateY(${shift}px)` : "";
    });
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
  // near the top or bottom the list scrolls along: slowly at the start of the edge zone, faster deeper in
  let scroller = 0, lastT = 0, carry = 0;
  const autoScroll = (t) => {
    const dt = lastT ? Math.min(50, t - lastT) : 16;
    lastT = t;
    const r = ul.getBoundingClientRect(), zone = Math.min(90, r.height / 4);
    const depth = lastY < r.top + zone ? lastY - (r.top + zone) : lastY > r.bottom - zone ? lastY - (r.bottom - zone) : 0;
    if (depth) {
      const speed = Math.min(1.6, 0.12 + (Math.abs(depth) / zone) * 0.9);  // px per ms
      carry += Math.sign(depth) * speed * dt;
      const whole = Math.trunc(carry);
      if (whole) {
        carry -= whole;
        const before = ul.scrollTop;
        ul.scrollTop = before + whole;
        if (ul.scrollTop !== before) schedule();
      }
    } else carry = 0;
    scroller = requestAnimationFrame(autoScroll);
  };
  scroller = requestAnimationFrame(autoScroll);
  const move = (ev) => { if (ev.pointerId === e.pointerId) { lastY = ev.clientY; dragPointer.last = Date.now(); schedule(); } };
  const hidden = () => { if (document.visibilityState === "hidden") end(); };
  let ended = false;
  const end = (ev) => {
    if (ev && ev.pointerId !== undefined && ev.pointerId !== e.pointerId) return;
    if (ended) return;
    ended = true;
    dragEnd = null;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    grip.removeEventListener("lostpointercapture", end);
    document.removeEventListener("visibilitychange", hidden);
    cancelAnimationFrame(scroller);
    cancelAnimationFrame(frame);
    render();
    // settle: glide into the new slot, then rebuild the list in the new order
    const target = to === from ? 0 : (tops[to] - tops[from]) + (to > from ? heights[to] - heights[from] : 0);
    li.style.transition = "transform .18s ease";
    li.style.transform = `translateY(${target}px)`;
    setTimeout(() => {
      for (const x of items) { x.style.transform = ""; x.style.transition = ""; }
      li.classList.remove("dragging");
      ul.classList.remove("sorting");
      dragging = false;
      const top = ul.scrollTop;  // exactly there: not along with the row that was dragged
      if (to !== from) onDrop(from, to);
      renderList();
      listTouch.own = Date.now();
      ul.scrollTop = top;
    }, 190);
  };
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
  grip.addEventListener("lostpointercapture", end);
  document.addEventListener("visibilitychange", hidden);
  dragEnd = end;
  schedule();
}
function showItem(it) {
  if (inAllNotes(it)) return;  // All notes open: go to this passage there
  foldOthers(it);
  closeNoteEditor();
  setMode("browse");
  if (it.kind === "sermon") { setTab("sermons"); openSermon(it.code, it.v1, it.lang); }
  else { setTab("bible"); openChapter(it.b, it.c, { start: it.v1, end: it.v2 }); }
}

// ---------------------------------------------------------------- sending to the computer
/** Text the Windows app understands (Service list ⋯ → Paste list): one passage per line. */
function listAsText(list) {
  const lines = [`# ${list.name || "Bible Present list"}`];
  for (const it of screenItems(list.items).filter((x) => !isNote(x))) {  // text slides need the file
    lines.push(it.kind === "sermon" ? `${it.code} ${range(it.v1, it.v2)}` : `${BOOKS_NL[it.b]} ${it.c}:${range(it.v1, it.v2)}`);
  }
  return lines.join("\n");
}
/** The same file format as the Windows app's Save list / Open list. */
async function listAsFile(list) {
  // with the bold, colours and marker of each item (the laptop's Open list takes them)
  const service = screenItems(list.items).map((it) => isNote(it) ? { ref: it.pic ? "Picture" : "Text", ...toService(it) } : withFmt(it.kind === "sermon"
    ? { ref: itemLabel(it), kind: "sermon", code: it.code, v1: it.v1, v2: it.v2 }
    : { ref: `${BOOKS_NL[it.b]} ${it.c}:${range(it.v1, it.v2)}`, b: it.b, c: it.c, v1: it.v1, v2: it.v2 }, it.fmt));
  const name = fileName(datedName(list, "Bible Present list"), "Bible Present list");
  const pictures = await picsOf(screenItems(list.items));
  return new File([JSON.stringify({ name: list.name, service, ...(Object.keys(pictures).length ? { pictures } : {}) }, null, 2)], `${name}.json`, { type: "application/json" });
}
async function shareFile() {
  const list = currentList();
  if (!screenItems(list.items).length) return toast("The list has no passages for the screen.");
  await sendFile(await listAsFile(list), list.name || "Bible Present list");
}
/** A name that a file can have everywhere (Windows, PowerPoint, OneDrive, an iPad), made of any text. */
function fileName(text, other) {
  let t = String(text ?? "").normalize("NFC").replace(/[\u0000-\u001F\u007F-\u009F]+/g, " ").replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "")
    .replace(/^[\s.~$\\/:*?"<>|]+|[\s.\\/:*?"<>|]+$/g, "").replace(/\s*[\\/:*?"<>|]+\s+/g, " - ").replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ");
  const long = new TextEncoder();
  while (long.encode(t).length > 180) t = [...t].slice(0, -1).join("");
  t = t.replace(/[\s.]+$/, "");
  if (/^(con|prn|aux|nul|(com|lpt)[0-9¹²³])(\.|$)/i.test(t)) t = `_${t}`;  // these mean something else in Windows
  return /[\p{L}\p{N}]/u.test(t) ? t : other;
}
/* The name of an exported file: the list's, or what was typed in its window. An app can't see which files there are on the
   iPad, so it remembers which names it made: a second one with the same name would replace the first without a word. */
const exportNames = new WeakMap();  // list → the name typed
const exportName = (list, other) => fileName(exportNames.get(list) ?? datedName(list, other), other);
/** The list's name with its date in front (2027-01-03 Christmas service), so that files stand in the order of their dates;
    not when the name has the date already. day: the date in presenter mode. */
function datedName(list, other) {
  const name = (list.name || "").trim() || other, d = [list.date, list.day].find(isDate);
  if (!d) return name;
  const [y, m, day] = d.split("-").map(Number), t = fold(name), on = new Date(`${d}T12:00`);
  const months = Object.values(DATE_LANGS).flatMap((l) => ["short", "long"].map((month) => fold(on.toLocaleDateString(l, { month })).replace(/\.$/, "")));
  const has = t.includes(d) || new RegExp(`(^|\\D)0?${day}[-/.]0?${m}([-/.](${y}|${y % 100}))?(\\D|$)`).test(t) ||
    months.some((x) => new RegExp(`(^|\\D)0?${day}(st|nd|rd|th|er|e)?\\.? ${x}|${x}[a-z]*\\.? 0?${day}(\\D|$)`).test(t));
  return has ? name : `${d} ${name}`;
}
const exportField = (list, other, ext) => `<label class="x-name">File name <input id="x-name" type="text" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" value="${esc(exportName(list, other))}">${ext ? `<span>${ext}</span>` : ""}</label>
    <div class="x-again hidden" id="x-again"></div>`;
function exportWire(d, list, other) {
  const field = d.querySelector("#x-name");
  field.oninput = () => { exportNames.set(list, field.value.replace(/\.(pptx|docx|pdf)$/i, "")); d.querySelector("#x-again").classList.add("hidden"); };
  // what can't be in a name is replaced as soon as the field is left; empty: the list's name again
  field.onchange = () => { if (!field.value.trim()) exportNames.delete(list); field.value = exportName(list, other); };
  field.onkeydown = (e) => { if (e.key === "Enter") field.blur(); };
}
/** Makes the file and offers it; asks first when a file of this name was made before. make: () → File or null. d: the window with
    the name in it (without one, a window that asks). */
function exportFile(d, list, other, ext, make) {
  const made = store.get("filesMade", {}), key = (n) => `${n}${ext}`.toLowerCase(), name = exportName(list, other);
  const go = async (n) => {
    if (n !== name) { exportNames.set(list, n); const f = d && d.querySelector("#x-name"); if (f) f.value = n; }
    const again = d && d.querySelector("#x-again");
    if (again) again.classList.add("hidden");
    const file = make();
    if (!file || !(await sendFile(file, n))) return;
    const all = { ...store.get("filesMade", {}), [key(n)]: Date.now() };
    store.set("filesMade", Object.fromEntries(Object.entries(all).sort((a, b) => b[1] - a[1]).slice(0, 300)));
  };
  if (!made[key(name)]) return go(name);
  // the next number: after “Service 2” comes “Service 3”
  const last = name.match(/^(.*\S) (\d{1,2})$/), base = last && made[key(last[1])] ? last[1] : name;
  let k = 2;
  while (made[key(`${base} ${k}`)]) k++;
  const at = new Date(made[key(name)]), when = `${at.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}, ${at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
  const text = `<p><b>You made “${esc(name + ext)}” before</b> (${when}). Saved in the same place, the new file replaces that one.</p>`;
  const buttons = `<button id="x-new" class="primary">Name it “${esc(`${base} ${k}`)}”</button><button id="x-same" class="ghost">Use the same name</button>`;
  const wire = (e, done) => {
    e.querySelector("#x-new").onclick = () => { done(); go(`${base} ${k}`); };
    e.querySelector("#x-same").onclick = () => { done(); go(name); };
  };
  if (!d) return showDialog(`<h2>Same file name</h2>${text}<div class="buttons">${buttons}<button id="x-cancel" class="ghost">Cancel</button></div>`, (w) => {
    wire(w, closeDialog);
    w.querySelector("#x-cancel").onclick = closeDialog;
  });
  const e = d.querySelector("#x-again");
  e.innerHTML = `${text}<div>${buttons}</div>`;
  e.classList.remove("hidden");
  wire(e, () => {});
  e.scrollIntoView({ block: "nearest" });
}
/** The share sheet (AirDrop, Files, mail…), or a download. False when cancelled. */
async function sendFile(file, title) {
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title });
      return true;
    }
  } catch (e) { if (e.name === "AbortError") return false; }
  // No share sheet (or it refused the file). A download started from code does nothing in an app on
  // the iPad's Home Screen, so offer a link to tap: that opens the file, with Share at the top.
  const url = URL.createObjectURL(file);
  showDialog(`<h2>${esc(file.name)}</h2>
    <p>Tap the file to open it. Then use <b>Share</b> (⎙) to save it in Files, open it in Word or send it.</p>
    <p><a class="file-link" href="${url}" download="${esc(file.name)}" target="_blank">📄 ${esc(file.name)}</a></p>
    <div class="buttons"><button id="f-close" class="primary">Close</button></div>`, (d) => {
    d.querySelector("#f-close").onclick = () => { closeDialog(); URL.revokeObjectURL(url); };
  });
  return true;
}
async function shareText() {
  const list = currentList();
  if (!screenItems(list.items).length) return toast("The list has no passages for the screen.");
  await sendText(listAsText(list), list.name || "Bible Present list", "Copied: paste it in Bible Present (Paste list).");
}
async function sendText(text, title, copied) {
  try {
    if (navigator.share) { await navigator.share({ text, title }); return; }
  } catch (e) { if (e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast(copied); }
  catch { prompt("Copy this text:", text); }
}

// ---------------------------------------------------------------- Export (the outline): the whole list to read through
/** [[number, text]] of a passage, or null for a sermon that is not loaded yet. */
function passageParas(it) {
  if (it.kind === "sermon") {
    const paras = paraCache[`${sermonLang(it)}/${it.code}`];
    return paras ? paras.filter(([n]) => n >= it.v1 && n <= (it.v2 || it.v1)) : null;
  }
  const out = [];
  for (let v = it.v1; v <= (it.v2 || it.v1); v++) out.push([v, verseText(it.b, it.c, v)]);
  return out;
}
const sermonLang = (it) => it.lang || ((state.sermonIndex[it.code] || {}).nl ? "nl" : "en");

/** Opened from the iPad's Home Screen (not in Safari)? */
const homeScreenApp = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
/** The outline of a list (the list being prepared, or the console's); texts: false = notes only (from All notes). */
function showOutline(list = currentList(), texts = null) {
  if (!hasItems(list)) return toast("The list is empty.");
  const mine = state.lists.includes(list) && texts === null;  // the list being prepared: can be sent to the laptop
  textsOverride = texts;
  showDialog(`<h2>${esc(list.name || "Export")}</h2>
    <div class="o-options"><label class="o-texts"><input type="checkbox" id="o-texts" ${withTexts() ? "checked" : ""}> Bible and sermon texts</label>
      <label class="o-texts"><input type="checkbox" id="o-fmt" ${outlineFmt() ? "checked" : ""}> Their formatting</label>
      <label class="o-texts"><input type="checkbox" id="o-notes" ${withNotes() ? "checked" : ""}> My notes</label>
      <label class="o-lang">Language <select id="o-lang">${Object.entries(EXPORT_LANGS).map(([k, v]) =>
        `<option value="${k}" ${k === exportLang() ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>
    <p class="o-loading hidden" id="o-wait"></p>
    <div class="outline" id="outline"></div>
    ${mine ? `<div class="o-send"><div><b>Send it to the laptop, without Wi-Fi</b><span>Send the file (AirDrop, mail…) and open it there with Service list ⋯ → Open list…</span></div>
      <button id="share-file" class="ghost">Send as file</button><button id="share-text" class="ghost">Share as text</button></div>` : ""}
    ${exportField(list, "Outline", "")}
    <div class="buttons"><button id="o-slides" class="ghost">Slides…</button><button id="o-word" class="ghost">Word</button><button id="o-pdf" class="ghost">PDF</button>${homeScreenApp() ? "" : '<button id="o-print" class="ghost">Print</button>'}
      <button id="o-share" class="ghost">Share</button><button id="o-close" class="primary">Close</button></div>`, (d) => {
    d.classList.add("wide");
    d.querySelector("#o-close").onclick = closeDialog;
    if (mine) { $("share-file").onclick = shareFile; $("share-text").onclick = shareText; }
    exportWire(d, list, "Outline");
    d.querySelector("#o-texts").onchange = (e) => {
      if (texts === null) store.set("outlineTexts", e.target.checked); else textsOverride = e.target.checked;
      renderOutline(list);
    };
    d.querySelector("#o-fmt").onchange = (e) => { store.set("outlineFmt", e.target.checked); renderOutline(list); };
    d.querySelector("#o-notes").onchange = (e) => { store.set("outlineNotes", e.target.checked); renderOutline(list); };
    d.querySelector("#o-lang").onchange = (e) => {
      store.set("outlineLang", e.target.value);
      const ready = prepareExport(list);  // sets the "Loading…" line straight away
      renderOutline(list);
      ready.then(() => renderOutline(list));
    };
    d.querySelector("#o-share").onclick = () =>
      sendText(outlineText(list), list.name || "Outline", "Copied the list.");
    d.querySelector("#o-slides").onclick = () => showSlides(list, () => showOutline(list, texts));  // slides.js
    d.querySelector("#o-word").onclick = () => exportFile(d, list, "Outline", ".docx", () => outlineDocx(list));
    // PDF: a file, through the share sheet (Print, Save to Files, Mail…). Print: the print screen with
    // its preview (what is printed: see @media print); only in a browser: in an app on the iPad's Home
    // Screen it does nothing (current iPadOS).
    d.querySelector("#o-pdf").onclick = () => exportFile(d, list, "Outline", ".pdf", () => outlinePdf(list));
    const pr = d.querySelector("#o-print");
    if (pr) pr.onclick = () => window.print();
    document.body.classList.add("outline-open");
    renderOutline(list);
  });
  // sermon texts that are not here yet (and the other Bible for another language): load them, then show them
  const ready = prepareExport(list);
  renderOutline(list);
  ready.then(() => renderOutline(list));
}
/** Loads a sermon's paragraphs (once). False when that did not work (offline, or not in that language). */
async function loadSermonParas(it, lang = "") {
  if (it.kind !== "sermon") return true;
  // Which language a sermon is shown in depends on the list of sermons. Just connected, that list is still on its way:
  // the English text was then asked for, and not found when it came, as the Dutch one was looked for by then.
  if (!lang && !it.lang && conn.info && sermonIndexReady) await sermonIndexReady;
  lang = lang || sermonLang(it);
  const key = `${lang}/${it.code}`;
  if (paraCache[key]) return true;
  return parasLoading[key] || (parasLoading[key] = (async () => {  // several passages of one sermon: asked for once
    try {
      for (let again = false; ; again = true) {
        try {
          const data = await api(`${lang}/sermons/${it.code}/blocks`);
          paraCache[key] = (data.blocks || []).map((b) => [b.blockNumber, cleanText(b.blockText)]);
          return true;
        } catch (e) {
          blog(`sermon text ${key}: not loaded (${(e && e.message) || e})${again || !conn.info ? "" : ", trying again"}`);
          if (again || !conn.info) return false;  // the short preview stays
          await new Promise((r) => setTimeout(r, 800));
        }
      }
    } finally { delete parasLoading[key]; }
  })());
}
const parasLoading = {};

/* The outline in another language: the book names, the Bible of that language and the sermon text in
   that language. Bibles number some verses differently (SV Psalm 51:3 = KJV Psalm 51:1: the Dutch
   count a psalm's heading as verse 1), so the passage is converted with the standard tables. */
const EXPORT_LANGS = { "": "As on the iPad", nl: "Nederlands", en: "English", fr: "Français" };
let exportLangOverride = null;  // All notes' own language, while its Word / PDF is made
const exportLang = () => exportLangOverride ?? store.get("outlineLang", "");
/** All notes: the language of its passages ("" as added). */
const notesLang = () => store.get("notesLang", "");
let verseTables = null;
async function loadVerseTables() {
  if (verseTables) return;
  try {
    const d = await (await fetch("data/versification.json")).json();
    const engToOrg = new Map(), orgToEng = new Map();
    for (const [b1, c1, v1, b2, c2, v2] of d.eng_to_org) {
      const e = `${b1}.${c1}.${v1}`, o = `${b2}.${c2}.${v2}`;
      if (!engToOrg.has(e)) engToOrg.set(e, []);
      engToOrg.get(e).push([b2, c2, v2]);
      if (!orgToEng.has(o)) orgToEng.set(o, []);
      orgToEng.get(o).push([b1, c1, v1]);
    }
    verseTables = { eng: d.eng, org: d.org, engToOrg, orgToEng };
  } catch { verseTables = { eng: [], org: [], engToOrg: new Map(), orgToEng: new Map() }; }  // then: the same numbers
}
/** The Bible to export in a language: the one in use when it is in that language (e.g. the HSV), else the first. */
/** The Bible for a language: the one in use if it is that language, else one added to this device (e.g. the HSV), else the built-in one. */
const BUILT_IN = new Set(["SV", "KJV", "LSG"]);
const bibleFor = (lang) => (bibleLang() === lang && BIBLES.find((b) => b.id === state.bibleId))
  || BIBLES.find((b) => b.lang === lang && !BUILT_IN.has(b.id)) || BIBLES.find((b) => b.lang === lang);
/** For a passage: the Bible its screen formatting was made in, if that is this language (the one it was added in). */
const bibleForItem = (it, lang) => (it.fmt && BIBLES.find((b) => b.id === it.fmt.src && b.lang === lang)) || bibleFor(lang);
async function loadBibleData(id) {
  if (!bibleCache[id]) {
    const own = !conn.info && ownBibles().some((b) => b.id === id);
    const res = own ? await (await caches.open(OWN_BIBLES)).match(`own/${id}.json`) : await fetch(`data/${id}.json`);
    if (!res) throw new Error(`Bible ${id} is not on this device`);
    bibleCache[id] = await res.json();
  }
  return bibleCache[id];
}

/* Reading a Bible file, as the laptop does (bible_data.py): its own JSON, Zefania XML, and XML laid out
   as <bible>/<book number>/<chapter number>/<verse number>. Result: 66 books x chapters x verses. */
function cleanVerse(t) {
  return String(t).replace(/\]\s*\[\([^)]*\)\s*/g, " ").replace(/[[\]¶]/g, "").replace(/[֐-׿]/g, "")
    .replace(/\s+/g, " ").trim();
}
function putVerse(books, b, c, v, text) {
  if (!(b >= 0 && b < 66 && c > 0 && v > 0)) return;
  const chapters = books[b];
  while (chapters.length < c) chapters.push([]);
  const verses = chapters[c - 1];
  while (verses.length < v) verses.push("");
  verses[v - 1] = cleanVerse(text);
}
const LANG_CODES = { nl: "nl", nld: "nl", dut: "nl", dutch: "nl", nederlands: "nl", en: "en", eng: "en", english: "en",
                     fr: "fr", fra: "fr", fre: "fr", french: "fr", "français": "fr", francais: "fr" };
function bibleFromXml(text) {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) throw new Error("This file is not valid XML.");
  const books = Array.from({ length: 66 }, () => []);
  const tag = (el, name) => [...el.getElementsByTagName(name)];
  const meta = (name) => { const x = doc.getElementsByTagName(name)[0]; return x ? x.textContent.trim() : ""; };
  let info;
  if (doc.getElementsByTagName("BIBLEBOOK").length) {  // Zefania
    for (const bk of tag(doc, "BIBLEBOOK")) {
      const b = Number(bk.getAttribute("bnumber")) - 1;
      for (const ch of tag(bk, "CHAPTER")) {
        const c = Number(ch.getAttribute("cnumber"));
        for (const vs of tag(ch, "VERS")) {
          // verses squeezed into the previous one: "... [ (Psalms 3:9) Het heil ... ]" are split out again
          const pieces = vs.textContent.split(/\[\s*\([^)]*?\s+\d+:(\d+)\)/);
          putVerse(books, b, c, Number(vs.getAttribute("vnumber")), pieces[0]);
          for (let i = 1; i < pieces.length; i += 2) putVerse(books, b, c, Number(pieces[i]), pieces[i + 1]);
        }
      }
    }
    info = { id: meta("identifier"), name: meta("title") || doc.documentElement.getAttribute("biblename"), lang: meta("language") };
  } else if (tag(doc, "book").some((x) => x.hasAttribute("number"))) {
    for (const bk of tag(doc, "book")) {
      const b = Number(bk.getAttribute("number")) - 1;
      for (const ch of tag(bk, "chapter")) {
        for (const vs of tag(ch, "verse")) putVerse(books, b, Number(ch.getAttribute("number")), Number(vs.getAttribute("number")), vs.textContent);
      }
    }
    const root = doc.documentElement;
    info = { id: root.getAttribute("abbreviation") || root.getAttribute("id"), name: root.getAttribute("translation") || root.getAttribute("name"),
             lang: root.getAttribute("language") || root.getAttribute("lang") };
  } else {
    throw new Error("This XML layout is not supported. Supported: Zefania XML, and <bible>/<book number>/<chapter number>/<verse number>.");
  }
  return { books, ...info };
}
function bibleFromJson(text) {
  const data = JSON.parse(text);
  const ok = data && Array.isArray(data.books) && data.books.length === 66 &&
    data.books.every((b) => Array.isArray(b) && b.every((c) => Array.isArray(c)));
  if (!ok) throw new Error("This JSON file is not a Bible in Bible Present's format.");
  return { books: data.books, id: data.id, name: data.name, lang: data.language };
}

/** A Bible from a file (XML, or the laptop's JSON), kept on this device only. */
function addBibleFromFile() {
  const input = el("input");
  input.type = "file";
  input.accept = ".xml,.json,application/xml,text/xml,application/json";
  input.onchange = async () => {
    const f = input.files[0];
    if (!f) return;
    let bible;
    try {
      const text = await f.text();
      bible = /^\s*</.test(text) ? bibleFromXml(text) : bibleFromJson(text);
    } catch (e) { return showDialog(`<h2>Could not read this file</h2><p>${esc(e.message || "Unknown file type.")}</p>
      <div class="buttons"><button class="primary" id="x-ok">OK</button></div>`, (d) => { d.querySelector("#x-ok").onclick = closeDialog; }); }
    const verses = bible.books.reduce((s, b) => s + b.reduce((t, c) => t + c.filter(Boolean).length, 0), 0);
    if (!verses) return toast("No verses found in this file.");
    confirmOwnBible(bible, f.name, verses);
  };
  input.click();
}
/** Check the short name, the full name and the language, then keep the Bible. */
function confirmOwnBible(bible, fileName, verses) {
  const guess = String(bible.id || fileName.replace(/\.(xml|json)$/i, "")).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 12).toUpperCase();
  const lang = LANG_CODES[String(bible.lang || "").toLowerCase()] || "nl";
  showDialog(`<h2>Add a Bible</h2>
    <p>${verses.toLocaleString()} verses found in “${esc(fileName)}”. It is kept on this iPad only.</p>
    <label class="field">Short name (shown in the Bible box)<input id="ob-id" type="text" maxlength="12" autocapitalize="characters" value="${esc(guess)}"></label>
    <label class="field">Full name<input id="ob-name" type="text" value="${esc(bible.name || guess)}"></label>
    <label class="field">Language (for the book names)<select id="ob-lang">${["nl", "en", "fr"].map((l) =>
      `<option value="${l}" ${l === lang ? "selected" : ""}>${EXPORT_LANGS[l]}</option>`).join("")}</select></label>
    <div class="error" id="ob-err"></div>
    <div class="buttons"><button id="ob-cancel" class="ghost">Cancel</button><button id="ob-add" class="primary">Add</button></div>`, (d) => {
    d.querySelector("#ob-cancel").onclick = closeDialog;
    d.querySelector("#ob-add").onclick = async () => {
      const id = d.querySelector("#ob-id").value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 12);
      const name = d.querySelector("#ob-name").value.trim() || id;
      const lng = d.querySelector("#ob-lang").value;
      if (!id) { d.querySelector("#ob-err").textContent = "Give it a short name, e.g. HSV."; return; }
      if (["SV", "KJV", "LSG"].includes(id.toUpperCase())) { d.querySelector("#ob-err").textContent = `${id} is already in the app; choose another short name.`; return; }
      const body = JSON.stringify({ id, name, language: lng, books: bible.books });
      await (await caches.open(OWN_BIBLES)).put(`own/${id}.json`, new Response(body, { headers: { "Content-Type": "application/json" } }));
      store.set("ownBibles", [...ownBibles().filter((b) => b.id !== id), { id, name, lang: lng }]);
      store.set("bible", id);  // use it straight away
      delete bibleCache[id];
      closeDialog();
      toast(`${id} added`);
      setTimeout(() => location.reload(), 1000);  // the Bible box is filled at the start
    };
  });
}
async function removeOwnBible(id) {
  if (!confirm(`Remove ${id} from this iPad? You can add it again from the file.`)) return;
  await (await caches.open(OWN_BIBLES)).delete(`own/${id}.json`);
  store.set("ownBibles", ownBibles().filter((b) => b.id !== id));
  if (state.bibleId === id) store.set("bible", "SV");
  location.reload();
}
/** Does this Bible number this chapter the English way ("eng"), the original way ("org"), or are they the same? */
function numbering(bible, b, c) {
  const n = (bible.books[b][c - 1] || []).length, e = (verseTables.eng[b] || [])[c - 1], o = (verseTables.org[b] || [])[c - 1];
  if (e !== o) return n === o ? "org" : n === e ? "eng" : "same";
  if (b !== 18 || n !== e) return "same";
  if (!psalmNumbers.has(bible)) {  // the same number of verses, but not the same verses (Psalm 13): as the other psalms of this Bible
    let eng = 0, org = 0;
    bible.books[b].forEach((vs, i) => { const x = verseTables.eng[b][i], y = verseTables.org[b][i]; if (x !== y) { if (vs.length === x) eng++; else if (vs.length === y) org++; } });
    psalmNumbers.set(bible, org > eng ? "org" : "eng");
  }
  return psalmNumbers.get(bible);
}
const psalmNumbers = new WeakMap();
/* Outside the Psalms the tables miss verses that are only partly split. So, as on the laptop (versification.py): chapters with the
   same number of verses in both Bibles go verse by verse; where the number differs, that chapter and the ones next to it are
   matched on the length of the verses. */
const lengthMaps = new WeakMap();  // from → Map: to → {book: Map "c.v" → [[c, v], …]}
function byLength(from, to, b) {
  const A = from.books[b], B = to.books[b];
  if (b === 18 || from === to || !A.length || !B.length || !Array.isArray(A[0]) || !Array.isArray(B[0])) return null;
  if (!lengthMaps.has(from)) lengthMaps.set(from, new Map());
  const pair = lengthMaps.get(from);
  if (!pair.has(to)) pair.set(to, {});
  const books = pair.get(to);
  if (books[b]) return books[b];
  const map = books[b] = new Map(), n = Math.max(A.length, B.length), odd = new Set();
  for (let i = 0; i < n; i++) if ((A[i] || []).length !== (B[i] || []).length) for (const c of [i, i + 1, i + 2]) if (c >= 1 && c <= n) odd.add(c);
  const items = (books, run) => run.flatMap((c) => (books[c - 1] || []).map((t, i) => [c, i + 1, (t || "").length + 1]));
  for (let c = 1; c <= n; c++) {
    if (!odd.has(c)) continue;
    const run = [];
    while (odd.has(c)) run.push(c++);
    for (const [x, y] of matchLengths(items(A, run), items(B, run))) for (const [ch, v] of x) map.set(`${ch}.${v}`, y.map(([p, q]) => [p, q]));
  }
  return map;
}
/** Two rows of verses [[c, v, length], …] of the same text, matched: [[some of a, some of b], …] (Gale and Church). */
function matchLengths(a, b) {
  const MOVES = [[1, 1, 0], [2, 1, 0.6], [1, 2, 0.6], [3, 1, 1.4], [1, 3, 1.4], [2, 2, 1.6]], n = a.length, m = b.length;
  const add = (rows) => rows.reduce((s, x) => [...s, s[s.length - 1] + x[2]], [0]), la = add(a), lb = add(b), ratio = la[n] / Math.max(1, lb[m]);
  const cost = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(Infinity)), back = cost.map(() => []);
  cost[0][0] = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (cost[i][j] === Infinity) continue;
    for (const [p, q, more] of MOVES) {
      if (i + p > n || j + q > m) continue;
      const x = cost[i][j] + Math.abs(Math.log((la[i + p] - la[i]) / (ratio * (lb[j + q] - lb[j])))) * 2 + more;
      if (x < cost[i + p][j + q]) { cost[i + p][j + q] = x; back[i + p][j + q] = [p, q]; }
    }
  }
  const out = [];
  if (cost[n][m] === Infinity) return out;
  for (let i = n, j = m; i || j;) { const [p, q] = back[i][j]; out.unshift([a.slice(i - p, i), b.slice(j - q, j)]); i -= p; j -= q; }
  return out;
}
/** The verses [[c, v]] in Bible `to` of verses v1-v2 of chapter c in Bible `from`. */
function convertVerses(from, to, b, c, v1, v2) {
  const out = [], seen = new Set(), lengths = byLength(from, to, b);
  if (lengths) {
    for (let v = v1; v <= (v2 || v1); v++) for (const [tc, tv] of lengths.get(`${c}.${v}`) || [[c, v]]) {
      if (seen.has(`${tc}.${tv}`) || !(to.books[b][tc - 1] || [])[tv - 1]) continue;
      seen.add(`${tc}.${tv}`); out.push([tc, tv]);
    }
    return out;
  }
  for (let v = v1; v <= (v2 || v1); v++) {
    const orgs = numbering(from, b, c) === "eng" ? verseTables.engToOrg.get(`${b}.${c}.${v}`) || [[b, c, v]] : [[b, c, v]];
    for (const [ob, oc, ov] of orgs) {
      const targets = numbering(to, ob, oc) === "eng" || (to.books[ob][oc - 1] || []).length < ov
        ? verseTables.orgToEng.get(`${ob}.${oc}.${ov}`) || [[ob, oc, ov]] : [[ob, oc, ov]];
      for (const [, tc, tv] of targets) {
        const key = `${tc}.${tv}`;
        if (tv > 0 && !seen.has(key) && to.books[b][tc - 1] && to.books[b][tc - 1][tv - 1]) { seen.add(key); out.push([tc, tv]); }
      }
    }
  }
  return out;
}
/** A passage as exported: {label, src, paras: [[number, text, key]] or null}, in the chosen language.
    src: the Bible id or sermon language of the text; key: the verse ("3:16") or paragraph ("12"), for its formatting.
    While the other language's Bible is still loading, everything stays in this device's language (never
    the new book names over the old text). */
const exportItem = (it) => itemIn(it, exportLang());
function itemIn(it, lang) {
  const here = () => {
    const paras = passageParas(it);
    return { label: itemLabel(it), src: it.kind === "sermon" ? sermonLang(it) : state.bibleId,
             paras: paras && paras.map(([n, t]) => [n, t, it.kind === "sermon" ? String(n) : `${it.c}:${n}`]) };
  };
  if (!lang) return here();
  if (it.kind === "sermon") {
    const sl = mhLang(lang), own = paraCache[`${sl}/${it.code}`];
    if (!own || !own.length) return here();  // not (yet) in that language
    return { label: `${it.code} ¶${range(it.v1, it.v2)}  ${sermonTitle(it.code, sl)}`, src: sl,
             paras: own.filter(([n]) => n >= it.v1 && n <= (it.v2 || it.v1)).map(([n, t]) => [n, t, String(n)]) };
  }
  const target = bibleForItem(it, lang), to = target && bibleCache[target.id];
  if (!to || !verseTables) return here();
  if (target.id === state.bibleId) return here();
  const refs = convertVerses(state.bible, to, it.b, it.c, it.v1, it.v2);
  if (!refs.length) return { label: `${bookName(it.b, lang)} ${it.c}:${range(it.v1, it.v2)}`, src: target.id, paras: [] };
  const [c1, v1] = refs[0], [c2, v2] = refs[refs.length - 1];
  const label = `${bookName(it.b, lang)} ${c1}:${c1 === c2 ? range(v1, v2) : `${v1}-${c2}:${v2}`}`;
  return { label, src: target.id, paras: refs.map(([c, v]) => [c1 === c2 ? v : `${c}:${v}`, to.books[it.b][c - 1][v - 1], `${c}:${v}`]) };
}
/** The screen formatting of one verse / paragraph of an item, as segments; null when it has none for this text. */
function fmtFor(it, src, key, text, always = false) {
  if ((!always && !outlineFmt()) || !it.fmt || !it.fmt.units) return null;
  const jobs = carryNeeds(it, src);
  if (jobs.length) { carryLater(jobs); return null; }  // drawn again when it is here
  const [segs, state] = fmtUnit(it, it.fmt, src, key, text);
  return state && fmtFormatted(segs) ? segs : null;
}
/** One verse / paragraph as a <p>: its number and the text, with its formatting. */
function passageP(cls, it, src, n, t, key, always = false) {
  const p = el("p", cls), segs = fmtFor(it, src, key, t, always);
  p.append(el("span", "n", n), " ");
  const body = el("span");
  if (segs) body.innerHTML = fmtHtml(segs, false); else body.textContent = t;
  p.append(body);
  return p;
}
/** All notes: what was opened by hand per passage {open, chapter}, kept when the notes are drawn again. */
const foldState = new Map();
const wholeChapter = (it) => (it.kind === "sermon" ? { ...it, v1: 0, v2: Infinity } : { ...it, v1: 1, v2: verseCount(it.b, it.c) });  // or sermon
/** All notes: under a passage's heading its first words; tapped, the whole text (all verses / paragraphs,
    with their formatting). Folded shut again with another tap. "chapter" / "sermon": the rest of the chapter or the sermon around it,
    in grey, with a button that stays in sight to go back. Presenting (itemId: the laptop's item): a verse or paragraph
    number, tapped, puts that verse on the screen. */
function passageFold(it, sub, key, itemId = null, who = itemId) {
  const kept = foldState.get(key) || {};
  const bible = it.kind !== "sermon";
  let chapter = !!kept.chapter;  // the whole chapter, or the whole sermon
  let auto = !!kept.auto;  // … opened by itself (Next past the end of the item): shut by itself too
  let shut = !!kept.shut;  // … and the text was shut before that: shut again when another item is chosen
  let hand = !!kept.hand;  // shut by hand while the screen is outside the item: it stays shut
  const keep = () => foldState.set(key, { open: d.open, chapter, auto, shut, hand, who });
  const d = el("details", "passage-full");
  d._sermon = !bible;
  const sum = el("summary");
  sum.append(el("span", "snip", sub || ""), el("span", "more"));
  sum.addEventListener("click", () => { auto = shut = false; hand = d.open; });  // by hand
  const box = el("div", "pf-text");
  d.append(sum, box);
  d.addEventListener("click", (e) => e.stopPropagation());  // not: put the cursor in the note below
  const chBtn = el("button", "pf-chapter", bible ? "▾ chapter" : "▾ sermon");
  chBtn.type = "button";
  chBtn.title = bible ? "Show the rest of the chapter around this passage" : "Show the rest of the sermon around this";
  const setChapter = (on) => {
    chapter = on;
    d.classList.toggle("whole", on);
    keep();
  };
  const byHand = (on) => { auto = shut = false; hand = !on; showChapter(on); };
  /** The chapter or only the passage; the text you were looking at stays in sight.
      near: the verse on the screen, just outside the passage: then the verse of the passage next to it stays. */
  const showChapter = (on, near = null) => {
    if (on && !bible && !passageParas(it)) {  // the sermon's text is not here yet ("Loading…", or why not): then
      d.open = true;
      loadSermonParas(it).then((ok) => { if (ok && passageParas(it) && d.isConnected && d.open) showChapter(true); });
      return;
    }
    blog(`notes: ${on ? `whole ${bible ? "chapter" : "sermon"}` : "only the passage"} (${itemLabel(it)})`);
    const body = $("note-body"), top = () => body.getBoundingClientRect().top;
    const own = () => [...box.querySelectorAll("p:not(.rest)")].filter((p) => p._at);
    const anchor = () => (near !== null && own().reduce((a, p) => (!a || Math.abs(p._at.v - near) < Math.abs(a._at.v - near) ? p : a), null))
      || box.querySelector("p.live-verse:not(.rest)") || box.querySelector("p:not(.rest)");
    const before = d.open && anchor() ? anchor().getBoundingClientRect().top - top() : -1;
    setChapter(on);
    if (!d.open) d.open = true;  // "toggle" fills it
    fill();
    const p = anchor();
    if (!p) return;
    // the passage stays where it was on the screen; was it out of sight, then it comes into it
    const at = before > 50 && before < body.clientHeight - 60 ? before : body.clientHeight * 0.3;
    if (body._glideStop) body._glideStop();
    body.scrollTop += p.getBoundingClientRect().top - top() - at;
    freshScroll(body);
  };
  chBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); byHand(!chapter); };
  sum.append(chBtn);
  /** One verse / paragraph: is it in the passage, its number to tap, and where it is (for the live mark). */
  const place = (p, own, inside) => {
    p.classList.toggle("rest", !inside);
    if (!own) return;
    p._at = { item: itemId, b: bible ? it.b : null, code: bible ? null : String(it.code).toUpperCase(), c: own[0], v: own[1] };
    if (!conn.info || itemId === null) return;
    const n = p.querySelector(".n");
    n.classList.add("tap");
    n.setAttribute("role", "button");
    n.title = "Put this on the screen";
    n.onclick = (e) => { e.stopPropagation(); presentFromNotes(p); };
    p.onclick = (e) => showNumber(e, p);
  };
  /** Verse keys of another Bible → the verse in this one (Bibles number some verses differently). */
  const ownVerses = (to, w) => {
    const m = new Map();
    for (let v = w.v1; v <= (w.v2 || w.v1); v++) for (const [c2, v2] of convertVerses(state.bible, to, w.b, w.c, v, v)) {
      if (!m.has(`${c2}:${v2}`)) m.set(`${c2}:${v2}`, [w.c, v]);
    }
    return m;
  };
  const within = (v) => v >= it.v1 && v <= (it.v2 || it.v1);
  let filled = false;
  const fill = () => (filled = draw());
  const draw = () => {
    const w = chapter ? wholeChapter(it) : it;
    const lp = notesLang() ? itemIn(w, notesLang()) : null;  // All notes in another language
    const paras = lp ? lp.paras : passageParas(w);
    box.innerHTML = "";
    if (chapter) {
      const bar = el("div", "pf-back"), back = el("button", "", `▴ Only ${bible ? `${it.c}:` : "¶"}${range(it.v1, it.v2)}`);
      back.type = "button";
      back.title = `Hide the rest of the ${bible ? "chapter" : "sermon"}`;
      back.onclick = (e) => { e.stopPropagation(); byHand(false); };
      bar.append(back);
      box.append(bar);
    }
    // KJV · Strong's on: the KJV with Strong's numbers instead of the text; with Dutch or French chosen at the
    // top, under the text in that language (so the verses do change language)
    const study = bible && strongsOn(), under = study && notesLang() && notesLang() !== "en";
    const strongsIn = (into) => fillStrongs(into, w, () => { if (d.isConnected && d.open) keepNotesPlace(fill); }, () => {
      const next = d.closest(".all-ref") && d.closest(".all-ref").nextElementSibling;  // this passage's note
      return next && next.classList.contains("note-editor") ? next : null;
    }, () => { const own = ownVerses(strongs.bible, w); return (p, k) => { const o = own.get(k); place(p, o, o && within(o[1])); }; });
    if (bible) box.append(strongsToggle());
    if (study && !under) { strongsIn(box); if (!fillingTexts) paintLive(); return true; }
    if (!paras) { box.append(el("p", "", "Loading…")); return false; }
    const src = lp ? lp.src : bible ? state.bibleId : sermonLang(it);
    const own = lp && bible && src !== state.bibleId ? ownVerses(bibleCache[src], w) : null;
    for (const [n, t, k] of paras) {
      const key2 = k || (bible ? `${w.c}:${n}` : String(n)), p = passageP("", it, src, n, t, key2, true);
      const at = !bible ? [null, +n] : own ? own.get(key2) : [w.c, +key2.split(":")[1]];
      place(p, at, at && within(at[1]));
      if (!bible && conn.info && itemId !== null) markParts(p, t, partsOf(it.code, +n), cutsOf(it.code, +n, src));
      box.append(p);
    }
    if (under) { const sw = el("div", "pf-strongs"); box.append(sw); strongsIn(sw); }
    if (!fillingTexts) paintLive();
    return true;
  };
  const load = () => {
    if (!d.open || filled || fill() || bible || d._loading) return;
    d._loading = true;
    loadSermonParas(it).then((ok) => {
      d._loading = false;
      if (ok && passageParas(it)) { keepNotesPlace(fill); return; }
      box.innerHTML = "";
      box.append(el("span", "pf-fail", conn.info ? "This sermon text could not be loaded: the laptop has no internet and does not have this sermon. "
        : navigator.onLine ? "This sermon text could not be loaded (Message Hub did not answer). " : "No internet: this sermon is not on this device. "));
      const again = el("button", "ghost small", "Try again");
      again.onclick = (e) => { e.stopPropagation(); box.textContent = "Loading…"; load(); };
      box.append(again);
    });
  };
  d.addEventListener("toggle", () => {
    if (!d.open && chapter) setChapter(false);
    if (!d.open) filled = false;  // opened again: drawn as it is then
    keep();
    load();
  });
  d.classList.toggle("whole", chapter);
  d.open = kept.open !== undefined ? kept.open : store.get("notesUnfold", false);  // as the last ▾ Show texts / ▴ Hide texts left it
  if (d.open) queueMicrotask(load);  // not every browser sends "toggle" for a box that starts open
  d._load = load;
  d._fill = fill;  // again when the KJV · Strong's switch changes
  d._chapter = (on) => { auto = shut = hand = false; if (chapter !== on) { setChapter(on); if (d.open) fill(); } };
  d._who = who;
  /** The screen went outside the passage: the chapter or sermon around it opens. True: it did, now. */
  d._out = (pos) => {
    if (chapter || hand) return false;
    if (bible ? pos.kind !== "bible" || pos.b !== it.b || !pos.verses.some(([c]) => c === it.c) : pos.kind !== "sermon") return false;
    if (!bible && !passageParas(it)) {  // its text is not here yet: when it is, if the screen is still outside then
      loadSermonParas(it).then((ok) => {
        const L = conn.remote && conn.remote.live;
        if (ok && passageParas(it) && d.isConnected && L && L.pos && L.around === itemId && d._out(L.pos)) followInNotes(null, null, true);
      });
      return false;
    }
    auto = true;
    if (!d.open) shut = true;
    showChapter(true, bible ? pos.verses[0][1] : pos.num);
    return true;
  };
  /** The screen is in the passage (again): what opened by itself goes back to the passage only. */
  d._in = () => {
    hand = false;
    if (!auto) return keep();
    auto = false;
    if (chapter) showChapter(false); else keep();
  };
  d._isWhole = () => chapter || shut;
  /** Another item was chosen: only the passage, or shut when it was shut before it opened by itself. */
  d._back = () => {
    const close = shut;
    auto = shut = hand = false;
    if (chapter) setChapter(false); else keep();
    if (close) d.open = false; else if (d.open) fill();
  };
  keep();
  return d;
}
/** Another item is chosen or presented (who: see _key in openNoteEditor): every other whole chapter or sermon goes back
    to its passage. stay: this verse, tapped, stays where it is on the screen. Also with the notes shut: for the next time. */
function foldOthers(who, stay = null) {
  const own = (w) => w === who || !!(w && who && w === who.id);
  const open = noteSession && noteSession.all ? [...$("note-body").querySelectorAll("details.passage-full")].filter((d) => d._isWhole && d._isWhole() && !own(d._who)) : [];
  if (open.length) {
    const change = () => { for (const d of open) d._back(); }, body = $("note-body");
    if (stay) {
      const y = stay.getBoundingClientRect().top;
      change();
      body.scrollTop += stay.getBoundingClientRect().top - y;
    } else keepNotesPlace(change);
    blog(`notes: ${open.length} whole chapter(s) back to the passage (another item)`);
  }
  for (const [k, s] of foldState) if ((s.chapter || s.shut) && !own(s.who)) foldState.set(k, { ...s, chapter: false, auto: false, shut: false, hand: false, open: s.shut ? false : s.open });
}
/** An item is tapped in the list: its own chapter goes back too, when that had opened by itself. */
function chooseInNotes(who) {
  if (conn.info) conn.movedAt = 0;
  foldOthers(who);
  for (const d of $("note-body").querySelectorAll("details.passage-full")) if (d._in && d._who && (d._who === who || (who && d._who === who.id))) d._in();
}
/** This iPad moved the screen: outside the item it was in, the chapter around it opens; back in it, it shuts again. */
function foldWithScreen(r) {
  const L = r.live, who = L.item || L.around || null, body = $("note-body");
  if (body.contains(document.activeElement)) return false;  // someone is writing there: nothing moves
  if (conn.foldWho !== who) { conn.foldWho = who; foldOthers(who); }
  if (!who || !L.pos) return false;
  const d = noteSession && noteSession.all && [...body.querySelectorAll("details.passage-full")].find((x) => x._who === who);
  if (d) return L.item ? (d._in(), false) : d._out(L.pos);
  if (L.item) for (const [k, s] of foldState) if (s.who === who && s.auto) foldState.set(k, { ...s, chapter: false, auto: false });
  return false;
}
/* A long sermon paragraph is on the screen in parts (a, b, c…): in the notes too, each with its letter to tap. */
const partsOf = (code, num) => {
  const all = conn.parts || {}, k = Object.keys(all).find((x) => x.toUpperCase() === String(code).toUpperCase());
  return (k && all[k][num]) || 1;
};
/** The laptop's own cuts for a paragraph in this language (with two languages on the screen it cuts them together, so that
    each part says the same); null: not known (yet), then partCuts below. */
const cutsOf = (code, num, lang) => {
  const all = conn.cuts || {}, k = Object.keys(all).find((x) => x.toUpperCase() === String(code).toUpperCase());
  return (k && all[k][num] && all[k][num][lang]) || null;
};
/** Where the laptop cuts a text on its own into parts: how many letters (without spaces) come before each cut. The same rule as
    split_paragraph in sermons.py: at the end of a sentence near the even share, else after ; or :, else after a comma. */
function partCuts(text, parts) {
  const words = text.match(/\S+\s*/g) || [], close = "[\"'”’»)\\]]*$";
  const ends = [[new RegExp(`[.!?…]${close}`), 0], [new RegExp(`[;:]${close}`), 0.25], [new RegExp(`(?:,|–|—|--)${close}`), 0.45]];
  parts = Math.min(parts, words.length);
  const size = words.length / parts, cuts = [];
  let prev = 0;
  for (let i = 1; i < parts; i++) {
    const target = i * size, hi = Math.min(words.length - (parts - i), Math.floor(target + 0.45 * size) + 1);
    let best = null, least = Infinity;
    for (let j = Math.max(prev + 1, Math.floor(target - 0.45 * size)); j <= hi; j++) {
      const w = words[j - 1].trimEnd(), end = ends.find(([re]) => re.test(w));
      const cost = Math.abs(j - target) / size + (end ? end[1] : 0.8);
      if (cost < least) { best = j; least = cost; }
    }
    if (best === null) best = Math.min(Math.max(prev + 1, Math.round(target)), words.length - (parts - i));
    cuts.push(best);
    prev = best;
  }
  return cuts.map((c) => words.slice(0, c).join("").replace(/\s+/g, "").length);
}
function markParts(p, text, parts, known = null) {
  if (parts < 2) return;
  const body = p.lastElementChild, cuts = known || partCuts(text, parts), nodes = [];
  const letter = (part) => {
    const b = el("button", "pt", "abcdefghijklmnopqrstuvwxyz"[part] || "·");
    b.type = "button";
    b.dataset.part = part;
    b.title = "Put this part on the screen";
    b.onclick = (e) => { e.stopPropagation(); presentFromNotes(p, part, b); };
    return b;
  };
  const walk = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) nodes.push(walk.currentNode);
  let seen = 0, part = 0;
  for (const n of nodes) {
    const s = n.data, out = document.createDocumentFragment();
    let from = 0;
    const put = (to) => {
      if (to > from) { const x = el("span", "pt-text", s.slice(from, to)); x.dataset.part = part; out.append(x); }
      from = to;
    };
    for (let i = 0; i < s.length; i++) {
      if (/\s/.test(s[i])) continue;
      if (part < cuts.length && seen === cuts[part]) { put(i); part++; out.append(letter(part)); }
      seen++;
    }
    put(s.length);
    n.replaceWith(out);
  }
  body.prepend(letter(0));
  p.classList.add("in-parts");
}
/** Where a box must scroll to for `node` to be at this part of its height (0 = the top). */
function spotIn(box, node, part) {
  const top = box.scrollTop + node.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight * part;
  return Math.max(0, Math.min(top, box.scrollHeight - box.clientHeight));
}
/** A tap on the text of a verse shows nothing (it would happen while scrolling): its number, or the letter of that part,
    lights up instead, and the first times it says so. */
function showNumber(e, p) {
  const sel = getSelection();
  if (e.defaultPrevented || e.target.closest("a, button, .n") || (sel && !sel.isCollapsed)) return;
  const part = e.target.closest(".pt-text"), btn = (part && p.querySelector(`.pt[data-part="${part.dataset.part}"]`)) || p.querySelector(".n");
  if (!btn) return;
  btn.classList.remove("hint");
  void btn.offsetWidth;  // start again
  btn.classList.add("hint");
  setTimeout(() => btn.classList.remove("hint"), 1300);
  blog(`tap on the text of ${p._at.c ? `${p._at.c}:` : "¶"}${p._at.v} in the notes: its number lights up`);
  conn.hints = (conn.hints || 0) + 1;
  if (conn.hints <= 2) toast(btn.matches(".pt") ? `Tap the letter ${btn.textContent} to show this part` : `Tap the number ${btn.textContent.trim()} to show this ${p._at.c ? "verse" : "paragraph"}`);
}
/** Presenting: a verse or paragraph number in the notes, tapped: that one on the screen. The item stays the live one
    (also from another verse of its chapter: Next into the passage marks it again). */
function presentFromNotes(p, part = 0, btn = null) {
  const at = p._at, it = at && conn.remote && conn.remote.service.find((x) => x.id === at.item);
  if (!it) return toast("This passage is not on the laptop's list (any more).");
  if (!canControl()) return;
  blog(`tap number in the notes: ${it.label} → ${at.c ? `${at.c}:` : "¶"}${at.v}${btn ? btn.textContent : ""}`);
  for (const x of $("note-body").querySelectorAll(".asked")) x.classList.remove("asked");
  const mark = btn || p;
  mark.classList.add("asked");
  setTimeout(() => mark.classList.remove("asked"), 4000);
  conn.noteItem = at.item;
  foldOthers(at.item, p);
  followNext(at.item);
  cmd("present_in_item", { id: at.item, label: it.label, v: at.v, ...(at.c ? { c: at.c } : {}), ...(part ? { part } : {}) }).then((ok) => {
    followAnswered(ok);
    if (!ok) mark.classList.remove("asked");
  });
}
// ---------------------------------------------------------------- KJV lexicon (Strong's numbers)
/* For study in the notes: above a note on a Bible passage, the switch "KJV · Strong's" shows the passage in the
   KJV with Strong's numbers (whatever Bible is in use; the verses are matched like the export does). A dotted
   word, tapped, shows its Hebrew / Greek word from Strong's dictionaries, to copy or add to the note. Never on
   the screen. Data, loaded the first time it is switched on (then kept offline like the Bibles):
   data/KJVS.json, the KJV with Strong's numbers (public domain; CrossWire / eBible.org), and data/strongs.json,
   Strong's Hebrew and Greek dictionaries (Open Scriptures, CC-BY-SA). Made by tools/build_strongs.py. */
const strongs = { bible: null, dict: null, loading: null, counts: null, lex: null, lexLoading: null };
/* The fuller meanings (numbered, as in the printed lexicons): data/lexicon.json from STEPBible's brief lexicons
   (Tyndale House Cambridge / STEPBible.org, CC BY 4.0): the abridged Brown-Driver-Briggs for Hebrew,
   Abbott-Smith for Greek. Made by tools/build_stepbible.py. Loaded the first time a word is opened. */
function loadLexicon() {
  if (!strongs.lexLoading) {
    strongs.lexLoading = fetch("data/lexicon.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((d) => { strongs.lex = d; }).catch((e) => { strongs.lexLoading = null; throw e; });
  }
  return strongs.lexLoading;
}
/** The lexicon's meaning of a number as lines [{html, depth}] (1) = 0, 1a) = 1, 1a1) = 2; Greek 1. = 0, (a) = 1). */
function lexMeaning(code) {
  const x = strongs.lex && strongs.lex[code];
  if (!x) return null;
  const lines = x[1].split("<br>").filter(Boolean).map((html) => {
    const t = htmlText(html).trim();
    const m = t.match(/^(\d+)([a-z])?(\d+)?\)/);
    const depth = m ? (m[3] ? 2 : m[2] ? 1 : 0) : /^\([a-z]\)/.test(t) ? 1 : 0;
    return { html, depth };
  });
  return { gloss: x[0], lines, source: x[2] === "AS" ? "Abbott-Smith" : x[2] === "ML" ? "Middle Liddell" : x[2] === "BDB" ? "Brown-Driver-Briggs (abridged)" : "" };
}
const strongsOn = () => store.get("strongs", false);
function loadStrongs() {
  const get = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); });
  if (!strongs.loading) {
    strongs.loading = Promise.all([get("data/KJVS.json"), get("data/strongs.json"), loadVerseTables()])
      .then(([b, d]) => { strongs.bible = b; strongs.dict = d; })
      .catch((e) => { strongs.loading = null; throw e; });
  }
  return strongs.loading;
}
/** The switch above a Bible passage in the notes. */
function strongsToggle() {
  const b = el("button", `sw-toggle${strongsOn() ? " on" : ""}`, "KJV · Strong's");
  b.type = "button";
  b.title = "The KJV with Strong's numbers: tap a dotted word for its Hebrew or Greek meaning";
  b.addEventListener("pointerdown", (e) => e.preventDefault());  // the cursor stays in the note
  b.onclick = (e) => {
    e.preventDefault(); e.stopPropagation();  // not: fold the passage
    store.set("strongs", !strongsOn());
    if (!noteSession) return;
    if (!noteSession.all) showNotePassage(noteSession);
    const draw = () => keepNotesPlace(() => {
      for (const d of $("note-body").querySelectorAll("details.passage-full")) if (d.open && d._fill) d._fill();
    });
    if (!noteSession.all || !strongsOn() || strongs.bible) return draw();
    b.classList.add("on");  // the first time: loaded first, so the text you are at stays until its new one is there
    toast("Loading the KJV with Strong's numbers…");
    loadStrongs().then(draw, draw);
  };
  return b;
}
/** A passage's verses in the KJV with Strong's numbers: [[number, html, "c:v"]]; null until loaded. */
function strongsParas(it) {
  if (!strongs.bible || !state.bible) return null;
  const refs = convertVerses(state.bible, strongs.bible, it.b, it.c, it.v1, it.v2);
  const multi = refs.length > 1 && refs[0][0] !== refs[refs.length - 1][0];
  const lang = it.b < 39 ? "H" : "G";
  return refs.map(([c, v]) => [multi ? `${c}:${v}` : v, strongsHtml(strongs.bible.books[it.b][c - 1][v - 1], lang), `${c}:${v}`]);
}
/** "{beginning|7225}" → a dotted word; "[was]" (added by the translators) → italics. */
function strongsHtml(t, lang) {
  return esc(t).replace(/\{([^|}]*)\|(\d+)\}/g, (_, w, n) => `<span class="sw" data-s="${lang}${n}">${w}</span>`)
    .replace(/\[([^\]]*)\]/g, "<i>$1</i>");
}
/** Fills a passage box with the KJV + Strong's text (loads it first when needed). editor(): the note to add to. */
function fillStrongs(box, it, refill, editor, placer = null) {
  const paras = strongsParas(it);
  if (!paras) {
    box.append(el("p", "sw-wait", "Loading the KJV with Strong's numbers…"));
    loadStrongs().then(refill, () => {
      box.querySelector(".sw-wait").textContent = "The KJV with Strong's numbers could not be loaded (no internet?).";
    });
    return;
  }
  const book = bookName(it.b, "en"), place = placer && placer();
  for (const [n, html, key] of paras) {
    const p = el("p", "sw-verse");
    p.append(el("span", "n", n), " ");
    const t = el("span");
    t.innerHTML = html;
    p.append(t);
    p.dataset.ref = `${book} ${key}`;
    if (place) place(p, key);
    box.append(p);
  }
  box.onclick = (e) => {
    const w = e.target.closest(".sw");
    if (!w) return;
    e.stopPropagation();
    showLexicon(w.dataset.s, w.textContent, w.closest(".sw-verse").dataset.ref, editor);
  };
}
/** How often each number is in the KJV (counted once, the first time). */
function strongsCount(code) {
  if (!strongs.counts) {
    strongs.counts = new Map();
    strongs.bible.books.forEach((chs, b) => {
      const lang = b < 39 ? "H" : "G";
      for (const ch of chs) for (const v of ch) for (const m of v.matchAll(/\|(\d+)\}/g)) {
        const k = lang + m[1];
        strongs.counts.set(k, (strongs.counts.get(k) || 0) + 1);
      }
    });
  }
  return strongs.counts.get(code) || 0;
}
function lexEntry(code) {
  const e = strongs.dict && strongs.dict[code];
  return e && { code, lemma: e[0], xlit: e[1], pron: e[2], deriv: e[3], def: e[4], kjv: e[5] };
}
/** Hebrew, Aramaic (the Hebrew dictionary's Aramaic words) or Greek. */
function lexLang(e) {
  if (e.code[0] === "G") return { key: "g", name: "Greek", short: "Gr.", part: "New Testament" };
  return /^\(Aramaic\)/.test(e.deriv) ? { key: "a", name: "Aramaic", short: "Aram.", part: "Old Testament" }
    : { key: "h", name: "Hebrew", short: "Hebr.", part: "Old Testament" };
}
const lexTidy = (s) => String(s || "").replace(/^[\s,;]+/, "").replace(/\s+/g, " ").replace(/ ([,;.:])/g, "$1").trim();
/** A few plain English words for the entry, from its KJV renderings: "(be-)love(-ed)" → "love". */
function lexGloss(e) {
  const terms = (e.kjv || "").replace(/\[[^\]]*\]/g, "").replace(/\([^)]*\)/g, "").replace(/[×+]/g, "")
    .split(/[,;.]/).map((s) => s.replace(/\s+/g, " ").replace(/^-|-$/g, "").trim()).filter((s) => s && s.length < 30);
  return [...new Set(terms)].slice(0, 3).join(", ");
}
/** The numbers an entry comes from (in its "origin"), and the entries that come from it (counted once). */
const lexFrom = (e) => [...new Set((e.deriv.match(/\b[HG]\d+\b/g) || []))].filter((c) => c !== e.code && strongs.dict[c]);
function lexChildren(code) {
  if (!strongs.children) {
    strongs.children = new Map();
    for (const k of Object.keys(strongs.dict)) {
      for (const p of lexFrom(lexEntry(k))) {
        if (!strongs.children.has(p)) strongs.children.set(p, []);
        strongs.children.get(p).push(k);
      }
    }
  }
  return (strongs.children.get(code) || []).slice().sort((a, b) => strongsCount(b) - strongsCount(a));
}
/* How an entry goes into a note; the choice is remembered on this device. */
const LEX_FORMATS = { short: "Short", meaning: "With meaning", full: "Full", verse: "With the verse" };
const lexFormat = () => (LEX_FORMATS[store.get("lexFormat")] ? store.get("lexFormat") : "meaning");
/** The lines (html) for the note: the entry in the chosen format, then the ticked related words (short). */
function lexLines(code, extra) {
  const e = lexEntry(code), L = lexLang(e), fmt = lexFormat();
  let def = lexTidy(e.def);
  if (def && !/[.!?]$/.test(def)) def += ".";
  const gloss = lexGloss(e);
  const head = (x) => `<b>(${lexLang(x).short}) ${esc(x.xlit)}</b>${lexGloss(x) ? ` “${esc(lexGloss(x))}”` : ""} – ${x.code}`;
  // every format starts with the tapped KJV word ("→": an entry reached from it through the links)
  const tapped = `<b>${esc(lex.word)}</b>${fmt === "full" || fmt === "verse" ? ` (${esc(lex.ref)})` : ""}` +
                 (code === lex.trail[0] ? " – " : " → ");
  let lines;
  if (fmt === "verse") {
    lines = [`${tapped}(${L.short}) <i>${esc(e.xlit)}</i>${gloss ? ` “${esc(gloss)}”` : ""} – ${code}: ${esc(def)}`];
  } else {
    lines = [tapped + head(e)];
    if (fmt === "full") lines[0] += ` ${esc(e.lemma)}`;
    if (fmt !== "short" && def) lines.push(esc(def));
    if (fmt === "full") {
      if (e.deriv) lines.push(`<i>Origin:</i> ${esc(lexTidy(e.deriv))}`);
      if (e.kjv) lines.push(`<i>KJV:</i> ${esc(lexTidy(e.kjv))}`);
    }
  }
  for (const p of lex.picked) lines.push(p.html);  // the lexicon lines ticked in the window
  for (const c of extra) { const x = lexEntry(c); if (x) lines.push(`${head(x)}`.replace(/^<b>(.*?)<\/b>/, "<b>$1</b> =")); }
  return lines;
}
const htmlText = (h) => { const t = document.createElement("template"); t.innerHTML = h; return t.content.textContent; };

/* How much of the lexicon is shown (and so added): Short = the meanings only (each line up to its first Greek
   example or Bible reference); Complete = all of it, the Bible references only when switched on. This device. */
const lexView = () => (store.get("lexView") === "full" ? "full" : "short");
const lexRefs = () => store.get("lexRefs", false);
const GREEK = /[Ͱ-Ͽἀ-῿]/;
// "Luk.5:37", "1Jn.2:20", "Jn 2:27", "II Tim 4:8, 10", "3Ki.19:16", "ib. 44", with "al." after a list
const BIBLE_REF = /(?:\b(?:[1-4]|I{1,3})\s?)?(?<![A-Za-z])(?:[A-Z][a-z]{1,3}\.?\s?\d{1,3}:\d{1,3}|ib\.\s?\d{1,3})(?:[-–]\d{1,3})?(?:,\s?\d{1,3}(?::\d{1,3})?(?![\d.]))*/g;
/** Cleans what is left after cutting or removing: no empty brackets, doubled or loose punctuation. */
function lexPunct(html) {
  const t = document.createElement("template");
  t.innerHTML = html;  // closes tags left open by a cut
  return t.innerHTML.replace(/(?:,\s*)?\bal\.(?=\s*[,;:)\].]|\s*$)/g, "").replace(/\(\s*[,;]?\s*\)|\[\s*[,;]?\s*\]/g, "")
    .replace(/\s*([,;:])(?:\s*[,;:])+/g, "$1").replace(/\s+([,;:.)\]])/g, "$1").replace(/\(\s+/g, "(")
    .replace(/[,;:\s]+([\])])/g, "$1").replace(/[,;:]+\./g, ".")
    .replace(/<(b|i)>\s*<\/\1>/g, "").replace(/[\s,;:([]+((?:<\/[bi]>)*)$/, "$1").replace(/\s{2,}/g, " ").trim();
}
/** One lexicon line as shown in the current view; "" leaves it out. */
function lexLineView(html, view, refs) {
  let h = html;
  if (view === "short") {
    // "(M, Pr., 86; Bl., §48, 1)" out; "(1)" (a number of the meaning) and Bible references stay (cut below)
    h = h.replace(/\s*\([^()]*\d[^()]*\)/g, (m) => (/^\s*\(\w{1,3}\)$/.test(m) || m.search(BIBLE_REF) >= 0 ? m : ""));
    const t0 = htmlText(h);
    if (/^\[in LXX/.test(t0)) {  // which Hebrew word: kept when it says so plainly, without the places
      if (!/^\[in LXX (?:chiefly |mostly |mainly |freq\. |often )?for /.test(t0)) return "";
      h = h.replace(BIBLE_REF, "");
    } else {
      const g = h.search(GREEK), r = h.search(BIBLE_REF);
      const cut = [g, r].filter((x) => x >= 0);
      if (cut.length) h = h.slice(0, Math.min(...cut));
      const t = h.replace(/<[^>]*>/g, "");
      if ((t.match(/\(/g) || []).length > (t.match(/\)/g) || []).length) h = h.slice(0, h.lastIndexOf("("));  // "(cl." cut open
    }
    if (/^SYN\b/.test(htmlText(h).trim())) return "";
  } else if (!refs) h = h.replace(BIBLE_REF, "");
  h = lexPunct(h);
  const t = htmlText(h).trim();
  return !t || /^(\(?[0-9a-zI]{1,4}[.)])+$/.test(t) ? "" : h;  // nothing left but a number like "1." or "(a)"
}
/** The lexicon's numbered meanings in the window; each line with a + to put it in the note too. */
function lexFullHtml(code) {
  if (!strongs.lex) return `<div class="lex-full"><div class="rel-h">Lexicon</div><p class="sw-wait">${strongs.lexLoading ? "Loading the lexicon…" : "The lexicon could not be loaded (no internet?)."}</p></div>`;
  const m = lexMeaning(code);
  if (!m) return "";
  const view = lexView(), refs = lexRefs();
  const rowsFor = (v) => m.lines.map((l, i) => ({ ...l, i, html: lexLineView(l.html, v, refs) })).filter((l) => l.html);
  let rows = rowsFor(view);
  if (!rows.length && view === "short") rows = rowsFor("full");  // a few entries have no plain meaning line
  lex.rowHtml = Object.fromEntries(rows.map((l) => [l.i, l.html]));  // what + puts in the note (without the reference buttons)
  return `<div class="lex-full"><div class="lx-head"><span class="rel-h">${esc(m.source || "Lexicon")}</span>
      <span class="lx-views"><button type="button" class="fmt-opt lx-view${view === "short" ? " on" : ""}" data-v="short">Short</button><button type="button" class="fmt-opt lx-view${view === "full" ? " on" : ""}" data-v="full">Complete</button>
      ${view === "full" ? `<button type="button" class="fmt-opt lx-refs${refs ? " on" : ""}">Bible references</button>` : ""}</span></div>
    <ul class="lx-lines">${rows.map((l) => {
      const on = lex.picked.some((p) => p.key === `${code}:${l.i}`);
      return `<li class="d${l.depth}"><span class="lx-t">${lexLinkRefs(l.html)}</span><button type="button" class="lx-tick rel-tick${on ? " on" : ""}" data-i="${l.i}" aria-label="Add this line to the note too">${on ? "✓" : "+"}</button></li>`;
    }).join("")}</ul></div>`;
}
/* Bible references in the lexicon ("Luk.5:37", "Mrk 1:4, 9", "3Ki.19:16"): tapped, the verses open under the line.
   STEPBible's abbreviations; in the Greek lexicon (Abbott-Smith) the Old Testament is the Greek one (LXX), where
   1-4 Kingdoms are 1-2 Samuel and 1-2 Kings, and some books (Psalms) can be numbered differently. */
const STEP_ABBR = ("Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer " +
  "Lam Eze Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal Mat Mrk Luk Jhn Act Rom 1Co 2Co Gal Eph Php Col 1Th 2Th 1Ti 2Ti " +
  "Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev").split(" ");
const STEP_BOOKS = Object.fromEntries(STEP_ABBR.map((a, i) => [a.toLowerCase(), i]));
Object.assign(STEP_BOOKS, { mt: 39, mk: 40, lk: 41, jn: 42, acts: 43, la: 24, ps: 18, phi: 49, jude: 64 });
const APOCRYPHA = /^(?:[1-4]\s?)?(?:sir|wis|tob|jdth?|jdt|ma|mac|bar|sus|bel|es|esd|man|aza|lje)$/i;
/** {b, verses: [[c, v]], label} for a reference in the lexicon; {apocrypha} or null when it is not a Bible book. */
function lexRef(text, greek) {
  const m = text.match(/^\s*((?:[1-4]|I{1,3})\s?)?([A-Z][a-z]{1,3})\.?\s?(\d{1,3}):(\d{1,3})(?:[-–](\d{1,3}))?(.*)$/);
  if (!m) return null;
  const num = m[1] ? ({ I: "1", II: "2", III: "3" }[m[1].trim()] || m[1].trim()) : "";
  const abbr = num + m[2];
  if (APOCRYPHA.test(abbr)) return { apocrypha: true, label: text.trim() };
  let b = STEP_BOOKS[abbr.toLowerCase()];
  if (greek && /^[1-4]Ki$/.test(abbr)) b = { "1Ki": 8, "2Ki": 9, "3Ki": 10, "4Ki": 11 }[abbr];  // the LXX's Kingdoms
  if (b === undefined) b = findBook(abbr);
  if (b === undefined || b === null) return null;
  let c = +m[3];
  const verses = [];
  for (let v = +m[4]; v <= Math.max(+m[4], +(m[5] || m[4])) && verses.length < 12; v++) verses.push([c, v]);
  for (const x of (m[6] || "").matchAll(/,\s?(\d{1,3})(?::(\d{1,3}))?/g)) {
    if (verses.length >= 12) break;
    if (x[2]) { c = +x[1]; verses.push([c, +x[2]]); } else verses.push([c, +x[1]]);
  }
  return { b, verses, label: `${bookName(b, "en")} ${text.trim().replace(/^.*?(\d{1,3}:)/, "$1")}`, lxx: greek && b < 39 };
}
/** A KJV verse (Strong's edition) as plain text, or "" when the KJV has no such verse. */
function kjvPlain(b, c, v) {
  const t = strongs.bible && strongs.bible.books[b] && strongs.bible.books[b][c - 1] && strongs.bible.books[b][c - 1][v - 1];
  return t ? t.replace(/\{([^|}]*)\|\d+\}/g, "$1").replace(/[[\]]/g, "") : "";
}
/** The lexicon line with its Bible references as buttons (only in the window: not what goes into the note). */
const lexLinkRefs = (html) => html.replace(BIBLE_REF, (m) => (/^ib\./.test(m) ? m : `<button type="button" class="bref" data-ref="${esc(m)}">${m}</button>`));
/** The verses of a tapped reference, under its line. */
function toggleRefVerses(btn, greek) {
  const li = btn.closest("li"), key = btn.dataset.ref;
  const open = li.nextElementSibling && li.nextElementSibling.classList.contains("bref-li") && li.nextElementSibling.dataset.ref === key;
  for (const x of li.parentElement.querySelectorAll(".bref-li")) x.remove();
  for (const x of li.parentElement.querySelectorAll(".bref.on")) x.classList.remove("on");
  if (open) return;
  btn.classList.add("on");
  const r = lexRef(key, greek), box = el("li", "bref-li");
  box.dataset.ref = key;
  if (!r) box.append(el("div", "bref-v", `${key}: not found.`));
  else if (r.apocrypha) box.append(el("div", "bref-v", `${key}: in the Apocrypha, which is not in the KJV.`));
  else {
    for (const [c, v] of r.verses) {
      const p = el("div", "bref-v");
      p.append(el("b", "", `${bookName(r.b, "en")} ${c}:${v} `), kjvPlain(r.b, c, v) || "(not in the KJV with this number)");
      box.append(p);
    }
    if (r.lxx) box.append(el("div", "bref-note", "From the Greek Old Testament: its verse numbers can differ from the KJV."));
  }
  li.after(box);
}

/* "Where it is used": every KJV verse with the Strong's number, like a concordance (as on Blue Letter Bible): the
   books with how often (tap one to see only its verses), each verse whole with the word marked. Tapping a reference
   shows the verses around it; + puts the verse in the note too. */
function strongsVerses(code) {
  strongs.uses ||= new Map();
  if (strongs.uses.has(code)) return strongs.uses.get(code);
  const re = new RegExp(`\\|${code.slice(1)}\\}`), out = [];
  const [from, to] = code[0] === "G" ? [39, 66] : [0, 39];
  for (let b = from; b < to; b++) {
    strongs.bible.books[b].forEach((ch, ci) => ch.forEach((t, vi) => { if (t && re.test(t)) out.push([b, ci + 1, vi + 1]); }));
  }
  strongs.uses.set(code, out);
  return out;
}
/** A verse with the word itself marked. */
function useHtml(code, b, c, v) {
  const t = strongs.bible.books[b][c - 1][v - 1], n = code.slice(1);
  return esc(t).replace(/\{([^|}]*)\|(\d+)\}/g, (_, w, k) => (k === n ? `<mark>${w}</mark>` : w)).replace(/[[\]]/g, "");
}
const CONC_STEP = 150;  // verses drawn at a time (more while scrolling)
const concRows = (code) => { const all = strongsVerses(code); return lex.concBook == null ? all : all.filter(([b]) => b === lex.concBook); };
function concRow(code, b, c, v) {
  const key = `${b}:${c}:${v}`, on = lex.picked.some((p) => p.key === `v:${code}:${key}`);
  return `<li data-v="${key}"><button type="button" class="c-ref">${esc(STEP_ABBR[b])} ${c}:${v}</button>` +
    `<span class="c-t">${useHtml(code, b, c, v)}</span><button type="button" class="u-tick rel-tick${on ? " on" : ""}" aria-label="Add this verse to the note too">${on ? "✓" : "+"}</button></li>`;
}
function concordanceHtml(code) {
  if (!strongs.bible) return '<p class="sw-wait">Loading…</p>';
  const all = strongsVerses(code);
  if (!all.length) return '<p class="lex-small">This number is not in the KJV.</p>';
  const books = new Map();
  for (const [b] of all) books.set(b, (books.get(b) || 0) + 1);
  const rows = concRows(code), n = Math.min(rows.length, lex.concShown || CONC_STEP);
  return `<div class="conc-books"><button type="button" class="cb${lex.concBook == null ? " on" : ""}" data-b="">All <small>${all.length}</small></button>${
    [...books].map(([b, k]) => `<button type="button" class="cb${lex.concBook === b ? " on" : ""}" data-b="${b}">${esc(bookName(b, "en"))} <small>${k}</small></button>`).join("")}</div>
    <ol class="conc">${rows.slice(0, n).map(([b, c, v]) => concRow(code, b, c, v)).join("")}</ol>
    ${rows.length > n ? `<div class="conc-more">${rows.length - n} more…</div>` : ""}`;
}
/** The verses around a verse of the concordance, under it (tapped again: closed). */
function toggleContext(li, code) {
  const next = li.nextElementSibling, open = next && next.classList.contains("c-ctx");
  for (const x of li.parentElement.querySelectorAll(".c-ctx")) x.remove();
  for (const x of li.parentElement.querySelectorAll("li.ctx-on")) x.classList.remove("ctx-on");
  if (open) return;
  const [b, c, v] = li.dataset.v.split(":").map(Number);
  const box = el("li", "c-ctx");
  for (let k = v - 2; k <= v + 2; k++) {
    const t = kjvPlain(b, c, k);
    if (!t) continue;
    const p = el("div", k === v ? "c-now" : "");
    p.innerHTML = `<sup>${k}</sup> ${k === v ? useHtml(code, b, c, k) : esc(t)}`;
    box.append(p);
  }
  li.classList.add("ctx-on");
  li.after(box);
}
function pickVerse(code, key) {
  const k = `v:${code}:${key}`, at = lex.picked.findIndex((p) => p.key === k);
  if (at >= 0) { lex.picked.splice(at, 1); return; }
  const [b, c, v] = key.split(":").map(Number);
  lex.picked.push({ key: k, html: `<i>${esc(bookName(b, "en"))} ${c}:${v}</i> ${esc(kjvPlain(b, c, v))}` });
}
/** The preview of what goes into the note, after a change that does not redraw the window. */
function paintLexPreview() {
  const box = document.querySelector("#dialog .lex-preview");
  const code = lex.trail[lex.trail.length - 1];
  if (box) box.innerHTML = lexLines(code, [...lex.ticked]).map((l) => `<div>${l}</div>`).join("");
}

/* The window of a tapped KJV word. lex: {word, ref (the tapped word and its verse, kept while going to other
   entries), trail: [codes] (Back and the trail on top go back), ticked: Set of related words to add too}. */
let lex = null;
function showLexicon(code, word, ref, editor) {
  if (!lexEntry(code)) return toast(`${code} is not in Strong's dictionary.`);
  lex = { word, ref, editor, trail: [code], ticked: new Set(), picked: [], tab: lex && lex.tab };
  renderLex();
  if (!strongs.lex) loadLexicon().then(() => { if (lex && !$("overlay").classList.contains("hidden")) renderLex(); }, () => {});
}
function renderLex() {
  const code = lex.trail[lex.trail.length - 1], e = lexEntry(code), L = lexLang(e);
  const refBtn = (c, label) => {
    const x = lexEntry(c);
    if (!x) return esc(label || c);
    return `<button type="button" class="sref l-${lexLang(x).key}" data-s="${c}">${esc(x.xlit)} <small>${lexLang(x).name} ${c}</small></button>`;
  };
  // "H7241 (רָבִיב)" in the text: one button with the transliteration and the language instead
  const link = (s) => esc(lexTidy(s)).replace(/\b([HG]\d+)\b(?: \([^)]*\))?/g, (m, c) => refBtn(c, m));
  const rel = (c) => {
    const x = lexEntry(c);
    return `<li><button type="button" class="rel-go" data-s="${c}"><span class="badge l-${lexLang(x).key}">${lexLang(x).short}</span>
      <b>${esc(x.xlit)}</b> <span class="rel-lemma">${esc(x.lemma)}</span> ${lexGloss(x) ? `“${esc(lexGloss(x))}”` : ""} <small>${c}</small></button>
      <button type="button" class="rel-tick${lex.ticked.has(c) ? " on" : ""}" data-s="${c}" aria-label="Add this word to the note too">${lex.ticked.has(c) ? "✓" : "+"}</button></li>`;
  };
  const from = lexFrom(e), kids = lexChildren(code).filter((c) => !from.includes(c));
  const shown = lex.showAll ? kids : kids.slice(0, 8);
  const n = strongsCount(code), uses = strongs.bible ? strongsVerses(code).length : 0;
  const trail = lex.trail.map((c, i) => i === lex.trail.length - 1 ? `<span class="t-now">${esc(lexEntry(c).xlit)}</span>`
    : `<button type="button" class="t-step" data-i="${i}">${esc(lexEntry(c).xlit)}</button>`).join(" › ");
  const fmt = lexFormat(), tab = lex.tab || "lex";
  showDialog(`<div class="lex">
    <div class="lex-top">
      <div class="lex-trail">${lex.trail.length > 1 ? '<button type="button" class="lex-back">‹ Back</button>' : ""}
        <span class="t-word">${esc(lex.word)}</span> <span class="lex-ref">${esc(lex.ref)}</span>${lex.trail.length > 1 ? ` › ${trail}` : ""}
        <button type="button" id="lex-x" class="lex-x" aria-label="Close">✕</button></div>
      <div class="lex-headline">
        <div class="lex-lemma" lang="${L.key === "g" ? "el" : "he"}" dir="${L.key === "g" ? "ltr" : "rtl"}">${esc(e.lemma)}</div>
        <div><div class="lex-badge l-${L.key}">${L.name.toUpperCase()} · ${L.part}</div>
          <div class="lex-sub l-${L.key}">${esc(e.xlit)}${e.pron ? ` · <i>${esc(e.pron)}</i>` : ""} · Strong's ${code}</div>
          <div class="lex-small">${n === 0 ? "Not" : n === 1 ? "Once" : `${n} times`} in the KJV${uses && uses !== n ? `, in ${uses} verses` : ""}</div></div>
      </div>
      <div class="lex-tabs"><button type="button" data-t="lex" class="${tab === "lex" ? "on" : ""}">Meaning</button>
        <button type="button" data-t="conc" class="${tab === "conc" ? "on" : ""}">Where it is used${uses ? ` · ${uses}` : ""}</button></div>
    </div>
    <div class="lex-body" data-tab="${tab}">
      <div class="lex-col lex-left">
        <p class="lex-def">${link(e.def)}</p>
        ${e.deriv ? `<p class="lex-small"><b>Origin</b> ${link(e.deriv)}</p>` : ""}
        ${e.kjv ? `<p class="lex-small"><b>In the KJV</b> ${link(e.kjv)}</p>` : ""}
        ${lexFullHtml(code)}
        ${from.length || kids.length ? `<div class="lex-rel">
          ${from.length ? `<div class="rel-h">Comes from</div><ul>${from.map(rel).join("")}</ul>` : ""}
          ${kids.length ? `<div class="rel-h">Words that come from it</div><ul>${shown.map(rel).join("")}</ul>
            ${kids.length > shown.length ? `<button type="button" class="rel-more">${kids.length - shown.length} more…</button>` : ""}` : ""}
          <div class="rel-tip">Tap a word to open it; + adds it to the note as well.</div></div>` : ""}
        <p class="lex-credit">Strong's dictionaries: Open Scriptures (CC-BY-SA) · KJV with Strong's numbers: CrossWire / eBible.org ·
          Lexicons (BDB abridged, Abbott-Smith): Tyndale House Cambridge / <a href="https://STEPBible.github.io/STEPBible-Data" target="_blank" rel="noopener">STEPBible.org</a> (CC BY 4.0)</p>
      </div>
      <div class="lex-col lex-right">
        <div class="rel-h conc-h">Where it is used · ${uses} verse${uses === 1 ? "" : "s"} in the KJV</div>
        ${concordanceHtml(code)}
        <div class="rel-tip">Tap a reference for the verses around it; + adds the verse to the note as well.</div>
      </div>
    </div>
    <div class="lex-foot">
      <div class="lex-fmt"><span>Add as</span>${Object.entries(LEX_FORMATS).map(([k, v]) =>
        `<button type="button" class="fmt-opt${k === fmt ? " on" : ""}" data-f="${k}">${v}</button>`).join("")}</div>
      <div class="lex-preview note-doc">${lexLines(code, [...lex.ticked]).map((l) => `<div>${l}</div>`).join("")}</div>
      <div class="buttons"><button id="lex-copy" class="ghost">Copy</button><button id="lex-close" class="ghost">Close</button>
        <button id="lex-add" class="primary">Add to note</button></div>
    </div></div>`, (d) => {
    d.classList.add("lex-dialog");
    const go = (c) => { if (lexEntry(c)) { lex.trail.push(c); lex.showAll = false; lex.concBook = null; lex.concShown = 0; renderLex(); } };
    d.querySelector("#lex-close").onclick = closeDialog;
    d.querySelector("#lex-x").onclick = closeDialog;
    for (const b of d.querySelectorAll(".lex-tabs button")) b.onclick = () => { lex.tab = b.dataset.t; keep(renderLex); };
    for (const b of d.querySelectorAll(".bref")) b.onclick = () => toggleRefVerses(b, code[0] === "G");
    // the concordance: books, references (the verses around), + (into the note), more while scrolling
    const right = d.querySelector(".lex-right");
    for (const b of d.querySelectorAll(".cb")) b.onclick = () => { lex.concBook = b.dataset.b === "" ? null : +b.dataset.b; lex.concShown = 0; renderLex(); };
    right.addEventListener("click", (ev) => {
      const li = ev.target.closest(".conc > li[data-v]");
      if (!li) return;
      if (ev.target.closest(".u-tick")) {
        const t = ev.target.closest(".u-tick");
        pickVerse(code, li.dataset.v);
        t.classList.toggle("on");
        t.textContent = t.classList.contains("on") ? "✓" : "+";
        paintLexPreview();
      } else if (ev.target.closest(".c-ref")) toggleContext(li, code);
    });
    const more = d.querySelector(".conc-more");
    if (more) {  // the next verses, when scrolled near the end (or "… more" tapped)
      const grow = () => {
        if (!more.isConnected) return;
        const rows = concRows(code), from = d.querySelectorAll(".conc > li[data-v]").length, to = Math.min(rows.length, from + CONC_STEP);
        d.querySelector(".conc").insertAdjacentHTML("beforeend", rows.slice(from, to).map(([b, c, v]) => concRow(code, b, c, v)).join(""));
        lex.concShown = to;
        if (to >= rows.length) more.remove(); else more.textContent = `${rows.length - to} more…`;
      };
      more.onclick = grow;
      right.addEventListener("scroll", () => { if (right.scrollTop + right.clientHeight > right.scrollHeight - 600) grow(); }, { passive: true });
    }
    const back = d.querySelector(".lex-back");
    if (back) back.onclick = () => { lex.trail.pop(); lex.concBook = null; lex.concShown = 0; renderLex(); };
    for (const b of d.querySelectorAll(".t-step")) b.onclick = () => { lex.trail.length = +b.dataset.i + 1; lex.concBook = null; lex.concShown = 0; renderLex(); };
    for (const b of d.querySelectorAll(".sref, .rel-go")) b.onclick = () => go(b.dataset.s);
    for (const b of d.querySelectorAll(".lx-tick")) {
      b.onclick = () => {
        const key = `${code}:${b.dataset.i}`, at = lex.picked.findIndex((p) => p.key === key);
        if (at >= 0) lex.picked.splice(at, 1);
        else lex.picked.push({ key, html: lex.rowHtml[b.dataset.i] });  // as shown
        keep(renderLex);
      };
    }
    for (const b of d.querySelectorAll(".lx-view")) b.onclick = () => { store.set("lexView", b.dataset.v); keep(renderLex); };
    const refsBtn = d.querySelector(".lx-refs");
    if (refsBtn) refsBtn.onclick = () => { store.set("lexRefs", !lexRefs()); keep(renderLex); };
    for (const b of d.querySelectorAll(".rel-tick:not(.lx-tick):not(.u-tick)")) {
      b.onclick = () => { const c = b.dataset.s; if (lex.ticked.has(c)) lex.ticked.delete(c); else lex.ticked.add(c); keep(renderLex); };
    }
    const relMore = d.querySelector(".rel-more");
    if (relMore) relMore.onclick = () => { lex.showAll = true; keep(renderLex); };
    for (const b of d.querySelectorAll(".fmt-opt[data-f]")) b.onclick = () => { store.set("lexFormat", b.dataset.f); keep(renderLex); };
    const lines = () => lexLines(code, [...lex.ticked]);
    d.querySelector("#lex-copy").onclick = async () => {
      try { await navigator.clipboard.writeText(lines().map(htmlText).join("\n")); toast("Copied"); } catch { toast("Copying is not possible here."); }
    };
    d.querySelector("#lex-add").onclick = () => {
      const l = lines();
      closeDialog();
      toast(insertInNote(l, lex.editor && lex.editor()) ? `Added to the note: ${e.xlit} (${code})` : "No note open to add to.");
    };
  });
  /** Redraw, keeping where both columns were scrolled to. */
  function keep(fn) {
    const tops = [...document.querySelectorAll("#dialog .lex-col")].map((x) => x.scrollTop);
    fn();
    document.querySelectorAll("#dialog .lex-col").forEach((x, i) => { x.scrollTop = tops[i] || 0; });
  }
}
/* Where the cursor was in a note (tapping a word moves the selection away from it). */
let noteCaret = null, noteWords = null;  // noteWords: the words selected last in a note
document.addEventListener("selectionchange", () => {
  const s = getSelection();
  if (!s.rangeCount) return;
  const r = s.getRangeAt(0), n = r.startContainer;
  const ed = (n.nodeType === 1 ? n : n.parentElement);
  const note = ed && ed.closest && ed.closest(".note-editor");
  if (note) { noteCaret = { ed: note, range: r.cloneRange() }; noteWords = r.collapsed ? null : noteCaret; }
});
/** Puts lines (html) in the note: where the cursor was in it, else at its end. False: no note open. */
function insertInNote(lines, preferred) {
  const body = $("note-body");
  const ed = preferred || (noteCaret && body.contains(noteCaret.ed) ? noteCaret.ed : body.querySelector(".note-editor"));
  if (!ed || !body.contains(ed)) return false;
  if (noteCaret && noteCaret.ed === ed && ed.contains(noteCaret.range.startContainer)) {
    ed.focus();
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(noteCaret.range);
  } else {  // at the end of the note's last line (inside it, so it is known whether that line is empty)
    placeCaretAtEnd(ed);
    const last = ed.lastElementChild;
    if (last && /^(DIV|P|H1|H2|H3)$/.test(last.tagName)) {
      const r = document.createRange();
      r.selectNodeContents(last); r.collapse(false);
      getSelection().removeAllRanges(); getSelection().addRange(r);
    }
  }
  // on a line of its own, with an empty line after it to type on
  const block = editorBlock().block;
  if (block && noteText(block.innerHTML)) document.execCommand("insertParagraph");
  for (const html of lines) {
    document.execCommand("insertHTML", false, html);
    document.execCommand("insertParagraph");
  }
  noteChanged(ed);
  return true;
}

/** What the export is waiting for: "" when ready; otherwise a line to show. */
let exportWait = "";
/** Loads what the export needs (the other Bible, the tables, sermon texts). */
function prepareExport(list) {
  const lang = exportLang();
  return prepareIn(list, lang, (text) => { if (exportLang() === lang) exportWait = text; });
}
/** Loads the texts of a list in a language ("": as on this device). say: what it is waiting for, or what is not there.
    second: they come next to another language (slides.js). */
async function prepareIn(list, lang, say, second = false) {
  const jobs = [];
  for (const it of passages(list.items)) {
    if (it.kind === "sermon") jobs.push(loadSermonParas(it), lang ? loadSermonParas(it, mhLang(lang)) : null);
    if (it.kind === "sermon" && lang && !(state.sermonIndex[String(it.code).toUpperCase()] || {})[mhLang(lang)]) jobs.push(loadTitles(mhLang(lang)));
  }
  const target = lang && bibleFor(lang);
  let wait = target && !bibleCache[target.id] ? `Loading the ${target.id} for ${EXPORT_LANGS[lang]}…${second ? "" : " until then the texts are as on this device."}` : "";
  say(wait);
  if (target) {
    jobs.push(loadVerseTables(), loadBibleData(target.id).catch(() => {
      say(wait = `The ${target.id} could not be loaded (no internet?): ${second ? "the verses are in one language" : "the texts stay as on this device"}.`);
      return null;
    }));
  }
  for (const it of passages(list.items)) {
    jobs.push(...carryNeeds(it, it.kind === "sermon" ? (lang ? mhLang(lang) : sermonLang(it)) : lang ? bibleForItem(it, lang).id : state.bibleId, true));
  }
  await Promise.all(jobs);
  if (!target || bibleCache[target.id]) say(wait = "");
  if (lang && !wait) {
    const missing = passages(list.items).filter((it) => it.kind === "sermon" && sermonLang(it) !== mhLang(lang)
      && !(paraCache[`${mhLang(lang)}/${it.code}`] || []).length).map((it) => it.code);
    if (missing.length) say(`Not in ${EXPORT_LANGS[lang]} at Message Hub: ${[...new Set(missing)].join(", ")}. ` +
      (second ? "Those slides are in one language." : "Those sermon texts stay as on this device."));
  }
}
/** A note as formatted text in the outline. */
function noteBlock(html) {
  const box = el("div", "o-note note-doc");
  box.innerHTML = cleanNote(noteHtml(html));
  return box;
}
function renderOutline(list) {
  const box = $("outline");
  if (!box) return;
  box.innerHTML = "";
  const wait = $("o-wait");
  if (wait) { wait.textContent = exportWait; wait.classList.toggle("hidden", !exportWait); }
  if (exportWhen(list)) box.append(el("p", "o-when", exportWhen(list)));
  for (const it of list.items) {
    if (it.title && !noteText(it.text)) continue;  // what it shows is at the top already
    if (it.pic) {
      const sec = el("div", "o-item"), img = el("img", "o-pic");
      img.alt = ""; if (it.thumb) img.src = it.thumb;
      picUrl(it.pic).then((url) => { if (url) img.src = url; });
      sec.append(el("div", "o-ref", picName(it)), img);
      if (it.note && withNotes()) sec.append(noteBlock(it.note));
      box.append(sec);
      continue;
    }
    if (isNote(it)) { if (withNotes()) box.append(noteBlock(it.text)); continue; }
    const sec = el("div", "o-item");
    const { label, src, paras } = exportItem(it);
    sec.append(el("div", "o-ref", label));
    if (!withTexts()) { /* the references (and notes) only */ }
    else if (paras) for (const [n, t, key] of paras) sec.append(passageP("o-text", it, src, n, t, key));
    else sec.append(el("p", "o-text", it.snippet || ""));
    if (it.note && withNotes()) sec.append(noteBlock(it.note));
    box.append(sec);
  }
}
/** The date and the place of a list; in presenter mode as its title slide has them. */
const exportWhen = (list) => whenText(list) || (list.items.find((it) => it.head) || { head: {} }).head.when || "";
function outlineText(list) {
  const lines = [list.name || "Outline", ...(exportWhen(list) ? [exportWhen(list)] : []), ""];
  for (const it of list.items) {
    if (it.title && !noteText(it.text)) continue;
    if (it.pic) { lines.push(`[Picture: ${picName(it)}]`, ...(it.note && withNotes() ? [noteText(it.note)] : []), ""); continue; }
    if (isNote(it)) { if (withNotes()) lines.push(noteText(it.text), ""); continue; }
    const { label, paras } = exportItem(it);
    lines.push(label);
    if (!withTexts()) { /* the references (and notes) only */ }
    else if (paras) for (const [n, t] of paras) lines.push(`${n} ${t}`);
    else if (it.snippet) lines.push(it.snippet);
    if (it.note && withNotes()) lines.push(noteText(it.note));
    lines.push("");
  }
  return lines.join("\n").trim();
}
let textsOverride = null;  // for the open outline: with or without the texts (null: as last time)
function withTexts() {
  if (textsOverride !== null) return textsOverride;
  return store.get("outlineTexts", true);
}
const withNotes = () => textsOverride === false || store.get("outlineNotes", true);  // All notes' export: always the notes
const outlineFmt = () => store.get("outlineFmt", true);

// ---------------------------------------------------------------- the outline as a Word document (.docx)
/* A .docx is a zip of a few XML files. Made here, without a library: titles and headings become
   Word's own styles, so the document has a navigation pane; the formatting of the notes comes along. */
const WORD_FONTS = { serif: "Georgia", rounded: "Arial Rounded MT Bold", mono: "Courier New", hand: "Segoe Print" };
const hex2 = (n) => Math.round(n).toString(16).padStart(2, "0").toUpperCase();
const markerHex = (name) => { const [r, g, b, a] = MARKERS[name]; return [r, g, b].map((c) => hex2(c * a + 255 * (1 - a))).join(""); };
const xml = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** A note as Word paragraphs: [{style, runs: [{text, fmt} | {br}]}]. */
function noteParas(html, num = null) {
  const t = document.createElement("template");
  t.innerHTML = cleanNote(noteHtml(html));
  const out = [];
  let cur = null;
  const para = (style, prefix) => { cur = { style, runs: prefix ? [{ text: prefix, fmt: {} }] : [] }; out.push(cur); };
  const heading = (tag) => {  // numbered headings: the number in front, counting on through the notes (num)
    para({ H1: "Heading1", H2: "Heading2", H3: "Heading3" }[tag] || "Normal");
    const n = num && headingNumber(tag, num);
    if (n) cur.runs.push({ text: `${n} `, fmt: {} });
  };
  const walk = (node, fmt) => {
    for (const c of node.childNodes) {
      if (c.nodeType === 3) { if (!cur) para("Normal"); cur.runs.push({ text: c.data, fmt }); continue; }
      const tag = c.tagName;
      if (tag === "BR") { if (!cur) para("Normal"); else if (c.nextSibling) cur.runs.push({ br: true }); continue; }
      if (tag === "UL" || tag === "OL" || (/^(DIV|P|H1|H2|H3)$/.test(tag) && c.querySelector("div, p, h1, h2, h3, ul, ol"))) {
        cur = null; walk(c, fmt); cur = null; continue;  // holds blocks of its own
      }
      if (/^(DIV|P|H1|H2|H3)$/.test(tag)) { heading(tag); walk(c, fmt); cur = null; continue; }
      if (tag === "LI") {
        const list = c.parentElement, kind = listKind(list);
        para("ListItem", `${listMark(c, ["•", "–"])}\t`);
        cur.level = listDepth(c);
        cur.list = kind === "check" && c.classList.contains("checked") ? "checked" : kind;
        if (kind === "ol") { let top = list; for (let p = list; p; p = p.parentElement) if (p.tagName === "OL") top = p; cur.ol = top; }  // it counts on in there
        walk(c, fmt); cur = null; continue;
      }
      const f = { ...fmt };
      if (/^(B|STRONG)$/.test(tag)) f.b = true;
      if (/^(I|EM)$/.test(tag)) f.i = true;
      if (tag === "U") f.u = true;
      if (/^(S|STRIKE)$/.test(tag)) f.s = true;
      if (tag === "MARK" || tag === "SPAN") {
        const st = inlineStyle(c);
        if (st.marker) f.fill = markerHex(st.marker);
        if (st.color) f.color = TEXT_COLORS[st.color].map(hex2).join("");
        if (st.font) f.font = WORD_FONTS[st.font];
      }
      walk(c, f);
    }
  };
  walk(t.content, {});
  return out;
}
function runXml(r) {
  if (r.br) return "<w:r><w:br/></w:r>";
  const f = r.fmt || {};
  const pr = (f.font ? `<w:rFonts w:ascii="${f.font}" w:hAnsi="${f.font}" w:cs="${f.font}"/>` : "") + (f.b ? "<w:b/>" : "") +
    (f.i ? "<w:i/>" : "") + (f.s ? "<w:strike/>" : "") + (f.color ? `<w:color w:val="${f.color}"/>` : "") +
    (f.u ? '<w:u w:val="single"/>' : "") + (f.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${f.fill}"/>` : "");
  const body = String(r.text).split("\n").map((line) => line.split("\t")
    .map((s) => (s ? `<w:t xml:space="preserve">${xml(s)}</w:t>` : "")).join("<w:tab/>")).join("<w:br/>");
  return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ""}${body}</w:r>`;
}
const paraXml = (p) => `<w:p><w:pPr><w:pStyle w:val="${p.style}"/>${p.numId ? `<w:numPr><w:ilvl w:val="${p.level}"/><w:numId w:val="${p.numId}"/></w:numPr>` : ""}</w:pPr>` +
  `${p.runs.slice(p.numId ? 1 : 0).map(runXml).join("")}</w:p>`;
/** Word's own lists, with levels (Tab and Shift+Tab work there). Gives the list items their list; returns numbering.xml. */
function wordLists(paras, W) {
  const levels = (mark) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
    const [fmt, text, font] = mark(i);
    return `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/>` +
      `<w:pPr><w:ind w:left="${567 + i * 425}" w:hanging="340"/></w:pPr>${font ? `<w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}" w:hint="default"/></w:rPr>` : ""}</w:lvl>`;
  }).join("");
  const kinds = [() => ["bullet", "•", "Calibri"], () => ["bullet", "☐", "Segoe UI Symbol"], () => ["bullet", "☑", "Segoe UI Symbol"]];
  kinds[0] = (i) => ["bullet", ["•", "–"][i % 2], "Calibri"];
  // numbers: 1. → a. → i., from the level the numbered list starts at
  for (let from = 0; from < 5; from++) kinds.push((i) => [["decimal", "lowerLetter", "lowerRoman"][(i - from + 9) % 3], `%${i + 1}.`]);
  const nums = [0, 1, 2], tops = new Map();
  for (const p of paras) {
    if (!p.list) continue;
    p.level = Math.min(p.level, 8);
    if (p.list !== "ol") { p.numId = { ul: 1, check: 2, checked: 3 }[p.list]; continue; }
    if (!tops.has(p.ol)) { nums.push(3 + Math.min(p.level, 4)); tops.set(p.ol, nums.length); }  // every numbered list starts at 1
    p.numId = tops.get(p.ol);
  }
  const restart = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<w:lvlOverride w:ilvl="${i}"><w:startOverride w:val="1"/></w:lvlOverride>`).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ${W}>` +
    kinds.map((k, i) => `<w:abstractNum w:abstractNumId="${i}"><w:multiLevelType w:val="hybridMultilevel"/>${levels(k)}</w:abstractNum>`).join("") +
    nums.map((a, i) => `<w:num w:numId="${i + 1}"><w:abstractNumId w:val="${a}"/>${a > 2 ? restart : ""}</w:num>`).join("") + "</w:numbering>";
}

/** The outline as paragraphs [{style, runs}]: for Word and for the PDF. */
function outlineParas(list) {
  const paras = [{ style: "Title", runs: [{ text: list.name || "Outline" }] }];
  if (exportWhen(list)) paras.push({ style: "", runs: [{ text: exportWhen(list) }] });
  const num = numberedHeadings(list) ? { h2: 0, h3: 0 } : null;  // the same numbers as in the notes
  for (const it of list.items) {
    if (it.title && !noteText(it.text)) continue;
    if (it.pic) { paras.push({ style: "Reference", runs: [{ text: `Picture: ${picName(it)}` }] }); if (it.note && withNotes()) paras.push(...noteParas(it.note, num)); continue; }
    if (isNote(it)) { if (withNotes()) paras.push(...noteParas(it.text, num)); continue; }
    const { label, src, paras: texts } = exportItem(it);
    paras.push({ style: "Reference", runs: [{ text: label }] });
    if (!withTexts()) { /* the references (and notes) only */ }
    else if (texts) {
      for (const [n, t, key] of texts) {
        const segs = fmtFor(it, src, key, t);
        const runs = segs ? segs.map(([text, b, i, u, c]) => ({ text, fmt: { b, i, u, color: c ? SCREEN_COLORS_LIGHT[c].slice(1) : undefined } }))
                          : [{ text: t }];
        paras.push({ style: "Passage", runs: [{ text: `${n} `, fmt: { b: true, color: "E3815F", font: "Calibri" } }, ...runs] });
      }
    } else if (it.snippet) paras.push({ style: "Passage", runs: [{ text: it.snippet }] });
    if (it.note && withNotes()) paras.push(...noteParas(it.note, num));
  }
  return paras;
}
function outlineDocx(list) {
  const paras = outlineParas(list);
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
  const numbering = wordLists(paras, W);
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${paras.map(paraXml).join("")}` +
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const style = (id, name, ppr, rpr, extra = "") => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/>` +
    `<w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>${extra}<w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}>` +
    '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/>' +
    `<w:sz w:val="23"/><w:szCs w:val="23"/><w:lang w:val="${{ nl: "nl-NL", en: "en-GB", fr: "fr-FR" }[exportLang() || bibleLang()]}"/></w:rPr></w:rPrDefault>` +
    '<w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
    style("Title", "Title", '<w:spacing w:after="240"/>', '<w:b/><w:color w:val="324158"/><w:sz w:val="48"/><w:szCs w:val="48"/>') +
    style("Heading1", "heading 1", '<w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="0"/>', '<w:b/><w:sz w:val="36"/><w:szCs w:val="36"/>') +
    style("Heading2", "heading 2", '<w:keepNext/><w:spacing w:before="200" w:after="60"/><w:outlineLvl w:val="1"/>', '<w:b/><w:sz w:val="30"/><w:szCs w:val="30"/>') +
    style("Heading3", "heading 3", '<w:keepNext/><w:spacing w:before="160" w:after="40"/><w:outlineLvl w:val="2"/>', '<w:b/><w:sz w:val="26"/><w:szCs w:val="26"/>') +
    style("Reference", "Reference", '<w:keepNext/><w:pBdr><w:top w:val="single" w:sz="4" w:space="6" w:color="D5DCE4"/></w:pBdr><w:spacing w:before="280" w:after="80"/>',
          '<w:b/><w:color w:val="324158"/><w:sz w:val="26"/><w:szCs w:val="26"/>') +
    style("Passage", "Passage", '<w:pBdr><w:left w:val="single" w:sz="8" w:space="8" w:color="D5DCE4"/></w:pBdr><w:spacing w:after="60"/><w:ind w:left="200"/>',
          '<w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia"/><w:color w:val="404B5A"/>') +
    style("ListItem", "List item", '<w:tabs><w:tab w:val="left" w:pos="567"/></w:tabs><w:ind w:left="567" w:hanging="283"/><w:spacing w:after="40"/>', "") +
    "</w:styles>";
  const files = {
    "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>',
    "_rels/.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    "word/_rels/document.xml.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>',
    "word/document.xml": doc,
    "word/styles.xml": styles,
    "word/numbering.xml": numbering,
  };
  const name = exportName(list, "Outline");
  return new File([zipFiles(files)], `${name}.docx`, { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}

// ---------------------------------------------------------------- the outline as a PDF
/* Also made here, without a library: printing from the page does nothing in an app on the iPad's Home
   Screen. The PDF's built-in fonts (Helvetica, Times, Courier) cover the Western European letters;
   they have the widths of Arial, Times New Roman and Courier New, which a canvas measures. */
const PDF_FONTS = {
  sans: ["Helvetica", "Helvetica-Bold", "Helvetica-Oblique", "Helvetica-BoldOblique", "Arial, Helvetica, sans-serif"],
  serif: ["Times-Roman", "Times-Bold", "Times-Italic", "Times-BoldItalic", '"Times New Roman", Times, serif'],
  mono: ["Courier", "Courier-Bold", "Courier-Oblique", "Courier-BoldOblique", '"Courier New", Courier, monospace'],
};
const PDF_STYLES = {
  Title: { size: 22, b: true, color: "324158", after: 14 },
  Heading1: { size: 17, b: true, before: 12, after: 4, keep: true },
  Heading2: { size: 14.5, b: true, before: 10, after: 3, keep: true },
  Heading3: { size: 12.5, b: true, before: 8, after: 2, keep: true },
  Reference: { size: 12.5, b: true, color: "324158", before: 16, after: 4, keep: true, rule: true },
  Passage: { size: 11, font: "serif", color: "404B5A", after: 3, indent: 12, bar: true },
  Normal: { size: 11, after: 4 },
  ListItem: { size: 11, after: 2, indent: 28, hang: 16 },
};
const WIN_ANSI = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87,
  0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92,
  0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A,
  0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F };
/** Text as a PDF hex string in WinAnsi (letters the fonts do not have become "?"). */
function pdfHex(t) {
  let out = "";
  for (const ch of t) {
    const c = ch.codePointAt(0);
    const b = (c >= 0x20 && c < 0x7F) || (c >= 0xA0 && c < 0x100) ? c : WIN_ANSI[c] || (c === 0x2212 ? 0x2D : 0x3F);
    out += hex2(b);
  }
  return `<${out}>`;
}
/** UTF-16 hex string, for the document title. */
const pdfUtf16 = (t) => { const s = String(t);
  return `<FEFF${[...Array(s.length).keys()].map((k) => s.charCodeAt(k).toString(16).padStart(4, "0")).join("").toUpperCase()}>`; };

function outlinePdf(list) {
  const PW = 595.28, PH = 841.89, M = 56;
  const ctx = document.createElement("canvas").getContext("2d");
  const fonts = new Map();  // PDF font name → "F1", "F2"…
  const fontRef = (fam, b, i) => {
    const name = PDF_FONTS[fam][(b ? 1 : 0) + (i ? 2 : 0)];
    if (!fonts.has(name)) fonts.set(name, `F${fonts.size + 1}`);
    return fonts.get(name);
  };
  const measure = (t, fam, b, i, size) => {
    ctx.font = `${i ? "italic " : ""}${b ? "bold " : ""}100px ${PDF_FONTS[fam][4]}`;
    return (ctx.measureText(t.replace(/☑/g, "[x]").replace(/☐/g, "[ ]")).width * size) / 100;
  };
  const rgb = (hex) => [0, 2, 4].map((k) => +(parseInt(hex.slice(k, k + 2), 16) / 255).toFixed(3)).join(" ");
  const num = (v) => +v.toFixed(2);
  const pages = [];
  let ops, y;
  const newPage = () => { ops = []; pages.push(ops); y = PH - M; };
  newPage();

  for (const p of outlineParas(list)) {
    const st = PDF_STYLES[p.style] || PDF_STYLES.Normal, size = st.size, lh = size * 1.38;
    let runs = p.runs, prefix = null;
    if (p.style === "ListItem" && runs[0] && typeof runs[0].text === "string" && runs[0].text.includes("\t")) {
      prefix = runs[0].text.split("\t")[0].replace("☑", "[x]").replace("☐", "[ ]");
      runs = runs.slice(1);
    }
    // the words, each with its look
    const toks = [];
    for (const r of runs) {
      if (r.br) { toks.push({ br: true }); continue; }
      const f = r.fmt || {};
      const fam = f.font === "Courier New" ? "mono" : f.font === "Georgia" ? "serif" : f.font ? "sans" : st.font || "sans";
      const look = { fam, b: !!(f.b || st.b), i: !!f.i, u: !!f.u, s: !!f.s, color: f.color || st.color || "1F2733", fill: f.fill };
      String(r.text).replace(/☑/g, "[x]").replace(/☐/g, "[ ]").split("\n").forEach((line, k) => {
        if (k) toks.push({ br: true });
        for (const t of line.replace(/[\t ]/g, " ").split(/( +)/)) {
          if (t) toks.push({ ...look, t, space: t[0] === " ", w: measure(t, fam, look.b, look.i, size) });
        }
      });
    }
    // into lines
    const x0 = M + (st.indent || 0) + (p.level || 0) * 18, avail = PW - M - x0, lines = [[]];
    let w = 0;
    for (const tk of toks) {
      let line = lines[lines.length - 1];
      if (tk.br) { lines.push([]); w = 0; continue; }
      if (tk.space && !line.length) continue;
      if (!tk.space && line.length && w + tk.w > avail) {
        while (line.length && line[line.length - 1].space) line.pop();
        line = []; lines.push(line); w = 0;
      }
      line.push(tk); w += tk.w;
    }
    // onto the pages
    if (y < PH - M) y -= st.before || 0;
    const need = lh * Math.min(lines.length, 2) + (st.keep ? lh * 2 : 0);
    if (y - need < M) newPage();
    if (st.rule) {
      ops.push(`0.835 0.863 0.894 RG 0.5 w ${M} ${num(y + 2)} m ${num(PW - M)} ${num(y + 2)} l S`);
      y -= 6;
    }
    lines.forEach((line, k) => {
      if (y - lh < M) newPage();
      const base = y - size * 1.02;
      if (st.bar) ops.push(`0.835 0.863 0.894 RG 1.5 w ${M + 2} ${num(y)} m ${M + 2} ${num(y - lh - (k === lines.length - 1 ? st.after || 0 : 0))} l S`);
      if (prefix && k === 0) {
        ops.push(`BT /${fontRef("sans", false, false)} ${size} Tf ${rgb("1F2733")} rg ${num(x0 - st.hang)} ${num(base)} Td ${pdfHex(prefix)} Tj ET`);
      }
      // words that look the same go out as one piece of text
      const same = (a, b) => a.fam === b.fam && a.b === b.b && a.i === b.i && a.u === b.u && a.s === b.s
        && a.color === b.color && a.fill === b.fill;
      const groups = [];
      for (const tk of line) {
        const g = groups[groups.length - 1];
        if (g && same(g, tk)) { g.t += tk.t; g.w += tk.w; g.space = g.space && tk.space; } else groups.push({ ...tk });
      }
      let x = x0;
      for (const tk of groups) {
        if (tk.fill) ops.push(`${rgb(tk.fill)} rg ${num(x)} ${num(base - size * 0.25)} ${num(tk.w)} ${num(size * 1.2)} re f`);
        if (!tk.space) ops.push(`BT /${fontRef(tk.fam, tk.b, tk.i)} ${size} Tf ${rgb(tk.color)} rg ${num(x)} ${num(base)} Td ${pdfHex(tk.t)} Tj ET`);
        if (tk.u || tk.s) {
          const ly = tk.u ? base - size * 0.12 : base + size * 0.3;
          ops.push(`${rgb(tk.color)} RG ${num(size * 0.06)} w ${num(x)} ${num(ly)} m ${num(x + tk.w)} ${num(ly)} l S`);
        }
        x += tk.w;
      }
      y -= lh;
    });
    y -= st.after || 0;
  }

  // page numbers, then the file itself
  const foot = fontRef("sans", false, false);
  pages.forEach((o, k) => {
    const t = `${k + 1} / ${pages.length}`;
    o.push(`BT /${foot} 8.5 Tf 0.55 0.6 0.66 rg ${num(PW / 2 - measure(t, "sans", false, false, 8.5) / 2)} ${M / 2} Td ${pdfHex(t)} Tj ET`);
  });
  const objs = ["", ""];  // 1: the catalog, 2: the page tree (filled in below)
  const add = (s) => objs.push(s);
  const fontObjs = [...fonts].map(([name, id]) => `/${id} ${add(`<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`)} 0 R`);
  const res = `<< /Font << ${fontObjs.join(" ")} >> >>`;
  const kids = pages.map((o) => {
    const content = o.join("\n");
    const c = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    return `${add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources ${res} /Contents ${c} 0 R >>`)} 0 R`;
  });
  objs[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objs[1] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${kids.length} >>`;
  const info = add(`<< /Title ${pdfUtf16(list.name || "Outline")} /Producer (Bible Present) >>`);
  let out = "%PDF-1.4\n";
  const offsets = objs.map((o, k) => { const at = out.length; out += `${k + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const name = exportName(list, "Outline");
  return new File([new TextEncoder().encode(out)], `${name}.pdf`, { type: "application/pdf" });
}

/** A zip file (stored, not compressed) of {name: text or bytes}. */
let crcTable = null;
function crc32(bytes) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
  }
  let c = 0xFFFFFFFF;
  for (const b of bytes) c = crcTable[(c ^ b) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function zipFiles(files) {
  const enc = new TextEncoder(), parts = [], central = [];
  const d = new Date();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nameBytes = enc.encode(name), data = typeof text === "string" ? enc.encode(text) : text, crc = crc32(data);
    const head = (sig, extra) => {
      const h = new DataView(new ArrayBuffer(extra ? 46 : 30));
      let i = 0;
      const u32 = (v) => { h.setUint32(i, v, true); i += 4; }, u16 = (v) => { h.setUint16(i, v, true); i += 2; };
      u32(sig);
      if (extra) u16(20);  // made by
      u16(20); u16(0x0800); u16(0); u16(time); u16(date); u32(crc); u32(data.length); u32(data.length); u16(nameBytes.length); u16(0);
      if (extra) { u16(0); u16(0); u16(0); u32(0); u32(offset); }
      return new Uint8Array(h.buffer);
    };
    const local = head(0x04034B50, false);
    parts.push(local, nameBytes, data);
    central.push(head(0x02014B50, true), nameBytes);
    offset += local.length + nameBytes.length + data.length;
  }
  const size = central.reduce((s, p) => s + p.length, 0), n = Object.keys(files).length;
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054B50, true); end.setUint16(8, n, true); end.setUint16(10, n, true);
  end.setUint32(12, size, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)]);
}

// ---------------------------------------------------------------- the Go to / add box
async function onRefInput() {
  const text = $("ref-input").value.trim();
  if (!text) return;
  const parts = text.split(/[;\n]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1) {  // several at once: add them all
    const bad = parts.filter((p) => !addFromText(p));
    toast(bad.length ? `Added ${parts.length - bad.length}; could not add: ${bad.join(", ")}`
                     : `Added ${parts.length} to the list`);
    setField("ref-input", bad.join("; "));   // keep only what could not be added
    return;
  }
  const m = text.match(SERMON_RE);
  if (m) { setTab("sermons"); openSermon(m[1], m[2] ? +m[2] : null); return; }
  const r = parsePassage(text);
  if (!r) {  // not a reference: these words in the Bible
    if (bibleWords(text).join("").length < 2) return toast(`Could not understand “${text}”`);
    setField("ref-input", "");
    setField("bible-search", text);
    $("ref-input").blur();
    setTab("bible");
    return onBibleSearch();
  }
  const vc = verseCount(r.b, r.c);
  openChapter(r.b, r.c, { start: Math.min(r.v1, vc || 1), end: Math.min(r.v2 || vc || 1, vc || 1) });
  $("ref-input").blur();
}
function addFromText(p) {
  const m = p.match(SERMON_RE);
  if (m) {
    if (!m[2]) return false;  // a sermon needs paragraph numbers
    const v1 = +m[2];
    addItem({ kind: "sermon", code: m[1].toUpperCase(), v1, v2: Math.max(v1, +(m[3] || v1)) });
    return true;
  }
  const r = parsePassage(p);
  if (!r || !verseCount(r.b, r.c)) return false;
  const vc = verseCount(r.b, r.c);
  addItem({ kind: "bible", b: r.b, c: r.c, v1: Math.min(r.v1, vc), v2: Math.min(r.v2 || vc, vc) });
  return true;
}

// ---------------------------------------------------------------- connecting to a laptop
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const b64enc = (obj) => btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64dec = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))));
const withFmt = (d, fmt) => (fmt ? { ...d, fmt } : d);  // the formatting for the screen travels along
const toService = (it) => (it.title ? titleSlide(it) : it.pic ? { kind: "text", text: picName(it), tid: it.tid, pic: it.pic } : isNote(it) ? withFmt({ kind: "text", text: noteToScreen(it.text), tid: it.tid }, noteScreen(it.text).fmt)
  : withFmt(it.kind === "sermon" ? { kind: "sermon", code: it.code, v1: it.v1, v2: it.v2 }
                                 : { kind: "bible", b: it.b, c: it.c, v1: it.v1, v2: it.v2 }, it.fmt));
const fromService = (d) => (d.kind === "text" && d.head ? { kind: "note", title: true, head: { name: d.head[0] || "", when: d.head[1] || "" }, screen: true, tid: d.tid || newTid(),
                                                            text: textToNoteHtml(String(d.text).split("\n").slice(d.head.filter(Boolean).length).join("\n")) }
  : d.pic ? { kind: "note", pic: d.pic, name: String(d.text || ""), text: "", screen: true, tid: d.tid || newTid() }
  : d.kind === "text" ? { kind: "note", text: textToNoteHtml(d.text), screen: true, tid: d.tid || newTid() }
  : withFmt(d.kind === "sermon" ? { kind: "sermon", code: d.code, v1: d.v1, v2: d.v2 }
                                : { kind: "bible", b: d.b, c: d.c, v1: d.v1, v2: d.v2 }, d.fmt));
/** A list item with its notes (what travels to the console and back). */
const withStudy = (it, study) => (study ? { ...it, study: true } : it);
const planNote = (it) => ({ kind: "note", text: it.text || "", ...(it.screen ? { screen: true } : {}), ...(it.tid ? { tid: it.tid } : {}), ...(it.title ? { title: true, head: titleHead(it) } : {}),
  ...(it.pic ? { pic: it.pic, name: picName(it), ...(it.thumb ? { thumb: it.thumb, ar: it.ar } : {}), ...(it.note ? { note: it.note } : {}) } : {}) });  // tid: kept while off the screen
const toPlan = (it) => (isNote(it) ? planNote(it) : withStudy(withNote(toService(it), it.note), it.study));
const fromPlan = (d) => (isNote(d) ? planNote(d) : withStudy(withNote(fromService(d), d.note), d.study));

/** The laptop's service list with the notes of the prepared list (plan) in their places. A free note
    follows the passage it followed in the plan; a note on a passage stays on that passage (a passage
    in the list twice: counted in order). Notes whose passage is no longer there come last.
    Returns [{item, planned}] for passages (planned: the plan's passage with its note) and [{note}]. */
const refKey = (it) => it.kind === "note" || it.kind === "text" ? `T ${it.tid}`
  : it.kind === "sermon" ? `S ${String(it.code).toUpperCase()} ${it.v1}-${it.v2 || it.v1}` : `B ${it.b} ${it.c} ${it.v1}-${it.v2 || it.v1}`;
function weave(service, plan) {
  const counter = () => { const seen = {}; return (it) => { const k = refKey(it); seen[k] = (seen[k] || 0) + 1; return `${k}#${seen[k]}`; }; };
  const free = new Map(), planned = new Map();
  let anchor = "^", anchorOf = counter();
  for (const it of plan) {
    // a study-only passage is never on the laptop: it keeps its place like a free note
    if (!onScreen(it)) { if (!free.has(anchor)) free.set(anchor, []); free.get(anchor).push(it); }
    else { anchor = anchorOf(it); planned.set(anchor, it); }
  }
  const out = [], used = new Set();
  const notesAt = (a) => { used.add(a); for (const n of free.get(a) || []) out.push({ note: n }); };
  anchorOf = counter();
  notesAt("^");
  for (const it of service) {
    const a = anchorOf(it);
    out.push({ item: it, planned: planned.get(a) });
    planned.delete(a);
    notesAt(a);
  }
  for (const [a, notes] of free) if (!used.has(a)) for (const n of notes) out.push({ note: n });
  // no longer on the laptop: a note shown on the screen stays a note, a passage's note comes along on its own
  for (const p of planned.values()) if (isNote(p)) out.push({ note: p }); else if (p.note) out.push({ note: p, orphan: itemLabel(p) });
  return out;
}
/** The woven list as list items again (a note whose passage is gone becomes a free note). */
// The laptop's formatting of an item wins; a laptop up to 1.6.2 does not know formatting (no "fmt" at all):
// then the item keeps the one it had in the list.
const wovenItems = (service, plan) => weave(service, plan).map((w) =>
  w.item && w.item.kind === "text" ? (w.planned ? planNote(w.planned) : fromService(w.item))
  : w.item ? withNote(withFmt(fromService(w.item), "fmt" in w.item ? w.item.fmt : w.planned && w.planned.fmt), w.planned && w.planned.note)
    : w.orphan ? { kind: "note", text: `<h3>${esc(w.orphan)}</h3>${noteHtml(w.note.note)}` }
    : w.note.study ? fromPlan(w.note) : planNote({ ...w.note, screen: false }));

// ---------------------------------------------------------------- a picture as a note
/* A note that is a picture: {kind: "note", pic: id, name, thumb, ar, text: "", note?, screen, tid}. The item has only a tiny copy
   (thumb), so lists, backups and syncing stay small; the picture itself is kept on this device under its id, in IndexedDB
   (slDb in slides.js). It fills the laptop's screen; what is written with it (note) stays here, as with a passage. The laptop
   keeps the pictures too (pictures.py): they go along in the address when connecting, or are sent from its own page. */
const picSizes = new Map();  // id → bytes here
const picUrls = new Map();   // id → promise of an address to show it
const picName = (it) => String(it.name || "").trim() || "Picture";
const noteOf = (it) => (isNote(it) && !it.pic ? it.text : it.note) || "";  // what is written there, as html
const noteWord = (it) => (it.pic ? "picture" : "note");
async function picGet(id) {
  const p = await slDb("readonly", (s) => s.get(`pic:${id}`)).catch(() => null);
  if (!p || !p.bytes) return null;
  p.bytes = new Uint8Array(p.bytes);
  picSizes.set(id, p.bytes.length);
  return p;
}
/** Keeps a picture, unless this device has a better copy of it. */
async function picTake(id, mime, bytes) {
  const old = await picGet(id);
  if (old && old.bytes.length >= bytes.length) return;
  await slDb("readwrite", (s) => s.put({ mime, bytes, at: Date.now() }, `pic:${id}`));
  picSizes.set(id, bytes.length);
  picUrls.delete(id);
}
const picBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const picMime = (bytes) => (bytes[0] === 0x89 ? "image/png" : "image/jpeg");
function picB64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const picRemote = (id) => (conn.info ? `api/picture?id=${encodeURIComponent(id)}&token=${encodeURIComponent(conn.token || "")}` : "");
/** The picture itself: from this device, or (presenting) from the laptop. */
async function picFetch(id) {
  const p = await picGet(id);
  if (p || !conn.info) return p;
  const ctl = new AbortController(), stop = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(picRemote(id), { signal: ctl.signal });
    if (!r.ok) return null;
    const bytes = new Uint8Array(await r.arrayBuffer());
    return { mime: picMime(bytes), bytes };
  } catch { return null; } finally { clearTimeout(stop); }
}
function picUrl(id) {
  if (!picUrls.has(id)) picUrls.set(id, picFetch(id).then((p) => { if (!p) picUrls.delete(id); return p ? URL.createObjectURL(new Blob([p.bytes], { type: p.mime })) : ""; }));
  return picUrls.get(id);
}
/** The tiny copy for in the lists. */
function picThumb(canvas) {
  const f = Math.min(1, 168 / Math.max(canvas.width, canvas.height)), c = el("canvas");
  let from = canvas;  // halved a few times first: made small in one go it looks ragged
  while (from.width * 0.5 > canvas.width * f * 1.2) { const half = el("canvas"); half.width = from.width >> 1 || 1; half.height = from.height >> 1 || 1; half.getContext("2d").drawImage(from, 0, 0, half.width, half.height); from = half; }
  c.width = Math.max(1, Math.round(canvas.width * f)); c.height = Math.max(1, Math.round(canvas.height * f));
  const g = c.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(from, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.6);
}
/** Gives an item that came without them its tiny copy and its shape. */
async function picDress(it) {
  if (it.thumb) return false;
  const p = await picGet(it.pic);
  if (!p) return false;
  const made = await readPicture("", new Blob([p.bytes], { type: p.mime })).catch(() => null);
  if (!made) return false;
  it.thumb = picThumb(made.canvas); it.ar = Math.round((made.w / made.h) * 1000) / 1000;
  return true;
}
/** Photos or files chosen → their items. What a camera calls a photo says nothing: those are just "Picture". */
async function picItems(files) {
  const out = [];
  for (const f of files) {
    try {
      const made = await readPicture(f.name, f), id = newTid();
      const name = f.name.replace(/\.[^.]+$/, "").replace(/_+/g, " ").trim().slice(0, 80);
      await picTake(id, made.mime, made.bytes);
      out.push({ kind: "note", pic: id, name: /^(image|img|dsc|dscn|pxl|photo|foto|screenshot|schermafbeelding)?[\s\d_.-]*$|^[0-9a-f-]{30,}$/i.test(name) ? "Picture" : name, text: "",
                 thumb: picThumb(made.canvas), ar: Math.round((made.w / made.h) * 1000) / 1000, screen: true, tid: newTid() });
    } catch (e) {
      blog(`picture not added: ${(e && e.message) || e}`);
      toast(e && /quota/i.test(e.name || "") ? "There is no room left on this device for the picture." : `“${f.name}” can't be used as a picture.`);
    }
  }
  return out;
}
function choosePictures(then) {
  const input = el("input");
  input.type = "file";
  input.accept = "image/*";
  input.multiple = true;
  input.onchange = async () => { const items = await picItems([...input.files]); if (items.length) then(items); };
  input.click();
}
/** ＋ picture in the notetaker: under the item chosen last, as everything that is added. */
function addPictures() {
  choosePictures((items) => {
    for (const it of items) putInList(it);
    if (noteSession && noteSession.all) reopenAllNotes();
    toast(items.length > 1 ? `${items.length} pictures added` : "Picture added: it is shown on the screen like a passage");
  });
}
/** … and while presenting: at the end of the list, and on the laptop's list when this device has control. */
function addConsolePictures() {
  if (!conn.remote) return;
  choosePictures((items) => {
    if (!conn.retList) conn.retList = { id: newList().id, name: "", plan: [] };
    for (const it of items) {
      delete it.screen;
      setPlan(consolePlan().concat(it));
      if (!inControl()) continue;
      const w = weave(conn.remote.service, consolePlan()).find((x) => x.note && x.note.tid === it.tid);
      if (w) consoleOnScreen(w);
    }
    refreshConsoleNotes();
    if (!inControl()) toast("Added to your notes. To show it on the screen, take control first.");
    $("list-items").scrollTop = $("list-items").scrollHeight;
  });
}
/** A picture in a list: its tiny copy, its name, and whether it is shown. */
function picRow(it, shown) {
  const row = el("div", "pic-row"), img = el("img", "pic-thumb"), side = el("div", "pic-side");
  img.alt = ""; img.draggable = false;
  img.onerror = () => img.classList.add("none");
  const src = it.thumb || picRemote(it.pic);
  if (src) img.src = src; else img.classList.add("none");
  side.append(el("div", "label", picName(it)), el("div", "screen-tag", shown ? "On the screen, as a picture" : "Picture, not on the screen"));
  row.append(img, side);
  return row;
}
/** The picture above its note. In its own window also its name, to change. */
function picBox(n) {
  const it = n.pic, box = el("div", "note-pic"), img = el("img");
  img.alt = picName(it);
  if (it.ar) { img.style.aspectRatio = it.ar; img.style.width = `min(100%, calc(var(--pic-high) * ${it.ar}))`; }
  if (it.thumb) img.src = it.thumb;
  picUrl(it.pic).then((url) => {
    if (url) img.src = url;
    else box.append(el("p", "hint", "Only this small copy of the picture is here: the picture itself is on the device where it was added."));
  });
  box.append(img);
  if (n.rename && noteSession && !noteSession.all && !inService()) {
    const label = el("label", "field", "Name"), input = el("input");
    input.type = "text"; input.maxLength = 80; input.value = picName(it); input.enterKeyHint = "done"; input.autocomplete = "off";
    input.oninput = () => { n.rename(input.value.trim() || "Picture"); clearTimeout(noteRender); noteRender = setTimeout(renderList, 400); };
    input.onkeydown = (e) => { if (e.key === "Enter") input.blur(); };
    label.append(input);
    box.append(label);
  }
  return box;
}
/** Pictures (ids) for in an address of which `room` characters are left: {id: base64}, packed; each smaller when there are many. */
async function picsPack(ids, room) {
  const all = [];
  for (const id of new Set(ids)) { const p = await picFetch(id); if (p) all.push([id, p]); }
  all.sort((a, b) => a[1].bytes.length - b[1].bytes.length);  // what the small ones leave is for the large ones
  let left = room / (window.CompressionStream ? 1.4 : 1.85);
  const out = {}, skipped = [];
  for (let i = 0; i < all.length; i++) {
    const [id, p] = all[i], most = left / (all.length - i);
    const bytes = p.bytes.length <= most ? p.bytes : await picSmaller(p, most);
    if (!bytes) { skipped.push(id); continue; }
    out[id] = picB64(bytes);
    left -= bytes.length;
  }
  blog(`pictures in the address: ${Object.keys(out).length} of ${all.length}, ${Math.round(Object.values(out).reduce((n, t) => n + t.length, 0) * 0.75 / 1024)} kB`);
  return Object.keys(out).length ? pack(out) : "";
}
/** A copy of at most so many bytes, or null when it would not be worth showing. */
async function picSmaller(p, most) {
  const made = await readPicture("", new Blob([p.bytes], { type: p.mime })).catch(() => null);
  if (!made) return null;
  for (const [long, q] of [[1920, 0.85], [1920, 0.72], [1600, 0.72], [1600, 0.6], [1280, 0.65], [1280, 0.5], [960, 0.6], [800, 0.5]]) {
    const f = Math.min(1, long / Math.max(made.w, made.h)), c = el("canvas");
    c.width = Math.max(1, Math.round(made.w * f)); c.height = Math.max(1, Math.round(made.h * f));
    const g = c.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);  // what was see-through is black on the screen
    g.imageSmoothingQuality = "high";
    g.drawImage(made.canvas, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", q));
    if (blob && blob.size <= most) return new Uint8Array(await blob.arrayBuffer());
  }
  return null;
}
/** What came along in an address or a file: {id: base64}. */
async function picsUnpack(all) {
  for (const [id, b64] of Object.entries(all || {})) {
    if (!/^[a-z0-9]{6,40}$/.test(id) || typeof b64 !== "string") continue;
    try { const bytes = picBytes(b64); await picTake(id, picMime(bytes), bytes); } catch (e) { blog(`picture ${id} not kept (${(e && e.message) || e})`); }
  }
}
const picsArrive = (packed) => (packed ? unpack(packed).then(picsUnpack).catch((e) => blog(`pictures: what came along can't be read (${(e && e.message) || e})`)) : Promise.resolve());
/** The pictures of lists as {id: base64}, for in a file. */
async function picsOf(items) {
  const out = {};
  for (const id of new Set(items.filter((it) => it.pic).map((it) => it.pic))) { const p = await picGet(id); if (p) out[id] = picB64(p.bytes); }
  return out;
}
/** After each news, when this device has control: the pictures on the list that the laptop does not have (or has less sharp). */
async function sendPics(s) {
  if (!s || !s.pics || conn.picBusy || !s.controller || s.controller.sid !== deviceId()) return;
  conn.picBusy = true;
  const tries = conn.picTries = conn.picTries || new Map();
  let failed = false;
  try {
    await conn.picsIn;
    for (const [id, there] of Object.entries(s.pics)) {
      if ((there && (picSizes.get(id) ?? Infinity) <= there * 1.3) || (tries.get(id) || 0) >= 5) continue;
      const p = await picGet(id);
      if (!p) {
        picSizes.set(id, 0);
        if (!there && !conn.picTold) { conn.picTold = true; toast("A picture on the list is not on the laptop. Go back to the notetaker and connect again."); }
        continue;
      }
      if (there && p.bytes.length <= there * 1.3) continue;
      tries.set(id, (tries.get(id) || 0) + 1);
      const t0 = Date.now(), ctl = new AbortController(), stop = setTimeout(() => ctl.abort(), 30000);
      let ok = false;
      try {
        ok = (await fetch("api/cmd", { method: "POST", cache: "no-store", signal: ctl.signal, headers: { "Content-Type": "application/json", "X-BP-Token": conn.token || "" },
                                       body: JSON.stringify({ action: "picture", sid: deviceId(), dev: myName(), seq: Date.now(), id, data: picB64(p.bytes) }) })).ok;
      } catch { /* again below */ }
      clearTimeout(stop);
      blog(`picture ${id} sent: ${ok ? "yes" : "FAILED"}, ${Math.round(p.bytes.length / 1024)} kB in ${Date.now() - t0} ms`);
      failed = failed || !ok;
    }
  } finally { conn.picBusy = false; }
  if (failed) setTimeout(() => sendPics(conn.remote), 6000);
}
/** The ids of all pictures that are still in a list or in Recently deleted. */
function picsUsed() {
  const ids = new Set(), look = (items) => { for (const it of items || []) if (it && it.pic) ids.add(it.pic); };
  if (conn.info) { look(ownPlan()); look(conn.retList && conn.retList.other && conn.retList.other.plan); }
  else {
    for (const l of state.lists) look(l.items);
    for (const x of trashGet()) look(x.list ? x.list.items : [x.item]);
  }
  return ids;
}
/** Pictures that nothing uses any more go (not what came in the last two days: its list can still be on its way). */
async function picsTidy() {
  try {
    const used = picsUsed(), keys = (await slDb("readonly", (s) => s.getAllKeys())) || [];
    for (const k of keys) {
      if (!String(k).startsWith("pic:") || used.has(k.slice(4))) continue;
      const p = await slDb("readonly", (s) => s.get(k));
      if (!p || Date.now() - (p.at || 0) > 2 * 864e5) await slDb("readwrite", (s) => s.delete(k));
    }
  } catch (e) { blog(`pictures: not tidied (${(e && e.message) || e})`); }
}
/** Syncing: each picture is a record of its own. It says "deleted", so that an app from before 2.17 leaves it alone. */
async function syncPics(st, key, group, editing) {
  st.pics = st.pics || {};  // id → version on the server
  const used = picsUsed();
  for (const id of used) {
    if (st.pics[id]) continue;
    const p = await picGet(id);
    if (!p) continue;
    const bytes = p.bytes.length > 700000 ? await picSmaller(p, 700000) : p.bytes;
    if (!bytes) continue;
    const r = await syncSend(group, `pic${id}`, 0, await syncSeal({ deleted: true, pic: id, data: picB64(bytes), device: st.device, t: Date.now() }, key));
    if (r.ver) st.pics[id] = r.ver;
    else if (r.conflict) st.pics[id] = r.conflict.ver || 1;  // another device was first
  }
  if (editing) return;  // what the other devices changed was not taken in: a list can still need them
  for (const [id, ver] of Object.entries(st.pics)) {
    if (used.has(id)) continue;
    const r = await syncSend(group, `pic${id}`, ver, await syncSeal({ deleted: true, device: st.device, t: Date.now() }, key));
    if (r.ver || r.conflict) delete st.pics[id];
  }
}
/** Back from a laptop before 1.10.0: its page knows a picture only as a note (or as two). It is what it was. */
function ownPictures(items, list) {
  for (const was of list.items.filter((it) => it.pic)) {
    const mine = items.filter((it) => isNote(it) && it.tid && it.tid === was.tid);
    if (!mine.length || mine.some((it) => it.pic)) continue;
    const one = { ...was };
    if (mine.some((it) => it.screen)) one.screen = true; else delete one.screen;
    const at = items.indexOf(mine.find((it) => it.screen) || mine[0]);
    items = items.map((it, i) => (i === at ? one : it)).filter((it) => it === one || !mine.includes(it));
  }
  return items;
}

/* Between note taking and presenting the browser opens another page (the app's own, or the laptop's). What it builds up
   step by step stays behind a plain cover until it is complete (index.html puts it there before the first drawing). */
let coverTimer = 0;
function cover(text) {
  const h = document.documentElement;
  clearTimeout(window.bpCover); clearTimeout(coverTimer);
  h.classList.remove("uncover");
  h.classList.add("leaving");
  h.dataset.cover = text;
}
function uncover() {
  const h = document.documentElement;
  if (!h.dataset.cover || h.classList.contains("uncover")) return;
  clearTimeout(window.bpCover); clearTimeout(coverTimer);
  h.classList.add("uncover");
  coverTimer = setTimeout(() => { h.classList.remove("uncover", "leaving"); delete h.dataset.cover; }, 260);
}
/** Takes the cover away once nothing moves any more: the lists are filled, and the window has its final size (the iPad
    shows or hides a bar of its own when going to the laptop's page and back). After max ms in any case. */
let settling = null;
function settle(max = 2500) {
  const h = document.documentElement;
  if (settling) return settling;
  if (!h.dataset.cover) return Promise.resolve();
  const place = () => [innerWidth, innerHeight, ...["list-items", "verse-list", "note-body"].flatMap((id) => {
    const b = $(id), r = b.getBoundingClientRect();
    return [r.top, r.height, b.scrollHeight, b.scrollTop];
  })].join();
  settling = new Promise((done) => {
    const start = Date.now();
    let last = "", since = start;
    const look = () => {
      const now = Date.now(), p = place(), away = h.classList.contains("leaving");  // on its way to the other page already
      if (p !== last) { last = p; since = now; }
      if (!away && h.dataset.cover && now - since < 300 && now - start < max) return setTimeout(look, 50);
      settling = null;
      if (!away) uncover();
      done();
    };
    look();
  });
  return settling;
}
/** To the other page. Nothing came of it (no answer): this page again, with what to do. */
function leaveTo(url, text, failed = "") {
  cover(text);
  setTimeout(() => { location.href = url; }, 170);
  coverTimer = setTimeout(() => { uncover(); if (typeof failed === "function") failed(); else if (failed) toast(failed); }, 12000);
}
addEventListener("pageshow", (e) => { if (e.persisted) uncover(); });  // back to a page the browser had kept

function showDialog(html, onMount) {
  if (!conn.pairing) uncover();
  document.body.classList.remove("outline-open");
  $("dialog").innerHTML = html;
  const h = $("dialog").querySelector("h2, h3");
  blog(`pop-up: ${h ? h.textContent.trim().slice(0, 80) : "(no title)"}`);
  $("overlay").classList.remove("hidden");
  $("overlay").dataset.since = Date.now();
  if (onMount) onMount($("dialog"));
}
function closeDialog() {
  if (!$("overlay").classList.contains("hidden")) blog("pop-up closed");
  $("overlay").classList.add("hidden"); $("dialog").innerHTML = ""; $("dialog").className = "dialog";
  document.body.classList.remove("outline-open");
}
/* A tap next to a pop-up (on the dark background) closes it as its own Close / Cancel button does. Not when the
   touch started inside it (selecting text and letting go outside), and not a pop-up without such a button
   (one that waits for a choice). */
let overlayDown = false;
$("overlay").addEventListener("pointerdown", (e) => { overlayDown = e.target === $("overlay"); });
$("overlay").addEventListener("click", (e) => {
  const outside = e.target === $("overlay") && overlayDown && Date.now() - (+$("overlay").dataset.since || 0) > 300;
  overlayDown = false;
  if (!outside) return;
  const btn = [...$("dialog").querySelectorAll("button[id]")].find((b) => /-(close|cancel|no)$/.test(b.id));
  if (btn) btn.click();
});

/** Is this page served by Bible Present on a laptop? (Then it has an /api/info.) */
async function detectLaptop() {
  if (location.protocol !== "http:") return null;  // the GitHub version is https
  try {
    const ctl = new AbortController();
    setTimeout(() => ctl.abort(), 4000);
    const res = await fetch("api/info", { cache: "no-store", signal: ctl.signal });
    const info = res.ok ? await res.json() : null;
    return info && info.app === "biblepresent" ? info : null;
  } catch { return null; }
}

async function answers(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 2000);
  try {
    const res = await fetch(url, { cache: "no-store", signal: ctl.signal });
    const info = res.ok ? await res.json() : null;
    return Boolean(info && info.app === "biblepresent");
  } catch { return false; } finally { clearTimeout(timer); }
}

/** Opened as biblepresent.local while more than one laptop is there: that is the name of all of them, and which one
    answered is a matter of chance. Nothing was sent yet (no code, no list, no control), so choose first. */
async function chooseLaptop(info) {
  if (!location.hostname.endsWith(".local") || !info.others) return null;
  let others = [];
  try { others = await (await fetch("api/laptops", { cache: "no-store" })).json(); } catch { /* then this one */ }
  if (!Array.isArray(others) || !others.length) return null;
  const all = [{ ...info, here: true }, ...others].sort((a, b) => a.name.localeCompare(b.name));
  const twice = (x) => all.filter((y) => y.name === x.name).length > 1;
  blog(`more than one laptop: ${all.map((x) => `${x.name} (${(x.ips || [])[0]}:${x.port})`).join(", ")}`);
  document.body.classList.add("connected");
  const ret = new URLSearchParams(location.hash.slice(1)).get("ret") || store.get("return", null);
  return new Promise((done) => showDialog(`<h2>Which laptop?</h2>
    <p>Bible Present is open on ${all.length} laptops on this network. Choose the one whose big screen you want to use.</p>
    <div class="laptops">${all.map((x, i) => `<button data-i="${i}"><b>${esc(x.name)}</b><span>${x.busy ? "An iPad or phone presents there now" : "No iPad presents there"}${
      twice(x) ? ` · ${esc((x.ips || [])[0] || "")}` : ""}</span></button>`).join("")}</div>
    <p>The laptop shows its name in Bible Present → <b>iPad</b>.</p>
    ${ret ? `<div class="buttons"><button id="lp-back" class="ghost">‹ Back to notetaker</button></div>` : ""}`, (d) => {
    if (ret) d.querySelector("#lp-back").onclick = () => leaveTo(ret, "Back to the notetaker…");
    for (const b of d.querySelectorAll(".laptops button")) b.onclick = async () => {
      const x = all[+b.dataset.i];
      blog(`laptop chosen: ${x.name}`);
      if (x.here) { closeDialog(); return done(null); }
      for (const o of d.querySelectorAll(".laptops button")) o.disabled = true;
      for (const ip of (x.ips || []).slice(0, 4)) {
        if (!(await answers(`http://${ip}:${x.port}/api/info`))) continue;
        location.replace(`http://${ip}:${x.port}/${location.hash}`);
        return;  // the page is being replaced
      }
      for (const o of d.querySelectorAll(".laptops button")) o.disabled = false;
      toast(`${x.name} does not answer this device.`);
    };
  }));
}
async function initConnected(info) {
  await chooseLaptop(info);
  // Reached by name (biblepresent.local)? Continue on the laptop's IP address: an iPad looks the
  // name up again every few minutes, which can hold commands up for seconds.
  // Only to an address that answers: a laptop can also have VPN or VMware addresses the iPad cannot reach.
  if (location.hostname.endsWith(".local") && info.ips && info.ips.length) {
    const port = info.port || location.port;
    for (const ip of info.ips.slice(0, 3)) {
      if (await answers(`http://${ip}:${port}/api/info`)) {
        location.replace(`http://${ip}:${port}/${location.hash}`);
        return new Promise(() => {});  // the page is being replaced
      }
    }
  }
  conn.info = info;
  $("conn-pill").title = "Tap: check that everything is ready. Hold for a second: mark this moment in the log";
  blog(`START presenting · Bible Present Notetaker ${appVersion()} · laptop ${info.name || "?"} (Bible Present ${info.version || "?"}) at ${location.host}`);
  document.body.classList.add("connected");
  API = "mh/";
  paintConn();
  $("addbar-add").textContent = "＋ Add to service list";
  $("list-empty").innerHTML = "The laptop's service list is empty. Choose verses or sermon paragraphs on the left " +
    "and tap <b>Add to service list</b>, or <b>Go live</b> to show them right away.";
  // what the list app sent along: #handoff=…&ret=…&pin=…
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get("ret")) { conn.ret = h.get("ret"); store.set("return", conn.ret); } else conn.ret = store.get("return", null);
  if (h.get("handoff")) { try { conn.handoff = b64dec(h.get("handoff")); } catch { } }
  if (conn.handoff && conn.handoff.id) {  // the list with its notes, for the console and the way back
    store.set("returnList", { id: conn.handoff.id, name: conn.handoff.name, date: conn.handoff.date, plan: conn.handoff.plan || conn.handoff.items, have: conn.handoff.have || [] });
  }
  conn.picsIn = picsArrive(h.get("pics"));  // the pictures of the list
  readCompat(h);
  $("conn-pill").classList.toggle("old", !!laptopMissing());  // an orange ! at the laptop's name: tap it for the check
  conn.backup = h.get("backup");    // all lists, for the laptop to keep
  if (!h.get("restore")) lkReceive(h.get("look"), !!h.get("ret"));  // the look of the screen (slides.js)
  conn.restore = h.get("restore");  // asked for a backup from the laptop (this iPad's id)
  conn.retList = store.get("returnList", null);
  $("back-btn").classList.toggle("only", !conn.ret);  // only says which screen this is
  $("back-btn").disabled = !conn.ret;
  // connecting (from the list app, with the QR code, or by opening this page), not only loading the page again:
  // this device gets control, and starts in the display view
  let again = false;
  try { again = sessionStorage.getItem("bp.here") === "1"; sessionStorage.setItem("bp.here", "1"); } catch { /* private mode */ }
  conn.fresh = !again || ["ret", "handoff", "pin"].some((k) => h.get(k));
  if (h.get("dev")) store.set("deviceName", h.get("dev").slice(0, 40));
  conn.askName = !h.get("dev") && !realName(myName()) && !store.get("nameAsked", false);
  if (conn.fresh) store.set("serviceView", true);
  history.replaceState(null, "", location.pathname);  // keep the code etc. out of the address bar
  conn.token = store.get("token", null);
  if (conn.token && (await fetch("api/state", { headers: { "X-BP-Token": conn.token } })).ok) startConnected();
  else askCode(h.get("pin") || "");
}

function askCode(prefill, error) {
  conn.pairing = prefill.length === 4 && !error;  // the code came along: nothing to ask
  showDialog(`<h2>Connect to ${esc(conn.info.name)}</h2>
    <p>Enter the 4-digit code shown on the laptop (Bible Present → <b>iPad</b>).</p>
    <input id="pin" class="pin" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4"
           autocomplete="one-time-code" value="${esc(prefill)}">
    <p>You only need to do this once for this laptop.</p>
    <div class="error">${esc(error || "")}</div>
    <div class="buttons"><button id="pin-ok" class="primary">Connect</button></div>`, (d) => {
    const input = d.querySelector("#pin");
    const go = async () => {
      const pin = input.value.trim();
      const res = await fetch("api/pair", { method: "POST", headers: { "Content-Type": "application/json" },
                                            body: JSON.stringify({ pin }) }).catch(() => null);
      blog(`pairing with code: ${res ? res.status : "no answer"}`);
      if (res && res.ok) {
        conn.token = (await res.json()).token;
        store.set("token", conn.token);
        conn.fresh = true;
        closeDialog();
        startConnected();
      } else if (res && res.status === 429) {  // too many wrong codes (laptop 1.9.0 and newer)
        const min = Math.max(1, Math.ceil(((await res.json().catch(() => ({}))).wait || 300) / 60));
        askCode("", `Too many wrong codes. Wait ${min} minute${min === 1 ? "" : "s"}, or tap New code on the laptop (Bible Present → iPad) and enter that one.`);
      } else askCode("", res ? "That code is not right. Look at the laptop: Bible Present → iPad." : "The laptop does not answer.");
    };
    d.querySelector("#pin-ok").onclick = go;
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    if (prefill.length === 4 && !error) go(); else input.focus();
  });
}

/** Live updates from the laptop. iPadOS can silently stop such a stream (screen dimmed, app in the
    background, Wi-Fi power saving), so the laptop sends a heartbeat every few seconds and a
    watchdog reconnects as soon as it stays away. */
function applyState(s) {
  // never go back to older news (of the same run of the laptop's server: after a restart its news is new)
  if (!s || (conn.remote && s.boot === conn.remote.boot && s.version < conn.remote.version)) return;
  const was = conn.remote, live = s.live || {};
  const sum = `live ${live.ref || "-"}${live.blank ? " (blank)" : ""}${live.on_air === false ? " (output off)" : ""} · preview ${s.preview || "-"} · ${(s.service || []).length} items`;
  if (!was || was.boot !== s.boot) blog(`state: laptop run ${s.boot}, ${sum}`);
  else if (sum !== conn.logSum) blog(`state v${s.version}: ${sum}`);
  else if (logDetail()) blog(`· news v${s.version} (nothing to see changed)`);
  conn.logSum = sum;
  conn.remote = s;
  conn.lastNews = Date.now();
  setLost(false);
  setStuck(s.stuck);
  if (reloadAsked(s.reload)) return;
  if (s.web && appVersion() && s.web !== appVersion()) reloadWhenQuiet(s.web);
  if (conn.claiming && s.controller && s.controller.sid === deviceId()) conn.claiming = false;
  checkForeign(s);
  paintControl();
  try {
    renderRemote(true);
    if (!was && store.get("serviceView", true)) setService(true);  // or as it was left, when the page was loaded again
  }
  finally { afterState(s); }
  unshiftPage();
}
/** After each news: was this device let in, does its list still have to go, is the page complete? */
function afterState(s) {
  const c = s.controller, me = deviceId();
  if (s.parts_v && s.parts_v !== conn.partsV) loadParts(s.parts_v);
  if (conn.asked && c && c.sid === me) conn.asked = null;
  else if (conn.asked && s.refused && s.refused.sid === me && s.refused.ask === conn.asked) {
    conn.asked = null;
    conn.claiming = false;
    if (c) checkForeign(s);
    paintControl();
    renderRemote(true);
    if (c) askTakeControl(true); else takeControl();  // the other one just left
  } else if (conn.asked && conn.askFailed) takeControl(false, true);
  if (conn.asked) return;
  if (conn.askName && $("overlay").classList.contains("hidden") && !document.documentElement.dataset.cover) {
    conn.askName = false;
    store.set("nameAsked", true);
    askName(true);
  }
  if (conn.handoff) sendHandoff();
  sendLook(s);
  sendPics(s);
  if (!conn.handoff && !conn.sending && (!conn.sentList || s.list_from === me)) settle();
}
/** Which sermon paragraphs the screen shows in parts (a, b, c…): the laptop decides, with its settings. */
async function loadParts(v) {
  conn.partsV = v;
  try {
    const res = await fetch("api/parts", { cache: "no-store", headers: { "X-BP-Token": conn.token || "" } });
    const d = await res.json(), had = JSON.stringify([conn.parts || {}, conn.cuts || {}]);
    conn.partsV = d.v;
    conn.parts = d.parts || {};
    conn.cuts = d.cuts || {};
    if (JSON.stringify([conn.parts, conn.cuts]) === had || !noteSession) return;
    const open = [...$("note-body").querySelectorAll("details.passage-full[open]")].filter((x) => x._sermon);
    if (open.length) keepNotesPlace(() => { for (const x of open) x._fill(); });
  } catch { conn.partsV = null; }  // with the next news again
}
/** Someone at the laptop chose "Reload iPad": this page shows what happens, but does not react to touch. At once, also in
    the middle of something (that is what may be stuck); only a moment for a note that is still being saved. */
function reloadAsked(r) {
  if (!r || r.sid !== deviceId() || store.get("reloadDone", null) === r.n) return false;
  store.set("reloadDone", r.n);
  if (store.get("reloadDone", null) !== r.n) return false;  // cannot be remembered: it would go on and on
  blog("the laptop asks to load this page again");
  try { toast("The laptop loads this page again…"); if (document.activeElement) document.activeElement.blur(); } catch { /* go on */ }
  setTimeout(() => { try { saveLog(); } finally { location.reload(); } }, 1000);
  return true;
}
/** The laptop serves a newer version of this page than the one running here (the page stayed open on the iPad
    while the laptop was updated): reload when nothing is going on. Lists, notes and the code are kept. */
function reloadWhenQuiet(v) {
  if (conn.reloadFor === v) return;
  conn.reloadFor = v;
  const last = store.get("reloadedFor", null);
  if (last && last.v === v && Date.now() - last.at < 10 * 60 * 1000) return;  // tried just now: no loop
  blog(`the laptop serves version ${v}, this page is ${appVersion()}: reloading when quiet`);
  const tryIt = () => {
    const quiet = !dragging && (!noteSession || inService()) && $("overlay").classList.contains("hidden") && !listBusy() && !pendingItem();
    if (!quiet) return setTimeout(tryIt, 2000);
    store.set("reloadedFor", { v, at: Date.now() });
    toast("Updating to the laptop's newer version…");
    setTimeout(() => location.reload(), 700);
  };
  setTimeout(tryIt, 1500);
}
/** No connection to the laptop: a bar over the top of the page, not for a hiccup (the stream is renewed now and then,
    and after the screen was off), but as soon as it lasts or a tap did not get through. */
const LOST_AFTER = 2500;
function setLost(lost, now = false) {
  $("conn").classList.toggle("lost", lost);
  paintConn();
  const bar = $("lost-bar");
  if (!lost) {
    clearTimeout(conn.lostTimer);
    conn.lostTimer = 0;
    if (conn.lostShown) {
      conn.lostShown = false;
      blog("bar: connected again");
      bar.classList.add("ok");
      bar.textContent = "✓ Connected again";
      hideBarSoon();
    }
    return;
  }
  const show = () => {
    if (document.visibilityState !== "visible") return;
    if (conn.lostShown) { bar.animate([{ filter: "brightness(1.8)" }, { filter: "none" }], 600); return; }  // a tap meanwhile
    conn.lostShown = true;
    conn.stuck = false;  // no longer known
    blog("bar: no connection to the laptop");
    bar.classList.remove("hidden", "ok");
    bar.innerHTML = "<b>No connection to the laptop</b><span>Reconnecting by itself. The screen stays as it is; taps do nothing now.</span>";
  };
  if (now) return show();
  if (!conn.lostTimer) conn.lostTimer = setTimeout(show, LOST_AFTER);
}
function hideBarSoon() {
  setTimeout(() => { if (!conn.lostShown && !conn.stuck) $("lost-bar").classList.add("hidden"); }, 1800);
}
/** The connection works, but the laptop's own window hangs (its server tells): taps do nothing there. */
function setStuck(stuck) {
  if (!!stuck === !!conn.stuck) return;
  conn.stuck = !!stuck;
  const bar = $("lost-bar");
  blog(stuck ? `bar: the laptop is not responding (its window hangs, ${stuck} s now)` : "bar: the laptop responds again");
  bar.classList.remove("hidden");
  bar.classList.toggle("ok", !stuck);
  if (stuck) bar.innerHTML = "<b>The laptop is not responding</b><span>The connection is fine, but Bible Present hangs there. The screen stays as it is; taps do nothing now.</span>";
  else { bar.textContent = "✓ The laptop responds again"; hideBarSoon(); }
}
document.addEventListener("visibilitychange", () => {  // the time with the screen off does not count
  if (conn.lostTimer && !conn.lostShown) { clearTimeout(conn.lostTimer); conn.lostTimer = 0; }
});
function openStream() {
  if (conn.events) conn.events.close();
  blog("live updates: (re)connecting");
  conn.events = new EventSource(`api/events?token=${encodeURIComponent(conn.token)}&sid=${encodeURIComponent(deviceId())}`);
  conn.events.onopen = () => blog("live updates: open");
  conn.events.onmessage = (e) => applyState(JSON.parse(e.data));
  conn.events.addEventListener("ping", (e) => {
    conn.lastNews = Date.now();
    setLost(false);
    let d = {};
    try { d = JSON.parse(e.data); } catch { /* only a sign of life */ }
    conn.stale = d.every ? 3000 + 1000 * d.every : 9000;  // a few signs of life missed (laptops up to 1.9.0: one every 4 s)
    setStuck(d.stuck);
  });
  conn.events.onerror = () => { blog("live updates: ERROR (stream dropped)"); setLost(true); refreshState(); };
}
async function refreshState() {
  try {
    const ctl = new AbortController();
    setTimeout(() => ctl.abort(), 4000);
    const res = await fetch("api/state", { headers: { "X-BP-Token": conn.token }, cache: "no-store", signal: ctl.signal });
    if (res.status === 401) {  // the laptop made a new code
      blog("state: 401, the laptop's code changed");
      if (conn.events) conn.events.close();
      store.set("token", null);
      askCode("", "The code on the laptop was changed. Enter the new code.");
      return;
    }
    if (res.ok) applyState(await res.json());
    else blog(`state: HTTP ${res.status}`);
  } catch (e) { blog(`state: no answer (${(e && e.name) || e})`); setLost(true); }
}
function startConnected() {
  conn.pairing = false;
  conn.lastNews = Date.now();
  if (!conn.tapsWatched) { conn.tapsWatched = true; watchTaps(); watchDetail(); }
  autoSendLog();
  if (logDetail()) blog("detailed log: on");
  sayHello();
  takeControl(!conn.fresh || !!conn.restore, true);  // someone else presenting: asked first (see afterState)
  openStream();
  refreshState();
  clearInterval(conn.watchdog);
  conn.watchdog = setInterval(() => {  // no news for a few seconds: the stream is stale, reconnect
    const stale = conn.stale || 9000;
    if (document.visibilityState === "visible" && Date.now() - conn.lastNews > stale) {
      blog(`watchdog: no news for ${Math.round((Date.now() - conn.lastNews) / 1000)} s, reconnecting`);
      setLost(true);
      openStream();
      refreshState();
      conn.lastNews = Date.now() - stale + 4000;  // try again in 4 s if this does not help
    }
  }, 1000);
  if (!conn.visibilityHooked) {
    conn.visibilityHooked = true;
    document.addEventListener("visibilitychange", () => {  // back in the app: catch up at once
      if (document.visibilityState === "visible" && conn.token) { openStream(); refreshState(); }
    });
  }
  loadSermonIndex();
  if (conn.backup) sendBackup();
  if (conn.restore) showLaptopBackups();
}

/** The laptop shows which devices are connected: the name of this one. */
function sayHello() {
  fetch("api/hello", { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json", "X-BP-Token": conn.token || "" },
                       body: JSON.stringify({ sid: deviceId(), name: myName() }) }).catch(() => {});
}
/** The name of this device. A web app can't read the name from the iPhone's or iPad's own Settings, so it is asked: once,
    when it came straight from the laptop's QR code (from the notetaker, the name is in the pop-up there). */
function askName(first = false) {
  showDialog(`<h2>${first ? "What is this device called?" : "Name of this device"}</h2>
    <p>The laptop and the other devices show this name, for example “iPhone Tom”.
      ${first ? "An app like this can't read the name in Settings." : ""}</p>
    <input id="dn-name" type="text" autocomplete="off" maxlength="30" value="${esc(realName(myName()))}" placeholder="${esc(guessDevice())} …">
    <div class="buttons"><button id="dn-cancel" class="ghost">${first ? "Not now" : "Cancel"}</button><button id="dn-ok" class="primary">Save</button></div>`, (d) => {
    const input = d.querySelector("#dn-name");
    const go = () => {
      store.set("deviceName", input.value.trim().slice(0, 30));
      closeDialog();
      sayHello();
      if (inControl() && theController()) takeControl(true);  // its new name for the others
    };
    d.querySelector("#dn-cancel").onclick = closeDialog;
    d.querySelector("#dn-ok").onclick = go;
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    if (!first) input.focus();
  });
}

async function sendBackup() {
  const packed = conn.backup;
  conn.backup = null;
  try {
    const res = await fetch("api/backup", { method: "POST", cache: "no-store",
      headers: { "Content-Type": "application/json", "X-BP-Token": conn.token || "" },
      body: JSON.stringify(await unpack(packed)) });
    if (res.ok) store.set("backedUp", Date.now());
  } catch { /* the console works without it */ }
}
const authGet = (path) => fetch(path, { headers: { "X-BP-Token": conn.token || "" }, cache: "no-store" });
async function showLaptopBackups() {
  const mine = conn.restore;
  conn.restore = null;
  let backups;
  try {
    const res = await authGet("api/backups");
    if (res.status === 404) return toast("This laptop needs Bible Present 1.6.2 or later for backups.");
    backups = await res.json();
  } catch { return toast("The laptop does not answer."); }
  showDialog(`<h2>Backups on this laptop</h2>
    <p>Choose a backup: its lists are added to your lists on the iPad. Nothing is overwritten.</p>
    <div class="menu" id="bk"></div>
    <div class="buttons"><button id="bk-close" class="ghost">Cancel</button></div>`, (d) => {
    d.classList.add("wide");
    const box = d.querySelector("#bk");
    if (!backups.length) box.append(el("p", "", "There are no backups on this laptop yet."));
    for (const b of backups) {
      const btn = el("button", "backup-row");
      const when = new Date(b.saved).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
      const names = b.lists.map((l) => l.name || "List").join(", ");
      btn.innerHTML = `<b>${esc(when)}</b>${b.device === mine ? " · this iPad" : ""} · ${b.lists.length} list${b.lists.length === 1 ? "" : "s"}
        <span class="hint">${esc(names.length > 140 ? names.slice(0, 140) + "…" : names)}</span>`;
      btn.onclick = async () => {
        try {
          const data = await (await authGet(`api/backup?device=${encodeURIComponent(b.device)}&name=${encodeURIComponent(b.name)}`)).json();
          location.href = `${conn.ret}#restore=${await pack({ lists: data.lists })}`;
        } catch { toast("That backup could not be read."); }
      };
      box.append(btn);
    }
    d.querySelector("#bk-close").onclick = closeDialog;
  });
}

/** A command for the laptop. Never waits long (a slow request must not hold up the next one),
    and checks the result straight away instead of relying on the live stream alone. */
let cmdSeq = 0;
const FREE_CMDS = new Set(["take_control", "check"]);  // also without control
async function cmd(action, extra = {}) {
  if (!FREE_CMDS.has(action) && !canControl()) return false;
  // numbered (rising also across reloads), so the laptop can ignore a tap that arrives after a newer one.
  // Resolves to true when the laptop got it.
  cmdSeq = Math.max(cmdSeq + 1, Date.now());
  const body = JSON.stringify({ action, sid: deviceId(), dev: myName(), seq: cmdSeq, ...extra });
  const t0 = Date.now();
  const what = `${action}${["id", "ref", "mode", "name", "lang"].filter((k) => extra[k] != null).map((k) => ` ${k}=${(typeof extra[k] === "object" ? JSON.stringify(extra[k]) : String(extra[k])).slice(0, 60)}`).join("")}`;
  for (let attempt = 0; ; attempt++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 5000);
    try {
      const res = await fetch("api/cmd", { method: "POST", signal: ctl.signal, cache: "no-store",
        headers: { "Content-Type": "application/json", "X-BP-Token": conn.token || "" }, body });
      blog(`cmd ${what}: HTTP ${res.status} in ${Date.now() - t0} ms${attempt ? " (2nd try)" : ""}`);
      if (res.status === 401) { askCode("", "Enter the code shown on the laptop."); return false; }
      if (res.status === 503) {  // its window hangs: the bar says it (flashes when it is there already)
        if (conn.stuck) $("lost-bar").animate([{ filter: "brightness(1.8)" }, { filter: "none" }], 600);
        setStuck(1);
        return false;
      }
      if (!res.ok) { toast("The laptop did not accept that."); return false; }
      setTimeout(refreshState, 150);
      return true;
    } catch (err) {
      blog(`cmd ${what}: FAILED after ${Date.now() - t0} ms (${(err && err.name) || err})${attempt ? " (2nd try)" : ""}`);
      // no network at once (the iPad just woke up, its Wi-Fi is coming back): once more, a moment later.
      // Same number: if the first one did arrive after all, the laptop sees nothing new.
      if (attempt === 0 && !(err && err.name === "AbortError") && Date.now() - t0 < 3000) {
        await new Promise((ok) => setTimeout(ok, 1200));
        continue;
      }
      setLost(true, true);  // the bar says it
      openStream();
      return false;
    } finally { clearTimeout(timer); }
  }
}

/** The list that came along takes the place of the laptop's list (which the laptop keeps under Lists → Recent). */
async function sendHandoff() {
  const h = conn.handoff;
  conn.handoff = null;
  if (!h || !h.items || !h.items.length) return;
  conn.sending = true;
  await conn.claim;
  // a note for the screen came along as "text" already: a second toService would lose it
  const ok = await cmd("list", { mode: "replace", name: h.name, service: h.items.map((d) => (d.kind === "text" ? d : toService(d))) });
  conn.sending = false;
  if (ok) {
    conn.sentList = true;
    if (conn.retList && conn.retList.notSent) { delete conn.retList.notSent; store.set("returnList", conn.retList); }
    toast(`“${h.name || "Your list"}” is now the laptop's list`);
  } else conn.handoff = h;  // again as soon as the laptop answers
}

/* Of the iPads and phones, one presents (the laptop itself always can, next to it): the last one that connected. The others follow along until they
   tap Take control. Connecting while another one presents: asked first (a setting on the laptop, "remote_ask"). */
const theController = () => (conn.remote && conn.remote.controller) || null;
const inControl = () => { const c = theController(); return !c || c.sid === deviceId() || !!conn.claiming; };
/** In control? Otherwise the bar that says who is, once more in sight. */
function canControl() {
  if (inControl()) return true;
  blog("not in control: nothing sent");
  $("control-bar").animate([{ transform: "scale(1.03)", filter: "brightness(1.35)" }, { transform: "none", filter: "none" }], 500);
  toast(`${whoControls()} has control. Tap Take control to present from here.`);
  return false;
}
const whoControls = () => realName((theController() || {}).name) || "Someone else";
/** soft: only when nobody else has it (the page was loaded again). ask: the laptop may answer "someone else is presenting". */
function takeControl(soft = false, ask = false) {
  conn.asked = ask && !soft ? Math.random().toString(36).slice(2, 12) : null;
  conn.askFailed = false;
  conn.claiming = !soft;
  if (!soft) setTimeout(() => { conn.claiming = false; paintControl(); }, 4000);
  const asked = conn.asked;
  conn.claim = cmd("take_control", { soft, name: myName(), ...(asked ? { ask: asked } : {}) });
  conn.claim.then((ok) => { if (!ok && asked && conn.asked === asked) conn.askFailed = true; });
  return conn.claim;
}
/** This iPad's own list is not the one on the laptop (any more): another device or the laptop put another one there. */
function otherList() {
  const from = conn.remote && conn.remote.list_from;
  return !!(conn.retList && conn.retList.plan && conn.retList.plan.length && (conn.retList.notSent || (from && from !== deviceId())));
}
/** Take control, or (connecting) someone else is presenting: take over, or follow along? */
function askTakeControl(connecting = false) {
  if (connecting) {  // its list waits until this device takes over
    if (conn.handoff && conn.handoff.items && conn.handoff.items.length && conn.retList) {
      conn.retList.notSent = true;
      store.set("returnList", conn.retList);
    }
    conn.handoff = null;
  }
  const items = ownPlan().map(fromPlan), own = otherList() ? screenItems(items) : [];
  const c = theController() || {}, who = realName(c.name);
  const others = who || (c.name ? `Another device (${c.name})` : "Another device");
  const doing = c.notes ? "is connected, and in the notetaker now" : "is presenting";
  showDialog(`<h2>${connecting ? `${esc(others)} ${doing}` : who ? `Take control from ${esc(who)}?` : "Take control?"}</h2>
    <p>${connecting ? "You can follow along here, or take over. After taking over, the other device can only follow along, and what"
    : `${who ? esc(who) : "The other device"} can then only follow along, and what`} it put on the screen stops.</p>
    ${own.length ? `<p>${connecting ? "If you take over, your" : "Your"} list “${esc(conn.retList.name || "List")}” takes the place of the list that is on the laptop now. The laptop keeps that one under Lists → Recent.</p>` : ""}
    <div class="buttons"><button id="tc-cancel" class="${connecting ? "primary" : "ghost"}">${connecting ? "Follow along" : "Cancel"}</button><button id="tc-ok" class="${connecting ? "ghost" : "primary"}">${connecting ? "Take over" : "Take control"}</button></div>`, (d) => {
    d.querySelector("#tc-cancel").onclick = closeDialog;
    d.querySelector("#tc-ok").onclick = () => {
      closeDialog();
      if (own.length) conn.handoff = { name: conn.retList.name, items: own.map(toService) };
      takeControl().then(() => { if (conn.handoff) sendHandoff(); });
    };
  });
}
function paintControl() {
  const mine = inControl(), c = theController();
  document.body.classList.toggle("following", !mine);
  $("control-bar").classList.toggle("hidden", mine);
  if (!mine) $("control-text").innerHTML = `<b>${esc(whoControls())} has control${c.notes ? " (in the notetaker now)" : ""}</b>${isForeign() ? "You follow along. Your own list and notes are kept." : "You follow along."}`;
  paintGoLive();
  if (conn.remote && conn.wasMine !== mine) paintConsoleBar(conn.remote);  // what the live box says and does
  if (conn.wasMine !== undefined && conn.wasMine !== mine) blog(mine ? "this device has control" : `${c.name} has control now`);
  conn.wasMine = mine;
  paintNotesButtons();
  paintConn();
}
/** Following along: a button at the top to where the screen is now. */
function paintGoLive() {
  const L = conn.remote && conn.remote.live;
  $("golive-btn").classList.toggle("hidden", inControl() || !L || !L.pos || !L.ref);
  if (L && L.ref) $("golive-btn").title = `Go to what is on the screen: ${L.ref}`;
}
/** To the verse or paragraph (part) that is on the screen: in the notes when they are open, else in the Bible or Sermons; and
    in the list. Once: after it you look around as before. */
async function goToLive() {
  const r = conn.remote, L = r && r.live;
  if (!L || !L.pos) return toast("Nothing is on the screen.");
  blog(`go to live: ${L.ref}`);
  const row = $("list-items").querySelector(`li[data-id="${L.item || L.around}"]`);
  if (row) { listTouch.own = Date.now(); scrollInList(row, "nearest"); flashNote(row); }
  if ($("layout").dataset.mode === "list" && matchMedia("(max-width: 760px)").matches) return;  // a phone, looking at the list
  const who = L.item || L.around, body = $("note-body");
  if (noteSession && noteSession.all && who) {
    if (document.activeElement && body.contains(document.activeElement)) document.activeElement.blur();
    const d = [...body.querySelectorAll("details.passage-full")].find((x) => x._who === who);
    if (!d) return void scrollNotesTo(who);  // a note shown as text
    // outside the item: in the chapter around it, when that can open here; else on the left (below)
    const elsewhere = () => { closeNoteEditor(); setMode("browse"); return followLive(L.pos); };
    if (!L.item && !d._out(L.pos) && !d._isWhole()) return elsewhere();
    if (!d.open) d.open = true;
    for (let i = 0; i < 40; i++) {  // its text may still have to come
      paintLive();
      const p = [...d.querySelectorAll("p.live-verse")].find((x) => x.getBoundingClientRect().height);
      if (p) { if (body._glideStop) body._glideStop(); return glideTo(body, spotIn(body, p.querySelector(".pt.on") || p, 0.25)); }
      await new Promise((ok) => setTimeout(ok, 100));
      if (!d.isConnected) return;
    }
    return L.item ? void scrollNotesTo(who) : elsewhere();
  }
  if (noteSession) closeNoteEditor();
  if (L.pos.kind !== "text") setMode("browse");
  followLive(L.pos);
}
/** In the bar, always in the same place: is this device connected to a laptop? */
function paintConn() {
  const lost = $("conn").classList.contains("lost");
  const place = placeState(), kept = keptPlace();  // in the notetaker
  const [cls, word] = !conn.info ? { on: ["on", "Connected"], hold: ["hold", "Standby"], lost: ["lost", "No connection"] }[place] || ["off", "Not connected"] : lost ? ["lost", "No connection"]
    : conn.remote && !inControl() ? ["follow", "Following"] : conn.token ? ["on", "Connected"] : ["off", "Not connected"];
  $("conn").dataset.state = cls;
  $("conn-state").textContent = word;
  $("conn-name").textContent = conn.info ? conn.info.name || "Laptop" : kept ? kept.name || "Laptop" : "";
  if (!conn.info) $("conn-pill").title = kept ? "Tap to disconnect, or for another laptop" : "Tap to choose the laptop to present with";
}

/** The button Presenter / Back to notetaker. In the display view (during the service) not by one accidental tap. */
function askBackToLists() {
  if (!inService()) return backToLists();
  showDialog(`<h2>Back to notetaker?</h2>
    <p>${keepsPlace() ? "You stay connected: what is on the screen stays there, and the laptop keeps your list and your place." : "What is on the screen stays there."}</p>
    <div class="buttons"><button id="bl-stay" class="ghost">Keep presenting</button><button id="bl-go" class="primary">Back to notetaker</button></div>`, (d) => {
    d.querySelector("#bl-stay").onclick = closeDialog;
    d.querySelector("#bl-go").onclick = () => backToLists();
  });
}
/** Does the laptop keep this device's place when it goes to the notetaker? Only for the one that presents, and when the app
    there knows about it. */
function keepsPlace() {
  const c = theController();
  return !!(c && c.sid === deviceId() && !olderThan((store.get("compat", null) || {}).app || "0", "2.13"));
}
/** Stop presenting altogether, from the check. */
function askDisconnect() {
  showDialog(`<h2>Disconnect from ${esc(conn.info.name || "the laptop")}?</h2>
    <p>You go back to the notetaker, with your list. What is on the screen stays there, and another device can present without asking.</p>
    <div class="buttons"><button id="dc-cancel" class="ghost">Cancel</button><button id="dc-ok" class="primary">Disconnect</button></div>`, (d) => {
    d.querySelector("#dc-cancel").onclick = closeDialog;
    d.querySelector("#dc-ok").onclick = () => backToLists(true);
  });
}
/** Back to the list app (on GitHub), taking the laptop's service list along, with the notes. The laptop keeps this device's
    place meanwhile (place, see checkPlace), unless off: disconnected. */
function backToLists(off = false) {
  const key = !off && keepsPlace() ? [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, "0")).join("") : "";
  const list = conn.retList || {};
  // another device (or the laptop) put another list there: that one must not take the place of this iPad's own list
  const items = [...(otherList() || isForeign() ? ownPlan() : wovenItems(conn.remote ? conn.remote.service : [], ownPlan())), ...notesFromFollowing()];
  try {  // without a place the other devices need not ask for control
    fetch("api/cmd", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", "X-BP-Token": conn.token || "" },
                       body: JSON.stringify({ action: "release_control", sid: deviceId(), seq: Date.now(), ...(key ? { keep: true, key } : {}) }) }).catch(() => {});
  } catch { /* the page goes away anyway */ }
  const url = `${conn.ret}#return=${b64enc({ id: list.id, name: list.name, items, woven: true, studyKnown: true, laptop: conn.info.version, host: location.host, laptopName: conn.info.name || "", place: key,
                                                 backedUp: store.get("backedUp", 0) })}`;
  const go = (more = "") => leaveTo(url + more, "Back to the notetaker…", navigator.onLine ? "" : "No internet: the notetaker did not open.");
  // pictures that the notetaker does not have (added while presenting, or by someone else) come along
  const pics = items.filter((it) => it.pic && !(list.have || []).includes(it.pic)).map((it) => it.pic);
  if (!pics.length) return go();
  cover("Back to the notetaker…");
  picsPack(pics, 1900000 - url.length).catch(() => "").then((packed) => go(packed ? `&pics=${packed}` : ""));
}
const ownPlan = () => (conn.retList && conn.retList.plan) || [];
/** Following along with a list that is not this device's own: its own list and notes stay out of it. What is written
    meanwhile goes into a list of its own (retList.other.plan), and comes along at the end of this device's list. */
const isForeign = () => !!(conn.retList && conn.retList.other && conn.retList.other.on);
const consolePlan = () => (isForeign() ? conn.retList.other.plan : ownPlan());
function setPlan(plan) {
  if (isForeign()) conn.retList.other.plan = plan; else conn.retList.plan = plan;
  store.set("returnList", conn.retList);
}
/** Mostly the same passages (the same list on two devices of one person, or a shared one)? Then the notes belong with it. */
function sameList(service, plan) {
  const own = plan.filter(onScreen).length, same = weave(service, plan).filter((w) => w.item && w.planned).length;
  return same * 2 >= service.length || (own >= 3 && same * 2 >= own);
}
/** After each news: whose list is this? Decided when another device has control, and again when another list comes; it
    stays so until this device has control itself. */
function checkForeign(s) {
  const c = s.controller, me = deviceId(), was = isForeign(), L = conn.retList, o = L && L.other;
  if (conn.claiming || (c && c.sid === me)) {
    if (o && o.on) { o.on = false; delete o.from; store.set("returnList", L); }
  } else if (c && L && ownPlan().length && !(s.service || []).length && !o) return;  // no list there yet
  else if (c && L && ownPlan().length) {
    const from = `${s.list_from || ""} ${s.list_name || ""}`;
    if (!o || o.from !== from) {
      const on = (s.list_from !== me || !!L.notSent) && !sameList(s.service, ownPlan());
      L.other = { plan: (o && o.plan) || [], name: s.list_name || "", from, on };
      store.set("returnList", L);
    }
  }
  if (isForeign()) {  // each passage of that list can have a note; what is there already stays the same object
    const o = L.other, woven = weave(s.service, o.plan);
    if (woven.some((w) => w.item && !w.planned) || woven.some((w) => w.orphan)) {
      o.plan = woven.map((w) => (w.item ? w.planned || toPlan(fromService(w.item)) : w.note));
      store.set("returnList", L);
    }
  }
  if (isForeign() !== was) {
    blog(isForeign() ? "following with another list: own notes are kept out of it" : "own list and notes again");
    conn.listKey = null;
    if (noteSession && noteSession.all && !$("note-body").contains(document.activeElement)) setTimeout(() => reopenAllNotes(), 0);
  }
}
/** What was written while following with another list, as notes at the end of this device's own list. */
function notesFromFollowing() {
  const o = conn.retList && conn.retList.other;
  const out = !o ? [] : o.plan.filter((n) => (n.pic && !n.screen) || (isNote(n) && !n.pic ? !n.screen && noteText(n.text) : noteText(n.note || "")))
    .map((n) => (n.pic && n.screen ? { kind: "note", text: `<h3>${esc(picName(n))}</h3>${noteHtml(n.note)}` } : isNote(n) ? planNote(n) : { kind: "note", text: `<h3>${esc(itemLabel(n))}</h3>${noteHtml(n.note)}` }));
  if (out.length) out.unshift({ kind: "note", text: `<h2>${esc(`Notes while following${o.name ? `: ${o.name}` : ""}`)}</h2>` });
  return out;
}
const listDay = () => (!isForeign() && conn.retList && conn.retList.date) || "";  // of the list that came from this iPad
const listName = () => (isForeign() ? conn.retList.other.name : conn.retList && conn.retList.name) || "Service list";
/** Notes in the console: edited here, kept on this iPad until going back to the lists. */
function consoleNote(w) {
  const pic = w.item ? (w.item.pic ? (w.planned && w.planned.pic ? w.planned : fromService(w.item)) : null) : w.note.pic ? w.note : null;
  if (pic) {
    const n = w.item ? w.planned : w.note, plan = consolePlan(), keep = () => store.set("returnList", conn.retList);
    const shown = { target: n || undefined, itemId: w.item ? w.item.id : null, pic, title: "Picture", heading: picName(pic), sub: w.item ? "Picture" : "Picture, not on the screen", passage: null };
    return !n ? shown : { ...shown, html: n.note || "",
      save: (h) => { if (noteText(h)) n.note = h; else delete n.note; keep(); },
      rename: (name) => { n.name = name; keep(); if (w.item) sendTextSoon(w.item.id, n); },
      remove: () => { if (!w.item && plan.includes(n)) plan.splice(plan.indexOf(n), 1); keep(); },
    };
  }
  if (w.item && w.item.kind === "text" && w.planned) {  // a note shown as text: the note itself is what is shown
    const n = w.planned;
    return {
      target: n, itemId: w.item.id, title: n.title ? "Title slide: extra lines" : "Note shown on the screen", html: n.text, heading: n.title ? titleHead(n).name || "Title slide" : null, sub: n.title ? titleHead(n).when : "", passage: null,
      save: (h) => { n.text = h; store.set("returnList", conn.retList); sendTextSoon(w.item.id, n); },
      remove: () => {},  // emptied: it stays on the list (✕ there removes it)
    };
  }
  if (w.item && !w.planned) {  // added on the laptop: no note
    return { heading: w.item.label, sub: w.item.snippet || "", passage: fromService(w.item), itemId: w.item.id };
  }
  const study = !w.item && w.note.study;  // a study-only passage: like a passage with its note
  const plan = consolePlan(), free = !w.item && !w.orphan && !study, n = w.item ? w.planned : w.note;
  const keep = () => store.set("returnList", conn.retList);
  const label = w.item ? w.item.label : study ? `${itemLabel(n)} · study only` : w.orphan;
  return {
    target: n, itemId: w.item ? w.item.id : null, title: free ? "Note" : label, html: free ? n.text : n.note,
    heading: free ? null : label, sub: w.item ? w.item.snippet || "" : "",
    passage: free ? null : w.item ? fromService(w.item) : n,
    save: (h) => { if (free) n.text = h; else n.note = h; keep(); },
    remove: () => {
      if (!free) delete n.note;
      else if (plan.includes(n)) plan.splice(plan.indexOf(n), 1);
      keep();
    },
  };
}
/** ＋ Note in the console: a note of its own at the end of the list (only on this iPad, like the others). */
function addConsoleNote() {
  if (!conn.remote) return;
  if (!conn.retList) conn.retList = { id: newList().id, name: "", plan: [] };  // connected without a list: the notes start one
  const n = { kind: "note", text: "" };
  setPlan(consolePlan().concat(n));
  renderRemote();
  const w = weave(conn.remote.service, consolePlan()).find((x) => x.note === n);
  if (w) editConsoleNote(w);
  $("list-items").scrollTop = $("list-items").scrollHeight;
}
function editConsoleNote(w) {
  const n = consoleNote(w);
  if (n.save) n.before = () => {  // the notes above it, for numbered headings
    const all = weave(conn.remote ? conn.remote.service : [], consolePlan()).map(consoleNote);
    const at = all.findIndex((x) => x.target && x.target === n.target);
    return (at < 0 ? [] : all.slice(0, at)).map((x) => x.html);
  };
  openNoteEditor(n);
}
/** A note tapped in the console's list: there in All notes; in the display view never opened to edit. */
function openConsoleNote(w, key) {
  if (inAllNotes(key, true)) return;
  if (!inService()) return editConsoleNote(w);
  notesReturn = key;
  openAllConsoleNotes(true, true);
}
function openAllConsoleNotes(go = true, toNote = false) {  // go: false = drawn again, whoever asks keeps the place
  if (!conn.remote) return;
  // back at the passage whose reference was tapped, otherwise at what is on the screen
  const scrollTo = !go ? null : notesReturn || (conn.remote.live.on_air && conn.remote.live.item) || null;
  notesReturn = null;
  blog("All notes: open");
  openNoteEditor({ all: true, title: "Notes", scrollTo, toNote, sessions: weave(conn.remote.service, consolePlan()).map(consoleNote),
                   exportList: () => ({ name: listName(), day: listDay(),
                                        items: wovenItems(conn.remote.service, consolePlan()).map(fromPlan) }) });
}

/* The console's list is touched while the laptop sends news (someone works on the laptop too, the screen
   moves on): rebuilding it under a finger loses the tap and stops the scrolling. So news only re-marks the rows
   (live, waiting, presented) unless the list itself changed, and a rebuild waits until the finger is off the
   list and it stopped scrolling. */
const listTouch = { down: 0, at: 0, own: 0 };
function watchListTouch() {
  const ul = $("list-items");
  if (ul.dataset.watched) return;
  ul.dataset.watched = "1";
  ul.addEventListener("pointerdown", () => { listTouch.down = Date.now(); }, { passive: true });
  const up = () => { if (listTouch.down) { listTouch.down = 0; listTouch.at = Date.now(); } };
  addEventListener("pointerup", up, { passive: true });
  addEventListener("pointercancel", up, { passive: true });
  ul.addEventListener("scroll", () => { if (Date.now() - listTouch.own > 150) listTouch.at = Date.now(); }, { passive: true });
}
/** The list is drawn again or its rows change height: the row you look at stays where it is on the screen.
    n: which row (its number was tapped), if in sight. Returns what puts it back, to call afterwards. */
function listPlace(n = null) {
  const ul = $("list-items"), b = ul.getBoundingClientRect(), rows = [...ul.children];
  if (!b.height || !rows.length) return () => {};
  const tops = rows.map((li) => li.getBoundingClientRect()), seen = (i) => tops[i] && tops[i].bottom > b.top + 4 && tops[i].top < b.bottom - 4;
  let i = n !== null && seen(n) ? n : rows.findIndex((li, j) => li.classList.contains("live") && seen(j));
  if (i < 0) i = Math.max(0, tops.filter((r) => r.top <= b.top + b.height * 0.3).length - 1);
  const y = tops[i].top, id = i === n ? null : rows[i].dataset.id, it = rows[i]._it;  // _it: the notetaker's rows
  return () => {
    const row = (it && [...ul.children].find((li) => li._it === it)) || (id && [...ul.children].find((li) => li.dataset.id === id)) || ul.children[i];
    const by = row ? row.getBoundingClientRect().top - y : 0;
    if (Math.abs(by) >= 1) { listTouch.own = Date.now(); ul.scrollTop += by; }
  };
}
function listBusy() {
  const now = Date.now();
  return (listTouch.down && now - listTouch.down < 10000) || now - listTouch.at < 600;
}
/** What the list shows, apart from the marks that change as the screen moves on (live, waiting, presented). */
function consoleListKey(r) {
  // a note open: which row is marked as being edited belongs to what the list shows (All notes marks none)
  const t = noteSession && noteSession.target;
  const editing = t ? weave(r.service, consolePlan()).findIndex((w) => (w.item ? w.planned === t : w.note === t)) : -1;
  return JSON.stringify([r.service.map((x) => [x.id, x.label, x.snippet, x.kind, x.fmt, x.pic && !!(r.pics || {})[x.pic]]), consolePlan(), editing]);
}
/** The marks only: live, waiting for the laptop, presented (✓). */
function markConsoleRows(r) {
  for (const li of $("list-items").children) {
    const id = li.dataset.id;
    if (!id) continue;
    const it = r.service.find((x) => String(x.id) === id);
    if (!it) continue;
    const live = !!(r.live.on_air && String(r.live.item) === id);
    li.classList.toggle("live", live);
    li.classList.toggle("done", !!it.done);
    li.classList.toggle("pending", String(pendingItem()) === id && !live);
    const num = li.querySelector(".num");
    if (num && li.dataset.n) num.textContent = it.done && !live ? "✓" : li.dataset.n;
  }
}

function renderRemote(fromLaptop = false) {
  const r = conn.remote, ul = $("list-items");
  if (!r) return;
  watchListTouch();
  paintLive();
  // The iPad asked for this (item, Next, Previous): show it on the left too, once the laptop has moved
  const f = conn.follow, moved = f && r.live.pos && (JSON.stringify(r.live.pos) !== f.before || Date.now() > f.until);
  // (and for a moment after it: two quick taps on Next bring the news twice)
  const opened = (moved || (!f && Date.now() - (conn.movedAt || 0) < 1500)) && foldWithScreen(r);
  if (moved) {
    conn.follow = null;
    followLive(r.live.pos);
    followInNotes(r.live.item, f.item || conn.noteItem, opened);
  } else if (opened) followInNotes(r.live.item, conn.noteItem, true);
  if (r.live.item) conn.noteItem = r.live.item;  // the item it is about, also while the screen is just outside it
  if (conn.pending && r.live.on_air && r.live.item === conn.pending.id) conn.pending = null;  // it is there
  paintGoLive();
  paintConsoleBar(r);  // the live card and Stop / Present: also during a drag
  if (conn.liveRow !== r.live.item) {  // the list goes along with what this iPad presents, not with the laptop
    if (!conn.follow && f || conn.liveRow === undefined) setTimeout(showLiveRow, 0);
    conn.liveRow = r.live.item;
  }
  if (dragging) return;  // the list is redrawn when the drag ends
  const key = consoleListKey(r);
  if (fromLaptop && ul.children.length && (key !== null && key === conn.listKey || listBusy())) {
    markConsoleRows(r);
    if (logDetail()) blog("· list rows re-marked");
    if (key !== conn.listKey && !conn.listRetry) {  // changed, but a finger is on it: a little later
      blog("the list changed while a finger was on it: redrawn when it is off");
      conn.listRetry = setTimeout(() => { conn.listRetry = null; renderRemote(true); }, 400);
    }
    return;
  }
  // display view: All notes goes along with the list (another list, an item put on or off)
  if (key !== conn.listKey && inService()) setTimeout(redrawServiceNotes, 0);
  if (key !== conn.listKey && key !== null) blog(`list drawn: ${r.service.length} items`);
  else if (logDetail()) blog(`· list redrawn${fromLaptop ? "" : " (here)"}`);
  conn.listKey = key;
  const back = listPlace();
  ul.innerHTML = "";
  let i = 0;
  for (const w of weave(r.service, consolePlan())) {
    if (!w.item && w.note.study) {  // a study-only passage: in the notes, never on the laptop's screen
      const li = el("li", "study");
      li.classList.toggle("editing", !!noteSession && noteSession.target === w.note);
      const body = el("div", "body");
      body.append(el("div", "label", itemLabel(w.note)), el("div", "snip", "Study only: not on the screen"));
      if (w.note.note) body.append(noteLine(w.note.note, () => openConsoleNote(w, w.note)));
      body.onclick = () => showItem(w.note);  // on the left (or there in All notes)
      const n = el("span", "num num-toggle");
      hiddenMark(n);
      n.title = "Study only: not on the laptop's screen. Tap to add it to the laptop's list here";
      n.onclick = (e) => { e.stopPropagation(); consoleOnScreen(w); };
      li.append(consoleGrip(li, ul), n, body, consoleDel(w));
      ul.appendChild(li);
      continue;
    }
    if (!w.item) {  // a note between the passages: only on this iPad, never on the laptop
      const li = el("li", "note");
      li.classList.toggle("editing", !!noteSession && noteSession.target === w.note);
      const body = el("div", "body");
      if (w.note.pic) {
        li.classList.add("picture");
        body.append(picRow(w.note, false));
        if (w.note.note) body.append(noteLine(w.note.note, () => openConsoleNote(w, w.note)));
      } else body.append(el("div", "note-text", w.orphan ? `${w.orphan}: ${noteText(w.note.note)}` : (w.note.title ? titleText(w.note) : noteText(w.note.text)) || "Empty note"));
      body.onclick = () => openConsoleNote(w, w.note);
      const n = el("span", "num", "");
      if (!w.orphan) {
        hiddenMark(n);
        n.classList.add("num-toggle", "note-toggle");
        n.title = w.note.pic ? "Tap to show this picture on the laptop's screen" : "Tap to show this note on the laptop's screen, as text";
        n.onclick = (e) => { e.stopPropagation(); consoleOnScreen(w); };
      }
      li.append(consoleGrip(li, ul), n, body, consoleDel(w));
      ul.appendChild(li);
      continue;
    }
    const it = w.item;
    i++;
    const li = el("li");
    li.dataset.id = it.id;
    li.dataset.n = i;
    li.classList.toggle("editing", !!noteSession && !!w.planned && noteSession.target === w.planned);
    li.classList.toggle("live", !!(r.live.on_air && r.live.item === it.id));
    li.classList.toggle("done", !!it.done);
    const grip = consoleGrip(li, ul);
    const body = el("div", "body");
    if (it.pic) { li.classList.add("picture"); body.append(picRow(w.planned && w.planned.pic ? w.planned : fromService(it), true)); }
    else body.append(el("div", "label", it.label), el("div", "snip", it.snippet || ""));
    if (w.planned && w.planned.note) body.append(noteLine(w.planned.note, () => openConsoleNote(w, it.id)));
    body.title = "Tap to put this on the screen";
    li.classList.toggle("pending", pendingItem() === it.id && !li.classList.contains("live"));
    const num = i;
    onRowTap(li, (how) => {
      blog(`tap row ${num}: ${it.label}${how === "click" ? " (click)" : ""}`);
      if (!inControl()) { inAllNotes(it.id); canControl(); return; }
      chooseInNotes(it.id);
      followNext(it.id);
      conn.pending = { id: it.id, at: Date.now() };
      li.classList.add("pending");
      setTimeout(() => renderRemote(true), PENDING_MS + 100);
      cmd("present_item", { id: it.id, label: it.label }).then((ok) => {
        followAnswered(ok);
        if (!ok && conn.pending && conn.pending.id === it.id) { conn.pending = null; renderRemote(); }
      });
      if (noteSession && noteSession.all) scrollNotesTo(it.id);  // All notes open: go to this passage there too
    });
    if (it.kind === "text") li.classList.add("note", "screen");
    if (it.head) li.classList.add("title");
    const del = el("button", "del", "✕");
    del.title = "Remove from the service list";
    del.onclick = () => removeFromLaptop(it, it.kind === "text" ? w.planned : null);
    const fmtBtn = formatButton(it, () => openFormat({ item: fromService(it), label: it.label, save: (fmt) => {
      it.fmt = fmt;  // shown at once; the laptop keeps it
      cmd("format", { id: it.id, label: it.label, fmt });
    } }));
    const numEl = el("span", "num num-toggle", it.done && !li.classList.contains("live") ? "✓" : i);
    numEl.title = it.pic ? "Tap to take this picture off the laptop's list (it stays in yours)" : it.kind === "text" ? "Tap to take this note off the screen (it stays a note)"
      : "Tap to make this study only: off the laptop's list, kept in your notes";
    numEl.onclick = (e) => { e.stopPropagation(); consoleOffScreen(w); };
    let tools = [fmtBtn];
    if (it.kind === "text") {  // a note shown as text: written here, the laptop gets the text
      const edit = el("button", "del note-btn", "✎");
      edit.title = it.pic ? "Name and note of this picture" : "Edit this text";
      edit.onclick = () => editConsoleNote(w);
      tools = w.planned ? [edit] : [];
    }
    li.append(grip, numEl, body, ...tools, del);
    ul.appendChild(li);
  }
  back();
}

/** ✕ on a note or a study-only passage in the console: only this iPad has it, so no control is needed. */
function consoleDel(w) {
  const del = el("button", "del", "✕");
  del.title = "Remove from your list";
  del.onclick = (e) => {
    e.stopPropagation();
    const n = w.note, what = w.orphan ? `note on ${w.orphan}` : isNote(n) ? noteWord(n) : itemLabel(n);
    if (noteSession && noteSession.target === n) closeNoteEditor();
    const putBack = takeFromPlan(n);
    redrawHere();
    if (!putBack) return;  // an empty note: gone when it closed
    blog(`removed here: ${what}`);
    offerUndo(`Removed: ${what}`, () => { putBack(); redrawHere(); });
  };
  return del;
}
/** Out of this iPad's own list; returns how to put it back in its place. */
function takeFromPlan(n) {
  const at = consolePlan().indexOf(n);
  if (at < 0) return null;
  consolePlan().splice(at, 1);
  store.set("returnList", conn.retList);
  return () => {
    const plan = consolePlan();
    if (plan.includes(n)) return;
    plan.splice(Math.min(at, plan.length), 0, n);
    store.set("returnList", conn.retList);
  };
}
/** The list (and All notes) drawn again after a row went or came: what is above it stays where it is. */
function redrawHere() {
  const ul = $("list-items"), top = ul.scrollTop;
  refreshConsoleNotes();
  listTouch.own = Date.now();
  ul.scrollTop = top;
}
/** ✕ in the console. Undo puts it back in its place, with its formatting and ✓ (a passage's note never went away).
    note: a note shown as text goes as a whole, as in the notetaker. */
function removeFromLaptop(it, note = null) {
  if (!canControl()) return;
  if (note && noteSession && noteSession.target === note) closeNoteEditor();
  const putBack = (note && takeFromPlan(note)) || (() => {});
  const at = conn.remote.service.findIndex((x) => x.id === it.id);
  const { id, label, snippet, ...keep } = conn.remote.service[at] || it;
  cmd("remove", { id: it.id, label: it.label }).then((ok) => {
    if (!ok) { putBack(); return renderRemote(); }
    if (note) reopenAllNotes();
    offerUndo(`Removed: ${it.label}`, () => {
      putBack();
      const list = conn.remote.service;
      cmd("insert", { after: at > 0 && list.length ? list[Math.min(at, list.length) - 1].id : null, service: [keep], label: it.label });
    });
  });
}
/** Undo, over the lower edge of the list, so nothing moves and no button is covered. The last one first; gone after 30 s. */
const undos = [];
let undoTimer = 0;
function offerUndo(text, undo, key = null) {
  undos.push({ text, undo, key });
  paintUndo();
}
function dropUndo(key) {
  const i = undos.map((u) => u.key).lastIndexOf(key);
  if (i >= 0) { undos.splice(i, 1); paintUndo(); }
}
function paintUndo() {
  const last = undos[undos.length - 1];
  clearTimeout(undoTimer);
  $("undo-bar").classList.toggle("hidden", !last);
  if (!last) return;
  $("undo-text").textContent = last.text;
  $("undo-btn").textContent = undos.length > 1 ? `Undo (${undos.length})` : "Undo";
  undoTimer = setTimeout(() => { undos.length = 0; paintUndo(); }, 30000);
}

/* Display view: for during the service. All notes on the left to read along, the list on the right to go from item to
   item; nothing can be removed, moved, formatted or edited. A tap on a number still takes an item off the laptop's
   list or puts it back. "Live search" gives the Bible and the sermons, to look something up. */
const inService = () => document.body.classList.contains("service");
function setService(on) {
  if (fmtSession) closeFormat();
  const one = noteSession && !noteSession.all ? noteSession.itemId || noteSession.target : null;  // a note open on its own
  if (one) closeNoteEditor();
  if (document.activeElement) document.activeElement.blur();
  const back = listPlace();
  keepNotesPlace(() => {
    document.body.classList.toggle("service", on);
    $("service-view").textContent = on ? "Edit view" : "Display view";
    store.set("serviceView", on);
    blog(`display view: ${on ? "on" : "off"}`);
    conn.notesLater = on && !consoleRows().length;  // nothing to read yet: as soon as there is a list
    if (!consoleRows().length || !(on || noteSession)) return;
    if (one) notesReturn = one;
    openAllConsoleNotes(!noteSession);  // to read, or to edit again
  });
  back();
}
const consoleRows = () => (conn.remote ? weave(conn.remote.service, consolePlan()) : []);
function redrawServiceNotes() {
  if (!inService()) return;
  if (conn.notesLater && !noteSession && consoleRows().length) { conn.notesLater = false; return openAllConsoleNotes(); }
  if (!noteSession || !noteSession.all) return;
  // already as the list is now (this iPad changed it, and drew the notes then): left alone
  const what = (n) => JSON.stringify([n.itemId || null, n.heading, n.sub, n.html, n.passage]), now = consoleRows().map(consoleNote);
  const old = noteSession.sessions;
  if (now.length === old.length && now.every((n, i) => n.target === old[i].target && what(n) === what(old[i]))) return;
  reopenAllNotes();
}
/** Display view: the item on the screen stays in sight when the screen moves on. Not while the list is used. */
function showLiveRow() {
  const li = $("list-items").querySelector("li.live");
  if (inService() && li && !listTouch.down && Date.now() - listTouch.at > 2500) scrollInList(li, "nearest");
}
function initService() {
  $("service-view").onclick = () => setService(!inService());
  $("take-control").onclick = () => askTakeControl();
  $("golive-btn").onclick = goToLive;
  $("note-body").addEventListener("touchmove", () => { notesTouched = Date.now(); }, { passive: true });
  $("undo-btn").onclick = () => { const u = undos.pop(); paintUndo(); if (u) { blog(`undo: ${u.text}`); u.undo(); } };
  $("undo-close").onclick = () => { undos.length = 0; paintUndo(); };
}

/* Do the laptop and the iPad fit together? While presenting, this page comes from the laptop, so an older laptop also
   shows an older page, that cannot know what it lacks. That is why the app on the iPad tells it when connecting (app,
   needs): the laptop's page shows what is newer than the laptop. LAPTOP_NEEDS: per laptop version, what goes wrong or is
   missing on an older one, in the words of the user. Add to it with every laptop version. */
const LAPTOP_NEEDS = [
  // Bible Present 1.10.0 (with 1.9.1 in it) is not released yet: take the // away in the version that goes out with it
  // ["1.10.0", "The presentation layout that you prepared on this iPad is not used."],
  // ["1.10.0", "The title slide of your list is shown as ordinary text."],
  // ["1.10.0", "Pictures on your list are not shown: only their names."],
  // ["1.10.0", "Next at the end of a passage goes on to the next verse, not to the next item of your list."],
  // ["1.10.0", "While presenting, the buttons stand at their old places: no bar at the bottom, and no live box that you can tap."],
  // ["1.10.0", "Back to notetaker ends the connection: the laptop does not keep your place."],
  // ["1.10.0", "With two laptops on the network, you can't choose which one to use."],
  // ["1.10.0", "The text in your notes can move a little when you choose another language for the screen."],
  // ["1.9.1", "A swipe in your notes can fail now and then, and a lost connection shows later."],
  ["1.9.0", "Formatting (Aa) shows only in the language it was made in, not on the matching words of the other one."],
  ["1.9.0", "Following along: your own notes stand between the other one's list, and there is no Go to live."],
  ["1.9.0", "What another iPad put on the screen stays there when you take over."],
  ["1.9.0", "Another iPad or phone that connects takes over without asking."],
  ["1.9.0", "The parts a, b, c of long sermon paragraphs don't show in the notes."],
  ["1.9.0", "Sermons can't have languages of their own on the screen (Settings → Presentation → Show sermons)."],
  ["1.9.0", "Sermon texts in your notes sometimes say that they could not be loaded, until you tap Try again."],
  ["1.9.0", "While presenting, you can't search the Bible text, and Bible references in your notes are no links."],
  ["1.8.5", "A tap on the list can get lost, or put another item on the screen."],
  ["1.8.5", "Notes marked for the screen don't come along when you send your list."],
  ["1.8.5", "No display view, no Undo in the list, no check before the service, and no red bar when the connection is lost."],
  ["1.8.5", "The laptop asks before it takes over your list, and two devices can present through each other."],
  ["1.8.5", "In the notes you can't tap a verse number to show that verse, or see the rest of the chapter or sermon."],
  ["1.8.4", "When someone works on the laptop while you present, the iPad pulls the laptop's lists along."],
  ["1.8.3", "A tapped item doesn't blink while it waits for the laptop."],
  ["1.8.2", "Notes can't be shown on the screen as text, and there are no marker colours."],
  ["1.7", "No bold, italic or colours on the screen."],
  ["1.6.2", "The laptop keeps no automatic backup of your lists."],
  ["1.6", "Your notes don't show between the items while presenting."],
];
function olderThan(a, b) {
  const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0);
  return false;
}
/** What does not work on this laptop version: {to: the version that has it all, list: [text]}, or null. */
function missingOn(version, needs = LAPTOP_NEEDS) {
  const m = needs.filter(([v]) => olderThan(version, v));
  return m.length ? { to: m.reduce((top, [v]) => (olderThan(top, v) ? v : top), "0"), list: m.map(([, t]) => t) } : null;
}
/** Presenting: what the app on this iPad told when connecting. */
function readCompat(h) {
  if (!h.get("ret") && !h.get("handoff")) return;  // opened again, or straight from the laptop's QR code
  let needs = [];
  try { needs = b64dec(h.get("needs") || "").filter((x) => Array.isArray(x) && x.length === 2).map(([v, t]) => [String(v), String(t).slice(0, 300)]).slice(0, 40); } catch { /* an older app sends none */ }
  store.set("compat", { app: h.get("app") || "", needs });
}
function laptopMissing() {
  const c = store.get("compat", null);
  return missingOn(conn.info.version || "0", c && c.needs && c.needs.length ? c.needs : LAPTOP_NEEDS);
}

/** Before a service: is everything ready? (Tap the laptop's name in the bar.) */
async function showCheck() {
  showDialog(`<h2>Ready for the service?</h2><ul class="check-list" id="chk"><li class="wait"><i>…</i><div>Checking…</div></li></ul>
    <div class="buttons">${conn.ret ? `<button id="chk-off" class="ghost">Disconnect…</button>` : ""}<button id="chk-name" class="ghost">Name of this device</button><button id="chk-again" class="ghost">Check again</button><button id="chk-close" class="primary">Close</button></div>`, (d) => {
    d.querySelector("#chk-name").onclick = () => askName();
    d.querySelector("#chk-close").onclick = closeDialog;
    d.querySelector("#chk-again").onclick = showCheck;
    const off = d.querySelector("#chk-off");
    if (off) off.onclick = askDisconnect;
  });
  const ul = $("chk"), rows = [];
  const add = (level, title, text = "", list = null) => rows.push([level, title, text, list]);
  // the connection: a few small questions, one after another
  const times = [];
  for (let i = 0; i < 6; i++) {
    const t = performance.now(), ctl = new AbortController(), stop = setTimeout(() => ctl.abort(), 2500);
    try { if ((await fetch("api/info", { cache: "no-store", signal: ctl.signal })).ok) times.push(performance.now() - t); } catch { /* counted below */ }
    clearTimeout(stop);
    if (i === 1 && !times.length) break;
  }
  if (!times.length) add("bad", "No connection to the laptop", "Is Bible Present open there, and are both on the same Wi-Fi?");
  else {
    const worst = Math.round(Math.max(...times)), mid = Math.round(times.sort((a, b) => a - b)[times.length >> 1]);
    const slow = times.length < 6 || worst > 700;
    add(slow ? "warn" : "ok", slow ? "The connection is shaky" : "Connection", `The laptop answers in ${mid} ms (slowest ${worst} ms)` +
      (times.length < 6 ? `; ${6 - times.length} of 6 without an answer` : "") + (slow ? ". Move closer to the Wi-Fi, or check it." : "."));
    if (inControl()) add("ok", "This device has control", conn.remote && conn.remote.remote_ask ? "Another device that connects is asked first, before it takes over." : "The device that connects last gets it.");
    else add("warn", `${whoControls()} has control`, "This device follows along. Tap Take control (above Previous and Next) to present from here.");
    // the laptop looks at its screens now, not at what it knew
    const nonce = Math.random().toString(36).slice(2, 10);
    const ok = await cmd("check", { nonce });
    for (let i = 0; ok && i < 15 && conn.remote.checked !== nonce; i++) await new Promise((r) => setTimeout(r, 200));
    const r = conn.remote, s = r.screen;
    if (!ok || r.checked !== nonce) add("warn", "The laptop did not report back", "Tap Check again.");
    else {
      if (!s.found) add("bad", "No second screen", "The laptop sees only its own screen: connect the projector or TV (Windows+P → Extend).");
      else if (s.chosen && s.chosen !== s.name) add("warn", "Another second screen than chosen", `Chosen in Settings: ${s.chosen}. Now: ${s.name}, ${s.size}.`);
      else if (r.live.hidden) add("warn", "The output screen is hidden", "It comes back when you present something.");
      else add("ok", "Second screen", `${s.name}, ${s.size}`);
      const n = r.service.length, missing = r.service.filter((x) => x.kind === "sermon" && /^\(not downloaded/.test(x.snippet || ""));
      if (!n) add("warn", "The service list is empty");
      else if (missing.length) add("bad", `${missing.length} of ${n} items without text`, `Not downloaded on the laptop yet: ${missing.map((x) => x.label).join(", ")}`);
      else add("ok", "Service list", `${n} items, all with their text${r.service.some((x) => x.done) ? `; ${r.service.filter((x) => x.done).length} already presented (✓)` : ""}`);
      if (conn.look && inControl() && r.look) {
        if (r.look.on) add("ok", "Presentation layout", `As prepared on this device: ${conn.look.name}`);
        else if (r.look.bad) add("warn", "Your presentation layout can't be used", "The laptop shows its own. Make it once more: notetaker → ⋯ → Presentation layout.");
        else if (r.look.off) add("tip", "The laptop's own layout", "Your presentation layout is switched off on the laptop (iPad, or Settings).");
        else if (r.look.id === conn.look.id) add("ok", "Presentation layout", "Your layout comes with the next text on the screen.");
        else add("warn", "Your presentation layout is not on the laptop yet", "Tap Check again in a moment.");
      }
      const same = !r.web || r.web === appVersion(), miss = laptopMissing(), app = (store.get("compat", null) || {}).app;
      const versions = `Laptop ${conn.info.version}, this page ${appVersion()}${app ? `, the app on this iPad ${app}` : ""}`;
      if (miss) add("warn", `The laptop has an older version (${conn.info.version})`,
        `Update Bible Present on the laptop to ${miss.to}. You can present, but until then:`, miss.list);
      else if (!same) add("warn", "This page is not the laptop's version", `${versions}; the laptop has ${r.web}. It updates by itself in a moment: check again.`);
      else add("ok", "The versions fit together", `${versions}. Everything works.`);
      if (!miss && app !== undefined && olderThan(app || "0", appVersion())) add("tip", "The app on this iPad is older",
        `${app ? `It has version ${app}` : "Its version is from before 1.73"}, the laptop's page ${appVersion()}. Presenting works in full. To update it: open Bible Present Notetaker once with internet.`);
    }
  }
  const others = conn.info.others ? await fetch("api/laptops", { cache: "no-store" }).then((r) => r.json()).catch(() => []) : [];
  if (others.length) add("tip", `You present with ${conn.info.name}`, `Bible Present is also open on ${others.map((x) => x.name).join(" and ")}. To change: Back to notetaker, tap the name of the laptop there, then Another laptop.`);
  add("tip", "Not checked: Auto-Lock and rotation", "On the iPad: Settings → Display & Brightness → Auto-Lock → Never, or it goes to sleep in between. And lock the rotation in Control Center: an iPad that is turned while it sleeps can react badly to taps.");
  blog(`check: ${rows.map(([l, t, x, m]) => `${l} ${t}${x ? ` (${x}${m ? ` ${m.join(" / ")}` : ""})` : ""}`).join(" · ")}`);
  if (!ul.isConnected) return;  // closed meanwhile
  ul.innerHTML = "";
  for (const [level, title, text, list] of rows) {
    const li = el("li", level), body = el("div");
    body.append(el("b", "", title), el("span", "", text));
    if (list) { const m = el("ul"); for (const t of list) m.append(el("li", "", t)); body.append(m); }
    li.append(el("i", "", { ok: "✓", warn: "!", bad: "✕", tip: "i" }[level]), body);
    ul.append(li);
  }
}

/** A tap on a console row puts it on the screen: anywhere on the row (not only on its text; the grip, the number
    and the buttons do their own thing), as soon as the finger lets go. iPadOS's own "click" comes later and can be
    held back or dropped while the page changes; it only counts when the release did not. */
function onRowTap(li, fn) {
  let down = null, tappedAt = 0;
  const own = (t) => t.closest && t.closest(".grip, .num-toggle, button, a, .att-note");
  li.addEventListener("pointerdown", (e) => {
    down = own(e.target) ? null : { id: e.pointerId, x: e.clientX, y: e.clientY, at: Date.now() };
  });
  li.addEventListener("pointerup", (e) => {
    const d = down;
    down = null;
    if (!d || d.id !== e.pointerId || own(e.target) || Date.now() - d.at > 1500 ||
        Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return;  // scrolling, a long press, or not this row
    tappedAt = Date.now();
    fn("touch");
  });
  li.addEventListener("pointercancel", () => { down = null; });  // the list scrolls
  li.addEventListener("click", (e) => {
    if (own(e.target) || Date.now() - tappedAt < 800) return;
    const up = lastListUp;
    if (up && Date.now() - up.at < 1500) {  // a finger was there: its own release decided (above), not this click
      if (!li.contains(up.target)) blog(`iPadOS sent a tap to ${describeNode(e.target)}, but the finger was on ${describeNode(up.target)}: ignored`);
      return;
    }
    fn("click");
  });
}
/** Where the last finger left the list: iPadOS moves a tap that does not hit something tappable (between two rows,
    or just after scrolling) to a "nearby" row, which can be another one, e.g. the row above. */
let lastListUp = null;
addEventListener("pointerup", (e) => {
  if ($("list-items").contains(e.target)) lastListUp = { target: e.target, at: Date.now() };
}, { capture: true, passive: true });
/** Presenting: what a touch hits, in the log when it is not what it seems (something over the list, a drag still
    going on), and a page moved out of place put back. */
function watchTaps() {
  addEventListener("pointerdown", (e) => {
    if (!conn.info || !e.isTrusted) return;
    logSize();  // iPadOS does not always say so when it changes
    if (dragging && dragEnd && e.pointerId !== dragPointer.id && Date.now() - dragPointer.last > 1000) {
      blog("a drag whose finger was lost was still going on: ended");
      dragEnd();
    }
    const ul = $("list-items"), r = ul.getBoundingClientRect();
    const over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (over && !ul.contains(e.target)) {
      const t = e.target, what = t.id ? `#${t.id}` : `${t.tagName.toLowerCase()}.${String(t.className).split(" ")[0]}`;
      blog(`a tap on the list landed on ${what}: something lies over the list`);
    }
  }, { capture: true, passive: true });
  addEventListener("pointerup", () => { if (conn.info) setTimeout(() => unshiftPage("(after a tap)"), 0); }, { passive: true });
  let size = "";
  const logSize = () => {
    const now = `${innerWidth > innerHeight ? "landscape" : "portrait"} ${innerWidth}×${innerHeight}`;
    if (now !== size && !document.documentElement.classList.contains("kb")) { size = now; blog(`screen: ${now}`); }
  };
  let t = 0;
  addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { logSize(); unshiftPage("(screen turned or resized)"); showLiveRow(); }, 500); });
  logSize();
}

/** The live box (a tap blanks the screen or shows the text again), Previous and Next in the bar, and the languages under the list. */
function paintConsoleBar(r) {
  $("list-empty").classList.toggle("hidden", r.service.length > 0);
  $("remote-count").textContent = r.service.length || "";
  $("mode-count").textContent = r.service.length || "";

  const L = r.live, card = $("live-card");
  card.classList.toggle("on", !!L.on_air);
  card.classList.toggle("blank", !!(L.ref && !L.on_air));
  $("live-badge").textContent = L.on_air ? "● LIVE" : L.blank ? "● BLANK" : L.hidden ? "HIDDEN" : "NOT LIVE";
  $("live-ref").textContent = L.ref || "";
  $("live-text").textContent = L.on_air && L.parts.length ? L.parts[0].text
    : L.blank ? `The screen is blank.${inControl() ? " Tap here to show the text again." : ""}`
    : L.hidden ? "The output screen on the laptop is hidden."
    : inControl() ? "Nothing on screen yet. Tap an item, or choose a verse and tap Go live." : "Nothing on screen yet.";
  const pic = L.on_air && L.pic ? (consolePlan().find((n) => n.pic === L.pic) || { pic: L.pic }) : null, img = $("live-pic");
  const src = pic ? pic.thumb || picRemote(pic.pic) : "";
  if ((img.getAttribute("src") || "") !== src) { if (src) img.src = src; else img.removeAttribute("src"); }
  img.classList.toggle("hidden", !src);
  if (pic) $("live-text").textContent = "";  // its name is in the line above
  const can = (L.on_air || L.blank) && inControl();
  $("live-do").innerHTML = !can ? "" : L.blank ? "▶<span> Show</span>" : "■<span> Blank</span>";
  card.setAttribute("aria-label", L.on_air ? `Live: ${L.ref}${can ? ". Tap to blank the screen" : ""}` : L.blank ? `Blank${can ? `. Tap to show ${L.ref || "the text"} again` : ""}` : "Not live");
  card.title = !can ? "" : L.on_air ? "Tap to blank the screen" : L.blank ? "Tap to show the text again" : "";
  // nothing before or after what is live (the first paragraph of a sermon…): say so, an empty button looks like a fault
  const what = L.kind === "sermon" ? "the sermon" : L.pic ? "the picture" : L.kind === "text" ? "the text" : "the Bible";
  for (const [id, to, other, word] of [["next-ref", r.next, r.prev, "end"], ["prev-ref", r.prev, r.next, "start"]]) {
    $(id).textContent = to || (L.item ? `${word} of the list` : L.ref && other ? `${word} of ${what}` : "");
    $(id).classList.toggle("none", !to);
    // the step leaves the item (to the next one), or the chosen verses: another colour
    const out = !!(to && (L.item || L.around || r.chosen) && !(id === "next-ref" ? r.next_in_item : r.prev_in_item)), b = $(id).parentElement;
    b.classList.toggle("edge", out);
    b.title = !out ? "" : L.around ? "Goes on outside your passage" : `Goes to the item ${id === "next-ref" ? "after" : "before"} this one`;
  }
  const seg = $("ctl-show"), showKey = JSON.stringify([r.show, r.show_labels]);
  if (seg.dataset.key === showKey && seg.children.length) return;  // the same: no new buttons under a finger
  seg.dataset.key = showKey;
  seg.innerHTML = "";
  for (const mode of ["both", "top", "bottom"]) {
    const b = el("button", r.show === mode ? "active" : "", (r.show_labels || {})[mode] || mode);
    b.onclick = () => cmd("show", { mode });
    seg.appendChild(b);
  }
}

/** The live box tapped: the screen blank, or the text back. A double tap counts once: it would undo itself. */
function tapLiveBox() {
  const L = conn.remote && conn.remote.live;
  if (!L || Date.now() - (conn.boxAt || 0) < 400) return;
  if (!L.on_air && !L.blank) return;  // nothing to blank or to show (it says so)
  if (!canControl()) return;
  conn.boxAt = Date.now();
  cmd("blank");
}

/** The grip of a row in the console: every row can be dragged, also the notes and study-only passages
    (they move in your notes; the laptop's list gets the new order of its items). */
function consoleGrip(li, ul) {
  const grip = el("span", "grip", "⠿");
  grip.title = "Drag to change the order";
  grip.addEventListener("pointerdown", (e) => startDrag(e, li, grip, (from, to) => consoleMove(from, to)));
  return grip;
}
function consoleMove(from, to) {
  const r = conn.remote;
  if (!r || from === to) return;
  if (!canControl()) { conn.listKey = null; return renderRemote(); }
  if (!conn.retList) conn.retList = { id: newList().id, name: "", plan: [] };
  const woven = weave(r.service, consolePlan()), items = wovenItems(r.service, consolePlan());
  if (from >= woven.length || to >= woven.length) return;
  woven.splice(to, 0, woven.splice(from, 1)[0]);
  items.splice(to, 0, items.splice(from, 1)[0]);
  keepPlan(items);
  const ids = woven.filter((x) => x.item).map((x) => x.item.id);
  if (ids.join("|") !== r.service.map((x) => x.id).join("|")) {
    r.service.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));  // shown at once, then the laptop
    cmd("reorder", { ids });
  }
  refreshConsoleNotes();
}
/** Remember where the screen is now; the left side follows when it changes (or within 2 s).
    item: the list item tapped (All notes went there already). */
function followNext(item) {
  const pos = conn.remote && conn.remote.live.pos;
  // no time limit until the laptop has the command: news from before it must not take the left side back
  conn.follow = { before: JSON.stringify(pos || null), until: Infinity,
                  item: item !== undefined ? item : conn.remote && conn.remote.live.item };
}
/** The laptop got the command (ok) or not: follow within 2 s (also when the screen did not change), or not at all. */
function followAnswered(ok) {
  if (!conn.follow) return;
  if (ok) { conn.movedAt = Date.now(); conn.follow.until = conn.movedAt + 2000; } else conn.follow = null;
}
/** The list item tapped last, while the laptop has not shown it yet (for a few seconds at most). */
const PENDING_MS = 8000;
function pendingItem() {
  return conn.pending && Date.now() - conn.pending.at < PENDING_MS ? conn.pending.id : null;
}
/** The console's list as list items, and where entry w is in it (the plan is made to match it first). */
function consoleItems(w) {
  if (!conn.retList) conn.retList = { id: newList().id, name: "", plan: [] };  // connected without a list: this starts one
  const woven = weave(conn.remote.service, consolePlan());
  const at = woven.findIndex((x) => (w.item ? x.item && x.item.id === w.item.id : x.note === w.note));
  return { woven, items: wovenItems(conn.remote.service, consolePlan()), at };
}
function keepPlan(items) {
  setPlan(items.map(toPlan));
  return consolePlan();
}
/** Console, the number tapped: a passage becomes study only (a note shown as text: a note only). It leaves the
    laptop's list and stays in its place in your notes. */
function consoleOffScreen(w) {
  if (!conn.remote || !w.item || !canControl()) return;
  if (noteSession && !noteSession.all) closeNoteEditor();
  const { items, at } = consoleItems(w);
  if (at < 0) return;
  const it = items[at], back = listPlace(at), place = placeInNotes(w);
  if (isNote(it)) delete it.screen; else it.study = true;
  keepPlan(items);
  const key = undoKey(it);
  conn.remote.service = conn.remote.service.filter((x) => x.id !== w.item.id);  // at once; then the laptop
  cmd("remove", { id: w.item.id, label: w.item.label });
  refreshConsoleNotes(place);
  offerUndo(it.pic ? "Off the screen: kept in your list" : isNote(it) ? "Off the screen: kept as a note" : `Study only: ${itemLabel(it)}`, () => {
    // found by what it is: the plan is made anew at every change of the list
    const again = weave(conn.remote.service, consolePlan()).find((x) => x.note && !x.orphan && undoKey(x.note) === key);
    if (again) consoleOnScreen(again);
  }, key);
  back();
}
/** Where an entry of the console's list is in All notes (see notesPlace). */
function placeInNotes(w) {
  const n = noteSession && noteSession.all && noteSession.sessions.find((x) => (w.item ? x.itemId === w.item.id : x.target === w.note));
  return n ? n.place : null;
}
const undoKey = (it) => (isNote(it) ? `N ${it.pic || it.text || ""}` : refKey(it));
/** Console: a study-only passage (or a note) onto the laptop's list, after the passage before it. */
function consoleOnScreen(w) {
  if (!conn.remote || w.item || !canControl()) return;
  if (isNote(w.note) && !w.note.pic && !(w.note.title ? titleText(w.note) : noteText(w.note.text))) return toast("Write the note first: then it can be shown on the screen.");
  if (noteSession && !noteSession.all) closeNoteEditor();
  const { woven, items, at } = consoleItems(w);
  if (at < 0) return;
  const it = items[at], back = listPlace(at), place = placeInNotes(w);
  dropUndo(undoKey(it));  // put back by hand: nothing left to undo
  if (isNote(it)) { it.screen = true; it.tid = it.tid || newTid(); } else delete it.study;
  let after = null;
  for (let j = at - 1; j >= 0; j--) if (woven[j].item) { after = woven[j].item.id; break; }
  keepPlan(items);
  const d = toService(it);
  const pos = after == null ? 0 : conn.remote.service.findIndex((x) => x.id === after) + 1;
  conn.remote.service.splice(pos, 0, { ...d, id: `new-${Date.now()}`, label: it.pic ? `Picture  ·  ${picName(it)}` : isNote(it) ? "Text" : itemLabel(it), snippet: "" });  // until the laptop answers
  cmd("insert", { after, service: [d] });
  refreshConsoleNotes(place);
  back();
  toast(it.pic ? "The picture is on the laptop's list" : isNote(it) ? "This note is on the laptop's list: shown as text" : `${itemLabel(it)} is on the laptop's list again`);
}
/** After the console's list changed: redraw it, and All notes (if open) with it. */
function refreshConsoleNotes(prefer = null) {
  renderRemote();
  reopenAllNotes(prefer);
}
let textTimer = 0;
/** A note shown as text, changed in the console: the laptop gets the new text (after a short pause in typing). */
function sendTextSoon(id, note) {
  clearTimeout(textTimer);
  textTimer = setTimeout(() => { const s = toService(note); if (s.text && inControl()) cmd("edit_text", { id, text: s.text, fmt: s.fmt }); }, 900);
}

/** The coral frame on the verse / paragraph that is on the laptop's screen. */
function paintLive() {
  const r = conn.remote;
  const pos = r && r.live.on_air ? r.live.pos : null;
  for (const li of $("verse-list").children) {
    const n = +li.dataset.n;
    li.classList.toggle("live", !!(pos && pos.kind === "bible" && pos.b === state.book &&
      pos.verses.some(([c, v]) => c === state.chapter && v === n)));
  }
  for (const li of $("para-list").children) {
    li.classList.toggle("live", !!(pos && pos.kind === "sermon" && state.sermon &&
      state.sermon.code === pos.code && +li.dataset.n === pos.num));
  }
  for (const p of $("note-body").querySelectorAll(".pf-text p")) {
    const at = p._at, item = r && r.live.item;
    const on = !!(at && pos && (at.item === item || !item) && (pos.kind === "bible"
      ? pos.b === at.b && pos.verses.some(([c, v]) => c === at.c && v === at.v)
      : pos.kind === "sermon" && at.code === String(pos.code).toUpperCase() && at.v === pos.num));
    p.classList.toggle("live-verse", on);
    if (on) p.classList.remove("asked");
    for (const x of p.querySelectorAll(".pt, .pt-text")) {  // the part that is on the screen
      const here = on && +x.dataset.part === (pos.part || 0);
      x.classList.toggle("on", here);
      if (here) x.classList.remove("asked");
    }
  }
}
/** The verse on the screen in the notes, when its text is open there. The screen just outside the item (Next past its
    end): the chapter can be open under more than one item, then under the item it came from, or else the nearest. */
function liveInNotes() {
  const body = $("note-body"), all = [...body.querySelectorAll("p.live-verse")].filter((p) => p.getBoundingClientRect().height);
  if (all.length < 2) return all[0] || null;
  const own = all.find((p) => p._at.item && p._at.item === conn.noteItem);
  if (own) return own;
  const mid = body.getBoundingClientRect().top + body.clientHeight / 2, far = (p) => Math.abs(p.getBoundingClientRect().top - mid);
  return all.reduce((a, p) => (far(p) < far(a) ? p : a));
}
/** This iPad moved the screen: All notes goes along, and only as far as needed. The verse that is live, if its text is
    open and it isn't in sight yet (in the edit view only when it is another item); otherwise the item's heading. */
function followInNotes(item, was, opened = false) {
  const body = $("note-body"), other = !!item && item !== was;
  if (!noteSession || !noteSession.all || body.contains(document.activeElement) || Date.now() - notesTouched < 600) return;
  const whole = liveInNotes(), part = whole && whole.querySelector(".pt.on"), p = part || whole;
  const end = part ? [...whole.querySelectorAll(".pt-text.on")].pop() : whole;
  // a long paragraph (or part) that only just starts at the bottom isn't in sight yet
  const long = p ? Math.max(0, Math.min(end.getBoundingClientRect().bottom - p.getBoundingClientRect().top - 60, body.clientHeight * 0.3)) : 0;
  if (p) { if ((other || opened || inService()) && !inSight(body, p, 44, 20 + long)) glideTo(body, spotIn(body, p, long ? 0.15 : 0.3)); }
  else if (other) scrollNotesTo(item);
}
let notesTouched = 0;
/** Show the live passage on the left (after tapping a list item, Next or Previous on the iPad). */
async function followLive(pos) {
  if (pos.kind === "text") return;  // a note shown as text: nothing to show on the left
  if (pos.kind === "bible") {
    const [c, v] = pos.verses[0];
    setTab("bible");
    if (state.book !== pos.b || state.chapter !== c) openChapter(pos.b, c);
    scrollToItem("verse-list", v);
  } else {
    setTab("sermons");
    if (!state.sermon || state.sermon.code !== pos.code) await openSermon(pos.code);
    scrollToItem("para-list", pos.num);
  }
  paintLive();
  unshiftPage("(after following the screen)");
}

/* Preparing (GitHub version): open the laptop's page, taking the current list along. */
function connectDialog(restore = false) {
  restore = restore === true;
  const list = currentList();
  const saved = store.get("laptop", "biblepresent.local:8080");
  const had = store.get("laptopVersions", {})[saved], miss = had && olderThan(had.split(" ")[0], "1.8.5") ? missingOn(had.split(" ")[0]) : null;  // from 1.8.5 on the laptop's own page tells it, once connected
  showDialog(`<h2>${restore ? "Restore from the laptop" : "Start presenter mode"}</h2>
    ${restore ? `<p>The laptop keeps a backup of your lists and notes every time you start presenter mode.
       Choose one there; its lists are added to yours (nothing is overwritten).</p>` : ""}
    ${restore ? "" : "<p>You then choose here what the laptop shows on the big screen.</p>"}
    <p>The iPad and the laptop must be on the <b>same Wi-Fi</b>, and on the laptop
       Bible Present → <b>iPad</b> must be switched on.</p>
    <input id="addr" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(saved)}">
    <p>The laptop shows this address (and a QR code you can also scan with the camera).</p>
    ${restore || (syncState() || {}).device ? "" : `<label class="field-label" for="c-name">Name of this device</label>
    <input id="c-name" type="text" autocomplete="off" maxlength="30" value="${esc(myName())}">
    <p>Others see this name while you present.</p>`}
    ${miss ? `<details class="old-laptop"><summary>Last time, this laptop had Bible Present ${esc(had)}. Was it updated since? Then all is well, and the iPad sees that
      once it is connected.</summary>If not, update it to ${esc(miss.to)}. Until then:<ul>${miss.list.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></details>` : ""}
    ${restore ? "" : hasItems(list) ? `<div class="takes"><b>“${esc(list.name || "This list")}” goes along</b> (${countText(list.items)}).
      ${screenItems(list.items).length ? "It takes the place of the laptop's service list; the laptop keeps the old one under Lists → Recent." : "It has nothing for the screen yet, so the laptop keeps its own list."}</div>`
      : `<div class="takes">Your list is empty: the laptop keeps the list it has.</div>`}
    ${restore || !lkAny(lkOpts()) ? "" : `<label class="o-texts"><input type="checkbox" id="c-look" ${lkOpts().on ? "checked" : ""}> Use my presentation layout (⋯ → Presentation layout)</label>`}
    <div class="buttons"><button id="c-cancel" class="ghost">Cancel</button>
      <button id="c-go" class="primary">${restore ? "Connect" : "Start"}</button></div>`, (d) => {
    d.querySelector("#c-cancel").onclick = closeDialog;
    d.querySelector("#c-go").onclick = () => {
      const addr = d.querySelector("#addr").value.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
      if (!addr) return;
      if (keptPlace() && keptPlace().host !== addr) dropPlace("", true);  // another laptop
      store.set("laptop", addr);
      const nameBox = d.querySelector("#c-name"), lookBox = d.querySelector("#c-look");
      if (lookBox) store.set("screenLook", { ...lkOpts(), on: lookBox.checked });
      if (nameBox) store.set("deviceName", nameBox.value.trim().slice(0, 30));
      closeDialog();
      connectTo(addr, restore, "The laptop does not answer. Is Bible Present open there, on the same Wi-Fi, with iPad switched on?");
    };
  });
}
/* The button Start presenter mode. For a day after coming back from presenting it needs one tap, without the pop-up, to
   the address that worked (a network address, quicker than the laptop's name). A web app can't see which Wi-Fi it is
   on: when the laptop isn't there, the pop-up comes after all. */
const RECONNECT_MS = 24 * 3600 * 1000;
function lastLaptop() {
  const r = store.get("reconnect", null);
  return r && r.host && Date.now() - r.at < RECONNECT_MS && Date.now() >= r.at ? r : null;
}
function paintConnect() {
  const r = lastLaptop(), p = keptPlace(), btn = $("connect-btn");
  const words = p ? ["Back to presenter ›", "To presenter ›", "Present ›"] : ["Start presenter mode", "Start presenter mode", "Present ›"];
  ["w3", "w2", "w1"].forEach((c, i) => { btn.querySelector(`.${c}`).textContent = words[i]; });
  btn.setAttribute("aria-label", `Notetaker. ${p ? "Back to presenter" : "Start presenter mode"}`);
  btn.title = p ? `Back to ${p.name || "the laptop"}, with this list` : r ? `Straight to ${r.name || "the laptop"}, with this list. Another laptop: tap Not connected`
    : "Choose from this device what the laptop shows on the big screen";
}
function connectOrReconnect() {
  const r = lastLaptop();
  // tried a moment ago, and here again without having been there: it didn't answer
  if (!r || Date.now() - (r.tried || 0) < 60000) return connectDialog(false);
  store.set("reconnect", { ...r, tried: Date.now() });
  blog(`reconnect to ${r.name || "the laptop"} (${r.host})`);
  connectTo(r.host, false, () => {
    connectDialog(false);
    toast("The laptop did not answer. Is Bible Present open there, on the same Wi-Fi, with iPad switched on?");
  });
}

/* Connected in the notetaker too: the laptop keeps this device's place (control, list, ✓, presentation layout) until Disconnect,
   until another device takes over, or until it can't be reached any more. The notetaker is a secure page from the internet, and
   the laptop's is not: a browser lets the one talk to the other only when it knows targetAddressSpace (Chrome from 142
   on; for Safari not known yet, January 2027), and may ask the user first. Where that has worked once on this device (placeChecks), the status is a real one:
   Connected, or No connection. Where it never did, nobody can know: it says Standby. */
const PLACE_MS = 3 * 3600 * 1000;  // (PLACE_S in bible_present.py)
const placing = { ok: false, fails: 0, no: 0, busy: false, next: 0, offline: 0 };
function keptPlace() {
  const p = conn.info ? null : store.get("place", null);
  return p && p.key && p.host && Math.abs(Date.now() - p.seen) < PLACE_MS ? p : null;
}
/** "": not connected; "on": it answers; "lost": it did, and doesn't now; "hold": kept, but not to be checked from here. */
function placeState() {
  const p = keptPlace();
  if (!p) return "";
  if (!store.get("placeChecks", false)) return "hold";
  return placing.fails >= 2 ? "lost" : placing.ok || Date.now() - p.seen < 60000 ? "on" : "hold";
}
const placeUrl = (p, more = "") => `http://${p.host}/api/place?key=${p.key}${more}`;
const placeAsk = (p, more) => ({ targetAddressSpace: /^(127\.|localhost)/.test(p.host) ? "loopback" : "local", cache: "no-store", credentials: "omit", ...more });
async function checkPlace() {
  const p = keptPlace();
  if (!p || placing.busy || document.visibilityState !== "visible") return;
  placing.busy = true;
  const ctl = new AbortController(), stop = setTimeout(() => ctl.abort(), 4000);
  let s = null;
  try { const res = await fetch(placeUrl(p), placeAsk(p, { signal: ctl.signal })); s = res.ok ? await res.json() : null; } catch { /* not there, or not allowed */ }
  clearTimeout(stop);
  placing.busy = false;
  const now = keptPlace(), works = store.get("placeChecks", false);
  if (!now || now.key !== p.key) return;
  if (s && typeof s.kept === "boolean") {
    if (!works) { store.set("placeChecks", true); blog("the notetaker can ask the laptop whether it is there"); }
    if (placing.fails >= 2) blog("the laptop answers again");
    placing.fails = 0;
    placing.next = Date.now() + (s.kept ? 10000 : 2500);
    if (s.kept) { placing.no = 0; placing.ok = true; store.set("place", { ...now, seen: Date.now() }); }
    else if (++placing.no >= 2) {  // (the first time the laptop may still be busy with the message that it must keep it)
      return dropPlace(s.by ? `${realName(s.by) || "Another device"} presents on ${p.name || "the laptop"} now` : `${p.name || "The laptop"} was started again: not connected any more`);
    }
  } else {
    placing.fails++;
    placing.next = Date.now() + (works ? 10000 : 30000);
    if (works && placing.fails === 2) blog("the laptop does not answer");
    if (works && placing.fails >= 30) return dropPlace(`${p.name || "The laptop"} can't be reached: not connected any more`);  // five minutes with the app in front
  }
  paintPlace();
}
function paintPlace() { if (!conn.info) { paintConn(); paintConnect(); } }
/** Not connected any more. tell: the laptop hears it too, when this browser lets it. */
function dropPlace(text = "", tell = false) {
  const p = keptPlace();
  store.set("place", null);
  Object.assign(placing, { ok: false, fails: 0, no: 0 });
  if (p) blog(`not connected any more: ${text || "chosen here"}`);
  if (p && tell) fetch(placeUrl(p, "&leave=1"), placeAsk(p, { keepalive: true })).catch(() => {});
  paintPlace();
  if (p && text) toast(text);
}
/** A tap on the connection in the notetaker, while the laptop keeps this device's place. */
function placeDialog() {
  const p = keptPlace(), is = placeState(), name = p.name || "the laptop";
  showDialog(`<h2>${is === "on" ? `Connected to ${esc(name)}` : is === "lost" ? `No connection to ${esc(name)}` : `${esc(name)} keeps your place`}</h2>
    <p>${is === "lost" ? "It tries again by itself. After five minutes without an answer it disconnects."
    : "While you work in the notetaker, the laptop keeps your place: your list with its ✓ marks, what is on the screen, and your presentation layout."}</p>
    ${is === "hold" ? "<p>This browser can't check from the notetaker whether the laptop still answers. You see that when you go back.</p>" : ""}
    <p><b>Disconnect</b> when you are done, or when somebody else is going to present.</p>
    <div class="buttons"><button id="pl-close" class="ghost">Close</button><button id="pl-other" class="ghost">Another laptop…</button><button id="pl-off" class="ghost">Disconnect</button><button id="pl-go" class="primary">Back to presenter</button></div>`, (d) => {
    d.classList.add("wide");
    d.querySelector("#pl-close").onclick = closeDialog;
    d.querySelector("#pl-other").onclick = () => connectDialog(false);
    d.querySelector("#pl-off").onclick = () => { closeDialog(); dropPlace("", true); toast(`Disconnected from ${name}`); };
    d.querySelector("#pl-go").onclick = () => { closeDialog(); connectOrReconnect(); };
  });
}
function watchPlace() {
  const soon = () => { placing.next = 0; checkPlace(); };
  setInterval(() => { if (Date.now() >= placing.next) checkPlace(); paintPlace(); }, 2500);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { placing.fails = Math.min(placing.fails, 1); paintPlace(); soon(); } });
  addEventListener("online", () => { clearTimeout(placing.offline); soon(); });
  addEventListener("offline", () => {  // another Wi-Fi, or none: where it can't be checked, that is all there is to go by
    clearTimeout(placing.offline);
    placing.offline = setTimeout(() => { if (!navigator.onLine && placeState() === "hold") dropPlace("No Wi-Fi: not connected any more"); }, 5000);
  });
  soon();
}
/** To the laptop's page, with this list and its notes. failed: a text, or what to do when nothing comes of it. */
async function connectTo(addr, restore, failed) {
  const list = currentList(), pics = list.items.filter((it) => it.pic).map((it) => it.pic);
  for (const id of pics) await picGet(id);  // (picSizes then says which are here)
  const params = new URLSearchParams({ ret: location.href.split("#")[0], app: appVersion(), needs: b64enc(LAPTOP_NEEDS),
                                       dev: (syncState() || {}).device || myName() });
  if (hasItems(list) && !restore) {  // (only a title slide: the laptop keeps its list)
    // items: the passages (all a laptop up to 1.5.1 understands); plan: the whole list with the notes
    params.set("handoff", b64enc({ id: list.id, name: list.name, date: list.date, items: screenItems(list.items).map(toService), have: [...new Set(list.items.filter((it) => it.pic).map((it) => it.pic))].filter((id) => picSizes.get(id)),
                                   plan: list.items.map(toPlan) }));
  }
  if (restore) params.set("restore", deviceId());
  else if (hasLists()) {  // the automatic backup (a laptop up to 1.6 ignores it)
    try { params.set("backup", await pack({ device: deviceId(), saved: new Date().toISOString(), lists: state.lists })); } catch { }
  }
  const look = !restore && lkOpts().on && lkAny(lkOpts()) && await lkKept();  // slides.js
  if (look) {
    const packed = await pack(look).catch(() => ""), long = params.toString().length + packed.length;
    if (long < 1900000) params.set("look", packed);  // Chrome's addresses end at 2 MB
    blog(`look of the screen ${long < 1900000 ? "goes along" : "left out: too large"} (${Math.round(packed.length / 1024)} kB)`);
  }
  if (pics.length && !restore) {
    const packed = await picsPack(pics, 1880000 - params.toString().length).catch((e) => { blog(`pictures: ${(e && e.message) || e}`); return ""; });
    if (packed) params.set("pics", packed);
  }
  leaveTo(`http://${addr}/#${params}`, keptPlace() ? "Back to presenter mode…" : "Starting presenter mode…", () => {
    dropPlace();
    if (typeof failed === "function") failed(); else if (failed) toast(failed);
  });
}

/** Back from the laptop: the list comes back as it is on the laptop now (or the lists of a backup). Returns what to tell. */
async function handleReturn() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get("restore")) {
    history.replaceState(null, "", location.pathname);
    try { importLists((await unpack(h.get("restore"))).lists || []); } catch { return "That backup could not be read."; }
    return "";
  }
  if (!h.get("return")) return;
  history.replaceState(null, "", location.pathname);
  let data;
  try { data = b64dec(h.get("return")); } catch { return; }
  await picsArrive(h.get("pics"));
  if (data.backedUp) store.set("laptopBackup", data.backedUp);
  store.set("laptopVersions", { ...store.get("laptopVersions", {}), [store.get("laptop", "biblepresent.local:8080")]: data.laptop || "1.8.4 or older" });  // told from 1.8.5 on
  // it worked just now: the next time with one tap (an older laptop doesn't tell its address)
  store.set("reconnect", { host: data.host || store.get("laptop", "biblepresent.local:8080"), name: data.laptopName || "", at: Date.now() });
  const at = Date.now();
  store.set("place", data.place && data.host ? { key: String(data.place), host: data.host, name: data.laptopName || "", at, seen: at } : null);
  Object.assign(placing, { ok: false, fails: 0, no: 0, next: 0 });
  paintPlace();
  let list = state.lists.find((l) => l.id === data.id);
  if (!list) { list = newList(data.name || "From the laptop"); state.lists.push(list); }
  if (list.items.some((it) => isNote(it) || it.note)) trashPut({ type: "list", list, why: "the version before the laptop" });
  // a console of a laptop up to 1.5.1 sends the passages only: put this list's notes back in between
  const items = ownPictures(ownTitle(data.woven ? (data.items || []).map(fromPlan) : wovenItems(data.items || [], list.items), list), list);
  for (const it of items) if (it.pic) await picDress(it);
  // the first words and the language of a sermon paragraph don't travel along: not to be fetched again, one row after another
  const had = new Map(list.items.filter((it) => it.kind === "sermon" && it.snippet).map((it) => [refKey(it), it]));
  for (const it of items) {
    const old = it.kind === "sermon" && !it.snippet && had.get(refKey(it));
    if (old) { it.snippet = old.snippet; if (old.lang && !it.lang) it.lang = old.lang; }
  }
  list.items = data.studyKnown ? items : keepStudy(list.items, items);
  state.current = list.id;
  saveLists();
  renderList();
  return `“${list.name || "List"}” updated from the laptop (${countText(list.items)})`;
}
/** The title slide as it was: an older laptop's page knows it only as a note (and, without extra lines, makes two of it). */
function ownTitle(items, list) {
  const was = list.items.find((it) => it.title), mine = was ? items.filter((it) => isNote(it) && it.tid === was.tid) : [];
  const known = mine.find((it) => it.title);
  if (mine.length && !known) {
    const one = mine.find((it) => !it.screen) || mine[0];
    Object.assign(one, { title: true, text: mine.length > 1 || one.screen ? one.text : was.text });
    if (mine.some((it) => it.screen)) one.screen = true;
    items = items.filter((it) => it === one || !mine.includes(it));
  }
  for (const it of items) if (it.head && list.items.length) delete it.head;  // its list has them
  return items;
}
/** Back from the console of an older laptop, which does not know study-only passages: it left them out (or
    made a free note of one with a note). Put them back where they were: after the passage before them. */
function keepStudy(oldItems, newItems) {
  const study = oldItems.filter((it) => !isNote(it) && it.study);
  if (!study.length) return newItems;
  const heads = study.filter((s) => s.note).map((s) => `<h3>${esc(itemLabel(s))}</h3>`);
  const out = newItems.filter((it) => !(isNote(it) && heads.some((h) => (it.text || "").startsWith(h))));
  for (const s of study) {
    let at = 0;
    for (let k = oldItems.indexOf(s) - 1; k >= 0; k--) {
      const prev = oldItems[k];
      if (isNote(prev)) continue;
      const j = out.indexOf(prev) >= 0 ? out.indexOf(prev) : out.findIndex((x) => !isNote(x) && refKey(x) === refKey(prev));
      if (j >= 0) { at = j + 1; break; }
    }
    out.splice(at, 0, s);
  }
  return out;
}
function countText(items) {
  const p = passages(items).length, n = items.filter((it) => isNote(it) && !it.pic && !(it.title && !noteText(it.text))).length, k = items.filter((it) => it.pic).length;
  return `${p} passage${p === 1 ? "" : "s"}` + (n ? `, ${n} note${n === 1 ? "" : "s"}` : "") + (k ? `, ${k} picture${k === 1 ? "" : "s"}` : "");
}

// ---------------------------------------------------------------- tabs & modes
function setTab(tab) {
  state.tab = tab;
  for (const b of document.querySelectorAll(".tabs button")) b.classList.toggle("active", b.dataset.tab === tab);
  $("bible-pane").classList.toggle("hidden", tab !== "bible");
  $("sermons-pane").classList.toggle("hidden", tab !== "sermons");
  $("ask-pane").classList.toggle("hidden", tab !== "ask");
  document.body.classList.toggle("tab-ask", tab === "ask");  // the bar of a selected passage: not over Ask
  if (tab === "ask") {
    renderAskNet();
    askUsageRefresh();
    if (store.get("askCode", "") && navigator.onLine && "caches" in window) meaningLoad().catch(() => {});  // downloaded once, in the background
    meaningShow();
    askPreciseShow();
  }
  paintSelection();
}
function setMode(mode) {
  const ul = $("list-items"), top = listTop;
  $("layout").dataset.mode = mode;
  if (mode === "list" && !conn.info && Math.abs(ul.scrollTop - top) >= 1) ul.scrollTop = top;  // a phone: as you left it
  for (const b of document.querySelectorAll(".mode-switch button")) b.classList.toggle("active", b.dataset.mode === mode);
}

// ---------------------------------------------------------------- dividers
/* Dividers to drag: between the sermon list and the paragraphs, and between the left side and the list.
   Where they are is kept on this device; a double tap puts one back. */
function applySplits() {
  const s = store.get("splits", {});
  const sl = document.querySelector(".sermon-list-col"), cols = document.querySelector(".sermon-cols");
  const vertical = getComputedStyle(cols).flexDirection === "column";
  sl.style.width = !vertical && s.sermons ? `${s.sermons}%` : "";
  sl.style.flex = vertical && s.sermonsV ? `0 0 ${s.sermonsV}%` : "";
  document.querySelector(".pane.list").style.width = s.list && innerWidth > 760 ? `${s.list}px` : "";
}
function initSplitters() {
  for (const sp of document.querySelectorAll(".splitter")) {
    const which = sp.dataset.split;
    sp.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      sp.setPointerCapture(e.pointerId);
      sp.classList.add("dragging");
      document.body.classList.add("splitting");
      const s = store.get("splits", {});
      const move = (ev) => {
        if (which === "list") {
          const r = $("layout").getBoundingClientRect();
          s.list = Math.round(Math.max(240, Math.min(r.width * 0.65, r.right - 12 - ev.clientX)));
        } else {
          const cols = document.querySelector(".sermon-cols"), r = cols.getBoundingClientRect();
          const vertical = getComputedStyle(cols).flexDirection === "column";
          const pct = vertical ? ((ev.clientY - r.top) / r.height) * 100 : ((ev.clientX - r.left) / r.width) * 100;
          s[vertical ? "sermonsV" : "sermons"] = Math.round(Math.max(15, Math.min(80, pct)));
        }
        store.set("splits", s);
        applySplits();
      };
      const up = () => {
        sp.classList.remove("dragging");
        document.body.classList.remove("splitting");
        sp.removeEventListener("pointermove", move);
        sp.removeEventListener("pointerup", up);
        sp.removeEventListener("pointercancel", up);
      };
      sp.addEventListener("pointermove", move);
      sp.addEventListener("pointerup", up);
      sp.addEventListener("pointercancel", up);
    });
    sp.addEventListener("dblclick", () => {
      const s = store.get("splits", {});
      if (which === "list") delete s.list; else { delete s.sermons; delete s.sermonsV; }
      store.set("splits", s);
      applySplits();
    });
  }
  addEventListener("resize", applySplits);
  applySplits();
}

// ---------------------------------------------------------------- start
/* The iPad's on-screen keyboard does not make the page smaller: Safari moves the whole page up instead,
   and the header and the note toolbar go out of sight. Pulling the page back fights Safari (it moves it
   again), so instead the note being written follows what is visible: while the keyboard is open it is
   pinned over exactly the part above the keyboard (the visual viewport), in the same place left and right,
   the app's bar is hidden for room, and the cursor is kept in view inside the note. */
function fitToKeyboard() {
  const vv = window.visualViewport;
  if (!vv) return;
  const root = document.documentElement;
  let open = false, box = null, oddSize = false;
  const fit = () => {
    const ae = document.activeElement, typing = !!ae && (ae.isContentEditable || /^(INPUT|TEXTAREA)$/.test(ae.tagName));
    const less = Math.abs(vv.scale - 1) < 0.01 && window.innerHeight - vv.height > 120;  // not when zoomed in
    const now = less && typing;  // without a field to type in there is no keyboard: iPadOS can say so for minutes
    if (less && !typing && !oddSize && conn.info) blog(`the visible part is said to be ${Math.round(vv.height)} high, the page ${window.innerHeight}, but nobody is typing: ignored`);
    oddSize = less && !typing;
    const pane = [$("note-pane"), $("fmt-pane")].find((p) => p && !p.classList.contains("hidden"));
    const edit = now && pane && pane.contains(document.activeElement);
    if (edit && !box) {  // where the pane is now (left / width), before it is pinned
      const r = pane.getBoundingClientRect();
      box = { left: r.left, width: r.width };
      root.style.setProperty("--ed-left", `${Math.round(box.left)}px`);
      root.style.setProperty("--ed-width", `${Math.round(box.width)}px`);
    }
    if (!edit) box = null;
    if (edit) {
      root.style.setProperty("--vv-top", `${Math.round(vv.offsetTop)}px`);
      root.style.setProperty("--vv-h", `${Math.round(vv.height)}px`);
    }
    root.classList.toggle("kb", now);
    root.classList.toggle("kb-edit", !!edit);
    if (edit) document.addEventListener("touchmove", onlyBoxes, { passive: false });  // (the same one twice counts once)
    else document.removeEventListener("touchmove", onlyBoxes, { passive: false });
    open = now;
    if (edit) requestAnimationFrame(keepCaretVisible);
  };
  vv.addEventListener("resize", fit);
  vv.addEventListener("scroll", fit);
  document.addEventListener("focusin", () => setTimeout(fit, 50));
  document.addEventListener("focusout", () => setTimeout(fit, 50));
  document.addEventListener("selectionchange", () => { if (open) requestAnimationFrame(keepCaretVisible); });
  // While writing, dragging anywhere else (the list, the divider) would scroll the page itself: Safari moves it
  // first and the pinned note only follows afterwards, so it jumps. Then only boxes that can scroll do.
  // Only there while writing: a listener that may stop a swipe makes iPadOS wait for this page before every swipe.
  const onlyBoxes = (e) => {
    if (e.touches.length > 1) return;
    for (let n = e.target; n && n !== document.body && n !== root; n = n.parentElement) {
      if (n.isContentEditable) return;  // selecting text in the note
      const st = getComputedStyle(n);
      if ((/auto|scroll/.test(st.overflowY) && n.scrollHeight > n.clientHeight + 1) ||
          (/auto|scroll/.test(st.overflowX) && n.scrollWidth > n.clientWidth + 1)) return;
    }
    e.preventDefault();
  };
}
/** The cursor in a note (or the format pane) within sight: scrolls the box it is in. */
function keepCaretVisible() {
  const sel = getSelection();
  if (!sel.rangeCount) return;
  const node = sel.focusNode, elm = node && (node.nodeType === 1 ? node : node.parentElement);
  if (!elm || !elm.closest("[contenteditable='true']")) return;
  let box = elm;
  while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  if (!box) return;
  let r = sel.getRangeAt(0).getBoundingClientRect();
  if (!r.height) {  // an empty line has no size of its own: use its line (not the whole note)
    if (elm.getAttribute("contenteditable") === "true") return;
    r = elm.getBoundingClientRect();
  }
  const b = box.getBoundingClientRect();
  if (r.bottom > b.bottom - 16) box.scrollTop += r.bottom - b.bottom + 48;
  else if (r.top < b.top + 8) box.scrollTop -= b.top - r.top + 24;
}

async function init() {
  fitToKeyboard();
  const laptop = await detectLaptop();  // opened from a laptop running Bible Present?
  if (laptop && laptop.bibles && laptop.bibles.length) {
    BIBLES = laptop.bibles.map((b) => ({ id: b.id, name: b.name, lang: NAMES[b.lang] ? b.lang : "en" }));
  } else if (!laptop) BIBLES = [...BIBLES, ...ownBibles()];
  if (!BIBLES.find((b) => b.id === state.bibleId)) state.bibleId = BIBLES[0].id;
  const bs = $("bible-select");
  for (const b of BIBLES) { const o = el("option", "", b.id); o.value = b.id; o.title = b.name; bs.appendChild(o); }
  bs.value = state.bibleId;
  bs.onchange = async () => {
    const cols = document.querySelector(".bible-cols"), chapter = cols.classList.contains("picked");
    await switchBible(bs.value);
    if (bibleHits) { onBibleSearch(); cols.classList.toggle("picked", chapter); }
  };
  $("book-select").onchange = (e) => openChapter(+e.target.value, 1);
  $("chapter-select").onchange = (e) => openChapter(state.book, +e.target.value);
  $("ref-input").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); onRefInput(); } });
  for (const id of ["ref-input", "bible-search", "sermon-find", "sermon-search", "para-find", "note-find-text"]) addClearButton($(id));
  for (const b of document.querySelectorAll(".tabs button")) b.onclick = () => setTab(b.dataset.tab);
  for (const b of document.querySelectorAll(".mode-switch button")) b.onclick = () => setMode(b.dataset.mode);
  $("addbar-add").onclick = addSelection;
  $("addbar-clear").onclick = () => { state.sel = null; paintSelection(); };
  $("addbar-copy").onclick = copySelection;
  $("addbar-move").onclick = () => { store.set("addbarTop", !store.get("addbarTop", false)); placeAddbar(); };
  addEventListener("resize", () => { if (!$("addbar").classList.contains("hidden")) placeAddbar(); });
  $("sermon-find").addEventListener("input", () => renderSermonList());
  $("sermon-search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const t = $("sermon-search").value.trim();
    if (t) { $("sermon-search").blur(); searchSermons(t); } else renderSermonList();
  });
  $("sermon-search").addEventListener("search", () => { if (!$("sermon-search").value.trim()) renderSermonList(); });
  for (const ev of ["focus", "input"]) $("sermon-search").addEventListener(ev, showSuggest);
  $("sermon-search").addEventListener("blur", () => setTimeout(showSuggest, 150));
  $("search-hist-btn").onclick = showHistoryDialog;
  for (const ev of ["pointerdown", "mousedown"]) $("search-history").addEventListener(ev, (e) => e.preventDefault());  // the field keeps the focus
  paintSearchMode();
  $("sermon-exact").onclick = () => {
    store.set("searchMode", searchMode() === "exact" ? "all" : "exact");
    paintSearchMode();
    const t = $("sermon-search").value.trim();
    if (state.hits && t) searchSermons(t);
  };
  $("year-select").onchange = () => {
    const t = $("sermon-search").value.trim();
    if (state.hits && t) searchSermons(t); else renderSermonList();
  };
  $("para-find").addEventListener("input", applyParaFind);
  $("para-find").addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); $("para-find").blur(); firstParaMatch(); }
  });
  initBibleSearch();
  initNoteEditor();
  initNoteLinks();
  initNoteFind();
  initFormatPane();
  initSplitters();
  $("list-items").addEventListener("click", (e) => { if (e.target === $("list-items")) pick(null); });  // below the list: new ones at the end again
  $("list-items").addEventListener("scroll", (e) => { if (e.target.clientHeight) listTop = e.target.scrollTop; }, { passive: true });
  $("list-select").onchange = (e) => { closeNoteEditor(); closeFormat(); state.current = e.target.value; saveLists(); renderList(); };
  $("list-name").addEventListener("input", (e) => { currentList().name = e.target.value; saveLists(); renderLists(); clearTimeout(renderLists.timer); renderLists.timer = setTimeout(renderList, 250); });  // (the title slide shows it too)
  $("list-info").onclick = () => showListInfo();
  $("list-new").onclick = () => { closeNoteEditor(); const l = startList(); state.lists.push(l); state.current = l.id; saveLists(); renderList(); $("list-name").focus(); };
  $("list-delete").onclick = () => deleteList(currentList());
  $("list-browse").onclick = showMyLists;
  $("list-note").onclick = addFreeNote;
  $("list-pic").onclick = addPictures;
  $("remote-pic").onclick = addConsolePictures;
  $("list-all-notes").onclick = toggleAllNotes(openAllNotes);
  $("remote-notes").onclick = toggleAllNotes(openAllConsoleNotes);
  $("remote-note").onclick = addConsoleNote;
  $("remote-outline").onclick = () => conn.remote && showOutline({ name: listName(), day: listDay(),
    items: wovenItems(conn.remote.service, consolePlan()).map(fromPlan) });
  // text size of the notes (one note and All notes): this device
  const zoom = (z) => {
    z = Math.max(0.85, Math.min(1.6, Math.round(z * 100) / 100));
    store.set("noteZoom", z);
    $("note-pane").style.setProperty("--nz", z);
    $("note-smaller").disabled = z <= 0.85;
    $("note-bigger").disabled = z >= 1.6;
    $("note-zoom").textContent = `${Math.round(100 * z)}%`;
    return z;
  };
  zoom(store.get("noteZoom", 1));
  const zoomTo = (z) => {  // no room for the percentage between the buttons: it is said then
    z = zoom(z);
    if (!$("note-zoom").offsetWidth) toast(`Text size ${Math.round(100 * z)}%`);
  };
  $("note-smaller").onclick = () => zoomTo(store.get("noteZoom", 1) - 0.15);
  $("note-bigger").onclick = () => zoomTo(store.get("noteZoom", 1) + 0.15);
  $("note-zoom").onclick = () => zoomTo(1);
  $("list-menu").onclick = showMenu;
  $("help-btn").onclick = showHelp;
  $("list-outline").onclick = () => showOutline();
  $("note-word").onclick = () => exportAllNotes("word");
  $("note-pdf").onclick = () => exportAllNotes("pdf");
  $("note-lang").onchange = () => {  // All notes' passages in another language (or as added)
    store.set("notesLang", $("note-lang").value);
    reopenAllNotes();
  };
  initAsk();
  $("note-fold").onclick = () => {  // all passages' whole texts open, or all shut again
    const all = [...$("note-body").querySelectorAll("details.passage-full")];
    const open = !all.every((d) => d.open);
    foldState.clear();
    keepNotesPlace(() => {
      for (const d of all) { if (d._chapter) d._chapter(false); d.open = open; }
      if (open) fillOpenTexts();
    });
    store.set("notesUnfold", open);  // remembered: All notes opens like this next time
    $("note-fold").textContent = open ? "▴ Hide texts" : "▾ Show texts";
  };
  $("connect-btn").onclick = connectOrReconnect;
  paintConnect();
  document.addEventListener("visibilitychange", paintConnect);
  $("back-btn").onclick = askBackToLists;
  $("addbar-live").onclick = presentSelection;
  $("ctl-next").onclick = () => { if (!canControl()) return; followNext(); cmd("next").then(followAnswered); };
  $("ctl-prev").onclick = () => { if (!canControl()) return; followNext(); cmd("prev").then(followAnswered); };
  $("live-card").onclick = tapLiveBox;
  $("live-card").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapLiveBox(); } };
  initService();
  watchMark();
  for (const id of ["note-body", "list-items", "verse-list", "para-list", "bible-hits"]) watchStuckScroll($(id));
  paintConn();

  await loadBible(state.bibleId);
  openChapter(state.book, state.chapter);
  if (laptop) {
    await initConnected(laptop);  // becomes the presenting console of that laptop
    return;
  }
  renderList();
  let told = "";
  if (/[#&](return|restore)=/.test(location.hash)) told = await handleReturn(); else remindBackup();
  watchPlace();
  const titles = loadOnDevice().then(loadSermonIndex);  // (the list marks the sermons on this device)
  Promise.race([titles.catch(() => {}), new Promise((r) => setTimeout(r, 1500))]).then(() => settle()).then(() => { if (told) toast(told); });
  const joinCode = cleanSyncCode(new URLSearchParams(location.hash.slice(1)).get("sync") || "");
  if (joinCode) { history.replaceState(null, "", location.pathname); if (syncUrl()) syncDialog(joinCode); }
  // syncing: at the start, when coming back to the app, when the internet is back, and every 30 s while open
  runSync();
  document.addEventListener("visibilitychange", () => runSync());
  addEventListener("online", () => runSync());
  setInterval(() => { if (document.visibilityState === "visible") runSync(); }, 30000);
  titles.then(() => setTimeout(preloadIndexes, 1500)).catch(() => {});
  $("sermon-dl").onclick = downloadDialog;
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  setTimeout(keepManual, 15000);
  setTimeout(picsTidy, 20000);
  watchForUpdate();
}
/* An app on the Home Screen (or the Dock of a Mac) can stay open for days: it never reloads by itself, so it
   would keep running the old version. When it comes back to the front (and every hour), it checks whether a
   newer version is out, and then offers to reload (the lists and notes are saved anyway). */
function watchForUpdate() {
  const running = (document.querySelector('script[src*="app.js"]').getAttribute("src").match(/v=([\w.]+)/) || [])[1];
  if (!running) return;
  let last = Date.now(), offered = false;
  const check = async () => {
    if (offered || !navigator.onLine) return;
    last = Date.now();
    try {
      const html = await (await fetch("index.html", { cache: "no-store" })).text();
      const now = (html.match(/app\.js\?v=([\w.]+)/) || [])[1];
      if (!now || now === running) return;
      offered = true;
      const bar = el("div", "update-bar");
      bar.append(el("span", "", "A new version of Bible Present is ready."));
      const go = el("button", "primary small", "Reload");
      go.onclick = () => location.reload();
      const later = el("button", "ghost small", "Later");
      later.onclick = () => { bar.remove(); blog("update bar: Later"); };
      bar.append(go, later);
      document.body.append(bar);
      blog(`update bar shown: version ${now} is out (this page is ${running})`);
    } catch { /* offline: next time */ }
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Date.now() - last > 60 * 1000) check();
  });
  setInterval(() => { if (document.visibilityState === "visible" && Date.now() - last > 3600 * 1000) check(); }, 60 * 1000);
  setTimeout(check, 10 * 1000);
}
init();
