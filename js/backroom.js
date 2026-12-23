// THE BACK ROOM: heavy sums done off the game's own thread (2026-12-22, "it freezes when you click on play / when you eat").
// A worker that works out shapes (js/backwork.js: every food's close-up and far shapes, the bites cut out of them, the
// belly's looks) while the game plays on: it was ~12 seconds of work a phone did on the game's own thread, in the
// first minutes of a game, a stall at a time.
//   ask(kind, data, { urgent, give }) -> a promise of the answer (rejected if there's no back room: the caller then does it itself)
//   usable(): there's a back room, or there may be one in a moment; up(): it's there now
// One job at a time, so an urgent one (a bite being eaten now) is never behind more than the job in hand.
// The worker can't read the page's import map, so its modules (small ones, already in the browser's cache) are
// fetched as text, their import addresses filled in from the map, and started from there. If any of it isn't allowed or fails
// (an old browser), usable() says no and everything's done the way it was, a slice at a time.
// It has twelve seconds to start from when it's asked to (its files fetched and all: one that never came left every job waiting for good, and in
// Search & Destroy nobody with a gun in their hands), and fifteen for a job, counted in the page's own time (held up building a level, no time has passed).
// Then it's shut, and everything's made on the page.
// sessionStorage rs_backroom = '0': none of it.
const off = () => { try { return sessionStorage.getItem('rs_backroom') === '0'; } catch (e) { return false; } };
let W = null, state = 'none', quiet = 0, n = 0, cur = null, urls = [];      // state: none, starting, up, dead
const Q = [];
export const backStats = { jobs: 0, ms: 0, wait: 0, failed: 0, start: 0 };
export const usable = () => state !== 'dead' && !off() && typeof Worker !== 'undefined';
export const up = () => state === 'up';

function addresses() { const el = document.querySelector('script[type="importmap"]'); return JSON.parse(el.textContent).imports; }
const IMPORT = /^(import\b[^'"]*|\}\s*from\s*|export\b[^'"]*\bfrom\s*)(['"])([^'"]+)\2/gm;
async function moduleUrl(address, map, seen) {      // (address: absolute)
  if (seen.has(address)) return seen.get(address);
  const p = (async () => {
    const res = await fetch(address); if (!res.ok) throw new Error('back room: ' + res.status + ' ' + address);
    const text = await res.text(), want = new Map(); for (const m of text.matchAll(IMPORT)) want.set(m[3], null);
    for (const s of want.keys()) want.set(s, await resolve(s, address, map, seen));
    const out = text.replace(IMPORT, (_, a, q, s) => a + q + want.get(s) + q), u = URL.createObjectURL(new Blob([out], { type: 'text/javascript' })); urls.push(u); return u; })();
  seen.set(address, p); return p;
}
function resolve(spec, from, map, seen) {
  if (map[spec] && !spec.startsWith('.')) return new URL(map[spec], document.baseURI).href;      // (three itself: straight from where it is)
  for (const k in map) if (k.endsWith('/') && !k.startsWith('.') && spec.startsWith(k)) return moduleUrl(new URL(map[k] + spec.slice(k.length), document.baseURI).href, map, seen);
  const abs = new URL(spec, from.split('?')[0]).href, base = new URL('.', document.baseURI).href, key = abs.startsWith(base) ? './' + abs.slice(base.length) : null;
  return moduleUrl(key && map[key] ? new URL(map[key], document.baseURI).href : abs, map, seen);
}
// (opened once the game's up (main.js), not while it loads: the memory a phone needs then is the most it ever needs)
export function open() {
  if (state !== 'none' || !usable()) return; state = 'starting'; quiet = 0; const t0 = performance.now();
  const watch = setInterval(() => { if (state === 'dead') clearInterval(watch); else if (state === 'starting') { if (++quiet > 24) shut('it never started'); } else if (cur && ++quiet > 30) shut('it stopped answering'); }, 500);
  (async () => {
    const map = addresses(), entry = new URL('./js/backwork.js', document.baseURI).href;
    const url = await resolve(entry, entry, map, new Map());
    if (state !== 'starting') return;      // (given up on already)
    W = new Worker(url, { type: 'module', name: 'back room' });
    W.onerror = (e) => { if (e.preventDefault) e.preventDefault(); shut(e.message || 'it failed to start'); };
    W.onmessage = (e) => { const m = e.data;
      if (m.up) { if (state !== 'starting') return; state = 'up'; backStats.start = Math.round(performance.now() - t0); for (const u of urls) URL.revokeObjectURL(u); urls = []; next(); return; }
      if (!cur || m.id !== cur.id) return; const j = cur;
      if (m.need && j.give && !j.gave) { j.gave = true; W.postMessage({ id: j.id, kind: j.kind, data: j.data, given: j.give() }); return; }      // (it hasn't got the shape the job's about: sent)
      cur = null; backStats.jobs++; backStats.ms += m.ms || 0; next();
      if (m.error || m.need) { backStats.failed++; console.warn('back room:', j.kind, m.error || 'no shape'); j.no(new Error(m.error || 'no shape')); } else j.yes(m.out); };
  })().catch((e) => shut(e && e.message));
}
function shut(why) {
  if (state === 'dead') return; state = 'dead'; console.warn('back room shut, its work is done on the game\'s own thread:', why); try { if (W) W.terminate(); } catch (e) {} W = null; for (const u of urls) URL.revokeObjectURL(u); urls = [];
  const all = cur ? [cur, ...Q] : Q.slice(); cur = null; Q.length = 0; for (const j of all) j.no(new Error('back room shut'));
}
function next() { if (state !== 'up' || cur || !Q.length) return; cur = Q.shift(); quiet = 0; backStats.wait = Math.max(backStats.wait, performance.now() - cur.t); try { W.postMessage({ id: cur.id, kind: cur.kind, data: cur.data }); } catch (e) { const j = cur; cur = null; j.no(e); next(); } }
export function ask(kind, data, { urgent = false, give = null } = {}) {
  if (!usable()) return Promise.reject(new Error('no back room'));      // (before it's open: kept till it is)
  return new Promise((yes, no) => { const j = { id: ++n, kind, data, give, yes, no, t: performance.now() }; if (urgent) Q.unshift(j); else Q.push(j); next(); });
}
