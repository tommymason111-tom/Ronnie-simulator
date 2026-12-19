// A CHARACTER'S HANDS BUILT AS ONE CLEAN SKIN (hands overhaul, 2026-12-17; Tommy first: tools/hands/spec/tommy.json).
// The scans' hands are a few hundred coarse triangles with fused fingers; js/handmesh.js cut fingers out of them and
// put tubes back, which left the join torn, the joints at the web of the fingers and the thumb turning about the
// middle of the palm. Here the whole hand past the wrist is made again as a glove of quads on the person's own
// measurements (the spec) and own palm (laid on the scan's skin), with a real hand's joints:
//   - four finger tubes of 16 points round, rings packed at each joint, from the knuckle joint (a fifth of the finger
//     back inside the palm, where the palm folds) to a rounded tip with a pad;
//   - the palm a tube of 52 lines running back from the fingers (each finger's own lines, so a bent knuckle folds
//     along them), laid on the scan's own skin by rays (the back, the palm, the two edges), tied to the forearm
//     along the scan's own points where it is cut;
//   - the thumb lofted out of a hole in the palm's thumb edge (the ball of the thumb and the web to the first finger),
//     its base joint at the wrist end of the ball;
//   - weights worked out from the joints: each joint's ring on a bone turned half as far (the rig's <digit>_j<n>
//     bones, js/rig.js), so a bent knuckle keeps its thickness; a finger's bones never reach another finger;
//   - the skin picture: every new point reads the scan's own skin under it (fingers read the skin over their own
//     knuckle, folded back and forth), each triangle from one piece of the picture.
// No three.js: plain arrays in, plain arrays out (tools/hands/build2.mjs runs it in the game's page; Node can too).
// Everything is worked out in the hand's own frame: u along (wrist to fingers), v across towards the thumb, w out of
// the palm, in hand lengths (frame.HL), the same numbers for a left and a right hand (a right hand's frame is
// left-handed: triangles turned over at the end).
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]), norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, t) => a + (b - a) * t, lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const DEG = Math.PI / 180, FN = ['index', 'middle', 'ring', 'little'], DN = ['thumb', ...FN];
// a value along a line of [t, value] knots, eased between them
const prof = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], sstep(K[i - 1][0], K[i][0], t)); return K[K.length - 1][1]; };
// a point folded back and forth into [lo, hi] (a mirror at each end: the skin carries on unbroken)
const fold = (x, lo, hi) => { const h = hi - lo, p = (((x - lo) % (2 * h)) + 2 * h) % (2 * h); return lo + (p < h ? p : 2 * h - p); };
// the nearest point of a triangle to p: [point, barycentric a b c]
function closestTri(p, A, B, C) {
  const ab = sub(B, A), ac = sub(C, A), ap = sub(p, A), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return [A, 1, 0, 0];
  const bp = sub(p, B), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return [B, 0, 1, 0];
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [add(A, mul(ab, v)), 1 - v, v, 0]; }
  const cp = sub(p, C), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return [C, 0, 0, 1];
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [add(A, mul(ac, w)), 1 - w, 0, w]; }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return [add(B, mul(sub(C, B), w)), 0, 1 - w, w]; }
  const dn = 1 / (va + vb + vc), v = vb * dn, w = vc * dn; return [add(A, add(mul(ab, v), mul(ac, w))), 1 - v - w, v, w];
}
// a ray o + t d against a triangle: [t, a, b, c] or null
function rayTri(o, d, A, B, C) {
  const e1 = sub(B, A), e2 = sub(C, A), pv = cross(d, e2), det = dot(e1, pv); if (Math.abs(det) < 1e-12) return null;
  const inv = 1 / det, tv = sub(o, A), u = dot(tv, pv) * inv; if (u < -1e-6 || u > 1 + 1e-6) return null;
  const qv = cross(tv, e1), v = dot(d, qv) * inv; if (v < -1e-6 || u + v > 1 + 1e-6) return null;
  const t = dot(e2, qv) * inv; return t > 0 ? [t, 1 - u - v, u, v] : null;
}

// G: { pos, nrm, uv, si, sw (flat arrays), idx, extra: { name: { arr, s } } }: the body's skin as the game has it.
// hands: { L|R: { frame: { wrist, along, palm, HL, thumbSign }, bones: { hand, role[15], half[15] } } }
// Returns { pos, nrm, uv, si, sw, extra, idx, n0, rig: { L|R: joints in the body's own space }, stats }
// (a hand's own numbers laid over the spec's: spec.hand.L / .R, tools/hands/fit.py. A scan's two wrists are rarely alike: a
// watch on one, a cuff on the other, so where each is cut, its rows and where its skin's tone comes from are its own)
const laid = (a, b) => { if (!b || typeof b !== 'object' || Array.isArray(b) || !a || typeof a !== 'object' || Array.isArray(a)) return b === undefined ? a : b; const o = { ...a }; for (const k of Object.keys(b)) o[k] = laid(a[k], b[k]); return o; };
export function makeHands2(G, hands, spec0) {
  const n0 = G.pos.length / 3, NP = [], NT = [], gone = new Uint8Array(G.idx.length / 3), rig = {}, stats = {};
  // (a new point: where it is, its bones, what it reads the skin picture from, and for the extra attributes the scan's point it's nearest)
  const newV = (o) => { NP.push(o); return n0 + NP.length - 1; };
  const DETS = {};      // (each hand's pieces of forearm picture for its grain: one hand can be drawn over the other's, spec.tex.detail.from)
  const TEXF = {};      // (the flat piece of his skin's picture the new hands are drawn over: { uv, rgb }, js/hands2.js texOf)
  const SCAN = {};      // (each hand's scan in its own frame, kept: one hand's shape can be taken from the other's, spec.shapeFrom)
  for (const S of (spec0.order || Object.keys(hands))) {      // (spec.order: which hand is made first: one that lends its shape or its grain to the other)
    const spec = spec0.hand && spec0.hand[S] ? laid(spec0, spec0.hand[S]) : spec0;
    const H = hands[S], F = H.frame, HL = F.HL, W0 = F.wrist, U = norm(F.along), Wp = norm(sub(F.palm, mul(U, dot(F.palm, U)))), V = mul(cross(U, Wp), -F.thumbSign), hs = dot(cross(U, V), Wp) > 0 ? 1 : -1;
    const toC = (p) => { const q = sub(p, W0); return [dot(q, U) / HL, dot(q, V) / HL, dot(q, Wp) / HL]; }, toB = (c) => [W0[0] + HL * (c[0] * U[0] + c[1] * V[0] + c[2] * Wp[0]), W0[1] + HL * (c[0] * U[1] + c[1] * V[1] + c[2] * Wp[1]), W0[2] + HL * (c[0] * U[2] + c[1] * V[2] + c[2] * Wp[2])];
    const dirB = (c) => norm([c[0] * U[0] + c[1] * V[0] + c[2] * Wp[0], c[0] * U[1] + c[1] * V[1] + c[2] * Wp[1], c[0] * U[2] + c[1] * V[2] + c[2] * Wp[2]]);
    const gp = (i) => [G.pos[i * 3], G.pos[i * 3 + 1], G.pos[i * 3 + 2]], UC = typeof spec.cut === 'number' ? spec.cut : spec.cut[S];      // (where this hand's skin is cut: a hand's own, where one scan's hand sits further up its arm than the other's)
    // ---- the scan's own hand: its triangles in the hand's frame, the pieces of the skin picture they're from
    const near = new Map(); for (let i = 0; i < n0; i++) { const p = gp(i); if (Math.hypot(p[0] - W0[0], p[1] - W0[1], p[2] - W0[2]) < 1.7 * HL) near.set(i, toC(p)); }
    const par = new Map(), root = (x) => { while (par.get(x) !== x) { par.set(x, par.get(par.get(x))); x = par.get(x); } return x; };
    const ST = [];      // (the scan's triangles near the hand: { v: [3 indices], p: [3 points], n, t (its number), thumb })
    const edgeLine = (u) => spec.palm.edge[0] + spec.palm.edge[1] * u;
    for (let t = 0; t < G.idx.length / 3; t++) { const a = G.idx[t * 3], b = G.idx[t * 3 + 1], c = G.idx[t * 3 + 2]; if (!near.has(a) || !near.has(b) || !near.has(c)) continue;
      const p = [near.get(a), near.get(b), near.get(c)], n = mul(norm(cross(sub(p[1], p[0]), sub(p[2], p[0]))), hs), cu = (p[0][0] + p[1][0] + p[2][0]) / 3, cv = (p[0][1] + p[1][1] + p[2][1]) / 3;
      for (const x of [a, b, c]) if (!par.has(x)) par.set(x, x); par.set(root(a), root(b)); par.set(root(c), root(b));
      ST.push({ v: [a, b, c], p, n, t, thumb: cv > edgeLine(cu) + 0.03, lo: [Math.min(p[0][0], p[1][0], p[2][0]), Math.min(p[0][1], p[1][1], p[2][1]), Math.min(p[0][2], p[1][2], p[2][2])], hi: [Math.max(p[0][0], p[1][0], p[2][0]), Math.max(p[0][1], p[1][1], p[2][1]), Math.max(p[0][2], p[1][2], p[2][2])] }); }
    for (const T of ST) T.isl = root(T.v[0]);
    const islA = new Map(); for (const T of ST) { const ar = len(cross(sub(T.p[1], T.p[0]), sub(T.p[2], T.p[0]))) / 2, e = islA.get(T.isl) || islA.set(T.isl, { a: 0, ah: 0, n: 0, c: [0, 0, 0] }).get(T.isl); e.a += ar; e.n++; if (T.p[0][0] > 0 && T.p[0][0] < 1.1) e.ah += ar; e.c = add(e.c, mul(T.p[0], ar)); }      // (each piece of the picture: how much skin it covers (hand lengths squared), and of the hand's own)
    // (the first skin a ray meets from outside: only skin facing it)
    const rayIn = (STx, o, d, ok) => { let best = null; for (const T of STx) { if (dot(T.n, d) >= -0.02 || (ok && !ok(T))) continue;
      if (Math.abs(d[2]) > 0.999 && (o[0] < T.lo[0] || o[0] > T.hi[0] || o[1] < T.lo[1] || o[1] > T.hi[1])) continue;
      const h = rayTri(o, d, T.p[0], T.p[1], T.p[2]); if (h && (!best || h[0] < best.t)) best = { t: h[0], T, b: [h[1], h[2], h[3]], p: add(o, mul(d, h[0])) }; } return best; };
    const ray = (o, d, ok) => rayIn(ST, o, d, ok);
    // (the shape's own rays: this hand's scan by the wrist, and past it the other hand's where the spec says so (both in
    // their own frames, across towards the thumb: one is the other in a mirror). A scan's two hands are rarely as good as
    // each other: Tommy's right one has a shelf under the ball of the thumb and shorter fingers)
    const SF = spec.shapeFrom && spec.shapeFrom[S] ? spec.shapeFrom : null, OT = SF ? SCAN[SF[S]] : null, kO = (u) => OT ? sstep(UC + SF.blend[0], UC + SF.blend[1], u) : 0; if (SF && !OT) throw new Error('gen2: ' + S + ' takes its shape from a hand not made yet');
    const gray = (o, d, ok) => { const k = kO(o[0]), h0 = k < 1 ? ray(o, d, ok) : null, h1 = k > 0 ? rayIn(OT.ST, o, d, ok) : null; return h0 && h1 ? { ...h0, p: lerp3(h0.p, h1.p, k) } : h0 || h1; };
    const closest = (p, ok, maxD = 9) => closestIn(ST, p, ok, maxD);
    const closestIn = (STx, p, ok, maxD = 9) => { let best = null, bd = maxD * maxD; for (const T of STx) { if (ok && !ok(T)) continue;
      const dx = Math.max(T.lo[0] - p[0], 0, p[0] - T.hi[0]), dy = Math.max(T.lo[1] - p[1], 0, p[1] - T.hi[1]), dz = Math.max(T.lo[2] - p[2], 0, p[2] - T.hi[2]); if (dx * dx + dy * dy + dz * dz >= bd) continue;
      const c = closestTri(p, T.p[0], T.p[1], T.p[2]), q = sub(p, c[0]), d2 = dot(q, q); if (d2 < bd) { bd = d2; best = { T, b: [c[1], c[2], c[3]], p: c[0], d: Math.sqrt(d2) }; } } return best; };
    const noThumb = (T) => !T.thumb;

    // ---- the cut at the wrist: the scan's skin kept up to the plane u = UC, split along it; its edge is the glove's first ring
    const cutV = new Map(), ring0 = new Map(), segs = [], pkOf = new Map();      // (a new point on each cut edge; the edge's points by where they are; the cut's own edges)
    const cutPt = (a, b) => { const k = a < b ? a + ',' + b : b + ',' + a; let v = cutV.get(k); if (v != null) return v;
      const pa = near.get(a), pb = near.get(b), t = (UC - pa[0]) / (pb[0] - pa[0]), c = lerp3(pa, pb, t);
      v = newV({ c, mix: [[a, 1 - t], [b, t]], keepUV: true }); cutV.set(k, v);
      const pk = Math.round(c[1] * 2e4) + ',' + Math.round(c[2] * 2e4); if (!ring0.has(pk)) ring0.set(pk, { c, mix: [[a, 1 - t], [b, t]], pk }); pkOf.set(v, pk); return v; };
    for (const T of ST) { const k = T.p.map(p => p[0] <= UC); if (k[0] && k[1] && k[2]) continue; gone[T.t] = 1; if (!k[0] && !k[1] && !k[2]) continue;
      for (let i = 0; i < 3; i++) { const a = T.v[i], b = T.v[(i + 1) % 3], c = T.v[(i + 2) % 3]; if (k[i] && !k[(i + 1) % 3] && !k[(i + 2) % 3]) { const q = cutPt(a, b), r = cutPt(a, c); NT.push([a, q, r, 0]); segs.push([pkOf.get(q), pkOf.get(r)]); }
        else if (k[i] && k[(i + 1) % 3] && !k[(i + 2) % 3]) { const q = cutPt(b, c), r = cutPt(a, c); NT.push([a, b, q, 0], [a, q, r, 0]); segs.push([pkOf.get(q), pkOf.get(r)]); } } }
    // (the cut's edge walked round by its own edges (its biggest loop), the way the palm's lines go: thumb edge, back, little-finger edge, palm)
    const adj = new Map(); for (const [p, q] of segs) { if (p === q) continue; (adj.get(p) || adj.set(p, new Set()).get(p)).add(q); (adj.get(q) || adj.set(q, new Set()).get(q)).add(p); }
    // (its longest closed loop: the scan's skin can have a stray flap on the cut, a branch off the loop, so every way round is tried)
    let R0 = []; { for (let go = true; go;) { go = false; for (const [p, ns] of adj) if (ns.size < 2) { for (const q of ns) adj.get(q).delete(p); adj.delete(p); go = true; } }
      const st0 = [...adj.keys()].filter(p => adj.get(p).size === 2), done = new Set(); let steps = 0;
      for (const st of st0) { if (done.has(st) || steps > 4e5) continue; const on = new Set([st]), path = [st]; let best = [];
        const walk = (cur) => { if (++steps > 4e5) return; for (const nx of adj.get(cur)) { if (nx === st && path.length > 2) { if (path.length > best.length) best = path.slice(); continue; } if (on.has(nx)) continue; on.add(nx); path.push(nx); walk(nx); path.pop(); on.delete(nx); } };
        walk(st); for (const p of best) done.add(p); done.add(st); if (best.length > R0.length) R0 = best; }
      stats[S + 'cut'] = [adj.size, [...adj.values()].filter(x => x.size !== 2).length, R0.length]; R0 = R0.map(pk => ring0.get(pk)); R0 = R0.filter((r, i) => len(sub(r.c, R0[(i + R0.length - 1) % R0.length].c)) > 4e-4); }
    const cc = R0.reduce((s, r) => [s[0] + r.c[1] / R0.length, s[1] + r.c[2] / R0.length], [0, 0]);
    { let ar = 0; for (let i = 0; i < R0.length; i++) { const a = R0[i].c, b = R0[(i + 1) % R0.length].c; ar += (a[1] - cc[0]) * (b[2] - cc[1]) - (b[1] - cc[0]) * (a[2] - cc[1]); } if (ar > 0) R0.reverse(); }
    R0.forEach(r => { r.a = Math.atan2(r.c[2] - cc[1], r.c[1] - cc[0]); });
    if (R0.length < 8) throw new Error('gen2: no wrist to cut at on ' + S);

    // ---- the joints (the hand's frame, hand lengths)
    const fin = FN.map((fn, i) => { const s = spec.fingers[fn], yaw = s.yaw * DEG, pit = (s.pitch || 0) * DEG, roll = s.roll * DEG;
      const d = norm([Math.cos(yaw) * Math.cos(pit), Math.sin(yaw) * Math.cos(pit), Math.sin(pit)]);
      let p = [0, Math.sin(roll), Math.cos(roll)]; p = norm(sub(p, mul(d, dot(p, d)))); const b = cross(p, d), Lt = s.free + s.back, mcp = sub(s.web, mul(d, s.back));
      return { fn, i, s, d, p, b, Lt, tw: s.back, mcp, tP: s.pip * Lt, tD: s.dip * Lt, at: (t) => add(mcp, mul(d, t)) }; });
    const TS = spec.thumb, tdir = norm(TS.dir), tm = norm(sub(TS.mcp, TS.cmc));
    const tb0 = norm(cross([0, 0, 1], tdir)), tb0s = tb0[1] > 0 ? tb0 : mul(tb0, -1);      // (across the thumb, out to its own side)
    const tpp = (() => { const a = TS.roll * DEG, p = add(mul([0, 0, 1], Math.cos(a)), mul(tb0s, -Math.sin(a))); return norm(sub(p, mul(tdir, dot(p, tdir)))); })(), tbb = cross(tpp, tdir);
    const TH = { cmc: TS.cmc, mcp: TS.mcp, ip: add(TS.mcp, mul(tdir, TS.l1)), tip: add(TS.mcp, mul(tdir, TS.l1 + TS.l2)), d: tdir, p: tpp, b: tbb, Lt: TS.l1 + TS.l2 };

    // ---- a tube's ring: 16 points round the line, j 0 the back, 4 the thumb side, 8 the palm side, 12 the other side
    const K = 16, ring = (c, b, p, hw, hd, hp, e = 2.3) => Array.from({ length: K }, (_, j) => { const th = j * 2 * Math.PI / K, s = Math.sin(th), cz = Math.cos(th), sx = Math.sign(s) * Math.pow(Math.abs(s), 2 / e), sz = Math.pow(Math.abs(cz), 2 / e);
      return add(c, add(mul(b, hw * sx), mul(p, cz > 0 ? -hd * sz : hp * sz))); });
    // (a finger's shape along it: half width, half thickness to the back and to the pad. Joints a little wider, a crease
    // under each joint and a pad between, a tip closed over with a flatter nail side and a full pad)
    const shape = (f, t) => { const s = f.s, tip0 = f.Lt - s.tip;
      const hw = prof([[f.tw - 0.12, s.hw[0] * 1.1], [f.tw, s.hw[0]], [f.tP - 0.05, s.hw[0] * 0.985], [f.tP, s.hw[1] * 1.05], [f.tP + 0.06, s.hw[1] * 0.97], [f.tD - 0.03, s.hw[2] * 0.985], [f.tD, s.hw[2] * 1.04], [f.tD + 0.04, s.hw[2] * 0.99], [tip0, s.hw[2] * 0.97]], t);
      const ht = prof([[f.tw - 0.12, s.ht[0] * 1.25], [f.tw, s.ht[0]], [f.tP, s.ht[1]], [f.tD, s.ht[2]], [tip0, s.ht[2] * 0.96]], t);
      const hd = ht * prof([[f.tP - 0.05, 1], [f.tP, 1.06], [f.tP + 0.05, 0.98], [f.tD - 0.035, 0.98], [f.tD, 1.04], [f.tD + 0.035, 0.97]], t);
      const hp = ht * prof([[f.tw, 1.04], [f.tP - 0.07, 1.07], [f.tP, 0.93], [f.tP + 0.065, 1.08], [f.tD - 0.008, 0.93], [f.tD + 0.06, 1.1]], t);
      if (t <= tip0) return [hw, hd, hp, 0];
      const q = Math.min(0.995, (t - tip0) / s.tip); return [hw * Math.pow(1 - Math.pow(q, 2.3), 0.5), hd * Math.pow(1 - Math.pow(q, 2.8), 0.55), hp * Math.pow(1 - q * q, 0.5), q]; };
    const fring = (f, t) => { const [hw, hd, hp, q] = shape(f, t); return ring(add(f.at(t), mul(f.p, -0.12 * f.s.ht[2] * q * q)), f.b, f.p, hw, hd, hp); };
    // (stations along a tube from t0 to the tip: a ring every `step`, packed round each joint, a closing run at the tip)
    const stations = (t0, joints, r, Lt, tipL, step) => { const S0 = [t0]; for (const tj of joints) for (let k = -3; k <= 3; k++) { const t = tj + k * 0.3 * r; if (t > t0 + 0.012) S0.push(t); }
      for (const q of [0, 0.3, 0.55, 0.75, 0.9, 0.985]) S0.push(Lt - tipL + q * tipL); S0.sort((a, b) => a - b);
      const out = [S0[0]]; for (let i = 1; i < S0.length; i++) { const a = out[out.length - 1], b = S0[i]; if (b - a < 0.006) continue; const m = Math.ceil((b - a) / step - 0.3); for (let q = 1; q <= m; q++) out.push(a + (b - a) * q / m); } return out; };

    // ---- the palm: 52 lines from the wrist to the fingers' roots, each finger's own
    const NC = 52, LEAD = (spec.palm.lead && spec.palm.lead[S]) || [], LAM = LEAD.concat(spec.palm.rowsU).map(u => (u - UC) / (spec.fingers.index.web[0] - UC)), NR = LAM.length, rootFrom = (spec.palm.rootU - UC) / (spec.fingers.index.web[0] - UC), colF = [], colJ = [];      // (each line's finger(s) and place round them)
    const own = (i, j) => { colF.push([i]); colJ.push([j]); }, shared = (i, j, i2, j2) => { colF.push([i, i2]); colJ.push([j, j2]); };
    own(0, 4); own(0, 3); for (let i = 0; i < 4; i++) { for (const j of [2, 1, 0, 15, 14]) own(i, j); if (i < 3) shared(i, 13, i + 1, 3); }
    own(3, 13); own(3, 12); own(3, 11); for (let i = 3; i >= 0; i--) { for (const j of [10, 9, 8, 7, 6]) own(i, j); if (i > 0) shared(i, 5, i - 1, 11); }
    own(0, 5);
    const colKind = (c) => c === 0 ? 'sideR' : c === 26 ? 'sideU' : c === 1 ? 'cornDR' : c === 25 ? 'cornDU' : c === 27 ? 'cornPU' : c === 51 ? 'cornPR' : c < 26 ? 'back' : 'palm';
    const web = fin.map(f => fring(f, f.tw)), rootAt = (c, t) => { const fs = colF[c], js = colJ[c]; let p = [0, 0, 0]; fs.forEach((i, q) => { p = add(p, mul(fring(fin[i], fin[i].tw + t)[js[q]], 1 / fs.length)); }); return p; };
    const S1 = Array.from({ length: NC }, (_, c) => { const p = rootAt(c, 0); if (colF[c].length > 1) p[0] -= 0.012; return p; });      // (where each line ends: on its finger's root ring; between two fingers, a little back: the web)
    const sad = [0, 1, 2].map(i => { const p = lerp3(web[i][12], web[i + 1][4], 0.5); p[0] -= 0.028; return p; });      // (the middle of each web)
    // (the hand's two edges along it, off the scan: the little finger's side as it is; the thumb's side a straight line
    // under the thumb, which is made again from the hole in it)
    const eTab = []; for (let u = UC - 0.02; u < 0.62; u += 0.02) { let lo = Infinity, hi = -Infinity, n = 0; for (const [, p] of near) if (Math.abs(p[0] - u) < 0.03 && !(p[1] > edgeLine(p[0]) + 0.03)) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); n++; } eTab.push([u, n > 2 ? lo : NaN, n > 2 ? hi : NaN]); }
    SCAN[S] = { ST, eTab, islA };
    const eIn = (tab, u, k) => { let s = 0, w = 0; for (const e of tab) { const d = Math.abs(e[0] - u); if (d < 0.05 && e[k] === e[k]) { const q = 0.05 - d; s += e[k] * q; w += q; } } return w ? s / w : NaN; };
    const eAt = (u, k) => { const a = eIn(eTab, u, k); if (!OT) return a; const b = eIn(OT.eTab, u, k), q = kO(u); return a === a && b === b ? lerp(a, b, q) : q > 0.5 ? (b === b ? b : a) : (a === a ? a : b); };
    const r0v = R0.map(r => r.c[1]), vu0 = Math.min(...r0v), vr0 = Math.max(...r0v);
    const armE = (u, sg) => { const h = gray([u, 2 * sg, cc[1]], [0, -sg, 0], noThumb); return h ? h.p[1] : NaN; }, eLow = (u, sg) => { const a = armE(u, sg), e = eAt(u, sg > 0 ? 2 : 1), v0 = sg > 0 ? vr0 : vu0; return lerp(a === a ? a : v0, e === e ? e : a === a ? a : v0, sstep(-0.03, 0.05, u)); };
    const vU = (u) => lerp(eLow(u, -1), S1[26][1], sstep(0.36, 0.5, u));
    const vR = (u) => lerp(lerp(Math.min(eLow(u, 1), edgeLine(u)), edgeLine(u), sstep(spec.palm.ease[0], spec.palm.ease[1], u)), S1[0][1], sstep(0.4, 0.52, u));
    const fr1 = S1.map(p => (p[1] - S1[26][1]) / (S1[0][1] - S1[26][1]));      // (each line's place across the hand at the fingers)
    const colU = (c, lam) => UC + lam * (S1[c][0] - UC), wMid = (u, v) => { const a = gray([u, v, -2], [0, 0, 1], noThumb), b = gray([u, v, 2], [0, 0, -1], noThumb); return a && b ? [(a.p[2] + b.p[2]) / 2, (b.p[2] - a.p[2]) / 2] : null; };
    const PG = [], PV = [];      // (the palm's points [row][line], and whether a ray found the scan's skin there)
    for (let r = 0; r < NR; r++) { PG.push([]); PV.push([]); const lam = LAM[r];
      for (let c = 0; c < NC; c++) { const u = colU(c, lam), kind = colKind(c), vu = vU(u), vr = vR(u), v = lerp(vu, vr, clamp(fr1[c], 0.03, 0.97)); let h = null;
        if (kind === 'back') h = gray([u, v, -2], [0, 0, 1], noThumb); else if (kind === 'palm') h = gray([u, v, 2], [0, 0, -1], noThumb);
        else { const sR = kind.endsWith('R') ? 1 : -1, ve = sR > 0 ? vr : vu, m = wMid(u, ve - sR * 0.07) || [0, 0.1], dz = kind.startsWith('side') ? 0 : kind[4] === 'D' ? -1 : 1;
          const tgt = [u, ve - sR * (dz ? 0.07 : 0.1), m[0] + dz * m[1] * 0.25], dir = norm([0, -sR, -dz * 0.9]); h = gray(sub(tgt, mul(dir, 2)), dir, noThumb); if (h && Math.abs(h.p[1] - ve) > 0.12) h = null; }
        PG[r].push(h ? h.p : [u, v, 0]); PV[r].push(h ? 1 : 0); } }
    stats[S + 'miss'] = PV.reduce((s, row) => s + row.filter(x => !x).length, 0);
    // (where no skin was found: the mean of the points round it, worked outwards from the ones that have it)
    for (let it = 0; it < 80; it++) { let left = 0; const nv = PV.map(r => r.slice());
      for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { if (PV[r][c]) continue; const nb = [[r, (c + 1) % NC], [r, (c + NC - 1) % NC], [r - 1, c], [r + 1, c]].filter(([a, b]) => a >= 0 && a < NR && PV[a][b]);
        if (nb.length < 2 && it < 60) { left++; continue; } if (!nb.length) { left++; continue; } const q = nb.reduce((s, [a, b]) => add(s, PG[a][b]), [0, 0, 0]); PG[r][c] = [colU(c, LAM[r]), q[1] / nb.length, q[2] / nb.length]; nv[r][c] = 1; }
      for (let r = 0; r < NR; r++) PV[r] = nv[r]; if (!left) break; }
    // (below the heel of the hand the arm is round, and lines dropped onto it from the back and the palm bunch and cross at its
    // two sides: there the lines round each side are set out by angle from the arm's middle, evenly from the last line on
    // the back to the first on the palm)
    { const rnd = spec.palm.round || [-0.02, 0.07];
      for (let r = 0; r < NR; r++) { const um = colU(13, LAM[r]), k = 1 - sstep(rnd[0], rnd[1], um); if (k <= 0) continue;
        const cv = lerp(vU(um), vR(um), 0.5), m = wMid(um, cv); if (!m) continue; const cw = m[0], ang = (p) => Math.atan2(p[2] - cw, p[1] - cv);
        for (const [c0, c1] of [[20, 32], [46, 58]]) { const a0 = ang(PG[r][c0 % NC]); let a1 = ang(PG[r][c1 % NC]); while (a1 > a0) a1 -= 2 * Math.PI;
          for (let c = c0 + 1; c < c1; c++) { const q = c % NC, a = lerp(a0, a1, (c - c0) / (c1 - c0)), d = [0, Math.cos(a), Math.sin(a)], u = colU(q, LAM[r]), h = gray([u, cv + d[1] * 2, cw + d[2] * 2], [0, -d[1], -d[2]], noThumb); if (h) PG[r][q] = lerp3(PG[r][q], h.p, k); } } } }
    // (towards the fingers the palm runs into each finger's own root: the scan's are fused there)
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const k = sstep(rootFrom, 1, LAM[r]); if (k <= 0) continue;
      const t = -(1 - LAM[r]) * (S1[c][0] - UC), a = rootAt(c, t); a[0] += S1[c][0] - rootAt(c, 0)[0]; PG[r][c] = lerp3(PG[r][c], a, k); }
    for (let c = 0; c < NC; c++) PG[NR - 1][c] = S1[c];
    // (the thumb's hole: the cells between these rows on the lines round the thumb's edge)
    const [hr0, hr1] = spec.palm.hole.map(x => x + LEAD.length), HC = [50, 51, 0, 1], inHole = (r, c) => r > hr0 && r < hr1 && (c === 51 || c === 0);
    const cellOut = (r, c) => r >= hr0 && r < hr1 && (c === 50 || c === 51 || c === 0);      // (the cell from line c to c+1, row r to r+1)
    // (smoothed, the wrist's row, the fingers' roots and the hole's rim held: the rays' steps taken out)
    const smooth = (n, hold) => { for (let it = 0; it < n; it++) { const Q = PG.map(r => r.map(p => p.slice()));
      for (let r = 1; r < NR - 1; r++) for (let c = 0; c < NC; c++) { if (inHole(r, c) || (hold && hold(r, c))) continue; const nb = [[r, (c + 1) % NC], [r, (c + NC - 1) % NC], [r - 1, c], [r + 1, c]].filter(([a, b]) => !inHole(a, b));
        const m = nb.reduce((s, [a, b]) => add(s, PG[a][b]), [0, 0, 0]); Q[r][c] = lerp3(PG[r][c], mul(m, 1 / nb.length), 0.5); }
      for (let r = 1; r < NR - 1; r++) PG[r] = Q[r]; } };
    smooth(spec.palm.smooth ?? 2);
    // (spec.collar [how far]: a hand cut PAST its wrist, where a watch, a band or a cuff ends. The cut then goes through the
    // ball of the thumb, which the palm's lines leave out (the thumb's made again from the hole), and through whatever
    // slope the scan has down from the strap: the scan's edge at the cut stood proud of the new skin's first row, a
    // step with a slot under it. The first rows take the cut's own outline instead (round the arm's middle, by angle)
    // and ease from it into the hand's own shape over the collar's length; the hole's rim goes out with them, so the
    // ball of the thumb carries on from the scan's)
    if (spec.collar) { const CL = spec.collar[0], ang = (p) => Math.atan2(p[2] - cc[1], p[1] - cc[0]);
      const ringAt = (a) => { const d = [Math.cos(a), Math.sin(a)]; let best = null;
        for (let i = 0; i < R0.length; i++) { const A = R0[i].c, B2 = R0[(i + 1) % R0.length].c, ax = A[1] - cc[0], ay = A[2] - cc[1], ex = B2[1] - A[1], ey = B2[2] - A[2], den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-12) continue;
          const t = (ax * ey - ay * ex) / den, q = (ax * d[1] - ay * d[0]) / den; if (t > 0 && q >= -1e-6 && q <= 1 + 1e-6 && (best == null || t < best)) best = t; } return best; };      // (the nearest crossing: a flap of strap sticking out of the cut isn't the arm's outline)
      const A0 = PG[0].map(ang), off = PG[0].map((p, c) => { const r = ringAt(A0[c]); return r == null ? 0 : r - Math.hypot(p[1] - cc[0], p[2] - cc[1]); });
      for (let it = 0; it < (spec.collar[1] ?? 2); it++) { const q = off.slice(); for (let c = 0; c < NC; c++) off[c] = (q[(c + NC - 1) % NC] + 2 * q[c] + q[(c + 1) % NC]) / 4; }
      for (let r = 0; r < NR - 1; r++) for (let c = 0; c < NC; c++) { if (inHole(r, c)) continue; const p = PG[r][c], k = 1 - sstep(0, CL, p[0] - UC); if (k > 0) PG[r][c] = [p[0], p[1] + Math.cos(A0[c]) * off[c] * k, p[2] + Math.sin(A0[c]) * off[c] * k]; }
      stats[S + 'collar'] = [+Math.min(...off).toFixed(3), +Math.max(...off).toFixed(3)]; }

    // ---- the points and triangles
    const P = [], T = [];      // (this hand's own: { c, part, f (finger 0-3 or -1), t (along its finger from the knuckle), th (round it), ... }; triangles [a, b, c, part])
    const pv = (o) => { P.push(o); return P.length - 1; };
    const quad = (a, b, c, d, part) => { T.push([a, b, c, part], [a, c, d, part]); };
    const PI = PG.map((row, r) => row.map((c3, c) => inHole(r, c) ? -1 : pv({ c: c3, part: 'palm', col: c, row: r, lam: LAM[r] })));
    for (let r = 0; r < NR - 1; r++) for (let c = 0; c < NC; c++) { if (cellOut(r, c)) continue; const c2 = (c + 1) % NC; quad(PI[r][c], PI[r + 1][c], PI[r + 1][c2], PI[r][c2], 'palm'); }
    // (the wrist: the scan's cut edge, point for point, zipped to the palm's first row)
    const Z0 = R0.map(r => pv({ c: r.c, part: 'wrist', mix: r.mix, ang: r.a }));
    { const A = Z0, nA = A.length, nB = NC; let j0 = 0, bd = Infinity; for (let j = 0; j < nB; j++) { const d = len(sub(P[PI[0][j]].c, P[A[0]].c)); if (d < bd) { bd = d; j0 = j; } }
      const B = Array.from({ length: nB }, (_, j) => PI[0][(j0 + j) % nB]), cum = (L) => { const d = [0]; for (let i = 0; i < L.length; i++) d.push(d[i] + len(sub(P[L[(i + 1) % L.length]].c, P[L[i]].c))); return d.map(x => x / d[L.length]); }, cA = cum(A), cB = cum(B);
      // (both rings walked round together, each step the shorter way across: no slivers where one ring's points bunch; neither ring let run far ahead of the other)
      { const sa = (L) => { let ar = 0; for (let i = 0; i < L.length; i++) { const a = P[L[i]].c, b = P[L[(i + 1) % L.length]].c; ar += (a[1] - cc[0]) * (b[2] - cc[1]) - (b[1] - cc[0]) * (a[2] - cc[1]); } return ar; }; if (sa(A) * sa(B) < 0) throw new Error('gen2: the wrist\'s two rings run opposite ways on ' + S); }
      let i = 0, j = 0; while (i < nA || j < nB) { const a = A[i % nA], b = B[j % nB]; let goA;
        if (j >= nB) goA = true; else if (i >= nA) goA = false; else if (cA[i + 1] - cB[j] > 0.06) goA = false; else if (cB[j + 1] - cA[i] > 0.06) goA = true;
        else goA = len(sub(P[A[(i + 1) % nA]].c, P[b].c)) <= len(sub(P[B[(j + 1) % nB]].c, P[a].c));
        if (goA) { T.push([a, b, A[(i + 1) % nA], 'wrist']); i++; } else { T.push([a, b, B[(j + 1) % nB], 'wrist']); j++; } } }
    // (the fingers)
    const tubes = [];
    fin.forEach((f, i) => { const loop = Array(K), cOf = (j) => { for (let c = 0; c < NC; c++) { const q = colF[c].indexOf(i); if (q >= 0 && colJ[c][q] === j) return c; } return -1; };
      for (let j = 0; j < K; j++) { const c = cOf(j); if (c >= 0) loop[j] = PI[NR - 1][c]; }
      f.loop = loop; });
    const SD = sad.map((p, i) => pv({ c: p, part: 'web', f2: [i, i + 1] })); fin.forEach((f, i) => { if (i > 0) f.loop[4] = SD[i - 1]; if (i < 3) f.loop[12] = SD[i]; });
    fin.forEach((f, i) => { const r = (f.s.hw[1] + f.s.ht[1]) / 2, st = stations(f.tw, [f.tP, f.tD], r, f.Lt, f.s.tip, spec.step); let prev = f.loop;
      for (let k = 1; k < st.length; k++) { const pts = fring(f, st[k]), cur = pts.map((c, j) => pv({ c, part: 'finger', f: i, t: st[k], j })); for (let j = 0; j < K; j++) quad(prev[j], prev[(j + 1) % K], cur[(j + 1) % K], cur[j], 'f' + i); prev = cur; }
      const tip = pv({ c: add(f.at(f.Lt), mul(f.p, -0.12 * f.s.ht[2])), part: 'finger', f: i, t: f.Lt, j: 0, pole: true }); for (let j = 0; j < K; j++) T.push([prev[j], prev[(j + 1) % K], tip, 'f' + i]);
      tubes.push({ part: 'f' + i, at: (c) => f.at(clamp(dot(sub(c, f.mcp), f.d), f.tw - 0.03, f.Lt - f.s.tip * 0.6)) }); });
    // (the scan's own thumb, measured: how far it goes past the knuckle, and how wide and deep it is a third and two thirds along)
    { let far = 0; const at = [0.12, 0.25], w = [[0, 0], [0, 0]], d = [[0, 0], [0, 0]];
      for (const tr of ST) if (tr.thumb) for (const q of tr.p) { const r = sub(q, TH.mcp), t = dot(r, tdir), b = dot(r, tbb), pp = dot(r, tpp); if (Math.hypot(b, pp) > 0.16) continue; if (t > far) far = t;
        at.forEach((a, i) => { if (Math.abs(t - a) < 0.02) { w[i][0] = Math.min(w[i][0], b); w[i][1] = Math.max(w[i][1], b); d[i][0] = Math.min(d[i][0], pp); d[i][1] = Math.max(d[i][1], pp); } }); }
      stats[S + 'thumbScan'] = [far, ...w.map(x => (x[1] - x[0]) / 2), ...d.map(x => (x[1] - x[0]) / 2)].map(x => +x.toFixed(3)); }
    { const rim = []; for (let r = hr0; r <= hr1; r++) rim.push(PI[r][50]); for (const c of [51, 0]) rim.push(PI[hr1][c]); for (let r = hr1; r >= hr0; r--) rim.push(PI[r][1]); for (const c of [0, 51]) rim.push(PI[hr0][c]);
      if (rim.length !== K || rim.some(x => x < 0)) throw new Error('gen2: the thumb hole rim is ' + rim.length);
      const tsh = (t) => { const tip0 = TH.Lt - TS.tip, hw = prof([[-0.2, TS.hw[0] * 1.25], [0, TS.hw[0]], [TS.l1 - 0.05, TS.hw[1] * 0.97], [TS.l1, TS.hw[1] * 1.05], [TS.l1 + 0.05, TS.hw[2]], [tip0, TS.hw[2] * 0.98]], t), ht = prof([[-0.2, TS.ht[0] * 1.3], [0, TS.ht[0]], [TS.l1, TS.ht[1]], [tip0, TS.ht[2]]], t);
        const hd = ht * prof([[TS.l1 - 0.05, 1], [TS.l1, 1.05], [TS.l1 + 0.05, 0.97]], t), hp = ht * prof([[0, 1.05], [TS.l1 - 0.07, 1.08], [TS.l1, 0.93], [TS.l1 + 0.075, 1.12]], t);
        if (t <= tip0) return [hw, hd, hp, 0]; const q = Math.min(0.995, (t - tip0) / TS.tip); return [hw * Math.pow(1 - Math.pow(q, 2.3), 0.5), hd * Math.pow(1 - Math.pow(q, 2.8), 0.55), hp * Math.pow(1 - q * q, 0.5), q]; };
      const tat = (t) => t >= 0 ? add(TH.mcp, mul(TH.d, t)) : add(TH.mcp, mul(tm, t)), tring = (t) => { const [hw, hd, hp, q] = tsh(t); return ring(add(tat(t), mul(TH.p, -0.12 * TS.ht[2] * q * q)), TH.b, TH.p, hw, hd, hp); };
      TH.surfAt = (t) => { const [hw, hd, hp, q] = tsh(t); return { cen: add(tat(t), mul(TH.p, -0.12 * TS.ht[2] * q * q)), hw, hd, hp }; };
      // (the rim's points matched to the thumb's round: the turn and the way round that move them least)
      const R1 = tring(TS.loft[1]); let best = null; for (const dir of [1, -1]) for (let sh = 0; sh < K; sh++) { let s = 0; for (let j = 0; j < K; j++) s += len(sub(P[rim[j]].c, R1[(((sh + dir * j) % K) + K) % K])) ** 2; if (!best || s < best.s) best = { s, dir, sh }; }
      const jOf = (q) => (((best.sh + best.dir * q) % K) + K) % K; TH.rimJ = rim.map((v, q) => { P[v].rimJ = jOf(q); return jOf(q); });
      const NL = TS.loft[2]; let prev = rim.slice(); const ordered = Array(K); rim.forEach((v, q) => { ordered[jOf(q)] = v; }); prev = ordered;
      const rc = prev.reduce((s, v) => add(s, mul(P[v].c, 1 / K)), [0, 0, 0]);
      for (let k = 1; k <= NL; k++) { const e = k / NL, t = lerp(TS.loft[0], TS.loft[1], e), sec = tring(t), ee = sstep(0, 1, e), cen = lerp3(rc, tat(t), ee);
        const cur = sec.map((c, j) => { const a = P[ordered[j]].c, x = lerp3(a, c, ee), out = sub(x, cen), b = 1 + TS.bulge * Math.sin(Math.PI * e) * (1 - 0.6 * ee) * (1 + (TS.pad || 0) * Math.max(0, norm(out)[2])); return pv({ c: add(cen, mul(out, b)), part: 'thumb', f: -1, t, j, loft: e }); });
        for (let j = 0; j < K; j++) quad(prev[j], prev[(j + 1) % K], cur[(j + 1) % K], cur[j], 'th'); prev = cur; }
      const r = (TS.hw[1] + TS.ht[1]) / 2, st = stations(TS.loft[1], [TS.l1], r, TH.Lt, TS.tip, spec.step);
      for (let k = 1; k < st.length; k++) { const cur = tring(st[k]).map((c, j) => pv({ c, part: 'thumb', f: -1, t: st[k], j })); for (let j = 0; j < K; j++) quad(prev[j], prev[(j + 1) % K], cur[(j + 1) % K], cur[j], 'th'); prev = cur; }
      const tip = pv({ c: add(tat(TH.Lt), mul(TH.p, -0.12 * TS.ht[2])), part: 'thumb', f: -1, t: TH.Lt, j: 0, pole: true }); for (let j = 0; j < K; j++) T.push([prev[j], prev[(j + 1) % K], tip, 'th']);
      tubes.push({ part: 'th', at: (c) => { const t = dot(sub(c, TH.mcp), TH.d); return t >= 0 ? tat(Math.min(t, TH.Lt - TS.tip * 0.6)) : tat(Math.max(-0.2, dot(sub(c, TH.mcp), tm))); } }); }
    // (every part's triangles facing out: against a point inside it)
    { const inside = { palm: (c) => [c[0], lerp(vU(c[0]), vR(c[0]), 0.5), (wMid(clamp(c[0], 0.05, 0.4), -0.08) || [0])[0]], wrist: () => [UC + 0.02, cc[0], cc[1]] }; for (const tb of tubes) inside[tb.part] = tb.at;
      { const bad = {}; for (const t of T) if (t.slice(0, 3).some(i => !P[i])) bad[t[3]] = (bad[t[3]] || 0) + 1; if (Object.keys(bad).length) throw new Error('gen2: triangles with no point ' + JSON.stringify(bad) + ' loops ' + JSON.stringify(fin.map(f => f.loop))); }
      const tally = {}; for (const t of T) { const a = P[t[0]].c, b = P[t[1]].c, c = P[t[2]].c, cen = mul(add(a, add(b, c)), 1 / 3), n = cross(sub(b, a), sub(c, a)), s = dot(n, sub(cen, inside[t[3]](cen))); (tally[t[3]] || (tally[t[3]] = [0, 0]))[s > 0 ? 0 : 1] += len(n); }
      for (const t of T) if (tally[t[3]][1] > tally[t[3]][0]) { const x = t[1]; t[1] = t[2]; t[2] = x; }
      { let bad = 0; const ax = (c) => [c[0], cc[0], cc[1]]; for (const t of T) if (t[3] === 'wrist') { const A = P[t[0]].c, B = P[t[1]].c, C = P[t[2]].c, cen = mul(add(A, add(B, C)), 1 / 3), n = cross(sub(B, A), sub(C, A)); if (dot(n, sub(cen, ax(cen))) < 0) bad++; } stats[S + 'wristIn'] = bad; }
      stats[S + 'flip'] = Object.entries(tally).filter(([, v]) => v[1] > v[0]).map(([k]) => k).join(' '); }
    // (the web between the thumb and the first finger (thumb.web). The thumb's round is lofted out of a hole in the palm's
    // edge, and where its skin on the fingers' side met the thumb's own it turned back in a sharp V, less than a finger's
    // width from the palm's edge: with the thumb brought in beside the first finger the V's bottom went into the side of
    // the hand, and left a notch with a tooth of skin by the knuckle. A hand has a sheet of skin there. The line down
    // the palm's edge from below the knuckle (top), round the V and up the thumb's side (to) is drawn out to one hollow
    // curve (dip: how far it hangs below the straight line between its ends, towards the thumb's base), and the skin
    // within rad of the line goes with it, thinner the nearer the curve (thin). Its share of the thumb is set along
    // the sheet by the angle round the thumb's base joint (w: at the palm's end, to all of it at the thumb's side): as the
    // thumb's brought in the whole curve closes evenly like a fan, and no part of it's pushed in under the palm's edge
    // (a share set by the distance, or evenly along the curve, sent the bottom of it in under the knuckle: a tooth); fade: the palm's edge above the hole goes less with the thumb, the nearer the knuckle)
    const WB = TS.web && !Array.isArray(TS.web) ? TS.web : null, WF = {};
    if (WB) { const jA = P[PI[hr1][51]].rimJ, jB = P[PI[hr1][0]].rimJ, mid = (a, b) => lerp3(a, b, 0.5), line = [];
      let rA = hr1; while (rA + 1 < PI.length && PI[rA + 1][51] >= 0 && PI[rA + 1][0] >= 0 && P[PI[rA + 1][51]].c[0] <= WB.top) rA++;
      for (let r = rA; r >= hr1; r--) line.push(mid(P[PI[r][51]].c, P[PI[r][0]].c));
      const th = P.filter(o => o.part === 'thumb' && !o.pole && o.t <= WB.to + 1e-6), ts = [...new Set(th.filter(o => o.j === jA).map(o => o.t))].sort((a, b) => a - b);
      for (const t of ts) line.push(mid(th.find(o => o.j === jA && o.t === t).c, th.find(o => o.j === jB && o.t === t).c));
      const cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + len(sub(line[i], line[i - 1]))); const L = cum[cum.length - 1];
      const A = line[0], Tn = line[line.length - 1], M = mid(A, Tn), C = add(M, mul(norm(sub([TH.cmc[0], TH.cmc[1], M[2]], M)), 2 * WB.dip));
      const E = (s) => add(add(mul(A, (1 - s) ** 2), mul(C, 2 * s * (1 - s))), mul(Tn, s * s)), dl = line.map((q, i) => sub(E(cum[i] / L), q));
      const mv = P.map((o) => { if (o.part === 'wrist') return null; let best = null; for (let i = 0; i + 1 < line.length; i++) { const ab = sub(line[i + 1], line[i]), t = clamp(dot(sub(o.c, line[i]), ab) / dot(ab, ab), 0, 1), d = len(sub(o.c, add(line[i], mul(ab, t)))); if (!best || d < best.d) best = { d, i, t }; }
        if (best.d >= WB.rad) return null; const g = (1 - (best.d / WB.rad) ** 2) ** 2, sv = lerp(cum[best.i], cum[best.i + 1], best.t) / L; return { g, s: sv, d: mul(lerp3(dl[best.i], dl[best.i + 1], best.t), g) }; });
      P.forEach((o, i) => { const m = mv[i]; if (!m) return; const c = add(o.c, m.d); o.c = [c[0], c[1], lerp(c[2], E(m.s)[2], (WB.thin || 0) * m.g * Math.sin(Math.PI * m.s))]; o.webG = m.g; o.webS = m.s; });
      WF.phi = (c) => Math.atan2(c[1] - TH.cmc[1], c[0] - TH.cmc[0]); WF.A = WF.phi(E(0)); WF.T = WF.phi(E(1));
      stats[S + 'web'] = { line: line.length, len: +L.toFixed(3), A: A.map(x => +x.toFixed(3)), T: Tn.map(x => +x.toFixed(3)), mid: E(0.5).map(x => +x.toFixed(3)), most: +Math.max(...dl.map(len)).toFixed(3) }; }
    // (the web between two fingers and the thumb's loft eased: no kinks where the parts meet)
    { const nb = P.map(() => new Set()); for (const t of T) for (let i = 0; i < 3; i++) { nb[t[i]].add(t[(i + 1) % 3]); nb[t[i]].add(t[(i + 2) % 3]); }
      const soft = (o) => o.part === 'web' ? 1 : o.part === 'thumb' && o.loft != null && o.loft < 1 ? 0.6 : o.part === 'palm' && (o.lam > rootFrom || (o.row >= hr0 - 1 && o.row <= hr1 + 1 && (o.col >= 48 || o.col <= 3))) && o.row > 0 ? 0.5 : o.part === 'finger' && o.t < fin[o.f].tw + 0.05 ? 0.35 : 0;
      for (let it = 0; it < (spec.relax ?? 3); it++) { const Q = P.map(o => o.c); P.forEach((o, i) => { const k = soft(o); if (!k || !nb[i].size) return; let m = [0, 0, 0]; for (const j of nb[i]) m = add(m, P[j].c); Q[i] = lerp3(o.c, mul(m, 1 / nb[i].size), k * 0.5); }); P.forEach((o, i) => { o.c = Q[i]; }); }
      // (the web between the thumb and the first finger eased again on its own (web.smooth: [times, share]): where the
      // sheet met the palm's thick edge at the bottom of the curve there was a step, a soft notch seen from the back)
      if (WB && WB.smooth) for (let it = 0; it < WB.smooth[0]; it++) { const Q = P.map(o => o.c); P.forEach((o, i) => { const k = o.webG ? WB.smooth[1] * Math.min(1, o.webG * 2) : 0; if (!k || !nb[i].size || o.part === 'wrist') return; let m = [0, 0, 0]; for (const j of nb[i]) m = add(m, P[j].c); Q[i] = lerp3(o.c, mul(m, 1 / nb[i].size), k); }); P.forEach((o, i) => { o.c = Q[i]; }); } }

    // ---- weights: each point's share of the hand, the digits' bones and the joints' half-turn bones
    const B = H.bones, hasH = (d, sg) => B.half && B.half[d * 3 + sg] >= 0;
    // (across a joint at x = -1..1: the bone before, the joint's own (turned half as far), the bone after)
    const joint3 = (x) => { const a = 1 - sstep(-1, 0, x), b = sstep(0, 1, x); return [a, 1 - a - b, b]; };
    const addW = (m, bone, w) => { if (w > 1e-5 && bone >= 0) m.set(bone, (m.get(bone) || 0) + w); };
    const chain = (m, d, t, th, tJ, bands, share) => {      // (a digit's bones for a point t along it: joints at tJ, their bands (half widths, back and pad sides))
      const pal = sstep(0.33 * Math.PI, 0.67 * Math.PI, Math.abs(th));
      const ws = [1, 0, 0, 0], hw = [0, 0, 0];      // (hand, seg0, seg1, seg2; the half-turn bones)
      for (let q = 0; q < 3; q++) { const bw = lerp(bands[q][0], bands[q][1], pal), x = (t - tJ[q]) / bw; if (x <= -1) break; const [a, h, b] = joint3(Math.min(1, x)), was = ws[q];
        ws[q] = was * a; if (hasH(d, q)) { hw[q] = was * h; ws[q + 1] = was * b; } else { ws[q] += was * h * 0.5; ws[q + 1] = was * (b + h * 0.5); } }
      addW(m, B.hand, ws[0] * share); for (let q = 0; q < 3; q++) { addW(m, B.role[d * 3 + q], ws[q + 1] * share); addW(m, B.half[d * 3 + q], hw[q] * share); } };
    const thSeg = [add(TH.cmc, mul(tm, 0.3 * len(sub(TH.mcp, TH.cmc)))), TH.mcp];
    // (thenarEase: how far the skin goes with the thumb then falls off evenly with the distance, not in two S-curves one
    // inside the other (this one, then the half-turn bone's share in thumbW), which fell off twice as fast in the middle
    // as a straight line does: the thumb's base turns over a right angle to come round a glass, and the skin on the back
    // of the hand by it was pulled to three times its length across two lines of points. 0 = a straight line, 1 = an S)
    const sInv = (y) => 0.5 - Math.sin(Math.asin(1 - 2 * clamp(y, 0, 1)) / 3);
    const thX = (c, loft) => { const ab = sub(thSeg[1], thSeg[0]), t = clamp(dot(sub(c, thSeg[0]), ab) / dot(ab, ab), 0, 1), d = len(sub(c, add(thSeg[0], mul(ab, t)))), fade = (TS.wristFade ? sstep(TS.wristFade[0], TS.wristFade[1], c[0]) : 1) * (WB && WB.fade ? 1 - WB.fade[2] * sstep(WB.fade[0], WB.fade[1], c[0]) * (1 - (loft || 0)) : 1);
      if (TS.thenarEase == null) return sstep(TS.thenar[1], TS.thenar[0], d) * fade;
      const l = clamp((TS.thenar[1] - d) / (TS.thenar[1] - TS.thenar[0]), 0, 1), e = lerp(l, l * l * (3 - 2 * l), TS.thenarEase) * fade; return e < 0.5 ? sInv(2 * e) / 2 : 0.5 + sInv(2 * e - 1) / 2; };      // (and none of it at the wrist's own crease: the ball of the thumb starts there)
    const thumbW = (m, c, share, t, full, loft, o) => { const x0 = full ? 1 : thX(c, loft), x = WB && o && o.webG ? lerp(x0, lerp(WB.w, 1, clamp((WF.phi(c) - WF.A) / (WF.T - WF.A), 0, 1)), 1 - (1 - o.webG) ** 3) : x0, [a, h, b] = joint3(2 * x - 1), hh = hasH(0, 0);
      addW(m, B.hand, (a + (hh ? 0 : h * 0.5)) * share); if (hh) addW(m, B.half[0], h * share);
      const rest = (b + (hh ? 0 : h * 0.5)) * share; if (rest > 0) chain2(m, t, rest); };      // (past the ball: the thumb's own two joints)
    const chain2 = (m, t, share) => { const bw = TS.band, x1 = (t - 0) / bw[0], x2 = (t - TS.l1) / bw[1]; let w0 = 1, w1 = 0, w2 = 0, h1 = 0, h2 = 0;
      if (x1 > -1) { const [a, h, b] = joint3(Math.min(1, x1)); w0 = a; if (hasH(0, 1)) { h1 = h; w1 = b; } else { w0 += h * 0.5; w1 = b + h * 0.5; } }
      if (x2 > -1) { const [a, h, b] = joint3(Math.min(1, x2)), was = w1; w1 = was * a; if (hasH(0, 2)) { h2 = was * h; w2 = was * b; } else { w1 += was * h * 0.5; w2 = was * (b + h * 0.5); } }
      addW(m, B.role[0], w0 * share); addW(m, B.role[1], w1 * share); addW(m, B.role[2], w2 * share); addW(m, B.half[1], h1 * share); addW(m, B.half[2], h2 * share); };
    const scanW = (mix) => { const m = new Map(); for (const [v, k] of mix) for (let q = 0; q < 4; q++) { const w = G.sw[v * 4 + q] * k; if (w > 0) { const b = G.si[v * 4 + q]; addW(m, !spec.wristKeep && (B.role.includes(b) || (B.half || []).includes(b)) ? B.hand : b, w); } } return m; };      // (wristKeep: a hand cut past its wrist, at a cuff or a watch: the scan's skin at the cut has the thumb's own bone in it, and the new skin beside it keeps it)
    // (four bones a point at most. By the wrist there are more: the scan's own forearm, wrist and hand bones and the
    // thumb's. The thumb's turn the furthest by far (round a glass its base turns over a right angle), so the thumb's
    // share is never the one dropped: its two biggest are kept, whole. With the thumb's 0.17 dropped between two points
    // side by side, the skin between them was pulled to three times its length as the thumb came round a pint)
    const top4 = (m) => { const all = [...m.entries()].sort((a, b) => b[1] - a[1]), tot = all.reduce((t, e) => t + e[1], 0) || 1, keep = all.filter(e => thB.has(e[0])).slice(0, 2);
      const R = all.filter(e => !keep.includes(e)).slice(0, 4 - keep.length), kS = keep.reduce((t, e) => t + e[1], 0) / tot, rS = R.reduce((t, e) => t + e[1], 0);
      return rS > 0 ? [...keep.map(([b, w]) => [b, w / tot]), ...R.map(([b, w]) => [b, w / rS * (1 - kS)])] : keep.map(([b, w]) => [b, w / (kS * tot)]); };
    // (by the wrist: the scan's own weights there, so the wrist bends as it did. Of the share that isn't the thumb's: the
    // ball of the thumb comes down nearly to the wrist, and its skin goes with the thumb (thX: fading out at the wrist's
    // crease, where it turns about). With the palm's points by the wrist given up whole to the scan's and the thumb's
    // first ring beside them all the thumb's, the skin between them was pulled to four times its length as a held glass's thumb came round)
    const thB = new Set([B.role[0], B.role[1], B.role[2], ...(B.half || []).slice(0, 3)].filter(b => b >= 0));
    const byWrist = (m, c) => { const kw = 1 - sstep(spec.wristW[0], spec.wristW[1], c[0]); if (!(kw > 0)) return; const h = closest(c, null, 0.5); if (!h) return;
      const ms = scanW(h.T.v.map((v, q) => [v, h.b[q]])); let rest = 0; for (const [k, v] of m) if (!thB.has(k)) { rest += v; m.set(k, v * (1 - kw)); }
      const st = [...ms.values()].reduce((t, v) => t + v, 0) || 1; for (const [k, v] of ms) addW(m, k, v / st * kw * rest); };
    for (const o of P) { const m = new Map(), c = o.c;
      if (o.part === 'wrist') { o.w = null; continue; }      // (the cut edge's own: as the scan's side of it, to the bit)
      if (o.part === 'finger') { const f = fin[o.f], th = o.pole ? 0 : o.j * 2 * Math.PI / K - (o.j > 8 ? 2 * Math.PI : 0), WS = spec.webShare;
        // (by the web, a finger's side goes a little with the finger next to it (the web's own point is half each's):
        // one finger bent alone then pulls the skin between them out over three lines of points, not one)
        let nbr = -1, sh = 0; if (WS && !o.pole) { const sd = Math.sin(th), k = Math.pow(Math.abs(sd), 2) * (1 - sstep(f.tw + WS[1] * 0.3, f.tw + WS[1], o.t)); nbr = sd > 0 ? o.f - 1 : o.f + 1; sh = nbr >= 0 && nbr < fin.length ? WS[0] * k : 0; }
        chain(m, o.f + 1, o.t, th, [0, f.tP, f.tD], spec.bands.map((b, q) => b.map(x => x * (q ? f.s.ht[q] : 1))), 1 - sh);
        if (sh > 0) { const g = fin[nbr]; chain(m, nbr + 1, dot(sub(c, g.mcp), g.d), 0.5 * Math.PI, [0, g.tP, g.tD], spec.bands.map((b, q) => b.map(x => x * (q ? g.s.ht[q] : 1))), sh); } }
      else if (o.part === 'thumb') { thumbW(m, c, 1, o.t, !(o.loft != null && o.loft < 1), o.loft != null ? sstep(0.2, 1, o.loft) : 0, o); if (o.loft != null && o.loft < 1) byWrist(m, c); }
      else {      // (the palm and the webs: the fingers these lines run into, by how far along them; the ball of the thumb; the wrist's own bend off the scan)
        const fs = o.part === 'web' ? o.f2 : colF[o.col], kind = o.part === 'web' ? 'side' : colKind(o.col), th = kind === 'palm' || kind.startsWith('cornP') ? Math.PI : kind.startsWith('side') ? 0.5 * Math.PI : 0;
        const mf = new Map(); for (const i of fs) { const f = fin[i]; chain(mf, i + 1, dot(sub(c, f.mcp), f.d), th, [0, f.tP, f.tD], spec.bands.map((b, q) => b.map(x => x * (q ? f.s.ht[q] : 1))), 1 / fs.length); }
        const hShare = mf.get(B.hand) || 0; mf.delete(B.hand); for (const [k, v] of mf) addW(m, k, v);
        thumbW(m, c, hShare, -1, false, 0, o);
        byWrist(m, c); }
      o.w = top4(m); }
    // (along the wrist the scan's own weights can change all at once from one line of points to the next (Tommy's left: the
    // forearm's bones to the hand's in one step, and the skin between the two lines pulled to three times its length as
    // the wrist turned with a glass): evened out along the arm, the first line (the scan's own, at the cut) left as it is)
    if (spec.wristEven) { const [its, uMax] = spec.wristEven, rows = LEAD.concat(spec.palm.rowsU);
      for (let it = 0; it < its; it++) { const nx = new Map();
        for (let r = 1; r < NR - 1 && rows[r] <= uMax; r++) for (let c = 0; c < NC; c++) { const i = PI[r][c], a2 = PI[r - 1][c], b2 = PI[r + 1][c]; if (!(i >= 0) || !(a2 >= 0) || !(b2 >= 0) || !P[i].w || !P[a2].w || !P[b2].w) continue;
          const m = new Map(); for (const [k, v] of P[i].w) addW(m, k, v * 0.5); for (const [k, v] of P[a2].w) addW(m, k, v * 0.25); for (const [k, v] of P[b2].w) addW(m, k, v * 0.25); nx.set(i, top4(m)); }
        for (const [i, w] of nx) P[i].w = w; } }

    // ---- the skin picture: each point reads the scan's skin under a place of its own. The back and the palm read
    // straight down onto the scan; past a line behind the fingers' roots (where the scan's fingers are fused and
    // shadowed) the place is folded back, mirror-wise, so the fingers read the clean skin over their own knuckles and
    // the skin carries on unbroken from the hand onto each finger. A tube's back and pad read the back's and the palm's.
    const TX = spec.tex, nrm = P.map(() => [0, 0, 0]); for (const t of T) { const n = cross(sub(P[t[1]].c, P[t[0]].c), sub(P[t[2]].c, P[t[0]].c)); for (let i = 0; i < 3; i++) nrm[t[i]] = add(nrm[t[i]], n); }
    P.forEach((o, i) => { o.n = norm(nrm[i]); });
    const fu = (u, pal) => fold(u, TX.u[pal][0], TX.u[pal][1]);
    const place = (o, pal) => { const c = o.c;      // (pal: 1 the palm's side, 0 the back's): { q: [u, v], side } or null (its nearest skin)
      if (o.part === 'finger') { const f = fin[o.f], lat = dot(sub(c, f.at(o.t)), f.b), w0 = f.s.web; return { q: [fu(w0[0] + (o.t - f.tw), pal), fold(w0[1] + lat, w0[1] - TX.wid, w0[1] + TX.wid)], side: pal ? 1 : -1 }; }
      if (o.part === 'thumb') { const e = o.loft != null ? sstep(0, 1, o.loft) : 1, an = TX.thumb[pal], lat = dot(sub(c, add(TH.mcp, mul(o.t >= 0 ? TH.d : tm, o.t))), TH.b);
        const q = [fold(an[0] + (o.t - TS.loft[0]) * 0.6, an[0] - TX.tlen, an[0] + TX.tlen), fold(an[1] + lat, an[1] - TX.twid, an[1] + TX.twid)]; return { q: [lerp(c[0], q[0], e), lerp(c[1], q[1], e)], side: pal ? 1 : -1, soft: e < 0.5 }; }
      if (o.part === 'palm') { const kind = colKind(o.col); const pu = (pal2) => c[0] <= TX.u[pal2][1] ? c[0] : fu(c[0], pal2); if (kind === 'back') return { q: [pu(0), c[1]], side: -1 }; if (kind === 'palm') return { q: [pu(1), c[1]], side: 1 }; }      // (the palm reads its own skin; only past the knuckles' line, where the scan's fingers are fused, is it folded back)
      return null; };
    const natural = (o) => o.part === 'finger' || o.part === 'thumb' ? (o.pole ? 0 : Math.abs(o.j * 2 * Math.PI / K - Math.PI) < TX.palmArc * DEG ? 1 : 0) : o.part === 'palm' && (colKind(o.col) === 'palm' || colKind(o.col).startsWith('cornP')) ? 1 : 0;
    // (the skin's picture too can come from the other hand's scan, past the same line as the shape (spec.shapeFrom.tex): the
    // hand then wears the other's skin in a mirror, its own up to there. Tommy's right hand's picture is in a dozen scraps)
    const texO = OT && SF.tex ? OT : null, texAll = texO ? ST.concat(texO.ST) : ST, texOf = (o) => texO && o.c[0] >= UC + SF.blend[1] ? texO.ST : ST, areaOf = (T2) => (islA.get(T2.isl) || (texO && texO.islA.get(T2.isl)) || { a: 0 }).a;
    const hits = new Map(), hitOf = (i, pal, isl) => { const k = i + ':' + pal + ':' + (isl == null ? '' : isl); if (hits.has(k)) return hits.get(k);
      const o = P[i], pl = place(o, pal), L = isl == null ? texOf(o) : texAll, ok = isl == null ? (T2) => noThumb(T2) && areaOf(T2) >= (TX.minIsl ?? 0.035) : (T2) => T2.isl === isl; let h = null;      // (not the picture's scraps: a point reads one of its bigger pieces)
      if (pl) { h = rayIn(L, [pl.q[0], pl.q[1], 2 * pl.side], [0, 0, -pl.side], ok); if (!h) h = closestIn(L, [pl.q[0], pl.q[1], 0.12 * pl.side], (T2) => ok(T2) && T2.n[2] * pl.side > 0.2); }
      if (!h) h = closestIn(L, o.c, (T2) => ok(T2) && dot(T2.n, o.n) > 0.1) || closestIn(L, o.c, ok); hits.set(k, h); return h; };
    const uvAt = (h) => { let u = 0, v = 0; h.T.v.forEach((vi, q) => { u += G.uv[vi * 2] * h.b[q]; v += G.uv[vi * 2 + 1] * h.b[q]; }); return [u, v]; };
    // (each triangle from one piece of the picture and one side: a corner whose own skin is in another piece reads this
    // piece's nearest skin instead, as a point of its own with the same place, bones and normal)
    const out = new Map();
    const TI = T.map((t) => { const ids = [t[0], t[1], t[2]], cs = ids.map(i => P[i]), tube = cs.filter(o => o.part === 'finger' || o.part === 'thumb');
      const pal = tube.length ? (tube.filter(o => natural(o)).length * 2 >= tube.length ? 1 : 0) : cs.filter(o => natural(o)).length >= 2 ? 1 : 0;
      const side = (o) => (o.part === 'finger' || o.part === 'thumb' ? pal : natural(o)), isl = ids.map((i, q) => { const h = hitOf(i, side(cs[q]), null); return h ? h.T.isl : -1; }); let pick = isl[0];
      if (isl[1] === isl[2]) pick = isl[1]; else if (isl[0] !== isl[1] && isl[0] !== isl[2]) { const cen = mul(add(cs[0].c, add(cs[1].c, cs[2].c)), 1 / 3), n = norm(cross(sub(cs[1].c, cs[0].c), sub(cs[2].c, cs[0].c))), h = closestIn(texOf({ c: cen }), cen, (T2) => noThumb(T2) && dot(T2.n, n) > 0); if (h) pick = h.T.isl; }
      return { ids, cs, side, isl, pick }; });
    // (the pieces' edges run straight along the glove's own lines: a triangle with two neighbours in another piece, one of
    // its own corners' pieces, goes with them: no saw's teeth of stretched picture along an edge)
    { const eOf = new Map(); T.forEach((t, q) => { for (let e = 0; e < 3; e++) { const a = t[e], b2 = t[(e + 1) % 3], k = a < b2 ? a + ':' + b2 : b2 + ':' + a; (eOf.get(k) || eOf.set(k, []).get(k)).push(q); } });
      const nbT = T.map((t, q) => { const r = []; for (let e = 0; e < 3; e++) { const a = t[e], b2 = t[(e + 1) % 3], k = a < b2 ? a + ':' + b2 : b2 + ':' + a; for (const o of eOf.get(k)) if (o !== q) r.push(o); } return r; });
      const mixed = () => TI.filter(x => x.isl.some(i => i !== x.pick)).length, m0 = mixed(); let moved = 0;
      for (let it = 0; it < 6; it++) { let n1 = 0; TI.forEach((x, q) => { const cnt = new Map(); for (const o of nbT[q]) cnt.set(TI[o].pick, (cnt.get(TI[o].pick) || 0) + 1);
        for (const [isl, n] of cnt) if (isl !== x.pick && n >= 2 && (cnt.get(x.pick) || 0) < n && x.isl.includes(isl)) { x.pick = isl; n1++; break; } }); moved += n1; if (!n1) break; }
      stats[S + 'isl'] = [new Set(TI.map(x => x.pick)).size, moved, m0, mixed()]; }
    // ---- the skin's colour past the wrist's crease (G.tex: the scan's own picture, read by the builder): each point takes
    // the colour of the scan's skin under it, evened out along the skin, and is drawn in that colour over one flat
    // piece of his skin's picture (TEXF), not by stretching the scan's scraps of picture over it: those came out as
    // blocks of different tone (the scan's own pieces are lit differently), a triangle each. Up to the crease the
    // forearm's own picture stays (isTex); the crease's points are there twice, once each way
    if (spec.tex.flat && !G.tex) throw new Error('gen2: no skin picture to read (' + S + ')');
    const FLAT = !!(G.tex && spec.tex.flat), creaseRow = LEAD.length + spec.palm.rowsU.filter(u => u <= 1e-6).length - 1, seamRow = spec.tex.seamRow ?? LEAD.length + spec.palm.rowsU.filter(u => u <= (spec.tex.seamU ?? 0) + 1e-6).length - 1;
    // (how far a point's colour is evened out: not at all where the picture stops, more and more up to the wrist's crease, all the way past it:
    // the forearm's own blotches fade out along the wrist, and no line shows where the picture stops)
    const evenK = (o) => o.part === 'palm' && o.row < creaseRow ? clamp((o.row - seamRow) / Math.max(1, creaseRow - seamRow), 0, 1) : 1;
    const isTex = (o) => seamRow >= 0 && (o.part === 'wrist' || (o.part === 'palm' && o.row <= seamRow)), pinned = (o) => o.part === 'wrist' || isTex(o), colOf = new Map();      // (seamRow -1: no picture on the new skin at all, the cut's own points coloured as the picture is there)
    const notSkin = new Set(); let SKIN = null;
    if (FLAT) { const acc = new Map();
      for (const { ids, cs, side } of TI) ids.forEach((i, q) => { const sd = side(cs[q]); let a = acc.get(i); if (!a) acc.set(i, a = new Map()); if (!a.has(sd)) { const h = hitOf(i, sd, null); a.set(sd, h ? G.tex(...uvAt(h)) : null); } });
      for (const [i, a] of acc) { let c = [0, 0, 0], n = 0; for (const v of a.values()) if (v) { c = add(c, v); n++; } colOf.set(i, n ? mul(c, 1 / n) : null); }
      // (spec.tex.skin [hue, darkest, lightest]: a point's colour is read from SKIN only. What the scan has under it can be
      // a watch's strap, a cuff's shadow, a ring, a glint: anything too far in hue or brightness from the hand's own middle
      // colour is left out and the point takes its neighbours'. The cut's own points keep the picture's colour (they're
      // the scan's), but one that isn't skin gives nothing to the skin beside it)
      if (spec.tex.skin) { const [hT, l0, l1] = spec.tex.skin, hue = (c) => { const t = c[0] + c[1] + c[2] + 1e-6; return [c[0] / t, c[1] / t, c[2] / t]; }, med = (L) => { const a = L.slice().sort((x, y) => x - y); return a[a.length >> 1] || 0; };
        const all = [...colOf.entries()].filter(([i, c]) => c && P[i].part !== 'wrist' && P[i].c[0] > 0.15).map(e => e[1]), ref = [0, 1, 2].map(q => med(all.map(c => c[q]))), rh = hue(ref), rl = ref[0] + ref[1] + ref[2]; let out2 = 0;
        SKIN = (c) => { const h = hue(c), l = (c[0] + c[1] + c[2]) / rl; return Math.hypot(h[0] - rh[0], h[1] - rh[1], h[2] - rh[2]) <= hT && l >= l0 && l <= l1; };
        for (const [i, c] of colOf) if (c && !SKIN(c)) { out2++; if (pinned(P[i])) notSkin.add(i); else colOf.set(i, null); } stats[S + 'notSkin'] = [out2, notSkin.size, ref.map(x => +x.toFixed(3))]; }
      const nb = new Map(); for (const t of T) for (let e = 0; e < 3; e++) { const a = t[e], b2 = t[(e + 1) % 3]; (nb.get(a) || nb.set(a, new Set()).get(a)).add(b2); (nb.get(b2) || nb.set(b2, new Set()).get(b2)).add(a); }
      for (let it = 0; it < (spec.tex.even ?? 4); it++) { const nx = new Map(); for (const [i, c] of colOf) { if (c && pinned(P[i])) { nx.set(i, c); continue; } let sm = [0, 0, 0], n = 0; for (const j of nb.get(i) || []) { const cj = colOf.get(j); if (cj && !notSkin.has(j)) { sm = add(sm, cj); n++; } } nx.set(i, !n ? c : c ? lerp3(c, mul(sm, 1 / n), 0.6 * evenK(P[i])) : mul(sm, 1 / n)); } for (const [i, c] of nx) colOf.set(i, c); }
      if (!TEXF.uv) { let m = [0, 0, 0], n = 0; for (const c of colOf.values()) if (c) { m = add(m, c); n++; } Object.assign(TEXF, G.texFlat(mul(m, 1 / Math.max(1, n)))); } }
    // ---- one arm at the wrist (round 3, spec.tex.match, spec.tex.detail): the new skin was pinker than his forearm and
    // smooth where the forearm's picture is mottled, a step where the picture stops.
    // Its tone: the scan's own hand, evened (above), brought to the forearm's own at the cut (the mean of the cut's
    // points, which are the picture's colour there): the whole hand by the same share, a channel each, so the back of
    // the hand follows on from the forearm and the palm stays as much paler as the scan has it.
    // Its fine detail: each side of the hand (back, palm) is drawn over a piece of his own forearm's picture on that side
    // (the biggest upright rectangle inside one piece of the picture there: G.texPatch), laid flat over the hand at the
    // picture's own size on the arm, mirrored back and forth where the hand's bigger than the piece; each point's own
    // colour is its tone over the piece's tone there, so the piece gives the grain and the points the tone
    let DET = null;
    if (FLAT) { const ringC = [[], []], handC = [[], []], palK = (o) => clamp(0.5 + 0.5 * dot(o.n, Wp) / 0.5, 0, 1);      // (palK: 0 a point on the back of the arm or hand, 1 on the palm's side)
      for (const [i, c] of colOf) if (c) { const o = P[i], k = palK(o); if (k < 0.25 || k > 0.75) (o.part === 'wrist' ? ringC : handC)[k > 0.5 ? 1 : 0].push(c); }
      const meanOf = (L) => mul(L.reduce((a, c) => add(a, c), [0, 0, 0]), 1 / Math.max(1, L.length)), K = spec.tex.match ?? 0;
      // (round 4, spec.tex.ref: the tone's taken from the FOREARM'S OWN PICTURE just above the cut, not from the scan's skin
      // between the cut and the wrist's crease: that stretch is the scan's blurred hand picture (on his right arm an orange
      // band, on his left palm a pale one), and matching the hand to it carried the band's tone over the whole hand. The
      // forearm's picture is read all round the arm above the cut (FS: each of the scan's triangles there, its colour a
      // mean over a few pixels); a point of the new wrist takes the forearm's colour at its own place round the arm
      // (refAt), easing to the forearm's mean (back's or palm side's) by the wrist's crease; the hand's own evened colours
      // are brought to that mean and join it over the palm's first rows)
      const RF = spec.tex.ref, FS = [];
      if (K > 0 && RF) { const rr = RF.reach ?? 0.3, rpx = RF.px ?? 2, gap = RF.gap ?? 0.04;      // (gap: not the triangles at the very cut: that's the edge of the forearm's piece of picture, and a mean there takes in what's past the edge)
        for (const T2 of ST) { if (T2.thumb || !T2.p.every(q => q[0] <= UC - gap && q[0] >= UC - rr)) continue; const u = (G.uv[T2.v[0] * 2] + G.uv[T2.v[1] * 2] + G.uv[T2.v[2] * 2]) / 3, v = (G.uv[T2.v[0] * 2 + 1] + G.uv[T2.v[1] * 2 + 1] + G.uv[T2.v[2] * 2 + 1]) / 3;
          const a = 0.5 * len(cross(sub(T2.p[1], T2.p[0]), sub(T2.p[2], T2.p[0]))); if (!(a > 0)) continue; const xm = (T2.p[0][0] + T2.p[1][0] + T2.p[2][0]) / 3, col = G.texR(u, v, rpx); if (SKIN && !SKIN(col)) continue;      // (a strap's, a sleeve's, a tattoo's colour is not the arm's tone)
          // (ref.along, the squad's: the forearm's colour NEAR the cut counts most (a bell that wide along the arm). A forearm that
          // darkens towards the wrist (Alfie's, on its palm side) gave a mean paler than the arm at the cut: a straight step there)
          FS.push({ y: (T2.p[0][1] + T2.p[1][1] + T2.p[2][1]) / 3, z: (T2.p[0][2] + T2.p[1][2] + T2.p[2][2]) / 3, k: clamp(0.5 + T2.n[2], 0, 1), c: col, a: a * (RF.along ? Math.exp(-(((UC - gap - xm) / RF.along) ** 2)) : 1) }); } }
      const refM = [0, 1].map(sd => { let m = [0, 0, 0], n = 0; for (const f of FS) if (sd ? f.k > 0.75 : f.k < 0.25) { m = add(m, mul(f.c, f.a)); n += f.a; } return n > 0 ? mul(m, 1 / n) : null; });
      if (K > 0 && FS.length && refM[0] && refM[1] && handC.every(L => L.length)) { const sg = RF.sig ?? 0.12, ratio = [0, 1].map(sd => { const hc = meanOf(handC[sd]); return [0, 1, 2].map(q => Math.pow(clamp(refM[sd][q] / Math.max(1e-4, hc[q]), 0.5, 2), K)); });
        // (refAt: near it round the arm AND facing the way it does: the forearm's thumb side is lit warmer than its faces, and mustn't leak onto the wrist's)
        const refAt = (o, k) => { let m = [0, 0, 0], n = 0; for (const f of FS) { const d2 = (f.y - o.c[1]) ** 2 + (f.z - o.c[2]) ** 2, w = f.a * Math.exp(-d2 / (sg * sg) - ((f.k - k) / (RF.face ?? 0.35)) ** 2); m = add(m, mul(f.c, w)); n += w; } return n > 1e-12 ? mul(m, 1 / n) : null; };
        let off = 0, nOff = 0; const TO = RF.to || [-0.12, 0.12];
        // (ref.ring, the squad's: AT the cut the new skin is the forearm's picture as it is there, point for point round the arm
        // (the cut's own points' colours, read off the picture), easing into the smoothed forearm colour over that share of
        // the way to ref.to[0]. A patchy forearm (Aidan W's: white where the scan's light burnt out, pink beside it) had a
        // straight edge all round the cut where the smoothed colour met the picture's patches)
        const RING = RF.ring ? [...colOf].filter(([i, c]) => c && P[i].part === 'wrist').map(([i, c]) => ({ y: P[i].c[1], z: P[i].c[2], c })) : [];
        const ringAt = (o) => { let m = [0, 0, 0], n = 0; for (const r of RING) { const w = 1 / (1e-5 + ((r.y - o.c[1]) ** 2 + (r.z - o.c[2]) ** 2) ** 2); m = add(m, mul(r.c, w)); n += w; } return n > 0 ? mul(m, 1 / n) : null; };
        for (const [i, c] of colOf) { const o = P[i]; if (!c) continue; const k = palK(o), rm = lerp3(refM[0], refM[1], k);
          // (by where it is along the arm, not by its row: up to ref.to[0] the forearm's colour, there to ref.to[1] easing into the hand's own)
          const x = o.c[0], hm = c.map((v, q) => v * lerp(ratio[0][q], ratio[1][q], k));
          if (x <= TO[0]) { const t = clamp((x - UC) / Math.max(1e-6, TO[0] - UC), 0, 1), ra = refAt(o, k) || rm; if (t < 0.15) { off += Math.abs(ra[0] - c[0]) + Math.abs(ra[1] - c[1]) + Math.abs(ra[2] - c[2]); nOff += 3; } const rg = RING.length ? ringAt(o) : null, ra2 = rg ? lerp3(rg, ra, sstep(0, RF.ring, t)) : ra; colOf.set(i, lerp3(ra2, rm, t * t * (3 - 2 * t))); }
          else { const t = clamp((x - TO[0]) / Math.max(1e-6, TO[1] - TO[0]), 0, 1); colOf.set(i, lerp3(rm, hm, t * t * (3 - 2 * t))); } }
        stats[S + 'tone'] = ratio.map(r => r.map(x => +x.toFixed(3))); stats[S + 'ref'] = [FS.length, ...refM.map(r => r.map(x => +x.toFixed(3))), +(off / Math.max(1, nOff)).toFixed(3)]; }
      else if (K > 0 && ringC.every(L => L.length) && handC.every(L => L.length)) { const ratio = [0, 1].map(sd => { const rc = meanOf(ringC[sd]), hc = meanOf(handC[sd]); return [0, 1, 2].map(q => Math.pow(clamp(rc[q] / Math.max(1e-4, hc[q]), 0.5, 2), K)); });
        for (const [i, c] of colOf) { const o = P[i]; if (!c || o.part === 'wrist') continue; const w = o.part === 'palm' ? clamp((o.row + 1) / (spec.tex.matchRows ?? 3), 0, 1) : 1, k = palK(o); colOf.set(i, c.map((x, q) => x * Math.pow(lerp(ratio[0][q], ratio[1][q], k), w))); }
        stats[S + 'tone'] = ratio.map(r => r.map(x => +x.toFixed(3))); }
      if (spec.tex.detail && G.texPatch) { DET = {}; const DS = spec.tex.detail, uvT = (T2) => T2.v.map(vi => [G.uv[vi * 2], G.uv[vi * 2 + 1]]), a3 = (T2) => 0.5 * len(cross(sub(T2.p[1], T2.p[0]), sub(T2.p[2], T2.p[0]))) * HL * HL;
        for (const pal of [0, 1]) { const by = new Map();
          const Z = DS.zone || [UC - (DS.reach ?? 0.9), UC];      // (zone: where along the arm the piece may be: above a watch or a band, where there's one)
          for (const T2 of ST) { if (T2.thumb || !T2.p.every(q => q[0] <= Z[1] && q[0] >= Z[0]) || (pal ? T2.n[2] < 0.5 : T2.n[2] > -0.5)) continue; by.set(T2.isl, (by.get(T2.isl) || 0) + a3(T2)); }
          let best = null;
          for (const [isl] of [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, DS.try ?? 6)) { const L = ST.filter(T2 => T2.isl === isl), pt = G.texPatch(L.map(uvT)); if (!pt) continue;
            if (SKIN && ![-0.85, -0.5, -0.17, 0.17, 0.5, 0.85].every(a => [-0.85, -0.5, -0.17, 0.17, 0.5, 0.85].every(b2 => SKIN(G.texR(pt.cu + a * pt.hu, pt.cv + b2 * pt.hv, 2))))) { stats[S + 'detNot' + pal] = (stats[S + 'detNot' + pal] || 0) + 1; continue; }      // (the piece must be skin all over: not a sleeve's, a strap's)
            let aUV = 0, aM = 0; for (const T2 of L) { const q = uvT(T2); aUV += 0.5 * Math.abs((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0])); aM += a3(T2); }
            const ppm = Math.sqrt(aUV * pt.W * pt.H / Math.max(1e-9, aM)), sz = Math.min(pt.wpx, pt.hpx) / ppm; if (!best || sz > best.sz) best = { ...pt, ppm, sz, isl }; }
          if (best) { const r = clamp(Math.round((DS.blur ?? 0.004) * best.ppm), 2, 14), tall = best.hpx > best.wpx, tri = (t, h) => { const m = (((t + h) % (4 * h)) + 4 * h) % (4 * h); return m < 2 * h ? m - h : 3 * h - m; }, sc = DS.scale ?? 1;
            DET[pal] = { at: (c) => { const x = c[0] * HL * best.ppm * sc, y = (c[1] + (DS.skew ?? 0.7) * c[2]) * HL * best.ppm * sc, pu = (tall ? y : x) / best.W, pv = (tall ? x : y) / best.H; return [best.cu + tri(pu, best.hu), best.cv + tri(pv, best.hv)]; }, low: (uv2) => G.texR(uv2[0], uv2[1], r) };
            stats[S + 'det' + pal] = [best.wpx, best.hpx, Math.round(best.ppm), +(best.sz * 1000).toFixed(0), r, best.isl]; } }
        if (!DET[0] && !DET[1]) DET = null; else { DET[0] = DET[0] || DET[1]; DET[1] = DET[1] || DET[0]; }
        // (round 4, detail.from { R: 'L' }: his right forearm's picture is veined and blotched, and the hand drawn over a piece
        // of it read as a rash: the right hand's drawn over the left's pieces, its tone still its own arm's)
        DETS[S] = DET; const fr = DS.from && DS.from[S]; if (fr && DETS[fr]) { DET = DETS[fr]; stats[S + 'detFrom'] = fr; } } }
    for (const { ids, cs, side, pick } of TI) { const fl = FLAT && !cs.every(isTex), dp = fl && DET ? (cs.filter(o => side(o)).length >= 2 ? 1 : 0) : -1;      // (dp: which side's piece of the forearm's picture this triangle's drawn over)
      const vs = ids.map((i, q) => { const o = cs[q], sd = side(o), k = fl ? i + ':f' + (dp >= 0 ? dp : '') : i + ':' + pick + ':' + sd; let v = out.get(k); if (v != null) return v;
        if (fl) { const h1 = hitOf(i, sd, null), tone = colOf.get(i) || TEXF.rgb; let uv2 = TEXF.uv, col = tone;
          if (dp >= 0) { uv2 = DET[dp].at(o.c); const lw = DET[dp].low(uv2); col = tone.map((x, c3) => x * TEXF.rgb[c3] / Math.max(1e-4, lw[c3])); }
          v = newV({ c: o.c, n: o.n, w: o.w, mixW: o.part === 'wrist' ? o.mix : null, uv: uv2, col, src: h1 ? h1.T.v[0] : R0[0].mix[0][0], S, key: i }); out.set(k, v); return v; }
        const h0 = hitOf(i, sd, null), h = h0 && h0.T.isl === pick ? h0 : hitOf(i, sd, pick) || h0;
        v = newV({ c: o.c, n: o.n, w: o.w, mixW: o.part === 'wrist' ? o.mix : null, uv: h ? uvAt(h) : [0, 0], src: h ? h.T.v[0] : R0[0].mix[0][0], S, key: i }); out.set(k, v); return v; });
      NT.push(hs > 0 ? [vs[0], vs[1], vs[2], 1] : [vs[0], vs[2], vs[1], 1]); }
    for (const v of cutV.values()) NP[v - n0].S = S;
    // ---- the nails: a thin plate on the back of each digit's end, its edges sunk in the skin, its own colour his skin's
    // there lightened (a paler half-moon by the root, a pale free edge). Each closed underneath, all its end bone's
    if (FLAT && spec.nails) { const NS = spec.nails, SA = [0, 0.08, 0.3, 0.55, 0.8, 0.93, 1], AA = [-1, -0.86, -0.5, 0, 0.5, 0.86, 1], NA = SA.length, NCn = AA.length, U2 = (th) => { const sn = Math.sin(th), cz = Math.cos(th); return [Math.sign(sn) * Math.pow(Math.abs(sn), 2 / 2.3), Math.pow(Math.abs(cz), 2 / 2.3) * Math.sign(cz)]; };
      const digits = [{ d: 0, at: TH.surfAt, b: TH.b, p: TH.p, ax: TH.d, t0: TS.l1, Lt: TH.Lt, k: NS.thumb || {} }, ...fin.map((f, q) => ({ d: q + 1, at: (t) => { const [hw, hd, hp, qq] = shape(f, t); return { cen: add(f.at(t), mul(f.p, -0.12 * f.s.ht[2] * qq * qq)), hw, hd, hp }; }, b: f.b, p: f.p, ax: f.d, t0: f.tD, Lt: f.Lt, k: NS[f.fn] || {} }))];
      for (const g of digits) { const L = g.Lt - g.t0, ta = g.t0 + (g.k.from ?? NS.from ?? 0.3) * L, tb = g.Lt - (g.k.end ?? NS.end ?? 0.1) * L, wide = (g.k.wide ?? NS.wide ?? 0.8), up = (NS.up ?? 0.003), down = (NS.down ?? 0.002);
        const sk = []; for (const [i, c] of colOf) { const o = P[i]; if (c && ((g.d === 0 && o.part === 'thumb' && o.t > g.t0) || (g.d > 0 && o.part === 'finger' && o.f === g.d - 1 && o.t > g.t0))) sk.push(c); }
        const skin = sk.length ? mul(sk.reduce((a, c) => add(a, c), [0, 0, 0]), 1 / sk.length) : TEXF.rgb, pale = (NS.pale || lerp3(skin, [1, 1, 1], 0.5)), nc = lerp3(skin, pale, NS.mix ?? 0.35), W8 = [[B.role[g.d * 3 + 2], 1]], grid = [];
        const pt = (sa0, a) => { const sa = sa0 + (1 - sa0) * (NS.round ?? 0.24) * a * a - sa0 * 0.07 * a * a, t = lerp(ta, tb, sa), S2 = g.at(t), th = a * wide * (0.84 + 0.16 * Math.sin(Math.PI * Math.min(1, sa * 1.15))), [sx, sz] = U2(th), c = add(S2.cen, add(mul(g.b, S2.hw * sx), mul(g.p, -S2.hd * sz))), out2 = norm(sub(c, S2.cen)); return { c, out2 }; };
        for (let ia = 0; ia < NA; ia++) { const row = []; for (let ic = 0; ic < NCn; ic++) { const sa = SA[ia], a = AA[ic], { c, out2 } = pt(sa, a), edge = ia === 0 || ic === 0 || ic === NCn - 1, tipE = ia === NA - 1;
            const lift = tipE ? up * 0.6 : edge ? -down : up * (0.75 + 0.25 * Math.cos(a * Math.PI / 2)), moon = sa < 0.2 && Math.abs(a) < 0.62 ? (NS.moon ?? 0.12) : 0, col = tipE ? lerp3(nc, [1, 1, 1], NS.edge ?? 0.3) : lerp3(nc, [1, 1, 1], moon);
            row.push(newV({ c: add(add(c, mul(out2, lift)), mul(g.ax, tipE ? (NS.over ?? 0.004) : 0)), n: tipE ? norm(add(out2, mul(g.ax, 0.6))) : edge ? norm(add(out2, mul(ia === 0 ? g.ax : g.b, ia === 0 ? -0.8 : (ic === 0 ? -0.8 : 0.8)))) : out2, w: W8, mixW: null, uv: TEXF.uv, col, src: R0[0].mix[0][0], S, key: -1 })); } grid.push(row); }
        const mid = g.at(lerp(ta, tb, 0.5)), under = newV({ c: add(mid.cen, mul(g.p, -mid.hd * 0.4)), n: g.p, w: W8, mixW: null, uv: TEXF.uv, col: nc, src: R0[0].mix[0][0], S, key: -1 });
        const tri = (a, b2, c) => { const A = NP[a - n0].c, Bp = NP[b2 - n0].c, Cp = NP[c - n0].c, n = cross(sub(Bp, A), sub(Cp, A)), cen = mul(add(A, add(Bp, Cp)), 1 / 3), o = dot(n, sub(cen, NP[under - n0].c)) > 0; const [x, y, z] = o ? [a, b2, c] : [a, c, b2]; NT.push(hs > 0 ? [x, y, z, 1] : [x, z, y, 1]); };
        for (let ia = 0; ia < NA - 1; ia++) for (let ic = 0; ic < NCn - 1; ic++) { tri(grid[ia][ic], grid[ia][ic + 1], grid[ia + 1][ic + 1]); tri(grid[ia][ic], grid[ia + 1][ic + 1], grid[ia + 1][ic]); }
        const loop = []; for (let ic = 0; ic < NCn; ic++) loop.push(grid[0][ic]); for (let ia = 1; ia < NA; ia++) loop.push(grid[ia][NCn - 1]); for (let ic = NCn - 2; ic >= 0; ic--) loop.push(grid[NA - 1][ic]); for (let ia = NA - 2; ia >= 1; ia--) loop.push(grid[ia][0]);
        // (underneath: the rim to a point inside the finger, facing in)
        for (let q = 0; q < loop.length; q++) { const a = loop[q], b2 = loop[(q + 1) % loop.length], A = NP[a - n0].c, Bp = NP[b2 - n0].c, Cp = NP[under - n0].c, n = cross(sub(Bp, A), sub(Cp, A)), top = NP[grid[2][3] - n0].c, o = dot(n, sub(top, mul(add(A, add(Bp, Cp)), 1 / 3))) < 0; const [x, y, z] = o ? [a, b2, under] : [a, under, b2]; NT.push(hs > 0 ? [x, y, z, 1] : [x, z, y, 1]); } }
      stats[S + 'nails'] = digits.length; }
    // ---- the joints, in the body's own space (js/rig.js rebindDigits)
    const J = { fingers: {}, HL, half: B.half };
    fin.forEach((f) => { const d = dirB(f.d), pb = dirB(f.p), fx = norm(cross(d, pb)), mcp = toB(f.mcp); J.fingers[f.fn] = { mcp, pip: toB(f.at(f.tP)), dip: toB(f.at(f.tD)), tip: toB(f.at(f.Lt)), d, fx, L: f.Lt * HL, k: f.i, r: (f.s.hw[1] + f.s.ht[1]) / 2 * HL, web: toB(f.at(f.tw)), n: 0 }; });
    { const d = dirB(TH.d), pb = dirB(TH.p); J.thumb = { cmc: toB(TH.cmc), mcp: toB(TH.mcp), ip: toB(TH.ip), tip: toB(TH.tip), d, fx: norm(cross(d, pb)), pad: pb, L: TH.Lt * HL, r: (TS.hw[1] + TS.ht[1]) / 2 * HL }; }
    for (const k of ['thumbOn', 'packDeep', 'thumbLift', 'thumbOff', 'thumbPose', 'thumbSide', 'fistEnd', 'rest', 'couple']) if (spec[k] != null) J[k] = spec[k];
    J.v = [Math.min(...out.values()), Math.max(...out.values()) + 1]; J.lim = spec.limits || null; J.fist = spec.fist || null; if (spec.thumbTurn != null) J.thumbTurn = spec.thumbTurn;
    rig[S] = J; stats[S] = { pts: P.length, tris: T.length, wrist: R0.length };
    for (const o of NP) if (o.S === S && o.c && !o.done) { o.done = true; o.pb = toB(o.c); if (o.n) o.nb = dirB(o.n); }
  }
  // ---- the finished skin: the scan's own points, then the new ones
  const n = n0 + NP.length, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new G.si.constructor(n * 4), sw = new Float32Array(n * 4), extra = {};
  pos.set(G.pos); nrm.set(G.nrm); uv.set(G.uv); si.set(G.si); sw.set(G.sw);
  for (const k of Object.keys(G.extra || {})) { const e = G.extra[k]; extra[k] = { s: e.s, arr: new e.arr.constructor(n * e.s) }; extra[k].arr.set(e.arr); }
  NP.forEach((o, q) => { const v = n0 + q; pos.set(o.pb, v * 3);
    if (o.mix) {      // (a point on the scan's cut edge: everything between its edge's two points)
      const m = new Map(); let nn = [0, 0, 0], uu = [0, 0]; for (const [a, k] of o.mix) { nn = add(nn, mul([G.nrm[a * 3], G.nrm[a * 3 + 1], G.nrm[a * 3 + 2]], k)); uu = [uu[0] + G.uv[a * 2] * k, uu[1] + G.uv[a * 2 + 1] * k]; for (let c = 0; c < 4; c++) if (G.sw[a * 4 + c] > 0) m.set(G.si[a * 4 + c], (m.get(G.si[a * 4 + c]) || 0) + G.sw[a * 4 + c] * k); }
      nrm.set(norm(nn), v * 3); uv.set(uu, v * 2); const L = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((t, e) => t + e[1], 0) || 1; L.forEach(([b, w], c) => { si[v * 4 + c] = b; sw[v * 4 + c] = w / s; });
      for (const k of Object.keys(extra)) { const e = extra[k], a = o.mix[0][1] >= o.mix[1][1] ? o.mix[0][0] : o.mix[1][0]; for (let c = 0; c < e.s; c++) e.arr[v * e.s + c] = e.arr[a * e.s + c]; } return; }
    uv.set(o.uv, v * 2);
    if (o.mixW) { const m = new Map(); let nn = [0, 0, 0]; for (const [a, k] of o.mixW) { nn = add(nn, mul([G.nrm[a * 3], G.nrm[a * 3 + 1], G.nrm[a * 3 + 2]], k)); for (let c = 0; c < 4; c++) if (G.sw[a * 4 + c] > 0) m.set(G.si[a * 4 + c], (m.get(G.si[a * 4 + c]) || 0) + G.sw[a * 4 + c] * k); }
      nrm.set(norm(nn), v * 3); const L = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((t, e) => t + e[1], 0) || 1; L.forEach(([b, w], c) => { si[v * 4 + c] = b; sw[v * 4 + c] = w / s; }); }
    else { nrm.set(o.nb, v * 3); o.w.forEach(([b, w], c) => { si[v * 4 + c] = b; sw[v * 4 + c] = w; }); }
    for (const k of Object.keys(extra)) { const e = extra[k]; for (let c = 0; c < e.s; c++) e.arr[v * e.s + c] = e.arr[o.src * e.s + c]; } });
  const keepT = []; for (let t = 0; t < gone.length; t++) if (!gone[t]) keepT.push(G.idx[t * 3], G.idx[t * 3 + 1], G.idx[t * 3 + 2]);
  const idx = new Uint32Array(keepT.length + NT.length * 3); idx.set(keepT); NT.forEach((t, q) => { idx[keepT.length + q * 3] = t[0]; idx[keepT.length + q * 3 + 1] = t[1]; idx[keepT.length + q * 3 + 2] = t[2]; });
  // (the new hand's points: which hand, and its own number there, for the tests and the finger models)
  const handOf = new Int8Array(n).fill(-1); NP.forEach((o, q) => { if (o.key != null) handOf[n0 + q] = o.S === 'L' ? 0 : 1; });
  // (each new point's colour over that flat piece: 0..2 of its own, a byte each; js/hands2.js makes the skin's colours of them)
  if (TEXF.uv) { const cb = new Uint8Array(NP.length * 3); NP.forEach((o, q) => { for (let c = 0; c < 3; c++) cb[q * 3 + c] = o.col ? Math.round(clamp(o.col[c] / Math.max(1e-4, TEXF.rgb[c]) / 2, 0, 1) * 255) : 128; });
    let bs = ''; for (let i = 0; i < cb.length; i++) bs += String.fromCharCode(cb[i]); rig.col = { n: NP.length, b64: btoa(bs), uv: TEXF.uv }; }
  return { pos, nrm, uv, si, sw, extra, idx, n0, rig, stats, handOf };
}
