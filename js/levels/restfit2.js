// LA GRANDE PORTION, BACK OF HOUSE AND BAR (docs/maps/restaurant_overhaul.md): the kitchen as a real one works (goods
// in, the dry store and the fridges, cold prep, the hot line under its canopy, the pass, the wash-up by the doors, a
// hand-wash basin, the fire point and the fire exit), the wine bar as a real one works (the customers' counter with the
// staff's underbar behind it, a working aisle, the back bar: fridges, glass washer, the till, the coffee machine,
// spirits on glass shelves in front of a mirror, wine racked above), the waiter's station, and the floors and finishes:
// herringbone parquet, the foyer's marble, quarry tiles and white tiles in the kitchen, the dining room's claret carpet.
// Everything is surface.js parts merged into the level's furniture (no new materials); restaurant.js says where.
// Local frames as gardenfit's put(): x along, y up, -z the front (toward the room), turned by ry.
import * as THREE from './three.js'; import { onReseed } from './standin.js';
import { sp, bev, turned, cushion, WOOD, FABRIC, METAL, GLAZE, PAINT, STONE, LEATHER } from './surface.js';
import { put, rodG, ring, shade, framedFront } from './gardenfit.js';
import { RC, ghost, rectSweep, keepOut } from './restfit.js';
import { canvasTex, canvasGone } from '../textures.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), X1 = V3(1, 0, 0), Z1 = V3(0, 0, 1);
const SS = 0xc4c8ce, SS2 = 0xd6dade, SSD = 0x8c9198, BL = 0x18181a;      // (stainless: panels, tops, the darker trim; black)
const o5 = { gloss: 0.55, grain: UP }, oT = { gloss: 0.7, grain: X1 };
let R = 11; onReseed(() => { R = 11; }); const rnd = () => (R = (R * 16807) % 2147483647) / 2147483647;
const once = (f) => { let t = null; return () => (t && !canvasGone(t)) ? t : (t = f()); };      // (canvasGone: let go of in an earlier game on this page: drawn again, 2.31.277)

// ---------------------------------------------------------------------------------------------------- floors and finishes
// herringbone parquet (oak blocks four times as long as they're wide, laid in a zigzag at 45 degrees to the walls, the
// zigzag running along the room; each block its own tone, grain along it, a fine dark joint). In the blocks' own frame
// they sit at a(1,1) + b(4,-4) block widths; turned 45 degrees that repeats every 8 x root 2 widths along both edges of
// the picture (a + 8, b - 2), so the picture is that square and no two blocks in it share a tone
export const parquetTex = once(() => canvasTex(512, 512, (g, w) => {
  const U = w / (8 * Math.SQRT2), tone = (i) => { R = 97 + i * 131; rnd(); const l = 0.27 + rnd() * 0.12, hh = 24 + rnd() * 8; return [hh, 44 + rnd() * 10, l * 100]; };
  const block = (x0, y0, bw, bh, along, seed) => {
    const [h, s, l] = tone(seed); g.fillStyle = `hsl(${h},${s}%,${l}%)`; g.fillRect(x0, y0, bw, bh);
    R = 311 + seed * 7; for (let i = 0; i < 9; i++) { const t = rnd(); g.fillStyle = `rgba(${rnd() > 0.5 ? '60,30,10' : '255,225,170'},${0.05 + rnd() * 0.08})`;
      if (along === 'x') g.fillRect(x0, y0 + t * bh, bw, 0.6 + rnd() * 1.1); else g.fillRect(x0 + t * bw, y0, 0.6 + rnd() * 1.1, bh); }
    for (let i = 0; i < 2; i++) { g.fillStyle = 'rgba(70,35,12,0.18)'; g.beginPath(); g.ellipse(x0 + rnd() * bw, y0 + rnd() * bh, along === 'x' ? 5 : 1.2, along === 'x' ? 1.2 : 5, 0, 0, 7); g.fill(); }
    const gr = along === 'x' ? g.createLinearGradient(0, y0, 0, y0 + bh) : g.createLinearGradient(x0, 0, x0 + bw, 0); gr.addColorStop(0, 'rgba(255,240,210,0.10)'); gr.addColorStop(1, 'rgba(40,20,5,0.12)'); g.fillStyle = gr; g.fillRect(x0, y0, bw, bh);
    g.strokeStyle = 'rgba(30,14,4,0.75)'; g.lineWidth = 1.2; g.strokeRect(x0 + 0.5, y0 + 0.5, bw - 1, bh - 1);
  };
  g.fillStyle = '#2a170a'; g.fillRect(0, 0, w, w);
  const S = Math.SQRT1_2; g.setTransform(S, -S, S, S, 0, 0);      // (the blocks' frame, turned 45 degrees: a(1,1) runs along the picture)
  for (let a = -6; a <= 14; a++) for (let b = -4; b <= 3; b++) {
    const cx = a * w / 8, cy = -b * w / 2; if (cx < -0.6 * w || cx > 1.6 * w || cy < -0.6 * w || cy > 1.6 * w) continue;
    const ox = (a + 4 * b) * U, oy = (a - 4 * b) * U, cls = ((a % 8) + 8) % 8 + 8 * (((b % 2) + 2) % 2);
    block(ox, oy, U, 4 * U, 'y', cls); block(ox + U, oy, 4 * U, U, 'x', cls + 16);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}));
// the foyer's black and white marble, laid square (two by two 0.4m slabs in the picture), each slab veined
export const marbleTex = once(() => canvasTex(512, 512, (g, w) => {
  const S = w / 2;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x0 = i * S, y0 = j * S, black = (i + j) % 2 === 1; R = 41 + i * 7 + j * 13;
    g.save(); g.beginPath(); g.rect(x0, y0, S, S); g.clip();
    const gr = g.createLinearGradient(x0, y0, x0 + S, y0 + S); gr.addColorStop(0, black ? '#1c1a1a' : '#ece8e0'); gr.addColorStop(1, black ? '#100f10' : '#dcd6cc'); g.fillStyle = gr; g.fillRect(x0, y0, S, S);
    for (let k = 0; k < 7; k++) { let x = x0 + rnd() * S, y = y0 + rnd() * S, a = rnd() * 6.3; g.strokeStyle = black ? `rgba(220,215,205,${0.12 + rnd() * 0.25})` : `rgba(120,115,110,${0.15 + rnd() * 0.3})`; g.lineWidth = 0.6 + rnd() * 1.8; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 14; s++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 18; y += Math.sin(a) * 18; g.lineTo(x, y); } g.stroke(); }
    for (let k = 0; k < 300; k++) { g.fillStyle = black ? `rgba(255,255,255,${rnd() * 0.06})` : `rgba(90,80,70,${rnd() * 0.06})`; g.fillRect(x0 + rnd() * S, y0 + rnd() * S, 2, 2); }
    g.restore(); g.strokeStyle = 'rgba(120,112,100,0.8)'; g.lineWidth = 2; g.strokeRect(x0 + 1, y0 + 1, S - 2, S - 2);
  }
}));
// red quarry tiles (150mm, dark grout, a little worn), the kitchen floor
export const quarryTex = once(() => canvasTex(256, 256, (g, w) => {
  const n = 4, S = w / n; g.fillStyle = '#3a2a22'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { R = 5 + i * 17 + j * 29; const l = 30 + rnd() * 8, hh = 12 + rnd() * 6;
    g.fillStyle = `hsl(${hh},52%,${l}%)`; g.fillRect(i * S + 1.5, j * S + 1.5, S - 3, S - 3);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '0,0,0' : '255,200,170'},${rnd() * 0.08})`; g.fillRect(i * S + 2 + rnd() * (S - 4), j * S + 2 + rnd() * (S - 4), 2, 2); }
    const gr = g.createRadialGradient(i * S + S / 2, j * S + S / 2, 2, i * S + S / 2, j * S + S / 2, S * 0.7); gr.addColorStop(0, 'rgba(255,220,200,0.07)'); gr.addColorStop(1, 'rgba(0,0,0,0.08)'); g.fillStyle = gr; g.fillRect(i * S, j * S, S, S); }
}));
// white glazed wall tiles (150mm, pale grout), the kitchen walls to door height
export const whiteTileTex = once(() => canvasTex(256, 256, (g, w) => {
  const n = 4, S = w / n; g.fillStyle = '#bfc0ba'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { R = 3 + i * 11 + j * 23;
    const gr = g.createLinearGradient(i * S, j * S, i * S + S, j * S + S), l = 93 + rnd() * 3; gr.addColorStop(0, `hsl(60,8%,${l + 2}%)`); gr.addColorStop(1, `hsl(60,6%,${l - 3}%)`); g.fillStyle = gr; g.fillRect(i * S + 1.2, j * S + 1.2, S - 2.4, S - 2.4);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(i * S + 3, j * S + 3, S * 0.5, 2); }
}));
// the kitchen's hygienic ceiling: 600mm white panels in a fine grid
export const ceilTileTex = once(() => canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, w, w); R = 77;
  for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(150,150,140,${rnd() * 0.1})`; g.fillRect(rnd() * w, rnd() * w, 1.5, 1.5); }
  g.fillStyle = '#d4d3cc'; for (const p of [0, w / 2]) { g.fillRect(p, 0, 3, w); g.fillRect(0, p, w, 3); }
}));
// the dining room's carpet: deep claret, a faint trellis in a darker red, a small gilt flower where it crosses, a pile
export const claretTex = once(() => canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#5e1520'; g.fillRect(0, 0, w, w); R = 19;
  for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '20,0,4' : '150,50,60'},${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * w, 1.5, 1.5); }
  g.strokeStyle = 'rgba(40,4,10,0.55)'; g.lineWidth = 5; for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * w / 2, s > 0 ? 0 : w); g.lineTo(i * w / 2 + w, s > 0 ? w : 0); g.stroke(); }
  g.strokeStyle = 'rgba(176,130,60,0.35)'; g.lineWidth = 1.2; for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * w / 2, s > 0 ? 0 : w); g.lineTo(i * w / 2 + w, s > 0 ? w : 0); g.stroke(); }
  const flower = (x, y) => { g.fillStyle = 'rgba(196,150,70,0.55)'; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 6, 3, a, 0, 7); g.fill(); } g.fillStyle = 'rgba(120,20,30,0.9)'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); };
  for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w], [w / 2, w / 2], [w / 2, 0], [0, w / 2], [w, w / 2], [w / 2, w]]) flower(x, y);
}));

// ---------------------------------------------------------------------------------------------------- kitchen kit
// adjustable stainless feet under a unit (w x d footprint, local)
function feet(P, w, d, h = 0.12, ox = 0) { for (const a of [-1, 1]) for (const b of [-1, 1]) { P(new THREE.CylinderGeometry(0.018, 0.018, h - 0.02, 8), SS2, METAL, ox + a * (w / 2 - 0.05), (h - 0.02) / 2 + 0.02, b * (d / 2 - 0.06), [0, 0, 0], { gloss: 0.8 }); P(turned([[0, 0], [0.026, 0], [0.026, 0.008], [0.016, 0.02], [0, 0.02]], 10), SSD, METAL, ox + a * (w / 2 - 0.05), 0, b * (d / 2 - 0.06), [0, 0, 0], { gloss: 0.6 }); } }
// a bar handle across a door (local, its middle at (x, y), on the face at z), vertical or not
function barHandle(P, x, y, z, L, vert = false) {
  P(new THREE.CylinderGeometry(0.009, 0.009, L, 10).rotateZ(vert ? 0 : Math.PI / 2), SS2, METAL, x, y, z - 0.035, [0, 0, 0], { gloss: 0.9 });
  for (const s of [-1, 1]) P(new THREE.CylinderGeometry(0.007, 0.007, 0.035, 8).rotateX(Math.PI / 2), SS2, METAL, x + (vert ? 0 : s * (L / 2 - 0.02)), y + (vert ? s * (L / 2 - 0.02) : 0), z - 0.0175, [0, 0, 0], { gloss: 0.9 });
}
// a stainless unit against a wall: (x, z) the middle of its footprint, front toward local -z, w x d x h; fronts: from
// local -x to +x, [width, kind]: 'door' | 'drawers' | 'fridge' (a door with a gasket and a display) | 'glass' (a lit glass
// door, stock inside) | 'open' (an undershelf) | 'oven'; top: 'steel' (an upstand at the back) | 'marble' | 'none'
export function steelUnit(k, { x, z, ry = 0, w, d, h = 0.9, fronts = [[w, 'open']], top = 'steel', upstand = true, block = true, stock = null }) {
  const P = put(k, x, z, ry), kick = 0.12;
  feet(P, w, d, kick);
  P(bev(w - 0.01, h - kick - 0.04, d - 0.04, 0.003), SS, METAL, 0, kick + (h - kick - 0.04) / 2, 0.01, [0, 0, 0], o5);      // the carcass
  let lx = -w / 2;
  for (const [fw, kind] of fronts) {
    const cx = lx + fw / 2, fz = -d / 2 + 0.02, fh = h - kick - 0.06, fy = kick + 0.01 + fh / 2;
    if (kind === 'open') { P(bev(fw - 0.03, 0.02, d - 0.1, 0.004), SS2, METAL, cx, kick + 0.06, 0.02, [0, 0, 0], oT);
      P(bev(fw - 0.012, fh, 0.006, 0.002), shade(SS, 0.55), METAL, cx, fy, d / 2 - 0.04, [0, 0, 0], { gloss: 0.3 }); }      // (the undershelf, the shadowed back)
    else if (kind === 'drawers') { for (let i = 0; i < 3; i++) { const dy = kick + 0.02 + (i + 0.5) * fh / 3; P(bev(fw - 0.012, fh / 3 - 0.012, 0.02, 0.004), SS2, METAL, cx, dy, fz, [0, 0, 0], o5); barHandle(P, cx, dy + fh / 6 - 0.04, fz - 0.01, fw * 0.5); } }
    else if (kind === 'oven') { P(bev(fw - 0.012, fh, 0.024, 0.004), SS2, METAL, cx, fy, fz, [0, 0, 0], o5); P(bev(fw - 0.14, fh * 0.42, 0.006, 0.004), BL, GLAZE, cx, fy - 0.02, fz - 0.013, [0, 0, 0], { gloss: 0.9 }); barHandle(P, cx, fy + fh / 2 - 0.08, fz - 0.012, fw - 0.14); }
    else if (kind === 'glass') { P(bev(fw - 0.012, fh, 0.03, 0.006), BL, METAL, cx, fy, fz, [0, 0, 0], { gloss: 0.6 }); P(bev(fw - 0.07, fh - 0.08, 0.006, 0.002), 0xd8f0ff, GLAZE, cx, fy, fz - 0.016, [0, 0, 0], { gloss: 0.95 });
      for (let i = 0; i < 2; i++) for (let j = 0; j < Math.floor((fw - 0.1) / 0.075); j++) { const bx = cx - fw / 2 + 0.08 + j * 0.075, by = kick + 0.06 + i * fh / 2, c = (stock || [0x2e6a2a, 0xc0a040, 0x7a1020, 0xe8e0c8])[(i * 3 + j) % (stock ? stock.length : 4)];
        P(turned([[0, 0], [0.03, 0], [0.03, 0.15], [0.012, 0.19], [0.012, 0.22], [0, 0.22]], 8), c, GLAZE, bx, by, -d / 2 + 0.16, [0, 0, 0], { gloss: 0.85 }); }
      barHandle(P, cx + fw / 2 - 0.06, fy, fz - 0.015, fh * 0.6, true); }
    else { P(bev(fw - 0.012, fh, 0.02, 0.004), SS2, METAL, cx, fy, fz, [0, 0, 0], o5);      // a door ('door' / 'fridge')
      if (kind === 'fridge') { P(rectSweep(fw - 0.03, fh - 0.03, [[0, 0], [0, 0.006], [0.008, 0.006], [0.008, 0]]).rotateY(Math.PI), 0x2a2a2a, LEATHER, cx, fy, fz - 0.01, [0, 0, 0], { gloss: 0.3 }); }
      barHandle(P, cx, fy + fh / 2 - 0.07, fz - 0.01, fw * 0.6); }
    lx += fw;
  }
  P(bev(w, 0.06, 0.04, 0.003), SSD, METAL, 0, kick / 2 + 0.01, -d / 2 + 0.07, [0, 0, 0], { gloss: 0.5 });      // the kick plate
  if (top === 'steel') { P(bev(w, 0.04, d, 0.006), SS2, METAL, 0, h - 0.02, 0, [0, 0, 0], oT); P(bev(w, 0.012, 0.012, 0.004), SS2, METAL, 0, h + 0.004, -d / 2 + 0.006, [0, 0, 0], oT);      // marine edge
    if (upstand) P(bev(w, 0.1, 0.012, 0.003), SS2, METAL, 0, h + 0.05, d / 2 - 0.006, [0, 0, 0], oT); }
  else if (top === 'marble') P(bev(w + 0.02, 0.035, d + 0.02, 0.008), 0xeae6de, STONE, 0, h - 0.0175, 0, [0, 0, 0], { gloss: 0.6 });
  if (block) { const c = Math.cos(ry), s = Math.sin(ry), hw = Math.abs(w / 2 * c) + Math.abs(d / 2 * s), hd = Math.abs(w / 2 * s) + Math.abs(d / 2 * c);
    k.colliders.push({ min: V3(x - hw, 0, z - hd), max: V3(x + hw, h, z + hd) }); k.blockers.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y1: h }); ghost(k, x - hw, 0, z - hd, x + hw, h, z + hd); }
  return P;
}
// a pan / pot / tray on a top (world x, y, z): kind 'pot' | 'pan' | 'tray' | 'gn' (a gastronorm with a lid) | 'bowl'
export function kitPot(k, kind, x, y, z, a = 0) {
  const P = put(k, x, z, a, y);
  if (kind === 'pot') { P(turned([[0, 0], [0.13, 0], [0.132, 0.004], [0.132, 0.2], [0.136, 0.204], [0.128, 0.206], [0.126, 0.004], [0, 0.004]], 20), 0x9aa0a8, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.85 });
    P(turned([[0, 0.012], [0.132, -0.006], [0.132, 0], [0.06, 0.016], [0, 0.02]], 20), 0x9aa0a8, METAL, 0, 0.212, 0, [0, 0, 0], { gloss: 0.85 }); P(turned([[0, 0], [0.014, 0], [0.018, 0.012], [0.008, 0.02], [0, 0.022]], 8), BL, PAINT, 0, 0.23, 0, [0, 0, 0], { gloss: 0.4 });
    for (const t of [-1, 1]) P(new THREE.TorusGeometry(0.025, 0.006, 5, 10, Math.PI), 0x9aa0a8, METAL, t * 0.145, 0.18, 0, [0, 0, t * Math.PI / 2], { gloss: 0.8 }); }
  else if (kind === 'pan') { P(turned([[0, 0], [0.12, 0], [0.135, 0.01], [0.14, 0.05], [0.136, 0.05], [0.13, 0.012], [0.118, 0.004], [0, 0.004]], 20), 0x2a2a2c, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.5 });
    P(new THREE.CylinderGeometry(0.011, 0.013, 0.24, 8).rotateZ(Math.PI / 2 - 0.15), 0x2a2a2c, METAL, 0.25, 0.06, 0, [0, 0, 0], { gloss: 0.5 }); }
  else if (kind === 'tray') P(bev(0.53, 0.025, 0.325, 0.004), 0xc8ccd2, METAL, 0, 0.0125, 0, [0, 0, 0], { gloss: 0.75 });
  else if (kind === 'gn') { P(bev(0.165, 0.1, 0.162, 0.006), 0xc8ccd2, METAL, 0, -0.05, 0, [0, 0, 0], { gloss: 0.75 }); P(bev(0.17, 0.012, 0.166, 0.004), 0xd6dade, METAL, 0, 0.006, 0, [0, 0, 0], { gloss: 0.8 }); P(new THREE.SphereGeometry(0.012, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), BL, PAINT, 0, 0.012, 0, [0, 0, 0], { gloss: 0.4 }); }
  else if (kind === 'bowl') P(turned([[0, 0], [0.06, 0], [0.13, 0.05], [0.17, 0.11], [0.166, 0.112], [0.126, 0.054], [0.058, 0.006], [0, 0.006]], 22), 0xc8ccd2, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.85 });
}

// the hot line along a wall (x0..x1 along the wall at zb, the units deep d toward +z, its top at h): a chargrill, two
// six-burner ranges over ovens, a flat-top griddle, a twin fryer, a bain-marie, a hot cupboard to plate on; a salamander
// grill on the wall, a shelf of pans over it, the canopy over the lot with its baffle filters and lights. Returns where
// food can go on it and the canopy's lights
export function hotLine(k, x0, x1, zb, d, h) {
  const spots = [], lights = [], zc = zb + d / 2, P = put(k, (x0 + x1) / 2, zc, Math.PI), W = x1 - x0, LX = (x) => (x0 + x1) / 2 - x;      // (ry PI: local x runs toward world -x)
  const units = [['grill', 1.0], ['range', 1.1], ['range', 1.1], ['griddle', 0.9], ['fryer', 0.8], ['bain', 0.9]];
  const used = units.reduce((s, u) => s + u[1], 0), plate = W - used;
  let wx = x0;
  for (const [kind, uw] of [...units, ['hot', plate]]) {
    const cx = wx + uw / 2, lx = LX(cx), hw = uw / 2;
    feet(P, uw, d, 0.12, lx);
    P(bev(uw - 0.008, h - 0.16, d - 0.03, 0.004), SS, METAL, lx, 0.12 + (h - 0.16) / 2, 0.01, [0, 0, 0], o5);
    P(bev(uw - 0.004, h - 0.2, 0.022, 0.004), SS2, METAL, lx, 0.12 + (h - 0.2) / 2, -d / 2 + 0.012, [0, 0, 0], o5);
    // the control rail: a sloped stainless strip with knobs
    P(bev(uw - 0.004, 0.09, 0.05, 0.004).rotateX(0.35), SS2, METAL, lx, h - 0.075, -d / 2 + 0.01, [0, 0, 0], oT);
    const nk = kind === 'range' ? 6 : kind === 'hot' ? 0 : 3;
    for (let i = 0; i < nk; i++) P(turned([[0, 0], [0.02, 0], [0.02, 0.016], [0.014, 0.024], [0, 0.026]], 12).rotateX(-Math.PI / 2 + 0.35), BL, PAINT, lx - hw + (i + 0.5) * uw / nk, h - 0.075, -d / 2 - 0.016, [0, 0, 0], { gloss: 0.5 });
    if (kind === 'range') {
      P(bev(uw - 0.06, h - 0.32, 0.01, 0.004), SS2, METAL, lx, 0.15 + (h - 0.32) / 2, -d / 2 - 0.002, [0, 0, 0], o5);
      P(bev(uw - 0.2, 0.2, 0.006, 0.004), BL, GLAZE, lx, 0.42, -d / 2 - 0.008, [0, 0, 0], { gloss: 0.9 }); barHandle(P, lx, h - 0.2, -d / 2 - 0.006, uw - 0.2);
      P(bev(uw, 0.03, d, 0.006), 0x2a2a2c, METAL, lx, h - 0.015, 0, [0, 0, 0], { gloss: 0.45 });
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const bx = lx - hw + (i + 0.5) * uw / 3, bz = -d / 2 + 0.2 + j * (d - 0.32);
        for (const r of [0, Math.PI / 2]) P(bev(0.3, 0.018, 0.016, 0.004), BL, METAL, bx, h + 0.009, bz, [0, r, 0], { gloss: 0.35 });
        P(turned([[0, 0], [0.045, 0], [0.045, 0.012], [0.03, 0.018], [0, 0.02]], 14), 0x3a3a3a, METAL, bx, h, bz, [0, 0, 0], { gloss: 0.4 }); }
      const t = wx > x0 + 1.5 ? 1 : 0, th = uw / 3;
      kitPot(k, 'pot', cx + (t ? th : -th), h + 0.02, zb + 0.12);      // (a stock pot on a back burner)
      kitPot(k, 'pan', cx, h + 0.02, zb + d - 0.2, t ? 0.5 : -2.6);      // (a pan on the front middle one)
      spots.push([cx + (t ? -th : th), h + 0.06, zb + d - 0.2]);
    } else if (kind === 'grill') {
      P(bev(uw - 0.02, 0.06, d - 0.06, 0.004), 0x1c1c1e, METAL, lx, h - 0.03, 0, [0, 0, 0], { gloss: 0.3 });
      for (let i = 0; i < 14; i++) P(bev(0.016, 0.02, d - 0.16, 0.004), 0x2a2624, METAL, lx - hw + 0.08 + i * (uw - 0.16) / 13, h + 0.01, 0.02, [0, 0, 0], { gloss: 0.35 });
      P(bev(uw - 0.1, 0.012, d - 0.2, 0.004), 0xff5a10, PAINT, lx, h - 0.012, 0.02, [0, 0, 0], { gloss: 0.1 });      // (the burners glowing under the bars)
      P(bev(uw, 0.2, 0.02, 0.004), SS2, METAL, lx, h + 0.1, d / 2 - 0.01, [0, 0, 0], oT);
      for (const s of [-1, 1]) P(bev(0.02, 0.2, d, 0.004), SS2, METAL, lx + s * (hw - 0.01), h + 0.1, 0, [0, 0, 0], oT);      // (splash guards)
      spots.push([cx, h + 0.06, zb + d / 2]);
    } else if (kind === 'griddle') {
      P(bev(uw - 0.02, 0.03, d - 0.04, 0.004), 0x4a4c50, METAL, lx, h - 0.015, 0, [0, 0, 0], { gloss: 0.75 });
      P(bev(uw, 0.08, 0.016, 0.004), SS2, METAL, lx, h + 0.04, d / 2 - 0.008, [0, 0, 0], oT); for (const s of [-1, 1]) P(bev(0.016, 0.08, d, 0.004), SS2, METAL, lx + s * (hw - 0.008), h + 0.04, 0, [0, 0, 0], oT);
      P(bev(uw - 0.1, 0.04, 0.08, 0.004), SSD, METAL, lx, h - 0.06, -d / 2 - 0.03, [0, 0, 0], { gloss: 0.6 });      // (the grease trough)
      spots.push([cx - 0.2, h + 0.05, zb + d / 2], [cx + 0.2, h + 0.05, zb + d / 2]);
    } else if (kind === 'fryer') {
      P(bev(uw, 0.03, d, 0.006), SS2, METAL, lx, h - 0.015, 0, [0, 0, 0], oT);
      for (const s of [-1, 1]) { P(bev(uw / 2 - 0.08, 0.012, d - 0.26, 0.004), 0xb08a2a, GLAZE, lx + s * uw / 4, h - 0.04, 0.04, [0, 0, 0], { gloss: 0.9 });      // (the oil)
        P(bev(uw / 2 - 0.1, 0.12, 0.28, 0.006), 0xb8bcc2, METAL, lx + s * uw / 4, h + 0.03, -0.02, [0, 0, 0], { gloss: 0.6 });      // (a basket, hooked up to drain)
        P(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 6).rotateX(-1.104), BL, PAINT, lx + s * uw / 4, h + 0.1385, -0.2755, [0, 0, 0], { gloss: 0.4 }); }
      P(bev(uw, 0.25, 0.02, 0.004), SS2, METAL, lx, h + 0.125, d / 2 - 0.01, [0, 0, 0], oT);
    } else if (kind === 'bain') {
      P(bev(uw, 0.03, d, 0.006), SS2, METAL, lx, h - 0.015, 0, [0, 0, 0], oT);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) kitPot(k, 'gn', cx - hw + 0.12 + i * (uw - 0.24) / 3, h + 0.003, zb + d / 2 - 0.12 + j * 0.24);
    } else {      // the hot cupboard: two sliding doors, a stainless top to plate on, plates stacked on it
      P(bev(uw, 0.04, d, 0.006), SS2, METAL, lx, h - 0.02, 0, [0, 0, 0], oT);
      for (const s of [-1, 1]) { P(bev(uw / 2 - 0.02, h - 0.3, 0.012, 0.003), SS2, METAL, lx + s * uw / 4, 0.12 + (h - 0.3) / 2 + 0.04, -d / 2 - 0.01 - (s > 0 ? 0.014 : 0), [0, 0, 0], o5);
        P(bev(0.1, 0.03, 0.01, 0.003), SSD, METAL, lx + s * (uw / 4) - s * 0.1, 0.5, -d / 2 - 0.022 - (s > 0 ? 0.014 : 0), [0, 0, 0], { gloss: 0.6 }); }
      for (const ty of [0.15, h - 0.13]) P(bev(uw - 0.01, 0.02, 0.036, 0.004), SS2, METAL, lx, ty, -d / 2 - 0.018, [0, 0, 0], oT);      // (the tracks the doors run in)
      for (let i = 0; i < 9; i++) P(turned([[0, 0], [0.06, 0], [0.07, 0.003], [0.13, 0.012], [0.13, 0.016], [0.06, 0.012], [0, 0.012]], 18), RC.CHINA, GLAZE, lx + 0.15, h + i * 0.016, 0.12, [0, 0, 0], { gloss: 0.85 });
      spots.push([cx + 0.2, h + 0.06, zb + d / 2]); keepOut(k, cx - 0.15, zb + d / 2 - 0.12, 0.14, h, h + 0.16);      // (and none on the plates)
    }
    k.colliders.push({ min: V3(wx, 0, zb), max: V3(wx + uw, h, zb + d) });
    wx += uw;
  }
  k.blockers.push({ x0, x1, z0: zb, z1: zb + d, y1: h }); ghost(k, x0, 0, zb, x1, h, zb + d);
  // the salamander grill on the wall over the griddle, a shelf of pans along the wall, a utensil rail
  { const sx = x0 + units.slice(0, 3).reduce((s, u) => s + u[1], 0) + 0.45, lx = LX(sx);
    P(bev(0.7, 0.36, 0.44, 0.008), SS, METAL, lx, 1.55, d / 2 - 0.22, [0, 0, 0], o5);
    for (const s of [-1, 1]) { P(bev(0.03, 0.025, 0.44, 0.004), SSD, METAL, lx + s * 0.32, 1.3575, d / 2 - 0.22, [0, 0, 0], { gloss: 0.6 }); P(bev(0.03, 0.2, 0.012, 0.004), SSD, METAL, lx + s * 0.32, 1.27, d / 2 - 0.006, [0, 0, 0], { gloss: 0.6 }); }      // (its wall brackets) P(bev(0.6, 0.08, 0.38, 0.004), 0x1c1c1e, METAL, lx, 1.4, d / 2 - 0.22, [0, 0, 0], { gloss: 0.3 });
    P(bev(0.56, 0.01, 0.3, 0.003), 0xff6a20, PAINT, lx, 1.445, d / 2 - 0.24, [0, 0, 0], { gloss: 0.1 }); for (let i = 0; i < 3; i++) P(turned([[0, 0], [0.018, 0], [0.018, 0.014], [0, 0.016]], 10).rotateX(-Math.PI / 2), BL, PAINT, lx - 0.2 + i * 0.2, 1.66, d / 2 - 0.44, [0, 0, 0], { gloss: 0.5 });
    lights.push([sx, 1.43, zb + 0.2]); }
  P(bev(W - 1.0, 0.03, 0.3, 0.004), SS2, METAL, LX(x0 + 0.6 + (W - 1.0) / 2) , 1.88, d / 2 - 0.15, [0, 0, 0], oT);      // the pan shelf, on brackets
  for (const bx of [x0 + 0.7, x0 + 2.6, x1 - 2.2, x1 - 0.5]) { const lx = LX(bx);
    P(bev(0.025, 0.01, 0.26, 0.003), SSD, METAL, lx, 1.86, d / 2 - 0.13, [0, 0, 0], { gloss: 0.6 }); P(bev(0.025, 0.17, 0.008, 0.003), SSD, METAL, lx, 1.78, d / 2 - 0.004, [0, 0, 0], { gloss: 0.6 });
    P(bev(0.02, 0.3, 0.008, 0.003).rotateX(-1.012), SSD, METAL, lx, 1.785, d / 2 - 0.132, [0, 0, 0], { gloss: 0.6 }); }
  for (let i = 0; i < Math.floor((W - 1.2) / 0.45); i++) { const px = x0 + 0.8 + i * 0.45; if (Math.abs(px - (x0 + 3.65)) < 0.5) continue; kitPot(k, i % 3 ? 'pan' : 'pot', px, 1.895, zb + 0.15, i % 3 ? -Math.PI / 2 : 0); }
  // the canopy: a stainless hood the length of the line, its sloped front, the drip channel, baffle filters, lights
  const cy = 2.05, cd = d + 0.3, Pc = put(k, (x0 + x1) / 2, zb + cd / 2, Math.PI), cw = W + 0.2;
  Pc(bev(cw, 0.5, 0.03, 0.006), SS, METAL, 0, cy + 0.25 + 0.12, -cd / 2 + 0.015, [0, 0, 0], oT);
  for (const s of [-1, 1]) Pc(bev(0.03, 0.5, cd, 0.006), SS, METAL, s * cw / 2, cy + 0.37, 0, [0, 0, 0], oT);
  Pc(bev(cw, 0.12, 0.05, 0.006), SS2, METAL, 0, cy + 0.06, -cd / 2 + 0.025, [0, 0, 0], oT);      // (the lip and its drip channel)
  Pc(bev(cw, 0.03, cd, 0.006), SS, METAL, 0, cy + 0.62, 0, [0, 0, 0], oT);
  Pc(bev(cw - 0.03, 0.485, 0.01, 0.003), SS, METAL, 0, cy + 0.3625, cd / 2 - 0.005, [0, 0, 0], oT);      // (its back)
  Pc(bev(cw - 0.03, 0.035, 0.06, 0.004), SS2, METAL, 0, cy + 0.2175, cd / 2 - 0.04, [0, 0, 0], oT); Pc(bev(cw - 0.03, 0.035, 0.04, 0.004), SS2, METAL, 0, cy + 0.5875, cd / 2 - 0.28, [0, 0, 0], oT);      // (the filters' gutter and top rail)
  for (let i = 0; i < Math.floor(cw / 0.5); i++) { const fx = -cw / 2 + 0.25 + i * 0.5; Pc(bev(0.48, 0.42, 0.012, 0.003).rotateX(-0.6), 0x8a9098, METAL, fx, cy + 0.4, cd / 2 - 0.16, [0, 0, 0], { gloss: 0.6, grain: X1 });
    for (let j = 0; j < 6; j++) Pc(bev(0.016, 0.38, 0.016, 0.003).rotateX(-0.6), 0x6a7078, METAL, fx + (j - 2.5) * 0.07, cy + 0.4 - 0.014 * 0.5646, cd / 2 - 0.16 - 0.014 * 0.8253, [0, 0, 0], { gloss: 0.6 }); }
  for (let i = 0; i < 4; i++) { const lx = x0 + (i + 0.5) * W / 4; Pc(bev(0.4, 0.02, 0.14, 0.004), 0xfff8e8, PAINT, LX(lx), cy + 0.6, -cd / 2 + 0.25, [0, 0, 0], { gloss: 0.2 }); lights.push([lx, cy + 0.58, zb + cd - 0.25]); }
  ghost(k, x0 - 0.1, cy, zb, x1 + 0.1, cy + 0.65, zb + cd);
  return { spots, lights };
}
// chrome wire shelving against a wall (x, z the footprint's middle, ry), w x d, h tall, n shelves, stocked: sacks,
// tins, tubs, jars, boxes, a crate of veg
export function wireShelf(k, x, z, ry, w, d, h, n = 4, seed = 1) {
  const P = put(k, x, z, ry), C = 0xd0d4d8; R = 600 + seed * 31;
  for (const a of [-1, 1]) for (const b of [-1, 1]) P(new THREE.CylinderGeometry(0.013, 0.013, h, 8), C, METAL, a * (w / 2 - 0.02), h / 2, b * (d / 2 - 0.02), [0, 0, 0], { gloss: 0.85 });
  for (let i = 0; i < n; i++) { const y = 0.15 + i * (h - 0.25) / (n - 1);
    P(bev(w - 0.02, 0.012, d - 0.02, 0.003), shade(C, 0.92), METAL, 0, y, 0, [0, 0, 0], { gloss: 0.7, grain: X1 });
    for (let j = 0; j < Math.floor(w / 0.06); j++) P(bev(0.004, 0.02, d - 0.03, 0.001), C, METAL, -w / 2 + 0.03 + j * 0.06, y - 0.004, 0, [0, 0, 0], { gloss: 0.8 });
    for (const s of [-1, 1]) P(bev(w - 0.02, 0.024, 0.008, 0.002), C, METAL, 0, y + 0.004, s * (d / 2 - 0.01), [0, 0, 0], { gloss: 0.85 });
    if (i === 0) continue;
    let sx = -w / 2 + 0.06;
    while (sx < w / 2 - 0.15) { const r = rnd(), lz = (rnd() - 0.5) * 0.06;
      if (r < 0.22) { const sw = 0.36; if (sx + sw > w / 2 - 0.04) break; P(cushion(sw, 0.24, d * 0.7, 0.06, 0.04), [0xe8dcc0, 0xd8c8a0, 0xf0ece0][Math.floor(rnd() * 3)], FABRIC, sx + sw / 2, y + 0.126, lz, [0, (rnd() - 0.5) * 0.2, 0], { gloss: 0.1 }); sx += sw + 0.03; }      // a sack
      else if (r < 0.55) { const c = [0xc62828, 0x2e7d32, 0xf9a825, 0x1565c0, 0xdddddd][Math.floor(rnd() * 5)]; for (let t = 0; t < 2; t++) { P(new THREE.CylinderGeometry(0.05, 0.05, 0.11, 14), 0xc0c4c8, METAL, sx + 0.05, y + 0.061, lz - 0.06 + t * 0.12, [0, 0, 0], { gloss: 0.8 }); P(new THREE.CylinderGeometry(0.0505, 0.0505, 0.07, 14, 1, true), c, PAINT, sx + 0.05, y + 0.061, lz - 0.06 + t * 0.12, [0, 0, 0], { gloss: 0.4 }); } sx += 0.12; }      // tins
      else if (r < 0.75) { const bw = 0.24 + rnd() * 0.12, bh = 0.14 + rnd() * 0.12; P(bev(bw, bh, d * 0.75, 0.004), [0xb08a5a, 0xc8a070, 0xa07a4a][Math.floor(rnd() * 3)], PAINT, sx + bw / 2, y + 0.006 + bh / 2, lz, [0, 0, 0], { gloss: 0.15 }); sx += bw + 0.03; }      // a box
      else if (r < 0.9) { for (let t = 0; t < 3; t++) P(turned([[0, 0], [0.035, 0], [0.035, 0.12], [0.03, 0.13], [0.03, 0.15], [0, 0.15]], 10), [0xe8c040, 0x7a1020, 0xf0f0e8][t], GLAZE, sx + 0.04 + t * 0.075, y + 0.006, lz, [0, 0, 0], { gloss: 0.8 }); sx += 0.24; }      // jars
      else { P(bev(0.3, 0.12, d * 0.7, 0.004), 0x3a5a2a, PAINT, sx + 0.15, y + 0.066, lz, [0, 0, 0], { gloss: 0.2 }); for (let t = 0; t < 5; t++) P(new THREE.SphereGeometry(0.04, 8, 6), [0xd84315, 0xf4a300, 0x8bc34a][t % 3], PAINT, sx + 0.05 + t * 0.05, y + 0.14, lz + (t % 2 ? 0.05 : -0.05), [0, 0, 0], { gloss: 0.5 }); sx += 0.33; }      // a crate of veg
    } }
  const c = Math.cos(ry), s = Math.sin(ry), hw = Math.abs(w / 2 * c) + Math.abs(d / 2 * s), hd = Math.abs(w / 2 * s) + Math.abs(d / 2 * c);
  k.blockers.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y1: h }); ghost(k, x - hw, 0, z - hd, x + hw, h, z + hd);
}
// an upright stainless fridge (doors: 1 or 2) against a wall; a digital display, a gasket, long handles
export function uprightFridge(k, x, z, ry, w, d = 0.8, h = 2.0, doors = 2) {
  const P = put(k, x, z, ry);
  feet(P, w, d, 0.1);
  P(bev(w, h - 0.1, d - 0.02, 0.006), SS, METAL, 0, 0.1 + (h - 0.1) / 2, 0.01, [0, 0, 0], o5);
  P(bev(w - 0.02, 0.12, 0.012, 0.003), 0x2a2a2c, PAINT, 0, h - 0.08, -d / 2, [0, 0, 0], { gloss: 0.5 }); P(bev(0.08, 0.035, 0.004, 0.002), 0x40ff70, PAINT, -w / 2 + 0.12, h - 0.08, -d / 2 - 0.007, [0, 0, 0], { gloss: 0.3 });
  for (let i = 0; i < doors; i++) { const dw = w / doors, cx = -w / 2 + (i + 0.5) * dw, dh = h - 0.26;
    P(bev(dw - 0.012, dh, 0.03, 0.006), SS2, METAL, cx, 0.12 + dh / 2, -d / 2 + 0.005, [0, 0, 0], o5);
    P(rectSweep(dw - 0.04, dh - 0.03, [[0, 0], [0, 0.006], [0.01, 0.006], [0.01, 0]]).rotateY(Math.PI), 0x2a2a2a, LEATHER, cx, 0.12 + dh / 2, -d / 2 - 0.01, [0, 0, 0], { gloss: 0.3 });
    barHandle(P, cx + (i % 2 ? -1 : 1) * (dw / 2 - 0.06), 1.1, -d / 2 - 0.01, 0.6, true); }
  const c = Math.cos(ry), s = Math.sin(ry), hw = Math.abs(w / 2 * c) + Math.abs(d / 2 * s), hd = Math.abs(w / 2 * s) + Math.abs(d / 2 * c);
  k.blockers.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y1: h }); ghost(k, x - hw, 0, z - hd, x + hw, h, z + hd);
}
// the wash-up by the door: a dirty landing table with a deep double sink and a pre-rinse spray arm, the pass-through
// dishwasher (its hood up, a rack in it), the clean table with racks of plates and glasses, a plate rack on the wall
export function washUp(k, x0, x1, zb, h = 0.9) {
  const d = 0.7, zc = zb + d / 2, P = put(k, 0, zc, Math.PI), X = (x) => -x;
  const sinkW = 1.3, dwW = 0.68, xs = x0 + sinkW / 2, xd = x0 + sinkW + dwW / 2, xc = (x0 + sinkW + dwW + x1) / 2, cw = x1 - (x0 + sinkW + dwW);
  steelUnit(k, { x: xs, z: zc, ry: Math.PI, w: sinkW, d, h, fronts: [[sinkW, 'open']], top: 'steel' });
  for (const s of [-1, 1]) { P(bev(0.5, 0.012, 0.42, 0.004), 0x9aa0a8, METAL, X(xs + s * 0.29), h - 0.27, 0.03, [0, 0, 0], { gloss: 0.7 });      // two deep bowls in the top
    for (const t of [-1, 1]) { P(bev(0.5, 0.26, 0.012, 0.003), 0xa8aeb4, METAL, X(xs + s * 0.29), h - 0.14, 0.03 + t * 0.21, [0, 0, 0], { gloss: 0.7 }); P(bev(0.012, 0.26, 0.42, 0.003), 0xa8aeb4, METAL, X(xs + s * 0.29 + t * 0.25), h - 0.14, 0.03, [0, 0, 0], { gloss: 0.7 }); }
    P(bev(0.48, 0.006, 0.4, 0.002), 0x7a9ab0, GLAZE, X(xs + s * 0.29), h - 0.06, 0.03, [0, 0, 0], { gloss: 0.95 }); }      // (water in them)
  // the pre-rinse arm: a riser from the upstand, a spring, the spray head, a wall bracket
  { const ax = xs; P(new THREE.CylinderGeometry(0.014, 0.014, 0.9, 10), SS2, METAL, X(ax), h + 0.45, d / 2 - 0.06, [0, 0, 0], { gloss: 0.9 }); P(bev(0.03, 0.03, 0.05, 0.004), SS2, METAL, X(ax), h + 0.62, d / 2 - 0.025, [0, 0, 0], { gloss: 0.8 }); P(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 10, 1, true), 0x9aa0a8, METAL, X(ax), h + 0.95, d / 2 - 0.06, [0, 0, 0], { gloss: 0.6 });
    P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, h + 1.1, d / 2 - 0.06), V3(0, h + 1.15, d / 2 - 0.25), V3(0, h + 0.7, d / 2 - 0.36), V3(0, h + 0.5, d / 2 - 0.36)]), 16, 0.012, 7), 0x8a9098, METAL, X(ax), 0, 0, [0, 0, 0], { gloss: 0.6 });
    P(turned([[0, 0], [0.025, 0], [0.025, 0.1], [0.014, 0.12], [0, 0.12]], 10).rotateX(Math.PI), SS2, METAL, X(ax), h + 0.5, d / 2 - 0.36, [0, 0, 0], { gloss: 0.9 }); }
  // the dishwasher: a cabinet, the hood raised on its columns, a rack of plates, the control panel
  { const lx = X(xd); feet(P, dwW, d, 0.1, lx);
    P(bev(dwW, h - 0.1, d - 0.02, 0.006), SS, METAL, lx, 0.1 + (h - 0.1) / 2, 0, [0, 0, 0], o5);
    P(bev(dwW - 0.02, 0.44, d - 0.04, 0.006), SS2, METAL, lx, h + 0.75, 0, [0, 0, 0], o5);      // (the hood, up)
    for (const s of [-1, 1]) P(bev(0.04, 0.8, 0.04, 0.006), SS2, METAL, lx + s * (dwW / 2 - 0.03), h + 0.4, d / 2 - 0.05, [0, 0, 0], o5);
    P(bev(dwW - 0.06, 0.05, 0.03, 0.004), SSD, METAL, lx, h + 0.575, -d / 2 + 0.005, [0, 0, 0], { gloss: 0.6 });
    P(bev(0.5, 0.08, 0.5, 0.004), 0x3a7aa8, PAINT, lx, h + 0.04, 0, [0, 0, 0], { gloss: 0.4 });      // (a blue rack in it)
    for (let i = 0; i < 6; i++) P(new THREE.CylinderGeometry(0.11, 0.11, 0.008, 18).rotateX(Math.PI / 2), RC.CHINA, GLAZE, lx - 0.2 + i * 0.08, h + 0.15, 0, [0, 0, 0], { gloss: 0.85 });
    P(bev(dwW - 0.04, 0.14, 0.012, 0.004), 0x2a2a2c, PAINT, lx, h + 0.88, -d / 2 + 0.014, [0, 0, 0], { gloss: 0.6 }); P(bev(0.06, 0.03, 0.004, 0.002), 0x40c0ff, PAINT, lx - 0.15, h + 0.88, -d / 2 + 0.006, [0, 0, 0], { gloss: 0.3 });
    k.colliders.push({ min: V3(x0 + sinkW, 0, zb), max: V3(x0 + sinkW + dwW, h + 0.08, zb + d) }); }
  // the clean table: racks of plates and of glasses waiting to go back out
  steelUnit(k, { x: xc, z: zc, ry: Math.PI, w: cw, d, h, fronts: [[cw, 'open']], top: 'steel', block: false });
  for (let r = 0; r < 2; r++) { const rx = xc - cw / 2 + 0.3 + r * 0.55; if (rx > xc + cw / 2 - 0.25) break;
    P(bev(0.5, 0.1, 0.5, 0.004), r ? 0x3a7aa8 : 0x2e6a4a, PAINT, X(rx), h + 0.05, 0, [0, 0, 0], { gloss: 0.4 }); k.colliders.push({ min: V3(rx - 0.25, h, zc - 0.25), max: V3(rx + 0.25, h + 0.1, zc + 0.25) });
    if (r) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) P(turned([[0, 0], [0.03, 0], [0.004, 0.01], [0.003, 0.07], [0.032, 0.11], [0.034, 0.15], [0, 0.15]], 8).rotateX(Math.PI), RC.GLASS, GLAZE, X(rx - 0.2 + i * 0.1), h + 0.25, -0.2 + j * 0.1, [0, 0, 0], { gloss: 0.95 });
    else for (let i = 0; i < 7; i++) P(new THREE.CylinderGeometry(0.11, 0.11, 0.008, 18).rotateX(Math.PI / 2), RC.CHINA, GLAZE, X(rx - 0.18 + i * 0.06), h + 0.16, 0, [0, 0, 0], { gloss: 0.85 }); }
  k.blockers.push({ x0, x1, z0: zb, z1: zb + d, y1: h }); ghost(k, x0, 0, zb, x1, h, zb + d); k.colliders.push({ min: V3(x0 + sinkW + dwW, 0, zb), max: V3(x1, h, zb + d) });
  // the plate rack on the wall over the clean end
  { const Pr = put(k, 0, zb + 0.15, Math.PI), rx = xc, rw = Math.min(cw, 1.2);
    Pr(bev(rw, 0.02, 0.3, 0.004), SS2, METAL, X(rx), 1.62, 0, [0, 0, 0], oT); Pr(bev(rw, 0.02, 0.3, 0.004), SS2, METAL, X(rx), 1.98, 0, [0, 0, 0], oT);
    for (const s of [-1, 1]) Pr(bev(0.012, 0.38, 0.3, 0.003), SS2, METAL, X(rx + s * (rw / 2 - 0.006)), 1.8, 0, [0, 0, 0], oT);
    for (let i = 0; i < Math.floor(rw / 0.04); i++) Pr(new THREE.CylinderGeometry(0.004, 0.004, 0.36, 5), SS2, METAL, X(rx - rw / 2 + 0.02 + i * 0.04), 1.8, -0.12, [0, 0, 0], { gloss: 0.85 });
    for (let i = 0; i < Math.floor(rw / 0.04) - 1; i++) Pr(new THREE.CylinderGeometry(0.12, 0.12, 0.008, 18).rotateZ(Math.PI / 2), RC.CHINA, GLAZE, X(rx - rw / 2 + 0.04 + i * 0.04), 1.75, 0, [0, 0, 0], { gloss: 0.85 }); }
}
// a hand-wash basin on the wall (x along, its back at the face z/x per ry): the bowl, a knee-operated tap, a soap
// dispenser and a paper-towel dispenser over it, a pedal bin under it
export function handBasin(k, x, z, ry) {
  const P = put(k, x, z, ry);
  P(bev(0.44, 0.18, 0.34, 0.03, 2), 0xd6dade, METAL, 0, 0.78, -0.17, [0, 0, 0], { gloss: 0.8 });
  P(bev(0.36, 0.01, 0.24, 0.02), 0x9aa0a8, METAL, 0, 0.865, -0.18, [0, 0, 0], { gloss: 0.8 });
  P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0.866, -0.03), V3(0, 1.02, -0.05), V3(0, 1.02, -0.13), V3(0, 0.96, -0.15)]), 10, 0.011, 8), SS2, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.9 });
  P(bev(0.12, 0.08, 0.04, 0.008), SS2, METAL, 0, 0.65, -0.3, [0, 0, 0], { gloss: 0.8 });      // (the knee valve)
  P(bev(0.1, 0.2, 0.09, 0.01), 0xeeeeee, PAINT, 0.3, 1.25, -0.045, [0, 0, 0], { gloss: 0.5 }); P(bev(0.03, 0.02, 0.03, 0.004), 0x1f5fae, PAINT, 0.3, 1.15, -0.08, [0, 0, 0], { gloss: 0.5 });      // soap
  P(bev(0.28, 0.32, 0.12, 0.012), 0xf2f2f0, PAINT, -0.02, 1.42, -0.06, [0, 0, 0], { gloss: 0.45 }); P(bev(0.2, 0.012, 0.03, 0.003), 0xe8e4d8, PAINT, -0.02, 1.255, -0.1, [0, 0, 0], { gloss: 0.1 });      // towels
  P(turned([[0, 0], [0.13, 0], [0.13, 0.33], [0.135, 0.34], [0, 0.34]], 16), 0xd0d4d8, METAL, 0.05, 0, -0.2, [0, 0, 0], { gloss: 0.8 });      // the pedal bin
  const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], [ax, az] = at(0, -0.17), [bx, bz] = at(0.05, -0.2);
  k.blockers.push({ x0: Math.min(ax, bx) - 0.2, x1: Math.max(ax, bx) + 0.2, z0: Math.min(az, bz) - 0.2, z1: Math.max(az, bz) + 0.2, y1: 0.87 });
}
// a fire exit door on a wall (onWall-like: the door's middle at (x, z), facing ry): a steel door in its frame, a push
// bar across it, the closer at the top, a kick plate
export function fireDoor(k, x, z, ry, w = 0.92, h = 2.05) {
  const P = put(k, x, z, ry), F = 0xe8e6e0, D = 0x9a3226;
  for (const s of [-1, 1]) P(bev(0.06, h + 0.06, 0.08, 0.006), F, PAINT, s * (w / 2 + 0.03), (h + 0.06) / 2, -0.04, [0, 0, 0], { gloss: 0.5 });
  P(bev(w + 0.12, 0.06, 0.08, 0.006), F, PAINT, 0, h + 0.03, -0.04, [0, 0, 0], { gloss: 0.5 });
  P(bev(w - 0.01, h - 0.01, 0.045, 0.008), D, PAINT, 0, h / 2, -0.03, [0, 0, 0], { gloss: 0.45 });
  P(bev(w - 0.06, 0.25, 0.003, 0.002), 0xc8ccd2, METAL, 0, 0.14, -0.054, [0, 0, 0], { gloss: 0.8 });
  P(bev(w - 0.16, 0.05, 0.05, 0.02, 2), 0xd8dadc, METAL, 0, 1.0, -0.085, [0, 0, 0], { gloss: 0.85 });      // the push bar
  for (const s of [-1, 1]) P(bev(0.06, 0.1, 0.05, 0.01), 0xb8bcc2, METAL, s * (w / 2 - 0.08), 1.0, -0.075, [0, 0, 0], { gloss: 0.8 });
  P(bev(0.3, 0.06, 0.06, 0.01), 0x8a8e94, METAL, -w / 4, h - 0.08, -0.085, [0, 0, 0], { gloss: 0.6 });      // the closer, its arm (elbow out) to a shoe on the frame
  P(bev(0.164, 0.02, 0.02, 0.004), 0x8a8e94, METAL, -0.05, h - 0.04, -0.1275, [0, 0.545, 0], { gloss: 0.6 }); P(bev(0.159, 0.02, 0.02, 0.004), 0x8a8e94, METAL, 0.09, h - 0.04, -0.1325, [0, -0.492, 0], { gloss: 0.6 });
  P(new THREE.CylinderGeometry(0.012, 0.012, 0.026, 10), 0x6a6e74, METAL, 0.02, h - 0.04, -0.17, [0, 0, 0], { gloss: 0.6 }); P(bev(0.05, 0.04, 0.03, 0.006), 0x8a8e94, METAL, 0.16, h - 0.01, -0.095, [0, 0, 0], { gloss: 0.6 });
  const c = Math.cos(ry), s = Math.sin(ry); ghost(k, x - Math.abs(c) * (w / 2 + 0.06) - Math.abs(s) * 0.09, 0, z - Math.abs(s) * (w / 2 + 0.06) - Math.abs(c) * 0.09, x + Math.abs(c) * (w / 2 + 0.06) + Math.abs(s) * 0.09, h + 0.06, z + Math.abs(s) * (w / 2 + 0.06) + Math.abs(c) * 0.09);
}
// a fire point: extinguishers on a stand (wet chemical, CO2), the fire blanket on the wall beside them
export function firePoint(k, x, z, ry) {
  const P = put(k, x, z, ry), RED = 0xc8102e;
  P(bev(0.5, 0.03, 0.26, 0.006), 0x2a2a2c, PAINT, 0, 0.015, -0.14, [0, 0, 0], { gloss: 0.4 }); P(bev(0.5, 0.22, 0.02, 0.006), 0x2a2a2c, PAINT, 0, 0.12, -0.02, [0, 0, 0], { gloss: 0.4 });
  for (const [lx, band, r] of [[-0.12, 0xf2e600, 0.075], [0.12, 0x111111, 0.065]]) {
    P(turned([[0, 0], [r, 0], [r, 0.5], [r * 0.75, 0.56], [0.025, 0.6], [0, 0.6]], 16), RED, PAINT, lx, 0.03, -0.14, [0, 0, 0], { gloss: 0.6 });
    P(new THREE.CylinderGeometry(r + 0.001, r + 0.001, 0.08, 16, 1, true), band, PAINT, lx, 0.42, -0.14, [0, 0, 0], { gloss: 0.5 });
    P(bev(0.04, 0.05, 0.1, 0.006), BL, PAINT, lx, 0.67, -0.14, [0, 0, 0], { gloss: 0.5 }); P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0.65, -0.1), V3(0.05, 0.6, -0.06), V3(0.07, 0.4, -0.06), V3(0.06, 0.25, -0.07)]), 8, 0.008, 6), BL, PAINT, lx, 0, -0.14, [0, 0, 0], { gloss: 0.4 }); }
  P(bev(0.26, 0.3, 0.05, 0.01), RED, PAINT, 0.55, 1.45, -0.025, [0, 0, 0], { gloss: 0.5 }); for (const s of [-1, 1]) P(bev(0.04, 0.08, 0.01, 0.004), 0xeeeeee, FABRIC, 0.55 + s * 0.08, 1.63, -0.04, [0, 0, 0], { gloss: 0.2 });      // the blanket's pouch, its tapes
  k.blockers.push({ x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3, y1: 0.7 });
}
// a kitchen clock on a wall (x, y, z, facing ry)
export function wallClock(k, x, y, z, ry, r = 0.16) {
  const P = put(k, x, z, ry, y);
  P(turned([[0, 0], [r, 0], [r, 0.035], [r - 0.012, 0.04], [0, 0.04]], 28).rotateX(-Math.PI / 2), 0xf2f2ee, PAINT, 0, 0, -0.002, [0, 0, 0], { gloss: 0.5 });
  P(ring(r - 0.006, 0.01, 32, 6), 0x2a2a2c, PAINT, 0, 0, -0.036, [0, 0, 0], { gloss: 0.6 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P(bev(0.008, i % 3 ? 0.018 : 0.03, 0.002, 0.001), 0x111111, PAINT, Math.sin(a) * (r - 0.035), Math.cos(a) * (r - 0.035), -0.041, [0, 0, -a], { gloss: 0.3 }); }
  P(bev(0.01, r * 0.5, 0.002, 0.001), 0x111111, PAINT, Math.sin(2.1) * r * 0.22, Math.cos(2.1) * r * 0.22, -0.043, [0, 0, -2.1], { gloss: 0.3 }); P(bev(0.007, r * 0.75, 0.002, 0.001), 0x111111, PAINT, Math.sin(4.9) * r * 0.33, Math.cos(4.9) * r * 0.33, -0.044, [0, 0, -4.9], { gloss: 0.3 });
}

// ---------------------------------------------------------------------------------------------------- the bar
// the customers' counter (x0..x1 deep, z0..z1 long, top at h; the customers on -x, the staff on +x): an oak front of
// fielded panels between pilasters on a plinth, the mahogany top with its arm-rest roll and a gilt bead, a brass foot
// rail; behind it, under the top's back edge, the staff's underbar: an ice well, bottle wells, a speed rail of bottles,
// a sink and drainer, glass-rack shelves, drip mats on the top, a pair of draught taps. Returns food spots on the top
export function bar2(k, x0, x1, z0, z1, h, { gap = null } = {}) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, L = z1 - z0, d = x1 - x0, P = put(k, x, z, Math.PI / 2), O = RC.OAK, M = 0x3a140a, G = 0.45, spots = [];
  // the front: a thin panelled skin, the back left open for the underbar
  P(bev(L - 0.04, 0.1, 0.16, 0.006), RC.DARKOAK, WOOD, 0, 0.05, -d / 2 + 0.1, [0, 0, 0], { gloss: 0.3, grain: X1 });
  P(bev(L - 0.02, h - 0.15, 0.06, 0.006), O, WOOD, 0, 0.1 + (h - 0.15) / 2, -d / 2 + 0.03, [0, 0, 0], { gloss: G, grain: UP });
  const n = Math.round(L / 0.9), bw = L / n;
  for (let i = 0; i < n; i++) framedFront(P, O, WOOD, -L / 2 + (i + 0.5) * bw, 0.1 + (h - 0.15) / 2, -d / 2, bw - 0.1, h - 0.3, { rail: 0.07, gloss: G });
  for (let i = 0; i <= n; i++) P(bev(0.08, h - 0.15, 0.03, 0.008, 2), shade(O, 0.85), WOOD, -L / 2 + i * bw + (i === 0 ? 0.04 : i === n ? -0.04 : 0), 0.1 + (h - 0.15) / 2, -d / 2 - 0.01, [0, 0, 0], { gloss: G, grain: UP });
  for (const s of [-1, 1]) P(bev(0.04, h - 0.05, d - 0.02, 0.006), O, WOOD, s * (L / 2 - 0.02), (h - 0.05) / 2, 0, [0, 0, 0], { gloss: G, grain: UP });      // the end panels
  // the top: mahogany, an arm-rest roll on the customers' edge, a gilt bead under it; a narrower lip on the staff side
  P(bev(L + 0.12, 0.05, d * 0.72 + 0.1, 0.02, 2), M, WOOD, 0, h - 0.025, -d / 2 + (d * 0.72 + 0.1) / 2 - 0.1, [0, 0, 0], { gloss: 0.6, grain: X1 });
  P(new THREE.CylinderGeometry(0.035, 0.035, L + 0.1, 14).rotateZ(Math.PI / 2), M, WOOD, 0, h - 0.025, -d / 2 - 0.08, [0, 0, 0], { gloss: 0.6, grain: X1 });
  P(new THREE.CylinderGeometry(0.006, 0.006, L, 8).rotateZ(Math.PI / 2), RC.GILT, METAL, 0, h - 0.056, -d / 2 - 0.006, [0, 0, 0], { gloss: 0.85 });
  P(new THREE.CylinderGeometry(0.025, 0.025, L - 0.2, 14).rotateZ(Math.PI / 2), RC.BRASS, METAL, 0, 0.2, -d / 2 - 0.16, [0, 0, 0], { gloss: 0.9 });      // foot rail
  for (let i = 0; i <= n; i++) { const lx = -L / 2 + 0.1 + i * (L - 0.2) / n; P(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0.2, -0.16), V3(0, 0.24, -0.1), V3(0, 0.28, 0.003)]), 6, 0.012, 6), RC.BRASS, METAL, lx, 0, -d / 2, [0, 0, 0], { gloss: 0.9 }); }
  // the underbar (staff side), stainless, under the top's back edge: top at uh
  const uh = 0.86, ud = d * 0.62, uz = d / 2 - ud / 2;
  P(bev(L - 0.1, uh - 0.12, ud - 0.02, 0.004), SS, METAL, 0, 0.12 + (uh - 0.12) / 2, uz, [0, 0, 0], o5);
  P(bev(L - 0.1, 0.03, ud, 0.004), SS2, METAL, 0, uh - 0.015, uz, [0, 0, 0], oT);
  let ux = -L / 2 + 0.25;
  const station = (sx) => {      // one station: ice well, bottle wells, a speed rail, a glass shelf under
    P(bev(0.6, 0.012, ud - 0.12, 0.004), 0xeef4f8, PAINT, sx, uh + 0.002, uz - 0.02, [0, 0, 0], { gloss: 0.4 });      // (the ice)
    for (const t of [-1, 1]) P(bev(0.012, 0.06, ud - 0.1, 0.003), SS2, METAL, sx + t * 0.31, uh + 0.03, uz - 0.02, [0, 0, 0], oT);
    for (let i = 0; i < 6; i++) { const bx = sx + 0.42 + (i % 3) * 0.1; const c = [0x2e6a2a, 0xc0a040, 0x1a1a1a, 0xd8e8f0, 0x7a1020, 0xa86a20][i];
      P(turned([[0, 0], [0.034, 0], [0.034, 0.18], [0.014, 0.24], [0.014, 0.28], [0, 0.28]], 8), c, GLAZE, bx, uh - 0.16, uz + ud / 2 - 0.05 - Math.floor(i / 3) * 0.1, [0, 0, 0], { gloss: 0.85 }); }      // (bottles in the wells)
    P(bev(0.7, 0.04, 0.06, 0.004), SS2, METAL, sx + 0.1, uh - 0.28, uz + ud / 2 + 0.02, [0, 0, 0], oT);      // the speed rail
    for (let i = 0; i < 6; i++) P(turned([[0, 0], [0.032, 0], [0.032, 0.17], [0.013, 0.23], [0.013, 0.27], [0, 0.27]], 8), [0x5a3a10, 0xd8e8f0, 0x2a5a2a, 0x8a1020, 0xc0a040, 0x1a1a1a][i], GLAZE, sx - 0.2 + i * 0.1, uh - 0.36, uz + ud / 2 + 0.02, [0, 0, 0], { gloss: 0.85 });
    P(bev(0.7, 0.015, ud - 0.06, 0.003), SS2, METAL, sx + 0.1, 0.4, uz, [0, 0, 0], oT);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) P(turned([[0, 0], [0.035, 0], [0.004, 0.012], [0.004, 0.08], [0.036, 0.12], [0.04, 0.17], [0, 0.17]], 8).rotateX(Math.PI), RC.GLASS, GLAZE, sx - 0.15 + i * 0.1, 0.59, uz - 0.08 + j * 0.12, [0, 0, 0], { gloss: 0.95 });
  };
  for (; ux < L / 2 - 0.9; ux += 1.6) { if (gap && Math.abs(-ux - (gap - z)) < 0.9) continue; station(ux); }
  // the sink and drainer under the taps
  { const sx = gap != null ? -(gap - z) : 0; P(bev(0.42, 0.01, ud - 0.14, 0.003), 0x8a9aa8, GLAZE, sx, uh - 0.05, uz, [0, 0, 0], { gloss: 0.95 }); for (let i = 0; i < 8; i++) P(bev(0.006, 0.006, ud - 0.14, 0.002), SSD, METAL, sx + 0.3 + i * 0.03, uh + 0.003, uz, [0, 0, 0], { gloss: 0.7 }); }
  // the draught taps on the top (their pump clips: restaurant.js's signs) and drip mats
  const taps = [];
  { const tz = gap != null ? gap : z, ty = h;
    for (const s of [-1, 1]) { const lx = -(tz - z) + s * 0.16;
      P(turned([[0, 0], [0.05, 0], [0.05, 0.01], [0.03, 0.02], [0.022, 0.03], [0.022, 0.32], [0.028, 0.34], [0, 0.35]], 14), 0xd8dadc, METAL, lx, ty, 0.06, [0, 0, 0], { gloss: 0.9 });
      P(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 10).rotateX(Math.PI / 2), 0xd8dadc, METAL, lx, ty + 0.3, 0.0, [0, 0, 0], { gloss: 0.9 }); P(new THREE.CylinderGeometry(0.01, 0.008, 0.05, 8), 0xd8dadc, METAL, lx, ty + 0.27, -0.055, [0, 0, 0], { gloss: 0.9 });
      P(turned([[0, 0], [0.012, 0], [0.016, 0.1], [0.02, 0.2], [0.016, 0.22], [0, 0.22]], 10), 0x1a1a1a, PAINT, lx, ty + 0.31, 0.0, [0, 0, 0], { gloss: 0.5 });
      taps.push({ x: x - 0.0205, z: tz - s * 0.16, y: ty + 0.45 });      // (the front of its handle, where the badge clips on)
      P(bev(0.32, 0.01, 0.16, 0.004), 0x1a1a1a, LEATHER, lx, ty + 0.005, -0.08, [0, 0, 0], { gloss: 0.2 }); } }
  for (const zz of [z0 + 0.5, z1 - 0.5]) P(bev(0.4, 0.008, 0.25, 0.004), 0x2a1a10, LEATHER, -(zz - z), h + 0.004, -0.05, [0, 0, 0], { gloss: 0.2 });
  for (let zz = z0 + 0.4; zz < z1 - 0.2; zz += 1.2) if (gap == null || Math.abs(zz - gap) > 0.6) spots.push([x - 0.05, h + 0.08, zz]);
  k.colliders.push({ min: V3(x0 - 0.1, h - 0.05, z0 - 0.06), max: V3(x0 + d * 0.72, h, z1 + 0.06) }); k.blockers.push({ x0, x1, z0, z1, y1: h }); ghost(k, x0, 0, z0, x0 + 0.12, h, z1);
  return { spots, taps };
}
// the back bar against the wall at x (facing -x), z0..z1: the lower cupboards (d deep, top at h: glass-door bottle
// fridges, a glass washer, cupboards with panelled doors) under a marble top; above it, set back, the upper case:
// pilasters dividing bays, a mirror in each, two glass shelves of spirits on brass brackets with a light strip, a
// frieze, wine racked in cubbies over that, a cornice; the middle bay's rack gives way to a board (restaurant.js puts
// its lettering on). Returns { spots (on the top), board: the middle bay's board [x, y, z, w, h], bulbs }
export function backBar(k, x, z0, z1, { d = 0.6, h = 0.92, up = 0.32, top = 2.95, open = [] } = {}) {
  const L = z1 - z0, zc = (z0 + z1) / 2, P = put(k, x - d / 2, zc, Math.PI / 2), Pu = put(k, x - up / 2, zc, Math.PI / 2), O = RC.OAK, M = 0x3a140a, spots = [], bulbs = [];
  // the lower run: 0.6 units, from -L/2 (world z0... local x runs toward -z)
  const nu = Math.round(L / 0.6), uw = L / nu, kinds = [];
  for (let i = 0; i < nu; i++) kinds.push(i === 1 ? 'washer' : (i >= 2 && i <= 4) || (i >= nu - 5 && i <= nu - 3) ? 'glass' : 'door');
  P(bev(L - 0.02, 0.1, d - 0.08, 0.006), RC.DARKOAK, WOOD, 0, 0.05, 0.04, [0, 0, 0], { gloss: 0.3, grain: X1 });
  // the carcass: solid oak behind the doors; behind the glass doors the fridges' black insides, a steel back
  const c0 = 0.1, c1 = h - 0.04, cz = -d / 2 + 0.04, cd = d / 2 - cz, IN = 0x1c1c1e, panes = [];
  for (let i = 0; i < nu;) { let j = i; const gl = kinds[i] === 'glass'; while (j < nu && (kinds[j] === 'glass') === gl) j++;
    const a = -L / 2 + i * uw + (i ? 0 : 0.005), b = -L / 2 + j * uw - (j < nu ? 0 : 0.005);
    if (!gl) P(bev(b - a, c1 - c0, cd, 0.006), O, WOOD, (a + b) / 2, (c0 + c1) / 2, cz + cd / 2, [0, 0, 0], { gloss: 0.4, grain: UP });
    else { P(bev(b - a, c1 - c0, 0.02, 0.004), 0x6a7078, METAL, (a + b) / 2, (c0 + c1) / 2, d / 2 - 0.01, [0, 0, 0], { gloss: 0.6 });
      for (const [yy, hh] of [[c0 + 0.02, 0.04], [c1 - 0.01, 0.02]]) P(bev(b - a, hh, cd - 0.02, 0.004), IN, METAL, (a + b) / 2, yy, cz + (cd - 0.02) / 2, [0, 0, 0], { gloss: 0.4 });
      for (let t = i; t <= j; t++) P(bev(0.02, c1 - c0 - 0.06, cd - 0.02, 0.004), IN, METAL, Math.min(b - 0.01, Math.max(a + 0.01, -L / 2 + t * uw)), (c0 + 0.04 + c1 - 0.02) / 2, cz + (cd - 0.02) / 2, [0, 0, 0], { gloss: 0.4 }); }
    i = j; }
  kinds.forEach((kd, i) => { const lx = -L / 2 + (i + 0.5) * uw, fy = 0.1 + (h - 0.16) / 2, fh = h - 0.18;
    if (kd === 'glass') { const sw = 0.035, fw2 = uw - 0.012, fz = -d / 2 + 0.025;      // a black frame round the glass
      for (const s of [-1, 1]) { P(bev(sw, fh, 0.03, 0.004), BL, METAL, lx + s * (fw2 / 2 - sw / 2), fy, fz, [0, 0, 0], { gloss: 0.6 }); P(bev(fw2 - 2 * sw, sw, 0.03, 0.004), BL, METAL, lx, fy + s * (fh / 2 - sw / 2), fz, [0, 0, 0], { gloss: 0.6 }); }
      panes.push([fw2 - 2 * sw + 0.01, fh - 2 * sw + 0.01, x - d / 2 + fz, fy, zc - lx, -Math.PI / 2]);
      P(bev(uw - 0.02, 0.01, cd - 0.04, 0.003), 0x3a3a3c, METAL, lx, 0.135 + fh / 2, cz + 0.02 + (cd - 0.04) / 2, [0, 0, 0], { gloss: 0.5 });      // (a shelf)
      for (let r = 0; r < 2; r++) for (let j = 0; j < 6; j++) { const c = [[0xd8c060, 0x8a5a20, 0xe8e0b0], [0x2e6a2a, 0x7a1020, 0xc8d8c0]][(i + r) % 2][j % 3];
        P(turned([[0, 0], [0.028, 0], [0.028, 0.14], [0.011, 0.19], [0.011, 0.23], [0, 0.23]], 8), c, GLAZE, lx - uw / 2 + 0.07 + j * (uw - 0.14) / 5, 0.14 + r * fh / 2, -d / 2 + 0.14, [0, 0, 0], { gloss: 0.85 }); }
      P(bev(uw - 0.08, 0.008, 0.012, 0.002), 0xfff4d0, PAINT, lx, c1 - 0.024, cz + 0.03, [0, 0, 0], { gloss: 0.1 });      // (its light)
      barHandle(P, lx + fw2 / 2 - sw / 2, fy, fz - 0.015, fh * 0.5, true); }
    else if (kd === 'washer') { P(bev(uw - 0.012, fh, 0.03, 0.006), SS2, METAL, lx, fy, -d / 2 + 0.025, [0, 0, 0], o5); barHandle(P, lx, fy + fh / 2 - 0.08, -d / 2 + 0.01, uw - 0.2);
      P(bev(0.12, 0.04, 0.006, 0.002), 0x2a2a2c, PAINT, lx, fy + fh / 2 - 0.16, -d / 2 + 0.007, [0, 0, 0], { gloss: 0.5 }); }
    else { framedFront(P, O, WOOD, lx, fy, -d / 2 + 0.04, uw - 0.02, fh, { rail: 0.06, gloss: 0.4 }); P(turned([[0, 0], [0.01, 0], [0.014, 0.01], [0.008, 0.02], [0, 0.024]], 10).rotateX(-Math.PI / 2), RC.BRASS, METAL, lx + uw / 2 - 0.04, fy + fh / 2 - 0.1, -d / 2 + 0.022, [0, 0, 0], { gloss: 0.85 }); } });
  P(bev(L + 0.04, 0.04, d + 0.03, 0.008), 0x2a2624, STONE, 0, h - 0.02, -0.015, [0, 0, 0], { gloss: 0.7 });      // the top: dark marble
  k.colliders.push({ min: V3(x - d, 0, z0), max: V3(x, h, z1) }); k.blockers.push({ x0: x - d, x1: x, z0, z1, y1: h }); ghost(k, x - d, 0, z0, x, h, z1);
  // the upper case
  const nb = Math.max(3, Math.round(L / 1.45)), bwid = L / nb, y0 = h + 0.02, mirTop = 1.95, frz = 2.06, rk0 = 2.1, rk1 = top - 0.12, mid = Math.floor(nb / 2);
  Pu(bev(L, top - y0, 0.02, 0.004), 0x1e0e06, WOOD, 0, (y0 + top) / 2, up / 2 - 0.01, [0, 0, 0], { gloss: 0.3, grain: UP });      // the case's back
  for (let i = 0; i <= nb; i++) { const lx = -L / 2 + i * bwid + (i === 0 ? 0.045 : i === nb ? -0.045 : 0);      // pilasters, fluted, with bases and capitals
    Pu(bev(0.09, top - y0 - 0.1, up, 0.008), M, WOOD, lx, y0 + (top - y0 - 0.1) / 2, 0, [0, 0, 0], { gloss: 0.5, grain: UP });
    for (let f = 0; f < 3; f++) Pu(new THREE.CylinderGeometry(0.007, 0.007, top - y0 - 0.4, 6), shade(M, 0.75), WOOD, lx - 0.025 + f * 0.025, y0 + (top - y0) / 2, -up / 2 - 0.002, [0, 0, 0], { gloss: 0.5 });
    Pu(bev(0.12, 0.08, up + 0.03, 0.01, 2), RC.GILT, METAL, lx, top - 0.14, -0.015, [0, 0, 0], { gloss: 0.75 }); }
  Pu(bev(L + 0.1, 0.1, up + 0.08, 0.012, 2), M, WOOD, 0, top - 0.05, -0.04, [0, 0, 0], { gloss: 0.55, grain: X1 });      // the cornice
  Pu(new THREE.CylinderGeometry(0.008, 0.008, L + 0.1, 8).rotateZ(Math.PI / 2), RC.GILT, METAL, 0, top - 0.1, -up / 2 - 0.08, [0, 0, 0], { gloss: 0.85 });
  Pu(bev(L, 0.08, up, 0.008), M, WOOD, 0, frz, 0, [0, 0, 0], { gloss: 0.5, grain: X1 });      // the frieze between the mirrors and the racks
  Pu(new THREE.CylinderGeometry(0.006, 0.006, L, 8).rotateZ(Math.PI / 2), RC.GILT, METAL, 0, frz - 0.04, -up / 2 - 0.002, [0, 0, 0], { gloss: 0.85 });
  let board = null;
  const SPIRIT = [0x5a3010, 0xd8e8f0, 0x2a5a2a, 0x8a1020, 0xc0a040, 0x1a1a1a, 0xe8d090, 0x3a6a8a, 0x9a4a10];
  for (let b = 0; b < nb; b++) { const lx = -L / 2 + (b + 0.5) * bwid, iw = bwid - 0.09;
    Pu(bev(iw, mirTop - y0 - 0.02, 0.006, 0.002), 0xb8c4c8, GLAZE, lx, (y0 + mirTop) / 2, up / 2 - 0.024, [0, 0, 0], { gloss: 0.97 });      // the mirror
    const isOpen = open.includes(b);      // (an open bay: the counter clear under it for the coffee machine, cups on the one shelf)
    if (isOpen) { Pu(bev(iw, 0.012, up - 0.06, 0.003), 0xd8eef2, GLAZE, lx, 1.68, 0.0, [0, 0, 0], { gloss: 0.95 });
      for (const s of [-1, 1]) Pu(new THREE.TorusGeometry(0.06, 0.006, 5, 10, Math.PI / 2), RC.BRASS, METAL, lx + s * (iw / 2 - 0.1), 1.62, up / 2 - 0.08, [0, Math.PI / 2, Math.PI], { gloss: 0.85 });
      for (let j = 0; j < Math.floor((iw - 0.1) / 0.09); j++) for (let t = 0; t < 2; t++) Pu(turned([[0, 0], [0.03, 0], [0.04, 0.06], [0.042, 0.065], [0, 0.065]], 12), RC.CHINA, GLAZE, lx - iw / 2 + 0.08 + j * 0.09, 1.686 + t * 0.066, -0.02, [0, 0, 0], { gloss: 0.85 });
      bulbs.push([x - up / 2 - 0.1, 1.93, zc - lx]); }
    for (const sy of isOpen ? [] : [1.3, 1.64]) { Pu(bev(iw, 0.012, up - 0.06, 0.003), 0xd8eef2, GLAZE, lx, sy, 0.0, [0, 0, 0], { gloss: 0.95 });      // a glass shelf on brass brackets
      for (const s of [-1, 1]) Pu(new THREE.TorusGeometry(0.06, 0.006, 5, 10, Math.PI / 2), RC.BRASS, METAL, lx + s * (iw / 2 - 0.1), sy - 0.06, up / 2 - 0.08, [0, Math.PI / 2, Math.PI], { gloss: 0.85 });
      R = 900 + b * 17 + Math.round(sy * 10);
      for (let j = 0; j < Math.floor((iw - 0.1) / 0.1); j++) { const c = SPIRIT[Math.floor(rnd() * SPIRIT.length)], tall = 0.22 + rnd() * 0.1, sq = rnd() < 0.3;
        Pu(sq ? bev(0.07, tall * 0.7, 0.07, 0.01).translate(0, tall * 0.35, 0) : turned([[0, 0], [0.033, 0], [0.034, tall * 0.62], [0.014, tall * 0.82], [0.013, tall], [0, tall]], 9), c, GLAZE, lx - iw / 2 + 0.08 + j * 0.1, sy + 0.006, -0.01, [0, 0, 0], { gloss: 0.85 });
        if (sq) Pu(new THREE.CylinderGeometry(0.015, 0.015, 0.05, 8), 0x1a1a1a, PAINT, lx - iw / 2 + 0.08 + j * 0.1, sy + 0.006 + tall * 0.7 + 0.025, -0.01, [0, 0, 0], { gloss: 0.4 });
        Pu(bev(0.05, 0.05, 0.002, 0.001), [0xf0e8d0, 0x1a1a1a, 0xd4af37][Math.floor(rnd() * 3)], PAINT, lx - iw / 2 + 0.08 + j * 0.1, sy + 0.006 + tall * 0.3, -0.045 - (sq ? 0 : 0.0), [0, 0, 0], { gloss: 0.3 }); }
      bulbs.push([x - up / 2 - 0.1, sy + 0.25, zc - lx]); }
    if (b === mid) { board = [x - up + 0.01, (rk0 + rk1) / 2, zc - lx, iw - 0.1, rk1 - rk0 - 0.12]; Pu(bev(iw, rk1 - rk0, up - 0.02, 0.004), M, WOOD, lx, (rk0 + rk1) / 2, 0.0, [0, 0, 0], { gloss: 0.5 }); continue; }
    // wine in cubbies over the frieze
    const nc = Math.floor(iw / 0.12), nr = Math.floor((rk1 - rk0) / 0.12), cw = iw / nc, ch = (rk1 - rk0) / nr;
    for (let j = 0; j <= nr; j++) Pu(bev(iw, 0.012, up - 0.02, 0.003), 0x5a2e16, WOOD, lx, rk0 + j * ch, 0, [0, 0, 0], { gloss: 0.35, grain: X1 });
    for (let i = 1; i < nc; i++) Pu(bev(0.012, rk1 - rk0, up - 0.02, 0.003), 0x5a2e16, WOOD, lx - iw / 2 + i * cw, (rk0 + rk1) / 2, 0, [0, 0, 0], { gloss: 0.35, grain: UP });
    R = 300 + b * 41;
    for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) { if (rnd() < 0.06) continue; const bx = lx - iw / 2 + (i + 0.5) * cw, by = rk0 + j * ch + 0.006 + 0.033;
      Pu(turned([[0.0, -0.1], [0.036, -0.1], [0.036, 0.02], [0.03, 0.05], [0.015, 0.075], [0.013, 0.12], [0.014, 0.13], [0, 0.13]], 7).rotateX(-Math.PI / 2), [0x1f3a1c, 0x2a1a10, 0x16301e, 0x3a2410][Math.floor(rnd() * 4)], GLAZE, bx, by, -0.0, [0, 0, 0], { gloss: 0.85 });
      Pu(turned([[0.0, 0.085], [0.0145, 0.085], [0.0145, 0.132], [0, 0.132]], 7).rotateX(-Math.PI / 2), [0x7a1020, 0xc9a24a, 0x1a1a1a, 0x5a0f18, 0xe0d8c0][Math.floor(rnd() * 5)], METAL, bx, by, -0.0005, [0, 0, 0], { gloss: 0.7 }); }
  }
  ghost(k, x - up, y0, z0, x, top, z1);
  for (let zz = z0 + 0.6; zz < z1 - 0.3; zz += 1.4) spots.push([x - d + 0.15, h + 0.08, zz]);
  return { spots, board, bulbs, panes };
}
// an overhead glass rack hung over the bar from the ceiling (x0..x1 across, z0..z1 along): two rails on drop rods,
// wine glasses hanging upside down by their feet between the slats
export function glassRack(k, x0, x1, z0, z1, y, ceil) {
  const P = put(k, 0, 0, 0), C = 0x3a140a;
  for (const zz of [z0, z1]) for (const xx of [x0, x1]) P(new THREE.CylinderGeometry(0.008, 0.008, ceil - y, 8), RC.BRASS, METAL, xx, (ceil + y) / 2, zz, [0, 0, 0], { gloss: 0.85 });
  for (const xx of [x0, x1]) P(bev(0.06, 0.04, z1 - z0 + 0.1, 0.008), C, WOOD, xx, y, (z0 + z1) / 2, [0, 0, 0], { gloss: 0.5, grain: Z1 });
  const n = Math.floor((x1 - x0) / 0.11);
  for (let i = 1; i < n; i++) { const xx = x0 + i * (x1 - x0) / n; P(bev(0.012, 0.03, z1 - z0, 0.003), 0x9a8a7a, METAL, xx, y - 0.02, (z0 + z1) / 2, [0, 0, 0], { gloss: 0.6 });
    if (i % 2) continue; for (let zz = z0 + 0.12; zz < z1 - 0.06; zz += 0.11) P(turned([[0, 0], [0.034, 0], [0.004, 0.01], [0.004, 0.09], [0.036, 0.13], [0.042, 0.19], [0.038, 0.21], [0, 0.21]], 10).rotateX(Math.PI), RC.GLASS, GLAZE, xx + 0.055, y - 0.04, zz, [0, 0, 0], { gloss: 0.95 }); }
}
// the coffee machine: a two-group espresso machine on the back bar top (x, y, z, facing ry), its grinder beside it
export function espresso(k, x, y, z, ry) {
  const P = put(k, x, z, ry, y), C = 0xd8dadc;
  P(bev(0.7, 0.42, 0.5, 0.03, 2), C, METAL, 0, 0.21, 0, [0, 0, 0], { gloss: 0.9 });
  P(bev(0.66, 0.05, 0.48, 0.01), 0x2a2a2c, METAL, 0, 0.445, 0, [0, 0, 0], { gloss: 0.5 });      // the cup warmer
  for (let i = 0; i < 6; i++) P(turned([[0, 0], [0.03, 0], [0.04, 0.06], [0.042, 0.065], [0, 0.065]], 12), RC.CHINA, GLAZE, -0.25 + i * 0.1, 0.47, 0.08, [0, 0, 0], { gloss: 0.85 });
  for (const s of [-1, 1]) { P(turned([[0, 0], [0.04, 0], [0.04, 0.04], [0.03, 0.05], [0, 0.05]], 14).rotateX(Math.PI), C, METAL, s * 0.16, 0.32, -0.27, [0, 0, 0], { gloss: 0.9 });
    P(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8).rotateX(Math.PI / 2 - 0.2), BL, PAINT, s * 0.16, 0.25, -0.36, [0, 0, 0], { gloss: 0.5 }); }
  P(bev(0.64, 0.03, 0.14, 0.004), 0x3a3a3c, METAL, 0, 0.05, -0.3, [0, 0, 0], { gloss: 0.6 });      // the drip tray
  P(new THREE.CylinderGeometry(0.007, 0.007, 0.18, 8).rotateX(0.3), C, METAL, 0.29, 0.25, -0.27, [0, 0, 0], { gloss: 0.9 });      // the steam wand
  P(bev(0.16, 0.3, 0.2, 0.02), BL, PAINT, 0.5, 0.15, 0.05, [0, 0, 0], { gloss: 0.6 }); P(turned([[0, 0], [0.07, 0], [0.08, 0.14], [0.06, 0.18], [0, 0.18]], 12), 0x6a4a2a, GLAZE, 0.5, 0.3, 0.05, [0, 0, 0], { gloss: 0.8 });
}
// the till: a card-reader, a screen on a stand turned to the staff, the cash drawer
export function till(k, x, y, z, ry) {
  const P = put(k, x, z, ry, y);
  P(bev(0.34, 0.07, 0.25, 0.01), 0x2a2a2c, PAINT, 0, 0.035, 0, [0, 0, 0], { gloss: 0.5 });
  P(new THREE.CylinderGeometry(0.025, 0.035, 0.16, 10), 0x2a2a2c, METAL, 0, 0.15, 0.05, [0, 0, 0], { gloss: 0.6 });
  P(bev(0.32, 0.22, 0.035, 0.01).rotateX(0.25), 0x111111, PAINT, 0, 0.32, 0.03, [0, 0, 0], { gloss: 0.7 }); P(bev(0.29, 0.19, 0.004, 0.002).translate(0, 0, -0.0195).rotateX(0.25), 0x3a6aa8, GLAZE, 0, 0.32, 0.03, [0, 0, 0], { gloss: 0.9 });
  P(bev(0.07, 0.14, 0.03, 0.01).rotateX(0.6), 0x1a1a1a, PAINT, 0.24, 0.066, -0.04, [0, 0, 0], { gloss: 0.6 }); P(bev(0.05, 0.035, 0.003, 0.002).translate(0, 0.03, -0.0165).rotateX(0.6), 0x7ac0ff, GLAZE, 0.24, 0.066, -0.04, [0, 0, 0], { gloss: 0.9 });
}
// a waiter's station: a mahogany sideboard against a wall (x, z its footprint's middle, facing ry), w x d x h, drawers
// of cutlery, cupboards, napkins and side plates on it, water jugs, a basket of bread, the cutlery tray. Returns spots
export function waiterStation(k, x, z, ry, w, d = 0.55, h = 0.95) {
  const P = put(k, x, z, ry), O = RC.OAK, M = 0x3a140a;
  P(bev(w - 0.04, 0.1, d - 0.08, 0.006), RC.DARKOAK, WOOD, 0, 0.05, 0.03, [0, 0, 0], { gloss: 0.3 });
  P(bev(w, h - 0.14, d - 0.03, 0.006), O, WOOD, 0, 0.1 + (h - 0.14) / 2, 0.01, [0, 0, 0], { gloss: 0.4, grain: UP });
  const n = Math.max(2, Math.round(w / 0.55)), cw = w / n;
  for (let i = 0; i < n; i++) { const lx = -w / 2 + (i + 0.5) * cw;
    framedFront(P, O, WOOD, lx, h - 0.16, -d / 2 + 0.025, cw - 0.03, 0.16, { rail: 0.03, gloss: 0.4, fielded: false }); P(new THREE.SphereGeometry(0.014, 8, 6), RC.BRASS, METAL, lx, h - 0.16, -d / 2 + 0.002, [0, 0, 0], { gloss: 0.85 });
    framedFront(P, O, WOOD, lx, 0.1 + (h - 0.36) / 2 + 0.02, -d / 2 + 0.025, cw - 0.03, h - 0.42, { rail: 0.05, gloss: 0.4 }); P(new THREE.SphereGeometry(0.014, 8, 6), RC.BRASS, METAL, lx + (i % 2 ? -1 : 1) * (cw / 2 - 0.04), 0.5, -d / 2 - 0.005, [0, 0, 0], { gloss: 0.85 }); }
  P(bev(w + 0.04, 0.04, d + 0.03, 0.01, 2), M, WOOD, 0, h - 0.02, -0.005, [0, 0, 0], { gloss: 0.55, grain: X1 });
  // the things on it: a stack of side plates, folded napkins, two water jugs, a cutlery tray, a bread basket
  for (let i = 0; i < 8; i++) P(turned([[0, 0], [0.05, 0], [0.06, 0.003], [0.085, 0.01], [0.085, 0.013], [0, 0.013]], 18), RC.CHINA, GLAZE, -w / 2 + 0.2, h + i * 0.013, 0.02, [0, 0, 0], { gloss: 0.85 });
  for (let i = 0; i < 6; i++) P(cushion(0.13, 0.025, 0.13, 0.01, 0.006), RC.LINEN, FABRIC, -w / 2 + 0.45, h + 0.013 + i * 0.026, 0.02, [0, 0.1 * Math.sin(i * 3), 0], { gloss: 0.1 });
  for (const s of [0, 1]) P(turned([[0, 0], [0.05, 0], [0.055, 0.04], [0.05, 0.16], [0.04, 0.2], [0.045, 0.23], [0.04, 0.23], [0, 0.22]], 14), RC.GLASS, GLAZE, -w / 2 + 0.72 + s * 0.14, h, -0.05, [0, 0, 0], { gloss: 0.95 });
  P(bev(0.36, 0.06, 0.26, 0.01), 0x6a4020, WOOD, w / 2 - 0.62, h + 0.03, 0.04, [0, 0, 0], { gloss: 0.4 }); for (let i = 0; i < 3; i++) P(bev(0.004, 0.05, 0.24, 0.001), 0x6a4020, WOOD, w / 2 - 0.74 + i * 0.12, h + 0.035, 0.04, [0, 0, 0], { gloss: 0.4 });
  for (let i = 0; i < 9; i++) P(bev(0.016, 0.004, 0.19, 0.0015), RC.STEEL, METAL, w / 2 - 0.77 + (i % 3) * 0.12 + Math.floor(i / 3) * 0.03, h + 0.012, 0.04, [0, 0, 0], { gloss: 0.9 });
  P(turned([[0, 0], [0.1, 0], [0.16, 0.05], [0.17, 0.08], [0.165, 0.082], [0.15, 0.06], [0, 0.01]], 16).scale(1, 1, 0.7), 0xb08a4a, FABRIC, w / 2 - 0.22, h, 0.0, [0, 0, 0], { gloss: 0.2 });      // the bread basket
  const c = Math.cos(ry), s = Math.sin(ry), hw = Math.abs(w / 2 * c) + Math.abs(d / 2 * s), hd = Math.abs(w / 2 * s) + Math.abs(d / 2 * c);
  k.colliders.push({ min: V3(x - hw, 0, z - hd), max: V3(x + hw, h, z + hd) }); k.blockers.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y1: h }); ghost(k, x - hw, 0, z - hd, x + hw, h, z + hd);
  return [[x + (w / 2 - 0.22) * c, h + 0.1, z - (w / 2 - 0.22) * s]];
}
// rubber anti-fatigue mats on the floor behind the bar (x0..x1, z0..z1): a black perforated mat with bevelled edges
export function barMat(k, x0, x1, z0, z1) {
  const P = put(k, (x0 + x1) / 2, (z0 + z1) / 2, 0), w = x1 - x0, d = z1 - z0;
  P(bev(w, 0.014, d, 0.006), 0x161616, LEATHER, 0, 0.007, 0, [0, 0, 0], { gloss: 0.15 });
  for (let i = 0; i < Math.floor(w / 0.06); i++) P(bev(0.02, 0.003, d - 0.08, 0.001), 0x0a0a0a, LEATHER, -w / 2 + 0.04 + i * 0.06, 0.0145, 0, [0, 0, 0], { gloss: 0.1 });
}

// ---------------------------------------------------------------------------------------------------- the foyer's doors
// world box of a part of a wall fitting (local x a0..a1, y y0..y1, z z0..z1 in put's frame at (x, z) turned ry)
function wbox(x, z, ry, a0, a1, y0, y1, z0, z1) {
  const c = Math.cos(ry), s = Math.sin(ry), P = [[a0, z0], [a1, z0], [a0, z1], [a1, z1]].map(([lx, lz]) => [x + lx * c + lz * s, z - lx * s + lz * c]);
  return [Math.min(...P.map(p => p[0])), y0, Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), y1, Math.max(...P.map(p => p[1]))];
}
// the way in, on a wall face ((x, z) the middle of the opening on the face, ry so local -z is into the room): a pair of
// glazed mahogany doors (bevelled glass over a fielded panel, a brass push plate on each meeting stile, kick plates, a
// beaded astragal) in a frame with a glazed light over the transom, between fluted pilasters on plinths under a frieze
// and a cornice; a brass threshold; inside, a coir mat sunk in a brass-edged well. They're shut (the street is a
// picture behind the glass): returns the panes [w, h, x, y, z, ry] for the level's glass and where the picture goes
export function entranceDoors(k, x, z, ry, { w = 1.7, h = 2.3, fan = 0.5, mat = 0.9 } = {}) {
  const P = put(k, x, z, ry), M = 0x4a1c10, MD = shade(M, 0.8), B = RC.BRASS, o = { gloss: 0.5, grain: UP }, oX = { gloss: 0.5, grain: X1 }, oB = { gloss: 0.85 };
  const c = Math.cos(ry), s = Math.sin(ry), Wp = (lx, y, lz) => [x + lx * c + lz * s, y, z - lx * s + lz * c], panes = [];
  const fd = 0.12, fw = 0.07, top = h + fan + fw, pw = 0.2, px = w / 2 + fw + 0.02 + pw / 2;
  // the frame (jambs, transom, head) and the light over the doors with its glazing bars
  for (const sd of [-1, 1]) P(bev(fw, top, fd, 0.008), M, WOOD, sd * (w / 2 + fw / 2), top / 2, -fd / 2, [0, 0, 0], o);
  P(bev(w, 0.08, fd, 0.008), M, WOOD, 0, h + 0.04, -fd / 2, [0, 0, 0], oX); P(bev(w + 2 * fw, fw, fd, 0.008), M, WOOD, 0, top - fw / 2, -fd / 2, [0, 0, 0], oX);
  for (let i = 1; i < 4; i++) P(bev(0.03, fan - 0.08, 0.05, 0.006), M, WOOD, -w / 2 + i * w / 4, h + 0.08 + (fan - 0.08) / 2, -0.06, [0, 0, 0], o);
  for (let i = 0; i < 4; i++) panes.push([w / 4 - 0.03, fan - 0.08, ...Wp(-w / 2 + (i + 0.5) * w / 4, h + 0.08 + (fan - 0.08) / 2, -0.06), ry]);
  // the leaves
  const lw = w / 2 - 0.006, t = 0.05, lz = -0.06, st = 0.11, g0 = 0.98, g1 = h - 0.12, fz = lz - t / 2;
  for (const sd of [-1, 1]) { const cx = sd * w / 4, iw = lw - 2 * st;
    for (const e of [-1, 1]) P(bev(st, h - 0.006, t, 0.006), M, WOOD, cx + e * (lw / 2 - st / 2), h / 2, lz, [0, 0, 0], o);
    P(bev(iw + 0.004, h - g1, t, 0.006), M, WOOD, cx, (g1 + h) / 2, lz, [0, 0, 0], oX);
    P(bev(iw + 0.004, 0.16, t, 0.006), M, WOOD, cx, g0 - 0.08, lz, [0, 0, 0], oX);
    P(bev(iw + 0.004, 0.24, t, 0.006), M, WOOD, cx, 0.12, lz, [0, 0, 0], oX);
    P(bev(iw + 0.004, g0 - 0.16 - 0.24 + 0.004, 0.024, 0.004), MD, WOOD, cx, (0.24 + g0 - 0.16) / 2, lz, [0, 0, 0], o);      // the lower panel, sunk
    P(bev(iw - 0.07, g0 - 0.16 - 0.24 - 0.07, 0.04, 0.014, 2), M, WOOD, cx, (0.24 + g0 - 0.16) / 2, lz, [0, 0, 0], o);       // its raised field
    for (const [bw, bh, bx, by] of [[iw, 0.014, 0, g0 + 0.007], [iw, 0.014, 0, g1 - 0.007], [0.014, g1 - g0, -iw / 2 + 0.007, (g0 + g1) / 2], [0.014, g1 - g0, iw / 2 - 0.007, (g0 + g1) / 2]])
      P(bev(bw, bh, 0.012, 0.004), B, METAL, cx + bx, by, fz - 0.004, [0, 0, 0], oB);      // the brass glazing beads
    panes.push([iw, g1 - g0, ...Wp(cx, (g0 + g1) / 2, lz), ry]);
    P(bev(0.09, 0.32, 0.003, 0.002), B, METAL, cx - sd * (lw / 2 - st / 2), 1.16, fz - 0.0015, [0, 0, 0], oB);      // the push plate on the meeting stile
    P(bev(lw - 0.03, 0.2, 0.003, 0.002), B, METAL, cx, 0.115, fz - 0.0015, [0, 0, 0], { gloss: 0.8, grain: X1 });      // the kick plate
    for (const yy of [0.3, h / 2, h - 0.3]) P(new THREE.CylinderGeometry(0.011, 0.011, 0.1, 10), B, METAL, sd * (w / 2 - 0.003), yy, lz + t / 2, [0, 0, 0], oB);      // hinge knuckles
  }
  P(new THREE.CylinderGeometry(0.012, 0.012, h - 0.02, 8), MD, WOOD, 0, h / 2, fz - 0.006, [0, 0, 0], o);      // the astragal over the meeting stiles
  P(bev(w + 0.02, 0.012, 0.13, 0.004), B, METAL, 0, 0.006, -0.065, [0, 0, 0], { gloss: 0.8, grain: X1 });      // the threshold
  // the surround: fluted pilasters on plinths with moulded caps, a frieze and a cornice with a gilt bead
  for (const sd of [-1, 1]) { const lx = sd * px;
    P(bev(pw + 0.04, 0.32, 0.08, 0.008), M, WOOD, lx, 0.16, -0.04, [0, 0, 0], o);
    P(bev(pw, top - 0.32, 0.06, 0.008), M, WOOD, lx, 0.32 + (top - 0.32) / 2, -0.03, [0, 0, 0], o);
    for (let f = -1; f <= 1; f++) P(bev(0.026, top - 0.62, 0.006, 0.003), MD, WOOD, lx + f * 0.055, 0.32 + (top - 0.32) / 2, -0.0605, [0, 0, 0], o);
    P(bev(pw + 0.05, 0.1, 0.085, 0.008, 2), M, WOOD, lx, top - 0.05, -0.0425, [0, 0, 0], oX);
    P(new THREE.CylinderGeometry(0.008, 0.008, pw + 0.05, 8).rotateZ(Math.PI / 2), RC.GILT, METAL, lx, top - 0.1, -0.087, [0, 0, 0], oB); }
  for (const sd of [-1, 1]) P(bev(px + pw / 2 - w / 2 - fw + 0.004, top, 0.01, 0.002), MD, WOOD, sd * (w / 2 + fw + px + pw / 2) / 2, top / 2, -0.005, [0, 0, 0], o);      // (the reveal between the frame and the pilaster)
  const ew = 2 * px + pw + 0.1;
  P(bev(ew, 0.2, 0.07, 0.008), M, WOOD, 0, top + 0.1, -0.035, [0, 0, 0], oX);
  P(bev(ew + 0.1, 0.07, 0.14, 0.012, 2), M, WOOD, 0, top + 0.235, -0.07, [0, 0, 0], oX);
  P(new THREE.CylinderGeometry(0.009, 0.009, ew, 8).rotateZ(Math.PI / 2), RC.GILT, METAL, 0, top + 0.2, -0.072, [0, 0, 0], oB);
  // the mat well inside
  P(bev(w - 0.04, 0.016, mat - 0.04, 0.004), 0x7a5a36, FABRIC, 0, 0.008, -0.14 - mat / 2, [0, 0, 0], { gloss: 0.08, grain: X1 });
  for (const sd of [-1, 1]) { P(bev(w, 0.012, 0.02, 0.003), B, METAL, 0, 0.006, -0.14 - mat / 2 + sd * (mat / 2 - 0.01), [0, 0, 0], oB); P(bev(0.02, 0.012, mat - 0.04, 0.003), B, METAL, sd * (w / 2 - 0.01), 0.006, -0.14 - mat / 2, [0, 0, 0], oB); }
  // what it fills, and what stops you walking into it
  const g = wbox(x, z, ry, -px - pw / 2, px + pw / 2, 0, top + 0.27, -0.14, 0);      // (the wall's dressing runs up to the pilasters)
  ghost(k, g[0], g[1], g[2], g[3], g[4], g[5]);
  k.blockers.push({ x0: g[0], x1: g[3], z0: g[2], z1: g[5], y1: top });
  k.colliders.push({ min: V3(g[0], 0, g[2]), max: V3(g[3], top, g[5]) });
  return { panes, view: [w, h + fan, ...Wp(0, (h + fan) / 2, -0.004), ry + Math.PI] };
}
// a door to the toilets on a wall face (as entranceDoors): a four-panel mahogany door, shut, in its lining under a
// moulded casing; a brass lever on a backplate, a finger plate, a kick plate, hinge knuckles. Its sign goes on the wall
export function looDoor(k, x, z, ry, { w = 0.84, h = 2.06 } = {}) {
  const P = put(k, x, z, ry), M = 0x4a1c10, MD = shade(M, 0.8), B = RC.BRASS, o = { gloss: 0.5, grain: UP }, oX = { gloss: 0.5, grain: X1 }, oB = { gloss: 0.85 };
  const lz = -0.035, t = 0.045, fz = lz - t / 2, st = 0.11, mr = 0.11;
  for (const sd of [-1, 1]) { P(bev(0.03, h + 0.03, 0.07, 0.004), M, WOOD, sd * (w / 2 + 0.015), (h + 0.03) / 2, -0.035, [0, 0, 0], o);      // the lining
    P(bev(0.075, h + 0.105, 0.024, 0.006, 2), M, WOOD, sd * (w / 2 + 0.03 + 0.0375), (h + 0.105) / 2, -0.012, [0, 0, 0], o);       // the casing
    P(bev(0.1, 0.16, 0.03, 0.006), M, WOOD, sd * (w / 2 + 0.03 + 0.0375), 0.08, -0.015, [0, 0, 0], o); }      // its plinth blocks
  P(bev(w + 0.06, 0.03, 0.07, 0.004), M, WOOD, 0, h + 0.015, -0.035, [0, 0, 0], oX);
  P(bev(w + 0.06 + 0.15, 0.075, 0.024, 0.006, 2), M, WOOD, 0, h + 0.03 + 0.0375, -0.012, [0, 0, 0], oX);
  // the leaf: a sunk core, stiles, rails and the muntin proud of it, a raised field in each of the four panels
  P(bev(w - 0.006, h - 0.006, 0.026, 0.004), MD, WOOD, 0, h / 2, lz, [0, 0, 0], o);
  for (const e of [-1, 1]) P(bev(st, h - 0.006, t, 0.006), M, WOOD, e * (w / 2 - st / 2 - 0.003), h / 2, lz, [0, 0, 0], o);
  const iw = w - 2 * st - 0.006;
  for (const [y0, y1] of [[0, 0.22], [0.9, 1.1], [h - 0.12, h - 0.003]]) P(bev(iw + 0.004, y1 - y0, t, 0.006), M, WOOD, 0, (y0 + y1) / 2, lz, [0, 0, 0], oX);
  for (const [y0, y1] of [[0.22, 0.9], [1.1, h - 0.12]]) { P(bev(mr, y1 - y0 + 0.004, t, 0.006), M, WOOD, 0, (y0 + y1) / 2, lz, [0, 0, 0], o);
    for (const e of [-1, 1]) { const pw = (iw - mr) / 2; P(bev(pw - 0.06, y1 - y0 - 0.06, 0.036, 0.012, 2), M, WOOD, e * (mr / 2 + pw / 2), (y0 + y1) / 2, lz, [0, 0, 0], o); } }
  // the ironmongery (latch side +x): lever on a backplate, finger plate, kick plate; hinges on the other side
  const lx = w / 2 - st / 2 - 0.003;
  P(bev(0.045, 0.2, 0.006, 0.003, 2), B, METAL, lx, 1.0, fz - 0.003, [0, 0, 0], oB);
  P(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10).rotateX(Math.PI / 2), B, METAL, lx, 1.04, fz - 0.03, [0, 0, 0], oB);
  P(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 10).rotateZ(Math.PI / 2), B, METAL, lx - 0.055, 1.04, fz - 0.052, [0, 0, 0], oB);
  P(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 8).rotateX(Math.PI / 2), 0x2a2018, METAL, lx, 0.96, fz - 0.007, [0, 0, 0], oB);      // (the turn's spindle hole: a privacy lock)
  P(bev(0.075, 0.3, 0.003, 0.002), B, METAL, lx, 1.35, fz - 0.0015, [0, 0, 0], oB);
  P(bev(w - 0.03, 0.18, 0.003, 0.002), B, METAL, 0, 0.105, fz - 0.0015, [0, 0, 0], { gloss: 0.8, grain: X1 });
  for (const yy of [0.25, h / 2 + 0.1, h - 0.25]) P(new THREE.CylinderGeometry(0.01, 0.01, 0.09, 10), B, METAL, -w / 2 + 0.002, yy, lz - 0.012, [0, 0, 0], oB);
  const g = wbox(x, z, ry, -w / 2 - 0.105, w / 2 + 0.105, 0, h + 0.105, -0.08, 0);      // (to the casing's edges: the wall's dressing runs up to them)
  ghost(k, g[0], g[1], g[2], g[3], g[4], g[5]);
  k.blockers.push({ x0: g[0], x1: g[3], z0: g[2], z1: g[5], y1: h + 0.1 });
  k.colliders.push({ min: V3(g[0], 0, g[2]), max: V3(g[3], h + 0.03, g[5]) });
}

// ---------------------------------------------------------------------------------------------------- on the tables
// a bottle of red, half drunk (a plain cream label with a gilt rule: no maker's name), at (x, y, z)
export function wineBottle(k, x, y, z, a = 0) {
  const P = put(k, x, z, a, y); keepOut(k, x, z, 0.04, y, y + 0.32);
  P(turned([[0, 0], [0.036, 0], [0.037, 0.006], [0.037, 0.2], [0.03, 0.235], [0.015, 0.26], [0.0135, 0.3], [0.015, 0.305], [0.014, 0.31], [0, 0.31]], 16), 0x16301c, GLAZE, 0, 0, 0, [0, 0, 0], { gloss: 0.9 });
  P(turned([[0.0145, 0.262], [0.016, 0.262], [0.016, 0.312], [0, 0.315]], 12), 0x6a1020, METAL, 0, 0, 0, [0, 0, 0], { gloss: 0.6 });      // the capsule
  P(new THREE.CylinderGeometry(0.0375, 0.0375, 0.085, 16, 1, true, -0.9, 1.8), 0xf1e8d2, PAINT, 0, 0.11, 0, [0, 0, 0], { gloss: 0.3 });      // the label
  P(new THREE.CylinderGeometry(0.0378, 0.0378, 0.004, 16, 1, true, -0.9, 1.8), 0xc9a24a, METAL, 0, 0.14, 0, [0, 0, 0], { gloss: 0.8 });
}
// a basket of bread rolls (woven, a linen napkin in it, three rolls), at (x, y, z)
export function breadBasket(k, x, y, z, a = 0) {
  const P = put(k, x, z, a, y); keepOut(k, x, z, 0.1, y, y + 0.08);
  P(turned([[0, 0], [0.07, 0], [0.09, 0.02], [0.1, 0.055], [0.096, 0.058], [0.085, 0.024], [0.065, 0.006], [0, 0.006]], 18).scale(1, 1, 0.75), 0xa8803e, FABRIC, 0, 0, 0, [0, 0, 0], { gloss: 0.2 });
  P(cushion(0.15, 0.01, 0.11, 0.004, 0.003), RC.LINEN, FABRIC, 0, 0.012, 0, [0, 0.3, 0], { gloss: 0.1 });
  for (const [rx, rz, rr] of [[-0.035, -0.01, 0.4], [0.03, 0.012, -0.3], [0.0, -0.035, 1.2]]) P(new THREE.SphereGeometry(0.03, 12, 8).scale(1.3, 0.75, 1), 0xb87a38, PAINT, rx, 0.035, rz, [0, rr, 0], { gloss: 0.35 });
}
// the bill in its leather folder, two foil-wrapped mints on it, at (x, y, z) turned a
export function billFolder(k, x, y, z, a = 0) {
  const P = put(k, x, z, a, y); keepOut(k, x, z, 0.11, y, y + 0.03);
  P(bev(0.12, 0.012, 0.22, 0.004, 2), 0x1a1210, LEATHER, 0, 0.006, 0, [0, 0, 0], { gloss: 0.4 });
  P(bev(0.1, 0.002, 0.2, 0.0008), 0xc9a24a, METAL, 0, 0.0125, 0, [0, 0, 0], { gloss: 0.7 });      // (its gilt tooling)
  P(bev(0.096, 0.0025, 0.196, 0.0008), 0x1a1210, LEATHER, 0, 0.0135, 0, [0, 0, 0], { gloss: 0.4 });
  for (const [mx, mz] of [[-0.02, 0.03], [0.022, 0.05]]) P(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 12), 0x2e6a3a, METAL, mx, 0.018, mz, [0, 0, 0], { gloss: 0.8 });
}
