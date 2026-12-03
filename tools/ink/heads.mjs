// Head sprites for the full-body "bold comic ink" figures, in 5 views, all authored facing LEFT
// (mirror with scale(-1,1) for facing right):
//   front | q (3/4 front) | side (profile) | bq (3/4 back) | back
// front = the picked portrait's head (gen2d.mjs style 2) unchanged; q = that head warped round a
// head-shaped cylinder plus the near side of the skull, near ear and back hair; side/back/bq are drawn
// here in the same ink language (flat fills, 6.5px-equivalent outlines, hatch shadows, stubble dots).
// Output units: centimetres, chin at y=0, neck centre at x=0 (y down).
import { build, RONNIE, CHLOE, STYLES, cr, mir, flip, shade, mixc, f, rng } from './headlib.mjs';

export const CFG = {
  ronnie: { P: RONNIE, cmPer: 23.5 / 958, chin: 982, R: 266 },
  chloe: { P: CHLOE, cmPer: 21.5 / 432, chin: 440, R: 127 },
};
const INK = '#120c0a';
const TH = 40 * Math.PI / 180; // 3/4 turn

// ---- warp: facing-left 3/4 turn of the front head (dir -1); dir +1 is its mirror (used for bq) ----
function mkWarp(R, dir, th = TH, nose = null) { // R: number or fn(y)
  const Rf = typeof R === 'function' ? R : () => R, st = 0.6 + Math.sin(th);
  const w1 = (x, y) => {
    const R = Rf(y);
    if (x <= -R) return -R + (x + R) * 0.3;                   // far side tucks behind the cheek
    if (x >= R) return R * Math.cos(th) + (x - R) * st;       // side of the head comes round
    const phi = Math.asin(x / R), v = (phi + Math.PI / 2) / Math.PI;
    const w = 1 - Math.pow(1 - v, 3);
    return R * Math.sin(phi - th * w);
  };
  const push = (x, y) => nose ? nose.A * Math.sin(th) * Math.exp(-((x / nose.sx) ** 2) - (((y - nose.y) / nose.sy) ** 2)) : 0;
  return dir < 0 ? (x, y) => [w1(x, y) - push(x, y), y] : (x, y) => [-w1(-x, y), y];
}
function warpD(d, W) {
  return d.replace(/([MLCQSTHVAZmlcqstvhaz])([^MLCQSTHVAZmlcqstvhaz]*)/g, (m, c, args) => {
    if (!'MLCQST'.includes(c)) return m;
    const n = args.match(/-?[\d.]+(?:e-?\d+)?/g) || [];
    const out = [];
    for (let i = 0; i + 1 < n.length; i += 2) { const [x, y] = W(+n[i], +n[i + 1]); out.push(`${f(x)},${f(y)}`); }
    return c + out.join(' ');
  });
}
function warpMarkup(s, W) {
  s = s.replace(/ d="([^"]*)"/g, (m, d) => ` d="${warpD(d, W)}"`);
  s = s.replace(/<(circle|ellipse)\b([^>]*)>/g, (m, tag, a) => {
    const cx = a.match(/\bcx="(-?[\d.]+)"/), cy = a.match(/\bcy="(-?[\d.]+)"/);
    if (!cx) return m;
    const x = +cx[1], y = cy ? +cy[1] : 0, nx = W(x, y)[0], k = Math.max(0.15, (W(x + 2, y)[0] - W(x - 2, y)[0]) / 4);
    a = a.replace(/\bcx="[^"]*"/, `cx="${f(nx)}"`).replace(/\brx="(-?[\d.]+)"/, (q, r) => `rx="${f(r * k)}"`);
    return `<${tag}${a}>`;
  });
  s = s.replace(/<line\b([^>]*)>/g, (m, a) => '<line' + a.replace(/\b(x[12])="(-?[\d.]+)"/g, (q, k, v) => `${k}="${f(W(+v, 0)[0])}"`) + '>');
  s = s.replace(/rotate\((-?[\d.]+) (-?[\d.]+) (-?[\d.]+)\)/g, (m, a, x, y) => `rotate(${a} ${f(W(+x, +y)[0])} ${y})`);
  return s;
}

// non-scaling px strokes -> frame-unit strokes so line weight scales with the figure
function fixStrokes(s, inkFrame) {
  return s.replace(/<[^>]*vector-effect="non-scaling-stroke"[^>]*>/g, (t) => t.replace(/ vector-effect="non-scaling-stroke"/, '').replace(/stroke-width="([\d.]+)"/, (m, w) => `stroke-width="${f(+w * inkFrame)}"`));
}

function faceR(P, lo, hi) {
  const pts = P.face.filter(p => p[0] >= 0).sort((a, b) => a[1] - b[1]);
  return (y) => { y = Math.max(lo, Math.min(hi, y)); for (let i = 1; i < pts.length; i++) if (pts[i][1] >= y) { const a = pts[i - 1], b = pts[i]; const t = (y - a[1]) / Math.max(1e-6, b[1] - a[1]); return a[0] + (b[0] - a[0]) * t; } return pts[pts.length - 1][0]; };
}
// skinhead buzz: the skull dome continues the face outline (no height above the skull); hair is only a thin stubble tint
export const DOME = mir([[0, 112], [120, 118], [205, 150], [252, 212], [268, 300], [268, 390], [266, 470]]);
const DOME_IN = [[266, 470], [262, 330], [215, 292], [120, 286], [0, 284], [-120, 286], [-215, 292], [-262, 330], [-266, 470]];
export const TINT = mir([[0, 112], [120, 118], [205, 150], [252, 212], [268, 300], [268, 390], [262, 455], [258, 380], [250, 300], [215, 258], [130, 240], [0, 236]]);
function buzzCap(idp, col, OUT) {
  const arc = [[-266, 470], ...DOME.slice(7).reverse().map(([x, y]) => [x, y]).reverse(), ...DOME.slice(0, 7)]; // left side up over the crown, down the right
  const fill = cr([...arc, ...DOME_IN.slice(1, -1)], true), c = mixc(col.hair, col.skin, 0.12), t = cr(TINT, true);
  return `<path d="${fill}" fill="${col.skin}"/><path d="${t}" fill="${c}" opacity=".88"/><path d="${t}" fill="url(#${idp}stub)" opacity=".9"/><path d="${cr(arc)}" fill="none" stroke="#120c0a" stroke-width="${OUT}" stroke-linecap="round"/>`;
}
// ---- short-crop hair in the beard's colour/texture, and a generic back-of-head, for any character in this style ----
// Ronnie: temple line + short sideburns to the ear tops; flat to the skull (outer edge = skull dome)
export const CROP = mir([[0, 106], [120, 112], [208, 146], [256, 210], [274, 300], [276, 390], [272, 468], [268, 494], [250, 496], [247, 420], [243, 332], [232, 284], [200, 254], [130, 241], [60, 236], [0, 235]]);
const RONNIE_EAR = { ear: [[262, 486], [282, 474], [300, 488], [307, 534], [304, 592], [295, 642], [282, 684], [266, 702], [256, 692]], earIn: [[270, 508], [288, 510], [292, 556], [287, 606], [276, 640], [284, 652]], hoop: { x: 270, y: 712, r: 13 } };
function hairTex(pts, cid, col, s, seed, n) { // the beard's look: solid dark fill + short light/dark strokes
  const r5 = rng(seed), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let st = ''; for (let k = 0; k < n; k++) { const x = x0 + r5() * (x1 - x0), y = y0 + r5() * (y1 - y0); st += `<path d="M${f(x)},${f(y)} l${f((x > 0 ? 1 : -1) * (2 + r5() * 4))},${f(5 + r5() * 7)}" stroke="${r5() < 0.5 ? col.hairHi : '#0b0806'}" stroke-width="${f(1.3 / s)}" opacity=".7"/>`; }
  return `<g clip-path="url(#${cid})">${st}</g>`;
}
function cropHair(idp, col, OUT, IN, s) {
  const d = cr(CROP, true);
  return `<clipPath id="${idp}crop"><path d="${d}"/></clipPath><path d="${d}" fill="${col.hair}" stroke="#120c0a" stroke-width="${IN}" stroke-linejoin="round"/>` + hairTex(CROP, `${idp}crop`, col, s, 77, 900) +
    `<path d="${cr(CROP.slice(CROP.length - 7).concat(CROP.slice(0, 8)))}" fill="none" stroke="#120c0a" stroke-width="${OUT}" stroke-linecap="round"/>`;
}
// back of the head from the FRONT head's own measurements, so the turn never changes the head's size:
// cranium = the hair/skull dome, then the face's half-width (a touch narrower at the jaw) tapering into the neck;
// hair down to a soft nape fade; ears flush at the same height as the front, hoops hanging from the lobes.
function rng2(seed) { return rng(seed); }
export function backHead(o) { // o: { face, chin, dome (right half top->down to y~470), neckHW, ear, earIn, hoop, col, idp, OUT, IN, s, napeY }
  const FR = (y) => { const pts = o.face.filter(p => p[0] >= 0).sort((a, b) => a[1] - b[1]); for (let i = 1; i < pts.length; i++) if (pts[i][1] >= y) { const a = pts[i - 1], b = pts[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / Math.max(1e-6, b[1] - a[1]); } return 0; };
  // EXACT front silhouette: hair dome on top, then the face's own cheek/jaw outline down to the chin
  const yd = o.dome[o.dome.length - 1][1];
  const jaw = o.face.filter(p => p[0] > 0 && p[1] > yd + 10).sort((a, b) => a[1] - b[1]);
  const half = [...o.dome, ...jaw, [0, o.chin]];
  const right = half, left = flip(half).reverse();
  const shape = [...right, ...left.slice(1, -1)];
  const outline = shape;
  const d = cr(shape, true), cid = `${o.idp}bk`;
  const C = o.col, ink = (w) => `stroke="#120c0a" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  let g = `<defs><linearGradient id="${cid}fade" gradientUnits="userSpaceOnUse" x1="0" y1="${o.napeY - 70}" x2="0" y2="${o.napeY + 40}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="${cid}mask"><rect x="-600" y="-200" width="1200" height="1600" fill="url(#${cid}fade)"/></mask></defs>`;
  g += `<clipPath id="${cid}clip"><path d="${d}"/></clipPath>`;
  for (const sx of [1, -1]) { const e = sx > 0 ? o.ear : flip(o.ear); g += `<path d="${cr(e, true)}" fill="${C.skin}" ${ink(o.IN)}/><path d="${cr((sx > 0 ? o.earIn : flip(o.earIn)).map(([x, y]) => [x + sx * 4, y]))}" fill="none" ${ink(o.IN * 0.8)} opacity=".5"/>`; }
  g += `<path d="${d}" fill="${C.skin}"/>`;
  g += `<g clip-path="url(#${cid}clip)"><g mask="url(#${cid}mask)"><rect x="-600" y="-200" width="1200" height="1600" fill="${C.hair}"/>${hairTex(shape, `${cid}clip`, C, o.s, 91, 1100)}</g>`;
  g += `<path d="${cr([[-o.neckHW * 0.7, o.chin - 30], [0, o.chin - 10], [o.neckHW * 0.7, o.chin - 30]])}" fill="none" ${ink(o.IN * 0.8)} opacity=".35"/></g>`;
  g += `<path d="${cr(outline, true)}" fill="none" ${ink(o.OUT)}/>`;
  for (const sx of [1, -1]) g += `<circle cx="${o.hoop.x * sx}" cy="${o.hoop.y}" r="${o.hoop.r}" fill="none" stroke="#120c0a" stroke-width="${f(o.IN * 2.1)}"/><circle cx="${o.hoop.x * sx}" cy="${o.hoop.y}" r="${o.hoop.r}" fill="none" stroke="url(#${o.idp}silver)" stroke-width="${f(o.IN * 1.2)}"/>`;
  return g;
}
export function makeHeads(who, pxPerCm, inkCmPerPx) {
  const cfg = CFG[who], k = cfg.cmPer, s = k * pxPerCm; // px per frame unit
  const inkFrame = inkCmPerPx / k;                        // frame units per nominal portrait px
  const lw = (px) => f(px * inkFrame);
  const OUT = lw(6.5), IN = lw(3.4);
  const st = STYLES[1];
  const views = {};
  let defsAll = [];
  function run(P, view) {
    build({ ...P, scale: s }, st);
    const p = globalThis.__parts;
    const idOld = `${P.id}ink_`, idNew = `${P.id}ink${view}_`;
    const ren = (x) => x.split(idOld).join(idNew);
    let defs = p.defs.filter(d => !/_(bg|halfbg|shirt|blur\d?)"/.test(d)).map(d => d.replace(/(<pattern id="[^"]*_stub" width="60" height="60" patternUnits="userSpaceOnUse")/, `$1 patternTransform="scale(${f(0.5 / s)})"`));
    return { p, ren, defs, C: p.C, idn: (x) => `${idNew}${x}` };
  }
  const T = (inner) => `<g transform="scale(${f(k * 1e4) / 1e4}) translate(0,${-cfg.chin})">${inner}</g>`;

  // ---------- front ----------
  {
    const PF = JSON.parse(JSON.stringify(cfg.P)), E = PF.eye, k = 1.25; // eyes 25% bigger, scaled about each eye's centre
    const scl = (pts) => pts.map(([x, y]) => [E.c[0] + (x - E.c[0]) * k, E.c[1] + (y - E.c[1]) * k]);
    E.white = scl(E.white); E.crease = scl(E.crease); E.under = scl(E.under); E.iris *= k; E.w *= k;
    if (who === 'ronnie') Object.assign(PF, JSON.parse(JSON.stringify(RONNIE_EAR)));
    const r = run(PF, 'F');
    // clean face: drop the shading hatch, fringe shadow, dimple/chin/parting strokes; Ronnie gets a buzz cut
    const drop = who === 'ronnie' ? [4, 16, 17] : [4, 16, 17, 18, 19];
    let hd = r.p.head.filter((h, i) => !drop.includes(i)).join('');
    if (who === 'ronnie') hd += cropHair(r.idn(''), cfg.P.col, OUT, IN, s);
    views.front = T(fixStrokes(r.ren(hd), inkFrame));
    defsAll.push(...r.defs.map(d => fixStrokes(r.ren(d), inkFrame)));
  }
  const C = { ...cfg.P.col };
  const ink = (w = OUT) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const pth = (pts, fill, w = OUT, extra = '') => `<path d="${cr(pts, true)}" fill="${fill}" ${w ? ink(w) : ''} ${extra}/>`;
  const line = (pts, w = IN, col = INK, extra = '') => `<path d="${cr(pts)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const sh = (pts, idp, clip) => `<g clip-path="url(#${clip})"><path d="${cr(pts, true)}" fill="${C.skinSh}" opacity=".55"/><path d="${cr(pts, true)}" fill="url(#${idp}hatch)"/></g>`;
  const isR = who === 'ronnie';
  const fade = mixc(C.hair, C.skin, 0.42);
  const silverHoop = (x, y, r, idp) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${INK}" stroke-width="${lw(7)}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="url(#${idp}silver)" stroke-width="${lw(4)}"/>`;
  const drop = (x, y) => `<line x1="${x}" y1="${y - 14}" x2="${x}" y2="${y - 4}" stroke="#bfc4cc" stroke-width="${lw(2)}"/><path d="M${x},${y - 6} l7,9 -7,14 -7,-14z" fill="#dfe6f2" ${ink(lw(2.2))}/><path d="M${x},${y - 2} l3,6 -3,8z" fill="#7e93c8"/>`;
  const earPath = (pts, inn) => pth(pts, C.skin, IN) + line(inn, IN, INK, 'opacity=".8"');

  // ---------- 3/4 front (q, 35deg) and cartoon near-profile (side, 62deg); facing left, near side = +x ----------
  const RF = who === 'ronnie' ? faceR(cfg.P, 392, 920) : faceR(cfg.P, 178, 412);
  const NOSE = who === 'ronnie' ? { A: 75, sx: 95, y: 690, sy: 115 } : { A: 32, sx: 38, y: 300, sy: 48 };
  for (const [vname, deg, tag] of [['q', 35, 'Q'], ['side', 62, 'S']]) {
    const P = JSON.parse(JSON.stringify(cfg.P));
    P.shadows.face = [P.shadows.face[0]];   // keep the face lit both ways round (sprites get mirrored)
    const half = isR
      ? [[0, 196], [190, 208], [262, 290], [300, 400], [330, 520], [336, 640], [318, 760], [280, 850], [210, 925], [120, 968], [0, 982]]
      : [[0, 90], [56, 94], [98, 114], [125, 160], [140, 214], [150, 262], [146, 320], [128, 368], [96, 408], [50, 434], [0, 440]];
    const origHalf = P.face.slice(0, half.length); // left half (mirror) stays
    const leftHalf = P.face.slice(half.length);
    P.face = [...half, ...leftHalf];
    if (isR) P.stubble = [...[[0, 716], [110, 724], [168, 756], [214, 730], [290, 650], [336, 690], [326, 800], [280, 880], [214, 980], [190, 1050], [0, 1070]], ...P.stubble.slice(10)];
    const r = run(P, tag);
    const W = mkWarp(RF, -1, deg * Math.PI / 180, NOSE);
    const idp = r.idn('');
    // drop far+near ears / hoops / drops (redrawn here)
    const earD = cr(P.ear, true);
    let head = r.p.head.filter(h => !h.includes(earD.slice(0, 20)) && !(isR && /<circle cx="-?286"/.test(h)) && !(!isR && /<line x1="-?132"/.test(h)));
    let parts = head.join('');
    // back of skull (behind everything), in pre-warp coords
    const back = isR
      ? [[0, 24], [180, 34], [300, 90], [380, 200], [420, 340], [430, 480], [420, 600], [395, 720], [350, 820], [290, 885], [230, 760], [190, 300], [0, 200]]
      : [[0, 8], [90, 14], [150, 50], [190, 110], [205, 180], [200, 250], [180, 310], [150, 350], [110, 372], [80, 300], [60, 100]];
    let pre = '';
    if (isR) {
      pre += `<clipPath id="${idp}backclip"><path d="${cr(back, true)}"/></clipPath>`;
      pre += pth(back, `url(#${idp}hair)`);
      pre += `<g clip-path="url(#${idp}backclip)"><rect x="0" y="440" width="600" height="600" fill="${fade}"/><rect x="0" y="440" width="600" height="600" fill="url(#${idp}stub)" opacity=".8"/><path d="${cr([[150, 470], [260, 430], [460, 440]])}" fill="none" stroke="${C.hair}" stroke-width="${lw(10)}" opacity=".6"/></g>`;
      pre += pth(back, 'none');
    } else {
      pre += `<circle cx="215" cy="92" r="62" fill="url(#${idp}hair)" ${ink()}/>` + line([[175, 60], [225, 50], [262, 92]], IN, shade(C.hair, -0.4)) + line([[180, 130], [230, 140], [262, 110]], IN, shade(C.hair, -0.4));
      pre += pth(back, `url(#${idp}hair)`);
      pre += [0, 1, 2, 3, 4, 5].map(i => line([[60 + i * 8, 100 + i * 20], [120 + i * 10, 60 + i * 30], [200, 90 + i * 8]], lw(1.8), i % 2 ? C.hairHi : shade(C.hair, -0.4), 'opacity=".8"')).join('');
    }
    // near ear on top of the face (pre-warp coords shifted back)
    const dx = isR ? 100 : 48;
    let post = earPath(P.ear.map(([x, y]) => [x + dx, y]), P.earIn.map(([x, y]) => [x + dx, y]));
    if (isR) post += silverHoop(P.hoop.x + dx, P.hoop.y, P.hoop.r, idp);
    else post += drop(P.drop.x + dx, P.drop.y);
    // jaw line under the near ear (Ronnie: fade/stubble edge)
    const all = r.ren(pre) + parts.split(`${cfg.P.id}ink_`).join(idp) + r.ren(post);
    views[vname] = T(fixStrokes(warpMarkup(all, W), inkFrame));
    defsAll.push(...r.defs.map(d => { d = fixStrokes(r.ren(d), inkFrame); return d.startsWith('<clipPath') ? warpMarkup(d, W) : d; }));
  }

  // ---------- profile (facing left) ----------
  {
    const r = run(cfg.P, 'P'); const idp = r.idn('');
    defsAll.push(...r.defs.filter(d => !d.startsWith('<clipPath')).map(d => fixStrokes(r.ren(d), inkFrame)));
    let g = '';
    if (isR) {
      const skin = [[-300, 250], [-332, 340], [-345, 440], [-322, 520], [-360, 600], [-405, 680], [-412, 700], [-372, 722], [-348, 732], [-353, 768], [-330, 790], [-347, 812], [-324, 850], [-342, 915], [-318, 970], [-262, 992], [-150, 962], [-40, 915], [60, 858], [130, 860], [250, 900], [370, 760], [430, 560], [420, 360], [330, 160], [160, 40], [0, 24], [-200, 80], [-290, 170]];
      g += `<clipPath id="${idp}pskin"><path d="${cr(skin, true)}"/></clipPath>`;
      g += pth(skin, C.skin);
      g += `<g clip-path="url(#${idp}pskin)">`;
      g += `<path d="${cr([[-330, 700], [-200, 690], [-60, 700], [40, 820], [60, 880], [-40, 930], [-150, 975], [-280, 1000], [-360, 940]], true)}" fill="url(#${idp}stub)" opacity=".9"/>`;
      g += `<path d="${cr([[-200, 620], [-80, 600], [10, 700], [40, 860], [-60, 920], [-120, 760]], true)}" fill="${C.skinSh}" opacity=".55"/><path d="${cr([[-200, 620], [-80, 600], [10, 700], [40, 860], [-60, 920], [-120, 760]], true)}" fill="url(#${idp}hatch)"/>`;
      g += `<rect x="-500" y="450" width="1000" height="600" fill="${fade}" opacity="0" />`;
      // fade (back/sides), then dark cap
      g += `<path d="${cr([[-40, 470], [10, 620], [60, 740], [120, 820], [250, 910], [370, 800], [440, 640], [440, 460], [330, 430]], true)}" fill="${fade}"/><path d="${cr([[-40, 470], [10, 620], [60, 740], [120, 820], [250, 910], [370, 800], [440, 640], [440, 460], [330, 430]], true)}" fill="url(#${idp}stub)" opacity=".8"/>`;
      g += `</g>`;
      g += pth(skin, 'none');
      const cap = [[-305, 262], [-318, 215], [-292, 130], [-200, 58], [-60, 20], [100, 26], [260, 88], [372, 198], [428, 340], [436, 470], [330, 462], [150, 440], [40, 470], [10, 600], [-30, 610], [-50, 470], [-120, 330], [-220, 292]];
      g += pth(cap, `url(#${idp}hair)`);
      g += [0, 1, 2, 3, 4, 5, 6, 7].map(i => line([[-280 + i * 70, 120 + Math.abs(i - 3) * 14], [-240 + i * 80, 60 + Math.abs(i - 3) * 10]], lw(1.6), C.hairHi, 'opacity=".7"')).join('');
      g += line([[-300, 262], [-260, 262], [-215, 292]], lw(9), C.skinSh, 'opacity=".55"');
      // ear + hoop
      const ear = [[30, 500], [100, 470], [140, 520], [142, 620], [116, 700], [72, 722], [46, 684], [58, 600], [30, 556]];
      g += earPath(ear, [[60, 520], [110, 512], [118, 600], [92, 670]]);
      g += silverHoop(74, 726, 14, idp);
      // brow, eye
      g += pth([[-346, 452], [-300, 438], [-236, 448], [-232, 460], [-300, 458], [-338, 468]], C.brow, IN);
      g += `<path d="${cr([[-322, 522], [-300, 510], [-270, 516], [-300, 538]], true)}" fill="#fff" ${ink(IN)}/><circle cx="-308" cy="524" r="12" fill="${C.iris}"/><circle cx="-311" cy="524" r="6" fill="#0c0806"/>`;
      g += line([[-326, 516], [-300, 504], [-262, 512]], lw(5));
      g += line([[-292, 548], [-268, 544]], IN, INK, 'opacity=".5"');
      // nostril, cheek line, mouth
      g += line([[-372, 690], [-350, 706], [-356, 720]], IN);
      g += line([[-352, 776], [-318, 788]], lw(4.5));
      g += pth([[-352, 772], [-330, 788], [-345, 806], [-348, 790]], C.lip, IN);
      // moustache, soul patch, beard
      g += pth([[-376, 722], [-340, 728], [-300, 746], [-284, 772], [-310, 768], [-345, 760], [-362, 750]], C.hair, IN);
      g += pth([[-346, 836], [-332, 836], [-330, 876], [-342, 884]], C.hair, lw(2));
      g += pth([[-345, 893], [-344, 935], [-320, 975], [-262, 996], [-180, 978], [-140, 952], [-200, 945], [-280, 918], [-318, 893]], `url(#${idp}hair)`, IN);
      g += line([[-140, 952], [-40, 908], [56, 858]], IN, INK, 'opacity=".55"');
    } else {
      const skin = [[-118, 100], [-140, 150], [-150, 205], [-142, 238], [-158, 275], [-176, 302], [-172, 312], [-152, 318], [-156, 336], [-146, 348], [-154, 362], [-140, 382], [-146, 408], [-130, 436], [-90, 448], [-30, 426], [30, 392], [70, 370], [120, 372], [190, 300], [205, 180], [170, 70], [60, 10], [-60, 20], [-110, 70]];
      g += `<clipPath id="${idp}pskin"><path d="${cr(skin, true)}"/></clipPath>`;
      // bun behind
      g += `<circle cx="168" cy="70" r="58" fill="url(#${idp}hair)" ${ink()}/>` + line([[130, 40], [170, 22], [212, 50]], IN, shade(C.hair, -0.4)) + line([[128, 90], [175, 110], [220, 78]], IN, shade(C.hair, -0.4)) + line([[150, 60], [195, 70]], lw(2), C.hairHi);
      g += pth(skin, C.skin);
      g += `<g clip-path="url(#${idp}pskin)"><path d="${cr([[-90, 260], [-20, 250], [20, 380], [-60, 440], [-80, 360]], true)}" fill="${C.skinSh}" opacity=".5"/><path d="${cr([[-90, 260], [-20, 250], [20, 380], [-60, 440], [-80, 360]], true)}" fill="url(#${idp}hatch)"/>`;
      g += `<ellipse cx="-108" cy="298" rx="26" ry="15" fill="${C.blush}" opacity=".55"/>`;
      g += [[-120, 280], [-100, 290], [-130, 296], [-112, 272], [-90, 300], [-125, 262]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${C.freckle}" opacity=".7"/>`).join('') + '</g>';
      g += pth(skin, 'none');
      const hair = [[-118, 102], [-132, 80], [-100, 28], [-30, 4], [60, 6], [140, 40], [195, 100], [210, 180], [200, 262], [176, 330], [132, 374], [90, 382], [60, 336], [44, 300], [36, 232], [-6, 176], [-60, 130]];
      g += `<clipPath id="${idp}phair"><path d="${cr(hair, true)}"/></clipPath>`;
      g += pth(hair, `url(#${idp}hair)`);
      g += `<g clip-path="url(#${idp}phair)">` + Array.from({ length: 16 }, (_, i) => line([[-118 + i * 8, 100 - i * 3], [-40 + i * 12, 20 + i * 8], [150, 60 + i * 2]], lw(1.8), i % 2 ? C.hairHi : shade(C.hair, -0.45), 'opacity=".75"')).join('') + '</g>';
      const ear = [[4, 228], [30, 222], [44, 250], [42, 292], [24, 310], [8, 300], [16, 262]];
      g += earPath(ear, [[16, 236], [32, 252], [28, 284]]);
      g += drop(16, 322);
      // face-framing strand in front of the ear
      const strand = [[-100, 110], [-70, 180], [-82, 250], [-62, 320], [-84, 380], [-62, 440], [-80, 500]];
      g += line(strand, lw(4.5 + 4), INK) + line(strand, lw(4.5), C.hair) + line(strand, lw(1.4), C.hairHi, 'opacity=".7"');
      g += pth([[-153, 202], [-130, 188], [-96, 190], [-94, 198], [-130, 198], [-150, 210]], C.brow, IN);
      g += `<path d="${cr([[-146, 242], [-132, 232], [-112, 238], [-130, 252]], true)}" fill="#fff" ${ink(IN)}/><circle cx="-136" cy="242" r="7" fill="${C.iris}"/><circle cx="-138" cy="242" r="3.5" fill="#0c0806"/>`;
      g += line([[-150, 236], [-132, 226], [-108, 234]], lw(5));
      g += [0, 1, 2].map(i => line([[-140 + i * 7, 230 - i], [-150 + i * 6, 220 - i * 2]], lw(2))).join('');
      g += line([[-166, 300], [-154, 312]], IN);
      g += pth([[-156, 336], [-140, 338], [-128, 346], [-146, 348]], C.lip, IN);
      g += pth([[-146, 349], [-128, 347], [-136, 358], [-154, 362]], C.lip, IN);
      g += `<path d="M-147,342 L-131,346 L-145,349Z" fill="#fff"/>`;
      g += line([[-128, 346], [-120, 344]], IN, INK, 'opacity=".6"');
    }
    views.profile = T(fixStrokes(r.ren(g), inkFrame));
  }

  // ---------- back + 3/4 back ----------
  for (const view of ['back', 'bq']) {
    const r = run(cfg.P, view === 'back' ? 'B' : 'BQ'); const idp = r.idn('');
    defsAll.push(...r.defs.filter(d => !d.startsWith('<clipPath')).map(d => fixStrokes(r.ren(d), inkFrame)));
    let g = '';
    const bq = view === 'bq';
    if (isR) {
      if (bq) { // sliver of cheek + beard on the left (near) side
        g += pth([[-150, 560], [-310, 600], [-330, 760], [-300, 900], [-220, 990], [-120, 980], [-120, 700]], C.skin);
        g += pth([[-300, 880], [-280, 940], [-220, 992], [-140, 985], [-180, 930], [-250, 900]], `url(#${idp}hair)`, IN);
        g += `<path d="${cr([[-320, 700], [-200, 690], [-140, 900], [-300, 900]], true)}" fill="url(#${idp}stub)" opacity=".8"/>`;
      }
      const ear = [[258, 500], [300, 468], [332, 498], [338, 580], [324, 660], [298, 712], [262, 702]];
      for (const sx of bq ? [-1] : [1, -1]) {
        const e = sx > 0 ? ear : flip(ear);
        g += pth(e, C.skin, IN) + line(e.slice(1, 5).map(([x, y]) => [x - sx * 18, y + 4]), IN, INK, 'opacity=".6"');
      }
      const skull = mir([[0, 112], [120, 118], [205, 150], [252, 212], [272, 300], [278, 420], [268, 560], [236, 680], [180, 790], [100, 860], [0, 880]]);
      g += `<clipPath id="${idp}bskull"><path d="${cr(skull, true)}"/></clipPath>`;
      g += pth(skull, C.skin); g += `<path d="${cr(skull, true)}" fill="${mixc(C.hair, C.skin, 0.12)}" opacity=".88"/>`;
      g += `<g clip-path="url(#${idp}bskull)"><rect x="-400" y="0" width="800" height="1000" fill="url(#${idp}stub)" opacity=".7"/><rect x="-400" y="740" width="800" height="300" fill="${C.skin}" opacity=".35"/></g>`;
      g += pth(skull, 'none');
      g += line([[-120, 880], [0, 900], [120, 880]], IN, INK, 'opacity=".4"');
      for (const sx of bq ? [-1] : [1, -1]) g += silverHoop(sx * 300, 716, 14, idp);
    } else {
      if (bq) {
        g += pth([[-60, 230], [-140, 250], [-150, 340], [-120, 410], [-70, 440], [-40, 330]], C.skin);
        g += `<ellipse cx="-118" cy="320" rx="18" ry="12" fill="${C.blush}" opacity=".5"/>`;
      }
      const ear = [[124, 232], [142, 226], [150, 254], [146, 290], [132, 306], [120, 300]];
      for (const sx of bq ? [-1] : [1, -1]) g += pth(sx > 0 ? ear : flip(ear), C.skin, IN);
      for (const sx of bq ? [-1] : [1, -1]) g += drop(sx * 136, 322);
      const skull = mir([[0, 8], [64, 13], [112, 36], [140, 82], [150, 140], [146, 200], [138, 260], [116, 330], [76, 372], [0, 386]]);
      g += `<clipPath id="${idp}bskull"><path d="${cr(skull, true)}"/></clipPath>`;
      g += pth(skull, `url(#${idp}hair)`);
      g += `<g clip-path="url(#${idp}bskull)">` + Array.from({ length: 26 }, (_, i) => { const t = -1 + 2 * i / 25; return line([[t * 150, 330 - Math.abs(t) * 90], [t * 120, 200], [t * 40, 110]], lw(1.8), i % 2 ? C.hairHi : shade(C.hair, -0.45), 'opacity=".75"'); }).join('');
      g += `<path d="${cr([[40, 120], [160, 100], [160, 400], [60, 400], [110, 250]], true)}" fill="${shade(C.hair, -0.4)}" opacity=".35"/><path d="${cr([[70, 140], [160, 100], [160, 400], [90, 400], [125, 250]], true)}" fill="url(#${idp}hatch)" opacity=".7"/></g>`;
      g += pth(skull, 'none');
      g += `<circle cx="0" cy="96" r="60" fill="url(#${idp}hair)" ${ink()}/>` + line([[-44, 70], [0, 50], [46, 76]], IN, shade(C.hair, -0.4)) + line([[-46, 110], [0, 132], [48, 106]], IN, shade(C.hair, -0.4)) + line([[-20, 84], [24, 90]], lw(2), C.hairHi);
      for (const sx of bq ? [1] : [1, -1]) { const strand = [[sx * 132, 120], [sx * 150, 200], [sx * 140, 280], [sx * 156, 340], [sx * 138, 420], [sx * 150, 500]]; g += line(strand, lw(8.5)) + line(strand, lw(4.5), C.hair) + line(strand, lw(1.4), C.hairHi, 'opacity=".7"'); }
    }
    if (isR) { // generic back head built from the front head's measurements
      const nhw = 0.076 * 1.3 * 0.81 * 100 / (k * 2.25);
      g = backHead({ face: cfg.P.face, chin: cfg.chin, dome: CROP.slice(0, 8), neckHW: nhw, ...RONNIE_EAR, col: { ...C }, idp, OUT, IN, s, napeY: 860 });
    }
    let out = r.ren(g);
    if (bq && !isR) out = warpMarkup(out, mkWarp(isR ? 430 : 195, +1));
    views[view] = T(fixStrokes(out, inkFrame));
  }
  // de-dup defs by id
  const seen = new Set(); const defs = [];
  for (const d of defsAll) { const id = (d.match(/id="([^"]*)"/) || [])[1]; if (!d || (id && seen.has(id))) continue; seen.add(id); defs.push(d); }
  // clipPaths inside view markup -> move to defs
  for (const v of Object.keys(views)) views[v] = views[v].replace(/<clipPath[\s\S]*?<\/clipPath>/g, (m) => { defs.push(m); return ''; });
  return { views, defs: defs.join(''), xfade: isR };
}
