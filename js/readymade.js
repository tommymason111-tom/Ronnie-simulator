// READY-MADE PLACES (owner, 28 Dec: "every map saved finished, so the phone opens it instead of building it"): a place's shapes, put together, shaded and packed beforehand (tools/ready.mjs) and saved in
// assets/ready/<place>.bin. The level's own code still runs, for everything else there is to a place (js/levels/standin.js says how), so it's the same place, with the same doors, seats and moving parts.
//   haveReady(place)    start fetching it (nothing if it's on its way or here); (place, true): as it's picked, while they're still in the menus (main.js gameAhead). Then it's kept as it came, 6 MB of it, and not
//                       opened out (90 MB) till it's wanted
//   putUp(place, build, scene) the place from its file, in an empty scene -> its room, or null: there isn't one, or it won't do (an older file, a thing whose model didn't come, no worker, half a download), and it's built as ever
//   letReady(place)     what's been fetched is let go of (somewhere else picked)
// A file says which code it was made from (js/readylist.js: tools/ready.mjs writes it, and tools/stamp.py takes out any whose level has changed since, so an old one can't go out with a new level), and
// how many shapes the level asked for, in order: any different here, and the place is built the old way. (tests/readymade.test.mjs; docs/WHERE.md "Ready-made places")
import * as THREE from 'three';
import { readyCodec } from './levels/readycodec.js';
import { MODE, reseed, UNWANTED } from './levels/standin.js';
import { PACKED } from './crew.js';
import { READY_FILES } from './readylist.js';
import { inAlready } from './newitems.js';

const off = () => { try { return window.__noReady || sessionStorage.getItem('rs_noready') === '1' || typeof DecompressionStream === 'undefined' || typeof Worker === 'undefined'; } catch (e) { return true; } };
const url = (place) => { const f = READY_FILES[place]; return f && 'assets/ready/' + place + '.bin?r=' + f.file; };

// (in the worker: the file as it comes, a piece at a time: first what's in it, then its shapes a block at a time, each unzipped and read as soon as it's whole)
function reader() {
  const C = self.CODEC; let have = [], n = 0, head = null, at = 0, work = Promise.resolve();
  const take = (k) => { const out = new Uint8Array(k); let o = 0; while (o < k) { const c = have[0], m = Math.min(c.length, k - o); out.set(m === c.length ? c : c.subarray(0, m), o); o += m; if (m === c.length) have.shift(); else have[0] = c.subarray(m); } n -= k; return out; };
  const open = async (u) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  let size = -1, on = false, end = false; const go = async () => { for (;;) {
    if (!head) { if (size < 0) { if (n < 8) return; const d = new DataView(take(8).buffer); if (d.getUint32(0, true) !== 0x31595352) throw new Error('not a saved place'); size = d.getUint32(4, true); } if (n < size) return;
      head = JSON.parse(new TextDecoder().decode(await open(take(size)))); self.postMessage({ head: { ...head, blocks: head.blocks.length } }); continue; }
    const b = on && head.blocks[at]; if (on && end && (at < head.blocks.length && n < (b ? b.z : 1))) throw new Error('cut short'); if (!b || n < b.z) return; const list = C.read(await open(take(b.z)), b.m), send = []; for (const g of list) { for (const a of g.a) send.push(a.v.buffer); if (g.ix) send.push(g.ix.buffer); }
    self.postMessage({ block: at, from: b.f, list }, [...new Set(send)]); at++; if (at === head.blocks.length) self.postMessage({ done: true }); } };
  self.onmessage = (e) => { const m = e.data; if (m.open) on = true; else if (m.end) end = true; else { have.push(new Uint8Array(m.c)); n += m.c.byteLength; } work = work.then(go).then(() => { if (end && !head) throw new Error('cut short'); }); work.catch(err => self.postMessage({ err: String(err && err.message || err) })); };
}

const HAVE = new Map();      // place -> what's come of it (whole: all of it's down the line)
export const isReady = (place) => !off() && !!READY_FILES[place];
export function haveReady(place, later = false) {
  const u = !off() && url(place); if (!u) return null; const had = HAVE.get(place); if (had) { if (!later) had.open(); return had; } for (const p of HAVE.keys()) letReady(p);
  const R = { place, blocks: [], got: 0, w: null, gone: false, later, t0: performance.now(), open() { R.later = false; if (R.w) R.w.postMessage({ open: 1 }); } }; HAVE.set(place, R); let yes, no, opened, shut, here; R.here = new Promise(r => { here = r; }); R.head = new Promise((a, b) => { opened = a; shut = b; }); R.all = new Promise((a, b) => { yes = a; no = b; }); R.all.catch(() => {}); R.head.catch(() => {});
  const fail = (e) => { if (R.gone) return; console.warn('the saved ' + place + ':', e && e.message || e); R.bad = String(e && e.message || e); R.stop(); shut(e); no(e); here(); }; R.left = here; R.quit = () => { const e = new Error('let go of'); shut(e); no(e); }; R.stop = () => { if (R.w) R.w.terminate(); R.w = null; if (R.ab) R.ab.abort(); R.ab = null; };
  (async () => {
    const src = URL.createObjectURL(new Blob([`self.CODEC = (${readyCodec})();\n(${reader})();`], { type: 'text/javascript' })); try { R.w = new Worker(src); } finally { setTimeout(() => URL.revokeObjectURL(src), 5000); }
    R.w.onmessage = ({ data: m }) => { if (m.err) fail(m.err); else if (m.head) { R.h = m.head; opened(m.head); } else if (m.done) { R.ms = performance.now() - R.t0; R.w.terminate(); R.w = null; yes(); } else { m.list.forEach((g, i) => { R.blocks[m.from + i] = g; }); } }; R.w.onerror = (e) => fail(e.message || 'its worker stopped'); if (!R.later) R.open();
    R.ab = new AbortController(); const r = await fetch(u, { signal: R.ab.signal }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const it = r.body.getReader(); for (;;) { const { done, value } = await it.read(); if (R.gone || !R.w) return here(); if (done) break; R.got += value.length; const c = value.byteLength === value.buffer.byteLength ? value.buffer : value.slice().buffer; R.w.postMessage({ c }, [c]); }
    R.ab = null; R.whole = true; here(); performance.mark('up: its file is here'); R.w.postMessage({ end: true });
  })().catch(fail);
  return R;
}
export function letReady(place) { const R = HAVE.get(place); if (!R) return; HAVE.delete(place); R.gone = true; R.bad = R.bad || 'let go of'; R.stop(); R.left(); R.quit(); R.blocks = []; }      // (whoever's waiting for the rest of it is told: they'd wait for ever)

// (per: what there's one of for each copy, not each corner, the labels on Lewis's glasses say: taken for a corner's, they were wrong, and on an iPhone the glasses weren't drawn at all)
// a stand-in filled: from here on it's an ordinary shape, as the level would have made it (one that was packed for the chip in the saving is marked so: memory.js packLevel leaves it be)
function fill(g, s, { a, ix }) {
  g.isStandIn = false; for (const k in g.attributes) delete g.attributes[k]; g.index = null;
  for (const { k, v, s: n, norm } of a) g.setAttribute(k, s.per && s.per[k] ? new THREE.InstancedBufferAttribute(v, n, norm, s.per[k]) : new THREE.BufferAttribute(v, n, norm)); if (ix) g.setIndex(new THREE.BufferAttribute(ix, 1));
  for (const q of s.gr || []) g.addGroup(q[0], q[1], q[2]); if (s.u) Object.assign(g.userData, s.u); if (s.p) PACKED.add(g);
  if (s.has & 1) g.boundingBox = s.box.clone(); else if (!g.boundingBox) g.boundingBox = null; if (s.has & 2) g.boundingSphere = s.sphere.clone();
}
export const readyStats = { used: 0, old: [], ms: 0, waited: 0, at: '' };      // (at: what putting one up is waiting for, or doing)
if (typeof window !== 'undefined') window.__readyNow = () => { const R = [...HAVE.values()][0]; return { at: readyStats.at, n: MODE.n, ...(R ? { got: R.got, whole: !!R.whole, head: !!R.h, blocks: R.blocks.length, of: R.h && R.h.blocks.length, later: R.later, bad: R.bad, w: !!R.w } : {}) }; };
// (stop(): not wanted any more? Then it gives up, wherever it's got to, and throws UNWANTED)
export async function putUp(place, build, scene, stop = null) {
  const R = haveReady(place); if (!R) return null; const B = R.blocks, done = () => { if (HAVE.get(place) === R) letReady(place); }, no = (why) => { readyStats.old.push(place + ': ' + why); console.warn('the ' + place + ' is built the old way: ' + why); done(); return null; };      // (B: somewhere else asked for while this goes up lets go of the file, not of what's already come out of it)
  if (!inAlready(place)) return no('something new isn\'t in');
  readyStats.at = 'its list'; let h; try { h = await R.head; } catch (e) { return no(R.bad || 'no file'); } if (h.place !== place || h.file !== READY_FILES[place].file) return no('another version\'s file');
  const t0 = performance.now(), want = new Map(); h.shapes.forEach((s, i) => { s.i = i; s.g = null; s.box = new THREE.Box3(new THREE.Vector3(...s.b.slice(0, 3)), new THREE.Vector3(...s.b.slice(3))); s.sphere = new THREE.Sphere(new THREE.Vector3(...s.c.slice(0, 3)), s.c[3]); want.set(s.n, s); });
  Object.assign(MODE, { n: 0, want, asked: h.asked, a: 0, cells: h.cells, sides: h.sides, s: 0 }); reseed(); MODE.stop = stop; MODE.on = 2; readyStats.at = 'making it'; let room = null, why = '';
  try { room = await build(scene); } catch (e) { why = String(e && e.message || e); if (why !== UNWANTED) console.warn(e); } finally { MODE.on = 0; Object.assign(MODE, { stop: null, want: null, asked: null, cells: null, sides: null }); reseed(); }
  const over = () => { if (stop && stop()) { done(); throw new Error(UNWANTED); } }; over(); if (!why && (MODE.n !== h.n || MODE.a !== h.asked.length || MODE.s !== h.sides.length || h.shapes.some(s => !s.g))) why = `it asked for ${MODE.n} shapes, the file's for ${h.n}`;
  if (!why) scene.traverse(o => { if (!why && o.geometry && o.geometry.isStandIn && !want.has(o.geometry.n)) why = 'a thing in it isn\'t in its file (shape ' + o.geometry.n + ')'; });      // (an old shape stood in for a new model that isn't in: it'd be drawn with nothing in it)
  if (why) return no(why);
  readyStats.ms = performance.now() - t0; readyStats.at = 'its shapes'; try { await R.all; } catch (e) { return no(R.bad || 'half a file'); } over(); readyStats.waited = performance.now() - t0 - readyStats.ms;
  for (const s of h.shapes) { fill(s.g, s, B[s.i]); B[s.i] = null; s.g = null; }
  readyStats.at = 'done'; done(); readyStats.used++; return room;
}
