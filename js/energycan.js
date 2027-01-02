// MONSTER ENERGY cans (owner, 2026-12-06: "make the cans for monster all look like the picture"): a 500 ml can (66 mm
// across, 168 mm tall, centred on y = 0 like every item) turned on a lathe: a domed base on its stand ring, the printed
// body, a necked shoulder, a rolled rim and a recessed silver lid with a real ring-pull (tab, finger hole, rivet, the
// opening's score line). Three of them: the classic (black, green claw), JUICED MANGO LOCO (sky blue, orange claw,
// Day-of-the-Dead sides) and ULTRA WHITE (matte white, silver claw).
// The label is one picture round the whole can (u = once round, v = base to shoulder, square texels, so nothing is
// stretched), drawn the right way round (nothing mirrored), with nothing crossing the picture's left/right edge (no
// seam), the claw and the name facing +z. (The old can, 2.31.253 and before, had its name at the picture's middle, which
// a cylinder puts at the back: what faced you was the picture's join, sun rays cut off down the middle, three green
// strokes and flowers, squeezed a quarter narrower: from arm's length, thin vertical rainbow stripes.) It's MeshStandard (metallic: quality.js gives it the room reflections).
// Used by the held can (foods.js), the shelves and fridges (levels/stock.js), the party mess (levels/clutter.js) and
// the bedroom floor (room.js). tests/cans.test.mjs.
import * as THREE from 'three';
import './drysky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, FONT } from './textures.js';

export const CAN_R = 0.033, CAN_H = 0.168, LABEL_W = 1024, LABEL_H = 800;
const Y0 = -0.084, LB0 = -0.0775, LB1 = 0.0772;      // the label runs from the base's chamfer to the top of the shoulder
const SEG = 40, LW = 1024, LH = 800, STRIP = 32;      // (the picture: LH - STRIP rows of label, STRIP rows of plain metal along the top)

export const CAN_VARIANTS = [
  { id: 'green', flavour: 'THE ORIGINAL', sub: 'ENERGY + TAURINE', bg: '#0b0c0b', grain: 'rgba(255,255,255,0.035)', claw: '#5ee01c', clawHi: '#a8ff6a', line: null, word: '#f2f2f2', word2: '#5ee01c', ink: '#d8d8d8', band: '#5ee01c', panel: 'rgba(255,255,255,0.06)', metal: 0.6, rough: 0.28 },
  { id: 'mango', flavour: 'MANGO LOCO', sub: 'ENERGY + JUICE', bg: '#62c3ea', bg2: '#4fb3df', grain: 'rgba(255,255,255,0.05)', claw: '#ffb020', claw2: '#ffd24a', clawHi: '#fff0a0', line: '#3a1c0c', word: '#ffffff', word2: '#ffb020', ink: '#16324a', band: '#ff8a1c', panel: 'rgba(255,255,255,0.28)', metal: 0.5, rough: 0.3 },
  { id: 'white', flavour: 'ULTRA', sub: 'ZERO SUGAR', bg: '#f2f3f1', bg2: '#e2e4e3', grain: 'rgba(0,0,0,0.03)', claw: '#959ba2', clawHi: '#d0d4d8', line: '#8a9097', word: '#5c6268', word2: '#9aa0a6', ink: '#2a2b2c', band: '#c2c7cc', panel: 'rgba(0,0,0,0.04)', metal: 0.15, rough: 0.55 },      // (matte white paint)
];

// a little seeded random, so every can of a kind is the same picture
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// one claw mark of the M: from its top (a slanted cut, xa..xb at ya..yb) down to a long torn point at (xt, yt), its edges
// ragged (little torn teeth pointing down and out), a drip or two running off the point. Returns the outline's points.
function mark(r, top, tip, wid, bulge, bow = 0) {
  const [xa, ya, xb, yb] = top, [xt, yt] = tip, n = 34, L = [], R = [];
  for (let i = 0; i <= n; i++) { const t = i / n, w = (1 - Math.pow(t, 1.6)) * (1 + bulge * Math.sin(t * Math.PI)) * 0.5;
    const cx0 = (xa + xb) / 2 + (xt - (xa + xb) / 2) * t + bow * Math.sin(t * Math.PI), cy = (ya + yb) / 2 + (yt - (ya + yb) / 2) * t, ww = wid * w;
    const tear = () => (r() < 0.45 ? r() * wid * 0.2 * (1 - t * 0.7) : 0), dy = (i % 2 ? wid * 0.09 : -wid * 0.02);      // (torn teeth both sides)
    L.push([cx0 - ww - tear(), cy + (t === 0 ? ya - (ya + yb) / 2 : dy)]); R.push([cx0 + ww + tear(), cy + (t === 0 ? yb - (ya + yb) / 2 : -dy)]); }
  return { pts: [...L, [xt, yt], ...R.reverse()], tipX: xt, tipY: yt };
}
function path(g, pts) { g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }
// THE CLAW M (drawn here, not copied: three torn claw marks in the M's shape): the left one tallest, its top hooked out
// to the left; the middle one shorter, hung between them; the right one leaning out, its top flared. Long ragged points
// with drips; an outline (the Mango Loco's dark brown, the Ultra's grey) or a green glow (the classic).
function claw(g, cx, top, h, w, v) {
  const r = rng(7), sw = w * 0.27;
  const M = [
    mark(r, [cx - w * 0.5, top + h * 0.12, cx - w * 0.22, top + h * 0.1], [cx - w * 0.33, top + h], sw, 0.1, -w * 0.05),
    mark(r, [cx - w * 0.13, top + h * 0.15, cx + w * 0.13, top + h * 0.15], [cx + w * 0.01, top + h * 0.76], sw * 0.88, 0.08, w * 0.01),
    mark(r, [cx + w * 0.22, top + h * 0.1, cx + w * 0.5, top + h * 0.12], [cx + w * 0.35, top + h * 0.97], sw, 0.12, w * 0.05)];
  const drips = M.flatMap((m, k) => [[m.tipX + (k - 1) * 3, m.tipY - h * 0.08, h * (0.06 + r() * 0.05)], [m.tipX + sw * 0.18, m.tipY - h * 0.25, h * (0.04 + r() * 0.04)]]);
  const fillAll = (col, grow) => { g.fillStyle = col; g.strokeStyle = col; g.lineJoin = 'round';
    for (const m of M) { path(g, m.pts); g.fill(); if (grow) { g.lineWidth = grow; g.stroke(); } }
    // the M's shoulders: the outer marks hook over at the top into two torn peaks that join the middle mark, so the
    // three read as one letter (each arch: a curved band, thick at the outer mark, thinning to the middle one)
    for (const sd of [-1, 1]) { const o = M[sd < 0 ? 0 : 2], last = (m) => m.pts[m.pts.length - 1];
      const A = sd < 0 ? last(o) : o.pts[0], B = sd < 0 ? M[1].pts[0] : last(M[1]), O = sd < 0 ? o.pts[0] : last(o);
      const P = [(A[0] + B[0]) / 2, Math.min(A[1], B[1]) - h * 0.07], th = sw * 0.42, n = 10, pt = (t) => { const u = 1 - t; return [u * u * A[0] + 2 * u * t * P[0] + t * t * B[0], u * u * A[1] + 2 * u * t * P[1] + t * t * B[1]]; };
      g.beginPath(); g.moveTo(O[0], O[1] + h * 0.02); g.quadraticCurveTo(O[0] - sd * sw * 0.1, A[1] - h * 0.06, A[0] - sd * sw * 0.2, A[1] - h * 0.045);      // (the outer mark's top, hooked over)
      for (let k = 0; k <= n; k++) { const [x, y] = pt(k / n); g.lineTo(x, y - h * 0.04 + (k % 2 ? -sw * 0.06 : 0)); }
      for (let k = n; k >= 0; k--) { const [x, y] = pt(k / n); g.lineTo(x, y - h * 0.04 + th + (k % 2 ? sw * 0.05 : 0)); }
      g.lineTo(A[0] + sd * sw * 0.3, A[1] + h * 0.06); g.closePath(); g.fill(); if (grow) g.stroke(); }
    for (const [x, y, l] of drips) { g.lineWidth = Math.max(3, sw * 0.08) + (grow || 0); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y + l); g.stroke(); g.beginPath(); g.arc(x + 1, y + l, sw * 0.07 + (grow || 0) / 2, 0, 7); g.fill(); } };
  g.save();
  if (v.line) fillAll(v.line, Math.max(6, w * 0.03));      // (the outline: everything once, fatter, in the line colour)
  else { g.shadowColor = 'rgba(94,224,28,0.55)'; g.shadowBlur = w * 0.05; }
  let fill = v.claw; if (v.claw2) { fill = g.createLinearGradient(0, top, 0, top + h); fill.addColorStop(0, v.claw2); fill.addColorStop(0.6, v.claw); fill.addColorStop(1, '#ff7a10'); }
  fillAll(fill, 0); g.shadowBlur = 0;
  // the print's sheen down the left of each mark, and worn specks
  g.globalAlpha = 0.3; g.fillStyle = v.clawHi; for (const m of M) { const k = m.pts.length / 2 | 0; g.beginPath(); for (let j = 2; j < k - 6; j++) g.lineTo(m.pts[j][0] + sw * 0.12, m.pts[j][1]); for (let j = k - 7; j >= 2; j--) g.lineTo(m.pts[j][0] + sw * 0.24, m.pts[j][1]); g.fill(); }
  const rs = rng(31); g.fillStyle = v.bg; for (let k = 0; k < 160; k++) { g.globalAlpha = 0.4 + rs() * 0.5; g.fillRect(cx - w * 0.5 + rs() * w, top + rs() * h, 1 + rs() * 2.5, 1 + rs() * 2.5); }
  g.globalAlpha = 1; g.restore();
}
// THE WORDMARK: MONSTER in tall narrow letters, roughed up, the O drawn as a ring speared top to bottom with a little
// fork on top (the brand's trident O)
const NARROW = '"Arial Narrow", "Roboto Condensed", "Helvetica Neue", Arial, sans-serif';
function wordmark(g, cx, cy, w, h, col, line, bg, seed) {
  const L = ['M', 'O', 'N', 'S', 'T', 'E', 'R'], gap = w * 0.012, lw = (w - gap * 6) / 7;
  g.save(); g.font = `700 ${h}px ${NARROW}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  L.forEach((c, k) => { const x = cx - w / 2 + lw / 2 + k * (lw + gap);
    if (c === 'O') { const rx = lw * 0.36, ry = h * 0.34, t = Math.max(3, lw * 0.13);
      const draw = (col2, extra) => { g.strokeStyle = col2; g.lineWidth = t + extra; g.beginPath(); g.ellipse(x, cy, rx, ry, 0, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(x, cy - h * 0.56); g.lineTo(x, cy + h * 0.5); g.stroke();
        g.beginPath(); g.moveTo(x - rx * 0.85, cy - h * 0.52); g.quadraticCurveTo(x - rx * 0.7, cy - h * 0.3, x, cy - h * 0.3); g.quadraticCurveTo(x + rx * 0.7, cy - h * 0.3, x + rx * 0.85, cy - h * 0.52); g.stroke(); };
      if (line) draw(line, h * 0.1); draw(col, 0); return; }
    const m = g.measureText(c).width, sx = lw / m; g.save(); g.translate(x, cy); g.scale(sx, 1);
    if (line) { g.strokeStyle = line; g.lineWidth = h * 0.1 / sx; g.strokeText(c, 0, 0); }
    g.fillStyle = col; g.fillText(c, 0, 0); g.restore(); });
  g.restore(); grunge(g, cx - w / 2, cy - h / 2, w, h, bg, seed);
}
// the Mango Loco's sides: Day-of-the-Dead figures (a skeleton in a flowered dress, a sugar skull), marigolds and swirls,
// drawn here in the game's own flat style
function deadSide(g, x, H, flip, seed) {
  const r = rng(seed), ink = '#2a1a10';
  const flower = (fx, fy, s, c) => { g.fillStyle = c; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.ellipse(fx + Math.cos(a) * s * 0.55, fy + Math.sin(a) * s * 0.55, s * 0.42, s * 0.22, a, 0, 7); g.fill(); } g.fillStyle = '#ffe35a'; g.beginPath(); g.arc(fx, fy, s * 0.28, 0, 7); g.fill(); };
  const swirl = (sx, sy, s) => { g.strokeStyle = ink; g.lineWidth = 2.5; g.beginPath(); for (let t = 0; t < 12; t += 0.2) g.lineTo(sx + Math.cos(t) * s * t / 12 * (flip ? -1 : 1), sy + Math.sin(t) * s * t / 12); g.stroke(); };
  // the sugar skull
  const sk = (sx, sy, s) => { g.fillStyle = '#fbf6ea'; g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.ellipse(sx, sy, s * 0.5, s * 0.56, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(sx, sy + s * 0.5, s * 0.3, s * 0.18, 0, 0, Math.PI); g.fill(); g.stroke();
    for (const ex of [-1, 1]) { g.fillStyle = ink; g.beginPath(); g.ellipse(sx + ex * s * 0.2, sy, s * 0.15, s * 0.17, 0, 0, 7); g.fill(); g.fillStyle = ex < 0 ? '#e8423c' : '#2fa7c9'; g.beginPath(); g.arc(sx + ex * s * 0.2, sy, s * 0.06, 0, 7); g.fill(); }
    g.fillStyle = ink; g.beginPath(); g.moveTo(sx, sy + s * 0.14); g.lineTo(sx - s * 0.06, sy + s * 0.26); g.lineTo(sx + s * 0.06, sy + s * 0.26); g.fill();
    for (let k = -2; k <= 2; k++) g.fillRect(sx + k * s * 0.08 - 1, sy + s * 0.38, 2, s * 0.14);
    flower(sx, sy - s * 0.32, s * 0.16, '#e8423c'); };
  // the skeleton lady: skull, ribs, a flowered skirt, bony arms
  const top = H * 0.16; sk(x, top, 70);
  g.strokeStyle = '#fbf6ea'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, top + 42); g.lineTo(x, top + 140); g.stroke();
  for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x - 26 + k * 2, top + 60 + k * 18); g.quadraticCurveTo(x, top + 70 + k * 18, x + 26 - k * 2, top + 60 + k * 18); g.stroke(); }
  for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x + sd * 22, top + 58); g.lineTo(x + sd * 46, top + 120); g.lineTo(x + sd * (sd === (flip ? 1 : -1) ? 30 : 60), top + 170); g.stroke(); }
  const sk2 = g.createLinearGradient(0, top + 140, 0, top + 330); sk2.addColorStop(0, '#e8562c'); sk2.addColorStop(1, '#b8281c'); g.fillStyle = sk2; g.strokeStyle = ink; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x - 26, top + 140); g.lineTo(x + 26, top + 140); g.lineTo(x + 62, top + 330); g.quadraticCurveTo(x, top + 345, x - 62, top + 330); g.closePath(); g.fill(); g.stroke();
  for (let k = 0; k < 7; k++) flower(x - 40 + r() * 80, top + 175 + r() * 140, 11 + r() * 5, ['#ffd23a', '#ff7a2a', '#ffffff', '#ff4f8a'][k % 4]);
  g.strokeStyle = '#fbf6ea'; g.lineWidth = 6; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x + sd * 18, top + 335); g.lineTo(x + sd * 22, top + 400); g.lineTo(x + sd * 34, top + 404); g.stroke(); }
  // a second sugar skull lower down, marigolds and swirls round it all
  sk(x + (flip ? -8 : 8), H * 0.78, 54);
  for (let k = 0; k < 9; k++) flower(x - 70 + r() * 140, H * (0.06 + r() * 0.9), 10 + r() * 8, ['#ff8a1c', '#ffd23a', '#e8423c'][k % 3]);
  for (let k = 0; k < 6; k++) swirl(x - 60 + r() * 120, H * (0.1 + r() * 0.8), 26 + r() * 14);
}
// rough out a word's print (the grungy wordmark): specks knocked out across a box, painted back in the ground colour
function grunge(g, x, y, w, h, bg, seed) { const r = rng(seed); g.fillStyle = bg; for (let k = 0; k < w * h / 260; k++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2.5, 1 + r() * 2); } g.globalAlpha = 1; }
// a marigold dot and the little red heart (ENERGY (heart) JUICE)
function flowerDot(g, x, y, s) { g.fillStyle = '#e8423c'; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.arc(x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s * 0.5, s * 0.4, 0, 7); g.fill(); } g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(x, y, s * 0.3, 0, 7); g.fill(); }
function heart(g, x, y, s) { g.fillStyle = '#d8232a'; g.strokeStyle = '#16324a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); g.fill(); g.stroke(); }
// text squashed to fit a width (never wider, never cut)
function word(g, s, x, y, size, maxW, col, { weight = 900, font = FONT, align = 'center', italic = false, stroke = null } = {}) {
  g.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle';
  const m = g.measureText(s).width, k = Math.min(1, maxW / m);
  g.save(); g.translate(x, y); g.scale(k, 1);
  if (stroke) { g.lineWidth = size * 0.12; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, 0, 0); }
  g.fillStyle = col; g.fillText(s, 0, 0); g.restore();
}

const TEX = {};
// the label: W = once round the can (2 pi r = 207 mm), H = the printed height (155 mm), so 4.95 px a mm both ways
export function canLabel(i) {
  const v = CAN_VARIANTS[i % CAN_VARIANTS.length];
  if (TEX[v.id]) return TEX[v.id];
  const t = canvasTex(LW, LH, (g) => drawLabel(g, i));
  t.anisotropy = 8; t.userData.canLabel = v.id; t.userData.keepCPU = true;      // (keepCPU: the title's Ronnie holds cans too, drawn by its own renderer after a game)
  return (TEX[v.id] = t);
}
// the picture itself, drawn into any LW x LH canvas (tests draw their own)
export function drawLabel(g, i) {
  const v = CAN_VARIANTS[i % CAN_VARIANTS.length], W = LW, H = LH - STRIP;
  {
    // the metal strip along the top (the lid, rim and base: silver; the tab: a touch darker; the opening's score line)
    const sv = g.createLinearGradient(0, 0, LW, 0); sv.addColorStop(0, '#c9ced3'); sv.addColorStop(0.6, '#d9dde1'); g.fillStyle = sv; g.fillRect(0, 0, LW * 0.6, STRIP);
    g.fillStyle = '#b9bfc5'; g.fillRect(LW * 0.6, 0, LW * 0.2, STRIP); g.fillStyle = '#6d7277'; g.fillRect(LW * 0.8, 0, LW * 0.2, STRIP);
    g.translate(0, STRIP); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    // the ground: flat colour (or a soft fade top to bottom), a fine brushed grain that doesn't change across the edge
    if (v.bg2) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, v.bg2); gr.addColorStop(0.25, v.bg); gr.addColorStop(0.8, v.bg); gr.addColorStop(1, v.bg2); g.fillStyle = gr; } else g.fillStyle = v.bg;
    g.fillRect(0, 0, W, H);
    const r = rng(11 + i); g.fillStyle = v.grain; for (let k = 0; k < 900; k++) g.fillRect(r() * W, r() * H, 1, 6 + r() * 30);
    // the shoulder (top 7%) and the foot (bottom 3%): a band of the trim colour, as printed cans have
    g.fillStyle = v.id === 'green' ? '#151715' : v.bg2 || v.bg; g.fillRect(0, 0, W, H * 0.07); g.fillStyle = v.band; g.fillRect(0, H * 0.07, W, 3); g.fillRect(0, H * 0.965, W, 2);
    // FRONT (u 0.5, the middle of the picture, facing +z): the claw, the name under it, the flavour. The face you see of
    // a can is about a quarter of the way round each side: the front stays within u 0.38..0.62 (50 mm of the 66 mm can)
    const cx = W * 0.5, FW = W * 0.22, up = (s2, x, size, maxW, col, o) => { g.save(); g.translate(x, H * 0.5); g.rotate(-Math.PI / 2); word(g, s2, 0, 0, size, maxW, col, o); g.restore(); };
    if (v.id === 'mango') {      // JUICED MANGO LOCO: the name across the top, the orange claw, JUICED, MONSTER, ENERGY (heart) JUICE
      deadSide(g, W * 0.3, H, false, 41); deadSide(g, W * 0.7, H, true, 43);
      flowerDot(g, cx - FW * 0.55, H * 0.1, 12); word(g, 'MANGO LOCO', cx, H * 0.1, 46, FW * 0.95, '#16324a', { italic: true });
      claw(g, cx, H * 0.17, H * 0.47, W * 0.21, v);
      word(g, 'JUICED', cx, H * 0.715, 92, FW, v.claw2, { stroke: v.line });
      wordmark(g, cx, H * 0.8, FW * 0.98, 60, v.word, '#16324a', v.bg, 9);
      word(g, 'ENERGY', cx - FW * 0.25, H * 0.875, 30, FW * 0.38, v.word, { stroke: '#16324a', font: NARROW, weight: 700 });
      word(g, 'JUICE', cx + FW * 0.27, H * 0.875, 30, FW * 0.34, v.word, { stroke: '#16324a', font: NARROW, weight: 700 });
      heart(g, cx + 2, H * 0.875, 15);
      word(g, '500ml', cx, H * 0.935, 18, FW * 0.3, '#16324a', { weight: 700, font: 'Arial, sans-serif' });
    } else {
      claw(g, cx, H * 0.1, H * 0.52, W * 0.21, v);
      wordmark(g, cx, H * 0.715, FW, 78, v.word, v.id === 'white' ? null : null, v.bg, 5 + i);
      if (v.id === 'green') { word(g, 'E N E R G Y', cx, H * 0.8, 34, FW * 0.75, v.word2, { font: NARROW, weight: 700 }); word(g, v.sub + '  ·  500ml', cx, H * 0.9, 20, W * 0.19, v.ink, { weight: 700 }); }
      else { word(g, 'ULTRA', cx, H * 0.815, 64, FW * 0.7, v.word2, { font: NARROW, weight: 300 }); word(g, 'ZERO SUGAR  ·  500ml', cx, H * 0.9, 20, W * 0.19, v.ink, { weight: 700, font: NARROW }); }
      // SIDES (u 0.27, u 0.75): the flavour up one side, the name and the strapline up the other
      up(v.id === 'white' ? 'ULTRA · ZERO SUGAR' : v.flavour, W * 0.745, 64, H * 0.72, v.id === 'white' ? v.word2 : v.claw, { font: NARROW, weight: 700 });
      up('UNLEASH THE BEAST!', W * 0.81, 24, H * 0.5, v.ink, { italic: true });
      up('MONSTER ENERGY', W * 0.275, 40, H * 0.6, v.word, { font: NARROW, weight: 700 });
    }
    // BACK (u 0.04..0.22, clear of the picture's edge so nothing crosses the seam): the small print, a nutrition table, the barcode
    const px = W * 0.035, pw = W * 0.19, pc = px + pw / 2;
    g.fillStyle = v.panel; g.fillRect(px - 8, H * 0.11, pw + 16, H * 0.82);
    word(g, 'MONSTER ENERGY', pc, H * 0.145, 26, pw, v.word, { italic: true });
    word(g, v.flavour + ' · ENERGY DRINK', pc, H * 0.185, 15, pw, v.ink, { weight: 700 });
    const z = v.sub === 'ZERO SUGAR', rows = [['NUTRITION', 'per 100ml'], ['Energy', z ? '3kcal' : '47kcal'], ['Fat', '0g'], ['Carbohydrate', z ? '0.9g' : '11g'], ['of which sugars', z ? '0g' : '11g'], ['Protein', '0g'], ['Salt', '0.19g'], ['Caffeine', '32mg'], ['Taurine', '400mg']];
    g.strokeStyle = v.ink; g.globalAlpha = 0.8; g.lineWidth = 1.5; g.strokeRect(px, H * 0.215, pw, rows.length * 24 + 6); g.globalAlpha = 1;
    rows.forEach(([a, b], k) => { const y = H * 0.215 + 15 + k * 24; g.font = `${k ? 600 : 900} 15px Arial, sans-serif`; g.fillStyle = v.ink; g.textBaseline = 'middle';
      g.textAlign = 'left'; g.fillText(a, px + 7, y); g.textAlign = 'right'; g.fillText(b, px + pw - 7, y);
      if (k < rows.length - 1) { g.globalAlpha = 0.35; g.fillRect(px + 4, y + 12, pw - 8, 1); g.globalAlpha = 1; } });
    ['HIGH CAFFEINE CONTENT.', 'Not recommended for children,', 'pregnant or breast-feeding women.', 'Max 1 can a day. (Ronnie: 14.)', 'Serve chilled. Best before: see base.']
      .forEach((s2, k) => word(g, s2, pc, H * 0.53 + k * 18, 14, pw - 6, v.ink, { weight: k ? 600 : 800, font: 'Arial, sans-serif' }));
    // the barcode, on its white patch
    const bx = px + pw * 0.15, by = H * 0.68, bw = pw * 0.7, bh = H * 0.08;
    g.fillStyle = '#fff'; g.fillRect(bx - 6, by - 6, bw + 12, bh + 24); g.fillStyle = '#111'; const rb = rng(97 + i);
    for (let x = bx; x < bx + bw - 2;) { const w = rb() < 0.55 ? 1.6 : 3.2; g.fillRect(x, by, w, bh); x += w + (rb() < 0.5 ? 1.6 : 3.2); }
    g.font = '600 12px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('5 060337 50' + (2 + i) + '04' + (7 - i), bx + bw / 2, by + bh + 10);
    // the recycling loop and the 500ml e
    g.strokeStyle = v.ink; g.lineWidth = 2; g.beginPath(); g.arc(px + 18, H * 0.88, 9, 0.4, 5.6); g.stroke();
    g.font = '700 15px Arial, sans-serif'; g.textAlign = 'right'; g.fillStyle = v.ink; g.fillText('500ml ℮', px + pw, H * 0.88);
  }
}

// ---- the shape: one geometry, one material a can (so a shelf of them is one instanced draw) ----
// The metal (base, neck, rim, lid, ring-pull) takes its colour from the strip along the top of the picture (STRIP rows:
// lid silver, tab silver, the score line's shadow), the label from the rest.
const V2 = (r, y) => new THREE.Vector2(r, y);
function lathe(pts, seg = SEG) { const g = new THREE.LatheGeometry(pts.map(([r, y]) => V2(r, y)), seg); g.rotateY(Math.PI); return g; }      // (turned half round: u = 0.5, the label's front, faces +z)
const flat = (g) => (g.index ? g.toNonIndexed() : g);
const paint = (g, u) => { const uv = g.attributes.uv || g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)).attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, u, 1 - STRIP / LH / 2); return g; };
const GEO = {};
// seg: facets round (40 in the hand, fewer on a shelf); lo: 0 the full one, 1 a shelf's (the rim and base simpler, the
// ring-pull rounder in fewer steps), 2 the far-away one (no ring-pull, no score line)
function buildGeo(seg, lo) {
  // the printed part: straight body, then the shoulder curving in to the neck. v = height up the label (texels stay square)
  const body = lathe([[0.0318, LB0], [CAN_R, LB0 + 0.0022], [CAN_R, 0.062], [0.0327, 0.066], [0.0318, 0.0695], [0.0303, 0.0735], [0.029, LB1]], seg);
  const uv = body.attributes.uv, pos = body.attributes.position, k0 = (LH - STRIP) / LH;
  for (let k = 0; k < uv.count; k++) uv.setY(k, Math.min(1, Math.max(0, (pos.getY(k) - LB0) / (LB1 - LB0))) * k0);
  // the base: the dome pushed up inside the stand ring, then the chamfer out to the body
  const base = lathe([[0, -0.0745], [0.012, -0.0752], [0.02, -0.0775], [0.0245, -0.0822], [0.0262, Y0], [0.0282, -0.0836], [0.0305, -0.0808], [0.0318, LB0]].filter((p, k) => !lo || k !== 1 && k !== 3), seg);
  // the neck, the rolled rim (a bead turned over), the countersink and the lid's flat panel
  const top = lathe([[0.029, LB1], [0.0284, 0.079], [0.0287, 0.0806], [0.0294, 0.0818], [0.0296, 0.0829], [0.029, 0.0838], [0.0281, 0.0836], [0.0276, 0.0824], [0.0274, 0.0806], [0.0262, 0.0799], [0.025, 0.0803], [0, 0.0806]].filter((p, k) => !lo || ![1, 3, 5, 7, 9].includes(k)), seg);
  // the ring-pull: a flat tab (rounded, the finger hole at the back, a slot by the rivet, the nose over the opening)
  const tabS = new THREE.Shape(); { const L = 0.0105, Wd = 0.0062; tabS.moveTo(-Wd, -L); tabS.lineTo(Wd, -L); tabS.quadraticCurveTo(Wd + 0.002, -L, Wd + 0.002, -L + 0.004);
    tabS.lineTo(Wd + 0.0005, L - 0.003); tabS.quadraticCurveTo(Wd, L, 0, L + 0.0004); tabS.quadraticCurveTo(-Wd, L, -Wd - 0.0005, L - 0.003); tabS.lineTo(-Wd - 0.002, -L + 0.004); tabS.quadraticCurveTo(-Wd - 0.002, -L, -Wd, -L);
    const hole = new THREE.Path(); hole.absellipse(0, -0.0045, 0.0042, 0.0033, 0, Math.PI * 2, true); tabS.holes.push(hole);
    const slot = new THREE.Path(); slot.absellipse(0, 0.0035, 0.0022, 0.0009, 0, Math.PI * 2, true); tabS.holes.push(slot); }
  const tab = new THREE.ExtrudeGeometry(tabS, { depth: 0.0006, bevelEnabled: true, bevelThickness: 0.0002, bevelSize: 0.0003, bevelSegments: 1, curveSegments: lo ? 3 : 10 });
  tab.rotateX(-Math.PI / 2); tab.translate(0, 0.0809, 0.0035);      // (turned flat: its finger hole towards +z, the nose over the opening towards -z)
  const rivet = new THREE.CylinderGeometry(0.0016, 0.0019, 0.0009, lo ? 6 : 12).translate(0, 0.0811, 0);      // (through the slot: the tab's hinge)
  // the opening: a teardrop pressed into the lid in front of the rivet (a thin outline, darker)
  const tear = new THREE.Shape(); tear.moveTo(0, 0.0045); tear.bezierCurveTo(0.0105, 0.0055, 0.0112, 0.0185, 0, 0.0205); tear.bezierCurveTo(-0.0112, 0.0185, -0.0105, 0.0055, 0, 0.0045);
  const inner = new THREE.Path(); inner.moveTo(0, 0.0053); inner.bezierCurveTo(-0.0097, 0.0062, -0.0104, 0.0179, 0, 0.0197); inner.bezierCurveTo(0.0104, 0.0179, 0.0097, 0.0062, 0, 0.0053); tear.holes.push(inner);
  const score = new THREE.ShapeGeometry(tear, lo ? 5 : 12); score.rotateX(-Math.PI / 2); score.translate(0, 0.08075, 0);
  const parts = [body, paint(base, 0.3), paint(top, 0.3), ...(lo > 1 ? [] : [paint(tab, 0.7), paint(rivet, 0.7), paint(score, 0.9)])].map(flat);
  for (const g of parts) for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
  const g = mergeGeometries(parts); g.computeBoundingSphere(); g.computeBoundingBox(); g.userData.keepCPU = true;
  return g;
}
// the can's shape: centred on y = 0 (an item), or standing on y = 0 (a shelf, the floor); seg facets round and lo (above):
// (40, 0) the one in your hand (2700 triangles), (16, 1) on a shelf or the floor (~800), (8, 2) a shelf far off (~150)
export function canGeo(stand = false, seg = SEG, lo = 0) {
  const k = seg + '/' + lo;
  if (!GEO[k]) { const c = buildGeo(seg, lo), s = c.clone().translate(0, -Y0, 0); s.computeBoundingSphere(); s.computeBoundingBox(); s.userData.keepCPU = true; GEO[k] = { c, s }; }
  return stand ? GEO[k].s : GEO[k].c;
}
const MATS = [];
// its material: metallic print (the white one a painted can, a little less like bare metal)
export function canMat(i) {
  i = ((i | 0) % CAN_VARIANTS.length + CAN_VARIANTS.length) % CAN_VARIANTS.length;
  return MATS[i] || (MATS[i] = new THREE.MeshStandardMaterial({ map: canLabel(i), metalness: CAN_VARIANTS[i].metal, roughness: CAN_VARIANTS[i].rough }));
}
// a whole can (a Mesh) of variant i, centred like an item
export function energyCan(i = 0) { const m = new THREE.Mesh(canGeo(), canMat(i)); m.userData.canVariant = CAN_VARIANTS[i % CAN_VARIANTS.length].id; return m; }
// a natural mix: mostly the classic, then blue, then white
export const pickVariant = (r = Math.random()) => (r < 0.5 ? 0 : r < 0.8 ? 1 : 2);
