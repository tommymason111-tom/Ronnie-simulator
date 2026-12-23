// THE PEOPLE'S MODELS, DOWNLOADED OFF THE GAME'S OWN THREAD (2026-12-22). A download stops while the page is busy: once the little the
// browser keeps ready for it is full, the line waits for the page to take it, and building a level is one long busy moment. On a phone's
// line one model took sixteen seconds to come down through it instead of three, and everyone else was still waiting to be asked for. So a
// little worker does the downloading, and keeps the queue as well: it goes from one to the next whatever the page is doing.
//   pull(url, { first, zip }) -> the file (an ArrayBuffer). zip: the same file zipped up, to be fetched instead (a model's 40% smaller) and unzipped
//     in the worker; url itself if there isn't one, it's broken, or this browser can't unzip. first: somebody's waiting for it: before the rest, which wait while any of these are coming
//   sooner(url): one already asked for is wanted now; stirs(): goes up at every sign something's still coming (castwait.js)
//   unstick(urls): these have stopped dead: given up on, so whoever asked can ask again
// Nothing heard of one for ten seconds: asked for again, once, then given up on (whoever wanted it asks again a few times, js/ragdoll.js bringModel): never waited on for ever
//   away(): the worker's doing it (false: no worker here, an old browser, or it broke: each is fetched here, as it always was)
// tests/downloads.test.mjs
const SRC = `const Q = [], ON = new Map(), FIRST = 6, REST = 4, QUIET = 10; let till = 0;
const n = (f) => { let k = 0; for (const j of ON.values()) if (j.first === f) k++; return k; };
function next() { for (;;) { const a = Q.findIndex(j => j.first), f = n(true), now = performance.now();
  if (a >= 0) { if (f >= FIRST) return; run(Q.splice(a, 1)[0]); continue; }
  if (!Q.length || n(false) >= REST) return; if (f && now < till) { setTimeout(next, till - now + 50); return; } run(Q.shift()); } }
async function run(j) { ON.set(j.id, j);
  try { let out = null; if (j.zip && typeof DecompressionStream !== 'undefined') try { out = await get(j, j.zip, true); } catch (e) { if (j.dead) throw e; }
    if (!out) out = await get(j, j.url); postMessage({ id: j.id, out }, [out]); }
  catch (e) { postMessage({ id: j.id, error: String(e && e.message || e), dead: !!j.dead }); }
  ON.delete(j.id); next(); }
async function get(j, url, zip, again) { const c = j.c = new AbortController(); let quiet = 0; const w = setInterval(() => { if (++quiet >= QUIET) c.abort(); }, 1000);
  try { let told = 0, res = await fetch(url, { signal: c.signal }); if (!res.ok) throw new Error('model ' + res.status + ' ' + url); quiet = 0; postMessage({ id: j.id, stir: 1 });
    if (zip) res = new Response(res.body.pipeThrough(new DecompressionStream('gzip')));
    let out; if (!res.body || !res.body.getReader) out = await res.arrayBuffer(); else { const rd = res.body.getReader(), got = []; let k = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; quiet = 0; got.push(value); k += value.length; const t = performance.now(); if (t - told > 300) { told = t; postMessage({ id: j.id, stir: 1 }); } }
      const all = new Uint8Array(k); let at = 0; while (got.length) { const g = got.shift(); all.set(g, at); at += g.length; } out = all.buffer; }
    return out; }
  catch (e) { if (j.dead || quiet < QUIET) throw e; if (again) { j.dead = true; throw e; } } finally { clearInterval(w); }
  return get(j, url, zip, true); }
onmessage = (e) => { const m = e.data, i = Q.findIndex(j => j.id === m.id);
  if (m.url) { if (m.first) till = performance.now() + 20000; Q.push({ id: m.id, url: m.url, zip: m.zip, first: !!m.first }); }
  else if (m.first) { till = performance.now() + 20000; const j = i >= 0 ? Q[i] : ON.get(m.id); if (j) j.first = true; }
  else if (m.stop) { const j = ON.get(m.id); if (j) { j.dead = true; if (j.c) j.c.abort(); } }
  next(); }; postMessage({ hi: 1 });`;
let up = null; const isUp = new Promise(r => { up = r; });
let W = null, broke = false, ids = 0, stirred = 0, heard = 0, asked = -1; const JOBS = new Map(), HERE = new Map();
export const stirs = () => stirred;
export const away = () => !broke && typeof Worker !== 'undefined' && typeof Blob !== 'undefined';
export const PULLED = [];      // [file, when it was asked for, when it was in]: the tests and the measuring
function worker() {
  if (W) return W;
  const u = URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' })); W = new Worker(u, { name: 'downloads' });
  W.onerror = (e) => { if (e.preventDefault) e.preventDefault(); shut(e.message || 'it failed to start'); };
  W.onmessage = (e) => { const m = e.data, j = JOBS.get(m.id); heard++; if (m.hi) { up(); return; } if (!j) return; stirred++; if (m.stir) return; JOBS.delete(m.id);
    if (m.out) { note(j); j.yes(m.out); } else if (m.dead) j.no(new Error('model stopped dead ' + j.url)); else here(j.url).then(j.yes, j.no); };      // (it couldn't be had from in there: tried from here before giving up on it)
  return W;
}
// (started as soon as there's anything to load, and it's up and running before the page is held up by anything: a worker can't start while the page is busy)
export const upSoon = (ms = 1500) => (away() ? Promise.race([worker() && isUp, new Promise(r => setTimeout(r, ms))]) : Promise.resolve());
const note = (j) => { PULLED.push([j.url.split('/').pop().split('?')[0], Math.round(j.t), Math.round(performance.now())]); };
function shut(why) { if (broke) return; broke = true; console.warn('downloads: done on the page\'s own thread:', why); try { if (W) W.terminate(); } catch (e) {} W = null;
  up(); const all = [...JOBS.values()]; JOBS.clear(); for (const j of all) here(j.url).then(j.yes, j.no); }
async function here(url, again) { const c = typeof AbortController === 'function' ? new AbortController() : null, j = { url, t: performance.now() }; if (c) HERE.set(url, c); let quiet = 0; const w = setInterval(() => { if (++quiet >= 10 && c) c.abort(); }, 1000);
  try { const res = await fetch(url, c ? { signal: c.signal } : {}); if (!res.ok) throw new Error('model ' + res.status + ' ' + url); stirred++; quiet = 0;
    if (!res.body || !res.body.getReader) return await res.arrayBuffer();
    const rd = res.body.getReader(), got = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; got.push(value); n += value.length; stirred++; quiet = 0; }
    const all = new Uint8Array(n); let at = 0; while (got.length) { const g = got.shift(); all.set(g, at); at += g.length; } note(j); return all.buffer; }
  catch (e) { if (again || quiet < 10) throw e; } finally { clearInterval(w); HERE.delete(url); }
  return here(url, true); }
export function pull(url, { first = false, zip = '' } = {}) {
  const full = new URL(url, document.baseURI).href; if (!away()) return here(full);
  return new Promise((yes, no) => { const j = { id: ++ids, url: full, yes, no, t: performance.now() }; JOBS.set(j.id, j);
    try { worker().postMessage({ id: j.id, url: full, zip: zip && new URL(zip, document.baseURI).href, first }); } catch (e) { shut(e && e.message); } });
}
const stem = (u) => u.split('?')[0].replace(/\.\w+$/, '');      // (a model's own hands and the rest go with it)
export function sooner(url) { const full = stem(new URL(url, document.baseURI).href); if (W) for (const j of JOBS.values()) if (stem(j.url) === full) W.postMessage({ id: j.id, first: true }); }
export function unstick(urls) { const all = new Set(urls.map(u => new URL(u, document.baseURI).href)); for (const [u, c] of HERE) if (all.has(u)) c.abort();
  if (!JOBS.size) return; if (asked === heard) return shut('it stopped answering'); asked = heard;
  for (const j of JOBS.values()) if (W && all.has(j.url)) W.postMessage({ id: j.id, stop: true }); }
