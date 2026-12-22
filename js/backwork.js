// WHAT THE BACK ROOM DOES (js/backroom.js starts it as a worker; nothing in the game imports this). Every job is the very
// function the game would call itself, so the answer's the same to the last bit (tests/backroom.test.mjs).
//   hi { type, print } | { key } + given: a food's close-up shape, made one solid piece and see-through from nowhere
//   far { key, type, budget }: the far shape made from a close-up       cut { key, type, frac }: a bite out of a shape
//   belly { st, shirt }: one look of the belly
//   grip { hand, surf, spec, s }: a hand fitted round a thing (js/grips.js fitGrip)
//   gun { id, q }: a gun's parts at a level of detail; gunart { id }: its picture for the shop, as triangles (js/weapons/asset.js)
// The shapes jobs are about are kept by name (KEEP of them, the last used); one it hasn't got: a food's own is made
// again here, anything else it asks for (need) and is given.
import * as THREE from 'three';
import { sealSolid } from './geo.js';
import { HI } from './foodmodels.js';
import { HI2 } from './foodveg.js';
import { giveBrandPrint } from './brands.js';
import { biteCutSteps, farSteps, solidOnly, farPre, foodStats } from './foodcut.js';
import { bellyLook } from './belly.js';
import { fitGrip, surfaceFrom } from './grips.js';
import { wpnGeos, wpnArt, dropGeos } from './weapons/asset.js';

const hands = new Map(), surfs = new Map();
const HIALL = { ...HI, ...HI2 }, KEEP = 3, shapes = new Map(), never = () => false;
const keep = (k, g) => { shapes.delete(k); shapes.set(k, g); if (shapes.size > KEEP) shapes.delete(shapes.keys().next().value); return g; };
const run = (it) => { let r = it.next(); while (!r.done) r = it.next(); return r.value; };
export function unpack(p) {
  const g = new THREE.BufferGeometry(); for (const k in p.attrs) g.setAttribute(k, new THREE.BufferAttribute(p.attrs[k].array, p.attrs[k].itemSize, p.attrs[k].normalized)); if (p.index) g.setIndex(new THREE.BufferAttribute(p.index, 1)); return g;
}
const vec = (v) => [v.x, v.y, v.z];
export function pack(g, copy) {      // (copy: the shape's kept here too)
  const p = { attrs: {}, box: g.boundingBox && [vec(g.boundingBox.min), vec(g.boundingBox.max)], ball: g.boundingSphere && [vec(g.boundingSphere.center), g.boundingSphere.radius], index: g.index ? (copy ? g.index.array.slice() : g.index.array) : null, user: { ...g.userData } }, move = new Set(p.index ? [p.index.buffer] : []);
  for (const k in g.attributes) { const a = g.attributes[k], own = !copy && a.array.byteLength === a.array.buffer.byteLength, arr = own ? a.array : a.array.slice(); p.attrs[k] = { array: arr, itemSize: a.itemSize, normalized: a.normalized }; move.add(arr.buffer); }
  return [p, [...move]];
}
const shapeOf = (d, given) => {
  let g = shapes.get(d.key); if (g) return keep(d.key, g);
  if (given) g = unpack(given); else if (d.recipe && HIALL[d.recipe]) { if (d.print) giveBrandPrint(...d.print); g = sealSolid(solidOnly(HIALL[d.recipe](), d.recipe)); } else return null;
  return keep(d.key, g);
};
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]), handOf = (H) => ({ ...H, piv: H.piv.map(V3), ax: H.ax.map(V3), palm: V3(H.palm), along: V3(H.along), across: V3(H.across) });
const JOBS = {
  hi(d, given) { let g = given ? sealSolid(solidOnly(unpack(given), d.type)) : shapeOf(d); if (!g) return null; keep(d.key, g); const [p, m] = pack(g, true); return [{ shape: p, stats: foodStats[d.type] }, m]; },
  far(d, given) { const g = shapeOf(d, given); if (!g) return null; const f = sealSolid(run(farSteps(g, never, d.budget)), true); if (d.last) farPre.delete(g); const [p, m] = pack(f); return [{ shape: p }, m]; },
  cut(d, given) { const g = shapeOf(d, given); if (!g) return null; const [p, m] = pack(run(biteCutSteps(g, d.type, d.frac, never))); return [{ shape: p }, m]; },
  grip(d, given) {
    if (given) { hands.set(d.hand, handOf(given.hand)); if (hands.size > 40) hands.delete(hands.keys().next().value);
      const parts = given.surf.map(({ arr, sz, ix, M }) => ({ p: new THREE.BufferAttribute(arr, sz), ix, M: new THREE.Matrix4().fromArray(M) })); surfs.set(d.surf, surfaceFrom(parts, d.spec.abs ? new THREE.Vector3(...d.spec.abs) : null)); if (surfs.size > 6) surfs.delete(surfs.keys().next().value); }
    if (!hands.has(d.hand) || !surfs.has(d.surf)) return null;
    const S = surfs.get(d.surf); if (!S) return [null, []]; surfs.delete(d.surf); surfs.set(d.surf, S);
    const b = fitGrip(hands.get(d.hand), S, d.spec, d.s); if (!b) return [null, []];
    return [{ q: b.q, T: b.T.elements.slice(), pen: b.pen, out: b.out, tuck: b.tuck, ms: b.ms, sds: b.sds, frame: b.frame, box: [vec(S.box.min), vec(S.box.max)] }, [b.q.buffer]]; },
  gun(d) { const g = wpnGeos(d.id, d.q); dropGeos(d.id, d.q); const out = { tris: g.tris, mats: g.mats, parts: {} }, move = []; for (const k of ['body', 'mag', 'act', 'spin']) if (g[k]) { const [p, m] = pack(g[k]); out.parts[k] = p; move.push(...m); } return [out, [...new Set(move)]]; },
  gunart(d) { const T = wpnArt(d.id); return [T, [T.d.buffer, T.c.buffer]]; },
  belly(d) { const [p, m] = pack(bellyLook(d.st, d.shirt)); return [{ shape: p }, m]; },
};
if (typeof WorkerGlobalScope !== 'undefined') {
  self.onmessage = (e) => { const { id, kind, data, given } = e.data, t0 = performance.now();
    try { const r = JOBS[kind](data, given); if (!r) self.postMessage({ id, need: true }); else self.postMessage({ id, out: r[0], ms: performance.now() - t0 }, r[1]); }
    catch (err) { self.postMessage({ id, error: String(err && err.message || err) }); } };
  self.postMessage({ up: true });
}
