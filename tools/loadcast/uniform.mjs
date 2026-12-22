// THE SHOP'S UNIFORM, for anybody in the squad in any pose: worn INSTEAD of their own clothes, cut to their own body.
// uniform(P, name) takes a person off the ink rig (tools/ink: a copy of theirs, never the original) and changes what they wear:
// a fitted blue polo (collar, buttons, short sleeves on the arms, yellow and red trim, a logo, a first-name badge), dark work
// trousers and plain dark shoes. Head, hair, glasses, cap, skin and hands stay their own.
import { cr } from '../ink/squadlib.mjs';
const INK = '#120c0a', f = (n) => Math.round(n * 100) / 100, lerp = (a, b, t) => a + (b - a) * t;
const st = (w, c = INK) => `stroke="${c}" stroke-width="${f(w)}" stroke-linejoin="round" stroke-linecap="round"`;
const BLUE = '#1f52b0', BLUESH = '#0f2c6b', YEL = '#ffd400', RED = '#e2231a', TR = '#2d323d', TRSH = '#0e1016', TRHI = '#4a5160', SHOE = '#2b2e36';
export const FIRST = { ronnie: 'RONNIE', chloe: 'CHLOE', tommy: 'TOMMY', aidan: 'AIDAN', oliver: 'OLLIE', connor: 'CONNOR', lewis: 'LEWIS', harry: 'HARRY', alfie: 'ALFIE', ethan: 'ETHAN', dylan: 'DYLAN', ian: 'IAN', aidanw: 'AIDAN', ben: 'BEN', noah: 'NOAH' };

// the body's own shape from the neck down to a hem that sits on the waistband: [height, half width, front, back]
function cut(P) {
  const pv = P.pelvis, hem = lerp(pv[0][0], pv[1][0], 1.02), pw = pv[1];
  if (P.id === 'chloe') { const L = P.skin.filter(l => l[0] > pv[0][0] - 0.03).map(([y, w, a, b], i) => [y, i < 2 ? w * 1.12 : w * 1.06 + 0.003, a * 1.06, b * 1.05]); return [...L, [hem, Math.max(pw[1] * 1.04, pv[2][1] * 1.01), pw[2] * 1.05, pw[3] * 1.03]]; }
  if (P.belly) { const L = P.shirt.filter(l => l[0] > 1.12), b = P.belly; return [...L, [1.075, b[1][1] * 1.025, .35, .15], [1.02, b[2][1] * 0.985, .34, .15], [0.975, lerp(b[3][1], pw[1], 0.35) * 1.02, .29, .148], [hem, pw[1] * 1.04, .25, .145]]; }      // (over a belly it goes out and comes back in to the belt)
  const L = P.shirt.slice(0, -1), n = L.length, e = P.shirt[n]; return [...L.map(([y, w, a, b], i) => i < 5 ? [y, w, a, b] : [y, Math.min(w, lerp(w, pw[1] * 1.05, 0.35 * (i - 4) / (n - 5))), a, b]), [hem, Math.max(lerp(e[1], pw[1] * 1.05, 0.7), pv[2][1] * 1.02), lerp(e[2], pw[2] * 1.05, 0.5), e[3]]]; }

// the shoulder line comes down off the neck and meets the top of the sleeve, so there's no bump where the arm goes on
function shoulders(P, L) { const { x, y } = P.sh, r = P.sleeve.r, y0 = L[0][0], w0 = L[0][1], top = Math.min(y + r * 0.985, y0 - 0.02), pick = (v) => L.reduce((a, l) => Math.abs(l[0] - v) < Math.abs(a[0] - v) ? l : a), row = (v, w) => { const q = pick(v); return [v, w, q[2], q[3]]; };
  const rest = L.slice(1, -1).filter(l => l[0] < y - r * 0.55), hem = L[L.length - 1]; return [[y0, w0, L[0][2], L[0][3]], row(lerp(y0, top, 0.5), lerp(w0, x, 0.44)), row(top, x + r * 0.06), row(y + r * 0.35, x + r * 0.62), ...rest, [hem[0] + 0.02, lerp(hem[1], rest[rest.length - 1][1], Math.min(0.5, 0.02 / (rest[rest.length - 1][0] - hem[0]) * 1.3)), hem[2], hem[3]], hem]; }

export function uniform(P, who, label = FIRST[who] || '') {
  P.sleeve = { to: 0.56, r: Math.max(P.upperR[0] * 1.14, Math.min(P.sleeve.r, P.upperR[0] * 1.2)) };
  const K = P.k || P.H / 1.8, lv = shoulders(P, cut(P)), y0 = lv[0][0], ye = lv[lv.length - 1][0], big = lv[lv.length - 4][1] > 0.27, r0 = lv[0][1], nr = Math.max(r0, P.neck.r * 1.12);
  const own = { ...P.col }, longs = own.fore && own.fore !== own.skin;      // (somebody in long sleeves has bare arms in this)
  P.pelvis = P.pelvis.map(([y, w, a, b], i) => [y, w * [0.88, 0.92, 0.97, 1][i], a * (i < 2 ? 0.9 : 1), b]);      // (the waistband's in under the shirt, never out past its hem)
  P.squad = P.uni = true; P.shirt = lv; P.noSleeve = false; P.pelvisExtra = null; if (longs) P.foreExtra = null;
  P.col = { ...own, shirt: BLUE, shirtSh: BLUESH, sleeve: BLUE, sleeveSh: BLUESH, sleevePat: null, fore: own.skin, foreSh: own.skinSh, upper: own.skin, upperSh: own.skinSh, thigh: TR, thighSh: TRSH, shin: TR, shinSh: TRSH, pelvis: TR, pelvisSh: TRSH, jeans: TR, jeansSh: TRSH, shoe: SHOE, sole: '#0d0e11', stripe: '#3b3f49' };
  P.thighR = [Math.min(P.thighR[0] * 1.03, P.hipX * 1.02 + 0.004), P.thighR[1] * 1.08]; P.shinR = [P.shinR[0] * 1.1, Math.max(P.shinR[1] * 1.16, P.foot.w * 0.5)];

  // half the body's width at a height
  const at = (y) => { for (let i = 0; i < lv.length - 1; i++) if (y <= lv[i][0] && y >= lv[i + 1][0]) { const t = (lv[i][0] - y) / (lv[i][0] - lv[i + 1][0] || 1); return [1, 2, 3].map(k => lerp(lv[i][k], lv[i + 1][k], t)); } return lv[y > y0 ? 0 : lv.length - 1].slice(1); };
  P.torso = (X) => {
    const S = X.section(lv, X.dy, false, true, 1, 1), d = X.sectionPath(S), cid = `${X.idp}_uni`, pt = (x, y, z) => { const w = at(y), zz = z ?? w[1] * Math.sqrt(Math.max(0.05, 1 - (x / (w[0] || 1)) ** 2)); return X.pr([x, y + X.dy, Math.min(zz, 0.16)]).map(f); };
    const P2 = (q) => q.map(([x, y, z]) => pt(x, y, z)), shape = (q, c, w, extra = '') => `<path d="${cr(P2(q), true)}" fill="${c}" ${w ? st(w) : ''} ${extra}/>`, line = (q, w, c = INK, extra = '') => `<path d="${cr(P2(q))}" fill="none" ${st(w, c)} ${extra}/>`, flat = (q, c, w) => `<path d="M${P2(q).map(p => p.join(',')).join('L')}Z" fill="${c}" ${w ? st(w) : ''}/>`;
    // a hoop round the body at height y, dipping in the middle because the body's round (a dip up at the sides)
    const hoop = (y, dip) => { const w = at(y), o = []; for (let i = 0; i <= 18; i++) { const u = lerp(-1.12, 1.12, i / 18); o.push([u * w[0], y - dip * (1 - u * u), w[1] * Math.sqrt(Math.max(0.02, 1 - Math.min(1, u * u)))]); } return o.map(([x, yy, z]) => X.pr([x, yy + X.dy, Math.min(z, 0.16)]).map(f)); };
    const belt = (y, h, dip, c) => { const a = hoop(y, dip), b = hoop(y - h, dip * 1.05); return `<path d="${cr(a)} L${b[b.length - 1].join(',')} ${cr(b.slice().reverse()).replace(/^M[^C]*/, '')}Z" fill="${c}"/>`; }, rim = (y, dip, w, c = INK, op = 1) => `<path d="${cr(hoop(y, dip))}" fill="none" ${st(w, c)} opacity="${op}"/>`;
    const T = lerp(y0, ye, 0.5), dip = big ? 0.034 : 0.022, h1 = 0.058 * K, h2 = 0.024 * K;
    let g = `<path d="${d}" fill="${BLUE}"/>`;
    // the shaded side, hatched like everybody else's clothes
    const sb = X.shadowBand(S, 0.27); g += X.shadeFill(BLUESH, sb, 0.5);
    // the trim: yellow with red under it, round the chest (its own warm shade, so it stays yellow)
    const b1 = belt(T, h1, dip, YEL), b2 = belt(T - h1, h2, dip * 1.05, RED), only = (s) => s.match(/ d="([^"]+)"/)[1];
    g += b1 + b2 + `<clipPath id="${cid}b"><path d="${only(b1)} ${only(b2)}"/></clipPath><g clip-path="url(#${cid}b)"><path d="${sb}" fill="#9a4a00" opacity=".38"/></g>` + rim(T, dip, X.INN) + rim(T - h1, dip * 1.05, X.INN) + rim(T - h1 - h2, dip * 1.1, X.INN);
    if (big) { const b = lerp(y0, ye, 0.86), w = at(b)[0]; g += `<path d="${cr(P2([[-w * 1.05, b + 0.05], [-w * 0.5, b + 0.005], [0, b - 0.012], [w * 0.5, b + 0.005], [w * 1.05, b + 0.05], [w * 1.05, ye - 0.05], [-w * 1.05, ye - 0.05]]), true)}" fill="${BLUESH}" opacity=".42"/>`; }
    // folds: out of the armpits, across the waist, up from the hem
    for (const sx of [1, -1]) { const a = lerp(y0, ye, 0.3), w = at(a)[0], lo = lerp(y0, ye, 0.76), wl = at(lo)[0]; g += line([[sx * w * 0.97, a], [sx * w * 0.8, a - 0.028 * K], [sx * w * 0.66, a - 0.034 * K]], X.INN * 1.1, INK, 'opacity=".55"') + line([[sx * w * 0.95, a - 0.05 * K], [sx * w * 0.83, a - 0.07 * K]], X.INN * 0.9, INK, 'opacity=".4"') + line([[sx * wl * 0.99, lo], [sx * wl * 0.78, lo - 0.022 * K], [sx * wl * 0.6, lo - 0.02 * K]], X.INN, INK, 'opacity=".5"') + line([[sx * wl * 0.96, lo - 0.05 * K], [sx * wl * 0.8, lo - 0.066 * K]], X.INN * 0.9, INK, 'opacity=".38"') + line([[sx * wl * 0.5, ye + 0.012], [sx * wl * 0.46, ye + 0.05 * K]], X.INN * 0.9, INK, 'opacity=".38"'); }
    if (P.id === 'chloe') for (const sx of [1, -1]) g += line([[sx * 0.135, 1.225], [sx * 0.085, 1.196], [sx * 0.035, 1.206]], X.INN, INK, 'opacity=".45"');
    // the hem's stitching
    { const a = S.E[S.E.length - 1].front, off = 1.9; g += `<path d="${cr(a.map(p => [p[0], p[1] - off]))}" fill="none" ${st(X.INN * 0.8)} opacity=".5"/>`; }
    // the placket and its buttons
    const yp = y0 - 0.05 * K, pl = 0.155 * K; g += flat([[-0.017, yp], [0.017, yp], [0.017, yp - pl], [-0.017, yp - pl]], BLUE, X.INN * 0.9);
    for (const t of [0.5, 0.82]) { const c = pt(0, yp - pl * t); g += `<circle cx="${c[0]}" cy="${c[1]}" r=".85" fill="#f4f6fa" ${st(X.INN * 0.7)}/>`; }
    let s = `<clipPath id="${cid}"><path d="${d}"/></clipPath><g clip-path="url(#${cid})">${g}</g><path d="${d}" fill="none" ${st(X.OUT)}/>`;
    // the logo over the heart, the badge across from it
    const ly = lerp(y0, ye, 0.315), turn = 0.13 * Math.sin((X.opt.yaw || 0) * Math.PI / 180), in0 = 0.026, edge = (sx) => Math.min(at(ly)[0] * 0.95, P.sh.x - P.sleeve.r * 1.02 - sx * turn), xL = lerp(in0, edge(1), 0.44), xR = lerp(in0, edge(-1), 0.5), room = (Math.min(edge(1), edge(-1) + 0.012) - in0) * 100, L = pt(xL, ly), R = Math.min(3.7, room * 0.42), u = R / 3.4;
    s += `<g transform="translate(${L[0]},${L[1]}) scale(${f(u)})"><circle r="3.4" fill="${YEL}" ${st(X.INN * 1.1)}/><circle r="2.95" fill="none" ${st(0.55, RED)}/><g fill="#0a4aa0"><path d="M-2.35,-1.05h.58v1.6h.62v.55h-1.2z"/><path d="M-.92,-.4h.54v1.5h-.54z"/><path fill-rule="evenodd" d="M-.1,-1.05h.55q.95,.1 .95,1.07q0,1 -.95,1.08h-.55zM.42,-.5v1.05q.42,-.05 .42,-.52q0,-.5 -.42,-.53z"/><path d="M1.62,-1.05h.55v1.6h.5v.55h-1.05z"/></g><circle cx="-.65" cy="-.86" r=".33" fill="${RED}"/></g>`;
    const bw = Math.max(8, Math.min(11.5, (edge(-1) - in0) * 96)), bh = Math.max(3.9, bw * 0.46), B = pt(-Math.max(xR, in0 + bw / 200), ly); s += `<g transform="translate(${B[0]},${B[1]})"><rect x="${f(-bw / 2)}" y="${f(-bh / 2)}" width="${f(bw)}" height="${f(bh)}" rx=".7" fill="#ffffff" ${st(X.INN * 1.2)}/><rect x="${f(-bw / 2 + 0.3)}" y="${f(-bh / 2 + 0.3)}" width="${f(bw - 0.6)}" height="${f(bh * 0.2)}" fill="${YEL}"/><text x="0" y="${f(bh * 0.33)}" text-anchor="middle" font-family="Liberation Sans, Arial, sans-serif" font-weight="700" font-size="${f(Math.min(bh * 0.6, bw * 1.2 / Math.max(4, label.length)))}" fill="#14306e">${label}</text></g>`;
    // the open neck, then the collar: a band behind, two wings that meet at the top button, a yellow edge
    s += shape([[-nr * 0.8, y0 + 0.012, 0.1], [nr * 0.8, y0 + 0.012, 0.1], [0, y0 - 0.075 * K, 0.12]], own.skin, X.INN) + `<path d="${cr(P2([[-nr * 0.66, y0 + 0.004, 0.1], [0, y0 - 0.02, 0.1], [nr * 0.66, y0 + 0.004, 0.1]]))}" fill="none" ${st(X.INN * 3, own.skinSh || '#b97a5e')} opacity=".5"/>`;
    const cw = P.id === 'chloe' ? 0.036 : big ? 0.062 : 0.052; for (const sx of [1, -1]) { const w = [[sx * nr * 0.92, y0 + 0.02, 0.09], [sx * (nr + cw), y0 - 0.016 * K, 0.09], [sx * (nr * 0.62 + cw * 0.5), y0 - 0.098 * K, 0.13], [sx * 0.004, y0 - 0.072 * K, 0.13], [sx * nr * 0.45, y0 - 0.026 * K, 0.12]]; const q = P2(w).map(p => p.join(',')); s += `<path d="M${q[0]} L${q[1]} L${q[2]} L${q[3]} Q${q[4]} ${q[0]}Z" fill="${sx > 0 ? '#1a469a' : BLUE}" ${st(X.OUT * 0.9)}/>`; const e = P2([[sx * (nr + cw - 0.012), y0 - 0.02 * K, 0.09], [sx * (nr * 0.62 + cw * 0.5 - 0.003), y0 - 0.086 * K, 0.13], [sx * 0.016, y0 - 0.066 * K, 0.13]]).map(p => p.join(',')); s += `<path d="M${e[0]} L${e[1]} L${e[2]}" fill="none" ${st(X.INN * 1.7, YEL)}/>`; }
    return s; };

  // the sleeves' own trim, bent round the arm, and the seam at the shoulder (drawn in the arm's own frame, so it moves with it)
  P.upperExtra = (s, L, R1, R2, X) => { const sl = P.sleeve, Ls = L * sl.to + 1, r1 = sl.r * 100, r2 = lerp(P.upperR[0], P.upperR[1], sl.to) * 124, q = s === 'L' ? -1 : 1, bow = 1.5, band = (y, h, c) => { const w = lerp(r1, r2, y / Ls) * 1.0, v = lerp(r1, r2, (y + h) / Ls); return `<path d="M${f(-w)},${f(y)} Q0,${f(y + bow * 2)} ${f(w)},${f(y)} L${f(v)},${f(y + h)} Q0,${f(y + h + bow * 2)} ${f(-v)},${f(y + h)}Z" fill="${c}" ${st(X.INN * 0.8)}/>`; };
    return band(Ls - 5.9 * K, 2.6 * K, YEL) + band(Ls - 3.3 * K, 1.7 * K, RED) + `<path d="${cr([[q * r1 * 0.8, r1 * 0.95], [q * r1 * 0.74, r1 * 0.3], [q * r1 * 0.52, -r1 * 0.35], [q * r1 * 0.18, -r1 * 0.86]])}" fill="none" ${st(X.INN)} opacity=".6"/><path d="${cr([[-q * r1 * 0.8, Ls * 0.34], [-q * r1 * 0.4, Ls * 0.42], [q * r1 * 0.02, Ls * 0.4]])}" fill="none" ${st(X.INN * 0.9)} opacity=".45"/>`; };

  // work trousers: a pressed crease, the cloth breaking at the knee and over the shoe
  P.thighExtra = (s, Lh, R1, R2, sg, X) => `<path d="M${f(-R1 * 0.3)},${f(Lh * 0.12)} L${f(-R2 * 0.22)},${f(Lh)}" fill="none" ${st(X.INN * 1.8, TRHI)} opacity=".75"/><path d="${cr([[-R2 * 0.75, Lh - R2 * 0.7], [-R2 * 0.1, Lh - R2 * 0.35], [R2 * 0.55, Lh - R2 * 0.8]])}" fill="none" ${st(X.INN)} opacity=".6"/><path d="${cr([[R1 * 0.1, R1 * 0.75], [R1 * 0.5, R1 * 0.95], [R1 * 0.85, R1 * 0.8]])}" fill="none" ${st(X.INN * 0.9)} opacity=".45"/>`;
  P.shinExtra = (s, Lh, R1, R2, sg, ex, X) => { const e = Lh + ex; return `<path d="M${f(-R1 * 0.22)},0 L${f(-R2 * 0.2)},${f(e - 5)}" fill="none" ${st(X.INN * 1.8, TRHI)} opacity=".75"/><path d="${cr([[-R1 * 0.7, R1 * 0.35], [-R1 * 0.05, R1 * 0.7], [R1 * 0.6, R1 * 0.3]])}" fill="none" ${st(X.INN * 0.9)} opacity=".5"/><path d="${cr([[-R2 * 0.95, e - 5.4], [-R2 * 0.1, e - 3.6], [R2 * 0.9, e - 5]])}" fill="none" ${st(X.INN)} opacity=".6"/><path d="M${f(-R2 * 0.98)},${f(e - 1.5)} L${f(R2 * 0.98)},${f(e - 1.5)}" ${st(X.INN * 0.8)} opacity=".55"/>`; };
  return P; }
