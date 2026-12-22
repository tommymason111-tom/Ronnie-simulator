// THE SQUAD FOR THE LOADING SCREENS: whole posed figures from the game's own comic-ink rig (tools/ink), with drawn arms and
// hands: a shoulder, an elbow and a wrist you can read, fingers that wrap round what's held, an open waving hand, a hand in a
// pocket. figure(who, pose) gives an SVG body (1 unit = 1 cm, feet at 0,0) and its defs; bake_cast.mjs turns them into pictures.
//   pose: { yaw, sway, stance: 'L'|'R', tilt, look: [x, y], mouth, L: arm, R: arm, hold: [name, x, y, size] }
//   arm:  { to: [out, down] in arm lengths from the shoulder, bend: 1 (elbow out) | -1, hand: 'rest' | 'wave' | 'pocket' | 'fist' | 'grip' | 'point', turn }
// L is the person's own left (the right of the picture).
import * as R2 from '../../../tools/ink/rig2.mjs';
import { makeHeads } from '../../../tools/ink/heads.mjs';
import { makeSquadHead } from '../../../tools/ink/squadheads.mjs';
import { SQUAD } from '../../../tools/ink/squadppl.mjs';
import { MEAN } from '../../../tools/ink/squadscale.mjs';
import { cr } from '../../../tools/ink/squadlib.mjs';

const INK = '#120c0a', f = (n) => Math.round(n * 100) / 100, lerp = (a, b, t) => a + (b - a) * t;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, k) => [a[0] * k, a[1] * k], len = (a) => Math.hypot(a[0], a[1]), rot = (a, t) => [a[0] * Math.cos(t) - a[1] * Math.sin(t), a[0] * Math.sin(t) + a[1] * Math.cos(t)];
const smooth = (p) => cr(p, true);
function caps(p, q, a, b) { const d = sub(q, p), l = len(d) || 1e-6, u = mul(d, 1 / l), n = [-u[1], u[0]]; const A = add(p, mul(n, a)), B = add(q, mul(n, b)), C = sub(q, mul(n, b)), D = sub(p, mul(n, a)); return `M${f(A[0])},${f(A[1])} L${f(B[0])},${f(B[1])} A${f(b)},${f(b)} 0 0 0 ${f(C[0])},${f(C[1])} L${f(D[0])},${f(D[1])} A${f(a)},${f(a)} 0 0 0 ${f(A[0])},${f(A[1])}Z`; }

// ---- what they hold (centre at 0,0, sizes in cm, k = the hand's length) ----
const st = (w, c = INK) => `stroke="${c}" stroke-width="${f(w)}" stroke-linejoin="round" stroke-linecap="round"`;
export const HOLD = {
  mug: { hw: 0.27, svg: (k, o) => { const a = k * 0.3, h = k * 0.34, w = o.INN * 1.3; return `<path d="M${f(a * 0.8)},${f(-h * 0.55)} C${f(a * 2)},${f(-h * 0.8)} ${f(a * 2)},${f(h * 0.75)} ${f(a * 0.8)},${f(h * 0.5)}" fill="none" ${st(k * 0.13 + o.OUT * 2)}/><path d="M${f(a * 0.8)},${f(-h * 0.55)} C${f(a * 2)},${f(-h * 0.8)} ${f(a * 2)},${f(h * 0.75)} ${f(a * 0.8)},${f(h * 0.5)}" fill="none" ${st(k * 0.11, '#f4f1e8')}/>` +
    `<path d="M${f(-a)},${f(-h)} L${f(a)},${f(-h)} L${f(a * 0.95)},${f(h)} L${f(-a * 0.95)},${f(h)}Z" fill="#f4f1e8" ${st(o.OUT * 2)}/><path d="M${f(-a)},${f(-h)} L${f(a)},${f(-h)} L${f(a * 0.95)},${f(h)} L${f(-a * 0.95)},${f(h)}Z" fill="#f4f1e8"/><path d="M${f(a * 0.5)},${f(-h)} L${f(a)},${f(-h)} L${f(a * 0.95)},${f(h)} L${f(a * 0.45)},${f(h)}Z" fill="#c9c2b6"/><rect x="${f(-a * 0.98)}" y="${f(-h * 0.35)}" width="${f(a * 1.96)}" height="${f(h * 0.5)}" fill="#2f6fd0"/><ellipse cx="0" cy="${f(-h)}" rx="${f(a)}" ry="${f(a * 0.3)}" fill="#8a4f28" ${st(w)}/>` +
    [-0.45, 0.1, 0.6].map((x, i) => `<path d="M${f(a * x)},${f(-h - k * 0.16)} q${f(k * 0.1)},${f(-k * 0.13)} 0,${f(-k * 0.26)} t0,${f(-k * (0.2 + i % 2 * 0.1))}" fill="none" ${st(k * 0.045, '#ffffff')} opacity=".75"/>`).join(''); } },
  // a sea rod stood on its butt: k = the hand, the rod itself is a fixed 2.6 m, its foot on the ground
  rod: { hw: 0.1, svg: (k, o) => { const w = o.OUT, H = (p, c, r) => `<path d="${p}" fill="none" ${st(r + w * 2)}/><path d="${p}" fill="none" ${st(r, c)}/>`; const up = -o.rodUp, dn = o.rodDn, bend = 4;
    const tip = `M0,${f(-k * 0.7)} Q0,${f(up * 0.6)} ${bend},${f(up)}`; let g = `<path d="M0,${f(k * 0.6)} Q0,${f(up * 0.6)} ${bend},${f(up)}" fill="none" ${st(2.0 + w * 1.6)}/><path d="${tip}" fill="none" ${st(1.7, '#2e7d8c')}/>`;
    g += `<path d="M0,${f(up * 0.42)} L0,${f(up * 0.45)} M1,${f(up * 0.7)} L1.2,${f(up * 0.73)} M2.6,${f(up * 0.88)} L2.8,${f(up * 0.9)}" fill="none" ${st(2.2, '#f0c33c')}/>` + [[0.3, 2.6], [0.52, 2.1], [0.72, 1.7], [0.88, 1.3], [0.99, 1.1]].map(([t, r]) => { const x = bend * t * t, y = up * t; return `<circle cx="${f(x - r - 0.6)}" cy="${f(y)}" r="${r}" fill="none" ${st(1.1)}/>`; }).join('');
    g += H(`M0,${f(-k * 1.15)} L0,${f(dn)}`, '#1f2126', 3.4) + `<path d="M0,${f(-k * 1.15)} L0,${f(-k * 0.6)} M0,${f(k * 0.75)} L0,${f(dn * 0.55)}" fill="none" ${st(2.6, '#c79a63')}/>`;
    // the reel, its spool and handle
    g += `<g transform="translate(-4.4,${f(-k * 1.45)})"><path d="M4.4,-3 L1,-1.6 L1,1.6 L4.4,3" fill="#8f98a2" ${st(1.5)}/><ellipse rx="3.4" ry="4.6" fill="#c3cad1" ${st(1.8)}/><ellipse rx="1.6" ry="2.6" fill="#e8d36a" ${st(1)}/><path d="M-2.4,1.6 L-6.4,4.4" ${st(2.6)}/><path d="M-2.4,1.6 L-6.4,4.4" ${st(1.1, '#aab2ba')}/><circle cx="-7" cy="5" r="1.7" fill="#b3202a" ${st(1)}/></g>`;
    return g; } },
  pint: { hw: 0.3, svg: (k, o) => { const a = k * 0.36, b = k * 0.27, h = k * 0.72; return `<path d="M${f(-a)},${f(-h)} L${f(a)},${f(-h)} L${f(b)},${f(h)} L${f(-b)},${f(h)}Z" fill="#f2a51f" ${st(o.OUT * 2)}/><path d="M${f(-a)},${f(-h)} L${f(a)},${f(-h)} L${f(b)},${f(h)} L${f(-b)},${f(h)}Z" fill="#f2a51f"/><path d="M${f(a * 0.35)},${f(-h)} L${f(a)},${f(-h)} L${f(b)},${f(h)} L${f(b * 0.35)},${f(h)}Z" fill="#c9740f" opacity=".55"/><path d="M${f(-a * 0.66)},${f(-h * 0.6)} L${f(-b * 0.66)},${f(h * 0.8)}" fill="none" ${st(k * 0.07, '#ffe59a')} opacity=".85"/>` + [[-0.1, 0.5], [0.12, 0.2], [0.02, -0.2], [0.16, 0.62], [-0.02, 0.1]].map(([x, y]) => `<circle cx="${f(x * k)}" cy="${f(y * h)}" r="${f(k * 0.022)}" fill="#fff0b8" opacity=".9"/>`).join('') + `<path d="M${f(-a * 0.98)},${f(-h * 0.66)} L${f(-a * 1.05)},${f(-h)} Q${f(-a * 1.1)},${f(-h - k * 0.17)} ${f(-a * 0.6)},${f(-h - k * 0.13)} Q${f(-a * 0.3)},${f(-h - k * 0.26)} ${f(a * 0.08)},${f(-h - k * 0.15)} Q${f(a * 0.5)},${f(-h - k * 0.24)} ${f(a * 0.7)},${f(-h - k * 0.11)} Q${f(a * 1.14)},${f(-h - k * 0.14)} ${f(a * 1.05)},${f(-h)} L${f(a * 0.98)},${f(-h * 0.66)} Q${f(a * 0.5)},${f(-h * 0.56)} 0,${f(-h * 0.64)} Q${f(-a * 0.5)},${f(-h * 0.56)} ${f(-a * 0.98)},${f(-h * 0.66)}Z" fill="#fff7e4" ${st(o.INN * 1.3)}/><path d="M${f(-a * 0.7)},${f(-h - k * 0.04)} q${f(a * 0.3)},${f(-k * 0.05)} ${f(a * 0.6)},0" fill="none" ${st(o.INN, '#d9c79c')}/>`; } },
  burger: { hw: 0.5, svg: (k, o) => { const w = k * 0.66, p = (d, c, l = o.INN * 1.3) => `<path d="${d}" fill="${c}" ${st(l)}/>`; const lv = (y, c, n, dp) => { let d = `M${f(-w * 1.05)},${f(y)}`; for (let i = 0; i < n; i++) { const x0 = -w * 1.05 + 2.1 * w * i / n, x1 = -w * 1.05 + 2.1 * w * (i + 1) / n; d += ` Q${f((x0 + x1) / 2)},${f(y + dp * (i % 2 ? 1.5 : 1))} ${f(x1)},${f(y + (i % 2 ? 0 : dp * 0.25))}`; } return p(d + ` L${f(w)},${f(y - k * 0.08)} L${f(-w)},${f(y - k * 0.08)}Z`, c); };
    const bun = `M${f(-w)},${f(-k * 0.06)} C${f(-w * 1.02)},${f(-k * 0.55)} ${f(-w * 0.5)},${f(-k * 0.62)} 0,${f(-k * 0.62)} C${f(w * 0.5)},${f(-k * 0.62)} ${f(w * 1.02)},${f(-k * 0.55)} ${f(w)},${f(-k * 0.06)}Z`, base = `M${f(-w * 0.94)},${f(k * 0.26)} L${f(w * 0.94)},${f(k * 0.26)} Q${f(w * 0.96)},${f(k * 0.5)} ${f(w * 0.7)},${f(k * 0.5)} L${f(-w * 0.7)},${f(k * 0.5)} Q${f(-w * 0.96)},${f(k * 0.5)} ${f(-w * 0.94)},${f(k * 0.26)}Z`;
    return `<g fill="${INK}" ${st(o.OUT * 2)}><path d="${bun}"/><path d="${base}"/><rect x="${f(-w * 1.04)}" y="${f(-k * 0.08)}" width="${f(w * 2.08)}" height="${f(k * 0.36)}" rx="${f(k * 0.1)}"/></g>` + p(base, '#d98d3c') + `<path d="M${f(-w * 0.8)},${f(k * 0.44)} L${f(w * 0.8)},${f(k * 0.44)}" fill="none" ${st(k * 0.05, '#b86d25')} opacity=".6"/>` + `<rect x="${f(-w * 1.03)}" y="${f(k * 0.08)}" width="${f(w * 2.06)}" height="${f(k * 0.2)}" rx="${f(k * 0.09)}" fill="#5f2d17" ${st(o.INN * 1.3)}/><path d="M${f(-w * 0.85)},${f(k * 0.14)} H${f(w * 0.8)}" ${st(k * 0.035, '#8d4d2a')}/>` + p(`M${f(-w * 0.98)},${f(k * 0.02)} L${f(w * 0.98)},${f(k * 0.02)} L${f(w * 0.72)},${f(k * 0.1)} L${f(w * 0.5)},${f(k * 0.22)} L${f(w * 0.26)},${f(k * 0.1)} L${f(-w * 0.35)},${f(k * 0.1)} L${f(-w * 0.6)},${f(k * 0.2)} L${f(-w * 0.8)},${f(k * 0.09)}Z`, '#ffc22e') + lv(-k * 0.02, '#79c142', 7, k * 0.13) + p(bun, '#e59a3f') + `<path d="M${f(w * 0.35)},${f(-k * 0.57)} C${f(w * 0.98)},${f(-k * 0.5)} ${f(w)},${f(-k * 0.2)} ${f(w * 0.97)},${f(-k * 0.08)} L${f(w * 0.45)},${f(-k * 0.08)} Q${f(w * 0.75)},${f(-k * 0.35)} ${f(w * 0.35)},${f(-k * 0.57)}Z" fill="#b96a22" opacity=".5"/><path d="M${f(-w * 0.72)},${f(-k * 0.36)} Q${f(-w * 0.5)},${f(-k * 0.53)} ${f(-w * 0.12)},${f(-k * 0.54)}" fill="none" ${st(k * 0.06, '#ffd694')}/>` + [[-0.45, -0.28], [-0.2, -0.42], [0.08, -0.3], [0.3, -0.46], [0.52, -0.3], [-0.05, -0.52], [-0.65, -0.18]].map(([x, y]) => `<ellipse cx="${f(x * w)}" cy="${f(y * k)}" rx="${f(k * 0.045)}" ry="${f(k * 0.026)}" fill="#fff1c9" ${st(o.INN * 0.4, '#a86a28')} transform="rotate(${f(x * 50)} ${f(x * w)} ${f(y * k)})"/>`).join(''); } },
};

// ---- an arm: one outline round the whole of it, so nothing cuts across the wrist or the elbow ----
function arm(X, P, s, o, bs, objs) {
  const sx = s === 'L' ? 1 : -1, C = P.col, u = P.hand * 100 * 1.06 * (o.big || 1), skin = C.skin, sh0 = X.pr([sx * P.sh.x, P.sh.y + X.dy, 0]), side = o.side || sx;
  const a = P.upper * 100 * (o.fs ? o.fs[0] : 1), b = P.fore * 100 * (o.fs ? o.fs[1] : 1), OUT = X.OUT, INN = X.INN;
  let W, O = null; const H = o.hand || 'rest';
  if (H === 'grip') { O = objs[o.of || 0]; const hw = O.def.hw * O.k; W = [O.c[0] + (o.from || sx) * (hw + u * 0.42), O.c[1] + u * (o.dy ?? 0.3)]; } else if (H === 'pocket') { const pw = P.pelvis[1][1], p = X.pr([sx * pw * (o.in ?? 0.8), P.pelvis[0][0] + X.dy + (o.up || 0), 0]); W = p; } else W = [sh0[0] + sx * o.to[0] * (a + b), sh0[1] + o.to[1] * (a + b)];
  let v = sub(W, sh0), d = len(v); const md = (a + b) * 0.992, mn = Math.abs(a - b) * 1.05 + 1; if (d > md) { v = mul(v, md / d); d = md; if (H !== 'grip') W = add(sh0, v); } if (d < mn) d = mn;
  const un = mul(v, 1 / len(v)), ca = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), th = Math.acos(ca), E1 = add(sh0, mul(rot(un, th), a)), E2 = add(sh0, mul(rot(un, -th), a));
  const out = (e) => sx * (e[0] - (sh0[0] + un[0] * a * ca)), E = (o.bend || 1) > 0 ? (out(E1) > out(E2) ? E1 : E2) : (out(E1) > out(E2) ? E2 : E1);
  const fd = mul(sub(W, E), 1 / len(sub(W, E))), ud = mul(sub(E, sh0), 1 / len(sub(E, sh0))), fn = [-fd[1], fd[0]], fl = len(sub(W, E));
  const r = (t) => t < 0.3 ? lerp(P.upperR[1] * 0.98, P.foreR[0] * 1.08, t / 0.3) * 100 : lerp(P.foreR[0] * 1.08, P.foreR[1] * 1.04, Math.pow((t - 0.3) / 0.7, 0.85)) * 100;
  const foreP = () => { const L = [], R = []; for (let i = 0; i <= 14; i++) { const t = i / 14; const c = add(E, mul(fd, fl * t)); L.push(add(c, mul(fn, r(t)))); R.push(sub(c, mul(fn, r(t)))); } return X.poly([...L, ...R.reverse()]); };
  const upC = C.upper || (P.sleeve.to >= 1 && C.fore) || skin, foC = C.fore || skin, shapes = [], after = []; // shapes: [path, fill, own line]
  shapes.push([caps(P.noSleeve ? sh0 : add(sh0, mul(ud, a * 0.24)), E, P.upperR[0] * 96, P.upperR[1] * 100), upC]); shapes.push([foreP(), foC]); shapes.push([caps(E, E, P.upperR[1] * 100, P.upperR[1] * 100), foC]);
  // the hand
  const wr = P.foreR[1] * 100;
  const place = (ang, m) => { const q = [Math.cos(ang), Math.sin(ang)], n = [-q[1] * m, q[0] * m]; return (x, y) => [W[0] + (q[0] * y + n[0] * x) * u, W[1] + (q[1] * y + n[1] * x) * u]; }; // (x: towards the thumb, y: along the fingers, in hand lengths)
  const base = Math.atan2(fd[1], fd[0]), wide = Math.max(1, Math.min(1.35, wr / (u * 0.135)));
  const fingers = (M, F, rr) => F.map(([x, y, a2, l, k = 1]) => { const p = M(x, y), e = M(x + Math.sin(a2) * l * 0.55, y + Math.cos(a2) * l * 0.55), e2 = M(x + Math.sin(a2 * 0.8) * l, y + Math.cos(a2 * 0.8) * l); return [caps(p, e, rr * u * k, rr * u * k * 0.98), caps(e, e2, rr * u * k * 0.98, rr * u * k * 0.8)]; });
  let ang = H === 'pocket' ? Math.PI / 2 + sx * 0.32 : base + (o.turn || 0) * side;
  if (H === 'wave') { const m = -sx * (o.back ? -1 : 1), M = place(ang, m); // the palm to you, the thumb towards the head
    const FF = fingers(M, [[0.175, 0.42, 0.24, 0.56], [0.06, 0.46, 0.06, 0.62], [-0.06, 0.45, -0.13, 0.58], [-0.17, 0.39, -0.36, 0.48, 0.9]].map(([x, y, a2, l, k]) => [x * wide, y, a2, l, k]), 0.074 * wide), TH = fingers(M, [[0.14 * wide, 0.14, 0.95, 0.46, 1.12]], 0.074 * wide);
    for (const [p, q] of [...FF, ...TH]) { shapes.push([p + ' ' + q, skin, INN]); after.push(`<path d="${p}" fill="${skin}"/><path d="${q}" fill="${skin}"/>`); }
    const palm = smooth([M(-0.15 * wide, -0.03), M(-0.225 * wide, 0.2), M(-0.24 * wide, 0.38), M(-0.1 * wide, 0.47), M(0.1 * wide, 0.49), M(0.24 * wide, 0.42), M(0.22 * wide, 0.26), M(0.15 * wide, -0.03)]); shapes.push([palm, skin]);
    after.push(`<path d="${palm}" fill="${skin}"/><path d="${cr([M(0.18 * wide, 0.29), M(0.04 * wide, 0.27), M(-0.03 * wide, 0.08)])}" fill="none" ${st(INN * 0.9)} opacity=".5"/><path d="${cr([M(0.19 * wide, 0.36), M(0.02, 0.35), M(-0.17 * wide, 0.27)])}" fill="none" ${st(INN * 0.8)} opacity=".4"/>`); }
  else if (H === 'rest' || H === 'point') { const M = place(ang, sx); // the back of a hand hanging loose, the thumb towards the body
    const F = H === 'point' ? [[0.17, 0.44, 0.02, 0.5], [0.05, 0.44, 0, 0.16, 1.1], [-0.07, 0.43, 0, 0.15, 1.1], [-0.18, 0.4, 0, 0.13, 1]] : [[-0.175, 0.44, 0.26, 0.32, 0.92], [-0.06, 0.49, 0.2, 0.38], [0.06, 0.5, 0.15, 0.4], [0.17, 0.47, 0.1, 0.36]];
    const FF = fingers(M, F.map(([x, y, a2, l, k]) => [x * wide, y, a2, l, k]), 0.074 * wide), TH = fingers(M, [[0.17 * wide, 0.16, 0.42, 0.36, 1.08]], 0.074 * wide);
    for (const [p, q] of FF) { shapes.push([p + ' ' + q, skin, INN]); after.push(`<path d="${p}" fill="${skin}"/><path d="${q}" fill="${skin}"/>`); }
    const palm = smooth([M(-0.14 * wide, -0.03), M(-0.22 * wide, 0.2), M(-0.245 * wide, 0.42), M(-0.1 * wide, 0.5), M(0.1 * wide, 0.52), M(0.24 * wide, 0.46), M(0.22 * wide, 0.2), M(0.14 * wide, -0.03)]); shapes.push([palm, skin]); after.push(`<path d="${palm}" fill="${skin}"/>`);
    after.push(TH.map(([p, q]) => `<path d="${p} ${q}" fill="${INK}" ${st(INN * 1.6)}/><path d="${p}" fill="${skin}"/><path d="${q}" fill="${skin}"/>`).join('') + `<path d="${smooth([M(0.0, 0.05), M(0.05 * wide, 0.3), M(0.16 * wide, 0.36), M(0.19 * wide, 0.2), M(0.13 * wide, 0.02)])}" fill="${skin}"/>`);
    after.push([-0.12, 0, 0.12].map(x => `<path d="${cr([M(x * wide - 0.025, 0.46), M(x * wide, 0.43), M(x * wide + 0.025, 0.46)])}" fill="none" ${st(INN * 0.7)} opacity=".45"/>`).join('')); }
  else if (H === 'pocket') { const M = place(ang, -sx); const palm = smooth([M(-0.14 * wide, -0.03), M(-0.17 * wide, 0.1), M(-0.12 * wide, 0.24), M(0.12 * wide, 0.24), M(0.17 * wide, 0.1), M(0.14 * wide, -0.03)]); shapes.push([palm, skin]);
    const lip = [M(-0.36 * wide, 0.13), M(0, 0.2), M(0.34 * wide, 0.1)], low = [M(0.36 * wide, 0.62), M(0, 0.72), M(-0.36 * wide, 0.62)], cloth = C.pelvis || C.jeans;
    after.push({ over: `<g clip-path="url(#${X.idp}_pclip)"><path d="${smooth([...lip, ...low])}" fill="${cloth}"/>${o.pat ? `<path d="${smooth([...lip, ...low])}" fill="${o.pat}"/>` : ''}<path d="${cr(lip)}" fill="none" ${st(OUT * 1.1)}/><path d="${cr(lip.map(p => add(p, mul(fd, 1.5))))}" fill="none" ${st(INN * 0.7)} opacity=".5" stroke-dasharray="1.4 1"/><path d="${cr([M(0.2 * wide, 0.46), M(0.26 * wide, 0.36), M(0.23 * wide, 0.22)])}" fill="none" ${st(INN)} opacity=".45"/></g>` }); }
  else if (H === 'fist') { const M = place(ang, -sx); const p = smooth([M(-0.15 * wide, -0.03), M(-0.24 * wide, 0.14), M(-0.25 * wide, 0.38), M(-0.1 * wide, 0.48), M(0.1 * wide, 0.48), M(0.25 * wide, 0.38), M(0.24 * wide, 0.14), M(0.15 * wide, -0.03)]); shapes.push([p, skin]); after.push([-0.1, 0.02, 0.13].map(x => `<path d="${cr([M(x * wide, 0.28), M(x * wide, 0.46)])}" fill="none" ${st(INN)} opacity=".7"/>`).join('')); }
  else if (H === 'grip') { const q = o.from || sx, hw = O.def.hw * O.k, rr = u * 0.088, F = [], c = [O.c[0], O.c[1] + u * (o.up || 0)], ln = o.reach || [0.86, 1, 0.95, 0.76], cv = o.fan || 0; // four fingers round the front of it, the back of the hand at its side
    for (let i = 0; i < 4; i++) { const y = c[1] + (i - 1.5) * rr * 1.86, x0 = c[0] + q * (hw + u * 0.04), xe = c[0] + q * (hw - Math.min(hw * 1.5, u * 0.46) * ln[i]), dy = (i - 1.5) * cv * u; const p = [x0, y], e = [lerp(x0, xe, 0.55), y - u * 0.02 + dy * 0.5], e2 = [xe, y + u * 0.012 + dy]; F.push([caps(p, e, rr, rr), caps(e, e2, rr, rr * 0.86), e2]); }
    for (const [p, e] of F) { shapes.push([p + ' ' + e, skin, INN]); }
    const T = c[1] - rr * 3.7, B = c[1] + rr * 3.7, kx = c[0] + q * (hw + u * 0.04), nw = mul(fn, wr * 0.98), hi = nw[1] < 0 ? nw : mul(nw, -1), back = smooth([[kx - q * u * 0.03, T + rr * 0.25], [kx + q * u * 0.13, T + rr * 0.5], add(add(W, hi), mul(fd, 0)), sub(add(W, hi), mul(fd, 3)), sub(sub(W, hi), mul(fd, 3)), sub(W, hi), [kx + q * u * 0.14, B - rr * 0.2], [kx - q * u * 0.03, B - rr * 0.3], [kx - q * u * 0.07, c[1]]]);
    shapes.push([back, skin]);
    for (const [p, e, t] of F) after.push(`<path d="${p}" fill="${skin}"/><path d="${e}" fill="${skin}"/><ellipse cx="${f(t[0] - q * -rr * 0.1)}" cy="${f(t[1])}" rx="${f(rr * 0.5)}" ry="${f(rr * 0.42)}" fill="#fff" opacity=".28"/>`);
    after.push(`<path d="${back}" fill="${skin}"/>` + F.map((_, i) => `<path d="${cr([[kx + q * u * 0.02, c[1] + (i - 1.5) * rr * 1.86 - rr * 0.6], [kx + q * u * 0.075, c[1] + (i - 1.5) * rr * 1.86], [kx + q * u * 0.02, c[1] + (i - 1.5) * rr * 1.86 + rr * 0.6]])}" fill="none" ${st(INN * 0.75)} opacity=".5"/>`).join('')); }
  // put together: all the ink first, then the fills
  let g = `<g fill="${INK}" ${st(OUT * 2)}>${shapes.map(q => `<path d="${q[0]}"/>`).join('')}</g>`;
  const own = shapes.filter(q => q[2]); g += `<path d="${shapes[0][0]}" fill="${upC}"/><path d="${shapes[2][0]}" fill="${foC}"/><path d="${shapes[1][0]}" fill="${foC}"/>`;
  const band = (p, q, ra, rb) => { const dd = sub(q, p), l = len(dd), n = mul([-dd[1], dd[0]], 1 / l), k = n[0] + n[1] * 0.35 > 0 ? 1 : -1; return X.poly([add(p, mul(n, k * ra * 0.35)), add(p, mul(n, k * ra * 0.96)), add(q, mul(n, k * rb * 0.96)), add(q, mul(n, k * rb * 0.35))]); };
  g += X.shadeFill(C.foreSh || C.skinSh, band(add(E, mul(fd, 1)), W, r(0.3), wr), 0.4);
  const loc = (p, d2) => `transform="translate(${f(p[0])},${f(p[1])}) rotate(${f(Math.atan2(d2[1], d2[0]) * 180 / Math.PI - 90)})"`;
  const L1 = len(sub(E, sh0));
  if (P.foreExtra) g += `<g ${loc(E, fd)}>${P.foreExtra(s, fl, P.foreR[0] * 100, P.foreR[1] * 104, X)}</g>`;
  if (P.id === 'chloe' && s === 'L') g += `<g ${loc(E, fd)}><path d="M${f(-wr * 1.1)},${f(fl - 1.6)} Q0,${f(fl - 0.4)} ${f(wr * 1.1)},${f(fl - 1.6)}" fill="none" ${st(INN * 2.4)}/><path d="M${f(-wr * 1.1)},${f(fl - 1.6)} Q0,${f(fl - 0.4)} ${f(wr * 1.1)},${f(fl - 1.6)}" fill="none" ${st(INN * 1.2, '#d9dde4')}/></g>`;
  g += own.map(q => `<path d="${q[0]}" fill="${INK}" ${st(q[2] * 1.5)}/>`).join('') + after.map(q => typeof q === 'string' ? q : q.over).join('');
  // the crease inside the elbow
  const cz = ud[0] * fd[1] - ud[1] * fd[0], be = Math.abs(cz); if (be > 0.25) { const k = cz > 0 ? 1 : -1, un2 = [-ud[1] * k, ud[0] * k], p = add(E, mul(un2, P.upperR[1] * 92)), q = mul(sub(fd, ud), 1 / len(sub(fd, ud))); g += `<path d="${cr([p, sub(add(E, mul(un2, P.upperR[1] * 45)), mul(q, 0.6)), sub(E, mul(un2, P.upperR[1] * 5))])}" fill="none" ${st(INN)} opacity=".6"/>`; }
  // the sleeve: no line over the shoulder, so it runs on from the shirt
  if (!P.noSleeve) { const sl = P.sleeve, r1 = sl.r * 100, to = Math.min(1, sl.to), r2 = lerp(P.upperR[0], P.upperR[1], to) * 100 * 1.24, Ls = L1 * to + (sl.to > 1 ? 0 : 1), sc = P.squad ? (C.sleeve || C.shirt) : P.id === 'ronnie' ? C.shirt : C.top, ss = P.squad ? (C.sleeveSh || C.shirtSh) : P.id === 'ronnie' ? C.shirtSh : C.topSh;
    const n = [-ud[1], ud[0]], o2 = n[0] * sx > 0 || (Math.abs(n[0]) < 0.05 && n[1] < 0) ? 1 : -1, N = mul(n, o2), at = (t, k) => add(add(sh0, mul(ud, t)), mul(N, k)); // N: the outer side
    const A = Math.atan2(ud[1], ud[0]), cap = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI; cap.push(at(-Math.sin(t) * r1 * 0.98, Math.cos(t) * r1)); }
    const cuff = [at(Ls, r2), at(Ls + 1.3, r2 * 0.5), at(Ls + 1.7, 0), at(Ls + 1.3, -r2 * 0.5), at(Ls, -r2)];
    const d2 = 'M' + [...cap].reverse().map(p => p.map(f).join(',')).join('L') + 'L' + cuff.map(p => p.map(f).join(',')).join('L') + 'Z', fill = C.sleevePat || sc;
    const outer = [cap[4], cap[3], cap[2], cap[1], cap[0], at(Ls * 0.5, lerp(r1, r2, 0.55)), at(Ls, r2)], inner = [at(Ls, -r2), at(Ls * 0.55, -lerp(r1, r2, 0.6)), at(Ls * (o.pit ?? 0.3), -lerp(r1, r2, 0.3) * 0.98)];
    g += `<path d="${d2}" fill="${sc}"/>${C.sleevePat ? `<path d="${d2}" fill="${fill}"/>` : ''}` + X.shadeFill(ss, X.poly(N[0] > 0 ? [at(0, r1 * 0.45), at(0, r1 * 0.95), at(Ls, r2 * 0.95), at(Ls, r2 * 0.45)] : [at(Ls * 0.25, -r1 * 0.5), at(Ls * 0.25, -r1 * 0.9), at(Ls, -r2 * 0.95), at(Ls, -r2 * 0.45)]), 0.45);
    if (s === 'L') { const sw = (P.squad || P.id === 'ronnie' ? P.shirt : P.skin).reduce((b2, l) => Math.abs(l[0] - P.sh.y + 0.05) < Math.abs(b2[0] - P.sh.y + 0.05) ? l : b2)[1], xe = X.pr([sw * 0.4, 0, 0])[0], cid = `${X.idp}_slc`; g += `<clipPath id="${cid}"><path d="${d2}"/></clipPath><g clip-path="url(#${cid})">${X.shadeFill(ss, X.poly([[xe, sh0[1] - r1 * 2], [sh0[0] + r1 * 0.2, sh0[1] - r1 * 2], [sh0[0] + r1 * 0.2, sh0[1] + r1 * 2], [xe, sh0[1] + r1 * 2]]), 0.55)}</g>`; }
    if (P.upperExtra && !C.sleevePat) g += `<g ${loc(sh0, ud)}>${P.upperExtra(s, L1, P.upperR[0] * 100, P.upperR[1] * 100, X)}</g>`;
    g += `<path d="${cr(outer)}" fill="none" ${st(OUT)}/><path d="${cr(inner)}" fill="none" ${st(OUT)}/><path d="${cr(cuff)}" fill="none" ${st(OUT)}/><path d="${cr([at(Ls - 1.6, r2 * 0.94), at(Ls - 0.2, 0), at(Ls - 1.6, -r2 * 0.94)])}" fill="none" ${st(INN * 0.8)} opacity=".5"/><path d="${cr([at(Ls * 0.35, -r1 * 0.5), at(Ls * 0.5, 0), at(Ls * 0.42, r1 * 0.4)])}" fill="none" ${st(INN * 0.9)} opacity=".35"/>`; }
  return `<g>${g}</g>`;
}

let N = 0;
export function figure(who, o = {}, PX = 5) {
  const rc = who === 'ronnie' || who === 'chloe', P0 = rc ? R2.PEOPLE[who] : SQUAD[who], id = `f${N++}${who}`;
  const P = Object.assign(Object.create(Object.getPrototypeOf(P0)), P0, { arms: null, armKey: null, gestures: null, hands: { L: 'none', R: 'none' }, ...(o.P || {}) });
  // (the camo's blotches kept inside the trouser legs)
  if (who === 'ian') for (const k of ['thighExtra', 'shinExtra']) { const f0 = P[k]; if (f0) P[k] = (...a) => f0.apply(P, a).replace(/(<path )(d="[^"]*z" fill="[^"]*" opacity="\.85"\/>)/g, '$1transform="translate(' + (k === 'shinExtra' ? -1.4 : -1) + ',0) scale(0.6,1)" $2'); }
  const h = MEAN / 3.4, Hd = P.H, CT = { bs: (Hd - h) / P.chinY, hs: h / (P.H - P.chinY) }, HEADINK = 0.19; let front, defs = '';
  if (rc) { const H = makeHeads(who, PX * CT.hs, HEADINK / CT.hs); defs += H.defs; front = H.views.front; } else { const H = makeSquadHead({ id: who, ...P.head, ...(o.mouth ? { mouth: o.mouth } : {}) }, PX * CT.hs, HEADINK / CT.hs); defs += H.defs + (P.defs || ''); front = H.front; }
  if (o.look) { let n = 0; const big = rc && who === 'chloe' ? 0.6 : 1; front = front.replace(/(<circle[^>]*iris\)"\/>(?:<circle[^>]*\/>)*)/g, (m) => { n++; return `<g transform="translate(${f(o.look[0] * 24 * big)},${f((o.look[1] || 0) * 14 * big)})">${m}</g>`; }); }
  const pose = R2.standPose(P); for (const s of ['L', 'R']) { const l = pose.legs[s], sx = s === 'L' ? 1 : -1; if (o.stance === s) { l.ankle = [l.ankle[0] + sx * 0.055, l.ankle[1], l.ankle[2]]; l.knee = [l.knee[0] + sx * 0.05, l.knee[1], l.knee[2]]; } }
  pose.swayX = (o.sway || 0);
  P.props = (X) => { const objs = (o.hold || []).map(([n, x, y, k = 1]) => ({ def: HOLD[n], c: [x * P.sh.x * 100, -lerp(P.sh.y, P.hipY, y) * 100], k: P.hand * 100 * 1.06 * k })), it = [];
    X.rodUp = 262 + (objs[0] ? objs[0].c[1] : 0); X.rodDn = -(objs[0] ? objs[0].c[1] : 0) - 0.5; const obj = () => objs.map(q => `<g transform="translate(${f(q.c[0])},${f(q.c[1])})${o.lean ? ` rotate(${o.lean})` : ''}">${q.def.svg(q.k, X)}</g>`).join('');
    it.push([0.16, obj()]); for (const s of ['L', 'R']) { const a = o[s] || { to: [0.14, 0.97] }; it.push([a.key ?? (a.hand === 'grip' ? 0.17 : 0.15), arm(X, P, s, a, CT.bs, objs)]); } return it; };
  let svg = R2.drawFigure(P, pose, { ink: { out: 1.25, inn: 0.68 }, hatchId: 'bhatch', silverId: 'bsilver', stubId: `${who}${rc ? 'inkF' : 'ink'}_stub`, heads: { front, bq: '', back: '' }, ...CT, yaw: o.yaw || 0, idp: id });
  for (const s of ['L', 'R']) svg = cut(svg, `<g id="${id}_arm_${s}">`);
  if (o.tilt) svg = svg.replace(new RegExp(`(<g id="${id}_head" transform="translate\\([^)]*\\))`), `$1 rotate(${o.tilt})`);
  return { svg, defs, H: Hd };
}
function cut(s, tag) { const i = s.indexOf(tag); if (i < 0) return s; let d = 0, j = i; const re = /<g[\s>]|<\/g>/g; re.lastIndex = i; let m; while ((m = re.exec(s))) { d += m[0] === '</g>' ? -1 : 1; if (!d) { j = re.lastIndex; break; } } return s.slice(0, i) + s.slice(j); }
export const bodyDefs = (PX) => R2.bodyDefs(PX, 'b');
