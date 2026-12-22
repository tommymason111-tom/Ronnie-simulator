// The squad (everyone but Ronnie and Chloe) for the ink rig (rig2.mjs): body builds from js/squad.js heights,
// outfits as hooks (torso / thighs / shins / forearms / upper arms / props), and head descriptions for squadheads.mjs.
// Front-view examples first; local coords in metres, +x = the character's LEFT (screen right in the front view).
import { hairShape } from './squadheads.mjs';
import { HEIGHTS } from './squadscale.mjs';
const INK = '#120c0a';
const f = (n) => Math.round(n * 100) / 100;
const lerp = (a, b, t) => a + (b - a) * t;
const mirr = (pts) => [...pts, ...pts.slice().reverse().map(([x, y]) => [-x, y])];

// ---------- body builder ----------
function mkBody(id, H, o) {
  const k = H / 1.80, g = o.g || 1, b = o.belly || 0, a = o.ath || 0, lm = o.limb || 1, am = o.arm || 1;
  const Yb = [1.515, 1.495, 1.465, 1.425, 1.34, 1.24, 1.15, 1.06, o.hem || 0.935];
  const W = [.075, .15, .215, .24, .23, .215, .21, .21, .212], DF = [.066, .085, .10, .11, .12, .12, .12, .12, .12], DB = [.066, .08, .095, .10, .10, .095, .095, .095, .095];
  const bw = [0, 0, 0, 0, .03, .08, .11, .11, .10], bd = [0, 0, 0, .02, .06, .12, .16, .16, .13], aw = [0, .02, .04, .05, .04, 0, -.015, -.015, -.015], ad = [0, 0, .02, .03, .03, 0, 0, 0, 0];
  const box = o.box || 0; // oversized / boxy tee: straight sides
  const shirt = Yb.map((y, i) => [y * k, (i ? W[i] * g : W[i] * Math.min(g, 1.12)) + b * bw[i] + a * aw[i] + (i >= 4 ? box * (0.25 - W[i]) * 0.9 : 0), (i ? DF[i] * g : DF[i]) + b * bd[i] + a * ad[i], (i ? DB[i] * g : DB[i]) + b * 0.03 * (i > 4)]);
  const pelvis = [[1.0, .20, .12, .11], [.95, .205, .125, .12], [.905, .20, .115, .12], [.87, .17, .105, .115]].map(([y, w, df, db]) => [y * k, w * g + b * 0.03, df * g + b * 0.05, db * g]);
  return {
    id, squad: true, H, k, chinY: 1.565 * k, hipX: 0.10 * g * (1 + b * 0.1), hipY: 0.90 * k, kneeY: 0.48 * k, ankleY: 0.085 * k,
    neck: { y0: 1.44 * k, y1: 1.62 * k, r: 0.052 * Math.min(g, 1.3) * (o.neck || 1) },
    shirt, pelvis, thighR: [.095 * g * lm, .066 * lm], shinR: [.062 * lm, .048 * lm],
    sh: { x: (.215 + a * 0.035) * g + b * 0.01, y: 1.405 * k }, upper: .30 * k, fore: .27 * k, hand: .19 * k,
    upperR: [.056 * am, .045 * am], foreR: [.046 * am, .034 * am], handW: [.05 * Math.sqrt(am), .09], sleeve: { to: o.sleeveTo ?? .5, r: .056 * am * 1.15 * Math.sqrt(o.sleeveR || 1) }, abd: .17 + b * 0.04,
    foot: { len: .29 * Math.sqrt(k), w: .11, hb: .068, ah: .08 * k }, stride: 1.1, period: 0.95,
  };
}

// ---------- drawing helpers (front view) ----------
const pt = (X, x, y, z = 0.12) => { const q = X.pr([x, y + X.dy, z]); return [f(q[0]), f(q[1])]; };
const P2 = (X, pts) => pts.map(([x, y]) => pt(X, x, y));
const path = (X, pts, fill, w, extra = '') => `<path d="${X.cr(P2(X, pts), true)}" fill="${fill}" ${w ? `stroke="${INK}" stroke-width="${f(w)}" stroke-linejoin="round" stroke-linecap="round"` : ''} ${extra}/>`;
const line = (X, pts, w, col = INK, extra = '') => `<path d="${X.cr(P2(X, pts))}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
function base(X, P, col, sh, lv = P.shirt, pat, id = 't') {
  const S = X.section(lv, X.dy, false, true, 1, 1), d = X.sectionPath(S), cid = `${X.idp}_${id}clip`;
  let s = `<clipPath id="${cid}"><path d="${d}"/></clipPath><path d="${d}" fill="${col}"/>`;
  if (pat) s += `<path d="${d}" fill="${pat}"/>`;
  s += `<g clip-path="url(#${cid})">${X.shadeFill(sh, X.shadowBand(S, 0.3), 0.55)}</g><path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(X.OUT)}" stroke-linejoin="round"/>`;
  return { s, S, d, cid };
}
const clipG = (cid, inner) => `<g clip-path="url(#${cid})">${inner}</g>`;
function crew(X, P, col, w = 1) {
  const [y0, r] = P.shirt[0], R = r * 1.05;
  const pts = [[-R, y0], [-R * 0.7, y0 - 0.032], [0, y0 - 0.045], [R * 0.7, y0 - 0.032], [R, y0]];
  return line(X, pts, X.OUT * 2.2 * w) + line(X, pts, X.OUT * 2.2 * w - X.INN * 1.4, col);
}
function polo(X, P, col, o = {}) { // flat collar + placket (o.zip, o.open, o.tip, o.skin)
  const [y0, r] = P.shirt[0];
  let s = '';
  if (o.open) s += path(X, [[-0.06, y0 + 0.01], [0.06, y0 + 0.01], [0, y0 - (o.open || 0.12)]], o.skin, X.INN);
  if (o.inner) s += o.inner;
  for (const sx of [1, -1]) {
    const wing = [[sx * r * 0.95, y0 + 0.02], [sx * (r + 0.055), y0 - 0.02], [sx * 0.075, y0 - 0.105], [sx * 0.008, y0 - 0.055], [sx * 0.03, y0 - 0.005]];
    s += path(X, wing, col, X.OUT * 0.9);
    if (o.tip) s += line(X, [[sx * (r + 0.045), y0 - 0.022], [sx * 0.072, y0 - 0.095]], X.INN * 1.6, o.tip);
  }
  if (o.placket) s += line(X, [[0, y0 - 0.05], [0, y0 - (o.placket || 0.17)]], X.INN, INK, 'opacity=".7"');
  if (o.zip) s += line(X, [[0, y0 - 0.05], [0, y0 - o.zip]], X.INN * 1.4, '#c9ccd2') + path(X, [[-0.008, y0 - o.zip + 0.012], [0.008, y0 - o.zip + 0.012], [0.008, y0 - o.zip - 0.02], [-0.008, y0 - o.zip - 0.02]], '#c9ccd2', X.INN * 0.6);
  return s;
}
function chain(X, P, col, o = {}) {
  const y0 = P.shirt[0][0], dp = o.depth || 0.1, r = o.r || 0.07;
  const pts = [[-r, y0 + 0.004], [-r * 0.6, y0 - dp * 0.7], [0, y0 - dp], [r * 0.6, y0 - dp * 0.7], [r, y0 + 0.004]];
  let s = line(X, pts, X.INN * 1.7) + line(X, pts, X.INN * 0.9, col, `stroke-dasharray="${f(X.INN * 1.2)} ${f(X.INN * 0.5)}"`);
  if (o.pendant) { const c = pt(X, 0, y0 - dp - 0.012); s += `<circle cx="${c[0]}" cy="${c[1]}" r="${f(o.pendant * 100)}" fill="${col}" stroke="${INK}" stroke-width="${f(X.INN * 0.8)}"/>`; }
  return s;
}
const silver = '#cfd3da', gold = '#d9b24a';
// open jacket / overshirt panels over the tee (o.gap0 at the neck, o.gap1 at the hem)
function openPanels(X, P, col, sh, o = {}) {
  const lv = P.shirt.map(([y, w, df, db], i) => [y - (i === P.shirt.length - 1 ? (o.drop || 0) : 0), w * (o.grow || 1.05) + (i ? 0.004 : 0), df * 1.05, db]);
  const S = X.section(lv, X.dy, false, false), g0 = o.gap0 || 0.07, g1 = o.gap1 || 0.1, yh = lv[lv.length - 1][0], y0 = lv[0][0];
  let s = '';
  for (const side of [-1, 1]) {
    const ext = side < 0 ? S.left : S.right;
    const pts = [...ext.map(p => [p[0], p[1]]), pt(X, side * g1, yh), pt(X, side * g0 * 0.9, y0 - 0.1), pt(X, side * g0, y0 + 0.01)];
    const d = X.cr(pts, true), cid = `${X.idp}_jk${side}`;
    s += `<clipPath id="${cid}"><path d="${d}"/></clipPath><path d="${d}" fill="${col}"/>${o.pat ? `<path d="${d}" fill="${o.pat}"/>` : ''}<g clip-path="url(#${cid})">${side > 0 ? X.shadeFill(sh, X.shadowBand(S, 0.35), 0.55) : ''}${o.inner ? o.inner(side) : ''}</g><path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(X.OUT)}" stroke-linejoin="round"/>`;
  }
  return s;
}
function pocket(X, x0, x1, y, col = INK) { return line(X, [[x0, y], [(x0 + x1) / 2, y - 0.01], [x1, y]], X.INN, col, 'opacity=".6"'); }

// ---------- limb hooks ----------
function legsHooks(P, L) { // L: { kind: shorts|trousers, col, sh, len, baggy, cargo, cuff, socks, tattoo, freckles, leggings, pat }
  const C = P.col;
  if (L.kind === 'shorts') { C.thigh = L.leggings || C.skin; C.thighSh = L.leggings ? '#000' : C.skinSh; C.shin = L.leggings || C.skin; C.shinSh = L.leggings ? '#000' : C.skinSh; }
  else { C.thigh = L.col; C.thighSh = L.sh; C.shin = L.col; C.shinSh = L.sh; }
  C.pelvis = L.col; C.pelvisSh = L.sh;
  P.thighExtra = (s, Lh, R1, R2, sg, X) => {
    let g = '';
    const outer = s === 'L' ? sg : -sg;
    if (L.kind === 'shorts') {
      const bg = L.baggy || 1.25, r1 = R1 * bg, Ls = Lh * L.len, r2 = lerp(R1, R2, Math.min(1, L.len)) * bg * (L.flare || 1.05);
      const d = `M${f(-r1)},${f(-2)} L${f(-r2)},${f(Ls)} L${f(r2)},${f(Ls)} L${f(r1)},${f(-2)}Z`;
      g += `<path d="${d}" fill="${L.col}" stroke="${INK}" stroke-width="${f(X.OUT)}" stroke-linejoin="round"/>${L.pat ? `<path d="${d}" fill="${L.pat}"/>` : ''}`;
      g += `<path d="M${f(sg * r1 * 0.4)},-2 L${f(sg * r1)},-2 L${f(sg * r2)},${f(Ls)} L${f(sg * r2 * 0.4)},${f(Ls)}Z" fill="${L.sh}" opacity=".55"/><path d="M${f(sg * r1 * 0.4)},-2 L${f(sg * r1)},-2 L${f(sg * r2)},${f(Ls)} L${f(sg * r2 * 0.4)},${f(Ls)}Z" fill="${X.hatch}"/>`;
      g += `<path d="M${f(-r2 * 0.95)},${f(Ls - 2.2)} L${f(r2 * 0.95)},${f(Ls - 2.2)}" stroke="${INK}" stroke-width="${f(X.INN * 0.7)}" opacity=".5"/>`;
      if (L.stripe) g += `<path d="M${f(outer * r1 * 0.97)},0 L${f(outer * r2 * 0.97)},${f(Ls)}" stroke="${L.stripe}" stroke-width="${f(X.INN * 1.6)}"/>`;
      if (L.cargo) g += `<rect x="${f(outer > 0 ? r2 * 0.25 : -r2 * 0.98)}" y="${f(Ls * 0.42)}" width="${f(r2 * 0.73)}" height="${f(Ls * 0.42)}" rx="1" fill="${L.col}" stroke="${INK}" stroke-width="${f(X.INN)}"/><path d="M${f(outer > 0 ? r2 * 0.22 : -r2 * 1.0)},${f(Ls * 0.42)} h${f(r2 * 0.79)} v${f(Ls * 0.12)} h${f(-r2 * 0.79)}z" fill="${L.sh}" stroke="${INK}" stroke-width="${f(X.INN)}"/>`;
      if (L.glasses && s === L.glasses) g += `<g transform="translate(${f(-outer * r1 * 0.2)},${f(Ls * 0.12)})"><path d="M0,0 l0,4" stroke="${INK}" stroke-width="${f(X.INN * 1.2)}"/><ellipse cx="-2.2" cy="5.8" rx="2.6" ry="2.1" fill="#141619" stroke="${INK}" stroke-width="${f(X.INN)}"/><ellipse cx="2.2" cy="6.2" rx="2.6" ry="2.1" fill="#141619" stroke="${INK}" stroke-width="${f(X.INN)}"/><path d="M-3,5 l1.5,-0.6" stroke="#8a929c" stroke-width="${f(X.INN * 0.7)}"/></g>`;
      if (L.drawstring && false) g += '';
    } else {
      g += `<path d="M${f(-R2 * 0.1)},${f(Lh * 0.15)} L${f(-R2 * 0.05)},${f(Lh)}" stroke="${INK}" stroke-width="${f(X.INN * 0.6)}" opacity=".3"/>`;
      if (L.cargo) g += `<rect x="${f(outer > 0 ? R1 * 0.2 : -R1 * 0.98)}" y="${f(Lh * 0.45)}" width="${f(R1 * 0.78)}" height="${f(Lh * 0.36)}" rx="1" fill="${L.col}" stroke="${INK}" stroke-width="${f(X.INN)}"/><path d="M${f(outer > 0 ? R1 * 0.18 : -R1 * 1.0)},${f(Lh * 0.45)} h${f(R1 * 0.82)} v${f(Lh * 0.1)} h${f(-R1 * 0.82)}z" fill="${L.sh}" stroke="${INK}" stroke-width="${f(X.INN)}"/>`;
      if (L.camo) g += camoBlobs(X, R1, Lh, L.camo, s === 'L' ? 3 : 8);
    }
    return g;
  };
  P.shinExtra = (s, Lh, R1, R2, sg, ex, X) => {
    let g = '';
    const end = Lh + ex;
    if (L.camo && L.kind !== 'shorts') g += camoBlobs(X, R1, end, L.camo, s === 'L' ? 5 : 2);
    if (L.tattoo === s) { // simple stylised line-art calf piece: compass rose + rings + lines
      const cy = Lh * 0.4, r = R1 * 0.8;
      g += `<g fill="none" stroke="${INK}" stroke-width="${f(X.INN * 0.6)}" opacity=".8"><circle cx="0" cy="${f(cy)}" r="${f(r)}"/><circle cx="0" cy="${f(cy)}" r="${f(r * 0.55)}"/><path d="M0,${f(cy - r * 1.5)} L0,${f(cy + r * 1.6)} M${f(-r * 1.2)},${f(cy)} L${f(r * 1.2)},${f(cy)} M${f(-r * 0.7)},${f(cy - r * 0.7)} L${f(r * 0.7)},${f(cy + r * 0.7)}"/><path d="M${f(-R1 * 0.7)},${f(Lh * 0.12)} q${f(R1 * 0.6)},${f(-2)} ${f(R1 * 1.3)},0 M${f(-R1 * 0.6)},${f(Lh * 0.72)} q${f(R1 * 0.5)},2 ${f(R1 * 1.1)},0"/></g>`;
    }
    if (L.freckles) g += frk(R1, 0, end * 0.8, 5 + (s === 'L' ? 1 : 0));
    if (L.cuff && L.kind !== 'shorts') g += `<rect x="${f(-R2 * 1.02)}" y="${f(end - 5.5)}" width="${f(R2 * 2.04)}" height="5.5" rx="1.5" fill="${L.col}" stroke="${INK}" stroke-width="${f(X.INN)}"/>` + [0.25, 0.5, 0.75].map(t => `<path d="M${f(-R2 + 2 * R2 * t)},${f(end - 5)} v4.5" stroke="${INK}" stroke-width="${f(X.INN * 0.5)}" opacity=".5"/>`).join('');
    if (L.socks) { const h = L.socks.h * 100; g += `<rect x="${f(-R2 * 1.04)}" y="${f(end - h)}" width="${f(R2 * 2.08)}" height="${f(h + 1)}" rx="1.2" fill="${L.socks.col}" stroke="${INK}" stroke-width="${f(X.INN)}"/><path d="M${f(-R2)},${f(end - h + 1.4)} H${f(R2)}" stroke="${INK}" stroke-width="${f(X.INN * 0.5)}" opacity=".4"/>`; }
    if (L.high) g += `<path d="M${f(-R2 * 1.25)},${f(end - 7)} L${f(R2 * 1.25)},${f(end - 7)} L${f(R2 * 1.4)},${f(end + 2)} L${f(-R2 * 1.4)},${f(end + 2)}Z" fill="${P.col.shoe}" stroke="${INK}" stroke-width="${f(X.OUT)}" stroke-linejoin="round"/><path d="M${f(-R2 * 1.3)},${f(end - 3)} L${f(R2 * 1.3)},${f(end - 3)}" stroke="${L.high}" stroke-width="${f(X.INN * 2.2)}"/><path d="M${f(-R2 * 0.3)},${f(end - 6)} l${f(R2 * 0.6)},2 m${f(-R2 * 0.6)},2 l${f(R2 * 0.6)},2" stroke="${L.lace || INK}" stroke-width="${f(X.INN)}"/>`;
    return g;
  };
}
function camoBlobs(X, R, Lh, cols, seed) {
  let s = '', r = seed;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 9; i++) { const x = (rnd() - 0.5) * R * 1.6, y = rnd() * Lh, w = R * (0.35 + rnd() * 0.4); s += `<path d="M${f(x)},${f(y)} q${f(w)},${f(-w * 0.4)} ${f(w * 1.2)},${f(w * 0.3)} q${f(-w * 0.4)},${f(w * 0.6)} ${f(-w * 1.1)},${f(w * 0.2)}z" fill="${cols[i % cols.length]}" opacity=".85"/>`; }
  return s;
}
function frk(R, y0, y1, seed) { let s = '', r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 24; i++) s += `<circle cx="${f((rnd() - 0.5) * R * 1.6)}" cy="${f(y0 + rnd() * (y1 - y0))}" r="${f(0.25 + rnd() * 0.3)}" fill="#a85f38" opacity=".6"/>`; return s; }
function wristHooks(P, W) { // W: { L: [...], R: [...], cuff: {col}, tattoo: 'L', freckles }
  P.foreExtra = (s, L, R1, R2, X) => {
    let g = '';
    if (W.freckles) g += frk(R1, 2, L - 2, 3 + (s === 'L' ? 4 : 0));
    if (W.tattoo === s) g += `<g fill="none" stroke="${INK}" stroke-width="${f(X.INN * 0.6)}" opacity=".75"><path d="M${f(-R1 * 0.7)},${f(L * 0.1)} q${f(R1 * 0.8)},${f(L * 0.12)} 0,${f(L * 0.25)} q${f(-R1 * 0.4)},${f(L * 0.12)} ${f(R1 * 0.5)},${f(L * 0.22)}"/><circle cx="${f(R1 * 0.25)}" cy="${f(L * 0.35)}" r="${f(R1 * 0.35)}"/><path d="M${f(-R1 * 0.2)},${f(L * 0.55)} l${f(R1 * 0.5)},${f(L * 0.08)} l${f(-R1 * 0.3)},${f(L * 0.1)} M${f(R1 * 0.5)},${f(L * 0.08)} l${f(-R1 * 0.2)},${f(L * 0.15)}"/><path d="M${f(-R2 * 0.8)},${f(L * 0.78)} q${f(R2 * 0.8)},-1.5 ${f(R2 * 1.6)},0"/></g><g fill="${INK}" opacity=".25"><circle cx="${f(R1 * 0.25)}" cy="${f(L * 0.35)}" r="${f(R1 * 0.2)}"/><path d="M${f(-R1 * 0.6)},${f(L * 0.4)} l${f(R1 * 0.3)},${f(L * 0.06)} l${f(-R1 * 0.1)},${f(L * 0.08)}z"/></g>`;
    if (W.cuff) g += `<rect x="${f(-R2 * 1.15)}" y="${f(L - 4.5)}" width="${f(R2 * 2.3)}" height="4.8" rx="1.2" fill="${W.cuff.col}" stroke="${INK}" stroke-width="${f(X.INN)}"/>` + [0.2, 0.4, 0.6, 0.8].map(t => `<path d="M${f(-R2 * 1.1 + 2.2 * R2 * t)},${f(L - 4)} v3.8" stroke="${INK}" stroke-width="${f(X.INN * 0.45)}" opacity=".45"/>`).join('');
    let y = L - 2.6;
    for (const it of (W[s] || [])) {
      if (it.t === 'watch') g += `<rect x="${f(-R2 * 1.12)}" y="${f(y - 1.2)}" width="${f(R2 * 2.24)}" height="2.6" rx="0.8" fill="${it.band}" stroke="${INK}" stroke-width="${f(X.INN * 0.8)}"/><rect x="${f(-1.5)}" y="${f(y - 1.8)}" width="3" height="3.6" rx="${it.round ? 1.5 : 0.6}" fill="${it.face}" stroke="${INK}" stroke-width="${f(X.INN * 0.7)}"/>`;
      else if (it.t === 'band') g += `<rect x="${f(-R2 * 1.12)}" y="${f(y - 1.1)}" width="${f(R2 * 2.24)}" height="${f(it.h || 2.2)}" rx="0.6" fill="${it.col}" stroke="${INK}" stroke-width="${f(X.INN * 0.8)}"/>`;
      else if (it.t === 'bracelet') g += `<path d="M${f(-R2 * 1.1)},${f(y)} Q0,${f(y + 1.1)} ${f(R2 * 1.1)},${f(y)}" fill="none" stroke="${INK}" stroke-width="${f(X.INN * 2)}"/><path d="M${f(-R2 * 1.1)},${f(y)} Q0,${f(y + 1.1)} ${f(R2 * 1.1)},${f(y)}" fill="none" stroke="${it.col}" stroke-width="${f(X.INN * 1.1)}" stroke-dasharray="0.6 0.3"/>`;
      y -= it.t === 'bracelet' ? 1.3 : 2.8;
    }
    return g;
  };
}
function sleeveHook(P, fn) { P.upperExtra = (s, L, R1, R2, X) => { const sl = P.sleeve, Ls = L * sl.to + 1.0, r2 = lerp(P.upperR[0], P.upperR[1], sl.to) * 100 * 1.22; return fn(s, L, Ls, sl.r * 100, r2, X); }; }
const trim = (X, Ls, r2, col, w = 2) => `<path d="M${f(-r2 * 0.98)},${f(Ls - w * 0.6)} L${f(r2 * 0.98)},${f(Ls - w * 0.6)}" stroke="${col}" stroke-width="${f(w)}"/>`;

// ---------- arm IK for posed fronts ----------
function ik(P, sx, T, hint, dy = 0, ls = 1) {
  const sh = [sx * P.sh.x, P.sh.y + dy, 0], a = P.upper * ls, b = P.fore * ls;
  let v = T.map((t, i) => t - sh[i]), d = Math.hypot(...v); const md = (a + b) * 0.995;
  if (d > md) { v = v.map(c => c * md / d); d = md; }
  const u = v.map(c => c / d), cosA = (a * a + d * d - b * b) / (2 * a * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  let h = hint.slice(); const hu = h[0] * u[0] + h[1] * u[1] + h[2] * u[2]; h = h.map((c, i) => c - hu * u[i]); const hn = Math.hypot(...h); h = h.map(c => c / hn);
  const el = sh.map((c, i) => c + a * (cosA * u[i] + sinA * h[i]));
  const wr = sh.map((c, i) => c + v[i]);
  return { sh, el, wr, sx };
}
const handDir = (A, dir, P) => { const n = Math.hypot(...dir); A.ha = A.wr.map((c, i) => c + dir[i] / n * P.hand); return A; };

// ---------- props ----------
function pint(X, at, P, o = {}) { // stout pint held at `at` (body coords); drawn so the hand wraps it
  const bs = X.bs, h = 0.155 / bs, w0 = 0.07 / bs, w1 = 0.085 / bs, c = pt(X, at[0] + (o.dx || 0) / bs, at[1] + (o.dy || 0) / bs);
  const x = c[0], y = c[1], H = h * 100, a = w0 * 50, b = w1 * 50;
  const glass = `M${f(x - a)},${f(y + H * 0.5)} L${f(x - b)},${f(y - H * 0.5)} L${f(x + b)},${f(y - H * 0.5)} L${f(x + a)},${f(y + H * 0.5)}Z`;
  let s = `<path d="${glass}" fill="#e9f2f6" fill-opacity=".55" stroke="${INK}" stroke-width="${f(X.OUT)}" stroke-linejoin="round"/>`;
  s += `<path d="M${f(x - a * 0.92)},${f(y + H * 0.46)} L${f(x - b * 0.93)},${f(y - H * 0.28)} L${f(x + b * 0.93)},${f(y - H * 0.28)} L${f(x + a * 0.92)},${f(y + H * 0.46)}Z" fill="#1b100c"/>`;
  s += `<path d="M${f(x - b * 0.93)},${f(y - H * 0.28)} L${f(x - b * 0.96)},${f(y - H * 0.42)} L${f(x + b * 0.96)},${f(y - H * 0.42)} L${f(x + b * 0.93)},${f(y - H * 0.28)}Z" fill="#efe1c2" stroke="${INK}" stroke-width="${f(X.INN * 0.7)}"/>`;
  s += `<path d="M${f(x - b * 0.6)},${f(y - H * 0.4)} L${f(x - a * 0.6)},${f(y + H * 0.4)}" stroke="#fff" stroke-width="${f(X.INN * 1.2)}" opacity=".55"/>`;
  return s;
}
function snifter(X, at, P) {
  const bs = X.bs, c = pt(X, at[0], at[1]); const x = c[0], y = c[1], r = 0.055 / bs * 100, st = 0.07 / bs * 100;
  let s = `<path d="M${f(x - r * 0.7)},${f(y - r * 0.9)} C${f(x - r * 1.25)},${f(y - r * 0.2)} ${f(x - r * 1.1)},${f(y + r * 0.9)} ${f(x)},${f(y + r * 0.95)} C${f(x + r * 1.1)},${f(y + r * 0.9)} ${f(x + r * 1.25)},${f(y - r * 0.2)} ${f(x + r * 0.7)},${f(y - r * 0.9)}Z" fill="#eef5f8" fill-opacity=".5" stroke="${INK}" stroke-width="${f(X.OUT)}"/>`;
  s += `<path d="M${f(x - r * 1.08)},${f(y + r * 0.05)} C${f(x - r * 1.05)},${f(y + r * 0.85)} ${f(x + r * 1.05)},${f(y + r * 0.85)} ${f(x + r * 1.08)},${f(y + r * 0.05)}Z" fill="#d99a2b"/><path d="M${f(x - r * 1.08)},${f(y + r * 0.05)} L${f(x + r * 1.08)},${f(y + r * 0.05)}" stroke="#f6e7b8" stroke-width="${f(X.INN * 1.5)}"/>`;
  s += `<path d="M${f(x)},${f(y + r * 0.95)} L${f(x)},${f(y + r * 0.95 + st)}" stroke="${INK}" stroke-width="${f(X.INN * 2.2)}"/><path d="M${f(x)},${f(y + r * 0.95)} L${f(x)},${f(y + r * 0.95 + st)}" stroke="#eef5f8" stroke-width="${f(X.INN)}"/><ellipse cx="${f(x)}" cy="${f(y + r * 0.95 + st)}" rx="${f(r * 0.7)}" ry="${f(r * 0.14)}" fill="#eef5f8" stroke="${INK}" stroke-width="${f(X.INN * 1.2)}"/>`;
  return s;
}
function cane(X, at, P) { // long thin bamboo cane with a little wooden base on the ground
  const top = pt(X, at[0], at[1] + 0.5 / X.bs), bot = pt(X, at[0] - 0.02, X.dy * 0 + 0.0 - X.dy), w = 0.012 / X.bs * 100;
  let s = `<path d="M${top[0]},${top[1]} L${bot[0]},${bot[1]}" stroke="${INK}" stroke-width="${f(w + X.OUT * 2)}" stroke-linecap="round"/><path d="M${top[0]},${top[1]} L${bot[0]},${bot[1]}" stroke="#d8b06a" stroke-width="${f(w)}" stroke-linecap="round"/>`;
  for (let t = 0.08; t < 1; t += 0.11) { const x = lerp(top[0], bot[0], t), y = lerp(top[1], bot[1], t); s += `<path d="M${f(x - w * 0.6)},${f(y)} l${f(w * 1.2)},0" stroke="#8a6a34" stroke-width="${f(X.INN)}"/>`; }
  const bw = 0.11 / X.bs * 100;
  s += `<path d="M${f(bot[0] - bw / 2)},${f(bot[1] - 1.2)} L${f(bot[0] + bw / 2)},${f(bot[1] - 1.2)} L${f(bot[0] + bw / 2 + 2)},${f(bot[1] + 1.2)} L${f(bot[0] - bw / 2 + 2)},${f(bot[1] + 1.2)}Z" fill="#c99a5a" stroke="${INK}" stroke-width="${f(X.INN * 1.4)}"/>`;
  return s;
}

// ---------- the squad ----------
const SKIN = { skin: '#f0bf9f', skinSh: '#c98a70', skinHi: '#fde0cf', lip: '#c47c74' };
function person(id, H, build, col, head) { const P = mkBody(id, H, build); P.col = { ...SKIN, shoe: '#f6f4ef', sole: '#d9d5cc', stripe: '#c9c5bc', ...col }; P.head = head; return P; }
const hair = (o) => hairShape(o);

export const SQUAD = {};
// Tommy (1.68): slim lad, messy forward fringe, open check shirt over a boxy white tee, light-wash baggy denim shorts
{
  const P = person('tommy', 1.68, { g: 0.88, limb: 0.9, arm: 0.88, box: 0.6, hem: 0.9, sleeveTo: 0.62, sleeveR: 1.35 }, { shirt: '#f7f5f0', shirtSh: '#c9c4bb', sleeve: '#f2e9e6', sleeveSh: '#8a3a44' }, {
    face: { wTop: 0.98, wJaw: 0.93 }, col: { iris: '#8aa3b4', irisIn: '#5f7787', brow: '#6a4a32', stubble: '#8a6a50', skin: '#f2c3a5', lip: '#c9807a' }, blush: { op: 0.4 }, stubble: 0.35, mouth: 'smile',
    hair: { col: '#8a6440', hi: '#c09468', tex: 'wave', n: 700, dir: 0.15, fade: 0.35, fadeY: 330, shape: hair({ W: 292, top: 40, yb: 360, side: 450, bump: 14, nb: 11, fringe: [[226, 340], [196, 368], [164, 340], [132, 384], [96, 352], [60, 396], [24, 360], [-12, 404], [-50, 366], [-90, 396], [-126, 356], [-162, 380], [-196, 350], [-226, 352]] }) },
  });
  const pat = `url(#tommy_chk)`;
  P.defs = `<pattern id="tommy_chk" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><rect width="3.2" height="3.2" fill="#f4efec"/><rect width="1.4" height="3.2" fill="#8c2a36" opacity=".8"/><rect width="3.2" height="1.4" fill="#8c2a36" opacity=".8"/><rect width="1.4" height="1.4" fill="#5e1622"/></pattern>`;
  P.col.sleevePat = pat;
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh); let s = B.s + crew(X, P, P.col.shirtSh) + chain(X, P, silver, { depth: 0.11, pendant: 0.009 });
    s += openPanels(X, P, '#f4efec', '#5e1622', { pat, gap0: 0.07, gap1: 0.12, drop: 0.02 });
    for (const sx of [1, -1]) s += path(X, [[sx * 0.07, P.shirt[0][0] + 0.015], [sx * 0.125, P.shirt[0][0] - 0.01], [sx * 0.105, P.shirt[0][0] - 0.12], [sx * 0.07, P.shirt[0][0] - 0.1]], pat, X.OUT * 0.9);
    return s; };
  sleeveHook(P, (s, L, Ls, r1, r2, X) => `<path d="M${f(-r1)},0 A${f(r1)},${f(r1)} 0 0 1 ${f(r1)},0 L${f(r2)},${f(Ls)} L${f(-r2)},${f(Ls)}Z" fill="${pat}" stroke="${INK}" stroke-width="${f(X.OUT)}" stroke-linejoin="round"/><path d="M${f(-r2)},${f(Ls - 2.4)} L${f(r2)},${f(Ls - 2.4)}" stroke="${INK}" stroke-width="${f(X.INN * 0.8)}" opacity=".6"/>`);
  legsHooks(P, { kind: 'shorts', col: '#a9c3dc', sh: '#6f8fb3', len: 1.06, baggy: 1.38, flare: 1.12, glasses: 'R', socks: { col: '#fbfaf6', h: 0.1 } });
  P.col.sole = '#e9e6de'; P.foot.w = 0.125; P.foot.len *= 1.05;
  wristHooks(P, {});
  SQUAD.tommy = P;
}
// Aidan O (1.78): stocky, big grin, glasses, wavy dark mullet with a middle part, bomber over a white tee, jeans, pints
{
  const P = person('aidan', 1.78, { g: 1.1, belly: 0.3, limb: 1.12, arm: 1.1, hem: 0.93, sleeveTo: 1.0, sleeveR: 1.25 }, { shirt: '#f6f4f0', shirtSh: '#c8c3ba', sleeve: '#16171b', sleeveSh: '#000', fore: '#16171b', foreSh: '#000', shoe: '#f4f2ee', sole: '#e4e0d8', stripe: '#24365e' }, {
    face: { wTop: 1.0, wJaw: 1.02, round: 0.6 }, col: { iris: '#5a3c24', irisIn: '#3a2616', brow: '#2a1c14', stubble: '#2e2018', skin: '#f1c4a6' }, mouth: 'bigGrin', glasses: { thick: false, col: '#26201c' },
    beard: { type: 'short', col: '#4e3828', hi: '#7a6050', cheekY: 820 }, stubble: 0.85,
    hair: { col: '#2e1f17', hi: '#5a4232', tex: 'wave', n: 900, back: mirr([[0, 20], [190, 46], [296, 140], [330, 320], [334, 520], [320, 690], [296, 790], [262, 830], [222, 820]]),
      part: [[0, 60], [4, 150], [0, 230]],
      shape: [[-306, 600], ...hairShape({ W: 312, top: 20, yb: 340, side: 600, bump: 16, nb: 7, fringe: [] }).slice(1, 42), [306, 600], [270, 640], [256, 520], [240, 410], [200, 330], [130, 276], [50, 246], [0, 240], [-50, 246], [-130, 276], [-200, 330], [-240, 410], [-256, 520], [-270, 640]] },
  });
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh); let s = B.s + crew(X, P, P.col.shirtSh);
    s += openPanels(X, P, '#16171b', '#000', { gap0: 0.085, gap1: 0.15, drop: 0.035, inner: (side) => line(X, [[side * 0.095, P.shirt[0][0] - 0.02], [side * 0.15, P.shirt.at(-1)[0] - 0.03]], X.INN * 1.2, '#8d929b', 'opacity=".8"') });
    const y0 = P.shirt[0][0];
    s += path(X, [[-0.12, y0 + 0.01], [-0.085, y0 - 0.06], [-0.07, y0 - 0.04], [-0.095, y0 + 0.01]], '#16171b', X.INN) + path(X, [[0.12, y0 + 0.01], [0.085, y0 - 0.06], [0.07, y0 - 0.04], [0.095, y0 + 0.01]], '#16171b', X.INN);
    const yh = P.shirt.at(-1)[0] - 0.035; for (const sx of [1, -1]) s += path(X, [[sx * 0.15, yh + 0.035], [sx * (P.shirt.at(-1)[1] * 1.05), yh + 0.035], [sx * (P.shirt.at(-1)[1] * 1.05), yh], [sx * 0.15, yh]], '#202126', X.INN);
    return s; };
  legsHooks(P, { kind: 'trousers', col: '#4f78a8', sh: '#2f5584', high: '#24365e' });
  P.col.thighSh = '#2f5584';
  wristHooks(P, { L: [{ t: 'watch', band: '#cfd3da', face: '#e9ecef', round: true }], cuff: { col: '#202126' } });
  const T = (sx) => [sx * 0.2, P.hipY + 0.17, 0.25];
  P.arms = (pose) => { const A = {}; for (const [s, sx] of [['L', 1], ['R', -1]]) A[s] = handDir(ik(P, sx, T(sx), [sx, -0.2, -0.6], pose.dy), [sx * 0.15, -1, 0.4], P); return A; };
  P.props = (X, pose) => [[0.14, pint(X, pose.arms.L.ha, P, { dx: -0.045, dy: 0.05 }) + pint(X, pose.arms.R.ha, P, { dx: 0.045, dy: 0.05 })]];
  P.armKey = { L: 0.12, R: 0.12 }; P.propKeyAbove = true;
  SQUAD.aidan = P;
}
// Connor (1.80): big with a belly, dark side quiff, black glasses, ginger-brown beard, white oversized tee, black cargo shorts
{
  const P = person('connor', 1.80, { g: 1.28, belly: 1.0, limb: 1.25, arm: 1.25, box: 0.5, hem: 0.9, sleeveTo: 0.6, sleeveR: 1.3 }, { shirt: '#f8f8f6', shirtSh: '#c9c9c6', stripe: '#24365e', skin: '#f3c3a2' }, {
    face: { wTop: 1.04, wJaw: 1.08, round: 0.8 }, col: { iris: '#6b5030', irisIn: '#4a3620', brow: '#3a2618', stubble: '#8a4a2a', skin: '#f3c3a2' }, mouth: 'smile', glasses: { thick: true, col: '#141212' },
    beard: { type: 'short', col: '#9a5a32', hi: '#c98a55', cheekY: 640 },
    hair: { col: '#3a2618', hi: '#6b4a30', tex: 'crop', dir: 1, n: 900, fade: 0.45, fadeY: 300, shape: hair({ W: 286, top: 30, yb: 330, side: 460, quiff: { amp: 50, at: -0.35, w: 0.5 }, fringe: [[230, 300], [170, 268], [100, 250], [30, 248], [-40, 258], [-110, 276], [-170, 300], [-226, 316]] }) },
  });
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh); let s = B.s + crew(X, P, P.col.shirtSh);
    const g = pt(X, 0.1, P.shirt[3][0] - 0.03), w = 7; s += `<rect x="${f(g[0] - w / 2)}" y="${f(g[1] - w / 2)}" width="${w}" height="${w * 1.15}" fill="#8fd3e6" stroke="${INK}" stroke-width="${f(X.INN)}"/><circle cx="${f(g[0])}" cy="${f(g[1] + 0.4)}" r="1.8" fill="none" stroke="#3a7fa0" stroke-width="${f(X.INN * 0.7)}"/><path d="M${f(g[0] - 2.6)},${f(g[1] + 3)} h5.2" stroke="#3a7fa0" stroke-width="${f(X.INN * 0.6)}"/>`;
    s += clipG(B.cid, line(X, [[-0.3, 1.02 * P.k], [-0.12, 0.985 * P.k], [0, 0.98 * P.k], [0.12, 0.985 * P.k], [0.3, 1.02 * P.k]], X.INN, INK, 'opacity=".45"'));
    return s; };
  legsHooks(P, { kind: 'shorts', col: '#1e1f22', sh: '#000', len: 1.0, baggy: 1.25, cargo: true, socks: { col: '#fbfaf6', h: 0.11 }, freckles: true });
  wristHooks(P, { L: [{ t: 'band', col: '#f2e23a', h: 2.4 }, { t: 'band', col: '#6c3fa0', h: 2.2 }], freckles: true });
  sleeveHook(P, (s, L, Ls, r1, r2, X) => frk(r2 * 0.8, Ls + 1, L - 2, s === 'L' ? 2 : 9));
  SQUAD.connor = P;
}
// Lewis (1.91): tall athletic gym build, curly medium-brown hair, strong jaw, light-grey fitted tee, charcoal shorts
{
  const P = person('lewis', 1.91, { g: 1.0, ath: 1.0, limb: 1.12, arm: 1.22, hem: 0.95, sleeveTo: 0.5, sleeveR: 1.1 }, { shirt: '#c9ccd0', shirtSh: '#8d9298', skin: '#efbb98' }, {
    face: { wTop: 1.0, wJaw: 1.06 }, col: { iris: '#7a8a96', irisIn: '#4e5d68', brow: '#4a3220', stubble: '#5a4030', skin: '#efbb98' }, mouth: 'flat', stubble: 0.55,
    brow: [[46, 452], [58, 440], [118, 432], [176, 434], [222, 446], [236, 460], [178, 452], [112, 455], [56, 464]],
    hair: { col: '#6b4a30', hi: '#a07a54', tex: 'curl', n: 520, fade: 0.3, fadeY: 330, shape: hair({ W: 296, top: -10, yb: 340, side: 450, bump: 26, nb: 10, fringe: [[228, 320], [190, 296], [150, 330], [110, 300], [70, 336], [30, 300], [-10, 330], [-50, 296], [-90, 326], [-130, 296], [-170, 322], [-210, 300], [-230, 320]] }) },
  });
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh); let s = B.s + crew(X, P, P.col.shirtSh, 0.8);
    for (const sx of [1, -1]) s += clipG(B.cid, line(X, [[sx * 0.075, P.shirt[0][0] - 0.01], [sx * 0.2, P.shirt[2][0] - 0.06], [sx * 0.32, P.shirt[4][0] - 0.02]], X.INN * 0.8, INK, 'opacity=".4"'));
    for (const sx of [1, -1]) s += clipG(B.cid, line(X, [[sx * 0.03, P.shirt[4][0]], [sx * 0.12, P.shirt[4][0] - 0.02], [sx * 0.2, P.shirt[4][0] + 0.01]], X.INN * 0.8, INK, 'opacity=".35"'));
    return s; };
  legsHooks(P, { kind: 'shorts', col: '#34373c', sh: '#1d1f22', len: 0.82, baggy: 1.18, socks: { col: '#fbfaf6', h: 0.13 } });
  wristHooks(P, { R: [{ t: 'bracelet', col: silver }, { t: 'bracelet', col: silver }] });
  SQUAD.lewis = P;
}
// Harry (1.83): slim, very dark voluminous curls, thick brows, short beard, smirk + sideways glance; navy hoodie
{
  const P = person('harry', 1.83, { g: 0.95, limb: 0.95, arm: 0.95, hem: 0.88, sleeveTo: 1.02, sleeveR: 1.25 }, { shirt: '#24345c', shirtSh: '#121c38', sleeve: '#8fbde6', sleeveSh: '#5a86b4', fore: '#141416', foreSh: '#000', shoe: '#18181b', sole: '#2a2a2e', stripe: '#18181b', skin: '#e9b896' }, {
    face: { wTop: 0.98, wJaw: 0.98 }, col: { iris: '#3d2a1e', irisIn: '#24180f', brow: '#141010', stubble: '#1d1512', skin: '#e9b896' }, mouth: 'smirk', look: 0.45,
    brow: [[44, 458], [52, 436], [118, 424], [180, 428], [226, 442], [240, 462], [180, 456], [112, 458], [54, 470]],
    beard: { type: 'short', col: '#1d1512', hi: '#3a2e28', cheekY: 740 }, stubble: 0.6,
    hair: { col: '#141010', hi: '#3a302c', tex: 'curl', n: 700, fade: 0.4, fadeY: 330, shape: hair({ W: 318, top: -80, yb: 330, side: 450, bump: 34, nb: 12, fringe: [[232, 300], [190, 280], [150, 312], [106, 286], [60, 318], [14, 290], [-30, 320], [-76, 290], [-120, 318], [-166, 288], [-206, 310], [-232, 300]] }) },
  });
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh); const y0 = P.shirt[0][0]; let s = '';
    // hood bunched behind the neck/shoulders
    s += path(X, mirr([[0, y0 + 0.02], [0.14, y0 + 0.02], [0.17, y0 - 0.03], [0.12, y0 - 0.06]]), '#1c2a4e', X.OUT);
    s += B.s;
    s += clipG(B.cid, line(X, [[-0.3, P.shirt[4][0] - 0.03], [0.3, P.shirt[4][0] - 0.03]], 4.2, '#a9cdee') + line(X, [[-0.3, P.shirt[4][0] - 0.03], [0.3, P.shirt[4][0] - 0.03]], X.INN * 0.6, INK, 'opacity=".25"'));
    s += clipG(B.cid, path(X, [[-0.15, 1.08 * P.k], [0.15, 1.08 * P.k], [0.19, 0.95 * P.k], [-0.19, 0.95 * P.k]], 'none', X.INN, 'opacity=".55"'));
    for (const sx of [1, -1]) s += line(X, [[sx * 0.03, y0 - 0.06], [sx * 0.035, y0 - 0.19]], X.INN * 1.2, '#d8dde6');
    // black snood up the neck
    const nk = P.neck; s += path(X, [[-nk.r * 1.6, y0 + 0.01], [nk.r * 1.6, y0 + 0.01], [nk.r * 1.5, y0 + 0.11], [-nk.r * 1.5, y0 + 0.11]], '#18181a', X.OUT) + line(X, [[-nk.r, y0 + 0.05], [nk.r * 0.6, y0 + 0.07]], X.INN, '#3a3a40');
    return s; };
  sleeveHook(P, (s, L, Ls, r1, r2, X) => `<rect x="${f(-r2 * 1.06)}" y="${f(Ls - 5)}" width="${f(r2 * 2.12)}" height="5.5" rx="2" fill="#7fb0dc" stroke="${INK}" stroke-width="${f(X.INN)}"/>` + `<path d="M${f(-r2 * 0.8)},${f(Ls - 2.5)} q${f(r2 * 0.4)},1.2 ${f(r2 * 0.8)},0 q${f(r2 * 0.4)},-1.2 ${f(r2 * 0.8)},0" fill="none" stroke="${INK}" stroke-width="${f(X.INN * 0.6)}" opacity=".5"/>`);
  legsHooks(P, { kind: 'shorts', col: '#202124', sh: '#000', len: 0.9, baggy: 1.3, leggings: '#141416' });
  wristHooks(P, { L: [{ t: 'watch', band: '#141416', face: '#22262c' }] });
  SQUAD.harry = P;
}
// Alfie (1.80): textured crop w/ fringe and fade, full short beard, squinty smile; burgundy shirt w/ green+yellow, black shorts
{
  const P = person('alfie', 1.80, { g: 1.0, limb: 1.0, arm: 1.0, hem: 0.92, sleeveTo: 0.6, sleeveR: 1.2 }, { shirt: '#7a1c2a', shirtSh: '#4a0e18', skin: '#efbd9d' }, {
    face: { wTop: 1.0, wJaw: 0.98 }, col: { iris: '#5d4430', irisIn: '#3a2a1c', brow: '#3a2619', stubble: '#3a2619', skin: '#efbd9d' }, mouth: 'grin', squint: 0.7,
    lines: [[[226, 566], [240, 580], [244, 600]], [[-226, 566], [-240, 580], [-244, 600]]],
    beard: { type: 'full', col: '#3a2619', hi: '#5e4430', cheekY: 640 },
    hair: { col: '#5a3c26', hi: '#8a6446', tex: 'crop', dir: 0, n: 900, fade: 0.55, fadeY: 290, shape: hair({ W: 284, top: 56, yb: 320, side: 440, jag: 6, fringe: [[226, 300], [190, 318], [150, 330], [110, 338], [70, 344], [30, 348], [-10, 348], [-50, 344], [-90, 340], [-130, 332], [-170, 322], [-210, 310], [-226, 300]] }) },
  });
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh); let s = B.s;
    for (const ext of [B.S.left, B.S.right]) s += clipG(B.cid, `<path d="${X.cr(ext.slice(3).map(p => [p[0] + (p[0] > 0 ? -2.2 : 2.2), p[1]]))}" fill="none" stroke="#1f6b3a" stroke-width="5"/><path d="${X.cr(ext.slice(3).map(p => [p[0] + (p[0] > 0 ? -4.6 : 4.6), p[1]]))}" fill="none" stroke="#e8c63a" stroke-width="${f(X.INN * 0.9)}"/>`);
    s += polo(X, P, '#1f6b3a', { tip: '#e8c63a', open: 0.11, skin: P.col.skin });
    return s; };
  sleeveHook(P, (s, L, Ls, r1, r2, X) => trim(X, Ls, r2, '#1f6b3a', 2.6) + trim(X, Ls - 2.6, r2, '#e8c63a', 0.9));
  legsHooks(P, { kind: 'shorts', col: '#1c1d20', sh: '#000', len: 0.95, baggy: 1.22, socks: { col: '#fbfaf6', h: 0.15 }, tattoo: 'R' });
  wristHooks(P, {});
  P.hands = { R: 'none' };
  P.arms = (pose) => { const A = {}; A.L = null; A.R = handDir(ik(P, -1, [-0.215, P.hipY + 0.01, 0.03], [-1, 0, -0.3], pose.dy), [0.1, -1, 0.1], P); return A; };
  P.pelvisExtra = (X) => line(X, [[-0.19, 0.99 * P.k], [-0.14, 0.93 * P.k]], X.INN * 1.2, INK, 'opacity=".8"');
  SQUAD.alfie = P;
}
// Ethan (1.78): stocky, thick legs, short black swept-up hair + shades up, sunburnt cheeks; black shirt w/ white stripes
{
  const P = person('ethan', 1.78, { g: 1.18, belly: 0.6, limb: 1.3, arm: 1.15, hem: 0.93, sleeveTo: 0.62, sleeveR: 1.2 }, { shirt: '#141518', shirtSh: '#000', skin: '#f0bb9a' }, {
    face: { wTop: 1.03, wJaw: 1.06, round: 0.7 }, col: { iris: '#7f93a2', irisIn: '#4e5f6c', brow: '#151112', stubble: '#2a2224', skin: '#f0bb9a' }, mouth: 'open', stubble: 0.6,
    blush: { col: '#e65a52', op: 0.5, rx: 70, ry: 40 }, sunburnNose: true, shadesUp: { y: 150 },
    hair: { col: '#151112', hi: '#3c3434', tex: 'crop', dir: 1, n: 800, fade: 0.55, fadeY: 290, shape: hair({ W: 282, top: 26, yb: 320, side: 440, quiff: { amp: 30, at: 0, w: 0.7 }, fringe: [[226, 296], [170, 270], [100, 256], [30, 252], [-40, 256], [-110, 262], [-170, 276], [-226, 296]] }) },
  });
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh); let s = B.s;
    let pat = ''; for (let i = 0; i < 9; i++) pat += line(X, [[-0.3 + i * 0.07, 1.3 * P.k], [-0.22 + i * 0.07, 1.18 * P.k], [-0.26 + i * 0.07, 1.06 * P.k]], 2.4, '#2c2e34', 'opacity=".9"');
    s += clipG(B.cid, pat);
    const y0 = P.shirt[0][0];
    for (const sx of [1, -1]) for (const o of [0, 0.016, 0.032]) s += clipG(B.cid, line(X, [[sx * (0.07 + o * 0.4), y0 + 0.01 - o], [sx * (P.sh.x * 0.7), y0 - 0.03 - o], [sx * (P.sh.x + 0.02), P.sh.y + 0.02 - o]], X.INN * 1.3, '#f4f4f2'));
    s += crew(X, P, '#f4f4f2') + chain(X, P, silver, { depth: 0.12, r: 0.075 });
    return s; };
  sleeveHook(P, (s, L, Ls, r1, r2, X) => [0.55, 0.72, 0.89].map(t => `<path d="M${f((s === 'L' ? 1 : -1) * r2 * t)},0 L${f((s === 'L' ? 1 : -1) * r2 * t)},${f(Ls - 1)}" stroke="#f4f4f2" stroke-width="${f(X.INN * 1.2)}"/>`).join(''));
  legsHooks(P, { kind: 'shorts', col: '#bfc0c2', sh: '#8c8e92', len: 0.92, baggy: 1.2, socks: { col: '#fbfaf6', h: 0.09 }, pat: 'url(#ethan_marl)' });
  P.defs = `<pattern id="ethan_marl" width="1.6" height="1.6" patternUnits="userSpaceOnUse"><circle cx=".4" cy=".5" r=".22" fill="#8e9094" opacity=".6"/><circle cx="1.2" cy="1.2" r=".18" fill="#fff" opacity=".6"/></pattern>`;
  wristHooks(P, { R: [{ t: 'watch', band: '#141416', face: '#22262c', round: true }], L: [{ t: 'band', col: '#2d6fd0', h: 2 }] });
  SQUAD.ethan = P;
}
// Oliver (1.75): heavy-set, black cap, curls out at the sides, thin glasses, full beard, deadpan; black+mustard fleece
{
  const P = person('oliver', 1.75, { g: 1.2, belly: 0.5, limb: 1.15, arm: 1.15, hem: 0.9, sleeveTo: 1.0, sleeveR: 1.3 }, { shirt: '#18181b', shirtSh: '#000', sleeve: '#18181b', sleeveSh: '#000', fore: '#18181b', foreSh: '#000', shoe: '#f6f4ee', sole: '#b8743a', stripe: '#2a3a62', skin: '#efbd9f' }, {
    face: { wTop: 1.02, wJaw: 1.04, round: 0.6 }, col: { iris: '#5a4030', irisIn: '#3a2a1e', brow: '#2e2018', stubble: '#4a3424', skin: '#efbd9f' }, mouth: 'flat', glasses: { thick: false, col: '#2a2420', y0: 474, h: 104 },
    beard: { type: 'full', col: '#5e4028', hi: '#8a6446', cheekY: 600 },
    cap: { col: '#17171a' },
    hair: { col: '#3a2618', hi: '#6b4a30', sides: [[[262, 330], [316, 320], [348, 400], [332, 470], [296, 500], [270, 470]], [[-262, 330], [-316, 320], [-348, 400], [-332, 470], [-296, 500], [-270, 470]]], sideTex: 'curl' },
  });
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh); let s = B.s; const y0 = P.shirt[0][0], m = '#c8922e';
    s += clipG(B.cid, path(X, [[0.015, P.shirt[3][0] + 0.01], [0.2, P.shirt[3][0] + 0.01], [0.2, P.shirt[5][0] - 0.02], [0.015, P.shirt[5][0] - 0.02]], m, X.INN) + path(X, [[-0.4, P.shirt[5][0] - 0.02], [0.015, P.shirt[5][0] - 0.02], [0.015, 0.85 * P.k], [-0.4, 0.85 * P.k]], m, X.INN) + path(X, [[0.24, P.shirt[6][0]], [0.5, P.shirt[6][0]], [0.5, 0.85 * P.k], [0.24, 0.85 * P.k]], m, X.INN));
    s += clipG(B.cid, `<path d="${B.d}" fill="url(#oliver_fleece)"/>`);
    s += line(X, [[0, y0 - 0.02], [0, P.shirt.at(-1)[0] + 0.005]], X.INN * 1.4, '#3a3a40') + line(X, [[0.06, P.shirt[4][0] - 0.02], [0.06, P.shirt[5][0] - 0.04]], X.INN * 1.2, INK);
    s += path(X, mirr([[0, y0 - 0.035], [0.075, y0 - 0.02], [0.095, y0 + 0.03], [0.05, y0 + 0.045]]), m, X.OUT * 0.9);
    return s; };
  P.defs = `<pattern id="oliver_fleece" width="2" height="2" patternUnits="userSpaceOnUse"><circle cx=".5" cy=".6" r=".35" fill="#000" opacity=".18"/><circle cx="1.5" cy="1.4" r=".3" fill="#fff" opacity=".08"/></pattern>`;
  sleeveHook(P, (s, L, Ls, r1, r2, X) => s === 'L' ? `<rect x="${f(-r1 * 0.45)}" y="${f(L * 0.22)}" width="${f(r1 * 0.9)}" height="${f(r1 * 1.0)}" fill="#f2efe8" stroke="${INK}" stroke-width="${f(X.INN)}"/><rect x="${f(-r1 * 0.3)}" y="${f(L * 0.22 + r1 * 0.15)}" width="${f(r1 * 0.6)}" height="${f(r1 * 0.7)}" fill="#18181b"/>` : '');
  legsHooks(P, { kind: 'trousers', col: '#1c1d20', sh: '#000', cargo: true, cuff: true, high: '#2a3a62', lace: '#2a3a62' });
  wristHooks(P, { cuff: { col: '#202024' } });
  P.arms = (pose) => { const A = {}; for (const [s, sx] of [['L', 1], ['R', -1]]) A[s] = handDir(ik(P, sx, [sx * 0.045, P.hipY + 0.09, 0.2], [sx, -0.1, -0.2], pose.dy), [-sx * 0.32, -1, 0.15], P); return A; };
  SQUAD.oliver = P;
}
// Dylan (1.65): short dark-brown hair, pale blue eyes, gormless open mouth, hand on head; sky-blue retro shirt w/ claret
{
  const P = person('dylan', 1.65, { g: 0.92, limb: 0.92, arm: 0.92, hem: 0.9, sleeveTo: 0.62, sleeveR: 1.25 }, { shirt: '#6ea8de', shirtSh: '#4378b0', skin: '#f1c3a4' }, {
    face: { wTop: 0.97, wJaw: 0.95 }, col: { iris: '#a8cbe2', irisIn: '#6f97b6', brow: '#3a2a1e', stubble: '#3a2a1e', skin: '#f1c3a4' }, mouth: 'open', stubble: 0.5,
    hair: { col: '#3a2a1e', hi: '#6a5240', tex: 'crop', dir: 0, n: 800, fade: 0.5, fadeY: 290, shape: hair({ W: 280, top: 40, yb: 320, side: 440, jag: 4, fringe: [[226, 294], [170, 272], [100, 262], [30, 266], [-40, 262], [-110, 266], [-170, 276], [-226, 296]] }) },
  });
  const cl = '#7a2234';
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh); let s = B.s;
    for (const o of [0, 0.075]) s += clipG(B.cid, path(X, [[-0.4, P.shirt[3][0] - 0.02 - o], [0.4, P.shirt[4][0] - 0.1 - o], [0.4, P.shirt[4][0] - 0.135 - o], [-0.4, P.shirt[3][0] - 0.055 - o]], cl, X.INN));
    s += polo(X, P, cl, { open: 0.12, skin: P.col.skin, inner: chain(X, P, gold, { depth: 0.09, r: 0.06, pendant: 0.011 }) });
    const g = pt(X, -0.005, P.shirt[0][0] - 0.12); s += `<g transform="translate(${g[0]},${g[1]})"><path d="M0,-3 v2.5" stroke="${INK}" stroke-width="${f(X.INN * 1.2)}"/><path d="M-0.4,-0.5 c-3.4,0 -4.2,1 -4,3.2 c0.4,3 3.6,3 4,0.4z M0.4,-0.5 c3.4,0 4.2,1 4,3.2 c-0.4,3 -3.6,3 -4,0.4z" fill="#2c3238" stroke="${gold}" stroke-width="${f(X.INN * 0.9)}"/><path d="M-3,0.6 l1.6,-0.4 M1.4,0.6 l1.6,-0.4" stroke="#aab4bf" stroke-width="${f(X.INN * 0.6)}"/></g>`;
    return s; };
  sleeveHook(P, (s, L, Ls, r1, r2, X) => trim(X, Ls, r2, cl, 3));
  legsHooks(P, { kind: 'shorts', col: '#b3b48e', sh: '#84865e', len: 0.95, baggy: 1.25, socks: { col: '#fbfaf6', h: 0.1 }, pat: 'url(#dylan_rib)' });
  P.defs = `<pattern id="dylan_rib" width="1.1" height="4" patternUnits="userSpaceOnUse"><rect width=".35" height="4" fill="#6f7150" opacity=".45"/></pattern>`;
  P.pelvisExtra = (X) => { const y = P.pelvis[0][0] - 0.03; return line(X, [[-0.03, y], [-0.05, y - 0.1]], X.INN * 1.2, '#e8e4d0') + line(X, [[0.03, y], [0.045, y - 0.09]], X.INN * 1.2, '#e8e4d0'); };
  wristHooks(P, { L: [{ t: 'band', col: '#f6f6f2', h: 2.8 }] });
  P.armKey = { R: 0.3 };
  P.arms = (pose, CT) => { const A = {}; const top = (P.H - 0.05) / CT.bs; A.R = handDir(ik(P, -1, [-0.11 / CT.bs, top - 0.02, 0.02], [-1, 0.3, -0.2], pose.dy, 1.38), [1, -0.35, 0], P); return A; };
  SQUAD.dylan = P;
}
// Ian (1.78): older, heavy, round belly; camo cap with badge, grey hair, white beard; olive fleece hoodie, camo joggers, clogs, cane
{
  const ol = '#565a36';
  const P = person('ian', 1.78, { g: 1.25, belly: 1.0, limb: 1.15, arm: 1.12, hem: 0.88, sleeveTo: 1.0, sleeveR: 1.3 }, { shirt: ol, shirtSh: '#33361e', sleeve: ol, sleeveSh: '#33361e', fore: ol, foreSh: '#33361e', shoe: '#6d6a52', sole: '#4e4c3a', stripe: '#6d6a52', skin: '#eab090' }, {
    face: { wTop: 1.03, wJaw: 1.05, round: 0.5 }, col: { iris: '#7a92a8', irisIn: '#4e6276', brow: '#cfccc4', stubble: '#bdb9b0', skin: '#eab090', lip: '#c47468' }, mouth: 'smile',
    lines: [[[224, 560], [242, 578], [246, 600]], [[-224, 560], [-242, 578], [-246, 600]], [[-60, 420], [0, 414], [60, 420]]],
    beard: { type: 'full', col: '#e3e0d8', hi: '#ffffff', cheekY: 610 },
    cap: { col: '#7d7a56', camo: ['#4a4a30', '#a39a6a', '#5e4a32', '#6e7046'], badge: { col: '#d8cfb8', col2: '#6b5a3a', y: 170, r: 30 } },
    hair: { col: '#b9b6b0', hi: '#ecebe6', sides: [[[256, 320], [300, 318], [312, 400], [296, 470], [268, 470]], [[-256, 320], [-300, 318], [-312, 400], [-296, 470], [-268, 470]]], sideTex: 'crop' },
  });
  const camo = ['#3e4228', '#6d6f45', '#2e2a1c'];
  P.torso = (X) => { const y0 = P.shirt[0][0]; let s = path(X, mirr([[0, y0 + 0.02], [0.15, y0 + 0.02], [0.18, y0 - 0.03], [0.12, y0 - 0.06]]), '#4a4e2c', X.OUT);
    const B = base(X, P, P.col.shirt, P.col.shirtSh); s += B.s + clipG(B.cid, `<path d="${B.d}" fill="url(#oliver_fleece)"/>`);
    s += path(X, [[-0.045, y0 + 0.01], [0.045, y0 + 0.01], [0.03, y0 - 0.2], [-0.03, y0 - 0.2]], '#5f6440', X.INN) + clipG(B.cid, camoBlobs(X, 4, 1, camo, 3).replace(/<path d="M/g, `<path transform="translate(${pt(X, 0, y0 - 0.06)[0] - 3},${pt(X, 0, y0 - 0.06)[1] - 4}) scale(1.2)" d="M`));
    s += line(X, [[0.012, y0 - 0.01], [0.012, y0 - 0.2]], X.INN * 1.4, '#2a2c18');
    for (const sx of [1, -1]) s += line(X, [[sx * 0.06, y0 - 0.02], [sx * 0.065, y0 - 0.28]], X.INN * 1.3, '#3a3d22');
    s += clipG(B.cid, path(X, [[-0.17, 1.05 * P.k], [0.17, 1.05 * P.k], [0.21, 0.9 * P.k], [-0.21, 0.9 * P.k]], 'none', X.INN, 'opacity=".55"'));
    return s; };
  legsHooks(P, { kind: 'trousers', col: '#6b6c44', sh: '#45472a', camo, cuff: false });
  wristHooks(P, { cuff: { col: '#4e5230' } });
  P.arms = (pose) => { const A = {}; A.R = handDir(ik(P, -1, [-0.5, 0.98 * P.k, 0.08], [-0.5, -0.6, -0.4], pose.dy), [-0.05, -1, 0.1], P); return A; };
  P.props = (X, pose) => [[0.1, cane(X, pose.arms.R.ha.map((c, i) => i === 1 ? c - 0.06 : c), P)]];
  SQUAD.ian = P;
}
// Aidan W (1.68): big and broad, short curly auburn hair, full ginger beard; black quarter-zip polo w/ gold tipping; snifter
{
  const P = person('aidanw', 1.68, { g: 1.32, belly: 0.8, limb: 1.25, arm: 1.3, hem: 0.9, sleeveTo: 0.55, sleeveR: 1.2 }, { shirt: '#141416', shirtSh: '#000', shoe: '#1b1b1e', sole: '#2a2a2e', stripe: '#1b1b1e', skin: '#f2c2a2' }, {
    face: { wTop: 1.04, wJaw: 1.08, round: 0.8 }, col: { iris: '#7d8fa0', irisIn: '#4e5f6e', brow: '#8a5232', stubble: '#a0582e', skin: '#f2c2a2' }, mouth: 'smile',
    beard: { type: 'full', col: '#a0582e', hi: '#d59460', cheekY: 560 },
    hair: { col: '#9a6038', hi: '#c88a58', tex: 'curl', n: 520, fade: 0.25, fadeY: 330, shape: hair({ W: 290, top: 34, yb: 330, side: 470, bump: 16, nb: 12, fringe: [[230, 300], [180, 276], [120, 266], [60, 270], [0, 274], [-60, 270], [-120, 266], [-180, 276], [-230, 300]] }) },
  });
  const tip = '#c8a35a';
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh); let s = B.s + polo(X, P, '#141416', { tip, zip: 0.2 });
    const b = pt(X, -0.1, P.shirt[3][0] - 0.04); s += `<rect x="${f(b[0] - 1.1)}" y="${f(b[1] - 1.3)}" width="2.2" height="2.6" rx=".5" fill="#dfe3e8" stroke="${INK}" stroke-width="${f(X.INN * 0.6)}"/>`;
    return s; };
  sleeveHook(P, (s, L, Ls, r1, r2, X) => trim(X, Ls, r2, tip, 1.2));
  legsHooks(P, { kind: 'trousers', col: '#1a1a1d', sh: '#000', cargo: true });
  wristHooks(P, {});
  P.hands = { L: 'none' };
  P.arms = (pose) => { const A = {}; A.L = handDir(ik(P, 1, [0.23, P.hipY + 0.02, 0.03], [1, 0, -0.3], pose.dy), [-0.1, -1, 0.1], P); A.R = handDir(ik(P, -1, [-0.08, P.hipY + 0.2, 0.25], [-1, -0.2, -0.5], pose.dy), [0.3, -1, 0.3], P); return A; };
  P.props = (X, pose) => [[0.14, snifter(X, pose.arms.R.ha.map((c, i) => i === 1 ? c + 0.02 : i === 0 ? c + 0.02 : c), P)]];
  P.armKey = { R: 0.12 };
  P.pelvisExtra = (X) => line(X, [[0.2, 0.99 * P.k], [0.15, 0.92 * P.k]], X.INN * 1.2, '#444', 'opacity=".9"');
  SQUAD.aidanw = P;
}
// Ben (1.80): muscular, dirty-blond textured hair swept up, half-smirk; ribbed olive-grey zip polo, tattoos, chains
{
  const P = person('ben', 1.80, { g: 1.04, ath: 0.85, limb: 1.1, arm: 1.22, hem: 0.95, sleeveTo: 0.55, sleeveR: 1.05 }, { shirt: '#6e7062', shirtSh: '#45473c', skin: '#f0bc9a' }, {
    face: { wTop: 0.99, wJaw: 1.0 }, col: { iris: '#6f8fae', irisIn: '#46627e', brow: '#9a7a48', stubble: '#9a7a50', skin: '#f0bc9a' }, mouth: 'smirk', stubble: 0.3,
    hair: { col: '#b89a62', hi: '#e6cf98', tex: 'crop', dir: 1, n: 800, fade: 0.5, fadeY: 290, shape: hair({ W: 280, top: 44, yb: 316, side: 430, quiff: { amp: 24, at: 0.1, w: 0.6 }, jag: 4, fringe: [[226, 292], [170, 266], [100, 252], [30, 250], [-40, 254], [-110, 260], [-170, 272], [-226, 292]] }) },
  });
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh, P.shirt, 'url(#ben_rib)'); const y0 = P.shirt[0][0];
    const tat = `<g fill="none" stroke="${INK}" stroke-width="${f(X.INN * 0.55)}" opacity=".7">${(() => { const c = pt(X, 0, y0 - 0.06); return `<path d="M${c[0] - 3},${c[1] - 2} q3,-2 6,0 q-1,3 -3,5 q-2,-2 -3,-5z M${c[0] - 4.5},${c[1] + 3.5} q4.5,2 9,0"/>`; })()}</g>`;
    let s = B.s + polo(X, P, P.col.shirt, { open: 0.13, skin: P.col.skin, zip: 0.15, inner: tat + chain(X, P, silver, { depth: 0.08, r: 0.055 }) + chain(X, P, silver, { depth: 0.11, r: 0.065 }) });
    return s; };
  P.defs = `<pattern id="ben_rib" width="1.3" height="4" patternUnits="userSpaceOnUse"><rect width=".45" height="4" fill="#3c3e34" opacity=".45"/></pattern>`;
  sleeveHook(P, (s, L, Ls, r1, r2, X) => trim(X, Ls, r2, '#5a5c50', 2.2));
  legsHooks(P, { kind: 'shorts', col: '#1c1d20', sh: '#000', len: 0.92, baggy: 1.2, socks: { col: '#fbfaf6', h: 0.1 } });
  wristHooks(P, { R: [{ t: 'bracelet', col: gold }], L: [{ t: 'watch', band: '#cfd3da', face: '#e9ecef', round: true }, { t: 'band', col: '#22336a', h: 1.6 }], tattoo: 'L' });
  SQUAD.ben = P;
}
export const ORDER = ['tommy', 'aidan', 'connor', 'lewis', 'harry', 'alfie', 'ethan', 'oliver', 'dylan', 'ian', 'aidanw', 'ben'];
export const NAMES = { tommy: 'Tommy', aidan: 'Aidan O', connor: 'Connor', lewis: 'Lewis', harry: 'Harry', alfie: 'Alfie', ethan: 'Ethan', oliver: 'Oliver', dylan: 'Dylan', ian: 'Ian', aidanw: 'Aidan W', ben: 'Ben', ronnie: 'Ronnie', chloe: 'Chloe' };

// ---- owner feedback round 1 (lineup): accurate, less round faces; close-cut beards; hair fixes ----
const cheekbones = (o = 0.35) => [[[206, 612], [228, 650], [234, 690]], [[-206, 612], [-228, 650], [-234, 690]]];
const HEADFIX = {
  tommy: { face: { cheek: 250, hollow: 240, jaw: 204, jawY: 845, chin: 74 }, stubble: 0, beard: { type: 'short', col: '#7a5636', hi: '#a07a54', op: 0.22, cheekY: 700, drop: 0 },
    hair: { col: '#5a3a22', hi: '#8a6446', tex: 'curtain', n: 800, fade: 0.3, fadeY: 360, part: [[0, 60], [2, 160], [0, 250]],
      shape: hairShape({ W: 290, top: 36, yb: 360, side: 460, bump: 8, nb: 9, Wt: 240, tY: 360, fringe: [[234, 390], [212, 398], [176, 392], [130, 366], [80, 328], [36, 284], [8, 252], [-8, 252], [-36, 284], [-80, 328], [-130, 366], [-176, 392], [-212, 398], [-234, 390]] }) } },
  aidan: { face: { cheek: 262, hollow: 252, jaw: 232, jawY: 856, chin: 100 }, stubble: 0.4, beard: { type: 'short', col: '#3a281c', hi: '#6a5040', op: 0.75, cheekY: 700, sbW: 26, drop: 2 },
    hair: { col: '#2e1f17', hi: '#5a4232', tex: 'back', n: 900, back: mirr([[0, 20], [190, 46], [292, 140], [324, 320], [336, 500], [346, 640], [336, 760], [350, 850], [312, 900], [276, 880], [250, 900], [226, 860]]),
      shape: [[-306, 560], ...hairShape({ W: 310, top: 10, yb: 340, side: 560, bump: 14, nb: 7, fringe: [] }).slice(1, 42), [306, 560], [276, 590], [264, 520], [250, 400], [214, 290], [140, 236], [50, 214], [0, 212], [-50, 214], [-140, 236], [-214, 290], [-250, 400], [-264, 520], [-276, 590]] } },
  connor: { face: { cheek: 270, hollow: 262, jaw: 244, jawY: 862, chin: 108 }, beard: { type: 'full', col: '#9a5a32', hi: '#c98a55', op: 0.88, cheekY: 650, sbW: 38, drop: 8 } },
  lewis: { face: { cheek: 264, hollow: 238, jaw: 236, jawY: 868, chin: 110 }, stubble: 0.35, lines: cheekbones(), beard: { type: 'goatee', col: '#4a3220', hi: '#7a5a40', op: 0.55, drop: 4 },
    hair: { col: '#4a3220', hi: '#7a5a3c', tex: 'curl', n: 560, fade: 0.2, fadeY: 380, back: mirr([[0, 40], [200, 60], [300, 160], [320, 330], [316, 500], [296, 600], [262, 620]]),
      shape: hairShape({ W: 300, top: 0, yb: 340, side: 500, bump: 20, nb: 11, Wt: 240, tY: 350, fringe: [[234, 400], [204, 384], [164, 356], [116, 330], [70, 300], [30, 272], [0, 262], [-30, 272], [-70, 300], [-116, 330], [-164, 356], [-204, 384], [-234, 400]] }) } },
  harry: { face: { cheek: 252, hollow: 242, jaw: 212, jawY: 858, chin: 84 }, stubble: 0.5, beard: { type: 'short', col: '#1d1512', hi: '#3a2e28', op: 0.72, cheekY: 720, sbW: 26, drop: 2 },
    hair: { col: '#141010', hi: '#3a302c', tex: 'curl', n: 640, fade: 0.4, fadeY: 330, shape: hairShape({ W: 304, top: -24, yb: 330, side: 450, bump: 26, nb: 12, fringe: [[232, 300], [190, 280], [150, 312], [106, 286], [60, 318], [14, 290], [-30, 320], [-76, 290], [-120, 318], [-166, 288], [-206, 310], [-232, 300]] }) } },
  alfie: { face: { cheek: 258, hollow: 246, jaw: 222, jawY: 856, chin: 92 }, beard: { type: 'full', col: '#3a2619', hi: '#5e4430', op: 0.8, cheekY: 690, sbW: 30, drop: 4 },
    hair: { col: '#5a3c26', hi: '#8a6446', tex: 'crop', n: 1000, fade: 0.5, fadeY: 300, shape: hairShape({ W: 288, top: 40, yb: 320, side: 440, jag: 16, bump: 10, nb: 13, fringe: [[228, 300], [204, 328], [176, 312], [150, 346], [118, 322], [86, 356], [52, 330], [16, 360], [-20, 334], [-56, 358], [-92, 330], [-128, 352], [-164, 320], [-196, 336], [-228, 302]] }) } },
  ethan: { face: { cheek: 270, hollow: 262, jaw: 246, jawY: 858, chin: 110 }, blush: { col: '#e65a52', op: 0.32, rx: 74, ry: 46 } },
  oliver: { face: { cheek: 262, hollow: 254, jaw: 236, jawY: 858, chin: 102 }, beard: { type: 'full', col: '#5e4028', hi: '#8a6446', op: 0.82, cheekY: 660, sbW: 34, drop: 6 } },
  dylan: { face: { cheek: 250, hollow: 236, jaw: 202, jawY: 860, chin: 76 }, lines: cheekbones(),
    hair: { col: '#3a2a1e', hi: '#6a5240', tex: 'crop', n: 950, fade: 0.4, fadeY: 320, shape: hairShape({ W: 286, top: 22, yb: 330, side: 450, jag: 12, bump: 8, nb: 12, fringe: [[226, 300], [196, 322], [160, 306], [124, 330], [86, 310], [48, 336], [10, 314], [-28, 336], [-66, 312], [-104, 330], [-142, 306], [-180, 322], [-226, 300]] }) } },
  ian: { face: { cheek: 264, hollow: 256, jaw: 238, jawY: 858, chin: 104 }, beard: { type: 'full', col: '#e3e0d8', hi: '#ffffff', op: 0.9, cheekY: 650, sbW: 36, drop: 8 } },
  aidanw: { face: { cheek: 272, hollow: 264, jaw: 250, jawY: 862, chin: 114 }, beard: { type: 'full', col: '#a0582e', hi: '#d59460', op: 0.9, cheekY: 630, sbW: 40, drop: 10 } },
  ben: { face: { cheek: 258, hollow: 234, jaw: 228, jawY: 864, chin: 100 }, lines: cheekbones() },
};
for (const [id, o] of Object.entries(HEADFIX)) Object.assign(SQUAD[id].head, o);

// ---- owner feedback round 3: raised/narrower chins, chiselled Lewis + Ben, softer beards, scissor-cut sides ----
const FACE3 = {
  tommy: { cheek: 250, hollow: 240, jaw: 196, jawY: 826, chin: 62 },
  aidan: { cheek: 262, hollow: 252, jaw: 214, jawY: 834, chin: 80 },
  connor: { cheek: 268, hollow: 260, jaw: 226, jawY: 840, chin: 88 },
  lewis: { cheek: 256, hollow: 230, jaw: 214, jawY: 826, chin: 84, angular: true, cy: 944 },
  harry: { cheek: 252, hollow: 242, jaw: 198, jawY: 836, chin: 68, cy: 954 },
  alfie: { cheek: 256, hollow: 244, jaw: 206, jawY: 832, chin: 74 },
  ethan: { cheek: 268, hollow: 260, jaw: 226, jawY: 834, chin: 88 },
  oliver: { cheek: 262, hollow: 252, jaw: 218, jawY: 836, chin: 82 },
  dylan: { cheek: 250, hollow: 236, jaw: 194, jawY: 836, chin: 62, cy: 954 },
  ian: { cheek: 264, hollow: 254, jaw: 222, jawY: 836, chin: 84 },
  aidanw: { cheek: 270, hollow: 262, jaw: 232, jawY: 840, chin: 92 },
  ben: { cheek: 254, hollow: 228, jaw: 210, jawY: 826, chin: 82, angular: true, cy: 944 },
};
for (const [id, fc] of Object.entries(FACE3)) SQUAD[id].head.face = fc;
SQUAD.lewis.head.cheekShade = 0.5; SQUAD.ben.head.cheekShade = 0.45;
SQUAD.lewis.head.lines = SQUAD.ben.head.lines = undefined;
SQUAD.lewis.head.beard.g = 0.45;
Object.assign(SQUAD.alfie.head.hair, { col: '#3b281a', hi: '#634631' });
// scissor-cut sides: more hair down the sides, barely any fade
for (const id of ['alfie', 'dylan', 'ethan', 'tommy', 'connor']) {
  const H = SQUAD[id].head.hair, sh = H.shape, n = sh.length;
  for (const i of [0, 42, 43, n - 1]) sh[i] = [sh[i][0] * (i === 0 || i === 42 ? 1.02 : 1), sh[i][1] + 46];
  H.fade = 0.1; H.fadeY = 420;
}
// Aidan O: pushed back, down to about the bottom of the ears / jaw
{
  const H = SQUAD.aidan.head.hair;
  H.back = mirr([[0, 20], [190, 46], [292, 140], [322, 320], [330, 480], [332, 600], [320, 690], [334, 740], [296, 770], [262, 750], [236, 720]]);
  H.shape = [[-304, 520], ...hairShape({ W: 308, top: 12, yb: 340, side: 520, bump: 14, nb: 7, fringe: [] }).slice(1, 42), [304, 520], [276, 540], [262, 480], [248, 400], [212, 292], [140, 238], [50, 216], [0, 214], [-50, 216], [-140, 238], [-212, 292], [-248, 400], [-262, 480], [-276, 540]];
}
for (const [id, op] of Object.entries({ connor: 1, aidanw: 1, ian: 1, oliver: 0.95, alfie: 0.95, harry: 0.9, aidan: 0.9, lewis: 0.8, tommy: 0.3 })) SQUAD[id].head.beard.op = op;
// owner: Lewis and Ben use the same face construction as everyone else (no chiselling)
SQUAD.lewis.head.face = { cheek: 258, hollow: 248, jaw: 212, jawY: 834, chin: 78 };
SQUAD.ben.head.face = { cheek: 256, hollow: 246, jaw: 208, jawY: 832, chin: 76 };
SQUAD.lewis.head.cheekShade = SQUAD.ben.head.cheekShade = 0;
// default mouth for the standing/sheet pose; each person's own expression is an optional animation mouth
for (const id of ORDER) { const h = SQUAD[id].head; h.expressions = { ...(h.expressions || {}) }; }
Object.assign(SQUAD.aidan.head, { mouth: 'smile' }); SQUAD.aidan.head.expressions.grin = { mouth: 'bigGrin' };
Object.assign(SQUAD.alfie.head, { mouth: 'smile', squint: 1 }); SQUAD.alfie.head.expressions.grin = { mouth: 'grin', squint: 0.7 };
Object.assign(SQUAD.dylan.head, { mouth: 'smile' }); SQUAD.dylan.head.expressions.gormless = { mouth: 'open' };
Object.assign(SQUAD.ethan.head, { mouth: 'smile' }); SQUAD.ethan.head.expressions.talk = { mouth: 'open' };
Object.assign(SQUAD.aidanw.head, { mouth: 'smile' }); SQUAD.aidanw.head.expressions.grin = { mouth: 'grin' };
SQUAD.harry.head.expressions.smirk = { mouth: 'smirk', look: 0.45 }; SQUAD.ben.head.expressions.smirk = { mouth: 'smirk' };
for (const id of ORDER) SQUAD[id].head.expressions.smile ??= { mouth: 'smile' };
// ---- likeness fixes: Ben's hair, Lewis, Dylan ----
SQUAD.ben.head.hair = { col: '#b89a62', hi: '#e6cf98', tex: 'back', n: 900, fade: 0.25, fadeY: 330,
  shape: hairShape({ W: 282, top: 30, yb: 316, side: 450, quiff: { amp: 36, at: 0.05, w: 0.55 }, jag: 5, bump: 6, nb: 14, Wt: 238, tY: 318,
    fringe: [[230, 300], [190, 262], [140, 236], [90, 214], [40, 200], [0, 196], [-40, 200], [-90, 214], [-140, 236], [-190, 262], [-230, 300]] }) };
Object.assign(SQUAD.lewis.head, {
  face: { cheek: 256, hollow: 248, jaw: 212, jawY: 840, chin: 76, cy: 956 }, squint: 0.78, lids: 0.5, noseDy: 14, noseW: 0.9, bridge: 0.35,
  brow: [[40, 470], [52, 458], [118, 452], [180, 452], [226, 460], [240, 472], [180, 468], [114, 470], [52, 478]],
  beard: { type: 'goatee', g: 0.1, col: '#4a3220', hi: '#7a5a40', op: 0.7 }, stubble: 0.4,
  hair: { col: '#4a3220', hi: '#7a5a3c', tex: 'curl', n: 620, fade: 0.25, fadeY: 360, back: mirr([[0, 40], [200, 60], [296, 160], [312, 330], [306, 470], [286, 520], [262, 520]]),
    shape: hairShape({ W: 300, top: -6, yb: 336, side: 470, bump: 24, nb: 10, Wt: 238, tY: 330, fringe: [[232, 340], [204, 300], [170, 330], [140, 290], [104, 326], [70, 296], [36, 336], [4, 300], [-30, 330], [-66, 292], [-104, 318], [-140, 284], [-176, 314], [-206, 292], [-232, 330]] }) },
});
Object.assign(SQUAD.dylan.head, {
  face: { cheek: 248, hollow: 238, jaw: 198, jawY: 852, chin: 66, cy: 966 }, eyeScale: 1.06, noseDy: 16, noseW: 0.88, bridge: 0.3,
  col: { ...SQUAD.dylan.head.col, iris: '#b4d4ea', irisIn: '#78a2c2', brow: '#2e2018' },
  brow: [[44, 462], [54, 446], [118, 440], [180, 442], [228, 452], [242, 466], [180, 462], [114, 464], [54, 474]],
  hair: { col: '#3a2a1e', hi: '#6a5240', tex: 'crop', dir: 0, n: 1000, fade: 0.2, fadeY: 360, shape: hairShape({ W: 286, top: 26, yb: 330, side: 470, jag: 10, bump: 8, nb: 12, Wt: 238, tY: 320,
    fringe: [[228, 300], [200, 300], [168, 280], [132, 296], [96, 272], [58, 292], [20, 270], [-18, 290], [-56, 268], [-96, 290], [-136, 272], [-174, 292], [-206, 286], [-228, 302]] }) },
});
Object.assign(SQUAD.lewis.head, { lids: 0, beard: { type: 'tuft', noStache: true, col: '#3e2a1a', hi: '#6a4e36', op: 0.9, soft: 4 } });
SQUAD.dylan.head.lines = undefined;
SQUAD.ben.head.hair = { col: '#b89a62', hi: '#e6cf98', tex: 'crop', dir: 1, n: 1000, fade: 0.3, fadeY: 320,
  shape: hairShape({ W: 280, top: 44, yb: 312, side: 440, quiff: { amp: 26, at: 0.05, w: 0.55 }, jag: 6, bump: 6, nb: 14, Wt: 238, tY: 310,
    fringe: [[230, 296], [190, 270], [140, 254], [90, 244], [40, 238], [0, 236], [-40, 240], [-90, 246], [-140, 256], [-190, 272], [-230, 298]] }) };
// Aidan O's pints, redrawn: nonic pint in front of the palm, fingers wrapped round the front, real size vs the hand
function heldPint(X, P, A, sx) {
  const C = P.col, w = (P.handW[0]) * 100, Hh = P.hand * 100 * 1.08, wt = P.hand * 100 * 0.6, wb = wt * 0.8;
  const W = X.pr(A.wr), cx = W[0] - sx * wt * 0.12, top = W[1] - Hh * 0.18, bot = top + Hh;
  const g = (k) => k * Hh; // y helpers from top
  const R = [[wb / 2, bot], [wt * 0.47, top + g(0.32)], [wt * 0.54, top + g(0.13)], [wt * 0.5, top]];
  const glass = [...R.map(([x, y]) => [cx + x, y]), ...R.slice().reverse().map(([x, y]) => [cx - x, y])];
  const ln = X.INN * 1.25, ink = `stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"`;
  const pth = (pts, fill, sw, ex = '') => `<path d="${X.cr(pts, true)}" fill="${fill}" ${sw ? `${ink} stroke-width="${f(sw)}"` : ''} ${ex}/>`;
  let s = '';
  // palm + back of the hand behind the glass (outer side)
  s += pth([[cx + sx * wt * 0.2, top + g(0.28)], [cx + sx * (wt * 0.62), top + g(0.24)], [cx + sx * (wt * 0.72), top + g(0.55)], [cx + sx * (wt * 0.6), top + g(0.82)], [cx + sx * wt * 0.2, top + g(0.84)]], C.skin, X.OUT * 0.8);
  // glass, stout, head, highlight
  const ins = (k) => glass.map(([x, y]) => [cx + (x - cx) * k, y]);
  s += pth(glass, '#eaf3f7', 0, 'fill-opacity=".5"');
  const stout = ins(0.88).map(([x, y]) => [x, Math.max(y, top + g(0.17))]).map(([x, y]) => [x, Math.min(y, bot - g(0.03))]);
  s += pth(stout, '#1d110c', 0);
  s += `<path d="M${f(cx - wt * 0.46)},${f(top + g(0.05))} L${f(cx + wt * 0.46)},${f(top + g(0.05))} L${f(cx + wt * 0.47)},${f(top + g(0.18))} Q${f(cx)},${f(top + g(0.2))} ${f(cx - wt * 0.47)},${f(top + g(0.18))}Z" fill="#efe2c4"/>`;
  s += `<path d="M${f(cx - wt * 0.46)},${f(top + g(0.05))} L${f(cx + wt * 0.46)},${f(top + g(0.05))}" stroke="#fff6e2" stroke-width="${f(X.INN * 1.4)}"/>`;
  s += pth(glass, 'none', ln);
  s += `<path d="M${f(cx - sx * wt * 0.3)},${f(top + g(0.2))} L${f(cx - sx * wt * 0.24)},${f(bot - g(0.1))}" stroke="#fff" stroke-width="${f(X.INN * 1.6)}" opacity=".45" stroke-linecap="round"/>`;
  // four fingers wrapped across the front, thumb up the inner side
  for (let i = 0; i < 4; i++) {
    const y = top + g(0.36 + i * 0.12), x0 = cx + sx * wt * 0.56, x1 = cx - sx * wt * (0.12 - i * 0.04), hh = g(0.11);
    s += pth([[x0, y], [x1 + sx * hh * 0.3, y + hh * 0.05], [x1, y + hh * 0.5], [x1 + sx * hh * 0.3, y + hh * 0.95], [x0, y + hh]], C.skin, X.INN * 1.1);
  }
  s += pth([[cx - sx * wt * 0.05, top + g(0.34)], [cx - sx * wt * 0.32, top + g(0.22)], [cx - sx * wt * 0.42, top + g(0.28)], [cx - sx * wt * 0.2, top + g(0.42)]], C.skin, X.INN * 1.1);
  return s;
}
{
  const P = SQUAD.aidan;
  P.hands = { L: 'none', R: 'none' };
  P.arms = (pose) => { const A = {}; for (const [s, sx] of [['L', 1], ['R', -1]]) A[s] = handDir(ik(P, sx, [sx * 0.27, P.hipY + 0.22, 0.3], [sx * 0.35, -1, -0.5], pose.dy), [0, -1, 0.3], P); return A; };
  P.props = (X, pose) => [[0.14, heldPint(X, P, pose.arms.L, 1) + heldPint(X, P, pose.arms.R, -1)]];
}

// ---- bolder tattoos (stylised, not copies) ----
function benSleeve(L, R1, R2, X) { // rose near the elbow, clock mid-forearm, scrollwork + shading down to the wrist
  const w = (t) => lerp(R1, R2, t), sw = f(X.INN * 1.0), ink = `fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
  let s = `<g opacity=".92">`;
  // shading wash (black-and-grey)
  s += `<path d="M${f(-w(0.05) * 0.9)},${f(L * 0.05)} L${f(w(0.05) * 0.9)},${f(L * 0.05)} L${f(w(0.86) * 0.95)},${f(L * 0.86)} L${f(-w(0.86) * 0.95)},${f(L * 0.86)}Z" fill="#2e2e36" opacity=".32"/>`;
  // rose
  const ry = L * 0.33, rr = R1 * 0.62;
  s += `<circle cx="0" cy="${f(ry)}" r="${f(rr)}" fill="#2a2a30" fill-opacity=".25" ${ink}/><path d="M0,${f(ry)} m${f(-rr * 0.3)},0 a${f(rr * 0.3)},${f(rr * 0.3)} 0 1 1 ${f(rr * 0.5)},${f(rr * 0.2)} a${f(rr * 0.55)},${f(rr * 0.55)} 0 1 1 ${f(-rr * 0.9)},${f(-rr * 0.4)}" ${ink}/>`;
  s += `<path d="M${f(-rr)},${f(ry + rr * 0.4)} q${f(-rr * 0.5)},${f(rr * 0.7)} ${f(-rr * 0.2)},${f(rr * 1.3)} q${f(rr * 0.4)},${f(-rr * 0.3)} ${f(rr * 0.3)},${f(-rr * 1.1)}z" fill="#2a2a30" fill-opacity=".8" ${ink}/><path d="M${f(rr)},${f(ry + rr * 0.3)} q${f(rr * 0.6)},${f(rr * 0.5)} ${f(rr * 0.3)},${f(rr * 1.2)} q${f(-rr * 0.4)},${f(-rr * 0.2)} ${f(-rr * 0.35)},${f(-rr * 1.0)}z" fill="#2a2a30" fill-opacity=".8" ${ink}/>`;
  // clock
  const cy = L * 0.62, cr2 = w(0.62) * 0.8;
  s += `<circle cx="0" cy="${f(cy)}" r="${f(cr2)}" fill="#e9e2d6" fill-opacity=".35" stroke="${INK}" stroke-width="${f(X.INN * 1.0)}"/><circle cx="0" cy="${f(cy)}" r="${f(cr2 * 0.78)}" ${ink}/>`;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; s += `<path d="M${f(Math.cos(a) * cr2 * 0.64)},${f(cy + Math.sin(a) * cr2 * 0.64)} L${f(Math.cos(a) * cr2 * 0.76)},${f(cy + Math.sin(a) * cr2 * 0.76)}" ${ink}/>`; }
  s += `<path d="M0,${f(cy)} L${f(cr2 * 0.35)},${f(cy - cr2 * 0.3)} M0,${f(cy)} L0,${f(cy - cr2 * 0.55)}" fill="none" stroke="${INK}" stroke-width="${f(X.INN)}" stroke-linecap="round"/>`;
  // scrollwork both sides + filler
  for (const sx of [1, -1]) s += `<path d="M${f(sx * w(0.3) * 0.9)},${f(L * 0.32)} q${f(-sx * w(0.3) * 0.8)},${f(L * 0.04)} ${f(-sx * w(0.3) * 0.3)},${f(L * 0.1)} q${f(sx * w(0.3) * 0.4)},${f(L * 0.03)} ${f(sx * w(0.3) * 0.15)},${f(-L * 0.04)}" ${ink}/><path d="M${f(sx * w(0.72) * 0.95)},${f(L * 0.7)} q${f(-sx * w(0.72))},${f(L * 0.03)} ${f(-sx * w(0.72) * 0.4)},${f(L * 0.12)} q${f(sx * w(0.72) * 0.3)},${f(L * 0.02)} ${f(sx * w(0.72) * 0.1)},${f(-L * 0.05)}" ${ink}/>`;
  s += `<path d="M${f(-w(0.8) * 0.9)},${f(L * 0.82)} q${f(w(0.8) * 0.9)},${f(-L * 0.04)} ${f(w(0.8) * 1.8)},0" ${ink}/>`;
  return s + '</g>';
}
{
  const P = SQUAD.ben;
  wristHooks(P, { R: [{ t: 'bracelet', col: gold }], L: [{ t: 'watch', band: '#cfd3da', face: '#e9ecef', round: true }, { t: 'band', col: '#22336a', h: 1.6 }] });
  const fe = P.foreExtra; P.foreExtra = (s, L, R1, R2, X) => (s === 'L' ? benSleeve(L, R1, R2, X) : '') + fe(s, L, R1, R2, X);
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh, P.shirt, 'url(#ben_rib)'); const y0 = P.shirt[0][0];
    const c = pt(X, 0, y0 - 0.075), ink = `fill="none" stroke="${INK}" stroke-width="${f(X.INN * 0.75)}" stroke-linecap="round"`;
    const tat = `<g opacity=".9"><path d="M${c[0] - 7},${c[1] - 5} q4,-3 7,1 q3,-4 7,-1 q-2,5 -7,8 q-5,-3 -7,-8z" fill="#2a2a30" fill-opacity=".45" ${ink}/><path d="M${c[0] - 8},${c[1] + 2} q-3,3 -1,7 M${c[0] + 8},${c[1] + 2} q3,3 1,7 M${c[0] - 5},${c[1] + 6} q5,3 10,0" ${ink}/><path d="M${c[0] - 6},${c[1] - 9} q6,-3 12,0" ${ink}/></g>`;
    return B.s + polo(X, P, P.col.shirt, { open: 0.15, skin: P.col.skin, zip: 0.16, inner: tat + chain(X, P, silver, { depth: 0.08, r: 0.055 }) + chain(X, P, silver, { depth: 0.11, r: 0.065 }) }); };
}
{ // Alfie: bigger, bolder right-calf piece wrapping the calf (compass, waves, geometric bands)
  const P = SQUAD.alfie, se = P.shinExtra;
  P.shinExtra = (s, Lh, R1, R2, sg, ex, X) => {
    let g = se(s, Lh, R1, R2, sg, ex, X).replace(/<g fill="none" stroke="#120c0a"[^]*?<\/g>/, '');
    if (s !== 'R') return g;
    const w = (t) => lerp(R1, R2, t) * 0.95, ink = `fill="none" stroke="${INK}" stroke-width="${f(X.INN * 1.1)}" stroke-linecap="round"`;
    let t = `<g opacity=".92"><path d="M${f(-w(0.08))},${f(Lh * 0.08)} L${f(w(0.08))},${f(Lh * 0.08)} L${f(w(0.78))},${f(Lh * 0.78)} L${f(-w(0.78))},${f(Lh * 0.78)}Z" fill="#2e2e36" opacity=".3"/>`;
    t += `<path d="M${f(-w(0.1))},${f(Lh * 0.1)} q${f(w(0.1))},${f(-1.5)} ${f(w(0.1) * 2)},0 M${f(-w(0.13))},${f(Lh * 0.13)} q${f(w(0.13))},-1.5 ${f(w(0.13) * 2)},0" ${ink}/>`;
    const cy = Lh * 0.36, r = w(0.36) * 0.95;
    t += `<circle cx="0" cy="${f(cy)}" r="${f(r)}" fill="#e9e2d6" fill-opacity=".25" stroke="${INK}" stroke-width="${f(X.INN)}"/><circle cx="0" cy="${f(cy)}" r="${f(r * 0.55)}" ${ink}/>`;
    t += `<path d="M0,${f(cy - r * 1.35)} L${f(r * 0.22)},${f(cy)} L0,${f(cy + r * 1.35)} L${f(-r * 0.22)},${f(cy)}Z" fill="${INK}" fill-opacity=".7" ${ink}/><path d="M${f(-r * 1.2)},${f(cy)} L0,${f(cy - r * 0.2)} L${f(r * 1.2)},${f(cy)} L0,${f(cy + r * 0.2)}Z" fill="${INK}" fill-opacity=".35" ${ink}/>`;
    for (let i = 0; i < 3; i++) { const y = Lh * (0.6 + i * 0.06); t += `<path d="M${f(-w(0.6))},${f(y)} q${f(w(0.6) * 0.33)},-2 ${f(w(0.6) * 0.66)},0 t${f(w(0.6) * 0.66)},0 t${f(w(0.6) * 0.66)},0" ${ink}/>`; }
    t += `<path d="M${f(-w(0.78))},${f(Lh * 0.78)} q${f(w(0.78))},-1.5 ${f(w(0.78) * 2)},0" ${ink}/></g>`;
    return g + t;
  };
}

// ---- Noah (js/squad.js: noah, 1.78 m (Aidan O's height), girth 1.5): very heavy, round belly; baggy white tee w/ purple drippy smiley ----
{
  const P = person('noah', 1.78, { g: 1.4, belly: 1.55, limb: 1.4, arm: 1.75, box: 0.7, hem: 0.84, sleeveTo: 0.72, sleeveR: 1.1, neck: 1.1 }, { shirt: '#f6f6f4', shirtSh: '#c6c6c4', shoe: '#f1f1ef', sole: '#c4c5c9', stripe: '#a9abb2', skin: '#f2c3a3' }, {
    face: { cheek: 274, hollow: 268, jaw: 242, jawY: 852, chin: 98 }, col: { iris: '#7fa2c4', irisIn: '#4e7092', brow: '#7a5636', stubble: '#7a5a40', skin: '#f2c3a3' }, mouth: 'smile', stubble: 0.45,
    expressions: { smile: { mouth: 'smile' }, talk: { mouth: 'open' } },
    hair: { col: '#8a6440', hi: '#b8905e', tex: 'crop', dir: 1, n: 900, fade: 0.12, fadeY: 400, shape: hairShape({ W: 286, top: 46, yb: 320, side: 486, quiff: { amp: 26, at: 0.1, w: 0.5 }, jag: 5, Wt: 238, tY: 316,
      fringe: [[230, 300], [186, 276], [136, 262], [86, 252], [36, 248], [-14, 252], [-64, 258], [-114, 262], [-164, 272], [-200, 284], [-230, 302]] }) },
  });
  P.torso = (X) => { const B = base(X, P, P.col.shirt, P.col.shirtSh); const y0 = P.shirt[0][0]; let s = B.s;
    s += clipG(B.cid, line(X, [[-0.36, 1.03 * P.k], [-0.15, 0.995 * P.k], [0, 0.99 * P.k], [0.15, 0.995 * P.k], [0.36, 1.03 * P.k]], X.INN, INK, 'opacity=".45"'));
    // shallow V neck
    s += path(X, [[-0.07, y0 + 0.005], [0.07, y0 + 0.005], [0, y0 - 0.06]], P.col.skin, 0) + line(X, [[-0.085, y0 + 0.008], [0, y0 - 0.07], [0.085, y0 + 0.008]], X.OUT * 2) + line(X, [[-0.085, y0 + 0.008], [0, y0 - 0.07], [0.085, y0 + 0.008]], X.OUT * 2 - X.INN * 1.4, P.col.shirtSh);
    // generic purple drippy smiley on his left chest
    const c = pt(X, 0.13, P.shirt[3][0] - 0.04), r = 3.6, pu = '#a98ad8';
    s += `<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="${pu}" stroke="${INK}" stroke-width="${f(X.INN * 0.6)}"/><path d="M${f(c[0] - 1.6)},${f(c[1] + r - 0.3)} v2.2 M${f(c[0] + 0.9)},${f(c[1] + r - 0.2)} v3.2" stroke="${pu}" stroke-width="0.8" stroke-linecap="round"/>`;
    s += `<circle cx="${f(c[0] - 1.2)}" cy="${f(c[1] - 0.9)}" r=".45" fill="${INK}"/><circle cx="${f(c[0] + 1.2)}" cy="${f(c[1] - 0.9)}" r=".45" fill="${INK}"/><path d="M${f(c[0] - 1.9)},${f(c[1] + 0.6)} q1.9,1.9 3.8,0" fill="none" stroke="${INK}" stroke-width="${f(X.INN * 0.6)}" stroke-linecap="round"/>`;
    // square dark sunglasses hooked on the neckline
    const g = pt(X, -0.015, y0 - 0.065); s += `<g transform="translate(${g[0]},${g[1]})"><path d="M0,-2.2 v2" stroke="${INK}" stroke-width="${f(X.INN * 1.2)}"/><rect x="-3" y="-0.4" width="6" height="4.6" rx="0.9" fill="#23262c" stroke="${INK}" stroke-width="${f(X.INN)}"/><rect x="-3" y="5" width="6" height="4.6" rx="0.9" fill="#23262c" stroke="${INK}" stroke-width="${f(X.INN)}"/><path d="M-2,1 l3,-0.6 M-2,6.4 l3,-0.6" stroke="#9aa3ae" stroke-width="${f(X.INN * 0.7)}"/></g>`;
    return s; };
  legsHooks(P, { kind: 'shorts', col: '#1c1d20', sh: '#000', len: 1.12, baggy: 1.32, flare: 1.08, socks: { col: '#fbfaf6', h: 0.1 } });
  P.foot.w = 0.135; P.foot.len *= 1.06;
  wristHooks(P, { L: [{ t: 'band', col: '#2d6fd0', h: 2.4 }] });
  // animation gesture: jazz hands (both hands raised in front, fingers splayed) — P.gestures.jazz(pose) -> arms
  P.gestures = { jazz: (pose) => { const A = {}; for (const [s, sx] of [['L', 1], ['R', -1]]) A[s] = handDir(ik(P, sx, [sx * 0.3, P.sh.y - 0.1, 0.32], [sx, -0.6, -0.3], pose.dy), [sx * 0.2, -0.6, 0.6], P); return A; } };
  SQUAD.noah = P;
}
ORDER.splice(ORDER.indexOf('aidan') + 1, 0, 'noah');
NAMES.noah = 'Noah';

// ---- owner feedback (2026-12-03): Noah taller/less girth (above); Lewis's thin light moustache back, wider chin tuft,
// Ben-sized arms (above); Dylan + Aidan W standing with hands by their sides; shorter lower faces for Dylan and Tommy ----
Object.assign(SQUAD.lewis.head, { beard: { ...SQUAD.lewis.head.beard, noStache: false, stacheThin: 0.45, stacheOp: 0.55, tuftW: 1.5 } });
for (const id of ['dylan', 'aidanw']) Object.assign(SQUAD[id], { arms: null, props: null, hands: null, armKey: null });
SQUAD.dylan.head.face = { ...SQUAD.dylan.head.face, jaw: 200, jawY: 826, chin: 64, cy: 930 };
SQUAD.tommy.head.face = { ...SQUAD.tommy.head.face, jawY: 810, chin: 62, cy: 926 };
// Ben and Lewis: the same shorter lower face, chin height and taper as Tommy and Dylan
for (const id of ['ben', 'lewis']) SQUAD[id].head.face = { ...SQUAD.dylan.head.face };
// Noah's arms: heavy, shoulders tucked onto the torso, hanging down the sides of the belly
SQUAD.noah.sh.x *= 0.9;
// Noah (photo): short straight light-brown hair lying flat-ish, a small straight fringe pushed forward
SQUAD.noah.head.hair = { col: '#7a5636', hi: '#a6815a', tex: 'straight', n: 700, fade: 0.1, fadeY: 400,
  shape: hairShape({ W: 284, top: 52, yb: 318, side: 480, quiff: { amp: 16, at: 0.15, w: 0.45 }, Wt: 238, tY: 314,
    fringe: [[230, 300], [190, 282], [146, 270], [100, 262], [56, 256], [16, 262], [-14, 254], [-54, 258], [-100, 262], [-146, 270], [-190, 282], [-230, 300]] }) };
// his arms go round the belly: hands hang just outside its widest point, a little forward, drawn in front of the tee
SQUAD.noah.arms = (pose) => { const P = SQUAD.noah, A = {}, bw = Math.max(...P.shirt.map(r => r[1]));
  for (const [s, sx] of [['L', 1], ['R', -1]]) A[s] = handDir(ik(P, sx, [sx * (bw * 0.84 + P.foreR[0]), P.hipY + 0.04, 0.08], [sx, -0.1, -0.3], pose.dy), [sx * 0.12, -1, 0.05], P);
  return A; };
SQUAD.noah.armKey = { L: 0.5, R: 0.5 };

// ---- Joe (Aidan O's and Connor's little brother; as tall as Tommy): short brown hair with a choppy fringe swept across, black
// rectangular glasses, clean shaven; grey hoodie with a CHAMPIONS print, open black quilted jacket, dark jeans, black trainers ----
{
  const JK = '#22252a', JKSH = '#000', JKHI = '#565c65', GR = '#a4a7a7', GRSH = '#6b6f72', GRDK = '#7f8385', RED = '#a62c36', GOLD = '#d8a03a', PRINT = '#6d7274';
  const P = person('joe', HEIGHTS.joe, { g: 1.0, belly: 0.12, limb: 1.02, arm: 1.12, hem: 0.915, sleeveTo: 1.0, sleeveR: 1.3 }, { shirt: GR, shirtSh: GRSH, sleeve: JK, sleeveSh: JKSH, upper: JK, upperSh: JKSH, fore: JK, foreSh: JKSH, shoe: '#26282c', sole: '#3a3c41', stripe: '#565a61', skin: '#f2c1a2' }, {
    face: { cheek: 252, hollow: 244, jaw: 214, jawY: 842, chin: 74, cy: 962 }, col: { iris: '#86a0b2', irisIn: '#58707f', brow: '#3a271a', stubble: '#a87a5c', skin: '#f2c1a2', lip: '#cc7f78' },
    mouth: 'smile', expressions: { smile: { mouth: 'smile' }, grin: { mouth: 'grin' }, talk: { mouth: 'open' } },
    noseDy: 15, noseW: 0.98, bridge: 0.55, glasses: { w: 1.85, col: '#17130f', y0: 464, h: 132, rx: 26 },
    brow: [[42, 448], [52, 434], [118, 424], [182, 428], [230, 442], [242, 456], [182, 448], [116, 446], [54, 458]],
    hair: { col: '#4a3220', hi: '#86603e', tex: 'wave', dir: -0.7, n: 620, seed: 11, strands: true, fade: 0.08, fadeY: 420, shape: hairShape({ W: 284, top: 62, yb: 336, side: 500, bump: 7, nb: 11, Wt: 238, tY: 350,
      fringe: [[230, 322], [214, 336], [204, 290], [176, 262], [128, 268], [92, 292], [66, 322], [48, 296], [14, 304], [-16, 338], [-36, 306], [-72, 314], [-104, 350], [-124, 318], [-160, 334], [-196, 388], [-214, 372], [-232, 396]] }) },
  });
  const lv = P.shirt, y0 = lv[0][0], yh = lv.at(-1)[0], K = P.k;
  // CHAMPIONS in plain block letters (strokes in a 1 x 1 box, y down), the ends of the word under the jacket
  const LET = { C: [[[1, .1], [.1, 0], [0, .5], [.1, 1], [1, .9]]], H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, .5], [1, .5]]], A: [[[0, 1], [.5, 0], [1, 1]], [[.2, .65], [.8, .65]]], M: [[[0, 1], [0, 0], [.5, .6], [1, 0], [1, 1]]], P: [[[0, 1], [0, 0], [1, 0], [1, .5], [0, .5]]], I: [[[.5, 0], [.5, 1]], [[.15, 0], [.85, 0]], [[.15, 1], [.85, 1]]], O: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]], N: [[[0, 1], [0, 0], [1, 1], [1, 0]]], S: [[[1, 0], [0, 0], [0, .5], [1, .5], [1, 1], [0, 1]]] };
  const seg = (X, pts, w, col, extra = '') => `<path d="M${P2(X, pts).map(q => q.join(',')).join(' L')}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
  const word = (X, t, yc, h, wide, col, w) => { const n = t.length, st = wide / n; return [...t].map((c, i) => LET[c].map(l => seg(X, l.map(([a, b]) => [-wide / 2 + st * (i + 0.16 + a * 0.68), yc + h * (0.5 - b)]), w, col)).join('')).join(''); };
  const print = (X) => { const y = lv[5][0] + 0.022, yT = y + 0.08;
    // the badge behind it (wings and a crown, in worn grey), the gold band, the word, the gold line under it
    let s = path(X, mirr([[0, yT + 0.045], [0.016, yT + 0.02], [0.05, yT + 0.03], [0.082, yT + 0.012], [0.066, yT - 0.02], [0.05, yT - 0.05], [0.0, yT - 0.055]]), PRINT, X.INN * 0.6, 'opacity=".8"');
    for (const sx of [1, -1]) for (const k of [0.3, 0.6]) s += line(X, [[sx * 0.012, yT + 0.012], [sx * (0.03 + 0.03 * k), yT - 0.004 - 0.02 * k], [sx * 0.05 * k, yT - 0.045]], X.INN * 0.8, GR, 'opacity=".8"');
    s += path(X, [[-0.05, yT - 0.024], [0.05, yT - 0.024], [0.05, yT - 0.041], [-0.05, yT - 0.041]], GOLD, X.INN * 0.5);
    s += word(X, 'CHAMPIONS', y, 0.046, 0.31, '#f3e9d8', X.INN * 2.1) + word(X, 'CHAMPIONS', y, 0.046, 0.31, RED, X.INN * 1.25);
    return s + path(X, [[-0.036, y - 0.042], [0.036, y - 0.042], [0.026, y - 0.062], [-0.026, y - 0.062]], GOLD, X.INN * 0.5); };
  // the quilting: stitched rows round the body, a stitch line down each square (a pale edge over a dark one, so it shows on black)
  const stitch = (X, pts, w = 1) => line(X, pts, X.INN * 1.1 * w, '#050506', 'opacity=".9"') + line(X, pts.map(([x, y]) => [x, y - 0.007]), X.INN * 0.55 * w, JKHI, 'opacity=".8"');
  const rows = [0.09, 0.165, 0.24, 0.315, 0.39, 0.465].map(d => y0 - d * K);
  const collar = (X) => { let s = ''; for (const sx of [1, -1]) { // the jacket's collar lying open
    s += path(X, [[sx * 0.17, y0 + 0.02], [sx * 0.205, y0 - 0.01], [sx * 0.225, y0 - 0.07], [sx * 0.19, y0 - 0.17], [sx * 0.14, y0 - 0.21], [sx * 0.128, y0 - 0.11]], '#2d3137', X.OUT * 0.9); s += line(X, [[sx * 0.18, y0 - 0.02], [sx * 0.185, y0 - 0.08], [sx * 0.158, y0 - 0.165]], X.INN * 0.7, JKHI, 'opacity=".7"'); } return s; };
  const front = (X) => {
    let s = path(X, mirr([[0, y0 + 0.075], [0.13, y0 + 0.1], [0.2, y0 + 0.055], [0.205, y0 - 0.03], [0.13, y0 - 0.1]]), GRDK, X.OUT);      // (the hood, up round the back of his neck)
    const nk = P.neck.r * (X.hs > 1 ? 1.3 : 1); s += path(X, [[-nk, y0 + 0.11], [nk, y0 + 0.11], [nk * 1.02, y0 - 0.02], [0, y0 - 0.075], [-nk * 1.02, y0 - 0.02]], P.col.skin, 0) + `<g opacity=".5">${path(X, [[nk * 0.4, y0 + 0.11], [nk, y0 + 0.11], [nk, y0 - 0.02], [nk * 0.35, y0 - 0.06]], P.col.skinSh, 0)}</g>`;
    const B = base(X, P, GR, GRSH, lv.map(([y, w, a, b], i) => i ? [y, w * (i > 5 ? 0.95 : 1), a, b] : [y - 0.055, w, a, b])); s += B.s;
    s += clipG(B.cid, print(X) + path(X, [[-0.1, yh + 0.17], [0.1, yh + 0.17], [0.15, yh + 0.045], [-0.15, yh + 0.045]], GR, X.INN, 'opacity=".75"') + line(X, [[-0.3, yh + 0.028], [0, yh + 0.02], [0.3, yh + 0.028]], X.INN, INK, 'opacity=".6"'));
    // the hood's two edges crossing under his chin, then the drawstrings
    for (const sx of [-1, 1]) s += path(X, [[sx * 0.09, y0 + 0.09], [sx * 0.165, y0 + 0.065], [sx * 0.185, y0 + 0.0], [sx * 0.125, y0 - 0.075], [-sx * 0.012, y0 - 0.115], [-sx * 0.012, y0 - 0.075], [sx * 0.06, y0 - 0.025], [sx * 0.078, y0 + 0.03]], GR, X.OUT * 0.9) + line(X, [[sx * 0.135, y0 + 0.045], [sx * 0.142, y0 - 0.01], [sx * 0.08, y0 - 0.064]], X.INN * 0.8, GRSH);
    for (const [sx, l] of [[1, 0.18], [-1, 0.195]]) { const q = [[sx * 0.078, y0 - 0.075], [sx * 0.086, y0 - 0.13], [sx * 0.082, y0 - l]]; s += line(X, q, X.INN * 3) + line(X, q, X.INN * 1.7, '#d3d5d4'); }
    s += openPanels(X, { shirt: lv.map((l, i) => i ? l : [l[0], 0.152, l[2], l[3]]) }, JK, JKSH, { gap0: 0.135, gap1: 0.165, drop: 0.03, grow: 1.13, inner: (side) => rows.map(y => stitch(X, [[side * 0.09, y - 0.006], [side * 0.2, y], [side * 0.34, y + 0.012]])).join('') + [0.185, 0.245].map(x => stitch(X, [[side * x * 0.94, y0 - 0.12], [side * x, y0 - 0.3], [side * x, yh - 0.04]], 0.7)).join('') + line(X, [[side * 0.138, y0 - 0.02], [side * 0.142, y0 - 0.25], [side * 0.176, yh - 0.03]], X.INN * 1.5, '#8d929b', 'opacity=".85"') });
    return s + collar(X); };
  const back = (X) => { const L = lv.map(([y, w, a, b], i, all) => [y - (i === all.length - 1 ? 0.03 : 0), w * 1.13 + (i ? 0.004 : 0), a * 1.05, b]), B = base(X, P, JK, JKSH, L); let s = B.s;
    s += clipG(B.cid, rows.slice(1).map(y => stitch(X, [[-0.36, y + 0.014], [0, y], [0.36, y + 0.014]])).join('') + [-0.21, -0.14, -0.07, 0, 0.07, 0.14, 0.21].map(x => stitch(X, [[x, y0 - 0.1], [x * 1.04, y0 - 0.3], [x * 1.06, yh]], 0.7)).join('') + line(X, [[-0.36, yh + 0.022], [0, yh + 0.01], [0.36, yh + 0.022]], X.INN * 1.4, '#050506'));
    // the jacket's hood hanging down, the grey one folded over it
    s += path(X, mirr([[0, y0 + 0.03], [0.12, y0 + 0.015], [0.165, y0 - 0.04], [0.13, y0 - 0.12], [0, y0 - 0.165]]), '#2d3137', X.OUT) + line(X, [[-0.12, y0 - 0.06], [0, y0 - 0.1], [0.12, y0 - 0.06]], X.INN, JKHI, 'opacity=".7"');
    return s + path(X, mirr([[0, y0 + 0.09], [0.09, y0 + 0.08], [0.13, y0 + 0.03], [0.11, y0 - 0.02], [0, y0 - 0.05]]), GR, X.OUT) + line(X, [[-0.09, y0 + 0.02], [0, y0 - 0.005], [0.09, y0 + 0.02]], X.INN, GRSH); };
  P.torso = (X) => X.facing(0, 1) < 0 ? back(X) : front(X);
  const quilt = (L, a, b, X, at) => at.map(t => { const r = lerp(a, b, t) * 1.0, y = L * t; return `<path d="M${f(-r)},${f(y)} Q0,${f(y + 1.6)} ${f(r)},${f(y)}" fill="none" stroke="#050506" stroke-width="${f(X.INN * 1.1)}"/><path d="M${f(-r * 0.94)},${f(y + 0.8)} Q0,${f(y + 2.4)} ${f(r * 0.94)},${f(y + 0.8)}" fill="none" stroke="${JKHI}" stroke-width="${f(X.INN * 0.55)}" opacity=".8"/>`; }).join('');
  sleeveHook(P, (s, L, Ls, r1, r2, X) => quilt(Ls, r1, r2, X, [0.3, 0.58, 0.84]));
  legsHooks(P, { kind: 'trousers', col: '#2f4163', sh: '#17233c' });
  wristHooks(P, { cuff: { col: '#2d3137' } });
  { const fe = P.foreExtra; P.foreExtra = (s, L, R1, R2, X) => quilt(L, R1, R2, X, [0.24, 0.52]) + fe(s, L, R1, R2, X); }
  SQUAD.joe = P;
}
ORDER.push('joe'); NAMES.joe = 'Joe';
