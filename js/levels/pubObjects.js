// THE OYSTERFLEET, INSIDE: what its rooms are made of and what stands in them, from the owner's photos of the real pub.
// The surfaces first (the plum carpet with its broken crosshatch, riven slate, reclaimed brick, the bookshelf
// wallpaper, pale oak boards, painted blockwork), then the joinery (painted tongue-and-groove half walls with capped
// newels, cream gloss bulkheads on adzed beams, oak posts with knee braces) and the furniture and fittings, each made
// at its real size. pub.js says where everything goes and what's solid; the chairs and stools are js/chairs.js.
// Everything joins the level's own merged parts (no draws of its own) and nothing here is left to chance: what varies
// goes by where it stands (pubDress.js seeded).
import * as THREE from './three.js';
import { sp, bev, moulding, turned, cushion, WOOD, FABRIC, LEATHER, METAL, GLAZE, PAINT, STONE } from './surface.js';
import { canvasTex, canvasGone, FONT } from './kit.js';
import { seeded } from './pubDress.js';
import { grid, sweep, round, board, pad, outward } from '../chairs.js';

const XA = new THREE.Vector3(1, 0, 0), YA = new THREE.Vector3(0, 1, 0), ZA = new THREE.Vector3(0, 0, 1);
export const LILAC = 0x98959c, GLOSSCREAM = 0xf1ead6, OAKPOST = 0x4e3b2d, DARKOAK = 0x3c1e10, TOPOAK = 0x52280f;

// a little workbench stood at (x, y, z) and turned by ry: each piece in its own place on it. rot turns the piece first
const _b = new THREE.Vector3(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
export const at = (list, x, y, z, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry); return (g, col, kind, gloss, lx = 0, ly = 0, lz = 0, rot = null, grain = null) => {
  let gr = grain; if (!g.isStandIn && !gr) { g.computeBoundingBox(); g.boundingBox.getSize(_b); gr = _b.x >= _b.y && _b.x >= _b.z ? XA : _b.y >= _b.z ? YA : ZA; }
  if (rot) { _e.set(...rot); g.applyMatrix4(_m.makeRotationFromEuler(_e)); gr = gr && gr.clone().applyEuler(_e); }
  const o = sp(g, col, kind, [x + lx * c + lz * s, y + ly, z - lx * s + lz * c], [0, ry, 0], { gloss, grain: gr }); list.push(o); return o; }; };
// one shared picture, made when it's first wanted
const once = (make) => { let t = null; return () => (t && !canvasGone(t)) ? t : (t = make()); };
const wraps = (t, name) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; if (name) t.name = name; return t; };
// (draw something that may hang over the edge of a picture that repeats: again on the other side)
const over = (w, h, x0, y0, x1, y1, f) => { for (const dx of x0 < 0 ? [0, w] : x1 > w ? [0, -w] : [0]) for (const dy of y0 < 0 ? [0, h] : y1 > h ? [0, -h] : [0]) f(dx, dy); };

// ================================================================ surfaces
// the pub's carpet: plum brown, a fine broken crosshatch woven in (patches of short lines along, patches of short lines
// across, never lining up), pale and wine yarns on dark ones. 1.2m across
export const weaveCarpet = once(() => wraps(canvasTex(512, 512, (g, w, h) => {
  const r = seeded(3, 1, 7); g.fillStyle = '#5f4742'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = r(); g.fillStyle = v < 0.45 ? 'rgba(34,20,24,0.34)' : v < 0.75 ? 'rgba(146,122,110,0.24)' : 'rgba(106,48,48,0.28)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r()); }
  const C = ['rgba(176,154,138,0.58)', 'rgba(150,126,112,0.55)', 'rgba(38,24,22,0.6)', 'rgba(112,44,46,0.55)', 'rgba(186,166,148,0.46)', 'rgba(44,28,25,0.55)'], S = 34;
  for (let y = 0; y < h; y += S) for (let x = 0; x < w; x += S) { const along = ((x / S + y / S) & 1) ^ (r() < 0.16 ? 1 : 0);
    for (let i = 0; i < 9; i++) { const o = i * 4.3 + r() * 2 - 3, a = r() * 14 - 12, L = 22 + r() * 36, th = r() < 0.3 ? 2.4 : 1.5; g.fillStyle = C[(r() * C.length) | 0];
      const X = along ? x + a : x + o, Y = along ? y + o : y + a, W = along ? L : th, H = along ? th : L;
      over(w, h, X, Y, X + W, Y + H, (dx, dy) => { for (let k = 0; k < L; k += 7) if (r() < 0.84) g.fillRect(X + dx + (along ? k : 0), Y + dy + (along ? 0 : k), along ? 6 : W, along ? H : 6); }); } }
  for (let i = 0; i < 5200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,12,14,0.3)' : 'rgba(205,184,176,0.16)'; g.fillRect(r() * w, r() * h, 1.3, 1.3); }      // (the pile)
}), 'pub carpet'));
// riven slate along the bar: big slate-brown tiles, each its own shade, split-stone ridges across them. 0.9m: three tiles
export const slateFloor = once(() => wraps(canvasTex(512, 512, (g, w, h) => {
  const r = seeded(5, 2, 7), n = 3, s = w / n; g.fillStyle = '#2b2622'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = 0.9 + r() * 0.2, x = i * s + 2.5, y = j * s + 2.5, q = s - 5, c = [[104, 93, 84], [96, 88, 82], [110, 97, 85]][(r() * 3) | 0].map(v => v * k | 0);
    g.save(); g.beginPath(); g.rect(x, y, q, q); g.clip(); g.fillStyle = `rgb(${c})`; g.fillRect(x, y, q, q);
    for (let p = 0; p < 26; p++) { const yy = y + r() * q, am = 3 + r() * 9, lt = r() < 0.5; g.strokeStyle = lt ? 'rgba(160,146,132,0.2)' : 'rgba(30,24,20,0.26)'; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.moveTo(x - 4, yy); for (let t = 0; t <= q + 20; t += 16) g.lineTo(x + t, yy + Math.sin(t * 0.03 + p) * am + r() * 5); g.stroke(); }
    for (let p = 0; p < 420; p++) { g.fillStyle = r() < 0.5 ? 'rgba(24,18,16,0.2)' : 'rgba(176,162,148,0.16)'; g.fillRect(x + r() * q, y + r() * q, 1 + r() * 3, 1 + r() * 1.5); }
    g.strokeStyle = 'rgba(190,176,160,0.3)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, q, q); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.moveTo(x, y + q - 1); g.lineTo(x + q - 1, y + q - 1); g.lineTo(x + q - 1, y); g.stroke(); g.restore(); }
}), 'slate'));
// reclaimed brick: proper bricks (215 x 65), soft reds and burnt ones, now and then one still wearing its old white
// paint, edges knocked about, lime mortar. 0.9m across: four bricks by twelve courses
export const oldBrick = once(() => wraps(canvasTex(512, 512, (g, w, h) => {
  const r = seeded(7, 3, 7), nx = 4, ny = 12, bw = w / nx, bh = h / ny, M = 5; g.fillStyle = '#b9a992'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(70,56,44,0.25)' : 'rgba(232,220,200,0.25)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r()); }
  const RED = [[156, 74, 50], [170, 90, 60], [140, 64, 46], [180, 104, 70], [150, 82, 60], [162, 70, 50]], ODD = [[78, 52, 48], [96, 60, 52], [66, 46, 44], [188, 122, 84]];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const kind = r(), c0 = kind < 0.74 ? RED[(r() * 6) | 0] : ODD[(r() * 4) | 0], k = 0.9 + r() * 0.2, c = c0.map(v => v * k), x = i * bw + (j % 2 ? bw / 2 : 0) + M / 2 + r(), y = j * bh + M / 2 + r(), W = bw - M - r() * 2, H = bh - M - r();
    over(w, h, x, y, x + W, y + H, (dx, dy) => { const X = x + dx, Y = y + dy, q = seeded(i + 1, j + 1, 3);
      const P = []; for (let t = 0; t < 8; t++) P.push([X + W * t / 8, Y + q() * 1.6]); for (let t = 0; t < 3; t++) P.push([X + W - q() * 1.6, Y + H * t / 3]); for (let t = 0; t < 8; t++) P.push([X + W - W * t / 8, Y + H - q() * 1.6]); for (let t = 0; t < 3; t++) P.push([X + q() * 1.6, Y + H - H * t / 3]);
      g.save(); g.beginPath(); P.forEach(([a, b], t) => t ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fillStyle = `rgb(${c.map(v => v | 0)})`; g.fill(); g.clip();
      for (let t = 0; t < 7; t++) { g.fillStyle = `rgba(${q() < 0.5 ? '40,20,16' : '214,140,104'},${0.08 + q() * 0.12})`; g.beginPath(); g.ellipse(X + q() * W, Y + q() * H, 8 + q() * 26, 3 + q() * 9, q() - 0.5, 0, 7); g.fill(); }
      for (let t = 0; t < 90; t++) { g.fillStyle = q() < 0.55 ? 'rgba(40,18,14,0.3)' : 'rgba(238,196,166,0.26)'; g.fillRect(X + q() * W, Y + q() * H, 1 + q() * 2.4, 1 + q() * 1.4); }
      if (kind > 0.9 || (kind < 0.16)) { const all = kind > 0.94, N = all ? 30 : 7; for (let t = 0; t < N; t++) { g.fillStyle = `rgba(228,218,196,${0.5 + q() * 0.4})`; g.beginPath(); const a = X + q() * W, b = Y + q() * H, rr = all ? 10 : 4; g.moveTo(a - rr * q() * 1.6, b); for (let e = 0; e < 7; e++) g.lineTo(a + Math.cos(e) * rr * (0.5 + q()) * 1.7, b + Math.sin(e) * rr * (0.3 + q() * 0.7)); g.fill(); } }      // (old white paint)
      g.strokeStyle = 'rgba(255,214,184,0.28)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X + 1, Y + H); g.lineTo(X + 1, Y + 1); g.lineTo(X + W, Y + 1); g.stroke(); g.strokeStyle = 'rgba(20,8,6,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X, Y + H - 1); g.lineTo(X + W - 1, Y + H - 1); g.lineTo(X + W - 1, Y); g.stroke(); g.restore(); }); }
}), 'reclaimed brick'));
// the bookshelf wallpaper: old leather and cloth spines shelf over shelf, faded, gilt bands and labels, a few lying flat.
// 1.25m across: five shelves
export const bookPaper = once(() => wraps(canvasTex(512, 512, (g, w, h) => {
  const r = seeded(9, 4, 7), n = 5, sh = h / n; g.fillStyle = '#33221a'; g.fillRect(0, 0, w, h);
  const C = ['#94603f', '#a8734b', '#82503a', '#b48c64', '#c9a880', '#94403a', '#763a34', '#a24e42', '#6e5d4e', '#56534d', '#877059', '#bd9a70', '#625a4b', '#aa7e5b', '#d8c09c', '#7e4738'];
  for (let s = 0; s < n; s++) { const y1 = (s + 1) * sh - 8; g.fillStyle = '#3a2619'; g.fillRect(0, y1, w, 8); g.fillStyle = 'rgba(190,150,110,0.35)'; g.fillRect(0, y1, w, 1.5); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, y1 + 8, w, 6);
    let x = 0; while (x < w - 5) { const flat = r() < 0.06 && x < w - 76;
      if (flat) { let y = y1; for (let b = 0; b < 3 + r() * 2; b++) { const t = 9 + r() * 5, L = 50 + r() * 16, c = C[(r() * C.length) | 0]; y -= t; g.fillStyle = c; g.fillRect(x + r() * 4, y, L, t - 1); g.fillStyle = 'rgba(224,196,132,0.5)'; g.fillRect(x + 9, y + 2, 2, t - 5); g.fillRect(x + L - 9, y + 2, 2, t - 5); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y + t - 2, L + 2, 1.5); } x += 72; continue; }
      let bw = 8 + r() * 13; if (x + bw > w - 6) bw = w - x; const bh = sh * (0.62 + r() * 0.24), c = C[(r() * C.length) | 0], y = y1 - bh; g.fillStyle = c; g.fillRect(x, y, bw - 1, bh);
      const sd = g.createLinearGradient(x, 0, x + bw, 0); sd.addColorStop(0, 'rgba(0,0,0,0.42)'); sd.addColorStop(0.3, 'rgba(255,232,200,0.16)'); sd.addColorStop(0.7, 'rgba(0,0,0,0.05)'); sd.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = sd; g.fillRect(x, y, bw - 1, bh);
      g.fillStyle = 'rgba(222,192,124,0.62)'; const bands = 2 + ((r() * 4) | 0); for (let b = 0; b < bands; b++) g.fillRect(x + 1, y + 5 + b * (bh - 12) / Math.max(1, bands - 1), bw - 3, 1.5);
      if (r() < 0.55) { g.fillStyle = r() < 0.5 ? 'rgba(232,214,176,0.75)' : 'rgba(60,18,16,0.7)'; const ly = y + bh * (0.18 + r() * 0.15), lh = 13 + r() * 9; g.fillRect(x + 2, ly, bw - 5, lh); g.fillStyle = 'rgba(40,26,16,0.6)'; for (let q = 3; q < lh - 2; q += 3.5) g.fillRect(x + 3.5, ly + q, bw - 8, 1); }
      for (let q = 0; q < 8; q++) { g.fillStyle = r() < 0.5 ? 'rgba(255,236,206,0.14)' : 'rgba(0,0,0,0.18)'; g.fillRect(x + r() * bw, y + r() * bh, 1 + r(), 3 + r() * 12); } x += bw; } }
  g.fillStyle = 'rgba(214,186,150,0.1)'; g.fillRect(0, 0, w, h);      // (sun-faded)
}), 'wallpaper'));      // (named: ceiling.test.mjs checks no wallpaper faces outdoors)
// the ceiling: smooth cream gloss, the roller's faint orange peel and a soft unevenness
export const glossCeiling = once(() => wraps(canvasTex(256, 256, (g, w, h) => { const r = seeded(11, 5, 7); g.fillStyle = '#f3ecdc'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 50; over(w, h, x - q, y - q, x + q, y + q, (dx, dy) => { const a = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q), v = r() < 0.5 ? '255,252,240' : '206,194,168'; a.addColorStop(0, `rgba(${v},0.05)`); a.addColorStop(1, `rgba(${v},0)`); g.fillStyle = a; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); }); }
}), 'gloss ceiling'));
// pale oak boards (the raised area's floor): long planks, butted at odds. 1.2m: eight planks across
export const oakBoards = once(() => wraps(canvasTex(512, 512, (g, w, h) => { const r = seeded(13, 6, 7), n = 8, ph = h / n;
  for (let j = 0; j < n; j++) { const c0 = r() * w, L = w * (0.42 + r() * 0.16); for (const [x0, W] of [[c0, L], [c0 + L, w - L]]) { const k = 0.88 + r() * 0.24, c = [172, 126, 80].map(v => v * k | 0), G = []; for (let t = 0; t < 20; t++) G.push([r() * ph, r() < 0.7 ? `rgba(92,56,28,${0.1 + r() * 0.2})` : `rgba(226,186,140,${0.1 + r() * 0.2})`, 0.7 + r() * 1.4, r() * 6 - 3]);
    for (const X of [x0 - w, x0, x0 + w]) { if (X > w || X + W < 0) continue; g.save(); g.beginPath(); g.rect(X, j * ph, W, ph); g.clip(); g.fillStyle = `rgb(${c})`; g.fillRect(X, j * ph, W, ph);
      for (const [y, col, lw, b] of G) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(X, j * ph + y); g.bezierCurveTo(X + W * 0.33, j * ph + y + b, X + W * 0.66, j * ph + y - b, X + W, j * ph + y); g.stroke(); } g.fillStyle = 'rgba(40,22,10,0.7)'; g.fillRect(X, j * ph, 1.6, ph); g.restore(); } }
    g.fillStyle = 'rgba(40,22,10,0.75)'; g.fillRect(0, j * ph, w, 1.8); g.fillStyle = 'rgba(255,226,180,0.2)'; g.fillRect(0, j * ph + 2, w, 1.2); }
}), 'oak boards'));

// ================================================================ joinery
// tongue-and-groove boards as real boards: a sheet with a V between each and the next, L long and h high, facing +z, in
// the middle; flag says which corners are down in a V (they're drawn darker)
const tgSheet = (L, h, { w = 0.1, v = 0.006, deep = 0.006, rows = 1 } = {}) => { const n = Math.max(1, Math.round(L / w)), bw = L / n, N = 3 * n, s = new THREE.PlaneGeometry(L, h, N, rows), p = s.attributes.position;
  for (let i = 0; i < p.count; i++) { const q = i % (N + 1), b = Math.floor(q / 3), r = q % 3; p.setX(i, -L / 2 + b * bw + (r === 1 ? v : r === 2 ? bw - v : 0)); p.setZ(i, r ? 0 : -deep); }
  const g = s.toNonIndexed(); g.computeVertexNormals(); const q = g.attributes.position, flag = new Uint8Array(q.count); for (let i = 0; i < q.count; i++) flag[i] = q.getZ(i) < -deep / 2 ? 1 : 0; return [g, flag]; };
const inV = (g, flag, f = 0.5) => { const c = g.attributes.color; for (let i = 0; i < c.count; i++) if (flag[i]) c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f); return g; };
// ...run along a wall from (ax, az) to (bx, bz), standing `off` out along (nx, nz), from y0 up to y1
export function boards(list, ax, az, bx, bz, nx, nz, off, y0, y1, col, { kind = PAINT, gloss = 0.35, w = 0.1, dark = 0.5, rows = null, v = 0.006 } = {}) {
  const L = Math.hypot(bx - ax, bz - az); if (L < 0.04) return; const [g, f] = tgSheet(L, y1 - y0, { w, v, rows: rows || Math.max(1, Math.round((y1 - y0) / 0.5)) });
  list.push(inV(sp(g, col, kind, [(ax + bx) / 2 + nx * off, (y0 + y1) / 2, (az + bz) / 2 + nz * off], [0, Math.atan2(nx, nz), 0], { gloss, grain: YA }), f, dark));
}
// a square turned moulding (flat faces): [[half its width, y], ...]
export const square = (pts) => { const g = turned(pts.map(([r, y]) => [r * Math.SQRT2, y]), 4).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals(); return g; };
// a mitred run of moulding, in pieces of 2m at most (the baked lamp light needs corners to land on)
export function run(list, ax, az, bx, bz, nx, nz, y, prof, col, kind, gloss, off = 0) { const L = Math.hypot(bx - ax, bz - az); if (L < 0.01) return;
  for (let i = 0, n = Math.ceil(L / 2); i < n; i++) { const t = (i + 0.5) / n; list.push(sp(moulding(prof, L / n + 0.0005), col, kind, [ax + (bx - ax) * t + nx * off, y, az + (bz - az) * t + nz * off], [0, Math.atan2(nx, nz), 0], { gloss, grain: XA })); } }
const SKIRT = [[0, 0], [0.018, 0], [0.018, 0.115], [0.014, 0.123], [0.015, 0.132], [0.009, 0.142], [0, 0.145]];
const RAIL = [[-0.098, 0], [0.098, 0], [0.098, 0.006], [0.086, 0.012], [0.09, 0.02], [0.103, 0.027], [0.106, 0.038], [0.1, 0.048], [0.075, 0.053], [-0.075, 0.053], [-0.1, 0.048], [-0.106, 0.038], [-0.103, 0.027], [-0.09, 0.02], [-0.086, 0.012], [-0.098, 0.006]];
const UNDER = [[0, 0], [0.008, 0], [0.012, 0.006], [0.02, 0.018], [0.022, 0.026], [0, 0.026]];      // (a scotia tucked under the rail)
// both faces of a half wall (0.16 thick, h high, standing already): painted boards, a skirting, a scotia under a moulded rail
export function halfWall(list, x0, z0, x1, z1, h, { col = LILAC, t = 0.16, rail = true, sides = [-1, 1], from = 0 } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux;
  for (const s of sides) { boards(list, x0, z0, x1, z1, nx * s, nz * s, t / 2 + 0.008, from + 0.13, h, col, { gloss: 0.4 }); run(list, x0, z0, x1, z1, nx * s, nz * s, from, SKIRT, col, PAINT, 0.4, t / 2 + 0.002); run(list, x0, z0, x1, z1, nx * s, nz * s, h - 0.026, UNDER, col, PAINT, 0.4, t / 2 + 0.006); }
  if (rail) run(list, x0 - ux * 0.01, z0 - uz * 0.01, x1 + ux * 0.01, z1 + uz * 0.01, nx, nz, h, RAIL, col, PAINT, 0.5);
}
// a square newel: a plinth, chamfered sides, a capping with a shallow pyramid on it. top: how high the capping's top is
export function newel(list, x, z, top, { ry = 0, col = LILAC, w = 0.168, y0 = 0 } = {}) { const P = at(list, x, y0, z, ry);
  P(bev(w, top - 0.045, w, 0.006, 1), col, PAINT, 0.45, 0, (top - 0.045) / 2, 0); P(square([[w / 2 + 0.014, 0], [w / 2 + 0.014, 0.13], [w / 2 + 0.008, 0.142], [w / 2 - 0.002, 0.15]]), col, PAINT, 0.45);
  P(square([[w / 2 - 0.002, 0], [w / 2 + 0.006, 0.006], [w / 2 + 0.018, 0.02], [w / 2 + 0.022, 0.03], [w / 2 + 0.022, 0.05], [w / 2 + 0.014, 0.056], [0.02, 0.082], [0, 0.082]]), col, PAINT, 0.5, 0, top - 0.06, 0); }
// an old oak timber: its faces left rough from the adze, its edges knocked off. Along its own x, L long
const timber = (L, h, d, salt) => { const n = Math.max(2, Math.round(L / 0.16)), g = new THREE.BoxGeometry(L, h, d, n, 2, 2), p = g.attributes.position, r = seeded(L, h + d, salt), off = new Map();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = Math.round(x * 500) + ',' + Math.round(y * 500) + ',' + Math.round(z * 500); let o = off.get(key); if (!o) off.set(key, o = [(r() - 0.5) * 0.009, (r() - 0.5) * 0.009]);
    const ey = Math.abs(y) > h / 2 - 1e-4, ez = Math.abs(z) > d / 2 - 1e-4, c = ey && ez ? 0.011 : 0; p.setY(i, y - Math.sign(y) * c + (ey ? o[0] : 0)); p.setZ(i, z - Math.sign(z) * c + (ez ? o[1] : 0)); }
  const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
// a knee brace: a curved oak timber from the post up to the beam, pegged both ends. d: which way it goes from the post
export const brace = (list, x, z, yTop, dx, dz, { s = 0.4, w = 0.07, post = 0.07 } = {}) => { const P = at(list, x, yTop, z, Math.atan2(-dz, dx));
  P(sweep((u) => { const a = u * Math.PI / 2, q = 1 - u; return [post - 0.02 + (s - post + 0.03) * (1 - Math.cos(a)) * 0.62 + (s - post + 0.03) * 0.38 * u, -s + (s + 0.02) * (Math.sin(a) * 0.62 + 0.38 * u), 0, 1 - 0.12 * Math.sin(u * Math.PI) * q]; }, board(w, 0.085, 0.012, 1), 9, { up: [0.7, -0.7, 0] }), OAKPOST, WOOD, 0.3);
  for (const [a, b] of [[post + 0.045, -s + 0.14], [s - 0.1, -0.055]]) P(new THREE.CylinderGeometry(0.009, 0.009, w + 0.008, 6), 0x5a3c26, WOOD, 0.3, a, b, 0, [Math.PI / 2, 0, 0]); };
export function oakPost(list, x, z, h, { w = 0.14, y0 = 0, braces = [] } = {}) { const P = at(list, x, y0, z); P(timber(h, w, w, Math.round(x * 7 + z * 13)), OAKPOST, WOOD, 0.3, 0, h / 2, 0, [0, 0, Math.PI / 2], XA); for (const [dx, dz] of braces) brace(list, x, z, y0 + h, dx, dz, { post: w / 2 }); }
// a boxed bulkhead under the ceiling: cream gloss boards, a moulded cornice where it meets the ceiling, and the old oak
// beam it's sat on. From (ax, az) to (bx, bz), any way round, D deep, hb high down from H
const CROWN = [[0, 0], [0.009, 0], [0.009, 0.01], [0.016, 0.016], [0.024, 0.032], [0.04, 0.052], [0.055, 0.062], [0.06, 0.07], [0.06, 0.084], [0.052, 0.09], [0, 0.09]], BEAD = [[0, 0], [0.007, 0.002], [0.01, 0.009], [0.007, 0.016], [0, 0.018]];
export function bulkhead(list, ax, az, bx, bz, H, { D = 0.2, hb = 0.36, beam = 0.13, col = GLOSSCREAM, sides = [-1, 1], salt = 0 } = {}) {
  const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, yb = H - hb;
  for (const s of sides) { boards(list, ax, az, bx, bz, nx * s, nz * s, D / 2, yb, H - 0.08, col, { gloss: 0.62, w: 0.085, dark: 0.66, rows: 1 }); run(list, ax, az, bx, bz, nx * s, nz * s, H - 0.09, CROWN, col, PAINT, 0.55, D / 2); run(list, ax, az, bx, bz, nx * s, nz * s, yb, BEAD, col, PAINT, 0.55, D / 2); }
  const P = at(list, (ax + bx) / 2, yb - beam / 2, (az + bz) / 2, Math.atan2(-uz, ux)); P(timber(L, beam, D + 0.03, 3 + salt), OAKPOST, WOOD, 0.35, 0, 0, 0, null, XA);
  for (const e of [-1, 1]) P(new THREE.PlaneGeometry(D, hb), col, PAINT, 0.5, e * L / 2, beam / 2 + hb / 2, 0, [0, e * Math.PI / 2, 0]);      // (its ends, where one stops in the open)
}
// the yellow and black strip along the edge of a step. Along x, L long, sat on the edge: its top at y, its face at z
export function hazardEdge(list, x, y, z, L) { const P = at(list, x, y, z); P(bev(L, 0.006, 0.062, 0.002), 0x17150f, PAINT, 0.35, 0, 0.002, -0.03); P(bev(L, 0.042, 0.006, 0.002), 0x17150f, PAINT, 0.35, 0, -0.018, 0.003);
  const n = Math.floor(L / 0.07); for (let i = 0; i < n; i++) { const c = -L / 2 + (i + 0.5) * L / n, q = new THREE.BoxGeometry(L / n * 0.5, 0.003, 0.054), p = q.attributes.position; for (let j = 0; j < p.count; j++) p.setX(j, p.getX(j) + p.getZ(j) * 0.55); P(q, 0xf0c417, PAINT, 0.4, c, 0.0052, -0.03);
    const f = new THREE.BoxGeometry(L / n * 0.5, 0.036, 0.003), t = f.attributes.position; for (let j = 0; j < t.count; j++) t.setX(j, t.getX(j) - t.getY(j) * 0.55); P(f, 0xf0c417, PAINT, 0.4, c + 0.0135, -0.018, 0.006); } }

// ================================================================ tables
// a polished plank top: dark oak boards between two clamped ends, every board's edge eased, a cove under it all.
// w x d, its top at y = 0. (`deep`: how thick)
export function plankTop(P, w, d, { col = TOPOAK, deep = 0.04, ends = true } = {}) { const long = w >= d, L = long ? w : d, W = long ? d : w, n = Math.max(3, Math.round(W / 0.15)), b = W / n, e = ends ? 0.085 : 0, k = new THREE.Color(), r = seeded(w * 3, d * 3, 5), tone = () => k.setHex(col).multiplyScalar(0.9 + r() * 0.2).getHex();
  const B = (l, t, a, c, along) => { const g = bev(l, deep, t, 0.004, 1); P(g, tone(), WOOD, 0.62, long ? a : c, -deep / 2, long ? c : a, [0, (long ? 0 : Math.PI / 2) + (along ? 0 : Math.PI / 2), 0], XA); };
  for (let i = 0; i < n; i++) B(L - e * 2 - 0.001, b - 0.0012, 0, -W / 2 + b * (i + 0.5), true); if (ends) for (const s of [-1, 1]) B(W, e - 0.001, s * (L / 2 - e / 2), 0, false);
  P(bev(w - 0.05, 0.016, d - 0.05, 0.005), 0x351a0b, WOOD, 0.4, 0, -deep - 0.007, 0, null, long ? XA : ZA); }
// a chunky turned leg: a square block at the foot and the head, a fat vase and rings between. h high, foot at y = 0
const VASE = [[0.03, 0], [0.041, 0.012], [0.041, 0.03], [0.03, 0.042], [0.036, 0.075], [0.049, 0.14], [0.052, 0.19], [0.046, 0.25], [0.033, 0.3], [0.031, 0.315], [0.042, 0.328], [0.042, 0.345], [0.032, 0.358], [0.036, 0.385]];
export function tableLeg(P, x, z, h, { foot = 0.12, head = 0.15, w = 0.09, col = DARKOAK } = {}) { const q = h - foot - head, g = turned(VASE.map(([r, y]) => [r, y / 0.385 * q]), 12);
  P(bev(w, foot, w, 0.008, 1), col, WOOD, 0.45, x, foot / 2, z, null, YA); P(g, col, WOOD, 0.5, x, foot, z, null, YA); P(bev(w, head, w, 0.006, 1), col, WOOD, 0.45, x, h - head / 2, z, null, YA); }
// the tall square table: a thick plank top on four square legs, a deep apron, a foot rail all round. Its top at y = 1.06
export function tallSquare(P, s = 0.62) { const top = 1.06, l = s / 2 - 0.045, place = (g, c, kd, gl, x, y, z, rot, gr) => P(g, c, kd, gl, x, top + y, z, rot, gr); plankTop(place, s, s, { deep: 0.042, col: 0x4c2110 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(bev(0.07, top - 0.05, 0.07, 0.006, 1), DARKOAK, WOOD, 0.5, sx * l, (top - 0.05) / 2, sz * l, null, YA);
  for (const e of [-1, 1]) for (const a of [0, Math.PI / 2]) { const o = e * (l + 0.012), X = a ? o : 0, Zz = a ? 0 : o; P(bev(s - 0.16, 0.1, 0.022, 0.004), DARKOAK, WOOD, 0.45, X, top - 0.105, Zz, [0, a, 0], XA); } }
// the round high table's pedestal: a black turned column, ribbed in the middle, on a stepped scalloped base
export function pedestal(P, h = 0.99) { P(turned([[0.03, 0.05], [0.07, 0.06], [0.074, 0.08], [0.05, 0.1], [0.046, 0.13], [0.062, 0.17], [0.066, 0.2], [0.046, 0.235], [0.05, 0.25], ...Array.from({ length: 13 }, (_, i) => [i % 2 ? 0.05 : 0.04, 0.265 + i * 0.016]), [0.046, 0.475], [0.056, 0.5], [0.042, 0.53], [0.04, 0.6], [0.05, 0.74], [0.056, 0.8], [0.044, 0.85], [0.058, 0.875], [0.058, 0.895], [0.044, 0.915], [0.06, h - 0.02], [0.1, h], [0, h]], 18), 0x211b18, PAINT, 0.55);
  for (const [r, y, t] of [[0.285, 0, 0.022], [0.235, 0.022, 0.02], [0.16, 0.042, 0.018]]) P(turned([[0, y], [r, y], [r, y + t * 0.6], [r - 0.008, y + t], [0, y + t]], 8), 0x211b18, PAINT, 0.55, 0, 0, 0, [0, Math.PI / 8, 0]);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; P(turned([[0.026, 0], [0.03, 0.006], [0.024, 0.02], [0, 0.026]], 8), 0x211b18, PAINT, 0.5, Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25); } }
// the dark one's cross-stretcher: a beam low down between each pair of legs, one joining them
export function stretchers(P, lx, lz, along) { const L = along ? lx : lz, W = along ? lz : lx; for (const s of [-1, 1]) P(bev(W * 2 - 0.08, 0.05, 0.045, 0.006), DARKOAK, WOOD, 0.45, along ? s * L : 0, 0.145 - 0.06, along ? 0 : s * L, [0, along ? Math.PI / 2 : 0, 0], XA); P(bev(L * 2 - 0.04, 0.05, 0.045, 0.006), DARKOAK, WOOD, 0.45, 0, 0.085, 0, [0, along ? 0 : Math.PI / 2, 0], XA); }

// ================================================================ on the walls
// a pair of red-shaded lights on one brass backplate: two curled arms, tulip shades of ruby glass, the bulb showing.
// (x, z) on the wall's face, (nx, nz) out from it
export function redTwin(k, x, y, z, nx, nz) { const P = at(k.parts, x, y, z, Math.atan2(nx, nz)), B = 0x9a7a3a;
  P(turned([[0.05, 0], [0.05, 0.006], [0.036, 0.014], [0.02, 0.02], [0.014, 0.034], [0, 0.036]], 14).rotateX(Math.PI / 2), B, METAL, 0.7); P(turned([[0.004, 0], [0.011, 0.01], [0.004, 0.022], [0, 0.026]], 8), B, METAL, 0.7, 0, 0.045, 0.012); P(turned([[0, 0], [0.01, 0.01], [0.005, 0.026]], 8), B, METAL, 0.7, 0, -0.07, 0.012);
  for (const s of [-1, 1]) { P(sweep((u) => { const a = u * 4.2 - 0.6; return [s * (0.012 + u * 0.085), -0.005 - Math.sin(a) * 0.03 * (1 - u * 0.3) - 0.012, 0.028 + Math.sin(u * Math.PI * 0.55) * 0.07, 1]; }, round(0.0052, 5), 12), B, METAL, 0.7);
    const cx = s * 0.098, cz = 0.096; P(turned([[0.004, -0.014], [0.014, -0.008], [0.019, 0.002], [0.015, 0.006], [0.013, 0.02], [0, 0.02]], 10), B, METAL, 0.7, cx, 0, cz);
    P(turned([[0.016, 0.01], [0.034, 0.02], [0.045, 0.045], [0.044, 0.07], [0.036, 0.09], [0.041, 0.104], [0.05, 0.112]], 14), 0xb8202a, GLAZE, 0.9, cx, 0, cz); P(turned([[0.049, 0.111], [0.039, 0.103], [0.034, 0.09], [0.041, 0.07], [0.042, 0.045], [0.032, 0.022], [0, 0.018]], 14), 0xff6a4a, GLAZE, 0.6, cx, 0, cz);
    const c = nz, d = -nx; k.lamp(x + cx * c + cz * nx, y + 0.065, z + cx * d + cz * nz, 0xff5a40, 0.026); } }
// a pressed tin sign, its edge rolled, screwed at the corners: one of a few old designs (all made up). face: a flat picture
const TIN = { stout: ['#123a2a', '#f2e6c4', '#d8a830'], bitter: ['#7a1a1e', '#f6ead0', '#e0b040'], oyster: ['#1d3c5a', '#f4ecd6', '#d8b050'], darts: ['#efe2c2', '#3a1a12', '#a02820'], pies: ['#f0dfb4', '#6a1a14', '#2a5a38'], ale: ['#2a2018', '#f0dca8', '#c8902c'] };
const tins = new Map(); export function tinTex(key) { const o = tins.get(key); if (o && !canvasGone(o)) return o; const [bg, fg, ac] = TIN[key], t = canvasTex(192, 256, (g, w, h) => { const r = seeded(key.length, key.charCodeAt(0), 3);
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = ac; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18); g.lineWidth = 1.5; g.strokeRect(16, 16, w - 32, h - 32); g.textAlign = 'center'; g.fillStyle = fg;
  const T = (s, y, px, c = fg, f = 'Georgia, serif', wt = 700) => { g.font = `${wt} ${px}px ${f}`; while (g.measureText(s).width > w - 42 && px > 8) g.font = `${wt} ${--px}px ${f}`; g.fillStyle = c; g.fillText(s, w / 2, y); };
  if (key === 'stout') { T('OYSTER', 52, 34); T('STOUT', 84, 34, ac); g.fillStyle = '#120c08'; g.beginPath(); g.moveTo(66, 104); g.lineTo(126, 104); g.lineTo(119, 196); g.lineTo(73, 196); g.fill(); g.fillStyle = '#f4ead0'; g.beginPath(); g.ellipse(96, 106, 31, 11, 0, 0, 7); g.fill(); g.fillRect(65, 106, 62, 12); T('BLACK AS THE ESTUARY', 222, 13); T('AND TWICE AS FILLING', 238, 11, ac); }
  else if (key === 'bitter') { T('FOBBING', 54, 30); T('BEST', 90, 40, ac); g.strokeStyle = fg; g.lineWidth = 4; g.beginPath(); g.arc(96, 144, 36, 0, 7); g.stroke(); g.fillStyle = ac; for (let i = 0; i < 9; i++) { g.save(); g.translate(96, 144); g.rotate(i * 0.698); g.beginPath(); g.ellipse(0, -18, 6, 13, 0, 0, 7); g.fill(); g.restore(); } T('BITTER', 212, 28); T('PULLED BY HAND SINCE TUESDAY', 236, 11); }
  else if (key === 'oyster') { T('FRESH', 50, 26, ac); T('OYSTERS', 84, 33); for (let i = 0; i < 3; i++) { const x = 52 + i * 44, y = 138 + (i % 2) * 12; g.fillStyle = '#cfd6d2'; g.beginPath(); g.ellipse(x, y, 20, 27, 0.3, 0, 7); g.fill(); g.strokeStyle = '#7e8a8c'; g.lineWidth = 1.6; for (let q = 1; q < 4; q++) { g.beginPath(); g.ellipse(x, y + q * 2, 20 - q * 4, 27 - q * 5, 0.3, 0, 7); g.stroke(); } g.fillStyle = '#fbfaf2'; g.beginPath(); g.arc(x + 2, y + 6, 5, 0, 7); g.fill(); } T('6 FOR A FIVER', 206, 19, ac); T('RONNIE COUNTS EVERY ONE', 234, 11); }
  else if (key === 'darts') { g.fillStyle = fg; T('THURSDAY', 46, 24); g.beginPath(); g.arc(96, 118, 54, 0, 7); g.fill(); for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#efe2c2' : '#2a1a12'; g.beginPath(); g.moveTo(96, 118); g.arc(96, 118, 48, i * 0.314, (i + 1) * 0.314); g.fill(); } for (const [q, c] of [[48, ac], [30, '#2a5a38']]) { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.arc(96, 118, q, 0, 7); g.stroke(); } g.fillStyle = ac; g.beginPath(); g.arc(96, 118, 6, 0, 7); g.fill(); T('DARTS NIGHT', 200, 25, ac); T('MIND THE BARMAID', 226, 14); }
  else if (key === 'pies') { T('PIES', 62, 52, ac === TIN.pies[2] ? '#6a1a14' : fg); g.fillStyle = '#b8742c'; g.beginPath(); g.ellipse(96, 132, 60, 22, 0, Math.PI, 0); g.fill(); g.beginPath(); g.moveTo(36, 132); g.lineTo(156, 132); g.lineTo(142, 166); g.lineTo(50, 166); g.fill(); g.fillStyle = '#d8984a'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(42 + i * 13.5, 133, 8, 0, 7); g.fill(); } g.strokeStyle = '#8a4e1a'; g.lineWidth = 3; for (const x of [80, 96, 112]) { g.beginPath(); g.moveTo(x, 116); g.lineTo(x + 3, 126); g.stroke(); } T('HOT · BROWN · LARGE', 198, 15, ac); T('ONE EACH. YES, YOU, RONNIE', 228, 11); }
  else { T('REAL', 54, 32, ac); T('ALES', 96, 46); g.fillStyle = '#8a5a2c'; g.beginPath(); g.ellipse(96, 148, 42, 34, 0, 0, 7); g.fill(); g.strokeStyle = '#d8b068'; g.lineWidth = 4; for (const x of [70, 96, 122]) { g.beginPath(); g.ellipse(x, 148, 5, 32 - Math.abs(x - 96) * 0.25, 0, 0, 7); g.stroke(); } T('ON THE PUMP', 212, 20, ac); T('ASK THE BARMAN. SLOWLY', 236, 12); }
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,50,20,0.16)' : 'rgba(255,245,220,0.07)'; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3); } for (let i = 0; i < 12; i++) { const e = r() < 0.5, x = e ? r() * w : r() < 0.5 ? 2 : w - 6, y = e ? (r() < 0.5 ? 2 : h - 6) : r() * h; g.fillStyle = 'rgba(120,62,24,0.75)'; g.beginPath(); g.ellipse(x, y, 3 + r() * 7, 2 + r() * 5, r() * 3, 0, 7); g.fill(); } }); tins.set(key, t); return t; }
export const TINS = Object.keys(TIN);
export function tinSign(k, x, y, z, nx, nz, key, h = 0.44) { const w = h * 0.75, ry = Math.atan2(nx, nz), P = at(k.parts, x, y, z, ry); P(bev(w + 0.014, h + 0.014, 0.01, 0.004, 1), 0x8a8478, METAL, 0.5, 0, 0, 0.006);
  for (const a of [-1, 1]) for (const b of [-1, 1]) P(turned([[0, 0.003], [0.004, 0.002], [0.005, 0]], 6).rotateX(Math.PI / 2), 0xb8b0a0, METAL, 0.7, a * (w / 2 - 0.012), b * (h / 2 - 0.012), 0.0125);
  return k.label('tin sign', w, h, [x + nx * 0.0118, y, z + nz * 0.0118], [0, ry, 0], { tex: tinTex(key) }); }
// a brass and glass lantern on a bracket (the brick between the back bar's bays, and out in the passage)
export function wallLantern(k, x, y, z, nx, nz) { const P = at(k.parts, x, y, z, Math.atan2(nx, nz)), B = 0xb8954a; P(bev(0.07, 0.2, 0.012, 0.005, 2), B, METAL, 0.65, 0, 0.02, 0.006); P(sweep((u) => [0, 0.06 + Math.sin(u * Math.PI) * 0.045, 0.012 + u * 0.082, 1], round(0.0055, 5), 8), B, METAL, 0.7);
  const q = (pts) => turned(pts, 6).toNonIndexed(), L = [[0.03, -0.085], [0.052, 0.035]], G = q([...L]); G.computeVertexNormals(); P(G, 0xffe6b0, GLAZE, 0.9, 0, 0, 0.1); for (const pts of [[[0, 0.075], [0.006, 0.072], [0.01, 0.06], [0.036, 0.046], [0.06, 0.038], [0.058, 0.032], [0.05, 0.03]], [[0.032, -0.082], [0.035, -0.09], [0.02, -0.1], [0.006, -0.108], [0, -0.122]]]) { const g = q(pts); g.computeVertexNormals(); P(g, B, METAL, 0.65, 0, 0, 0.1); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P(sweep((u) => { const r = 0.031 + u * 0.022; return [Math.sin(a) * r, -0.085 + u * 0.12, 0.1 + Math.cos(a) * r, 1]; }, round(0.0028, 4), 1, { close: false, up: [0, 0, 1.001] }), B, METAL, 0.65); }
  k.lamp(x + nx * 0.1, y - 0.02, z + nz * 0.1, 0xffdc9a, 0.03); }
// an oil-lamp pendant: a looped iron hanger, a brass font, a tall glass chimney with the flame-shaped bulb in it
export function oilLamp(k, x, H, z, y, glass) { const P = at(k.parts, x, y, z), I = 0x2e2620; P(new THREE.CylinderGeometry(0.0035, 0.0035, H - y - 0.3, 5), I, METAL, 0.4, 0, (H - y + 0.3) / 2, 0); P(turned([[0.045, 0], [0.045, -0.006], [0.02, -0.022], [0.006, -0.03]], 12), I, METAL, 0.45, 0, H - y, 0);
  P(sweep((u) => { const a = u * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [c * (0.085 + 0.03 * Math.max(0, -s)), 0.12 + s * 0.19, 0, 1]; }, round(0.0042, 5), 26, { close: false, up: [0, 0, 1] }), I, METAL, 0.45); P(new THREE.TorusGeometry(0.012, 0.003, 5, 10), I, METAL, 0.45, 0, 0.318, 0);
  P(turned([[0, -0.075], [0.02, -0.072], [0.042, -0.055], [0.05, -0.03], [0.04, -0.008], [0.022, 0], [0.02, 0.01], [0.034, 0.014], [0.036, 0.024], [0.026, 0.03]], 16), 0xa8843e, METAL, 0.7); P(turned([[0.006, 0.028], [0.014, 0.045], [0.011, 0.068], [0.003, 0.09], [0, 0.092]], 8), 0xffe2a0, GLAZE, 0.6);
  glass.push(turned([[0.026, 0.028], [0.041, 0.05], [0.043, 0.07], [0.03, 0.1], [0.024, 0.15], [0.026, 0.2]], 14).translate(x, y, z)); k.lamp(x, y + 0.06, z, 0xffcf80, 0.02); k.pool(x, 0.76, z, 1.3, 0xffc470); }
// painted plank door standing shut (a cupboard's or one that's never used) with a little square window and a pull. Facing (nx, nz)
export function plankDoor(k, x, z, nx, nz, { w = 0.8, h = 2.02, y0 = 0, col = LILAC, sign = null } = {}) { const P = at(k.parts, x, y0, z, Math.atan2(nx, nz)), [g, f] = tgSheet(w, h, { w: 0.13, rows: 3 }); inV(P(g, col, PAINT, 0.45, 0, h / 2, 0.036, null, YA), f, 0.5);
  P(bev(w, h, 0.03, 0.003), col, PAINT, 0.4, 0, h / 2, 0.016); const fr = new THREE.Shape(), q = 0.085; fr.moveTo(-q - 0.025, -q - 0.025); fr.lineTo(q + 0.025, -q - 0.025); fr.lineTo(q + 0.025, q + 0.025); fr.lineTo(-q - 0.025, q + 0.025); fr.lineTo(-q - 0.025, -q - 0.025); const hole = new THREE.Path(); hole.moveTo(-q, -q); hole.lineTo(-q, q); hole.lineTo(q, q); hole.lineTo(q, -q); hole.lineTo(-q, -q); fr.holes.push(hole);
  const e = new THREE.ExtrudeGeometry(fr, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 1 }); e.deleteAttribute('uv'); P(e, col, PAINT, 0.5, 0, 1.6, 0.034); P(new THREE.PlaneGeometry(q * 2, q * 2), 0xe8f0ee, GLAZE, 0.9, 0, 1.6, 0.039);
  P(bev(0.055, 0.3, 0.004, 0.002), 0xb8bcc2, METAL, 0.65, w / 2 - 0.09, 1.06, 0.038); P(sweep((u) => [w / 2 - 0.09, 0.95 + u * 0.22, 0.042 + Math.min(1, Math.sin(u * Math.PI) * 3) * 0.035, 1], round(0.008, 6), 12, { up: [1, 0, 0] }), 0xc8ccd2, METAL, 0.75); P(bev(w - 0.06, 0.16, 0.003, 0.001), 0xb8bcc2, METAL, 0.6, 0, 0.12, 0.038);
  for (const y of [0.22, 1.02, 1.82]) P(bev(0.02, 0.1, 0.01, 0.003), 0xb8bcc2, METAL, 0.6, -w / 2 - 0.006, y, 0.03); if (sign) k.label(sign, 0.2, 0.05, [x + nx * 0.04, y0 + 1.42, z + nz * 0.04], [0, Math.atan2(nx, nz), 0], { bg: '#c9a24a', fg: '#2a1a08', border: null, ppm: 4096 }); }

// ================================================================ the rooms at the back
// painted blockwork (the cellar): 450 x 225 blocks under thick white paint, the joints showing through. 0.9m across
export const blockWall = once(() => wraps(canvasTex(256, 256, (g, w, h) => { const r = seeded(15, 7, 7); g.fillStyle = '#eef0ee'; g.fillRect(0, 0, w, h); const bw = w / 2, bh = h / 4;
  for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) { const x = i * bw + (j % 2 ? bw / 2 : 0), y = j * bh, k = 232 + r() * 12 | 0; g.fillStyle = `rgb(${k},${k + 2},${k})`; g.fillRect(x + 2, y + 2, bw - 3, bh - 3); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x + 2, y + 2, bw - 3, 1.5); g.fillStyle = 'rgba(110,122,120,0.55)'; g.fillRect(x, y + bh - 2, bw, 2); g.fillRect(x + bw - 2, y, 2, bh); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,130,128,0.14)' : 'rgba(255,255,255,0.3)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(120,112,90,0.1)'; g.fillRect(r() * w, r() * h * 0.5, 1 + r() * 2, 20 + r() * 60); } }), 'painted block'));
// white metro tiles, brick-laid, a bevel all round each. 0.6m across: three by six. (tint: whose wall it's for)
const metroBase = once(() => wraps(canvasTex(256, 256, (g, w, h) => { const r = seeded(17, 8, 7), tw = w / 3, th = h / 6; g.fillStyle = '#b9bab4'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 6; j++) for (let i = -1; i < 3; i++) { const x = i * tw + (j % 2 ? tw / 2 : 0) + 1.2, y = j * th + 1.2, W = tw - 2.4, H = th - 2.4, k = 240 + r() * 13 | 0; g.fillStyle = `rgb(${k},${k},${k - 3})`; g.fillRect(x, y, W, H); const q = 5; g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + W, y); g.lineTo(x + W - q, y + q); g.lineTo(x + q, y + q); g.fill();
    g.fillStyle = 'rgba(70,76,80,0.22)'; g.beginPath(); g.moveTo(x, y + H); g.lineTo(x + W, y + H); g.lineTo(x + W - q, y + H - q); g.lineTo(x + q, y + H - q); g.fill(); g.fillStyle = 'rgba(70,76,80,0.1)'; g.beginPath(); g.moveTo(x + W, y); g.lineTo(x + W, y + H); g.lineTo(x + W - q, y + H - q); g.lineTo(x + W - q, y + q); g.fill();
    const s = g.createLinearGradient(x, y, x + W, y + H); s.addColorStop(0, 'rgba(255,255,255,0.35)'); s.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x + q, y + q, W - q * 2, H - q * 2); } }), 'metro'));
const tinted = new Map(), GLAZES = { white: 0xffffff, green: 0x4f8468, plum: 0xa87482, navy: 0x587a9a }; export const metroTile = (key = 'white') => { const b = metroBase(), o = tinted.get(key); if (o && o.source === b.source) return o; const t = key === 'white' ? b : b.clone(); t.tint = GLAZES[key]; tinted.set(key, t); return t; };      // (one picture, a glaze colour each)
// a small printed damask: an acanthus leaf and a palmette, tone on tone. 0.52m across
export const damask = once(() => wraps(canvasTex(256, 256, (g, w, h) => { const r = seeded(19, 9, 7); g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(150,124,84,${r() * 0.07})`; g.fillRect(r() * w, r() * h, 1, 2 + r() * 5); }
  const M = (cx, cy, s) => { const leaf = (a, L, W, px, py) => { g.save(); g.translate(cx + px * s, cy + py * s); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(W * s, -L * 0.25 * s, W * 0.8 * s, -L * 0.75 * s, 0, -L * s); g.bezierCurveTo(-W * 0.8 * s, -L * 0.75 * s, -W * s, -L * 0.25 * s, 0, 0); g.fill(); g.restore(); };
    g.fillStyle = 'rgba(178,150,104,0.42)'; leaf(0, 34, 9, 0, 6); for (const q of [-1, 1]) { leaf(q * 0.55, 30, 7, q * 2, 8); leaf(q * 1.1, 26, 6.5, q * 3, 11); leaf(q * 1.75, 22, 5.5, q * 3, 15); leaf(q * 2.5, 20, 5, q * 2, 18); } leaf(Math.PI, 20, 5, 0, 20);
    g.strokeStyle = 'rgba(178,150,104,0.42)'; g.lineWidth = 2 * s; for (const q of [-1, 1]) { g.beginPath(); g.arc(cx + q * 15 * s, cy + 36 * s, 8 * s, q > 0 ? Math.PI : 0, q > 0 ? Math.PI * 2.5 : -Math.PI * 1.5, q < 0); g.stroke(); } g.fillStyle = '#e9dfc8'; leaf(0, 20, 2.4, 0, 2); for (const q of [-1, 1]) leaf(q * 0.55, 18, 2, q * 3, 6); g.fillStyle = 'rgba(178,150,104,0.5)'; g.beginPath(); g.arc(cx, cy - 34 * s, 3 * s, 0, 7); g.fill(); };
  for (const [x, y] of [[64, 56], [192, 56], [0, 184], [128, 184], [256, 184]]) M(x, y, 1.05); }), 'wallpaper'));
// a flat painted wall panel, standing `off` out from a face: squares of half a metre, so the lamps' light has corners to land on
export function paint(list, ax, az, bx, bz, nx, nz, off, y0, y1, col, { kind = PAINT, gloss = 0.16 } = {}) { const L = Math.hypot(bx - ax, bz - az); if (L < 0.03) return; list.push(sp(new THREE.PlaneGeometry(L, y1 - y0, Math.max(1, Math.round(L / 0.5)), Math.max(1, Math.round((y1 - y0) / 0.5))), col, kind, [(ax + bx) / 2 + nx * off, (y0 + y1) / 2, (az + bz) / 2 + nz * off], [0, Math.atan2(nx, nz), 0], { gloss, grain: XA })); }
