// THE GUNS' CLOSE-UP SHAPES, PUT AWAY WHILE NOBODY'S NEAR THEM (GUN GAME on an iPhone: js/gungame.js). A gun's three shapes
// are close up, across the room and far off; the close-up ones are most of it (0.5 to 0.9 MB each, and the same again on the
// graphics card, 13 of them). GUN GAME has every gun in it, but you only ever hold the next one or two and only ever stand right
// next to somebody now and then, so an iPhone keeps the close-up shape of the guns round your own step, and of any gun
// somebody's holding close by. The rest wait in a Blob (kept by the browser, outside the page's own memory), as bytes: back in
// a millisecond, not built again (20 to 150), and never missing: till it's back a gun wears its across-the-room shape.
// (A rebuilt gun, js/weapons/baked.js, is never on the shelf: its big shape's only fetched for the ones you carry and goes by itself, and its small one's what everybody else's is drawn with)
//   put(id): away; back(id): a promise, kept once it's here again; low(id): is it away? stats: how much is here
import * as THREE from 'three';
import { gunCached } from './sndkit.js';
import { restModel, wakeModel, setLod } from './weapons/asset.js';

const PARTS = ['body', 'mag', 'act', 'spin'], shelf = new Map(), coming = new Map();
export const shelfStats = { put: 0, back: 0, worst: 0 };
export const low = (id) => { const m = gunCached(id); return !!(m && m.low); };
export const bytesOf = (g) => { let n = 0; for (const k of PARTS) if (g && g[k]) { for (const a of Object.values(g[k].attributes)) n += a.array.byteLength; if (g[k].index) n += g[k].index.array.byteLength; } return n; };
// how much of the close-up shapes is in memory right now, of these guns
export const heldBytes = (ids) => ids.reduce((s, id) => { const m = gunCached(id); return s + (m && !m.low ? bytesOf(m.lods[0]) : 0); }, 0);

function pack(g) {
  const bufs = [], parts = {}; let at = 0;
  const add = (arr) => { const pad = (4 - at % 4) % 4; if (pad) { bufs.push(new Uint8Array(pad)); at += pad; } const o = { at, n: arr.length, T: arr.constructor }; bufs.push(arr); at += arr.byteLength; return o; };
  for (const k of PARTS) { const b = g[k]; if (!b) { parts[k] = null; continue; } const A = {}; for (const [n, a] of Object.entries(b.attributes)) A[n] = { ...add(a.array), s: a.itemSize, z: a.normalized };
    parts[k] = { A, I: b.index ? add(b.index.array) : null, box: b.boundingBox && b.boundingBox.clone(), ball: b.boundingSphere && b.boundingSphere.clone(), ud: b.userData }; }
  return { blob: new Blob(bufs), parts, tris: g.tris, mats: g.mats };
}
function unpack(S, buf) {
  const g = { tris: S.tris, mats: S.mats };
  for (const k of PARTS) { const P = S.parts[k]; if (!P) { g[k] = null; continue; } const b = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(P.A)) b.setAttribute(n, new THREE.BufferAttribute(new a.T(buf, a.at, a.n), a.s, a.z));
    if (P.I) b.setIndex(new THREE.BufferAttribute(new P.I.T(buf, P.I.at, P.I.n), 1)); b.boundingBox = P.box && P.box.clone(); b.boundingSphere = P.ball && P.ball.clone(); b.userData = P.ud; g[k] = b; }
  return g;
}
// (guns: the ones that are out, whose shapes change over)
export function put(id, guns = []) {
  const m = gunCached(id); if (!m || m.low || typeof Blob === 'undefined' || !Blob.prototype.arrayBuffer) return false; const g0 = restModel(m); if (!g0) return false;
  try { if (!shelf.has(id)) shelf.set(id, pack(g0)); } catch (e) { wakeModel(m, g0); return false; }
  for (const g of guns) if (g && g.userData.model === m && !(g.userData.lod > 0)) setLod(g, 0); for (const k of PARTS) if (g0[k]) g0[k].dispose(); shelfStats.put++; return true;
}
export function back(id, guns = () => []) {
  const m = gunCached(id); if (!m || !m.low) return Promise.resolve(); if (coming.has(id)) return coming.get(id); const S = shelf.get(id); if (!S) return Promise.resolve();
  const p = S.blob.arrayBuffer().then(buf => { const t = performance.now(); if (!m.low) return; wakeModel(m, unpack(S, buf)); for (const g of guns()) if (g && g.userData.model === m && !(g.userData.lod > 0)) setLod(g, 0); shelfStats.back++; shelfStats.worst = Math.max(shelfStats.worst, performance.now() - t); })
    .catch(e => console.warn('gun shelf', id, e)).finally(() => coming.delete(id));
  coming.set(id, p); return p;
}
// (the match over: everything back where it was found, so the next game of anything has its guns whole)
export async function backAll() { for (const id of [...shelf.keys()]) await back(id); shelf.clear(); }
