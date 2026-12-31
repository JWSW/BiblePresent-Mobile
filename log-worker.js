/* Presenter mode: brings the log to the laptop. A worker, so apart from the page: sending costs the page nothing,
   and when the page freezes this usually goes on: what happened up to then still reaches the laptop, and that
   it froze too. (When iPadOS stops the whole app, screen off for example, this stops as well.)
   Every few seconds there is a sign of life, also without news: the laptop notes when it stays away. While the page
   is frozen it says so ("frozen"): the laptop then knows that the connection works and the page does not.
   From the page:  {hello: {url, token, device, head}}, {lines: [...]}, {beat: true, visible}, {flush: true}
   To the page:    {sent: n}   the laptop has the next n lines of the page */
const EVERY = 1000, QUIET = 3000, BATCH = 1000, FROZEN_MS = 1500;
let to = null;
let queue = [];        // {t: text, own: a line of this worker, not of the page}
let busy = false, sentAt = 0;
let beatAt = 0, visible = true, frozenSince = 0, tick = Date.now();

onmessage = (e) => {
  const m = e.data;
  if (m.hello) { to = m.hello; send(); }
  if (m.lines) for (const t of m.lines) queue.push({ t, own: false });
  if (m.beat) {
    if (frozenSince) {
      own(`(background) the page runs again, after ${((Date.now() - frozenSince) / 1000).toFixed(1)} s`);
      frozenSince = 0;
    }
    beatAt = Date.now();
    visible = m.visible;
  }
  if (m.flush) send();
};

function own(text) {
  const d = new Date(), p = (n, w = 2) => String(n).padStart(w, "0");
  queue.push({ own: true, t: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
    `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}  ${text}` });
}

async function send() {
  if (busy || !to || (!queue.length && Date.now() - sentAt < QUIET)) return;
  busy = true;
  const batch = queue.slice(0, BATCH);
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 4000);
  let ok = false;
  try {
    const res = await fetch(to.url, { method: "POST", cache: "no-store", signal: ctl.signal,
      headers: { "Content-Type": "application/json", "X-BP-Token": to.token },
      body: JSON.stringify({ device: to.device, head: to.head, front: visible, frozen: !!frozenSince, at: Date.now(), lines: batch.map((x) => x.t) }) });
    ok = res.ok;
  } catch { /* no laptop now: they stay in the queue */ }
  clearTimeout(timer);
  busy = false;
  if (!ok) return;
  sentAt = Date.now();
  queue.splice(0, batch.length);
  if (batch.length) postMessage({ sent: batch.filter((x) => !x.own).length });
  if (queue.length >= BATCH) send();
}
setInterval(send, EVERY);

setInterval(() => {
  const now = Date.now(), gap = now - tick;
  tick = now;
  if (gap > 2000) { beatAt = beatAt && now; return; }  // this worker was stopped too: the whole app was asleep
  if (!frozenSince && visible && beatAt && now - beatAt > FROZEN_MS) {
    frozenSince = beatAt;
    own("(background) THE PAGE IS FROZEN: no sign of life for over 1.5 s, taps do nothing now (or an iPadOS question is open)");
    send();
  }
}, 500);
