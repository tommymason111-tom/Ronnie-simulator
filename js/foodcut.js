// THE FOOD'S HEAVY SUMS, on their own (moved out of foods.js, word for word, 2026-12-22): a bite's real cut, the far shape
// made from the close-up, and a food made one solid piece. Only shapes in and shapes out (nothing of the page), so the
// back room (js/backroom.js, js/backwork.js) can work them out off the game's own thread; foods.js still can itself.
import * as THREE from 'three';
import { solidPiecesSteps } from './geo.js';
import { NULL_UV, isNullUV } from './brands.js';
// (from: which way the bitten end points; otherwise the longer way across, and anything tall is bitten from the top)
const BITE_FROM = { pizza: [0, 0, -1], choc: [-1, 0, 0], crisps: [0, 1, 0], croissant: [0, 0, -1], icecream: [0, 1, 0], cupcake: [0, 1, 0], fries: [0, 1, 0], nuggets: [0, 1, 0], onionrings: [0, 1, 0], burrito: [1, 0, 0], chicken: [1, 0, 0] };
// which way a food's bites come from, in its shape's own frame (the bitten side): BITE_FROM's, else the top of a tall
// one, else the end of its longer way across. Every bite comes in from there, each further in than the last
export function biteDir(type, geo, out = new THREE.Vector3()) {
  if (BITE_FROM[type]) return out.set(...BITE_FROM[type]);
  if (!geo.boundingBox) geo.computeBoundingBox(); const size = geo.boundingBox.getSize(_bs);
  return size.y > 1.3 * Math.max(size.x, size.z) ? out.set(0, 1, 0) : size.x >= size.z ? out.set(1, 0, 0) : out.set(0, 0, 1);
}
const _bs = new THREE.Vector3();
export const biteStats = { built: 0, slice: 0, slices: [], farMs: 0, farMade: 0, farPrep: 0 };      // (far: the far shapes' time, how many made, and how many close-ups worked out for them: foods.js farSteps)      // (slice: the longest a frame spent cutting; slices: each frame's, the last few thousand)
const _bv = new THREE.Vector3(), _bn = new THREE.Vector3(), INSIDE = new THREE.Color(0xf6e3bd), _bcol = new THREE.Color();
// The bite is a real cut: every triangle inside the mouth is taken away, the ones it crosses are trimmed along it, and
// each solid piece (bun, patty, sausage...) gets a face over the hole it leaves, the colour of its inside. So a bitten
// food is filled, never a hollow shell (tests/seethrough). Sheets (cheese, lettuce, a wrapper) are only trimmed. The
// mouth's curve is made of narrow flat strips (MOUTH of them), and everything is cut along the strips' edges first, so
// every cut edge and the face over it meet exactly: nothing to see through along the seam.
const INSIDE_OF = { crisps: 0xe8b43a };      // (what's inside, where it isn't the food's own colour: a bag of crisps is full of crisps)
export const MOUTH = 28, OUTB = 32768, blockPool = [], piecesMemo = new WeakMap();      // (blockPool: the cuts' working space, kept and reused: less for the garbage collector)
export function* biteCutSteps(geo, type, frac, late) {
  const src = geo.index ? geo.toNonIndexed() : geo, names = Object.keys(src.attributes), S = names.map(n => src.attributes[n]), P = names.indexOf('position'), N = names.indexOf('normal'), Cc = names.indexOf('color'), Uv = names.indexOf('uv');
  const pos = src.attributes.position;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const cen = geo.boundingBox.getCenter(new THREE.Vector3()), d = biteDir(type, geo);
  const A = Math.abs(d.y) > 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), b = new THREE.Vector3().crossVectors(A, d).normalize();
  let lo = Infinity, hi = -Infinity, half = 0;
  for (let i = 0; i < pos.count; i++) { if (!(i & 2047) && late()) yield; _bv.fromBufferAttribute(pos, i).sub(cen); const a = _bv.dot(d), p = Math.abs(_bv.dot(b)); if (a < lo) lo = a; if (a > hi) hi = a; if (p > half) half = p; }
  // the mouth: a circle a bit wider than the food, its deepest point frac of the way in; teeth marks scallop its edge
  const R = half * 1.15 + 1e-4, c = hi - (hi - lo) * frac * 0.85 + R, T = R * 0.06;
  const KN = Array.from({ length: MOUTH + 1 }, (_, k) => -R + 2 * R * k / MOUTH), KA = KN.map(p => -Math.sqrt(Math.max(0, R * R - p * p)) + T * Math.abs(Math.sin(p / R * Math.PI * 2.5)));
  const arcAt = (p) => { const x = Math.min(MOUTH - 1e-9, Math.max(0, (p + R) / (2 * R) * MOUTH)), k = Math.floor(x); return KA[k] + (KA[k + 1] - KA[k]) * (x - k); };
  const pOf = (v) => (v[P][0] - cen.x) * b.x + (v[P][1] - cen.y) * b.y + (v[P][2] - cen.z) * b.z;
  const fOf = (v) => { const x = v[P][0] - cen.x, y = v[P][1] - cen.y, z = v[P][2] - cen.z; return x * d.x + y * d.y + z * d.z - c - arcAt(x * b.x + y * b.y + z * b.z); };      // (>0: in the mouth)
  // (a point part way along an edge, worked out the same way whichever triangle asks: no cracks)
  const lex = (u, w) => u[P][0] - w[P][0] || u[P][1] - w[P][1] || u[P][2] - w[P][2];
  const lerpV = (u, w, val) => { if (lex(u, w) > 0) { const q = u; u = w; w = q; } const fu = val(u), fw = val(w), t = fu / (fu - fw); return u.map((a, k) => a.map((x, q) => x + (w[k][q] - x) * t)); };
  const vAt = (i) => S.map(a => { const o = new Array(a.itemSize); for (let q = 0; q < a.itemSize; q++) o[q] = a.array[i * a.itemSize + q]; return o; });
  // keep the side of a polygon where val <= 0 (and say where it was cut)
  const clip = (poly, val, cut) => { const out = []; for (let k = 0; k < poly.length; k++) { const u = poly[k], w = poly[(k + 1) % poly.length], fu = val(u), fw = val(w);
    if (fu <= 0) out.push(u); if ((fu <= 0) !== (fw <= 0)) { const m = lerpV(u, w, val); out.push(m); if (cut) cut.push(m); } } return out; };
  const { kid, comp, pieces } = piecesMemo.get(geo) || piecesMemo.set(geo, yield* solidPiecesSteps(src, late)).get(geo), out = names.map(() => ({ done: [], cur: blockPool.pop() || new Float32Array(OUTB), n: 0 })), push = (v) => v.forEach((a, k) => { const o = out[k]; for (const x of a) { if (o.n === OUTB) { o.done.push(o.cur); o.cur = blockPool.pop() || new Float32Array(OUTB); o.n = 0; } o.cur[o.n++] = x; } });      // (in fixed blocks: never one big copy as it grows)
  const key = (v) => Math.round(v[P][0] * 1e6) + ',' + Math.round(v[P][1] * 1e6) + ',' + Math.round(v[P][2] * 1e6);
  const segs = new Map(), TN = pos.count / 3, PA = new Float32Array(pos.count), PP = new Float32Array(pos.count), kind = new Uint8Array(TN);      // (0 kept whole, 1 near the bite, 2 bitten off)
  let inside = 0;
  for (let i = 0; i < pos.count; i++) { if (!(i & 2047) && late()) yield; _bv.fromBufferAttribute(pos, i).sub(cen); PA[i] = _bv.dot(d) - c; PP[i] = _bv.dot(b); if (PA[i] > arcAt(PP[i])) inside++; }
  const near = new Set(), ek = (i, j) => kid[i] < kid[j] ? kid[i] * 4194304 + kid[j] : kid[j] * 4194304 + kid[i];
  const KMIN = Math.min(...KA), nearV = new Uint8Array(kid.reduce((m, x) => x > m ? x : m, 0) + 1);
  for (let t = 0; t < TN; t++) { if (!(t & 511) && late()) yield; const i = t * 3; if (Math.max(PA[i], PA[i + 1], PA[i + 2]) <= KMIN) continue;      // (nowhere near the mouth)
    let pmin = Math.min(PP[i], PP[i + 1], PP[i + 2]), pmax = Math.max(PP[i], PP[i + 1], PP[i + 2]), lo2 = Math.min(arcAt(pmin), arcAt(pmax)), hi2 = Math.max(arcAt(pmin), arcAt(pmax));
    for (let k = Math.max(1, Math.ceil((pmin + R) / (2 * R) * MOUTH)), k1 = Math.min(MOUTH - 1, Math.floor((pmax + R) / (2 * R) * MOUTH)); k <= k1; k++) if (KN[k] > pmin && KN[k] < pmax) { if (KA[k] < lo2) lo2 = KA[k]; if (KA[k] > hi2) hi2 = KA[k]; }
    if (Math.min(PA[i], PA[i + 1], PA[i + 2]) > hi2) kind[t] = 2;      // (all of it in the mouth)
    else if (Math.max(PA[i], PA[i + 1], PA[i + 2]) > lo2) { kind[t] = 1; near.add(ek(i, i + 1)); near.add(ek(i + 1, i + 2)); near.add(ek(i + 2, i)); nearV[kid[i]] = nearV[kid[i + 1]] = nearV[kid[i + 2]] = 1; } }
  // (the strips' edges cut across an edge, from its low end up: the same points whichever triangle works them out)
  const edgePts = (u, w) => { const lowFirst = pOf(u) <= pOf(w), L0 = lowFirst ? u : w, H0 = lowFirst ? w : u, p0 = pOf(L0), p1 = pOf(H0), o = []; let cur = L0;
    for (let k = 1; k < MOUTH; k++) { const pk = KN[k]; if (pk <= p0 || pk >= p1) continue; cur = lerpV(cur, H0, (v) => pOf(v) - pk); o.push(cur); } return lowFirst ? o : o.reverse(); };
  const whole = new Uint32Array(TN); let nw = 0;
  const fan = (q) => { for (let k = 1; k + 1 < q.length; k++) { push(q[0]); push(q[k]); push(q[k + 1]); } };
  for (let t = 0; t < TN; t++) {
    if (kind[t] && !(t & 3) && late() || !(t & 1023) && late()) yield;
    if (kind[t] === 2) continue;
    const i = t * 3;
    if (kind[t] === 0) {
      // kept whole; a neighbour of the bite gets the points its bitten neighbour was cut at along their shared edge
      if (nearV[kid[i]] + nearV[kid[i + 1]] + nearV[kid[i + 2]] < 2 || !near.has(ek(i, i + 1)) && !near.has(ek(i + 1, i + 2)) && !near.has(ek(i + 2, i))) { whole[nw++] = t; continue; }      // (copied straight from the source at the end)
      const tri = [vAt(i), vAt(i + 1), vAt(i + 2)], q = []; for (let k = 0; k < 3; k++) { q.push(tri[k]); if (near.has(ek(i + k, i + (k + 1) % 3))) q.push(...edgePts(tri[k], tri[(k + 1) % 3])); }
      fan(q); continue;
    }
    // near the bite: cut along the strips' edges, then trim off what's in the mouth
    const tri = [vAt(i), vAt(i + 1), vAt(i + 2)], pmin = Math.min(PP[i], PP[i + 1], PP[i + 2]), pmax = Math.max(PP[i], PP[i + 1], PP[i + 2]);
    let polys = [tri];
    for (let k = 1; k < MOUTH; k++) { const pk = KN[k]; if (pk <= pmin || pk >= pmax) continue; const L = (v) => pOf(v) - pk, Rr = (v) => pk - pOf(v); polys = polys.flatMap(q => [clip(q, L), clip(q, Rr)]).filter(q => q.length >= 3); }
    const pc = comp[t] >= 0 && pieces.get(comp[t]), solid = pc && pc.solid;
    for (const q of polys) { const cut = []; fan(clip(q, fOf, cut));
      if (solid && cut.length === 2) { let L = segs.get(comp[t]); if (!L) segs.set(comp[t], L = []); L.push([key(cut[0]), key(cut[1]), cut[0], cut[1]]); } }
  }
  // the face over each solid piece's cut: its outline chained from the cut edges, filled on the mouth's strips
  const on = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const uv = (v) => { _bv.set(...v[P]).sub(cen); return new THREE.Vector2(_bv.dot(b), _bv.dot(A)); };
  const outN = (x) => { _bv.set(...x).sub(cen); const pa = _bv.dot(d) - c, pp = _bv.dot(b); return on.copy(d).multiplyScalar(-pa).addScaledVector(b, -pp).normalize(); };      // (out of the food, into the mouth)
  const lift = (q) => { _bv.copy(cen).addScaledVector(d, c + arcAt(q.x)).addScaledVector(b, q.x).addScaledVector(A, q.y); return [_bv.x, _bv.y, _bv.z]; };
  for (const L of segs.values()) { if (late()) yield;
    const at = new Map(); L.forEach((s, k) => { for (const e of [s[0], s[1]]) (at.get(e) || at.set(e, []).get(e)).push(k); });
    const used = new Uint8Array(L.length), loops = [];
    for (let k0 = 0; k0 < L.length; k0++) { if (!(k0 & 63) && late()) yield; if (used[k0]) continue; used[k0] = 1; const loop = [L[k0][2]], start = L[k0][0]; let e = L[k0][1], pt = L[k0][3];
      for (let guard = 0; guard < L.length && e !== start; guard++) { loop.push(pt); const nx = (at.get(e) || []).find(k => !used[k]); if (nx === undefined) break; used[nx] = 1; const s = L[nx]; if (s[0] === e) { e = s[1]; pt = s[3]; } else { e = s[0]; pt = s[2]; } }
      if (e === start && loop.length >= 3) loops.push(loop); }
    if (!loops.length) continue;
    if (late()) yield;
    const flat = loops.map(l => l.map(uv)), area = flat.map(l => Math.abs(THREE.ShapeUtils.area(l)));
    const inPoly = (q, l) => { let w = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i].y > q.y) !== (l[j].y > q.y) && q.x < (l[j].x - l[i].x) * (q.y - l[i].y) / (l[j].y - l[i].y) + l[i].x) w = !w; return w; };
    if (late()) yield;
    const depth = flat.map((l, k) => flat.filter((m, j) => j !== k && area[j] > area[k] && inPoly(l[0], m)).length);
    for (let k = 0; k < flat.length; k++) { const outer = flat[k]; if (depth[k] % 2 || area[k] < 1e-12) continue; if (late()) yield;
      const holes = flat.map((l, j) => j).filter(j => depth[j] === depth[k] + 1 && inPoly(flat[j][0], outer)), all = [...outer, ...holes.flatMap(j => flat[j])];
      if (late()) yield;
      let tris; try { tris = THREE.ShapeUtils.triangulateShape(outer, holes.map(j => flat[j])); } catch (e) { continue; }
      const avg = loops[k][0].map(a => a.map(() => 0)); for (const v of loops[k]) v.forEach((a, n) => a.forEach((x, q) => { avg[n][q] += x / loops[k].length; }));
      if (Cc >= 0) { if (INSIDE_OF[type]) _bcol.set(INSIDE_OF[type]); else _bcol.setRGB(...avg[Cc]).lerp(INSIDE, 0.35); avg[Cc] = [_bcol.r, _bcol.g, _bcol.b]; }
      if (Uv >= 0) avg[Uv] = NULL_UV.slice();      // (the inside isn't printed)
      // (each of its triangles cut along the strips too, in the flat, then put on the curve)
      const faces = []; let w = 0; for (const tr of tris) { if (!(++w & 7) && late()) yield; let polys = [tr.map(m => all[m])]; const xs = polys[0].map(q => q.x), x0 = Math.min(...xs), x1 = Math.max(...xs);
        for (let kk = 1; kk < MOUTH; kk++) { const pk = KN[kk]; if (pk <= x0 || pk >= x1) continue;
          const cl = (poly, sg) => { const o = []; for (let m = 0; m < poly.length; m++) { const u = poly[m], w = poly[(m + 1) % poly.length], fu = (u.x - pk) * sg, fw = (w.x - pk) * sg; if (fu <= 0) o.push(u); if ((fu <= 0) !== (fw <= 0)) o.push(u.clone().lerp(w, fu / (fu - fw))); } return o; };
          polys = polys.flatMap(q => [cl(q, 1), cl(q, -1)]).filter(q => q.length >= 3); }
        for (const q of polys) for (let m = 1; m + 1 < q.length; m++) faces.push([q[0], q[m], q[m + 1]].map(lift)); }
      let sgn = 0; for (const [a, b2, c2] of faces) { e1.set(b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]); e2.set(c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]); sgn += e1.cross(e2).dot(outN(a)); }
      for (const f3 of faces) { if (!(++w & 31) && late()) yield; for (const q of (sgn >= 0 ? [0, 1, 2] : [0, 2, 1])) { const v = avg.map(a => a.slice()); v[P] = f3[q]; if (N >= 0) { outN(f3[q]); v[N] = [on.x, on.y, on.z]; } push(v); } }
    }
  }
  const g = new THREE.BufferGeometry();
  for (let k = 0; k < names.length; k++) { const sz = S[k].itemSize, n0 = nw * 3 * sz, o = out[k], arr = new Float32Array(n0 + o.done.length * OUTB + o.n); if (late()) yield;
    const sa = S[k].array, s3 = sz * 3; for (let w = 0, o2 = 0; w < nw; w++) { if (!(w & 4095) && late()) yield; for (let q = 0, i0 = whole[w] * s3; q < s3; q++) arr[o2++] = sa[i0 + q]; }
    let at = n0; for (const blk of o.done) { arr.set(blk, at); at += OUTB; blockPool.push(blk); if (late()) yield; } arr.set(o.cur.subarray(0, o.n), at); blockPool.push(o.cur);
    g.setAttribute(names[k], new THREE.BufferAttribute(arr, sz, S[k].normalized)); }
  // (its bounds, the same as three.js would work out, a slice at a time)
  const gp = g.attributes.position.array, bmin = new THREE.Vector3(Infinity, Infinity, Infinity), bmax = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  for (let i = 0; i < gp.length; i += 3) { if (!(i & 32767) && late()) yield; _bv.set(gp[i], gp[i + 1], gp[i + 2]); bmin.min(_bv); bmax.max(_bv); }
  g.boundingBox = new THREE.Box3(bmin, bmax); const sc = g.boundingBox.getCenter(new THREE.Vector3()); let r2 = 0;
  for (let i = 0; i < gp.length; i += 3) { if (!(i & 32767) && late()) yield; const x = gp[i] - sc.x, y = gp[i + 1] - sc.y, z = gp[i + 2] - sc.z, q = x * x + y * y + z * z; if (q > r2) r2 = q; }
  g.boundingSphere = new THREE.Sphere(sc, Math.sqrt(r2));
  g.userData.bitten = inside; biteStats.built++;
  return g;
}
// THE FAR SHAPE IS THE CLOSE-UP, SIMPLIFIED: once a food's detailed shape is made, its far-away shape (what you see past
// HI_NEAR, in the shop displays, the food guns' shots and Prop Hunt) is made from it, so every food looks the same from
// any distance and as detailed as the screen can show (no hand-made blocks). The close-up's points are gathered into a
// grid of FAR_CELLS across (each cell's point is the average of what's in it, weighted by area, its colour likewise)
// and only the triangles that still span three cells are kept: the same shape, colours and layers in ~1-3k triangles.
// Made a slice at a time on the cut queue, then swapped into the far shape in place (every mesh, batch and shot using
// it changes with it), its bitten stages made again from the new shape. (tests/farshape)
export const FAR_CELLS = 32, FAR_TRIS = 1000, FAR_RICH = 2500, FAR_DISTANT = 300; export const DISTANT_M = 9;      // (RICH: the fast food built of many small parts, which needs more to keep its layers and toppings apart)
export const RICH = new Set(['burger', 'pizza', 'doughnut', 'hotdog', 'fries', 'kebab', 'taco', 'crisps', 'choc', 'icecream', 'nuggets', 'onionrings', 'waffle', 'pancakes', 'churros', 'cupcake']);
// what both of a food's far shapes are made from (which points are one, the two-sided sheets' inner sides, each
// triangle's facing and size): worked out once, a slice at a time, and kept only till the second far shape's made
export const farPre = new WeakMap();
function* farPrep(hi, late) {
  let pre = farPre.get(hi); if (pre) return pre;
  const P = hi.attributes.position.array, n = P.length / 3, T = n / 3, Nm = new Float32Array(n * 3), wt = new Float64Array(T);
  if (!hi.boundingBox) hi.computeBoundingBox();
  // (a two-sided sheet (a carton's red outside and card inside, drawn back to back) keeps its two sides apart: the side of
  // each back-to-back pair that faces in goes in its own cells, so neither side's colour mixes into the other)
  // points at the same place (to 1e-5 m) are one: a number for each place (not a string), so the pairs are found fast
  const bb = hi.boundingBox, q0 = [0, 1, 2].map(e => Math.round(bb.min.getComponent(e) * 1e5) - 1), R = [0, 1, 2].map(e => Math.round(bb.max.getComponent(e) * 1e5) + 2 - q0[e]);
  const kpS = (i) => Math.round(P[i * 3] * 1e5) + ':' + Math.round(P[i * 3 + 1] * 1e5) + ':' + Math.round(P[i * 3 + 2] * 1e5);
  const numP = R[0] * R[1] * R[2] < 2 ** 52, kp = numP ? (i) => (Math.round(P[i * 3] * 1e5) - q0[0]) + R[0] * ((Math.round(P[i * 3 + 1] * 1e5) - q0[1]) + R[1] * (Math.round(P[i * 3 + 2] * 1e5) - q0[2])) : kpS;
  const vid = new Int32Array(n), vids = new Map(); let nv = 0;
  for (let i = 0; i < n; i++) { if (!(i & 4095) && late()) yield; const k = kp(i); let v = vids.get(k); if (v === undefined) vids.set(k, v = nv++); vid[i] = v; }
  // (each triangle by its three points, turned to start at the smallest, so a back-to-back twin's is the same three the
  // other way round; one with two points the same keeps the old string key, as before)
  const tk = (a, b, c) => (a < b && a < c) ? a + '|' + b + '|' + c : (b < c) ? b + '|' + c + '|' + a : c + '|' + a + '|' + b;
  const numT = nv * nv * nv < 2 ** 52, tn = (a, b, c) => (a < b && a < c) ? (a * nv + b) * nv + c : (b < c) ? (b * nv + c) * nv + a : (c * nv + a) * nv + b;
  const key = (t, flip) => { const a = vid[t * 3], b = vid[t * 3 + (flip ? 2 : 1)], c = vid[t * 3 + (flip ? 1 : 2)];
    if (numT && a !== b && b !== c && a !== c) return tn(a, b, c); const sa = kpS(t * 3), sb = kpS(t * 3 + (flip ? 2 : 1)), sc = kpS(t * 3 + (flip ? 1 : 2)); return tk(sa, sb, sc); };
  const keys = new Set();
  for (let t = 0; t < T; t++) { if (!(t & 2047) && late()) yield; keys.add(key(t, false)); }
  const ctr = hi.boundingBox.getCenter(new THREE.Vector3()), face = new Uint8Array(n);
  for (let t = 0; t < T; t++) { if (!(t & 2047) && late()) yield; if (!keys.has(key(t, true))) continue;
    const o = t * 9, ux = P[o + 3] - P[o], uy = P[o + 4] - P[o + 1], uz = P[o + 5] - P[o + 2], vx = P[o + 6] - P[o], vy = P[o + 7] - P[o + 1], vz = P[o + 8] - P[o + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx, mx = (P[o] + P[o + 3] + P[o + 6]) / 3 - ctr.x, my = (P[o + 1] + P[o + 4] + P[o + 7]) / 3 - ctr.y, mz = (P[o + 2] + P[o + 5] + P[o + 8]) / 3 - ctr.z;
    if (fx * mx + fy * my + fz * mz < 0) face[t * 3] = face[t * 3 + 1] = face[t * 3 + 2] = 1; }
  for (let t = 0; t < T; t++) { if (!(t & 4095) && late()) yield; const o = t * 9, ux = P[o + 3] - P[o], uy = P[o + 4] - P[o + 1], uz = P[o + 5] - P[o + 2], vx = P[o + 6] - P[o], vy = P[o + 7] - P[o + 1], vz = P[o + 8] - P[o + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx, h = Math.hypot(fx, fy, fz), l = h || 1; wt[t] = h * 0.5 + 1e-12;
    for (let q = 0; q < 3; q++) { Nm[o + q * 3] = fx / l; Nm[o + q * 3 + 1] = fy / l; Nm[o + q * 3 + 2] = fz / l; } }
  pre = { face, Nm, wt, c0: null }; farPre.set(hi, pre); biteStats.farPrep++; return pre;
}
export function* farSteps(hi, late, budget = FAR_TRIS) {
  const P = hi.attributes.position.array, Cl = hi.attributes.color.array, n = P.length / 3;
  const UV = hi.attributes.uv ? hi.attributes.uv.array : null, SA = UV ? 10 : 7;      // (a printed close-up: the print's uv comes along, brands.js)
  if (!hi.boundingBox) hi.computeBoundingBox(); const lo = hi.boundingBox.min, sz = hi.boundingBox.getSize(new THREE.Vector3());
  const pre = yield* farPrep(hi, late), face = pre.face, Nm = pre.Nm, wt = pre.wt;
  const cid = new Int32Array(n); let nc = 0, tris = [];
  for (let cells = FAR_CELLS; ; ) {      // (coarser till it's within FAR_TRIS)
    if (cells === FAR_CELLS && pre.c0) { cid.set(pre.c0.cid); nc = pre.c0.nc; tris = pre.c0.tris; }      // (the first, finest try is the same for both far shapes: made once)
    else {
    const cell = Math.max(sz.x, sz.y, sz.z) / cells || 1, NX = Math.ceil(sz.x / cell) + 2, NY = Math.ceil(sz.y / cell) + 2, ids = new Map(); nc = 0;
    for (let i = 0; i < n; i++) { if (!(i & 4095) && late()) yield; const k = (Math.floor((P[i * 3] - lo.x) / cell) + NX * (Math.floor((P[i * 3 + 1] - lo.y) / cell) + NY * Math.floor((P[i * 3 + 2] - lo.z) / cell))) * 2 + face[i];
      let c = ids.get(k); if (c === undefined) ids.set(k, c = nc++); cid[i] = c; }
    const seen = new Set(), big = nc * nc * nc > 2 ** 52; tris = [];      // (a number for each triangle's key, not a string, unless there are too many cells for one)
    for (let t = 0; t < n / 3; t++) { if (!(t & 2047) && late()) yield; let a = cid[t * 3], b = cid[t * 3 + 1], c = cid[t * 3 + 2]; if (a === b || b === c || a === c) continue;
      if (b < a && b < c) { const x = a; a = b; b = c; c = x; } else if (c < a && c < b) { const x = c; c = b; b = a; a = x; }      // (same way round, smallest first)
      const key = big ? a + ',' + b + ',' + c : (a * nc + b) * nc + c; if (seen.has(key)) continue; seen.add(key); tris.push(a, b, c); }
    if (cells === FAR_CELLS) pre.c0 = { cid: cid.slice(), nc, tris }; }
    if (tris.length / 3 <= budget || cells <= 8) break;
    cells = Math.max(8, Math.floor(cells * Math.sqrt(budget / (tris.length / 3)) * 0.95)); }
  // each cell's point and colour come from its outermost surface (along the way the cell faces), so what's hidden inside
  // (a twin's far side, a layer tucked under another) never shows through
  const acc = new Float64Array(nc * SA), fn = new Float64Array(nc * 3), cn = new Float64Array(nc * 3), smax = new Float64Array(nc).fill(-Infinity);
  for (let t = 0; t < n / 3; t++) { if (!(t & 2047) && late()) yield; const w = wt[t];
    for (let q = 0; q < 3; q++) { const i = t * 3 + q, c = cid[i] * 3; cn[c] += Nm[i * 3] * w; cn[c + 1] += Nm[i * 3 + 1] * w; cn[c + 2] += Nm[i * 3 + 2] * w; } }
  const outer = (i) => { const c = cid[i] * 3; return P[i * 3] * cn[c] + P[i * 3 + 1] * cn[c + 1] + P[i * 3 + 2] * cn[c + 2]; };
  for (let c = 0; c < nc; c++) { const l = Math.hypot(cn[c * 3], cn[c * 3 + 1], cn[c * 3 + 2]) || 1; cn[c * 3] /= l; cn[c * 3 + 1] /= l; cn[c * 3 + 2] /= l; }
  for (let i = 0; i < n; i++) { if (!(i & 4095) && late()) yield; const o = outer(i); if (o > smax[cid[i]]) smax[cid[i]] = o; }
  // (softly: by area, less the deeper under the outermost it is, so a few seeds on a bun don't colour it white, but a
  // bun under its icing is gone)
  const band = Math.max(sz.x, sz.y, sz.z) / FAR_CELLS * 0.06;
  for (let t = 0; t < n / 3; t++) { if (!(t & 2047) && late()) yield;
    for (let q = 0; q < 3; q++) { const i = t * 3 + q, c = cid[i] * SA, d = (smax[cid[i]] - outer(i)) / band; if (d > 4) continue; const w = wt[t] * Math.exp(-d);
      for (let e = 0; e < 3; e++) { acc[c + e] += P[i * 3 + e] * w; acc[c + 3 + e] += Cl[i * 3 + e] * w; } acc[c + 6] += w;
      if (UV && !isNullUV(UV[i * 2], UV[i * 2 + 1])) { acc[c + 7] += UV[i * 2] * w; acc[c + 8] += UV[i * 2 + 1] * w; acc[c + 9] += w; } } }
  const at = (c, e) => acc[c * SA + e] / acc[c * SA + 6], fnv = [];
  const printed = (c) => UV && acc[c * SA + 9] > acc[c * SA + 6] * 0.5, uvAt = (c, e) => acc[c * SA + 7 + e] / acc[c * SA + 9];      // (a cell mostly printed)
  for (let k = 0; k < tris.length; k += 3) { if (!(k & 4095) && late()) yield; const [a, b, c] = [tris[k], tris[k + 1], tris[k + 2]];
    const ux = at(b, 0) - at(a, 0), uy = at(b, 1) - at(a, 1), uz = at(b, 2) - at(a, 2), vx = at(c, 0) - at(a, 0), vy = at(c, 1) - at(a, 1), vz = at(c, 2) - at(a, 2);
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    fnv.push(nx, ny, nz); for (const q of [a, b, c]) { fn[q * 3] += nx; fn[q * 3 + 1] += ny; fn[q * 3 + 2] += nz; } }
  // (a fold: a triangle the averaging turned to face against most of its neighbours: drawn both sides, so its back never shows)
  const T3 = tris.length / 3, edgeT = new Map(), fold = new Uint8Array(T3), ek2 = (u, v) => u < v ? u * 1e7 + v : v * 1e7 + u; let nf = 0;
  for (let j = 0; j < T3; j++) { if (!(j & 4095) && late()) yield; for (let e = 0; e < 3; e++) { const key = ek2(tris[j * 3 + e], tris[j * 3 + (e + 1) % 3]); let l = edgeT.get(key); if (!l) edgeT.set(key, l = []); l.push(j); } }
  for (let j = 0; j < T3; j++) { if (!(j & 4095) && late()) yield; let agree = 0, dis = 0; const lj = Math.hypot(fnv[j * 3], fnv[j * 3 + 1], fnv[j * 3 + 2]) || 1;
    for (let e = 0; e < 3; e++) for (const o of edgeT.get(ek2(tris[j * 3 + e], tris[j * 3 + (e + 1) % 3]))) { if (o === j) continue; const d = (fnv[j * 3] * fnv[o * 3] + fnv[j * 3 + 1] * fnv[o * 3 + 1] + fnv[j * 3 + 2] * fnv[o * 3 + 2]) / (lj * (Math.hypot(fnv[o * 3], fnv[o * 3 + 1], fnv[o * 3 + 2]) || 1)); if (d > 0.2) agree++; else if (d < -0.2) dis++; }
    let odd = false; for (let e = 0; e < 3; e++) if (edgeT.get(ek2(tris[j * 3 + e], tris[j * 3 + (e + 1) % 3])).length !== 2) odd = true;      // (or on a ragged edge, where pieces meet unevenly)
    if (dis > agree || odd) { fold[j] = 1; nf++; } }
  const m = tris.length, pos = new Float32Array((m + nf * 3) * 3), col = new Float32Array((m + nf * 3) * 3), nor = new Float32Array((m + nf * 3) * 3), uvs = UV ? new Float32Array((m + nf * 3) * 2) : null;
  for (let k = 0; k < m; k++) { if (!(k & 4095) && late()) yield; const c = tris[k], f = Math.floor(k / 3) * 3, fl = Math.hypot(fnv[f], fnv[f + 1], fnv[f + 2]) || 1, sl = Math.hypot(fn[c * 3], fn[c * 3 + 1], fn[c * 3 + 2]) || 1;
    const smooth = (fn[c * 3] * fnv[f] + fn[c * 3 + 1] * fnv[f + 1] + fn[c * 3 + 2] * fnv[f + 2]) / (sl * fl) > 0.5;      // (smooth unless it's a crease or a thin sheet's other side)
    for (let e = 0; e < 3; e++) { pos[k * 3 + e] = at(c, e); col[k * 3 + e] = at(c, 3 + e); nor[k * 3 + e] = smooth ? fn[c * 3 + e] / sl : fnv[f + e] / fl; }
    if (uvs) { const all = printed(tris[f]) && printed(tris[f + 1]) && printed(tris[f + 2]);      // (printed only where the whole triangle is: no smear across the atlas)
      uvs[k * 2] = all ? uvAt(c, 0) : NULL_UV[0]; uvs[k * 2 + 1] = all ? uvAt(c, 1) : NULL_UV[1]; } }
  for (let j = 0, w = m; j < T3; j++) if (fold[j]) for (const q of [0, 2, 1]) { for (let e = 0; e < 3; e++) { pos[w * 3 + e] = pos[(j * 3 + q) * 3 + e]; col[w * 3 + e] = col[(j * 3 + q) * 3 + e]; nor[w * 3 + e] = -nor[(j * 3 + q) * 3 + e]; } if (uvs) { uvs[w * 2] = uvs[(j * 3 + q) * 2]; uvs[w * 2 + 1] = uvs[(j * 3 + q) * 2 + 1]; } w++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (uvs) g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (late()) yield;
  return g;
}
// Every bit of food is one solid piece: anything that isn't touching the rest (a seed floating off the bun, a loose
// crumb, a topping hovering over the cheese) is taken out. Pieces count as touching if they come within 2.5mm of
// a piece that's already part of the food, starting from the biggest.
export const foodStats = {};
export function solidOnly(geo, name) {
  const pos = geo.attributes.position, n = pos.count, idx = geo.index ? geo.index.array : null, T = idx ? idx.length / 3 : n / 3;
  const vi = (t, k) => idx ? idx[t * 3 + k] : t * 3 + k;
  // vertices at the same spot are the same vertex; triangles sharing one are the same piece
  const key = new Map(), id = new Int32Array(n); for (let i = 0; i < n; i++) { const k = Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4); let v = key.get(k); if (v === undefined) { v = key.size; key.set(k, v); } id[i] = v; }
  const par = new Int32Array(key.size).map((_, i) => i), find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  for (let t = 0; t < T; t++) { const a = find(id[vi(t, 0)]), b = find(id[vi(t, 1)]), c = find(id[vi(t, 2)]); par[b] = a; par[find(c)] = a; }
  const comps = new Map(); for (let i = 0; i < n; i++) { const r = find(id[i]); (comps.get(r) || comps.set(r, []).get(r)).push(i); }
  if (comps.size < 2) { foodStats[name] = { pieces: 1, removed: 0, tris: T }; return geo; }
  const list = [...comps.values()].sort((a, b) => b.length - a.length), E = 0.006, cell = (x) => Math.floor(x / E), grid = new Map();
  const addPiece = (vs) => { for (const i of vs) { const k = cell(pos.getX(i)) + ',' + cell(pos.getY(i)) + ',' + cell(pos.getZ(i)); (grid.get(k) || grid.set(k, []).get(k)).push(i); } };
  const touches = (vs) => { for (const i of vs) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), cx = cell(x), cy = cell(y), cz = cell(z);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const g = grid.get((cx + a) + ',' + (cy + b) + ',' + (cz + c)); if (g) for (const j of g) if ((pos.getX(j) - x) ** 2 + (pos.getY(j) - y) ** 2 + (pos.getZ(j) - z) ** 2 < E * E) return true; } } return false; };
  const keep = new Set([0]); addPiece(list[0]);
  for (let changed = true; changed;) { changed = false; for (let k = 1; k < list.length; k++) if (!keep.has(k) && touches(list[k])) { keep.add(k); addPiece(list[k]); changed = true; } }
  // anything still loose isn't thrown away: it's moved onto the food (the shortest way) until it touches, so the
  // toppings, seeds and chips all sit on it as one piece
  const keptV = []; for (const k of keep) for (const i of list[k]) keptV.push(i);
  const step = Math.max(1, Math.floor(keptV.length / 3000)); let moved = 0;
  for (let k = 1; k < list.length; k++) {
    if (keep.has(k)) continue; const vs = list[k]; let bd = Infinity, bi = -1, bj = -1;
    for (const i of vs) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); for (let m = 0; m < keptV.length; m += step) { const j = keptV[m], d = (pos.getX(j) - x) ** 2 + (pos.getY(j) - y) ** 2 + (pos.getZ(j) - z) ** 2; if (d < bd) { bd = d; bi = i; bj = j; } } }
    if (bi < 0) continue; const dx = pos.getX(bj) - pos.getX(bi), dy = pos.getY(bj) - pos.getY(bi), dz = pos.getZ(bj) - pos.getZ(bi), L = Math.sqrt(bd), f = L > 0 ? Math.max(0, (L - 0.0008) / L) : 0;
    for (const i of vs) pos.setXYZ(i, pos.getX(i) + dx * f, pos.getY(i) + dy * f, pos.getZ(i) + dz * f);
    keep.add(k); for (const i of vs) keptV.push(i); moved++;
  }
  pos.needsUpdate = true; geo.computeBoundingSphere();
  foodStats[name] = { pieces: list.length, attached: list.length - moved, moved, tris: T };
  return geo;
}
