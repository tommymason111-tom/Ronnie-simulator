// A MAP'S SIGN SHEETS, KEPT ON THE PHONE FOR THE NEXT TIME (28 Dec 2026). Squeezing them (astc.js) is most of what a map's signs take, and it came out the same every time. Now the squeezed sheets are put
// away on the phone itself (IndexedDB, 3 MB for the pub), and the next time they're read back.
//
// NOT SAVED WITH THE GAME AND DOWNLOADED, as the maps' shapes are (readymade.js): nine tenths of the signs, by area, have words on them in the phone's own letters (textures.js FONT). Made on another machine, their
// letters, where their lines break and even the size of some of them come out different.
//
// NEVER AN OLD ONE: a sheet's kept under a name that's worked out from every pixel of it as it was drawn just now, and from how it's squeezed (astc.js nameOf). A word changed, a new date, another font: another name, and it's
// squeezed as ever. So a sheet that has something different on it every time is never found, which is why nothing on one should be up to chance (the pub's WELCOME mat was).
//
//   openKept()                 its worker started and asked what there is, while the place is being made (main.js makePlace)
//   keeping()                  can this browser do it?
//   keptSheet(name, bytes)     its blocks (an ArrayBuffer of that size or more), or null: there isn't one, or it couldn't be read. Hand it back once they're on the chip: spare(buf)
//   keepSheet(name, buf, n)    its first n bytes put away. buf's handed over: nobody else can use it after. false: not this time (it's still busy with the last two), and it isn't handed over
//   spare()                    a buffer that's come back, to be used again, or null. (Six megabytes a sheet: the same one goes round, not a new one each)
//   restKept()                 no more of them for now: the worker goes once it's put away what it was given
// All the packing and storing is a worker's: the page waits for none of it. Anything that goes wrong or takes too long, and it's not asked again on this page: every sheet's squeezed, as it always was.
// (tests/astc.test.mjs, AS=kept; window.__noKept: without it)
const MOST = 24e6, SOON = 400, LONG = 1500;      // (how much is kept, the ones used longest ago going first; how long to wait for the list, asked for long before; and for a sheet, which takes 40 ms)
function box(MOST) {
  let db = null; const ask = (r) => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); }), over = (t) => new Promise((yes, no) => { t.oncomplete = yes; t.onerror = t.onabort = () => no(t.error); });
  const open = () => db || (db = new Promise((yes, no) => { const r = indexedDB.open('ronnie-sheets', 1); r.onupgradeneeded = () => { r.result.createObjectStore('z'); r.result.createObjectStore('about'); }; r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); }));
  const into = (u, s) => { const w = s.writable.getWriter(); w.write(u).catch(() => {}); w.close().catch(() => {}); return s.readable; };
  // (it comes out in 64 kB pieces, 30 MB of them for a map, and nobody clears up in here till long after: each let go of as it's copied)
  const drop = (b) => { if (b.transfer) b.transfer(0); };
  const does = {
    async names() { return { l: await ask((await open()).transaction('about').objectStore('about').getAllKeys()) }; },
    // (opened out into just the size it should be: any more or less, or a gzip that doesn't add up, and it's thrown away)
    async get({ name, bytes, old }) { const d = await open(), z = await ask(d.transaction('z').objectStore('z').get(name)); if (!z) return null;
      try { const u = old && old.byteLength >= bytes ? new Uint8Array(old, 0, bytes) : new Uint8Array(bytes), it = into(new Uint8Array(z), new DecompressionStream('gzip')).getReader(); let at = 0; for (;;) { const { done, value } = await it.read(); if (done) break; u.set(value, at); at += value.length; drop(value.buffer); } const n = z.byteLength; drop(z); if (at !== bytes) throw new Error(at + ' bytes for ' + bytes);
        const t = d.transaction('about', 'readwrite'), s = t.objectStore('about'); s.put({ n, at: Date.now() }, name); return { buf: u.buffer }; }
      catch (e) { const t = d.transaction(['z', 'about'], 'readwrite'); t.objectStore('z').delete(name); t.objectStore('about').delete(name); throw e; } },
    async put({ name, buf, bytes }) { const z = await new Response(into(new Uint8Array(buf, 0, bytes), new CompressionStream('gzip'))).arrayBuffer(), d = await open(), t = d.transaction(['z', 'about'], 'readwrite'), Z = t.objectStore('z'), A = t.objectStore('about'); Z.put(z, name); A.put({ n: z.byteLength, at: Date.now() }, name);
      const [names, all] = await Promise.all([ask(A.getAllKeys()), ask(A.getAll())]); let sum = 0; for (const [i, a] of all.map((a, i) => [i, a]).sort((p, q) => q[1].at - p[1].at)) if ((sum += a.n) > MOST) { Z.delete(names[i]); A.delete(names[i]); } await over(t); return { n: z.byteLength, buf }; },
  };
  self.onmessage = async ({ data: m }) => { let r = null; try { r = await does[m.k](m); } catch (e) { r = { err: String(e && e.message || e) }; } self.postMessage({ i: m.i, r }, r && r.buf ? [r.buf] : []); };
}
let W = null, dead = false, n = 0, busy = 0, done = false, names = null, old = null; const waits = new Map();
export const KEPT = { got: 0, put: 0, bytes: 0, ms: 0, why: '' };      // (this page's: how many read back and put away, their size put away, how long the reading took, why it's stopped: tests)
const can = () => { try { return !dead && !window.__noKept && !!window.indexedDB && typeof Worker !== 'undefined' && typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'; } catch (e) { return false; } };
const shut = () => { if (W) W.terminate(); W = null; names = old = null; busy = 0; for (const f of waits.values()) f(null); waits.clear(); };
const quit = (why) => { if (dead) return; dead = true; KEPT.why = String(why); console.warn('the kept sign sheets: ' + why); shut(); };
const ask = (m, send = []) => new Promise((yes) => { const i = ++n; waits.set(i, yes); try { W.postMessage({ ...m, i }, send); } catch (e) { waits.delete(i); yes({ err: String(e) }); } });
const inTime = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, 'late'))]);
export function openKept() {
  done = false; if (W || !can()) return;
  try { const src = URL.createObjectURL(new Blob([`(${box})(${MOST});`], { type: 'text/javascript' })); try { W = new Worker(src); } finally { setTimeout(() => URL.revokeObjectURL(src), 5000); }
    W.onmessage = ({ data: { i, r } }) => { const f = waits.get(i); waits.delete(i); if (f) f(r); }; W.onerror = (e) => quit(e.message || 'its worker stopped'); names = ask({ k: 'names' }).then(r => { if (r && r.err) quit(r.err); return new Set((r && r.l) || []); }); } catch (e) { quit(e); }
}
export const keeping = () => { if (!W) openKept(); return !!W && can(); };
export async function keptSheet(name, bytes) {
  if (!keeping()) return null; const t0 = performance.now(), l = await inTime(names, SOON); if (l === 'late') { quit('no answer'); return null; } if (!l.has(name) || !W) return null;
  const back = spare(), r = await inTime(ask({ k: 'get', name, bytes, old: back }, back ? [back] : []), LONG); if (r === 'late') { quit('a sheet took too long'); return null; } if (!r || !r.buf) { l.delete(name); if (r && r.err) console.warn('a kept sign sheet: ' + r.err); return null; }
  KEPT.got++; KEPT.ms += performance.now() - t0; return r.buf;
}
export function keepSheet(name, buf, bytes) {
  if (!W || busy >= 2 || !can()) return false; busy++; const l = names;
  ask({ k: 'put', name, buf, bytes }, [buf]).then(async (r) => { if (!r) return; busy--; if (r.err) return quit(r.err); spare(r.buf); KEPT.put++; KEPT.bytes += r.n; (await l).add(name); if (done && !busy) shut(); }); return true;
}
export function spare(buf) { if (buf) { if (W) old = buf; return null; } const b = old; old = null; return b; }
export function restKept() { done = true; if (!busy) shut(); }
