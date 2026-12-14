// EACH CHARACTER'S OWN HANDS, SMOOTH WHEN THEY BEND (the owner's anatomy brief, 2026-12-08). The scans' hands are coarse:
// a whole hand in about 230 points, a finger a thin prism of a few rings, often joined to the next for most of its
// length, so a finger curled into a fist bent across one long triangle at each joint and the skin between the fingers
// was pulled into shards and spikes (Tommy's MIDDLE FINGER, 2.31.353). handMesh, once per body model as it loads (after
// js/handrig.js has found the hand's digits and rig.js bindDigits their bones; shared by everyone playing that character):
//   1. isoSplit: the skin split along the line where it's as much one finger's as the next's (smooth, not the scan's zigzag);
//   2. separateFingers: joined fingers parted along it, each one's open side closed with a side of its own;
//   3. rebuildFingers: on the few scans whose fingers came out as splinters (squad.js modelBody remakeFingers), round
//      fingers made again along the scan's own, in its own skin;
//   4. refineBound: the hand split finer (new points lifted onto the curved surface, "PN" triangles, so fingers come out
//      round), and each digit's skin shared over its three bones by where it lies along it, each joint's bend spread.
// New points go after the old ones: every point keeps its number (js/anatomy.js measures on the scan's own,
// userData.handN0). tests/anatomy.test.mjs measures the posed skin (inside-out faces, sharp new folds).
import { unpackHands, handsPrint, packHands, readHands } from './handdata.js';      // (the finished hands made beforehand: tools/hands/build.mjs)
import * as THREE from 'three';


// AFTER the hands are worked out (js/handrig.js, rig.js bindDigits): split finer, then each digit's share of every point
// of it put back on its three bones by where the point lies along the digit, each joint's bend spread over a band of
// skin `bl` (a fraction of the finger's length) either side of it
const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const segW = (sv, pip, dip, bl) => { const w3 = [0, 0, 0]; if (sv < pip - bl) w3[0] = 1; else if (sv < pip + bl) { const t = sm((sv - pip + bl) / (2 * bl)); w3[0] = 1 - t; w3[1] = t; }
  else if (sv < dip - bl) w3[1] = 1; else if (sv < dip + bl) { const t = sm((sv - dip + bl) / (2 * bl)); w3[1] = 1 - t; w3[2] = t; } else w3[2] = 1; return w3; };
const cross3 = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// (a point's place to a twentieth of a millimetre as one number: copies of a point on a texture seam share it. A number,
// not a string: a whole body's points are looked up, and strings made a model's load a second slower)
const pkey = (P, i) => ((Math.round(P.getX(i) * 2e4) + 65536) * 131072 + (Math.round(P.getY(i) * 2e4) + 65536)) * 131072 + (Math.round(P.getZ(i) * 2e4) + 65536);
const FJ = { index: [0.485, 0.76], middle: [0.48, 0.77], ring: [0.47, 0.76], little: [0.46, 0.735] };
export function refineBound(geo, digits, o = {}) {
  if (!geo || !geo.index || !digits || !geo.attributes.normal) return geo;
  const levels = o.levels ?? 2, curve = o.curve ?? 0.75, bl = o.bl ?? 0.11, blT = o.blT ?? 0.1;
  const hs = Object.values(digits).map(D => D.h), role = new Map(), n0 = geo.attributes.position.count;
  for (const h of hs) for (const k in h.roles) role.set(h.roles[k], h);
  // (the hand: its analysed skin, the digits' and the palm's)
  let inH = o.mask; if (!inH) { inH = new Uint8Array(n0); for (const h of hs) for (const v of h.skin) inH[v] = 1; }
  let g = geo, mask = inH;
  for (let L = 0; L < levels; L++) { const r = splitOnce(g, mask, curve, o.minEdge ?? 0.004); if (!r) break; g = r.geo; mask = r.inH; }
  if (o.reseg === false) return g;
  const P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = P.count, p = [0, 0, 0];
  const DN = ['thumb', 'index', 'middle', 'ring', 'little'];
  for (let i = 0; i < n; i++) { if (!mask[i]) continue;
    const m = new Map(); let hh = null; for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (w > 0) { const b = SI.getComponent(i, c); m.set(b, (m.get(b) || 0) + w); if (role.has(b)) hh = role.get(b); } }
    if (!hh) continue;
    p[0] = P.getX(i); p[1] = P.getY(i); p[2] = P.getZ(i);
    // (a finger's skin past its knuckle goes with the finger, not partly with the palm: weights evened out over a coarse
    // hand (js/handrig.js) left a share of the palm's bones up its first joint, and that much of the skin stayed behind
    // as the finger curled, in a spike)
    { let bd = null, bt = 0; for (const dn of DN) { if (dn === 'thumb') continue; let t = 0; for (let sg = 0; sg < 3; sg++) t += m.get(hh.roles[dn + sg]) || 0; if (t > bt) { bt = t; bd = dn; } }
      if (bd) { const F = hh.fingers[bd], sv = ((p[0] - F.mcp[0]) * F.d[0] + (p[1] - F.mcp[1]) * F.d[1] + (p[2] - F.mcp[2]) * F.d[2]) / F.L, allow = 1 - sm((sv - (o.palm0 ?? 0.05)) / 0.2);
        let pal = 0; for (const [b, w] of m) if (!role.has(b)) pal += w;
        if (pal > allow + 1e-4) { const k = allow / pal; for (const [b, w] of m) if (!role.has(b)) m.set(b, w * k); const to = hh.roles[bd + '0']; m.set(to, (m.get(to) || 0) + pal - allow); } }
      // (the thumb's the same past its knuckle (MCP): Ronnie's swung across his palm left a quarter of its skin behind)
      const t0 = m.get(hh.roles.thumb0) || 0, t12 = (m.get(hh.roles.thumb1) || 0) + (m.get(hh.roles.thumb2) || 0);
      if (t0 + t12 > 0) { const th = hh.thumb, thL = Math.hypot(th.tip[0] - th.mcp[0], th.tip[1] - th.mcp[1], th.tip[2] - th.mcp[2]) || 0.05, sv = ((p[0] - th.mcp[0]) * th.d[0] + (p[1] - th.mcp[1]) * th.d[1] + (p[2] - th.mcp[2]) * th.d[2]) / thL;
        // (by how much of it is the thumb's, and how near its line: smooth into the web by the index, and the thenar's left alone)
        const ax = [p[0] - th.mcp[0] - th.d[0] * sv * thL, p[1] - th.mcp[1] - th.d[1] * sv * thL, p[2] - th.mcp[2] - th.d[2] * sv * thL], rad = Math.hypot(ax[0], ax[1], ax[2]) / thL;
        const f = (t0 + t12) / (t0 + t12 + bt) * (1 - sm((rad - 0.25) / 0.15)), allow = 1 - f * sm((sv - 0.05) / 0.35);
        let pal = 0; for (const [b, w] of m) if (!role.has(b)) pal += w;
        if (pal > allow + 1e-4) { const k = allow / pal; for (const [b, w] of m) if (!role.has(b)) m.set(b, w * k); m.set(hh.roles.thumb0, t0 + pal - allow); } } }
    // (how much a point is the palm's own skin, smoothly: a hard yes or no split neighbouring points between a digit's base bone and its end ones)
    let pal = 0, all = 0; for (const [b, w] of m) { all += w; if (!role.has(b)) pal += w; } const pq = sm((pal / (all || 1) - 0.3) / 0.4);
    const lerp3 = (A, k) => [A[0] + (1 - A[0]) * k, A[1] * (1 - k), A[2] * (1 - k)];
    const out = new Map(); for (const [b, w] of m) if (!role.has(b)) out.set(b, w);
    for (const dn of DN) { let tot = 0; for (let sg = 0; sg < 3; sg++) tot += m.get(hh.roles[dn + sg]) || 0; if (!(tot > 0)) continue; let w3;
      if (dn === 'thumb') { const th = hh.thumb, thL = Math.hypot(th.tip[0] - th.mcp[0], th.tip[1] - th.mcp[1], th.tip[2] - th.mcp[2]) || 0.05;
        { const sv = ((p[0] - th.mcp[0]) * th.d[0] + (p[1] - th.mcp[1]) * th.d[1] + (p[2] - th.mcp[2]) * th.d[2]) / thL, s3 = segW(sv, 0.53, 9, blT), bs = sm((sv + 0.08) / 0.16); w3 = lerp3([1 - bs, s3[0] * bs, (s3[1] + s3[2]) * bs], pq); } }
      else { const F = hh.fingers[dn], sv = ((p[0] - F.mcp[0]) * F.d[0] + (p[1] - F.mcp[1]) * F.d[1] + (p[2] - F.mcp[2]) * F.d[2]) / F.L; w3 = lerp3(segW(sv, FJ[dn][0], FJ[dn][1], bl), pq * (1 - sm((sv - 0.2) / 0.2))); }
      for (let sg = 0; sg < 3; sg++) if (w3[sg] > 1e-4) out.set(hh.roles[dn + sg], (out.get(hh.roles[dn + sg]) || 0) + tot * w3[sg]); }
    const L4 = [...out.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4); let t4 = 0; for (const [, w] of L4) t4 += w;
    for (let c = 0; c < 4; c++) { SI.setComponent(i, c, L4[c] ? L4[c][0] : 0); SW.setComponent(i, c, L4[c] ? L4[c][1] / t4 : 0); } }
  SI.needsUpdate = SW.needsUpdate = true;
  return g;
}

// FINGERS JOINED IN THE SCAN, PARTED. Many scans' fingers are one piece of skin for most of their length (Ronnie's middle
// and ring fingers to nine tenths of the way to the tip): one finger bent and its neighbour straight, the skin joining
// them was pulled out into a sheet (the middle finger up, its neighbours' skin dragged up the sides of it). Past the web
// (`sv0` of the way from the knuckle to the tip) each triangle goes with the finger it's most on; a point two fingers'
// triangles share is split in two (one for each finger), so they part; each finger's open side is closed again (its
// edge zipped across from the back of it to the front: a side of its own); and its skin there goes with it alone.
// Returns { geo, mask } (mask: the hand's points, new ones too), or null when no fingers are joined.
export function separateFingers(geo, digits, o = {}) {
  const sv0 = o.sv0 ?? 0, P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, NA = geo.attributes.normal, UV = geo.attributes.uv;
  const n = P.count, idx = geo.index.array, T = idx.length / 3, FN = ['index', 'middle', 'ring', 'little'];
  const hs = Object.values(digits).map(D => D.h), roleD = new Map(), hOf = new Int8Array(n).fill(-1);
  hs.forEach((h, hi) => { FN.forEach((f, k) => { for (let sg = 0; sg < 3; sg++) roleD.set(h.roles[f + sg], [hi, k + 1]); }); for (let sg = 0; sg < 3; sg++) roleD.set(h.roles['thumb' + sg], [hi, 0]); for (const v of h.skin) hOf[v] = hi; });
  if (o.hOf) hOf.set(o.hOf.subarray(0, n));
  // (each point's share in each finger: [palm and thumb, index, middle, ring, little])
  const sh = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) { if (hOf[i] < 0) continue; for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (!(w > 0)) continue; const r = roleD.get(SI.getComponent(i, c)); sh[i * 5 + (r && r[0] === hOf[i] ? r[1] : 0)] += w; } }
  const svOf = (i, hi, d) => { const F = hs[hi].fingers[FN[d - 1]]; return ((P.getX(i) - F.mcp[0]) * F.d[0] + (P.getY(i) - F.mcp[1]) * F.d[1] + (P.getZ(i) - F.mcp[2]) * F.d[2]) / F.L; };
  // (each triangle's finger: hand * 8 + finger, -1 for the palm's and the thumb's)
  const own = new Int16Array(T).fill(-1);
  for (let t = 0; t < T; t++) { const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2], hi = hOf[a]; if (hi < 0 || hOf[b] !== hi || hOf[c] !== hi) continue;
    let bd = 0, bs = 0; const s0 = sh[a * 5] + sh[b * 5] + sh[c * 5]; for (let d = 1; d < 5; d++) { const s = sh[a * 5 + d] + sh[b * 5 + d] + sh[c * 5 + d]; if (s > bs) { bs = s; bd = d; } }
    if (bd && bs > s0) own[t] = hi * 8 + bd; }
  // (copies of one point on a texture seam: one id)
  const wid = new Int32Array(n).fill(-1), wkey = new Map(); let NW = 0;
  for (let i = 0; i < n; i++) { if (hOf[i] < 0) continue; const k = pkey(P, i); let w = wkey.get(k); if (w === undefined) { w = NW++; wkey.set(k, w); } wid[i] = w; }
  const owners = Array.from({ length: NW }, () => new Map());
  // (and the points on the palm's own skin: never split, so every finger stays joined on to the hand where it meets it)
  const onPalm = new Uint8Array(NW);
  for (let t = 0; t < T; t++) { if (own[t] < 0) { for (let c = 0; c < 3; c++) { const w = wid[idx[t * 3 + c]]; if (w >= 0) onPalm[w] = 1; } continue; } for (let c = 0; c < 3; c++) { const m = owners[wid[idx[t * 3 + c]]]; m.set(own[t], (m.get(own[t]) || 0) + 1); } }
  // (the points to split: on two fingers' triangles, past the web on both)
  const rep = new Int32Array(NW).fill(-1); for (let i = 0; i < n; i++) if (wid[i] >= 0 && rep[wid[i]] < 0) rep[wid[i]] = i;
  const prim = new Int16Array(NW).fill(-1); let cuts = 0;
  for (let w = 0; w < NW; w++) { const m = owners[w]; if (m.size < 2) continue; const i = rep[w]; let ok = true, best = -1, bv = -1;
    for (const oc of m.keys()) { if (svOf(i, oc >> 3, oc & 7) < sv0) ok = false; const v = sh[i * 5 + (oc & 7)]; if (v > bv) { bv = v; best = oc; } }
    if (ok && !onPalm[w]) { prim[w] = best; cuts++; } }
  if (!cuts) return null;
  // ---- the split: a finger's triangles that aren't the point's own finger's get a copy of it
  const extra = [], dupOf = new Map(), idx2 = Uint32Array.from(idx), ownV = new Int16Array(n).fill(-1);
  const dup = (i, oc) => { const k = i * 64 + oc; let j = dupOf.get(k); if (j === undefined) { j = n + extra.length; extra.push(i); dupOf.set(k, j); } return j; };
  const ownX = [];      // (each new point's finger)
  for (let t = 0; t < T; t++) { const oc = own[t]; if (oc < 0) continue; for (let c = 0; c < 3; c++) { const i = idx[t * 3 + c], w = wid[i]; if (w < 0 || prim[w] < 0) continue; if (prim[w] !== oc) { const before = extra.length; const j = dup(i, oc); if (extra.length > before) ownX.push(oc); idx2[t * 3 + c] = j; } else ownV[i] = oc; } }
  // ---- each finger's open side, closed: its edges with nothing on the other side now, zipped from the back of it to the front
  const N1 = n + extra.length, src = (j) => (j < n ? j : extra[j - n]);
  // (a split point's copies on a texture seam: still one point)
  const dw = new Map(), dwid = extra.map((s, q) => { const k = wid[s] * 64 + ownX[q]; let w = dw.get(k); if (w === undefined) { w = NW + dw.size; dw.set(k, w); } return w; });
  const widN = (j) => (j < n ? wid[j] : dwid[j - n]);
  const ecount = new Map(), ek = (x, y) => (x < y ? x * 4194304 + y : y * 4194304 + x);
  for (let t = 0; t < T; t++) { const v = [idx2[t * 3], idx2[t * 3 + 1], idx2[t * 3 + 2]]; if (wid[src(v[0])] < 0) continue;
    for (let c = 0; c < 3; c++) { const k = ek(widN(v[c]), widN(v[(c + 1) % 3])); ecount.set(k, (ecount.get(k) || 0) + 1); } }
  const skip = []; let nChains = 0; const capTris = [], capV = [], capUV = [], byW = new Map(); for (let i = 0; i < n; i++) if (wid[i] >= 0) (byW.get(wid[i]) || byW.set(wid[i], []).get(wid[i])).push(i);      // (cap points: copies of the edge's points)
  const byOwner = new Map();
  for (let t = 0; t < T; t++) { const oc = own[t]; if (oc < 0) continue; const v = [idx2[t * 3], idx2[t * 3 + 1], idx2[t * 3 + 2]];
    for (let c = 0; c < 3; c++) { const a = v[c], b = v[(c + 1) % 3], wa = wid[src(a)], wb = wid[src(b)]; if (!(prim[wa] >= 0 || prim[wb] >= 0)) continue;
      if (ecount.get(ek(widN(a), widN(b))) !== 1) continue; let L = byOwner.get(oc); if (!L) byOwner.set(oc, L = []); L.push([a, b]); } }
  for (const [oc, E] of byOwner) {
    const hi = oc >> 3, d = oc & 7, F = hs[hi].fingers[FN[d - 1]];
    // (the open edge, walked the way the finger's own triangles go round it: a loop, or a run from one point the two fingers
    // still share to another)
    const outE = new Map(), indeg = new Map(); E.forEach(([a, b], q) => { const x = widN(a); (outE.get(x) || outE.set(x, []).get(x)).push(q); indeg.set(widN(b), (indeg.get(widN(b)) || 0) + 1); });
    const used = new Uint8Array(E.length), runs = [];
    const walk = (q0) => { const V = [E[q0][0]]; let q = q0; const start = widN(E[q0][0]);
      for (;;) { used[q] = 1; const b = E[q][1], wb = widN(b); if (wb === start) return { V, loop: true }; V.push(b); const nx = (outE.get(wb) || []).find(e => !used[e]); if (nx === undefined) return { V, loop: false }; q = nx; } };
    E.forEach(([a], q) => { if (!used[q] && !indeg.get(widN(a))) runs.push(walk(q)); });
    E.forEach((_, q) => { if (!used[q]) runs.push(walk(q)); });
    for (const run of runs) {
      let V = run.V; if (V.length < 3) { skip.push('short' + V.length); continue; }
      let sv = V.map(j => svOf(src(j), hi, d));
      // (a loop: opened at its lowest point, which both sides then start from)
      let Lc, Rc, Ls, Rs, apex;
      if (run.loop) { let b = 0; for (let q = 1; q < V.length; q++) if (sv[q] < sv[b]) b = q; V = V.slice(b).concat(V.slice(0, b)); sv = sv.slice(b).concat(sv.slice(0, b));
        let k = 0; for (let q = 1; q < V.length; q++) if (sv[q] > sv[k]) k = q; if (k === 0) { skip.push('flat'); continue; }
        Lc = V.slice(0, k); Ls = sv.slice(0, k); Rc = [V[0]].concat(V.slice(k + 1).reverse()); Rs = [sv[0]].concat(sv.slice(k + 1).reverse()); apex = V[k];
        if (Rc.length < 2) { Rc = [V[0]]; Rs = [sv[0]]; } }
      else { let k = 0; for (let q = 1; q < V.length; q++) if (sv[q] > sv[k]) k = q; if (k === 0) { V = V.slice().reverse(); sv = sv.slice().reverse(); k = V.length - 1; }
        // (highest at one end: a fan from the other)
        if (k === V.length - 1) { Lc = V.slice(0, k); Ls = sv.slice(0, k); Rc = [V[0]]; Rs = [sv[0]]; apex = V[k]; }
        else { Lc = V.slice(0, k); Rc = V.slice(k + 1).reverse(); Ls = sv.slice(0, k); Rs = sv.slice(k + 1).reverse(); apex = V[k]; } }
      nChains++;
      // (the cap's own copies of the points: a texture from the back of the finger's side, the normal the cap's)
      const base = N1 + capV.length, cmap = new Map(), cv = (j, uv) => { let m = cmap.get(j); if (m === undefined) { m = base + cmap.size; cmap.set(j, m); capV.push(j); capUV.push(uv); } return m; };
      // (its texture: along one side of the edge, one piece of the texture (each point's copy nearest the last one's))
      let ref = UV ? [UV.getX(src(Lc[0])), UV.getY(src(Lc[0]))] : [0, 0]; const uvL = new Map();
      const pick = (j) => { if (!UV) return [0, 0]; let b = null, bd = Infinity; for (const c of byW.get(wid[src(j)]) || [src(j)]) { const u = UV.getX(c), v = UV.getY(c), dd = Math.hypot(u - ref[0], v - ref[1]); if (dd < bd) { bd = dd; b = [u, v]; } } if (bd > 0.04) b = ref.slice(); ref = b; return b; };
      for (const j of Lc) uvL.set(j, pick(j)); uvL.set(apex, pick(apex));
      const nearL = (s) => { let b = 0; for (let q = 1; q < Lc.length; q++) if (Math.abs(Ls[q] - s) < Math.abs(Ls[b] - s)) b = q; return Lc[b]; };
      const uvR = (j) => uvL.get(j) || uvL.get(nearL(svOf(src(j), hi, d)));
      const tri = (a, b, c) => { if (a === b || b === c || a === c) return; const pa = [P.getX(src(a)), P.getY(src(a)), P.getZ(src(a))], pb = [P.getX(src(b)), P.getY(src(b)), P.getZ(src(b))], pc = [P.getX(src(c)), P.getY(src(c)), P.getZ(src(c))];
        const e1 = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], e2 = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]], nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const g = [(pa[0] + pb[0] + pc[0]) / 3, (pa[1] + pb[1] + pc[1]) / 3, (pa[2] + pb[2] + pc[2]) / 3], s = (g[0] - F.mcp[0]) * F.d[0] + (g[1] - F.mcp[1]) * F.d[1] + (g[2] - F.mcp[2]) * F.d[2];
        const out = [g[0] - F.mcp[0] - F.d[0] * s, g[1] - F.mcp[1] - F.d[1] * s, g[2] - F.mcp[2] - F.d[2] * s], flip = nn[0] * out[0] + nn[1] * out[1] + nn[2] * out[2] < 0;
        const A = cv(a, uvR(a)), B = cv(b, uvR(b)), C = cv(c, uvR(c)); if (flip) capTris.push(A, C, B); else capTris.push(A, B, C); };
      let i = 0, j = 0;
      while (i < Lc.length - 1 || j < Rc.length - 1) {
        if (i < Lc.length - 1 && (j >= Rc.length - 1 || Ls[i + 1] <= Rs[j + 1])) { tri(Lc[i], Rc[j], Lc[i + 1]); i++; }
        else { tri(Lc[i], Rc[j], Rc[j + 1]); j++; } }
      tri(Lc[i], Rc[j], apex);
    }
  }
  // ---- the new geometry: the old points, the split copies, the caps' points
  const total = N1 + capV.length, from = new Int32Array(total); for (let i = 0; i < n; i++) from[i] = i; extra.forEach((s, q) => { from[n + q] = s; }); capV.forEach((j, q) => { from[N1 + q] = src(j); });
  const g = new THREE.BufferGeometry();
  for (const name of Object.keys(geo.attributes)) { const at = geo.attributes[name], k = at.itemSize, arr = new at.array.constructor(total * k);
    for (let i = 0; i < total; i++) for (let c = 0; c < k; c++) arr[i * k + c] = at.array[from[i] * k + c];
    if (name === 'uv') capUV.forEach((uv, q) => { arr[(N1 + q) * 2] = uv[0]; arr[(N1 + q) * 2 + 1] = uv[1]; });
    g.setAttribute(name, new THREE.BufferAttribute(arr, k, at.normalized)); }
  const ix = new Uint32Array(idx2.length + capTris.length); ix.set(idx2); ix.set(capTris, idx2.length);
  g.setIndex(new THREE.BufferAttribute(total > 65535 ? ix : Uint16Array.from(ix), 1)); g.userData = geo.userData;
  // (the caps' normals: their own faces', smoothed over the cap)
  { const NN = g.attributes.normal, acc = new Float32Array(capV.length * 3), p = g.attributes.position;
    for (let t = 0; t < capTris.length; t += 3) { const a = capTris[t], b = capTris[t + 1], c = capTris[t + 2];
      const e1 = [p.getX(b) - p.getX(a), p.getY(b) - p.getY(a), p.getZ(b) - p.getZ(a)], e2 = [p.getX(c) - p.getX(a), p.getY(c) - p.getY(a), p.getZ(c) - p.getZ(a)], nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      for (const v of [a, b, c]) for (let q = 0; q < 3; q++) acc[(v - N1) * 3 + q] += nn[q]; }
    for (let q = 0; q < capV.length; q++) { const l = Math.hypot(acc[q * 3], acc[q * 3 + 1], acc[q * 3 + 2]); if (l > 0) NN.setXYZ(N1 + q, acc[q * 3] / l, acc[q * 3 + 1] / l, acc[q * 3 + 2] / l); } }
  // ---- past the web, each point of a finger goes with that finger alone (its shares in the others moved onto it)
  const SI2 = g.attributes.skinIndex, SW2 = g.attributes.skinWeight;
  const ownerOf = (v) => { if (v >= N1) return -2; if (v >= n) return ownX[v - n]; if (ownV[v] >= 0) return ownV[v]; const w = wid[v]; if (w < 0) return -1; const m = owners[w]; if (m.size !== 1) return -1; for (const oc of m.keys()) return oc; return -1; };
  for (let v = 0; v < total; v++) { let oc = ownerOf(v); if (oc === -2) { const s = capV[v - N1]; oc = s >= n ? ownX[s - n] : (ownV[s] >= 0 ? ownV[s] : ownerOf(s)); } if (oc < 0) continue;
    const hi = oc >> 3, d = oc & 7, s = svOf(from[v], hi, d), f = sm((s - (sv0 - 0.1)) / 0.1); if (!(f > 0)) continue; const h = hs[hi], to = h.roles[FN[d - 1] + '0'];
    let moved = 0; const m = new Map(); for (let c = 0; c < 4; c++) { const w = SW2.getComponent(v, c); if (!(w > 0)) continue; const b = SI2.getComponent(v, c), r = roleD.get(b);
      if (r && r[0] === hi && r[1] > 0 && r[1] !== d) { moved += w * f; m.set(b, (m.get(b) || 0) + w * (1 - f)); } else m.set(b, (m.get(b) || 0) + w); }
    if (!(moved > 0)) continue; m.set(to, (m.get(to) || 0) + moved);
    const L4 = [...m.entries()].filter(e => e[1] > 1e-5).sort((x, y) => y[1] - x[1]).slice(0, 4); let t4 = 0; for (const [, w] of L4) t4 += w;
    for (let c = 0; c < 4; c++) { SI2.setComponent(v, c, L4[c] ? L4[c][0] : 0); SW2.setComponent(v, c, L4[c] ? L4[c][1] / t4 : 0); } }
  // ---- and the web of skin the scan has between two fingers there (a flange off the side of each, once they're parted),
  // taken in to the finger's own girth: the median distance of its own skin from its line, past the web
  const own2 = new Int16Array(total).fill(-1);
  for (let v = 0; v < total; v++) { let oc = ownerOf(v); if (oc === -2) { const s = capV[v - N1]; oc = s >= n ? ownX[s - n] : (ownV[s] >= 0 ? ownV[s] : ownerOf(s)); } own2[v] = oc; }
  if (o.pull !== false) {
    const PG = g.attributes.position, rad = new Map(), top = new Map(), radOf = (v, F) => { const x = PG.getX(v) - F.mcp[0], y = PG.getY(v) - F.mcp[1], z = PG.getZ(v) - F.mcp[2], s = x * F.d[0] + y * F.d[1] + z * F.d[2]; return [Math.hypot(x - F.d[0] * s, y - F.d[1] * s, z - F.d[2] * s), x - F.d[0] * s, y - F.d[1] * s, z - F.d[2] * s]; };
    for (let w = 0; w < NW; w++) if (prim[w] >= 0) for (const oc of owners[w].keys()) { const s = svOf(rep[w], oc >> 3, oc & 7); top.set(oc, Math.max(top.get(oc) || 0, s)); }
    for (let v = 0; v < n; v++) { const oc = own2[v]; if (oc < 0 || ownV[v] >= 0 || owners[wid[v]].size !== 1) continue; const s = svOf(v, oc >> 3, oc & 7); if (s < sv0 || s > 0.85) continue;
      (rad.get(oc) || rad.set(oc, []).get(oc)).push(radOf(v, hs[oc >> 3].fingers[FN[(oc & 7) - 1]])[0]); }
    const kR = o.girth ?? 1.15;
    for (let v = 0; v < total; v++) { const oc = own2[v]; if (oc < 0 || !top.has(oc) || !rad.has(oc)) continue; const L = rad.get(oc).sort((a, b) => a - b), R = L[L.length >> 1] * kR;
      const F = hs[oc >> 3].fingers[FN[(oc & 7) - 1]], s = svOf(from[v], oc >> 3, oc & 7), f = sm((s - (sv0 - 0.08)) / 0.08) * (1 - sm((s - top.get(oc) - 0.02) / 0.08)); if (!(f > 0)) continue;
      const [r, ox, oy, oz] = radOf(v, F); if (!(r > R)) continue; const k = (1 - f) + f * R / r;
      PG.setXYZ(v, PG.getX(v) - ox * (1 - k), PG.getY(v) - oy * (1 - k), PG.getZ(v) - oz * (1 - k)); }
    PG.needsUpdate = true; }
  const mask = new Uint8Array(total); for (let v = 0; v < total; v++) if (hOf[from[v]] >= 0) mask[v] = 1;
  return { geo: g, mask, stats: { cuts, dups: extra.length, capTris: capTris.length / 3, chains: nChains, skip } };
}

// (where two fingers' skins meet, a new point on each edge across the line where the skin is as much one finger's as the
// other's, and the triangles split along it: the fingers then part along that smooth line, not along a zigzag of the
// scan's own edges, which left a saw-tooth fin down the side of each)
export function isoSplit(geo, digits) {
  const P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, n = P.count, idx = geo.index.array, T = idx.length / 3, FN = ['index', 'middle', 'ring', 'little'];
  const hs = Object.values(digits).map(D => D.h), roleD = new Map(), hOf = new Int8Array(n).fill(-1);
  hs.forEach((h, hi) => { FN.forEach((f, k) => { for (let sg = 0; sg < 3; sg++) roleD.set(h.roles[f + sg], [hi, k + 1]); }); for (const v of h.skin) hOf[v] = hi; });
  const sh = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) { if (hOf[i] < 0) continue; for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (!(w > 0)) continue; const r = roleD.get(SI.getComponent(i, c)); sh[i * 5 + (r && r[0] === hOf[i] ? r[1] : 0)] += w; } }
  const dom = (i) => { let b = 0; for (let d = 1; d < 5; d++) if (sh[i * 5 + d] > sh[i * 5 + b]) b = d; return b; };
  const key = (i) => pkey(P, i);
  const mids = [], mk = new Map(), out = [];
  const cross = (a, b, A, B) => { const k = a < b ? a * n + b : b * n + a; let m = mk.get(k); if (m !== undefined) return m;
    // (from the end that comes first by position, so both copies of an edge on a texture seam get one point)
    let x = a, y = b; if (key(x) > key(y)) { x = b; y = a; } const fx = sh[x * 5 + A] - sh[x * 5 + B], fy = sh[y * 5 + A] - sh[y * 5 + B], t = Math.min(0.9, Math.max(0.1, fx / (fx - fy)));
    m = n + mids.length / 3; mk.set(k, m); mids.push(x, y, t); return m; };
  // (the edges across: from a point mostly one finger's to one mostly another's; every triangle with one of them split
  // with it, whatever its third corner, so the skin stays closed)
  const ekey = (a, b) => (a < b ? a * n + b : b * n + a);
  for (let t = 0; t < T; t++) { const v = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]], hi = hOf[v[0]]; if (hi < 0 || hOf[v[1]] !== hi || hOf[v[2]] !== hi) continue;
    for (let c = 0; c < 3; c++) { const a = v[c], b = v[(c + 1) % 3], da = dom(a), db = dom(b); if (da && db && da !== db) cross(a, b, da, db); } }
  let split = 0;
  for (let t = 0; t < T; t++) {
    const v = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]], m = [mk.get(ekey(v[0], v[1])), mk.get(ekey(v[1], v[2])), mk.get(ekey(v[2], v[0]))], c = (m[0] !== undefined) + (m[1] !== undefined) + (m[2] !== undefined);
    if (!c) { out.push(v[0], v[1], v[2]); continue; } split++;
    if (c === 3) { out.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]); continue; }
    if (c === 1) { const o = m.findIndex(x => x !== undefined), a = v[o], b = v[(o + 1) % 3], cc = v[(o + 2) % 3], ab = m[o]; out.push(a, ab, cc, ab, b, cc); continue; }
    const o = m[0] === undefined ? 1 : m[1] === undefined ? 2 : 0, a = v[o], b = v[(o + 1) % 3], cc = v[(o + 2) % 3], ab = m[o], bc = m[(o + 1) % 3];      // (the unsplit edge: cc-a)
    out.push(ab, b, bc, a, ab, bc, a, bc, cc);
  }
  if (!split) return { geo, hOf, split };
  const M = mids.length / 3, total = n + M, g = new THREE.BufferGeometry();
  for (const name of Object.keys(geo.attributes)) {
    const at = geo.attributes[name], k = at.itemSize, arr = new at.array.constructor(total * k); arr.set(at.array.subarray(0, n * k));
    if (name === 'skinWeight') continue;
    if (name === 'skinIndex') { const warr = new SW.array.constructor(total * 4); warr.set(SW.array.subarray(0, n * 4));
      for (let m = 0; m < M; m++) { const x = mids[m * 3], y = mids[m * 3 + 1], t = mids[m * 3 + 2], acc = new Map();
        for (const [v, f] of [[x, 1 - t], [y, t]]) for (let c = 0; c < 4; c++) { const w = SW.getComponent(v, c); if (w > 0) { const bi = SI.getComponent(v, c); acc.set(bi, (acc.get(bi) || 0) + w * f); } }
        const L4 = [...acc.entries()].sort((p, q) => q[1] - p[1]).slice(0, 4); let t4 = 0; for (const [, w] of L4) t4 += w;
        for (let c = 0; c < 4; c++) { arr[(n + m) * 4 + c] = L4[c] ? L4[c][0] : 0; warr[(n + m) * 4 + c] = L4[c] ? L4[c][1] / (t4 || 1) : 0; } }
      g.setAttribute('skinWeight', new THREE.BufferAttribute(warr, 4, SW.normalized)); }
    else for (let m = 0; m < M; m++) { const x = mids[m * 3], y = mids[m * 3 + 1], t = mids[m * 3 + 2]; let l = 0;
      for (let c = 0; c < k; c++) { const z = at.array[x * k + c] * (1 - t) + at.array[y * k + c] * t; arr[(n + m) * k + c] = z; l += z * z; }
      if (name === 'normal' && l > 0) { l = Math.sqrt(l); for (let c = 0; c < k; c++) arr[(n + m) * k + c] /= l; } }
    g.setAttribute(name, new THREE.BufferAttribute(arr, k, at.normalized));
  }
  g.setIndex(new THREE.BufferAttribute(total > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); g.userData = geo.userData;
  // (which hand each point is on, the new points with them, for what follows)
  const hOf2 = new Int8Array(total); hOf2.set(hOf); for (let m = 0; m < M; m++) hOf2[n + m] = hOf[mids[m * 3]];
  return { geo: g, hOf: hOf2, split };
}

// FINGERS THE SCAN LOST, MADE AGAIN. A few scans' fingers came out of the scanner as thin blades and splinters even
// standing still (Harry's, Ian's, Lewis's: a finger moved while it was taken, or hid behind another) or joined into one
// slab (Ronnie's, Aidan's, Ben's), and no weighting bends a splinter into a finger. Those hands' fingers (o.rebuild: true,
// or { L: [...], R: [...] }) are made again round, along the scan's own: its length and line, its thickness (the median of
// its skin's distance from its own middle, kept within a real finger's), rounded at the tip and at the knuckle, in the
// texture of the back of the scan's own finger unrolled round it. The scan's own finger skin past the knuckle is drawn in
// inside the new one (still there, out of sight, nothing left open); the palm's skin is the scan's, as it was. The hand's
// marked remade (rig.js digitPose then poses its fingers from straight). Returns { geo, mask, made }
// (the skin's picture read back as brightness at a texture point: the packed DataTexture's own pixels, or the picture drawn
// once onto a canvas)
function texLum(map) { const lum = map && map.userData && map.userData.lum;
  if (lum) return (u, v) => { u -= Math.floor(u); v -= Math.floor(v); const x = Math.min(lum.w - 1, Math.floor(u * lum.w)), y = Math.min(lum.h - 1, Math.floor((map.flipY ? 1 - v : v) * lum.h)); return lum.data[y * lum.w + x]; };
  const im = map && map.image; if (!im || !im.width) return null; let data = im.data, w = im.width, h = im.height;
  if (!data) { if (typeof document === 'undefined') return null; try { const c = document.createElement('canvas'); w = c.width = Math.min(im.width, 1024); h = c.height = Math.max(1, Math.round(im.height * w / im.width));
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); data = g.getImageData(0, 0, w, h).data; c.width = c.height = 1; } catch (e) { return null; } }
  return (u, v) => { u -= Math.floor(u); v -= Math.floor(v); const x = Math.min(w - 1, Math.floor(u * w)), y = Math.min(h - 1, Math.floor((map.flipY ? 1 - v : v) * h)), o = (y * w + x) * 4; return 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]; }; }
export function rebuildFingers(geo, digits, mask, which, map, o = {}) {
  let strays = 0, recoloured = 0;
  const lumAt = texLum(map);
  if (!which) return { geo, mask };
  const P = geo.attributes.position, NA = geo.attributes.normal, UV = geo.attributes.uv, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
  const n = P.count, idx = Array.from(geo.index.array), FN = ['index', 'middle', 'ring', 'little'];
  const A = 16, sCut = 0.06, tube = []; let pulled = 0;      // (points round a finger; where its own skin is drawn in from)
  for (const key of Object.keys(digits)) { const D = digits[key], h = D.h, S = key.slice(-1), list = which === true ? FN : (which[S] || []); if (!list.length) continue;
    const fr = h.frame, HL = fr.HL, fins = []; let goodTris = null;
    // (the back of his hand's own skin, how bright it is: a finger's texture is never taken from a patch much darker (the
    // scan's shadow between joined fingers: Noah's and Lewis's dark fingers, Ronnie's smudges))
    let refL = 0; if (lumAt && UV) { const Ls = [], sk = new Set(h.skin); for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (!sk.has(a) || !sk.has(b) || !sk.has(c)) continue;
      const cen = [0, 1, 2].map(q => (P.getComponent(a, q) + P.getComponent(b, q) + P.getComponent(c, q)) / 3), al = dot3(sub3(cen, fr.wrist), fr.along) / HL; if (al < 0.3 || al > 0.55) continue;
      const nn = cross3(sub3([P.getX(b), P.getY(b), P.getZ(b)], [P.getX(a), P.getY(a), P.getZ(a)]), sub3([P.getX(c), P.getY(c), P.getZ(c)], [P.getX(a), P.getY(a), P.getZ(a)])); if (dot3(nn, fr.palm) > -0.4 * Math.hypot(...nn)) continue;
      Ls.push(lumAt((UV.getX(a) + UV.getX(b) + UV.getX(c)) / 3, (UV.getY(a) + UV.getY(b) + UV.getY(c)) / 3)); }
      Ls.sort((x, y) => x - y); refL = Ls.length > 10 ? Ls[Ls.length >> 1] : 0; }
    // (the back of the hand's own skin, the patch a remade finger's texture can be unrolled from (FINGER_TEX 'dorsum'): the
    // new models' fingers are each a ~60px scrap of the picture, half the scan's painted shadow, and a tube unrolled from
    // one came out in pale and brown stripes; the back of the hand is the clean skin refL is measured on)
    const acH = cross3(fr.along, fr.palm), dors = [];
    if (FINGER_TEX === 'dorsum') { const sk = new Set(h.skin), ok = (x) => !refL || (x >= 0.85 * refL && x <= 1.2 * refL), lu = (v) => lumAt ? lumAt(UV.getX(v), UV.getY(v)) : 1;
      for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (!sk.has(a) || !sk.has(b) || !sk.has(c)) continue;
        const A3 = [P.getX(a), P.getY(a), P.getZ(a)], B3 = [P.getX(b), P.getY(b), P.getZ(b)], C3 = [P.getX(c), P.getY(c), P.getZ(c)], nn = cross3(sub3(B3, A3), sub3(C3, A3)), l = Math.hypot(...nn) || 1;
        const al = dot3(sub3([(A3[0] + B3[0] + C3[0]) / 3, (A3[1] + B3[1] + C3[1]) / 3, (A3[2] + B3[2] + C3[2]) / 3], fr.wrist), fr.along) / HL;
        if (al < 0.22 || al > 0.7 || dot3(nn, fr.palm) > -0.5 * l || ![a, b, c].every(v => ok(lu(v)))) continue;
        dors.push({ t, a: A3, b: B3, c: C3, nn: nn.map(x => x / l), isl: 0, ar: l }); }
      // (one piece of the picture only, its biggest: triangles from two pieces under one new triangle paint it with the
      // gap between them in the picture, jagged blue and black lines)
      const pa = new Map(), rt = (x) => { while (pa.get(x) !== x) { pa.set(x, pa.get(pa.get(x))); x = pa.get(x); } return x; };
      for (const T0 of dors) for (let c = 0; c < 3; c++) if (!pa.has(idx[T0.t + c])) pa.set(idx[T0.t + c], idx[T0.t + c]);
      for (const T0 of dors) { const r = rt(idx[T0.t]); pa.set(rt(idx[T0.t + 1]), r); pa.set(rt(idx[T0.t + 2]), r); }
      const ar = new Map(); for (const T0 of dors) { T0.isl = rt(idx[T0.t]); ar.set(T0.isl, (ar.get(T0.isl) || 0) + T0.ar); }
      let big = null, ba = -1; for (const [k, v] of ar) if (v > ba) { ba = v; big = k; }
      const keep = dors.filter(T0 => T0.isl === big); dors.length = 0; dors.push(...keep); }
    // (and one straight map from the back of the hand into the picture, fitted over its middle: each new point's texture
    // from the nearest triangle jumped about the piece and clamped at its edges, so a finger came out in patches and pale
    // bands, its tip a different tone from its base (2.31.422). A rectangle of it, shrunk until all of it is clean skin)
    let lin = null;
    if (dors.length >= 12 && UV) { const cen = (T0) => [0, 1, 2].map(q => (T0.a[q] + T0.b[q] + T0.c[q]) / 3), pc = [0, 1, 2].map(q => fr.wrist[q] + fr.along[q] * 0.45 * HL);
      const clean = (uv) => { if (!lumAt) return true; const l = lumAt(uv[0], uv[1]); return l >= 0.88 * refL && l <= 1.15 * refL; };
      const vOf = new Map(); for (const T0 of dors) for (let c = 0; c < 3; c++) vOf.set(idx[T0.t + c], [P.getX(idx[T0.t + c]), P.getY(idx[T0.t + c]), P.getZ(idx[T0.t + c])]);
      const byD = dors.map(T0 => [T0, Math.hypot(...sub3(cen(T0), pc))]).sort((x, y) => x[1] - y[1]), step = Math.max(1, Math.floor(byD.length / 40));
      const det3 = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
      let best = null;
      for (let q = 0; q < byD.length; q += step) { const c0 = cen(byD[q][0]), S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], Ru = [0, 0, 0], Rv = [0, 0, 0]; let nv = 0;      // (least squares round it: u, v = c + ka * along + kx * across)
        for (const [v, p] of vOf) { const m = sub3(p, c0), A = dot3(m, fr.along), X = dot3(m, acH); if (Math.abs(A) > 0.12 * HL || Math.abs(X) > 0.12 * HL) continue; const r = [1, A, X]; nv++;
          for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) S[i][j] += r[i] * r[j]; Ru[i] += r[i] * UV.getX(v); Rv[i] += r[i] * UV.getY(v); } }
        const D = det3(S); if (nv < 8 || !(Math.abs(D) > 1e-30)) continue;
        const solve = (R) => [0, 1, 2].map(k => det3(S.map((row, i) => row.map((x, j) => (j === k ? R[i] : x)))) / D), cu = solve(Ru), cv = solve(Rv);
        const at = (A, X) => [cu[0] + cu[1] * A + cu[2] * X, cv[0] + cv[1] * A + cv[2] * X];
        for (let k = 1; k >= 0.1 && !(best && k <= best.k); k *= 0.85) { const La = 0.3 * HL * k, Lx = 0.12 * HL * k; let ok = true;
          for (let i = 0; i <= 36 && ok; i++) for (let j = 0; j <= 24 && ok; j++) ok = clean(at((i / 36 - 0.5) * 1.3 * La, (j / 24 - 0.5) * 2.6 * Lx));      // (close enough to catch a seam between two pieces, and a margin round it: the picture's coarser levels, seen from further off, bleed a seam just past its edge in (white specks at Noah's knuckles))
          if (ok) { best = { k, f: (sc, x) => at((0.5 - sc) * La, x * Lx) }; break; } } }
      // (no clean rectangle anywhere on it: the cleanest single spot of it, one even tone)
      if (best) lin = best.f; else if (lumAt) { let bu = null, bd = Infinity; for (const T0 of dors) { const ia = idx[T0.t], ib = idx[T0.t + 1], ic = idx[T0.t + 2], uv = [(UV.getX(ia) + UV.getX(ib) + UV.getX(ic)) / 3, (UV.getY(ia) + UV.getY(ib) + UV.getY(ic)) / 3], d = Math.abs(lumAt(uv[0], uv[1]) - refL); if (d < bd) { bd = d; bu = uv; } } if (bu) lin = () => bu; } }
    for (const f of list) { const F = h.fingers[f]; if (!F) continue; const ids = new Set([h.roles[f + '0'], h.roles[f + '1'], h.roles[f + '2']]);
      // (two frames: the scan's own finger line, where its skin, thickness and texture are measured (Fm), and the line the
      // new finger is made along (F): the same unless handrig.js laid the hand's lines out again (F.scan, over.regular))
      const frameOf = (G) => { const d = G.d; let up = fr.palm.slice(); { const k = up[0] * d[0] + up[1] * d[1] + up[2] * d[2]; up = [up[0] - k * d[0], up[1] - k * d[1], up[2] - k * d[2]]; const l = Math.hypot(...up); up = up.map(x => x / l); }
        return { d, up, ac: [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]], mcp: G.mcp, L: G.L }; };
      const Fm = F.scan || F, M0 = frameOf(Fm), B0 = frameOf(F), regular = !!F.scan;
      let { d, up, ac } = M0; const L = Fm.L;
      // (its skin: the points mostly this finger's, in its own frame (along it, across it, out of the palm))
      const own = []; for (let i = 0; i < n; i++) { if (mask && !mask[i]) continue; let s = 0; for (let c = 0; c < 4; c++) if (ids.has(SI.getComponent(i, c))) s += SW.getComponent(i, c); if (s < 0.5) continue;
        const v = [P.getX(i) - Fm.mcp[0], P.getY(i) - Fm.mcp[1], P.getZ(i) - Fm.mcp[2]]; own.push([i, (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / L, v[0] * ac[0] + v[1] * ac[1] + v[2] * ac[2], v[0] * up[0] + v[1] * up[1] + v[2] * up[2]]); }
      if (own.length < 8) continue;
      // (its middle: a straight line fitted through its skin's middle along it, from the web to near the tip)
      const mid = own.filter(o => o[1] > 0.25 && o[1] < 0.9); let sx = 0, sy = 0, ss = 0, sss = 0, sxs = 0, sys = 0; for (const o of mid) { sx += o[2]; sy += o[3]; ss += o[1]; sss += o[1] * o[1]; sxs += o[2] * o[1]; sys += o[3] * o[1]; }
      const m = mid.length || 1, den = m * sss - ss * ss, bx = den > 1e-9 ? (m * sxs - ss * sx) / den : 0, by = den > 1e-9 ? (m * sys - ss * sy) / den : 0, ax0 = (sx - bx * ss) / m, ay0 = (sy - by * ss) / m;
      const cx = (s) => ax0 + bx * s, cy = (s) => ay0 + by * s;
      const rr = mid.map(o => Math.hypot(o[2] - cx(o[1]), o[3] - cy(o[1]))).sort((a, b) => a - b), R0 = Math.max(0.036 * HL, Math.min(0.052 * HL, (rr[rr.length >> 1] || 0.045 * HL) * 1.1)) * (f === 'little' ? 0.88 : 1);
      const frW = (Q) => (s, x, y) => [Q.mcp[0] + Q.d[0] * s * Q.L + Q.ac[0] * x + Q.up[0] * y, Q.mcp[1] + Q.d[1] * s * Q.L + Q.ac[1] * x + Q.up[1] * y, Q.mcp[2] + Q.d[2] * s * Q.L + Q.ac[2] * x + Q.up[2] * y];
      const worldM = frW(M0), world = frW(B0), cxB = regular ? () => 0 : cx, cyB = regular ? () => 0 : cy, upM = up;
      ({ d, up, ac } = B0);
      // (a real finger's thickness along it, not a plain taper: swollen a little over its middle and end joints, a waist
      // between them, the pad of its end bone full before the tip rounds off (hands rework stage 3: Harry's and the other
      // remade fingers read as even tubes, sausages))
      const sJ = (P) => P ? ((P[0] - F.mcp[0]) * F.d[0] + (P[1] - F.mcp[1]) * F.d[1] + (P[2] - F.mcp[2]) * F.d[2]) / F.L : null, sP = sJ(F.pip) ?? 0.48, sD = sJ(F.dip) ?? 0.76;
      const bump = (s, c, w) => Math.exp(-((s - c) / w) * ((s - c) / w));
      const rad = (s) => R0 * (1.04 - 0.14 * Math.max(0, s)) * (1 + 0.07 * bump(s, sP, 0.07) + 0.05 * bump(s, sD, 0.06) - 0.03 * bump(s, (sP + sD) / 2, 0.06) + 0.03 * bump(s, (sD + 1) / 2 + 0.03, 0.06));
      // (the rings: from just inside the knuckle to where the tip's rounding starts, then the rounded tip)
      const sEnd = 1 - rad(1) / F.L, rings = [];
      // (and rounded at its base too, out of sight in the knuckle straight, and no open end to it as it curls)
      const s0 = 0; for (let j = 5; j >= 1; j--) { const a = j / 6 * Math.PI / 2, r0 = rad(s0); rings.push([s0 - Math.sin(a) * r0 / F.L, Math.cos(a) * r0, -Math.sin(a)]); }
      for (let j = 0; j <= 22; j++) { const s = s0 + (sEnd - s0) * j / 22; rings.push([s, rad(s), 0]); }
      for (let j = 1; j <= 5; j++) { const a = j / 6 * Math.PI / 2, rt = rad(sEnd); rings.push([sEnd + Math.sin(a) * rt / F.L, Math.cos(a) * rt, Math.sin(a)]); }
      const pts = [], nor = [], meta = [];
      for (const [s, r, k] of rings) { const row = [], nrow = [], mrow = [], c = Math.sqrt(Math.max(0, 1 - k * k));
        for (let a = 0; a < A; a++) { const t = a / A * Math.PI * 2, x = Math.cos(t) * r * 1.08, y = Math.sin(t) * r * 0.92;
          row.push(world(s, cxB(s) + x, cyB(s) + y)); mrow.push([s, Math.cos(t) * r / (rad(Math.max(s, s0)) || 1)]);
          const nn = [ac[0] * Math.cos(t) * c + up[0] * Math.sin(t) * c + d[0] * k, ac[1] * Math.cos(t) * c + up[1] * Math.sin(t) * c + d[1] * k, ac[2] * Math.cos(t) * c + up[2] * Math.sin(t) * c + d[2] * k];
          const l = Math.hypot(...nn); nrow.push(nn.map(q => q / l)); } pts.push(row); nor.push(nrow); meta.push(mrow); }
      const tipP = world(sEnd + rad(sEnd) / F.L, cxB(sEnd), cyB(sEnd)), baseP = world(s0 - rad(s0) / F.L, cxB(s0), cyB(s0)), dn = d.map(x => -x);
      // (each new point's texture from the nearest of the scan's own skin of this finger that faces its way)
      // (each new point's texture: from the finger's own biggest patch of texture (one piece, so no seam runs through the
      // new skin), at the nearest point of its nearest triangle that faces the same way)
      const cr = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
      const ownSet = new Set(own.map(o => o[0])), ftri = [];
      for (let t = 0; t < idx.length; t += 3) if (ownSet.has(idx[t]) && ownSet.has(idx[t + 1]) && ownSet.has(idx[t + 2])) ftri.push(t);
      const isl = new Map(), root = (x) => { while (isl.get(x) !== x) { isl.set(x, isl.get(isl.get(x))); x = isl.get(x); } return x; };
      for (const t of ftri) for (let c = 0; c < 3; c++) if (!isl.has(idx[t + c])) isl.set(idx[t + c], idx[t + c]);
      for (const t of ftri) { const a = root(idx[t]); isl.set(root(idx[t + 1]), a); isl.set(root(idx[t + 2]), a); }
      const V = (i) => [P.getX(i), P.getY(i), P.getZ(i)];
      // (from the back of it only, its biggest patch: the scan's sides of joined fingers are the shadow between them,
      // painted in, and two patches meet in a jagged seam. The new finger's texture is its back's, unrolled round it)
      let tris = ftri.map(t => { const a = V(idx[t]), b = V(idx[t + 1]), c = V(idx[t + 2]), q = cr(a, b, c), l = Math.hypot(...q) || 1; return { t, a, b, c, nn: q.map(x => x / l), isl: root(idx[t]), ar: l }; });
      // (its whole patch the back of the hand's own brightness, at its middle and every corner: one dark corner (a crease's
      // shadow painted on) was spread along the new finger (Noah's little finger dark, Ronnie's orange band; stage 3))
      { const lt = (T0) => { if (!refL) return true; const ia = idx[T0.t], ib = idx[T0.t + 1], ic = idx[T0.t + 2], ok = (x) => x >= 0.85 * refL && x <= 1.2 * refL;
          return ok(lumAt((UV.getX(ia) + UV.getX(ib) + UV.getX(ic)) / 3, (UV.getY(ia) + UV.getY(ib) + UV.getY(ic)) / 3)) && [ia, ib, ic].every(v => ok(lumAt(UV.getX(v), UV.getY(v)))); };
        let back = tris.filter(T0 => dot3(T0.nn, upM) < -0.4 && lt(T0));
        // (a finger whose back is all shadow in the scan (Noah's and Lewis's little fingers): the finger before it's, his own skin)
        if (dors.length >= 12) { tris = dors; back = null; } else if (back.length < 6 && goodTris) { tris = goodTris; back = null; } else if (back.length < 6) back = tris.filter(T0 => dot3(T0.nn, upM) < -0.4); const area = new Map(); if (back) { for (const T0 of back) area.set(T0.isl, (area.get(T0.isl) || 0) + T0.ar);
        let big = null, ba = -1; for (const [k, a] of area) if (a > ba) { ba = a; big = k; } if (big !== null) tris = back.filter(T0 => T0.isl === big); goodTris = tris; } }
      const uvAt = (p, nn, isl) => { let best = null, bd = Infinity, bw = null;
        for (const T0 of tris) { if (isl !== undefined && T0.isl !== isl) continue; if (nn && T0.nn[0] * nn[0] + T0.nn[1] * nn[1] + T0.nn[2] * nn[2] < 0.1) continue;
          // (the nearest point of it: the point's barycentric coordinates in its plane, clamped)
          const e0 = sub3(T0.b, T0.a), e1 = sub3(T0.c, T0.a), v2 = sub3(p, T0.a), d00 = dot3(e0, e0), d01 = dot3(e0, e1), d11 = dot3(e1, e1), d20 = dot3(v2, e0), d21 = dot3(v2, e1), dn0 = d00 * d11 - d01 * d01 || 1e-12;
          let v = (d11 * d20 - d01 * d21) / dn0, w = (d00 * d21 - d01 * d20) / dn0; v = Math.max(0, v); w = Math.max(0, w); if (v + w > 1) { const z = v + w; v /= z; w /= z; }
          const q = [T0.a[0] + e0[0] * v + e1[0] * w - p[0], T0.a[1] + e0[1] * v + e1[1] * w - p[1], T0.a[2] + e0[2] * v + e1[2] * w - p[2]], dd = dot3(q, q);
          if (dd < bd) { bd = dd; best = T0; bw = [1 - v - w, v, w]; } }
        if (!best) return null; const ia = idx[best.t], ib = idx[best.t + 1], ic = idx[best.t + 2];
        // (drawn in towards the middle of that triangle: the scan's picture is cut into small pieces, and a point on a piece's
        // edge was painted with what lies round it in the picture (the hoodie's navy, the black between pieces) as soon as
        // it was seen from any distance: Noah's dark little finger, Ronnie's smudges, stage 6)
        { const k = o.uvInset ?? 0.35; bw = bw.map(x => x * (1 - k) + k / 3); }
        return { isl: best.isl, src: bw[0] >= bw[1] && bw[0] >= bw[2] ? ia : bw[1] >= bw[2] ? ib : ic, uv: UV ? [UV.getX(ia) * bw[0] + UV.getX(ib) * bw[1] + UV.getX(ic) * bw[2], UV.getY(ia) * bw[0] + UV.getY(ib) * bw[1] + UV.getY(ic) * bw[2]] : null }; };
      // (a point of the new finger, by how far along it is and how far round: the point on its back as far along and as far
      // across, and the texture there)
      // (on the back of the hand: the finger's base at the knuckles, its tip towards the wrist, in its own column across it,
      // its width round it squeezed to fit between its neighbours')
      const xF = dot3(sub3(Fm.mcp, fr.wrist), acH), dPt = (sc, x) => { const al = 0.66 - 0.4 * sc, xx = xF + x * rad(sc) * 1.08 * 0.6;
        return [0, 1, 2].map(q => fr.wrist[q] + fr.along[q] * al * HL + acH[q] * xx); };
      const memo = new Map(), uvOf = (m) => { const key = m[0].toFixed(4) + ',' + m[1].toFixed(3); let r = memo.get(key); if (r) return r;
        const sc = Math.min(Math.max(m[0], 0.08), 0.97); r = uvAt(dors.length >= 12 ? dPt(sc, m[1]) : worldM(sc, cx(sc) + m[1] * rad(sc) * 1.08, cy(sc) - rad(sc) * 0.92), null) || { src: own[0][0], uv: null }; if (lin) r = { ...r, uv: lin(Math.min(Math.max(m[0], 0), 1), m[1]) }; memo.set(key, r); return r; };
      const tri = (pa, pb, pc) => { for (const pn of [pa, pb, pc]) { const r = uvOf(pn[2]); tube.push([pn, r.src, h.roles[f + '0'], r.uv]); } };
      // (winding: outward, as the scan's)
      const flip = (() => { const nn = cr(pts[8][0], pts[8][1], pts[9][0]); return nn[0] * nor[8][0][0] + nn[1] * nor[8][0][1] + nn[2] * nor[8][0][2] < 0; })();
      const T = (a, b, c) => (flip ? tri(a, c, b) : tri(a, b, c));
      const Q = (j, a) => [pts[j][a], nor[j][a], meta[j][a]];
      for (let j = 0; j + 1 < pts.length; j++) for (let a = 0; a < A; a++) { const a2 = (a + 1) % A, p00 = Q(j, a), p01 = Q(j, a2), p10 = Q(j + 1, a), p11 = Q(j + 1, a2);
        T(p00, p01, p10); T(p01, p11, p10); }
      { const j = pts.length - 1; for (let a = 0; a < A; a++) { const a2 = (a + 1) % A; T(Q(j, a), Q(j, a2), [tipP, d, [1, 0]]); T(Q(0, a2), Q(0, a), [baseP, dn, [0, 0]]); } }
      // (and the scan's own skin of it: round the knuckle and the web, laid onto the new finger's surface, so the hand runs
      // on into it with no step or flap (2.31.395: the scan's finger bases hung down between the new fingers as torn flaps,
      // Noah's with the scan's dark crevice on them); past that, drawn in inside it, all of it on the finger. Its bones: the
      // palm's at the knuckle, the finger's from just past it, blended)
      const b0 = h.roles[f + '0'], ex = 1.08, ey = 0.92;
      fins.push({ F, own: new Map(own.map(o => [o[0], o])), sEnd, rad, b0, frame: B0, near: (p0) => { const v = sub3(p0, F.mcp), sB = dot3(v, d) / F.L, sc = Math.min(Math.max(sB, 0), sEnd), xB = dot3(v, ac), yB = dot3(v, up); return { sB, e: Math.hypot(xB / ex, yB / ey) / rad(sc) }; },
        pull: (i, o) => { const p0 = [P.getX(i), P.getY(i), P.getZ(i)], v = [p0[0] - F.mcp[0], p0[1] - F.mcp[1], p0[2] - F.mcp[2]];
        if (!o) { const u = sub3(p0, Fm.mcp); o = [i, dot3(u, M0.d) / Fm.L, dot3(u, M0.ac), dot3(u, M0.up)]; }
        const sB = dot3(v, d) / F.L; if (sB < -0.07) return;      // (by where it is along the new finger: never a point of the palm dragged out to it)
        const w1 = sm((sB + 0.07) / 0.1); if (!(w1 > 0)) return;
        const sc = Math.min(Math.max(sB, 0), sEnd), xB = dot3(v, ac), yB = dot3(v, up), r = rad(sc), e = Math.hypot(xB / ex, yB / ey);
        const dark = refL && lumAt(UV.getX(i), UV.getY(i)) < 0.8 * refL, rk = dark ? 0.8 : 0.97;
        const ux = e > 1e-6 ? xB / ex / e : 0, uy = e > 1e-6 ? yB / ey / e : -1, surf = world(sB, ux * r * ex * rk, uy * r * ey * rk);
        const sc2 = Math.min(Math.max(o[1], 0.02), sEnd), ri = rad(sc2) * 0.7; let x = o[2] - cx(sc2), y = o[3] - cy(sc2); const l = Math.hypot(x, y); if (l > ri) { x *= ri / l; y *= ri / l; }
        const inner = world(sc2, cxB(sc2) + x, cyB(sc2) + y), k2 = sm((sB - 0.16) / 0.1), q = [0, 1, 2].map(c => surf[c] + (inner[c] - surf[c]) * k2);
        P.setXYZ(i, p0[0] + (q[0] - p0[0]) * w1, p0[1] + (q[1] - p0[1]) * w1, p0[2] + (q[2] - p0[2]) * w1);
        const t = Math.min(w1, sm((sB + 0.01) / 0.07)); if (t > 0.98) { SI.setXYZW(i, b0, 0, 0, 0); SW.setXYZW(i, 1, 0, 0, 0); return; }
        if (t > 0.01) { const m = new Map(); for (let c = 0; c < 4; c++) { const bb = SI.getComponent(i, c), ww = SW.getComponent(i, c) * (1 - t); if (ww > 0) m.set(bb, (m.get(bb) || 0) + ww); } m.set(b0, (m.get(b0) || 0) + t);
          const L4 = [...m.entries()].sort((a2, b2) => b2[1] - a2[1]).slice(0, 4), tot = L4.reduce((z, e2) => z + e2[1], 0);
          SI.setXYZW(i, ...[0, 1, 2, 3].map(c => (L4[c] ? L4[c][0] : 0))); SW.setXYZW(i, ...[0, 1, 2, 3].map(c => (L4[c] ? L4[c][1] / tot : 0))); } } });
    }
    // (every point of this hand's skin past its knuckles: its own finger's if it's mostly one's, else the web between two,
    // laid onto the nearest new finger (2.31.395: Noah's scan's web ran half way up his fused fingers, left hanging between
    // the new ones as flaps with the scan's dark crevice on them). Not the thumb's skin)
    if (fins.length) { const thumbB = new Set([h.roles.thumb0, h.roles.thumb1, h.roles.thumb2]), W = fr.wrist;
      // (each point goes with the finger whose skin it is joined to: its own, else the nearest one's along the skin (a
      // point given to the nearest finger in space instead made sheets: one triangle's corners on two fingers))
      const lab = new Int8Array(n).fill(-1), inH = new Uint8Array(n), nb = new Map(), qu = [];
      for (let i = 0; i < n; i++) { if (Math.hypot(P.getX(i) - W[0], P.getY(i) - W[1], P.getZ(i) - W[2]) > 1.3 * HL) continue; inH[i] = 1;      // (the mask too: some of the scan's finger skin hangs off it)
        fins.forEach((Fi, k) => { if (Fi.own.has(i) && lab[i] < 0) { lab[i] = k; qu.push(i); } }); }
      for (let t = 0; t < idx.length; t += 3) for (let c = 0; c < 3; c++) { const x = idx[t + c], y = idx[t + (c + 1) % 3]; if (!inH[x] || !inH[y]) continue;
        if (!nb.has(x)) nb.set(x, []); if (!nb.has(y)) nb.set(y, []); nb.get(x).push(y); nb.get(y).push(x); }
      // (spread only out past the knuckle: never into the palm (Oliver's, joined to his curled fingers in the scan, went with
      // them, and his hand had no palm left to hold anything with))
      for (let q = 0; q < qu.length; q++) { const x = qu[q]; for (const y of nb.get(x) || []) if (lab[y] < 0) { let tw = 0; for (let c = 0; c < 4; c++) if (thumbB.has(SI.getComponent(y, c))) tw += SW.getComponent(y, c);
        if (tw > 0.3) continue; const q2 = fins[lab[x]].near([P.getX(y), P.getY(y), P.getZ(y)]); if (q2.sB < 0.02) continue; lab[y] = lab[x]; qu.push(y); } }
      // (the scan's skin wrapped onto a finger's base that it painted dark (the shadow in the crease between two fingers:
      // Noah's little finger's base, Ronnie's smudges): painted instead from his own clean skin nearest it there, the back
      // of his hand by the knuckle, before it's moved)
      const recol = []; if (lumAt && UV && refL && o.cleanSkin === true) { const good = [], okL = (l) => l >= 0.88 * refL && l <= 1.25 * refL;
        for (let i = 0; i < n; i++) if (inH[i] && lab[i] < 0 && okL(lumAt(UV.getX(i), UV.getY(i)))) good.push(i);
        if (good.length) for (let i = 0; i < n; i++) { if (lab[i] < 0 || lumAt(UV.getX(i), UV.getY(i)) >= 0.82 * refL) continue; let b = -1, bd = Infinity;
          for (const j of good) { const d = (P.getX(i) - P.getX(j)) ** 2 + (P.getY(i) - P.getY(j)) ** 2 + (P.getZ(i) - P.getZ(j)) ** 2; if (d < bd) { bd = d; b = j; } } recol.push([i, UV.getX(b), UV.getY(b)]); } }
      for (let i = 0; i < n; i++) if (lab[i] >= 0) { const fo = fins[lab[i]]; fo.pull(i, fo.own.get(i)); pulled++; }
      for (const [i, u, v] of recol) UV.setXY(i, u, v); recoloured += recol.length;
      // (and the scan's skin out past the knuckles that no finger's skin reached (joined to the palm alone, or through the
      // thumb's): left hanging between the new fingers as torn shards (Ian's hands, stage 6). Still the palm's, so it's
      // drawn back to the knuckles' line, where the new fingers' rounded bases cover it, and moves with the palm as before)
      if (o.strays !== false) for (let i = 0; i < n; i++) { if (!inH[i] || lab[i] >= 0) continue; let tw = 0; for (let c = 0; c < 4; c++) if (thumbB.has(SI.getComponent(i, c))) tw += SW.getComponent(i, c); if (tw > 0.3) continue;
        const p = [P.getX(i), P.getY(i), P.getZ(i)]; let bk = -1, be = Infinity; fins.forEach((Fi, k) => { const q = Fi.near(p); if (q.sB > 0.02 && q.e < 2.5 && q.e < be) { be = q.e; bk = k; } }); if (bk < 0) continue;
        const Fi = fins[bk], q = Fi.near(p), back = q.sB * Fi.F.L, dd = Fi.frame.d; P.setXYZ(i, p[0] - dd[0] * back, p[1] - dd[1] * back, p[2] - dd[2] * back); strays++; } }
  }
  if (!tube.length) return { geo, mask };
  const made0 = tube.length;
  const M = tube.length, total = n + M, g = new THREE.BufferGeometry();
  for (const name of Object.keys(geo.attributes)) { const at = geo.attributes[name], k = at.itemSize, arr = new at.array.constructor(total * k); arr.set(at.array.subarray(0, n * k));
    for (let t = 0; t < M; t++) { const [pn, src, bone] = tube[t], o = (n + t) * k;
      if (name === 'position') arr.set(pn[0], o); else if (name === 'normal') arr.set(pn[1], o);
      else if (name === 'skinIndex' && bone >= 0) { arr[o] = bone; arr[o + 1] = arr[o + 2] = arr[o + 3] = 0; } else if (name === 'skinWeight' && bone >= 0) { arr[o] = 1; arr[o + 1] = arr[o + 2] = arr[o + 3] = 0; }
      else if (name === 'uv' && tube[t][3]) arr.set(tube[t][3], o);
      else for (let c = 0; c < k; c++) arr[o + c] = at.array[src * k + c]; }
    g.setAttribute(name, new THREE.BufferAttribute(arr, k, at.normalized)); }
  for (let t = 0; t < M; t++) idx.push(n + t);
  g.setIndex(new THREE.BufferAttribute(total > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); g.userData = geo.userData;
  const mask2 = new Uint8Array(total); if (mask) mask2.set(mask.subarray(0, n)); else mask2.fill(1, 0, n); mask2.fill(1, n);
  return { geo: g, mask: mask2, made: made0 / 3, pulled, strays, recoloured };
}

// THE HAND js/grips.js FITS A HOLD TO (rig.js bindDigits h.model: points with the parts they move with), made again from
// the finished skin: fitted to the scan's own coarse skin and weights, a hold was fitted to fingers the hand no longer has
// (a can held 5-10mm off the made-again fingers, a burger's bun inside them). The hand's points as they now are, one per
// 5mm cell for each part (the fitter's time stays what it was: the scan's own were about that far apart), each with its digit segments as the skin's weights say
function handModels(digits, g, n0) {
  const CELL = 0.005;
  const P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = P.count, DG = ['thumb', 'index', 'middle', 'ring', 'little'];
  const Ds = Object.values(digits), part = Ds.map(D => { const m = new Map(); DG.forEach((dn, d) => { for (let sg = 0; sg < 3; sg++) m.set(D.h.roles[dn + sg], 1 + d * 3 + sg); }); return m; });
  const owner = new Int8Array(n).fill(-1); Ds.forEach((D, k) => { for (const v of D.h.skin) owner[v] = k; });
  for (let v = n0; v < n; v++) { let best = -1, bw = 0; for (let k = 0; k < Ds.length; k++) { let w = 0; for (let c = 0; c < 4; c++) if (part[k].has(SI.getComponent(v, c))) w += SW.getComponent(v, c); if (w > bw) { bw = w; best = k; } }
    if (best < 0) { let bd = Infinity; Ds.forEach((D, k) => { const W = D.h.frame.wrist, d = (P.getX(v) - W[0]) ** 2 + (P.getY(v) - W[1]) ** 2 + (P.getZ(v) - W[2]) ** 2; if (d < bd) { bd = d; best = k; } }); }
    owner[v] = best; }
  Ds.forEach((D, k) => { const h = D.h, old = h.model; if (!old || h.modelMeshed) return;
    const oldFa = new Map(); h.skin.forEach((v, q) => oldFa.set(v, old.fa[q]));
    const cell = new Set(), Pq = [], pi = [], pw = [], fa = [], vs = [];
    for (let v = 0; v < n; v++) { if (owner[v] !== k) continue;
      const acc = new Map(); for (let c = 0; c < 4; c++) { const w = SW.getComponent(v, c); if (!(w > 0)) continue; const r = part[k].get(SI.getComponent(v, c)) || 0; acc.set(r, (acc.get(r) || 0) + w); }
      const L4 = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), key = L4[0][0] + ':' + Math.round(P.getX(v) / CELL) + "," + Math.round(P.getY(v) / CELL) + "," + Math.round(P.getZ(v) / CELL);
      if (cell.has(key)) continue; cell.add(key);
      vs.push(v); Pq.push(P.getX(v), P.getY(v), P.getZ(v)); for (let c = 0; c < 4; c++) { pi.push(L4[c] ? L4[c][0] : 0); pw.push(L4[c] ? L4[c][1] : 0); } fa.push(oldFa.get(v) || 0); }
    h.skin0 = h.skin; h.model0 = old; h.skin = Uint32Array.from(vs);      // (h.skin: the model's points' numbers in the finished skin, as it was in the scan's)
    h.model = { P: new Float32Array(Pq), pi: new Uint8Array(pi), pw: new Float32Array(pw), n: fa.length, fa: new Float32Array(fa) }; h.modelMeshed = true; D.fit = null; });
}

// The whole of it, once per body model (shared by everyone playing that character): joined fingers parted, the hand split
// finer, its joints' bends spread. rag.digits (rig.js bindDigits) must be there. Plain geometry in, a new one out
// (where a remade finger's texture comes from: 'back', the scan's own finger's back; 'dorsum', the back of the hand)
const FINGER_TEX = 'dorsum';
const MADE = new WeakMap();
export function handMesh(rag, rig, geo, o = {}) {
  if (!rag.digits || !geo || !geo.index) return geo;
  // (a hand whose fingers are made again: straight, so posed from straight (rig.js digitPose), not from the scan's curl)
  if (o.rebuild) for (const k of Object.keys(rag.digits)) if (o.rebuild === true || (o.rebuild[k.slice(-1)] || []).length) rag.digits[k].remade = true;
  let c = MADE.get(rig); if (c && c.n === geo.attributes.position.count && !o.fresh) { handModels(rag.digits, c.geo, c.n); return c.geo.clone(); }
  const t0 = performance.now();
  for (const D of Object.values(rag.digits)) if (D.h.skin0) { D.h.skin = D.h.skin0; D.h.model = D.h.model0; D.h.modelMeshed = false; }      // (made again from the scan's)
  // (made beforehand: tools/hands/build.mjs, js/handdata.js. Only if it was made from this very skin and these digits)
  const B = globalThis.__HANDS_BUILD, print = (o.pre || B) && handsPrint(geo, rag.digits, o.rebuild), geo0 = B && geo.clone();      // (B: tools/hands/build.mjs is making the files)
  if (o.pre && !o.fresh && !B) { const g = unpackHands(THREE, geo, o.pre, print);
    if (g) { g.userData = { ...geo.userData, handN0: geo.attributes.position.count, handsPre: true }; const stats = { ...(o.pre.head.stats || {}), pre: true, ms: Math.round(performance.now() - t0) };
      handModels(rag.digits, g, geo.attributes.position.count); MADE.set(rig, { n: geo.attributes.position.count, geo: g, stats }); handMesh.last = stats; (handMesh.all || (handMesh.all = [])).push(stats);
      return g.clone(); }
    console.warn('handmesh: the hands file is not for this model (tools/hands/build.mjs); made here'); }
  for (const D of Object.values(rag.digits)) if (D.h.skin0) { D.h.skin = D.h.skin0; D.h.model = D.h.model0; D.h.modelMeshed = false; }      // (made again from the scan's)
  const iso = o.iso === false ? null : isoSplit(geo, rag.digits), g0 = iso ? iso.geo : geo;
  const sep = o.sep === false ? null : separateFingers(g0, rag.digits, { ...o, hOf: iso && iso.hOf });
  const mask = sep ? sep.mask : iso ? Uint8Array.from(iso.hOf, x => (x >= 0 ? 1 : 0)) : null;
  const rb = rebuildFingers(sep ? sep.geo : g0, rag.digits, mask, o.rebuild, o.map, o);
  // (the heel of the hand left as the scan has it: only what bends is made finer, and the skin round the wrist, which the
  // wrist's own turn stretches, keeps its long triangles (split, one small one was pulled 2.8 times its length as he walked))
  const fm = rb.mask ? rb.mask.slice() : null; if (fm) { const P = rb.geo.attributes.position;
    for (const D of Object.values(rag.digits)) { const F = D.h.frame, W = F.wrist, a = F.along; for (const v of D.h.skin) if (((P.getX(v) - W[0]) * a[0] + (P.getY(v) - W[1]) * a[1] + (P.getZ(v) - W[2]) * a[2]) < 0.3 * F.HL) fm[v] = 0; } }
  const g = fixBlack(dropShreds(weldNew(ownWeights(refineBound(rb.geo, rag.digits, { ...o, mask: fm }), rag.digits, o), geo.attributes.position.count), rag.digits, o), rag.digits, geo.attributes.position.count, o);
  const black = g.userData.black || 0; g.userData = { ...geo.userData, handN0: geo.attributes.position.count }; const stats = { iso: iso && iso.split, ...(sep && sep.stats), rebuilt: rb.made || 0, pulled: rb.pulled || 0, strays: rb.strays || 0, recoloured: rb.recoloured || 0, black, tris: [geo.index.count / 3, g.index.count / 3], ms: Math.round(performance.now() - t0) };
  handModels(rag.digits, g, geo.attributes.position.count);
  if (B && o.url) { const bytes = packHands(geo0, g, print, { stats, who: rag.modelKey || '' }), back = unpackHands(THREE, geo0, readHands(bytes), print);      // (read back at once: the same skin, bit for bit)
    let same = !!back && back.index.count === g.index.count; if (same) for (const k in g.attributes) { const a = g.attributes[k].array, b = back.attributes[k] && back.attributes[k].array; if (!b || a.length !== b.length || a.some((x, i) => x !== b[i])) { same = false; break; } }
    B.push({ url: o.url, print, stats, same, bytes }); }
  MADE.set(rig, { n: geo.attributes.position.count, geo: g, stats }); handMesh.last = stats; (handMesh.all || (handMesh.all = [])).push(stats);
  // (every body a copy of the kept shape, the first too: a body's shape is emptied when it goes (squad.js dispose), and the
  // kept one emptied made every later body of the model from nothing, 2.31.419)
  return g.clone();
}

// (the new points that are one and the same point (every attribute equal: the remade fingers' tubes were built a corner
// of a triangle at a time, so most points came three to six times over: Noah's hands added 38,142 points for 14,158),
// made one: the same skin, a third of the points to skin each frame, 2.31.394. The scan's own points keep their numbers)
// EACH FINGER ON ITS OWN BONES (hands stage 6, the owner's brief §4): past its knuckle a finger's skin goes with that finger
// alone (a share of the next finger's left on it was pulled sideways as that one bent), and a finger's bones reach only a
// short way back into the palm (the crease over the knuckle), never across it: the palm stays still while a finger moves
// (up to 0.29 of the hand's length back before, the web by the thumb pulled about as the first finger bent). The thumb's
// skin is left as it is. tests/anatomy.test.mjs curls each finger alone.
function ownWeights(g, digits, o = {}) {
  if (o.ownWeights === false) return g;
  const P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = P.count, FN = ['index', 'middle', 'ring', 'little'];
  const k0 = o.reach0 ?? 0.08, k1 = o.reach1 ?? 0.16; let moved = 0;
  for (const D of Object.values(digits)) { const h = D.h, F = h.frame; if (!F) continue; const HL = F.HL, dOf = new Map(); FN.forEach((f, d) => { for (let sg = 0; sg < 3; sg++) dOf.set(h.roles[f + sg], d); });
    const th = new Set([h.roles.thumb0, h.roles.thumb1, h.roles.thumb2]), Fs = FN.map(f => h.fingers[f]);
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (Math.hypot(x - F.wrist[0], y - F.wrist[1], z - F.wrist[2]) > 1.3 * HL) continue;
      const m = new Map(), sh = [0, 0, 0, 0]; let any = false; for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (!(w > 0)) continue; const b = SI.getComponent(i, c); m.set(b, (m.get(b) || 0) + w); const d = dOf.get(b); if (d !== undefined) { sh[d] += w; any = true; } }
      if (!any) continue; let ch = false;
      const along = (d) => { const Q = Fs[d]; return (x - Q.mcp[0]) * Q.d[0] + (y - Q.mcp[1]) * Q.d[1] + (z - Q.mcp[2]) * Q.d[2]; };
      // (past the knuckle: the other fingers' shares onto the finger it's most on, on its bones as it has them)
      let dm = 0; for (let d = 1; d < 4; d++) if (sh[d] > sh[dm]) dm = d;
      const f1 = sm((along(dm) / Fs[dm].L - 0.05) / 0.1);
      if (f1 > 0 && sh[dm] > 0) { let take = 0; for (const [b, w] of m) { const d = dOf.get(b); if (d === undefined || d === dm) continue; take += w * f1; m.set(b, w * (1 - f1)); }
        if (take > 1e-5) { for (let sg = 0; sg < 3; sg++) { const b = h.roles[FN[dm] + sg], w = m.get(b) || 0; if (w > 0) m.set(b, w + take * w / sh[dm]); } ch = true; } }
      // (behind the knuckle: a finger's share eased off over k0 to k1 of the hand's length back, onto the palm's bones it has)
      for (let d = 0; d < 4; d++) { if (!(sh[d] > 0)) continue; const s = -along(d) / HL, f2 = sm((s - k0) / (k1 - k0)); if (!(f2 > 0)) continue;
        let give = 0; for (let sg = 0; sg < 3; sg++) { const b = h.roles[FN[d] + sg], w = m.get(b) || 0; if (w > 0) { give += w * f2; m.set(b, w * (1 - f2)); } }
        let pal = 0; for (const [b, w] of m) if (dOf.get(b) === undefined && !th.has(b)) pal += w;
        if (pal > 1e-5) { for (const [b, w] of m) if (dOf.get(b) === undefined && !th.has(b)) m.set(b, w + give * w / pal); } else m.set(h.hand, (m.get(h.hand) || 0) + give);
        ch = true; }
      if (!ch) continue; moved++;
      const L4 = [...m.entries()].filter(e => e[1] > 1e-5).sort((a, b) => b[1] - a[1]).slice(0, 4), t4 = L4.reduce((z2, e) => z2 + e[1], 0) || 1;
      for (let c = 0; c < 4; c++) { SI.setComponent(i, c, L4[c] ? L4[c][0] : 0); SW.setComponent(i, c, L4[c] ? L4[c][1] / t4 : 0); } } }
  SI.needsUpdate = SW.needsUpdate = true; g.userData.ownWeights = moved;
  return g;
}

// (scraps of the scan's skin left on their own in a hand, joined to nothing: a few triangles that floated off a finger as it
// moved (Ben's left hand: a sliver by his first finger's tip, on the hand's bone). Taken out; their points are kept)
// (the hand's triangles painted from the black between the picture's pieces (a scan's triangle whose corners sit on a
// piece's edge, or a remade one's): a black slit over Tommy's first knuckle, open hand or fist. Each one made again on
// points of its own (the same places and weights, the skin round it untouched) painted with the nearest of his own
// skin that's the colour of the back of his hand. Hands rework stage 6)
function fixBlack(g, digits, n0, o = {}) {
  const lumAt = texLum(o.map), UV = g.attributes.uv; if (o.black === false || !lumAt || !UV) return g;
  const P = g.attributes.position, n = P.count, idx = g.index.array, T = idx.length / 3, fix = [];
  for (const D of Object.values(digits)) { const h = D.h, F = h.frame; if (!F) continue; const W = F.wrist, HL = F.HL, sk = new Set(h.skin);
    const al = (x, y, z) => ((x - W[0]) * F.along[0] + (y - W[1]) * F.along[1] + (z - W[2]) * F.along[2]) / HL;
    const inr = (v) => Math.hypot(P.getX(v) - W[0], P.getY(v) - W[1], P.getZ(v) - W[2]) < 1.3 * HL, own = (v) => sk.has(v) || v >= n0;
    const Ls = []; for (const v of h.skin) { const a = al(P.getX(v), P.getY(v), P.getZ(v)); if (a > 0.3 && a < 0.55) Ls.push(lumAt(UV.getX(v), UV.getY(v))); }
    if (Ls.length < 20) continue; Ls.sort((x, y) => x - y); const ref = Ls[Ls.length >> 1], dark = (o.blackK ?? 0.4) * ref;
    const bad = [], good = [];
    for (let t = 0; t < T; t++) { const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2]; if (!inr(a) || !inr(b) || !inr(c) || own(a) + own(b) + own(c) < 2) continue;
      const cx = (P.getX(a) + P.getX(b) + P.getX(c)) / 3, cy = (P.getY(a) + P.getY(b) + P.getY(c)) / 3, cz = (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3; if (al(cx, cy, cz) < 0.1) continue;
      const u = (UV.getX(a) + UV.getX(b) + UV.getX(c)) / 3, w = (UV.getY(a) + UV.getY(b) + UV.getY(c)) / 3, lc = lumAt(u, w);
      let nd = 0; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4 - i; j++) { const p = i / 4, q = j / 4, r = 1 - p - q, lq = lumAt(UV.getX(a) * p + UV.getX(b) * q + UV.getX(c) * r, UV.getY(a) * p + UV.getY(b) * q + UV.getY(c) * r); if (lq < dark) nd++; }
      if (nd >= (o.blackN ?? 2)) bad.push([t, cx, cy, cz]);
      else if (lc > 0.85 * ref && lc < 1.2 * ref && [a, b, c].every(v => { const l = lumAt(UV.getX(v), UV.getY(v)); return l > 0.8 * ref && l < 1.25 * ref; })) good.push([cx, cy, cz, u, w]); }
    if (!good.length) continue;
    for (const [t, x, y, z] of bad) { let bd = Infinity, bu = null; for (const q of good) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < bd) { bd = d; bu = q; } } fix.push([t, bu[3], bu[4]]); } }
  if (!fix.length) return g;
  const m = n + fix.length * 3, out = new THREE.BufferGeometry(), I = Array.from(idx);
  for (const k of Object.keys(g.attributes)) { const a = g.attributes[k], s = a.itemSize, arr = new a.array.constructor(m * s); arr.set(a.array.subarray(0, n * s));
    fix.forEach(([t, u, w], j) => { for (let c = 0; c < 3; c++) { const src = idx[t * 3 + c], dst = n + j * 3 + c; if (k === 'uv') { arr[dst * 2] = u; arr[dst * 2 + 1] = w; } else for (let e = 0; e < s; e++) arr[dst * s + e] = a.array[src * s + e]; } });
    out.setAttribute(k, new THREE.BufferAttribute(arr, s, a.normalized)); }
  fix.forEach(([t], j) => { for (let c = 0; c < 3; c++) I[t * 3 + c] = n + j * 3 + c; });
  out.setIndex(new THREE.BufferAttribute(m > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); out.userData = { ...g.userData, black: fix.length };
  return out;
}

function dropShreds(g, digits, o = {}) {
  if (o.shreds === false) return g;
  const P = g.attributes.position, n = P.count, idx = g.index.array, T = idx.length / 3, MAX = o.shredTris ?? 40;
  const inH = new Uint8Array(n), Fs = Object.values(digits).map(D => D.h.frame).filter(Boolean);
  for (let i = 0; i < n; i++) for (const F of Fs) if (Math.hypot(P.getX(i) - F.wrist[0], P.getY(i) - F.wrist[1], P.getZ(i) - F.wrist[2]) < 1.3 * F.HL) { inH[i] = 1; break; }
  const wid = new Int32Array(n), wk = new Map(); for (let i = 0; i < n; i++) { const k = pkey(P, i); let w = wk.get(k); if (w === undefined) { w = wk.size; wk.set(k, w); } wid[i] = w; }
  const par = Int32Array.from({ length: wk.size }, (_, i) => i), f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let t = 0; t < T; t++) { const a = f(wid[idx[t * 3]]); par[f(wid[idx[t * 3 + 1]])] = a; par[f(wid[idx[t * 3 + 2]])] = f(a); }
  const size = new Map(), hand = new Map(); for (let t = 0; t < T; t++) { const r = f(wid[idx[t * 3]]); size.set(r, (size.get(r) || 0) + 1); if (inH[idx[t * 3]] && inH[idx[t * 3 + 1]] && inH[idx[t * 3 + 2]]) hand.set(r, (hand.get(r) || 0) + 1); }
  const drop = new Set(); for (const [r, k] of size) if (k <= MAX && hand.get(r) === k) drop.add(r);
  if (!drop.size) return g;
  const out = []; for (let t = 0; t < T; t++) { if (drop.has(f(wid[idx[t * 3]]))) continue; out.push(idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]); }
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); g.userData.shreds = T - out.length / 3;
  return g;
}

function weldNew(g, n0) {
  const n = g.attributes.position.count, names = Object.keys(g.attributes).sort(), A = names.map(k => g.attributes[k]);
  const to = new Int32Array(n), seen = new Map(); let m = n0;
  for (let v = 0; v < n0; v++) to[v] = v;
  for (let v = n0; v < n; v++) { let key = ''; for (const a of A) { const s = a.itemSize; for (let c = 0; c < s; c++) key += a.array[v * s + c] + ','; }
    const j = seen.get(key); if (j != null) to[v] = j; else { seen.set(key, m); to[v] = m++; } }
  if (m === n) return g;
  const out = new THREE.BufferGeometry();
  names.forEach((k, i) => { const a = A[i], s = a.itemSize, arr = new a.array.constructor(m * s); arr.set(a.array.subarray(0, n0 * s));
    for (let v = n0; v < n; v++) if (to[v] >= n0) for (let c = 0; c < s; c++) arr[to[v] * s + c] = a.array[v * s + c];
    out.setAttribute(k, new THREE.BufferAttribute(arr, s, a.normalized)); });
  const I = g.index.array, J = m > 65535 ? new Uint32Array(I.length) : new Uint16Array(I.length); for (let i = 0; i < I.length; i++) J[i] = to[I[i]];
  out.setIndex(new THREE.BufferAttribute(J, 1)); out.userData = g.userData;
  return out;
}

function splitOnce(geo, inH, curve, minEdge = 0) {
  const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, idx = geo.index.array, T = idx.length / 3;
  // (copies of one point on a texture seam: one id, one curved normal)
  const wid = new Int32Array(n), wmap = new Map(), wn = []; let nw = 0;
  for (let i = 0; i < n; i++) { const k = pkey(P, i);
    let w = wmap.get(k); if (w === undefined) { w = nw++; wmap.set(k, w); wn.push(0, 0, 0); } wid[i] = w; wn[w * 3] += N.getX(i); wn[w * 3 + 1] += N.getY(i); wn[w * 3 + 2] += N.getZ(i); }
  for (let w = 0; w < wn.length; w += 3) { const l = Math.hypot(wn[w], wn[w + 1], wn[w + 2]) || 1; wn[w] /= l; wn[w + 1] /= l; wn[w + 2] /= l; }
  const wH = new Uint8Array(nw); for (let i = 0; i < n; i++) if (inH[i]) wH[wid[i]] = 1;
  // (the edges to split: every edge of a triangle wholly in the hand, by its welded ends)
  const ek = (a, b) => { const x = wid[a], y = wid[b]; return x < y ? x * nw + y : y * nw + x; }, cut = new Set();
  for (let t = 0; t < T; t++) { const a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2]; if (wH[wid[a]] && wH[wid[b]] && wH[wid[c]]) { for (const [x, y] of [[a, b], [b, c], [c, a]]) if (!minEdge || Math.hypot(P.getX(x) - P.getX(y), P.getY(x) - P.getY(y), P.getZ(x) - P.getZ(y)) > minEdge) cut.add(ek(x, y)); } }
  if (!cut.size) return null;
  const mids = [], mk = new Map();
  const mid = (a, b) => { const k = a < b ? a * n + b : b * n + a; let m = mk.get(k); if (m === undefined) { m = n + mids.length / 2; mk.set(k, m); mids.push(Math.min(a, b), Math.max(a, b)); } return m; };
  const out = [];
  for (let t = 0; t < T; t++) {
    const v = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]], s = [cut.has(ek(v[0], v[1])), cut.has(ek(v[1], v[2])), cut.has(ek(v[2], v[0]))], c = s[0] + s[1] + s[2];
    if (!c) { out.push(v[0], v[1], v[2]); continue; }
    if (c === 3) { const ab = mid(v[0], v[1]), bc = mid(v[1], v[2]), ca = mid(v[2], v[0]); out.push(v[0], ab, ca, ab, v[1], bc, ca, bc, v[2], ab, bc, ca); continue; }
    // (turned so the first split edge is a-b: one split edge, two triangles; two, three)
    let o = 0; if (c === 1) o = s.indexOf(true); else o = !s[0] ? 1 : !s[1] ? 2 : 0;      // (two: the unsplit edge is c-a)
    const a = v[o], b = v[(o + 1) % 3], cc = v[(o + 2) % 3];
    if (c === 1) { const ab = mid(a, b); out.push(a, ab, cc, ab, b, cc); }
    else { const ab = mid(a, b), bc = mid(b, cc); out.push(ab, b, bc, a, ab, bc, a, bc, cc); }
  }
  const M = mids.length / 2, total = n + M, g = new THREE.BufferGeometry();
  for (const name of Object.keys(geo.attributes)) {
    const at = geo.attributes[name], k = at.itemSize, arr = new at.array.constructor(total * k);
    arr.set(at.array.subarray(0, n * k));
    if (name === 'position') {
      for (let m = 0; m < M; m++) { let a = mids[m * 2], b = mids[m * 2 + 1]; if (wid[a] > wid[b]) { const x = a; a = b; b = x; }      // (both copies of a seam's edge land on one spot)
        const wa = wid[a] * 3, wb = wid[b] * 3, ax = P.getX(a), ay = P.getY(a), az = P.getZ(a), bx = P.getX(b), by = P.getY(b), bz = P.getZ(b), dx = bx - ax, dy = by - ay, dz = bz - az;
        const w12 = dx * wn[wa] + dy * wn[wa + 1] + dz * wn[wa + 2], w21 = -(dx * wn[wb] + dy * wn[wb + 1] + dz * wn[wb + 2]), kk = curve / 8;
        arr[(n + m) * 3] = (ax + bx) * 0.5 - kk * (w12 * wn[wa] + w21 * wn[wb]); arr[(n + m) * 3 + 1] = (ay + by) * 0.5 - kk * (w12 * wn[wa + 1] + w21 * wn[wb + 1]); arr[(n + m) * 3 + 2] = (az + bz) * 0.5 - kk * (w12 * wn[wa + 2] + w21 * wn[wb + 2]); }
    } else if (name === 'skinIndex' || name === 'skinWeight') {
      if (name === 'skinWeight') continue;
      const SW = geo.attributes.skinWeight, warr = new SW.array.constructor(total * 4); warr.set(SW.array.subarray(0, n * 4));
      for (let m = 0; m < M; m++) { const a = mids[m * 2], b = mids[m * 2 + 1], acc = new Map();
        for (const v of [a, b]) for (let c = 0; c < 4; c++) { const w = SW.getComponent(v, c); if (w > 0) { const bi = at.getComponent(v, c); acc.set(bi, (acc.get(bi) || 0) + w * 0.5); } }
        const L4 = [...acc.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4); let t4 = 0; for (const [, w] of L4) t4 += w;
        for (let c = 0; c < 4; c++) { arr[(n + m) * 4 + c] = L4[c] ? L4[c][0] : 0; warr[(n + m) * 4 + c] = L4[c] ? L4[c][1] / (t4 || 1) : 0; } }
      g.setAttribute('skinWeight', new THREE.BufferAttribute(warr, 4, SW.normalized));
    } else {
      for (let m = 0; m < M; m++) { const a = mids[m * 2], b = mids[m * 2 + 1]; let l = 0;
        for (let c = 0; c < k; c++) { const x = (at.array[a * k + c] + at.array[b * k + c]) * 0.5; arr[(n + m) * k + c] = x; l += x * x; }
        if (name === 'normal' && l > 0) { l = Math.sqrt(l); for (let c = 0; c < k; c++) arr[(n + m) * k + c] /= l; } }
    }
    g.setAttribute(name, new THREE.BufferAttribute(arr, k, at.normalized));
  }
  g.setIndex(new THREE.BufferAttribute(total > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1));
  g.userData = geo.userData;
  const inH2 = new Uint8Array(total); inH2.set(inH); for (let m = 0; m < M; m++) if (inH[mids[m * 2]] && inH[mids[m * 2 + 1]]) inH2[n + m] = 1;
  return { geo: g, inH: inH2 };
}
