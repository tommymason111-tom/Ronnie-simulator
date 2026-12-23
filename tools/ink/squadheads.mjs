// Squad heads in the signed-off bold comic-ink style: the portrait generator's face/eyes/brows/nose (squadlib = headlib
// with the Ronnie-only bits gated off), plus per-person hair, beard, mouth, glasses and caps drawn here in frame units
// (Ronnie's frame: chin y=982, face top ~196). Output: centimetres, chin at y=0 (same contract as heads.mjs).
import { build, RONNIE, STYLES, cr, mir, flip, shade, mixc, f, rng } from './squadlib.mjs';
const INK = '#120c0a';
const EAR = { ear: [[262, 486], [282, 474], [300, 488], [307, 534], [304, 592], [295, 642], [282, 684], [266, 702], [256, 692]], earIn: [[270, 508], [288, 510], [292, 556], [287, 606], [276, 640], [284, 652]] };
const CHIN = 982, cmPer = 23.5 / 958;

function faceFor(o) { // per-person face: forehead, cheekbone (y~590), hollow, jaw corner, chin (raised, tapered)
  const cb = o.cheek || 256, hol = o.hollow ?? cb - 10, jw = o.jaw || 206, jy = o.jawY || 830, ch = o.chin || 74, cy = o.cy || 948;
  const R = [[0, 196], [190, 208], [256, 318], [266, 462], [cb, 590], [hol, 690]];
  if (o.angular) R.push([lerp2(hol, jw, 0.7) + 4, jy - 46], [jw + 3, jy - 10], [jw - 6, jy + 8], [lerp2(jw, ch, 0.6), jy + (cy - jy) * 0.6], [ch, cy - 8], [ch * 0.7, cy - 1], [0, cy]);
  else R.push([lerp2(hol, jw, 0.6), jy - 66], [jw, jy], [lerp2(jw, ch, 0.55), jy + (cy - jy) * 0.62], [ch, cy - 14], [ch * 0.45, cy - 2], [0, cy]);
  return mir(R);
}
const lerp2 = (a, b, t) => a + (b - a) * t;

// strokes/curls inside a clip
function tex(kind, cid, box, col, s, seed, n, dir = 0) {
  const r = rng(seed), [x0, y0, x1, y1] = box; let g = '';
  for (let k = 0; k < n; k++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), c = r() < 0.5 ? col.hairHi : shade(col.hair, -0.5), w = f((kind === 'curl' ? 2.2 : 1.8) / s);
    if (kind === 'curl') { const rr = 9 + r() * 12, a = r() * 6.28; g += `<path d="M${f(x + rr * Math.cos(a))},${f(y + rr * Math.sin(a))} A${f(rr)},${f(rr)} 0 1 1 ${f(x + rr * Math.cos(a + 3.6))},${f(y + rr * Math.sin(a + 3.6))}" fill="none" stroke="${c}" stroke-width="${w}" opacity=".85"/>`; }
    else if (kind === 'back') { const len = 50 + r() * 60, dx = x * 0.12 + (r() - 0.5) * 10; g += `<path d="M${f(x)},${f(y)} q${f(dx * 0.4)},${f(-len * 0.5)} ${f(dx)},${f(-len)}" fill="none" stroke="${c}" stroke-width="${w}" opacity=".85"/>`; }
    else if (kind === 'curtain') { const len = 50 + r() * 50, sx = x >= 0 ? 1 : -1; g += `<path d="M${f(x)},${f(y)} q${f(sx * len * 0.5)},${f(len * 0.2)} ${f(sx * len * 0.7)},${f(len * 0.8)}" fill="none" stroke="${c}" stroke-width="${w}" opacity=".85"/>`; }
    else if (kind === 'straight') { const len = 26 + r() * 30, dx = x * 0.06 + (r() - 0.5) * 4; g += `<path d="M${f(x)},${f(y)} l${f(dx)},${f(len)}` + '" stroke="' + c + '" stroke-width="' + w + '" opacity=".75" stroke-linecap="round"/>'; }      // (straight, short, combed forward)
    else if (kind === 'wave') { const len = 40 + r() * 50, sx = x > 0 ? 1 : -1, dx = (dir || sx * 0.35) * len; g += `<path d="M${f(x)},${f(y)} q${f(dx * 0.5 + 10)},${f(len * 0.5)} ${f(dx)},${f(len)}" fill="none" stroke="${c}" stroke-width="${w}" opacity=".85"/>`; }
    else { const len = 10 + r() * 16, dx = (dir ? dir * len * 0.8 : (x > 0 ? 1 : -1) * (2 + r() * 4)); g += `<path d="M${f(x)},${f(y)} l${f(dx)},${f(dir ? -len * 0.4 : len * 0.6)}" stroke="${c}" stroke-width="${w}" opacity=".8"/>`; }
  }
  return `<g clip-path="url(#${cid})">${g}</g>`;
}

// generic short/medium hair cap: top arc (with bumps/quiff) down to the sides, inner edge = hairline + fringe
function hairShape(o) {
  const W = o.W || 290, yb = o.yb || 360, top = o.top ?? 40, N = 40, pts = [];
  const r = rng(o.seed || 3);
  for (let i = 0; i <= N; i++) {
    const t = Math.PI * (1 - i / N); // left -> right over the top
    let x = W * Math.cos(t), y = yb - (yb - top) * Math.pow(Math.sin(t), o.pow || 0.75);
    if (o.quiff) { const q = o.quiff; y -= q.amp * Math.exp(-Math.pow((Math.cos(t) - q.at) / q.w, 2)); }
    if (o.bump) { const b = o.bump * Math.abs(Math.sin((o.nb || 9) * t)) * Math.sin(t) ** 0.5; const n = Math.hypot(x / W, (yb - y) / (yb - top)) || 1; x += b * Math.cos(t) / n; y -= b * Math.sin(t) / n; }
    if (o.jag) { y += (i % 2 ? 1 : -1) * o.jag * Math.sin(t); }
    pts.push([x, y]);
  }
  const side = o.side || 470, Wf = o.Wf || 258, Wt = o.Wt || 236, tY = o.tY || 330;
  const fr = o.fringe; // right -> left
  return [[-W * (o.sideIn || 0.97), side], ...pts, [W * (o.sideIn || 0.97), side], [Wf, side + 8], [Wt + 14, tY + 60], [Wt, tY], ...fr, [-Wt, tY], [-Wt - 14, tY + 60], [-Wf, side + 8]];
}

function mouthSVG(type, C, IN, OUT) {
  const lip = C.lip, dk = '#4a1a20', ink = (w) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const P = (pts, fill, w = IN, x = '') => `<path d="${cr(pts, true)}" fill="${fill}" ${w ? ink(w) : ''} ${x}/>`;
  const L = (pts, w = IN, col = INK, x = '') => `<path d="${cr(pts)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" ${x}/>`;
  if (type === 'grin' || type === 'bigGrin') {
    const big = type === 'bigGrin', wd = big ? 150 : 128, dp = big ? 66 : 52;
    const outer = mir([[0, 758], [wd * 0.5, 755], [wd, 742], [wd * 0.8, 785], [wd * 0.45, 758 + dp], [0, 762 + dp]]);
    const cid = `m${Math.round(Math.random() * 1e9)}`;
    let g = `<clipPath id="${cid}"><path d="${cr(outer, true)}"/></clipPath>` + P(outer, dk, 0);
    g += `<g clip-path="url(#${cid})"><path d="${cr(mir([[0, 750], [wd, 735], [wd, 772], [wd * 0.5, 790], [0, 794]]), true)}" fill="#fbf6ee"/>${[-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].map(t => `<line x1="${f(t * wd)}" y1="${f(760)}" x2="${f(t * wd)}" y2="${f(786 - Math.abs(t) * 14)}" stroke="#cdbfae" stroke-width="${f(IN * 0.6)}"/>`).join('')}<path d="${cr(mir([[0, 762 + dp], [wd * 0.4, 752 + dp], [wd * 0.5, 772 + dp], [0, 790 + dp]]), true)}" fill="#c4626a" opacity=".9"/></g>`;
    g += P(outer, 'none', IN * 1.2) + P(mir([[0, 762 + dp], [wd * 0.45, 758 + dp], [wd * 0.5, 768 + dp], [wd * 0.3, 790 + dp], [0, 794 + dp]]), lip, IN * 0.8);
    for (const sx of [1, -1]) g += L([[sx * (wd + 4), 720], [sx * (wd + 14), 742], [sx * (wd + 6), 770]], IN, INK, 'opacity=".55"');
    return g;
  }
  if (type === 'open') { // slightly gormless: small open mouth
    const outer = mir([[0, 768], [52, 770], [82, 784], [58, 812], [0, 820]]);
    return P(mir([[0, 756], [56, 758], [96, 778], [58, 772], [0, 770]]), shade(lip, -0.1), IN) + P(outer, dk, IN * 1.1) + `<path d="${cr(mir([[0, 770], [48, 772], [62, 782], [0, 784]]), true)}" fill="#fbf6ee"/>` + P(mir([[0, 818], [60, 812], [84, 786], [70, 822], [0, 834]]), lip, IN * 0.8);
  }
  if (type === 'smirk') {
    const line = [[-104, 784], [-50, 786], [0, 783], [60, 774], [114, 758]];
    return P([[-104, 784], [-50, 776], [0, 772], [60, 765], [114, 758], [60, 776], [0, 784], [-50, 788]], shade(lip, -0.1), IN) + P([[-104, 784], [-50, 788], [0, 784], [60, 776], [114, 758], [70, 796], [0, 808], [-60, 804]], lip, IN) + L(line, IN * 1.2) + L([[118, 742], [126, 756], [120, 770]], IN, INK, 'opacity=".55"');
  }
  if (type === 'flat') {
    const line = [[-102, 782], [-50, 784], [0, 785], [50, 784], [102, 782]];
    return P(mir([[0, 772], [55, 772], [102, 782], [55, 784], [0, 785]]), shade(lip, -0.1), IN) + P(mir([[0, 785], [55, 784], [102, 782], [55, 802], [0, 808]]), lip, IN) + L(line, IN * 1.2);
  }
  // smile (closed, corners up)
  const line = [[-118, 764], [-62, 780], [0, 785], [62, 780], [118, 764]];
  return P(mir([[0, 772], [58, 771], [118, 764], [60, 781], [0, 785]]), shade(lip, -0.1), IN) + P(mir([[0, 785], [62, 781], [104, 774], [62, 802], [0, 810]]), lip, IN) + L(line, IN * 1.2) + [1, -1].map(sx => L([[sx * 122, 748], [sx * 132, 762], [sx * 124, 776]], IN, INK, 'opacity=".55"')).join('');
}

function beardSVG(o, C, IN, OUT, s, idp) {
  // close-cut beards following the face: chin beard joined to the moustache down the mouth corners, soft-shaded
  // (light, feathered up the cheeks; darkest along the jaw and chin), stubble texture. o.type: stubble | full | short | goatee
  const col = { hair: o.col, hairHi: o.hi };
  if (o.type === 'stubble') {
    const reg = cr(mir([[0, 730], [100, 728], [170, 750], [220, 700], [256, 610], [258, 720], [236, 820], [190, 900], [120, 960], [0, 992]]), true);
    return `<g clip-path="url(#${idp}faceclip)"><path d="${reg}" fill="url(#${idp}stub)" opacity="${o.op || 0.6}"/></g>`;
  }
  const face = o.face, FR = face.filter(p => p[0] > 0).sort((a, b) => a[1] - b[1]), cy = o.cy;
  const fx = (y) => { for (let i = 1; i < FR.length; i++) if (FR[i][1] >= y) { const a = FR[i - 1], b = FR[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / Math.max(1, b[1] - a[1]); } return 0; };
  const cid = `${idp}bd`, sbY = o.sbY || 476;
  const sT = o.stacheThin || 1, sO = o.stacheOp ?? 1;      // (stacheThin: a thin moustache, squashed toward the lip line; stacheOp: lighter)
  const stache = o.noStache ? [[0, 0], [0.1, 0], [0, 0.1]] : mir([[0, 742], [50, 737], [100, 744], [136, 764], [150, 800], [136, 806], [118, 778], [84, 762], [40, 758], [0, 760]].map(([x, y]) => [x * (sT < 1 ? 0.92 : 1), 748 + (y - 748) * sT]));
  let shape;
  if (o.type === 'tuft') { const w = o.tuftW || 1; shape = mir([[0, cy - 46], [30 * w, cy - 44], [46 * w, cy - 30], [34 * w, cy - 10], [0, cy - 4]]); }
  else if (o.type === 'goatee') { const g = o.g || 1; shape = mir([[0, 816], [46, 816], [96, 806], [128, 800], [138, 806], [130, 850 + 20 * g], [102, 880 + 40 * g], [56, cy - 12], [0, cy - 4]].map(([x, y]) => [x * (0.8 + 0.2 * g), y])); }
  else {
    const cheek = o.cheekY || 650, th = o.sbW || 34;
    const outer = [[fx(sbY), sbY], ...FR.filter(p => p[1] > sbY + 10), [0, cy]];
    const inner = [[0, 832], [56, 828], [104, 814], [136, 806], [154, 786], [180, 750], [fx(cheek) - th * 1.6, cheek], [fx((sbY + cheek) / 2) - th, (sbY + cheek) / 2], [fx(sbY) - th, sbY]];
    shape = [...outer.slice(0, -1), [0, cy], ...outer.slice(0, -1).reverse().map(([x, y]) => [-x, y]), ...inner.slice().reverse().map(([x, y]) => [-x, y]).slice(0, -1), ...inner];
  }
  const d = cr(shape, true), sd = cr(stache, true), op = o.op || 0.9;
  const top = o.type === 'goatee' ? 790 : o.type === 'tuft' ? cy - 60 : sbY;
  let g = `<defs><filter id="${cid}f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${o.soft || 9}"/></filter>`;
  g += `<linearGradient id="${cid}g" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${cy}"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".4" stop-color="#fff" stop-opacity=".88"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient>`;
  g += `<mask id="${cid}m" maskUnits="userSpaceOnUse" x="-500" y="0" width="1000" height="1200"><g filter="url(#${cid}f)"><path d="${d}" fill="url(#${cid}g)"/><path d="${sd}" fill="#fff" fill-opacity="${sO}"/></g></mask><clipPath id="${cid}"><path d="${d}"/><path d="${sd}"/></clipPath><clipPath id="${cid}s"><path d="${sd}"/></clipPath><filter id="${cid}f2" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs>`;
  g += `<g clip-path="url(#${idp}faceclip)"><g opacity="${op}" mask="url(#${cid}m)"><rect x="-400" y="400" width="800" height="700" fill="${o.col}"/>`;
  g += `<path d="${cr(FR.filter(p => p[1] > sbY + 60).concat([[0, cy]]))}" fill="none" stroke="${shade(o.col, -0.35)}" stroke-width="44" opacity=".5"/><path d="${cr(FR.filter(p => p[1] > sbY + 60).map(([x, y]) => [-x, y]).concat([[0, cy]]))}" fill="none" stroke="${shade(o.col, -0.35)}" stroke-width="44" opacity=".5"/>`;
  g += tex('crop', `${cid}x`, [-340, 440, 340, 1010], col, s, 61, Math.round(700 * op)).replace(`clip-path="url(#${cid}x)"`, '');
  g += `<rect x="-400" y="400" width="800" height="700" fill="url(#${idp}stub)"/><rect x="-400" y="400" width="800" height="700" fill="url(#${idp}stub)" transform="translate(13,9)"/></g><path d="${sd}" fill="${shade(o.col, -0.15)}" opacity="${f(0.8 * op * sO)}" filter="url(#${cid}f2)"/><g clip-path="url(#${cid}s)" opacity="${f(op * sO)}">${tex('crop', `${cid}x`, [-160, 730, 160, 810], col, s, 9, 160).replace(`clip-path="url(#${cid}x)"`, '')}</g></g>`;
  if (o.type !== 'goatee' && o.type !== 'tuft') { const F2 = face.filter(p => p[1] > sbY); g += `<path d="${cr(F2.filter(p => p[0] >= 0).sort((a, b) => a[1] - b[1]).concat(F2.filter(p => p[0] < 0).sort((a, b) => b[1] - a[1])))}" fill="none" stroke="${INK}" stroke-width="${OUT}" stroke-linecap="round" stroke-linejoin="round"/>`; }
  return g;
}

function glassesSVG(o, IN, OUT) { // rectangular frames around the (25% bigger) eyes
  const w = IN * (o.w || (o.thick ? 2.4 : 1.3)), col = o.col || '#1a1614';
  const rect = (sx) => { const x0 = sx * 24, x1 = sx * 214; return `<rect x="${Math.min(x0, x1)}" y="${o.y0 || 468}" width="190" height="${o.h || 120}" rx="${o.rx || 22}" fill="#dfefff" fill-opacity=".14" stroke="${col}" stroke-width="${w}"/>`; };
  const glint = (sx) => `<path d="M${sx * 60},${(o.y0 || 468) + 18} l${sx * 30},0" stroke="#fff" stroke-width="${IN * 0.9}" opacity=".7" stroke-linecap="round"/>`;
  return rect(1) + rect(-1) + glint(1) + glint(-1) + `<path d="M-24,512 Q0,496 24,512" fill="none" stroke="${col}" stroke-width="${w}"/>` + [1, -1].map(sx => `<path d="M${sx * 214},${(o.y0 || 468) + 26} L${sx * 262},${(o.y0 || 468) + 30}" stroke="${col}" stroke-width="${w}"/>`).join('');
}

// D.mouth / D.squint = the default (standing / sheet) face; D.expressions[name] = { mouth, squint, look } overrides for animations
export function makeSquadHead(D0, pxPerCm, inkCmPerPx, expr = null) {
  const D = expr && D0.expressions?.[expr] ? { ...D0, ...D0.expressions[expr] } : D0;
  const k = cmPer, s = k * pxPerCm, inkFrame = inkCmPerPx / k;
  const lw = (px) => f(px * inkFrame), OUT = lw(6.5), IN = lw(3.4);
  const face = faceFor(D.face || {});
  const P = JSON.parse(JSON.stringify(RONNIE));
  Object.assign(P, { id: D.id, squad: true, face, ...EAR, look: D.look || 0 });
  P.col = { ...P.col, ...D.col };
  P.mouth = { ...P.mouth, none: true };
  if (D.brow) P.brow = D.brow;
  if (D.noseDy) { const N = P.nose, dy = D.noseDy; const mv = (pts) => pts.map(([x, y]) => [x, y + dy]); N.wing = mv(N.wing); N.tip = mv(N.tip); N.bridge = mv(N.bridge); N.nostril = [N.nostril[0], N.nostril[1] + dy, N.nostril[2], N.nostril[3]]; N.hi = [N.hi[0], N.hi[1] + dy, N.hi[2], N.hi[3]]; }
  if (D.noseW) { const N = P.nose, k2 = D.noseW; N.wing = N.wing.map(([x, y]) => [x * k2, y]); N.nostril = [N.nostril[0] * k2, ...N.nostril.slice(1)]; }
  const E = P.eye, ke = 1.25 * (D.eyeScale || 1), sq = D.squint || 1;
  const scl = (pts) => pts.map(([x, y]) => [E.c[0] + (x - E.c[0]) * ke, E.c[1] + (y - E.c[1]) * ke * sq]);
  E.white = scl(E.white); E.crease = scl(E.crease); E.under = scl(E.under); E.iris *= ke; E.w *= ke;
  build({ ...P, scale: s }, STYLES[1]);
  const p = globalThis.__parts, C = p.C, idp = `${D.id}ink_`;
  const fix = (x) => x.replace(/<[^>]*vector-effect="non-scaling-stroke"[^>]*>/g, (t) => t.replace(/ vector-effect="non-scaling-stroke"/, '').replace(/stroke-width="([\d.]+)"/, (m, w) => `stroke-width="${f(+w * inkFrame)}"`));
  const H = D.hair, hc = { hair: H.col, hairHi: H.hi };
  let back = '', front = '';
  // hair behind the head (long hair)
  if (H.back) back += `<path d="${cr(H.back, true)}" fill="${shade(H.col, -0.15)}" stroke="${INK}" stroke-width="${OUT}" stroke-linejoin="round"/>` + `<clipPath id="${idp}hb"><path d="${cr(H.back, true)}"/></clipPath>` + tex('wave', `${idp}hb`, [-380, 0, 380, 1000], hc, s, 17, 500);
  // skin extras: blush / sunburn
  if (D.blush) for (const sx of [1, -1]) front += `<ellipse cx="${150 * sx}" cy="650" rx="${D.blush.rx || 60}" ry="${D.blush.ry || 34}" fill="${D.blush.col || '#ec8a82'}" opacity="${D.blush.op || 0.45}" filter="url(#${idp}soft)"/>`;
  if (D.sunburnNose) front += `<path d="${cr(mir([[0, 590], [22, 600], [40, 650], [70, 680], [80, 704], [62, 722], [30, 726], [0, 728]]), true)}" fill="#e2584e" opacity=".42" style="mix-blend-mode:multiply"/>`;
  if (D.freckles) { const r = rng(9); for (let i = 0; i < 30; i++) { const sx = r() < 0.5 ? -1 : 1, x = sx * (60 + r() * 130), y = 600 + r() * 80; front += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(3 + r() * 3)}" fill="#b0683e" opacity=".55"/>`; } }
  if (D.stubble) front += beardSVG({ type: 'stubble', op: D.stubble }, C, IN, OUT, s, idp);
  if (D.beard) front += beardSVG({ ...D.beard, face, cy: (D.face || {}).cy || 948 }, C, IN, OUT, s, idp);
  if (D.cheekShade) front += `<g clip-path="url(#${idp}faceclip)" opacity="${D.cheekShade}">${[1, -1].map(sx => `<path d="${cr([[sx * 262, 610], [sx * 214, 650], [sx * 196, 700], [sx * 214, 770], [sx * 262, 760]], true)}" fill="${C.skinSh}" filter="url(#${idp}soft)"/>`).join('')}</g>`;
  front += mouthSVG(D.mouth || 'smile', C, IN, OUT);
  if (D.bridge) front += [1, -1].map(sx => `<path d="${cr([[sx * 36, 560], [sx * 40, 620], [sx * 46, 664]])}" fill="none" stroke="${INK}" stroke-width="${IN * 0.9}" stroke-linecap="round" opacity="${D.bridge}"/>`).join('');
  if (D.lids) front += [1, -1].map(sx => `<path d="${cr([[sx * 40, 506], [sx * 118, 486], [sx * 196, 504]])}" fill="none" stroke="${INK}" stroke-width="${IN * 1.1}" stroke-linecap="round" opacity="${D.lids}"/>`).join('');
  if (D.lines) front += D.lines.map(l => `<path d="${cr(l)}" fill="none" stroke="${INK}" stroke-width="${IN}" stroke-linecap="round" opacity=".45"/>`).join('');
  // hair (front)
  if (H.shape) {
    const d = cr(H.shape, true), cid = `${idp}hr`;
    let g = `<clipPath id="${cid}"><path d="${d}"/></clipPath><path d="${d}" fill="${H.col}"/>`;
    g += tex(H.tex || 'crop', cid, [-360, -120, 360, 760], hc, s, H.seed || 5, H.n || 900, H.dir || 0);
    if (H.fade) g += `<g clip-path="url(#${cid})">${[1, -1].map(sx => `<path d="${cr([[sx * 236, H.fadeY || 300], [sx * 340, H.fadeY || 300], [sx * 340, 800], [sx * 236, 800]], true)}" fill="${mixc(H.col, C.skin, H.fade)}" opacity=".9"/>`).join('')}</g>`;
    g += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round"/>`;
    const n = H.shape.length, topIdx = H.outerTo || 42; // outer arc gets the thick outline
    g += `<path d="${cr(H.shape.slice(0, topIdx + 1))}" fill="none" stroke="${INK}" stroke-width="${OUT}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (H.part) g += `<path d="${cr(H.part)}" fill="none" stroke="${shade(H.col, -0.6)}" stroke-width="${IN}" stroke-linecap="round"/>`;
    front += g;
  }

  if (D.glasses) front += glassesSVG(D.glasses, IN, OUT);
  if (D.shadesUp) { // sunglasses pushed up on the head
    const y = D.shadesUp.y || 170;
    for (const sx of [1, -1]) front += `<path d="${cr([[sx * 26, y], [sx * 196, y - 8], [sx * 204, y + 20], [sx * 170, y + 66], [sx * 70, y + 70], [sx * 30, y + 34]], true)}" fill="#2b3038" stroke="#050505" stroke-width="${IN * 1.6}"/><path d="M${sx * 60},${y + 14} l${sx * 80},-6" stroke="#c9d2dc" stroke-width="${IN * 1.3}" opacity=".9" stroke-linecap="round"/>`;
    front += `<path d="M-30,${y + 6} Q0,${y - 6} 30,${y + 6}" fill="none" stroke="${INK}" stroke-width="${IN * 1.6}"/>` + [1, -1].map(sx => `<path d="M${sx * 200},${y} L${sx * 282},${y + 40}" stroke="${INK}" stroke-width="${IN * 1.6}"/>`).join('');
  }
  if (H.sides) front += '<!--sides-->';
  if (D.cap) { // forward baseball cap: crown + brim
    const c = D.cap, crown = mir([[0, -10], [140, 0], [240, 50], [300, 140], [316, 250], [312, 316], [0, 316]]);
    const cid = `${idp}cap`;
    let g = `<clipPath id="${cid}"><path d="${cr(crown, true)}"/></clipPath><path d="${cr(crown, true)}" fill="${c.col}" stroke="${INK}" stroke-width="${OUT}" stroke-linejoin="round"/>`;
    if (c.camo) { const r = rng(4); let bl = ''; for (let i = 0; i < 26; i++) { const x = -320 + r() * 640, y = -20 + r() * 340; bl += `<path d="${cr([[x, y], [x + 40 + r() * 50, y - 10 - r() * 20], [x + 70 + r() * 40, y + 20], [x + 30, y + 30 + r() * 20]], true)}" fill="${c.camo[i % c.camo.length]}" opacity=".9"/>`; } g += `<g clip-path="url(#${cid})">${bl}</g>`; }
    g += `<g clip-path="url(#${cid})"><path d="${cr(mir([[0, -10], [150, 30], [300, 200], [316, 316], [200, 316], [120, 120], [0, 40]]), true)}" fill="#000" opacity=".12"/></g>`;
    g += `<path d="${cr([[0, -8], [0, 316]])}" fill="none" stroke="${INK}" stroke-width="${IN * 0.8}" opacity=".45"/>` + [1, -1].map(sx => `<path d="${cr([[sx * 40, -4], [sx * 150, 120], [sx * 190, 316]])}" fill="none" stroke="${INK}" stroke-width="${IN * 0.8}" opacity=".35"/>`).join('');
    g += `<circle cx="0" cy="-2" r="16" fill="${shade(c.col, -0.2)}" stroke="${INK}" stroke-width="${IN}"/>`;
    if (c.badge) g += `<circle cx="0" cy="${c.badge.y || 190}" r="${c.badge.r || 34}" fill="${c.badge.col}" stroke="${INK}" stroke-width="${IN}"/><circle cx="0" cy="${c.badge.y || 190}" r="${(c.badge.r || 34) * 0.55}" fill="none" stroke="${c.badge.col2 || '#7a5a2a'}" stroke-width="${IN}"/>`;
    const brim = [[-322, 300], [-200, 284], [0, 280], [200, 284], [322, 300], [300, 340], [160, 372], [0, 382], [-160, 372], [-300, 340]];
    g += `<path d="${cr(brim, true)}" fill="${shade(c.col, -0.12)}" stroke="${INK}" stroke-width="${OUT}" stroke-linejoin="round"/><path d="${cr([[-290, 322], [0, 350], [290, 322]])}" fill="none" stroke="${INK}" stroke-width="${IN * 0.8}" opacity=".5"/>`;
    if (c.brimCol) g = g.replace(`fill="${shade(c.col, -0.12)}"`, `fill="${c.brimCol}"`);
    front += g;
  }
  if (H.sides) { let g = ''; const cid = `${idp}hr`; for (const sd of H.sides) g += `<path d="${cr(sd, true)}" fill="${H.col}" stroke="${INK}" stroke-width="${IN}" stroke-linejoin="round"/>` + `<clipPath id="${cid}s${sd[0][0] > 0 ? 1 : 0}"><path d="${cr(sd, true)}"/></clipPath>` + tex(H.sideTex || 'curl', `${cid}s${sd[0][0] > 0 ? 1 : 0}`, [-380, 200, 380, 800], hc, s, 23, 220);
    front = front.replace('<!--sides-->', g);
  }
  front = `<filter id="${idp}soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>` + front;
  const T = (inner) => `<g transform="scale(${f(k * 1e4) / 1e4}) translate(0,${-((D.face || {}).cy || 948)})">${inner}</g>`;
  const head = T(fix(back + p.head.join('') + front));
  const defs = p.defs.filter(d => !/_(bg|halfbg|shirt|blur\d?)"/.test(d)).map(d => d.replace(/(<pattern id="[^"]*_stub" width="60" height="60" patternUnits="userSpaceOnUse")/, `$1 patternTransform="scale(${f(0.5 / s)})"`)).map(fix);
  return { front: head, defs: defs.join(''), C, k };
}
export { hairShape, faceFor };
