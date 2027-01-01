// THE CAGE'S KIT, for anybody in the squad in any pose, over their own clothes: a five-a-side training bib cut to their own body, a
// football (at the feet, or held), the half-time pie, and legs that lift. cast.mjs uses these:
//   pose.bib: { c: 'orange' | 'blue', n: the number on it };  pose.legs: { L | R: { x: out, y: up, z: forward (metres), p: the foot's pitch } };
//   pose.ball: [x, y, turn]: a ball on the ground beside or under a foot (metres from where they stand);  arm.glove: the colour of a keeper's glove
import { cr } from '../ink/squadlib.mjs';
const INK = '#120c0a', f = (n) => Math.round(n * 100) / 100, lerp = (a, b, t) => a + (b - a) * t;
const st = (w, c = INK) => `stroke="${c}" stroke-width="${f(w)}" stroke-linejoin="round" stroke-linecap="round"`;
export const BIB = { orange: ['#ff7d1a', '#b33c08', '#ffb066'], blue: ['#2a8df0', '#114a9a', '#8cc8ff'] };

// a football, r across from its middle, in the place's ink: white, with the black panels you can name it by
export function ball(r, turn = 0, w = 1.25) {
  const A = (i, k, o = 0) => { const a = (i * 72 - 90 + o) * Math.PI / 180; return [Math.cos(a) * k * r, Math.sin(a) * k * r].map(f); }, five = [0, 1, 2, 3, 4], id = `fb${f(r)}${turn}`.replace(/[^\w]/g, '_');
  let g = `<clipPath id="${id}"><circle r="${f(r)}"/></clipPath><circle r="${f(r)}" fill="#f7f5ee" ${st(w * 2)}/><g clip-path="url(#${id})"><g transform="rotate(${turn})">`;
  g += five.map(i => `<path d="M${A(i, 0.4)} L${A(i, 0.74)} M${A(i, 0.74)} L${A(i, 0.86, 22)} M${A(i, 0.74)} L${A(i, 0.86, -22)}" fill="none" ${st(w * 0.62)}/>`).join('');
  g += `<path d="M${five.map(i => A(i, 0.4)).join('L')}Z" fill="#23201f" ${st(w * 0.5)}/>` + five.map(i => `<path d="M${A(i, 0.84, 17)} L${A(i, 0.7, 36)} L${A(i, 0.84, 55)} L${A(i, 1.1, 50)} L${A(i, 1.1, 22)}Z" fill="#23201f" ${st(w * 0.5)}/>`).join('');
  g += `</g><path d="M${f(r * 0.2)},${f(-r)} A${f(r * 1.05)},${f(r * 1.05)} 0 0 1 ${f(r * 0.1)},${f(r)} A${f(r)},${f(r)} 0 0 0 ${f(r)},0 A${f(r)},${f(r)} 0 0 0 ${f(r * 0.2)},${f(-r)}Z" fill="#4a4a66" opacity=".32"/><ellipse cx="${f(-r * 0.42)}" cy="${f(-r * 0.5)}" rx="${f(r * 0.2)}" ry="${f(r * 0.12)}" transform="rotate(-40 ${f(-r * 0.42)} ${f(-r * 0.5)})" fill="#fff" opacity=".9"/></g>`;
  return g + `<circle r="${f(r)}" fill="none" ${st(w)}/>`; }

// a pie out of the hut, in its foil: held in both hands
export const PIE = { hw: 0.6, svg: (k, o) => { const w = k * 0.76, top = -k * 0.2, p = (d, c, l = o.INN * 1.3) => `<path d="${d}" fill="${c}" ${st(l)}/>`;
  const foil = `M${f(-w)},${f(top)} L${f(w)},${f(top)} L${f(w * 0.76)},${f(k * 0.34)} L${f(-w * 0.76)},${f(k * 0.34)}Z`, lid = `M${f(-w * 1.06)},${f(top)} C${f(-w * 1.0)},${f(top - k * 0.34)} ${f(-w * 0.4)},${f(top - k * 0.4)} 0,${f(top - k * 0.4)} C${f(w * 0.4)},${f(top - k * 0.4)} ${f(w)},${f(top - k * 0.34)} ${f(w * 1.06)},${f(top)} Q0,${f(top + k * 0.16)} ${f(-w * 1.06)},${f(top)}Z`;
  let g = `<g fill="${INK}" ${st(o.OUT * 2)}><path d="${foil}"/><path d="${lid}"/></g>` + p(foil, '#c9d0d8') + [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map(x => `<path d="M${f(w * x)},${f(top + k * 0.08)} L${f(w * x * 0.78)},${f(k * 0.32)}" fill="none" ${st(o.INN * 0.9)} opacity=".6"/>`).join('') + p(lid, '#e0a04a') + `<path d="M${f(w * 0.3)},${f(top - k * 0.37)} C${f(w * 0.8)},${f(top - k * 0.32)} ${f(w)},${f(top - k * 0.2)} ${f(w)},${f(top - k * 0.02)} Q${f(w * 0.8)},${f(top + k * 0.05)} ${f(w * 0.5)},${f(top + k * 0.07)} Q${f(w * 0.75)},${f(top - k * 0.2)} ${f(w * 0.3)},${f(top - k * 0.37)}Z" fill="#b06a22" opacity=".5"/>`;
  g += [-0.85, -0.6, -0.33, -0.04, 0.26, 0.55, 0.8].map(x => `<path d="M${f(w * x)},${f(top - k * 0.03 + (1 - x * x) * k * 0.06)} q${f(k * 0.05)},${f(-k * 0.09)} ${f(k * 0.13)},0" fill="none" ${st(o.INN)} opacity=".75"/>`).join('') + `<path d="M${f(-w * 0.16)},${f(top - k * 0.26)} l${f(w * 0.12)},${f(k * 0.08)} M${f(w * 0.12)},${f(top - k * 0.27)} l${f(-w * 0.02)},${f(k * 0.1)}" fill="none" ${st(o.INN * 1.2)}/><path d="M${f(-w * 0.72)},${f(top - k * 0.2)} Q${f(-w * 0.5)},${f(top - k * 0.32)} ${f(-w * 0.2)},${f(top - k * 0.34)}" fill="none" ${st(k * 0.055, '#ffdf9c')}/>`;
  return g; } };

// a phone, seen from the front, its screen to its owner
export const PHONE = { hw: 0.2, svg: (k, o) => `<rect x="${f(-k * 0.24)}" y="${f(-k * 0.46)}" width="${f(k * 0.48)}" height="${f(k * 0.92)}" rx="${f(k * 0.09)}" fill="#1d2230" ${st(o.OUT * 2)}/><rect x="${f(-k * 0.24)}" y="${f(-k * 0.46)}" width="${f(k * 0.48)}" height="${f(k * 0.92)}" rx="${f(k * 0.09)}" fill="#2b3348"/><rect x="${f(-k * 0.18)}" y="${f(-k * 0.4)}" width="${f(k * 0.17)}" height="${f(k * 0.25)}" rx="${f(k * 0.05)}" fill="#12151f" ${st(o.INN)}/><circle cx="${f(-k * 0.1)}" cy="${f(-k * 0.33)}" r="${f(k * 0.035)}" fill="#7f9ed0"/><circle cx="${f(-k * 0.1)}" cy="${f(-k * 0.22)}" r="${f(k * 0.035)}" fill="#7f9ed0"/>` };

// the bib: straps over the shoulders, cut away under the arms, square at the bottom, their own clothes showing above, at the sides and below
export function bib(X, P, o) {
  const [C, SH, HI] = BIB[o.c], T = P.shirt, K = P.H / 1.8, y0 = T[0][0], sy = P.sh.y, under = sy - 0.115 * K, belly = !!P.belly, end = belly ? T[T.length - 1][0] + 0.028 : Math.max(T[T.length - 1][0] + 0.055 * K, P.pelvis[0][0] - 0.045 * K), g0 = 1.035;
  const at = (y) => { for (let i = 0; i < T.length - 1; i++) if (y <= T[i][0] && y >= T[i + 1][0]) { const t = (T[i][0] - y) / (T[i][0] - T[i + 1][0] || 1); return [1, 2, 3].map(k => lerp(T[i][k], T[i + 1][k], t)); } return T[y > y0 ? 0 : T.length - 1].slice(1); };
  const lv = []; for (let i = 0; i <= 8; i++) { const y = lerp(under, end, i / 8), w = at(y), k = g0 + (belly ? 0 : 0.03 * i / 8); lv.push([y, w[0] * k, w[1] * k, w[2] * k]); }
  const S = X.section(lv, X.dy, false, true, 1, 1), n = lv.length - 1, L = S.E.map(e => e.l), R = S.E.map(e => e.r), pt = (x, y, up = 0) => { const w = at(y), z = w[1] * Math.sqrt(Math.max(0.04, 1 - (x / (w[0] || 1)) ** 2)); return X.pr([x, y + X.dy + up, Math.min(z, 0.17)]); };
  const r0 = Math.max(P.neck.r * 1.28, 0.066 * K), so = Math.max(r0 + 0.052 * K, P.sh.x - P.sleeve.r * 0.86), yS = lerp(y0, sy, 0.62), scoop = y0 - 0.125 * K, side = (sx) => [pt(sx * r0, y0 - 0.004, 0.006), pt(sx * so, yS, 0.012), pt(sx * (so - 0.004), sy - 0.035 * K)];
  const A = side(-1), B = side(1), mid = pt(0, scoop), J = (p) => p.map(f).join(','), c = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  const bot = S.E[n].front.slice(1, -1), low = bot.map(p => J(p)).join(' L');      // (E.front runs from the left of the picture to the right)
  const d = `M${J(A[0])} L${J(A[1])} Q${J([A[2][0] + 1.2, A[2][1]])} ${J(c(A[2], L[0], 0.6))} Q${J([lerp(A[2][0], L[0][0], 0.72), L[0][1] - 0.5])} ${J(L[0])} ${L.slice(1).map(p => 'L' + J(p)).join(' ')} L${low} L${J(R[n])} ${R.slice(0, n).reverse().map(p => 'L' + J(p)).join(' ')} Q${J([lerp(B[2][0], R[0][0], 0.72), R[0][1] - 0.5])} ${J(c(B[2], R[0], 0.6))} Q${J([B[2][0] - 1.2, B[2][1]])} ${J(B[1])} L${J(B[0])} C${J([B[0][0] - 0.5, lerp(B[0][1], mid[1], 0.75)])} ${J([mid[0] + r0 * 55, mid[1]])} ${J(mid)} C${J([mid[0] - r0 * 55, mid[1]])} ${J([A[0][0] + 0.5, lerp(A[0][1], mid[1], 0.75)])} ${J(A[0])}Z`;
  const id = `${X.idp}_bib`, neck = `M${J(B[0])} C${J([B[0][0] - 0.5, lerp(B[0][1], mid[1], 0.75)])} ${J([mid[0] + r0 * 55, mid[1]])} ${J(mid)} C${J([mid[0] - r0 * 55, mid[1]])} ${J([A[0][0] + 0.5, lerp(A[0][1], mid[1], 0.75)])} ${J(A[0])}`;
  let g = `<path d="${d}" fill="${C}"/>` + X.shadeFill(SH, X.poly([...[0.55, 0.62, 0.68, 0.7, 0.71, 0.71, 0.7, 0.69, 0.68].map((k, i) => [lerp(L[i][0], R[i][0], k + 0.06), L[i][1]]), ...R.slice().reverse(), [R[0][0], B[1][1]], [B[1][0] - 1.5, B[1][1]]]), 0.42);
  // piping round the neck and the hem, folds down from the straps and round the middle, a worn crease
  g += `<path d="${neck}" fill="none" ${st(3.0)}/><path d="${neck}" fill="none" ${st(1.75, '#fff6e2')}/>`; const hem = (up, w, col, op = 1) => `<path d="M${J([L[n][0], L[n][1] - up])} ${bot.map(p => 'L' + J([p[0], p[1] - up])).join(' ')} L${J([R[n][0], R[n][1] - up])}" fill="none" ${st(w, col)} opacity="${op}"/>`; g += hem(3.0, 1.9, '#fff6e2') + hem(4.15, X.INN * 0.8, INK, 0.7) + hem(1.9, X.INN * 0.8, INK, 0.7);
  const w5 = R[5][0] - L[5][0], fold = (q, op) => `<path d="${cr(q)}" fill="none" ${st(X.INN)} opacity="${op}"/>`; for (const s of [-1, 1]) { const E = s < 0 ? L : R; g += fold([[E[1][0] - s * w5 * 0.03, E[1][1]], [E[1][0] - s * w5 * 0.14, E[1][1] + 3], [E[1][0] - s * w5 * 0.24, E[1][1] + 3.2]], 0.55) + fold([[E[5][0] - s * w5 * 0.02, E[5][1]], [E[5][0] - s * w5 * 0.13, E[5][1] + 2.4], [E[5][0] - s * w5 * 0.25, E[5][1] + 2]], 0.5) + fold([[E[6][0] - s * w5 * 0.03, E[6][1] + 1], [E[6][0] - s * w5 * 0.1, E[6][1] + 2.6]], 0.4); }
  g += fold([[A[1][0] + 1.6, A[1][1] + 2], [A[1][0] + 2.1, A[1][1] + 7], [A[1][0] + 3.4, A[1][1] + 11]], 0.4);
  // the number, the light on the cloth
  if (o.n) { const yb = lerp(L[1][1], L[n][1], belly ? 0.52 : 0.5), h = (belly ? 27 : 19.5) * K, x = lerp(L[3][0], R[3][0], 0.5) + (belly ? 0 : 0), t = (fill, w) => `<text x="${f(x)}" y="${f(yb + h * 0.2)}" text-anchor="middle" font-family="Liberation Sans, Arial, sans-serif" font-weight="700" font-size="${f(h)}" fill="${fill}" ${w ? st(w) : ''}>${o.n}</text>`; g += t(INK, 2.6) + t('#fff6e2'); }
  g += `<path d="${cr([[lerp(L[1][0], R[1][0], 0.09), L[1][1] + 1], [lerp(L[3][0], R[3][0], 0.075), L[3][1]], [lerp(L[5][0], R[5][0], 0.08), L[5][1]]])}" fill="none" ${st(1.7, HI)} opacity=".75"/>`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${INK}" ${st(X.OUT * 1.6)}/><g clip-path="url(#${id})">${g}</g><path d="${d}" fill="none" ${st(X.OUT)}/>`; }

// a leg somewhere other than flat on the ground: the hip stays, the foot goes where it's told, the knee bends forward and a little out
export function leg(P, l, sx, o) {
  const A = P.hipY - P.kneeY, B = P.kneeY - P.ankleY, H = l.hip, t = [l.ankle[0] + sx * (o.x || 0), l.ankle[1] + (o.y || 0), l.ankle[2] + (o.z || 0)]; let v = t.map((x, i) => x - H[i]), d = Math.hypot(...v); const m = (A + B) * 0.9995; if (d > m) { v = v.map(x => x * m / d); d = m; }
  const u = v.map(x => x / d), a = (A * A + d * d - B * B) / (2 * d), h = Math.sqrt(Math.max(0, A * A - a * a)), w = [sx * (o.k ?? 0.35), 0, 1], dot = w.reduce((s, x, i) => s + x * u[i], 0), n = w.map((x, i) => x - dot * u[i]), nl = Math.hypot(...n) || 1;
  l.ankle = H.map((x, i) => x + v[i]); l.knee = H.map((x, i) => x + u[i] * a + n[i] / nl * h); l.pitch = o.p || 0; }
