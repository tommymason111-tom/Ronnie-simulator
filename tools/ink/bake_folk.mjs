// THE SQUAD IN THE PICTURES: bakes every comic-ink character into one sprite sheet each (assets/ink/folk/<who>.webp)
// plus js/inkfolk_data.js (where each piece is and its joints), for js/inkfolk.js to draw on the map and game pictures.
//   node tools/ink/bake_folk.mjs [who,who...]     (needs Playwright; run from the repo root or anywhere)
// Pieces (a cut-out puppet, so the pictures can pose people however they like without a sheet per pose):
//   body_front / body_back    standing, no head, no arms (the arms are the puppet pieces below, the head goes on top)
//   walk_<v>_<i>              8-frame walk cycles with the arms swinging, no head; v = ql (3/4 left), qr (3/4 right),
//                             b (going away), f (coming towards you). Bodies turn 3/4 at most (the owner's rule)
//   walkna_<v>_<i>            the same 3/4 cycles without arms (for carrying / pushing, arms posed by the picture)
//   upper_L/R, fore_L/R       the arm pieces, hanging straight down (fore includes the hand)
//   head_front, head_open, head_back   heads always face the viewer; the back of the head only when walking away.
//                             The default mouth is the standing one; 'open' is the animation mouth (eating, shouting)
// Heights are squadscale.mjs's (differences exaggerated 1.75x around the squad's average, heads all the same size).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import * as R1 from './rig.mjs';
import * as R2 from './rig2.mjs';
import { makeHeads, backHead } from './heads.mjs';
import { makeSquadHead, faceFor } from './squadheads.mjs';
import { SQUAD, ORDER } from './squadppl.mjs';
import { scaledCT } from './squadscale.mjs';
import { cr, mir } from './squadlib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const req = createRequire(path.join(ROOT, 'tests/package.json'));
const { chromium } = req('playwright');
const PX = 1.5;                                   // atlas pixels per cm of figure
const INKW = { out: 1.3, inn: 0.7 }, HEADINK = 0.19;
const VIEWS = { ql: -30, qr: 30, b: 180, f: 0 };      // (walking across: turned 30 degrees, so everyone's build reads as in the lineup; never past 3/4)
const ALL = ['ronnie', 'chloe', ...ORDER];
const only = process.argv[2] ? process.argv[2].split(',') : null;
const f2 = (n) => Math.round(n * 100) / 100;
const rngB = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function person(who) {
  const rc = who === 'ronnie' || who === 'chloe';
  const R = rc ? R1 : R2;
  const P0 = rc ? R1.PEOPLE[who] : SQUAD[who];
  const P = Object.assign(Object.create(Object.getPrototypeOf(P0)), P0, { props: null, hands: null, arms: null, armKey: null, gestures: null });
  const CT = scaledCT(P);
  let heads, defs = '', headK;
  if (rc) {
    const H = makeHeads(who, PX * CT.hs, HEADINK / CT.hs); defs += H.defs;
    heads = { front: H.views.front, open: H.views.front, back: H.views.back };
  } else {
    const D = { id: who, ...P.head }, H = makeSquadHead(D, PX * CT.hs, HEADINK / CT.hs), Ho = makeSquadHead({ ...D, id: who + 'o', mouth: 'open' }, PX * CT.hs, HEADINK / CT.hs);
    defs += H.defs + Ho.defs + (P.defs || '');
    heads = { front: H.front, open: Ho.front, back: squadBack(D, H, PX * CT.hs, HEADINK / CT.hs) };
    headK = H.k;
  }
  return { who, P, R, CT, heads, defs };
}

// the back of a squad member's head: the generic back head (heads.mjs backHead) from their own face and hair outline,
// long hair hanging over it, caps' crowns on top
function squadBack(D, H, pxPerCm, inkCmPerPx) {
  const k = H.k, s = k * pxPerCm, inkFrame = inkCmPerPx / k, OUT = f2(6.5 * inkFrame), IN = f2(3.4 * inkFrame);
  const face = faceFor(D.face || {}), cy = (D.face || {}).cy || 948, hair = D.hair || {};
  const arc = (hair.shape || []).slice(1, (hair.outerTo || 42));
  let dome = arc.filter(p => p[0] >= 0);
  if (dome.length < 3) dome = [[0, 110], [150, 130], [240, 200], [272, 300], [276, 400], [272, 468]];
  dome = dome.sort((a, b) => a[1] - b[1]); if (dome[0][0] > 1) dome.unshift([0, dome[0][1]]);
  if (D.cap) dome = [[0, 40], [150, 60], [250, 130], [290, 230], [292, 330], [282, 450]];
  const C = { skin: H.C.skin, hair: hair.col || '#3a2618', hairHi: hair.hi || '#6a4a30' };
  const nhw = 0.076 * 1.3 * 0.81 * 100 / (k * 2.25);
  let g = backHead({ face, chin: cy, dome, neckHW: nhw, ear: [[262, 486], [282, 474], [300, 488], [307, 534], [304, 592], [295, 642], [282, 684], [266, 702], [256, 692]], earIn: [[270, 508], [288, 510], [292, 556], [287, 606], [276, 640], [284, 652]], hoop: { x: 0, y: 0, r: 0 }, col: C, idp: D.id + 'bk_', OUT, IN, s, napeY: 860 });
  if (hair.back) { const d = cr(hair.back, true), id = D.id + 'bkb', r = rngB(11); let st = '';
    for (let i = 0; i < 700; i++) { const x = -380 + r() * 760, y = r() * 1000, c = r() < 0.5 ? C.hairHi : '#0b0806', len = 40 + r() * 50; st += `<path d="M${f2(x)},${f2(y)} q${f2(x * 0.05 + 8)},${f2(len * 0.5)} ${f2(x * 0.1)},${f2(len)}" fill="none" stroke="${c}" stroke-width="${f2(1.8 / s)}" opacity=".8"/>`; }
    g += `<defs><clipPath id="${id}c"><path d="${d}"/></clipPath></defs><path d="${d}" fill="${C.hair}" stroke="#120c0a" stroke-width="${OUT}" stroke-linejoin="round"/><g clip-path="url(#${id}c)">${st}</g>`; }
  // their own hair over the back of the skull: the front hairline's outer arc carried down to a faded nape, in its own texture
  if (!D.cap && arc.length > 4) {
    const Wr = Math.max(...arc.map(p => p[0])), side = arc[arc.length - 1][1];
    const shp = [...arc, [Wr * 0.99, Math.max(side, 470)], [Wr * 0.93, 640], [Wr * 0.78, 790], [Wr * 0.4, 850], [0, 862], [-Wr * 0.4, 850], [-Wr * 0.78, 790], [-Wr * 0.93, 640], [-Wr * 0.99, Math.max(side, 470)]];
    const d = cr(shp, true), id = D.id + 'bkh', r = rngB(D.id.length * 7 + 3), curl = hair.tex === 'curl';
    let st = ''; const x0 = -Wr, x1 = Wr, y0 = Math.min(...arc.map(p => p[1])), y1 = 870;
    // (hair.strands: straight hair, in long strands falling from the crown like the fringe's; the short dashes below read as speckles at this size)
    if (hair.strands) for (let i = 0; i < 330; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), c = r() < 0.45 ? C.hairHi : '#1c110a', len = 70 + r() * 70, dx = x * 0.16 - 10; st += `<path d="M${f2(x)},${f2(y)} q${f2(dx * 0.35)},${f2(len * 0.5)} ${f2(dx)},${f2(len)}" fill="none" stroke="${c}" stroke-width="${f2(1.5 / s)}" stroke-linecap="round" opacity=".6"/>`; }
    else for (let i = 0; i < 900; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), c = r() < 0.5 ? C.hairHi : '#0b0806', w = f2(1.8 / s);
      if (curl) { const rr = 9 + r() * 12, a = r() * 6.28; st += `<path d="M${f2(x + rr * Math.cos(a))},${f2(y + rr * Math.sin(a))} A${f2(rr)},${f2(rr)} 0 1 1 ${f2(x + rr * Math.cos(a + 3.6))},${f2(y + rr * Math.sin(a + 3.6))}" fill="none" stroke="${c}" stroke-width="${w}" opacity=".8"/>`; }
      else { const len = 14 + r() * 22; st += `<path d="M${f2(x)},${f2(y)} l${f2(x * 0.05)},${f2(len)}" stroke="${c}" stroke-width="${w}" opacity=".7"/>`; } }
    g += `<defs><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="760" x2="0" y2="862"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="-600" y="-300" width="1200" height="1400"><rect x="-600" y="-300" width="1200" height="1400" fill="url(#${id}g)"/></mask><clipPath id="${id}c"><path d="${d}"/></clipPath></defs>`;
    g += `<g mask="url(#${id}m)"><path d="${d}" fill="${C.hair}"/><g clip-path="url(#${id}c)">${st}</g></g>`;
    g += `<path d="${cr(arc)}" fill="none" stroke="#120c0a" stroke-width="${OUT}" stroke-linecap="round"/>`;
  }
  if (D.cap) { const crown = mir([[0, -10], [140, 0], [240, 50], [300, 140], [316, 250], [312, 316], [0, 316]]);
    g += `<path d="${cr(crown, true)}" fill="${D.cap.col}" stroke="#120c0a" stroke-width="${OUT}" stroke-linejoin="round"/><path d="M-300,300 Q0,330 300,300" fill="none" stroke="#120c0a" stroke-width="${IN}" opacity=".6"/><rect x="-60" y="268" width="120" height="36" rx="10" fill="${D.cap.brimCol || '#000'}" opacity=".35"/>`; }
  return `<g transform="scale(${Math.round(k * 1e4) / 1e4}) translate(0,${-cy})">${g}</g>`;
}

function pieces(C) {
  const { P, R, CT, who } = C, out = [];
  const base = { ink: INKW, hatchId: 'bhatch', silverId: 'bsilver', stubId: `${who}${who === 'ronnie' || who === 'chloe' ? 'inkF' : 'ink'}_stub`, heads: { front: '', bq: '', back: '' }, ...CT };
  const fig = (pose, yaw, idp, extra = {}) => R.drawFigure(P, pose, { ...base, yaw, idp, ...extra });
  const stand = R.standPose(P);
  // the arms straight down (puppet pieces): shoulder -> elbow -> wrist -> hand
  const straight = (sx) => { const sh = [sx * P.sh.x, P.sh.y + stand.dy, 0], el = [sh[0], sh[1] - P.upper, 0], wr = [sh[0], el[1] - P.fore, 0], ha = [sh[0], wr[1] - P.hand, 0]; return { sh, el, wr, ha, sx }; };
  const arms = { L: straight(1), R: straight(-1) };
  const pS = { ...stand, arms };
  const prj = (q, yaw, pose) => { const a = yaw * Math.PI / 180, sw = (pose.swayX || 0) * Math.max(0, Math.min(1, (q[1] - 0.12) / 0.45)); return [100 * ((q[0] + sw) * Math.cos(a) + q[2] * Math.sin(a)) * CT.bs, -100 * q[1] * CT.bs, -q[0] * Math.sin(a) + q[2] * Math.cos(a)]; };
  out.push({ name: 'body_front', svg: fig(stand, 0, 'bf'), drop: ['bf_head', 'bf_arm_L', 'bf_arm_R'], head: 'bf_head', sh: { L: prj(arms.L.sh, 0, stand), R: prj(arms.R.sh, 0, stand) } });
  out.push({ name: 'body_back', svg: fig(stand, 180, 'bb'), drop: ['bb_head', 'bb_arm_L', 'bb_arm_R'], head: 'bb_head', sh: { L: prj(arms.L.sh, 180, stand), R: prj(arms.R.sh, 180, stand) } });
  const split = fig(pS, 0, 'sp', { splitArms: true });
  for (const s of ['L', 'R']) {
    const a = arms[s], sh = prj(a.sh, 0, pS), el = prj(a.el, 0, pS), ha = prj(a.ha, 0, pS);
    out.push({ name: 'upper_' + s, svg: split, keep: 'sp_upper_' + s, origin: sh, len: el[1] - sh[1] });
    out.push({ name: 'fore_' + s, svg: split, keep: 'sp_fore_' + s, origin: el, len: ha[1] - el[1] });
  }
  for (const [v, yaw] of Object.entries(VIEWS)) for (let i = 0; i < 8; i++) {
    const pose = R.walkPose(P, i / 8), id = `w${v}${i}`;
    out.push({ name: `walk_${v}_${i}`, svg: fig(pose, yaw, id), drop: [id + '_head'], head: id + '_head' });
    if (v === 'ql' || v === 'qr') { const id2 = `n${v}${i}`; out.push({ name: `walkna_${v}_${i}`, svg: fig(pose, yaw, id2), drop: [id2 + '_head', id2 + '_arm_L', id2 + '_arm_R'], head: id2 + '_head', sh: { L: prj(pose.arms.L.sh, yaw, pose), R: prj(pose.arms.R.sh, yaw, pose) } }); }
  }
  for (const [k, m] of Object.entries(C.heads)) out.push({ name: 'head_' + k, svg: `<g transform="scale(${CT.hs})">${m}</g>`, origin: [0, 0] });
  return out;
}

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const pg = await b.newPage({ viewport: { width: 800, height: 600 } });
pg.on('pageerror', e => console.log('ERR', e.message));
const DATA = {}, OUTDIR = path.join(ROOT, 'assets/ink/folk'); fs.mkdirSync(OUTDIR, { recursive: true });
const dataFile = path.join(ROOT, 'js/inkfolk_data.js');
if (only && fs.existsSync(dataFile)) { const m = fs.readFileSync(dataFile, 'utf8').match(/window\.INKFOLK_DATA = (\{[\s\S]*\});/); if (m) Object.assign(DATA, JSON.parse(m[1]).folk); }
for (const who of ALL) {
  if (only && !only.includes(who)) continue;
  const C = person(who), list = pieces(C);
  const res = await pg.evaluate(async ({ list, defs, PX, bodyDefs }) => {
    document.body.innerHTML = ''; document.body.style.margin = '0';
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('xmlns', NS);
    document.body.append(svg); svg.innerHTML = `<defs>${defs}${bodyDefs}</defs>`;
    const cell = 300, cols = 10, boxes = [];
    list.forEach((p, i) => {
      const g = document.createElementNS(NS, 'g'); const cx = (i % cols) * cell * PX + 150 * PX, cy = Math.floor(i / cols) * cell * PX + 250 * PX;
      g.setAttribute('transform', `translate(${cx},${cy}) scale(${PX})`); g.innerHTML = p.svg; svg.append(g);
      let head = null; if (p.head) { const h = g.querySelector('#' + p.head); const m = h && /translate\(([-\d.e]+),([-\d.e]+)\)/.exec(h.getAttribute('transform')); if (m) head = [+m[1], +m[2]]; }
      if (p.keep) { const k = g.querySelector('#' + p.keep); const keep = k.cloneNode(true); g.innerHTML = ''; g.append(keep); }
      for (const d of p.drop || []) { const e = g.querySelector('#' + d); if (e) e.remove(); }
      g.querySelectorAll('[id]').forEach(e => { if (e.tagName !== 'clipPath' && e.tagName !== 'pattern' && e.tagName !== 'mask' && e.tagName !== 'filter' && !/Gradient/.test(e.tagName)) e.removeAttribute('id'); });
      const bb = g.getBBox(); boxes.push({ cx, cy, bb: { x: bb.x - 2, y: bb.y - 2, w: bb.width + 4, h: bb.height + 4 }, head });
    });
    const W = cols * cell * PX, H = Math.ceil(list.length / cols) * cell * PX; svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg)); await img.decode();
    const big = document.createElement('canvas'); big.width = W; big.height = H; big.getContext('2d').drawImage(img, 0, 0);
    // shelf-pack the tight boxes into the atlas
    const rects = boxes.map(b => ({ sx: Math.floor(b.cx + b.bb.x * PX), sy: Math.floor(b.cy + b.bb.y * PX), w: Math.ceil(b.bb.w * PX) + 2, h: Math.ceil(b.bb.h * PX) + 2 }));
    const AW = 2048; let x = 0, y = 0, rowH = 0; const at = [];
    for (const r of rects) { if (x + r.w > AW) { x = 0; y += rowH + 2; rowH = 0; } at.push([x, y]); x += r.w + 2; rowH = Math.max(rowH, r.h); }
    const atlas = document.createElement('canvas'); atlas.width = AW; atlas.height = y + rowH; const ag = atlas.getContext('2d');
    rects.forEach((r, i) => ag.drawImage(big, r.sx, r.sy, r.w, r.h, at[i][0], at[i][1], r.w, r.h));
    return { url: atlas.toDataURL('image/webp', 0.86), out: rects.map((r, i) => ({ x: at[i][0], y: at[i][1], w: r.w, h: r.h, ox: boxes[i].cx - r.sx, oy: boxes[i].cy - r.sy, head: boxes[i].head })) };
  }, { list: list.map(p => ({ svg: p.svg, drop: p.drop, keep: p.keep, head: p.head })), defs: C.defs, PX, bodyDefs: R2.bodyDefs(PX, 'b') });
  fs.writeFileSync(path.join(OUTDIR, who + '.webp'), Buffer.from(res.url.split(',')[1], 'base64'));
  const fr = {};
  list.forEach((p, i) => { const r = res.out[i]; const e = [r.x, r.y, r.w, r.h, f2(r.ox), f2(r.oy)];
    const m = {}; if (r.head) m.hd = [f2(r.head[0] * PX), f2(r.head[1] * PX)];
    if (p.sh) m.sh = { L: p.sh.L.map(v => f2(v * PX)), R: p.sh.R.map(v => f2(v * PX)) };
    if (p.origin) { m.o = [f2(p.origin[0] * PX), f2(p.origin[1] * PX)]; if (p.len != null) m.len = f2(p.len * PX); }
    fr[p.name] = Object.keys(m).length ? [...e, m] : e; });
  DATA[who] = { H: f2(C.CT.Hd), stride: f2(C.P.stride * C.CT.bs * 100 * PX), fr };
  console.log(who, (fs.statSync(path.join(OUTDIR, who + '.webp')).size / 1024).toFixed(0) + ' KB', 'shown', C.CT.Hd.toFixed(2), 'm');
}
await b.close();
fs.writeFileSync(dataFile, `// GENERATED by tools/ink/bake_folk.mjs: the comic-ink squad's sprite sheets (assets/ink/folk/<who>.webp), one piece a
// line: [x, y, w, h, ox, oy, {hd: head (chin) point, sh: shoulders, o: joint, len}] in sheet pixels (${PX} a cm); ox, oy = the
// piece's origin (feet, chin or joint) inside it. H: the height shown (metres); stride: one walk cycle's step length.
window.INKFOLK_DATA = ${JSON.stringify({ px: PX, folk: DATA })};
`);
