// THE SKIN OF YOUR OWN ARMS, CLOSE UP (first person only; js/fparms.js puts it on). A person's picture is made to be seen from
// a few metres off: one dot of it is a millimetre of arm, so held at arm's length it looked like wax. This adds what a real
// forearm and hand have, drawn over their own picture and never in its place: pores and the fine creases, blotchy colour,
// hairs, veins and sinews, knuckle and palm lines, nails, and the soft shine of skin. Nobody's shape is changed: it's all
// in how the light falls. Two small pictures made here as the game loads (nothing to download), shared by everybody.
//   SHEET   6cm of skin, repeating: r,g the slope of the fine creases, b the blotches, a the hairs
//   MAP     an arm laid flat, elbow to knuckles, its back above and its inside below: r,g slope, b veins, a lines
// The skin is lit the same on both its faces: where it folds over at a bend (the thumb's root, the elbow) its other side
// showed as a dark wedge and a dashed dark line (docs/arms/NOTES.md).
import * as THREE from 'three';

const N = 512, TILE = 0.06;
// each person: hair (0 none .. 1 thick) and its colour, veins and sinews, how lined their skin is. (Everybody's own colour,
// tattoos, watch and bands are their picture's)
const OWN = {
  ronnie: { hair: 0.75, col: 0x3c281a, vein: 0.75, line: 1.1 }, tommy: { check: [20, 0.019], hair: 0.6, col: 0x6a4a2c, vein: 0.75, line: 0.95 }, chloe: { hair: 0.08, col: 0x9a7850, vein: 0.35, line: 0.65 },
  lewis: { hair: 0.8, col: 0x2e2018, vein: 1, line: 1 }, harry: { hair: 1, col: 0x1e1612, vein: 0.7, line: 1 }, aidan: { hair: 0.8, col: 0x241a14, vein: 0.7, line: 0.9 }, noah: { hair: 0.5, col: 0x8a6a42, vein: 0.5, line: 0.9 },
  oliver: { hair: 0.75, col: 0x5a3c26, vein: 0.5, line: 0.95 }, dylan: { hair: 0.65, col: 0x3a281a, vein: 0.9, line: 1 }, connor: { hair: 0.7, col: 0x3e2a1c, vein: 0.5, line: 0.9 }, ethan: { hair: 0.9, col: 0x201814, vein: 0.6, line: 0.9 },
  ian: { hair: 0.7, col: 0xb4aca0, vein: 1.15, line: 1.45 }, alfie: { hair: 0.8, col: 0x35261a, vein: 0.85, line: 1 }, aidanw: { hair: 0.65, col: 0x7a4c2a, vein: 0.5, line: 0.95 }, joe: { hair: 0.6, col: 0x4a3626, vein: 0.85, line: 0.9 }, ben: { check: [-1, 1], hair: 0.65, col: 0x8a5a34, vein: 1, line: 1.1 },
};
const DEF = { hair: 0.55, col: 0x5a4028, vein: 0.75, line: 0.9 };

// ---------------------------------------------------------------- the two pictures
const rnd = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// (cells, repeating: how far each dot is from the line between its two nearest middles)
function* cells(H, n, amp, seed, sx = 1) {
  const r = rnd(seed), nx = Math.round(n * sx), P = new Float32Array(nx * n * 2); for (let i = 0; i < P.length; i++) P[i] = r();
  for (let y = 0; y < N; y++) { const fy = y / N * n, cy = Math.floor(fy);
    for (let x = 0; x < N; x++) { const fx = x / N * nx, cx = Math.floor(fx); let a = 9, b = 9;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = (((cy + j + n) % n) * nx + (cx + i + nx) % nx) * 2, dx = cx + i + P[k] - fx, dy = cy + j + P[k + 1] - fy, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      H[y * N + x] += amp * Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) * 2.6); }
    if (y % 24 === 23) yield; }
}
function* blotch(C, n, amp, seed) {      // (soft patches, repeating)
  const r = rnd(seed), G = new Float32Array(n * n); for (let i = 0; i < G.length; i++) G[i] = r() * 2 - 1; const s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) { const fy = y / N * n, iy = Math.floor(fy), ty = s(fy - iy), a = iy * n, b = (iy + 1) % n * n;
    for (let x = 0; x < N; x++) { const fx = x / N * n, ix = Math.floor(fx), tx = s(fx - ix), x1 = (ix + 1) % n; C[y * N + x] += amp * ((G[a + ix] * (1 - tx) + G[a + x1] * tx) * (1 - ty) + (G[b + ix] * (1 - tx) + G[b + x1] * tx) * ty); }
    if (y % 48 === 47) yield; }
}
const tex = (D, wrap) => { const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = wrap; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
const b8 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
function* makeSheet() {
  const H = new Float32Array(N * N), C = new Float32Array(N * N), A = new Float32Array(N * N), r = rnd(11);
  yield* cells(H, 40, 0.62, 3, 0.72); yield* cells(H, 88, 0.3, 5);
  yield* blotch(C, 5, 0.42, 21); yield* blotch(C, 9, 0.2, 22); yield* blotch(C, 41, 0.2, 23);
  const dot = (x, y, w, h, k) => { for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) { const q = k * Math.exp(-(i * i + j * j) / (w * w)), o = ((Math.round(y) + j + N) % N) * N + (Math.round(x) + i + N) % N; H[o] -= q * h; C[o] -= q * 0.55; } };
  for (let i = 0; i < 900; i++) dot(r() * N, r() * N, 1.1 + r() * 0.5, 0.75, 0.5 + r() * 0.5);      // (pores)
  yield;
  // hairs: thin, a little curved, lying down the arm (x) and a touch across it, each from its own pore
  for (let i = 0; i < 150; i++) { let x = r() * N, y = r() * N, a = -0.35 + (r() - 0.5) * 0.75; const L = 65 + r() * 85, c = (r() - 0.5) * 0.011, w = 0.68 + r() * 0.34; dot(x, y, 1.5, 0.8, 1);
    for (let s = 0; s < L; s += 0.5) { const f = s / L, k = (1 - f * f) * (0.75 + 0.25 * f), ww = w * (1 - 0.55 * f), ix = Math.floor(x), iy = Math.floor(y);
      for (let j = -1; j < 3; j++) for (let q = -1; q < 3; q++) { const dx = ix + q - x, dy = iy + j - y, v = k * Math.exp(-(dx * dx + dy * dy) / (ww * ww)), o = ((iy + j + N) % N) * N + (ix + q + N) % N; if (v > A[o]) A[o] = v; }
      x = (x + Math.cos(a) * 0.5 + N) % N; y = (y + Math.sin(a) * 0.5 + N) % N; a += c * 0.5; }
    if (i % 24 === 23) yield; }
  const D = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) { const u = ((y + N - 1) % N) * N, d = ((y + 1) % N) * N, w = y * N; for (let x = 0; x < N; x++) { const o = w + x, l = w + (x + N - 1) % N, q = w + (x + 1) % N; D[o * 4] = b8(0.5 + (H[q] - H[l]) * 0.5); D[o * 4 + 1] = b8(0.5 + (H[d + x] - H[u + x]) * 0.5); D[o * 4 + 2] = b8(0.5 + C[o] * 0.5); D[o * 4 + 3] = b8(A[o]); } if (y % 64 === 63) yield; }
  return tex(D, THREE.RepeatWrapping);
}
// the arm laid flat. across: 1 the thumb's side .. -1 the little finger's. along: 0 elbow, 0.5 wrist, 1 knuckles
const PX = (u) => u < 0.5 ? 0.24 / (N / 2) : 0.095 / (N / 2), PY = 0.088 / (N / 2);      // (metres a dot)
function* makeMap() {
  const H = new Float32Array(N * N), V = new Float32Array(N * N), K = new Float32Array(N * N), r = rnd(7);
  // (a soft line through points [along, across], w and h in millimetres, smooth between them; a: how far in and out it fades)
  const line = (back, P, w, h, vein, dark, fade = 0.15, wob = 0) => {
    const at = (i) => P[Math.max(0, Math.min(P.length - 1, i))], n = P.length - 1, T = N * 1.6, ph = r() * 9; let last = null;
    for (let s = 0; s <= T; s++) { const t = s / T * n, i = Math.min(n - 1, Math.floor(t)), f = t - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), cr = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f);
      const u = cr(0), v = cr(1) + wob * (Math.sin(s * 0.021 + ph) + 0.6 * Math.sin(s * 0.051 + ph * 2)); const px = u * N, py = (back ? 0 : N / 2) + (v * 0.5 + 0.5) * N / 2; if (last && Math.hypot(px - last[0], py - last[1]) < 0.7) continue; last = [px, py];
      const e = fade ? Math.min(1, s / T / fade, (1 - s / T) / fade) : 1, k = e * e * (3 - 2 * e), W = w / 1000, sx = PX(u), rx = Math.ceil(W * 2.2 / sx), ry = Math.ceil(W * 2.2 / PY), y0 = back ? 0 : N / 2, y1 = y0 + N / 2 - 1;
      for (let j = -ry; j <= ry; j++) { const y = Math.round(py) + j; if (y < y0 || y > y1) continue; for (let q = -rx; q <= rx; q++) { const x = Math.round(px) + q; if (x < 0 || x >= N) continue; const dx = (x - px) * sx, dy = (y - py) * PY, g = k * Math.exp(-(dx * dx + dy * dy) / (W * W)), o = y * N + x;
        const hv = g * h; if (h > 0 ? hv > L1[o] : hv < L1[o]) L1[o] = hv; if (g * vein > V[o]) V[o] = g * vein; if (g * dark > K[o]) K[o] = g * dark; } } } };
  const L1 = new Float32Array(N * N), put = () => { for (let i = 0; i < L1.length; i++) { H[i] += L1[i]; L1[i] = 0; } };
  const bump = (back, u, v, w, h) => { const px = u * N, py = (back ? 0 : N / 2) + (v * 0.5 + 0.5) * N / 2, W = w / 1000; for (let y = back ? 0 : N / 2, e = y + N / 2; y < e; y++) for (let x = 0; x < N; x++) { const dx = (x - px) * PX(x / N), dy = (y - py) * PY; H[y * N + x] += h * Math.exp(-(dx * dx + dy * dy) / (W * W)); } };
  // the back: the muscle down the thumb's side and the groove beside it, the wrist's knob, the sinews to each knuckle
  line(true, [[0, 0.1], [0.2, 0.25], [0.4, 0.42]], 11, -1.3, 0, 0, 0.3); put(); line(true, [[0.05, -0.55], [0.25, -0.35], [0.45, -0.2]], 9, -0.9, 0, 0, 0.3); put(); yield;
  bump(true, 0.478, -0.6, 9, 2.2); yield;
  for (const [v0, v1, h] of [[0.16, 0.66, 0.6], [0.06, 0.22, 0.7], [-0.04, -0.22, 0.6], [-0.12, -0.62, 0.45]]) { line(true, [[0.58, v0], [0.75, v0 + (v1 - v0) * 0.55], [0.985, v1]], 2.6, h, 0, 0, 0.35); yield; }
  line(true, [[0.46, 0.42], [0.56, 0.62], [0.68, 0.92]], 2.8, 0.7, 0, 0, 0.3); put();
  for (const v of [0.66, 0.22, -0.22, -0.62]) bump(true, 0.985, v, 6.5, 1.9); for (const v of [0.44, 0, -0.42]) bump(true, 0.95, v, 5, -1.1); yield;
  // its veins: the arch across the back of the hand, up over the wrist, and down the forearm
  for (const [P, w, h] of [[[[0.93, 0.44], [0.84, 0.36], [0.76, 0.2], [0.72, -0.1], [0.76, -0.38], [0.9, -0.42]], 1.9, 0.8], [[[0.93, 0], [0.84, 0.03], [0.74, -0.02]], 1.7, 0.7], [[[0.76, 0.25], [0.66, 0.5], [0.52, 0.62], [0.38, 0.66], [0.22, 0.6], [0.02, 0.72]], 2.1, 0.85], [[[0.74, -0.25], [0.62, -0.42], [0.5, -0.3], [0.36, -0.42], [0.2, -0.62], [0.05, -0.8]], 1.9, 0.75], [[[0.4, 0.64], [0.3, 0.3], [0.17, 0.12], [0.06, 0.2]], 1.7, 0.6], [[[0.36, -0.42], [0.27, -0.12], [0.18, 0.1]], 1.5, 0.5], [[[0.62, 0.55], [0.6, 0.1], [0.63, -0.4]], 1.4, 0.45], [[[0.22, 0.6], [0.12, 0.9]], 1.6, 0.5]]) { line(true, P, w * 1.15, h * 0.55, 1, 0, 0.14, 0.028); yield; }
  put();
  for (const [u, k] of [[0.487, 0.6], [0.505, 0.8], [0.522, 0.6]]) line(true, [[u + 0.006, -0.85], [u - 0.003, 0], [u + 0.008, 0.8]], 0.9, -0.3 * k, 0, 0.35 * k, 0.25, 0.01); put(); yield;
  // the inside: two sinews to the wrist, veins lying deeper, the wrist's creases, the palm's three lines and its small ones
  line(false, [[0.28, 0.02], [0.4, 0.04], [0.5, 0.06]], 2.6, 0.85, 0, 0, 0.3); line(false, [[0.26, 0.3], [0.4, 0.27], [0.5, 0.3]], 3, 0.8, 0, 0, 0.3); line(false, [[0.36, -0.55], [0.5, -0.6]], 2.8, 0.45, 0, 0, 0.3); put(); yield;
  for (const [P, w, h, k] of [[[[0.5, 0.45], [0.4, 0.52], [0.26, 0.36], [0.12, 0.42], [0, 0.2]], 2.2, 0.5, 1], [[[0.49, -0.1], [0.38, -0.18], [0.25, 0.02], [0.12, -0.12], [0, -0.3]], 2, 0.4, 0.9], [[[0.26, 0.36], [0.17, 0.12], [0.1, -0.1]], 1.7, 0.35, 0.8], [[[0.44, -0.6], [0.3, -0.5], [0.16, -0.66], [0.02, -0.55]], 2, 0.4, 0.8], [[[0.4, 0.5], [0.34, 0.2], [0.38, -0.15]], 1.3, 0.2, 0.7]]) { line(false, P, w * 1.15, h * 0.7, k, 0, 0.14, 0.03); yield; } put();
  for (const [u, k] of [[0.472, 0.55], [0.497, 1], [0.514, 0.8]]) line(false, [[u - 0.004, -0.95], [u + 0.006, -0.3], [u, 0.2], [u + 0.01, 0.9]], 0.95, -0.55 * k, 0, 0.75 * k, 0.12, 0.012); yield;
  for (const [P, k] of [[[[0.86, 0.95], [0.84, 0.6], [0.76, 0.3], [0.65, 0.12], [0.54, 0.1]], 1], [[[0.855, 0.95], [0.83, 0.45], [0.78, 0], [0.7, -0.55]], 0.9], [[[0.965, 0.4], [0.9, 0.2], [0.86, -0.3], [0.855, -0.95]], 0.95], [[[0.92, -0.1], [0.75, -0.02], [0.58, -0.05]], 0.4]]) { line(false, P, 1.15, -0.8 * k, 0, 0.9 * k, 0.14, 0.01); yield; }
  for (let i = 0; i < 26; i++) { const u = 0.57 + r() * 0.36, v = r() * 1.5 - 0.7, a = r() < 0.6 ? 0.6 + r() * 0.5 : -0.9 + r() * 0.5, L = 0.03 + r() * 0.06; line(false, [[u, v], [u + Math.cos(a) * L, v + Math.sin(a) * L * 2.4]], 0.6, -0.25, 0, 0.28, 0.3); } put(); yield;
  const D = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) { const up = y === 0 || y === N / 2 ? y : y - 1, dn = y === N - 1 || y === N / 2 - 1 ? y : y + 1; for (let x = 0; x < N; x++) { const o = y * N + x, a = y * N + Math.max(0, x - 1), b = y * N + Math.min(N - 1, x + 1);
    D[o * 4] = b8(0.5 + (H[b] - H[a]) / 1000 / (2 * PX(x / N)) * 0.5); D[o * 4 + 1] = b8(0.5 + (H[dn * N + x] - H[up * N + x]) / 1000 / (2 * PY) * 0.5); D[o * 4 + 2] = b8(V[o]); D[o * 4 + 3] = b8(K[o]); } if (y % 64 === 63) yield; }
  const t = tex(D, THREE.ClampToEdgeWrapping); return t;
}
const U = { rsSheet: { value: null }, rsMap: { value: null } }; let making = null;
// (a few milliseconds at a time, so the loading screen never stops)
export function skinPictures() {
  return making || (making = (async () => { let t = performance.now();
    for (const [k, f] of [['rsSheet', makeSheet], ['rsMap', makeMap]]) { const g = f(); for (;;) { const s = g.next(); if (s.done) { U[k].value = s.value; break; } if (performance.now() - t > 7) { await new Promise(r => setTimeout(r)); t = performance.now(); } } }
    return U; })());
}

// ---------------------------------------------------------------- where each point of the arms is
// rsA: along the arm (0 elbow .. 1 knuckles, less above the elbow), across it (1 thumb's side), how far along its finger (joints
// 0, 1, 2, the tip 3; over four), across the finger. rsB: the finger's back or pad, is it a finger, the arm's back or inside, a thumb
export function armPlaces(g, rag, arm) {
  const P = g.attributes.position, NR = g.attributes.normal, n = P.count, A = new Int16Array(n * 4), B = new Int8Array(n * 4), D = rag.digits || {}, used = new Uint8Array(n), ix = g.index.array, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  for (let i = 0; i < ix.length; i++) used[ix[i]] = 1;
  const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Vector3(), V3 = (a) => a.isVector3 ? a.clone() : new THREE.Vector3(...a), c1 = (x) => Math.max(-1, Math.min(1, x)), ax = {};
  for (const S of ['L', 'R']) { const a = arm[S], d = D['lArm' + S], h = d && d.h; if (!h) continue; const sg = S === 'L' ? 1 : -1; ax[S] = a.f0;
    const pal = V3(h.frame ? h.frame.palm : a.ax.palm), F = [], role = new Map(), HB = new Set();
    for (const k in h.roles) role.set(h.roles[k], k.replace(/\d/, ''));
    for (const k in h.fingers) { const f = h.fingers[k], J = [f.mcp, f.pip, f.dip, f.tip].map(V3), dr = f.d ? V3(f.d).normalize() : J[3].clone().sub(J[0]).normalize(), bk = f.fx ? new THREE.Vector3().crossVectors(dr, V3(f.fx)).normalize() : pal.clone().negate(); if (bk.dot(pal) > 0) bk.negate(); F.push({ k, J, bk, s0: 0 }); }
    { const f = h.thumb, J = [f.cmc, f.mcp, f.ip, f.tip].map(V3), dr = J[3].clone().sub(J[2]).normalize(), bk = f.pad ? V3(f.pad).negate() : pal.clone().multiplyScalar(-0.6).add(F.find(q => q.k === 'index').J[0].clone().sub(F.find(q => q.k === 'little').J[0]).normalize()); bk.addScaledVector(dr, -bk.dot(dr)).normalize(); F.push({ k: 'thumb', J, bk, thumb: true }); }
    for (const f of F) { f.L = [0, 1, 2].map(i => f.J[i].distanceTo(f.J[i + 1])); f.D = [0, 1, 2].map(i => f.J[i + 1].clone().sub(f.J[i]).normalize()); f.X = f.D.map(d => { const b = f.bk.clone().addScaledVector(d, -f.bk.dot(d)).normalize(); return [b, new THREE.Vector3().crossVectors(d, b)]; }); }
    const kn = F.filter(f => !f.thumb).reduce((s, f) => s.add(f.J[0]), new THREE.Vector3()).multiplyScalar(0.25), al = kn.clone().sub(a.wr), Lh = al.length(); al.divideScalar(Lh);
    const th = F.find(f => f.thumb), ix0 = F.find(f => f.k === 'index').J[0].clone().sub(F.find(f => f.k === 'little').J[0]);
    const frame = (dir) => { const p = pal.clone().addScaledVector(dir, -pal.dot(dir)).normalize(), x = new THREE.Vector3().crossVectors(p, dir); if (x.dot(ix0) < 0) x.negate(); return { p, x }; }, fa = frame(a.f0), fh = frame(al);
    const bins = 40, lo = new Float32Array(bins).fill(9), hi = new Float32Array(bins).fill(-9), T = new Float32Array(n), X = new Float32Array(n), G = new Int8Array(n).fill(-1);
    for (let i = 0; i < n; i++) { if (!used[i] || P.getX(i) * sg <= 0) continue; v.fromBufferAttribute(P, i);
      const t = w.copy(v).sub(a.el).dot(a.f0) / a.Lf, hand = w.copy(v).sub(a.wr).dot(al) / Lh, u = hand > 0 ? 0.5 + 0.5 * hand : Math.min(0.5, t * 0.5), k = THREE.MathUtils.smoothstep(u, 0.4, 0.6); T[i] = u;
      X[i] = w.copy(v).sub(a.wr).dot(q.copy(fa.x).lerp(fh.x, k));
      // (whose finger it is: the one most of its weight is on)
      let best = null, bw = 0; const W = {}; for (let c = 0; c < 4; c++) { const r = role.get(SI.getComponent(i, c)); if (r) { W[r] = (W[r] || 0) + SW.getComponent(i, c); if (W[r] > bw) { bw = W[r]; best = r; } } }
      const y = NR.getX(i) * pal.x + NR.getY(i) * pal.y + NR.getZ(i) * pal.z; B[i * 4 + 2] = Math.round(c1(-y) * 127);
      let fi = -1; if (best && bw > 0.15) fi = F.findIndex(f => f.k === best); if (fi >= 0) { const f = F[fi]; let s = -1, m = 0;
        for (let j = 2; j >= 0; j--) { const e = w.copy(v).sub(f.J[j]).dot(f.D[j]) / f.L[j]; if (e >= 0 || j === 0) { s = j + Math.min(e, 1.2); m = j; break; } }
        w.copy(v).sub(f.J[m]); const yb = w.dot(f.X[m][0]), xb = w.dot(f.X[m][1]), rr = Math.hypot(xb, yb) || 1; A[i * 4 + 2] = Math.round(c1(s / 4) * 32767); A[i * 4 + 3] = Math.round(c1(xb / rr) * 32767); B[i * 4] = Math.round(c1(yb / rr) * 127);
        const on = THREE.MathUtils.smoothstep(s, f.thumb ? 0.55 : 0.02, f.thumb ? 1 : 0.4) * Math.min(1, bw * 1.6); B[i * 4 + 1] = Math.round(on * 127); B[i * 4 + 3] = f.thumb ? 127 : 0; if (on > 0.05 || f.thumb) G[i] = 1; }
      if (G[i] < 0 && u > -0.1 && u < 1) { const b = Math.max(0, Math.min(bins - 1, Math.floor(u * bins))); lo[b] = Math.min(lo[b], X[i]); hi[b] = Math.max(hi[b], X[i]); } }
    for (let b = 1; b < bins; b++) if (lo[b] > hi[b]) { lo[b] = lo[b - 1]; hi[b] = hi[b - 1]; }
    for (let b = bins - 2; b >= 0; b--) if (lo[b] > hi[b]) { lo[b] = lo[b + 1]; hi[b] = hi[b + 1]; }
    const sm = (Z) => { for (let r = 0; r < 3; r++) { const C = Z.slice(); for (let b = 1; b < bins - 1; b++) Z[b] = (C[b - 1] + C[b] * 2 + C[b + 1]) / 4; } }; sm(lo); sm(hi);
    for (let i = 0; i < n; i++) { if (!used[i] || P.getX(i) * sg <= 0) continue; const f = Math.max(0, Math.min(bins - 1.001, T[i] * bins - 0.5)), b = Math.floor(f), k = f - b, l = lo[b] * (1 - k) + lo[b + 1] * k, h2 = hi[b] * (1 - k) + hi[b + 1] * k;
      A[i * 4] = Math.round(c1(T[i]) * 32767); A[i * 4 + 1] = Math.round(c1((X[i] * 2 - l - h2) / (h2 - l) / 1.1) * 32767); } }
  g.setAttribute('rsA', new THREE.BufferAttribute(A, 4, true)); g.setAttribute('rsB', new THREE.BufferAttribute(B, 4, true));
  return ax;
}

// WHICH PIECE EACH POINT IS ON: the skin is the piece the fingers are on; a sleeve is another that goes on up past the elbow or
// is a hand's width long; anything else is a band, a bracelet or a watch. (A body that's all one piece is told by its colour
// instead.) rsB's last number: 1 a thumb, 0 skin, -0.5 a band, -1 a sleeve. rsA's last: on the forearm, less than 0 the nearer
// cloth or a band lies on it (its shade); on a sleeve, how far from its end (1: 4cm). Returns the ends of the sleeves
function pieces(g, full, arm) {
  const P = g.attributes.position, A = g.attributes.rsA.array, B = g.attributes.rsB.array, n = P.count, ix = g.index.array, all = full.index.array, used = new Uint8Array(n), id = new Int32Array(n), K = new Map(), q = (x) => Math.round(x * 20000) + 40000;
  for (let i = 0; i < ix.length; i++) used[ix[i]] = 1;
  for (let i = 0; i < n; i++) { const k = (q(P.getX(i)) * 131072 + q(P.getY(i))) * 65536 + q(P.getZ(i)) % 65536, v = K.get(k); if (v === undefined) { K.set(k, i); id[i] = i; } else id[i] = v; }
  const up = Int32Array.from(id), find = (v) => { while (up[v] !== v) v = up[v] = up[up[v]]; return v; };
  for (let t = 0; t < ix.length; t += 3) { const a = find(id[ix[t]]); up[find(id[ix[t + 1]])] = a; up[find(id[ix[t + 2]])] = a; }
  const C = new Map(); for (let i = 0; i < n; i++) if (used[i]) { const r = find(id[i]), u = A[i * 4] / 32767; let c = C.get(r); if (!c) C.set(r, c = { r, n: 0, f: 0, lo: 9, hi: -9, side: P.getX(i) > 0 ? 'L' : 'R' }); c.n++; if (B[i * 4 + 1] > 60) c.f++; c.lo = Math.min(c.lo, u); c.hi = Math.max(c.hi, u); }
  for (const c of C.values()) c.kind = c.f > 20 ? 'skin' : c.hi - c.lo > 0.2 || c.lo < -0.15 ? 'sleeve' : 'band';
  const near = new Map(), G = 0.02, cell = (x, y, z) => (Math.floor(x / G) + 500) * 1e6 + (Math.floor(y / G) + 500) * 1e3 + Math.floor(z / G) + 500;
  for (let i = 0; i < n; i++) { if (!used[i]) continue; const c = C.get(find(id[i])); if (c.kind === 'skin') continue; B[i * 4 + 3] = c.kind === 'sleeve' ? -127 : -64; B[i * 4 + 1] = 0; A[i * 4 + 3] = 32767; if (id[i] !== i && used[id[i]]) continue; const k = cell(P.getX(i), P.getY(i), P.getZ(i)); (near.get(k) || near.set(k, []).get(k)).push(i); }
  if (near.size) for (let i = 0; i < n; i++) { if (!used[i] || B[i * 4 + 3] < 0 || B[i * 4 + 1] > 12) continue; const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let d = 4e-4;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const L = near.get(cell(x + a * G, y + b * G, z + c * G)); if (L) for (const j of L) { const e = (P.getX(j) - x) ** 2 + (P.getY(j) - y) ** 2 + (P.getZ(j) - z) ** 2; if (e < d) d = e; } }
    A[i * 4 + 3] = -Math.round((1 - Math.sqrt(d) / 0.02) * 32767); }
  // the open ends
  const E = new Map(), adj = new Map(); for (let t = 0; t < all.length; t += 3) for (let e = 0; e < 3; e++) { const i = all[t + e], j = all[t + (e + 1) % 3]; if (!used[i] && !used[id[i]]) continue; const a = id[i], b = id[j]; if (a === b) continue; const k = a < b ? a * n + b : b * n + a, o = E.get(k); if (o) o[2]++; else E.set(k, [i, j, 1]); }
  for (const [i, j, c] of E.values()) if (c === 1 && used[i] && used[j] && C.get(find(id[i])).kind === 'sleeve') { const a = id[i], b = id[j]; (adj.get(a) || adj.set(a, { i, to: [] }).get(a)).to.push(b); (adj.get(b) || adj.set(b, { i: j, to: [] }).get(b)).to.push(a); }
  const ends = [], seen = new Set();
  for (const s of adj.keys()) { if (seen.has(s) || adj.get(s).to.length !== 2) continue; const L = []; let v = s, was = -1, ok = true; do { seen.add(v); L.push(adj.get(v).i); const t = adj.get(v).to; if (t.length !== 2) { ok = false; break; } const w = t[0] !== was ? t[0] : t[1]; was = v; v = w; } while (v !== s && L.length < 999); if (!ok || L.length < 16) continue;
    const S = P.getX(s) > 0 ? 'L' : 'R', a = arm[S], m = new THREE.Vector3(), p = new THREE.Vector3(); let lo = 9, hi = -9, r = 0; for (const i of L) { p.fromBufferAttribute(P, i).sub(a.el); const t = p.dot(a.f0); lo = Math.min(lo, t); hi = Math.max(hi, t); r += p.addScaledVector(a.f0, -t).length(); m.add(p.fromBufferAttribute(P, i)); }
    if (hi - lo < 0.045) ends.push({ S, L, t: (lo + hi) / 2, r: r / L.length, m: m.divideScalar(L.length) }); }
  // (a sleeve that's already closed onto its own lining has no open end (Noah's): its furthest points, round the arm)
  for (const S of ['L', 'R']) { if (ends.some(e => e.S === S)) continue; const a = arm[S]; let big = null; for (const c of C.values()) if (c.kind === 'sleeve' && c.side === S && (!big || c.n > big.n)) big = c; if (!big || big.n < 60) continue;
    const p = new THREE.Vector3(), c0 = new THREE.Vector3(), M = 40, best = new Array(M).fill(-1), bt = new Float32Array(M).fill(-9), x = new THREE.Vector3(0, 0, 1).addScaledVector(a.f0, -a.f0.z).normalize(), y = new THREE.Vector3().crossVectors(a.f0, x), I = []; for (let i = 0; i < n; i++) if (used[i] && id[i] === i && find(i) === big.r) I.push(i);
    const T = I.map(i => p.fromBufferAttribute(P, i).sub(a.el).dot(a.f0)), top = Math.max(...T); let m = 0; I.forEach((i, k) => { if (T[k] > top - 0.05) { c0.add(p.fromBufferAttribute(P, i)); m++; } }); c0.divideScalar(m);
    I.forEach((i, k) => { p.fromBufferAttribute(P, i).sub(c0); const px = p.dot(x), py = p.dot(y), b = Math.floor((Math.atan2(py, px) / (2 * Math.PI) + 0.5) * M) % M, v = T[k] + Math.hypot(px, py) * 0.15; if (v > bt[b]) { bt[b] = v; best[b] = i; } });
    const L = []; for (const i of best) if (i >= 0 && T[I.indexOf(i)] > top - 0.05 && !L.includes(i)) L.push(i); if (L.length < 12) continue; const c = new THREE.Vector3(); let r = 0; for (const i of L) c.add(p.fromBufferAttribute(P, i)); c.divideScalar(L.length); for (const i of L) { p.fromBufferAttribute(P, i).sub(c); r += p.addScaledVector(a.f0, -p.dot(a.f0)).length(); } ends.push({ S, L, t: top, r: r / L.length, m: c }); }
  const out = []; for (const S of ['L', 'R']) { const e = ends.filter(e => e.S === S).sort((a, b) => b.t - a.t); if (e.length) out.push(e.filter(x => e[0].t - x.t < 0.03).sort((a, b) => b.r - a.r)[0]); }
  for (const h of out) for (let i = 0; i < n; i++) if (used[i] && B[i * 4 + 3] === -127 && (P.getX(i) > 0) === (h.S === 'L')) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let d = 1.6e-3; for (const j of h.L) { const e = (P.getX(j) - x) ** 2 + (P.getY(j) - y) ** 2 + (P.getZ(j) - z) ** 2; if (e < d) d = e; } A[i * 4 + 3] = Math.round(Math.sqrt(d) / 0.04 * 32767); }
  return out;
}
// a sleeve's end turned over and in, as cloth is (it was one sheet with no edge): a strip round each, 2.4mm thick
const LIP = [[0, 0, 1, 0], [-0.25, 0.9, 0.75, 0.66], [-1.2, 1.35, 0, 1], [-2.15, 0.9, -0.75, 0.66], [-2.5, -0.6, -1, 0], [-2.5, -16, -1, 0]];
function hems(g, ends, arm) {
  if (!ends.length) return null; const names = ['uv', 'skinIndex', 'skinWeight', 'aTone', 'rsA', 'rsB'].filter(k => g.attributes[k]), nv = ends.reduce((s, e) => s + e.L.length * LIP.length, 0), P = g.attributes.position, N0 = g.attributes.normal, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), ix = [], src = new Int32Array(nv), p = new THREE.Vector3(), u = new THREE.Vector3(), d = new THREE.Vector3(), t = new THREE.Vector3(); let o = 0;
  for (const e of ends) { const m = e.L.length, f = arm[e.S].f0; let turn = 0;
    for (let i = 0; i < m; i++) { const v = e.L[i], a = e.L[(i + m - 1) % m], b = e.L[(i + 1) % m]; p.fromBufferAttribute(P, v); t.fromBufferAttribute(P, b).sub(u.fromBufferAttribute(P, a)).normalize();
      // (out: away from the sleeve's middle; down: along the arm; both square to the edge)
      u.copy(p).sub(e.m).addScaledVector(f, -p.clone().sub(e.m).dot(f)).addScaledVector(t, -u.dot(t)).normalize(); d.crossVectors(t, u); if (d.dot(f) < 0) d.negate(); if (i === 0) turn = new THREE.Vector3().crossVectors(t, d).dot(u) > 0 ? 1 : 0;
      LIP.forEach((q, k) => { const w = o + i * LIP.length + k; src[w] = v; for (let c = 0; c < 3; c++) { const uc = u.getComponent(c), dc = d.getComponent(c); pos[w * 3 + c] = p.getComponent(c) + (uc * q[0] + dc * q[1]) * 0.001; nor[w * 3 + c] = k ? uc * q[2] + dc * q[3] : N0.getComponent(v, c); } });
      for (let k = 0; k < LIP.length - 1; k++) { const A = o + i * LIP.length + k, B = A + 1, C = o + ((i + 1) % m) * LIP.length + k, D = C + 1; if (turn) ix.push(A, B, C, B, D, C); else ix.push(A, C, B, B, C, D); } }
    o += m * LIP.length; }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(pos, 3)); h.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  for (const k of names) { const a = g.attributes[k], z = a.itemSize, D = new a.array.constructor(nv * z); for (let i = 0; i < nv; i++) for (let c = 0; c < z; c++) D[i * z + c] = a.array[src[i] * z + c]; if (k === 'rsA') for (let i = 0; i < nv; i++) D[i * 4 + 3] = 0; h.setAttribute(k, new THREE.BufferAttribute(D, z, a.normalized)); }
  h.setIndex(ix); h.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); return h;
}

// THE FOREARMS AND SLEEVES ROUNDER: they're 10 to 25mm triangles, so their outlines were straight lines and corners. Every edge
// over 6mm is halved (and again if it's still over 11), each new point set where the skin's own curve goes between its two ends (the curve through
// both, square to both their normals: under half a millimetre out on most). No point that was there is moved, nor any of the
// hand's, so nobody's size changes. These triangles are drawn from here instead of the body's (which keeps its list, the hands'
// first: setDrawRange). A scrap of a sleeve whose bit of picture is somewhere else altogether (Connor's) takes its neighbours'
// (once it's on the chip, the page's own copy of a list goes)
const once = (a) => { a.onUploadCallback = function () { this.array = new this.array.constructor(0); this.onUploadCallback = () => {}; }; return a; };
const EDGE = 0.006;
function rounder(g) {
  const at = g.attributes, P = at.position.array, NA = at.normal, B = at.rsB.array, A = at.rsA.array, ix = g.index.array, np = at.position.count, keep = [], mine = [];
  for (let t = 0; t < ix.length; t += 3) { let ok = true; for (let k = 0; k < 3; k++) { const v = ix[t + k]; if (B[v * 4 + 1] > 3 || B[v * 4 + 3] > 3 || (B[v * 4 + 3] === 0 && A[v * 4] > 15700)) ok = false; } (ok ? mine : keep).push(ix[t], ix[t + 1], ix[t + 2]); }
  if (!mine.length) return null;
  const pos = [], nor = [], uv = [], si = [], sw = [], tone = [], ra = [], rb = [], wid = [], map = new Map(), K = new Map(), q = (x) => Math.round(x * 20000) + 40000;
  const weld = (x, y, z) => { const k = (q(x) * 131072 + q(y)) * 65536 + q(z) % 65536; let v = K.get(k); if (v === undefined) K.set(k, v = K.size); return v; };
  const add = (v) => { let i = map.get(v); if (i !== undefined) return i; i = wid.length; map.set(v, i); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); nor.push(NA.getX(v), NA.getY(v), NA.getZ(v)); uv.push(at.uv.getX(v), at.uv.getY(v)); for (let c = 0; c < 7; c++) { si.push(c < 4 ? at.skinIndex.getComponent(v, c) : 0); sw.push(c < 4 ? at.skinWeight.getComponent(v, c) : 0); } for (let c = 0; c < 4; c++) { ra.push(A[v * 4 + c]); rb.push(B[v * 4 + c]); } tone.push(at.aTone ? at.aTone.getX(v) : 0); wid.push(weld(P[v * 3], P[v * 3 + 1], P[v * 3 + 2])); return i; };
  let T = mine.map(add);
  // (the scraps: a piece of a sleeve's picture eight triangles big or less, away from every neighbour's)
  { const n = wid.length, up = Int32Array.from({ length: n }, (_, i) => i), f = (v) => { while (up[v] !== v) v = up[v] = up[up[v]]; return v; }, cnt = new Map(), by = new Map(); for (let t = 0; t < T.length; t += 3) { const a = f(T[t]); up[f(T[t + 1])] = a; up[f(T[t + 2])] = a; } for (let t = 0; t < T.length; t += 3) { const r = f(T[t]); cnt.set(r, (cnt.get(r) || 0) + 1); }
    for (let i = 0; i < n; i++) (by.get(wid[i]) || by.set(wid[i], []).get(wid[i])).push(i);
    for (let t = 0; t < T.length; t += 3) { if (rb[T[t] * 4 + 3] !== -127 || cnt.get(f(T[t])) > 8) continue; let src = -1; const say = []; for (let k = 0; k < 3; k++) { let o = -1; for (const j of by.get(wid[T[t + k]])) if (cnt.get(f(j)) > 12) o = j; say.push(o); if (o >= 0) src = o; } if (src < 0) continue; for (let k = 0; k < 3; k++) { const v = T[t + k]; uv[v * 2] = uv[src * 2]; uv[v * 2 + 1] = uv[src * 2 + 1]; } } }
  // (an edge the hand also uses stays whole, or there'd be a crack)
  const ek = (a, b) => a < b ? a * 1048576 + b : b * 1048576 + a, shut = new Set(); for (let t = 0; t < keep.length; t += 3) for (let k = 0; k < 3; k++) { const a = keep[t + k], b = keep[t + (k + 1) % 3]; shut.add(ek(weld(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]), weld(P[b * 3], P[b * 3 + 1], P[b * 3 + 2]))); }
  for (let pass = 0; pass < 2; pass++) {
    // (one normal for all the copies of a point; none where they're at a corner)
    const wn = new Float32Array(K.size * 3), sharp = new Uint8Array(K.size); for (let i = 0; i < wid.length; i++) for (let c = 0; c < 3; c++) wn[wid[i] * 3 + c] += nor[i * 3 + c];
    for (let w = 0; w < K.size; w++) { const l = Math.hypot(wn[w * 3], wn[w * 3 + 1], wn[w * 3 + 2]) || 1; for (let c = 0; c < 3; c++) wn[w * 3 + c] /= l; } for (let i = 0; i < wid.length; i++) { const w = wid[i] * 3; if (nor[i * 3] * wn[w] + nor[i * 3 + 1] * wn[w + 1] + nor[i * 3 + 2] * wn[w + 2] < 0.8) sharp[wid[i]] = 1; }
    const mids = new Map(), spot = new Map(), out = [], mid = (a, b) => { const wa = wid[a], wb = wid[b], k = ek(wa, wb); if (wa === wb || shut.has(k)) return -1; const d = [0, 1, 2].map(c => pos[b * 3 + c] - pos[a * 3 + c]), L = Math.hypot(...d); if (L < (pass ? 0.011 : EDGE)) return -1;
      const e = a < b ? a * 1048576 + b : b * 1048576 + a; let m = mids.get(e); if (m !== undefined) return m; let s = spot.get(k); if (!s) { s = [0, 1, 2].map(c => (pos[a * 3 + c] + pos[b * 3 + c]) / 2); if (!sharp[wa] && !sharp[wb]) { const na = wa * 3, nb = wb * 3; let x = 0, y = 0; for (let c = 0; c < 3; c++) { x += d[c] * wn[na + c]; y -= d[c] * wn[nb + c]; } const o = [0, 1, 2].map(c => -(x * wn[na + c] + y * wn[nb + c]) / 8), ol = Math.hypot(...o), cap = Math.min(1, 0.1 * L / (ol || 1), 0.0015 / (ol || 1)); for (let c = 0; c < 3; c++) s[c] += o[c] * cap; } spot.set(k, s); }
      m = wid.length; mids.set(e, m); pos.push(...s); const nn = [0, 1, 2].map(c => nor[a * 3 + c] + nor[b * 3 + c]), nl = Math.hypot(...nn) || 1; nor.push(nn[0] / nl, nn[1] / nl, nn[2] / nl); uv.push((uv[a * 2] + uv[b * 2]) / 2, (uv[a * 2 + 1] + uv[b * 2 + 1]) / 2); tone.push((tone[a] + tone[b]) / 2);
      for (let c = 0; c < 4; c++) { ra.push(Math.round((ra[a * 4 + c] + ra[b * 4 + c]) / 2)); rb.push(Math.round((rb[a * 4 + c] + rb[b * 4 + c]) / 2)); }
      const W = new Map(); for (const v of [a, b]) for (let c = 0; c < 7; c++) if (sw[v * 7 + c] > 0) W.set(si[v * 7 + c], (W.get(si[v * 7 + c]) || 0) + sw[v * 7 + c] / 2); const top = [...W].sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, 7), sum = top.reduce((z, x) => z + x[1], 0) || 1; for (let c = 0; c < 7; c++) { si.push(top[c] ? top[c][0] : 0); sw.push(top[c] ? top[c][1] / sum : 0); }
      wid.push(weld(s[0], s[1], s[2])); return m; };
    for (let t = 0; t < T.length; t += 3) { const v = [T[t], T[t + 1], T[t + 2]], m = [mid(v[0], v[1]), mid(v[1], v[2]), mid(v[2], v[0])], n = m.filter(x => x >= 0).length;
      if (n === 3) out.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]); else if (n === 0) out.push(...v);
      else if (n === 1) { const k = m.findIndex(x => x >= 0), a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3]; out.push(a, m[k], c, m[k], b, c); }
      else { const k = m.findIndex(x => x < 0), a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3], x = m[(k + 1) % 3], y = m[(k + 2) % 3]; out.push(x, c, y, a, b, x, a, x, y); } }
    T = out; }
  g.setIndex(keep.concat(mine)); g.setDrawRange(0, keep.length);
  const n = wid.length, h = new THREE.BufferGeometry(), set = (k, D, z, nm) => { h.setAttribute(k, once(new THREE.BufferAttribute(D, z, !!nm))); };
  const nb = new Int8Array(n * 4), wb = new Uint8Array(n * 4), wc = new Uint8Array(n * 4), i1 = new Uint16Array(n * 4), i2 = new Uint16Array(n * 4); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) nb[i * 4 + c] = Math.round(nor[i * 3 + c] * 127); let left = 255, hi = 0; for (let c = 0; c < 7; c++) { const w = Math.round(sw[i * 7 + c] * 255); if (c < 4) { wb[i * 4 + c] = w; i1[i * 4 + c] = si[i * 7 + c]; if (sw[i * 7 + c] > sw[i * 7 + hi]) hi = c; } else { wc[i * 4 + c - 4] = w; i2[i * 4 + c - 4] = si[i * 7 + c]; } left -= w; } wb[i * 4 + hi] += left; }
  set('position', Float32Array.from(pos), 3); set('normal', nb, 4, true); set('uv', Float32Array.from(uv), 2); set('skinIndex', i1, 4); set('rsI2', i2, 4); set('rsW2', wc, 4, true); set('skinWeight', wb, 4, true); set('aTone', Float32Array.from(tone), 1); set('rsA', Int16Array.from(ra), 4, true); set('rsB', Int8Array.from(rb), 4, true);
  h.setIndex(once(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(T) : Uint16Array.from(T), 1))); h.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); h.userData = { points: n, tris: T.length / 3, was: mine.length / 3, keepCPU: true, bytes: n * 64 + T.length * 2 }; return h;
}

// ---------------------------------------------------------------- and how it's drawn
const VERT = `SKINNORMAL
  vSA = rsA; vSB = rsB; vSP = position;
  { vec3 ax = position.x > 0.0 ? rsAxL : rsAxR, by = normalize(cross(ax, vec3(0.0, 0.0, 1.0))); mat3 sm = mat3(1.0);
  #ifdef USE_SKINNING
    sm = mat3(skinMatrix);
  #endif
  vSX = normalMatrix * (sm * ax); vSY = normalMatrix * (sm * by); if (rsB.w < -0.25 && rsB.w > -0.75) rsOut = 0.0011; vSQ = vec3(dot(position, ax), dot(position, by), dot(position, cross(ax, by))); }`;
const HEAD = `varying vec4 vSA, vSB; varying vec3 vSX, vSY, vSQ;
uniform sampler2D rsSheet, rsMap; uniform vec4 rsOwn; uniform vec3 rsHair; uniform vec4 rsCheck;
float rsK = 0.0, rsC = 0.0, rsSh = 0.0, rsNail = 0.0, rsWet = 0.0; vec3 rsRat = vec3(1.0); vec2 rsG1 = vec2(0.0), rsG2 = vec2(0.0), rsGm = vec2(0.0), rsDg = vec2(0.0);
vec4 rsWob(vec2 p) { return vec4(sin(p.x * 1.7 + sin(p.y * 2.3)), sin(p.y * 1.9 + sin(p.x * 1.3)), sin(p.x * 4.1 + p.y), sin(p.y * 3.7 - p.x * 1.1)); }
`;
// (colour: after their own picture's been read and toned)
const COL = `
  { vec3 c = diffuseColor.rgb; float mx = max(c.r, 0.004);
    rsK = smoothstep(0.14, 0.3, (c.r - c.b) / mx) * smoothstep(0.09, 0.18, (c.r - c.g) / mx) * smoothstep(0.24, 0.34, c.g / mx);      // (skin by its colour, light or dark: not a sleeve, a watch or a band)
    rsC = vSB.w < -0.75 ? 1.0 : vSB.w < -0.25 ? 0.0 : (1.0 - rsK) * (1.0 - smoothstep(-0.02, 0.02, vSA.x)) * step(0.001, abs(vSA.x)); if (vSB.w < -0.25) rsK = 0.0; rsSh = vSB.w < -0.25 ? 0.0 : clamp(-vSA.w, 0.0, 1.0) * (1.0 - clamp(vSB.y * 4.0, 0.0, 1.0));
    vec3 bn = normalize(cross(vSX, vSY)), n0 = normalize(vNormal); float wz = smoothstep(0.35, 0.65, abs(dot(n0, bn)) / (abs(dot(n0, bn)) + abs(dot(n0, normalize(vSY))) + 1e-4));
    vec2 p1 = vSQ.xy / ${TILE}, p2 = vSQ.xz / ${TILE} + 0.37; vec4 a = texture2D(rsSheet, p1), b = texture2D(rsSheet, p2), m4 = mix(b, a, wz);
    vec4 a2 = texture2D(rsSheet, p1 * 0.83 + vec2(0.21, 0.47)), b2 = texture2D(rsSheet, p2 * 0.83 + vec2(0.63, 0.11));
    float u = vSA.x, lat = vSA.y * 1.1, s = vSA.z * 4.0, fl = vSA.w * step(0.02, vSB.y), fb = vSB.x, fg = clamp(vSB.y, 0.0, 1.0), th = vSB.w, back = smoothstep(-0.3, 0.3, vSB.z), edge = 1.0 - smoothstep(0.66, 0.97, abs(lat)), on = (1.0 - fg) * smoothstep(-0.02, 0.06, u) * edge;
    vec2 mu = vec2(u, clamp(lat * 0.5 + 0.5, 0.004, 0.996) * 0.5); vec4 mb = texture2D(rsMap, mu), mi = texture2D(rsMap, mu + vec2(0.0, 0.5)), mp = mix(mi, mb, back);
    float palm = (1.0 - back) * smoothstep(0.49, 0.56, u), pad = fg * (1.0 - smoothstep(-0.2, 0.25, fb));
    rsGm = (mp.rg - 0.5) * 2.0 * on * rsOwn.y * mix(1.0, 0.35, smoothstep(0.25, 0.65, abs(lat)) * (1.0 - smoothstep(0.55, 0.7, u))); float fine = rsOwn.z * mix(0.72, 1.0, smoothstep(0.45, 0.6, u)) * (1.0 - 0.45 * max(palm, pad));
    rsG1 = (a.rg - 0.5) * wz * fine; rsG2 = (b.rg - 0.5) * (1.0 - wz) * fine;
    // the colour: blotches (blood near the skin, or not), pores, the veins' blue, the lines' shadow
    // (and a crease is darker inside whatever the light: under cloud or at night that's most of what you see of it)
    float bl = m4.b - 0.5, cv = clamp(mix(length(b.rg - 0.5), length(a.rg - 0.5), wz) * 2.4, 0.0, 1.0); vec3 k = vec3(1.0) + bl * vec3(0.1, 0.24, 0.24); k *= mix(vec3(1.0), vec3(0.8, 0.68, 0.64), cv * 0.6 * fine); k *= mix(vec3(1.0), vec3(0.8, 0.93, 0.95), mp.b * on * rsOwn.y * 0.62); k *= mix(vec3(1.0), vec3(0.72, 0.5, 0.46), mp.a * on * min(rsOwn.z, 1.0) * 0.8);
    // a finger's: the folds at its joints, in front and behind, its end a little redder, its nail
    if (fg > 0.01) { vec4 w = rsWob(vec2(fl * 3.0 + th * 2.0, s * 2.0) + vSQ.xz * 60.0); float cr = 0.0, sl = 0.0, j1 = th > 0.5 ? 2.0 : 1.0, j2 = 2.0;
      for (int i = 0; i < 2; i++) { float j = i == 0 ? j1 : j2; if (i == 1 && th > 0.5) break; float d = s - j + 0.03, big = i == 0 ? 1.0 : 0.62, bk = smoothstep(0.05, 0.6, fb), in2 = smoothstep(0.0, 0.45, -fb);
        // (behind: a nest of fine folds, bowed round the knuckle)
        float q = d * (1.0 + 0.5 * fl * fl) + w.x * 0.012, e = exp(-q * q * (i == 0 ? 34.0 : 70.0)) * bk, ph = q * (i == 0 ? 52.0 : 70.0) + w.y * 0.5 + fl * w.z * 0.5, l = pow(0.5 + 0.5 * cos(ph), 3.0); cr += l * e * 0.62 * big; sl += sin(ph) * (0.5 + 0.5 * cos(ph)) * e * 0.55 * big; k *= mix(vec3(1.0), vec3(1.03, 0.86, 0.84), e * 0.55);
        // (in front: one deep fold, two at the middle joint)
        float t = d - 0.03 + w.x * 0.01, t2 = t - (i == 0 ? 0.085 : 9.0), g = exp(-t * t * 1500.0), g2 = exp(-t2 * t2 * 1800.0) * 0.7; cr += (g + g2) * in2 * 0.85 * big; sl += (t * g + t2 * g2) * 60.0 * in2 * big; }
      float r0 = s - 0.42 + w.x * 0.012, gr = exp(-r0 * r0 * 1100.0) * smoothstep(0.0, 0.5, -fb) * (1.0 - th); cr += gr * 0.8; sl += r0 * gr * 50.0;
      k *= mix(vec3(1.0), vec3(1.02, 0.87, 0.86), smoothstep(2.3, 2.9, s) * 0.5);
      k *= mix(vec3(1.0), vec3(0.66, 0.44, 0.4), min(cr, 1.0) * fg * 0.75 * min(rsOwn.z, 1.0)); rsDg.x = sl * fg * 0.5 * rsOwn.z;
      // (the nail: a rounded plate let into the end, paler at its root, its free edge white)
      vec2 nq = vec2((s - 2.68) / 0.31, fl / 0.74), na = abs(nq); float nr = pow(pow(na.x, 4.0) + pow(na.y, 3.4), 0.27), aa = max(fwidth(nr), 0.02), up = smoothstep(0.1, 0.3, fb) * step(2.0, s);
      rsNail = (1.0 - smoothstep(1.0 - aa, 1.0 + aa, nr)) * up; float rim = exp(-pow((nr - 1.05) * 11.0, 2.0)) * up, moon = (1.0 - smoothstep(0.24, 0.34, length(vec2(nq.x + 1.02, nq.y * 0.62)))), tip = smoothstep(0.74, 0.82, nq.x + 0.1 * (1.0 - nq.y * nq.y) - 0.1);
      float lum = dot(c, vec3(0.3, 0.59, 0.11)); vec3 nc = mix(c * vec3(1.06, 0.93, 0.95) + lum * 0.05, c * 0.72 + lum * 0.42, moon * 0.5); nc = mix(nc, vec3(lum) * vec3(1.35, 1.27, 1.14) + 0.06, tip * 0.8);
      k *= mix(vec3(1.0), vec3(0.62, 0.42, 0.38), rim * (1.0 - rsNail) * 0.8); c = mix(c, nc, rsNail); k = mix(k, vec3(1.0), rsNail); rsDg.y = exp(-pow((nr - 1.0) * 8.0, 2.0)) * up; }
    c *= mix(vec3(1.0), k, rsK);
    // hairs: thickest on the back and outside of the forearm, a few on the back of the hand and the fingers' first bones, none inside
    float hz = (1.0 - fg) * smoothstep(-0.85, 0.15, vSB.z + 0.3 * bl) * (u < 0.5 ? smoothstep(-0.5, 0.15, u) : mix(1.0, 0.3, smoothstep(0.47, 0.6, u)) * (1.0 - smoothstep(0.8, 0.95, u))) + fg * 0.4 * (1.0 - th) * smoothstep(0.3, 0.8, fb) * smoothstep(0.35, 0.5, s) * (1.0 - smoothstep(0.65, 0.85, s));
    float ha = max(mix(b.a, a.a, wz), mix(b2.a, a2.a, wz) * smoothstep(0.35, 0.6, rsOwn.x)) * hz * smoothstep(0.0, 0.5, rsOwn.x) * rsK * (1.0 - rsNail); c = mix(c, min(rsHair, c * 0.75), min(ha * (0.5 + 0.55 * rsOwn.x), 0.92));
    rsWet = (1.0 - ha) * (0.85 + 0.5 * bl) * (1.0 - 0.6 * mp.a * on);
    // (under a sleeve's end or a band: its shade on the skin)
    c *= mix(vec3(1.0), vec3(0.5, 0.36, 0.33), pow(rsSh, 2.5) * 0.85);
    // (a check shirt's checks drawn again, sharp: its picture has five dots to a check. The same two colours and size, square to the sleeve, its own folds' shade kept)
    if (rsC > 0.5 && rsCheck.x > 0.0 && vSB.w < -0.75) { float sy = vSQ.y < 0.0 ? -1.0 : 1.0; vec2 ck = vec2(vSQ.x / rsCheck.y, atan(vSQ.y - sy * rsCheck.z, vSQ.z - rsCheck.w) * rsCheck.x / 6.28318), fw = vec2(fwidth(ck.x), rsCheck.x * 0.1592 * length(fwidth(vSQ.yz)) / max(length(vec2(vSQ.y - sy * rsCheck.z, vSQ.z - rsCheck.w)), 0.01)), tr = abs(fract(ck) - 0.5) * 2.0, st2 = mix(smoothstep(vec2(0.5) - fw * 2.0, vec2(0.5) + fw * 2.0, tr), vec2(0.5), clamp(fw * 1.6 - 0.5, 0.0, 1.0));
      vec3 far = textureLod(map, vMapUv, 5.0).rgb; float sh = clamp(dot(far, vec3(0.3, 0.59, 0.11)) / 0.16, 0.55, 1.2); c = vec3(0.7, 0.53, 0.65) * mix(vec3(1.0), vec3(0.33, 0.15, 0.24), st2.x) * mix(vec3(1.0), vec3(0.33, 0.15, 0.24), st2.y) * sh; }
    // (Ben's: his arm's brown had run onto the cloth's edge in his picture: the cloth's own colour there)
    if (rsC > 0.5 && rsCheck.x < 0.0 && vSB.w < -0.75) c = mix(c, vec3(0.4, 0.34, 0.26), smoothstep(1.9, 2.8, c.r / max(c.b, 0.004)));
    // a sleeve: its weave, its soft folds, the line of stitches 2cm from its end
    if (rsC > 0.5) { float e = vSB.w < -0.75 ? vSA.w * 40.0 : 40.0, hemL = e - 19.0, st = exp(-hemL * hemL * 2.2), run = (vSQ.y * 0.7 + vSQ.z) * 2200.0; c *= 1.0 - 0.28 * st * (0.55 + 0.45 * sin(run)); c *= 1.0 - 0.1 * exp(-(hemL - 1.6) * (hemL - 1.6) * 0.5); c *= 1.0 + (m4.b - 0.5) * 0.07; rsGm = vec2(hemL * st * 0.55, 0.0) * step(e, 38.0);
      vec2 wv = vSQ.yz * 5200.0; float q = (1.0 - smoothstep(0.35, 1.2, fwidth(vSQ.x) * 5200.0)), ya = mix(wv.x, wv.y, wz), xa = vSQ.x * 5200.0, tw = sin(xa + ya) * sin(xa - ya); rsG1 = vec2(cos(xa + ya), cos(xa - ya)) * 0.1 * q * wz + rsG1 * 0.25; rsG2 = vec2(cos(xa + ya), cos(xa - ya)) * 0.1 * q * (1.0 - wz) + rsG2 * 0.25; c *= 1.0 + 0.05 * tw * q;
      vec2 f1 = vec2(vSQ.x * 1.1 + vSQ.z * 1.6, vSQ.y * 2.6 - vSQ.x * 0.9), f2 = f1 + vec2(0.012, 0.0), f3 = f1 + vec2(0.0, 0.012); float h1 = textureLod(rsSheet, f1, 4.5).b; rsDg = (vec2(textureLod(rsSheet, f2, 4.5).b, textureLod(rsSheet, f3, 4.5).b) - h1) * 2.2; }
    rsRat = c / max(diffuseColor.rgb, vec3(0.004)); diffuseColor.rgb = c; }`;
const NRM = `
  if (rsC > 0.5) { vec3 X = normalize(vSX), Y = normalize(vSY), Z = cross(X, Y), g = X * (rsG1.x + rsG2.x - rsGm.x + rsDg.x) + Y * (rsG1.y + rsDg.y) + Z * (rsG2.y + rsDg.y * 0.5); g -= normal * dot(g, normal); normal = normalize(normal - g); }
  if (rsK > 0.01) { vec3 X = normalize(vSX), Y = normalize(vSY), Z = cross(X, Y); 
    vec3 g = (X * rsG1.x + Y * rsG1.y + X * rsG2.x + Z * rsG2.y) * 0.62 * (1.0 - rsNail);
    // (the flat map's own across: which way 'vSA.y' grows on the screen, and along a finger the same)
    vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1); dt = abs(dt) < 1e-12 ? 1e-12 : dt;
    vec3 gl = (dFdx(vSA.y) * r1 + dFdy(vSA.y) * r2) / dt, gs = (dFdx(vSA.z) * r1 + dFdy(vSA.z) * r2) / dt; gl /= max(length(gl), 1e-4); gs /= max(length(gs), 1e-4);
    g += X * rsGm.x - gl * rsGm.y; g -= gs * rsDg.x;
    g -= normal * dot(g, normal); normal = normalize(normal - g * rsK); }`;
// the shine: a soft one of the sun, and the sky's along the edges. (Real skin: about 3% straight on, oilier than cloth, duller than wax)
const SHINE = `
  #ifdef WX_LIT
  if (rsK > 0.01) { vec3 V = normalize(vViewPosition); float nv = clamp(dot(normal, V), 0.0, 1.0), fr = pow(1.0 - nv, 5.0), ro = mix(1.0, 0.0, rsNail);
    if (wxqReal) { vec3 H = normalize(V + wxqSunD); float nh = clamp(dot(normal, H), 0.0, 1.0), nl = clamp(dot(normal, wxqSunD), 0.0, 1.0), fh = 0.028 + 0.972 * pow(1.0 - clamp(dot(V, H), 0.0, 1.0), 5.0);
      float sp = mix(pow(nh, 190.0) * 9.0, pow(nh, 14.0) * 0.75 + pow(nh, 46.0) * 1.1, ro); outgoingLight += wxqSunC * wxqSun * nl * fh * sp * rsK * mix(1.3, rsWet, ro); }
    outgoingLight += irradiance * 0.3183 * (0.02 + 0.3 * fr) * rsK * mix(2.2, rsWet, ro); }
  #endif
  #include <opaque_fragment>`;
export function skinMat(m, who, axes, el) {
  const o = OWN[who] || DEF, prev = m.onBeforeCompile, key = m.customProgramCacheKey(), hc = new THREE.Color(o.col);
  const own = { rsOwn: { value: new THREE.Vector4(o.hair, o.vein, o.line, 0) }, rsHair: { value: new THREE.Vector3(hc.r, hc.g, hc.b) }, rsCheck: { value: new THREE.Vector4(o.check ? o.check[0] : 0, o.check ? o.check[1] : 1, el ? Math.abs(el.y) : 0, el ? el.z : 0) }, rsAxL: { value: axes.L || new THREE.Vector3(1, 0, 0) }, rsAxR: { value: axes.R || new THREE.Vector3(-1, 0, 0) }, rsSheet: U.rsSheet, rsMap: U.rsMap };
  m.userData.armSkin = own;
  m.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); Object.assign(sh.uniforms, own);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 rsA, rsB, rsI2, rsW2; varying vec4 vSA, vSB; varying vec3 vSX, vSY, vSQ; uniform vec3 rsAxL, rsAxR; float rsOut = 0.0;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += normal * rsOut;      // (a bracelet sits on the skin, not half in it: 1.1mm)').replace('#include <skinnormal_vertex>', VERT.replace(' vSP = position;', '').replace('SKINNORMAL', () => THREE.ShaderChunk.skinnormal_vertex.replace('skinMatrix = bindMatrixInverse', 'if (rsW2.w < 0.5 && rsW2.x > 0.0) skinMatrix += rsW2.x * getBoneMatrix(rsI2.x) + rsW2.y * getBoneMatrix(rsI2.y) + rsW2.z * getBoneMatrix(rsI2.z);\n skinMatrix = bindMatrixInverse')))
      // (w: 1 where a skin has no such list, whatever the chip was last left holding: the hands)
      // (a point half way between two follows the bones of both: up to seven, where three.js has four)
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\n  if (rsW2.w < 0.5 && rsW2.x > 0.0) transformed += (bindMatrixInverse * (getBoneMatrix(rsI2.x) * skinVertex * rsW2.x + getBoneMatrix(rsI2.y) * skinVertex * rsW2.y + getBoneMatrix(rsI2.z) * skinVertex * rsW2.z)).xyz;\n#endif');
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD);
    f = f.replace('#include <alphamap_fragment>', COL + '\n  #include <alphamap_fragment>');
    f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= rsRat;');
    f = f.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ?', '(gl_FrontFacing || rsK > 0.5) ?')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + NRM).replace('#include <opaque_fragment>', SHINE);
    sh.fragmentShader = f; };
  m.customProgramCacheKey = () => 'rsskin|' + key; m.needsUpdate = true; return m;
}
export async function armSkin(mesh, rag, arm, who, full) {
  await skinPictures(); const g = mesh.geometry; if (!rag.digits) return null; const axes = armPlaces(g, rag, arm), ends = pieces(g, full, arm); skinMat(mesh.material, who, axes, arm.L.el); const out = [hems(g, ends, arm), rounder(g)].filter(Boolean), B = g.attributes.rsB.array, kinds = { skin: 0, band: 0, sleeve: 0 };
  for (const i of new Set(g.index.array)) kinds[B[i * 4 + 3] < -100 ? 'sleeve' : B[i * 4 + 3] < -30 ? 'band' : 'skin']++;
  g.userData = { ...g.userData, kinds, skinBytes: g.attributes.rsA.array.byteLength + B.byteLength }; once(g.attributes.rsA); once(g.attributes.rsB); return out;
}
