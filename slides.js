/* The list as slides: a PowerPoint file (.pptx), which Keynote and Google Slides open too. Export → Slides….
   Made here, without a library (like the Word document in app.js, whose helpers it uses): slidesOf() divides the list
   into slides, slidesPptx() writes them in one of the app's own looks (with a picture behind the text if wanted) and
   slidesInTemplate() in a PowerPoint file of the user. All sizes are in points; a slide is 540 high. */

const SL_H = 540, SL_EMU = 12700, SL_LEAST = 0.6;  // text gets at most this much smaller before it goes on on another slide
const SL_FONTS = ["Arial", "Georgia", "Times New Roman", "Trebuchet MS", "Verdana"];  // on the iPad and in PowerPoint
const SL_LOOKS = { dark: { name: "Dark", bg: "000000", fg: "FFFFFF" }, light: { name: "Light", bg: "FFFFFF", fg: "1F2733" },
                   blue: { name: "Blue", bg: "12304A", fg: "FFFFFF" }, warm: { name: "Warm", bg: "F6EFE0", fg: "3A2E22" },
                   picture: { name: "A picture…", bg: "000000", fg: "FFFFFF" }, template: { name: "My own PowerPoint file…", bg: "FFFFFF", fg: "1F2733" } };
const SL_DEFAULTS = { per: "fit", words: 80, flow: "lines", ref: "top", size: 36, align: "center", look: "dark", font: "Arial",
                      ratio: "16:9", layout: "", first: "", nums: true, fmt: true, title: true, notes: false, place: "auto", shade: "auto",
                      second: "", two: "below", when: "corner" };  // layout, first: the models in a PowerPoint file (readTemplate); second: the other language; two: "below" | "beside"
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
/** {at: [x, y, w, h] in parts of the slide, busy: how restless it is there}; at least so wide and high (two languages need more) */
function slFindArea(pic, aspect, [leastW, leastH] = [0.4, 0.45]) {
  const { cols, cells } = slCells(pic, aspect), key = `area${cols}|${leastW}|${leastH}`, R = cols + 1;
  if (pic[key]) return pic[key];
  const T = [0, 1, 2].map(() => new Float64Array(R * (SL_ROWS + 1)));
  cells.forEach((c, k) => {
    const i = (((k / cols) | 0) + 1) * R + (k % cols) + 1, light = c.light + 0.5 * (1 - c.solid);
    [c.busy, light, light * light].forEach((v, t) => { T[t][i] = v + T[t][i - 1] + T[t][i - R] - T[t][i - R - 1]; });
  });
  let best = -1, found = null;
  for (let w = Math.max(1, Math.round(leastW * cols)); w <= cols; w++) for (let h = Math.round(leastH * SL_ROWS); h <= SL_ROWS; h++) {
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

/** How a kind of slide looks: {W, H, box: [x, y, w, h], bg, fg, dark, pic, shade}; in a PowerPoint file of the user also {model, anchor}. */
function slideLook(o, kind) {
  const L = SL_LOOKS[o.look] || SL_LOOKS.dark, W = o.ratio === "4:3" ? 720 : 960, H = SL_H;
  const look = { W, H, box: [0.05 * W, 0.055 * H, 0.9 * W, 0.89 * H], bg: L.bg, fg: L.fg, pic: null, shade: 0 };
  const pic = o.pics ? o.pics[kind] : o.look === "picture" ? slFiles[kind === "sermon" ? "sermon" : "bible"] || slFiles.bible || slFiles.sermon : null;
  if (pic) {
    const aspect = W / H, auto = slFindArea(pic, aspect, !o.second ? undefined : o.two === "beside" ? [0.85, 0.65] : [0.45, 0.85]), [x, y, w, h] = SL_PLACES[o.place] || auto.at, m = 0.05 * H;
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
  const t = o.look === "template" && slTemplate(o), M = t && (kind === "title" ? t.first : t.text), fields = !!M && !!M.fields;
  if (M) Object.assign(look, { W: t.W, H: t.H, bg: M.look.bg, fg: M.look.fg, box: fields ? M.text : M.area, model: M, anchor: M.body ? M.look.anchor : fields ? "t" : "ctr" });
  look.dark = slLum(look.fg) > 0.4;  // light letters: the bright colours
  // the reference: a line above or under the text (in a template with a place for a title: there)
  const refSize = Math.max(14, Math.round(o.size * 0.55)), [x, y, w, h] = look.box, rh = Math.round(refSize * 1.7);
  look.refSize = refSize;
  if (!fields && o.ref !== "none") {
    look.ref = [x, o.ref === "top" ? y : y + h - rh, w, rh];
    look.body = [x, o.ref === "top" ? y + rh : y, w, h - rh];
  } else { look.body = look.box; look.ref = fields && o.ref !== "none" ? M.titleBox : null; }
  look.two = slHalves(o, look, fields);
  return look;
}
/** The places of two languages: {body, ref, body2, ref2, refSize, anchor}. fields: the first reference is in the title of the user's file. */
function slHalves(o, look, fields) {
  const [x, y, w, h] = look.box, refSize = Math.max(13, Math.round(o.size * 0.5)), rh = o.ref === "none" ? 0 : Math.round(refSize * 1.7);
  const beside = o.two === "beside", gap = 0.05 * (beside ? look.W : look.H), hw = beside ? (w - gap) / 2 : w;
  if (fields) {
    const bh = beside ? h - rh : (h - gap - rh) / 2, x2 = beside ? x + hw + gap : x, y2 = beside ? y : y + bh + gap;
    return { body: [x, beside ? y + rh : y, hw, bh], ref: look.ref, body2: [x2, y2 + rh, hw, bh], ref2: rh ? [x2, y2, hw, rh] : null, refSize, anchor: "t" };
  }
  const hh = beside ? h : (h - gap) / 2;
  const half = (hx, hy) => (!rh ? [[hx, hy, hw, hh], null] : o.ref === "top" ? [[hx, hy + rh, hw, hh - rh], [hx, hy, hw, rh]] : [[hx, hy, hw, hh - rh], [hx, hy + hh - rh, hw, rh]]);
  const [body, ref] = half(x, y), [body2, ref2] = beside ? half(x + hw + gap, y) : half(x, y + hh + gap);
  // the text next to its reference; side by side both start at the same height
  return { body, ref, body2, ref2, refSize, anchor: beside || o.ref === "top" ? "t" : o.ref === "bottom" ? "b" : "ctr" };
}

// ---------------------------------------------------------------- dividing the list into slides
let slCtx = null;
const slWidths = new Map();
/** The width of a word in points, for letters of 1 point. font: with ^ in small capitals, with ^^ in capitals. */
function slWidth(text, b, i, font) {
  const key = `${font}|${b ? 1 : 0}${i ? 1 : 0}|${text}`;
  let w = slWidths.get(key);
  if (w === undefined) {
    slCtx = slCtx || el("canvas").getContext("2d");
    slCtx.font = `${i ? "italic " : ""}${b ? "bold " : ""}100px "${font.replace(/\^+$/, "")}", Arial, sans-serif`;
    const caps = font.endsWith("^") && text.toUpperCase();
    w = (slCtx.measureText(caps || text).width / 100) * (caps && caps !== text && !font.endsWith("^^") ? 0.85 : 1);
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
/* Two languages of one paragraph cut at the same places, so that each part says the same in both: cut_together() in
   sermon_parts.py on the laptop (explained there): change both. Gives how many letters come before each cut, in each. */
const slWords = (text) => text.match(/\S+\s*/g) || [];
const SL_CUT = { cross: 0.25, uneven: 1, tooLong: 4, end: 0.5, place: 1.5 };
function slCutTogether(one, two, parts, row) {
  const wa = slWords(one), wb = slWords(two), n = wa.length, m = wb.length, C = SL_CUT;
  if (parts < 2 || Math.min(n, m) < 2 * parts) return null;
  const sa = n / parts, sb = m / parts, ta = carryTokens(one), tb = carryTokens(two);
  if (!ta.length || !tb.length) return null;
  const owner = (text, pieces, toks) => {  // word of the word list → word between spaces
    let pos = text.length - text.trimStart().length, k = 0;
    const ends = pieces.map((w) => (pos += w.length));
    return toks.map(([s]) => { while (s >= ends[k]) k++; return k; });
  };
  const oa = owner(one, wa, ta), ob = owner(two, wb, tb);
  const links = carryLinks(ta, tb, row || (() => [])).filter((l) => l[2] > 0.15).map(([i, j, g]) => [oa[i], ob[j], g * (ta[i][2].length <= 3 ? 0.3 : 1)]);
  const close = "[\"'”’»)\\]]*$", ends = [[new RegExp(`[.!?…]${close}`), 0], [new RegExp(`[;:]${close}`), 0.25], [new RegExp(`(?:,|–|—|--)${close}`), 0.45]];  // as in partCuts
  const places = (words, size) => {  // after punctuation; between any words only where that is far away
    const k = words.length, cost = [0, ...words.slice(0, -1).map((w) => (ends.find(([re]) => re.test(w.trimEnd())) || [0, 0.8])[1])], found = new Map();
    const good = cost.map((c, j) => j).filter((j) => j && cost[j] < 0.8);
    good.forEach((j) => found.set(j, cost[j]));
    [0, ...good].forEach((a, g) => { const b = g < good.length ? good[g] : k; if (b - a > 0.8 * size) for (let j = a + 1; j < b; j++) found.set(j, cost[j]); });
    return found;
  };
  const pa = places(wa, sa), pb = [...places(wb, sb)].sort((x, y) => x[0] - y[0]), pairs = [];
  for (const [a, ca] of pa) {
    const near = pb.filter(([b]) => Math.abs(a / n - b / m) < Math.max(0.08, 0.6 / parts));
    if (!near.length) continue;
    const left = new Float64Array(m + 1), right = new Float64Array(m + 1);
    let wrong = 0, at = 0;
    for (const [i, j, g] of links) { if (i < a) { left[j] += g; wrong += g; } else right[j] += g; }
    const found = near.map(([b, cb]) => {
      for (; at < b; at++) wrong += right[at] - left[at];
      return [C.cross * wrong + C.end * (ca + cb) + C.place * Math.abs(a / n - b / m), a, b];
    });
    pairs.push(...found.sort((x, y) => x[0] - y[0] || x[2] - y[2]).slice(0, 4));
  }
  pairs.sort((x, y) => x[1] - y[1] || x[2] - y[2]);
  const size = (la, lb) => { const x = la / sa - 1, y = lb / sb - 1; return C.uneven * (x * x * (x > 0 ? C.tooLong : 1) + y * y * (y > 0 ? C.tooLong : 1)) / 2; };
  let states = [{ a: 0, b: 0, cost: 0, before: null }];
  for (let p = 1; p < parts; p++) {
    const now = [];
    for (const [c, a, b] of pairs) {
      if (Math.abs(a / sa - p) > 1.3 || Math.abs(b / sb - p) > 1.3) continue;
      let best = null;
      for (const s of states) {
        if (!(a > s.a && b > s.b && a - s.a < 2.2 * sa && b - s.b < 2.2 * sb)) continue;
        const cost = s.cost + c + size(a - s.a, b - s.b);
        if (!best || cost < best.cost) best = { a, b, cost, before: s };
      }
      if (best) now.push(best);
    }
    states = now;
  }
  let end = null;
  for (const s of states) { const cost = s.cost + size(n - s.a, m - s.b); if (!end || cost < end.cost) end = { cost, s }; }
  if (!end) return null;
  const cuts = [];
  for (let s = end.s; s.before; s = s.before) cuts.unshift(s);
  const letters = (words, to) => words.slice(0, to).reduce((sum, w) => sum + w.trimEnd().length, 0);
  return [cuts.map((s) => letters(wa, s.a)), cuts.map((s) => letters(wb, s.b))];
}
const slCutKnown = new Map();  // every change in the window divides the list again
/** The runs of a text (and of the same text in the other language, or null) in parts: [[runs, runs or null]]. */
function slCutBoth(one, two, parts, row) {
  const text = (runs) => runs.map((r) => r.t).join(""), a = text(one), b = two && text(two);
  if (!two) return slCut(one, partCuts(a, parts)).map((r) => [r, null]);
  parts = Math.min(parts, slWords(a).length, slWords(b).length);
  if (parts < 2) return [[one, two]];
  const key = `${parts}|${row ? 1 : 0}|${a}|${b}`;
  if (!slCutKnown.has(key)) {
    if (slCutKnown.size > 2000) slCutKnown.clear();
    slCutKnown.set(key, slCutTogether(a, b, parts, row) || [partCuts(a, parts), partCuts(b, parts)]);
  }
  const [ca, cb] = slCutKnown.get(key), pb = slCut(two, cb);
  return slCut(one, ca).map((r, k) => [r, pb[k] || null]);
}

// ---------------------------------------------------------------- two languages
const slSrcLang = (src) => (BIBLES.find((b) => b.id === src) || {}).lang || (src === "fra" ? "fr" : src);
/** An item in both languages: [first, second] as from exportItem; second null when it is not there in that language. */
function slBoth(it, o) {
  if (!o.second) return [exportItem(it), null];
  const first = it.kind === "sermon" ? itemIn(it, exportLang() || bibleLang()) : exportItem(it), second = itemIn(it, o.second);
  return [first, second.paras && second.paras.length && second.src !== first.src && slSrcLang(second.src) === o.second ? second : null];
}
/** What belongs together in the two: [{a: [[n, text, key]], b: [[n, text, key]]}]. Mostly one verse and one verse; Bibles that
    divide the verses differently can give two against one, or a verse (a psalm's heading) that the other doesn't number. */
function slPairs(it, first, second) {
  if (!second) return first.paras.map((p) => ({ a: [p], b: [] }));
  const other = new Map(second.paras.map((p) => [p[2], p]));
  if (it.kind === "sermon") return first.paras.map((p) => ({ a: [p], b: other.has(p[2]) ? [other.get(p[2])] : [] }));
  const bible = (src) => (src === state.bibleId ? state.bible : bibleCache[src]), from = bible(first.src), to = bible(second.src), units = [], seen = new Map();
  for (const p of first.paras) {
    const [c, v] = p[2].split(":").map(Number), keys = convertVerses(from, to, it.b, c, v, v).map(([c2, v2]) => `${c2}:${v2}`);
    let unit = units[units.length - 1];
    if (unit && keys.some((k) => seen.get(k) === unit)) unit.a.push(p); else units.push(unit = { a: [p], b: [] });
    for (const k of keys) if (!seen.has(k)) {
      const [c2, v2] = k.split(":").map(Number);
      seen.set(k, unit);
      unit.b.push(other.get(k) || [v2, to.books[it.b][c2 - 1][v2 - 1], k]);
    }
  }
  return units;
}
/** Loads the texts in the one or two languages. say: what to tell about the second. */
const slPics = new Map();  // the pictures of the list (app.js, "a picture as a note"): id → {mime, bytes, w, h, url}
async function slPicLoad(list) {
  for (const it of list.items) {
    if (!it.pic || slPics.has(it.pic)) continue;
    const p = await picFetch(it.pic), url = p && await picUrl(it.pic), img = new Image();
    if (!url) continue;
    img.src = url;
    try { await img.decode(); } catch { continue; }
    slPics.set(it.pic, { mime: p.mime, bytes: p.bytes, w: img.naturalWidth, h: img.naturalHeight, url });
  }
}
/** A picture over the whole slide, on black. rel: the id of its relation. */
function slPicture(s, W, H, rel, id = 2) {
  const f = Math.min(W / s.pic.w, H / s.pic.h), w = s.pic.w * f, h = s.pic.h * f;
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Black"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm([0, 0, W, H])}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${solid("000000")}<a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-GB"/></a:p></p:txBody></p:sp>` +
    `<p:pic><p:nvPicPr><p:cNvPr id="${id + 1}" name="Picture" descr="${slText(s.name)}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip xmlns:r="${SL_REL}" r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm([(W - w) / 2, (H - h) / 2, w, h])}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
}
const slPicFile = (s) => `picture-${s.id}.${s.pic.mime === "image/png" ? "png" : "jpeg"}`;

async function slPrepare(list, o, say) {
  const lang = exportLang(), said = ["", ""], jobs = [prepareExport(list), slPicLoad(list)];
  if (o.second) {
    const tell = (k) => (text) => { said[k] = text; say(said.filter(Boolean).join(" ")); };
    if (!lang) jobs.push(prepareIn({ items: list.items.filter((it) => it.kind === "sermon") }, bibleLang(), tell(0)));
    jobs.push(prepareIn(list, o.second, tell(1), true), ...wordPairs(lang || bibleLang(), o.second).filter((p) => !carryLists[p]).map(loadWords));
  }
  await Promise.all(jobs);
}

const slRuns = (segs, o) => segs.map(([t, b, i, u, c, m]) => (o.fmt ? { t, b, i, u, c, m } : { t }));

/** The slides of a list: {slides: [{kind, ref, paras: [{runs, bullet}], size, refSize, notes, two: {ref, paras, lang}}], missing: [codes without text]}.
    two: the other language, on the other half. */
/** A title slide: ref is the title, sub the lines under it, each with its place and size; foot: the date and the place, small in the corner. */
function slTitleSlide(ref, sub, L, o, font, foot = "") {
  const M = L.model, s = { kind: "title", ref, sub, paras: [] }, lines = (text, bold) => text.split("\n").map((t) => ({ runs: [{ t: t || " ", b: bold }] }));
  const tall = foot ? Math.round(L.H * 0.05) : 0, has = (type) => !!(M && M.frame && slTags(M.frame, "ph").some((p) => p.getAttribute("type") === type));
  const [x, y, w] = L.box, h = L.box[3] - (M ? 0 : tall), split = !!sub && !(M && M.fields), box = [x, y, w, h];
  if (foot) {  // a number of the user's file in that corner: on the other side
    s.foot = foot; s.footSize = Math.max(11, Math.round(L.H * 0.028)); s.footLeft = has("sldNum") && !has("dt");
    while (s.footSize > 9 && slLines([{ t: foot }], s.footSize, L.W * 0.6, M ? M.look.font : font) > 1) s.footSize--;
    s.footAt = [s.footLeft ? L.W * 0.035 : L.W * 0.345, L.H * (has("sldNum") && has("dt") ? 0.86 : 0.915), L.W * 0.62, tall];
  }
  s.at = split ? [x, y, w, h * 0.56] : M && M.title ? M.titleBox : box;  // split: one place, for the title and the lines under it
  s.subAt = !sub ? null : split ? [x, y + h * 0.6, w, h * 0.4] : L.box;
  if (M) s.titleSize = slFit(lines(M.titleLook.upper ? ref.toUpperCase() : ref, M.titleLook.bold), s.at, Math.round(M.title ? M.titleLook.size : o.size * 1.3), M.titleLook.font);
  else if (sub) s.titleSize = slFit(lines(ref, true), s.at, Math.round(o.size * 1.3), font);
  if (sub) s.subSize = slFit(lines(sub, false), s.subAt, Math.round(M ? M.look.size : o.size * 0.7), M ? M.look.font : font);
  s.low = split;  // the title stands on the line between the two
  return s;
}
function slidesOf(list, o) {
  const slides = [], missing = new Set(), tpl = o.look === "template" && slTemplate(o), font = tpl ? tpl.text.look.font + (tpl.text.look.upper ? "^^" : tpl.text.look.small ? "^" : "") : o.font;
  let before = "";  // notes above the first slide
  const say = (text) => {
    if (!o.notes || !text) return;
    const last = slides[slides.length - 1];
    if (!last) before += (before ? "\n\n" : "") + text;
    else last.notes = (last.notes ? `${last.notes}\n\n` : "") + text;
  };
  const push = (s) => { slides.push({ notes: "", ...s }); if (before) { slides[slides.length - 1].notes = before; before = ""; } };
  const looks = {}, lookOf = (kind) => looks[kind] || (looks[kind] = slideLook(o, kind));
  // the title of the user's file: in its own letters, smaller where it would not fit
  const titleFit = (text, M, box, most) => slFit([{ runs: [{ t: M.titleLook.upper ? text.toUpperCase() : text, b: M.titleLook.bold }] }], box, Math.round(most), M.titleLook.font);
  // the list's own title slide, where it is in the list; without one (or not on the screen): the name of the list, at the start
  const ownTitle = list.items.find((it) => it.title && onScreen(it));
  if (o.title && !ownTitle) push(slTitleSlide(list.name || "Outline", "", lookOf("title"), o, font));
  // units: verses, paragraphs, or parts of them (with a letter: always on a slide of their own), a: in the first language, b: in
  // the other one; most: at most so many on a slide
  const fill = (kind, units, most, refOf, flow, row) => {
    const L = lookOf(kind), T = L.two, least = Math.round(o.size * SL_LEAST);
    const paras = (some) => {
      const a = some.flatMap((u) => u.a), b = some.flatMap((u) => u.b), many = Math.max(a.length, b.length) > 1;
      return [a, b].map((side) => {
        const all = side.map((u) => ({ bullet: flow === "bullets", runs: o.nums && many && u.n !== undefined ? [{ t: `${u.n}${u.letter || ""}`, num: true, b: true }, { t: " " }, ...u.runs] : u.runs }));
        return flow === "on" && all.length ? [{ runs: all.flatMap((p, k) => (k ? [{ t: " " }, ...p.runs] : p.runs)) }] : all;
      });
    };
    const fit = ([p, q]) => (q.length ? Math.min(slFit(p, T.body, o.size, font), slFit(q, T.body2, o.size, font)) : slFit(p, L.body, o.size, font));
    // the references on one line, in both languages the same size
    const refFit = (size, all) => { while (size > 11 && all.some(([text, box]) => text && box && slLines([{ t: text, b: true }], size, box[2] * 0.98, font) > 1)) size--; return size; };
    // a verse that is too long even in small letters goes on on the next slide
    units = units.flatMap((u) => {
      if (u.a.length > 1 || u.b.length > 1) return [u];  // these stay together, in smaller letters
      for (let parts = 1; parts <= 26; parts++) {
        const cut = parts > 1 ? cutUnit(u, parts, row, (k) => (u.letter || "") + (u.letter ? k + 1 : "abcdefghijklmnopqrstuvwxyz"[k])) : [u];
        if (parts === 26 || cut.every((x) => fit(paras([x])) >= least)) return cut.length < 2 ? [u] : cut;
      }
      return [u];
    });
    for (let i = 0; i < units.length;) {
      let k = 1, count = units[i].a.length;
      const goal = most === Infinity ? o.size : least;
      while (i + k < units.length && count + units[i + k].a.length <= most && !units[i].letter && !units[i + k].letter && fit(paras(units.slice(i, i + k + 1))) >= goal) count += units[i + k++].a.length;
      const some = units.slice(i, i + k), both = paras(some), [p, q] = both, M = L.model, own = !(M && M.fields), ref = refOf ? refOf(some.flatMap((u) => u.a), 0) : "";
      const s = { kind, ref, paras: p, size: fit(both), refSize: own ? refFit(L.refSize, [[ref, L.ref]]) : L.refSize };
      if (!own && ref) s.titleSize = titleFit(ref, M, M.titleBox, M.titleLook.size);
      if (q.length) {
        s.two = { ref: refOf(some.flatMap((u) => u.b), 1), paras: q, lang: SL_LANGS[o.second] };
        s.refSize = refFit(T.refSize, [[s.two.ref, T.ref2], [own ? ref : "", T.ref]]);
      }
      push(s);
      i += k;
    }
  };
  const cutUnit = (u, parts, row, letter) => slCutBoth(u.a[0].runs, u.b.length ? u.b[0].runs : null, parts, row).map(([a, b], k) =>
    ({ a: [{ ...u.a[0], runs: a, letter: letter(k) }], b: b ? [{ ...u.b[0], runs: b, letter: letter(k) }] : [], letter: letter(k) }));
  for (const it of list.items) {
    if (it.title) {
      const h = titleHead(it), more = noteToScreen(it.text);
      const name = h.name.trim(), foot = name && o.when !== "under" ? h.when : "";
      if (o.title && it === ownTitle) push(slTitleSlide(name || h.when || more, [name && !foot && h.when, (name || h.when) && more].filter(Boolean).join("\n"), lookOf("title"), o, font, foot));
      else say(more);
      continue;
    }
    if (it.pic) {
      if (onScreen(it) && slPics.has(it.pic)) push({ kind: "picture", ref: "", paras: [], id: it.pic, pic: slPics.get(it.pic), name: picName(it) });
      else if (onScreen(it)) missing.add(picName(it));
      if (it.note) say(noteText(it.note));
      continue;
    }
    if (isNote(it)) {
      if (!onScreen(it)) { say(noteText(it.text)); continue; }
      const { text, fmt } = noteScreen(it.text);  // a note that is shown on the screen: a slide of its own
      const segs = fmt ? fmtSegments(fmt.units[1]) : [[text, false, false, false, null, null]], lines = [[]];
      for (const r of slRuns(segs, o)) r.t.split("\n").forEach((t, k) => { if (k) lines.push([]); if (t) lines[lines.length - 1].push({ ...r, t }); });
      fill("bible", lines.filter((l) => l.length).map((runs) => ({ a: [{ runs }], b: [] })), Infinity, null, "lines");
      continue;
    }
    if (it.study) { say(it.note ? `${itemLabel(it)}\n${noteText(it.note)}` : ""); continue; }
    const [one, other] = slBoth(it, o), { src, paras } = one, sermon = it.kind === "sermon", first = slides.length;
    if (!paras || !paras.length) { missing.add(sermon ? it.code : itemLabel(it)); say(it.note ? noteText(it.note) : ""); continue; }
    const row = other && wordRows(slSrcLang(src), slSrcLang(other.src));
    const units = slPairs(it, one, other).flatMap(({ a, b }) => {
      const verse = (from) => ([n, t, key]) => ({ runs: slRuns(fmtFor(it, from, key, t, true) || [[t]], o), n, key });
      const u = { a: a.map(verse(src)), b: b.map(verse(other && other.src)) }, count = Math.max(...[...a, ...b].map(([, t]) => slWords(t).length));
      const parts = sermon && o.words && count > o.words * 1.25 ? Math.max(2, Math.ceil(count / o.words)) : 1;  // as the laptop does
      return parts < 2 ? [u] : cutUnit(u, parts, row, (k) => "abcdefghijklmnopqrstuvwxyz"[k] || "·");
    });
    const refOf = (some, which) => {
      const { src } = which ? other : one;
      const a = some[0], b = some[some.length - 1], end = (u) => `${u.key.split(":").pop()}${u.letter || ""}`;
      if (sermon) return `${it.code} ¶${end(a) === end(b) ? end(a) : `${end(a)}-${end(b)}`}  ${sermonTitle(it.code, src)}`.trim();
      const c1 = a.key.split(":")[0], c2 = b.key.split(":")[0], lang = (BIBLES.find((x) => x.id === src) || {}).lang;
      return `${bookName(it.b, lang)} ${c1}:${end(a)}${end(a) === end(b) && c1 === c2 ? "" : `-${c1 === c2 ? "" : `${c2}:`}${end(b)}`}  ·  ${src}`;
    };
    fill(sermon ? "sermon" : "bible", units, o.per === "fit" ? Infinity : +o.per, refOf, o.flow, row);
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
function slParas(s, look, lang, plain, paras = s.paras) {
  return paras.map((p, k) => {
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
const slFoot = (p) => p.replaceAll("<a:p>", '<a:p><a:pPr algn="r"/>');
const slPlain = (text, lang, more = "") => String(text).split("\n").map((l) => `<a:p>${l ? `<a:r><a:rPr lang="${lang}"${more} dirty="0"/><a:t>${slText(l)}</a:t></a:r>` : `<a:endParaRPr lang="${lang}" dirty="0"/>`}</a:p>`).join("");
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
const slidesFile = (files, list) => new File([zipFiles(files)], `${exportName(list, "Slides")}.pptx`, { type: `${SL_CT}.presentationml.presentation` });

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
  const twice = slides.some((s) => s.two), layouts = twice ? [1, 2, 3, 4, 5] : [1, 2, 3];
  if (twice) {
    const both = (look) => {
      const T = look.two, anchor = o.ref === "bottom" ? "b" : "t", ref = (id, name, ph, box) => (box ? slShape(id, name, ph, empty(name), geom(box), bodyPr(anchor), lvl(T.refSize, look, true)) : "");
      return ref(2, "Reference", 'type="title"', T.ref) + slShape(3, "Text", 'sz="half" idx="1"', empty("Text"), geom(T.body), bodyPr(T.anchor), lvl(o.size, look, false)) +
        ref(4, "Reference 2", 'type="body" sz="quarter" idx="10"', T.ref2) + slShape(5, "Text 2", 'sz="half" idx="11"', empty("Text"), geom(T.body2), bodyPr(T.anchor), lvl(o.size, look, false));
    };
    layout(4, "Bible, two languages", "cust", "bible", both);
    layout(5, "Sermon, two languages", "cust", "sermon", both);
  }
  const style = (size, b) => `<a:lvl1pPr marL="0" indent="0" algn="${algn}" defTabSz="914400" rtl="0" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:buNone/><a:defRPr sz="${size * 100}" b="${b}" kern="1200"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl1pPr>`;
  files["ppt/slideMasters/slideMaster1.xml"] = `${SL_HEAD}<p:sldMaster ${SL_NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>${slTree(
    slShape(2, "Reference", 'type="title"', empty("Reference"), geom(L.ref || [L.box[0], L.box[1], L.box[2], 30]), bodyPr("t")) + slShape(3, "Text", 'type="body" idx="1"', empty("Text"), geom(L.body), bodyPr("ctr")))}</p:cSld>` +
    `<p:clrMap ${map} accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>` +
    `<p:sldLayoutIdLst>${layouts.map((n) => `<p:sldLayoutId id="${2147483648 + n}" r:id="rId${n}"/>`).join("")}</p:sldLayoutIdLst>` +
    `<p:txStyles><p:titleStyle>${style(L.refSize, 1)}</p:titleStyle><p:bodyStyle>${style(o.size, 0)}</p:bodyStyle><p:otherStyle>${style(18, 0)}</p:otherStyle></p:txStyles></p:sldMaster>`;
  files["ppt/slideMasters/_rels/slideMaster1.xml.rels"] = relsXml([...layouts.map((n) => [`rId${n}`, "slideLayout", `../slideLayouts/slideLayout${n}.xml`]), ["rId9", "theme", "../theme/theme1.xml"]]);
  files["ppt/theme/theme1.xml"] = slTheme("Bible Present", ...theme, o.font);

  const over = [["ppt/presentation.xml", "presentation.main"], ["ppt/slideMasters/slideMaster1.xml", "slideMaster"], ...layouts.map((n) => [`ppt/slideLayouts/slideLayout${n}.xml`, "slideLayout"])];
  const withNotes = slides.some((s) => s.notes), rels = [["rId1", "slideMaster", "slideMasters/slideMaster1.xml"]];
  slides.forEach((s, i) => {
    if (s.kind === "picture") {
      const n = i + 1;
      files[`ppt/media/${slPicFile(s)}`] = s.pic.bytes;
      files[`ppt/slides/slide${n}.xml`] = slSlideXml(slPicture(s, L.W, L.H, "rId3"));
      files[`ppt/slides/_rels/slide${n}.xml.rels`] = relsXml([["rId1", "slideLayout", "../slideLayouts/slideLayout2.xml"], ["rId3", "image", `../media/${slPicFile(s)}`], ...(s.notes ? [["rId2", "notesSlide", `../notesSlides/notesSlide${n}.xml`]] : [])]);
      over.push([`ppt/slides/slide${n}.xml`, "slide"]);
      rels.push([`rId${n + 1}`, "slide", `slides/slide${n}.xml`]);
      if (s.notes) slAddNotes(files, over, n, s.notes, lang);
      return;
    }
    const look = lookOf(s.kind), n = i + 1, title = s.kind === "title", two = s.two, usual = two ? look.two.refSize : look.refSize;
    const ref = (text, lang) => slPlain(text, lang, s.refSize && s.refSize !== usual ? ` sz="${s.refSize * 100}"` : "");
    files[`ppt/slides/slide${n}.xml`] = slSlideXml(title ? slShape(2, "Title", 'type="ctrTitle"', slPlain(s.ref, lang, s.titleSize ? ` sz="${s.titleSize * 100}"` : ""), s.sub ? geom(s.at) : "", s.sub ? bodyPr("b") : "<a:bodyPr/>") +
        (s.sub ? slShape(3, "Text", "", slPlain(s.sub, lang), geom(s.subAt), bodyPr("t"), lvl(s.subSize, look, false)).replace('<p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph /></p:nvPr>', '<p:cNvSpPr txBox="1"/><p:nvPr/>') : "") +
        (s.foot ? slShape(4, "Date and place", "", slFoot(slPlain(s.foot, lang)), geom(s.footAt), bodyPr("ctr"), lvl(s.footSize, look, false)).replace('<p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph /></p:nvPr>', '<p:cNvSpPr txBox="1"/><p:nvPr/>') : "")
      : (o.ref !== "none" && s.ref ? slShape(2, "Reference", 'type="title"', ref(s.ref, lang)) : "") + slShape(3, "Text", two ? 'sz="half" idx="1"' : 'idx="1"', slParas(s, look, lang)) +
        (two ? (o.ref !== "none" && two.ref ? slShape(4, "Reference 2", 'type="body" sz="quarter" idx="10"', ref(two.ref, two.lang)) : "") + slShape(5, "Text 2", 'sz="half" idx="11"', slParas(s, look, two.lang, false, two.paras)) : ""));
    files[`ppt/slides/_rels/slide${n}.xml.rels`] = relsXml([["rId1", "slideLayout", `../slideLayouts/slideLayout${title ? 1 : (s.kind === "sermon" ? 3 : 2) + (two ? 2 : 0)}.xml`], ...(s.notes ? [["rId2", "notesSlide", `../notesSlides/notesSlide${n}.xml`]] : [])]);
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

const slXml = (node) => new XMLSerializer().serializeToString(node);
const slKid = (node, ...names) => (node ? [...node.children].find((x) => names.includes(x.localName)) : null) || null;
/** The colours of a slide: scheme (role → hex) through its colour map. color(): [r, g, b, alpha] of a colour in the file. */
function slColors(scheme, map) {
  const hex = (h) => [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)), role = (name) => scheme[map[name] || name] || "000000";
  const NAMED = { black: "000000", white: "FFFFFF", red: "FF0000", green: "008000", blue: "0000FF", yellow: "FFFF00", gray: "808080", grey: "808080" };
  const color = (el, ph = null) => {
    const v = el && el.getAttribute("val");
    let c = !el ? null : el.localName === "srgbClr" ? hex(v) : el.localName === "sysClr" ? hex(el.getAttribute("lastClr") || (v === "window" ? "FFFFFF" : "000000"))
      : el.localName === "schemeClr" ? (v === "phClr" ? ph && ph.slice(0, 3) : hex(role(v))) : el.localName === "prstClr" ? hex(NAMED[v] || "808080") : null, a = 1;
    if (!c) return null;
    for (const m of el.children) {
      const f = Number(m.getAttribute("val")) / 100000, name = m.localName;
      if (/^(lumMod|lumOff|satMod|satOff|hueMod|hueOff)$/.test(name)) {
        let [r, g, b] = c.map((x) => x / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
        let h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
        if (name === "lumMod") l *= f; else if (name === "lumOff") l += f; else if (name === "satMod") s *= f; else if (name === "satOff") s += f; else h = (((name === "hueMod" ? h * f : h + (f * 100000) / 3600000) % 6) + 6) % 6;
        l = Math.min(1, Math.max(0, l)); s = Math.min(1, Math.max(0, s));
        const C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs((h % 2) - 1)), z = l - C / 2;
        c = [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][Math.min(5, Math.floor(h))].map((x) => (x + z) * 255);
      } else if (name === "shade") c = c.map((x) => 255 * ((x / 255) ** 2.2 * f) ** (1 / 2.2));
      else if (name === "tint") c = c.map((x) => 255 * ((x / 255) ** 2.2 * f + 1 - f) ** (1 / 2.2));
      else if (name === "alpha") a = f;
    }
    return [...c.map((x) => Math.round(Math.min(255, Math.max(0, x)))), a];
  };
  return { color, role };
}

/* A PowerPoint file as a model. In many files the design is not in the layouts but on the slides themselves (a photo, a panel,
   other colours), so a slide can be the model as well as a layout: what makes its look stays, its text and content go.
   A model: {key, name, slide, title, body: places on the slide, fields: title and text each have a place; else area: one place for both}. */
async function readTemplate(name, bytes) {
  const files = await unzip(bytes), root = slRels(files, "").find((r) => r.type === "officeDocument"), main = root && root.target;
  if (Object.keys(files).some((f) => /\.iwa$|(^|\/)Index\.zip$/.test(f))) throw Object.assign(new Error("Keynote file"), { keynote: true });
  if (!main || !files[main] || !/presentation/i.test(main)) throw new Error("This is not a PowerPoint file (.pptx).");
  const docs = new Map(), docOf = (part) => { if (!docs.has(part)) docs.set(part, files[part] ? slParse(files[part]) : null); return docs.get(part); };
  const rel = (part, type) => (slRels(files, part).find((r) => r.type === type) || {}).target;
  const pres = docOf(main), sz = slTags(pres, "sldSz")[0], mrel = slRels(files, main).find((r) => r.type === "slideMaster");
  if (!sz || !mrel) throw new Error("This PowerPoint file has no slide master.");
  const W = sz.getAttribute("cx") / SL_EMU, H = sz.getAttribute("cy") / SL_EMU;
  const tree = (doc) => [...(slTags(doc, "spTree")[0] || { children: [] }).children];
  const boxOf = (node) => { const x = slTags(node, "xfrm")[0], off = x && slKid(x, "off"), ext = x && slKid(x, "ext"); return off && ext ? [off.getAttribute("x"), off.getAttribute("y"), ext.getAttribute("cx"), ext.getAttribute("cy")].map((v) => v / SL_EMU) : null; };
  const phOf = (node) => {
    const p = /^(sp|pic|graphicFrame)$/.test(node.localName) && slTags(node, "ph")[0];
    return p ? { type: p.getAttribute("type") || "obj", idx: p.getAttribute("idx") || "0", hasIdx: p.hasAttribute("idx"), hasType: p.hasAttribute("type") } : null;
  };
  const places = (doc) => tree(doc).map((node) => ({ node, ph: phOf(node), box: boxOf(node) })).filter((p) => p.ph);
  const isTitle = (ph) => ph.type === "title" || ph.type === "ctrTitle", isText = (node) => slTags(node, "t").some((t) => t.textContent.trim());
  const schemeOf = (doc) => { const c = doc && slTags(doc, "clrScheme")[0], out = {}; for (const x of c ? c.children : []) { const v = x.firstElementChild; out[x.localName] = ((v && (v.getAttribute("lastClr") || v.getAttribute("val"))) || "000000").toUpperCase(); } return c && out; };
  const inset = ([x, y, w, h]) => [x + 7.2, y + 3.6, Math.max(40, w - 14.4), Math.max(20, h - 7.2)];
  const union = (all) => { const x = Math.min(...all.map((b) => b[0])), y = Math.min(...all.map((b) => b[1])); return [x, y, Math.max(...all.map((b) => b[0] + b[2])) - x, Math.max(...all.map((b) => b[1] + b[3])) - y]; };
  const overlap = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));

  const model = (part, slide) => {
    const doc = docOf(part), layout = slide ? rel(part, "slideLayout") : part, ldoc = docOf(layout), master = ldoc && rel(layout, "slideMaster"), mdoc = docOf(master);
    if (!doc || !ldoc || !mdoc) return null;
    const theme = rel(master, "theme"), tdoc = docOf(theme), own = slide ? places(doc) : [], lay = places(ldoc), mas = places(mdoc);
    const over = (slide && rel(part, "themeOverride")) || rel(layout, "themeOverride"), scheme = (over && schemeOf(docOf(over))) || schemeOf(tdoc) || {};
    const map = {};
    for (const x of [slTags(mdoc, "clrMap")[0], slTags(ldoc, "overrideClrMapping")[0], slide && slTags(doc, "overrideClrMapping")[0]]) if (x) for (const a of x.attributes) map[a.name] = a.value;
    // a place on the slide, with the same one in its layout and master: what one doesn't say, the next does
    const chain = (p) => {
      const l = slide ? lay.find((x) => (isTitle(p.ph) ? isTitle(x.ph) : p.ph.hasIdx && !isTitle(x.ph) && x.ph.idx === p.ph.idx)) || lay.find((x) => x.ph.type === p.ph.type) : p;
      return [slide && p, l, mas.find((x) => (isTitle(p.ph) ? x.ph.type === "title" : x.ph.type === "body"))].filter(Boolean);
    };
    const place = (p) => { const all = chain(p), b = all.find((x) => x.box); return { ph: p.ph, nodes: all.map((x) => x.node), own: own.includes(p) ? p.node : null, box: b ? b.box : isTitle(p.ph) ? [0.07 * W, 0.05 * H, 0.86 * W, 0.18 * H] : [0.07 * W, 0.27 * H, 0.86 * W, 0.6 * H] }; };
    const here = slide ? own : lay, title = here.filter((p) => isTitle(p.ph)).map(place)[0] || null, sub = here.filter((p) => p.ph.type === "subTitle").map(place)[0] || null;
    const bodyIn = (all) => all.filter((p) => /^(obj|body|chart|tbl|dgm|media|clipArt)$/.test(p.ph.type) && p.ph.hasIdx).map(place).sort((a, b) => b.box[2] * b.box[3] - a.box[2] * a.box[3])[0] || null;
    const body = bodyIn(here) || (slide && title && !sub ? bodyIn(lay) : null);  // a slide with a diagram there: the place its layout has
    const M = { key: slide ? `s${slide}` : `l:${(slTags(doc, "cSld")[0] || doc.documentElement).getAttribute("name") || part}`, slide: !!slide, part, layout, master, theme, over, type: ldoc.documentElement.getAttribute("type"), title, body, ownBody: !!(body && body.own), colors: slColors(scheme, map), tdoc, mdoc };
    M.name = slide ? `Slide ${slide}${title && isText(title.own) ? `: ${title.own.textContent.trim().replace(/\s+/g, " ").slice(0, 32)}` : ""}` : `Layout: ${M.key.slice(2)}`;
    if (!slide && !body && !title) return null;
    const under = title && [title.box[0], title.box[1] + title.box[3], title.box[2], 0.93 * H - title.box[1] - title.box[3]];
    if (title && body) { M.fields = true; M.text = inset(body.box); }
    else if (title && !sub && under[3] > 0.35 * H) { M.fields = true; M.text = inset(under); }
    else {
      const loose = slide && !title && !sub && !body ? tree(doc).filter((n) => n.localName === "sp" && !phOf(n) && isText(n)).map(boxOf).filter(Boolean) : [];
      const all = body ? [body.box] : [title, sub].filter(Boolean).map((p) => p.box).concat(loose), area = all.length ? union(all) : null;
      if (area && area[2] * area[3] > 0.12 * W * H) M.area = inset(area);  // else: found on the picture of the slide
    }
    if (title) M.titleBox = inset(title.box);
    // the slide without its text and content
    if (slide) {
      const frame = doc.cloneNode(true), sp = slTags(frame, "spTree")[0], taken = M.fields ? [title.box, M.text] : M.area ? [M.area] : [];
      let id = 1;
      for (const n of [...sp.children].slice(2)) {
        const ph = phOf(n), box = boxOf(n), text = isText(n);
        const keep = ph ? /^(sldNum|ftr|dt)$/.test(ph.type) || (n.localName === "pic" && ph.type === "pic")
          : n.localName === "pic" || n.localName === "cxnSp" || (/^(sp|grpSp)$/.test(n.localName) && !slTags(n, "graphicFrame").length && (!text || (box && !taken.some((t) => overlap(t, box) > 0.1 * box[2] * box[3]))));
        if (keep) continue;
        const spPr = n.localName === "sp" && !ph && slKid(n, "spPr"), tx = spPr && slKid(spPr, "solidFill", "gradFill", "blipFill") && slKid(n, "txBody");
        if (!tx) { n.remove(); continue; }
        for (const p of [...tx.children].filter((c) => c.localName === "p")) p.remove();  // a panel with text in it: the panel stays
        tx.append(frame.createElementNS("http://schemas.openxmlformats.org/drawingml/2006/main", "a:p"));
      }
      for (const n of slTags(sp, "cNvPr")) id = Math.max(id, Number(n.getAttribute("id")) || 0);
      for (const n of [...frame.documentElement.children]) if (/^(timing|extLst)$/.test(n.localName)) n.remove();
      const ext = slKid(slTags(frame, "cSld")[0], "extLst");
      if (ext) ext.remove();
      frame.documentElement.removeAttribute("show");
      M.frame = frame; M.nextId = id + 1;
      // a photo where the text would come: not a slide for text by itself
      M.crowded = !!M.text && [...sp.children].some((n) => { const b = n.localName === "pic" && boxOf(n); return b && b[2] * b[3] < 0.85 * W * H && overlap(b, M.text) > 0.15 * M.text[2] * M.text[3]; });
    }
    const shows = (d) => d.documentElement.getAttribute("showMasterSp") !== "0";
    M.layers = [...(shows(ldoc) && (!slide || shows(doc)) ? [[master, mdoc]] : []), ...(!slide || shows(doc) ? [[layout, ldoc]] : []), ...(slide ? [[part, M.frame]] : [])];
    M.back = [...(slide ? [[part, doc]] : []), [layout, ldoc], [master, mdoc]].find(([, d]) => slTags(d, "bg")[0]) || null;
    return M;
  };
  const relOf = new Map(slRels(files, main).map((r) => [r.id, r.target]));
  const listed = slTags(pres, "sldIdLst")[0];  // (sections list the slides once more)
  const slides = [...(listed ? listed.children : [])].slice(0, 30).map((x) => relOf.get(x.getAttributeNS(SL_REL, "id"))).map((part, i) => part && model(part, i + 1)).filter(Boolean);
  const all = slRels(files, mrel.target).filter((r) => r.type === "slideLayout" && files[r.target]).map((r) => model(r.target, 0)).filter(Boolean);
  const size = (m) => m.text[2] * m.text[3], usable = all.filter((m) => m.fields && m.body && m.type !== "title").sort((a, b) => (b.type === "obj") - (a.type === "obj") || size(b) - size(a));
  const decor = (m) => tree(m.frame).length > 2 || slTags(m.frame, "bg").length, isFirst = (m) => m.title && (m.type === "title" || m.title.ph.type === "ctrTitle");
  const good = (m) => m.fields && m.body && !isFirst(m) && !m.crowded, rest = slides.slice(1);
  const text = rest.find((m) => good(m) && m.ownBody) || rest.find(good) || slides.find((m) => good(m) && m.ownBody) || (slides.length === 1 && decor(slides[0]) && slides[0]) || usable[0] || all.find((m) => m.fields) || slides[0] || all[0];
  if (!text) throw new Error("This PowerPoint file has no layout with a title and text.");
  const first = slides.find(isFirst) || (slides[0] && slides[0] !== text && slides[0].title && slides[0]) || all.find(isFirst) || all.find((m) => m.title && /^layout: title( slide)?( \d+)?$/i.test(m.name)) || text;
  return { name, files, main, W, H, text, first, models: [...new Set([...slides, ...usable, ...all.filter(isFirst), text, first])] };
}
/** The user's PowerPoint file with the models chosen in it. */
const slTemplate = (o) => {
  const T = slFiles.template, find = (key, other) => T.models.find((m) => m.key === key) || other;
  return o.tpl || (T && { ...T, text: find(o.layout, T.text), first: find(o.first, T.first) });
};

/** How a model looks: drawn once, for the preview and to see which letters can be read there. Sets scene, letters, look and titleLook.
    wide: only drawn, so many pixels wide (the canvas). */
async function slPaint(T, M, wide = 0) {
  if (M.scene && !wide) return;
  const c = el("canvas"), k = (wide || 960) / T.W, g = c.getContext("2d", { willReadFrequently: true });
  c.width = wide || 960; c.height = Math.round(T.H * k);
  g.scale(k, k); g.fillStyle = "#fff"; g.fillRect(0, 0, T.W, T.H);
  const css = (x) => (x ? `rgba(${x[0]},${x[1]},${x[2]},${x[3] ?? 1})` : "transparent"), color = (fill, ph) => M.colors.color(fill && fill.firstElementChild, ph);
  const picture = async (part, blip) => {
    const id = blip && blip.getAttributeNS(SL_REL, "embed"), r = id && slRels(T.files, part).find((x) => x.id === id), bytes = r && T.files[r.target];
    if (!bytes) return null;
    const url = URL.createObjectURL(new Blob([bytes], { type: { png: "image/png", svg: "image/svg+xml", gif: "image/gif" }[r.target.split(".").pop().toLowerCase()] || "image/jpeg" })), img = new Image();
    try { img.src = url; await img.decode(); return img; } catch { return null; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  };
  // what PowerPoint does with the colours of a picture: between two colours (many designs do that with a grey picture), lighter, grey
  const recolor = (img, blip) => {
    const duo = img && slKid(blip, "duotone"), lum = img && slKid(blip, "lum"), grey = img && slKid(blip, "grayscl");
    if (!duo && !lum && !grey) return img;
    const c = el("canvas"), f = Math.min(1, (wide || 1200) / Math.max(img.naturalWidth, img.naturalHeight, 1)), x = c.getContext("2d", { willReadFrequently: true });
    c.width = Math.max(1, Math.round(img.naturalWidth * f)); c.height = Math.max(1, Math.round(img.naturalHeight * f)); c.was = img.naturalWidth;
    x.drawImage(img, 0, 0, c.width, c.height);
    const data = x.getImageData(0, 0, c.width, c.height), d = data.data, two = duo && [...duo.children].map((e) => M.colors.color(e, recolor.ph) || [0, 0, 0]);
    const by = (n) => (lum ? Number(lum.getAttribute(n)) || 0 : 0) / 100000, bright = by("bright"), contrast = by("contrast");
    for (let i = 0; i < d.length; i += 4) {
      if (duo || grey) { const v = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; for (let k = 0; k < 3; k++) d[i + k] = two && two[1] ? two[0][k] + (two[1][k] - two[0][k]) * v : v * 255; }
      if (lum) for (let k = 0; k < 3; k++) { const v = (d[i + k] / 255 - 0.5) * (1 + contrast) + 0.5; d[i + k] = 255 * (bright < 0 ? v * (1 + bright) : v * (1 - bright) + bright); }
    }
    x.putImageData(data, 0, 0);
    return c;
  };
  const FILLS = ["solidFill", "gradFill", "blipFill", "pattFill", "noFill", "grpFill"];
  const paint = async (fill, part, path, [x, y, w, h], ph) => {
    if (!fill || fill.localName === "noFill") return;
    recolor.ph = ph;  // the colour the background was given
    if (fill.localName === "blipFill") {
      const blip = slKid(fill, "blip"), img = recolor(await picture(part, blip), blip), tile = slKid(fill, "tile"), src = slKid(fill, "srcRect"), cut = (n) => (src ? Number(src.getAttribute(n)) || 0 : 0) / 100000, fade = blip && slKid(blip, "alphaModFix");
      if (!img) { M.unsure = true; return; }
      if (tile) {
        const t = (n, other) => Number(tile.getAttribute(n) || other), pattern = g.createPattern(img, "repeat"), wide = img.naturalWidth || img.width;
        pattern.setTransform(new DOMMatrix().translate(x + t("tx", 0) / SL_EMU, y + t("ty", 0) / SL_EMU).scale(0.75 * t("sx", 100000) / 100000 * (img.was || wide) / wide, 0.75 * t("sy", 100000) / 100000 * (img.was || wide) / wide));
        g.save(); g.globalAlpha = fade ? Number(fade.getAttribute("amt")) / 100000 : 1; g.fillStyle = pattern; g.fill(path, "evenodd"); g.restore();
        return;
      }
      const fw = w / Math.max(0.01, 1 - cut("l") - cut("r")), fh = h / Math.max(0.01, 1 - cut("t") - cut("b"));
      g.save(); g.clip(path); g.globalAlpha = fade ? Number(fade.getAttribute("amt")) / 100000 : 1;
      g.drawImage(img, x - cut("l") * fw, y - cut("t") * fh, fw, fh); g.restore();
      return;
    }
    if (fill.localName === "gradFill") {
      const stops = slTags(fill, "gs").map((s) => [Number(s.getAttribute("pos")) / 100000, M.colors.color(s.firstElementChild, ph)]).filter((s) => s[1]).sort((a, b) => a[0] - b[0]);
      if (!stops.length) return;
      const lin = slKid(fill, "lin"), a = ((lin ? Number(lin.getAttribute("ang")) : 5400000) / 60000) * Math.PI / 180, r = Math.abs(Math.cos(a)) * w / 2 + Math.abs(Math.sin(a)) * h / 2, mx = x + w / 2, my = y + h / 2;
      const grad = slKid(fill, "path") ? g.createRadialGradient(mx, my, 0, mx, my, Math.hypot(w, h) / 2) : g.createLinearGradient(mx - Math.cos(a) * r, my - Math.sin(a) * r, mx + Math.cos(a) * r, my + Math.sin(a) * r);
      for (const [p, v] of stops) grad.addColorStop(Math.min(1, Math.max(0, p)), css(v));
      g.fillStyle = grad;
    } else g.fillStyle = css(fill.localName === "pattFill" ? color(slKid(fill, "bgClr"), ph) : color(fill, ph));
    g.fill(path, "evenodd");
  };
  const outline = (spPr, [x, y, w, h]) => {
    const p = new Path2D(), prst = slKid(spPr, "prstGeom"), cust = slKid(spPr, "custGeom"), kind = prst && prst.getAttribute("prst");
    if (cust) {
      const N = { l: 0, t: 0, w, h, r: w, b: h, hc: w / 2, vc: h / 2 };
      for (const q of slTags(cust, "path")) {
        const pw = Number(q.getAttribute("w")) || 0, phh = Number(q.getAttribute("h")) || 0, fx = pw ? w / pw : 1 / SL_EMU, fy = phh ? h / phh : 1 / SL_EMU;
        const num = (v, f) => (/^-?\d+$/.test(v) ? Number(v) * f : v in N ? N[v] : NaN), pts = (n) => slTags(n, "pt").map((t) => [x + num(t.getAttribute("x"), fx), y + num(t.getAttribute("y"), fy)]);
        let at = [x, y];
        for (const s of q.children) {
          const v = pts(s);
          if (v.flat().some(Number.isNaN)) return null;
          if (s.localName === "moveTo") p.moveTo(...v[0]);
          else if (s.localName === "lnTo") p.lineTo(...v[0]);
          else if (s.localName === "cubicBezTo") p.bezierCurveTo(...v[0], ...v[1], ...v[2]);
          else if (s.localName === "quadBezTo") p.quadraticCurveTo(...v[0], ...v[1]);
          else if (s.localName === "close") p.closePath();
          else if (s.localName === "arcTo") {
            const [rx, ry] = [num(s.getAttribute("wR"), fx), num(s.getAttribute("hR"), fy)], [a, d] = ["stAng", "swAng"].map((n) => (Number(s.getAttribute(n)) / 60000) * Math.PI / 180);
            if ([rx, ry, a, d].some(Number.isNaN)) return null;
            const cx = at[0] - rx * Math.cos(a), cy = at[1] - ry * Math.sin(a);
            p.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), 0, a, a + d, d < 0);
            at = [cx + rx * Math.cos(a + d), cy + ry * Math.sin(a + d)];
          }
          if (v.length) at = v[v.length - 1];
        }
      }
      return p;
    }
    const line = (...v) => { v.forEach(([a, b], i) => p[i ? "lineTo" : "moveTo"](x + a * w, y + b * h)); };
    if (kind === "ellipse") p.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7);
    else if (/^line$|Connector/.test(kind || "")) line([0, 0], [1, 1]);
    else if (kind === "triangle") { line([0.5, 0], [1, 1], [0, 1]); p.closePath(); }
    else if (kind === "rtTriangle") { line([0, 0], [1, 1], [0, 1]); p.closePath(); }
    else if (kind === "roundRect") {
      const adj = slTags(prst, "gd")[0], r = Math.min(w, h) * Math.min(0.5, adj ? Number(adj.getAttribute("fmla").replace(/\D+/, "")) / 100000 : 0.16667);
      p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath();
    } else p.rect(x, y, w, h);
    return p;
  };
  const shapes = async (nodes, part, at, group, isSlide) => {
    for (const n of nodes) {
      const kind = n.localName, spPr = slKid(n, "spPr", "grpSpPr"), x = spPr && slKid(spPr, "xfrm");
      if (!/^(sp|pic|cxnSp|grpSp)$/.test(kind)) continue;
      const ph = kind !== "grpSp" && slTags(n, "ph")[0];
      if (ph && !(isSlide && kind === "pic")) continue;  // a place for text shows nothing by itself
      const v = (name) => { const e = x && slKid(x, name); return e ? ["x", "y", "cx", "cy"].map((a) => Number(e.getAttribute(a)) || 0) : [0, 0, 0, 0]; };
      let box;
      if (x) { const o = v("off"), e = v("ext"); box = at([o[0] / SL_EMU, o[1] / SL_EMU, e[2] / SL_EMU, e[3] / SL_EMU]); } else if (ph) {
        const l = slTags(slParse(T.files[M.layout]), "ph").find((q) => q.getAttribute("idx") === ph.getAttribute("idx")), sp = l && l.closest("sp, pic"), lx = sp && slTags(sp, "xfrm")[0];
        if (!lx) continue;
        const o = slKid(lx, "off"), e = slKid(lx, "ext"); box = [o.getAttribute("x"), o.getAttribute("y"), e.getAttribute("cx"), e.getAttribute("cy")].map((q) => q / SL_EMU);
      } else if (kind !== "grpSp") continue;
      const style = slKid(n, "style"), ref = (name) => { const r = style && slKid(style, name); return r && Number(r.getAttribute("idx")) ? M.colors.color(r.firstElementChild) : null; };
      let fill = kind === "pic" ? slKid(n, "blipFill") : slKid(spPr, ...FILLS);
      if (fill && fill.localName === "grpFill") fill = group;
      g.save();
      const rot = x ? Number(x.getAttribute("rot")) || 0 : 0, fh = x && x.getAttribute("flipH") === "1", fv = x && x.getAttribute("flipV") === "1";
      if (rot || fh || fv) { const [mx, my] = [box[0] + box[2] / 2, box[1] + box[3] / 2]; g.translate(mx, my); g.rotate((rot / 60000) * Math.PI / 180); g.scale(fh ? -1 : 1, fv ? -1 : 1); g.translate(-mx, -my); }
      if (kind === "grpSp") {
        const co = v("chOff"), ce = v("chExt");
        const inner = !x || !ce[2] || !ce[3] ? at : ([a, b, cw, chh]) => { const sx = box[2] / (ce[2] / SL_EMU), sy = box[3] / (ce[3] / SL_EMU); return [box[0] + (a - co[0] / SL_EMU) * sx, box[1] + (b - co[1] / SL_EMU) * sy, cw * sx, chh * sy]; };
        await shapes([...n.children], part, inner, fill || group, isSlide);
      } else {
        const path = outline(spPr, box), ln = slKid(spPr, "ln"), lf = ln && slKid(ln, "solidFill", "noFill");
        if (path) {
          if (kind !== "cxnSp") { if (fill) await paint(fill, part, path, box); else if (ref("fillRef")) { g.fillStyle = css(ref("fillRef")); g.fill(path, "evenodd"); } }
          const stroke = lf ? (lf.localName === "solidFill" ? color(lf) : null) : kind === "cxnSp" ? ref("lnRef") : null;
          if (stroke) { g.strokeStyle = css(stroke); g.lineWidth = Math.max(0.5, (Number(ln && ln.getAttribute("w")) || 9525) / SL_EMU); g.stroke(path); }
        }
      }
      g.restore();
    }
  };
  try {
  if (M.back) {
    const [part, doc] = M.back, bg = slTags(doc, "bg")[0], pr = slKid(bg, "bgPr"), r = slKid(bg, "bgRef"), whole = [0, 0, T.W, T.H], p = new Path2D(), ph = r && M.colors.color(r.firstElementChild);
    p.rect(...whole);
    const list = r && M.tdoc && slTags(M.tdoc, "bgFillStyleLst")[0], idx = r ? Number(r.getAttribute("idx")) : 0, f = pr ? slKid(pr, ...FILLS) : list && idx > 1000 ? list.children[idx - 1001] : null;
    if (f) await paint(f, pr ? part : M.theme, p, whole, ph); else if (ph) { g.fillStyle = css(ph); g.fill(p); }
  }
  for (const [part, doc] of M.layers) await shapes([...slTags(doc, "spTree")[0].children], part, (b) => b, null, M.slide && doc === M.frame);
  } catch (e) { blog(`slides: the design is not drawn completely (${(e && e.message) || e})`); }

  if (wide) return c;
  if (!M.fields && !M.area) {  // nowhere a place for text: the calm part
    const [x, y, w, h] = slFindArea({ canvas: c, w: c.width, h: c.height }, T.W / T.H).at, m = 0.05 * T.H;
    M.area = [x * T.W + m, y * T.H + m, w * T.W - 2 * m, h * T.H - 2 * m];
  }
  const under = ([x, y, w, h]) => {
    const [a, b] = [Math.max(0, Math.round(x * k)), Math.max(0, Math.round(y * k))], d = g.getImageData(a, b, Math.max(1, Math.min(c.width - a, Math.round(w * k))), Math.max(1, Math.min(c.height - b, Math.round(h * k)))).data, s = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) s[j] += d[i + j];
    return s.map((v) => hex2(v / (d.length / 4))).join("").toUpperCase();
  };
  // the letters: what the slide says, else its layout, else the master; other ones where those could not be read
  const fonts = slTags(M.tdoc, "fontScheme")[0], fontOf = (n) => { const v = n && n.getAttribute("typeface"), f = /^\+m[jn]/.test(v || "") && fonts && slTags(slTags(fonts, v[2] === "j" ? "majorFont" : "minorFont")[0], "latin")[0]; return (f ? f.getAttribute("typeface") : v) || "Arial"; };
  const letters = (place, style, box, plain) => {
    const levels = [slTags(M.mdoc, style)[0], ...(place ? [...place.nodes].reverse() : [])].map((n) => n && slTags(n, "lvl1pPr")[0]).filter(Boolean);
    const out = levels.length ? levels[0].cloneNode(true) : slParse('<a:lvl1pPr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:defRPr/></a:lvl1pPr>').documentElement;
    let def = slKid(out, "defRPr");
    if (!def) { def = out.ownerDocument.createElementNS(out.namespaceURI, "a:defRPr"); out.append(def); }
    const put = (node) => { const x = out.ownerDocument.importNode(node, true), old = slKid(def, node.localName), ln = slKid(def, "ln"); if (old) old.replaceWith(x); else if (node.localName !== "latin") { if (ln) ln.after(x); else def.prepend(x); } else { const next = slKid(def, "ea", "cs", "sym", "hlinkClick", "extLst"); if (next) next.before(x); else def.append(x); } };
    const run = place && place.own && slTags(place.own, "rPr")[0], par = place && place.own && slTags(place.own, "pPr").find((p) => p.hasAttribute("algn"));
    for (const l of [...levels.slice(1), ...(par ? [par] : [])]) if (l.hasAttribute("algn")) out.setAttribute("algn", l.getAttribute("algn"));
    for (const d of [...levels.slice(1).map((l) => slKid(l, "defRPr")), run].filter(Boolean)) {
      for (const a of ["sz", "b", "i", "cap"]) if (d.hasAttribute(a)) def.setAttribute(a, d.getAttribute(a));
      const f = slKid(d, "solidFill", "gradFill", "blipFill"), l = slKid(d, "latin");
      if (f) for (const old of [...def.children].filter((x) => x !== f && /^(solid|grad|blip|patt)Fill$/.test(x.localName))) old.remove();
      if (f && f.localName !== "blipFill") put(f);
      if (l && !plain) put(l);
    }
    for (const x of [...slTags(out, "blipFill"), ...slTags(out, "buBlip")]) x.remove();
    const some = slKid(def, "solidFill") || slTags(def, "gs")[0], bg = under(box), own = some && M.colors.color(some.firstElementChild);
    let fixed = false, fg = own ? own.slice(0, 3).map(hex2).join("").toUpperCase() : M.colors.role("tx1");
    if (!M.unsure && slContrast(fg, bg) < 2) {
      fixed = true;
      fg = slContrast("141A22", bg) > slContrast("FFFFFF", bg) ? "141A22" : "FFFFFF";
      for (const x of [...def.children].filter((x) => /^(grad|patt)Fill$/.test(x.localName))) x.remove();
      put(slParse(`<a:solidFill xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:srgbClr val="${fg}"/></a:solidFill>`).documentElement);
    }
    const bodyPr = place ? place.nodes.map((n) => slTags(n, "bodyPr")[0]).filter(Boolean) : [], anchor = bodyPr.find((b) => b.hasAttribute("anchor")), fit = place && place.own && slTags(place.own, "normAutofit")[0];
    const size = ((Number(def.getAttribute("sz")) || 1800) / 100) * (fit ? (Number(fit.getAttribute("fontScale")) || 100000) / 100000 : 1);
    return { xml: slXml(out), fixed, fg, bg, size: Math.round(size), font: fontOf(slKid(def, "latin")), italic: /^(1|true)$/.test(def.getAttribute("i")), plainBold: /^(1|true)$/.test(def.getAttribute("b")), bold: def.getAttribute("b") === "1" || /\b(demi|bold|black|heavy)\b/i.test(fontOf(slKid(def, "latin"))), upper: def.getAttribute("cap") === "all", small: def.getAttribute("cap") === "small", align: { ctr: "center", r: "right" }[out.getAttribute("algn")] || "left", anchor: { ctr: "ctr", b: "b" }[anchor && anchor.getAttribute("anchor")] || "t" };
  };
  M.titleLook = letters(M.title, "titleStyle", M.titleBox || M.area, false);
  M.look = M.fields || M.body ? letters(M.body, "bodyStyle", M.text || M.area, false) : letters(M.title, "bodyStyle", M.area, true);
  if (!M.fields && !M.body && M.title) Object.assign(M.look, { align: M.titleLook.align });
  M.scene = c.toDataURL("image/jpeg", 0.85);
}
/** The models in use, drawn. */
const slScenes = (o) => { const T = o.look === "template" && slFiles.template && slTemplate(o); return T ? slPaint(T, T.text).then(() => slPaint(T, T.first)) : Promise.resolve(); };
const slReady = (o) => { const T = o.look === "template" && slFiles.template && slTemplate(o); return !T || !!(T.text.scene && T.first.scene); };

/** The text of one slide, on its model. */
function slOnModel(T, M, s, look, o, lang) {
  let id = M.nextId || 2;
  const ph = (p) => `${p.hasType ? `type="${p.type}"` : ""}${p.hasIdx ? ` idx="${p.idx}"` : ""}`.trim(), room = ([x, y, w, h]) => xfrm([x - 7.2, y - 3.6, w + 14.4, h + 7.2]);
  const bodyPr = (anchor) => `<a:bodyPr wrap="square" lIns="91440" tIns="45720" rIns="91440" bIns="45720" anchor="${anchor}"><a:normAutofit/></a:bodyPr>`;
  // place: the field of the layout it goes in; without one: a text box
  const shape = (name, place, box, anchor, letters, text) => `<p:sp><p:nvSpPr><p:cNvPr id="${id++}" name="${name}"/>${place ? `<p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph ${ph(place.ph)}/></p:nvPr>` : '<p:cNvSpPr txBox="1"/><p:nvPr/>'}</p:nvSpPr>` +
    `<p:spPr>${box ? room(box) : ""}${place ? "" : '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/>'}</p:spPr><p:txBody>${bodyPr(anchor)}<a:lstStyle>${letters}</a:lstStyle>${text}</p:txBody></p:sp>`;
  const flat = '<a:pPr marL="0" indent="0"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:buNone/></a:pPr>';
  const words = (text, lg, size, bold) => slPlain(text, lg, ` sz="${size * 100}"${bold ? ' b="1"' : ""}`).replaceAll("<a:p>", `<a:p>${flat}`);
  const mine = (l) => (M.slide || l.fixed ? l.xml : ""), own = (box) => (M.slide ? box : null), TL = M.titleLook, B = M.look, two = s.two, P = two ? look.two : look;
  let out = "";
  if (s.kind === "title") {
    out = shape("Title", M.title, M.title && !s.low ? own(M.titleBox) : s.at, s.low ? "b" : TL.anchor, M.title ? mine(TL) : B.xml, words(s.ref, lang, s.titleSize));
    if (s.sub) out += shape("Text", M.fields && M.body, M.fields && M.body ? own(s.subAt) : s.subAt, M.fields ? look.anchor : "t", M.fields && M.body ? mine(B) : B.xml, words(s.sub, lang, s.subSize));
    if (s.foot) out += shape("Date and place", null, s.footAt, "ctr", B.xml, words(s.foot, lang, s.footSize).replaceAll('<a:pPr marL="0"', `<a:pPr algn="${s.footLeft ? "l" : "r"}" marL="0"`));
  }
  else {
    const showRef = o.ref !== "none" && s.ref;
    if (showRef && M.fields) out += shape("Title", M.title, own(M.titleBox), TL.anchor, mine(TL), words(s.ref, lang, s.titleSize));
    else if (showRef) out += shape("Title", M.title, P.ref, o.ref === "bottom" ? "b" : "t", B.xml, words(s.ref, lang, s.refSize, true));
    if (s.paras.length) out += shape("Text", M.fields && M.body, two || !M.body ? P.body : own(P.body), P.anchor, M.fields && M.body && !two ? mine(B) : B.xml, slParas(s, look, lang, true));
    if (two) out += (P.ref2 && two.ref ? shape("Reference 2", null, P.ref2, o.ref === "bottom" && !M.fields ? "b" : "t", B.xml, words(two.ref, two.lang, s.refSize, true)) : "") + shape("Text 2", null, P.body2, P.anchor, B.xml, slParas(s, look, two.lang, true, two.paras));
  }
  return out;
}
function slidesInTemplate(list, o, made) {
  const T = slTemplate(o), { slides, lookOf } = made, lang = SL_LANGS[exportLang() || bibleLang()] || "en-GB", files = { ...T.files }, dir = slDir(T.main);
  const text = (doc) => SL_HEAD + slXml(doc.documentElement);
  // its own slides go out (and a view that remembers them)
  const rels = slParse(files[slRelsName(T.main)]), base = "http://schemas.openxmlformats.org/package/2006/relationships";
  for (const r of slTags(rels, "Relationship")) if (/\/(slide|viewProps)$/.test(r.getAttribute("Type"))) r.remove();
  const top = slParse(files["_rels/.rels"]), core = slRels(files, "").find((r) => r.type === "core-properties");
  for (const r of slTags(top, "Relationship")) if (/\/(thumbnail|extended-properties)$/.test(r.getAttribute("Type"))) r.remove();
  files["_rels/.rels"] = SL_HEAD + slXml(top.documentElement);
  if (core && files[core.target]) { const c = slParse(files[core.target]), name = slTags(c, "title")[0]; if (name) { name.textContent = list.name || "Slides"; files[core.target] = SL_HEAD + slXml(c.documentElement); } }
  const types = slParse(files["[Content_Types].xml"]);
  for (const x of slTags(types, "Override")) if (/\.template\.main\+xml$/.test(x.getAttribute("ContentType"))) x.setAttribute("ContentType", `${SL_CT}.presentationml.presentation.main+xml`);  // a .potx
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
  const up = (part) => `/${part}`, frames = new Map(), MARK = "<!--text-->";
  const frameOf = (M) => {  // the slide of the model, and what it uses of the file
    if (frames.has(M)) return frames.get(M);
    let made, links = [];
    if (M.slide) {
      const doc = M.frame.cloneNode(true);
      slTags(doc, "spTree")[0].append(doc.createComment("text"));
      made = text(doc);
      links = slTags(slParse(files[slRelsName(M.part)]), "Relationship").filter((r) => made.includes(`"${r.getAttribute("Id")}"`) && !/\/(slideLayout|themeOverride|notesSlide)$/.test(r.getAttribute("Type")))
        .map((r) => { const out = r.getAttribute("TargetMode") === "External"; return `<Relationship Id="${r.getAttribute("Id")}" Type="${r.getAttribute("Type")}" Target="${xml(out ? r.getAttribute("Target") : up(slResolve(M.part, r.getAttribute("Target"))))}"${out ? ' TargetMode="External"' : ""}/>`; });
    } else made = slSlideXml(MARK);
    const f = { xml: made, links: links.join("") };
    frames.set(M, f);
    return f;
  };
  slides.forEach((s, i) => {
    const n = i + 1, part = `${dir}slides/slideBP${n}.xml`, M = s.kind === "title" ? T.first : T.text, f = frameOf(M);
    const look = lookOf(s.kind), shapes = s.kind === "picture" ? slPicture(s, look.W, look.H, "rIdBPpicture", M.nextId || 2) : slOnModel(T, M, s, look, o, lang);
    files[part] = f.xml.replace(MARK, () => shapes);
    const own = [["rIdBPlayout", "slideLayout", up(M.layout)]];
    if (s.kind === "picture") {
      const file = `${dir}media/BP-${slPicFile(s)}`, ext = file.split(".").pop();
      files[file] = s.pic.bytes;
      own.push(["rIdBPpicture", "image", up(file)]);
      if (!slTags(types, "Default").some((x) => x.getAttribute("Extension").toLowerCase() === ext)) { const x = types.createElementNS(types.documentElement.namespaceURI, "Default"); x.setAttribute("Extension", ext); x.setAttribute("ContentType", s.pic.mime); types.documentElement.prepend(x); }
    }
    if (s.notes) own.push(["rIdBPnotes", "notesSlide", up(`${dir}notesSlides/notesSlideBP${n}.xml`)]);
    if (M.slide && M.over) {  // its own colours: each slide has its own copy
      const t = `${dir}theme/themeOverrideBP${n}.xml`;
      files[t] = files[M.over];
      own.push(["rIdBPcolors", "themeOverride", up(t)]);
      over.push([t, `${SL_CT}.themeOverride+xml`]);
    }
    files[slRelsName(part)] = relsXml(own).replace("</Relationships>", () => `${f.links}</Relationships>`);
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
  files[T.main] = text(pres);
  files[slRelsName(T.main)] = text(rels);
  // only what is still used goes along (not the pictures and diagrams of the slides that went out)
  const used = new Set(), todo = [""];
  while (todo.length) for (const r of slRels(files, todo.pop())) if (!used.has(r.target)) { used.add(r.target); todo.push(r.target); }
  const keep = new Set(["_rels/.rels", ...[...used].flatMap((p) => [p, slRelsName(p)])]);
  for (const x of slTags(types, "Override")) if (!used.has(x.getAttribute("PartName").slice(1))) x.remove();
  const out = { "[Content_Types].xml": text(types) };
  for (const [part, data] of Object.entries(files)) if (keep.has(part)) out[part] = data;
  return slidesFile(out, list);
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
  const M = look.model, wrap = el("div", "sl-one");
  wrap.append(box, el("small", "", `${n}${s.notes ? "  ·  with notes" : ""}`));
  if (s.kind === "picture") { box.innerHTML = ""; box.style.background = `#000 url("${s.pic.url}") center / contain no-repeat`; return wrap; }
  if (M) box.style.background = `url("${M.scene}") center / 100% 100%`;
  const inner = (place, size, cls, L = M && M.look) => {  // L: the letters in the user's file
    const d = el("div", `sl-text ${cls}`);
    at(d, place);
    Object.assign(d.style, { fontSize: unit(size), fontFamily: `"${L ? L.font : font}", Arial, sans-serif`, textAlign: L ? L.align : o.align === "left" ? "left" : "center" });
    if (L) Object.assign(d.style, { color: `#${L.fg}`, textTransform: L.upper ? "uppercase" : "", fontStyle: L.italic ? "italic" : "", fontVariantCaps: L.small ? "small-caps" : "", ...(L === M.titleLook ? { fontWeight: L.bold ? "700" : "400" } : {}) });
    box.append(d);
    return d;
  };
  const stand = (anchor) => ({ t: "sl-top", b: "sl-low" })[anchor] || "";
  if (s.kind === "title") {
    inner(s.at, s.titleSize || o.size * 1.3, `sl-title ${s.low ? "sl-low" : M ? stand(M.titleLook.anchor) : ""}`, M && M.titleLook).append(el("div", "", s.ref));
    if (s.sub) inner(s.subAt, s.subSize, `sl-body ${M && M.fields ? stand(look.anchor) : "sl-top"}`).append(el("div", "sl-sub", s.sub));
    if (s.foot) { const f = inner(s.footAt, s.footSize, "sl-foot"); f.style.textAlign = s.footLeft ? "left" : "right"; f.append(el("div", "", s.foot)); }
  }
  else {
    const T = s.two ? look.two : look, own = !(M && M.fields), low = o.ref === "bottom" && own ? "sl-ref sl-low" : "sl-ref";
    if (T.ref && s.ref) (own ? inner(T.ref, s.refSize, low) : inner(T.ref, s.titleSize, `sl-title ${stand(M.titleLook.anchor)}`, M.titleLook)).append(el("div", "", s.ref));
    if (s.two && T.ref2) inner(T.ref2, s.refSize, low).append(el("div", "", s.two.ref));
    for (const [place, paras] of [[T.body, s.paras], ...(s.two ? [[T.body2, s.two.paras]] : [])]) { const body = inner(place, s.size, `sl-body ${stand(T.anchor)}`); paras.forEach((p, k) => {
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
    }); }
  }
  return wrap;
}

/** Export → Slides…: every choice, with the slides as they will be. */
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
      <label class="field">Second language<select id="sl-second"></select></label>
      ${sel("two", "The two languages", [["below", "One above the other"], ["beside", "Side by side"]], "sl-two")}
      ${sel("font", "Font", SL_FONTS.map((f) => [f, f]), "sl-own")}
      ${sel("align", "Text", [["center", "Centred"], ["left", "To the left"]], "sl-own")}
      ${sel("ratio", "Shape", [["16:9", "Wide (16:9)"], ["4:3", "4:3"]], "sl-own")}
      ${sel("when", "Date and place", [["corner", "Small in the corner"], ["under", "Under the title"]], "sl-when")}
    </div>
    <div class="sl-back">
      ${sel("look", "Background", Object.entries(SL_LOOKS).map(([k, v]) => [k, v.name]))}
      <div class="sl-files sl-pic"><div class="sl-file" data-key="bible"></div><div class="sl-file" data-key="sermon"></div></div>
      <div class="sl-files sl-tpl"><div class="sl-file" data-key="template"></div></div>
      <div class="sl-opts sl-pic">
      ${sel("place", "Text on the picture", [["auto", "Automatic: the calm part"], ["left", "Left half"], ["right", "Right half"], ["middle", "Middle"], ["top", "Top half"], ["bottom", "Bottom half"], ["whole", "Whole slide"]])}
      ${sel("shade", "Shade behind the text", [["auto", "Automatic"], ["none", "None"], ["light", "Light"], ["strong", "Strong"]])}
      </div>
      <div class="sl-opts sl-tpl" id="sl-layouts">
        <label class="field">Slides look like<select id="sl-layout"></select></label>
        <label class="field" id="sl-firsts">Title slide looks like<select id="sl-first"></select></label>
      </div>
    </div>
    <div class="o-options">${tick("nums", "Verse numbers")}${tick("fmt", "Formatting")}${tick("title", "Title slide")}${tick("notes", "My notes as speaker notes")}</div>
    <p class="o-loading hidden" id="o-wait"></p>
    <div class="sl-grid" id="sl-grid"></div>
    ${exportField(list, "Slides", ".pptx")}
    <div class="buttons"><span class="sl-count" id="sl-count"></span><button id="sl-close" class="ghost">‹ Export</button><button id="sl-go" class="primary">Make the slides</button></div>`, (d) => {
    d.classList.add("wide", "slides");
    const q = (s) => d.querySelector(s);
    let made = null, timer = 0, twoWait = "", tplSaid = "";
    exportWire(d, list, "Slides");
    const seconds = () => {  // every language but the first
      const first = exportLang() || bibleLang();
      if (o.second === first) { o.second = ""; store.set("slides", o); }
      q("#sl-second").innerHTML = ["", "nl", "en", "fr"].filter((l) => l !== first).map((l) => `<option value="${l}" ${l === o.second ? "selected" : ""}>${l ? EXPORT_LANGS[l] : "None"}</option>`).join("");
    };
    const prepare = () => { const { second } = o; twoWait = ""; return slPrepare(list, o, (text) => { if (o.second === second) twoWait = text; }); };
    const draw = () => {
      if (!d.contains(q("#sl-grid"))) return;
      made = null;
      const look = o.look;
      for (const e of d.querySelectorAll(".sl-own")) e.classList.toggle("hidden", look === "template");
      for (const e of d.querySelectorAll(".sl-pic")) e.classList.toggle("hidden", look !== "picture");
      for (const e of d.querySelectorAll(".sl-two")) e.classList.toggle("hidden", !o.second);
      for (const e of d.querySelectorAll(".sl-tpl")) e.classList.toggle("hidden", look !== "template");
      for (const e of d.querySelectorAll(".sl-file")) paintFile(e);
      const lay = q("#sl-layout"), T = look === "template" && slTemplate(o);
      q("#sl-layouts").classList.toggle("hidden", !T);
      if (T) for (const [e, M] of [[lay, T.text], [q("#sl-first"), T.first]]) { e.innerHTML = T.models.map((m) => `<option value="${esc(m.key)}">${esc(m.name)}</option>`).join(""); e.value = M.key; }
      q("#sl-firsts").classList.toggle("hidden", !o.title);
      const grid = q("#sl-grid"), top = grid.scrollTop, waits = [exportWait, twoWait];
      const need = look === "template" && !slFiles.template ? "Choose a PowerPoint file first." : look === "picture" && !slFiles.bible && !slFiles.sermon ? "Choose a picture first." : "";
      grid.innerHTML = "";
      if (!need && !slReady(o)) {  // draws again when it is done
        grid.append(el("p", "sl-need", "Reading the design…"));
        slScenes(o).then(draw, (e) => { blog(`ERROR slides: ${(e && e.stack) || e}`); grid.innerHTML = ""; grid.append(el("p", "sl-need", "The design of this file can't be used.")); });
      } else if (!need) {
        made = slidesOf(list, o);
        made.slides.slice(0, SL_SHOWN).forEach((s, i) => grid.append(slidePreview(s, made.lookOf(s.kind), o, made.font, i + 1)));
        if (made.missing.length) waits.push(`Left out, as the text is not here: ${made.missing.join(", ")}.`);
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
      e.innerHTML = `<span><b>${{ bible: "Bible and texts", sermon: "Sermons", template: "PowerPoint file", title: "Picture", note: "Picture" }[key]}</b> ${esc(f ? f.name : { bible: "no picture yet", sermon: slFiles.bible ? "the same picture" : "no picture yet", template: "none yet. The slides get its design; its own texts are left out." }[key])}${key === "template" && tplSaid ? `<em>${esc(tplSaid)}</em>` : ""}</span>` +
        `<button class="ghost small">${f ? "Change…" : "Choose…"}</button>${f ? '<button class="ghost small" aria-label="Remove">✕</button>' : ""}`;
      const [pick, away] = e.querySelectorAll("button");
      pick.onclick = () => {
        const input = el("input");
        input.type = "file";
        input.accept = key === "template" ? `.pptx,.potx,.key,${SL_CT}.presentationml.presentation,application/vnd.apple.keynote` : "image/jpeg,image/png,image/webp";
        input.onchange = async () => {
          const file = input.files[0];
          if (!file) return;
          tplSaid = "";
          try {
            if (key === "template") {
              if (/\.key(\.zip)?$/i.test(file.name)) throw Object.assign(new Error("Keynote file"), { keynote: true });
              const bytes = new Uint8Array(await file.arrayBuffer());
              slFiles[key] = await readTemplate(file.name, bytes);
              o.layout = o.first = ""; store.set("slides", o);
              slKeep(key, { name: file.name, bytes: bytes.buffer });
            } else {
              const pic = await readPicture(file.name, file);
              slFiles[key] = pic;
              slKeep(key, { name: pic.name, mime: pic.mime, bytes: pic.bytes.buffer });
            }
            blog(`slides: ${key} chosen`);
          } catch (err) { blog(`slides: ${key} can't be used (${(err && err.message) || err})`); if (err && err.keynote) tplSaid = `“${file.name}” is a Keynote file: only Keynote itself can read those. Open it in Keynote, choose Export → PowerPoint in the Actions menu, and choose that file here.`; else toast(key === "template" ? (err && err.message) || "This file can't be used." : "This picture can't be read."); }
          draw();
        };
        input.click();
      };
      if (away) away.onclick = () => { delete slFiles[key]; slKeep(key, null); draw(); };
    };
    for (const id of ["per", "flow", "words", "ref", "size", "look", "font", "align", "ratio", "place", "shade", "layout", "first", "two", "when"]) {
      q(`#sl-${id}`).onchange = (e) => { o[id] = id === "words" || id === "size" ? +e.target.value : e.target.value; store.set("slides", o); later(); };
    }
    for (const id of ["nums", "fmt", "title", "notes"]) q(`#sl-${id}`).onchange = (e) => { o[id] = e.target.checked; store.set("slides", o); later(); };
    q("#sl-lang").onchange = (e) => { store.set("outlineLang", e.target.value); seconds(); const ready = prepare(); draw(); ready.then(draw); };
    q("#sl-second").onchange = (e) => { o.second = e.target.value; store.set("slides", o); const ready = prepare(); draw(); ready.then(draw); };
    q("#sl-close").onclick = () => (back ? back() : closeDialog());
    // made at the tap itself: the share sheet only opens right after one
    q("#sl-go").onclick = () => {
      exportFile(d, list, "Slides", ".pptx", () => {
        try {
          const file = slidesPptx(list, o, made || undefined);
          blog(`slides: ${made ? made.slides.length : "?"} slides, look ${o.look}, ${Math.round(file.size / 1024)} kB`);
          return file;
        } catch (e) { blog(`ERROR slides: ${(e && e.stack) || e}`); toast("The slides could not be made."); return null; }
      });
    };
    seconds();
    const ready = Promise.all([prepare(), slLoad()]);
    draw();
    ready.then(draw);
  });
}

// ================================================================ the look of the big screen, prepared here
/* ⋯ → Presentation layout…: a PowerPoint file or a picture gives the text on the laptop's screen its look while this device
   presents (ipad_look.py on the laptop lays it over its own settings). The notetaker (https) can only pass things to the laptop's page
   in the address, so what goes along is small and finished: lkBuild() makes the slide without its text as a picture, with the places
   and the letters as pptx_template.look() gives them. The laptop's page keeps it (lkReceive) and hands it over (sendLook). */
const LK_TAKE = [["font", "Font"], ["color", "Colour"], ["bold", "Bold, italic"], ["caps", "Capitals"], ["align", "Alignment"], ["size", "Size"]];
const LK_DEFAULTS = { on: true, source: "none", bible: "", sermon: "", bothSame: true, take: {}, place: "auto", both: true };
const LK_MOST = 330000;  // bytes of a picture: it goes along in the address
/* The title slide and the notes have a background of their own (slides.title, slides.note), or look as the Bible verses, or as
   it is set on the laptop (back: ""). With a PowerPoint file the title slide is its first slide. On the laptop: _render_title(). */
const LK_SLIDE = { back: "", color: "#12304A", layout: "center", line: true, when: "corner", size: 100, shade: 35 };
const lkSlide = (o, kind) => {
  const s = { ...LK_SLIDE, ...(kind === "title" && o.source === "template" ? { back: "slide" } : {}), ...((o.slides || {})[kind] || {}) };
  if (s.back === "slide" && o.source !== "template") s.back = "";
  return s;
};
/** Is there anything that goes along to the laptop? */
const lkAny = (o) => o.source !== "none" || ["title", "note"].some((k) => lkSlide(o, k).back);
const lkFirst = (o) => { const T = lkFiles.template; return T && (T.models.find((m) => m.key === (o.slides && o.slides.model)) || T.first || T.text); };
const lkOpts = () => ({ ...LK_DEFAULTS, ...store.get("screenLook", {}) });
const lkTakes = (o, key) => o.take[key] ?? key !== "size text";
const lkFiles = {};  // as slFiles, but chosen for the screen
let lkLoaded = null;
const lkLoad = () => lkLoaded || (lkLoaded = (async () => {
  for (const key of ["template", "bible", "sermon", "title", "note"]) {
    try {
      const kept = await slDb("readonly", (s) => s.get(`screen-${key}`));
      if (kept && !lkFiles[key]) lkFiles[key] = key === "template" ? await readTemplate(kept.name, new Uint8Array(kept.bytes)) : await readPicture(kept.name, new Blob([kept.bytes], { type: kept.mime }));
    } catch (e) { blog(`look: ${key} not read (${(e && e.message) || e})`); }
  }
})());
const lkModel = (o, kind) => { const T = lkFiles.template; return T && (T.models.find((m) => m.key === o[kind]) || T.text); };
/** What the laptop needs to know of a slide, in parts of the slide. */
function lkLook(T, M) {
  const part = ([x, y, w, h]) => { const a = Math.max(0, x / T.W), b = Math.max(0, y / T.H); return [a, b, Math.min(1 - a, w / T.W), Math.min(1 - b, h / T.H)].map((v) => Math.round(v * 10000) / 10000); };
  const letters = (L) => ({ font: L.font, size: L.size / T.H, bold: L.plainBold, italic: L.italic, caps: L.upper, color: `#${L.fg}`, align: L.align, anchor: L.anchor });
  const text = letters(M.look);
  if (!M.fields && !M.body) text.anchor = "ctr";
  if (M.fields && !M.body) text.anchor = "t";
  return { area: part(M.fields ? M.text : M.area), ref_area: M.fields ? part(M.titleBox) : null, text, title: M.fields ? letters(M.titleLook) : null };
}
/** A canvas as a picture that is small enough, in base64: PNG (sharp, for a plain design), else JPEG. */
async function lkPack(canvas, clear = false, most = LK_MOST) {
  const blob = (c, type, q) => new Promise((r) => c.toBlob(r, type, q)), smaller = (w) => { const c = el("canvas"); c.width = w; c.height = Math.round((canvas.height * w) / canvas.width); const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(canvas, 0, 0, c.width, c.height); return c; };
  let best = await blob(canvas, "image/png");
  for (const [w, q] of [[1920, 0.88], [1920, 0.8], [1920, 0.7], [1600, 0.7], [1280, 0.7], [1280, 0.5], [960, 0.5]]) {
    if (best.size <= most) break;
    best = await blob(w < canvas.width ? smaller(w) : canvas, clear ? "image/png" : "image/jpeg", q);
  }
  const bytes = new Uint8Array(await best.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
/** Everything for the laptop: {v, id, name, take, pics: [base64], kinds: {bible, sermon, title, note}, slides: {title, note}}, or null: no look of its own. */
async function lkBuild(o) {
  const pics = [], kinds = {}, take = {}, T = lkFiles.template, slides = {}, own = ["title", "note"].filter((k) => lkSlide(o, k).back);
  // more pictures: each of them smaller, as they go along in the address
  const all = new Set([...(o.source === "template" && T ? [lkModel(o, "bible"), lkModel(o, "sermon")] : o.source === "picture" ? [lkFiles.bible, lkFiles.sermon] : []),
                       ...own.map((k) => ({ slide: lkFirst(o), picture: lkFiles[k] })[lkSlide(o, k).back])].filter(Boolean));
  const most = Math.min(LK_MOST, Math.round(700000 / Math.max(1, all.size)));
  let name = "";
  if (o.source === "template" && T) {
    name = T.name;
    for (const key of ["design", "places", ...LK_TAKE.flatMap(([k]) => [`${k} text`, `${k} ref`])]) take[key] = lkTakes(o, key);
    const made = new Map();
    for (const kind of ["bible", "sermon"]) {
      const M = lkModel(o, kind);
      await slPaint(T, M);
      if (take.design && !made.has(M)) made.set(M, pics.push(await lkPack(await slPaint(T, M, 1920), false, most)) - 1);
      kinds[kind] = { pic: made.has(M) ? made.get(M) : null, ...lkLook(T, M) };
    }
    if (lkSlide(o, "title").back === "slide") {
      const M = lkFirst(o);
      await slPaint(T, M);
      if (!made.has(M)) made.set(M, pics.push(await lkPack(await slPaint(T, M, 1920), false, most)) - 1);
      kinds.title = { pic: made.get(M), ...lkLook(T, M) };
    }
  } else if (o.source === "picture" && (lkFiles.bible || lkFiles.sermon)) {
    const made = new Map();
    for (const kind of ["bible", "sermon"]) {
      const P = lkFiles[kind] || (o.bothSame && (lkFiles.bible || lkFiles.sermon));
      if (!P) continue;
      name = name || P.name;
      if (!made.has(P)) made.set(P, pics.push(await lkPack(P.canvas, P.clear, most)) - 1);
      kinds[kind] = { pic: made.get(P), place: o.place };
    }
  }
  for (const kind of own) {
    const s = lkSlide(o, kind), P = lkFiles[kind];
    if (s.back === "slide" ? !kinds.title : s.back === "picture" && !P) continue;  // nothing chosen yet
    slides[kind] = { back: s.back, color: s.color, layout: s.layout, line: !!s.line, when: s.when, size: s.size, shade: s.shade };
    if (s.back === "picture") kinds[kind] = { pic: pics.push(await lkPack(P.canvas, P.clear, most)) - 1, place: "whole" };
  }
  if (!Object.keys(kinds).length && !Object.keys(slides).length) return null;
  name = name || "Title slide and notes";
  return { v: 1, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.slice(0, 60), take, pics, kinds, slides };
}
/** The look that goes along to the laptop, or null. */
const lkKept = () => slDb("readonly", (s) => s.get("screen-look")).catch(() => null);

/** An example of the text in this look, about as the laptop shows it. Letters that are not taken over: as the laptop has them at first. */
function lkExample(o, kind) {
  const T = o.source === "template" && lkFiles.template, M = T && lkModel(o, kind), on = (key) => !!T && lkTakes(o, key), H = T ? T.H : SL_H;
  const so = { ...SL_DEFAULTS, look: "dark", size: on("size text") ? M.look.size : (64 / 1080) * H, second: o.both ? "en" : "", place: o.source === "picture" ? o.place : "auto" };
  const P = o.source === "picture" ? lkFiles[kind] || (o.bothSame && (lkFiles.bible || lkFiles.sermon)) : null;
  const plain = { font: "Arial", bold: false, upper: false, small: false, italic: false, align: "center" };
  const mix = (L, which, base) => ({ ...base, anchor: L.anchor, ...(on(`font ${which}`) ? { font: L.font } : {}), ...(on(`bold ${which}`) ? { bold: L.bold, italic: L.italic } : {}), ...(on(`align ${which}`) ? { align: L.align } : {}),
    ...(which === "ref" && on("caps ref") ? { upper: L.upper, small: L.small } : {}), fg: on(`color ${which}`) ? L.fg : slContrast("FFFFFF", L.bg) >= 4.5 ? "FFFFFF" : "141A22", bg: L.bg });
  let text = { ...plain, fg: "FFFFFF" }, title = { ...plain, bold: true, fg: "FFFFFF" };
  if (T) { text = mix(M.look, "text", plain); title = mix(M.titleLook, "ref", { ...plain, bold: true }); }
  if (T && on("design") && on("places")) {
    Object.assign(so, { look: "template", tpl: { ...T, text: { ...M, look: text, titleLook: title }, first: M } });
  } else if (P || (T && on("design"))) Object.assign(so, { look: "picture", pics: { [kind]: P || M.asPicture } });
  const look = slideLook(so, kind), own = !(look.model && look.model.fields), L2 = o.both ? look.two : look;
  if (T && look.pic) { if (on("color text")) look.fg = text.fg; }
  if (T && !look.pic && !look.model) { look.fg = on("color text") && slContrast(M.look.fg, "000000") >= 3 ? M.look.fg : "FFFFFF"; look.bg = "000000"; }
  const font = text.font + (text.upper ? "^^" : text.small ? "^" : ""), sermon = kind === "sermon";
  const words = sermon ? ["This is where the text of a sermon paragraph goes. It is made as large as fits.", "And here it is in the other language, when the laptop shows two."]
    : ["Want alzo lief heeft God de wereld gehad, dat Hij Zijn eniggeboren Zoon gegeven heeft, opdat een iegelijk die in Hem gelooft, niet verderve, maar het eeuwige leven hebbe.",
       "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life."];
  const refs = sermon ? ["65-1128 ¶14", "65-1128 ¶14"] : ["Johannes 3:16  ·  SV", "John 3:16  ·  KJV"], paras = (t) => [{ runs: [{ t, b: text.bold }] }];
  if (title.upper) refs[1] = refs[1].toUpperCase();
  const s = { kind, ref: refs[0], paras: paras(words[0]), refSize: Math.round(look.refSize * 0.9) };
  if (o.both) s.two = { ref: refs[1], paras: paras(words[1]) };
  s.size = o.both ? Math.min(slFit(s.paras, L2.body, so.size, font), slFit(s.two.paras, L2.body2, so.size, font)) : slFit(s.paras, look.body, so.size, font);
  if (!own) s.titleSize = slFit([{ runs: [{ t: title.upper ? refs[0].toUpperCase() : refs[0], b: title.bold }] }], look.model.titleBox, Math.round(on("size ref") ? M.titleLook.size : so.size / 2), title.font);
  return slidePreview(s, look, { ...so, align: text.align }, text.font, sermon ? "Sermons" : "Bible verses and texts");
}

/** An example of the title slide or of a note, about as _render_title() on the laptop draws it. */
function lkSlideExample(o, kind) {
  const s = lkSlide(o, kind), list = typeof currentList === "function" && currentList(), T = lkFiles.template, title = kind === "title";
  const head = list && list.name ? [list.name, whenText(list)] : ["Christmas service", `${dateText(`${new Date().getFullYear()}-12-25`)}  ·  ${knownPlaces()[0] || "The church"}`];
  const label = title ? "Title slide" : "A note on the screen";
  if (s.back === "slide" && T && T.first) {
    const M = lkFirst(o), so = { ...SL_DEFAULTS, look: "template", tpl: { ...T, text: T.text, first: M } }, look = slideLook(so, "title");
    return slidePreview(slTitleSlide(head[0], s.when === "under" ? head[1] : "", look, so, M.look.font, s.when === "under" ? "" : head[1]), look, so, M.look.font, label);
  }
  const P = s.back === "picture" ? lkFiles[kind] : s.back === "bible" && o.source === "picture" ? lkFiles.bible || lkFiles.sermon : null, M = s.back === "bible" && o.source === "template" && T ? lkModel(o, "bible") : null;
  const box = el("div", "sl lk-own"), inner = el("div", `lk-words ${s.layout}`);
  let under = s.back === "color" ? s.color.slice(1).toUpperCase() : "000000";
  box.style.aspectRatio = "16 / 9";
  if (P) {
    const { cells } = slCells(P, 16 / 9);
    under = [0, 1, 2].map((k) => hex2(Math.min(255, cells.reduce((n, c) => n + c.rgb[k], 0) / cells.length))).join("");
  } else if (M) under = M.look.bg;
  const fg = M ? M.look.fg : slContrast("FFFFFF", under) >= 4.5 || slContrast("FFFFFF", under) >= slContrast("141A22", under) ? "FFFFFF" : "141A22";
  box.style.background = `#${under}`;
  if (P) box.style.background = `#000 url("${P.clear ? (P.show = P.show || P.canvas.toDataURL("image/png")) : P.url}") center / cover`;
  if (M && M.scene) box.style.background = `url("${M.scene}") center / 100% 100%`;
  if (P && s.back === "picture" && s.shade) { const v = el("i", "sl-shade"); Object.assign(v.style, { inset: 0, background: fg === "FFFFFF" ? `rgba(0,0,0,${s.shade / 100})` : `rgba(255,255,255,${s.shade / 100})` }); box.append(v); }
  box.style.color = `#${fg}`;
  inner.style.fontSize = `${((title ? 5 : 3.4) * s.size) / 100}cqw`;
  if (title) {
    inner.append(el("b", "", head[0]));
    if (s.line) inner.append(el("i", "lk-line"));
    if (s.when === "under") inner.append(el("span", "", head[1])); else box.append(el("small", "lk-foot", head[1]));
  } else inner.append(el("span", "lk-note", "A note that is shown on the screen, as it will look there."));
  box.append(inner);
  const wrap = el("div", "sl-one");
  wrap.append(box, el("small", "", label));
  return wrap;
}

/** A row with a chosen file: its name, Choose… and ✕. */
function lkFileRow(key, none, paint, extra) {
  const e = el("div", "sl-file"), f = lkFiles[key];
  e.innerHTML = `<span><b>${{ bible: "Bible and texts", sermon: "Sermons", template: "PowerPoint file", title: "Picture", note: "Picture" }[key]}</b> ${esc(f ? f.name : none)}</span>`;
  const button = (text, fn, label) => { const b = el("button", "ghost small", text); if (label) b.setAttribute("aria-label", label); b.onclick = fn; e.append(b); return b; };
  if (extra) button(extra[0], extra[1]);
  button(f ? "Change…" : "Choose…", () => {
    const input = el("input");
    input.type = "file";
    input.accept = key === "template" ? `.pptx,.potx,.key,${SL_CT}.presentationml.presentation,application/vnd.apple.keynote` : "image/jpeg,image/png,image/webp";
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      let said = "";
      try {
        if (/\.key(\.zip)?$/i.test(file.name)) throw Object.assign(new Error("Keynote file"), { keynote: true });
        if (key === "template") {
          const bytes = new Uint8Array(await file.arrayBuffer());
          lkFiles.template = await readTemplate(file.name, bytes);
          slKeep("screen-template", { name: file.name, bytes: bytes.buffer });
        } else {
          const pic = lkFiles[key] = await readPicture(file.name, file);
          slKeep(`screen-${key}`, { name: pic.name, mime: pic.mime, bytes: pic.bytes.buffer });
        }
        blog(`look: ${key} chosen`);
      } catch (err) {
        blog(`look: ${key} can't be used (${(err && err.message) || err})`);
        said = err && err.keynote ? `“${file.name}” is a Keynote file: only Keynote itself can read those. Open it in Keynote, choose Export → PowerPoint in the Actions menu, and choose that file here.`
          : key === "template" ? (err && err.message) || "This file can't be used." : "This picture can't be read.";
      }
      paint(said, key);
    };
    input.click();
  });
  if (f) button("✕", () => { delete lkFiles[key]; slKeep(`screen-${key}`, null); paint("", key); }, "Remove");
  return e;
}

/** ⋯ → Presentation layout… */
function showScreenLook(back) {
  const o = lkOpts(), keep = () => store.set("screenLook", o);
  let changed = false;
  const tick = (key, label = "") => `<label class="lk-tick"><input type="checkbox" data-take="${key}" ${lkTakes(o, key) ? "checked" : ""}${label ? "" : ` aria-label="${key}"`}>${label ? ` ${label}` : ""}</label>`;
  showDialog(`<h2>Presentation layout</h2>
    <p>Prepare here how the text looks on the screen in the church. As long as this device is connected, the laptop uses it; after that the laptop has its own layout again. It needs Bible Present 1.10.0 or newer on the laptop.</p>
    <div class="seg lk-tabs" role="group" aria-label="Which slides"><button data-page="texts" class="active">Bible and sermons</button><button data-page="slides">Title slide and notes</button></div>
    <div id="lk-slides" class="lk-slides hidden">${["title", "note"].map((k) => `<div class="lk-slide" data-kind="${k}"><div class="lk-ex"></div>
      <div class="sl-opts"><label class="field">Background<select data-set="back"><option value="">As set on the laptop</option><option value="bible">As the Bible verses</option><option value="color">A colour</option><option value="picture">A picture</option>${k === "title" ? '<option value="slide">A slide of the PowerPoint file</option>' : ""}</select></label>
        ${k === "title" ? '<label class="field lk-if" data-if="slide">Which slide<select data-set="model"></select></label>' : ""}
        <label class="field lk-if" data-if="color">Colour<input type="color" data-set="color"></label>
        <label class="field lk-if" data-if="picture">Shade over the picture<select data-set="shade"><option value="0">None</option><option value="35">Light</option><option value="60">Strong</option></select></label>
        <label class="field lk-if" data-if="bible color picture">Place of the text<select data-set="layout"><option value="center">In the middle</option><option value="left">On the left</option><option value="low">On the left, at the bottom</option></select></label>
        <label class="field lk-if" data-if="bible color picture">Size<select data-set="size"><option value="75">Smaller</option><option value="100">Normal</option><option value="130">Larger</option></select></label></div>
      ${k === "title" ? '<div class="sl-opts"><label class="field lk-if" data-if="bible color picture slide">Date and place<select data-set="when"><option value="corner">Small in the corner</option><option value="under">Under the title</option></select></label></div><label class="o-texts lk-if" data-if="bible color picture"><input type="checkbox" data-set="line"> A line under the title</label>' : ""}
      <div class="sl-files lk-if" data-if="picture"></div></div>`).join("")}</div>
    <div id="lk-texts"><div class="sl-opts"><label class="field">Take the layout from<select id="lk-source"><option value="none">The laptop itself</option><option value="template">A PowerPoint file</option><option value="picture">A picture</option></select></label>
      <label class="field lk-pic">Text on the picture<select id="lk-place">${[["auto", "Automatic: the calm part"], ["left", "Left half"], ["right", "Right half"], ["middle", "Middle"], ["top", "Top half"], ["bottom", "Bottom half"], ["whole", "Whole screen"]].map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></label>
      <label class="field lk-tpl">Bible verses and texts look like<select id="lk-bible"></select></label>
      <label class="field lk-tpl">Sermons look like<select id="lk-sermon"></select></label></div>
    <div class="sl-files" id="lk-files"></div></div>
    <p class="warn hidden" id="lk-said"></p>
    <div class="lk-body" id="lk-body">
      <div class="lk-takes lk-tpl"><div class="lk-head"><b>Take over from the slide</b><button id="lk-all" class="ghost small">All</button><button id="lk-none" class="ghost small">None</button></div>
        ${tick("design", "The design behind the text")}${tick("places", "The places of the text and the title")}
        <table><tr><th></th><th>Text</th><th>Reference</th></tr>${LK_TAKE.map(([k, label]) => `<tr><td>${label}</td><td>${k === "caps" ? "" : tick(`${k} text`)}</td><td>${tick(`${k} ref`)}</td></tr>`).join("")}</table>
        <p class="hint">What isn't ticked stays as the laptop has it. Without the design, a colour that can't be read on the laptop's own background is not used. The size of the text is off at first: text on slides is often too small for a church hall.</p></div>
      <div class="lk-show"><div class="lk-two" id="lk-show"></div>
        <label class="o-texts lk-any"><input type="checkbox" id="lk-both" ${o.both ? "checked" : ""}> Show the example in two languages</label>
        <p class="hint lk-any">An example: the laptop shows its own languages. A font that isn't on the laptop is replaced by a similar one.</p></div>
    </div>
    <div class="buttons"><button id="lk-close" class="primary">Done</button></div>`, (d) => {
    d.classList.add("wide", "look");
    const q = (s) => d.querySelector(s), here = () => d.contains(q("#lk-show"));
    const paint = (said, key) => {
      if (!here()) return;
      if (said !== undefined) { q("#lk-said").textContent = said; q("#lk-said").classList.toggle("hidden", !said); changed = true; }
      if (key === "template" && !said) { o.bible = o.sermon = ""; if (o.slides) delete o.slides.model; keep(); }
      draw();
    };
    // the title slide and the notes
    const page = (name) => {
      for (const b of d.querySelectorAll(".lk-tabs button")) b.classList.toggle("active", b.dataset.page === name);
      q("#lk-slides").classList.toggle("hidden", name !== "slides");
      for (const id of ["#lk-texts", "#lk-body"]) q(id).classList.toggle("hidden", name === "slides");
    };
    for (const b of d.querySelectorAll(".lk-tabs button")) b.onclick = () => page(b.dataset.page);
    const drawSlides = async () => {
      const T = o.source === "template" && lkFiles.template;
      for (const e of d.querySelectorAll(".lk-slide")) {
        const kind = e.dataset.kind, s = lkSlide(o, kind), at = (k) => e.querySelector(`[data-set="${k}"]`);
        for (const k of ["back", "layout", "size", "shade", "color"]) at(k).value = String(s[k]);
        if (kind === "title") {
          at("line").checked = !!s.line; at("when").value = s.when;
          at("back").querySelector('[value="slide"]').hidden = at("back").querySelector('[value="slide"]').disabled = !T;
          if (T) { const M = lkFirst(o), all = T.models.includes(M) ? T.models : [M, ...T.models]; at("model").innerHTML = all.map((m) => `<option value="${esc(m.key)}">${esc(m.name)}</option>`).join(""); at("model").value = M.key; }
        }
        for (const x of e.querySelectorAll(".lk-if")) x.classList.toggle("hidden", !x.dataset.if.split(" ").includes(s.back));
        const files = e.querySelector(".sl-files");
        files.innerHTML = "";
        if (s.back === "picture") files.append(lkFileRow(kind, "no picture yet", paint));
        try {
          if (T && s.back === "slide") await slPaint(T, lkFirst(o));
          if (T && s.back === "bible") await slPaint(T, lkModel(o, "bible"));
          if (here()) e.querySelector(".lk-ex").replaceChildren(lkSlideExample(o, kind));
        } catch (err) { blog(`ERROR look: ${(err && err.stack) || err}`); e.querySelector(".lk-ex").textContent = "This slide can't be used."; }
      }
    };
    for (const e of d.querySelectorAll(".lk-slide")) for (const x of e.querySelectorAll("[data-set]")) {
      x.addEventListener(x.type === "color" ? "input" : "change", () => {
        const kind = e.dataset.kind, k = x.dataset.set, v = x.type === "checkbox" ? x.checked : k === "size" || k === "shade" ? +x.value : x.value;
        o.slides = o.slides || {};
        if (k === "model") o.slides.model = v; else o.slides[kind] = { ...(o.slides[kind] || {}), [k]: v };
        o.on = true; changed = true; keep(); drawSlides();
      });
    }
    const files = () => {
      const box = q("#lk-files");
      box.innerHTML = "";
      if (o.source === "template") {
        const other = !lkFiles.template && slFiles.template;
        box.append(lkFileRow("template", "none yet (.pptx or .potx)", paint, other ? [`Use ${other.name.slice(0, 30)}`, async () => {
          const kept = await slDb("readonly", (s) => s.get("template")).catch(() => null);
          if (!kept) return toast("Choose the file once more.");
          lkFiles.template = await readTemplate(kept.name, new Uint8Array(kept.bytes));
          slKeep("screen-template", kept);
          paint("", "template");
        }] : null));
      } else if (o.source === "picture") box.append(lkFileRow("bible", "no picture yet", paint), lkFileRow("sermon", lkFiles.bible ? "the same picture" : "no picture yet", paint));
    };
    const draw = async () => {
      if (!here()) return;
      drawSlides();
      const T = o.source === "template" && lkFiles.template;
      q("#lk-source").value = o.source; q("#lk-place").value = o.place;
      for (const e of d.querySelectorAll(".lk-tpl")) e.classList.toggle("hidden", !T);
      for (const e of d.querySelectorAll(".lk-pic")) e.classList.toggle("hidden", o.source !== "picture");
      for (const e of d.querySelectorAll(".lk-any")) e.classList.toggle("hidden", o.source === "none");
      files();
      if (T) for (const kind of ["bible", "sermon"]) { const s = q(`#lk-${kind}`); s.innerHTML = T.models.map((m) => `<option value="${esc(m.key)}">${esc(m.name)}</option>`).join(""); s.value = lkModel(o, kind).key; }
      q('[data-take="places"]').disabled = !lkTakes(o, "design");
      const show = q("#lk-show"), need = { template: lkFiles.template ? "" : "Choose a PowerPoint file first.", picture: lkFiles.bible || lkFiles.sermon ? "" : "Choose a picture first.", none: "The laptop keeps the layout that is set there." }[o.source];
      if (need) { show.innerHTML = ""; return show.append(el("p", "sl-need", need)); }
      try {
        if (T) for (const kind of ["bible", "sermon"]) {
          const M = lkModel(o, kind);
          if (!M.scene) { show.innerHTML = ""; show.append(el("p", "sl-need", "Reading the design…")); await slPaint(T, M); }
          if (!M.asPicture && !lkTakes(o, "places")) { const c = await slPaint(T, M, 960); M.asPicture = await readPicture(M.name, await new Promise((r) => c.toBlob(r, "image/png"))); }
        }
        if (!here()) return;
        const both = ["bible", "sermon"].map((kind) => lkExample(o, kind));
        show.innerHTML = "";
        show.append(...both);
      } catch (e) { blog(`ERROR look: ${(e && e.stack) || e}`); show.innerHTML = ""; show.append(el("p", "sl-need", "The design of this file can't be used.")); }
    };
    const change = () => { changed = true; keep(); draw(); };
    q("#lk-source").onchange = (e) => { o.source = e.target.value; o.on = true; change(); };
    for (const id of ["place", "bible", "sermon"]) q(`#lk-${id}`).onchange = (e) => { o[id] = e.target.value; change(); };
    q("#lk-both").onchange = (e) => { o.both = e.target.checked; keep(); draw(); };
    const ticks = [...d.querySelectorAll("[data-take]")];
    for (const t of ticks) t.onchange = () => { o.take = { ...o.take, [t.dataset.take]: t.checked }; change(); };
    const all = (on) => { o.take = Object.fromEntries(ticks.map((t) => [t.dataset.take, (t.checked = on)])); change(); };
    q("#lk-all").onclick = () => all(true); q("#lk-none").onclick = () => all(false);
    // made now, not when connecting: that must not take longer
    q("#lk-close").onclick = async () => {
      if (changed) {
        q("#lk-close").disabled = true; q("#lk-close").textContent = "Saving…";
        try {
          const made = await lkBuild(o);
          await slDb("readwrite", (s) => (made ? s.put(made, "screen-look") : s.delete("screen-look")));
          blog(`look: ${made ? `${o.source}, ${made.pics.length} pictures, ${Math.round(made.pics.join("").length / 1024)} kB` : "none"}`);
          if (made) toast("Your presentation layout goes along when you start presenter mode");
        } catch (e) { blog(`ERROR look: ${(e && e.stack) || e}`); toast("The presentation layout could not be saved on this device."); }
      }
      if (back) back(); else closeDialog();
    };
    draw();
    Promise.all([lkLoad(), slLoad()]).then(draw);
  });
}

// ---------------------------------------------------------------- presenting: the laptop's page hands the look over
/** From the address (the notetaker sent it along, or nothing: then there is none), or as it was kept here when the page is loaded again. */
async function lkReceive(packed, fromApp) {
  try {
    if (packed) { conn.look = await unpack(packed); await slDb("readwrite", (s) => s.put(conn.look, "screen-look")).catch(() => {}); }
    else if (fromApp) { conn.look = null; await slDb("readwrite", (s) => s.delete("screen-look")).catch(() => {}); }
    else conn.look = (await lkKept()) || null;
  } catch (e) { conn.look = null; blog(`look: what came along can't be read (${(e && e.message) || e})`); }
  blog(`look of the screen: ${conn.look ? conn.look.name : "none"}`);
  if (conn.remote) sendLook(conn.remote);
}
/** After each news, when this device has control: does the laptop have its look? (Not after the laptop's app was started again.) Apart
    from the other commands: it is larger, and when it fails only the look is missing. */
async function sendLook(s) {
  const c = s.controller, id = conn.look ? conn.look.id : "";
  if (conn.look === undefined || !s.look || !c || c.sid !== deviceId() || conn.lookBusy) return;
  if (s.look.on && conn.lookSaid !== id) { conn.lookSaid = id; toast("The big screen has your presentation layout"); }
  if ((s.look.id || "") === id || Date.now() - (conn.lookAt || 0) < 6000) return;
  conn.lookBusy = true; conn.lookAt = Date.now();
  const ctl = new AbortController(), stop = setTimeout(() => ctl.abort(), 30000);
  let ok = false;
  try {
    ok = (await fetch("api/cmd", { method: "POST", cache: "no-store", signal: ctl.signal, headers: { "Content-Type": "application/json", "X-BP-Token": conn.token || "" },
                                   body: JSON.stringify({ action: "look", sid: deviceId(), dev: myName(), seq: Date.now(), id, look: conn.look }) })).ok;
  } catch { /* again below */ }
  clearTimeout(stop);
  conn.lookBusy = false;
  blog(`look sent: ${ok ? "yes" : "FAILED"} in ${Date.now() - conn.lookAt} ms`);
  setTimeout(() => { if (conn.remote) sendLook(conn.remote); }, 7000);
}
