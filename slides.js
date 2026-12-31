/* The list as slides: a PowerPoint file (.pptx), which Keynote and Google Slides open too. Outline → Slides….
   Made here, without a library (like the Word document in app.js, whose helpers it uses): slidesOf() divides the list
   into slides, slidesPptx() writes them in one of the app's own looks (with a picture behind the text if wanted) and
   slidesInTemplate() in a PowerPoint file of the user. All sizes are in points; a slide is 540 high. */

const SL_H = 540, SL_EMU = 12700, SL_LEAST = 0.6;  // text gets at most this much smaller before it goes on on another slide
const SL_FONTS = ["Arial", "Georgia", "Times New Roman", "Trebuchet MS", "Verdana"];  // on the iPad and in PowerPoint
const SL_LOOKS = { dark: { name: "Dark", bg: "000000", fg: "FFFFFF" }, light: { name: "Light", bg: "FFFFFF", fg: "1F2733" },
                   blue: { name: "Blue", bg: "12304A", fg: "FFFFFF" }, warm: { name: "Warm", bg: "F6EFE0", fg: "3A2E22" },
                   picture: { name: "With a picture…", bg: "000000", fg: "FFFFFF" }, template: { name: "My own PowerPoint file…", bg: "FFFFFF", fg: "1F2733" } };
const SL_DEFAULTS = { per: "fit", words: 80, flow: "lines", ref: "top", size: 36, align: "center", look: "dark", font: "Arial",
                      ratio: "16:9", layout: "", nums: true, fmt: true, title: true, notes: false, place: "auto", shade: "auto" };
const SL_PLACES = { left: [0, 0, 0.5, 1], right: [0.5, 0, 0.5, 1], middle: [0.2, 0.1, 0.6, 0.8], top: [0, 0, 1, 0.5], bottom: [0, 0.5, 1, 0.5], whole: [0, 0, 1, 1] };
const slideOpts = () => ({ ...SL_DEFAULTS, ...store.get("slides", {}) });

// ---------------------------------------------------------------- the pictures and the template, kept on this device
/* In IndexedDB: that also works on the laptop's page (http), where the Cache Storage does not exist. */
const slFiles = {};  // "bible" | "sermon": {name, mime, bytes, w, h, canvas}, "template": {name, bytes, files}
function slDb(mode, job) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("bp-slides", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("files");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction("files", mode), req = job(tx.objectStore("files"));
      tx.oncomplete = () => { db.close(); resolve(req && req.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}
/** Kept for next time; without room for it, it is still there until the app closes. */
const slKeep = (key, value) => slDb("readwrite", (s) => (value ? s.put(value, key) : s.delete(key))).catch((e) => blog(`slides: ${key} not kept (${e && e.message})`));
let slLoaded = null;
const slLoad = () => slLoaded || (slLoaded = (async () => {
  for (const key of ["bible", "sermon", "template"]) {
    try {
      const kept = await slDb("readonly", (s) => s.get(key));
      if (!kept || slFiles[key]) continue;
      if (key === "template") slFiles[key] = await readTemplate(kept.name, new Uint8Array(kept.bytes));
      else slFiles[key] = await readPicture(kept.name, new Blob([kept.bytes], { type: kept.mime }));
    } catch (e) { blog(`slides: ${key} not read (${(e && e.message) || e})`); }
  }
})());

/** A picture, at most 1920 wide, as PNG (partly transparent) or JPEG. */
async function readPicture(name, blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const f = Math.min(1, 1920 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = el("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * f)); canvas.height = Math.max(1, Math.round(img.naturalHeight * f));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let clear = false;
    for (let i = 3; i < data.length && !clear; i += 28) clear = data[i] < 250;
    const mime = clear ? "image/png" : "image/jpeg";
    const out = await new Promise((r) => canvas.toBlob(r, mime, 0.9));
    return { name, mime, bytes: new Uint8Array(await out.arrayBuffer()), w: canvas.width, h: canvas.height, canvas, url: canvas.toDataURL("image/jpeg", 0.7), clear };
  } finally { URL.revokeObjectURL(url); }
}
/** The part of a picture that shows on a slide of this shape: [left, top, width, height] in its pixels. */
function slVisible(pic, aspect) {
  if (pic.w / pic.h > aspect) { const w = Math.max(1, Math.round(pic.h * aspect)); return [(pic.w - w) >> 1, 0, w, pic.h]; }
  const h = Math.max(1, Math.round(pic.w / aspect));
  return [0, (pic.h - h) >> 1, pic.w, h];
}

/* Where the text can go on a picture: the largest calm part. The same rule as backdrop.py on the laptop: change both. */
const SL_ROWS = 18, SL_CELL = 4;
function slCells(pic, aspect) {
  const cols = Math.max(8, Math.round(SL_ROWS * aspect)), key = `cells${cols}`;
  if (pic[key]) return pic[key];
  // halved a few times first: made small in one go, a canvas skips pixels and everything looks restless
  let [x, y, w, h] = slVisible(pic, aspect), from = pic.canvas;
  const W = cols * SL_CELL, H = SL_ROWS * SL_CELL;
  for (;;) {
    const c = el("canvas"), last = w <= 2 * W || h <= 2 * H;
    c.width = last ? W : Math.ceil(w / 2); c.height = last ? H : Math.ceil(h / 2);
    c.getContext("2d", { willReadFrequently: true }).drawImage(from, x, y, w, h, 0, 0, c.width, c.height);
    from = c; x = 0; y = 0; w = c.width; h = c.height;
    if (last) break;
  }
  const px = from.getContext("2d").getImageData(0, 0, W, H).data, n = SL_CELL * SL_CELL, raw = [];
  for (let row = 0; row < SL_ROWS; row++) for (let col = 0; col < cols; col++) {
    const sum = [0, 0, 0, 0], sq = [0, 0, 0, 0];
    for (let j = 0; j < n; j++) {
      const i = ((row * SL_CELL + ((j / SL_CELL) | 0)) * W + col * SL_CELL + (j % SL_CELL)) * 4, a = px[i + 3];
      for (let k = 0; k < 4; k++) { const v = k < 3 ? (px[i + k] * a) / 255 : a; sum[k] += v; sq[k] += v * v; }
    }
    const mean = sum.map((s) => s / n);
    raw.push([Math.sqrt(Math.max(0, ...sq.map((q, k) => q / n - mean[k] * mean[k]))), ...mean]);
  }
  const cells = raw.map((o, i) => {
    let step = 0;
    for (const j of [(i + 1) % cols ? i + 1 : -1, i + cols < raw.length ? i + cols : -1]) {
      if (j >= 0) for (let k = 1; k < 5; k++) step = Math.max(step, Math.abs(o[k] - raw[j][k]));
    }
    const [spread, r, g, b, a] = o;
    return { busy: Math.min(1, Math.max(0, Math.max(spread / 45, step / 90) - 0.08)), light: (0.299 * r + 0.587 * g + 0.114 * b) / 255, solid: a / 255, rgb: [r, g, b] };
  });
  return (pic[key] = { cols, cells });
}
/** {at: [x, y, w, h] in parts of the slide, busy: how restless it is there} */
function slFindArea(pic, aspect) {
  const { cols, cells } = slCells(pic, aspect), key = `area${cols}`, R = cols + 1;
  if (pic[key]) return pic[key];
  const T = [0, 1, 2].map(() => new Float64Array(R * (SL_ROWS + 1)));
  cells.forEach((c, k) => {
    const i = (((k / cols) | 0) + 1) * R + (k % cols) + 1, light = c.light + 0.5 * (1 - c.solid);
    [c.busy, light, light * light].forEach((v, t) => { T[t][i] = v + T[t][i - 1] + T[t][i - R] - T[t][i - R - 1]; });
  });
  let best = -1, found = null;
  for (let w = Math.max(1, Math.round(0.4 * cols)); w <= cols; w++) for (let h = Math.round(0.45 * SL_ROWS); h <= SL_ROWS; h++) {
    const n = w * h, size = ((w / cols) * h / SL_ROWS) ** 0.6;
    for (let y = 0; y + h <= SL_ROWS; y++) for (let x = 0; x + w <= cols; x++) {
      const a = y * R + x, c = (y + h) * R + x, sum = (t) => (T[t][c + w] - T[t][a + w] - T[t][c] + T[t][a]) / n;
      const busy = sum(0);
      if (size * (1 - busy) <= best) continue;
      const light = sum(1), uneven = Math.sqrt(Math.max(0, sum(2) - light * light));
      const score = size / (1 + 14 * busy + 5 * Math.max(0, uneven - 0.04));
      if (score > best) { best = score; found = { at: [x / cols, y / SL_ROWS, w / cols, h / SL_ROWS], busy }; }
    }
  }
  return (pic[key] = found);
}
const slLum = (hex) => [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, k) => s + v * [0.2126, 0.7152, 0.0722][k], 0);
const slContrast = (a, b) => { const [x, y] = [slLum(a), slLum(b)].sort((p, q) => p - q); return (y + 0.05) / (x + 0.05); };

/** How a kind of slide looks: {W, H, box: [x, y, w, h], bg, fg, dark, pic, shade}. */
function slideLook(o, kind) {
  const L = SL_LOOKS[o.look] || SL_LOOKS.dark, W = o.ratio === "4:3" ? 720 : 960, H = SL_H;
  const look = { W, H, box: [0.05 * W, 0.055 * H, 0.9 * W, 0.89 * H], bg: L.bg, fg: L.fg, pic: null, shade: 0 };
  const pic = o.look === "picture" ? slFiles[kind === "sermon" ? "sermon" : "bible"] || slFiles.bible || slFiles.sermon : null;
  if (pic) {
    const aspect = W / H, auto = slFindArea(pic, aspect), [x, y, w, h] = SL_PLACES[o.place] || auto.at, m = 0.05 * H;
    look.pic = pic;
    look.box = [x * W + m, y * H + m, w * W - 2 * m, h * H - 2 * m];
    const { cols, cells } = slCells(pic, aspect);
    const inside = cells.filter((_, i) => { const cx = ((i % cols) + 0.5) / cols, cy = (((i / cols) | 0) + 0.5) / SL_ROWS; return cx >= x && cx <= x + w && cy >= y && cy <= y + h; });
    const mean = (f) => inside.reduce((s, c) => s + f(c), 0) / inside.length, base = [0, 2, 4].map((k) => parseInt(L.bg.slice(k, k + 2), 16));
    const under = [0, 1, 2].map((k) => hex2(Math.min(255, mean((c) => c.rgb[k] + base[k] * (1 - c.solid))))).join("");
    look.fg = slContrast("141A22", under) > slContrast("FFFFFF", under) ? "141A22" : "FFFFFF";
    const busy = mean((c) => c.busy);
    look.shade = { none: 0, light: 0.35, strong: 0.6 }[o.shade] ?? (busy < 0.06 ? 0 : busy < 0.2 ? 0.35 : 0.55);
  }
  const t = o.look === "template" && slTemplate(o);
  if (t) Object.assign(look, { W: t.W, H: t.H, bg: t.bg, fg: t.fg, box: t.body, title: t.title });
  look.dark = slLum(look.fg) > 0.4;  // light letters: the bright colours
  // the reference: a line above or under the text (in a template: where that has its title)
  const refSize = Math.max(14, Math.round(o.size * 0.55)), [x, y, w, h] = look.box, rh = Math.round(refSize * 1.7);
  look.refSize = refSize;
  if (!t && o.ref !== "none") {
    look.ref = [x, o.ref === "top" ? y : y + h - rh, w, rh];
    look.body = [x, o.ref === "top" ? y + rh : y, w, h - rh];
  } else { look.body = look.box; look.ref = t && o.ref !== "none" ? t.title : null; }
  return look;
}

/** The user's PowerPoint file with the layout chosen in it (else the one that suits a text best). */
const slTemplate = (o) => slFiles.template && { ...slFiles.template, ...(slFiles.template.layouts.find((l) => l.name === o.layout) || slFiles.template.layouts[0]) };

// ---------------------------------------------------------------- dividing the list into slides
let slCtx = null;
const slWidths = new Map();
/** The width of a word in points, for letters of 1 point. */
function slWidth(text, b, i, font) {
  const key = `${font}|${b ? 1 : 0}${i ? 1 : 0}|${text}`;
  let w = slWidths.get(key);
  if (w === undefined) {
    slCtx = slCtx || el("canvas").getContext("2d");
    slCtx.font = `${i ? "italic " : ""}${b ? "bold " : ""}100px "${font}", Arial, sans-serif`;
    w = slCtx.measureText(text).width / 100;
    if (slWidths.size > 20000) slWidths.clear();
    slWidths.set(key, w);
  }
  return w;
}
/** How many lines a paragraph (its runs) takes in `width`, in letters of `size`. */
function slLines(runs, size, width, font) {
  const space = slWidth(" ", false, false, font) * size;
  let lines = 1, x = 0, word = 0, gap = 0;
  const end = () => { if (!word) return; if (x && x + gap + word > width) { lines++; x = word; } else x += gap + word; word = 0; gap = 0; };
  for (const r of runs) {
    const f = r.num ? 0.6 : 1;
    for (const t of String(r.t).split(/(\s)/)) {
      if (!t) continue;
      if (t === "\n") { end(); lines++; x = 0; gap = 0; }
      else if (/\s/.test(t)) { end(); if (x) gap += space; }
      else word += slWidth(t, r.b, r.i, font) * size * f;
    }
  }
  end();
  return lines;
}
const SL_LEAD = 1.2, SL_LEAD_OWN = 1.4, SL_GAP = 0.35;  // a line, and the room between two verses, in letter sizes
const slIndent = (size) => size * 0.9;
/** The height of these paragraphs in letters of `size`. */
function slHeight(paras, size, width, font) {
  const lead = SL_FONTS.includes(font) ? SL_LEAD : SL_LEAD_OWN;  // a template's own font may be unknown here
  return paras.reduce((h, p, k) => h + slLines(p.runs, size, (width - (p.bullet ? slIndent(size) : 0)) * 0.97, font) * size * lead + (k ? size * SL_GAP : 0), 0);
}
/** The largest size (up to `most`) in which they fit. */
function slFit(paras, box, most, font) {
  let lo = 8, hi = most;
  if (slHeight(paras, hi, box[2], font) <= box[3]) return hi;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (slHeight(paras, m, box[2], font) <= box[3]) lo = m; else hi = m - 1; }
  return lo;
}
/** Runs cut before the given letters (counted without spaces: partCuts). */
function slCut(runs, cuts) {
  const out = [[]];
  let seen = 0, k = 0;
  for (const r of runs) {
    let from = 0;
    for (let i = 0; i < r.t.length; i++) {
      if (/\s/.test(r.t[i])) continue;
      if (k < cuts.length && seen === cuts[k]) {
        if (i > from) out[out.length - 1].push({ ...r, t: r.t.slice(from, i) });
        out.push([]); from = i; k++;
      }
      seen++;
    }
    if (from < r.t.length) out[out.length - 1].push({ ...r, t: r.t.slice(from) });
  }
  for (const part of out) if (part.length) { part[0].t = part[0].t.trimStart(); part[part.length - 1].t = part[part.length - 1].t.trimEnd(); }
  return out.filter((p) => p.length);
}
const slRuns = (segs, o) => segs.map(([t, b, i, u, c, m]) => (o.fmt ? { t, b, i, u, c, m } : { t }));

/** The slides of a list: {slides: [{kind, ref, paras: [{runs, bullet}], size, notes}], missing: [codes without text]}. */
function slidesOf(list, o) {
  const slides = [], missing = new Set(), font = o.look === "template" && slFiles.template ? slFiles.template.font : o.font;
  let before = "";  // notes above the first slide
  const say = (text) => {
    if (!o.notes || !text) return;
    const last = slides[slides.length - 1];
    if (!last) before += (before ? "\n\n" : "") + text;
    else last.notes = (last.notes ? `${last.notes}\n\n` : "") + text;
  };
  const push = (s) => { slides.push({ notes: "", ...s }); if (before) { slides[slides.length - 1].notes = before; before = ""; } };
  if (o.title) push({ kind: "title", ref: list.name || "Outline", paras: [] });
  const looks = {}, lookOf = (kind) => looks[kind] || (looks[kind] = slideLook(o, kind));
  // units: verses, paragraphs, or parts of them (with a letter: always on a slide of their own); most: at most so many on a slide
  const fill = (kind, units, most, refOf, flow) => {
    const L = lookOf(kind), box = L.body, least = Math.round(o.size * SL_LEAST);
    const paras = (some) => {
      const all = some.map((u) => ({ bullet: flow === "bullets", runs: o.nums && some.length > 1 && u.n !== undefined ? [{ t: `${u.n}${u.letter || ""}`, num: true, b: true }, { t: " " }, ...u.runs] : u.runs }));
      return flow === "on" ? [{ runs: all.flatMap((p, k) => (k ? [{ t: " " }, ...p.runs] : p.runs)) }] : all;
    };
    // a verse that is too long even in small letters goes on on the next slide
    units = units.flatMap((u) => {
      const text = u.runs.map((r) => r.t).join("");
      for (let parts = 1; parts <= 26; parts++) {
        const cut = parts > 1 ? slCut(u.runs, partCuts(text, parts)) : [u.runs];
        if (parts === 26 || cut.every((runs) => slFit(paras([{ ...u, runs }]), box, o.size, font) >= least)) {
          return cut.length < 2 ? [u] : cut.map((runs, k) => ({ ...u, runs, letter: (u.letter || "") + (u.letter ? k + 1 : "abcdefghijklmnopqrstuvwxyz"[k]) }));
        }
      }
      return [u];
    });
    for (let i = 0; i < units.length;) {
      let k = 1;
      const room = Math.min(most, units.length - i), goal = most === Infinity ? o.size : least;
      while (k < room && !units[i].letter && !units[i + k].letter && slFit(paras(units.slice(i, i + k + 1)), box, o.size, font) >= goal) k++;
      const some = units.slice(i, i + k), p = paras(some);
      push({ kind, ref: refOf ? refOf(some) : "", paras: p, size: slFit(p, box, o.size, font) });
      i += k;
    }
  };
  for (const it of list.items) {
    if (isNote(it)) {
      if (!onScreen(it)) { say(noteText(it.text)); continue; }
      const { text, fmt } = noteScreen(it.text);  // a note that is shown on the screen: a slide of its own
      const segs = fmt ? fmtSegments(fmt.units[1]) : [[text, false, false, false, null, null]], lines = [[]];
      for (const r of slRuns(segs, o)) r.t.split("\n").forEach((t, k) => { if (k) lines.push([]); if (t) lines[lines.length - 1].push({ ...r, t }); });
      fill("bible", lines.filter((l) => l.length).map((runs) => ({ runs })), Infinity, null, "lines");
      continue;
    }
    if (it.study) { say(it.note ? `${itemLabel(it)}\n${noteText(it.note)}` : ""); continue; }
    const { src, paras } = exportItem(it), sermon = it.kind === "sermon", first = slides.length;
    if (!paras || !paras.length) { missing.add(sermon ? it.code : itemLabel(it)); say(it.note ? noteText(it.note) : ""); continue; }
    const units = paras.flatMap(([n, t, key]) => {
      const runs = slRuns(fmtFor(it, src, key, t, true) || [[t]], o), count = t.split(/\s+/).filter(Boolean).length;
      const parts = sermon && o.words && count > o.words * 1.25 ? Math.max(2, Math.ceil(count / o.words)) : 1;  // as the laptop does
      if (parts < 2) return [{ runs, n, key }];
      return slCut(runs, partCuts(t, parts)).map((r, k) => ({ runs: r, n, key, letter: "abcdefghijklmnopqrstuvwxyz"[k] || "·" }));
    });
    const refOf = (some) => {
      const a = some[0], b = some[some.length - 1], end = (u) => `${u.key.split(":").pop()}${u.letter || ""}`;
      if (sermon) return `${it.code} ¶${end(a) === end(b) ? end(a) : `${end(a)}-${end(b)}`}  ${sermonTitle(it.code, src)}`.trim();
      const c1 = a.key.split(":")[0], c2 = b.key.split(":")[0], lang = (BIBLES.find((x) => x.id === src) || {}).lang;
      return `${bookName(it.b, lang)} ${c1}:${end(a)}${end(a) === end(b) && c1 === c2 ? "" : `-${c1 === c2 ? "" : `${c2}:`}${end(b)}`}  ·  ${src}`;
    };
    fill(sermon ? "sermon" : "bible", units, o.per === "fit" ? Infinity : +o.per, refOf, o.flow);
    if (o.notes && it.note && slides[first]) slides[first].notes += (slides[first].notes ? "\n\n" : "") + noteText(it.note);
  }
  return { slides, missing: [...missing], lookOf, font };
}

// ---------------------------------------------------------------- the PowerPoint file
const SL_NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const SL_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const SL_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", SL_CT = "application/vnd.openxmlformats-officedocument";
const emu = (pt) => Math.round(pt * SL_EMU);
const solid = (hex, alpha) => `<a:solidFill><a:srgbClr val="${hex}">${alpha === undefined ? "" : `<a:alpha val="${Math.round(alpha * 100000)}"/>`}</a:srgbClr></a:solidFill>`;
const xfrm = ([x, y, w, h]) => `<a:xfrm><a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm>`;
const relsXml = (list) => `${SL_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([id, type, target]) =>
  `<Relationship Id="${id}" Type="${SL_REL}/${type}" Target="${target}"/>`).join("")}</Relationships>`;
/** Text without the few characters XML can't have. */
const slText = (t) => xml(String(t).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, ""));
const SL_LANGS = { nl: "nl-NL", en: "en-GB", fr: "fr-FR" };

function slRunXml(r, size, look, lang) {
  const color = r.num ? (look.dark ? "F0A27F" : "C25E00") : r.c ? (look.dark ? SCREEN_COLORS : SCREEN_COLORS_LIGHT)[r.c].slice(1) : "";
  let mark = "";
  if (r.m && MARKERS[r.m]) {
    const [cr, cg, cb, a] = MARKERS[r.m];
    mark = `<a:highlight><a:srgbClr val="${[cr, cg, cb].map((c, k) => hex2(c * a + parseInt(look.bg.slice(2 * k, 2 * k + 2), 16) * (1 - a))).join("")}"/></a:highlight>`;
  }
  const pr = `<a:rPr lang="${lang}" sz="${Math.round((r.num ? 0.6 : 1) * size * 100)}"${r.b ? ' b="1"' : ""}${r.i ? ' i="1"' : ""}${r.u ? ' u="sng"' : ""} dirty="0">` +
    `${color ? solid(color) : ""}${mark}</a:rPr>`;
  return String(r.t).split("\n").map((t) => (t ? `<a:r>${pr}<a:t>${slText(t)}</a:t></a:r>` : "")).join(`<a:br>${pr}</a:br>`);
}
/** The paragraphs of a slide. plain: in a template, whose own list style has bullets. */
function slParas(s, look, lang, plain) {
  return s.paras.map((p, k) => {
    const gap = k ? `<a:spcBef><a:spcPts val="${Math.round(s.size * SL_GAP * 100)}"/></a:spcBef>` : '<a:spcBef><a:spcPts val="0"/></a:spcBef>';
    const pr = p.bullet ? `<a:pPr marL="${emu(slIndent(s.size))}" indent="-${emu(slIndent(s.size))}" algn="l">${gap}<a:buClr>${plain ? '<a:schemeClr val="tx1"/>' : `<a:srgbClr val="${look.fg}"/>`}</a:buClr><a:buSzPts val="${Math.round(s.size * 100)}"/><a:buFont typeface="Arial"/><a:buChar char="•"/></a:pPr>`
      : `<a:pPr${plain ? ' marL="0" indent="0"' : ""}>${gap}${plain ? "<a:buNone/>" : ""}</a:pPr>`;
    return `<a:p>${pr}${p.runs.map((r) => slRunXml(r, s.size, look, lang)).join("")}</a:p>`;
  }).join("");
}
const slShape = (id, name, ph, text, spPr = "", bodyPr = "<a:bodyPr/>", list = "<a:lstStyle/>") =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph ${ph}/></p:nvPr></p:nvSpPr>` +
  `<p:spPr>${spPr}</p:spPr><p:txBody>${bodyPr}${list}${text}</p:txBody></p:sp>`;
const slTree = (shapes) => `<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes}</p:spTree>`;
const slSlideXml = (shapes) => `${SL_HEAD}<p:sld ${SL_NS}><p:cSld>${slTree(shapes)}</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
const slPlain = (text, lang) => String(text).split("\n").map((l) => `<a:p>${l ? `<a:r><a:rPr lang="${lang}" dirty="0"/><a:t>${slText(l)}</a:t></a:r>` : `<a:endParaRPr lang="${lang}" dirty="0"/>`}</a:p>`).join("");
const slNotesXml = (text, lang) => `${SL_HEAD}<p:notes ${SL_NS}><p:cSld>${slTree(
  '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg"/></p:nvPr></p:nvSpPr><p:spPr/></p:sp>' +
  slShape(3, "Notes", 'type="body" idx="1"', slPlain(text, lang)))}</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>`;
const slNotesMaster = () => `${SL_HEAD}<p:notesMaster ${SL_NS}><p:cSld><p:bg><p:bgPr>${solid("FFFFFF")}<a:effectLst/></p:bgPr></p:bg>${slTree(
  `<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg" idx="2"/></p:nvPr></p:nvSpPr><p:spPr>${xfrm([54, 90, 432, 243])}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:sp>` +
  slShape(3, "Notes", 'type="body" sz="quarter" idx="3"', "<a:p><a:endParaRPr lang=\"en-GB\"/></a:p>", `${xfrm([54, 360, 432, 324])}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>`))}</p:cSld>` +
  '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>' +
  `<p:notesStyle><a:lvl1pPr marL="0" algn="l"><a:defRPr sz="1200">${solid("1F2733")}<a:latin typeface="+mn-lt"/></a:defRPr></a:lvl1pPr></p:notesStyle></p:notesMaster>`;
function slTheme(name, dk, lt, font) {
  const c = (tag, hex) => `<a:${tag}><a:srgbClr val="${hex}"/></a:${tag}>`, f = `<a:latin typeface="${font}"/><a:ea typeface=""/><a:cs typeface=""/>`;
  const ph = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>', ln = `<a:ln w="9525">${ph}<a:prstDash val="solid"/></a:ln>`, ef = "<a:effectStyle><a:effectLst/></a:effectStyle>";
  return `${SL_HEAD}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="${name}"><a:themeElements><a:clrScheme name="${name}">` +
    c("dk1", dk) + c("lt1", lt) + c("dk2", "324158") + c("lt2", "EEF2F6") + c("accent1", "E3815F") + c("accent2", "0A84FF") + c("accent3", "30A46C") + c("accent4", "D9A400") + c("accent5", "8944AB") + c("accent6", "8792A2") + c("hlink", "0A84FF") + c("folHlink", "8944AB") +
    `</a:clrScheme><a:fontScheme name="${name}"><a:majorFont>${f}</a:majorFont><a:minorFont>${f}</a:minorFont></a:fontScheme><a:fmtScheme name="${name}"><a:fillStyleLst>${ph.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${ln.repeat(3)}</a:lnStyleLst>` +
    `<a:effectStyleLst>${ef.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${ph.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
}
const slidesName = (list) => `${(list.name || "Slides").replace(/[\\/:*?"<>|]+/g, "-").trim()}.pptx`;
const slidesFile = (files, list) => new File([zipFiles(files)], slidesName(list), { type: `${SL_CT}.presentationml.presentation` });

/** The slides in one of the app's own looks. The places of the text are in the slide master: change them there once, for all slides. */
function slidesPptx(list, o, made = slidesOf(list, o)) {
  if (o.look === "template" && slFiles.template) return slidesInTemplate(list, o, made);
  const { slides, lookOf } = made, L = lookOf("bible"), lang = SL_LANGS[exportLang() || bibleLang()] || "en-GB", files = {};
  const darkBg = slLum(SL_LOOKS[o.look].bg) < 0.4, map = darkBg ? 'bg1="dk1" tx1="lt1" bg2="dk2" tx2="lt2"' : 'bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2"';
  const { bg, fg } = SL_LOOKS[o.look], theme = darkBg ? [bg, fg] : [fg, bg], algn = o.align === "left" ? "l" : "ctr";
  const bodyPr = (anchor) => `<a:bodyPr vert="horz" wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="${anchor}"><a:normAutofit/></a:bodyPr>`;
  const geom = (box) => `${xfrm(box)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>`;
  const lvl = (size, look, bold) => `<a:lstStyle><a:lvl1pPr marL="0" indent="0" algn="${algn}"><a:buNone/><a:defRPr sz="${Math.round(size * 100)}" b="${bold ? 1 : 0}">${solid(look.fg)}</a:defRPr></a:lvl1pPr></a:lstStyle>`;
  const empty = (t) => `<a:p><a:r><a:rPr lang="en-GB"/><a:t>${t}</a:t></a:r></a:p>`;
  // the pictures
  const media = new Map();
  for (const kind of ["bible", "sermon"]) {
    const pic = lookOf(kind).pic;
    if (pic && !media.has(pic)) { const name = `picture${media.size + 1}.${pic.mime === "image/png" ? "png" : "jpeg"}`; media.set(pic, name); files[`ppt/media/${name}`] = pic.bytes; }
  }
  const layout = (n, name, type, kind, shapes) => {
    const look = lookOf(kind), pic = look.pic;
    let bg = "";
    if (pic) {
      const [x, y, w, h] = slVisible(pic, look.W / look.H), part = (v, all) => Math.round((v / all) * 100000);
      bg = `<p:bg><p:bgPr><a:blipFill dpi="0" rotWithShape="1"><a:blip r:embed="rId2"/><a:srcRect l="${part(x, pic.w)}" t="${part(y, pic.h)}" r="${part(pic.w - x - w, pic.w)}" b="${part(pic.h - y - h, pic.h)}"/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg>`;
    }
    const [x, y, w, h] = look.box, around = w > 0.85 * look.W && h > 0.8 * look.H ? [0, 0, look.W, look.H] : [x - 14, y - 12, w + 28, h + 24];
    const shade = look.shade ? `<p:sp><p:nvSpPr><p:cNvPr id="9" name="Shade"/><p:cNvSpPr/><p:nvPr userDrawn="1"/></p:nvSpPr><p:spPr>${xfrm(around)}<a:prstGeom prst="${around[0] ? "roundRect" : "rect"}"><a:avLst>${around[0] ? '<a:gd name="adj" fmla="val 4000"/>' : ""}</a:avLst></a:prstGeom>${solid(look.dark ? "000000" : "FFFFFF", look.shade)}<a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-GB"/></a:p></p:txBody></p:sp>` : "";
    files[`ppt/slideLayouts/slideLayout${n}.xml`] = `${SL_HEAD}<p:sldLayout ${SL_NS} type="${type}" preserve="1"><p:cSld name="${name}">${bg}${slTree(shade + shapes(look))}</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
    files[`ppt/slideLayouts/_rels/slideLayout${n}.xml.rels`] = relsXml([["rId1", "slideMaster", "../slideMasters/slideMaster1.xml"], ...(pic ? [["rId2", "image", `../media/${media.get(pic)}`]] : [])]);
  };
  const text = (look) => {
    const [x, y, w] = look.box, ref = look.ref || [x, y, w, Math.round(look.refSize * 1.5)];
    return slShape(2, "Reference", 'type="title"', empty("Reference"), geom(ref), bodyPr(o.ref === "bottom" ? "b" : "t"), lvl(look.refSize, look, true)) +
      slShape(3, "Text", 'idx="1"', empty("Text"), geom(look.body), bodyPr("ctr"), lvl(o.size, look, false));
  };
  layout(1, "Title", "title", "bible", (look) => slShape(2, "Title", 'type="ctrTitle"', empty("Title"), geom(look.box), bodyPr("ctr"), lvl(Math.round(o.size * 1.3), look, true)));
  layout(2, "Bible", "obj", "bible", text);
  layout(3, "Sermon", "obj", "sermon", text);
  const style = (size, b) => `<a:lvl1pPr marL="0" indent="0" algn="${algn}" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:buNone/><a:defRPr sz="${size * 100}" b="${b}" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl1pPr>`;
  files["ppt/slideMasters/slideMaster1.xml"] = `${SL_HEAD}<p:sldMaster ${SL_NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>${slTree(
    slShape(2, "Reference", 'type="title"', empty("Reference"), geom(L.ref || [L.box[0], L.box[1], L.box[2], 30]), bodyPr("t")) + slShape(3, "Text", 'type="body" idx="1"', empty("Text"), geom(L.body), bodyPr("ctr")))}</p:cSld>` +
    `<p:clrMap ${map} accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>` +
    `<p:sldLayoutIdLst>${[1, 2, 3].map((n) => `<p:sldLayoutId id="${2147483648 + n}" r:id="rId${n}"/>`).join("")}</p:sldLayoutIdLst>` +
    `<p:txStyles><p:titleStyle>${style(L.refSize, 1)}</p:titleStyle><p:bodyStyle>${style(o.size, 0)}</p:bodyStyle><p:otherStyle>${style(18, 0)}</p:otherStyle></p:txStyles></p:sldMaster>`;
  files["ppt/slideMasters/_rels/slideMaster1.xml.rels"] = relsXml([...[1, 2, 3].map((n) => [`rId${n}`, "slideLayout", `../slideLayouts/slideLayout${n}.xml`]), ["rId4", "theme", "../theme/theme1.xml"]]);
  files["ppt/theme/theme1.xml"] = slTheme("Bible Present", ...theme, o.font);

  const over = [["ppt/presentation.xml", "presentation.main"], ["ppt/slideMasters/slideMaster1.xml", "slideMaster"], ...[1, 2, 3].map((n) => [`ppt/slideLayouts/slideLayout${n}.xml`, "slideLayout"])];
  const withNotes = slides.some((s) => s.notes), rels = [["rId1", "slideMaster", "slideMasters/slideMaster1.xml"]];
  slides.forEach((s, i) => {
    const look = lookOf(s.kind), n = i + 1, title = s.kind === "title";
    files[`ppt/slides/slide${n}.xml`] = slSlideXml(title ? slShape(2, "Title", 'type="ctrTitle"', slPlain(s.ref, lang))
      : (o.ref !== "none" && s.ref ? slShape(2, "Reference", 'type="title"', slPlain(s.ref, lang)) : "") + slShape(3, "Text", 'idx="1"', slParas(s, look, lang)));
    files[`ppt/slides/_rels/slide${n}.xml.rels`] = relsXml([["rId1", "slideLayout", `../slideLayouts/slideLayout${title ? 1 : s.kind === "sermon" ? 3 : 2}.xml`], ...(s.notes ? [["rId2", "notesSlide", `../notesSlides/notesSlide${n}.xml`]] : [])]);
    over.push([`ppt/slides/slide${n}.xml`, "slide"]);
    rels.push([`rId${n + 1}`, "slide", `slides/slide${n}.xml`]);
    if (s.notes) slAddNotes(files, over, n, s.notes, lang);
  });
  const nm = `rId${slides.length + 2}`;
  if (withNotes) {
    files["ppt/notesMasters/notesMaster1.xml"] = slNotesMaster();
    files["ppt/notesMasters/_rels/notesMaster1.xml.rels"] = relsXml([["rId1", "theme", "../theme/theme2.xml"]]);
    files["ppt/theme/theme2.xml"] = slTheme("Notes", "1F2733", "FFFFFF", o.font);
    over.push(["ppt/notesMasters/notesMaster1.xml", "notesMaster"]);
    rels.push([nm, "notesMaster", "notesMasters/notesMaster1.xml"]);
  }
  files["ppt/presentation.xml"] = `${SL_HEAD}<p:presentation ${SL_NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>` +
    `${withNotes ? `<p:notesMasterIdLst><p:notesMasterId r:id="${nm}"/></p:notesMasterIdLst>` : ""}<p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join("")}</p:sldIdLst>` +
    `<p:sldSz cx="${emu(L.W)}" cy="${emu(L.H)}"${o.ratio === "4:3" ? ' type="screen4x3"' : ""}/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`;
  files["ppt/_rels/presentation.xml.rels"] = relsXml(rels);
  files["docProps/core.xml"] = `${SL_HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${slText(list.name || "Slides")}</dc:title></cp:coreProperties>`;
  files["_rels/.rels"] = relsXml([["rId1", "officeDocument", "ppt/presentation.xml"]]).replace("</Relationships>",
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
  const themes = ["ppt/theme/theme1.xml", ...(withNotes ? ["ppt/theme/theme2.xml"] : [])];
  const types = `${SL_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>` +
    over.map(([part, type]) => `<Override PartName="/${part}" ContentType="${SL_CT}.presentationml.${type}+xml"/>`).join("") +
    themes.map((t) => `<Override PartName="/${t}" ContentType="${SL_CT}.theme+xml"/>`).join("") +
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>';
  return slidesFile({ "[Content_Types].xml": types, ...files }, list);
}
function slAddNotes(files, over, n, text, lang, master = "../notesMasters/notesMaster1.xml") {
  files[`ppt/notesSlides/notesSlide${n}.xml`] = slNotesXml(text, lang);
  files[`ppt/notesSlides/_rels/notesSlide${n}.xml.rels`] = relsXml([["rId1", "notesMaster", master], ["rId2", "slide", `../slides/slide${n}.xml`]]);
  over.push([`ppt/notesSlides/notesSlide${n}.xml`, "notesSlide"]);
}

// ---------------------------------------------------------------- in a PowerPoint file of the user
/** The files in a zip: {name: bytes}. */
async function unzip(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), dec = new TextDecoder(), out = {};
  let end = bytes.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054B50) end--;
  if (end < 0) throw new Error("This is not a PowerPoint file (.pptx).");
  let at = v.getUint32(end + 16, true), total = 0;
  for (let n = v.getUint16(end + 10, true); n > 0; n--) {
    if (v.getUint32(at, true) !== 0x02014B50) throw new Error("This file is damaged.");
    const how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), full = v.getUint32(at + 24, true), nl = v.getUint16(at + 28, true);
    const name = dec.decode(bytes.subarray(at + 46, at + 46 + nl)), local = v.getUint32(at + 42, true);
    at += 46 + nl + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    if (name.endsWith("/")) continue;
    total += full;
    if (total > 300e6) throw new Error("This file is too large.");
    const from = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true), data = bytes.subarray(from, from + size);
    if (how === 0) out[name] = data.slice();
    else if (how === 8) {
      if (!("DecompressionStream" in window)) throw new Error("This needs a newer version of iPadOS (16.4 or later).");
      out[name] = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    } else throw new Error("This file is packed in a way that can't be read here.");
  }
  return out;
}
const slDir = (part) => part.slice(0, part.lastIndexOf("/") + 1);
/** A target in a .rels file → the full name of the part. */
function slResolve(part, target) {
  if (target.startsWith("/")) return target.slice(1);
  const out = slDir(part).split("/").filter(Boolean);
  for (const s of target.split("/")) { if (s === "..") out.pop(); else if (s !== ".") out.push(s); }
  return out.join("/");
}
const slRelsName = (part) => `${slDir(part)}_rels/${part.slice(slDir(part).length)}.rels`;
const slParse = (bytes) => new DOMParser().parseFromString(typeof bytes === "string" ? bytes : new TextDecoder().decode(bytes), "application/xml");
const slTags = (node, name) => [...node.getElementsByTagNameNS("*", name)];
/** [{id, type, target}] of a part. */
const slRels = (files, part) => (files[slRelsName(part)] ? slTags(slParse(files[slRelsName(part)]), "Relationship") : [])
  .filter((r) => r.getAttribute("TargetMode") !== "External")
  .map((r) => ({ id: r.getAttribute("Id"), type: r.getAttribute("Type").split("/").pop(), target: slResolve(part, r.getAttribute("Target")) }));

/** The background colour of a master or layout, when it is one plain colour written there. */
function slBg(doc) {
  const bg = slTags(doc, "bgPr")[0], fill = bg && [...bg.children].find((x) => x.localName === "solidFill"), c = fill && slTags(fill, "srgbClr")[0];
  return c ? c.getAttribute("val").toUpperCase() : "";
}
/** Reads a PowerPoint file: which of its layouts the slides get, and where the text goes there. */
async function readTemplate(name, bytes) {
  const files = await unzip(bytes), root = slRels(files, "").find((r) => r.type === "officeDocument"), main = root && root.target;
  if (!main || !files[main] || !/presentation/i.test(main)) throw new Error("This is not a PowerPoint file (.pptx).");
  const pres = slParse(files[main]), sz = slTags(pres, "sldSz")[0], mrel = slRels(files, main).find((r) => r.type === "slideMaster");
  if (!sz || !mrel) throw new Error("This PowerPoint file has no slide master.");
  const W = sz.getAttribute("cx") / SL_EMU, H = sz.getAttribute("cy") / SL_EMU, master = slParse(files[mrel.target]);
  const places = (doc) => slTags(doc, "sp").map((sp) => {
    const ph = slTags(sp, "ph")[0], x = slTags(sp, "xfrm")[0], off = x && slTags(x, "off")[0], ext = x && slTags(x, "ext")[0];
    return ph && { type: ph.getAttribute("type") || "obj", idx: ph.getAttribute("idx") || "0", hasIdx: ph.hasAttribute("idx"), hasType: ph.hasAttribute("type"),
                   box: off && ext ? [off.getAttribute("x"), off.getAttribute("y"), ext.getAttribute("cx"), ext.getAttribute("cy")].map((v) => v / SL_EMU) : null };
  }).filter(Boolean);
  const own = places(master), titleOf = (p) => p.find((x) => x.type === "title" || x.type === "ctrTitle"), bodyOf = (p) => p.find((x) => (x.type === "obj" || x.type === "body") && x.hasIdx);
  const layouts = slRels(files, mrel.target).filter((r) => r.type === "slideLayout" && files[r.target]).map((r) => { const doc = slParse(files[r.target]); return { part: r.target, doc, type: doc.documentElement.getAttribute("type"), name: (slTags(doc, "cSld")[0] || doc.documentElement).getAttribute("name") || r.target, places: places(doc) }; });
  const inset = 7.2, area = (l) => l.body[2] * l.body[3];
  // a layout for text: the usual "Title and Content" first, then the ones with a title and the most room
  const usable = layouts.filter((l) => l.type !== "title" && bodyOf(l.places)).map((l) => {
    const body = bodyOf(l.places), title = titleOf(l.places), box = body.box || (own.find((x) => x.type === "body") || {}).box || [0.07 * W, 0.27 * H, 0.86 * W, 0.6 * H];
    return { text: l.part, name: l.name, type: l.type, body: [box[0] + inset, box[1] + inset / 2, Math.max(40, box[2] - 2 * inset), Math.max(20, box[3] - inset)], bodyPh: body, titlePh: title,
             title: title && (title.box || (own.find((x) => x.type === "title") || {}).box || [0.07 * W, 0.05 * H, 0.86 * W, 0.18 * H]), bg: slBg(l.doc) };
  }).sort((a, b) => (b.type === "obj") - (a.type === "obj") || !!b.title - !!a.title || area(b) - area(a));
  if (!usable.length) throw new Error("This PowerPoint file has no layout with a title and text.");
  const first = layouts.find((l) => l.type === "title" && titleOf(l.places)) || layouts.find((l) => l.places.some((x) => x.type === "ctrTitle")) ||
    layouts.find((l) => /^title( slide)?( \d+)?$/i.test(l.name) && titleOf(l.places));
  // its font and colours (for the preview, and to choose colours that can be read)
  const trel = slRels(files, mrel.target).find((r) => r.type === "theme"), theme = trel && files[trel.target] ? slParse(files[trel.target]) : null;
  const minor = theme && slTags(theme, "minorFont")[0], face = minor && slTags(minor, "latin")[0], map = slTags(master, "clrMap")[0];
  const color = (role, other) => {
    const n = theme && slTags(theme, (map && map.getAttribute(role)) || { bg1: "lt1", tx1: "dk1" }[role])[0], c = n && n.firstElementChild;
    return ((c && (c.getAttribute("lastClr") || (/^[0-9a-f]{6}$/i.test(c.getAttribute("val") || "") && c.getAttribute("val")))) || other).toUpperCase();
  };
  const fg = color("tx1", "000000"), under = (own) => { const bg = own || slBg(master) || color("bg1", "FFFFFF"); return slContrast(bg, fg) >= 2 ? bg : slLum(fg) > 0.4 ? "202020" : "FFFFFF"; };
  return { name, files, main, W, H, first: first && first.part, firstPh: first && titleOf(first.places), font: (face && face.getAttribute("typeface")) || "Arial", fg,
           layouts: usable.map((l) => ({ ...l, bg: under(l.bg) })) };
}
function slidesInTemplate(list, o, made) {
  const T = slTemplate(o), { slides, lookOf } = made, lang = SL_LANGS[exportLang() || bibleLang()] || "en-GB", files = { ...T.files }, dir = slDir(T.main);
  const text = (doc) => SL_HEAD + new XMLSerializer().serializeToString(doc.documentElement);
  // its own slides go out, with what belongs to them (a view that remembers them too)
  const drop = new Set(), rels = slParse(files[slRelsName(T.main)]), base = "http://schemas.openxmlformats.org/package/2006/relationships";
  for (const r of slTags(rels, "Relationship")) {
    const type = r.getAttribute("Type").split("/").pop();
    if (type === "slide" || type === "viewProps") { drop.add(slResolve(T.main, r.getAttribute("Target"))); r.remove(); }
  }
  for (const part of [...drop]) for (const r of slRels(files, part)) if (/^(notesSlide|comments|tags|slideUpdateInfo)$/.test(r.type)) drop.add(r.target);
  for (const part of drop) { delete files[part]; delete files[slRelsName(part)]; }
  const types = slParse(files["[Content_Types].xml"]);
  for (const x of slTags(types, "Override")) {
    if (drop.has(x.getAttribute("PartName").slice(1))) x.remove();
    else if (/\.template\.main\+xml$/.test(x.getAttribute("ContentType"))) x.setAttribute("ContentType", `${SL_CT}.presentationml.presentation.main+xml`);  // a .potx
  }
  const pres = slParse(files[T.main]), P = pres.documentElement, NS = P.namespaceURI;
  for (const name of ["sldIdLst", "custShowLst"]) slTags(pres, name).forEach((x) => x.remove());
  slTags(pres, "sectionLst").forEach((x) => { const ext = x.parentNode; ext.remove(); });
  const extLst = [...P.children].find((x) => x.localName === "extLst");
  if (extLst && !extLst.children.length) extLst.remove();
  const over = [], ids = pres.createElementNS(NS, "p:sldIdLst"), withNotes = slides.some((s) => s.notes);
  const relate = (id, type, target) => { const r = rels.createElementNS(base, "Relationship"); r.setAttribute("Id", id); r.setAttribute("Type", `${SL_REL}/${type}`); r.setAttribute("Target", target); rels.documentElement.append(r); };
  const relId = (node, id) => node.setAttributeNS(SL_REL, "r:id", id);
  let nm = slRels(files, T.main).find((r) => r.type === "notesMaster");
  nm = nm && nm.target;
  if (withNotes && !nm) {
    nm = `${dir}notesMasters/notesMasterBP.xml`;
    files[nm] = slNotesMaster();
    files[slRelsName(nm)] = relsXml([["rId1", "theme", "../theme/themeBP.xml"]]);
    files[`${dir}theme/themeBP.xml`] = slTheme("Notes", "1F2733", "FFFFFF", "Arial");
    over.push([nm, `${SL_CT}.presentationml.notesMaster+xml`], [`${dir}theme/themeBP.xml`, `${SL_CT}.theme+xml`]);
    relate("rIdBPnotes", "notesMaster", "notesMasters/notesMasterBP.xml");
    const l = pres.createElementNS(NS, "p:notesMasterIdLst"), x = pres.createElementNS(NS, "p:notesMasterId");
    relId(x, "rIdBPnotes"); l.append(x);
    slTags(pres, "sldMasterIdLst")[0].after(l);
  }
  const ph = (p) => `${p.hasType ? `type="${p.type}"` : ""}${p.hasIdx ? ` idx="${p.idx}"` : ""}`.trim(), up = (part) => `/${part}`;
  slides.forEach((s, i) => {
    const n = i + 1, part = `${dir}slides/slideBP${n}.xml`, isFirst = s.kind === "title" && T.first, p = isFirst ? T.firstPh : T.titlePh;
    files[part] = slSlideXml((p && s.ref && (s.kind === "title" || o.ref !== "none") ? slShape(2, "Title", ph(p), slPlain(s.ref, lang)) : "") +
      (s.paras.length ? slShape(3, "Text", ph(T.bodyPh), slParas(s, lookOf(s.kind), lang, true), "", "<a:bodyPr><a:normAutofit/></a:bodyPr>") : ""));
    files[slRelsName(part)] = relsXml([["rId1", "slideLayout", up(isFirst ? T.first : T.text)], ...(s.notes ? [["rId2", "notesSlide", up(`${dir}notesSlides/notesSlideBP${n}.xml`)]] : [])]);
    over.push([part, `${SL_CT}.presentationml.slide+xml`]);
    relate(`rIdBP${n}`, "slide", `slides/slideBP${n}.xml`);
    const id = pres.createElementNS(NS, "p:sldId");
    id.setAttribute("id", 256 + i); relId(id, `rIdBP${n}`); ids.append(id);
    if (s.notes) {
      const np = `${dir}notesSlides/notesSlideBP${n}.xml`;
      files[np] = slNotesXml(s.notes, lang);
      files[slRelsName(np)] = relsXml([["rId1", "notesMaster", up(nm)], ["rId2", "slide", up(part)]]);
      over.push([np, `${SL_CT}.presentationml.notesSlide+xml`]);
    }
  });
  slTags(pres, "sldSz")[0].before(ids);
  for (const [part, type] of over) { const x = types.createElementNS(types.documentElement.namespaceURI, "Override"); x.setAttribute("PartName", `/${part}`); x.setAttribute("ContentType", type); types.documentElement.append(x); }
  files["[Content_Types].xml"] = text(types);
  files[T.main] = text(pres);
  files[slRelsName(T.main)] = text(rels);
  const { "[Content_Types].xml": head, ...rest } = files;
  return slidesFile({ "[Content_Types].xml": head, ...rest }, list);
}

// ---------------------------------------------------------------- the window
const SL_SHOWN = 80;  // slides in the preview
/** One slide as it will look (sizes in cqw: they follow the width of the picture). */
function slidePreview(s, look, o, font, n) {
  const box = el("div", "sl"), unit = (v) => `${((v / look.W) * 100).toFixed(3)}cqw`, at = (e, [x, y, w, h]) => Object.assign(e.style, { left: unit(x), top: unit(y), width: unit(w), height: unit(h) });
  Object.assign(box.style, { aspectRatio: `${look.W} / ${look.H}`, background: `#${look.bg}`, color: `#${look.fg}` });
  if (look.pic) box.style.background = `#${look.bg} url("${look.pic.clear ? (look.pic.show = look.pic.show || look.pic.canvas.toDataURL("image/png")) : look.pic.url}") center / cover`;
  if (look.shade) {
    const v = el("i", "sl-shade"), [x, y, w, h] = look.box;
    at(v, w > 0.85 * look.W && h > 0.8 * look.H ? [0, 0, look.W, look.H] : [x - 14, y - 12, w + 28, h + 24]);
    v.style.background = look.dark ? `rgba(0,0,0,${look.shade})` : `rgba(255,255,255,${look.shade})`;
    box.append(v);
  }
  const inner = (place, size, cls) => {
    const d = el("div", `sl-text ${cls}`);
    at(d, place);
    Object.assign(d.style, { fontSize: unit(size), fontFamily: `"${font}", Arial, sans-serif`, textAlign: o.align === "left" && !(o.look === "template") ? "left" : o.look === "template" ? "left" : "center" });
    box.append(d);
    return d;
  };
  if (s.kind === "title") inner(look.box, o.size * 1.3, "sl-title").append(el("div", "", s.ref));
  else {
    if (look.ref && s.ref) inner(look.ref, look.refSize, o.ref === "bottom" ? "sl-ref low" : "sl-ref").append(el("div", "", s.ref));
    const body = inner(look.body, s.size, o.look === "template" ? "sl-body top" : "sl-body");
    s.paras.forEach((p, k) => {
      const d = el("div", p.bullet ? "sl-bullet" : "");
      if (k) d.style.marginTop = `${SL_GAP}em`;
      for (const r of p.runs) {
        const t = el("span", r.num ? "sl-num" : "", r.t);
        if (r.b) t.style.fontWeight = "700";
        if (r.i) t.style.fontStyle = "italic";
        if (r.u) t.style.textDecoration = "underline";
        if (r.c) t.style.color = (look.dark ? SCREEN_COLORS : SCREEN_COLORS_LIGHT)[r.c];
        if (r.num) t.style.color = look.dark ? "#F0A27F" : "#C25E00";
        if (r.m && MARKERS[r.m]) t.style.background = markerCss(r.m);
        d.append(t);
      }
      body.append(d);
    });
  }
  const wrap = el("div", "sl-one");
  wrap.append(box, el("small", "", `${n}${s.notes ? "  ·  with notes" : ""}`));
  return wrap;
}

/** Outline → Slides…: every choice, with the slides as they will be. */
function showSlides(list, back) {
  if (!list.items.length) return toast("The list is empty.");
  const o = slideOpts(), sel = (id, label, all, cls = "") => `<label class="field ${cls}">${label}<select id="sl-${id}">${all.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(o[id]) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
  const tick = (id, label) => `<label class="o-texts"><input type="checkbox" id="sl-${id}" ${o[id] ? "checked" : ""}> ${label}</label>`;
  showDialog(`<h2>Slides for PowerPoint or Keynote</h2>
    <div class="sl-opts">
      ${sel("per", "Bible verses, sermon paragraphs", [["fit", "As many as fit on a slide"], [1, "One per slide"], [2, "At most 2 per slide"], [3, "At most 3 per slide"], [4, "At most 4 per slide"]])}
      ${sel("flow", "Several on a slide", [["lines", "Below each other"], ["bullets", "With bullet points"], ["on", "Running on"]])}
      ${sel("words", "Long sermon paragraphs", [[40, "In parts of about 40 words"], [60, "In parts of about 60 words"], [80, "In parts of about 80 words"], [100, "In parts of about 100 words"], [0, "Whole, if that fits"]])}
      ${sel("ref", "Reference", [["top", "Above the text"], ["bottom", "Below the text"], ["none", "None"]])}
      ${sel("size", "Largest text size", [[48, "Very large"], [40, "Large"], [36, "Normal"], [30, "Smaller"], [24, "Small"]])}
      <label class="field">Language<select id="sl-lang">${Object.entries(EXPORT_LANGS).map(([k, v]) => `<option value="${k}" ${k === exportLang() ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      ${sel("look", "Look", Object.entries(SL_LOOKS).map(([k, v]) => [k, v.name]))}
      ${sel("font", "Font", SL_FONTS.map((f) => [f, f]), "sl-own")}
      ${sel("align", "Text", [["center", "Centred"], ["left", "To the left"]], "sl-own")}
      ${sel("ratio", "Shape", [["16:9", "Wide (16:9)"], ["4:3", "4:3"]], "sl-own")}
      ${sel("place", "Text on the picture", [["auto", "Automatic: the calm part"], ["left", "Left half"], ["right", "Right half"], ["middle", "Middle"], ["top", "Top half"], ["bottom", "Bottom half"], ["whole", "Whole slide"]], "sl-pic")}
      ${sel("shade", "Shade behind the text", [["auto", "Automatic"], ["none", "None"], ["light", "Light"], ["strong", "Strong"]], "sl-pic")}
    </div>
    <div class="sl-files sl-pic"><div class="sl-file" data-key="bible"></div><div class="sl-file" data-key="sermon"></div></div>
    <div class="sl-files sl-tpl"><div class="sl-file" data-key="template"></div><label class="field" id="sl-layouts">Layout in this file<select id="sl-layout"></select></label></div>
    <div class="o-options">${tick("nums", "Verse numbers")}${tick("fmt", "Formatting")}${tick("title", "Title slide")}${tick("notes", "My notes as speaker notes")}</div>
    <p class="o-loading hidden" id="o-wait"></p>
    <div class="sl-grid" id="sl-grid"></div>
    <div class="buttons"><span class="sl-count" id="sl-count"></span><button id="sl-close" class="ghost">‹ Outline</button><button id="sl-go" class="primary">Make the slides</button></div>`, (d) => {
    d.classList.add("wide", "slides");
    const q = (s) => d.querySelector(s);
    let made = null, timer = 0;
    const draw = () => {
      if (!d.contains(q("#sl-grid"))) return;
      made = null;
      const look = o.look;
      for (const e of d.querySelectorAll(".sl-own")) e.classList.toggle("hidden", look === "template");
      for (const e of d.querySelectorAll(".sl-pic")) e.classList.toggle("hidden", look !== "picture");
      for (const e of d.querySelectorAll(".sl-tpl")) e.classList.toggle("hidden", look !== "template");
      for (const e of d.querySelectorAll(".sl-file")) paintFile(e);
      const lay = q("#sl-layout"), T = look === "template" && slTemplate(o);
      q("#sl-layouts").classList.toggle("hidden", !T);
      if (T) { lay.innerHTML = T.layouts.map((l) => `<option value="${esc(l.name)}">${esc(l.name)}</option>`).join(""); lay.value = (T.layouts.find((l) => l.name === o.layout) || T.layouts[0]).name; }
      const grid = q("#sl-grid"), top = grid.scrollTop, waits = [exportWait];
      const need = look === "template" && !slFiles.template ? "Choose a PowerPoint file first." : look === "picture" && !slFiles.bible && !slFiles.sermon ? "Choose a picture first." : "";
      grid.innerHTML = "";
      if (!need) {
        made = slidesOf(list, o);
        made.slides.slice(0, SL_SHOWN).forEach((s, i) => grid.append(slidePreview(s, made.lookOf(s.kind), o, made.font, i + 1)));
        if (made.missing.length) waits.push(`Left out, as the text is not here: ${made.missing.join(", ")}.`);
        if (look === "template") waits.push("In PowerPoint or Keynote the slides have the background and colours of your own file.");
      } else grid.append(el("p", "sl-need", need));
      grid.scrollTop = top;
      const wait = q("#o-wait"), said = waits.filter(Boolean).join(" ");
      wait.textContent = said; wait.classList.toggle("hidden", !said);
      const n = made ? made.slides.length : 0;
      q("#sl-count").textContent = n ? `${n} slide${n === 1 ? "" : "s"}${n > SL_SHOWN ? ` (the first ${SL_SHOWN} shown)` : ""}` : "";
      q("#sl-go").disabled = !n;
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(draw, 30); };
    const paintFile = (e) => {
      const key = e.dataset.key, f = slFiles[key];
      e.innerHTML = `<span><b>${{ bible: "Bible and texts", sermon: "Sermons", template: "PowerPoint file" }[key]}</b> ${esc(f ? f.name : { bible: "no picture yet", sermon: slFiles.bible ? "the same picture" : "no picture yet", template: "none yet. Its own slides are left out; the look stays. From Keynote: export as PowerPoint first." }[key])}</span>` +
        `<button class="ghost small">${f ? "Change…" : "Choose…"}</button>${f ? '<button class="ghost small" aria-label="Remove">✕</button>' : ""}`;
      const [pick, away] = e.querySelectorAll("button");
      pick.onclick = () => {
        const input = el("input");
        input.type = "file";
        input.accept = key === "template" ? `.pptx,.potx,${SL_CT}.presentationml.presentation` : "image/jpeg,image/png,image/webp";
        input.onchange = async () => {
          const file = input.files[0];
          if (!file) return;
          try {
            if (key === "template") {
              const bytes = new Uint8Array(await file.arrayBuffer());
              slFiles[key] = await readTemplate(file.name, bytes);
              slKeep(key, { name: file.name, bytes: bytes.buffer });
            } else {
              const pic = await readPicture(file.name, file);
              slFiles[key] = pic;
              slKeep(key, { name: pic.name, mime: pic.mime, bytes: pic.bytes.buffer });
            }
            blog(`slides: ${key} chosen`);
          } catch (err) { blog(`slides: ${key} can't be used (${(err && err.message) || err})`); toast(key === "template" ? (err && err.message) || "This file can't be used." : "This picture can't be read."); }
          draw();
        };
        input.click();
      };
      if (away) away.onclick = () => { delete slFiles[key]; slKeep(key, null); draw(); };
    };
    for (const id of ["per", "flow", "words", "ref", "size", "look", "font", "align", "ratio", "place", "shade", "layout"]) {
      q(`#sl-${id}`).onchange = (e) => { o[id] = id === "words" || id === "size" ? +e.target.value : e.target.value; store.set("slides", o); later(); };
    }
    for (const id of ["nums", "fmt", "title", "notes"]) q(`#sl-${id}`).onchange = (e) => { o[id] = e.target.checked; store.set("slides", o); later(); };
    q("#sl-lang").onchange = (e) => { store.set("outlineLang", e.target.value); const ready = prepareExport(list); draw(); ready.then(draw); };
    q("#sl-close").onclick = () => (back ? back() : closeDialog());
    // made at the tap itself: the share sheet only opens right after one
    q("#sl-go").onclick = () => {
      try {
        const file = slidesPptx(list, o, made || undefined);
        blog(`slides: ${made ? made.slides.length : "?"} slides, look ${o.look}, ${Math.round(file.size / 1024)} kB`);
        sendFile(file, list.name || "Slides");
      } catch (e) { blog(`ERROR slides: ${(e && e.stack) || e}`); toast("The slides could not be made."); }
    };
    const ready = Promise.all([prepareExport(list), slLoad()]);
    draw();
    ready.then(draw);
  });
}
