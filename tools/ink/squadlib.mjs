// 2D likeness portraits of Ronnie and Chloe as SVG, 5 styles each.
// node gen2d.mjs  -> writes svg/<who>_2d_<n>.svg ; render with render2d.mjs
// Geometry is traced from the photos' proportions in a levelled "frame" (x=0 is the face's midline).
import fs from 'fs';

// ---------- helpers ----------
const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const f = (n) => +n.toFixed(1);
function cr(p, closed = false, k = 1) { // catmull-rom -> cubic bezier path
  if (p.length < 2) return '';
  const P = closed ? [p[p.length - 1], ...p, p[0], p[1]] : [p[0], ...p, p[p.length - 1]];
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  const n = closed ? p.length : p.length - 1;
  for (let i = 1; i <= n; i++) {
    const p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6 * k, p1[1] + (p2[1] - p0[1]) / 6 * k];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6 * k, p2[1] - (p3[1] - p1[1]) / 6 * k];
    d += `C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
const flip = (p) => p.map(([x, y]) => [-x, y]);
const mir = (half) => { const r = half.slice(); const l = flip(half.slice(1, -1)).reverse(); return [...r, ...l]; }; // half: top-centre -> right side -> bottom-centre
const off = (p, dx, dy) => p.map(([x, y]) => [x + dx, y + dy]);
const sc = (p, s, cx, cy) => p.map(([x, y]) => [cx + (x - cx) * s, cy + (y - cy) * s]);
function bez(t, a, b, c, d) { const u = 1 - t; return [u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0], u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]]; }
function shade(hex, k) { // k<0 darker, k>0 lighter
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
function mixc(a, b, t) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const c = [16, 8, 0].map(s => Math.round((A >> s & 255) * (1 - t) + (B >> s & 255) * t)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }

// ---------- people (frame units) ----------
const RONNIE = {
  id: 'ronnie', scale: 0.62, ox: 400, oy: 92, top: 26, neckY: 960, tilt: -2.5,
  col: { skin: '#e7b597', skinSh: '#b97a5e', skinHi: '#fbdcc6', hair: '#221914', hairHi: '#4d3a2e', brow: '#2a1d16', lip: '#b8776a', iris: '#7d8656', irisIn: '#8a6a34', shirt: '#5a5e66', ink: '#2a1b14', stubble: '#3a2a20' },
  face: mir([[0, 196], [190, 208], [258, 320], [266, 470], [258, 600], [246, 700], [226, 790], [188, 872], [132, 935], [66, 972], [0, 982]]),
  neck: [[-178, 820], [178, 820], [186, 980], [214, 1080], [-214, 1080], [-186, 980]],
  torso: mir([[0, 1112], [110, 1100], [214, 1058], [330, 1090], [470, 1150], [545, 1250], [575, 1520], [0, 1520]]),
  collar: { outer: [[-224, 1052], [-120, 1104], [0, 1118], [120, 1104], [224, 1052]], inner: [[-206, 1062], [-110, 1082], [0, 1090], [110, 1082], [206, 1062]] },
  ear: [[258, 500], [292, 468], [320, 498], [326, 580], [314, 660], [290, 712], [262, 702]],
  earIn: [[272, 520], [300, 500], [308, 560], [296, 630], [282, 672]],
  hoop: { x: 286, y: 716, r: 13 },
  hair: mir([[0, 24], [160, 36], [262, 92], [318, 190], [326, 290], [318, 380], [296, 462], [272, 490], [268, 420], [266, 330], [252, 268], [214, 254], [140, 248], [60, 250], [0, 252]]).slice(0), // closed outline incl fringe edge
  fringe: [[-262, 266], [-214, 254], [-140, 248], [-60, 250], [0, 252], [60, 250], [140, 248], [214, 254], [262, 266]],
  brow: [[46, 456], [58, 442], [118, 432], [176, 434], [222, 446], [236, 458], [178, 454], [112, 459], [56, 468]],
  eye: { c: [118, 528], w: 118, white: [[60, 532], [86, 514], [120, 507], [156, 512], [180, 528], [152, 544], [118, 549], [82, 544]], iris: 21, crease: [[70, 505], [118, 490], [172, 503]], under: [[78, 554], [118, 562], [160, 552]], lidCover: 0.25 },
  nose: { tipY: 694, bridge: [[34, 548], [40, 610], [52, 664]], wing: [[48, 668], [74, 690], [70, 712], [44, 716]], nostril: [32, 708, 14, 6], tip: [[-30, 700], [0, 714], [30, 700]], hi: [0, 668, 18, 26] },
  mouth: { line: [[-122, 780], [-60, 773], [0, 777], [60, 773], [122, 780]], lower: mir([[0, 777], [60, 774], [104, 782], [60, 800], [0, 808]]), upper: mir([[0, 764], [60, 766], [122, 780], [60, 774], [0, 777]]) },
  stache: mir([[0, 736], [44, 732], [94, 742], [130, 760], [142, 782], [120, 772], [80, 762], [40, 758], [0, 762]]),
  soul: [[-11, 842], [11, 842], [15, 878], [0, 896], [-15, 878]],
  beard: mir([[0, 904], [60, 897], [112, 888], [146, 880], [160, 902], [128, 950], [70, 980], [0, 990]]),
  stubble: mir([[0, 716], [110, 724], [168, 756], [214, 730], [250, 680], [252, 760], [222, 840], [214, 980], [190, 1050], [0, 1070]]),
  chain: { a: [-214, 1064], b: [-190, 1270], c: [-80, 1405], d: [-20, 1400], e: [60, 1398], g: [175, 1260], h: [214, 1064] },
  shadows: { // light from upper-left; shapes in frame units (clipped to face)
    face: [mir([[0, 252], [270, 252], [270, 270], [0, 300]]), [[150, 420], [262, 400], [262, 980], [100, 980], [190, 820], [220, 640]], [[-262, 640], [-232, 780], [-170, 900], [-262, 900]]],
    neck: [[[-200, 820], [200, 820], [200, 1010], [0, 1000], [-200, 940]]],
  },
  sockets: [[[60, 520], [120, 500], [180, 520], [120, 535]]],
  cheekHi: [[-150, 625, 70, 40]],
};
const CHLOE = {
  id: 'chloe', scale: 1.38, ox: 400, oy: 96, top: 14, neckY: 420, tilt: -4,
  col: { skin: '#f2c2aa', skinSh: '#d08e7a', skinHi: '#fde3d4', hair: '#3d2418', hairHi: '#7a4a32', brow: '#3a2216', lip: '#c27079', iris: '#3a2113', irisIn: '#6b3f22', shirt: '#f4efe8', ink: '#3a1e16', blush: '#ea7f7c', freckle: '#b9735a' },
  face: mir([[0, 90], [56, 94], [98, 114], [120, 160], [127, 214], [127, 262], [120, 320], [102, 370], [74, 408], [38, 432], [0, 440]]),
  neck: [[-58, 380], [58, 380], [62, 470], [-62, 470]],
  torso: mir([[0, 430], [56, 430], [72, 458], [150, 470], [250, 482], [300, 520], [322, 640], [330, 760], [0, 760]]),
  topCloth: mir([[0, 500], [150, 498], [272, 494], [300, 520], [318, 600], [330, 760], [0, 760]]),
  skull: mir([[0, 8], [64, 13], [112, 36], [140, 82], [148, 140], [142, 200], [134, 240], [0, 240]]),
  
  ear: [[124, 232], [140, 226], [146, 254], [142, 290], [130, 304], [122, 300]],
  earIn: [[130, 240], [138, 258], [134, 284]],
  drop: { x: 132, y: 318 },
  brow: [[20, 205], [30, 192], [60, 178], [86, 179], [104, 190], [86, 188], [60, 190], [34, 202]],
  eye: { c: [61, 240], w: 64, white: [[31, 243], [44, 231], [62, 226], [82, 230], [96, 238], [82, 247], [62, 250], [42, 248]], iris: 12.5, crease: [[38, 223], [62, 214], [92, 224]], under: [[42, 258], [62, 263], [84, 256]], lidCover: 0.22 },
  nose: { tipY: 303, bridge: [[-14, 252], [-18, 280], [-20, 296]], wing: [[22, 292], [32, 304], [28, 316], [16, 318]], nostril: [12, 314, 7, 3.2], tip: [[-14, 312], [0, 320], [14, 312]], hi: [-2, 296, 9, 10] },
  mouth: { open: true, corner: 53, line: [], upper: mir([[0, 340], [10, 338], [32, 340], [54, 348], [32, 345], [0, 344]]), gap: mir([[0, 344], [32, 345], [52, 349], [32, 364], [0, 369]]), lower: mir([[0, 369], [32, 364], [52, 349], [54, 350], [44, 362], [24, 376], [0, 380]]) },
  strands: [
    { w: 5, p: [[-104, 118], [-128, 170], [-138, 228], [-126, 280], [-144, 322], [-126, 372], [-142, 420], [-118, 462], [-132, 498], [-108, 520]] },
    { w: 3.5, p: [[-96, 124], [-118, 190], [-124, 250], [-112, 300], [-128, 336], [-112, 376]] },
    { w: 4.5, p: [[104, 118], [130, 175], [142, 236], [130, 290], [148, 332], [132, 372], [150, 404]] },
    { w: 3, p: [[110, 130], [136, 210], [126, 260], [140, 300]] },
  ],
  shadows: {
    face: [mir([[0, 92], [132, 92], [132, 112], [0, 116]]), [[70, 200], [132, 200], [132, 440], [40, 440], [92, 380], [110, 300]], [[-132, 330], [-104, 382], [-60, 425], [-132, 430]]],
    neck: [[[-70, 380], [70, 380], [70, 452], [0, 446], [-70, 430]]],
  },
  sockets: [[[30, 236], [62, 222], [96, 236], [62, 244]]],
  cheekHi: [[-70, 296, 30, 18]],
};

// ---------- styles ----------
const STYLES = [
  { n: 1, key: 'vector', name: 'Clean vector cartoon' },
  { n: 2, key: 'ink', name: 'Bold comic ink' },
  { n: 3, key: 'caric', name: 'Caricature' },
  { n: 4, key: 'sticker', name: 'Flat sticker badge' },
  { n: 5, key: 'poster', name: 'Retro fight poster' },
];
const POSTER = { navy: '#14204f', navy2: '#22358a', cream: '#f7ecd2', brass: '#c9973a', red: '#b3242f', skin: '#f3d4b0', skinSh: '#d99a68', hairHi: '#2b3f8f' };

function build(P, st) {
  const S = st.key, s = P.scale, R = rng(P.id === 'ronnie' ? 7 : 11);
  const soft = S === 'vector' || S === 'caric';
  const C = { ...P.col };
  if (S === 'poster') Object.assign(C, { skin: POSTER.skin, skinSh: POSTER.skinSh, skinHi: '#fff1dc', hair: POSTER.navy, hairHi: POSTER.hairHi, brow: POSTER.navy, lip: P.id === 'ronnie' ? '#c0705e' : POSTER.red, ink: POSTER.navy, shirt: P.id === 'ronnie' ? POSTER.navy2 : POSTER.cream, stubble: POSTER.navy, blush: POSTER.red, freckle: '#a8582e', iris: P.id === 'ronnie' ? '#4f6b4a' : '#4a2a18', irisIn: '#7a5a2a' });
  if (S === 'sticker') { C.skinSh = mixc(C.skin, C.skinSh, 0.75); }
  const lw = (px) => f(px / s); // px in output -> frame units
  const inkCol = S === 'ink' ? '#120c0a' : S === 'sticker' ? '#1a1230' : S === 'poster' ? POSTER.navy : null;
  const outW = { vector: 2.4, ink: 6.5, caric: 3, sticker: 4.5, poster: 5 }[S];
  const inW = { vector: 1.6, ink: 3.4, caric: 2, sticker: 2.8, poster: 3 }[S];
  const line = (base) => inkCol || shade(base, -0.55);
  const defs = [], out = [];
  const id = (x) => `${P.id}${S}_${x}`;
  // gradients / patterns
  defs.push(`<radialGradient id="${id('skin')}" cx="38%" cy="34%" r="75%"><stop offset="0" stop-color="${C.skinHi}"/><stop offset=".55" stop-color="${C.skin}"/><stop offset="1" stop-color="${shade(C.skin, -0.12)}"/></radialGradient>`);
  defs.push(`<linearGradient id="${id('hair')}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${C.hairHi}"/><stop offset=".45" stop-color="${C.hair}"/><stop offset="1" stop-color="${shade(C.hair, -0.35)}"/></linearGradient>`);
  defs.push(`<radialGradient id="${id('iris')}"><stop offset="0" stop-color="#0c0806"/><stop offset=".36" stop-color="#0c0806"/><stop offset=".40" stop-color="${C.irisIn}"/><stop offset=".62" stop-color="${C.iris}"/><stop offset=".88" stop-color="${shade(C.iris, -0.3)}"/><stop offset="1" stop-color="${shade(C.iris, -0.65)}"/></radialGradient>`);
  defs.push(`<linearGradient id="${id('shirt')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(C.shirt, 0.15)}"/><stop offset=".6" stop-color="${C.shirt}"/><stop offset="1" stop-color="${shade(C.shirt, -0.3)}"/></linearGradient>`);
  defs.push(`<linearGradient id="${id('silver')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c9ccd2"/><stop offset=".55" stop-color="#8d929b"/><stop offset="1" stop-color="#e8eaee"/></linearGradient>`);
  defs.push(`<filter id="${id('blur')}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f(14 / s)}"/></filter>`);
  defs.push(`<filter id="${id('blur3')}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f(2.2 / s)}"/></filter>`);
  defs.push(`<filter id="${id('blur2')}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f(5 / s)}"/></filter>`);
  const dot = S === 'poster' ? POSTER.navy : '#1a0f0a';
  defs.push(`<pattern id="${id('half')}" width="${f(9 / s)}" height="${f(9 / s)}" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="${f(4.5 / s)}" cy="${f(4.5 / s)}" r="${f(2.1 / s)}" fill="${dot}" opacity="${S === 'poster' ? 0.5 : 0.35}"/></pattern>`);
  defs.push(`<pattern id="${id('hatch')}" width="${f(8 / s)}" height="${f(8 / s)}" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="${f(8 / s)}" height="${f(2 / s)}" fill="#120c0a" opacity=".55"/></pattern>`);
  // stubble pattern (random dots)
  { const W = 60, r2 = rng(3); let dots = ''; for (let i = 0; i < 70; i++) dots += `<circle cx="${f(r2() * W)}" cy="${f(r2() * W)}" r="${f(1.1 + r2() * 1.4)}" fill="${C.stubble}" opacity="${f(0.25 + r2() * 0.45)}"/>`;
    defs.push(`<pattern id="${id('stub')}" width="${W}" height="${W}" patternUnits="userSpaceOnUse">${dots}</pattern>`); }
  const skinFill = soft ? `url(#${id('skin')})` : C.skin;
  const hairFill = soft || S === 'ink' ? `url(#${id('hair')})` : C.hair;
  const shirtFill = soft ? `url(#${id('shirt')})` : C.shirt;
  const stroke = (base, w = inW) => `stroke="${line(base)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"`;
  const path = (d, fill, base, w, extra = '') => `<path d="${d}" fill="${fill}" ${base ? stroke(base, w) : ''} ${extra}/>`;
  // shading layer: shapes, clipped
  function shadowSet(shapes, clipId, col) {
    let g = '';
    for (const sh of shapes) {
      const d = cr(sh, true);
      if (soft) g += `<path d="${d}" fill="${col}" opacity=".55" filter="url(#${id('blur')})"/>`;
      else if (S === 'ink') g += `<path d="${d}" fill="${col}" opacity=".55"/><path d="${d}" fill="url(#${id('hatch')})"/>`;
      else if (S === 'sticker') g += `<path d="${d}" fill="${col}"/>`;
      else g += `<path d="${d}" fill="${col}"/><path d="${d}" fill="url(#${id('half')})"/>`;
    }
    return `<g clip-path="url(#${clipId})">${g}</g>`;
  }
  const faceD = cr(P.face, true);
  defs.push(`<clipPath id="${id('faceclip')}"><path d="${faceD}"/></clipPath>`);
  const neckD = cr(P.neck, true);
  defs.push(`<clipPath id="${id('neckclip')}"><path d="${neckD}"/></clipPath>`);

  // ---- body ----
  const body = [];
  if (P.backHair) body.push(path(cr(P.backHair, true), shade(C.hair, -0.25), C.hair, outW));
  body.push(path(cr(P.torso, true), (P.id === 'chloe') ? skinFill : shirtFill, P.id === 'chloe' ? C.skin : C.shirt, outW));
  body.push(path(neckD, skinFill, C.skin, outW));
  body.push(shadowSet(P.shadows.neck, id('neckclip'), C.skinSh));
  if (P.id === 'ronnie' || P.squad) {
    // collar rib + shirt folds
    const { outer, inner } = P.collar;
    body.push(path(cr([...outer, ...inner.slice().reverse()], true), shade(C.shirt, -0.12), C.shirt, inW));
    for (const fl of [[[-330, 1180], [-300, 1300], [-320, 1440]], [[340, 1200], [300, 1330], [330, 1480]], [[-150, 1250], [-120, 1400]], [[420, 1210], [460, 1330]]])
      body.push(`<path d="${cr(fl)}" fill="none" stroke="${inkCol || shade(C.shirt, -0.3)}" stroke-width="${inW}" vector-effect="non-scaling-stroke" opacity=".7" stroke-linecap="round"/>`);
    if (soft) body.push(`<path d="${cr(mir([[0, 1112], [214, 1062], [330, 1094], [470, 1150], [545, 1250], [575, 1520], [380, 1520], [440, 1300], [330, 1180], [0, 1180]]), true)}" fill="${shade(C.shirt, -0.35)}" opacity=".35" filter="url(#${id('blur')})" clip-path="url(#${id('torsoclip')})"/>`);
    defs.push(`<clipPath id="${id('torsoclip')}"><path d="${cr(P.torso, true)}"/></clipPath>`);
    // neck stubble
    body.push(`<path d="${neckD}" fill="url(#${id('stub')})" opacity="${S === 'poster' ? 0.3 : 0.4}"/>`);
    // adams apple hint
    body.push(`<path d="${cr([[-14, 1000], [0, 1020], [14, 1000]])}" fill="none" stroke="${line(C.skin)}" stroke-width="${inW}" vector-effect="non-scaling-stroke" opacity=".45"/>`);
  } else {
    // off-shoulder top over the skin torso
    defs.push(`<clipPath id="${id('torsoclip')}"><path d="${cr(P.torso, true)}"/></clipPath>`);
    body.push(`<g clip-path="url(#${id('torsoclip')})">${path(cr(P.topCloth, true), shirtFill, C.shirt, outW)}</g>`);
    body.push(`<path d="${cr([[-300, 497], [-150, 500], [0, 503], [150, 500], [300, 497]])}" fill="none" stroke="${line(C.shirt)}" stroke-width="${outW}" vector-effect="non-scaling-stroke"/>`);
    for (const fl of [[[-200, 560], [-170, 640], [-190, 740]], [[210, 580], [180, 680]], [[-40, 600], [-20, 720]], [[90, 560], [120, 660]]])
      body.push(`<path d="${cr(fl)}" fill="none" stroke="${inkCol || '#c9bfb4'}" stroke-width="${inW}" vector-effect="non-scaling-stroke" opacity=".75" stroke-linecap="round"/>`);
    // collarbones + shoulder shading
    for (const cb of [[[-40, 470], [-100, 462], [-170, 470]], [[40, 470], [100, 462], [170, 470]]])
      body.push(`<path d="${cr(cb)}" fill="none" stroke="${line(C.skin)}" stroke-width="${inW}" vector-effect="non-scaling-stroke" opacity=".45" stroke-linecap="round"/>`);
    body.push(shadowSet([[[150, 470], [300, 480], [330, 560], [240, 500]]], id('torsoclip'), C.skinSh));
  }

  // ---- head ----
  const head = [];
  function chloeHairStrokes() {
    const r7 = rng(9); let st = '';
    const sk = cr(P.skull, true); defs.push(`<clipPath id="${id('skullclip')}"><path d="${sk}"/></clipPath>`);
    for (let k = 0; k < (S === 'poster' ? 22 : S === 'sticker' ? 10 : 70); k++) {
      const t = -1 + 2 * r7(); const hx = t * 128, hy = 92 + Math.pow(Math.abs(t), 2.2) * 80; // along the hairline
      const ex = t * (30 + r7() * 50), ey = -30; // meet behind the crown
      const cx1 = t * 150, cy1 = hy - 70 - r7() * 30;
      st += `<path d="M${f(hx)},${f(hy)} Q${f(cx1)},${f(cy1)} ${f(ex)},${f(ey)}" stroke="${r7() < 0.6 ? C.hairHi : shade(C.hair, -0.45)}" stroke-width="${f((S === 'ink' ? 1.8 : 1.3) / s)}" fill="none" opacity=".75"/>`;
    }
    return `<g clip-path="url(#${id('skullclip')})">${st}</g>`;
  }
  // ears (behind face)
  const ears = (pts, inn) => [pts, flip(pts)].map((e, i) => path(cr(e, true), skinFill, C.skin, inW) + `<path d="${cr(i ? flip(inn) : inn)}" fill="none" stroke="${line(C.skinSh)}" stroke-width="${inW}" vector-effect="non-scaling-stroke" opacity=".8"/>`).join('');
  if (P.id === 'chloe') { head.push(path(cr(P.skull, true), hairFill, C.hair, outW)); head.push(chloeHairStrokes()); }
  head.push(ears(P.ear, P.earIn));
  if (P.id === 'ronnie' && !P.squad) for (const sx of [1, -1]) head.push(`<circle cx="${P.hoop.x * sx}" cy="${P.hoop.y}" r="${P.hoop.r}" fill="none" stroke="${S === 'poster' ? POSTER.brass : `url(#${id('silver')})`}" stroke-width="${f(5 / s * 0.62)}"/><circle cx="${P.hoop.x * sx}" cy="${P.hoop.y}" r="${P.hoop.r}" fill="none" stroke="${inkCol || '#555'}" stroke-width="1" vector-effect="non-scaling-stroke" opacity=".7"/>`);
  // face
  head.push(path(faceD, skinFill, C.skin, outW));
  if (!P.squad) head.push(shadowSet([...P.shadows.face, ...P.sockets], id('faceclip'), C.skinSh));
  if (soft) for (const [x, y, rx, ry] of P.cheekHi) head.push(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".35" filter="url(#${id('blur')})"/>`);
  if (P.id === 'ronnie' && !P.squad) {
    head.push(`<g clip-path="url(#${id('faceclip')})"><path d="${cr(P.stubble, true)}" fill="url(#${id('stub')})" opacity="${S === 'poster' ? 0.55 : S === 'sticker' ? 0.0 : 0.9}"/>${S === 'sticker' || S === 'poster' ? `<path d="${cr(P.stubble, true)}" fill="${C.stubble}" opacity="${S === 'poster' ? 0.12 : 0.13}"/>` : ''}</g>`);
  }
  if (P.id === 'chloe') {
    const bl = S === 'poster' ? 0.28 : S === 'sticker' ? 0.4 : 0.42;
    for (const sx of [1, -1]) head.push(S === 'sticker' || S === 'poster' || S === 'ink' ? `<ellipse cx="${82 * sx}" cy="300" rx="28" ry="16" fill="${C.blush}" opacity="${bl}"/>` : `<ellipse cx="${80 * sx}" cy="298" rx="36" ry="26" fill="${C.blush}" opacity="${bl}" filter="url(#${id('blur')})"/>`);
    // freckles
    const r3 = rng(21); let fr = '';
    for (let i = 0; i < (S === 'sticker' ? 22 : 46); i++) { const sx = r3() < 0.5 ? -1 : 1; const x = sx * (8 + r3() * 105) * (r3() < 0.3 ? 0.4 : 1); const y = 262 + r3() * 62 - Math.abs(x) * 0.12; if (Math.abs(x) < 20 && y > 300) continue; fr += `<circle cx="${f(x)}" cy="${f(y)}" r="${f((S === 'sticker' ? 1.9 : 1.1) + r3() * 1.3)}" fill="${C.freckle}" opacity="${f(0.45 + r3() * 0.4)}"/>`; }
    head.push(`<g clip-path="url(#${id('faceclip')})">${fr}</g>`);
  }
  // eyes
  const E = P.eye;
  const eyeSVG = (sx) => {
    const W = sx > 0 ? E.white : flip(E.white), cx = E.c[0] * sx, cy = E.c[1];
    const wd = cr(W, true), cid = id('eyeclip' + sx);
    defs.push(`<clipPath id="${cid}"><path d="${wd}"/></clipPath>`);
    let g = '';
    g += `<path d="${cr(sx > 0 ? E.crease : flip(E.crease))}" fill="none" stroke="${line(C.skinSh)}" stroke-width="${inW}" vector-effect="non-scaling-stroke" opacity=".75" stroke-linecap="round"/>`;
//    g += `<path d="${cr(sx > 0 ? E.under : flip(E.under))}" fill="none" stroke="${line(C.skinSh)}" stroke-width="${inW * 0.8}" vector-effect="non-scaling-stroke" opacity=".35" stroke-linecap="round"/>`;
    g += `<path d="${wd}" fill="${S === 'poster' ? '#fffaf0' : '#f7f1ec'}"/>`;
    const r = E.iris, ix = cx - sx * r * 0.05 + (P.look || 0) * r, iy = cy - r * 0.05;
    g += `<g clip-path="url(#${cid})">`;
    g += soft || S === 'ink' ? `<circle cx="${ix}" cy="${iy}" r="${r}" fill="url(#${id('iris')})"/>` : `<circle cx="${ix}" cy="${iy}" r="${r}" fill="${C.iris}"/><circle cx="${ix}" cy="${iy}" r="${r * 0.42}" fill="#0c0806"/>`;
    if (soft) { // iris fibres
      for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2; g += `<line x1="${f(ix + Math.cos(t) * r * 0.45)}" y1="${f(iy + Math.sin(t) * r * 0.45)}" x2="${f(ix + Math.cos(t) * r * 0.9)}" y2="${f(iy + Math.sin(t) * r * 0.9)}" stroke="${shade(C.iris, 0.25)}" stroke-width="${f(0.9 / s)}" opacity=".5"/>`; }
    }
    // upper-lid shadow onto eyeball
    g += `<path d="${wd}" fill="none" stroke="${shade(C.skinSh, -0.3)}" stroke-width="${f(10 / s)}" opacity=".25" transform="translate(0,${f(4 / s)})"/>`;
    g += `</g>`;
    // highlights
    g += `<circle cx="${f(ix - sx * r * 0.35 + (sx < 0 ? r * 0.1 : 0))}" cy="${f(iy - r * 0.38)}" r="${f(r * 0.27)}" fill="#fff"/><circle cx="${f(ix + sx * r * 0.32)}" cy="${f(iy + r * 0.35)}" r="${f(r * 0.11)}" fill="#fff" opacity=".85"/>`;
    // upper lid line (thick), lower lid line
    const up = W.slice(0, 5), lo = [W[4], W[5], W[6], W[7], W[0]];
    g += `<path d="${cr(up)}" fill="none" stroke="${inkCol || C.ink}" stroke-width="${f((P.id === 'chloe' ? 5.2 : 4.2) * (S === 'ink' ? 1.3 : 1))}" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`;
    g += `<path d="${cr(lo)}" fill="none" stroke="${inkCol || shade(C.skinSh, -0.35)}" stroke-width="${inW}" vector-effect="non-scaling-stroke" opacity=".8" stroke-linecap="round"/>`;
    if (P.id === 'chloe') { // lashes + little wing
      const o = sx > 0 ? W[4] : W[4];
      for (let i = 0; i < 6; i++) { const t = 0.45 + i * 0.1; const pa = bez(t, up[0], up[1], up[3], up[4]); g += `<path d="M${f(pa[0])},${f(pa[1])} q${f(sx * 3)},${-6} ${f(sx * (5 + i))},${-8 - i * 0.6}" fill="none" stroke="${inkCol || '#1a0e0a'}" stroke-width="${inW}" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`; }
      g += `<path d="M${f(o[0])},${f(o[1])} l${f(sx * 9)},-5" stroke="${inkCol || '#1a0e0a'}" stroke-width="${inW * 1.3}" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`;
    }
    return g;
  };
  const eyes = `<g class="eyes">${eyeSVG(1)}${eyeSVG(-1)}</g>`;
  head.push(S === 'caric' ? `<g transform="translate(${-E.c[0] * 0},${E.c[1]}) scale(1.12) translate(0,${-E.c[1]})">${eyes}</g>` : eyes);
  // brows (with hair strokes)
  const brows = [P.brow, flip(P.brow)].map((b, i) => {
    let g = path(cr(b, true), C.brow, C.brow, S === 'ink' ? inW : 0.01);
    if (S !== 'sticker' && S !== 'poster' && S !== 'ink') { const r4 = rng(5 + i); for (let k = 0; k < 22; k++) { const t = r4(); const x = (b[0][0] + (b[4][0] - b[0][0]) * t); const y = b[0][1] + (b[4][1] - b[0][1]) * t - 6 + r4() * 10; const sx = i ? -1 : 1; g += `<path d="M${f(x)},${f(y + 5)} l${f(sx * (8 + r4() * 6))},${f(-5 - r4() * 4)}" stroke="${shade(C.brow, 0.25)}" stroke-width="${f(1.1 / s)}" opacity=".6"/>`; } }
    return g;
  }).join('');
  head.push(brows);
  // nose
  const N = P.nose; let nose = '';
  for (const sx of [1, -1]) {
    const wing = sx > 0 ? N.wing : flip(N.wing);
    nose += `<path d="${cr(wing)}" fill="none" stroke="${line(C.skinSh)}" stroke-width="${inW}" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`;
    nose += `<ellipse cx="${N.nostril[0] * sx}" cy="${N.nostril[1]}" rx="${N.nostril[2]}" ry="${N.nostril[3]}" fill="${shade(C.skinSh, -0.45)}" transform="rotate(${sx * 12} ${N.nostril[0] * sx} ${N.nostril[1]})"/>`;
  }
//  nose += `<path d="${cr(N.bridge)}" fill="none" stroke="${line(C.skinSh)}" stroke-width="${inW}" vector-effect="non-scaling-stroke" opacity=".55" stroke-linecap="round"/>`;
  nose += `<path d="${cr(N.tip)}" fill="none" stroke="${line(C.skinSh)}" stroke-width="${inW}" vector-effect="non-scaling-stroke" opacity=".6"/>`;
  nose += soft ? `<ellipse cx="${N.hi[0]}" cy="${N.hi[1]}" rx="${N.hi[2]}" ry="${N.hi[3]}" fill="#fff" opacity=".55" filter="url(#${id('blur2')})"/>` : `<ellipse cx="${N.hi[0]}" cy="${N.hi[1]}" rx="${N.hi[2] * 0.6}" ry="${N.hi[3] * 0.6}" fill="#fff" opacity="${S === 'ink' ? 0.9 : 0.6}"/>`;
  head.push(nose);
  // mouth
  const M = P.mouth;
  if (M.none) {} else if (M.open) { // Chloe's smile with teeth
    head.push(path(cr(M.lower, true), C.lip, C.lip, inW));
    head.push(path(cr(M.gap, true), '#5a2028', null));
    const gid = id('gap'); defs.push(`<clipPath id="${gid}"><path d="${cr(M.gap, true)}"/></clipPath>`);
    let teeth = `<g clip-path="url(#${gid})"><rect x="-60" y="340" width="120" height="22" fill="#fbf6ee"/>`;
    for (const tx of [-36, -22, -8, 8, 22, 36]) teeth += `<line x1="${tx}" y1="350" x2="${tx}" y2="${f(361 - Math.abs(tx) * 0.12)}" stroke="#d8cbbb" stroke-width="${f(1 / s)}"/>`;
    head.push(teeth + '</g>');
    head.push(path(cr(M.upper, true), shade(C.lip, -0.08), C.lip, inW));
    head.push(`<path d="${cr([[-14, 372], [0, 375], [14, 372]])}" stroke="#fff" stroke-width="${f(2.4 / s)}" opacity=".5" fill="none" stroke-linecap="round"/>`);
    for (const sx of [1, -1]) head.push(`<path d="M${57 * sx},${343} q${4 * sx},6 0,12" fill="none" stroke="${line(C.skinSh)}" stroke-width="${inW}" vector-effect="non-scaling-stroke" opacity=".6"/>`);
    // chin & smile lines
    head.push(`<path d="${cr([[-20, 412], [0, 418], [20, 412]])}" fill="none" stroke="${line(C.skinSh)}" stroke-width="${inW}" vector-effect="non-scaling-stroke" opacity=".3"/>`);
  } else {
    head.push(path(cr(M.lower, true), C.lip, C.lip, inW));
    head.push(path(cr(M.upper, true), shade(C.lip, -0.1), C.lip, inW));
    head.push(`<path d="${cr(M.line)}" fill="none" stroke="${inkCol || shade(C.lip, -0.55)}" stroke-width="${inW * 1.2}" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`);
    head.push(`<ellipse cx="0" cy="794" rx="26" ry="5" fill="#fff" opacity=".35"/>`);
    // facial hair
    const hairy = (pts, op = 1) => {
      let g = soft ? `<path d="${cr(pts, true)}" fill="${shade(C.hair, 0.08)}" opacity=".92" filter="url(#${id('blur3')})"/>` : path(cr(pts, true), C.hair, S === 'ink' || S === 'poster' ? C.hair : null, inW, `opacity="${op}"`);
      if (S !== 'sticker' && S !== 'poster') { const r5 = rng(pts.length * 13); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); const cid = id('fh' + pts.length + '_' + y0); defs.push(`<clipPath id="${cid}"><path d="${cr(pts, true)}"/></clipPath>`); let st = ''; for (let k = 0; k < 140; k++) { const x = x0 + r5() * (x1 - x0), y = y0 + r5() * (y1 - y0); st += `<path d="M${f(x)},${f(y)} l${f((x > 0 ? 1 : -1) * (2 + r5() * 4))},${f(5 + r5() * 7)}" stroke="${r5() < 0.5 ? C.hairHi : '#0b0806'}" stroke-width="${f(1.3 / s)}" opacity=".7"/>`; } g += `<g clip-path="url(#${cid})">${st}</g>`; }
      // ragged edge dots
      return g;
    };
    head.push(hairy(P.beard));
    head.push(hairy(P.soul));
    head.push(hairy(P.stache));
  }
  // hair
  if (P.squad) {} else if (P.id === 'ronnie') {
    const hd = cr(P.hair, true);
    defs.push(`<clipPath id="${id('hairclip')}"><path d="${hd}"/></clipPath>`);
    // hair shadow on forehead
    head.push(`<g clip-path="url(#${id('faceclip')})"><path d="${cr(P.fringe.map(([x, y]) => [x, y + 18]))}" fill="none" stroke="${C.skinSh}" stroke-width="${f(22 / s)}" opacity="${soft ? 0.5 : 0.7}" ${soft ? `filter="url(#${id('blur2')})"` : ''}/></g>`);
    let hg = path(hd, hairFill, C.hair, outW);
    // skin fade at the sides
    if (S !== 'poster') hg += `<g clip-path="url(#${id('hairclip')})">${[1, -1].map(sx => `<path d="${cr([[268 * sx, 330], [330 * sx, 330], [330 * sx, 500], [262 * sx, 500]], true)}" fill="${mixc(C.hair, C.skin, 0.45)}" opacity=".7" ${soft ? `filter="url(#${id('blur2')})"` : ''}/>`).join('')}</g>`;
    // strands: short textured crop combed forward
    if (S !== 'sticker') {
      const r6 = rng(42); let st = '';
      const n = S === 'poster' ? 70 : 420;
      for (let k = 0; k < n; k++) {
        const x = -320 + r6() * 640, y = 30 + r6() * 225; const len = 14 + r6() * 22; const dx = x * 0.06 + (r6() - 0.5) * 6;
        const c = S === 'poster' ? POSTER.hairHi : r6() < 0.55 ? shade(C.hairHi, r6() * 0.2) : '#0a0706';
        st += `<path d="M${f(x)},${f(y)} q${f(dx * 0.5)},${f(len * 0.5)} ${f(dx)},${f(len)}" stroke="${c}" stroke-width="${f((S === 'ink' ? 2 : 1.5) / s)}" fill="none" opacity="${S === 'ink' ? 0.9 : 0.75}" stroke-linecap="round"/>`;
      }
      hg += `<g clip-path="url(#${id('hairclip')})">${st}</g>`;
    } else {
      hg += `<g clip-path="url(#${id('hairclip')})"><path d="${cr([[-200, 70], [0, 46], [200, 70], [120, 120], [-120, 120]], true)}" fill="${C.hairHi}" opacity=".9"/></g>`;
    }
    // jagged fringe tips
    let tips = ''; for (let x = -250; x <= 250; x += 18) { const y = 250 + Math.abs(x) * 0.04; tips += `<path d="M${x - 9},${f(y - 6)} l9,${f(12 + (x % 36 ? 3 : 0))} l9,-12z" fill="${C.hair}"/>`; }
    hg += tips;
    head.push(hg);
  } else {
    // Chloe hair: hairline over forehead edge, part, swept strands, ponytail volume
    defs.push(`<clipPath id="${id('notface')}"><path d="M-400,-100H400V100H-400Z ${''}"/><path d="${cr(mir([[0, -50], [200, -50], [200, 200], [130, 200], [100, 118], [56, 96], [0, 92]]), true)}"/></clipPath>`);
    head.push(`<path d="M0,92 Q-3,60 -6,22" stroke="${shade(C.hair, -0.4)}" stroke-width="${f(2 / s)}" fill="none"/>`);
    // soft shine band
    if (soft) head.push(`<path d="${cr([[-110, 70], [-40, 40], [40, 40], [110, 70]])}" stroke="#fff" stroke-width="${f(10 / s)}" opacity=".18" fill="none" filter="url(#${id('blur2')})"/>`);
    // face-framing strands
    for (const sd of P.strands) {
      const d = cr(sd.p);
      if (S !== 'sticker' && S !== 'poster') head.push(`<path d="${d}" fill="none" stroke="${inkCol || shade(C.hair, -0.4)}" stroke-width="${f(sd.w + (S === 'ink' ? 4 : 1.6))}" stroke-linecap="round"/>`);
      head.push(`<path d="${d}" fill="none" stroke="${C.hair}" stroke-width="${f(sd.w)}" stroke-linecap="round"/>`);
      if (S !== 'sticker') head.push(`<path d="${d}" fill="none" stroke="${C.hairHi}" stroke-width="${f(sd.w * 0.3)}" stroke-linecap="round" opacity=".7" transform="translate(-1.5,-1)"/>`);
    }
    // earrings: little drop
    for (const sx of [1, -1]) head.push(`<line x1="${P.drop.x * sx}" y1="${P.drop.y - 14}" x2="${P.drop.x * sx}" y2="${P.drop.y - 4}" stroke="#bfc4cc" stroke-width="${f(1.5 / s * 1.4)}"/><circle cx="${P.drop.x * sx}" cy="${P.drop.y - 16}" r="2.6" fill="${S === 'poster' ? POSTER.brass : '#e9ecf0'}"/><path d="M${P.drop.x * sx - 5},${P.drop.y - 4} l5,-2 l5,2 l-1,8 l-4,4 l-4,-4z" fill="${S === 'poster' ? POSTER.brass : `url(#${id('silver')})`}" stroke="${inkCol || '#6d7079'}" stroke-width="1" vector-effect="non-scaling-stroke"/><circle cx="${P.drop.x * sx - 1.5}" cy="${P.drop.y}" r="1.3" fill="#fff"/>`);
  }

  // chain (Ronnie) drawn over shirt
  let chain = '';
  if (P.id === 'ronnie') {
    const { a, b, c, d, e, g, h } = P.chain; const pts = [];
    for (let i = 0; i <= 40; i++) pts.push(bez(i / 40, a, b, c, d));
    for (let i = 1; i <= 40; i++) pts.push(bez(i / 40, d, e, g, h));
    // resample by arc length
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const step = 21; let k = 0;
    for (let dist = 0; dist < L[L.length - 1]; dist += step, k++) {
      let j = 1; while (L[j] < dist) j++;
      const t = (dist - L[j - 1]) / (L[j] - L[j - 1]); const p = [pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * t, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * t];
      const ang = Math.atan2(pts[j][1] - pts[j - 1][1], pts[j][0] - pts[j - 1][0]) * 180 / Math.PI + (k % 2 ? 18 : -18);
      const fill = S === 'poster' ? POSTER.cream : S === 'sticker' ? '#dfe3ea' : `url(#${id('silver')})`;
      chain += `<g transform="translate(${f(p[0])},${f(p[1])}) rotate(${f(ang)})"><rect x="-15" y="-11" width="30" height="22" rx="9" fill="${fill}" stroke="${inkCol || '#4b4f57'}" stroke-width="${S === 'ink' ? 2.2 : 1.2}" vector-effect="non-scaling-stroke"/><rect x="-8" y="-3.5" width="16" height="7" rx="3.5" fill="${S === 'poster' ? POSTER.navy : '#2c2f36'}"/>${soft || S === 'ink' ? `<rect x="-13" y="-9" width="10" height="4" rx="2" fill="#fff" opacity=".9"/>` : ''}</g>`;
    }
    chain = `<g>${chain}</g>`;
  }

  // caricature: big head, eyes slightly bigger, narrower body
  const headAnchorY = P.neckY;
  const headT = S === 'caric' ? `translate(0,${headAnchorY}) scale(${P.id === 'ronnie' ? 1.24 : 1.22}) translate(0,${-headAnchorY + (P.id === 'ronnie' ? 110 : 60)})` : '';
  const bodyT = S === 'caric' ? `translate(0,${P.id === 'ronnie' ? 150 : 80}) scale(0.84,0.9)` : '';
  const T = `translate(${P.ox},${P.oy - P.top * s}) scale(${s}) rotate(${P.tilt} 0 ${P.neckY})`;
  const figure = `<g transform="${bodyT}">${body.join('')}${chain}</g><g transform="${headT}">${head.join('')}</g>`;

  // ---------- backgrounds & frames ----------
  let bg = '', fg = '', fig = '';
  const W = 800, H = 1000;
  defs.push(`<radialGradient id="${id('bg')}" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#22358a"/><stop offset="1" stop-color="#060a22"/></radialGradient>`);
  if (S === 'vector' || S === 'caric') {
    bg = `<rect width="${W}" height="${H}" fill="url(#${id('bg')})"/><circle cx="400" cy="430" r="330" fill="none" stroke="#c9973a" stroke-width="3" opacity=".55"/><circle cx="400" cy="430" r="345" fill="none" stroke="#c9973a" stroke-width="1" opacity=".35"/>`;
    if (S === 'caric') bg += Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2; return `<path d="M400,430 L${f(400 + Math.cos(a) * 900)},${f(430 + Math.sin(a) * 900)} L${f(400 + Math.cos(a + 0.12) * 900)},${f(430 + Math.sin(a + 0.12) * 900)}Z" fill="#2c44a8" opacity=".45"/>`; }).join('');
    fig = `<g transform="${T}">${figure}</g>`;
    // rim light (cool) on the right edge
  } else if (S === 'ink') {
    bg = `<rect width="${W}" height="${H}" fill="url(#${id('bg')})"/><rect width="${W}" height="${H}" fill="url(#${id('halfbg')})"/>`;
    defs.push(`<pattern id="${id('halfbg')}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="7" cy="7" r="2.6" fill="#3a56c8" opacity=".45"/></pattern>`);
    bg += Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return `<path d="M400,420 L${f(400 + Math.cos(a) * 900)},${f(420 + Math.sin(a) * 900)} L${f(400 + Math.cos(a + 0.05) * 900)},${f(420 + Math.sin(a + 0.05) * 900)}Z" fill="#f7ecd2" opacity=".12"/>`; }).join('');
    fig = `<g transform="${T}">${figure}</g>`;
    fg = `<rect x="10" y="10" width="780" height="980" fill="none" stroke="#120c0a" stroke-width="14"/>`;
  } else if (S === 'sticker') {
    bg = `<rect width="${W}" height="${H}" fill="#060a22"/><circle cx="400" cy="520" r="380" fill="#c9973a"/><circle cx="400" cy="520" r="364" fill="#1a2a70"/><circle cx="400" cy="520" r="346" fill="url(#${id('bg')})"/>`;
    bg += Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2; return `<circle cx="${f(400 + Math.cos(a) * 372)}" cy="${f(520 + Math.sin(a) * 372)}" r="3" fill="#f7ecd2"/>`; }).join('');
    // die-cut white outline: draw figure silhouette fat white + shadow
    defs.push(`<filter id="${id('die')}" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="14" result="d"/><feFlood flood-color="#ffffff"/><feComposite in2="d" operator="in" result="w"/><feMorphology in="SourceAlpha" operator="dilate" radius="14" result="d2"/><feOffset in="d2" dx="6" dy="10" result="o"/><feFlood flood-color="#000" flood-opacity=".45"/><feComposite in2="o" operator="in" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`);
    defs.push(`<clipPath id="${id('badgeclip')}"><path d="M0,0H800V840H0Z"/></clipPath>`);
    fig = `<g filter="url(#${id('die')})"><g clip-path="url(#${id('badgeclip')})"><g transform="${T.replace(`translate(${P.ox},${P.oy - P.top * s})`, `translate(${P.ox},${P.oy + 40 - P.top * s}) scale(0.9)`)}">${figure}</g></g></g>`;
  } else if (S === 'poster') {
    defs.push(`<pattern id="${id('paper')}" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="${POSTER.cream}"/><circle cx="1" cy="2" r=".7" fill="#d9c79f" opacity=".6"/><circle cx="4" cy="5" r=".5" fill="#e2d2ad" opacity=".6"/></pattern>`);
    defs.push(`<pattern id="${id('halfbig')}" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="8" cy="8" r="3.5" fill="${POSTER.navy}" opacity=".22"/></pattern>`);
    defs.push(`<clipPath id="${id('panel')}"><rect x="46" y="46" width="708" height="908"/></clipPath>`);
    let rays = ''; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; rays += `<path d="M400,430 L${f(400 + Math.cos(a) * 1000)},${f(430 + Math.sin(a) * 1000)} L${f(400 + Math.cos(a + Math.PI / 28) * 1000)},${f(430 + Math.sin(a + Math.PI / 28) * 1000)}Z" fill="${POSTER.brass}" opacity=".85"/>`; }
    bg = `<rect width="${W}" height="${H}" fill="${POSTER.navy}"/><rect x="30" y="30" width="740" height="940" fill="url(#${id('paper')})"/><g clip-path="url(#${id('panel')})"><rect width="800" height="1000" fill="${POSTER.red}"/>${rays}<circle cx="400" cy="430" r="250" fill="${POSTER.cream}"/><circle cx="400" cy="430" r="250" fill="url(#${id('halfbig')})"/><circle cx="400" cy="430" r="262" fill="none" stroke="${POSTER.navy}" stroke-width="8"/></g>`;
    fig = `<g clip-path="url(#${id('panel')})"><g transform="${T}">${figure}</g><rect x="46" y="850" width="708" height="104" fill="${POSTER.navy}"/><rect x="46" y="862" width="708" height="6" fill="${POSTER.brass}"/><rect x="46" y="936" width="708" height="6" fill="${POSTER.brass}"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${f(330 + i * 35)},902 l7,-14 l7,14 l-14,-9 h14z" fill="${POSTER.cream}"/>`).join('')}</g>`;
    fg = `<rect x="46" y="46" width="708" height="908" fill="none" stroke="${POSTER.navy}" stroke-width="10"/><rect x="38" y="38" width="724" height="924" fill="none" stroke="${POSTER.brass}" stroke-width="3"/><rect width="800" height="1000" fill="url(#${id('grain')})" opacity=".25"/>`;
    defs.push(`<filter id="${id('noise')}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .1  0 0 0 0 .2  0 0 0 .6 0"/></filter><pattern id="${id('grain')}" width="800" height="1000" patternUnits="userSpaceOnUse"><rect width="800" height="1000" filter="url(#${id('noise')})"/></pattern>`);
  }
  // soft styles: rim light along shoulder edges
  if (soft) fg += `<rect width="${W}" height="${H}" fill="url(#${id('vig')})"/>`, defs.push(`<radialGradient id="${id('vig')}" cx="50%" cy="45%" r="70%"><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>`);
  globalThis.__parts = { head, body, defs, chain, C, outW, inW, inkCol };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs.join('')}</defs>${bg}${fig}${fg}</svg>`;
}


export { build, RONNIE, CHLOE, STYLES, cr, mir, flip, shade, mixc, rng, f, off };
