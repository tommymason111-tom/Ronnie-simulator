// MONSTER ENERGY cans (owner, 2026-12-06: "make the cans for monster all look like the picture"): a 500 ml can (66 mm
// across, 168 mm tall, centred on y = 0 like every item) turned on a lathe: a domed base on its stand ring, the printed
// body, a necked shoulder, a rolled rim and a recessed silver lid with a real ring-pull (tab, finger hole, rivet, the
// opening's score line). Three of them: the classic (black, green claw), ULTRA BLUE and ULTRA WHITE.
// The label is one picture round the whole can (u = once round, v = base to shoulder, square texels, so nothing is
// stretched), drawn the right way round (nothing mirrored), with nothing crossing the picture's left/right edge (no
// seam), the claw and the name facing +z. (The old can, 2.31.253 and before, had its name at the picture's middle, which
// a cylinder puts at the back: what faced you was the picture's join, sun rays cut off down the middle, three green
// strokes and flowers, squeezed a quarter narrower: from arm's length, thin vertical rainbow stripes.) It's MeshStandard (metallic: quality.js gives it the room reflections).
// Used by the held can (foods.js), the shelves and fridges (levels/stock.js), the party mess (levels/clutter.js) and
// the bedroom floor (room.js). tests/cans.test.mjs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, FONT } from './textures.js';

export const CAN_R = 0.033, CAN_H = 0.168, LABEL_W = 1024, LABEL_H = 800;
const Y0 = -0.084, LB0 = -0.0775, LB1 = 0.0772;      // the label runs from the base's chamfer to the top of the shoulder
const SEG = 40, LW = 1024, LH = 800, STRIP = 32;      // (the picture: LH - STRIP rows of label, STRIP rows of plain metal along the top)

export const CAN_VARIANTS = [
  { id: 'green', flavour: 'THE ORIGINAL', sub: 'ENERGY + TAURINE', bg: '#0b0c0b', grain: 'rgba(255,255,255,0.035)', claw: '#69e021', clawHi: '#a8ff6a', word: '#f2f2f2', word2: '#69e021', ink: '#d8d8d8', band: '#69e021', panel: 'rgba(255,255,255,0.06)' },
  { id: 'blue', flavour: 'ULTRA BLUE', sub: 'ZERO SUGAR', bg: '#1d5fd0', bg2: '#0c3a96', grain: 'rgba(255,255,255,0.05)', claw: '#e9f6ff', clawHi: '#ffffff', word: '#ffffff', word2: '#bfe6ff', ink: '#eaf4ff', band: '#8fd3ff', panel: 'rgba(0,20,60,0.22)' },
  { id: 'white', flavour: 'ULTRA WHITE', sub: 'ZERO SUGAR', bg: '#f3f4f2', bg2: '#d9dcdc', grain: 'rgba(0,0,0,0.035)', claw: '#9ea4aa', clawHi: '#c9ced3', word: '#1b1c1d', word2: '#6f767c', ink: '#2a2b2c', band: '#b9bec3', panel: 'rgba(0,0,0,0.04)' },
];

// a little seeded random, so every can of a kind is the same picture
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// one jagged claw scratch: from (x, top) down to (x + lean, bottom), widest near the top, torn edges, a ragged tip
function scratch(g, x, top, bot, wid, lean, r) {
  const n = 22, L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = top + (bot - top) * t, cx = x + lean * t * t + Math.sin(t * 9 + x) * wid * 0.06;
    const w = wid * (t < 0.08 ? 0.55 + t * 5.6 : Math.pow(1 - (t - 0.08) / 0.92, 0.75)) * (0.82 + r() * 0.36);
    L.push([cx - w / 2 - (r() < 0.25 ? r() * wid * 0.22 : 0), y]); R.push([cx + w / 2 + (r() < 0.25 ? r() * wid * 0.22 : 0), y]);
  }
  g.beginPath(); g.moveTo(L[0][0], L[0][1]);
  for (const p of L) g.lineTo(p[0], p[1]);
  g.lineTo(x + lean + (r() - 0.5) * wid * 0.2, bot + wid * 0.35);
  for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
  g.closePath(); g.fill();
  // splinters flicking off the edges
  for (let k = 0; k < 5; k++) { const t = 0.15 + r() * 0.6, y = top + (bot - top) * t, side = r() < 0.5 ? -1 : 1, cx = x + lean * t * t, w = wid * (1 - t) * 0.5;
    g.beginPath(); g.moveTo(cx + side * w * 0.8, y - wid * 0.25); g.lineTo(cx + side * (w + wid * (0.25 + r() * 0.3)), y + wid * (0.2 + r() * 0.4)); g.lineTo(cx + side * w * 0.8, y + wid * 0.3); g.fill(); }
}
// the claw "M": three long torn scratches, raked down and a little apart, the middle one shorter and higher; the two outer
// ones hook in at the top (the letter's shoulders), like a beast's swipe
function claw(g, cx, top, h, w, v) {
  const r = rng(7), sw = w * 0.17;
  g.save();
  g.shadowColor = v.id === 'green' ? 'rgba(105,224,33,0.5)' : 'rgba(0,0,0,0.22)'; g.shadowBlur = w * 0.05;
  g.fillStyle = v.claw;
  scratch(g, cx - w * 0.33, top + h * 0.03, top + h, sw, -w * 0.05, r);
  scratch(g, cx + w * 0.005, top + h * 0.12, top + h * 0.8, sw * 0.9, w * 0.01, r);
  scratch(g, cx + w * 0.34, top, top + h * 0.96, sw, w * 0.05, r);
  g.shadowBlur = 0;
  // the shoulders: a torn band from each outer scratch's top down and in to the middle one's (the M's diagonals)
  for (const sx of [-1, 1]) { const x0 = cx + sx * w * 0.33, x1 = cx + sx * w * 0.04, y0 = top + h * (sx < 0 ? 0.03 : 0), y1 = top + h * 0.15, n = 8;
    g.beginPath(); for (let k = 0; k <= n; k++) { const t = k / n, wd = sw * (0.55 - 0.25 * t); g.lineTo(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - wd * (0.4 + r() * 0.25)); }
    for (let k = n; k >= 0; k--) { const t = k / n, wd = sw * (0.55 - 0.25 * t); g.lineTo(x0 + (x1 - x0) * t + (r() - 0.5) * sw * 0.15, y0 + (y1 - y0) * t + wd * (0.4 + r() * 0.25)); }
    g.closePath(); g.fill(); }
  // worn print: specks of the ground showing through the claw
  const rs = rng(31); g.fillStyle = v.bg;
  for (let k = 0; k < 140; k++) { const x = cx - w * 0.5 + rs() * w, y = top + rs() * h; g.globalAlpha = 0.5 + rs() * 0.5; g.fillRect(x, y, 1 + rs() * 2.5, 1 + rs() * 2.5); }
  g.globalAlpha = 1; g.restore();
}
// rough out a word's print (the grungy wordmark): specks knocked out across a box, painted back in the ground colour
function grunge(g, x, y, w, h, bg, seed) { const r = rng(seed); g.fillStyle = bg; for (let k = 0; k < w * h / 260; k++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2.5, 1 + r() * 2); } g.globalAlpha = 1; }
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
  t.anisotropy = 8; t.userData.canLabel = v.id;
  return (TEX[v.id] = t);
}
// the picture itself, drawn into any LW x LH canvas (canLabel's is let go of once it's on the chip: tests draw their own)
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
    // a can is about a quarter of the way round each side: the front stays within u 0.39..0.61 (50 mm of the 66 mm can)
    const cx = W * 0.5, FW = W * 0.22;
    claw(g, cx, H * 0.11, H * 0.5, W * 0.2, v);
    word(g, 'MONSTER', cx, H * 0.69, 84, FW, v.word, { italic: true, stroke: v.id === 'white' ? null : 'rgba(0,0,0,0.5)' });
    grunge(g, cx - FW / 2, H * 0.69 - 36, FW, 72, v.id === 'green' ? v.bg : v.bg, 5 + i);
    word(g, 'ENERGY', cx, H * 0.77, 40, W * 0.12, v.word2, { italic: true });
    word(g, v.flavour, cx, H * 0.85, 36, W * 0.2, v.id === 'green' ? v.word2 : v.word, { italic: true });
    word(g, v.sub + '  ·  500ml', cx, H * 0.905, 20, W * 0.19, v.ink, { weight: 700 });
    // RIGHT SIDE (u 0.75): the flavour up the side, big, the strapline beside it
    const up = (s2, x, size, maxW, col, o) => { g.save(); g.translate(x, H * 0.5); g.rotate(-Math.PI / 2); word(g, s2, 0, 0, size, maxW, col, o); g.restore(); };
    up(v.flavour, W * 0.745, 70, H * 0.72, v.id === 'white' ? v.word2 : v.claw, { italic: true });
    up('UNLEASH THE BEAST!', W * 0.81, 24, H * 0.5, v.ink, { italic: true });
    // LEFT SIDE (u 0.27): the name again, small, up the side
    up('MONSTER ENERGY', W * 0.275, 40, H * 0.6, v.word, { italic: true });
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
  return MATS[i] || (MATS[i] = new THREE.MeshStandardMaterial({ map: canLabel(i), metalness: CAN_VARIANTS[i].id === 'white' ? 0.35 : 0.6, roughness: 0.28 }));
}
// a whole can (a Mesh) of variant i, centred like an item
export function energyCan(i = 0) { const m = new THREE.Mesh(canGeo(), canMat(i)); m.userData.canVariant = CAN_VARIANTS[i % CAN_VARIANTS.length].id; return m; }
// a natural mix: mostly the classic, then blue, then white
export const pickVariant = (r = Math.random()) => (r < 0.5 ? 0 : r < 0.8 ? 1 : 2);
