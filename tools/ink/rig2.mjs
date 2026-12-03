// 2.5D body rig for the bold-comic-ink Ronnie and Chloe: a 3D skeleton (metres) projected at any yaw,
// drawn as layered SVG parts (thigh/shin/foot, upper arm/forearm/hand, pelvis, torso, neck, head) in cm.
// Every limb part is a <g id=...> with its shape in LOCAL coords (origin at its proximal joint, bone
// along +y) and transform="translate(joint) rotate(angle)", so the parts can be re-posed/animated.
// yaw: 0 = facing viewer, -90 = facing left (side left), +90 = facing right, 180 = back.
// No imports: this file is also inlined into walk_test.html.

export const INK = '#120c0a';
export const PEOPLE = {
  ronnie: {
    id: 'ronnie', H: 1.80, chinY: 1.565, hipX: 0.135, hipY: 0.90, kneeY: 0.48, ankleY: 0.085, sway: 0.022,
    neck: { y0: 1.44, y1: 1.62, r: 0.076 },
    // heavier build: broad shoulders, round belly pushing the tee out front and sides
    shirt: [[1.515, .08, .072, .072], [1.495, .17, .095, .095], [1.465, .245, .125, .11], [1.425, .29, .15, .125], [1.34, .31, .195, .135], [1.24, .35, .29, .145], [1.15, .39, .35, .15], [1.075, .395, .355, .15]],
    belly: [[1.14, .33, .29, .14], [1.11, .38, .34, .15], [1.06, .385, .345, .15], [0.995, .35, .31, .148], [0.955, .29, .23, .142]], // bare belly strip under the riding-up tee
    pelvis: [[1.00, .29, .23, .15], [0.95, .29, .2, .15], [0.905, .272, .15, .145], [0.875, .225, .125, .135]],
    thighR: [.135, .088], shinR: [.084, .068],
    sh: { x: .262, y: 1.405 }, upper: .30, fore: .27, hand: .19, upperR: [.082, .066], foreR: [.066, .048], handW: [.064, .108], sleeve: { to: .5, r: .092 }, abd: .34,
    foot: { len: .32, w: .12, hb: .075, ah: .085 },
    stride: 1.18, period: 1.0,
    col: { skin: '#e7b597', skinSh: '#b97a5e', shirt: '#5a5e66', shirtSh: '#3f434a', jeans: '#3d5d8c', jeansSh: '#2a4166', jeansSeam: '#c9973a', shoe: '#f3f1ec', sole: '#d6d3cc', hair: '#221914' },
  },
  chloe: {
    id: 'chloe', H: 1.68, chinY: 1.465, hipX: 0.088, hipY: 0.85, kneeY: 0.462, ankleY: 0.08,
    neck: { y0: 1.34, y1: 1.52, r: 0.046 },
    skin: [[1.45, .052, .048, .048], [1.42, .10, .062, .062], [1.39, .148, .075, .072], [1.36, .178, .09, .075], [1.32, .182, .118, .08], [1.24, .165, .145, .088], [1.14, .132, .105, .08], [1.08, .128, .095, .082], [1.03, .14, .098, .09], [0.98, .155, .10, .10]],
    top: { y0: 1.352, y1: 1.045, grow: 1.05 },
    pelvis: [[1.005, .148, .10, .10], [0.95, .168, .105, .11], [0.885, .178, .10, .118], [0.845, .15, .09, .105]],
    thighR: [.08, .052], shinR: [.05, .041],
    sh: { x: .166, y: 1.345 }, upper: .28, fore: .25, hand: .17, upperR: [.044, .035], foreR: [.035, .026], handW: [.04, .078], sleeve: { to: .36, r: .052 }, abd: .15,
    foot: { len: .285, w: .105, hb: .065, ah: .078 },
    stride: 1.08, period: 0.915,
    col: { skin: '#f2c2aa', skinSh: '#d08e7a', top: '#f6f2ec', topSh: '#cfc6bb', jeans: '#a9c6e4', jeansSh: '#7d9fc6', jeansSeam: '#d9a441', shoe: '#fbfaf7', sole: '#dcd8d0', hair: '#3d2418' },
  },
};

const f = (n) => Math.round(n * 100) / 100;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
function cr(p, closed = false) {
  if (p.length < 2) return '';
  const P = closed ? [p[p.length - 1], ...p, p[0], p[1]] : [p[0], ...p, p[p.length - 1]];
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  const n = closed ? p.length : p.length - 1;
  for (let i = 1; i <= n; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
const poly = (p) => 'M' + p.map(q => `${f(q[0])},${f(q[1])}`).join('L') + 'Z';
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// ---------------- poses ----------------
// returns local 3D joints: x = character's LEFT, y up, z forward (metres)
export function standPose(P) {
  const legs = {};
  for (const [s, sx] of [['L', 1], ['R', -1]]) legs[s] = legIK(P, sx, P.hipY - 0.004, [sx * P.hipX * 1.05, P.ankleY, 0.0], 0);
  return finish(P, { hipY: P.hipY - 0.004, legs, arms: { L: arm(P, 1, 0.02, 0.12), R: arm(P, -1, 0.02, 0.12) }, dy: -0.004 });
}
function footAt(P, p, Zp) { // planted-foot model: heel rocker, flat, toe rocker; swing in between
  const { hb, ah, len } = P.foot, tl = len - hb, a0 = 0.3, a1 = -0.62;
  const rot = (z, y, a) => [z * Math.cos(a) - y * Math.sin(a), z * Math.sin(a) + y * Math.cos(a)];
  const heelStrike = (Z) => { const v = rot(hb, ah, a0); return { z: Z - hb + v[0], y: v[1], a: a0 }; };
  if (p < 0.1) { const a = a0 * (1 - smooth(p / 0.1)); const v = rot(hb, ah, a); return { z: Zp - hb + v[0], y: v[1], a }; }
  if (p < 0.38) return { z: Zp, y: ah, a: 0 };
  const toeOff = (q) => { const a = a1 * Math.pow(q, 1.6); const v = rot(-tl, ah, a); return { z: Zp + tl + v[0], y: v[1], a }; };
  if (p < 0.6) return toeOff((p - 0.38) / 0.22);
  const u = (p - 0.6) / 0.4, A = toeOff(1), B = heelStrike(Zp + P.stride);
  const su = smooth(u);
  return { z: lerp(A.z, B.z, su), y: lerp(A.y, B.y, u) + 0.075 * Math.sin(Math.PI * Math.pow(u, 0.75)), a: lerp(a1, a0, smooth(Math.min(1, u * 1.15))) };
}
export function walkPose(P, ph) { // ph in [0,1): one full cycle (two steps); body moves P.stride per cycle
  const S = P.stride, Zhip = S * ph, L1 = P.hipY - P.kneeY, L2 = P.kneeY - P.ankleY, Lmax = (L1 + L2) * 0.994;
  const feet = {};
  for (const [s, o] of [['L', 0], ['R', 0.5]]) {
    const tau = ph + o, n = Math.floor(tau), p = tau - n, Zp = S * (n + 0.25 - o);
    const ft = footAt(P, p, Zp); ft.rel = ft.z - Zhip; ft.stance = p < 0.6; feet[s] = ft;
  }
  let hipY = P.hipY - 0.012;
  for (const s of ['L', 'R']) { const ft = feet[s]; if (ft.stance && Lmax > Math.abs(ft.rel)) hipY = Math.min(hipY, ft.y + Math.sqrt(Lmax * Lmax - ft.rel * ft.rel)); }
  const legs = {};
  for (const [s, sx] of [['L', 1], ['R', -1]]) legs[s] = legIK(P, sx, hipY, [sx * P.hipX * 0.9, feet[s].y, feet[s].rel], feet[s].a);
  const th = (l) => Math.atan2(l.knee[2] - l.hip[2], l.hip[1] - l.knee[1]);
  const aL = 0.5 * th(legs.R) + 0.03, aR = 0.5 * th(legs.L) + 0.03;
  const arms = { L: arm(P, 1, aL, 0.25 + 0.4 * Math.max(0, aL), hipY - P.hipY), R: arm(P, -1, aR, 0.25 + 0.4 * Math.max(0, aR), hipY - P.hipY) };
  return finish(P, { hipY, legs, arms, dy: hipY - P.hipY, swayX: (P.sway || 0) * Math.cos(2 * Math.PI * (ph - 0.3)), jig: P.belly ? 0.03 * Math.sin(4 * Math.PI * (ph - 0.12)) : 0 });
}
function legIK(P, sx, hipY, ank, pitch) {
  const L1 = P.hipY - P.kneeY, L2 = P.kneeY - P.ankleY;
  const hip = [sx * P.hipX, hipY, 0];
  let dz = ank[2], dyy = ank[1] - hipY, d = Math.hypot(dz, dyy);
  const max = L1 + L2 - 1e-4;
  if (d > max) { dz *= max / d; dyy *= max / d; d = max; }
  const ankle = [ank[0], hipY + dyy, dz];
  const cosA = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), A = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const ux = dz / d, uy = dyy / d; // in (z,y)
  const c = [[Math.cos(A), -Math.sin(A)], [Math.cos(-A), -Math.sin(-A)]].map(([ca, sa]) => [ux * ca - uy * sa, ux * sa + uy * ca]);
  const k = c[0][0] > c[1][0] ? c[0] : c[1];
  const knee = [lerp(hip[0], ankle[0], L1 / (L1 + L2)), hipY + k[1] * L1, k[0] * L1];
  return { hip, knee, ankle, pitch };
}
function arm(P, sx, psi, gam, dy = 0) {
  const sh = [sx * P.sh.x, P.sh.y + dy, 0], b = P.abd;
  const up = [sx * Math.sin(b), -Math.cos(psi) * Math.cos(b), Math.sin(psi) * Math.cos(b)];
  const el = sh.map((v, i) => v + up[i] * P.upper);
  const fd = [sx * Math.sin(b) * 0.5, -Math.cos(psi + gam), Math.sin(psi + gam)]; const n = Math.hypot(...fd); fd.forEach((v, i) => fd[i] = v / n);
  const wr = el.map((v, i) => v + fd[i] * P.fore);
  const hd = [fd[0], -Math.cos(psi + gam + 0.12), Math.sin(psi + gam + 0.12)];
  const ha = wr.map((v, i) => v + hd[i] * P.hand);
  return { sh, el, wr, ha, sx };
}
function finish(P, pose) { pose.P = P; return pose; }

// ---------------- drawing ----------------
// opt: { yaw (deg), elev (deg), heads: {views}, ink: {out, inn} (cm), idp: id prefix, hatchId }
export function drawFigure(P, pose, opt) {
  const yaw = opt.yaw * Math.PI / 180, cy = Math.cos(yaw), sy = Math.sin(yaw);
  const e = (opt.elev || 0) * Math.PI / 180, ce = Math.cos(e), se = Math.sin(e);
  const bs = opt.bs || 1, hs = opt.hs || 1;
  const OUT = opt.ink.out / bs, INN = opt.ink.inn / bs, C = P.col, idp = opt.idp || P.id;
  const Zs = (q) => -q[0] * sy + q[2] * cy;
  const swx = pose.swayX || 0, sw = (q) => swx * Math.max(0, Math.min(1, (q[1] - 0.12) / 0.45)); // lateral weight shift; planted feet stay put
  const pr = (q) => [100 * ((q[0] + sw(q)) * cy + q[2] * sy), 100 * (-q[1] * ce + Zs([q[0] + sw(q), q[1], q[2]]) * se)];
  const ink = (w = OUT) => `stroke="${INK}" stroke-width="${f(w)}" stroke-linejoin="round" stroke-linecap="round"`;
  const hatch = `url(#${opt.hatchId})`;
  const shadeFill = (col, d, op = 0.55) => `<path d="${d}" fill="${col}" opacity="${op}"/><path d="${d}" fill="${hatch}"/>`;
  const dy = pose.dy;
  const items = [];
  const add = (key, svg, head) => items.push({ key, svg: head || bs === 1 ? svg : `<g transform="scale(${bs})">${svg}</g>` });
  const side = Math.abs(sy) > 0.8, sideish = Math.abs(sy) > 0.3;

  // --- limb part in local coords ---
  function limb(id, a, b, r1, r2, fill, sh, o = {}) {
    const A = pr(a), B = pr(b); let dx = B[0] - A[0], dyy = B[1] - A[1]; let L = Math.hypot(dx, dyy);
    const ang = L < 1e-6 ? 0 : Math.atan2(dyy, dx) * 180 / Math.PI - 90;
    const R1 = r1 * 100, R2 = r2 * 100, ext = (o.ext || 0) * 100;
    let d;
    if (o.flatEnd) d = `M${f(-R1)},0 A${f(R1)},${f(R1)} 0 0 1 ${f(R1)},0 L${f(R2)},${f(L + ext)} L${f(-R2)},${f(L + ext)}Z`;
    else d = `M${f(-R1)},0 A${f(R1)},${f(R1)} 0 0 1 ${f(R1)},0 L${f(R2)},${f(L)} A${f(R2)},${f(R2)} 0 0 1 ${f(-R2)},${f(L)}Z`;
    const rad = ang * Math.PI / 180, sgn = Math.cos(rad) >= 0 ? 1 : -1; // which local side is screen-right
    const shd = poly([[sgn * R1 * 0.45, 0], [sgn * R1 * 0.95, 0], [sgn * R2 * 0.95, L + ext], [sgn * R2 * 0.45, L + ext]]);
    let s = `<path d="${d}" fill="${fill}"/>` + shadeFill(sh, shd, 0.5);
    if (o.extra) s += o.extra(L, R1, R2, sgn, ext);
    const tr = `transform="translate(${f(A[0])},${f(A[1])}) rotate(${f(ang)})"`;
    return { ink: `<path ${tr} d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${f(OUT * 2)}" stroke-linejoin="round"/>`, body: `<g id="${idp}_${id}" ${tr}>${s}</g>` };
  }

  // --- torso silhouettes ---
  function ring(lv, t) { const [y0, w, df, db, lift = 0] = lv; const y = y0 + lift * Math.max(0, Math.sin(t)); const c = Math.cos(t), s = Math.sin(t); return [w * c, y, (s > 0 ? df : db) * s]; }
  const N = 48;
  function ext(lv, dyo) { // projected extents + visible front arc of one cross-section ring
    const pts = []; for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 2; const q = ring(lv, t); q[1] += dyo; pts.push({ t, X: pr(q), z: Zs(q) }); }
    let mi = 0, ma = 0; pts.forEach((p, i) => { if (p.X[0] < pts[mi].X[0]) mi = i; if (p.X[0] > pts[ma].X[0]) ma = i; });
    // arc from mi to ma through larger z
    const walk = (dir) => { const a = []; for (let i = mi; ; i = (i + dir + N) % N) { a.push(pts[i]); if (i === ma) break; } return a; };
    const a1 = walk(1), a2 = walk(-1); const zf = (a) => a.reduce((s, p) => s + p.z, 0) / a.length;
    const front = zf(a1) >= zf(a2) ? a1 : a2;
    return { l: pts[mi].X, r: pts[ma].X, front: front.map(p => p.X), back: (front === a1 ? a2 : a1).map(p => p.X) };
  }
  function section(levels, dyo, topArc, botArc, grow = 1, trim = 1) {
    const E = levels.map(lv => ext([lv[0], lv[1] * grow, lv[2] * grow, lv[3] * grow], dyo));
    const left = E.map(e => e.l), right = E.map(e => e.r);
    const top = topArc ? E[0].front.slice().reverse() : [];
    const bot = botArc ? E[E.length - 1].front : [];
    const pts = [...left, ...bot.slice(trim, bot.length - trim), ...right.slice().reverse(), ...top.slice(1, -1)];
    return { pts, left, right, E };
  }
  const sectionPath = (S) => {
    // smooth sides, sharp-ish arcs
    return cr(S.pts, true);
  };
  const shadowBand = (S, k = 0.3) => poly([...S.right, ...S.right.slice().reverse().map((p, i) => { const j = S.right.length - 1 - i; const l = S.left[j]; return [p[0] - (p[0] - l[0]) * k, p[1]]; })]);
  // 3D curve on a surface -> polyline of visible parts
  function curve3(fn, n, vis, w, col = INK, op = 1) {
    let s = '', seg = [];
    const flush = () => { if (seg.length > 1) s += `<path d="${cr(seg)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linecap="round" opacity="${op}"/>`; seg = []; };
    for (let i = 0; i <= n; i++) { const t = i / n; const q = fn(t); if (vis(t, q)) seg.push(pr(q)); else flush(); }
    flush(); return s;
  }
  const facing = (nx, nz) => -nx * sy + nz * cy; // normal (local x,z) towards viewer

  // --- legs (collected; drawn with the trouser seat as one shape below) ---
  const X = { f, cr, poly, INK, ink, shadeFill, OUT, INN, C, idp, pr, ring, curve3, section, sectionPath, shadowBand, facing, dy, opt, lerp, hatch, bs, hs };
  const LEGS = [];
  for (const s of ['L', 'R']) {
    const l = pose.legs[s], sx = s === 'L' ? 1 : -1;
    const foot = drawFoot(l, sx);
    const shin = P.squad ? limb(`shin_${s}`, l.knee, l.ankle, P.shinR[0], P.shinR[1], C.shin || C.jeans, C.shinSh || C.jeansSh, { flatEnd: true, ext: 0.018, extra: (L, R1, R2, sg, ex) => (P.shinExtra ? P.shinExtra(s, L, R1, R2, sg, ex, X) : '') }) : limb(`shin_${s}`, l.knee, l.ankle, P.shinR[0], P.shinR[1], C.jeans, C.jeansSh, { flatEnd: true, ext: 0.018, extra: (L, R1, R2, sg, ex) => `<path d="M${f(-R2)},${f(L + ex - 2.2)} L${f(R2)},${f(L + ex - 2.2)}" stroke="${C.jeansSh}" stroke-width="${f(INN * 0.8)}"/><path d="${cr([[-R1 * 0.5, R1 * 0.2], [-R1 * 0.1, R1 * 0.6], [R1 * 0.3, R1 * 0.3]])}" fill="none" stroke="${INK}" stroke-width="${f(INN * 0.7)}" opacity=".5"/>` });
    const thigh = P.squad ? limb(`thigh_${s}`, l.hip, l.knee, P.thighR[0], P.thighR[1], C.thigh || C.jeans, C.thighSh || C.jeansSh, { extra: (L, R1, R2, sg) => (P.thighExtra ? P.thighExtra(s, L, R1, R2, sg, X) : '') }) : limb(`thigh_${s}`, l.hip, l.knee, P.thighR[0], P.thighR[1], C.jeans, C.jeansSh, { extra: (L, R1, R2) => `<path d="${cr([[-R2 * 0.6, L - R2 * 0.9], [0, L - R2 * 0.6], [R2 * 0.5, L - R2 * 1.1]])}" fill="none" stroke="${INK}" stroke-width="${f(INN * 0.7)}" opacity=".45"/>` });
    const zk = Zs([(l.hip[0] + l.ankle[0]) / 2, 0, (l.knee[2] + l.ankle[2]) / 2]);
    LEGS.push({ s, foot, shin, thigh, zk, near: Zs(l.hip) > 0 });
  }
  function drawFoot(l, sx) {
    const { len, w, hb, ah } = P.foot, tl = len - hb, a = l.pitch;
    const out = sx * 0.06; // slight toe-out
    const toW = (x, y, z) => { // foot-local (x lateral, y up, z fwd) relative to ankle -> local body
      y -= ah; const cz = z * Math.cos(a) - y * Math.sin(a), cyy = z * Math.sin(a) + y * Math.cos(a);
      const xr = x * Math.cos(out) + cz * Math.sin(out), zr = -x * Math.sin(out) + cz * Math.cos(out);
      return [l.ankle[0] + xr, l.ankle[1] + cyy, l.ankle[2] + zr];
    };
    const outline = (k, h) => { const r = []; for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; const zc = (tl - hb) / 2, zr = (tl + hb) / 2; const z = zc + zr * Math.sin(t); const wz = w / 2 * k * (z > tl - 0.07 ? 0.82 + 0.18 * Math.cos((z - (tl - 0.07)) / 0.07 * 1.2) : z < -hb + 0.04 ? 0.85 : 1); r.push([wz * Math.cos(t), h, z]); } return r; };
    const sole0 = outline(1, 0), sole1 = outline(1, 0.028);
    const upper = [...outline(0.92, 0.062).filter(p => p[2] > tl - 0.08), ...outline(0.85, ah + 0.035).filter(p => p[2] < 0.05), ...outline(0.82, 0.092).filter(p => p[2] > 0 && p[2] < tl - 0.06)];
    const A = pr(l.ankle);
    const P2 = (q) => { const r = pr(toW(...q)); return [r[0] - A[0], r[1] - A[1]]; };
    const up = hull([...sole1, ...upper].map(P2)), so = hull([...sole0, ...sole1].map(P2));
    let s = `<path d="${cr(up, true)}" fill="${C.shoe}" ${ink()}/>`;
    s += `<path d="${cr(so, true)}" fill="${C.sole}" ${ink(INN)}/>`;
    // laces (top), side stripe (outer side if facing)
    const lace = [[0, 0.07, 0.02], [0, 0.062, 0.07], [0, 0.052, 0.12]];
    s += `<path d="${cr(lace.map(P2))}" fill="none" stroke="${INK}" stroke-width="${f(INN * 0.8)}" opacity=".55"/>`;
    for (const sd of [1, -1]) { if (facing(sd * Math.cos(out), -sd * Math.sin(out)) < 0.25) continue; const st = [[sd * w * 0.47, 0.04, -0.02], [sd * w * 0.49, 0.055, 0.06], [sd * w * 0.47, 0.035, 0.13]]; s += `<path d="${cr(st.map(P2))}" fill="none" stroke="${C.stripe || (C.jeansSeam === '#c9973a' ? '#2a2f3a' : '#9fb8d8')}" stroke-width="${f(INN * 1.3)}" stroke-linecap="round" opacity=".8"/>`; }
    return `<g id="${idp}_foot_${sx > 0 ? 'L' : 'R'}" transform="translate(${f(A[0])},${f(A[1])})">${s}</g>`;
  }

  // --- pelvis (jeans) ---
  {
    const S = section(P.pelvis, dy, false, true);
    const d = sectionPath(S);
    const seatInk = `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${f(OUT * 2)}" stroke-linejoin="round"/>`;
    let s = `<path d="${d}" fill="${C.pelvis || C.jeans}"/>` + `<g clip-path="url(#${idp}_pclip)">${shadeFill(C.pelvisSh || C.jeansSh, shadowBand(S, 0.28), 0.5)}</g>`;
    const top = P.pelvis[0];
    s += curve3((t) => { const q = ring([top[0] - 0.035, top[1], top[2], top[3]], t * Math.PI * 2); q[1] += dy; return q; }, 40, (t) => facing(Math.cos(t * Math.PI * 2), Math.sin(t * Math.PI * 2)) > 0.05, INN * 0.8, INK, 0.6);
    // fly + front pockets
    s += curve3((t) => [0, top[0] - 0.035 - t * 0.14 + dy, top[2] * (1 - t * 0.15)], 6, () => facing(0, 1) > 0.15, INN * 0.8, INK, 0.6);
    for (const sd of [1, -1]) {
      s += curve3((t) => { const a = Math.PI / 2 - sd * (0.55 + t * 0.5); const q = ring([top[0] - 0.035 - t * 0.07, top[1], top[2], top[3]], a); q[1] += dy; return q; }, 8, (t, q) => facing(Math.cos(Math.PI / 2 - sd * 0.8), Math.sin(Math.PI / 2 - sd * 0.8)) > 0.1, INN * 0.8, INK, 0.5);
      // back pockets
      const bp = [[0.03, -0.02], [0.13, -0.02], [0.12, -0.12], [0.08, -0.14], [0.04, -0.12]].map(([x, yy]) => { const a = -Math.PI / 2 + sd * Math.asin(Math.min(1, x / top[1])); const q = ring([top[0] - 0.05 + yy, top[1], top[2], top[3] * 1.05], a); q[1] += dy; return q; });
      if (facing(sd * 0.3, -1) > 0.6) s += `<path d="${cr(bp.map(pr), true)}" fill="none" stroke="${INK}" stroke-width="${f(INN * 0.8)}" opacity=".55"/>`;
    }
    if (P.pelvisExtra) s += P.pelvisExtra(X, S);
    const seat = `<g id="${idp}_seat"><clipPath id="${idp}_pclip"><path d="${d}"/></clipPath>${s}</g>`;
    // trousers = seat + legs as ONE outlined shape (all ink underlays first, then fills); in side-ish views the far
    // leg is its own layer behind so the near leg keeps an outline where they cross
    const split = Math.abs(sy) > 0.85; // only true side views split the far leg; 3/4 = one trouser shape
    const legSort = LEGS.slice().sort((a, b) => a.zk - b.zk);
    const one = (L) => `<g id="${idp}_leg_${L.s}">${L.foot}<g id="${idp}_leg_${L.s}_ink">${L.shin.ink}${L.thigh.ink}</g>${L.shin.body}${L.thigh.body}</g>`;
    const far = split ? legSort.filter(L => !L.near) : [], rest = split ? legSort.filter(L => L.near) : legSort;
    for (const L of far) add(-1, one(L));
    add(0, `<g id="${idp}_trousers">${rest.map(L => L.foot).join('')}<g id="${idp}_trousers_ink">${seatInk}${rest.map(L => L.shin.ink + L.thigh.ink).join('')}</g>${rest.map(L => `<g id="${idp}_leg_${L.s}">${L.shin.body}${L.thigh.body}</g>`).join('')}${seat}</g>`);
  }

  // --- torso, neck, chain ---
  {
    let s = '';
    const nk = hs > 1 ? { ...P.neck, r: P.neck.r * 1.3 } : P.neck, nA = pr([0, nk.y0 + dy, 0]), nB = pr([0, nk.y1 + dy, 0]);
    const neckD = `M${f(nA[0] - nk.r * 100)},${f(nA[1])} L${f(nB[0] - nk.r * 100)},${f(nB[1])} L${f(nB[0] + nk.r * 100)},${f(nB[1])} L${f(nA[0] + nk.r * 100)},${f(nA[1])}Z`;
    s += `<g id="${idp}_neck"><path d="${neckD}" fill="${C.skin}" ${ink()}/>${shadeFill(C.skinSh, poly([[nA[0] + nk.r * 40, nA[1]], [nB[0] + nk.r * 40, nB[1]], [nB[0] + nk.r * 100, nB[1]], [nA[0] + nk.r * 100, nA[1]]]))}${P.id === 'ronnie' && Math.abs(sy) < 0.95 && cy > -0.3 ? `<path d="${neckD}" fill="url(#${opt.stubId})" opacity=".6"/>` : ''}<path d="${neckD}" fill="none" ${ink()}/></g>`;
    if (P.squad) { s += P.torso(X); } else if (P.id === 'ronnie') {
      if (P.belly) { // bare belly (jiggles a little on each step), overhanging the waistband
        const jg = pose.jig || 0, BL = P.belly.map(([y, w, df, db], i) => [y + jg * 0.5 * (i / 3), w * (1 + jg * 0.6), df * (1 + jg * 1.6), db]);
        const SB = section(BL, dy, false, true), db2 = sectionPath(SB);
        s += `<clipPath id="${idp}_bclip"><path d="${db2}"/></clipPath><path d="${db2}" fill="${C.skin}" ${ink()}/><g clip-path="url(#${idp}_bclip)">${shadeFill(C.skinSh, shadowBand(SB, 0.3), 0.5)}</g>`;
        const bb = ring([1.025 + jg * 0.3, BL[1][1], BL[1][2], BL[1][3]], Math.PI / 2); bb[1] += dy; const B = pr(bb);
        if (facing(0, 1) > 0.25) s += `<path d="M${f(B[0] - 1.3)},${f(B[1] - 0.4)} q1.3,1.6 2.6,0" fill="none" stroke="${INK}" stroke-width="${f(INN * 0.9)}" stroke-linecap="round"/>`;
      }
      const S = section(P.shirt, dy, false, true, 1, P.belly ? 3 : 1);
      const d = sectionPath(S);
      s += `<clipPath id="${idp}_tclip"><path d="${d}"/></clipPath><path d="${d}" fill="${C.shirt}" ${ink()}/><g clip-path="url(#${idp}_tclip)">${shadeFill(C.shirtSh, shadowBand(S, 0.3), 0.6)}</g>`;
      // collar (crew neck): visible part of ring
      const col = (t) => { const a = t * Math.PI * 2; return [0.078 * Math.cos(a), 1.497 + dy - 0.018 * Math.max(0, Math.sin(a)) ** 2, (Math.sin(a) > 0 ? 0.074 : 0.068) * Math.sin(a)]; };
      const visC = (t) => facing(Math.cos(t * Math.PI * 2), Math.sin(t * Math.PI * 2)) > -0.05;
      s += curve3(col, 48, visC, 2.0 * OUT, INK) + curve3(col, 48, visC, 2.0 * OUT - 2 * INN * 0.6, C.shirtSh);
      // folds
      s += `<g clip-path="url(#${idp}_tclip)">`;
      for (const sd of [1, -1]) {
        s += curve3((t) => { const a = Math.PI / 2 - sd * (1.05 - t * 0.35); const q = ring([1.33 - t * 0.1, .238, .15, .12], a); q[1] += dy; return q; }, 6, (t) => facing(Math.cos(Math.PI / 2 - sd * 0.9), Math.sin(Math.PI / 2 - sd * 0.9)) > 0.2, INN, INK, 0.55);
        s += curve3((t) => { const a = Math.PI / 2 - sd * (0.9 - t * 0.25); const q = ring([1.07 - t * 0.06, .226, .178, .126], a); q[1] += dy; return q; }, 6, (t) => facing(Math.cos(Math.PI / 2 - sd * 0.8), Math.sin(Math.PI / 2 - sd * 0.8)) > 0.2, INN, INK, 0.45);
      }
      s += '</g>';
      s += curve3((t) => { const q = ring([1.36, .24, .14, .12], -Math.PI / 2 + (t - 0.5) * 0.4); q[1] += dy; return q; }, 6, () => facing(0, -1) > 0.3, INN, INK, 0.35);
      if (P.bellyLine) { // belly underside curve + shadow where the tee rounds back in over the waistband
        const bel = (t) => { const u = t * 2 - 1, y = 1.035 + 0.075 * u * u; const lv = [y, .31, .29, .135]; const q = ring(lv, Math.PI / 2 - u * 1.15); q[1] += dy; return q; };
        s += `<g clip-path="url(#${idp}_tclip)">` + curve3(bel, 16, (t) => facing(Math.cos(Math.PI / 2 - (t * 2 - 1) * 1.15), Math.sin(Math.PI / 2 - (t * 2 - 1) * 1.15)) > 0.15, INN * 1.1, INK, 0.75) + '</g>';
        s += `<g clip-path="url(#${idp}_tclip)">` + curve3(bel, 16, (t) => facing(Math.cos(Math.PI / 2 - (t * 2 - 1) * 1.15), Math.sin(Math.PI / 2 - (t * 2 - 1) * 1.15)) > 0.15, INN * 5, C.shirtSh, 0.45).replace(/stroke-linecap="round"/g, 'stroke-linecap="round" transform="translate(0,2.2)"') + '</g>';
      }
      // chain
      const chainPt = (t) => { const a = t * Math.PI * 2, sa = Math.sin(a), fr = Math.max(0, sa); const yy = 1.488 - 0.115 * Math.pow(fr, 2.2); const lv = P.shirt.reduce((best, lv2) => Math.abs(lv2[0] - yy) < Math.abs(best[0] - yy) ? lv2 : best); const x = 0.088 * Math.cos(a) * (1 - 0.3 * Math.pow(fr, 1.5)); const z = sa > 0 ? Math.max(0.075, lv[2] * Math.sqrt(Math.max(0, 1 - (x / lv[1]) ** 2)) * 0.98 + 0.006) * sa / Math.max(sa, 1e-3) * Math.pow(sa, 0.3) : 0.07 * sa; return [x, yy + dy, z]; };
      let links = '', k = 0; const M = 64;
      for (let i = 0; i < M; i++) {
        const t = i / M, a = t * Math.PI * 2, q = chainPt(t), q2 = chainPt(t + 0.004);
        const nrm = [Math.cos(a), Math.sin(a)];
        if (facing(nrm[0], nrm[1]) < 0.02) continue;
        const A = pr(q), B = pr(q2); const ang = Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI + (k++ % 2 ? 18 : -18);
        links += `<g transform="translate(${f(A[0])},${f(A[1])}) rotate(${f(ang)})"><rect x="-0.62" y="-0.42" width="1.24" height="0.84" rx="0.36" fill="url(#${opt.silverId})" stroke="${INK}" stroke-width="${f(INN * 0.55)}"/></g>`;
      }
      s += `<g id="${idp}_chain">${links}</g>`;
    } else {
      const S = section(P.skin, dy, false, true);
      const d = sectionPath(S);
      s += `<path d="${d}" fill="${C.skin}" ${ink()}/>`;
      // collarbones
      for (const sd of [1, -1]) s += curve3((t) => { const q = ring([1.405 - t * 0.008, .11 + t * 0.06, .075, .07], Math.PI / 2 - sd * (0.25 + t * 0.9)); q[1] += dy; return q; }, 6, () => facing(sd * 0.3, 1) > 0.25, INN * 0.8, INK, 0.45);
      const T = P.top, lv = P.skin.filter(l => l[0] <= T.y0 + 0.02 && l[0] >= T.y1 - 0.02).map(l => [Math.min(T.y0, Math.max(T.y1, l[0])), l[1], l[2], l[3]]);
      lv[0][0] = T.y0; lv[lv.length - 1][0] = T.y1;
      const S2 = section(lv, dy, true, true, T.grow);
      const d2 = sectionPath(S2);
      s += `<clipPath id="${idp}_tclip"><path d="${d2}"/></clipPath><path d="${d2}" fill="${C.top}" ${ink()}/><g clip-path="url(#${idp}_tclip)">${shadeFill(C.topSh, shadowBand(S2, 0.3), 0.55)}</g>`;
      for (const sd of [1, -1]) s += curve3((t) => { const q = ring([1.26 - t * 0.12, .175 * T.grow, .15 * T.grow, .09], Math.PI / 2 - sd * (1.0 - t * 0.3)); q[1] += dy; return q; }, 6, () => facing(Math.cos(Math.PI / 2 - sd * 0.9), Math.sin(Math.PI / 2 - sd * 0.9)) > 0.2, INN, INK, 0.45);
    }
    add(0.1, `<g id="${idp}_torso">${s}</g>`);
  }

  // --- head ---
  {
    const v = Math.abs(opt.yaw), view = v < 120 ? 'front' : v < 160 ? 'bq' : 'back'; // cartoon heads face the camera; back only when turning away
    const xa = opt.headXfade ? Math.max(0, Math.min(1, (v - 122) / 8)) : -1; // quick squash-turn: face -> back at the midpoint (2-3 frames)
    const flip = opt.yaw > 0 && view === 'bq' ? ' scale(-1,1)' : '';
    const H = pr([0, P.chinY + dy - (hs > 1 ? 0.055 : 0), 0]);
    const inner = xa < 0 ? opt.heads[view] : `<g transform="scale(${f(Math.max(0.12, Math.abs(1 - 2 * xa)))},1)">${xa < 0.5 ? opt.heads.front : opt.heads.back}</g>`;
    add(0.2, `<g id="${idp}_head" transform="translate(${f(H[0] * bs)},${f(H[1] * bs)}) scale(${hs})${xa < 0 ? flip : ''}">${inner}</g>`, true);
  }

  // --- arms ---
  for (const s of ['L', 'R']) {
    const a = pose.arms[s], sx = a.sx;
    const handW = lerp(P.handW[0], P.handW[1], Math.abs(sy));
    const fwd = sy * 1; // thumb side (forward) in screen x
    const hand = P.hands?.[s] === 'none' ? '' : (() => {
      const A = pr(a.wr), B = pr(a.ha); const dx = B[0] - A[0], dd = B[1] - A[1]; const L = Math.hypot(dx, dd); const ang = Math.atan2(dd, dx) * 180 / Math.PI - 90;
      const w = handW * 50, lr = Math.cos(ang * Math.PI / 180) >= 0 ? 1 : -1; // local +x -> screen right?
      const th = Math.abs(sy) > 0.3 ? Math.sign(fwd) * lr : 0;
      const pts = [[-w * 0.9, 0], [-w * 1.05, L * 0.42], [-w * 0.85, L * 0.8], [0, L], [w * 0.85, L * 0.8], [w * 1.05, L * 0.42], [w * 0.9, 0]];
      let s2 = `<path d="${cr(pts, true)}" fill="${C.skin}" ${ink()}/>`;
      if (th) s2 += `<path d="${cr([[th * w * 0.7, L * 0.1], [th * w * 1.5, L * 0.35], [th * w * 1.25, L * 0.62], [th * w * 0.7, L * 0.45]], true)}" fill="${C.skin}" ${ink(INN)}/>`;
      else s2 += `<path d="${cr([[-w * 0.2, L * 0.25], [-w * 0.35, L * 0.55], [w * 0.15, L * 0.62], [w * 0.25, L * 0.3]], true)}" fill="${C.skin}" ${ink(INN)}/>`;
      s2 += [0.33, 0, -0.33].map(o => `<path d="M${f(w * o)},${f(L * 0.62)} L${f(w * o * 1.05)},${f(L * 0.92)}" stroke="${INK}" stroke-width="${f(INN * 0.7)}" opacity=".5"/>`).join('');
      s2 += shadeFill(C.skinSh, poly([[lr * w * 0.3, 0], [lr * w * 0.95, 0], [lr * w * 0.8, L * 0.8], [lr * w * 0.3, L * 0.85]]), 0.45);
      return `<g id="${idp}_hand_${s}" transform="translate(${f(A[0])},${f(A[1])}) rotate(${f(ang)})">${s2}</g>`;
    })();
    const fore = limb(`forearm_${s}`, a.el, a.wr, P.foreR[0], P.foreR[1], C.fore || C.skin, C.foreSh || C.skinSh, {
      extra: (L, R1, R2) => {
        if (P.squad) return P.foreExtra ? P.foreExtra(s, L, R1, R2, X) : '';
        if (P.id !== 'chloe') return '';
        if (s === 'R') return `<rect x="${f(-R2 * 1.12)}" y="${f(L - 3.2)}" width="${f(R2 * 2.24)}" height="2.4" rx="0.8" fill="#efe9e0" ${ink(INN * 0.8)}/><rect x="${f(-1.1)}" y="${f(L - 3.6)}" width="2.2" height="3.0" rx="0.5" fill="#1d1f24" ${ink(INN * 0.6)}/>`;
        return `<path d="M${f(-R2 * 1.1)},${f(L - 1.6)} Q0,${f(L - 0.6)} ${f(R2 * 1.1)},${f(L - 1.6)}" fill="none" stroke="${INK}" stroke-width="${f(INN * 2.2)}"/><path d="M${f(-R2 * 1.1)},${f(L - 1.6)} Q0,${f(L - 0.6)} ${f(R2 * 1.1)},${f(L - 1.6)}" fill="none" stroke="#d9dde4" stroke-width="${f(INN * 1.2)}" stroke-dasharray="0.7 0.5"/>`;
      }
    });
    const upper = limb(`upperarm_${s}`, a.sh, a.el, P.upperR[0], P.upperR[1], C.upper || C.skin, C.upperSh || C.skinSh, {
      extra: function (L, R1, R2, sg) { return (P.noSleeve ? '' : this._sl(L, R1, R2, sg)) + (P.upperExtra ? P.upperExtra(s, L, R1, R2, X) : ''); }, _sl: (L, R1, R2, sg) => { // sleeve over the top of the upper arm
        const sl = P.sleeve, r1 = sl.r * 100, r2 = lerp(P.upperR[0], P.upperR[1], sl.to) * 100 * 1.22, Ls = L * sl.to + 1.0;
        const col = P.squad ? (C.sleeve || C.shirt) : P.id === 'ronnie' ? C.shirt : C.top, csh = P.squad ? (C.sleeveSh || C.shirtSh) : P.id === 'ronnie' ? C.shirtSh : C.topSh;
        const d = `M${f(-r1)},0 A${f(r1)},${f(r1)} 0 0 1 ${f(r1)},0 L${f(r2)},${f(Ls)} L${f(-r2)},${f(Ls)}Z`;
        return `<path d="${d}" fill="${col}" ${ink()}/>` + shadeFill(csh, poly([[sg * r1 * 0.4, 0], [sg * r1 * 0.95, 0], [sg * r2 * 0.95, Ls], [sg * r2 * 0.4, Ls]]), 0.55) + `<path d="${d}" fill="none" ${ink()}/><path d="M${f(-r2 * 0.92)},${f(Ls - 1.3)} L${f(r2 * 0.92)},${f(Ls - 1.3)}" stroke="${INK}" stroke-width="${f(INN * 0.7)}" opacity=".5"/>`;
      }
    });
    const zs = Zs(a.sh);
    const key = sideish ? (zs > 0 ? 0.3 : -2) : (P.armKey?.[s] ?? 0.15);
    if (opt.splitArms) add(key, `<g id="${idp}_fore_${s}">${fore.ink}${hand}${fore.body}</g><g id="${idp}_upper_${s}">${upper.ink}${upper.body}</g>`); // (tools/ink/bake_folk.mjs: puppet arm pieces)
    else add(key, `<g id="${idp}_arm_${s}"><g id="${idp}_arm_${s}_ink">${upper.ink}${fore.ink}</g>${hand}${fore.body}${upper.body}</g>`);
  }
  if (P.props) for (const [k2, svg] of P.props(X, pose)) add(k2, svg);
  items.sort((p, q) => p.key - q.key);
  return items.map(i => i.svg).join('');
}

// shared defs for the body (hatch, silver) in cm units at a given px/cm
export function bodyDefs(pxPerCm, pre = 'b') {
  const per = 4.2 / pxPerCm;
  return `<pattern id="${pre}hatch" width="${f(per)}" height="${f(per)}" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="${f(per)}" height="${f(per * 0.27)}" fill="${INK}" opacity=".55"/></pattern>` +
    `<linearGradient id="${pre}silver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c9ccd2"/><stop offset=".55" stop-color="#8d929b"/><stop offset="1" stop-color="#e8eaee"/></linearGradient>`;
}

// cartoon proportions: head = 1/HEADS of the full height (same total height), body scaled to fit below it
export const HEADS_TALL = 3.4;
export function cartoon(P) { const h = P.H / HEADS_TALL; return { bs: (P.H - h) / P.chinY, hs: h / (P.H - P.chinY) }; }
