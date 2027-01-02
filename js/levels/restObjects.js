// THE OYSTERFLEET'S RESTAURANT, ITS THINGS (oysterRestaurant.js puts them where they go): what's in the owner's photos of the
// real dining room, each thing made properly once. The bar's split-face slate, the wine wall's bottles, the candle
// chandeliers, the sconces with their pleated shades, the gothic windows and their dark wood blinds, the honey oak chairs,
// the white cloths with folds at their corners, what a place is laid with, the buttoned velvet benches, the gilt frames.
//
// How they're made: a thing there's one of goes into the level's own pieces (k.parts, merged by kit.js: no draw of its
// own); a thing there are lots of is one shape drawn as copies (k.instance: one draw). Everything that glows by itself (the
// shades, the candle flames, the strip under the bar) is one plain bright mesh, everything of glass another, every
// picture and mirror a third (one sheet of pictures), every window's view a fourth.
// Sizes in metres. A thing's own front is +z, its foot is y = 0, unless it says.
import * as THREE from './three.js';
import { mergeGeometries } from './three.js';
import { made } from './standin.js';
import { sp, tag, bev, cushion, turned, mergeTagged, PLAIN, WOOD, FABRIC, LEATHER, METAL, GLAZE, PAINT, STONE } from './surface.js';
import { bakeAO } from './kit.js';
import { canvasTex } from '../textures.js';
import { seeded } from './pubDress.js';

const { sin, cos, abs, min, max, PI, hypot, floor, round, sqrt, pow } = Math;
export const OAK = 0xd29f61, OAKD = 0xbb894c, OAKL = 0xdeb279, WENGE = 0x70402a, WENGEL = 0x804b31, OLIVE = 0xb0a67c, OLIVED = 0x9f956b, CREAM = 0xf8edd2, WHITE = 0xfff7e2, GILT = 0xb98a35, GILTL = 0xd9ae55, BRASS = 0xb98f45, BRONZE = 0x8f7150, LINEN = 0xf1eee6, VELVET = 0xa26e33, STEEL = 0xc9cdd1, BLACK = 0x16151a;

// ================================================================ making shapes
// a shape out of its own numbers: f(s) says its corners. (made: a stand-in, when the place is put up ready made)
class Raw {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.I = []; this.n = 0; }
  v(x, y, z, nx, ny, nz) { this.P.push(x, y, z); this.N.push(nx, ny, nz); return this.n++; }
  tri(a, b, c) { this.I.push(a, b, c); }
  // a flat face, its corners in order round it, turned to face `out` (a direction it should face, near enough)
  face(pts, out, uv = null, col = null) {
    const [a, b, c] = pts, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hypot(nx, ny, nz) || 1, flip = nx * out[0] + ny * out[1] + nz * out[2] < 0; if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    const i0 = this.n; pts.forEach((p, i) => { this.v(p[0], p[1], p[2], nx / l, ny / l, nz / l); if (uv) this.U.push(...uv[i]); if (col) this.C.push(...(col.length === pts.length && Array.isArray(col[0]) ? col[i] : col)); });
    for (let i = 1; i < pts.length - 1; i++) if (flip) this.tri(i0, i0 + i + 1, i0 + i); else this.tri(i0, i0 + i, i0 + i + 1); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); if (this.C.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); if (this.U.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setIndex(this.I); return g; }
}
export const shape = (f, keys = ['position', 'normal'], loose = false) => made(keys, !loose, () => { const s = new Raw(); f(s); const g = s.geo(); return loose ? g.toNonIndexed() : g; });

// an upright post with its four edges taken off (28 triangles; a rounded box is 108): w across, d deep, its foot `t` times its top
export const cham = (w, h, d, c = 0.004, t = 1) => shape(s => { const X = w / 2, Z = d / 2, R = [[X - c, Z], [X, Z - c], [X, -Z + c], [X - c, -Z], [-X + c, -Z], [-X, -Z + c], [-X, Z - c], [-X + c, Z]], y = h / 2;
  const at = ([x, z], yy) => yy < 0 ? [x * t, yy, z * t] : [x, yy, z];
  for (let i = 0; i < 8; i++) { const a = R[i], b = R[(i + 1) % 8]; s.face([at(a, -y), at(b, -y), at(b, y), at(a, y)], [a[0] + b[0], 0, a[1] + b[1]]); }
  s.face(R.map(p => at(p, y)), [0, 1, 0]); s.face(R.map(p => at(p, -y)), [0, -1, 0]); });
// a bar run along a path that bends in one plane: path [[x, y, z]...], `side` the way across that plane (a unit), sec its section
// [[across, in the plane]...] in order round it. Flat across each face of the section, smooth along it
export const barAlong = (path, side, sec, taper = null) => shape(s => { const S = side, n = path.length, F = path.map((p, i) => { const a = path[max(0, i - 1)], b = path[min(n - 1, i + 1)], T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...T) || 1; T.forEach((v, j) => { T[j] = v / l; });
    return [S[1] * T[2] - S[2] * T[1], S[2] * T[0] - S[0] * T[2], S[0] * T[1] - S[1] * T[0]]; });
  let ar = 0; for (let j = 0; j < sec.length; j++) { const a = sec[j], b = sec[(j + 1) % sec.length]; ar += a[0] * b[1] - b[0] * a[1]; } const o = ar > 0 ? 1 : -1;
  const at = (i, [a, b]) => { const k = taper ? taper(i / (n - 1)) : 1, p = path[i], N = F[i]; return [p[0] + (S[0] * a + N[0] * b) * k, p[1] + (S[1] * a + N[1] * b) * k, p[2] + (S[2] * a + N[2] * b) * k]; };
  for (let j = 0; j < sec.length; j++) { const a = sec[j], b = sec[(j + 1) % sec.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, na = (b[1] - a[1]) / l * o, nb = -(b[0] - a[0]) / l * o, i0 = s.n;
    for (let i = 0; i < n; i++) { const N = F[i], nn = [S[0] * na + N[0] * nb, S[1] * na + N[1] * nb, S[2] * na + N[2] * nb]; s.v(...at(i, a), ...nn); s.v(...at(i, b), ...nn); }
    for (let i = 0; i < n - 1; i++) { const q = i0 + i * 2; if (o > 0) { s.tri(q, q + 2, q + 1); s.tri(q + 1, q + 2, q + 3); } else { s.tri(q, q + 1, q + 2); s.tri(q + 1, q + 3, q + 2); } } }
  const d0 = path[0].map((v, i) => v - path[1][i]), d1 = path[n - 1].map((v, i) => v - path[n - 2][i]); s.face(sec.map(q => at(0, q)), d0); s.face(sec.map(q => at(n - 1, q)), d1); });
export const box4 = (a, b) => [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]];      // (a plain section)
export const box8 = (a, b, c) => [[-a / 2 + c, -b / 2], [a / 2 - c, -b / 2], [a / 2, -b / 2 + c], [a / 2, b / 2 - c], [a / 2 - c, b / 2], [-a / 2 + c, b / 2], [-a / 2, b / 2 - c], [-a / 2, -b / 2 + c]];      // (one with its edges taken off)
// a rod that bends any way (an arm, a wire): points, how thick, how many bits along, how many sides
export const rod = (pts, r, along = 10, sides = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), along, r, sides, false);
// a frame round a w x h rectangle (facing +z), its corners mitred: prof [[in from the outside edge, out towards you]...]
// fill: the middle closed with a flat face at the last point of it
export const mitre = (w, h, prof, fill = false) => shape(s => { const q = (o, z) => [[-w / 2 + o, -h / 2 + o, z], [w / 2 - o, -h / 2 + o, z], [w / 2 - o, h / 2 - o, z], [-w / 2 + o, h / 2 - o, z]], D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let i = 0; i < prof.length - 1; i++) { const A = q(...prof[i]), B = q(...prof[i + 1]), di = prof[i + 1][0] - prof[i][0], dz = prof[i + 1][1] - prof[i][1];      // (each strip faces out from the rise of its profile)
    for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; s.face([A[e], A[f], B[f], B[e]], [D[e][0] * dz, D[e][1] * dz, di]); } }
  if (fill) s.face(q(...prof[prof.length - 1]), [0, 0, 1]); });
// a surface over a w x h rectangle (its corner at 0, 0), out towards you by z(u, v): smooth
export const relief = (w, h, nx, ny, z) => shape(s => { const e = 1e-3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = w * i / nx, y = h * j / ny, dx = (z(x + e, y) - z(x - e, y)) / (2 * e), dy = (z(x, y + e) - z(x, y - e)) / (2 * e), l = hypot(dx, dy, 1); s.v(x, y, z(x, y), -dx / l, -dy / l, 1 / l); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if ((i + j) % 2) { s.tri(a, b, c); s.tri(b, d, c); } else { s.tri(a, b, d); s.tri(a, d, c); } } });
// a flat outline with some thickness (cutlery, leaves): points [[x, y]...] in order
export const flat = (pts, t) => shape(s => { let ar = 0; const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; } const o = ar > 0 ? 1 : -1;
  for (const z of [0, t]) { const i0 = s.n; for (const p of pts) s.v(p[0], p[1], z, 0, 0, z ? 1 : -1); const tr = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(...p)), []); for (const [a, b, c] of tr) if ((z > 0)) s.tri(i0 + a, i0 + b, i0 + c); else s.tri(i0 + a, i0 + c, i0 + b); }
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; s.face([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], t], [a[0], a[1], t]], [(b[1] - a[1]) * o, -(b[0] - a[0]) * o, 0]); } });

// put pieces down in a thing's own space: (x, z) where it stands, ry which way round, y its foot. Each: shape, colour, what it's
// made of, where, how it's turned first, { gloss, grain }
export const placer = (into, x = 0, z = 0, ry = 0, y = 0) => (geo, color, kind = PLAIN, at = null, rot = null, o = {}) => {
  if (rot) { if (rot[2]) geo.rotateZ(rot[2]); if (rot[0]) geo.rotateX(rot[0]); if (rot[1]) geo.rotateY(rot[1]); } if (at) geo.translate(...at); into.push(sp(geo, color, kind, [x, y, z], [0, ry, 0], o)); };
// one thing there are lots of: its pieces as one shape (its foot's shading, off the floor or the table it stands on, in it)
export const thing = (f, ground = true) => { const L = []; f(placer(L), L); if (ground) bakeAO(L, [{ min: [999, 0, 999], max: [1000, 1, 1000] }]); return mergeTagged(L); };
const X1 = new THREE.Vector3(1, 0, 0), Y1 = new THREE.Vector3(0, 1, 0), Z1 = new THREE.Vector3(0, 0, 1);

// ================================================================ glass, and what glows
// clear glass: next to nothing straight through it, bright where it turns away from you (its rim, its sides, its foot) and where a light catches it
export const glassMat = new THREE.MeshPhongMaterial({ color: 0xe9f3f2, specular: 0xffffff, shininess: 90, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
glassMat.name = 'restaurant glass';
glassMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
  { float gF = 1.0 - abs(dot(normalize(vViewPosition), normalize(normal))); gl_FragColor.a = clamp(0.08 + 0.62 * gF * gF + dot(reflectedLight.directSpecular, vec3(0.4)), 0.0, 0.9); }`); };
glassMat.onBeforeCompile.noValues = true; glassMat.customProgramCacheKey = () => 'rs-rest-glass';
// what lights itself: one mesh, its brightness in its corners. glow.add(shape, colour at a height...)
export class Glow {
  constructor() { this.list = []; }
  // (shade: how bright it is at a corner: (x, y, z) in the shape's own space -> [r, g, b])
  add(make, shade, at = [0, 0, 0], ry = 0) { const g = made(['position', 'normal', 'color'], false, () => { let q = make(); q = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); const P = q.attributes.position, C = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) C.set(shade(P.getX(i), P.getY(i), P.getZ(i)), i * 3); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); return q; });
    g.rotateY(ry); g.translate(...at); this.list.push(g); }
  build(scene) { if (!this.list.length) return null; const m = new THREE.Mesh(mergeGeometries(this.list, false), new THREE.MeshBasicMaterial({ vertexColors: true })); m.name = 'restaurant glow'; this.list = []; scene.add(m); return m; }
}

// ================================================================ the pictures: one sheet for the mirrors, the paintings and the table numbers
export const SHEET = { W: 1024, H: 512, tall: [0, 0, 320, 512], wide: [320, 0, 400, 250], loo: [720, 0, 304, 250], boats: [320, 250, 180, 130], marsh: [320, 380, 180, 132], shells: [500, 250, 130, 130], oyster: [500, 380, 130, 132], num: [632, 250, 392, 262] };
const NCOL = 8, NROW = 7;
export const numCell = (n) => { const [x, y, w, h] = SHEET.num, i = n - 1; return [x + (i % NCOL) * w / NCOL, y + (floor(i / NCOL) % NROW) * h / NROW, w / NCOL, h / NROW]; };
export const pictureSheet = () => canvasTex(SHEET.W, SHEET.H, (g) => {
  const lin = (x0, y0, x1, y1, ...st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([t, c]) => q.addColorStop(t, c)); return q; };
  const inside = ([x, y, w, h], f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  // a window seen in a mirror: pale daylight through the arches and the blind's slats
  const win = (x, y, w, h, n, blind) => { g.fillStyle = lin(0, y, 0, y + h, [0, '#dfeaf0'], [0.55, '#c9d8cf'], [1, '#93a586']); g.fillRect(x, y, w, h); const a = w / n; g.strokeStyle = '#f4f0e4'; g.lineWidth = max(1.5, w * 0.018);
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(x + i * a, y); g.lineTo(x + i * a, y + h); g.stroke(); for (const d of [-1, 1]) if (i + d >= 0 && i + d <= n) { g.beginPath(); g.moveTo(x + i * a, y + h * 0.5); g.quadraticCurveTo(x + i * a + d * a * 0.12, y + h * 0.12, x + (i + d) * a, y); g.stroke(); } }
    if (blind) { g.fillStyle = 'rgba(74,38,20,0.72)'; for (let q = y; q < y + h * blind; q += max(3, h * 0.045)) g.fillRect(x, q, w, max(1.4, h * 0.022)); } g.strokeStyle = '#e9e2d0'; g.lineWidth = max(2, w * 0.03); g.strokeRect(x, y, w, h); };
  const haze = (w, h) => { g.fillStyle = lin(0, 0, w, h, [0, 'rgba(255,255,255,0.16)'], [0.4, 'rgba(255,255,255,0)'], [0.62, 'rgba(255,255,255,0.1)'], [1, 'rgba(60,50,30,0.14)']); g.fillRect(0, 0, w, h); };
  const lampAt = (x, y, r) => { const q = g.createRadialGradient(x, y, 0, x, y, r * 3.4); q.addColorStop(0, 'rgba(255,236,180,0.95)'); q.addColorStop(0.3, 'rgba(255,206,120,0.55)'); q.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = q; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); };
  // the tall mirror by the bar: the sloping ceiling, the window wall across the room, tables and chairs low down
  inside(SHEET.tall, (w, h) => { g.fillStyle = lin(0, 0, 0, h, [0, '#cfc3a4'], [0.5, '#ddd2b6'], [1, '#b8ab8c']); g.fillRect(0, 0, w, h);
    g.fillStyle = '#c3b694'; g.beginPath(); g.moveTo(0, h * 0.1); g.lineTo(w, h * 0.36); g.lineTo(w, h * 0.6); g.lineTo(0, h * 0.6); g.fill(); g.fillStyle = '#8c8562'; g.fillRect(0, h * 0.56, w * 0.14, h * 0.44);
    g.fillStyle = '#7b7468'; g.fillRect(w * 0.16, h * 0.13, w * 0.2, h * 0.018); win(w * 0.16, h * 0.6, w * 0.34, h * 0.24, 3, 1); win(w * 0.58, h * 0.6, w * 0.36, h * 0.24, 3, 0.55); lampAt(w * 0.54, h * 0.66, 8); lampAt(w * 0.97, h * 0.66, 8);
    g.fillStyle = '#5a3a1c'; g.fillRect(0, h * 0.86, w, h * 0.14); g.fillStyle = '#a87438'; for (let i = 0; i < 7; i++) { const x = w * (0.02 + i * 0.145); g.fillRect(x, h * 0.84, w * 0.1, h * 0.022); for (let q = 0; q < 5; q++) g.fillRect(x + q * w * 0.023, h * 0.86, w * 0.009, h * 0.1); } g.fillStyle = '#efe9da'; g.fillRect(0, h * 0.93, w, h * 0.07); haze(w, h); });
  // the wide one in the side room: across the room to the windows, and the bar's wine wall through the opening
  inside(SHEET.wide, (w, h) => { g.fillStyle = lin(0, 0, 0, h, [0, '#d9cfb4'], [0.3, '#e4dac0'], [1, '#a29a78']); g.fillRect(0, 0, w, h); g.fillStyle = '#857f5a'; g.fillRect(0, h * 0.22, w, h * 0.78); g.fillStyle = '#918b66'; g.fillRect(0, h * 0.66, w, h * 0.34);
    win(w * 0.03, h * 0.24, w * 0.2, h * 0.5, 3, 0); g.fillStyle = '#e6dcc2'; g.fillRect(w * 0.3, h * 0.2, w * 0.44, h * 0.8); g.fillStyle = '#4a2a18'; g.fillRect(w * 0.4, h * 0.22, w * 0.26, h * 0.42); for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { g.fillStyle = ['#1f2a18', '#b8b070', '#3a1018', '#c27a68', '#20301c'][(r * 3 + c) % 5]; g.fillRect(w * (0.41 + c * 0.0275), h * (0.24 + r * 0.08), w * 0.017, h * 0.056); }
    g.fillStyle = '#d2c8b0'; g.fillRect(w * 0.36, h * 0.64, w * 0.34, h * 0.03); g.fillStyle = '#5c4434'; g.fillRect(w * 0.36, h * 0.67, w * 0.34, h * 0.14); win(w * 0.8, h * 0.24, w * 0.17, h * 0.5, 2, 0.6); lampAt(w * 0.53, h * 0.1, 11); lampAt(w * 0.27, h * 0.32, 7); lampAt(w * 0.77, h * 0.32, 7);
    g.fillStyle = '#f0ebdf'; g.fillRect(w * 0.1, h * 0.84, w * 0.8, h * 0.16); g.fillStyle = '#a87438'; for (let i = 0; i < 12; i++) g.fillRect(w * (0.06 + i * 0.075), h * 0.76, w * 0.04, h * 0.14); haze(w, h); });
  // the toilets' mirrors: pale tiles, a door, the light over it
  inside(SHEET.loo, (w, h) => { g.fillStyle = lin(0, 0, 0, h, [0, '#f2eee2'], [0.45, '#e3dfd2'], [1, '#c6c3b6']); g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,146,130,0.5)'; g.lineWidth = 1; for (let y = h * 0.34; y < h; y += 19) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 9; x < w; x += 38) { g.beginPath(); g.moveTo(x, h * 0.34); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = '#8b6a42'; g.fillRect(w * 0.62, h * 0.2, w * 0.2, h * 0.8); g.fillStyle = '#765832'; g.fillRect(w * 0.64, h * 0.24, w * 0.16, h * 0.34); g.fillRect(w * 0.64, h * 0.62, w * 0.16, h * 0.34); lampAt(w * 0.3, h * 0.07, 12); haze(w, h); });
  // paintings of the estuary: boats at low tide, the marsh at evening
  inside(SHEET.boats, (w, h) => { g.fillStyle = lin(0, 0, 0, h, [0, '#b9ccd6'], [0.5, '#e9e2cc'], [0.56, '#a8b4b0'], [1, '#8d8468']); g.fillRect(0, 0, w, h); g.fillStyle = '#7d8a76'; g.fillRect(0, h * 0.5, w, h * 0.04); for (const [x, s, c] of [[0.3, 1, '#2f4f6e'], [0.66, 0.7, '#8a3428'], [0.86, 0.45, '#e6e0d0']]) { const X = w * x, Y = h * 0.7; g.fillStyle = c; g.beginPath(); g.moveTo(X - 24 * s, Y); g.lineTo(X + 26 * s, Y - 3 * s); g.lineTo(X + 18 * s, Y + 10 * s); g.lineTo(X - 18 * s, Y + 10 * s); g.fill(); g.fillStyle = '#f4efe0'; g.beginPath(); g.moveTo(X, Y - 3 * s); g.lineTo(X, Y - 50 * s); g.lineTo(X + 20 * s, Y - 6 * s); g.fill(); g.strokeStyle = '#4a3a28'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y - 54 * s); g.stroke(); g.fillStyle = 'rgba(60,60,60,0.25)'; g.fillRect(X - 20 * s, Y + 10 * s, 40 * s, 3); } });
  inside(SHEET.marsh, (w, h) => { g.fillStyle = lin(0, 0, 0, h, [0, '#8fa0ae'], [0.42, '#eecfa0'], [0.5, '#c8a070'], [0.52, '#6f7a50'], [1, '#4c5636']); g.fillRect(0, 0, w, h); g.fillStyle = '#d9c8a0'; g.beginPath(); g.moveTo(w * 0.44, h * 0.53); g.bezierCurveTo(w * 0.7, h * 0.64, w * 0.2, h * 0.74, w * 0.4, h); g.lineTo(w * 0.72, h); g.bezierCurveTo(w * 0.42, h * 0.76, w * 0.78, h * 0.64, w * 0.48, h * 0.53); g.fill(); g.strokeStyle = '#3c4428'; for (let i = 0; i < 40; i++) { const x = (i * 47) % w, y = h * (0.62 + ((i * 13) % 36) / 100); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 8); g.stroke(); } });
  // prints on cream card: a cockle shell, an oyster
  const card = (w, h) => { g.fillStyle = '#f5efdf'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9bd9c'; g.lineWidth = 1; g.strokeRect(12, 12, w - 24, h - 24); };
  inside(SHEET.shells, (w, h) => { card(w, h); g.strokeStyle = '#7a5a40'; g.lineWidth = 1.5; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(w / 2, h * 0.72); g.quadraticCurveTo(w / 2 + i * 7, h * 0.52, w / 2 + i * 5.4, h * (0.3 + abs(i) * 0.018)); g.stroke(); } for (let r = 1; r < 5; r++) { g.beginPath(); g.arc(w / 2, h * 0.72, r * 11, PI * 1.18, PI * 1.82); g.stroke(); } });
  inside(SHEET.oyster, (w, h) => { card(w, h); g.fillStyle = '#8a8578'; g.beginPath(); g.ellipse(w / 2, h / 2, 36, 25, -0.5, 0, 7); g.fill(); g.fillStyle = '#d9d6cc'; g.beginPath(); g.ellipse(w / 2, h / 2, 29, 19, -0.5, 0, 7); g.fill(); g.fillStyle = '#f2efe4'; g.beginPath(); g.ellipse(w / 2 - 3, h / 2, 17, 11, -0.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2 + 6, h / 2 - 3, 4.5, 0, 7); g.fill(); });
  // the tables' numbers
  { const [x, y, w, h] = SHEET.num; g.fillStyle = '#fbf9f2'; g.fillRect(x, y, w, h); g.fillStyle = '#1b1b1f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 27px Georgia, "Times New Roman", serif'; for (let n = 1; n <= NCOL * NROW; n++) { const [a, b, c, d] = numCell(n); g.fillText(String(n), a + c / 2, b + d / 2 + 1); } }
});
// flat pictures off the sheet, all one mesh: add(piece of it, w, h, where, which way it faces, tipped back)
export class Pictures {
  constructor() { this.list = []; }
  add([px, py, pw, ph], w, h, at, ry, rx = 0) { const g = made(['position', 'normal', 'uv'], true, () => { const q = new THREE.BufferGeometry(), { W, H } = SHEET, e = 0.5, u0 = (px + e) / W, u1 = (px + pw - e) / W, v0 = 1 - (py + ph - e) / H, v1 = 1 - (py + e) / H;
      q.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v1], 2)); q.setIndex([0, 1, 2, 0, 2, 3]); return q; });
    if (rx) g.rotateX(rx); g.rotateY(ry); g.translate(...at); this.list.push(g); }
  build(scene) { const m = new THREE.Mesh(mergeGeometries(this.list, false), new THREE.MeshLambertMaterial({ map: pictureSheet() })); m.material.userData.flat = true; m.name = 'restaurant pictures'; this.list = []; scene.add(m); return m; }
}

// ================================================================ the windows
// what's outside them: the lawn, a hedge and trees, the lake beyond, the sky. By day and by night (weather.js turns one into the other, and puts the rain on it)
const viewPic = (day) => canvasTex(1024, 320, (g, w, h) => { const r = seeded(3, 7), S = g.createLinearGradient(0, 0, 0, h * 0.62); if (day) { S.addColorStop(0, '#a9cdec'); S.addColorStop(1, '#e6f1f7'); } else { S.addColorStop(0, '#070b16'); S.addColorStop(1, '#1b2334'); } g.fillStyle = S; g.fillRect(0, 0, w, h);
  if (day) for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (0.06 + r() * 0.24), s = 18 + r() * 26; for (let q = 0; q < 6; q++) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(x + (q - 2.5) * s * 0.5, y + r() * 6, s * 0.6, s * 0.2, 0, 0, 7); g.fill(); } }
  const tree = (x, y, s, c) => { g.fillStyle = c[0]; g.fillRect(x - s * 0.04, y - s * 0.5, s * 0.08, s * 0.5); for (let i = 0; i < 190; i++) { const a = r() * 6.28, d = sqrt(r()) * s * 0.34; g.fillStyle = c[1 + min(c.length - 2, floor((0.5 + sin(a) * d / s * 1.4 + (r() - 0.5) * 0.6) * (c.length - 1)))] || c[1]; g.beginPath(); g.arc(x + cos(a) * d, y - s * 0.72 + sin(a) * d * 0.85, s * (0.025 + r() * 0.035), 0, 7); g.fill(); } };
  g.fillStyle = day ? '#8ea39a' : '#0d1420'; g.beginPath(); g.moveTo(0, h * 0.56); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.53 + 0.02 * sin(x * 0.02) + 0.01 * sin(x * 0.07))); g.lineTo(w, h * 0.6); g.lineTo(0, h * 0.6); g.fill();      // the far bank
  g.fillStyle = day ? '#a8c0c8' : '#101a28'; g.fillRect(0, h * 0.58, w, h * 0.06); g.fillStyle = day ? 'rgba(255,255,255,0.35)' : 'rgba(150,170,200,0.1)'; for (let i = 0; i < 40; i++) g.fillRect(r() * w, h * (0.585 + r() * 0.05), 10 + r() * 40, 1);      // the water
  g.fillStyle = day ? '#7d9a5c' : '#0c1410'; g.fillRect(0, h * 0.63, w, h * 0.37); for (let i = 0; i < 1500; i++) { g.fillStyle = day ? (r() < 0.5 ? 'rgba(120,160,80,0.35)' : 'rgba(50,86,36,0.3)') : 'rgba(30,44,34,0.3)'; g.fillRect(r() * w, h * (0.64 + r() * r() * 0.36), 1.5, 2 + r() * 4); }      // the lawn
  const C = day ? ['#6a5a48', '#93ad7c', '#7f9c69', '#6c8a5a', '#566f4a'] : ['#0a0a0a', '#0b140e', '#0e1a12', '#09100c']; for (let i = 0; i < 7; i++) tree(w * (i + 0.2 + r() * 0.6) / 7, h * (0.64 + r() * 0.03), h * (0.2 + r() * 0.22), C);
  for (let i = 0; i < 2600; i++) { const t = r(); g.fillStyle = C[1 + min(C.length - 2, floor(max(0, t + (r() - 0.5) * 0.5) * (C.length - 1)))]; g.beginPath(); g.arc(r() * w, h * (0.665 + t * 0.075), 1.6 + r() * 2.6, 0, 7); g.fill(); }      // the hedge
  if (!day) for (let i = 0; i < 16; i++) { const x = (i + 0.5 + r() * 0.5) * w / 16, y = h * (0.5 + r() * 0.07), q = g.createRadialGradient(x, y, 0, x, y, 9); q.addColorStop(0, 'rgba(255,214,140,0.9)'); q.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = q; g.fillRect(x - 9, y - 9, 18, 18); } }, { read: true });      // lights across the water
export const viewTex = () => { const t = viewPic(true); t.userData.view = { make: (d) => viewPic(d), day: true }; return t; };
// the panes: every window's in one mesh
export class Panes {
  constructor() { this.list = []; }
  // (frosted: a scrap of the sky, blown up: pale by day, dark by night, nothing to see through it)
  add(w, h, at, ry, seed, frost = false) { const g = made(['position', 'normal', 'uv'], true, () => { const r = seeded(seed, 5), du = frost ? 0.01 : min(0.9, w / 7.5), u0 = r() * (1 - du), v0 = frost ? 0.88 : 0.16, v1 = frost ? 0.9 : 0.16 + min(0.84, h / 2.1), q = new THREE.PlaneGeometry(w, h), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, u0 + uv.getX(i) * du, v0 + uv.getY(i) * (v1 - v0)); return q; }); g.rotateY(ry); g.translate(...at); this.list.push(g); }
  build(scene) { const m = new THREE.Mesh(mergeGeometries(this.list, false), new THREE.MeshBasicMaterial({ map: viewTex(), color: 0xe6e6e6 })); m.name = 'restaurant windows'; this.list = []; scene.add(m); return m; }
}
// the white frame: n lights across, each `a` wide; the bars between them cross over in pointed arches at the top, each arch over two lights. put: a placer at the wall, y0 the sill
const FR = [[0, 0], [0, 0.05], [0.012, 0.056], [0.05, 0.056], [0.058, 0.044], [0.058, 0.0]];
export function gothicFrame(put, n, a, h, x0 = 0, y0 = 0, col = WHITE, spring = 0.48) {
  const w = n * a, top = h - 0.03, ys = h * spring, H = top - ys; put(mitre(w + 0.06, h + 0.06, FR), col, PAINT, [x0, y0 + h / 2, 0], null, { gloss: 0.4 });
  for (let i = 1; i < n; i++) put(cham(0.036, h - 0.04, 0.046, 0.008), col, PAINT, [x0 - w / 2 + i * a, y0 + h / 2, 0.022], null, { gloss: 0.4 });
  const R = (a * a + H * H) / (2 * a), th = Math.acos(max(-1, 1 - a / R)), N = 7;
  for (let i = 0; i <= n; i++) for (const d of [-1, 1]) { if (i + d < 0 || i + d > n) continue; const p = []; for (let q = 0; q <= N; q++) { const t = th * q / N; p.push([x0 - w / 2 + i * a + d * (R - R * cos(t)), y0 + ys + R * sin(t) * H / (R * sin(th)), 0.02]); } put(barAlong(p, [0, 0, 1], box8(0.036, 0.026, 0.007)), col, PAINT, null, null, { gloss: 0.4 }); }
}
// a dark wood venetian blind, hung from its head rail: how far down it comes (0..1), its slats' tip (0 flat and open, 1.3 shut), the slats it isn't using bunched on the rail
export function blind(put, w, h, down, tip, x0 = 0, y0 = 0, z0 = 0) {
  const top = y0 + h, DW = 0xa35f3b, pitch = 0.043, n = floor((h - 0.13) / pitch), used = round(n * down), sl = (y, t, c) => put(shape(s => { const d = 0.025, th = 0.0016, co = cos(t), si = sin(t), P = (a, b) => [a * co - b * si, a * si + b * co]; for (const [p, q, o] of [[[-d, th], [d, th], [0, 1]], [[-d, -th], [d, -th], [0, -1]], [[d, -th], [d, th], [1, 0]]]) { const A = P(...p), B = P(...q), O = P(...o); s.face([[-w / 2, A[1], A[0]], [w / 2, A[1], A[0]], [w / 2, B[1], B[0]], [-w / 2, B[1], B[0]]], [0, O[1], O[0]]); } }), c, WOOD, [x0, y, z0], null, { gloss: 0.5, grain: X1 });
  put(bev(w + 0.02, 0.075, 0.062, 0.008), DW, WOOD, [x0, top - 0.036, z0 + 0.004], null, { gloss: 0.5 });
  for (let i = 1; i <= used; i++) { const y = top - 0.07 - i * pitch; sl(y, tip, [DW, 0xb06a44, 0x965533, 0xa96440][(i * 7) % 4]); if (tip > 1) put(new THREE.PlaneGeometry(w, 0.0075), 0x44200f, WOOD, [x0, y - 0.021, z0 + 0.0125]); }      // (shut: the dark line where each lies over the next)
  const yb = top - 0.07 - used * pitch - 0.014, bunch = n - used; if (bunch > 2) put(bev(w, bunch * 0.0042, 0.05, 0.002), DW, WOOD, [x0, yb - bunch * 0.0021, z0], null, { gloss: 0.5 });
  const yr = yb - max(0, bunch) * 0.0042 - 0.009; put(bev(w, 0.018, 0.05, 0.005), DW, WOOD, [x0, yr, z0], null, { gloss: 0.5 });
  const m = max(2, round(w / 0.75)); for (let i = 0; i < m; i++) { const x = x0 - w / 2 + 0.14 + (w - 0.28) * i / (m - 1); put(new THREE.PlaneGeometry(0.022, top - 0.07 - yr), 0xac6a47, FABRIC, [x, (top - 0.07 + yr) / 2, z0 + 0.0275]); }      // the tapes
  put(new THREE.CylinderGeometry(0.0022, 0.0022, h * 0.55, 4), 0xd8ccb0, FABRIC, [x0 + w / 2 - 0.07, top - 0.07 - h * 0.275, z0 + 0.034]); put(turned([[0, 0], [0.007, 0.004], [0.008, 0.02], [0.003, 0.034], [0, 0.035]], 8), DW, WOOD, [x0 + w / 2 - 0.07, top - 0.1 - h * 0.55, z0 + 0.034]);      // the cord and its acorn
}
// a heavy curtain hung in folds (facing +z, its foot on y0): w across, n folds
export const curtain = (w, h, n, deep = 0.045) => relief(w, h, n * 6, 5, (x, y) => { const t = x / w * n * 2 * PI, g = 0.72 + 0.28 * (1 - y / h); return deep + deep * g * (0.75 * sin(t + 0.5 * sin(x * 9)) + 0.25 * sin(t * 0.5 + 1 + y * 0.4)); });

// ================================================================ the chairs: honey oak, a curved top rail over five slats, a black leather pad
const bar = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const chairShape = (tone = OAK, back = 'slats') => thing(P => { const D = new THREE.Color(tone).multiplyScalar(0.86).getHex(), o = { gloss: 0.5, grain: Y1 }, ox = { gloss: 0.5, grain: X1 };
  const post = [[0, 0.245], [0.2, 0.222], [0.44, 0.2], [0.58, 0.203], [0.76, 0.23], [0.93, 0.27]], zAt = (y) => { for (let i = 1; i < post.length; i++) if (y <= post[i][0]) { const [a, b] = post[i - 1], [c, d] = post[i]; return b + (d - b) * (y - a) / (c - a); } return 0.27; };
  for (const sx of [-1, 1]) { P(barAlong(post.map(([y, z]) => [sx * 0.195, y, z]), [1, 0, 0], box8(0.034, 0.038, 0.006)), tone, WOOD, null, null, o); P(cham(0.042, 0.44, 0.042, 0.007, 0.76), tone, WOOD, [sx * 0.195, 0.22, -0.185], null, o);      // the back posts, raked and bent; the front legs, tapered
    P(bar(0.022, 0.055, 0.35), D, WOOD, [sx * 0.196, 0.418, 0.005]); P(bar(0.016, 0.026, 0.385), D, WOOD, [sx * 0.195, 0.19, 0.022]); }      // the seat's side rails, the stretchers
  P(bar(0.36, 0.055, 0.022), tone, WOOD, [0, 0.418, -0.19]); P(bar(0.36, 0.055, 0.022), D, WOOD, [0, 0.418, 0.195]); P(bar(0.38, 0.016, 0.026), D, WOOD, [0, 0.19, 0.02]);
  { const g = new THREE.BoxGeometry(0.455, 0.1, 0.026, 10, 2, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getX(i) / 0.2275, up = p.getY(i) > 0.01; p.setY(i, p.getY(i) + (up ? 0.022 * (1 - t * t) - 0.004 : 0.008 * (1 - t * t))); p.setZ(i, p.getZ(i) + 0.03 * (1 - t * t) + (p.getY(i) - 0.0) * 0.2); } g.computeVertexNormals(); P(g, tone, WOOD, [0, 0.925, 0.262], null, { gloss: 0.6, grain: X1 }); }      // the top rail: arched, and bent round your back
  if (back === 'slats') { P(bar(0.36, 0.042, 0.02), tone, WOOD, [0, 0.575, 0.206], null, ox);
    for (const x of [-0.136, -0.068, 0, 0.068, 0.136]) { const b = 0.026 * (1 - (x / 0.2) ** 2); P(barAlong([0.585, 0.7, 0.8, 0.9].map(y => [x, y, zAt(y) + b * (y - 0.5) / 0.42]), [1, 0, 0], box4(0.036, 0.012)), tone, WOOD, null, null, o); } }
  else { P(bar(0.36, 0.035, 0.022), tone, WOOD, [0, 0.545, 0.204], null, ox); for (const f of [0, 1]) P(mitre(0.352, 0.31, [[0, 0], [0.002, 0.012], [0.01, 0.019], [0.05, 0.026]], true), BLACK, LEATHER, [0, 0.725, 0.222], [0, 0, 0].map((_, i) => i === 1 ? (f ? PI : 0) : i === 0 ? (f ? -0.16 : 0.16) : 0), { gloss: 0.55 }); }      // (or a padded leather back)
  P(mitre(0.425, 0.4, [[0, 0], [0, 0.03], [0.005, 0.04], [0.018, 0.047], [0.07, 0.053]], true), BLACK, LEATHER, [0, 0.445, -0.008], [-PI / 2, 0, 0], { gloss: 0.5 }); });

// ================================================================ the tables' cloths
// a white cloth over a table w x d (its top at y = 0): straight down the sides with a soft wave in it, and at each corner the
// fold where the spare cloth stands out from the table and its point hangs lower
export const cloth = (w, d, drop, seed = 1) => shape(s => { const r = seeded(seed, 11), a = w / 2 + 0.004, b = d / 2 + 0.004, ring = [], C = [[a, b], [a, -b], [-a, -b], [-a, b]], N = [[1, 0], [0, -1], [-1, 0], [0, 1]];      // (round it from the front right-hand corner)
  const near = [0, 0.035, 0.075, 0.12, 0.19]; for (let e = 0; e < 4; e++) { const [x0, z0] = C[e], [x1, z1] = C[(e + 1) % 4], L = hypot(x1 - x0, z1 - z0), nx = N[e][0], nz = N[e][1], ts = [...near], m = max(2, round((L - 0.38) / 0.13)); for (let i = 1; i < m; i++) ts.push(0.19 + (L - 0.38) * i / m); for (const q of [0.19, 0.12, 0.075, 0.035]) ts.push(L - q);
    for (const t of ts) ring.push({ x: x0 + (x1 - x0) * t / L, z: z0 + (z1 - z0) * t / L, nx, nz, c: min(t, L - t), t, e, k: t < L / 2 ? e : (e + 1) % 4 }); }
  const ph = [r() * 6, r() * 6, r() * 6, r() * 6], lobe = [0.8 + r() * 0.5, 0.8 + r() * 0.5, 0.8 + r() * 0.5, 0.8 + r() * 0.5], skew = C.map(() => (r() - 0.5) * 0.5), rows = [[0, 0, -0.012], [0.02, 0.006, -0.003], [0.12, 0.05, 0], [0.34, 0.24, 0], [0.62, 0.55, 0], [1, 1, 0]], n = ring.length, P = [];
  for (const [v, , inn] of rows) for (const q of ring) { const dl = q.c, f = max(0, 1 - dl / 0.19), tip = pow(f, 2.6), pinch = f > 0 ? 4 * f * (1 - f) : 0, K = C[q.k], kx = Math.sign(K[0]), kz = Math.sign(K[1]), sk = skew[q.k], dgx = (kx * (1 + sk)) * 0.7, dgz = (kz * (1 - sk)) * 0.7, L2 = lobe[q.k];
    const wv = (0.011 * sin(q.t * 15 + ph[q.e]) + 0.006 * sin(q.t * 31 + ph[q.e] * 2)) * v * (1 - f), out = inn + 0.016 * v + wv - 0.02 * pinch * v, tx = dgx * 0.15 * tip * pow(v, 0.8) * L2, tz = dgz * 0.15 * tip * pow(v, 0.8) * L2;
    P.push([q.x + q.nx * out + tx, v < 0.01 ? 0 : -drop * v - 0.1 * tip * v * v + 0.006 * v * sin(q.t * 9 + ph[q.e]), q.z + q.nz * out + tz]); }
  // (smooth over the folds: each corner faces the middle of the faces round it)
  const NN = P.map(() => [0, 0, 0]), tri = (i, j, k) => { const A = P[i], B = P[j], D = P[k], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2], q = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const o of [i, j, k]) for (let c = 0; c < 3; c++) NN[o][c] += q[c]; }, T = [];
  for (let v = 0; v < rows.length - 1; v++) for (let i = 0; i < n; i++) { const p = v * n + i, q = v * n + (i + 1) % n; T.push([p, p + n, q], [q, p + n, q + n]); }
  for (const t of T) tri(...t); { let o = 0; for (let i = 0; i < n; i++) o += NN[3 * n + i][0] * P[3 * n + i][0]; if (o < 0) for (const t of T) { [t[1], t[2]] = [t[2], t[1]]; } if (o < 0) for (const q of NN) for (let c = 0; c < 3; c++) q[c] = -q[c]; }
  P.forEach((p, i) => { const q = NN[i], l = hypot(...q) || 1; if (i < n) s.v(...p, 0, 1, 0); else s.v(...p, q[0] / l, q[1] / l, q[2] / l); }); for (const t of T) s.tri(...t);
  const mid = s.v(0, 0, 0, 0, 1, 0); for (let i = 0; i < n; i++) { const a0 = P[i], b0 = P[(i + 1) % n]; if (a0[2] * b0[0] - a0[0] * b0[2] > 0) s.tri(mid, i, (i + 1) % n); else s.tri(mid, (i + 1) % n, i); } });
export const roundCloth = (R, drop, seed = 1) => shape(s => { const r = seeded(seed, 12), n = 60, rows = [[0, -0.014], [0.018, 0], [0.12, 0.01], [0.38, 0.024], [0.68, 0.036], [1, 0.046]], f = 11, p0 = r() * 6, at = (v, o, i) => { const t = i / n * 2 * PI, k = sin(t * f + p0 + 0.6 * sin(t * 3)), q = R + o + v * (0.032 * k + 0.012 * sin(t * 5 + 1)); return [q * sin(t), v < 0.01 ? 0 : -drop * v - 0.012 * v * k, q * cos(t)]; };
  const P = []; for (const [v, o] of rows) for (let i = 0; i < n; i++) P.push(at(v, o, i)); const g = (v, i) => P[v * n + (i + n) % n];
  for (let v = 0; v < rows.length; v++) for (let i = 0; i < n; i++) { const p = g(v, i), a = g(v, i - 1), b = g(v, i + 1), c = g(max(0, v - 1), i), d = g(min(rows.length - 1, v + 1), i), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2]; const q = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = hypot(...q) || 1, o = (q[0] * p[0] + q[2] * p[2] + q[1] * 0.01) < 0 ? -1 : 1; if (v) s.v(...p, q[0] / l * o, q[1] / l * o, q[2] / l * o); else s.v(...p, 0, 1, 0); }
  for (let v = 0; v < rows.length - 1; v++) for (let i = 0; i < n; i++) { const p = v * n + i, q = v * n + (i + 1) % n; s.tri(p, p + n, q); s.tri(q, p + n, q + n); } const m = s.v(0, 0, 0, 0, 1, 0); for (let i = 0; i < n; i++) s.tri(m, i, (i + 1) % n); });

// ================================================================ what the tables are laid with
// one place (the diner's side +z; its middle where their plate would go): a navy napkin folded on a side plate with the butter knife on it, a fork and a knife either side, a spoon across the top
const FORK = [[-0.0045, 0], [-0.005, 0.02], [-0.0035, 0.09], [-0.003, 0.125], [-0.011, 0.142], [-0.012, 0.16], [-0.0115, 0.2], [-0.0085, 0.2], [-0.0078, 0.163], [-0.005, 0.163], [-0.0045, 0.2], [-0.0015, 0.2], [-0.001, 0.163], [0.001, 0.163], [0.0015, 0.2], [0.0045, 0.2], [0.005, 0.163], [0.0078, 0.163], [0.0085, 0.2], [0.0115, 0.2], [0.012, 0.16], [0.011, 0.142], [0.003, 0.125], [0.0035, 0.09], [0.005, 0.02], [0.0045, 0]],
  KNIFE = [[-0.005, 0], [-0.0055, 0.09], [-0.004, 0.1], [-0.0075, 0.112], [-0.0085, 0.18], [-0.004, 0.215], [0.003, 0.222], [0.005, 0.1], [0.005, 0]], SPOON = [[-0.0045, 0], [-0.005, 0.02], [-0.003, 0.11], [-0.012, 0.128], [-0.016, 0.15], [-0.011, 0.174], [0, 0.182], [0.011, 0.174], [0.016, 0.15], [0.012, 0.128], [0.003, 0.11], [0.005, 0.02], [0.0045, 0]];
const TOPS = (pts, t) => shape(s => { let ar = 0; const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; } const o = ar > 0 ? 1 : -1; for (const p of pts) s.v(p[0], p[1], t, 0, 0, 1); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(...p)), [])) s.tri(a, b, c);      // (lying on a cloth: no underside)
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; if (hypot(b[0] - a[0], b[1] - a[1]) > 0.02) s.face([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], t], [a[0], a[1], t]], [(b[1] - a[1]) * o, -(b[0] - a[0]) * o, 0]); } });
const LIE = [-PI / 2, 0, 0], SIL = { gloss: 0.9 };
export const plateGeo = (r, seg = 20) => turned([[0, 0], [r * 0.6, 0], [r * 0.66, 0.004], [r, 0.015], [r * 0.985, 0.0175], [r * 0.7, 0.0075], [0, 0.0065]], seg);
export const setting = (napkin = 0x1c2440) => thing(P => { const NK = new THREE.Color(napkin).multiplyScalar(1.5).getHex();
  P(turned([[0.05, 0], [0.083, 0.015], [0.082, 0.0175], [0.058, 0.0075], [0, 0.0065]], 18), 0xfbfaf5, GLAZE, [-0.175, 0, 0.01]); P(cham(0.095, 0.007, 0.15, 0.003), napkin, FABRIC, [-0.175, 0.019, 0.012], [0, 0.16, 0]); P(cham(0.095, 0.006, 0.146, 0.003), NK, FABRIC, [-0.172, 0.0255, 0.01], [0, 0.2, 0]); P(cham(0.05, 0.005, 0.144, 0.002), napkin, FABRIC, [-0.16, 0.031, 0.01], [0, 0.2, 0]);
  P(TOPS(KNIFE.map(([x, y]) => [x * 0.9, y * 0.72]), 0.0022), STEEL, METAL, [-0.187, 0.034, 0.09], [-PI / 2, 0.2, 0], SIL);
  P(TOPS(FORK, 0.0024), STEEL, METAL, [-0.055, 0.002, 0.1], LIE, SIL); P(TOPS(KNIFE, 0.0026), STEEL, METAL, [0.135, 0.002, 0.1], LIE, SIL); P(TOPS(SPOON, 0.0022), STEEL, METAL, [0.11, 0.002, -0.135], [-PI / 2, PI / 2, 0], SIL); P(new THREE.SphereGeometry(0.0125, 7, 2, 0, 2 * PI, 0, PI / 2), 0xe2e6ea, METAL, [-0.04, 0.0035, -0.135], null, SIL); }, false);
// a wine glass, a tumbler (see-through: glassMat), stood on y = 0
const lathe = (p, seg) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), seg);
export const wineGlass = () => lathe([[0.034, 0.0015], [0.006, 0.009], [0.0038, 0.02], [0.0038, 0.073], [0.017, 0.087], [0.034, 0.108], [0.0405, 0.139], [0.0378, 0.169], [0.0325, 0.196]], 12);
export const tumbler = () => lathe([[0, 0.004], [0.03, 0.002], [0.036, 0.095]], 12);
// what's in the middle of a table: the little black cordless lamp (lit), the salt and pepper mills, the white card with the table's number (its number: Pictures)
export const CARD = { x: -0.13, z: 0.05, ry: 0.35, y: 0.032, lean: 0.3 };
export const middle = () => thing(P => { const B = { gloss: 0.35 }; P(turned([[0, 0], [0.05, 0], [0.051, 0.004], [0.049, 0.011], [0.01, 0.013], [0.0065, 0.02], [0.0055, 0.225], [0.012, 0.235]], 12), BLACK, METAL, null, null, B); P(turned([[0.0545, 0.212], [0.056, 0.212], [0.056, 0.2155], [0.0385, 0.292], [0.034, 0.298], [0, 0.299]], 16), BLACK, METAL, null, null, B); P(turned([[0, 0.226], [0.0535, 0.2135]], 12), 0xfff0c8, PAINT);
  const mill = (x, z, c, c2) => P(turned([[0, 0], [0.021, 0], [0.0215, 0.012], [0.015, 0.03], [0.0145, 0.06], [0.0185, 0.078], [0.0165, 0.088], [0.019, 0.1], [0.006, 0.119], [0.006, 0.126], [0, 0.128]], 10), c, c2, [x, 0, z], null, { gloss: 0.55 }); mill(0.1, 0.035, 0xe9e2cf, PAINT); mill(0.125, -0.02, 0x3a1d0e, WOOD);
  const c = CARD; for (const sd of [-1, 1]) { const g = new THREE.BoxGeometry(0.066, 0.07, 0.0012); g.rotateX(-sd * c.lean); g.translate(0, c.y + 0.001, sd * 0.0105); g.rotateY(c.ry); P(g, 0xfbf9f2, PAINT, [c.x, 0, c.z]); } }, false);
// daffodils in a glass: the stems, the leaves, six petals and a trumpet each (the glass itself: tumbler)
export const daffodils = (n = 5, white = false) => thing(P => { const r = seeded(n, white ? 3 : 2), GR = [0x4f7f32, 0x5f9440]; for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), d = 0.035 + r() * 0.05, h = 0.19 + r() * 0.07, x = cos(a) * d, z = sin(a) * d; P(rod([[-x * 0.2, 0.006, -z * 0.2], [x * 0.5, h * 0.6, z * 0.5], [x, h, z]], 0.0024, 4, 4), GR[i % 2], PAINT);
      const c = white ? 0xfbf8ec : [0xf7cf1c, 0xf9d94a, 0xf5c210][i % 3], tilt = [0.9 + r() * 0.5, a + PI / 2 + r() * 0.5 - 2 * a, 0]; const flower = (g, col) => { g.rotateX(tilt[0]); g.rotateY(-a + PI / 2); P(g, col, PAINT, [x, h, z], null, { gloss: 0.2 }); };
      flower(shape(s => { for (let q = 0; q < 6; q++) { const t = q / 6 * 2 * PI, R = 0.031, e = 0.42; const m = [sin(t) * R * 0.6, 0.004, cos(t) * R * 0.6], L = [sin(t - e) * R * 0.66, 0.001, cos(t - e) * R * 0.66], K = [sin(t + e) * R * 0.66, 0.001, cos(t + e) * R * 0.66], E = [sin(t) * R, -0.003, cos(t) * R]; for (const up of [1, -1]) { s.face([[0, 0, 0], L, m], [0, up, 0]); s.face([[0, 0, 0], m, K], [0, up, 0]); s.face([L, E, m], [0, up, 0]); s.face([m, E, K], [0, up, 0]); } } }), c);
      flower(turned([[0, 0.004], [0.006, 0.0], [0.0075, 0.014], [0.012, 0.022]], 8), white ? 0xf3e6a8 : 0xef9a10); flower(turned([[0.0115, 0.0218], [0.006, 0.013], [0, 0.005]], 8), white ? 0xe8d070 : 0xd87e08); }
    for (let i = 0; i < n; i++) { const a = i * 2.1 + 0.7, d = 0.05 + r() * 0.03; P(barAlong([[0, 0.02, 0], [cos(a) * d * 0.4, 0.12, sin(a) * d * 0.4], [cos(a) * d, 0.2 + r() * 0.03, sin(a) * d]], [-sin(a), 0, cos(a)], box4(0.011, 0.0012), (t) => 1 - 0.75 * t * t), GR[(i + 1) % 2], PAINT); } }, false);

// ================================================================ the benches: deep-buttoned tan velvet
// one length of it (L across, its back against z = 0, you sit facing +z): a dark kick board, the velvet front, the seat's cushion, the buttoned back with its rolled top
export const BENCH = { L: 0.6, d: 0.6, h: 0.47, top: 1.04 };
const BX = 0.2, BY = 0.125;
const tuft = (x, y) => { const u = x / BX + y / (2 * BY), v = x / BX - y / (2 * BY), a = abs(sin(PI * u)), b = abs(sin(PI * v)), m = min(a, b), du = abs(u - round(u)), dv = abs(v - round(v)); return 0.03 * sqrt(m + 0.0004) + 0.014 * (1 - Math.exp(-(du * du + dv * dv) * 26)); };
export const bench = () => thing(P => { const { L, d, h, top } = BENCH, H = top - h - 0.05, V = { gloss: 0.14 }, D = 0x8a5c29;
  P(new THREE.BoxGeometry(L, 0.1, d - 0.1), 0x24140b, WOOD, [0, 0.05, (d - 0.1) / 2]); P(new THREE.BoxGeometry(L, 0.25, d - 0.05), D, FABRIC, [0, 0.225, (d - 0.05) / 2], null, V); P(cushion(L - 0.004, 0.14, d - 0.06, 0.035, 0.018), VELVET, FABRIC, [0, h - 0.088, 0.03 + d / 2], null, V);
  P(new THREE.BoxGeometry(L, top - 0.3, 0.09), D, FABRIC, [0, 0.3 + (top - 0.3) / 2 - 0.02, 0.045]);
  { const lean = 0.06, g = relief(L, H, 18, 14, (x, y) => tuft(x, y - H / 2) * (0.25 + 0.75 * min(1, min(y, H - y) / 0.035))); g.rotateX(-lean); g.translate(-L / 2, h, 0.115); P(g, VELVET, FABRIC, null, null, V);
    for (let j = -2; j <= 2; j++) { const y = j * BY, odd = abs(j) % 2; if (abs(y) > H / 2 - 0.03) continue; for (let i = 0; i <= 3; i++) { const x = i * BX + (odd ? BX / 2 : 0); if (x > L - 0.001) continue; P(new THREE.SphereGeometry(0.0115, 6, 2, 0, 2 * PI, 0, PI / 2), D, FABRIC, [x - L / 2, h + H / 2 + y, 0.121 - (H / 2 + y) * lean], [PI / 2, 0, 0], V); } } }
  { const c = new THREE.CylinderGeometry(0.052, 0.052, L, 12, 1, true); c.rotateZ(PI / 2); P(c, VELVET, FABRIC, [0, top - 0.047, 0.078], null, V); } });
// (the end of a run: a padded side, the shape of the bench seen from the side; the two ends of one that's open both sides are this twice)
export const benchEnd = () => thing(P => { const { d, top } = BENCH, V = { gloss: 0.14 }; const g = flat([[0, 0.1], [d + 0.005, 0.1], [d + 0.005, 0.46], [d - 0.03, 0.5], [0.2, 0.55], [0.15, 0.62], [0.135, top - 0.03], [0.1, top + 0.012], [0.05, top + 0.016], [0, top]], 0.05); g.rotateY(-PI / 2); P(g, 0x93622c, FABRIC, [0.025, 0, 0], null, V); P(bev(0.04, 0.1, d - 0.08, 0.004), 0x24140b, WOOD, [0, 0.05, (d - 0.08) / 2]); });

// ================================================================ the lights
// a brass wall light: a back plate, two arms that dip and curl up, a candle in each. Its two pleated shades glow (Glow): SCONCE says where
export const SCONCE = { x: 0.115, y: 0.02, z: 0.13 };
export const sconce = () => thing(P => { const B = { gloss: 0.8 }, { x: X, z: Zs } = SCONCE, o = turned([[0, 0], [0.042, 0], [0.045, 0.006], [0.034, 0.011], [0.03, 0.017], [0.014, 0.021], [0, 0.03]], 16); o.rotateX(PI / 2); o.scale(1, 1.75, 1); P(o, BRASS, METAL, null, null, B); P(turned([[0, -0.1], [0.008, -0.092], [0.004, -0.082], [0.01, -0.07], [0, -0.06]], 8), BRASS, METAL, [0, 0.0, 0.012], null, B);
  for (const sd of [-1, 1]) { P(rod([[0, 0.012, 0.025], [sd * 0.03, -0.035, 0.06], [sd * 0.075, -0.055, 0.1], [sd * 0.108, -0.03, Zs], [sd * X, 0.005, Zs]], 0.0052, 12, 6), BRASS, METAL, null, null, B); P(rod([[sd * 0.03, -0.035, 0.06], [sd * 0.05, -0.008, 0.075], [sd * 0.07, -0.022, 0.085], [sd * 0.058, -0.034, 0.08]], 0.003, 7, 4), BRASS, METAL, null, null, B);
    P(turned([[0, 0], [0.006, 0], [0.019, 0.01], [0.021, 0.014], [0.008, 0.014], [0, 0.016]], 10), BRASS, METAL, [sd * X, 0.0, Zs], null, B); P(new THREE.CylinderGeometry(0.0085, 0.0085, 0.05, 8), 0xf3ead2, PAINT, [sd * X, 0.039, Zs]); } }, false);
// a pleated shade (open at both ends, seen from both sides), lit from inside: brightest low down where the bulb is
const pleat = (r0, r1, h, n = 22) => { const s = new Raw(); for (let i = 0; i < n; i++) { const q = (j, y, r) => { const t = j / n * 2 * PI, k = r * (j % 2 ? 0.94 : 1); return [k * sin(t), y, k * cos(t)]; }, a = q(i, 0, r0), b = q(i + 1, 0, r0), c = q(i + 1, h, r1), d = q(i, h, r1), m = [a[0] + b[0], 0, a[2] + b[2]]; s.face([a, b, c, d], m); s.face([a, b, c, d], [-m[0], 0, -m[2]]); } return s.geo(); };
export const addShade = (glow, at, { r0 = 0.062, r1 = 0.034, h = 0.088, warm = [1, 0.8, 0.46] } = {}) => glow.add(() => pleat(r0, r1, h), (x, y, z) => { const t = y / h, k = (1.02 - 0.34 * abs(t - 0.3)) * (hypot(x, z) < (r0 + (r1 - r0) * t) * 0.97 ? 0.86 : 1); return [warm[0] * k, warm[1] * k * (1 - 0.1 * t), warm[2] * k * (1 - 0.3 * t)]; }, at);
// the bronze candle chandelier: long thin arms that come down from the top of its stem, sweep out under it and curl up, a crystal cup and a candle on each. Hung from (0, 0, 0) at the bottom of its stem
export const CHAND = (() => { const L = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; L.push([0.47, 0.1, a]); } for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * 2 * PI + 0.2; L.push([0.27, 0.2, a]); } return L; })();      // each candle: how far out, how high, which way
export const chandelier = () => thing(P => { const B = { gloss: 0.6 }; for (const [R, y, a] of CHAND) { const c = cos(a), s = sin(a), b = a + 0.62, bc = cos(b), bs = sin(b), f = R / 0.47; P(rod([[0.012 * bc, 0.62, 0.012 * bs], [0.022 * bc, 0.36, 0.022 * bs], [0.05 * bc, 0.1, 0.05 * bs], [0.17 * f * bc, -0.085 + (1 - f) * 0.1, 0.17 * f * bs], [0.34 * f * cos(a + 0.2), -0.1 + (1 - f) * 0.16, 0.34 * f * sin(a + 0.2)], [0.455 * f * c, y - 0.1, 0.455 * f * s], [R * c, y - 0.012, R * s]], 0.0068, 15, 4), BRONZE, METAL, null, null, B);
    P(turned([[0, -0.014], [0.009, -0.01], [0.012, 0], [0.004, 0.01]], 7), BRONZE, METAL, [R * c, y, R * s], null, B); P(new THREE.CylinderGeometry(0.0095, 0.0095, 0.075, 7, 1, true), 0xf1e8d0, PAINT, [R * c, y + 0.05, R * s]); }
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * 2 * PI, q = (r, y, t) => [r * cos(a + t), y, r * sin(a + t)]; P(rod([q(0.016, 0.42, 0), q(0.04, 0.16, 0.1), q(0.1, 0.0, 0.3), q(0.19, 0.0, 0.5), q(0.215, 0.075, 0.6), q(0.165, 0.105, 0.66), q(0.13, 0.065, 0.66)], 0.0046, 14, 4), BRONZE, METAL, null, null, B); }      // (the scrolls in the middle)
  P(turned([[0, -0.1], [0.008, -0.096], [0.012, -0.08], [0.006, -0.066], [0.016, -0.05], [0.02, -0.03], [0.012, 0.0], [0.014, 0.3], [0.024, 0.6], [0.03, 0.63], [0.022, 0.655], [0.008, 0.67], [0, 0.68]], 10), BRONZE, METAL, null, null, B); }, false);
export const crystals = () => mergeGeometries(CHAND.map(([R, y, a]) => { const g = lathe([[0.008, 0.004], [0.032, 0.007], [0.05, 0.022], [0.049, 0.027]], 9); g.translate(R * cos(a), y, R * sin(a)); return g; }), false);      // (its glass cups)
const flame = () => lathe([[0, 0], [0.008, 0.005], [0.0125, 0.018], [0.0115, 0.03], [0.006, 0.045], [0, 0.056]], 8);
export const addFlame = (glow, at) => glow.add(flame, (x, y) => [1, 0.93 - y * 1.5, 0.74 - y * 4], at);
// a white glass cylinder hung over the bar: bright in the middle, softer at its ends
export const addPendant = (glow, at, r = 0.066, h = 0.31) => { glow.add(() => lathe([[r * 0.9, 0], [r, 0.006], [r, h * 0.25], [r, h * 0.5], [r, h * 0.75], [r, h - 0.006], [r * 0.9, h]], 18), (x, y) => { const k = 0.84 + 0.16 * sin(PI * y / h); return [k, k * 0.95, k * 0.84]; }, at); glow.add(() => { const c = new THREE.CircleGeometry(r * 0.9, 16); c.rotateX(PI / 2); return c; }, () => [1, 0.96, 0.86], at); };

// ================================================================ the bar
// split-face slate: thin courses of stone, no two the same length, each stood out its own bit, lit from the strip under the bar's top. (L along x from 0, h up, facing +z)
export const slate = (L, h, seed = 1, lit = true) => { const g = shape(s => { const r = seeded(seed, 21), c = new THREE.Color(), BASE = [0x55483f, 0x615349, 0x473d36, 0x6a5b50, 0x51473f, 0x5e4c3e], rows = round(h / 0.026), rh = h / rows;
    const shade = (y, k) => { const t = lit ? pow(max(0, (y - h * 0.45) / (h * 0.55)), 2.8) : 0; return [min(1, c.r * k * (1 + 1.9 * t) + 0.42 * t), min(1, c.g * k * (1 + 1.4 * t) + 0.24 * t), min(1, c.b * k * (1 + 0.7 * t) + 0.07 * t)]; };
    for (let j = 0; j < rows; j++) { let x = -r() * 0.2; const y0 = j * rh + 0.0012, y1 = (j + 1) * rh - 0.0012; while (x < L) { const w = 0.09 + r() * r() * 0.34, a = max(0, x + 0.001), b = min(L, x + w - 0.001); x += w; if (b - a < 0.012) continue; const z = 0.008 + r() * 0.02, z2 = z + (r() - 0.5) * 0.008; c.setHex(BASE[floor(r() * 6)]).multiplyScalar(0.8 + r() * 0.35); const A = shade(y0, 0.94), B = shade(y1, 1.06), D = shade(y0, 0.45), T = shade(y1, 1.25);
        s.face([[a, y0, z], [b, y0, z2], [b, y1, z2], [a, y1, z]], [0, 0, 1], null, [A, A, B, B]); s.face([[a, y1, 0], [b, y1, 0], [b, y1, z2], [a, y1, z]], [0, 1, 0], null, T); s.face([[a, y0, 0], [b, y0, 0], [b, y0, z2], [a, y0, z]], [0, -1, 0], null, D); } } }, ['position', 'normal', 'color'], true); return tag(g, STONE, 0.2, X1); };
// a bottle, standing on y = 0: its body, shoulder, neck, label and capsule, all one turned shape with its colours in it. The label's on the side that faces +z
const BOTTLE = { claret: [[0, 0], [0.034, 0], [0.037, 0.004], [0.037, 0.06], [0.037, 0.145], [0.0372, 0.185], [0.033, 0.205], [0.0165, 0.222], [0.0142, 0.232], [0.0142, 0.285], [0.0155, 0.286], [0.0155, 0.3], [0, 0.301]], hock: [[0, 0], [0.036, 0], [0.039, 0.004], [0.039, 0.055], [0.039, 0.13], [0.036, 0.16], [0.026, 0.2], [0.017, 0.236], [0.0142, 0.255], [0.0142, 0.285], [0.0155, 0.286], [0.0155, 0.3], [0, 0.301]], fizz: [[0, 0], [0.039, 0], [0.0435, 0.005], [0.0435, 0.055], [0.0435, 0.13], [0.04, 0.165], [0.029, 0.2], [0.02, 0.235], [0.0165, 0.262], [0.0165, 0.288], [0.019, 0.292], [0.0195, 0.308], [0.014, 0.318], [0, 0.32]],
  tall: [[0, 0], [0.034, 0], [0.036, 0.004], [0.036, 0.05], [0.036, 0.15], [0.036, 0.21], [0.03, 0.228], [0.014, 0.24], [0.013, 0.245], [0.013, 0.275], [0.016, 0.276], [0.016, 0.3], [0, 0.301]], dumpy: [[0, 0], [0.043, 0], [0.046, 0.005], [0.046, 0.05], [0.046, 0.12], [0.044, 0.15], [0.026, 0.17], [0.0155, 0.182], [0.0145, 0.188], [0.0145, 0.215], [0.0175, 0.216], [0.0175, 0.238], [0, 0.239]] };
// (plain: stood in a rack, where nobody gets close to it: half the corners)
export const bottle = (form, glass, label, cap, low = 0.05, high = 0.13, seg = 9, plain = false) => { const col = [glass, label, cap].map(h => new THREE.Color(h)), pr = plain ? BOTTLE[form].filter((_, i, L) => ![0, 2, 8, 10].includes(i) || i === L.length - 1).map(([r, y], i) => [r, i ? y : 0]) : BOTTLE[form], top = pr[pr.length - 1][1], neck = form === 'fizz' ? 0.225 : top * 0.82;
  return tag(made(['position', 'normal', 'color'], false, () => { const g = lathe(pr, seg).toNonIndexed(); g.deleteAttribute('uv'); const P = g.attributes.position, C = new Float32Array(P.count * 3); for (let t = 0; t < P.count; t += 3) { let x = 0, y = 0, z = 0; for (let q = 0; q < 3; q++) { x += P.getX(t + q) / 3; y += P.getY(t + q) / 3; z += P.getZ(t + q) / 3; } const a = abs(Math.atan2(x, z)), c = y > neck ? col[2] : y > low && y < high && a < 1.35 ? col[1] : col[0], k = y > neck || c === col[1] ? 1 : 1 + 0.5 * max(0, cos(Math.atan2(x, z) - 0.9)) ** 10; for (let q = 0; q < 3; q++) C.set([min(1, c.r * k), min(1, c.g * k), min(1, c.b * k)], (t + q) * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }), GLAZE, 0.85, Y1); };
// the wine list: [shape, glass, label, capsule]. What's in which square of the wall: WALL (top row first)
export const WINES = { red: ['claret', 0x1d120e, 0xefe6d0, 0x5a1018], red2: ['hock', 0x22140f, 0xd9c79a, 0x1a1a1c], claret: ['claret', 0x180e0c, 0xf4efe2, 0xa8893c], green: ['claret', 0x33481f, 0xf1eee0, 0xd8d2b0], white: ['hock', 0xb9ae58, 0xf4f0de, 0xd6c98a], pale: ['claret', 0xcfc884, 0xf7f5ea, 0x8fa05a], rose: ['claret', 0xd9786a, 0xf7eee6, 0xd8a9a0], amber: ['hock', 0xcf7a34, 0xf3e6cc, 0xb86a2c], fizz: ['fizz', 0x24301a, 0xf0e6c6, 0xc9a24a], pink: ['fizz', 0xc98a76, 0xf4e9dc, 0xd9a58c] };
export const WALL = [['green', 'red2', 'green', 'pale', 'green', 'claret', 'red2'], ['white', 'green', 'pale', 'rose', 'amber', 'rose', 'white'], ['pink', 'fizz', 'fizz', 'rose', 'fizz', 'fizz', 'green'], ['red', 'red2', 'claret', 'red', 'red2', 'red', 'claret'], ['claret', 'red', 'red2', 'claret', 'red', 'claret', 'red'], ['red2', 'claret', 'red', 'red', 'green', 'red2', 'claret']];
export const SPIRITS = [['tall', 0xdfe9ea, 0xf3f6f4, 0xc8ccd0], ['tall', 0x2f7a42, 0xf2efdc, 0xb01c22], ['dumpy', 0xb5661d, 0xf2e3bd, 0x1c1a18], ['tall', 0xe6ecec, 0x1f4f9c, 0xc8ccd0], ['dumpy', 0x6fb7c9, 0xe9f4f4, 0x2c6f86], ['tall', 0x9c4a14, 0x14110f, 0x14110f], ['dumpy', 0xd8dfd8, 0xb52a2a, 0xd9ae55], ['tall', 0x231a14, 0xe9d9a8, 0xa82020], ['dumpy', 0x8f3a10, 0xe8cf98, 0xd9ae55], ['tall', 0xe9e3b0, 0xf4f2e6, 0xe3b92e]];
// the beer fount: a black column with a round maroon badge (a cream O on it), a chrome tap
export function fount(P, x, y, z, ry) { const q = (g, c, k, at, rot, o) => { const r = rot || [0, 0, 0]; if (r[2]) g.rotateZ(r[2]); if (r[0]) g.rotateX(r[0]); g.translate(...at); g.rotateY(ry); P(g, c, k, [x, y, z], null, o); };
  q(turned([[0, 0], [0.062, 0], [0.064, 0.008], [0.05, 0.018], [0.036, 0.03], [0.034, 0.05], [0, 0.05]], 18), 0xd4d8dc, METAL, [0, 0, 0], null, SIL); q(bev(0.075, 0.26, 0.085, 0.016, 2), BLACK, PAINT, [0, 0.165, 0], null, { gloss: 0.7 }); q(bev(0.084, 0.022, 0.094, 0.008), 0xd4d8dc, METAL, [0, 0.045, 0], null, SIL);
  q(new THREE.CylinderGeometry(0.074, 0.074, 0.026, 28), 0xd4d8dc, METAL, [0, 0.36, 0.0], [PI / 2, 0, 0], SIL); q(new THREE.CylinderGeometry(0.067, 0.067, 0.03, 28), 0x6b1222, PAINT, [0, 0.36, 0.0], [PI / 2, 0, 0], { gloss: 0.7 }); for (const s of [-1, 1]) q(new THREE.TorusGeometry(0.032, 0.0072, 6, 26), 0xf1e6cc, PAINT, [0, 0.36, s * 0.0155], [0, 0, 0], { gloss: 0.5 });
  q(rod([[0, 0.24, 0.04], [0, 0.245, 0.095], [0, 0.225, 0.115], [0, 0.17, 0.118]], 0.0085, 8, 8), 0xd4d8dc, METAL, [0, 0, 0], null, SIL); q(turned([[0, 0], [0.008, 0], [0.009, 0.02], [0.014, 0.05], [0.013, 0.1], [0, 0.108]], 10), BLACK, PAINT, [0, 0.262, 0.066], [0.35, 0, 0], { gloss: 0.7 }); }
// a filter coffee machine: a black body over a hot plate, the glass jug of coffee on it, another keeping warm on top
export function coffeeMachine(P, x, y, z, ry) { const q = (g, c, k, at, o) => { g.translate(...at); g.rotateY(ry); P(g, c, k, [x, y, z], null, o); }, bl = { gloss: 0.5 };
  q(bev(0.2, 0.05, 0.36, 0.01), BLACK, PAINT, [0, 0.03, 0], bl); q(bev(0.2, 0.34, 0.13, 0.012), BLACK, PAINT, [0, 0.22, -0.115], bl); q(bev(0.2, 0.09, 0.33, 0.014), BLACK, PAINT, [0, 0.385, -0.015], bl); q(bev(0.185, 0.006, 0.15, 0.002), 0xc4c8cc, METAL, [0, 0.346, 0.06], SIL); q(turned([[0.055, 0], [0.07, 0.03], [0.07, 0.062], [0, 0.062]].map(([a, b]) => [a, b]), 16), 0x24242a, PAINT, [0, 0.276, 0.06], bl);
  for (const yy of [0.056, 0.432]) q(new THREE.CylinderGeometry(0.066, 0.066, 0.006, 20), 0x2e2e34, METAL, [0, yy, yy < 0.1 ? 0.07 : 0.02], bl); q(bev(0.05, 0.014, 0.004, 0.001), 0xe04a1e, PAINT, [0.05, 0.385, 0.151], bl); q(bev(0.03, 0.018, 0.004, 0.001), 0xd8dce0, PAINT, [-0.05, 0.385, 0.151], bl);
  for (const [yy, zz, full] of [[0.06, 0.07, 0.085], [0.436, 0.02, 0.045]]) { q(turned([[0, 0], [0.058, 0], [0.067, 0.012], [0.07, 0.045], [0.066, full]], 18), 0x2a1309, GLAZE, [0, yy, zz], { gloss: 0.9 }); q(turned([[0, full], [0.066, full]], 18), 0x3c1d0e, GLAZE, [0, yy, zz], { gloss: 0.9 }); q(turned([[0.05, 0.116], [0.054, 0.114], [0.056, 0.13], [0.05, 0.138], [0.02, 0.142], [0, 0.142]], 16), 0x1a1a1e, PAINT, [0, yy, zz], bl); q(rod([[0.058, 0.128, 0], [0.108, 0.13, 0], [0.114, 0.08, 0], [0.072, 0.05, 0]], 0.008, 8, 6), 0x1a1a1e, PAINT, [0, yy, zz], bl); } }
export const jug = () => lathe([[0.066, 0.045], [0.066, 0.08], [0.052, 0.114]], 16);      // (the clear part of the jug above the coffee)
// a little lighthouse, navy and white, that stands on the bar
export function lighthouse(P, x, y, z, h = 0.36) { const s = h / 0.36, B = [0xf2efe6, 0x22324f]; for (let i = 0; i < 6; i++) { const r0 = (0.048 - i * 0.0042) * s, r1 = (0.048 - (i + 1) * 0.0042) * s; P(new THREE.CylinderGeometry(r1, r0, 0.04 * s, 14, 1, true), B[i % 2], PAINT, [x, y + (0.035 + i * 0.04) * s, z]); } P(turned([[0, 0], [0.06 * s, 0], [0.058 * s, 0.012 * s], [0.05 * s, 0.016 * s]], 14), 0x6a5a48, STONE, [x, y, z]); P(turned([[0.022 * s, 0], [0.034 * s, 0.002 * s], [0.034 * s, 0.008 * s], [0.02 * s, 0.009 * s], [0.018 * s, 0.045 * s], [0.027 * s, 0.047 * s], [0.018 * s, 0.062 * s], [0.004 * s, 0.072 * s], [0, 0.086 * s]], 14), B[1], PAINT, [x, y + 0.254 * s, z]); P(new THREE.CylinderGeometry(0.0195 * s, 0.0195 * s, 0.026 * s, 10, 1, true), 0xffe9a8, PAINT, [x, y + 0.28 * s, z]); }

// ================================================================ gilt frames
// an ornate one round a w x h picture or mirror (facing +z, its back on z = 0, centred): a deep scooped moulding, a row of beads inside it, leaves carved on its corners and the middles of its sides
export function giltFrame(put, w, h, f = 0.12, { beads = true, carve = true } = {}) { const W = w + f * 2, H = h + f * 2, G = { gloss: 0.72 }; put(mitre(W, H, [[0, 0], [0, 0.02], [f * 0.1, 0.034], [f * 0.2, 0.05], [f * 0.3, 0.055], [f * 0.4, 0.046], [f * 0.55, 0.028], [f * 0.7, 0.022], [f * 0.76, 0.03], [f * 0.9, 0.033], [f, 0.02], [f, 0.004]]), GILT, METAL, null, null, G);
  if (beads) { const r = f * 0.05, n = (L) => round(L / (r * 3.1)); for (const [L, along, off] of [[w, 0, h / 2], [h, 1, w / 2]]) for (const sd of [-1, 1]) for (let i = 0; i <= n(L); i++) { const t = -L / 2 + L * i / n(L), o = sd * (off + f * 0.16); put(new THREE.OctahedronGeometry(r, 0), GILTL, METAL, [along ? o : t, along ? t : o, 0.034], null, G); } }
  if (!carve) return; const leaf = (a, l, wd, at, c) => { const g = relief(l, wd, 5, 4, (x, y) => { const t = x / l, u = (y / wd - 0.5) * 2; return 0.03 * sin(PI * min(1, t * 1.15 + 0.08)) * max(0, 1 - u * u / max(0.05, sin(PI * min(0.97, t * 0.9 + 0.12)))) + 0.004 * cos(u * 9); }); g.translate(0, -wd / 2, 0); g.rotateZ(a); put(g, c, METAL, at, null, G); };
  const at = f * 0.42; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = sx * (W / 2 - at), y = sy * (H / 2 - at), d = Math.atan2(-sy, -sx); for (const q of [-0.62, 0, 0.62]) leaf(d + q, f * (q ? 1.25 : 0.95), f * 0.5, [x - Math.cos(d) * f * 0.3, y - sin(d) * f * 0.3, 0.036], q ? GILTL : GILT); const k = new THREE.SphereGeometry(f * 0.2, 9, 5, 0, 2 * PI, 0, PI / 2); k.rotateX(PI / 2); put(k, GILTL, METAL, [x, y, 0.045], null, G); }
  for (const [x, y, d] of [[0, H / 2 - at, PI / 2], [0, -H / 2 + at, -PI / 2], [-W / 2 + at, 0, PI], [W / 2 - at, 0, 0]]) { for (const q of [-1.35, 1.35, -0.6, 0.6]) leaf(d + q, f * (abs(q) > 1 ? 1.1 : 0.66), f * 0.4, [x - cos(d) * f * 0.08, y - sin(d) * f * 0.08, 0.034], GILTL); const k = new THREE.SphereGeometry(f * 0.17, 9, 5, 0, 2 * PI, 0, PI / 2); k.rotateX(PI / 2); put(k, GILT, METAL, [x, y, 0.046], null, G); } }
// a raised and fielded panel, painted (facing +z, its bottom left-hand corner at 0, 0): a moulding round it, the middle of it standing out
export const panel = (w, h) => { const g = mitre(w, h, [[0, 0], [0.004, 0.012], [0.014, 0.014], [0.022, 0.006], [0.03, 0.001], [0.062, 0.009]], true); g.translate(w / 2, h / 2, 0); return g; };
// an oak cupboard or drawer front: a frame round a sunk panel, and its knob
export function front(P, w, h, at, ry, { col = OAK, knob = [0, 0], drawer = false } = {}) { const g = mitre(w, h, drawer ? [[0, 0], [0, 0.016], [0.004, 0.02], [0.02, 0.02]] : [[0, 0], [0, 0.016], [0.004, 0.02], [0.055, 0.02], [0.06, 0.012], [0.066, 0.008]], true); g.rotateY(ry); P(g, col, WOOD, at, null, { gloss: 0.4, grain: drawer ? new THREE.Vector3(cos(ry), 0, -sin(ry)) : Y1 }); const k = turned([[0, 0], [0.006, 0], [0.006, 0.008], [0.014, 0.014], [0.013, 0.022], [0, 0.026]], 12); k.rotateX(PI / 2); k.translate(knob[0], knob[1], 0.018); k.rotateY(ry); P(k, 0x6d5836, METAL, at, null, { gloss: 0.7 }); }
export { X1, Y1, Z1, lathe };
