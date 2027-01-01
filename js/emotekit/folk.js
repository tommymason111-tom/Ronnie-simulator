// EXTRA PEOPLE FOR EMOTES (Harry's daughter and kids, the van driver, Alfie's tattooist, Demba Ba...): one smooth
// skinned body each (THREE.SkinnedMesh on its own skeleton), not a stack of capsules. Built from a few numbers:
//   kind 'adult' | 'kid', h (metres), girth, skin, hair { style, color, tie }, beard, top { color, sleeves, print,
//   printKey, trim, loose, tucked }, bottom { color, kind: 'jeans' | 'shorts' | 'leggings' | 'skirt' | 'joggers' },
//   shoes { color, sole, lace, stripe }, socks { color, len }, hat ('cap' | 'beanie'), hatColor, hands
//   ('relaxed' | 'grip' | 'fist'), eyes (iris colour), cheeks, lips, brows.
// The body: a lofted torso (shaped cross-sections from crotch to neck), arms and legs as one tube each with a muscle
// profile (deltoid, biceps, forearm, thigh, knee, calf, ankle) and skin weights blended across every joint; a shaped
// head (cranium, jaw, chin) with a painted face (brows, lash lines, lips, nostrils, soft shading) and real eyeballs
// (sclera, iris, pupil, catchlight) under skin eyelids, ears and a nose; hands with a palm, four fingers and a thumb;
// shoes with an upper, toe cap, laces and a sole. Clothes are cut from the body with their own thickness: a turned
// edge at every hem (sleeve, shirt, trouser leg), a collar band, prints wrapped round the shirt (canvas).
// SHARED: the geometry of a given cut (kind, size, clothes cut, hair) is built once and every copy uses it (every
// player's Harry has the same five kids); materials are shared by colour, pictures by what's on them. A copy is only
// its own bones and a Mesh.
//   const p = folk(spec)          -> THREE.Group (place it: position, rotation.y), p.userData.folk = F
//   F.stand(); F.turn('chest', x, y, z); F.aim('thighL', [x, y, z]); F.reachArm('L', worldPoint); F.lookAt(world)
//   F.walk(phase, amp); F.done()  (after posing)
// Directions are in the person's own frame: +x to THEIR left, +y up, +z the way they face (as in js/emotes.js).
import * as THREE from 'three';

const GEO = new Map(), MAT = new Map(), TEX = new Map();
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const prof = (P, s) => { if (s <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (s <= P[i][0]) { const [s0, a] = P[i - 1], [s1, b] = P[i]; return lerp(a, b, smooth((s - s0) / (s1 - s0))); } return P[P.length - 1][1]; };
// a ring's axes across a tube going along d, `front` its a = 0 side: chosen so the faces always point out
const basis = (d, front) => { const az = front.clone().addScaledVector(d, -front.dot(d)); if (az.lengthSq() < 1e-8) az.set(1, 0, 0).addScaledVector(d, -d.x); az.normalize(); return { az, ax: d.clone().cross(az).normalize() }; };

// ---------------------------------------------------------------- proportions
// key heights (metres) for a 1.75m adult and a 1.15m six-year-old; everything is scaled by h / base
const PROP = {
  adult: { base: 1.75, ankle: 0.085, knee: 0.5, hipJ: 0.905, hipX: 0.088, hips: 0.95, spine: 1.08, chest: 1.25, neck: 1.475, headJ: 1.56, headC: 1.637, hR: [0.079, 0.114, 0.099],
    sh: [0.18, 1.43], el: [0.214, 1.15], wr: [0.23, 0.892], hand: 0.18, foot: [0.27, 0.098, 0.088], footBack: 0.055, eye: [0.031, 0.006], nose: [0.008, -0.024], mouth: -0.052 },
  kid: { base: 1.15, ankle: 0.058, knee: 0.315, hipJ: 0.585, hipX: 0.062, hips: 0.61, spine: 0.7, chest: 0.8, neck: 0.928, headJ: 0.962, headC: 1.05, hR: [0.074, 0.098, 0.088],
    sh: [0.116, 0.897], el: [0.139, 0.722], wr: [0.15, 0.556], hand: 0.112, foot: [0.175, 0.07, 0.066], footBack: 0.036, eye: [0.03, -0.012], nose: [-0.006, -0.034], mouth: -0.054 },
};
// torso cross-sections from the crotch up to the neck: [height (0 crotch .. 1 neck base), half-width, half-depth, forward shift]
const TORSO = {
  adult: [[-0.02, 0.13, 0.1, -0.005], [0.07, 0.165, 0.116, -0.008], [0.2, 0.17, 0.118, -0.006], [0.33, 0.148, 0.106, 0.002], [0.5, 0.152, 0.11, 0.006], [0.66, 0.162, 0.12, 0.01],
    [0.8, 0.166, 0.116, 0.008], [0.88, 0.178, 0.104, 0.0], [0.935, 0.174, 0.092, -0.004], [0.972, 0.13, 0.076, -0.004], [1.0, 0.07, 0.062, 0]],
  kid: [[-0.02, 0.108, 0.09, -0.004], [0.08, 0.134, 0.102, -0.006], [0.22, 0.138, 0.106, -0.002], [0.38, 0.132, 0.106, 0.008], [0.55, 0.132, 0.104, 0.008], [0.7, 0.134, 0.1, 0.006],
    [0.82, 0.136, 0.095, 0.004], [0.9, 0.14, 0.086, 0.0], [0.95, 0.132, 0.078, -0.003], [0.978, 0.1, 0.067, -0.003], [1.0, 0.058, 0.056, 0]],
};
// limb radius along the chain (0 at its first joint .. 1 at its end), adult metres
const ARM = [[0, 0.052], [0.1, 0.05], [0.25, 0.046], [0.42, 0.042], [0.52, 0.035], [0.6, 0.039], [0.72, 0.037], [0.9, 0.028], [1, 0.025]];
const LEG = [[0, 0.086], [0.12, 0.083], [0.3, 0.072], [0.46, 0.055], [0.53, 0.049], [0.62, 0.055], [0.7, 0.054], [0.86, 0.039], [1, 0.031]];

// ---------------------------------------------------------------- bones
const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'pony'];
const PARENT = { hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', pony: 'head', armL: 'chest', foreL: 'armL', handL: 'foreL', armR: 'chest', foreR: 'armR', handR: 'foreR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR' };
const BI = Object.fromEntries(BONES.map((n, i) => [n, i]));
function joints(P, k, girth) {
  const J = {}, s = (v) => v * k, gx = 0.9 + 0.1 * girth;
  J.root = V(); J.hips = V(0, s(P.hips), 0); J.spine = V(0, s(P.spine), 0); J.chest = V(0, s(P.chest), 0); J.neck = V(0, s(P.neck), 0); J.head = V(0, s(P.headJ), 0);
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    J['arm' + S] = V(sx * s(P.sh[0]) * gx, s(P.sh[1]), -s(0.004)); J['fore' + S] = V(sx * s(P.el[0]) * gx, s(P.el[1]), -s(0.012)); J['hand' + S] = V(sx * s(P.wr[0]) * gx, s(P.wr[1]), s(0.006));
    J['thigh' + S] = V(sx * s(P.hipX) * (0.92 + 0.08 * girth), s(P.hipJ), 0); J['shin' + S] = V(sx * s(P.hipX) * 0.98, s(P.knee), s(0.008)); J['foot' + S] = V(sx * s(P.hipX) * 0.98, s(P.ankle), -s(0.01));
  }
  J.pony = V(0, s(P.headC + P.hR[1] * 0.45), -s(P.hR[2] * 0.92));
  return J;
}

// ---------------------------------------------------------------- building geometry
const MATS = ['skin', 'face', 'top', 'bottom', 'shoe', 'sole', 'hair', 'eyes', 'hat', 'sock'];
class Build {
  constructor() { this.p = []; this.uv = []; this.si = []; this.sw = []; this.idx = {}; }
  vert(p, u, v, bw) { const i = this.p.length / 3; this.p.push(p.x, p.y, p.z); this.uv.push(u, v); const b = bw.slice(0, 4); while (b.length < 4) b.push([0, 0]);
    const tot = b.reduce((a, x) => a + x[1], 0) || 1; for (const [bi, w] of b) { this.si.push(bi); this.sw.push(w / tot); } return i; }
  tri(m, a, b, c) { (this.idx[m] || (this.idx[m] = [])).push(a, b, c); }
  // a loft through rings { c, ax, az, rx, rz, n (superellipse power), shift (along az), v, bw }; arc [a0, a1] for an
  // open shape; dome: round off the start / end (a half-ellipsoid end, not a flat lid)
  loft(m, rings, N, o = {}) {
    const a0 = o.arc ? o.arc[0] : (o.a0 || 0), span = o.arc ? o.arc[1] - o.arc[0] : Math.PI * 2;
    const R = rings.slice();
    const domeAt = (start) => { const r = start ? R[0] : R[R.length - 1], nb = start ? R[1] : R[R.length - 2], out = r.c.clone().sub(nb.c).normalize(), ext = Math.min(r.rx, r.rz) * (o.domeK || 0.85), add = [];
      for (const f of [0.38, 0.7, 0.92]) { const ang = f * Math.PI / 2; add.push({ ...r, c: r.c.clone().addScaledVector(out, Math.sin(ang) * ext), rx: r.rx * Math.cos(ang), rz: r.rz * Math.cos(ang), shift: (r.shift || 0) * Math.cos(ang) }); }
      add.push({ ...r, c: r.c.clone().addScaledVector(out, ext), rx: r.rx * 0.02, rz: r.rz * 0.02, shift: 0 }); if (start) R.unshift(...add.reverse()); else R.push(...add); };
    if (o.domeA) domeAt(true); if (o.domeB) domeAt(false);
    const ids = [];
    for (const r of R) { const row = [];
      for (let j = 0; j <= N; j++) { const a = a0 + (j / N) * span, ca = Math.cos(a), sa = Math.sin(a), e = 2 / (r.n || 2);
        const x = Math.sign(sa) * Math.pow(Math.abs(sa), e) * r.rx, z = Math.sign(ca) * Math.pow(Math.abs(ca), e) * r.rz;
        row.push(this.vert(r.c.clone().addScaledVector(r.ax, x).addScaledVector(r.az, z + (r.shift || 0)), o.u ? o.u(j / N) : j / N, r.v ?? 0, r.bw)); }
      ids.push(row); }
    for (let i = 0; i + 1 < ids.length; i++) for (let j = 0; j < N; j++) { const a = ids[i][j], b = ids[i][j + 1], c = ids[i + 1][j], d = ids[i + 1][j + 1]; this.tri(m, a, b, c); this.tri(m, b, d, c); }
    return ids;
  }
  // a deformed sphere f(d) (d a unit direction; pole: which way its rows' pole points), rows x cols
  blob(m, rows, cols, f, bw, uvf, pole) {
    const ids = [], q = pole ? new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), pole) : null;
    for (let i = 0; i <= rows; i++) { const th = (i / rows) * Math.PI, row = [];
      for (let j = 0; j <= cols; j++) { const ph = (j / cols) * Math.PI * 2, d = V(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)); if (q) d.applyQuaternion(q);
        const p = f(d), uv = uvf ? uvf(p, d) : [j / cols, 1 - i / rows]; row.push(this.vert(p, uv[0], uv[1], typeof bw === 'function' ? bw(p) : bw)); }
      ids.push(row); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = ids[i][j], b = ids[i][j + 1], c = ids[i + 1][j], d = ids[i + 1][j + 1]; if (i > 0) this.tri(m, a, c, b); if (i < rows - 1) this.tri(m, b, c, d); }
    return ids;
  }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    const all = []; let start = 0;
    MATS.forEach((m, mi) => { const I = this.idx[m] || []; for (const x of I) all.push(x); g.addGroup(start, I.length, mi); start += I.length; });
    g.setIndex(all); g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius += 0.8; g.userData.shared = true; return g;
  }
}
const mix2 = (a, b, k) => k <= 0 ? [[BI[a], 1]] : k >= 1 ? [[BI[b], 1]] : [[BI[a], 1 - k], [BI[b], k]];
// spots in the face picture for parts that aren't the face itself: plain skin, and the dark of an eyelash line
const UV_SKIN = [0.03, 0.04], UV_LASH = [0.97, 0.04];

function bodyGeometry(sp) {
  const P = PROP[sp.kind], k = sp.h / P.base, kid = sp.kind === 'kid', g = sp.girth || 1, J = joints(P, k, g), B = new Build(), s = (x) => x * k;
  const top = sp.top || {}, bot = sp.bottom || {}, rk = kid ? 0.68 : 1, lw = (kid ? 0.95 : 1) * (0.86 + 0.14 * g);
  const UP = V(0, 1, 0), DOWN = V(0, -1, 0), FWD = V(0, 0, 1);
  // ---- the torso, crotch to neck: trousers round the bottom, the shirt from its hem up
  const y0 = J.thighL.y - s(kid ? 0.06 : 0.085), y1 = J.neck.y, T = TORSO[sp.kind];
  const hemY = top.tucked ? J.hips.y + s(0.07) : J.hips.y - s(kid ? 0.025 : 0.045), beltY = J.hips.y + s(kid ? 0.04 : 0.07);
  const fOf = (y) => (y - y0) / (y1 - y0), tb = basis(UP, FWD);
  function torsoW(y) { if (y < J.hips.y) return [[BI.hips, 1]]; if (y < J.spine.y) return mix2('hips', 'spine', (y - J.hips.y) / (J.spine.y - J.hips.y));
    if (y < J.chest.y) return mix2('spine', 'chest', (y - J.spine.y) / (J.chest.y - J.spine.y)); const nk = (y - (J.neck.y - s(0.05))) / s(0.06); return nk > 0 ? mix2('chest', 'neck', nk * 0.5) : [[BI.chest, 1]]; }
  const torsoRing = (f, extra) => { const yy = lerp(y0, y1, f), a = prof(T.map(r => [r[0], r[1]]), f), b = prof(T.map(r => [r[0], r[2]]), f), sh = prof(T.map(r => [r[0], r[3]]), f), mid = f > 0.22 && f < 0.78;
    return { c: V(0, yy, 0), ...tb, rx: s(a) * (f < 0.86 ? g : 1 + (g - 1) * 0.4) + extra, rz: s(b) * (mid ? g * (kid ? 1.04 : 1) : Math.sqrt(g)) + extra, shift: s(sh) * (mid ? g : 1), v: f, n: 2.25, bw: torsoW(yy) }; };
  const tSeq = (fa, fb, n, extra) => { const R = []; for (let i = 0; i <= n; i++) R.push(torsoRing(lerp(fa, fb, i / n), extra)); return R; };
  const NT = 28, TU = { a0: Math.PI };      // (round the torso from the middle of the back: u 0.5 is the middle of the chest)
  const clothT = kid ? 0.004 : 0.006, botT = bot.kind === 'leggings' || bot.tights ? 0.0015 : 0.005;
  const botEnd = Math.max(fOf(beltY), 0.12), topBottom = fOf(hemY);
  B.loft('bottom', tSeq(0, botEnd, 7, botT), NT, { ...TU, domeA: true, domeK: 0.35 });
  const shirt = tSeq(topBottom, 1, 18, clothT + (top.loose ? 0.008 : 0)); shirt[0].rx += 0.003; shirt[0].rz += 0.003;
  B.loft('top', [torsoRing(topBottom, clothT - 0.002), shirt[0]], NT, TU);      // (the hem turned in: the bottom edge has a thickness)
  B.loft('top', shirt, NT, TU);
  { const nb = torsoRing(0.985, clothT + 0.004), nt = torsoRing(1.0, clothT + 0.003); nt.c.y += s(0.014); nt.rx *= 0.95; nt.rz *= 0.95;
    const inner = { ...nt, c: nt.c.clone().add(V(0, -s(0.006), 0)), rx: s(kid ? 0.047 : 0.064), rz: s(kid ? 0.045 : 0.06), shift: 0 };
    B.loft(top.collar === 'skin' ? 'skin' : 'top', [nb, nt, inner], NT, TU); }
  // ---- the neck
  { const nr = s(kid ? 0.043 : 0.056) * Math.sqrt(g), R = [];
    for (let i = 0; i <= 6; i++) { const f = i / 6; R.push({ c: V(0, lerp(J.neck.y - s(0.05), J.head.y + s(0.045), f), s(0.004) + f * s(0.008)), ...tb, rx: nr * (1 + 0.15 * (1 - f) * (1 - f)), rz: nr * 0.95, v: f, bw: f < 0.6 ? [[BI.neck, 1]] : mix2('neck', 'head', (f - 0.6) / 0.4) }); }
    B.loft('skin', R, 16); }
  // ---- the head: cranium, jaw, chin; the face is painted on (faceTex) by the same wrap
  const HC = V(0, s(P.headC), s(kid ? 0.004 : 0.006)), hr = P.hR.map(x => s(x));
  const headPt = (d) => { const p = V(d.x * hr[0], d.y * hr[1], d.z * hr[2]);
    if (d.y < 0) { const j = Math.pow(-d.y, 1.4); p.x *= 1 - (kid ? 0.12 : 0.2) * j; if (d.z > 0) p.z *= 1 - 0.1 * j + (kid ? 0 : 0.05) * Math.pow(Math.max(0, -d.y - 0.6) / 0.4, 2); }
    if (d.z < 0 && d.y > -0.35) p.z *= 1.06;
    if (d.z > 0.35 && Math.abs(d.y) < 0.5) p.z *= 0.975 - 0.03 * Math.abs(d.x);
    return p.add(HC); };
  const faceUV = (p) => { const q = p.clone().sub(HC); return [0.5 + Math.atan2(q.x, q.z) / (Math.PI * 2), 0.5 + q.y / (hr[1] * 2.2)]; };
  B.blob('face', 20, 30, headPt, [[BI.head, 1]], faceUV);
  const front = (x, y) => { const d = V(x / hr[0], y / hr[1], 0); d.z = Math.sqrt(Math.max(0.05, 1 - d.x * d.x - d.y * d.y)); return headPt(d.normalize()); };
  // eyes: an eyeball each (sclera, iris, pupil and a catchlight painted on, the iris's rings round its own pole), set
  // into the head under an upper lid of skin with a dark lash edge
  const er = s(kid ? 0.0125 : 0.0118);
  for (const sx of [1, -1]) {
    const surf = front(sx * s(P.eye[0]), s(P.eye[1])), c = surf.clone().add(V(0, 0, -er * 0.52));
    B.blob('eyes', 14, 16, (d) => c.clone().addScaledVector(d, er), [[BI.head, 1]], (p, d) => [0.5 + d.x * 0.5, 0.5 + d.y * 0.5], FWD);
    B.blob('face', 6, 14, (d) => { const dd = d.clone(); if (dd.y < 0.42) dd.y = 0.42; return c.clone().addScaledVector(dd.normalize(), er * 1.1); }, [[BI.head, 1]], (p, d) => d.y < 0.46 ? UV_LASH : UV_SKIN);
    // a hint of a lower lid
    B.blob('face', 4, 14, (d) => { const dd = d.clone(); if (dd.y > -0.62) dd.y = -0.62; return c.clone().addScaledVector(dd.normalize(), er * 1.05); }, [[BI.head, 1]], () => UV_SKIN);
    const ear = headPt(V(sx, 0.02, -0.08).normalize()).add(V(sx * s(0.004), s(kid ? -0.006 : 0), 0)), hs0 = sp.hair && sp.hair.style;
    if (hs0 !== 'bob' && hs0 !== 'long') B.blob('face', 6, 10, (d) => ear.clone().add(V(d.x * s(0.009), d.y * s(kid ? 0.024 : 0.03), d.z * s(kid ? 0.016 : 0.019))), [[BI.head, 1]], () => UV_SKIN);
  }
  { const tip = front(0, s(P.nose[1])), br = front(0, s(P.nose[0])), nz = s(kid ? 0.012 : 0.017);
    B.blob('face', 8, 12, (d) => { const t = (d.y + 1) / 2, base = br.clone().lerp(tip, 1 - t); return base.add(V(d.x * s(kid ? 0.011 : 0.013) * (0.55 + 0.65 * (1 - t)), d.y * s(0.004), Math.max(0, d.z) * nz * (0.35 + 0.65 * (1 - t)) - s(0.004))); }, [[BI.head, 1]], () => UV_SKIN); }
  // ---- arms: shoulder to wrist in one tube (the sleeve over the top part), the hand on the end
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const A = J['arm' + S], E = J['fore' + S], W = J['hand' + S], L1 = A.distanceTo(E), L2 = E.distanceTo(W), se = L1 / (L1 + L2);
    const sleeve = top.sleeves === 'none' ? 0 : top.sleeves === 'long' ? 0.97 : top.sleeves === 'three' ? 0.72 : top.sleeves === 'cap' ? 0.16 : 0.34;
    const ring = (u, extra) => { const up = u <= se, p = up ? A.clone().lerp(E, u / se) : E.clone().lerp(W, (u - se) / (1 - se)), dir = (up ? E.clone().sub(A) : W.clone().sub(E)).normalize();
      const r = s(prof(ARM, u)) * rk * lw, bw = u < 0.12 ? mix2('chest', 'arm' + S, 0.35 + u / 0.12 * 0.65) : Math.abs(u - se) < 0.07 ? mix2('arm' + S, 'fore' + S, (u - se + 0.07) / 0.14) : u < se ? [[BI['arm' + S], 1]] : u > 0.93 ? mix2('fore' + S, 'hand' + S, (u - 0.93) / 0.07 * 0.5) : [[BI['fore' + S], 1]];
      return { c: p, ...basis(dir, FWD), rx: r * (u > se ? 1.12 : 1.02) + extra, rz: r * (u > se ? 0.9 : 1) + extra, v: u, bw }; };
    const seq = (a, b, n, extra) => { const R = []; for (let i = 0; i <= n; i++) R.push(ring(lerp(a, b, i / n), extra)); return R; };
    if (sleeve > 0) { const sl = seq(0, sleeve, Math.max(4, Math.round(sleeve * 16)), clothT + (top.loose ? 0.012 : 0.006)); B.loft('top', sl, 14, { domeA: true, domeK: 0.45 }); B.loft('top', [sl[sl.length - 1], ring(sleeve, 0.001)], 14); }
    B.loft('skin', seq(sleeve > 0 ? Math.max(0, sleeve - 0.04) : 0, 1, Math.round((1 - sleeve) * 20) + 4, 0), 14, { domeA: sleeve === 0, domeK: 0.45 });
    // the hand: palm, four fingers and a thumb, curled as asked (relaxed, round a grip, a fist)
    const dir = W.clone().sub(E).normalize(), hl = s(P.hand), curl = sp.hands === 'grip' ? 0.85 : sp.hands === 'fist' ? 1.15 : 0.3, palmN = V(-sx, 0, 0), wide = V(0, 0, 1);
    const pc = W.clone().addScaledVector(dir, hl * 0.26);
    B.blob('skin', 7, 12, (d) => pc.clone().addScaledVector(dir, d.y * hl * 0.28).addScaledVector(wide, d.x * hl * 0.25 * (d.y > 0 ? 1 : 0.92)).addScaledVector(palmN, d.z * hl * 0.095 + (d.y > 0.3 ? 0 : 0)), [[BI['hand' + S], 1]]);
    for (let f = 0; f < 4; f++) { let p = pc.clone().addScaledVector(dir, hl * 0.24).addScaledVector(wide, (1.5 - f) * hl * 0.118), d = dir.clone(); const len = hl * [0.44, 0.49, 0.46, 0.37][f], R = [];
      for (let i = 0; i <= 6; i++) { const t = i / 6, rr = hl * (0.06 - 0.014 * t) * (f === 3 ? 0.86 : 1); R.push({ c: p.clone(), ...basis(d, palmN), rx: rr, rz: rr * 0.9, v: t, bw: [[BI['hand' + S], 1]] }); p.addScaledVector(d, len / 6); d.addScaledVector(palmN, curl * 0.4).normalize(); }
      B.loft('skin', R, 8, { domeB: true, domeK: 0.8 }); }
    { let p = pc.clone().addScaledVector(dir, -hl * 0.06).addScaledVector(wide, hl * 0.21).addScaledVector(palmN, hl * 0.045), d = dir.clone().multiplyScalar(0.55).add(V(0, 0, 0.55)).addScaledVector(palmN, 0.3).normalize(); const R = [];
      for (let i = 0; i <= 5; i++) { const t = i / 5, rr = hl * (0.068 - 0.018 * t); R.push({ c: p.clone(), ...basis(d, palmN), rx: rr, rz: rr, v: t, bw: [[BI['hand' + S], 1]] }); p.addScaledVector(d, hl * 0.4 / 5); d.addScaledVector(palmN, curl * 0.34).addScaledVector(dir, 0.15).normalize(); }
      B.loft('skin', R, 8, { domeB: true, domeK: 0.8 }); }
  }
  // ---- legs: hip to ankle (trousers / shorts / leggings / socks over them), then the shoes
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const H = J['thigh' + S], K = J['shin' + S], A = J['foot' + S], L1 = H.distanceTo(K), L2 = K.distanceTo(A), sk = L1 / (L1 + L2);
    const cover = bot.kind === 'skirt' ? (bot.tights ? 0.99 : 0) : bot.kind === 'shorts' ? (bot.len ?? 0.33) : bot.kind === 'capri' ? 0.7 : 0.985;
    const ring = (u, extra) => { const up = u <= sk, p = up ? H.clone().lerp(K, u / sk) : K.clone().lerp(A, (u - sk) / (1 - sk)), dir = (up ? K.clone().sub(H) : A.clone().sub(K)).normalize();
      const r = s(prof(LEG, u)) * (kid ? 0.76 : 1) * lw, calf = u > sk ? Math.max(0, Math.sin((u - sk) / (1 - sk) * Math.PI * 1.1)) * 0.004 : 0;
      const bw = u < 0.1 ? mix2('hips', 'thigh' + S, 0.4 + u * 6) : Math.abs(u - sk) < 0.06 ? mix2('thigh' + S, 'shin' + S, (u - sk + 0.06) / 0.12) : u < sk ? [[BI['thigh' + S], 1]] : u > 0.94 ? mix2('shin' + S, 'foot' + S, (u - 0.94) / 0.06 * 0.5) : [[BI['shin' + S], 1]];
      return { c: p.addScaledVector(dir, u === 0 ? -s(0.04) : 0).add(V(0, 0, -s(calf))), ...basis(dir, FWD), rx: r * (u < sk ? 1 : 0.95) + extra, rz: r + extra, v: u, bw }; };
    const seq = (a, b, n, extra) => { const R = []; for (let i = 0; i <= n; i++) R.push(ring(lerp(a, b, i / n), extra)); return R; };
    if (cover > 0) { const ex = bot.kind === 'leggings' || bot.tights ? 0.0015 : bot.kind === 'joggers' ? 0.011 : 0.007, R = seq(0, cover, Math.max(4, Math.round(cover * 22)), ex);
      if (bot.kind === 'joggers') { const L = R[R.length - 1]; L.rx -= 0.006; L.rz -= 0.006; }
      B.loft('bottom', R, 14); if (cover < 0.98) B.loft('bottom', [R[R.length - 1], ring(cover, 0.0005)], 14); }
    if (cover < 0.98) { const from = Math.max(0, cover - 0.04);
      if (sp.socks) { const sl = sp.socks.len ?? 0.84; B.loft('skin', seq(from, sl, Math.round((sl - from) * 20) + 3, 0), 14); const so = seq(sl, 1, 6, 0.0028); B.loft('sock', [ring(sl, 0.0003), so[0]], 14); B.loft('sock', so, 14); }
      else B.loft('skin', seq(from, 1, Math.round((1 - from) * 22) + 3, 0), 14); }
    // the shoe: an upper over a rounded last (u along it, heel to toe: toe cap, laces), a sole a size bigger
    const fl = s(P.foot[0]), fw = s(P.foot[1]), fh = s(P.foot[2]), back = s(P.footBack), cx = A.x;
    const shoeAt = (d) => { const zf = (d.z + 1) / 2, x = d.x * fw * 0.5 * (0.8 + 0.28 * Math.sin(zf * Math.PI * 0.9)) * (d.z > 0.5 ? 1 - (d.z - 0.5) * 0.45 : 1), y = s(0.014) + (d.y + 1) / 2 * fh * (d.z > 0.2 ? 1 - (d.z - 0.2) * 0.62 : 1);
      return V(cx + x, Math.max(s(0.014), y), -back + zf * fl); };
    B.blob('shoe', 9, 16, shoeAt, [[BI['foot' + S], 1]], (p, d) => [(d.z + 1) / 2, (d.y + 1) / 2]);
    B.blob('sole', 4, 16, (d) => V(cx + d.x * fw * 0.56 * (d.z > 0.45 ? 1 - (d.z - 0.45) * 0.55 : 1), (d.y + 1) / 2 * s(0.026), -back - s(0.006) + (d.z + 1) / 2 * (fl + s(0.014))), [[BI['foot' + S], 1]]);
  }
  // ---- a skirt: flared from the waistband over the tops of the legs
  if (bot.kind === 'skirt') { const R = [], len = s(bot.long || (kid ? 0.2 : 0.34)), of = bot.dress ? 'top' : 'bottom';      // (dress: the same cloth as her top)
    for (let i = 0; i <= 5; i++) { const f = i / 5, y = beltY - f * len, r = torsoRing(Math.max(0.02, fOf(y)), 0); R.push({ ...r, c: V(0, y, 0), rx: lerp(r.rx + 0.006, r.rx * (bot.dress ? 1.55 : 1.4) + 0.02, f), rz: lerp(r.rz + 0.006, r.rz * (bot.dress ? 1.95 : 1.45) + 0.02, f), bw: [[BI.hips, 1]], v: f }); }
    B.loft(of, [{ ...R[5], rx: R[5].rx - 0.012, rz: R[5].rz - 0.012, c: V(0, R[5].c.y + 0.012, 0) }, ...R.reverse()], NT, TU); }      // (from the hem up, as the rest of them is: from the waist down it was drawn inside out)
  hairGeometry(B, sp, HC, hr, headPt, s, kid);
  if (sp.hat) hatGeometry(B, sp, HC, hr, s);
  return B.geometry();
}

function hairGeometry(B, sp, HC, hr, headPt, s, kid) {
  const hs = (sp.hair && sp.hair.style) || 'short'; if (hs === 'bald') return;
  const thick = { buzz: 0.003, short: 0.009, pony: 0.007, bunches: 0.007, bob: 0.011, curly: 0.012, bun: 0.007, long: 0.009, afro: 0.03, wavy: 0.01 }[hs] ?? 0.008;
  // the hairline round the head: up at the forehead, round over the ears, low at the nape (d: direction from the head's middle)
  const fringe = hs === 'bob' || hs === 'long' || hs === 'pony' || hs === 'bunches', top = fringe ? (kid ? 0.42 : 0.47) : (kid ? 0.52 : 0.6);
  const line = (d) => { const fr = d.z, sideK = Math.abs(d.x);
    if (hs === 'bob' || hs === 'long') return fr > 0.55 ? top : -0.62;
    return fr > 0.5 ? lerp(0.06 - 0.06, top, smooth((fr - 0.5) / 0.35)) : fr > -0.3 ? 0.06 - sideK * 0.12 : -0.36; };
  const out = s(thick) * ((sp.hair && sp.hair.k) || 1), BW = [[BI.head, 1]];
  B.blob('hair', 22, 36, (d) => { const lim = line(d), p = headPt(d), n = p.clone().sub(HC).normalize();
    if (d.y < lim) return p.addScaledVector(n, -s(0.002) - s(0.02) * smooth((lim - d.y) / 0.12));      // (below the hairline the shell dives under the skin: a clean edge, no folds or gaps)
    const wob = hs === 'curly' || hs === 'afro' || hs === 'wavy' ? Math.sin(d.x * 31) * Math.sin(d.y * 27) * Math.sin(d.z * 29) * s(0.004) : Math.sin(d.x * 13 + d.z * 7) * s(0.0012);
    const edge = smooth((d.y - lim) / 0.12);      // (thin at the hairline, full thickness above it)
    return p.addScaledVector(n, (out + wob) * (0.35 + 0.65 * edge) + (hs === 'afro' ? s(0.03) * Math.max(0, d.y + 0.3) : 0)); }, BW, (p, d) => [Math.atan2(d.x, d.z) / 6.283 + 0.5, d.y]);
  if (hs === 'bob' || hs === 'long') {      // the curtain down the back and sides, open at the front (never over the face)
    const R = [], len = s(hs === 'long' ? 0.28 : 0.06) + hr[1] * 0.42;
    for (let i = 0; i <= 6; i++) { const f = i / 6, y = HC.y - hr[1] * 0.2 - f * len; R.push({ c: V(0, y, HC.z - hr[2] * 0.12), ...basis(V(0, -1, 0), V(0, 0, 1)), rx: hr[0] * (1.1 + f * 0.08) + out, rz: hr[2] * (0.96 - f * 0.2) + out, v: f, n: 2, bw: BW }); }
    B.loft('hair', R, 20, { arc: [Math.PI * 0.34, Math.PI * 1.66] });
    B.loft('hair', R.map(r => ({ ...r, rx: r.rx - s(0.006), rz: r.rz - s(0.006) })).reverse(), 20, { arc: [Math.PI * 0.34, Math.PI * 1.66] });      // (and its inside)
  }
  const tieC = sp.hair && sp.hair.tie != null;
  const tail = (at, dir, len, r0, bone) => { let p = at.clone(), d = dir.clone().normalize(); const R = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, rr = r0 * (1 - 0.6 * t) * (0.85 + 0.3 * Math.sin(t * Math.PI)); R.push({ c: p.clone(), ...basis(d, V(1, 0, 0)), rx: rr, rz: rr * 0.88, v: t, bw: [[BI[bone], 1]] }); p.addScaledVector(d, len / 8); d.add(V(0, -0.24, -0.03)).normalize(); }
    B.loft('hair', R, 10, { domeB: true, domeK: 0.7 });
    if (tieC) B.blob('hat', 5, 10, (q) => at.clone().addScaledVector(q, r0 * 1.32).addScaledVector(dir, -r0 * 0.3), [[BI[bone], 1]]); };
  if (hs === 'pony') tail(V(0, HC.y + hr[1] * 0.38, HC.z - hr[2] * 1.0), V(0, -0.15, -1), s(kid ? 0.15 : 0.22), s(kid ? 0.021 : 0.027), 'pony');
  if (hs === 'bunches') for (const sx of [1, -1]) tail(V(sx * hr[0] * 0.98, HC.y + hr[1] * 0.18, HC.z - hr[2] * 0.4), V(sx * 0.75, -0.5, -0.35), s(0.1), s(0.019), 'head');
  if (hs === 'bun') B.blob('hair', 8, 12, (d) => V(0, HC.y + hr[1] * 0.78, HC.z - hr[2] * 0.6).addScaledVector(d, s(0.042)), BW);
  if (hs === 'curly' || hs === 'afro') for (let i = 0; i < 40; i++) { const a = i * 2.399, y = 0.95 - (i / 40) * 1.3, rr = Math.sqrt(Math.max(0, 1 - y * y)), d = V(Math.sin(a) * rr, y, Math.cos(a) * rr); if (d.y < line(d) + 0.05 || (d.z > 0.55 && d.y < 0.55)) continue;
    const c = headPt(d.clone().normalize()).addScaledVector(d, out + s(hs === 'afro' ? 0.035 : 0.003)); B.blob('hair', 4, 6, (q) => c.clone().addScaledVector(q, s(hs === 'afro' ? 0.026 : 0.013)), BW); }
  // a beard over the jaw and chin, under the lips and up the cheeks to the sideburns; a moustache over the lip
  if (sp.beard) { const bt = s(sp.beard === 'stubble' ? 0.0012 : sp.beard === 'short' ? 0.005 : 0.011), mouthD = P_FRAC(sp);
    B.blob('hair', 18, 32, (d) => { const frontK = smooth((d.z - 0.55) / 0.3) * smooth((0.42 - Math.abs(d.x)) / 0.2), lim = lerp(-0.12, mouthD - 0.12, frontK), p = headPt(d), n = p.clone().sub(HC).normalize();
      const over = Math.max(d.y - lim, -0.3 - d.z);      // (above the beard's line, or round the back: under the skin)
      if (over > 0) return p.addScaledVector(n, -s(0.002) - s(0.02) * smooth(over / 0.12));
      return p.addScaledVector(n, bt * (0.3 + 0.7 * smooth(-over / 0.1)) * (d.y < -0.75 ? 1.5 : 1)); }, BW);
    if (sp.beard !== 'stubble') { const m = headPt(V(0, mouthD + 0.15, 0.95).normalize()); B.blob('hair', 4, 12, (q) => m.clone().add(V(q.x * hr[0] * 0.42, q.y * s(0.005), q.z * s(0.005) + s(0.003))), BW); } }
}
const P_FRAC = (sp) => PROP[sp.kind].mouth / PROP[sp.kind].hR[1];      // (the mouth's height on the head, as a fraction of its half height)
function hatGeometry(B, sp, HC, hr, s) {
  const BW = [[BI.head, 1]];
  if (sp.hat === 'cap') {      // a baseball cap: the six-panel crown (a dome over the hair), a button, the peak out front
    B.blob('hat', 9, 22, (d) => { const dd = d.clone(); if (dd.y < 0.1) dd.y = 0.1; dd.normalize(); return V(dd.x * (hr[0] + s(0.016)), (dd.y - 0.1) * hr[1] * 1.02 + hr[1] * 0.12, dd.z * (hr[2] + s(0.014))).add(HC); }, BW);
    B.blob('hat', 4, 8, (d) => V(0, hr[1] * 1.04, 0).add(HC).addScaledVector(d, s(0.007)), BW);
    B.blob('hat', 3, 20, (d) => { const a = Math.atan2(d.x, d.z), w = Math.max(0, Math.cos(a)); if (w < 0.2) return V(d.x * (hr[0] + s(0.01)) * 0.98, hr[1] * 0.14, d.z * (hr[2] + s(0.01)) * 0.98).add(HC);
      return V(d.x * (hr[0] + s(0.012)) * (1 - 0.15 * w), hr[1] * 0.13 + d.y * s(0.004) - w * w * s(0.016), d.z * (hr[2] + s(0.012)) + w * s(0.07)).add(HC); }, BW);
  } else if (sp.hat === 'beanie') {
    B.blob('hat', 9, 22, (d) => { const dd = d.clone(); if (dd.y < 0.18) dd.y = 0.18; dd.normalize(); return V(dd.x * (hr[0] + s(0.013)), dd.y * (hr[1] + s(0.028)), dd.z * (hr[2] + s(0.013))).add(HC); }, BW);
  }
}

// ---------------------------------------------------------------- pictures and materials
const tex = (key, w, h, draw) => { if (TEX.has(key)) return TEX.get(key); const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX.set(key, t); return t; };
const css = (c) => '#' + new THREE.Color(c).getHexString();
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const tile = (key, draw) => { const t = tex(key, 64, 64, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const weave = () => tile('weave', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = 234 + ((x * 7 + y * 13) % 17) - ((x + y) % 4 === 0 ? 12 : 0); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); } });
const denim = () => tile('denim', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = -h; i < w; i += 3) { g.strokeStyle = `rgba(0,0,0,${0.08 + (i % 7 === 0 ? 0.06 : 0)})`; g.lineWidth = 1; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); } });
const strands = () => { const t = tile('strands', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const x = (i * 37) % w, y = (i * 53) % h; g.strokeStyle = i % 7 ? `rgba(0,0,0,${0.08 + (i % 5) * 0.03})` : 'rgba(255,255,255,0.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 1.2, y + 8, x + 0.4, y + 16); g.stroke(); } }); t.repeat.set(6, 3); return t; };
const eyeTex = (iris) => tex('eye|' + iris, 64, 64, (g, w, h) => { g.fillStyle = '#f2efe9'; g.fillRect(0, 0, w, h); const c = w / 2;
  const ir = g.createRadialGradient(c, c, 2, c, c, 19); ir.addColorStop(0, shade(iris, 0.6)); ir.addColorStop(0.55, css(iris)); ir.addColorStop(0.92, shade(iris, 0.75)); ir.addColorStop(1, '#2a1a10');
  g.fillStyle = ir; g.beginPath(); g.arc(c, c, 19, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; for (let a = 0; a < 6.28; a += 0.35) { g.beginPath(); g.moveTo(c + Math.cos(a) * 8, c + Math.sin(a) * 8); g.lineTo(c + Math.cos(a) * 17, c + Math.sin(a) * 17); g.stroke(); }
  g.fillStyle = '#080808'; g.beginPath(); g.arc(c, c, 8.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(c - 6, c - 7, 3.2, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(c + 5, c + 5, 1.6, 0, 7); g.fill(); });
// the face: skin tone with the features painted where the head's wrap puts them (u round the head, the front at
// 0.5; v from the bottom, 0.5 the head's middle, 2.2 half-heights tall)
function faceTex(sp) {
  const kid = sp.kind === 'kid', P = PROP[sp.kind], key = `face|${sp.kind}|${sp.skin}|${sp.lips || ''}|${sp.cheeks || ''}|${sp.brows ?? ''}|${sp.beard || ''}|${sp.hair && sp.hair.color}|${sp.makeup || ''}`;
  return tex(key, 256, 256, (g, w, h) => {
    const sk = new THREE.Color(sp.skin); g.fillStyle = css(sp.skin); g.fillRect(0, 0, w, h);
    const angOf = (x, y) => { const d = V(x / P.hR[0], y / P.hR[1], 0); d.z = Math.sqrt(Math.max(0.05, 1 - d.x * d.x - d.y * d.y)); return Math.atan2(d.x * P.hR[0], d.z * P.hR[2] * 0.97); };
    const U = (ang) => (0.5 + ang / (Math.PI * 2)) * w, Y = (f) => (1 - (0.5 + f / 2.2)) * h;
    const ex = angOf(P.eye[0], P.eye[1]), ey = P.eye[1] / P.hR[1], my = P.mouth / P.hR[1], ny = P.nose[1] / P.hR[1];
    const rgba = (k, a) => `rgba(${Math.round(sk.r * 255 * k)},${Math.round(sk.g * 255 * k)},${Math.round(sk.b * 255 * k)},${a})`;
    const blob = (x, y, rx, ry, col) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); };
    for (const sx of [-1, 1]) { blob(U(sx * ex), Y(ey + 0.03), 15, 9, rgba(0.78, 0.45)); blob(U(sx * (ex + 0.18)), Y(ny - 0.05), 20, 13, sp.cheeks ? css(sp.cheeks) + '66' : rgba(0.92, 0.2)); }
    blob(U(0), Y(my - 0.12), 22, 8, rgba(0.86, 0.3)); blob(U(0), Y(ny + 0.08), 6, 22, rgba(1.08, 0.25));
    const browC = sp.brows ?? (sp.hair && sp.hair.color != null ? sp.hair.color : 0x3a2618); g.strokeStyle = css(browC); g.lineCap = 'round';
    for (const sx of [-1, 1]) { g.lineWidth = kid ? 3.2 : 4.6; g.beginPath(); g.moveTo(U(sx * (ex - 0.16)), Y(ey + 0.25)); g.quadraticCurveTo(U(sx * (ex + 0.02)), Y(ey + 0.33), U(sx * (ex + 0.2)), Y(ey + 0.24)); g.stroke(); }
    g.strokeStyle = rgba(0.7, 0.5); g.lineWidth = 1.2; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(U(sx * (ex - 0.1)), Y(ey - 0.12)); g.quadraticCurveTo(U(sx * ex), Y(ey - 0.16), U(sx * (ex + 0.12)), Y(ey - 0.11)); g.stroke(); }
    if (sp.makeup) for (const sx of [-1, 1]) blob(U(sx * ex), Y(ey + 0.1), 12, 5, css(sp.makeup) + '55');
    g.fillStyle = rgba(0.5, 0.85); for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(U(sx * 0.07), Y(ny - 0.04), 2.6, 1.6, 0, 0, 7); g.fill(); }
    const lip = sp.lips ? css(sp.lips) : '#' + new THREE.Color(sp.skin).lerp(new THREE.Color(0xa84646), 0.42).getHexString(), mw = kid ? 0.2 : 0.24;
    g.fillStyle = lip; g.beginPath(); g.moveTo(U(-mw), Y(my)); g.quadraticCurveTo(U(-mw * 0.4), Y(my + 0.075), U(0), Y(my + 0.05)); g.quadraticCurveTo(U(mw * 0.4), Y(my + 0.075), U(mw), Y(my));
    g.quadraticCurveTo(U(0), Y(my - (kid ? 0.1 : 0.085)), U(-mw), Y(my)); g.fill();
    g.strokeStyle = 'rgba(70,25,25,0.85)'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(U(-mw), Y(my + (kid ? 0.02 : 0))); g.quadraticCurveTo(U(0), Y(my - (kid ? 0.045 : 0.012)), U(mw), Y(my + (kid ? 0.02 : 0))); g.stroke();
    if (sp.beard) { g.fillStyle = css(sp.hair && sp.hair.color != null ? sp.hair.color : 0x2a1a10) + '2a'; g.fillRect(0, Y(-0.3), w, h); }
    g.fillStyle = css(sp.skin); g.fillRect(0, h - 22, 22, 22); g.fillStyle = '#1a120c'; g.fillRect(w - 22, h - 22, 22, 22);      // (UV_SKIN, UV_LASH)
  });
}
function topTex(sp) {
  const t = sp.top || {}; if (!t.print && t.trim == null) return null;
  return tex(`top|${t.color}|${t.trim}|${t.printKey || ''}`, 512, 256, (g, w, h) => { g.fillStyle = css(t.color); g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.45; for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) g.drawImage(weave().image, x, y); g.globalAlpha = 1;
    g.globalCompositeOperation = 'multiply'; g.fillStyle = css(t.color); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    if (t.trim != null) { g.fillStyle = css(t.trim); g.fillRect(0, 0, w, 7); g.fillRect(0, h - 9, w, 9); }
    if (t.print) t.print(g, w, h);      // (u 0.5 the middle of the chest, 0 / 1 the middle of the back; v 0 the crotch .. 1 the neck)
  });
}
const shoeTex = (Sh) => tex('shoe|' + Sh.color + '|' + (Sh.lace ?? '') + '|' + (Sh.stripe ?? ''), 64, 64, (g, w, h) => { g.fillStyle = css(Sh.color); g.fillRect(0, 0, w, h);
  g.fillStyle = shade(Sh.color, 0.88); g.fillRect(w * 0.76, 0, w * 0.24, h); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(w * 0.76, 0); g.lineTo(w * 0.76, h); g.moveTo(w * 0.14, 0); g.lineTo(w * 0.14, h); g.stroke(); g.setLineDash([]);
  g.fillStyle = css(Sh.lace ?? 0xffffff); for (let i = 0; i < 4; i++) g.fillRect(w * (0.44 + i * 0.07), h * 0.8, 3, h * 0.2);
  if (Sh.stripe != null) { g.fillStyle = css(Sh.stripe); g.beginPath(); g.moveTo(w * 0.28, h * 0.22); g.lineTo(w * 0.6, h * 0.72); g.lineTo(w * 0.67, h * 0.64); g.lineTo(w * 0.35, h * 0.16); g.fill(); } });
const mat = (key, make) => { let m = MAT.get(key); if (!m) { m = make(); MAT.set(key, m); } return m; };
const em = (c, k) => new THREE.Color(c).multiplyScalar(k);
function mats(sp) {
  const T = sp.top || { color: 0xffffff }, tt = topTex(sp), Bt = sp.bottom || { color: 0x2a3a5a }, Sh = sp.shoes || { color: 0xf2f2f2, sole: 0xffffff }, hc = sp.hair ? sp.hair.color : 0x2a1a10;
  const ft = faceTex(sp), hatC = sp.hatColor ?? (sp.hair && sp.hair.tie) ?? 0x1d2b5a;
  return [
    mat('skin|' + sp.skin, () => new THREE.MeshLambertMaterial({ color: sp.skin, emissive: em(sp.skin, 0.14) })),
    mat('face|' + ft.uuid, () => new THREE.MeshLambertMaterial({ map: ft, emissive: em(sp.skin, 0.14) })),
    mat('top|' + (tt ? tt.uuid : T.color), () => new THREE.MeshLambertMaterial(tt ? { map: tt, emissive: em(T.color, 0.1) } : { map: weave(), color: T.color, emissive: em(T.color, 0.1) })),
    mat('bot|' + Bt.color + '|' + Bt.kind, () => new THREE.MeshLambertMaterial({ map: Bt.kind === 'jeans' ? denim() : weave(), color: Bt.color, emissive: em(Bt.color, 0.1) })),
    mat('shoe|' + shoeTex(Sh).uuid, () => new THREE.MeshLambertMaterial({ map: shoeTex(Sh), emissive: em(Sh.color, 0.1) })),
    mat('sole|' + (Sh.sole ?? 0xffffff), () => new THREE.MeshLambertMaterial({ color: Sh.sole ?? 0xffffff, emissive: em(Sh.sole ?? 0xffffff, 0.12) })),
    mat('hair|' + hc, () => new THREE.MeshLambertMaterial({ map: strands(), color: hc, emissive: em(hc, 0.12) })),
    mat('eyes|' + (sp.eyes ?? 0x5a3a22), () => new THREE.MeshPhongMaterial({ map: eyeTex(sp.eyes ?? 0x5a3a22), shininess: 90, specular: 0x777777 })),
    mat('hat|' + hatC, () => new THREE.MeshLambertMaterial({ map: weave(), color: hatC, emissive: em(hatC, 0.12) })),
    mat('sock|' + (sp.socks ? sp.socks.color : 0xffffff), () => new THREE.MeshLambertMaterial({ map: weave(), color: sp.socks ? sp.socks.color : 0xffffff, emissive: em(sp.socks ? sp.socks.color : 0xffffff, 0.1) })),
  ];
}

// ---------------------------------------------------------------- one person
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3();
const keyOf = (sp) => JSON.stringify([sp.kind, +sp.h.toFixed(3), sp.girth || 1, sp.top && [sp.top.sleeves, !!sp.top.loose, !!sp.top.tucked, sp.top.collar], sp.bottom && [sp.bottom.kind, !!sp.bottom.tights, sp.bottom.len], sp.hair && [sp.hair.style, sp.hair.k, sp.hair.tie != null], sp.beard, sp.hat, sp.hands, sp.socks && sp.socks.len]);
export function folkGeometry(sp) { const k = keyOf(sp); let g = GEO.get(k); if (!g) { g = bodyGeometry(sp); GEO.set(k, g); } return g; }
export function folk(spec) {
  const sp = { kind: 'adult', h: 1.75, girth: 1, skin: 0xe0b090, hands: 'relaxed', ...spec };
  const geo = folkGeometry(sp), P = PROP[sp.kind], J = joints(P, sp.h / P.base, sp.girth || 1);
  const bones = BONES.map(n => { const b = new THREE.Bone(); b.name = n; return b; });
  bones.forEach((b, i) => { const n = BONES[i], par = PARENT[n]; b.position.copy(J[n]); if (par) { b.position.sub(J[par]); bones[BI[par]].add(b); } });
  const mesh = new THREE.SkinnedMesh(geo, mats(sp)); mesh.name = 'folk'; mesh.frustumCulled = false; mesh.castShadow = true;
  const g = new THREE.Group(); g.add(mesh); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  const F = new Folk(g, mesh, bones, J, sp); g.userData.folk = F; F.stand().done(); return g;
}
const SEG = { armL: 'foreL', foreL: 'handL', armR: 'foreR', foreR: 'handR', thighL: 'shinL', shinL: 'footL', thighR: 'shinR', shinR: 'footR' };
class Folk {
  constructor(g, mesh, bones, J, sp) { this.g = g; this.mesh = mesh; this.b = Object.fromEntries(bones.map(b => [b.name, b])); this.J = J; this.sp = sp; this.k = sp.h / PROP[sp.kind].base;
    this.len = { arm: J.armL.distanceTo(J.foreL), fore: J.foreL.distanceTo(J.handL), thigh: J.thighL.distanceTo(J.shinL), shin: J.shinL.distanceTo(J.footL), hand: PROP[sp.kind].hand * this.k };
    this.dir = {}; for (const n in SEG) this.dir[n] = J[SEG[n]].clone().sub(J[n]).normalize(); this.dir.handL = this.dir.foreL.clone(); this.dir.handR = this.dir.foreR.clone(); this.dir.footL = V(0, 0, 1); this.dir.footR = V(0, 0, 1); }
  reset() { for (const n in this.b) this.b[n].quaternion.identity(); this.b.root.position.set(0, 0, 0); return this; }
  // a bone's parent's rotation in the person's own frame (pose from the hips outwards and it's always up to date)
  acc(n, out) { out.identity(); const chain = []; let p = PARENT[n]; while (p && p !== 'root') { chain.push(p); p = PARENT[p]; } for (let i = chain.length - 1; i >= 0; i--) out.multiply(this.b[chain[i]].quaternion); return out; }
  turn(n, x = 0, y = 0, z = 0) { this.b[n].quaternion.setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); return this; }
  // a limb's segment pointed along d (the person's own frame)
  aim(n, d) { const want = _v.set(d[0], d[1], d[2]).normalize(); this.acc(n, _q); want.applyQuaternion(_q2.copy(_q).invert()); this.b[n].quaternion.setFromUnitVectors(this.dir[n], want); return this; }
  // where a joint is now (the person's own frame)
  at(n, out = new THREE.Vector3()) { const chain = []; let p = n; while (p && p !== 'root') { chain.push(p); p = PARENT[p]; } const q = new THREE.Quaternion(); out.copy(this.b.root.position);
    for (let i = chain.length - 1; i >= 0; i--) { const b = this.b[chain[i]]; out.add(_v.copy(b.position).applyQuaternion(q)); q.multiply(b.quaternion); } return out; }
  toLocal(w) { this.g.updateMatrixWorld(true); return this.g.worldToLocal(w.clone()); }
  toWorld(l) { this.g.updateMatrixWorld(true); return this.g.localToWorld(l.clone()); }
  // two bones: the wrist (ankle) on a point, the elbow (knee) bent towards hint (own frame); returns where it got to
  reach(upper, lower, target, hint, local = false) {
    const T = local ? target.clone() : this.toLocal(target), A = this.at(upper), arm = upper.startsWith('arm'), L1 = this.len[arm ? 'arm' : 'thigh'], L2 = this.len[arm ? 'fore' : 'shin'];
    const to = T.clone().sub(A), D = THREE.MathUtils.clamp(to.length(), Math.abs(L1 - L2) + 0.01, L1 + L2 - 0.002); to.normalize();
    const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), perp = V(...hint); perp.addScaledVector(to, -perp.dot(to)); if (perp.lengthSq() < 1e-6) perp.set(0, 0, 1); perp.normalize();
    const E = A.clone().addScaledVector(to, a).addScaledVector(perp, h), W = A.clone().addScaledVector(to, D);
    this.aim(upper, E.clone().sub(A).toArray()); this.aim(lower, W.clone().sub(E).toArray()); return W;
  }
  reachArm(S, target, hint, local) { const sx = S === 'L' ? 1 : -1; return this.reach('arm' + S, 'fore' + S, target, hint || [sx * 0.7, -0.5, -0.4], local); }
  reachLeg(S, target, hint, local) { return this.reach('thigh' + S, 'shin' + S, target, hint || [0, 0, 1], local); }
  // the head (and the neck a little) turned to look at a point in the world, as far as a neck goes
  lookAt(w, k = 1) { const d = this.toLocal(w).sub(this.at('head')), yaw = THREE.MathUtils.clamp(Math.atan2(d.x, d.z), -1.15, 1.15) * k, pit = THREE.MathUtils.clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.75, 0.65) * k;
    const cq = this.acc('neck', new THREE.Quaternion()).invert(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pit * 0.35, yaw * 0.4, 0, 'YXZ')).premultiply(cq);
    this.b.neck.quaternion.copy(q); this.b.head.quaternion.setFromEuler(new THREE.Euler(pit * 0.65, yaw * 0.6, 0, 'YXZ')); return this; }
  // a walk (amp 1) or run (amp ~1.6) cycle at phase ph (0..1, one full stride): legs swing, the knee folds through the
  // swing, the foot rolls heel to toe, the arms swing the other way, the hips and shoulders counter-turn; the body's
  // bob (metres) is returned and applied
  walk(ph, amp = 1, arms = true) { const TAU = Math.PI * 2, run = Math.max(0, amp - 1);
    for (const [S, sx, o] of [['L', 1, 0], ['R', -1, 0.5]]) { const q = ((ph + o) % 1 + 1) % 1, sw = Math.cos(q * TAU), swingK = q > 0.5 ? Math.sin((q - 0.5) * 2 * Math.PI) : 0;
      const th = (0.4 + 0.18 * run) * amp * sw * 0.9, kn = 0.12 + swingK * (1.0 + 0.6 * run) + (q < 0.5 ? Math.sin(q * 2 * Math.PI) * 0.12 : 0);
      this.aim('thigh' + S, [sx * 0.025, -Math.cos(th), Math.sin(th)]); this.aim('shin' + S, [sx * 0.02, -Math.cos(th - kn), Math.sin(th - kn)]);
      this.turn('foot' + S, q < 0.1 ? -0.22 * (1 - q / 0.1) : q > 0.36 && q < 0.56 ? 0.42 * Math.sin((q - 0.36) / 0.2 * Math.PI) : 0, 0, 0);
      if (arms) { const as = -sw * (0.32 + 0.25 * run) * amp; this.aim('arm' + S, [sx * 0.1, -Math.cos(as), Math.sin(as)]); const el = 0.3 + 0.9 * run + Math.max(0, as) * 0.6; this.aim('fore' + S, [sx * 0.07, -Math.cos(as + el), Math.sin(as + el)]); } }
    this.turn('hips', 0, Math.cos(ph * TAU) * 0.08 * amp, 0); this.turn('spine', 0.03 * run, 0, 0); this.turn('chest', 0.05 * amp * (run ? 1.5 : 1), -Math.cos(ph * TAU) * 0.11 * amp, 0);
    let bob = (Math.cos(ph * TAU * 2) * 0.5 + 0.5) * (0.016 + 0.03 * run) * this.k - 0.012 * this.k * amp; this.b.root.position.y = 0;
    bob = Math.max(bob, -Math.min(this.sole('L'), this.sole('R'))); this.b.root.position.y = bob; return bob; }      // (no heel or toe through the floor)
  // the bottom of a foot's sole, its lowest point (heel or toe), in the person's own frame
  sole(S) { const A = this.at('foot' + S), q = this.acc('foot' + S, new THREE.Quaternion()).multiply(this.b['foot' + S].quaternion), J = this.J['foot' + S], P = PROP[this.sp.kind], k = this.k;
    const zh = -k * (P.footBack + 0.006) - J.z, zt = zh + k * (P.foot[0] + 0.014);
    return A.y + Math.min(_v.set(0, -J.y, zh).applyQuaternion(q).y, _v.set(0, -J.y, zt).applyQuaternion(q).y); }
  // stood, arms hanging naturally (the elbows soft)
  stand() { this.reset(); for (const [S, sx] of [['L', 1], ['R', -1]]) { this.aim('arm' + S, [sx * 0.1, -1, -0.02]); this.aim('fore' + S, [sx * 0.05, -1, 0.15]); } return this; }
  done() { this.g.updateMatrixWorld(true); return this; }
  // the middle of a hand's palm in the world (what it holds goes here)
  palm(S, out = new THREE.Vector3()) { this.g.updateMatrixWorld(true); const h = this.b['hand' + S]; return out.copy(this.dir['hand' + S]).multiplyScalar(this.len.hand * 0.4).applyMatrix4(h.matrixWorld); }
}
export const folkStats = () => ({ geometries: GEO.size, materials: MAT.size, pictures: TEX.size });
