// THE PUB, LIVED IN (the AAA pass): what a night's drinking leaves on the tables. Each table is in its own state, worked
// out from where it stands (the same on every phone in a room): just wiped (a damp sheen, the mats squared up), set
// (mats, the menu, the sauces), just left (empty glasses with the head's lacing down the inside, a half-drunk pint, a
// receipt, a screwed-up napkin) or still going (three or four drinks on the go). The glasses are real shapes (a nonic
// pint, a half, a wine glass, a tumbler with ice and a straw), the drink seen through the glass done with colours (no
// see-through material, no extra draws: they're merged with the furniture). On the wood: rings where glasses stood,
// a dried spill, scratches, a patch the sun's faded, all faint, as decals (packed into the signs' sheets: perf.js).
import { made, asked } from './standin.js';
import * as THREE from './three.js';
import { mergeGeometries } from './three.js';
import { tag, bev, GLAZE, PAINT, FABRIC, METAL } from './surface.js';
import { canvasTex, canvasGone } from '../textures.js';
import { guinnessHarp } from '../brands.js';
import { NEW_ON, footOf } from '../newitems.js';

// a little random-number maker of its own, seeded by a place (so a table's state is the same on every device)
export function seeded(x, z, salt = 0) {
  let a = (Math.imul(Math.round(x * 997) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(z * 991) + salt * 7919, 0xc2b2ae35)) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------- the drinks
// c: the drink seen through the glass; deep: lower down, where it's thickest; head: the foam (and how deep it is)
const DRINKS = {
  lager: { c: 0xdaa21c, deep: 0xb07612, head: 0xf8f3e6, headH: 0.011 },
  ale: { c: 0xa4521a, deep: 0x64280c, head: 0xf2e4c4, headH: 0.007 },
  stout: { c: 0x1e120c, deep: 0x40100a, head: 0xeadbb8, headH: 0.016 },
  cider: { c: 0xe8bc4c, deep: 0xc8922c, head: 0xfaf2de, headH: 0.003 },
  red: { c: 0x5c0c1e, deep: 0x380612 },
  white: { c: 0xe6da94, deep: 0xd4c26e },
  rose: { c: 0xf0a4aa, deep: 0xd67a88 },
  cola: { c: 0x2c1206, deep: 0x180804, ice: true, straw: 0x161616 },
  orange: { c: 0xf2921c, deep: 0xd66e10, ice: true, straw: 0xd8202a },
  gin: { c: 0xe4eee6, deep: 0xd2e0d6, ice: true, lemon: true },
  water: { c: 0xd6e8ee, deep: 0xc4d8e0, ice: true },
};
const GLASS = 0xc4d6db, GLASS_IN = 0xa6bac0, GLASS_LIT = 0xf0f9fb, GLASS_BASE = 0x8fa6ab;
// the glasses: the outside's profile (radius, height) from the base up, how thick the base and the wall are, how high a
// full one comes, and which drinks go in it
const NONIC = [[0.030, 0], [0.0318, 0.0008], [0.0322, 0.005], [0.039, 0.108], [0.0418, 0.122], [0.0425, 0.127], [0.0414, 0.134], [0.0404, 0.143], [0.0406, 0.15]];
const GLASSES = {
  pint: { out: NONIC, base: 0.0095, wall: 0.0022, fill: 0.128, drinks: ['lager', 'lager', 'ale', 'stout', 'cider'] },
  half: { out: NONIC.map(([r, y]) => [r * 0.84, y * 0.78]), base: 0.008, wall: 0.002, fill: 0.1, drinks: ['lager', 'ale', 'cider'] },
  rocks: { out: [[0.035, 0], [0.0368, 0.002], [0.0372, 0.006], [0.038, 0.086]], base: 0.013, wall: 0.0026, fill: 0.06, drinks: ['cola', 'gin', 'water'] },
  highball: { out: [[0.028, 0], [0.0296, 0.002], [0.03, 0.006], [0.0315, 0.145]], base: 0.011, wall: 0.002, fill: 0.128, drinks: ['cola', 'orange', 'gin', 'water'] },
  wine: { out: [[0.004, 0.085], [0.012, 0.0875], [0.026, 0.096], [0.036, 0.11], [0.0405, 0.128], [0.041, 0.146], [0.0385, 0.168], [0.0345, 0.19]], base: 0.0875, wall: 0.0014, fill: 0.135, drinks: ['red', 'red', 'white', 'rose'], stem: true },
};
const mix = (a, b, t) => _c1.setHex(a).lerp(_c2.setHex(b), Math.max(0, Math.min(1, t))).getHex();
const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _col = new THREE.Color();
const radiusAt = (out, y) => { if (y <= out[0][1]) return out[0][0]; for (let i = 1; i < out.length; i++) if (y <= out[i][1]) { const [r0, y0] = out[i - 1], [r1, y1] = out[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0 || 1); } return out[out.length - 1][0]; };
// a lathe whose every triangle gets one colour, from where its middle is: colourOf(y, angle round, how far out)
function latheC(pts, colourOf, seg = 14) {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(1e-4, r), y)), seg).toNonIndexed(); g.deleteAttribute('uv');
  const P = g.attributes.position, n = P.count, col = new Float32Array(n * 3);
  for (let t = 0; t < n; t += 3) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { x += P.getX(t + k); y += P.getY(t + k); z += P.getZ(t + k); }
    _col.setHex(colourOf(y / 3, Math.atan2(x, z), Math.hypot(x, z) / 3)); for (let k = 0; k < 3; k++) col.set([_col.r, _col.g, _col.b], (t + k) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
// one colour all over (a straw, an ice cube, a slice of lemon)
function solid(g, hex) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, col = new Float32Array(n * 3); _col.setHex(hex); for (let i = 0; i < n; i++) col.set([_col.r, _col.g, _col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; }
// the streak of light down one side of a glass (and a fainter one opposite)
const shine = (a) => { const s = Math.cos(a - 0.75), s2 = Math.cos(a + 2.3); return s > 0.95 ? 0.45 : s > 0.86 ? 0.2 : s2 > 0.96 ? 0.18 : 0; };

// a glass on its own (base on y = 0): kind (pint, half, rocks, highball, wine), drink (DRINKS), level 0 (drunk) .. 1
// (full); rnd for the lacing, the ice and the straw. Returns a world-free geometry (position, normal, colour)
export function glassGeo(kind, drink, level, rnd = Math.random) {
  const G = GLASSES[kind], D = DRINKS[drink], out = G.out, top = out[out.length - 1][1], base = G.base, wall = G.wall;
  const beer = !!D.head, lvl = Math.max(0, Math.min(1, level));
  const surf = base + (G.fill - base) * lvl, headH = beer && lvl > 0.02 ? D.headH * (0.35 + 0.65 * lvl) : 0, wet = surf + headH;
  // where the head's lacing clung on as it went down: a few rings, broken, above the drink
  const laces = []; if (beer) { let y = wet + 0.008 + rnd() * 0.01; while (y < G.fill + D.headH - 0.004) { laces.push([y, 0.0015 + rnd() * 0.002, rnd() * 6.28, 0.5 + rnd() * 0.45]); y += 0.009 + rnd() * 0.014; } }
  const laced = (y, a) => laces.some(([ly, h, a0, cover]) => Math.abs(y - ly) < h && Math.cos(a - a0) > 1 - cover * 2);
  const parts = [];
  // the outside: the thick base, the drink seen through it, the head, empty glass (with lacing) above, a bright rim
  const op = [[0, G.stem ? out[0][1] : 0], ...out];
  const cuts = [base, surf, wet, ...laces.flatMap(([y, h]) => [y - h, y + h])].filter(y => y > op[1][1] + 1e-4 && y < top - 1e-4);
  const prof = [...op]; for (const y of cuts) { if (prof.some(([, py]) => Math.abs(py - y) < 2e-4)) continue; const i = prof.findIndex(([, py], k) => k > 0 && py > y); if (i > 0) prof.splice(i, 0, [radiusAt(out, y), y]); }
  prof.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  parts.push(latheC(prof, (y, a) => {
    const s = shine(a);
    if (y > top - 0.003) return mix(GLASS_LIT, GLASS, 0.2);
    if (y < base && !G.stem) return mix(GLASS_BASE, GLASS_LIT, 0.25 + s);
    if (lvl > 0.02 && y < surf) return mix(mix(D.deep, D.c, (y - base) / Math.max(0.01, surf - base)), GLASS_LIT, 0.08 + s * 0.8);
    if (y < wet) return mix(D.head, GLASS_LIT, s * 0.5);
    if (laced(y, a)) return mix(D.head, GLASS, 0.35);
    return mix(GLASS, GLASS_LIT, s);
  }));
  // the inside (seen from above): down the wall to the drink, or to the bottom
  const ip = []; for (let i = out.length - 1; i >= 0; i--) { const [r, y] = out[i]; if (y <= base + 0.002) break; ip.push([r - wall, y]); }
  ip.unshift([out[out.length - 1][0], top]);      // (from the rim's outer edge: the top of the glass closed over) ip.push([radiusAt(out, base + 0.002) - wall, base + 0.002], [0, base + 0.002]);
  const ipc = [...ip]; for (const y of [wet, ...laces.flatMap(([y, h]) => [y - h, y + h])]) if (y > base + 0.003 && y < top - 0.002 && !ipc.some(([, py]) => Math.abs(py - y) < 2e-4)) { const i = ipc.findIndex(([, py], k) => k > 0 && py < y); if (i > 0) ipc.splice(i, 0, [radiusAt(out, y) - wall, y]); }
  parts.push(latheC(ipc, (y, a) => { if (y < wet) return D.c; if (laced(y, a + 3.14)) return mix(D.head, GLASS_IN, 0.4); return mix(GLASS_IN, GLASS_LIT, shine(a + 3.14) * 0.6); }));
  // the drink's top (the head's, on a beer), or what's left in the bottom of an empty one
  if (lvl > 0.02) { const r = radiusAt(out, wet) - wall - 0.0002; parts.push(latheC([[0, wet], [r * 0.6, wet], [r, wet - 0.0006]].reverse(), (y, a, rr) => beer ? mix(D.head, 0xffffff, 0.15) : mix(D.c, GLASS_LIT, rr > r * 0.7 ? 0.35 : 0.1))); }
  else { const y = base + 0.0028, r = radiusAt(out, y) - wall - 0.0003; parts.push(latheC([[r, y], [0, y + 0.0004]], () => mix(D.c, GLASS_IN, beer ? 0.55 : 0.7))); }
  // the stem and foot of a wine glass
  if (G.stem) { parts.push(latheC([[0, 0], [0.033, 0], [0.034, 0.0015], [0.031, 0.0035], [0.012, 0.006], [0.0045, 0.012], [0.0036, 0.03], [0.0036, 0.07], [0.0042, out[0][1]], [0, out[0][1]]],
    (y, a) => mix(GLASS_BASE, GLASS_LIT, 0.35 + shine(a)))); }
  // ice, a straw, a slice of lemon
  if (D.ice && lvl > 0.1) { const n = 2 + Math.floor(rnd() * 2); for (let i = 0; i < n; i++) { const a = rnd() * 6.28, rr = (radiusAt(out, surf) - wall) * 0.45, cube = new THREE.BoxGeometry(0.02, 0.019, 0.021);
    cube.rotateX(rnd() * 0.6); cube.rotateY(rnd() * 3); cube.rotateZ(rnd() * 0.6); cube.translate(Math.sin(a) * rr, surf - 0.004 + i * 0.002, Math.cos(a) * rr); parts.push(solid(cube, mix(0xeaf6f9, D.c, 0.25))); } }
  if (D.straw && lvl > 0.05) { const L = top + 0.05 - base, s = new THREE.CylinderGeometry(0.0028, 0.0028, L, 6, 1, true); s.translate(0, L / 2, 0); s.rotateZ(0.22); s.rotateY(rnd() * 6.28); s.translate(0, base + 0.002, 0); parts.push(solid(s, D.straw)); }
  if (D.lemon && lvl > 0.1) { const l = new THREE.CylinderGeometry(0.017, 0.017, 0.004, 12, 1, false, 0, Math.PI); l.rotateX(Math.PI / 2 - 0.3); l.translate(0.008, surf + 0.006, 0.004); parts.push(solid(l, 0xf2dc52)); }
  const g = mergeGeometries(parts.map(p => { if (!p.attributes.normal) p.computeVertexNormals(); return p; }), false); for (const p of parts) p.dispose();
  return g;
}
// a glass stood at (x, y, z), turned by a, into the level's furniture (one of its merged patches: no draw of its own)
export function putGlass(k, kind, drink, level, x, y, z, a, rnd) {
  let n = 0; const dice = () => { n++; return rnd(); }, g = made(['position', 'normal', 'color'], false, () => glassGeo(kind, drink, level, dice)); g.rotateY(a); g.translate(x, y, z);
  const [used, bb] = asked(() => { g.computeBoundingBox(); return [n, g.boundingBox]; }); while (n < used) dice();      // (a place that's saved ready made: standin.js. Its dice are thrown as often as ever, so what comes next is the same)
  k.parts.push(tag(g, GLAZE, 0.92, new THREE.Vector3(0, 1, 0)));
  // (solid: food that lands on a glass knocks against it, not through it; its box a little inside the round of it)
  const ix = (bb.max.x - bb.min.x) * 0.12, iz = (bb.max.z - bb.min.z) * 0.12;
  k.colliders.push({ min: new THREE.Vector3(bb.min.x + ix, y, bb.min.z + iz), max: new THREE.Vector3(bb.max.x - ix, bb.max.y, bb.max.z - iz) });
}
export const DRINK_FOR = (kind, rnd) => { const L = GLASSES[kind].drinks; return L[Math.floor(rnd() * L.length)]; };

// ---------------------------------------------------------------- what the wood shows
// (each picture drawn once and shared by every table that has it: the sign packer keeps one copy of each)
const TEX = {};
const once = (key, make) => (TEX[key] && !canvasGone(TEX[key])) ? TEX[key] : (TEX[key] = make());      // (canvasGone: packed onto a sheet in an earlier game, its own canvas let go of: made again, 2.31.277)
// a ring where a wet glass stood: an uneven circle, darker (or a pale bloom in the varnish), a bit missing where it lifted
const ringTex = (v) => once('ring' + v, () => canvasTex(128, 128, (g, w) => {
  const r = seeded(v, 3), pale = v % 3 === 2, n = 1 + (v % 2);
  for (let j = 0; j < n; j++) { const cx = w / 2 + (r() - 0.5) * 18 * j, cy = w / 2 + (r() - 0.5) * 18 * j, R = w * (0.33 + r() * 0.06), gap = r() * 6.28;
    g.lineWidth = 2.5 + r() * 3; g.strokeStyle = pale ? `rgba(255,244,226,${0.16 + r() * 0.08})` : `rgba(38,18,6,${0.2 + r() * 0.12})`;
    g.beginPath(); for (let i = 0; i <= 48; i++) { const a = gap + 0.35 + i / 48 * (6.28 - 0.7 - r() * 0.8 * (i === 48)), rr = R * (1 + Math.sin(a * 3 + v) * 0.025); i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke();
    g.lineWidth = 1; g.strokeStyle = pale ? 'rgba(255,248,236,0.12)' : 'rgba(30,14,4,0.14)'; g.beginPath(); g.arc(cx, cy, R - 4, gap + 1, gap + 4); g.stroke(); }
}, { mips: true }));
// a dried spill: a blob with a sticky darker edge, a drip trailing off it
const spillTex = (v) => once('spill' + v, () => canvasTex(128, 128, (g, w) => {
  const r = seeded(v, 5), cx = w / 2, cy = w / 2, pts = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, rr = w * (0.22 + r() * 0.2); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * (0.7 + r() * 0.3)]); }
  const path = () => { g.beginPath(); pts.forEach(([x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; i ? g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2) : g.moveTo((x + nx) / 2, (y + ny) / 2); }); g.closePath(); };
  const gr = g.createRadialGradient(cx, cy, 2, cx, cy, w * 0.42); gr.addColorStop(0, 'rgba(70,34,10,0.08)'); gr.addColorStop(1, 'rgba(60,28,8,0.16)'); g.fillStyle = gr; path(); g.fill();
  g.lineWidth = 2; g.strokeStyle = 'rgba(40,18,4,0.22)'; path(); g.stroke();
  g.strokeStyle = 'rgba(50,24,6,0.15)'; g.lineWidth = 3; g.beginPath(); g.moveTo(pts[3][0], pts[3][1]); g.quadraticCurveTo(pts[3][0] + 10, pts[3][1] + 16, pts[3][0] + 4 + r() * 10, Math.min(w - 4, pts[3][1] + 30)); g.stroke();
}));
// scratches and dents in the varnish: fine pale lines, a few clustered where plates and glasses get pushed about
const scratchTex = (v) => once('scr' + v, () => canvasTex(256, 128, (g, w, h) => {
  const r = seeded(v, 7); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, a = (r() - 0.5) * 0.9 + (v % 2) * 1.2, L = 8 + r() * 46;
    g.strokeStyle = `rgba(255,232,200,${0.08 + r() * 0.14})`; g.lineWidth = r() < 0.8 ? 1 : 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(20,10,2,0.16)'; g.beginPath(); g.ellipse(r() * w, r() * h, 1.5 + r() * 2, 1 + r(), r() * 3, 0, 6.3); g.fill(); }
}));
// a patch the sun (or years of elbows) has worn pale, or a dark one where something soaked in
const fadeTex = (v) => once('fade' + v, () => canvasTex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, w / 2); const c = v ? '255,226,190' : '20,8,0';
  gr.addColorStop(0, `rgba(${c},${v ? 0.14 : 0.12})`); gr.addColorStop(0.6, `rgba(${c},${v ? 0.07 : 0.06})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, 0, w, w);
}));
// the streaky shine a damp cloth leaves (a table just wiped)
const wipeTex = () => once('wipe', () => canvasTex(256, 128, (g, w, h) => {
  for (let i = 0; i < 9; i++) { const y0 = 14 + i * 12; g.strokeStyle = `rgba(255,255,255,${0.05 + (i % 3) * 0.025})`; g.lineWidth = 7; g.beginPath(); g.moveTo(10, y0); for (let x = 10; x < w - 10; x += 16) g.lineTo(x, y0 + Math.sin(x * 0.03 + i) * 6); g.stroke(); }
}));
// a till receipt: the pub at the top, what was had, the total, a thank you
const receiptTex = (v) => once('rcpt' + v, () => canvasTex(64, 160, (g, w, h) => {
  const r = seeded(v, 11); g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, w, h);
  const fit = (t, px, bold, y) => { let f = px; do { g.font = `${bold ? 'bold ' : ''}${f}px monospace`; f -= 0.5; } while (g.measureText(t).width > w - 8 && f > 3); g.fillText(t, w / 2, y); };
  g.fillStyle = '#3a3a3a'; g.textAlign = 'center'; fit('THE OYSTERFLEET', 7, true, 11); fit('BAR & RESTAURANT', 5, false, 18);
  let y = 30;      // (the lines of what was had: too small to read across a table, so just their shape)
  for (let i = 0, n = 3 + Math.floor(r() * 4); i < n; i++) { g.fillStyle = '#4a4a4a'; g.fillRect(5, y - 4, 22 + r() * 14, 3); g.fillRect(w - 18, y - 4, 13, 3); y += 9; }
  g.fillStyle = '#2a2a2a'; g.fillRect(5, y + 2, w - 10, 1); g.fillRect(5, y + 7, 20, 4); g.fillRect(w - 22, y + 7, 17, 4);
  g.fillStyle = '#6a6a6a'; for (let i = 0; i < 3; i++) g.fillRect(8 + i * 3, y + 20, 30 - i * 6, 2);
  g.fillStyle = '#5a5a5a'; for (let x = 6; x < w - 6; x += 2) g.fillRect(x, h - 22, 1, 10 + (x * 7 % 5));      // the barcode
}));
// ---------------------------------------------------------------- dressing a table
// a decal on a top at height y: a flat picture, turned by a (centre x, z; w x d)
const decal = (k, tex, w, d, x, y, z, a, see = true) => k.label('decal', w, d, [x, y, z], [-Math.PI / 2, 0, a], { tex, see });
// a screwed-up paper napkin
function napkinGeo(rnd) {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, o = rnd() * 100;
  // (each corner pushed in or out by where it is, not one by one: a corner is in the shape several times over, and its
  // copies have to move together or the paper would split)
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + o) * 43758.5453, f = 0.75 + (h - Math.floor(h)) * 0.45;
    p.setXYZ(i, x * 0.032 * f, (y * 0.5 + 0.5) * 0.026 * f, z * 0.028 * f); }
  g.computeVertexNormals(); return g;
}
// what's on a table (top at y, centre x, z, w along x, d along z): state from the place; `taken` holds the spots already
// used ({x, z, r}) by the mats, the sauces and the menu, and the spots where food lands, so nothing is put through them
export function dressTable(k, { x, z, w, d, y, taken = [], seats = null, salt = 0, dorm = null }) {
  const r = seeded(x, z, salt), roll = r();
  const state = roll < 0.22 ? 'wiped' : roll < 0.45 ? 'set' : roll < 0.82 ? 'left' : 'busy';
  const free = (px, pz, rr) => Math.abs(px - x) < w / 2 - rr - 0.01 && Math.abs(pz - z) < d / 2 - rr - 0.01 && !taken.some(t => Math.hypot(t.x - px, t.z - pz) < t.r + rr);
  const spot = (rr, near = null) => { for (let i = 0; i < 24; i++) { const px = near ? near[0] + (r() - 0.5) * 0.16 : x + (r() - 0.5) * (w - 2 * rr), pz = near ? near[1] + (r() - 0.5) * 0.16 : z + (r() - 0.5) * (d - 2 * rr); if (free(px, pz, rr)) { taken.push({ x: px, z: pz, r: rr }); return [px, pz]; } } return null; };
  // where people sat: in front of each chair, a hand's width in from the edge
  const places = seats || (w >= d ? [[x - w * 0.25, z - d / 2 + 0.14], [x + w * 0.25, z + d / 2 - 0.14], [x + w * 0.25, z - d / 2 + 0.14], [x - w * 0.25, z + d / 2 - 0.14]] : [[x - w / 2 + 0.14, z - d * 0.25], [x + w / 2 - 0.14, z + d * 0.25], [x + w / 2 - 0.14, z - d * 0.25], [x - w / 2 + 0.14, z + d * 0.25]]);
  const yy = y + 0.0004;
  // the marks the wood has collected over the years (every table has a few)
  for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) { const p = spot(0.03); if (p) decal(k, ringTex(Math.floor(r() * 6)), 0.085 + r() * 0.02, 0.085 + r() * 0.02, p[0], yy, p[1], r() * 6.28); }
  if (r() < 0.6) decal(k, scratchTex(Math.floor(r() * 4)), Math.min(w * 0.7, 0.5), Math.min(d * 0.6, 0.25), x + (r() - 0.5) * w * 0.2, yy - 0.0001, z + (r() - 0.5) * d * 0.2, (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.3);
  if (r() < 0.4) decal(k, fadeTex(r() < 0.6 ? 1 : 0), Math.min(w, d) * 0.7, Math.min(w, d) * 0.6, x + (r() - 0.5) * w * 0.4, yy - 0.0002, z + (r() - 0.5) * d * 0.3, r() * 6.28);
  if (state === 'wiped') { decal(k, wipeTex(), w * 0.8, d * 0.7, x, yy + 0.0001, z, (w >= d ? 0 : Math.PI / 2) + (r() - 0.5) * 0.2); return state; }
  if (state === 'set') { if (r() < 0.5) { const p = spot(0.05); if (p) decal(k, spillTex(Math.floor(r() * 3)), 0.13, 0.11, p[0], yy, p[1], r() * 6.28); } return state; }
  // just left, or still going: the drinks where people sat, a spill, a receipt, a napkin
  const n = state === 'busy' ? Math.min(places.length, 3 + Math.floor(r() * 2)) : 1 + Math.floor(r() * Math.min(3, places.length));
  const order = places.map(p => [p, r()]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  for (let i = 0; i < n; i++) {
    const kind = r() < 0.55 ? 'pint' : r() < 0.35 ? 'half' : r() < 0.5 ? 'wine' : r() < 0.5 ? 'highball' : 'rocks', rr = kind === 'wine' ? 0.042 : 0.045;
    const p = spot(rr, order[i]); if (!p) continue;
    const level = state === 'busy' ? 0.25 + r() * 0.75 : r() < 0.6 ? 0 : 0.05 + r() * 0.35;
    const drink = DRINK_FOR(kind, r), a = r() * 6.28;
    // (the new models, when they're on: a full pint is a real one, newitems.js's Guinness or a lager, standing on the table
    //  and there to pick up; the drawn glass still made, unseen, so the table's other draws come out the same)
    const nt = NEW_ON && dorm && kind === 'pint' && level > 0.7 ? (drink === 'stout' ? 'pint' : 'lager') : null, nv = nt === 'lager' ? Math.floor(a * 100) % 3 : 0;
    if (nt && footOf(nt, nv)) { putGlass({ parts: [], colliders: [] }, kind, drink, level, p[0], y, p[1], a, r); dorm.add(nt, p[0], 0, p[1], a, nv, 0, 0, { r: 0.08, surf: y, own: true }); }
    else putGlass(k, kind, drink, level, p[0], y, p[1], a, r);
    if (r() < 0.45) decal(k, ringTex(Math.floor(r() * 6)), 0.09, 0.09, p[0] + (r() - 0.5) * 0.05, yy, p[1] + (r() - 0.5) * 0.05, r() * 6.28);
  }
  if (r() < 0.55) { const p = spot(0.06); if (p) decal(k, spillTex(Math.floor(r() * 3)), 0.11 + r() * 0.08, 0.1 + r() * 0.06, p[0], yy, p[1], r() * 6.28); }
  if (state === 'left' && r() < 0.7) { const p = spot(0.075); if (p) decal(k, receiptTex(Math.floor(r() * 4)), 0.058, 0.142, p[0], y + 0.0016, p[1], r() * 6.28, false); }
  if (r() < 0.6) { const p = spot(0.035); if (p) { const g = napkinGeo(r); g.rotateY(r() * 6.28); g.translate(p[0], y, p[1]); k.parts.push(tag(solidC(g, r() < 0.7 ? 0xf6f4ee : 0x9a1a24), r() < 0.7 ? PAINT : FABRIC, 0.08)); } }
  return state;
}
const solidC = (g, hex) => solid(g, hex);

// ---------------------------------------------------------------- the fridges
// Each fridge is stocked its own way: what's in it (lagers, ales, ciders, mixers, wine) and how the night has gone. Just
// restocked: full rows, labels squared to the front. A busy night: rows taken from the front, the last bottle of a row
// left at the back, a gap, one put back in the wrong row, labels turned every way. Nearly out: more gaps than bottles.
// Bottles are [glass, label, cap, height]: real brands (the owner's call), just their colours (too small to read through
// the glass): green Heineken, clear Corona with its white label, brown Budweiser in red, Peroni in blue; Old Speckled
// Hen, Hobgoblin, Newcastle Brown, London Pride; Kopparberg (strawberry and lime, mixed fruit), Thatchers Gold; tonics
// (Fever-Tree, Schweppes), Britvic orange, Coke in glass; a red, a white, a rosé
const BOTTLES = {
  lager: [[0x1d6a2c, 0x1e7a3a, 0x1e6a32, 1], [0xe8cf7a, 0xf4f4f4, 0xd8b830, 1], [0x4a2008, 0xc8102e, 0xc8102e, 1], [0x4a2008, 0x1f3f8a, 0x1f3f8a, 1]],
  ale: [[0x5a2a0a, 0xe0b040, 0xc9a24a, 0.93], [0x4a2208, 0x1a1a1a, 0xe87a1a, 0.93], [0x8a4a14, 0xe8c838, 0x1f3f8a, 0.93], [0x5a2a0a, 0xa51e22, 0xc9a24a, 0.93]],
  cider: [[0xc8384a, 0xf4f4f4, 0x1a1a1a, 1.04], [0x8a2a5a, 0xf4f4f4, 0x1a1a1a, 1.04], [0xd8a838, 0xe8b923, 0x1a1208, 1.04]],
  mixer: [[0xdfeee8, 0xf4f4f4, 0xc9a24a, 0.7], [0xdfeee8, 0xf2d21c, 0xc9c9c9, 0.7], [0xf28c1c, 0xf4f4f4, 0xe8601a, 0.72], [0x3a1a0a, 0xc8102e, 0xc8102e, 0.7]],
  wine: [[0x1a4a2a, 0xf0e8d0, 0xd4a017, 1.12], [0xe6e2c0, 0xfafafa, 0x7a1a24, 1.12], [0xf0b4b0, 0xfafafa, 0xc9c9c9, 1.12]],
};
export const FRIDGE_THEMES = ['lager', 'ale', 'mixer', 'cider', 'lager', 'wine'];
const MOODS = { full: { take: 0.03, back: 0.5, spin: 0.25, wrong: 0.02 }, busy: { take: 0.3, back: 0.6, spin: 0.9, wrong: 0.06 }, low: { take: 0.6, back: 0.4, spin: 1.5, wrong: 0.1 } };
export const fridgeMood = (rnd) => { const m = rnd(); return m < 0.3 ? 'full' : m < 0.8 ? 'busy' : 'low'; };
// a shelf of bottles: slots are the front row's spots [x, y, z]; deep is how far back the shelf goes [dx, dz]; face is
// the turn that puts a label to the front. Each bottle goes on the list as [x, y, z, glass, { turn, s, label, cap }]
export function stockShelf(list, rnd, theme, mood, slots, deep, face) {
  const B = BOTTLES[theme], M = MOODS[mood];
  let b = Math.floor(rnd() * B.length), left = 2 + Math.floor(rnd() * 3);      // (a brand runs along a few slots, then the next)
  for (const [x, y, z] of slots) {
    if (left-- <= 0) { b = (b + 1 + Math.floor(rnd() * (B.length - 1))) % B.length; left = 1 + Math.floor(rnd() * 3); }
    let at = 0;      // how far back it stands (0: at the front)
    if (rnd() < M.take) { if (rnd() > M.back) continue; at = 0.45 + rnd() * 0.5; }      // taken: a gap, or the last one at the back
    else if (rnd() < 0.25) at = rnd() * 0.15;
    const [glass, label, cap, s] = B[rnd() < M.wrong ? Math.floor(rnd() * B.length) : b];
    list.push([x + deep[0] * at + (rnd() - 0.5) * 0.006, y, z + deep[1] * at + (rnd() - 0.5) * 0.006, glass, { turn: face + (rnd() - 0.5) * M.spin * 2, s, label, cap }]);
  }
}
// the glass in a fridge door: not quite clean. A sheen across it, fingerprints where it's opened (by the handle: 'right',
// 'middle' or 'bottom' of the pane), a mist of condensation along the bottom. One material for each kind of pane
const GLASS_MATS = {};
export function fridgeGlass(handle = 'right', opacity = 0.15, side = THREE.FrontSide) {
  const key = handle + opacity + side; if (GLASS_MATS[key] && !canvasGone(GLASS_MATS[key].map)) return GLASS_MATS[key];
  const tex = canvasTex(handle === 'right' ? 128 : 160, 160, (g, w, h) => {      // (about the pane's own shape)
    const r = seeded(handle.length, opacity * 100, 3);
    g.fillStyle = `rgba(255,255,255,${opacity})`; g.fillRect(0, 0, w, h);
    for (const [a, b, al] of [[0.1, 0.32, 0.16], [0.42, 0.5, 0.09]]) {      // the sheen: two soft bands across it, corner to corner
      const gr = g.createLinearGradient(0, 0, w, h * 0.6); gr.addColorStop(Math.max(0, a - 0.08), 'rgba(255,255,255,0)'); gr.addColorStop((a + b) / 2, `rgba(255,255,255,${al})`); gr.addColorStop(Math.min(1, b + 0.08), 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    const fog = g.createLinearGradient(0, h, 0, h * 0.82); fog.addColorStop(0, 'rgba(240,248,252,0.32)'); fog.addColorStop(1, 'rgba(240,248,252,0)'); g.fillStyle = fog; g.fillRect(0, h * 0.8, w, h * 0.2);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(250,253,255,${0.25 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, h - r() * r() * h * 0.16, 0.6 + r() * 1.2, 0, 6.3); g.fill(); }      // droplets
    const [px, py, sx, sy] = handle === 'middle' ? [w / 2, h * 0.5, w * 0.16, h * 0.14] : handle === 'bottom' ? [w / 2, h * 0.86, w * 0.4, h * 0.05] : [w * 0.86, h * 0.5, w * 0.08, h * 0.16];
    for (let i = 0; i < 9; i++) { const x = px + (r() - 0.5) * 2 * sx, y = py + (r() - 0.5) * 2 * sy, rx = 3 + r() * 2.5, ry = 4 + r() * 2.5, a = r() * 0.8 - 0.4;      // fingerprints: oval smudges with faint ridges
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 6.3); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.1)'; g.lineWidth = 0.6; for (let j = 1; j < 4; j++) { g.beginPath(); g.ellipse(x, y, rx * j / 4, ry * j / 4, a, 0, 6.3); g.stroke(); } }
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 6; for (let i = 0; i < 3; i++) { g.beginPath(); const y = h * (0.2 + r() * 0.5); g.moveTo(w * 0.1, y); g.quadraticCurveTo(w * 0.5, y - 20 + r() * 40, w * 0.9, y + r() * 20); g.stroke(); }   // a wipe that didn't quite
  });
  return (GLASS_MATS[key] = new THREE.MeshLambertMaterial({ color: 0xdff0f4, map: tex, transparent: true, depthWrite: false, side }));
}

// ---------------------------------------------------------------- notices and posters
// Laid out like the printed thing: a heading in big heavy type, a line under it in another face, the body, the small
// print at the foot, each in its own colour. Every line is made to fit its width (wrapped at spaces, never through a
// word); if the whole lot runs long it all comes down in size together, so the heading always stays the biggest. The
// layout is checked as it's drawn: tests/signread.test.mjs fails a poster whose words don't fit or end up too small.
const HEAVY = '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif', PLAIN = '"Helvetica Neue", Arial, sans-serif';
const FACES = { head: (p) => `900 ${p}px ${HEAVY}`, sub: (p) => `italic 700 ${p}px ${SERIF}`, body: (p) => `700 ${p}px ${PLAIN}`, foot: (p) => `400 ${p}px ${PLAIN}`, chalk: (p) => `700 ${p}px "Comic Sans MS", "Chalkboard SE", "Marker Felt", ${PLAIN}` };
const wrapIn = (g, text, maxW) => { const out = []; let line = ''; for (const word of text.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t; } out.push(line); return out; };
// blocks: [{ t, face, px, color, gap }] → drawn top-down in the box (x, y, w, h), centred; returns the smallest size used
// (in px) and whether everything fitted
function layBlocks(g, blocks, x, y, w, h, draw) {
  for (let f = 1; f > 0.3; f *= 0.94) {
    let total = 0, ok = true; const laid = [];
    for (const b of blocks) {
      let px = b.px * f, lines; for (; ; px *= 0.94) { g.font = (FACES[b.face] || FACES.body)(px); lines = wrapIn(g, b.t, w); if (lines.every(l => g.measureText(l).width <= w) || px < 4) break; }
      if (px < 4) ok = false;
      laid.push({ b, px, lines }); total += lines.length * px * 1.15 + (b.gap || 0) * f;
    }
    if (!ok || total > h) continue;
    if (draw) { let yy = y + (h - total) / 2; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const { b, px, lines } of laid) { g.font = (FACES[b.face] || FACES.body)(px); g.fillStyle = b.color;
        for (const l of lines) { g.fillText(l, x + w / 2, yy + px * 0.575); yy += px * 1.15; }
        if (b.rule) { g.fillRect(x + w * 0.2, yy + (b.gap || 0) * f * 0.35, w * 0.6, Math.max(2, px * 0.06)); } yy += (b.gap || 0) * f; } }
    return { ok: true, min: Math.min(...laid.map(l => l.px)) };
  }
  return { ok: false, min: 0 };
}
// a poster or notice on a wall (centre pos, turned rot, w x h metres). style: 'print' (paper), 'notice' (a printed
// safety sign: a coloured heading bar), 'chalk' (a chalkboard in a wooden frame); art(g, W, H) draws a picture behind
export function poster(k, { w, h, pos, rot, style = 'print', bg = '#faf6ea', ink = '#1a1a1a', accent = '#7a1f24', head, sub = null, body = [], foot = null, glow = false, art = null, frame = null }) {
  const W = Math.max(256, Math.min(1024, Math.round(w * 520 / 32) * 32)), H = Math.max(64, Math.round(W * h / w / 8) * 8), m = Math.round(Math.min(W, H) * 0.07);
  const chalk = style === 'chalk', notice = style === 'notice', barH = notice ? Math.round(H * 0.24) : 0, base = Math.min(W, H) * 0.2;
  const blocks = [];
  if (!notice) blocks.push({ t: head, face: chalk ? 'chalk' : 'head', px: base, color: chalk ? '#f4f1e8' : accent, gap: base * 0.25, rule: !chalk && !!sub });
  if (sub) blocks.push({ t: sub, face: chalk ? 'chalk' : 'sub', px: base * 0.5, color: chalk ? '#ffd86a' : ink, gap: base * 0.2 });
  for (const t of body) blocks.push({ t, face: chalk ? 'chalk' : 'body', px: base * 0.36, color: chalk ? '#e8f0f4' : ink, gap: base * 0.08 });
  if (foot) blocks.push({ t: foot, face: chalk ? 'chalk' : 'foot', px: base * 0.26, color: chalk ? '#c8d8e0' : ink, gap: 0 });
  let fit = { ok: true, min: 1e9 };
  const tex = canvasTex(W, H, (g) => {
    if (chalk) { g.fillStyle = '#5a3a1e'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f2a26'; g.fillRect(m * 0.6, m * 0.6, W - m * 1.2, H - m * 1.2);
      const r = seeded(W, H, 41); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.015 + r() * 0.03})`; g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 60, 6 + r() * 20, r() * 3, 0, 6.3); g.fill(); } }      // (old chalk, wiped)
    else { g.fillStyle = bg; g.fillRect(0, 0, W, H); if (art) art(g, W, H); }
    let top = m;
    if (notice) { g.fillStyle = accent; g.fillRect(0, 0, W, barH); const hf = layBlocks(g, [{ t: head, face: 'head', px: barH * 0.62, color: '#fff' }], m, 0, W - 2 * m, barH, true); fit = hf; top = barH + m * 0.6; }
    const bf = blocks.length ? layBlocks(g, blocks, m, top, W - 2 * m, H - top - m, true) : { ok: true, min: 1e9 };
    fit = { ok: fit.ok && bf.ok, min: Math.min(fit.min, bf.min) };
    if (!chalk) { g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; g.strokeRect(1, 1, W - 2, H - 2); }
  });
  const mesh = k.label(head, w, h, pos, rot, { tex, glow });
  if (frame != null) { const a = rot[1], P = onWall(k, pos[0] - Math.sin(a) * 0.004, pos[2] - Math.cos(a) * 0.004, a), t = 0.022;      // (a thin frame round it, standing just proud of the print)
    for (const e of [-1, 1]) { P(bev(t, h + 2 * t, 0.018, 0.004), frame, PAINT, 0.45, e * (w / 2 + t / 2), pos[1], 0.009); P(bev(w, t, 0.018, 0.004), frame, PAINT, 0.45, 0, pos[1] + e * (h / 2 + t / 2), 0.009); } }
  const L = globalThis.__signLog; if (L && L.length && L[L.length - 1].text === head) L[L.length - 1].poster = { ok: fit.ok, cm: fit.min / (W / w) * 72 };      // (how its words fitted, on the entry k.label just logged: tests/signread.test.mjs)
  return mesh;
}

// ---------------------------------------------------------------- what's fixed to the walls
// A fitting on a wall: (x, z) on the wall's face, a = the way it faces (out of the wall: [sin a, cos a]); its pieces are
// laid out in its own frame (x along the wall to the right, y up, z out of the wall) and merged with the room
const onWall = (k, x, z, a) => { const c = Math.cos(a), s = Math.sin(a);
  return (g, hex, kind, gloss, lx, ly, lz) => { g.rotateY(a); g.translate(x + lx * c + lz * s, ly, z - lx * s + lz * c); k.parts.push(tag(solid(g, hex), kind, gloss)); }; };
const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// a double switched socket (white plastic: two three-pin sockets, a rocker each with its red mark), at height y
export function socket(k, x, y, z, a, colour = 0xf4f2ec) {
  const P = onWall(k, x, z, a);
  P(bev(0.146, 0.086, 0.009, 0.003, 2), colour, PAINT, 0.5, 0, y, 0.0045);
  for (const sx of [-1, 1]) { const cx = sx * 0.028;
    P(BX(0.004, 0.009, 0.002), 0x2a2a2a, PAINT, 0.2, cx, y + 0.013, 0.0095); for (const e of [-1, 1]) P(BX(0.008, 0.004, 0.002), 0x2a2a2a, PAINT, 0.2, cx + e * 0.011, y - 0.009, 0.0095);
    P(bev(0.012, 0.019, 0.006, 0.002), colour, PAINT, 0.55, sx * 0.06, y + 0.012, 0.011); P(BX(0.007, 0.004, 0.001), 0xd32f2f, PAINT, 0.4, sx * 0.06, y + 0.018, 0.0142); }
}
// a light switch: one or two rockers on a square plate, at height y
export function lightSwitch(k, x, y, z, a, gangs = 1, colour = 0xf4f2ec) {
  const P = onWall(k, x, z, a); P(bev(0.086, 0.086, 0.009, 0.003, 2), colour, PAINT, 0.5, 0, y, 0.0045);
  for (let i = 0; i < gangs; i++) P(bev(gangs > 1 ? 0.026 : 0.03, 0.04, 0.007, 0.002), colour, PAINT, 0.55, gangs > 1 ? (i - 0.5) * 0.032 : 0, y, 0.011);
}
// a cast-iron column radiator (painted), len long, its top at y0 + h; valves at both ends (a thermostatic head on one,
// a lockshield on the other) with their pipes down into the floor; solid, and nobody walks through it
export function radiator(k, x, z, a, len, { h = 0.6, y0 = 0.13, colour = 0xefe8d6 } = {}) {
  const P = onWall(k, x, z, a), n = Math.max(4, Math.round(len / 0.062)), L = n * 0.062;
  for (let i = 0; i < n; i++) { const lx = -L / 2 + (i + 0.5) * 0.062;
    P(bev(0.05, h, 0.03, 0.012, 2), colour, PAINT, 0.45, lx, y0 + h / 2, 0.055); P(bev(0.05, h, 0.03, 0.012, 2), colour, PAINT, 0.45, lx, y0 + h / 2, 0.105);      // two columns a section
    P(bev(0.062, 0.04, 0.08, 0.012, 1), colour, PAINT, 0.45, lx, y0 + 0.03, 0.08); P(bev(0.062, 0.04, 0.08, 0.012, 1), colour, PAINT, 0.45, lx, y0 + h - 0.03, 0.08); }   // joined top and bottom, each to the next (the hubs: one cast block)
  for (const e of [-1, 1]) { P(bev(0.04, y0 + 0.02, 0.07, 0.01, 1), colour, PAINT, 0.4, e * (L / 2 - 0.03), (y0 + 0.02) / 2, 0.08);      // the feet
    const vx = e * (L / 2 + 0.035);
    P(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 10).rotateZ(Math.PI / 2), 0xc8ccd0, METAL, 0.85, vx - e * 0.01, y0 + 0.04, 0.08);      // the valve body, into the radiator
    P(new THREE.CylinderGeometry(0.0075, 0.0075, y0 + 0.04, 8), 0xc8ccd0, METAL, 0.8, vx + e * 0.02, (y0 + 0.04) / 2, 0.08);              // its pipe down into the floor
    if (e < 0) { P(new THREE.CylinderGeometry(0.022, 0.024, 0.075, 16), 0xf6f6f2, PAINT, 0.45, vx, y0 + 0.086, 0.08);                     // the thermostat head, its numbers ring (on the valve)
      P(new THREE.CylinderGeometry(0.0245, 0.0245, 0.012, 16), 0x9aa0a6, PAINT, 0.4, vx, y0 + 0.056, 0.08); }
    else P(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10), 0xe8e8e4, PAINT, 0.4, vx, y0 + 0.064, 0.08); }                            // the lockshield cap
  const c = Math.cos(a), s = Math.sin(a), hw = L / 2 + 0.06, d = 0.14, xs = [x - hw * c, x + hw * c, x - hw * c + d * s, x + hw * c + d * s], zs = [z + hw * s, z - hw * s, z + hw * s + d * c, z - hw * s + d * c];
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  k.colliders.push({ min: new THREE.Vector3(x0, 0, z0), max: new THREE.Vector3(x1, y0 + h, z1) }); k.blockers.push({ x0, x1, z0, z1, y1: y0 + h });
}
// a fire extinguisher on its wall bracket (red, a band for what it is: black CO2, cream foam), the label over it
export function extinguisher(k, x, z, a, kind = 'CO2') {
  const P = onWall(k, x, z, a), band = kind === 'CO2' ? 0x161616 : 0xeadcb4, y = 0.62;
  P(new THREE.CylinderGeometry(0.068, 0.068, 0.42, 18), 0xc8102e, PAINT, 0.65, 0, y + 0.21, 0.09); P(new THREE.SphereGeometry(0.068, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xc8102e, PAINT, 0.65, 0, y + 0.42, 0.09);
  P(new THREE.CylinderGeometry(0.0695, 0.0695, 0.06, 18), band, PAINT, 0.5, 0, y + 0.34, 0.09);      // (the band: a sleeve on it, proud enough not to flicker)
  P(new THREE.CylinderGeometry(0.016, 0.02, 0.05, 10), 0x2a2a2a, PAINT, 0.5, 0, y + 0.5, 0.09); P(bev(0.032, 0.036, 0.03, 0.004), 0x1a1a1a, PAINT, 0.5, 0, y + 0.535, 0.09);   // valve, its head (the lever's pivot)
  P(bev(0.1, 0.014, 0.024, 0.005), 0x1a1a1a, PAINT, 0.5, 0.03, y + 0.54, 0.09); P(bev(0.09, 0.012, 0.022, 0.005), 0x1a1a1a, PAINT, 0.5, 0.025, y + 0.515, 0.09);   // handle, lever
  P(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.02, y + 0.5, 0.09), new THREE.Vector3(-0.1, y + 0.45, 0.12), new THREE.Vector3(-0.075, y + 0.2, 0.16)), 10, 0.009, 6), 0x161616, PAINT, 0.35, 0, 0, 0);   // the hose
  P(bev(0.03, 0.12, 0.02, 0.004), 0x3a3a3a, METAL, 0.6, 0, y + 0.3, 0.01); P(bev(0.16, 0.025, 0.03, 0.004), 0x3a3a3a, METAL, 0.6, 0, y + 0.36, 0.03);   // the bracket
  k.colliders.push({ min: new THREE.Vector3(x + Math.sin(a) * 0.02 - 0.09, 0, z + Math.cos(a) * 0.02 - 0.09), max: new THREE.Vector3(x + Math.sin(a) * 0.16 + 0.09, y + 0.55, z + Math.cos(a) * 0.16 + 0.09) });
}
// a fire alarm call point: a red box, the white glass panel with its black outline of a burning house
export function callPoint(k, x, y, z, a) {
  const P = onWall(k, x, z, a);
  P(bev(0.09, 0.09, 0.05, 0.006, 2), 0xd32f2f, PAINT, 0.6, 0, y, 0.025); P(BX(0.058, 0.058, 0.002), 0xf4f4f4, GLAZE, 0.8, 0, y, 0.051);
  P(BX(0.03, 0.022, 0.001), 0x1a1a1a, PAINT, 0.3, 0, y - 0.006, 0.0522); P(BX(0.026, 0.018, 0.001), 0xf4f4f4, PAINT, 0.3, 0, y - 0.006, 0.0525);   // the house...
  P(new THREE.ConeGeometry(0.02, 0.012, 4).rotateY(Math.PI / 4).scale(1, 1, 0.08), 0x1a1a1a, PAINT, 0.3, 0, y + 0.011, 0.0522); P(new THREE.ConeGeometry(0.006, 0.014, 6).scale(1, 1, 0.1), 0xff6a1a, PAINT, 0.3, 0.004, y - 0.006, 0.0528);   // ...its roof, the flame
}
// ---------------------------------------------------------------- the darts
// the board: twenty black and cream beds, the doubles and trebles red and green, the bull, the wire spider over it, the
// numbers round the outside on a black ring; the scoreboard: chalk on black, a game half played (501 down)
const DART_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const boardTex = () => once('dartboard', () => canvasTex(512, 512, (g, w) => {
  const c = w / 2, S = w / 2 / 225.5;      // (millimetres to pixels: a board is 451mm across)
  g.fillStyle = '#141414'; g.beginPath(); g.arc(c, c, 225.5 * S, 0, 6.3); g.fill();
  const ring = (r0, r1, colA, colB) => { for (let i = 0; i < 20; i++) { const a0 = -Math.PI / 2 + (i - 0.5) * Math.PI / 10, a1 = a0 + Math.PI / 10; g.fillStyle = i % 2 ? colB : colA; g.beginPath(); g.arc(c, c, r1 * S, a0, a1); g.arc(c, c, r0 * S, a1, a0, true); g.closePath(); g.fill(); } };
  ring(0, 170, '#161616', '#efe2c0'); ring(162, 170, '#c4161c', '#127a3a'); ring(99, 107, '#c4161c', '#127a3a');
  g.fillStyle = '#127a3a'; g.beginPath(); g.arc(c, c, 15.9 * S, 0, 6.3); g.fill(); g.fillStyle = '#c4161c'; g.beginPath(); g.arc(c, c, 6.35 * S, 0, 6.3); g.fill();
  g.strokeStyle = 'rgba(210,214,220,0.9)'; g.lineWidth = 1.4;      // the spider
  for (const r of [6.35, 15.9, 99, 107, 162, 170]) { g.beginPath(); g.arc(c, c, r * S, 0, 6.3); g.stroke(); }
  for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + (i - 0.5) * Math.PI / 10; g.beginPath(); g.moveTo(c + Math.cos(a) * 15.9 * S, c + Math.sin(a) * 15.9 * S); g.lineTo(c + Math.cos(a) * 170 * S, c + Math.sin(a) * 170 * S); g.stroke(); }
  g.fillStyle = '#f4f4f4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(26 * S)}px Arial, sans-serif`;
  DART_ORDER.forEach((n, i) => { const a = -Math.PI / 2 + i * Math.PI / 10; g.save(); g.translate(c + Math.cos(a) * 196 * S, c + Math.sin(a) * 196 * S); g.rotate(a + Math.PI / 2); g.fillText(String(n), 0, 0); g.restore(); });
  const r = seeded(3, 7, 5); for (let i = 0; i < 260; i++) { const a = r() * 6.3, rr = Math.sqrt(r()) * 170 * S; g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 1.5, 1.5); }   // the holes of a thousand darts
  const hot = (r() * 0.4 - 0.2) - Math.PI / 2; for (let i = 0; i < 90; i++) { const a = hot + (r() - 0.5) * 0.3, rr = (99 + r() * 8) * S; g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 1.5, 1.5); }   // (treble 20 worn the most)
}));
const scoreTex = () => once('darts-score', () => canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#18201d'; g.fillRect(0, 0, w, h); const r = seeded(1, 2, 3);
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.04})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 40, 6 + r() * 12, r() * 3, 0, 6.3); g.fill(); }
  g.strokeStyle = 'rgba(240,240,232,0.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, 50); g.lineTo(w / 2, h - 16); g.moveTo(12, 50); g.lineTo(w - 12, 50); g.stroke();
  g.fillStyle = '#f0f0e8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 30px "Comic Sans MS", "Marker Felt", Arial, sans-serif';
  g.fillText('TOMMY', w / 4, 28); g.fillText('RONNIE', w * 3 / 4, 28);
  const col = (x, list) => list.forEach((t, i) => { g.globalAlpha = i < list.length - 1 ? 0.55 : 1; g.fillText(String(t), x, 82 + i * 38); if (i < list.length - 1) { g.fillRect(x - 26, 82 + i * 38, 52, 2); } });
  col(w / 4, [501, 441, 360, 301, 241, 180, 132]); col(w * 3 / 4, [501, 475, 470, 469, 'PIE?']); g.globalAlpha = 1;
}));
// a dartboard in its cabinet on a wall (x, z on the wall's face, facing a; the bull at 1.73m), the doors open with the
// scoreboard inside one, three darts in it (round the treble 20, mostly), a mat on the floor out to the oche at 2.37m
export function dartboard(k, x, z, a) {
  const P = onWall(k, x, z, a), c = Math.cos(a), s = Math.sin(a), Y = 1.73, WOODC = 0x5a3418, at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  P(bev(0.66, 0.66, 0.02, 0.004), WOODC, PAINT, 0.35, 0, Y, 0.01);      // the cabinet: its back, sides, top and bottom
  for (const e of [-1, 1]) { P(bev(0.025, 0.66, 0.12, 0.006), WOODC, PAINT, 0.4, e * 0.3175, Y, 0.06); P(bev(0.66, 0.025, 0.12, 0.006), WOODC, PAINT, 0.4, 0, Y + e * 0.3175, 0.06); }
  P(new THREE.CylinderGeometry(0.2255, 0.2255, 0.038, 40).rotateX(Math.PI / 2), 0x1a1a1a, PAINT, 0.2, 0, Y, 0.039);      // the board's body (its face is the picture)
  { const [bx, bz] = at(0, 0.0585); k.label('dartboard', 0.451, 0.451, [bx, Y, bz], [0, a, 0], { tex: boardTex() }); }
  // the doors, swung open: a frame each, the scoreboard on the inside of the left one
  for (const e of [-1, 1]) { const th = 1.9, hx = e * 0.33, dx = -e * Math.cos(th), dz = Math.sin(th), mx = hx + 0.165 * dx, mz = 0.12 + 0.165 * dz;      // (swung out round the hinge)
    const g = bev(0.33, 0.66, 0.02, 0.004); g.rotateY(e * th); P(g, WOODC, PAINT, 0.4, mx, Y, mz);
    for (const v of [0.26, -0.26]) P(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 8), 0xc9a24a, METAL, 0.8, hx, Y + v, 0.12);      // the hinges
    if (e < 0) { const [sx, sz] = at(mx + 0.0115 * Math.sin(th), mz - 0.0115 * Math.cos(th)); k.label('darts score', 0.26, 0.56, [sx, Y, sz], [0, a + Math.PI - th, 0], { tex: scoreTex() }); } }
  // three darts: tungsten barrels, shafts, flights; in the board round the treble 20, one strayed into the 5
  const r = seeded(x, z, 9);
  for (const [ang, rr] of [[-Math.PI / 2 + (r() - 0.5) * 0.12, 0.103 + (r() - 0.5) * 0.01], [-Math.PI / 2 + (r() - 0.5) * 0.12, 0.103 + (r() - 0.5) * 0.02], [-Math.PI / 2 - 0.36, 0.13]]) {
    const lx = Math.cos(ang) * rr, ly = -Math.sin(ang) * rr, tilt = 0.12 + r() * 0.1, P2 = (geo, col, kd, gl, d) => { geo.rotateX(Math.PI / 2 - tilt); P(geo, col, kd, gl, lx, Y + ly + Math.sin(tilt) * d, 0.058 + Math.cos(tilt) * d); };
    P2(new THREE.CylinderGeometry(0.0035, 0.0035, 0.045, 8), 0x8a9098, METAL, 0.7, 0.03); P2(new THREE.CylinderGeometry(0.0025, 0.002, 0.035, 6), 0x1a1a1a, PAINT, 0.5, 0.07);
    P2(new THREE.ConeGeometry(0.0022, 0.012, 6).rotateX(Math.PI), 0xb8bcc2, METAL, 0.8, 0.002);      // (its point, in the board)
    for (const q of [0, Math.PI / 2]) { const f = BX(0.03, 0.034, 0.0008); f.rotateY(q); P2(f, [0xc4161c, 0x1f4fbf, 0xffd400][Math.floor(r() * 3)], PAINT, 0.4, 0.095); } }
  // the mat: rubber, out from the wall to the oche, the line raised at 2.37m from the face of the board
  // (a centimetre thick, as the real ones are: any thinner and the carpet's drawn over it from across the room)
  { const L = 2.55, [mx, mz] = at(0, 0.06 + L / 2); const mg = BX(0.62, 0.012, L); mg.rotateY(a); mg.translate(mx, 0.006, mz); k.parts.push(tag(solid(mg, 0x1e1e1e), PAINT, 0.15));
    const [ox, oz] = at(0, 0.0585 + 2.37); const og = bev(0.6, 0.018, 0.035, 0.004); og.rotateY(a); og.translate(ox, 0.021, oz); k.parts.push(tag(solid(og, 0xc9a24a), METAL, 0.7)); }
  // solid: the cabinet (what a thrown thing hits, and lands on), and kept clear round the open doors' swing (at head
  // height: nobody walks in under them, the camera keeps off them)
  const box = (ax, bz) => { const cs = [at(-ax, 0), at(ax, 0), at(-ax, bz), at(ax, bz)]; return [Math.min(...cs.map(p => p[0])), Math.max(...cs.map(p => p[0])), Math.min(...cs.map(p => p[1])), Math.max(...cs.map(p => p[1]))]; };
  { const [x0, x1, z0, z1] = box(0.33, 0.12); k.colliders.push({ min: new THREE.Vector3(x0, Y - 0.33, z0), max: new THREE.Vector3(x1, Y + 0.33, z1) }); }
  { const [x0, x1, z0, z1] = box(0.45, 0.45); k.blockers.push({ x0, x1, z0, z1, y1: Y + 0.34 }); }
}
// ---------------------------------------------------------------- wear on the floor
// where feet go: on carpet a lane trodden flat and darker, with its edges soft; on the tiles in front of the bar heel
// scuffs and dull sticky patches where drinks went down. One picture each, laid as a decal (the signs' sheets: perf.js)
// (one for each shape of lane, asp long to 1 wide, so a short one isn't a long picture squashed up)
const wearTex = (kind, asp = 4) => once('wear-' + kind + asp, () => canvasTex(128 * asp, 128, (g, w, h) => {
  const r = seeded(kind.length, 3 + asp, 17), fade = g.createLinearGradient(0, 0, 0, h), n = (c) => Math.round(c * asp / 4);
  if (kind === 'carpet') {
    for (let i = 0; i < n(140); i++) { const x = r() * w, y = h * (0.2 + r() * 0.6), rx = 20 + r() * 60, ry = 8 + r() * 20; const gr = g.createRadialGradient(x, y, 1, x, y, rx);
      gr.addColorStop(0, `rgba(12,6,2,${0.05 + r() * 0.05})`); gr.addColorStop(1, 'rgba(12,6,2,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.3); g.fill(); }
  } else {
    for (let i = 0; i < n(26); i++) { const x = r() * w, y = h * (0.15 + r() * 0.7), rr = 10 + r() * 26; const gr = g.createRadialGradient(x, y, 1, x, y, rr);
      gr.addColorStop(0, 'rgba(255,240,210,0.05)'); gr.addColorStop(0.7, 'rgba(60,40,20,0.06)'); gr.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); }   // dried, dull
    for (let i = 0; i < n(90); i++) { const x = r() * w, y = h * (0.1 + r() * 0.8), L = 4 + r() * 16, a = r() * 6.3; g.strokeStyle = `rgba(8,6,4,${0.12 + r() * 0.18})`; g.lineWidth = 1 + r() * 1.5;
      g.beginPath(); g.arc(x, y, L, a, a + 0.6 + r() * 0.8); g.stroke(); }   // heel scuffs
  }
  fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.25, 'rgba(0,0,0,0)'); fade.addColorStop(0.75, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 0, w, h);      // (soft long edges)
  const e = 0.32 / asp, ends = g.createLinearGradient(0, 0, w, 0); ends.addColorStop(0, 'rgba(0,0,0,1)'); ends.addColorStop(e, 'rgba(0,0,0,0)'); ends.addColorStop(1 - e, 'rgba(0,0,0,0)'); ends.addColorStop(1, 'rgba(0,0,0,1)');      // (the same soft ends, whatever its length)
  g.fillStyle = ends; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
}));
// a worn lane from (x0, z0) to (x1, z1), wide across, on a floor at height y
export function floorWear(k, x0, z0, x1, z1, wide, y, kind = 'carpet') {
  const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.3) return;
  k.label('decal', L, wide, [(x0 + x1) / 2, y + 0.0025, (z0 + z1) / 2], [-Math.PI / 2, 0, Math.atan2(-(z1 - z0), x1 - x0)], { tex: wearTex(kind, Math.min(8, Math.max(1, Math.round(L / wide)))), see: true });
}
// ---------------------------------------------------------------- the bar top
// years of elbows along the front edge (the varnish rubbed pale in a band, more where people stand), and rings where
// pints were put down between the drip mats; at(s, o) is the bar's own frame (s along it, o in from the front), ry its turn
const elbowTex = () => once('elbow', () => canvasTex(512, 64, (g, w, h) => {
  const r = seeded(2, 9, 23); for (let i = 0; i < 46; i++) { const x = r() * w, rx = 18 + r() * 50, gr = g.createRadialGradient(x, h * 0.5, 1, x, h * 0.5, rx);
    gr.addColorStop(0, `rgba(255,236,206,${0.05 + r() * 0.06})`); gr.addColorStop(1, 'rgba(255,236,206,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, h * 0.5, rx, h * 0.45, 0, 0, 6.3); g.fill(); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(255,240,220,${0.06 + r() * 0.08})`; g.lineWidth = 1; const x = r() * w, y = h * (0.2 + r() * 0.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r() * 30, y + (r() - 0.5) * 4); g.stroke(); }
}));
export function barTopWear(k, { at, L, ry, y, mats = [], rnd }) {
  for (let s = 0.1; s < L - 0.1; s += 1.6) { const s1 = Math.min(L - 0.1, s + 1.6), [x, z] = at((s + s1) / 2, 0.045);      // (in lengths, so the picture isn't stretched)
    k.label('decal', s1 - s, 0.1, [x, y + 0.0006, z], [-Math.PI / 2, 0, ry], { tex: elbowTex(), see: true }); }
  for (let s = 0.2; s < L - 0.2; s += 0.12) {
    if (rnd() > 0.22 || mats.some(([a, b]) => s > a - 0.06 && s < b + 0.06)) continue;
    const o = 0.09 + rnd() * 0.16, [x, z] = at(s, o), d = 0.085 + rnd() * 0.012;
    decal(k, ringTex(Math.floor(rnd() * 6)), d, d, x, y + 0.0008, z, rnd() * 6.28);
  }
}
// ---------------------------------------------------------------- the football
// a signed shirt in a deep box frame (a made-up club: OYSTERFLEET ATHLETIC), the back of it showing: hoops or stripes,
// the name and number, the squad's signatures in marker; the glass only a sheen across it
const shirtTex = (name, num, c1, c2, hoops) => once('shirt' + name + num, () => canvasTex(384, 480, (g, w, h) => {
  g.fillStyle = '#f2efe6'; g.fillRect(0, 0, w, h);      // (the mount board)
  g.save(); g.translate(w / 2, h * 0.08); const S = w / 384;
  const body = () => { g.beginPath(); g.moveTo(-60 * S, 0); g.quadraticCurveTo(0, 14 * S, 60 * S, 0); g.lineTo(150 * S, 34 * S); g.lineTo(178 * S, 128 * S); g.lineTo(120 * S, 146 * S); g.lineTo(108 * S, 110 * S);
    g.lineTo(108 * S, 380 * S); g.quadraticCurveTo(0, 392 * S, -108 * S, 380 * S); g.lineTo(-108 * S, 110 * S); g.lineTo(-120 * S, 146 * S); g.lineTo(-178 * S, 128 * S); g.lineTo(-150 * S, 34 * S); g.closePath(); };
  g.fillStyle = c1; body(); g.fill(); g.save(); body(); g.clip(); g.fillStyle = c2;
  if (hoops) for (let y = 40; y < 400; y += 56) g.fillRect(-200 * S, y * S, 400 * S, 26 * S); else for (let x = -170; x < 180; x += 52) g.fillRect(x * S, 0, 24 * S, 400 * S);
  g.restore(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; body(); g.stroke();
  g.fillStyle = c1; g.beginPath(); g.ellipse(0, 4 * S, 46 * S, 12 * S, 0, 0, Math.PI); g.fill();      // the collar
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.strokeStyle = '#111'; g.lineWidth = 6 * S;
  let f = 42; do { g.font = `900 ${f * S}px Arial, sans-serif`; f -= 2; } while (g.measureText(name).width > 190 * S && f > 16);
  g.strokeText(name, 0, 92 * S); g.fillText(name, 0, 92 * S); g.font = `900 ${140 * S}px Arial, sans-serif`; g.strokeText(String(num), 0, 210 * S); g.fillText(String(num), 0, 210 * S);
  const r = seeded(num, name.length, 31); g.strokeStyle = '#111'; g.lineWidth = 2.2 * S; g.lineCap = 'round';      // the signatures: quick loops and a flourish each
  for (let i = 0; i < 6; i++) { let x = (-90 + r() * 120) * S, y = (270 + i * 18 + r() * 8) * S; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (6 + r() * 9) * S; g.quadraticCurveTo(x - 4 * S, y - (8 + r() * 10) * S, x, y + (r() - 0.5) * 6 * S); } g.lineTo(x + 18 * S, y - 6 * S); g.stroke(); }
  g.restore();
  g.fillStyle = '#c9a24a'; g.fillRect(w * 0.3, h * 0.9, w * 0.4, h * 0.055); g.fillStyle = '#2a1a08'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let pf = 18; do { g.font = `700 ${pf}px Georgia, serif`; pf--; } while (g.measureText('OYSTERFLEET ATHLETIC').width > w * 0.37 && pf > 8); g.fillText('OYSTERFLEET ATHLETIC', w / 2, h * 0.928);   // the brass plate
  const gl = g.createLinearGradient(0, 0, w, h); gl.addColorStop(0.3, 'rgba(255,255,255,0)'); gl.addColorStop(0.42, 'rgba(255,255,255,0.12)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h);   // the glass's sheen
}));
export function framedShirt(k, x, y, z, a, { name = 'RONNIE', num = 9, c1 = '#7a1f2a', c2 = '#8fc4e8', hoops = false } = {}) {
  const P = onWall(k, x, z, a), W = 0.62, H = 0.78, D = 0.06, FR = 0x1a1a1a;
  P(bev(W, H, 0.012, 0.003), FR, PAINT, 0.4, 0, y, 0.006);      // the back
  for (const e of [-1, 1]) { P(bev(0.04, H, D, 0.006), FR, PAINT, 0.45, e * (W / 2 - 0.02), y, D / 2); P(bev(W, 0.04, D, 0.006), FR, PAINT, 0.45, 0, y + e * (H / 2 - 0.02), D / 2); }
  const c = Math.cos(a), s = Math.sin(a); k.label('shirt', W - 0.08, H - 0.08, [x + 0.014 * s, y, z + 0.014 * c], [0, a, 0], { tex: shirtTex(name, num, c1, c2, hoops) });
}
// ---------------------------------------------------------------- the bar's brands
// Real ones (the owner's call, 2026-12-06: real brands make the place), drawn flat in the game's style: the lit round
// badges on the T-bar fonts, the clips on the hand pumps, the rubber runners along the bar. Each picture is made once.
const say = (g, t, x, y, maxW, size, face, fill) => { let f = size; for (; f > 6; f--) { g.font = face(f); if (g.measureText(t).width <= maxW) break; }
  g.fillStyle = fill; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const serifB = (f) => `700 ${f}px ${SERIF}`, serifI = (f) => `italic 700 ${f}px ${SERIF}`, heavy = (f) => `900 ${f}px ${HEAVY}`, plainB = (f) => `700 ${f}px ${PLAIN}`;
const star = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
// the Guinness harp: the game's own (brands.js), drawn once in white and tinted (gold on the badges and runners)
const harpOf = (col, w, h) => once('harp' + col + w + 'x' + h, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = c.getContext('2d');
  guinnessHarp(t, w, h); t.globalCompositeOperation = 'source-in'; t.fillStyle = col; t.fillRect(0, 0, w, h); return c; });
const harp = (g, x, y, s, col) => { const w = Math.round(24 * s), h = Math.round(32 * s); g.drawImage(harpOf(col, w, h), x - w / 2, y - h / 2); };
const apple = (g, x, y, r) => { g.fillStyle = '#c8202a'; g.beginPath(); g.arc(x - r * 0.42, y, r, 0, 7); g.arc(x + r * 0.42, y, r, 0, 7); g.fill();
  g.strokeStyle = '#4a2a10'; g.lineWidth = r * 0.22; g.beginPath(); g.moveTo(x, y - r * 0.7); g.lineTo(x + r * 0.25, y - r * 1.35); g.stroke();
  g.fillStyle = '#2e7d32'; g.beginPath(); g.ellipse(x + r * 0.75, y - r * 1.2, r * 0.5, r * 0.22, -0.5, 0, 7); g.fill(); };
const arrow = (g, x0, x1, y, col, lw = 3) => { g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1 - lw * 3, y); g.stroke();
  g.beginPath(); g.moveTo(x1, y); g.lineTo(x1 - lw * 3.5, y - lw * 2); g.lineTo(x1 - lw * 3.5, y + lw * 2); g.closePath(); g.fill();
  g.lineWidth = lw * 0.6; for (const d of [0, lw * 1.8]) { g.beginPath(); g.moveTo(x0 + d + lw * 1.6, y); g.lineTo(x0 + d, y - lw * 1.6); g.moveTo(x0 + d + lw * 1.6, y); g.lineTo(x0 + d, y + lw * 1.6); g.stroke(); } };
const peaks = (g, x0, x1, yb, h, fill) => { const w = x1 - x0; g.fillStyle = fill; g.beginPath(); g.moveTo(x0, yb); g.lineTo(x0 + w * 0.32, yb - h * 0.85); g.lineTo(x0 + w * 0.46, yb - h * 0.5); g.lineTo(x0 + w * 0.64, yb - h); g.lineTo(x1, yb); g.closePath(); g.fill();
  g.fillStyle = '#ffffff'; for (const [px, py] of [[0.32, 0.85], [0.64, 1]]) { g.beginPath(); g.moveTo(x0 + w * px, yb - h * py); g.lineTo(x0 + w * (px - 0.07), yb - h * (py - 0.22)); g.lineTo(x0 + w * (px + 0.07), yb - h * (py - 0.22)); g.closePath(); g.fill(); } };
// the fonts' badges, 128 across (a lit disc 6cm across under the chrome rim): what each brand looks like, simply
// (words on a badge: never wider than the disc is at that height, inside its ring)
const sayIn = (g, w, t, y, maxW, size, face, fill) => say(g, t, w / 2, y, Math.min(maxW, 2 * Math.sqrt(Math.max(0, (w / 2 - 17) ** 2 - (y - w / 2) ** 2))), size, face, fill);
export const BADGES = {
  guinness: (g, w) => { harp(g, w / 2, w * 0.33, 1.25, '#c9a24a'); sayIn(g, w, 'GUINNESS', w * 0.66, w * 0.8, 22, serifB, '#efe3c0'); },
  carling: (g, w) => { sayIn(g, w, 'CARLING', w * 0.5, w * 0.8, 26, serifB, '#ffffff'); g.fillStyle = '#d62a2a'; g.fillRect(w * 0.24, w * 0.64, w * 0.52, w * 0.045); },
  stella: (g, w) => { star(g, w / 2, w * 0.26, 9, '#c9a24a'); g.fillStyle = '#c8102e'; g.beginPath(); g.moveTo(w * 0.13, w * 0.4); g.lineTo(w * 0.87, w * 0.4); g.lineTo(w * 0.82, w * 0.5); g.lineTo(w * 0.87, w * 0.6); g.lineTo(w * 0.13, w * 0.6); g.lineTo(w * 0.18, w * 0.5); g.closePath(); g.fill();
    sayIn(g, w, 'STELLA ARTOIS', w * 0.5, w * 0.68, 15, serifB, '#ffffff'); sayIn(g, w, 'ANNO 1366', w * 0.73, w * 0.5, 11, serifB, '#7a1a24'); },
  peroni: (g, w) => { sayIn(g, w, 'Peroni', w * 0.45, w * 0.74, 28, serifI, '#1f3f8a'); g.strokeStyle = '#c8102e'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.2, w * 0.6); g.quadraticCurveTo(w / 2, w * 0.68, w * 0.8, w * 0.6); g.stroke();
    sayIn(g, w, 'NASTRO AZZURRO', w * 0.74, w * 0.6, 10, plainB, '#1f3f8a'); },
  madri: (g, w) => { g.fillStyle = '#c8102e'; g.beginPath(); g.arc(w / 2, w * 0.26, 9, 0, 7); g.fill(); star(g, w / 2, w * 0.26, 6, '#f2d27a'); sayIn(g, w, 'Madrí', w * 0.52, w * 0.7, 28, serifB, '#e2c06a'); sayIn(g, w, 'EXCEPCIONAL', w * 0.72, w * 0.58, 10, plainB, '#f4ead0'); },
  coors: (g, w) => { peaks(g, w * 0.2, w * 0.8, w * 0.48, w * 0.26, '#2a62b8'); sayIn(g, w, 'COORS', w * 0.64, w * 0.66, 26, heavy, '#14284f'); },
  strongbow: (g, w) => { sayIn(g, w, 'STRONGBOW', w * 0.48, w * 0.8, 18, heavy, '#ffffff'); arrow(g, w * 0.22, w * 0.78, w * 0.64, '#d8dde2'); },
  darkfruit: (g, w) => { sayIn(g, w, 'STRONGBOW', w * 0.42, w * 0.8, 18, heavy, '#ffffff'); sayIn(g, w, 'DARK FRUIT', w * 0.58, w * 0.66, 13, heavy, '#ff6fb4'); arrow(g, w * 0.26, w * 0.74, w * 0.72, '#d8c8e8', 2.5); },
  thatchers: (g, w) => { apple(g, w / 2, w * 0.3, 7); sayIn(g, w, 'THATCHERS', w * 0.54, w * 0.8, 18, serifB, '#1a1208'); sayIn(g, w, 'GOLD', w * 0.71, w * 0.4, 15, serifB, '#1a1208'); },
  moretti: (g, w) => { sayIn(g, w, 'BIRRA', w * 0.33, w * 0.4, 12, serifB, '#b8202a'); sayIn(g, w, 'MORETTI', w * 0.52, w * 0.8, 22, serifB, '#b8202a'); sayIn(g, w, "L'AUTENTICA", w * 0.7, w * 0.56, 10, plainB, '#5a3a1a'); },
  heineken: (g, w) => { star(g, w / 2, w * 0.3, 12, '#e0201e'); sayIn(g, w, 'Heineken', w * 0.6, w * 0.8, 24, plainB, '#ffffff'); },
  amstel: (g, w) => { sayIn(g, w, 'AMSTEL', w * 0.5, w * 0.78, 26, heavy, '#ffffff'); g.fillStyle = '#e2c06a'; g.fillRect(w * 0.3, w * 0.66, w * 0.4, w * 0.03); },
  johnsmiths: (g, w) => { sayIn(g, w, 'JOHN', w * 0.38, w * 0.5, 22, serifB, '#c8102e'); sayIn(g, w, "SMITH'S", w * 0.56, w * 0.78, 22, serifB, '#c8102e'); sayIn(g, w, 'SMOOTH', w * 0.73, w * 0.5, 11, plainB, '#14284f'); },
  sanmiguel: (g, w) => { sayIn(g, w, 'San Miguel', w * 0.5, w * 0.8, 22, serifI, '#1e5a32'); g.fillStyle = '#c9a24a'; g.fillRect(w * 0.22, w * 0.63, w * 0.56, w * 0.025); sayIn(g, w, 'ESPECIAL', w * 0.73, w * 0.5, 10, plainB, '#1e5a32'); },
};
const BADGE_LOOK = { guinness: ['#0d0d0d', '#c9a24a'], carling: ['#0f3d8c', '#c9c9c9'], stella: ['#f3ead2', '#c9a24a'], peroni: ['#ffffff', '#1f3f8a'], madri: ['#16294f', '#c9a24a'],
  coors: ['#e9edf2', '#9aa0a8'], strongbow: ['#0f4a2c', '#c9c9c9'], darkfruit: ['#3a1440', '#c9c9c9'], thatchers: ['#e8b923', '#2a1a0a'], moretti: ['#f4ead0', '#b8202a'],
  heineken: ['#0b6a35', '#c9c9c9'], amstel: ['#c8102e', '#e8e8e8'], johnsmiths: ['#ffffff', '#c8102e'], sanmiguel: ['#f2ead6', '#1e5a32'] };
const badgeTex = (b) => once('badge-' + b, () => canvasTex(128, 128, (g, w) => {
  const [bg, ring] = BADGE_LOOK[b]; g.save(); g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 0.5, 0, 7); g.clip();
  g.fillStyle = bg; g.fillRect(0, 0, w, w); const gr = g.createRadialGradient(w * 0.38, w * 0.3, 2, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(0.6, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)');
  BADGES[b](g, w); g.fillStyle = gr; g.fillRect(0, 0, w, w);                                                              // (lit from inside: a sheen, darker round the edge)
  g.strokeStyle = ring; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 9, 0, 7); g.stroke(); g.restore(); }));
// a font's badge: the picture on the front of its disc (pos: the disc's face; a: the way it faces)
export function fontBadge(k, pos, a, brand, s = 0.064) { return k.label('badge', s, s, pos, [0, a, 0], { tex: badgeTex(brand), see: true, glow: true }); }
// the hand pumps' clips, 96 x 128 (a clip 7 x 9.5cm): the brewery small at the top, the beer big, what it is under it
const CLIPS = {
  doombar: ['#0f2a5a', '#ffffff', (g, w, h) => { say(g, "Sharp's", w / 2, h * 0.15, w * 0.6, 16, serifI, '#ffffff'); say(g, 'DOOM', w / 2, h * 0.38, w * 0.8, 26, heavy, '#ffffff'); say(g, 'BAR', w / 2, h * 0.57, w * 0.8, 26, heavy, '#ffffff');
    g.strokeStyle = '#7fb2e5'; g.lineWidth = 2; for (const y of [0.72, 0.77]) { g.beginPath(); for (let x = 10; x <= w - 10; x += 2) g.lineTo(x, h * y + Math.sin(x / 6) * 2); g.stroke(); }
    say(g, 'AMBER ALE', w / 2, h * 0.88, w * 0.7, 11, plainB, '#e2c06a'); }],
  gkipa: ['#13325e', '#c9a24a', (g, w, h) => { say(g, 'GREENE KING', w / 2, h * 0.16, w * 0.76, 12, serifB, '#ffffff'); say(g, 'IPA', w / 2, h * 0.47, w * 0.78, 44, heavy, '#e2c06a'); g.fillStyle = '#c9a24a'; g.fillRect(w * 0.2, h * 0.66, w * 0.6, 2);
    say(g, 'CASK ALE', w / 2, h * 0.78, w * 0.6, 11, plainB, '#ffffff'); say(g, 'SINCE 1799', w / 2, h * 0.89, w * 0.5, 9, plainB, '#e2c06a'); }],
  londonpride: ['#a51e22', '#e2c06a', (g, w, h) => { say(g, "FULLER'S", w / 2, h * 0.15, w * 0.6, 13, serifB, '#e2c06a'); say(g, 'LONDON', w / 2, h * 0.4, w * 0.82, 22, serifB, '#ffffff'); say(g, 'PRIDE', w / 2, h * 0.58, w * 0.8, 26, serifB, '#ffffff');
    star(g, w / 2, h * 0.74, 6, '#e2c06a'); say(g, 'PALE ALE', w / 2, h * 0.87, w * 0.6, 11, plainB, '#e2c06a'); }],
  ghostship: ['#eef4f8', '#14284f', (g, w, h) => { say(g, 'ADNAMS', w / 2, h * 0.14, w * 0.6, 13, serifB, '#14284f'); g.save(); g.translate(w / 2, h * 0.42); g.fillStyle = '#14284f';
    g.beginPath(); g.moveTo(-26, 6); g.lineTo(26, 6); g.lineTo(19, 16); g.lineTo(-20, 16); g.closePath(); g.fill(); for (const [mx, t] of [[-12, -16], [0, -24], [12, -16]]) g.fillRect(mx - 1, t, 2, 6 - t);
    g.globalAlpha = 0.45; for (const [mx, t, sw] of [[-12, -14, 10], [0, -22, 12], [12, -14, 10]]) { g.beginPath(); g.moveTo(mx - sw / 2, t); g.quadraticCurveTo(mx + 2, t + 9, mx - sw / 2, t + 18); g.lineTo(mx + sw / 2, t + 18); g.quadraticCurveTo(mx + 6, t + 9, mx + sw / 2, t); g.closePath(); g.fill(); }
    g.restore(); say(g, 'GHOST', w / 2, h * 0.7, w * 0.8, 22, heavy, '#14284f'); say(g, 'SHIP', w / 2, h * 0.86, w * 0.8, 22, heavy, '#c8102e'); }],
};
const clipTex = (b) => once('clip-' + b, () => canvasTex(96, 128, (g, w, h) => { const [bg, edge, draw] = CLIPS[b];
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = edge; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); draw(g, w, h);
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
export function pumpClipFace(k, pos, a, brand) { return k.label('clip', 0.068, 0.09, pos, [0, a, 0], { tex: clipTex(brand) }); }
// the rubber runners on the bar top, 384 x 128 (60 x 20cm): dimpled rubber, the brand along it
const RUNNERS = {
  heineken: ['#0c5e33', (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 2; for (const r of [26, 38, 50]) { g.beginPath(); g.ellipse(w / 2, h * 0.44, r * 2.6, r, 0, 0, 7); g.stroke(); } star(g, w / 2, h * 0.26, 17, '#e0201e'); say(g, 'Heineken', w / 2, h * 0.66, w * 0.68, 52, plainB, '#ffffff'); }],
  guinness: ['#0d0d0d', (g, w, h) => { say(g, 'GUINNESS', w / 2, h / 2, w * 0.56, 46, serifB, '#efe3c0'); for (const x of [w * 0.1, w * 0.9]) harp(g, x, h / 2, 1.9, '#c9a24a'); }],
  carling: ['#0f3d8c', (g, w, h) => { say(g, 'CARLING', w / 2, h * 0.46, w * 0.6, 52, serifB, '#ffffff'); g.fillStyle = '#d62a2a'; g.fillRect(w * 0.3, h * 0.72, w * 0.4, 6); }],
  peroni: ['#1f3f8a', (g, w, h) => { say(g, 'Peroni', w / 2, h * 0.44, w * 0.5, 56, serifI, '#ffffff'); say(g, 'NASTRO AZZURRO', w / 2, h * 0.78, w * 0.4, 16, plainB, '#ffffff'); }],
  strongbow: ['#0f4a2c', (g, w, h) => { say(g, 'STRONGBOW', w / 2, h * 0.44, w * 0.62, 44, heavy, '#ffffff'); arrow(g, w * 0.3, w * 0.7, h * 0.76, '#d8dde2', 4); }],
  stella: ['#c8102e', (g, w, h) => { say(g, 'STELLA ARTOIS', w / 2, h / 2, w * 0.7, 40, serifB, '#ffffff'); for (const x of [w * 0.08, w * 0.92]) star(g, x, h / 2, 12, '#e2c06a'); }],
};
const runnerTex = (b) => once('runner-' + b, () => canvasTex(384, 128, (g, w, h) => { const [bg, draw] = RUNNERS[b];
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.07)'; for (let y = 5; y < h; y += 10) for (let x = 5 + (y % 20 ? 5 : 0); x < w; x += 10) g.fillRect(x - 1.5, y - 1.5, 3, 3);   // the dimples
  draw(g, w, h); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4); }));
export const RUNNER_BRANDS = Object.keys(RUNNERS);
// a runner lying on the bar (the rubber block under it is the bar's own): x, z its middle, y its top, a its turn (so
// the words read from the customers' side)
export function barRunner(k, x, y, z, a, brand) { return k.label('runner', 0.6, 0.2, [x, y + 0.0005, z], [-Math.PI / 2, 0, a], { tex: runnerTex(brand) }); }
