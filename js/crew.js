// THE CREW: a few workers that do a level's heavy sums (levels/bakecore.js) while the page stays free to draw. The shapes'
// arrays are handed over and handed back, never copied. Taken on as a game starts to load, let go the moment the level's
// packed. hire() gives null where a browser has no workers, or won't start one (then the page does the sums itself, a
// piece at a time: slower, the same picture).
import { bakeCore } from './levels/bakecore.js';

export const CORE = bakeCore();      // (the page's own copy)
export const PACKED = new WeakSet();      // (shapes made ready for the chip already: memory.js packLevel leaves them be)
// the crew at work on the game that's loading (null: none)
let now = null;
export const crewNow = () => now;
export async function takeOn() { letOff(); now = await hire(); return now; }
export function letOff() { if (now) now.free(); now = null; CORE.rest(); }

// (runs in the worker)
function hand() {
  const C = self.CORE; let B = null, id = 0; const kept = new Map(), now = () => performance.now();
  self.onmessage = (e) => { const m = e.data; let out = {}, send = []; const t0 = now(), seal = (...a) => { out = B.seal(...a); send = out.A.map(a => a.v.buffer); if (out.index) send.push(out.index.buffer); };
    try {
      if (m.do === 'setup') B = C.baker(m.o);
      else if (m.do === 'patch') { const L = B.start(m, m.light); if (L) { out = { sum: L.sum, cnt: L.cnt, id: ++id }; kept.set(id, [m, L.LA]); } else seal(m); }
      else if (m.do === 'seal') { const k = kept.get(m.id); kept.delete(m.id); seal(...k, m.norm); }
      else if (m.do === 'pack') { out.shapes = m.shapes.map(({ A, share }) => ({ index: C.pack(A, share), A })); for (const s of out.shapes) { if (s.index) send.push(s.index.buffer); for (const a of s.A) send.push(a.v.buffer); } send = [...new Set(send)]; }
    } catch (err) { out = { err: String(err && err.stack || err) }; send = []; }
    out.ms = now() - t0; self.postMessage({ n: m.n0, out }, send); };
}

const OFF = () => { try { return typeof Worker === 'undefined' || sessionStorage.getItem('rs_nocrew') === '1'; } catch (e) { return typeof Worker === 'undefined'; } };
async function hire(want = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1))) {
  if (OFF()) return null;
  const W = []; let url = null;
  try {
    url = URL.createObjectURL(new Blob([`self.CORE = (${bakeCore})();\n(${hand})();`], { type: 'text/javascript' }));
    for (let i = 0; i < want; i++) { const w = { w: new Worker(url), load: 0, wait: new Map(), dead: null }; W.push(w);
      w.w.onmessage = (e) => { const q = w.wait.get(e.data.n); if (!q) return; w.wait.delete(e.data.n); w.load -= q.size; if (e.data.out.err) q.no(new Error('crew: ' + e.data.out.err)); else q.ok(e.data.out); };
      // (one that dies takes the shapes it had with it: the build stops, and main.js starts the page again behind the loading screen. Without a crew next time)
      w.w.onerror = (e) => { w.dead = new Error('crew: ' + (e && e.message || 'a worker stopped')); try { sessionStorage.setItem('rs_nocrew', '1'); } catch (er) {} for (const q of w.wait.values()) q.no(w.dead); w.wait.clear(); }; }
  } catch (e) { for (const w of W) w.w.terminate(); if (url) URL.revokeObjectURL(url); return null; }
  let n = 0;
  // on: which worker (-1: whoever has least on); size: roughly how much work it is
  const ask = (on, m, send = [], size = 1) => { const w = on >= 0 ? W[on] : W.reduce((a, b) => b.load < a.load ? b : a); if (w.dead) return Promise.reject(w.dead);
    return new Promise((ok, no) => { const k = ++n; w.wait.set(k, { ok, no, size }); w.load += size; m.n0 = k; w.w.postMessage(m, send); }).then(o => { o.on = W.indexOf(w); return o; }); };
  const crew = { size: W.length, ask, all: (m) => Promise.all(W.map((w, i) => ask(i, { ...m }))), free() { for (const w of W) w.w.terminate(); W.length = 0; } };
  // (are they there? Nothing's handed over until each has answered)
  let t = 0; const ok = await Promise.race([crew.all({ do: 'hello' }).then(() => true, () => false), new Promise(r => { t = setTimeout(r, 3000, false); })]);
  clearTimeout(t); URL.revokeObjectURL(url); if (!ok) { crew.free(); return null; }
  return crew;
}
