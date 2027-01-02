// The Oysterfleet's restaurant, built off the left of the pub from the hand-drawn plan and made to look like the owner's
// photos of the real one (its things: restObjects.js). The main dining room is a pavilion: eight-sided, a high cream ceiling
// that slopes down to white gothic windows with dark wood blinds all round it; the bar down its right-hand side with split
// slate under a pale stone top and a wall of wine behind it up to the ceiling; white-clothed tables laid for dinner,
// buttoned velvet benches along the windows and back to back down the middle, a candle chandelier here and there. Through
// the wide opening a side room in olive damask and panelling with the long table and the big gilt mirror; a hall to the
// Ladies and the Gents; the kitchen extended up so the restaurant has its own kitchen door next to the bar.
import * as THREE from './three.js';
import { part } from '../geo.js';
import { canvasTex, tileTex, floorWear } from './kit.js';
import { made } from './standin.js';
import { bev, turned, moulding, surfMat, WOOD, FABRIC, LEATHER, METAL, GLAZE, PAINT, STONE } from './surface.js';
import { seeded, extinguisher, callPoint, lightSwitch, socket } from './pubDress.js';
import { looRoll } from './gardenfit.js';
import { pottedPlant } from './outdoor.js';
import { late, breath } from '../breath.js';
import * as O from './restObjects.js';
const { OAK, OAKD, OAKL, WENGE, WENGEL, OLIVE, OLIVED, CREAM, WHITE, GILT, BRASS, BRONZE, LINEN, STEEL, BLACK, Y1, X1 } = O;

const H = 3.0, T = 0.08;
export const REST_H = 4.2;          // the main dining room is taller than the rest of the building
const RH = REST_H;
// ---- the rooms (metres; the pub's restaurant entrance corridor is x -14.4..-9.72, z 2.04..5.16; the pub kitchen x -14.4..-9.72, z -8.88..2.04)
export const REST = {
  main: [[-26.26, -14.45], [-16.88, -14.45], [-13.8, -9.78], [-14.4, -8.88], [-14.4, 2.04], [-14.4, 5.16], [-17.6, 10.24], [-27.38, 10.24], [-29.2, 6.74], [-29.2, -10.9]],
  side: [[-39.0, -8.52], [-29.2, -8.52], [-29.2, 3.24], [-39.0, 3.24]],
  hall: [[-20.38, -14.45], [-16.74, -14.45], [-16.74, -19.72], [-23.94, -19.72], [-20.38, -16.22]],
  ladies: [[-23.94, -21.8], [-20.38, -21.8], [-20.38, -19.72], [-23.94, -19.72]],
  gents: [[-20.38, -23.8], [-16.74, -23.8], [-16.74, -19.72], [-20.38, -19.72]],
  kitchen: [[-16.88, -14.45], [-10.2, -14.45], [-10.2, -8.88], [-14.4, -8.88], [-13.8, -9.78]],
};
export const REST_BOUNDS = { x0: -39.4, z0: -24.2 };
const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const pi = poly[i], pj = poly[j], xi = pi[0], zi = pi[1], xj = pj[0], zj = pj[1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const REST_IN = ['main', 'side', 'hall', 'ladies', 'gents'];
export const inRestaurant = (x, z) => { for (let i = 0; i < REST_IN.length; i++) if (inPoly(REST[REST_IN[i]], x, z)) return true; return false; };      // (nothing made per point)
export const inNewArea = (x, z) => inRestaurant(x, z) || inPoly(REST.kitchen, x, z);

// ---- an edge of a room: where it starts, how long it is, which way it runs, the way into the room
const edgeOf = (poly, i) => { const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  let nx = -uz, nz = ux; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (!inPoly(poly, mx + nx * 0.3, mz + nz * 0.3)) { nx = -nx; nz = -nz; }
  return { ax: a[0], az: a[1], len, ux, uz, nx, nz, ry: Math.atan2(-uz, ux), at: (s, d = 0) => [a[0] + ux * s + nx * d, a[1] + uz * s + nz * d] }; };
// ---- THE WINDOWS, one list for the inside and the outside: [room, edge, how far along it, lights across (62cm each), sill, head, kind]
// gothic: a white frame, the lights' bars crossing in pointed arches in the top half; exit: the glazed fire door (the same
// arches, a push bar inside); frost: the toilets' high obscured ones
const LIGHT = 0.62, WINS = [
  ['main', 0, 1.45, 3, 1.0, 2.6], ['main', 0, 4.35, 3, 1.0, 2.6],                                     // the front
  ['main', 9, 2.3, 4, 1.0, 2.6], ['main', 8, 16.45, 3, 1.0, 2.6],                                     // the front's corner, and round it
  ['main', 8, 1.75, 3, 1.0, 2.6], ['main', 7, 3.0, 2, 1.0, 2.6], ['main', 7, 1.15, 0, 0, 2.35, 'exit'],   // the far corner, with the fire door
  ['main', 6, 8.08, 4, 1.0, 2.6], ['main', 6, 4.89, 4, 1.0, 2.6], ['main', 6, 1.7, 4, 1.0, 2.6],      // the back
  ['main', 5, 3.5, 4, 1.0, 2.6],                                                                     // the corner by the way in
  ['side', 0, 1.75, 3, 1.0, 2.5], ['side', 0, 8.05, 3, 1.0, 2.5], ['side', 2, 3.05, 3, 1.0, 2.5], ['side', 2, 6.75, 3, 1.0, 2.5],
  ['hall', 3, 2.5, 2, 1.0, 2.4],
  ['ladies', 0, 0.56, 0.6, 1.75, 2.35, 'frost'], ['ladies', 0, 1.52, 0.6, 1.75, 2.35, 'frost'], ['gents', 0, 2.23, 1.8, 1.85, 2.4, 'frost'],
];
// every window as it's seen inside: [x, z, nx, nz, width, sillY, headY, kind]: on the wall's line (its middle), n pointing outdoors, the glass's own size
export const REST_WIN = WINS.map(([room, i, s, n, y0, y1, kind = 'gothic']) => { const e = edgeOf(REST[room], i), [x, z] = e.at(s); return [x, z, -e.nx, -e.nz, kind === 'gothic' ? n * LIGHT : kind === 'exit' ? 1.0 : n, y0, y1, kind]; });
// ---- the dining room's ceiling: the underside of the pavilion's roof. From REST_EAVE at the outside walls it slopes up
// over REST_SLOPE metres to flat at REST_H; along the kitchen's wall and the bar's it comes down a little too (SLOPES)
export const REST_EAVE = 2.95, REST_SLOPE = 2.4;
export const REST_OUT = [0, 5, 6, 7, 8, 9];      // (the main room's edges that the slope comes down to)
export const REST_WALL = 3.16;      // how high the outside walls' own boxes go: under the slates, which are 3.2 over these walls (and rise 60cm a metre inwards). Nothing in here may stand above its own ceiling (restCeil): it'd come out through the roof
// (each slope: a spot on the line it starts from, the way it climbs (level, into the room), how high it is there, how much it climbs in a metre.
// The last two: along the kitchen's angled wall, and down the bar's side, where the slates over them (oysterExterior.js) are only
// 3.9 to 4.2 high at the wall: the ceiling stays 20cm under those, or they'd show through it, and the weather would take it for out of doors)
const SLOPES = REST_OUT.map(i => { const e = edgeOf(REST.main, i); return [e.ax + e.nx * 0.08, e.az + e.nz * 0.08, e.nx, e.nz, REST_EAVE, (REST_H - REST_EAVE) / REST_SLOPE]; });
{ const e = edgeOf(REST.main, 1); SLOPES.push([e.ax, e.az, e.nx, e.nz, 3.65, 0.488], [-14.48, 0, -1, 0, 4.0, 0.505]); }
const onSlope = ([ax, az, nx, nz, y, up], x, z) => y + up * ((x - ax) * nx + (z - az) * nz);
export const restCeil = (x, z) => { let y = REST_H; for (const q of SLOPES) y = Math.min(y, onSlope(q, x, z)); return Math.max(REST_EAVE, y); };

// ---- textures
// oak boards, 16cm wide: honey brown, each board its own tone, a fine grain along it, butted ends, a dark line between them
const boardTex = () => canvasTex(512, 512, (g, w, h) => { const r = seeded(1, 1), rows = 8, rh = h / rows;
  for (let j = 0; j < rows; j++) { let x = -r() * 300; while (x < w) { const len = 230 + r() * 210, sh = 0.84 + r() * 0.26, c = [176 * sh, 134 * sh, 92 * sh * (0.94 + r() * 0.1)].map(Math.round), y0 = j * rh; g.fillStyle = `rgb(${c})`; g.fillRect(x, y0, len, rh);
      for (let i = 0; i < 26; i++) { const y = y0 + 2 + r() * (rh - 4), a = r() * 0.16; g.strokeStyle = r() < 0.7 ? `rgba(78,46,20,${a})` : `rgba(226,184,130,${a * 0.8})`; g.lineWidth = 0.6 + r() * 1.2; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y + (r() - 0.5) * 7, x + len * 0.6, y + (r() - 0.5) * 7, x + len, y + (r() - 0.5) * 4); g.stroke(); }
      if (r() < 0.4) { const kx = x + len * r(), ky = y0 + rh * (0.3 + r() * 0.4); for (let q = 4; q > 0; q--) { g.strokeStyle = `rgba(70,38,16,${0.12 + 0.05 * (4 - q)})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(kx, ky, q * 4, q * 1.8, 0, 0, 7); g.stroke(); } }
      g.fillStyle = 'rgba(40,20,8,0.55)'; g.fillRect(x, y0, 1.6, rh); x += len; }
    g.fillStyle = 'rgba(36,18,8,0.6)'; g.fillRect(0, j * rh, w, 1.8); g.fillStyle = 'rgba(255,226,180,0.14)'; g.fillRect(0, j * rh + 1.8, w, 1.2); } });
// the carpet: dark brown plum, a fine scrolling vine all over it a shade or two lighter, the pile in rows
const scrollTex = () => canvasTex(512, 512, (g, w, h) => { const r = seeded(2, 2); g.fillStyle = '#4a3532'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(104,74,74,0.3)' : 'rgba(24,12,14,0.3)'; g.fillRect(r() * w, r() * h, 1.6, 1.6); }
  // (a sprig: a stem that curls in on itself, a smaller one off it the other way, three leaves; drawn nine times round so it meets itself at the edges)
  const line = (x, y, a, n, st, d, k0, k1, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); const at = []; for (let i = 0; i < n; i++) { x += Math.cos(a) * st; y += Math.sin(a) * st; a += d * (k0 + k1 * i); g.lineTo(x, y); at.push([x, y, a]); } g.stroke(); return at; };
  const sprig = (x, y, a, s, d, c) => { const q = line(x, y, a, 24, 1.7 * s, d, 0.03, 0.021, c, 1.9), b = q[4], e = q[2]; line(b[0], b[1], b[2] - d * 0.9, 16, 1.4 * s, -d, 0.08, 0.034, c, 1.7); g.fillStyle = c; for (const [l, o] of [[e, -1.1], [q[11], 1.0], [q[15], -1.2]]) { g.beginPath(); g.ellipse(l[0] + Math.cos(l[2] + o * d) * 4 * s, l[1] + Math.sin(l[2] + o * d) * 4 * s, 5.2 * s, 2.1 * s, l[2] + o * d, 0, 7); g.fill(); } };
  const N = 11, S = w / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + (j % 2) / 2 + 0.25 * r()) * S, y = (j + 0.25 * r()) * S, a = r() * 6.28, d = r() < 0.5 ? 1 : -1, c = ['#674b45', '#6e5048', '#5f4540'][Math.floor(r() * 3)]; for (let o = 0; o < 9; o++) { const ox = x + (o % 3 - 1) * w, oy = y + (Math.floor(o / 3) - 1) * h; if (ox < -60 || ox > w + 60 || oy < -60 || oy > h + 60) continue; sprig(ox, oy, a, 1, d, c); if ((i + j) % 2) sprig(ox, oy, a + 3.14, 0.75, d, c); } }
  for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, y, w, 1); } });
// the paper: olive green, a small close damask in a paler olive, a faint sheen
const damaskTex = () => canvasTex(256, 256, (g, w, h) => { const r = seeded(3, 3); g.fillStyle = '#a1956d'; g.fillRect(0, 0, w, h); const S = 64;
  const leaf = (x, y, a, l, b) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.3, -b, l * 0.8, -b * 0.8, l, 0); g.bezierCurveTo(l * 0.7, b * 0.5, l * 0.3, b * 0.6, 0, 0); g.fill(); g.restore(); };
  for (let j = -1; j <= 4; j++) for (let i = -1; i <= 4; i++) { const x = (i + (j & 1 ? 0.5 : 0)) * S + S / 4, y = j * S + S / 2; g.fillStyle = '#b7ab84'; for (const sd of [-1, 1]) { leaf(x, y + 20, -PI_2 + sd * 0.5, 22, 6 * sd); leaf(x, y + 8, -PI_2 + sd * 0.95, 20, 6 * sd); leaf(x, y - 2, -PI_2 + sd * 0.42, 20, 5 * sd); leaf(x + sd * 3, y + 22, PI_2 - sd * 0.9, 13, 4 * sd); leaf(x + sd * 17, y - 9, -PI_2 + sd * 1.9, 11, 4 * sd); } leaf(x, y - 6, -PI_2, 20, 5); leaf(x, y - 6, -PI_2, 20, -5);
    g.fillStyle = '#c8bd97'; g.beginPath(); g.ellipse(x, y + 8, 2.2, 7, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + S / 2, y + 2, 2.4, 0, 7); g.fill(); for (const [ox, oy] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) { g.beginPath(); g.arc(x + S / 2 + ox, y + 2 + oy, 1.4, 0, 7); g.fill(); } }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(210,202,166,0.1)' : 'rgba(70,64,40,0.1)'; g.fillRect(r() * w, r() * h, 1.4, 1.4); } });
const PI_2 = Math.PI / 2;
// the way out: the green sign, a man running for the door
const exitTex = () => canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#0b7a45'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#fff'; g.fillRect(24, 18, 34, 60); g.fillStyle = '#0b7a45'; g.fillRect(30, 24, 22, 54); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 7;
  g.beginPath(); g.arc(84, 24, 7, 0, 7); g.fill(); for (const p of [[[80, 36], [72, 54]], [[72, 54], [84, 64], [80, 80]], [[72, 54], [58, 66], [48, 62]], [[80, 37], [92, 46], [100, 40]], [[78, 37], [66, 42], [62, 52]]]) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  g.beginPath(); g.moveTo(122, 48); g.lineTo(146, 26); g.lineTo(146, 40); g.lineTo(164, 40); g.lineTo(164, 56); g.lineTo(146, 56); g.lineTo(146, 70); g.fill(); g.font = '700 26px Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('Fire', 176, 36); g.fillText('exit', 176, 62); });

// the toilets' tiles: cream glazed bricks, each with a bevel
const metroTex = () => canvasTex(256, 256, (g, w, h) => { const r = seeded(4, 4), tw = 64, th = 32; g.fillStyle = '#b9b3a4'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += th) for (let x = -tw; x < w; x += tw) { const ox = x + (y / th % 2) * tw / 2, v = Math.round(236 + r() * 12); g.fillStyle = `rgb(${v},${v - 5},${v - 20})`; g.fillRect(ox + 1, y + 1, tw - 2, th - 2); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(ox + 1, y + 1, tw - 2, 2.5); g.fillRect(ox + 1, y + 1, 2.5, th - 2); g.fillStyle = 'rgba(70,60,40,0.16)'; g.fillRect(ox + 1, y + th - 3.5, tw - 2, 2.5); g.fillRect(ox + tw - 3.5, y + 1, 2.5, th - 2); } });

export async function buildRestaurant(k, scene, { chairsAt = [], tables = [] } = {}) {
  let curT = null;      // (the dining table being laid: its chairs are its seats. Run the Pub numbers the tables from these, one number each)
  const P = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => k.parts.push(part(geo, color, pos, rot, scl));
  const R = (x0, z0, x1, z1, h, y, color, opts) => k.box(Math.abs(x1 - x0), h, Math.abs(z1 - z0), (x0 + x1) / 2, y ?? h / 2, (z0 + z1) / 2, color, opts);
  const blk = (x0, z0, x1, z1, y1 = H) => k.blockers.push({ x0, x1, z0, z1, y1 });
  const col = (x0, y0, z0, x1, y1, z1) => k.colliders.push({ min: new THREE.Vector3(Math.min(x0, x1), y0, Math.min(z0, z1)), max: new THREE.Vector3(Math.max(x0, x1), y1, Math.max(z0, z1)) });
  const S = O.placer(k.parts), glow = new O.Glow(), pics = new O.Pictures(), panes = new O.Panes();
  const im = new THREE.Matrix4(), iq = new THREE.Quaternion(), ie = new THREE.Euler(), iv = new THREE.Vector3(), is = new THREE.Vector3();
  const inst = (geo, mat, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0) => k.instance(geo, mat, im.compose(iv.set(x, y, z), iq.setFromEuler(ie.set(rx, ry, 0, 'YXZ')), is.set(sx, sy, sz)));
  const lit = (x, y, z, w = 0.6, reach = 4.5) => (k.bakeLamps = k.bakeLamps || []).push([x, y, z, w, reach]);      // (a light in the baking only: what's shining there is drawn by what it is)
  const tf = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  const shift = (put, x, y, z) => (g, c, kd, at, rot, o) => put(g, c, kd, [x + (at ? at[0] : 0), y + (at ? at[1] : 0), z + (at ? at[2] : 0)], rot, o);
  const SHINE = { gloss: 0.9 }, SATIN = { gloss: 0.4 };

  // ---------------------------------------------------------------- textures and colours
  const BOARD = boardTex(), CARPET = scrollTex(), DAMASK = damaskTex(), METRO = metroTex(), LOOFLOOR = tileTex('#d9d3c6', '#cfc8ba', '#a39c8e', 64), KTILE = tileTex('#ffffff', '#f2f2f2', '#c0c0c0', 32), QUARRY = tileTex('#a04a32', '#94442e', '#6a2e1e', 48);
  const RW = 0xf1e6cf, PAPERED = 0xfff0c6;

  // ---------------------------------------------------------------- floors: cut to any outline, in squares small enough for the lamps' light to fall off across them
  const clip = (p, x, z, nx, nz) => { const out = [], d = (q) => (q[0] - x) * nx + (q[1] - z) * nz; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = d(a), db = d(b); if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };
  const cells = (poly, step, f) => { const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); for (let x = Math.floor(x0 / step) * step; x < x1; x += step) { const c = clip(clip(poly, x, 0, 1, 0), x + step, 0, -1, 0); if (c.length < 3) continue; for (let z = Math.floor(z0 / step) * step; z < z1; z += step) { const q = clip(clip(c, 0, z, 0, 1), 0, z + step, 0, -1); if (q.length > 2) f(q); } } };
  const floorOf = (polys, tex, y, rep, turn = false) => { const g = made(['position', 'normal', 'uv', 'color'], true, () => { const V = [], U = [], I = []; for (const poly of polys) cells(poly, 0.9, (q) => { const i0 = V.length / 3; for (const [x, z] of q) { V.push(x, -z, 0); U.push(turn ? z / rep : x / rep, turn ? x / rep : -z / rep); } let ar = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; ar += a[0] * -b[1] + b[0] * a[1]; } for (let i = 1; i < q.length - 1; i++) I.push(i0, ...(ar > 0 ? [i0 + i, i0 + i + 1] : [i0 + i + 1, i0 + i])); });
      const q = new THREE.BufferGeometry(), n = V.length / 3, N = new Float32Array(V.length), C = new Float32Array(V.length).fill(1); for (let i = 0; i < n; i++) N[i * 3 + 2] = 1; q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); q.setIndex(I); return q; });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; const A = polys.flat(), m = new THREE.Mesh(g, floorWear(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), Math.min(...A.map(p => p[0])), Math.min(...A.map(p => p[1])), Math.max(...A.map(p => p[0])), Math.max(...A.map(p => p[1]))));
    m.rotation.x = -Math.PI / 2; m.position.y = y; (k.bakeMeshes = k.bakeMeshes || []).push(m); scene.add(m); return m; };
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], WALK = -19.5, WEND = 5.7;      // (the boards: the walkway down the bar, from the way in to the toilets' door; the carpet: the rest)
  const east = clip(REST.main, WALK, 0, 1, 0);
  floorOf([clip(east, 0, WEND, 0, -1), rect(-39.1, -8.62, -29.1, 3.34), rect(-24.0, -19.8, -16.7, -14.4)], BOARD, 0.003, 1.28, true);      // (boards in the side room and the hall too)
  floorOf([clip(REST.main, WALK, 0, -1, 0), clip(east, 0, WEND, 0, 1)], CARPET, 0.004, 1.5);
  floorOf([rect(-37.9, -7.45, -30.3, -4.45), rect(-37.9, -0.8, -30.3, 2.2), rect(-19.95, -19.1, -17.15, -14.9)], CARPET, 0.007, 1.5);      // (rugs under the side tables, a runner in the hall)
  for (const [x0, z0, x1, z1] of [[-37.9, -7.45, -30.3, -4.45], [-37.9, -0.8, -30.3, 2.2], [-19.95, -19.1, -17.15, -14.9]]) for (const [a, b, c, d] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) S(new THREE.BoxGeometry(Math.abs(c - a) + 0.03, 0.007, Math.abs(d - b) + 0.03), 0x1f1214, FABRIC, [(a + c) / 2, 0.0045, (b + d) / 2]);      // (their bound edges)
  S(bev(0.045, 0.012, 20.0, 0.004), 0x9c8450, METAL, [WALK, 0.006, -4.3], null, { gloss: 0.6 }); S(bev(4.9, 0.012, 0.045, 0.004), 0x9c8450, METAL, [-17.05, 0.006, WEND], null, { gloss: 0.6 });      // (the strip where they meet)
  floorOf([rect(-24.0, -21.9, -20.3, -19.7), rect(-20.45, -23.9, -16.7, -19.7)], LOOFLOOR, 0.006, 1.2);      // Ladies + Gents
  floorOf([REST.kitchen], QUARRY, 0.004, 0.5);                                   // kitchen extension (red quarry tiles, like the kitchen)

  // ---------------------------------------------------------------- walls: an edge of a room, and its dressing
  // (each edge has a space of its own too: on(depth) puts things on the wall, x along it, y up, z out into the room; X(s): how far along it that is)
  const edge = (poly, i) => { const e = edgeOf(poly, i), f = -e.uz * e.nx + e.ux * e.nz < 0, rz = f ? e.ry + Math.PI : e.ry; return Object.assign(e, { rz, X: (s) => f ? e.len - s : s, on: (d = 0) => { const [x, z] = e.at(f ? e.len : 0, d); return O.placer(k.parts, x, z, rz); } }); };
  const axisX = (e) => Math.abs(e.uz) < 1e-3, axisZ = (e) => Math.abs(e.ux) < 1e-3;
  // a box lying along the edge, from s0 to s1, at depth d0..d0+dd in front of the wall line (towards the room)
  const slab = (e, s0, s1, y0, h, d0, dd, color, tex, tile = 1) => {
    const len = s1 - s0; if (len <= 0.002 || h <= 0.002) return;
    const [cx, cz] = e.at((s0 + s1) / 2, d0 + dd / 2);
    if (axisX(e)) { if (tex) k.texBox(len, h, dd, cx, y0 + h / 2, cz, tex, { tile }); else k.box(len, h, dd, cx, y0 + h / 2, cz, color); }
    else if (axisZ(e)) { if (tex) k.texBox(dd, h, len, cx, y0 + h / 2, cz, tex, { tile }); else k.box(dd, h, len, cx, y0 + h / 2, cz, color); }
    else if (tex) { const m = k.texBox(len, h, dd, cx, y0 + h / 2, cz, tex, { tile }); k.boxRec.pop(); m.rotation.y = e.rz; }
    else k.parts.push(part(new THREE.BoxGeometry(len, h, dd, Math.max(1, Math.ceil(len / 0.9)), Math.max(1, Math.ceil(h / 0.9)), 1), color, [cx, y0 + h / 2, cz], [0, e.rz, 0]));
  };
  // something solid along an edge: one box, or a row of small ones where the wall runs at an angle
  const solidAlong = (e, s0, s1, d0, d1, y0, y1, walk = true, land = true) => { const add = (a, b, c, d) => { const x0 = Math.min(a, c), x1 = Math.max(a, c), z0 = Math.min(b, d), z1 = Math.max(b, d); if (walk) blk(x0, z0, x1, z1, y1); if (land) col(x0, y0, z0, x1, y1, z1); };
    if (axisX(e) || axisZ(e)) return add(...e.at(s0, d0), ...e.at(s1, d1)); const r = 0.11; for (let s = s0 + r; s < s1 - r + 0.15; s += 0.15) for (let d = d0 + r; d < d1 - r + 0.15; d += 0.15) { const [x, z] = e.at(Math.min(s, s1 - r), Math.min(d, d1 - r)); add(x - r * 0.8, z - r * 0.8, x + r * 0.8, z + r * 0.8); } };
  // the wall itself (0.16 thick on the line), with door gaps [s0, s1, top]; top < H leaves a lintel
  // (the walls that hide what's behind them are known by their sizes, walls.js: change one here and tools/walls.mjs has to try it again)
  const wallBox = (e, s0, s1, y0, y1, color, ext0, ext1) => {
    const a = s0 - ext0, b = s1 + ext1, len = b - a, h = y1 - y0, [cx, cz] = e.at((a + b) / 2);
    if (axisX(e)) k.box(len, h, 2 * T, cx, y0 + h / 2, cz, color, { collide: true, block: y0 < 0.5 });
    else if (axisZ(e)) k.box(2 * T, h, len, cx, y0 + h / 2, cz, color, { collide: true, block: y0 < 0.5 });
    else { k.box(len, h, 2 * T, cx, y0 + h / 2, cz, color, { rot: [0, e.ry, 0] }); if (y0 < 0.5) for (let s = a; s <= b + 0.01; s += 0.16) { const [x, z] = e.at(Math.min(s, b)); blk(x - 0.1, z - 0.1, x + 0.1, z + 0.1, y1); } }
  };
  const wall = (e, gaps = [], color = RW, from = 0, to = e.len, TOPH = H) => {
    const gs = gaps.filter(g => g[1] > from && g[0] < to).sort((p, q) => p[0] - q[0]);
    let s = from;
    for (const [g0, g1, top] of gs) { if (g0 > s) wallBox(e, s, g0, 0, TOPH, color, s === 0 ? T : 0, 0); if (top != null && top < TOPH) wallBox(e, g0, g1, top, TOPH, color, 0, 0); s = g1;
      for (const sd of [g0, g1]) { const [x, z] = e.at(sd); if (axisX(e)) k.box(0.05, top ?? H, 2 * T + 0.028, x, (top ?? H) / 2, z, JAMB); else if (axisZ(e)) k.box(2 * T + 0.028, top ?? H, 0.05, x, (top ?? H) / 2, z, JAMB); else k.box(0.05, top ?? H, 2 * T + 0.028, x, (top ?? H) / 2, z, JAMB, { rot: [0, e.ry, 0] }); } }
    if (to > s) wallBox(e, s, to, 0, TOPH, color, s === 0 ? T : 0, to === e.len ? T : 0);
  };
  const JAMB = 0xf4f1e6;
  // the joinery: a skirting, a dado rail, a cornice, an architrave (each a profile run along the wall)
  const SKIRT = [[0, 0], [0.02, 0], [0.02, 0.105], [0.016, 0.118], [0.012, 0.126], [0.012, 0.14], [0, 0.145]], RAIL = [[0, 0], [0.012, 0.002], [0.016, 0.014], [0.03, 0.024], [0.036, 0.036], [0.03, 0.048], [0.014, 0.054], [0, 0.056]], CORN = [[0, 0], [0.012, 0], [0.014, 0.016], [0.026, 0.022], [0.04, 0.046], [0.066, 0.066], [0.072, 0.08], [0.086, 0.084], [0.086, 0.1], [0, 0.1]];
  const run = (e, s0, s1, y, prof, color, d = T, gloss = 0.35) => { if (s1 - s0 < 0.01) return; e.on(d)(moulding(prof, s1 - s0), color, PAINT, [(e.X(s0) + e.X(s1)) / 2, y, 0], null, { gloss, grain: X1 }); };
  const panels = (e, a, b, y0, y1, d, color, want = 0.56) => { const n = Math.max(1, Math.round((b - a) / want)), pw = (b - a) / n, put = e.on(d); if (pw < 0.2) return; for (let i = 0; i < n; i++) put(O.panel(pw - 0.09, y1 - y0), color, PAINT, [Math.min(e.X(a + i * pw), e.X(a + (i + 1) * pw)) + 0.045, y0, 0], null, { gloss: 0.35 }); };
  // (paper up to the ceiling: in strips where that slopes, each to its own height; one piece where it's flat)
  const upTo = (e, s, d) => { const [x, z] = e.at(s, d + 0.03); return Math.min(RH, restCeil(x, z)); };
  const papered = (e, a, b, y0, d, dd, color, tex, tile, high) => { if (!high) return; if (high !== 'ceil') return slab(e, a, b, y0, high - y0, d, dd, color, tex, tile);
    let s = a; while (s < b - 1e-4) { const flat = upTo(e, s + 0.001, d) > RH - 1e-3; let t = s + 0.28; if (flat) while (t < b && upTo(e, t, d) > RH - 1e-3) t += 0.28; t = Math.min(b, b - t < 0.1 ? b : t); slab(e, s, t, y0, Math.max(upTo(e, s, d), upTo(e, t, d)) + (flat ? 0 : 0.012) - y0, d, dd, color, tex, tile); s = t; } };
  // dress a wall face: 'olive' (the damask over olive panels), 'cream' (plain plaster over cream panels), 'tile' (the toilets), 'kitchen'. top: where its ceiling is
  const dress = (e, style, gaps = [], { from = 0, to = e.len, top = H, d = T, corn = [from, to], rail = true } = {}) => {
    const runs = []; let s = from;
    for (const [g0, g1] of gaps.filter(g => g[1] > from && g[0] < to).sort((p, q) => p[0] - q[0])) { if (g0 > s) runs.push([s, g0]); s = Math.max(s, g1); }
    if (to > s) runs.push([s, to]);
    for (const [a, b] of runs) {
      if (style === 'tile') { slab(e, a, b, 0, 1.98, T, 0.012, 0, METRO, 0.6); slab(e, a, b, 1.98, 0.05, T, 0.016, OLIVED); slab(e, a, b, 2.03, top - 2.03, T, 0.006, PAPERED); run(e, a, b, 0, [[0, 0], [0.026, 0], [0.02, 0.012], [0.016, 0.09], [0.013, 0.1], [0, 0.1]], 0xe7e2d4, T + 0.01, 0.8); run(e, a, b, top - 0.1, CORN, WHITE); continue; }
      if (style === 'kitchen') { slab(e, a, b, 0, 1.8, T, 0.012, 0, KTILE, 0.3); slab(e, a + 0.002, b - 0.002, 0, 0.1, T, 0.03, 0x9aa0a8); slab(e, a, b, 1.8, H - 1.8, T, 0.004, 0xf4f4f0); continue; }
      const ol = style === 'olive', pc = ol ? OLIVE : CREAM;
      if (ol) { slab(e, a, b, 0, 0.95, d, 0.01, pc); papered(e, a, b, 0.95, d, 0.004, 0, DAMASK, 0.44, top); } else if (d === T) slab(e, a, b, 0, top, d, 0.006, PAPERED);
      const dd = d + (ol ? 0.01 : d === T ? 0.006 : 0); panels(e, a + 0.02, b - 0.02, 0.22, 0.86, dd, pc, ol ? 0.5 : 0.8); run(e, a, b, 0, SKIRT, ol ? OLIVED : WHITE, dd); if (rail) run(e, a, b, 0.925, RAIL, ol ? 0x99966e : WHITE, dd);
    }
    { const c0 = Math.max(from, corn[0]), c1 = Math.min(to, corn[1]); if (c1 > c0 && (style === 'olive' || style === 'cream')) run(e, c0, c1, (top === 'ceil' ? upTo(e, (c0 + c1) / 2, d) : top) - 0.1, CORN, WHITE, d); }
    // architraves round the doorways
    for (const [g0, g1, dt] of gaps) { if (dt == null || g1 < from || g0 > to) continue; if (style === 'olive') papered(e, g0, g1, dt, d, 0.004, 0, DAMASK, 0.44, top); else if (d === T) slab(e, g0, g1, dt, top - dt, T, 0.006, PAPERED);      // (over it, and its case)
      const A = [[0, 0], [0.016, 0], [0.024, 0.01], [0.022, 0.03], [0.028, 0.06], [0.026, 0.08], [0, 0.08]], put = e.on(d + 0.008), x0 = Math.min(e.X(g0), e.X(g1)), x1 = Math.max(e.X(g0), e.X(g1));
      for (const sd of [-1, 1]) { const g = moulding(A, dt + 0.08); g.rotateZ(sd * Math.PI / 2); put(g, WHITE, PAINT, [sd < 0 ? x0 : x1, (dt + 0.08) / 2, 0], null, { gloss: 0.4, grain: Y1 }); } put(moulding(A, x1 - x0), WHITE, PAINT, [(x0 + x1) / 2, dt, 0], null, { gloss: 0.4, grain: X1 }); }
  };

  // ---------------------------------------------------------------- the windows, set in a lining that stands 9cm in front of the wall
  const LIN = 0.09, D = T + LIN, winsOf = (room, i) => WINS.map((w, j) => ({ room: w[0], i: w[1], s: w[2], w: REST_WIN[j][4], y0: w[4], y1: w[5], kind: REST_WIN[j][7], j })).filter(w => w.room === room && w.i === i).sort((a, b) => a.s - b.s);
  const lining = (e, wins, from, to, hh) => { let s = from; const O0 = 0.03; for (const w of wins) { const a = w.s - w.w / 2 - O0, b = w.s + w.w / 2 + O0; slab(e, s, a, 0, hh, T, LIN, PAPERED); if (w.y0 > 0) slab(e, a, b, 0, w.y0 - O0, T, LIN, PAPERED); slab(e, a, b, w.y1 + O0, hh - w.y1 - O0, T, LIN, PAPERED); s = b; } slab(e, s, to, 0, hh, T, LIN, PAPERED); solidAlong(e, from, to, 0, D, 0, H, true, false); };
  // (how each blind's been left: how far down, how far shut. Most of them down with the slats open, a few shut, a few pulled up)
  const BLINDS = [[0, 0], [1, 0.3], [1, 1.2], [0, 0], [1, 0.25], [1, 1.25], null, [1, 0.3], [0, 0], [1, 1.2], [0, 0], [1, 0.3], [0, 0], [0, 0], [1, 1.2], [0, 0]];
  const winIn = (e, w) => { const put = e.on(T + 0.006), x = e.X(w.s), h = w.y1 - w.y0, [px, pz] = e.at(w.s, T + 0.008), frost = w.kind === 'frost'; panes.add(w.w + 0.02, h + 0.02, [px, w.y0 + h / 2, pz], e.rz, w.j + 1, frost);
    if (frost) { put(O.mitre(w.w + 0.06, h + 0.06, [[0, 0], [0, 0.03], [0.01, 0.036], [0.04, 0.036], [0.046, 0.026], [0.046, 0]]), WHITE, PAINT, [x, w.y0 + h / 2, 0], null, SATIN); const n = Math.round(w.w / 0.6); for (let i = 1; i < n; i++) put(O.cham(0.04, h, 0.034, 0.006), WHITE, PAINT, [x - w.w / 2 + i * w.w / n, w.y0 + h / 2, 0.017], null, SATIN); put(bev(w.w + 0.12, 0.028, 0.07, 0.006), WHITE, PAINT, [x, w.y0 - 0.035, 0.03], null, SATIN); return; }
    O.gothicFrame(put, Math.round(w.w / LIGHT), LIGHT, h, x, w.y0); put(bev(w.w + 0.16, 0.036, 0.15, 0.01), WHITE, PAINT, [x, w.y0 - 0.048, 0.068], null, SATIN); const B = BLINDS[w.j]; if (B) O.blind(put, w.w + 0.03, h + 0.02, B[0], B[1], x, w.y0 - 0.01, 0.078); const [lx, lz] = e.at(w.s, 1.3); lit(lx, 1.9, lz, B && B[0] === 1 && B[1] > 1 ? 0.35 : 0.75, 4.2); };
  // a brass light on a wall, its two shades lit
  const SC = O.sconce(), sconce = (e, s, d = T, y = 1.95) => { const [x, z] = e.at(s, d); inst(SC, surfMat, x, y, z, e.rz); for (const sd of [-1, 1]) { const [lx, lz] = e.at(s + sd * O.SCONCE.x, d + O.SCONCE.z); O.addShade(glow, [lx, y + 0.052, lz]); k.halo(lx, y + 0.1, lz, 0.34, 0xffc476); } const [lx, lz] = e.at(s, d + 0.3); lit(lx, y + 0.15, lz, 0.7, 2.6); };
  // a picture in a gilt frame (which: a piece of the sheet), its middle at height y
  const picture = (e, s, y, which, w, h, f = 0.05, d = T, big = false) => { O.giltFrame(shift(e.on(d + 0.004), e.X(s), y, 0), w, h, f, { beads: big, carve: big }); const [x, z] = e.at(s, d + 0.016); pics.add(O.SHEET[which], w + 0.01, h + 0.01, [x, y, z], e.rz); };

  // ---- the main dining room
  const M = REST.main, me = M.map((_, i) => edge(M, i));
  // 0 top (the front: windows, the door to the toilets), 1 angled (kitchen door), 2 short wall by the kitchen, 3 behind the bar (the kitchen's own wall),
  // 4 open to the entrance corridor, 5 angled (a window), 6 bottom (windows), 7 angled (the fire door), 8 left (opening to the side room, a window each end), 9 angled (a window)
  const HALLDOOR = [7.6, 9.1, 2.45], KDOOR = [2.86, 3.86, 2.2], SIDEOPEN = [6.44, 11.48, 2.6];
  if (late()) await breath(); for (const [i, g] of [[0, [HALLDOOR]], [1, [KDOOR]], [2, []], [5, []], [6, []], [7, []], [8, [SIDEOPEN]], [9, []]]) wall(me[i], g, RW, 0, me[i].len, REST_WALL);
  // the pub's walls only go to 3m: carry the kitchen wall behind the bar, and the wall over the way in, up to the high ceiling
  if (late()) await breath(); R(-14.48, -8.88, -14.32, 0.44, 1.0, 3.5, RW); for (let z = 0.44; z < 5.1; z += 0.4) { const b = Math.min(5.2, z + 0.4), y = Math.max(restCeil(-14.55, z), restCeil(-14.55, b)) + 0.012, e = z < 2 ? -14.48 : -14.55; if (y > H + 0.01) R(e, z, e === -14.48 ? -14.32 : -14.25, b, y - H, (H + y) / 2, RW); }      // (stepped down with the slope at the way-in end)
  const over = edge([[-14.5, 5.16], [-14.5, 2.04], [-15.5, 2.04], [-15.5, 5.16]], 0);      // (edge 3: the nook by the kitchen door, then behind the bar)
  if (late()) await breath(); dress(me[0], 'olive', [HALLDOOR], { from: 5.96, top: REST_EAVE }); dress(me[1], 'olive', [KDOOR], { top: 'ceil', corn: [1.72, 9] }); dress(me[2], 'olive', [], { top: 'ceil', corn: [0, 0] }); dress(me[3], 'olive', [], { to: 1.26, top: 'ceil' });
  if (late()) await breath(); dress(me[8], 'cream', [SIDEOPEN], { from: 3.44, to: 15.3, top: REST_EAVE }); papered(over, 0, 3.12, 2.43, 0.065, 0.004, 0, DAMASK, 0.44, 'ceil');
  for (const [i, o] of [[0, { to: 5.96 }], [5, { from: 0.16 }], [6, {}], [7, {}], [9, {}], [8, { to: 3.44 }], [8, { from: 15.3 }]]) { if (late()) await breath(); const e = me[i], a = o.from || 0, b = o.to ?? e.len, ws = winsOf('main', i).filter(w => w.s > a && w.s < b); lining(e, ws, a, b, REST_EAVE + 0.06); dress(e, 'cream', ws.filter(w => w.y0 < 0.5).map(w => [w.s - w.w / 2 - 0.03, w.s + w.w / 2 + 0.03]), { from: a, to: b, top: REST_EAVE, d: D, rail: false }); for (const w of ws) { if (late()) await breath(); if (w.kind !== 'exit') winIn(e, w); } }
  { const x = -14.4, z = -8.88; R(x - 0.13, z - 0.11, x + 0.05, z + 0.12, 0.95, 0.475, OLIVE); k.texBox(0.178, 3.99 - 0.95, 0.226, x - 0.04, (3.99 + 0.95) / 2, z + 0.005, DAMASK, { tile: 0.44 }); R(x - 0.145, z - 0.125, x + 0.05, z + 0.12, 0.05, 0.95, 0x99966e); R(x - 0.145, z - 0.125, x + 0.05, z + 0.12, 0.13, 0.065, OLIVED); }
  // the bar's end wall (closing off behind the bar at the top): damask outside, plain inside, an oiled oak post on its end
  { const e1 = edge([[-17.58, -7.54], [-14.4, -7.54], [-14.4, -9.0], [-17.58, -9.0]], 0), e2 = edge([[-14.4, -7.54], [-17.58, -7.54], [-17.58, -6.0], [-14.4, -6.0]], 0); wall(e1, [], RW, 0, e1.len, 4.0); slab(e1, 0, 2.7, 4.0, RH - 4.0, -T, 2 * T, RW); dress(e1, 'olive', [], { top: 'ceil', corn: [0, 2.68] }); papered(e2, 0, e2.len, 0, T, 0.006, PAPERED, null, 1, 'ceil'); run(e2, 0.5, e2.len, RH - 0.1, CORN, WHITE);
    S(bev(0.05, RH, 0.2, 0.008), WHITE, PAINT, [-17.68, RH / 2, -7.54], null, SATIN); picture(e1, 1.55, 1.75, 'boats', 0.75, 0.54, 0.06); }

  // ---- the ceiling: flat over the middle of the room, sloping down to the windows (cream, a little darker towards the walls and the corners, lighter over the lamps)
  const CH = [[-24.4, -9.3], [-20.6, -9.3], [-23.4, -5.6], [-24.3, 1.4], [-22.3, 5.9]];      // (where the chandeliers hang)
  { const under = (p, a, b) => { const g = [b[2] * b[5] - a[2] * a[5], b[3] * b[5] - a[3] * a[5]], l = g[0] * g[0] + g[1] * g[1], c = onSlope(b, 0, 0) - onSlope(a, 0, 0); return l < 1e-9 ? p : clip(p, -c * g[0] / l, -c * g[1] / l, g[0], g[1]); }, FLAT = [0, 0, 0, 0, RH, 0];      // (the part of p where a's under b)
    const near = (x, z) => { let l = 0; for (const [cx, cz] of CH) { const q = Math.hypot(x - cx, z - cz); l += Math.exp(-q * q / 2.6); } return Math.min(1, l) * 0.13 + 0.05 * Math.exp(-((x + 16.9) ** 2) / 2.4) * (z > -7.6 && z < 1.6 ? 1 : 0); };
    // (k: how light this side of it is, towards the windows or away from them; t: how far down its slope)
    const put = (p, k) => glow.add(() => { const Q = []; cells(p, 0.8, (c) => { for (let i = 1; i < c.length - 1; i++) { const t = [c[0], c[i], c[i + 1]], ar = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]); if (Math.abs(ar) < 1e-6) continue; if (ar < 0) t.reverse(); for (const [x, z] of t) Q.push(x, restCeil(x, z), z); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.computeVertexNormals(); return g; },
      (x, y, z) => { const t = (RH - y) / (RH - REST_EAVE), q = k - 0.09 * t * t + near(x, z); return [q, 0.87 * q, 0.62 * q]; });
    let fl = M; for (const q of SLOPES) fl = under(fl, FLAT, q); put(fl, 0.6);
    for (const q of SLOPES) { let p = under(M, q, FLAT); for (const o of SLOPES) if (o !== q) p = under(p, q, o); if (p.length > 2) put(p, 0.5 + 0.07 * (q[2] * 0.8 + q[3] * 0.6)); } }
  // what's in it: the air-con's square grilles and small round vents, a smoke alarm
  const grille = (x, z, w = 0.58, y = RH) => { const fr = O.mitre(w, w, [[0, 0], [0, 0.012], [0.01, 0.018], [0.05, 0.018], [0.058, 0.004]]); fr.rotateX(Math.PI / 2); S(fr, 0xece5d4, PAINT, [x, y, z]); S(new THREE.BoxGeometry(w - 0.1, 0.004, w - 0.1), 0x37332d, PAINT, [x, y - 0.002, z]);
    for (let i = 0; i < 4; i++) { const q = w - 0.15 - i * 0.1, g = O.mitre(q, q, [[0, 0.004], [0.026, 0.017], [0.03, 0.015], [0.012, 0.004]]); g.rotateX(Math.PI / 2); S(g, 0xddd6c5, PAINT, [x, y, z]); } S(bev(w - 0.5, 0.01, w - 0.5, 0.003), 0xddd6c5, PAINT, [x, y - 0.012, z]); };      // (four rings of blades round a square)
  for (const [x, z] of [[-18.3, -6.0], [-18.3, -0.9], [-22.2, -2.3], [-25.6, -3.4], [-22.0, -7.2], [-25.9, 3.6]]) grille(x, z);
  for (const [x, z] of [[-19.8, -3.4], [-24.6, -1.2], [-19.9, 1.3], [-22.6, -10.9]]) S(turned([[0, 0], [0.03, 0], [0.034, -0.006], [0.05, -0.006], [0.054, -0.012], [0.075, -0.01], [0.085, 0]].reverse(), 18), 0xe8e2d2, PAINT, [x, RH, z]);
  for (const [x, z] of [[-21.2, -4.1], [-25.0, 0.4]]) { S(turned([[0, -0.042], [0.03, -0.04], [0.048, -0.026], [0.052, 0]], 18), 0xf3f0e6, PAINT, [x, RH, z]); }

  // ---- the side room (through the wide opening on the left): damask over olive panels all round, white windows
  const SD = REST.side, se = SD.map((_, i) => edge(SD, i)), OPENS = [[6.74 + 8.52 - SIDEOPEN[1], 6.74 + 8.52 - SIDEOPEN[0], SIDEOPEN[2]]];
  wall(se[0]); wall(se[2]); wall(se[3]);
  if (late()) await breath(); dress(se[1], 'olive', OPENS); dress(se[3], 'olive');      // (se[1]'s gap is the grand opening where the main room's wall has it: se[1] runs the other way, from z -8.52, me[8] from z 6.74)
  // (a window let into a papered wall: a white case round it instead of a lining)
  const cased = (e, room, i) => { const ws = winsOf(room, i), gaps = ws.map(w => [w.s - w.w / 2 - 0.03, w.s + w.w / 2 + 0.03]); dress(e, 'olive', []); for (const w of ws) { winIn(e, w); const put = e.on(T + 0.004), h = w.y1 - w.y0; put(O.mitre(w.w + 0.22, h + 0.22, [[0, 0], [0, 0.1], [0.012, 0.11], [0.07, 0.11], [0.08, 0.1], [0.082, 0.0]]), WHITE, PAINT, [e.X(w.s), w.y0 + h / 2, 0], null, SATIN); } return gaps; };
  if (late()) await breath(); cased(se[0], 'side', 0); if (late()) await breath(); cased(se[2], 'side', 2);
  // the opening between them: a white case, panelled inside
  for (const [e, a, b] of [[me[8], SIDEOPEN[0], SIDEOPEN[1]], [se[1], OPENS[0][0], OPENS[0][1]]]) for (const s of [a, b]) { const put = e.on(T + 0.006), out = s === a ? -1 : 1, x = e.X(s + out * 0.13); put(bev(0.2, 2.72, 0.03, 0.006), WHITE, PAINT, [x, 1.36, 0.013], null, SATIN); put(bev(0.23, 0.2, 0.045, 0.006), WHITE, PAINT, [x, 0.1, 0.02], null, SATIN); put(bev(0.24, 0.06, 0.06, 0.008), WHITE, PAINT, [x, 2.68, 0.026], null, SATIN); const pn = O.panel(0.12, 2.2); pn.translate(-0.06, 0, 0); put(pn, WHITE, PAINT, [x, 0.34, 0.028], null, SATIN); }
  for (const [e, a, b] of [[me[8], ...SIDEOPEN], [se[1], ...OPENS[0]]]) { e.on(T + 0.006)(moulding([[0, 0], [0.03, 0], [0.036, 0.02], [0.03, 0.05], [0.03, 0.15], [0.045, 0.17], [0.07, 0.2], [0.07, 0.22], [0, 0.22]], b - a + 0.56), WHITE, PAINT, [(e.X(a) + e.X(b)) / 2, 2.6, 0], null, { gloss: 0.4, grain: X1 }); }

  // ---- the hall, the Ladies and the Gents
  const HL = REST.hall, he = HL.map((_, i) => edge(HL, i));
  const GENTSDOOR = [0.72, 1.62, 2.15], LADIESDOOR = [4.2, 5.1, 2.15];
  wall(he[1]); wall(he[2], [GENTSDOOR, LADIESDOOR]); wall(he[3]); wall(he[4]);
  if (late()) await breath(); dress(he[0], 'olive', [[1.72, 3.22, 2.45]]); dress(he[1], 'olive'); dress(he[2], 'olive', [GENTSDOOR, LADIESDOOR]); cased(he[3], 'hall', 3); dress(he[4], 'olive');
  k.box(0.09, 0.95, 0.16, -23.6, 0.475, -19.625, OLIVE); k.texBox(0.085, H - 0.95, 0.155, -23.6, (H + 0.95) / 2, -19.625, DAMASK, { tile: 0.44 });      // (the sharp corner by the Ladies, boxed in)
  const LD = REST.ladies, le = LD.map((_, i) => edge(LD, i)), GT = REST.gents, ge = GT.map((_, i) => edge(GT, i));
  wall(le[0]); wall(le[3]); wall(ge[0]); wall(ge[1]); wall(ge[3]);
  if (late()) await breath(); dress(le[0], 'tile'); dress(le[1], 'tile'); dress(le[2], 'tile', [[0.56, 1.46, 2.15]]); dress(le[3], 'tile');
  if (late()) await breath(); dress(ge[0], 'tile'); dress(ge[1], 'tile'); dress(ge[2], 'tile', [[0.72, 1.62, 2.15]]); dress(ge[3], 'tile');
  for (const w of winsOf('ladies', 0)) winIn(le[0], w); for (const w of winsOf('gents', 0)) winIn(ge[0], w);

  // ---- the kitchen extension
  const KX = REST.kitchen, ke = KX.map((_, i) => edge(KX, i));
  wall(ke[0]); wall(ke[1], [], RW, 2.21, ke[1].len);
  const KDOOR_K = [ke[4].len - KDOOR[1], ke[4].len - KDOOR[0], 2.2];
  if (late()) await breath(); dress(ke[0], 'kitchen'); dress(ke[1], 'kitchen'); dress(ke[2], 'kitchen', [[0.77, 1.92, 2.2]]); dress(ke[3], 'kitchen'); dress(ke[4], 'kitchen', [KDOOR_K]);

  // ---------------------------------------------------------------- chairs, tables, benches, what's on them
  // (one of each is built and every other's a copy of it, drawn together: a hundred chairs in three shapes' memory)
  const CHAIRS = [O.chairShape(OAK), O.chairShape(OAKL), O.chairShape(OAK, 'leather')]; let cn = 0;
  const chair = (x, z, ry, kind = null) => { const r = seeded(x, z, 5), t = (r() - 0.5) * 0.12; inst(CHAIRS[kind ?? (cn++ % 3 ? 0 : 1)], surfMat, x, 0, z, ry + t);
    k.blockers.push({ x0: x - 0.24, x1: x + 0.24, z0: z - 0.24, z1: z + 0.24, y1: 0.5, pad: 0.2 }); chairsAt.push([x, z, ry]); if (k.seats) k.seats.push({ x, z, yaw: ry + Math.PI, h: 0.5 }); if (curT) curT.seats.push([x, z]); };
  if (late()) await breath();
  const VASE = O.lathe([[0, 0.006], [0.045, 0.003], [0.047, 0.02], [0.05, 0.2], [0.06, 0.26]], 16);
  const SETB = O.setting(), SETW = O.setting(0xf3f1ea), WG = O.wineGlass(), TB = O.tumbler(), MID = O.middle(), DAFF = O.daffodils(5), WHITES = O.daffodils(9, true), spawnsOn = [], TY = 0.77;
  const wine = (x, y, z, ry = 0) => inst(WG, O.glassMat, x, y, z, ry);
  // a laid place: (px, pz) where the plate would go, (fx, fz) the way the diner faces
  const setting = (px, pz, fx, fz, y, set = SETB) => { const ry = Math.atan2(-fx, -fz); inst(set, surfMat, px, y, pz, ry); const [gx, gz] = tf(px, pz, ry, 0.15, -0.155); wine(gx, y, gz); col(gx - 0.038, y, gz - 0.038, gx + 0.038, y + 0.19, gz + 0.038); };      // (the glasses solid: food spots kept off them, food knocks against them)
  // the middle of a table: the lamp, the mills, its number's card (the number: when they're all laid, below); what it's solid as
  const CARDS = [], middle = (x, z, ry, y = TY) => { inst(MID, surfMat, x, y, z, ry); CARDS.push([curT, x, z, ry, y]); k.pool(x, y, z, 0.75, 0xffd9a0); k.halo(x, y + 0.2, z, 0.16, 0xffdca0); col(x - 0.05, y, z - 0.05, x + 0.05, y + 0.29, z + 0.05); const [mx, mz] = tf(x, z, ry, 0.11, 0.01); col(mx - 0.04, y, mz - 0.05, mx + 0.04, y + 0.125, mz + 0.05); };
  const TOPS = new Map(), clothed = (w, d, ry, x, z, drop = 0.5) => { const key = w + ',' + d, lay = (p) => { p(O.cloth(w, d, drop, w * 7 + d), LINEN, FABRIC, [0, TY, 0], null, { gloss: 0.03 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) p(O.cham(0.062, TY - 0.03, 0.062, 0.008, 0.85), OAKD, WOOD, [sx * (w / 2 - 0.07), (TY - 0.03) / 2, sz * (d / 2 - 0.07)], null, { gloss: 0.4, grain: Y1 }); }; if (w > 2) return lay(O.placer(k.parts, x, z, ry)); if (!TOPS.has(key)) TOPS.set(key, O.thing(lay)); inst(TOPS.get(key), surfMat, x, 0, z, ry); };
  // a bare oak table: a thick top with its edges rounded, rails under it, four square legs; paper mats at its places
  const oakTable = (x, z, w, d, ry) => { const p = O.placer(k.parts, x, z, ry); p(bev(w, 0.036, d, 0.008, 2), OAK, WOOD, [0, TY - 0.018, 0], null, { gloss: 0.5, grain: w >= d ? X1 : O.Z1 }); for (const sz of [-1, 1]) p(bev(w - 0.16, 0.085, 0.024, 0.004), OAKD, WOOD, [0, TY - 0.08, sz * (d / 2 - 0.06)]); for (const sx of [-1, 1]) { p(bev(0.024, 0.085, d - 0.16, 0.004), OAKD, WOOD, [sx * (w / 2 - 0.06), TY - 0.08, 0]); for (const sz of [-1, 1]) p(O.cham(0.07, TY - 0.036, 0.07, 0.009, 0.82), OAK, WOOD, [sx * (w / 2 - 0.055), (TY - 0.036) / 2, sz * (d / 2 - 0.055)], null, { gloss: 0.45, grain: Y1 }); } };
  // what a table's solid as: the top for food to land on, the lot for feet (one turned at an angle: a row of boxes along it)
  const solidTable = (x, z, w, d, ry) => { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), hx = c * w / 2 + s * d / 2, hz = s * w / 2 + c * d / 2;
    if (c < 1e-6 || s < 1e-6) { col(x - hx, TY - 0.05, z - hz, x + hx, TY, z + hz); k.blockers.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, y1: TY }); return; }
    const h = Math.min(w, d) / 2 / (c + s), span = Math.abs(w - d) / 2, n = Math.max(1, Math.ceil(2 * span / (h * 0.4)) + 1);      // (close together: their corners leave notches along the edges)
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : -span + 2 * span * i / (n - 1), [qx, qz] = tf(x, z, ry, w >= d ? t : 0, w >= d ? 0 : t); col(qx - h, TY - 0.05, qz - h, qx + h, TY, qz + h); }
    const Lg = Math.max(w, d), m = Math.max(2, Math.ceil(Lg / 0.25)), seg = Lg / m, sw = w >= d ? seg : w, sdp = w >= d ? d : seg, bx = c * sw / 2 + s * sdp / 2, bz = s * sw / 2 + c * sdp / 2;
    for (let i = 0; i < m; i++) { const t = -Lg / 2 + (i + 0.5) * seg, [qx, qz] = tf(x, z, ry, w >= d ? t : 0, w >= d ? 0 : t); k.blockers.push({ x0: qx - bx, x1: qx + bx, z0: qz - bz, z1: qz + bz, y1: TY }); } };
  const foodAt = (x, z, ry, spots) => spawnsOn.push(...spots.map(([a, b]) => tf(x, z, ry, a, b)));
  // a table. places: [along it, which side (1: +z, -1: -z, 2 / -2: its ends), what's there to sit on: a chair (0..2: which) or a bench ('b')]. o: bare oak, white napkins
  const table = (x, z, w, d, ry, places, { oak = false, white = false, mids = [0], spots = null } = {}) => {
    curT = { x, z, seats: [] }; tables.push(curT); if (oak) oakTable(x, z, w, d, ry); else clothed(w, d, ry, x, z); solidTable(x, z, w, d, ry);
    for (const [t, sd, on] of places) { const end = Math.abs(sd) === 2, s = Math.sign(sd), lx = end ? s * (w / 2) : t, lz = end ? 0 : s * (d / 2), ox = end ? s : 0, oz = end ? 0 : s, [fx, fz] = tf(0, 0, ry, -ox, -oz), [px, pz] = tf(x, z, ry, lx - ox * 0.135, lz - oz * 0.135);
      setting(px, pz, fx, fz, oak ? TY + 0.0015 : TY, white ? SETW : SETB); if (oak) { const m = new THREE.BoxGeometry(0.42, 0.0014, 0.27); S(m, 0xf4f0ea, FABRIC, [px, TY + 0.0008, pz], [0, Math.atan2(-fx, -fz), 0]); }
      if (on === 'b') { const [cx, cz] = tf(x, z, ry, lx + ox * 0.22, lz + oz * 0.22); k.seats.push({ x: cx, z: cz, yaw: Math.atan2(fx, fz), h: O.BENCH.h }); } else { const [cx, cz] = tf(x, z, ry, lx + ox * 0.3, lz + oz * 0.3), [bx, bz] = tf(0, 0, ry, ox, oz); chair(cx, cz, Math.atan2(bx, bz), on); } }
    for (const m of mids) { const [mx, mz] = tf(x, z, ry, m, 0); if (oak) { inst(DAFF, surfMat, mx, TY, mz, m * 3); inst(TB, O.glassMat, mx, TY, mz); col(mx - 0.04, TY, mz - 0.04, mx + 0.04, TY + 0.22, mz + 0.04); const [c0, c1] = tf(mx, mz, ry, 0.0, 0.02); CARDS.push([curT, c0, c1, ry, TY, true]); } else middle(mx, mz, ry); }
    foodAt(x, z, ry, spots || (w < 1 ? [[0.24, 0.02]] : [[w / 2 - 0.17, 0], [-w / 2 + 0.17, 0]])); };
  const two = (x, z, ry, ends = [[0, 1, null], [0, -1, 'b']], o) => table(x, z, 0.8, 0.8, ry, ends, o);
  const ROUND = O.thing(p => { p(O.roundCloth(0.8, 0.52), LINEN, FABRIC, [0, TY, 0], null, { gloss: 0.03 }); p(turned([[0, 0], [0.3, 0], [0.3, 0.025], [0.08, 0.06], [0.05, 0.12], [0.05, TY - 0.03]], 16), OAKD, WOOD); });
  const roundTable = (x, z, n, a0) => { const r = 0.8; curT = { x, z, seats: [] }; tables.push(curT); inst(ROUND, surfMat, x, 0, z, x); col(x - r * 0.69, TY - 0.05, z - r * 0.69, x + r * 0.69, TY, z + r * 0.69); k.blockers.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, y1: TY });      // (a square inside the round top)
    for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a); chair(x + sx * (r + 0.3), z + sz * (r + 0.3), a, i % 2 ? 2 : 0); setting(x + sx * (r - 0.145), z + sz * (r - 0.145), -sx, -sz, TY); }
    middle(x, z, a0); for (let i = 0; i < 3; i++) { const a = a0 + 0.52 + i * 2.1; spawnsOn.push([x + Math.sin(a) * 0.36, z + Math.cos(a) * 0.36]); } };
  // a run of buttoned benches from (x0, z0) to (x1, z1), your back to the left of the way it runs; ends: which are closed with a side
  const BN = O.bench(), BE = O.benchEnd(), benches = (x0, z0, x1, z1, ends = [1, 1]) => { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, ry = Math.atan2(-uz, ux), nx = -uz, nz = ux, n = Math.round(L / O.BENCH.L), l = L / n, d = O.BENCH.d;      // (facing (-uz, ux))
    for (let i = 0; i < n; i++) inst(BN, surfMat, x0 + ux * (i + 0.5) * l, 0, z0 + uz * (i + 0.5) * l, ry, l / O.BENCH.L);
    for (const [e, x, z, s] of [[ends[0], x0, z0, -1], [ends[1], x1, z1, 1]]) if (e) inst(BE, surfMat, x + ux * s * 0.02, 0, z + uz * s * 0.02, ry);
    const box = (a0, a1, d0, d1, y0, y1, w) => { const X = [x0 + ux * a0 + nx * d0, x0 + ux * a1 + nx * d1], Z = [z0 + uz * a0 + nz * d0, z0 + uz * a1 + nz * d1]; if (w) blk(Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z), y1); else col(X[0], y0, Z[0], X[1], y1, Z[1]); };
    if (Math.abs(ux) < 1e-3 || Math.abs(uz) < 1e-3) { box(-0.045, L + 0.045, 0, d, 0, 0.5, true); box(0, L, 0, d, 0.3, 0.46); box(0, L, 0, 0.12, 0.4, 1.03); return; }
    for (let a = 0.12; a < L - 0.04; a += 0.16) for (let q = 0.12; q < d; q += 0.17) { const x = x0 + ux * a + nx * q, z = z0 + uz * a + nz * q; blk(x - 0.11, z - 0.11, x + 0.11, z + 0.11, 0.5); col(x - 0.11, 0.3, z - 0.11, x + 0.11, q < 0.2 ? 1.0 : 0.46, z + 0.11); } };
  // (one along a wall: from s0 to s1 on it)
  const wallBench = (e, s0, s1, d = D) => { const a = e.at(s0, d + 0.008), b = e.at(s1, d + 0.008), f = e.rz === e.ry; benches(...(f ? a : b), ...(f ? b : a)); };
  const atWall = (e, s, d) => [...e.at(s, D + d), e.rz];      // (a table in front of one: where, and which way round)

  // ---- the dining room, as the real one: round tables of six, the long one, tables for two and four along the benches, the
  // double-sided run down the middle, bare oak ones near the bar. (At least 90cm to walk in between everything: tests/places)
  const bt = O.BENCH.d + 0.33;      // (how far a bench's table stands from the wall)
  if (late()) await breath(); wallBench(me[0], 1.3, 5.5); for (const s of [2.05, 3.5, 4.95]) two(...atWall(me[0], s, bt));                                  // the front windows
  if (late()) await breath(); wallBench(me[9], 0.55, 4.05); for (const s of [1.35, 3.2]) two(...atWall(me[9], s, bt));                                      // the front corner
  if (late()) await breath(); { const e = me[8], d = T + 0.006; wallBench(e, 11.95, 14.95, d); for (const s of [12.7, 14.2]) { const [x, z] = e.at(s, d + bt); two(x, z, e.rz); } }      // along the left wall, by the opening
  if (late()) await breath(); roundTable(-24.4, -9.3, 6, 0.3); roundTable(-20.7, -9.4, 6, 0.1);
  if (late()) await breath(); table(-23.4, -5.7, 3.5, 1.0, 0, [...[-1.36, -0.68, 0, 0.68, 1.36].flatMap(t => [[t, 1, null], [t, -1, null]]), [0, 2, 2], [0, -2, 2]], { mids: [-1.02, 0, 1.02], spots: [[-0.5, 0], [0.5, 0], [-1.45, 0], [1.45, 0]] });      // the long table of twelve
  if (late()) await breath(); for (const [x0, dir] of [[-24.26, 1], [-24.34, -1]]) { if (dir > 0) benches(x0, 3.4, x0, -0.8); else benches(x0, -0.8, x0, 3.4); for (const z of [-0.1, 1.3, 2.7]) two(x0 + dir * bt, z, dir > 0 ? Math.PI / 2 : -Math.PI / 2); }      // the double-sided run
  S(bev(0.24, 0.05, 4.24, 0.02, 2), 0x93622c, FABRIC, [-24.3, O.BENCH.top - 0.006, 1.3], null, { gloss: 0.14 });
  if (late()) await breath(); roundTable(-24.2, 6.0, 6, 0.5); roundTable(-20.4, 6.0, 6, 0.2);
  if (late()) await breath(); for (const [z, n] of [[0.25, 2], [2.35, 2], [-2.9, 1]]) table(-20.3, z, n > 1 ? 1.25 : 0.8, 0.8, Math.PI / 2, n > 1 ? [[-0.3, 1, null], [0.3, 1, null], [-0.3, -1, null], [0.3, -1, null]] : [[0, 1, null], [0, -1, null]], { oak: true, spots: [[n > 1 ? 0.45 : 0.3, 0.0], [n > 1 ? -0.45 : -0.3, 0.0]] });      // bare oak, by the bar
  if (late()) await breath(); wallBench(me[6], 0.75, 8.3); for (const s of [1.45, 3.5, 5.55, 7.6]) { const [x, z, ry] = atWall(me[6], s, bt); table(x, z, 1.25, 0.8, ry, [[-0.3, 1, null], [0.3, 1, null], [-0.3, -1, 'b'], [0.3, -1, 'b']]); }      // the back windows
  if (late()) await breath(); wallBench(me[5], 2.25, 4.85); { const [x, z, ry] = atWall(me[5], 3.55, bt); table(x, z, 1.25, 0.8, ry, [[-0.3, 1, null], [0.3, 1, null], [-0.3, -1, 'b'], [0.3, -1, 'b']]); }      // the corner by the way in
  if (late()) await breath(); wallBench(me[8], 0.45, 3.05); for (const s of [1.05, 2.45]) two(...atWall(me[8], s, bt));                                     // the left-hand window at the back

  // ---- the side room: the long table up the middle to the mirror, smaller ones either side
  if (late()) await breath(); { const n = 8, xs = Array.from({ length: n }, (_, i) => (i + 0.5) / n * 6.0 - 3.0); table(-34.1, -2.64, 6.2, 1.0, 0, [...xs.flatMap(t => [[t, 1, null], [t, -1, null]]), [0, 2, null], [0, -2, null]], { white: true, mids: [-2.25, 0.0, 2.25], spots: [[-1.1, 0], [1.1, 0], [-2.8, 0], [2.8, 0]] });
    for (const t of [-1.5, -0.75, 0.75, 1.5]) { const x = -34.1 + t; S(turned([[0, 0], [0.033, 0], [0.036, 0.004], [0.036, 0.078], [0.033, 0.082], [0.03, 0.07], [0, 0.05]], 16), 0xd98324, GLAZE, [x, TY, -2.62], null, SHINE); O.addFlame(glow, [x, TY + 0.05, -2.62]); k.halo(x, TY + 0.08, -2.62, 0.2, 0xffb050); } }
  for (const x of [-36.3, -31.95]) for (const z of [-5.95, 0.7]) { if (late()) await breath(); table(x, z, 1.7, 0.95, 0, [[-0.42, 1, null], [0.42, 1, null], [-0.42, -1, null], [0.42, -1, null], [0, 2, null], [0, -2, null]], { white: true, spots: [[-0.4, 0], [0.4, 0]] }); }
  curT = null;
  // every table's number, on both sides of its card: numbered as Run the Pub numbers them (from the front of the room back)
  { const N = new Map([...tables].filter(t => t.seats.length).sort((a, b) => (a.z - b.z) || (a.x - b.x)).map((t, i) => [t, i + 1])), c = O.CARD; for (const [t, x, z, ry, y, oak] of CARDS) { const n = N.get(t); if (!n) continue; const [cx, cz] = oak ? tf(x, z, ry, 0.13, 0.0) : tf(x, z, ry, c.x, c.z); for (const sd of [-1, 1]) { const a = ry + c.ry + (sd < 0 ? Math.PI : 0), q = 0.0105 + 0.0012; pics.add(O.numCell(n), 0.06, 0.056, [cx + Math.sin(a) * q, y + c.y + 0.0014, cz + Math.cos(a) * q], a, -c.lean);
      if (oak) { const g = new THREE.BoxGeometry(0.066, 0.07, 0.0012); g.rotateX(-c.lean); g.translate(0, c.y + 0.001, 0.0105); S(g, 0xfbf9f2, PAINT, [cx, y, cz], [0, a, 0]); } } } }

  // ---------------------------------------------------------------- the lights: the candle chandeliers, the wall lights
  const CHS = O.chandelier(), CRY = O.crystals(), chandelier = (x, z, top, y) => { inst(CHS, surfMat, x, y, z, x + z); inst(CRY, O.glassMat, x, y, z, x + z); S(turned([[0, 0], [0.02, -0.03], [0.055, -0.018], [0.06, 0]].reverse(), 16), BRONZE, METAL, [x, top, z], null, { gloss: 0.6 });
    for (let yy = y + 0.69, i = 0; yy < top - 0.03; yy += 0.034, i++) { const g = new THREE.TorusGeometry(0.014, 0.0032, 4, 8); g.scale(0.75, 1.35, 1); if (i % 2) g.rotateY(Math.PI / 2); S(g, BRONZE, METAL, [x, yy, z], null, { gloss: 0.6 }); }      // (its chain)
    O.CHAND.forEach(([r, h, a], i) => { const b = a - (x + z), px = x + r * Math.cos(b), pz = z + r * Math.sin(b); O.addFlame(glow, [px, y + h + 0.086, pz]); k.halo(px, y + h + 0.115, pz, 0.3, 0xffd08a); if (i % 3 === 0) lit(px, y + h + 0.1, pz, 0.55, 6); }); k.pool(x, 0.012, z, 3.0, 0xffc480); };
  if (late()) await breath(); for (const [x, z] of CH) chandelier(x, z, RH, 2.86);
  for (const x of [-36.1, -32.1]) chandelier(x, -2.64, H, 2.16);
  if (late()) await breath(); for (const [e, ss] of [[me[0], [0.38, 2.9, 5.66]], [me[5], [1.95, 5.3]], [me[6], [0.28, 3.3, 6.48, 9.5]], [me[8], [0.5, 3.05]], [me[9], [0.72, 3.9]]]) for (const s of ss) sconce(e, s, D);
  for (const s of [4.9, 5.95, 12.0, 13.45, 14.9]) sconce(me[8], s, T + 0.006); for (const [e, s] of [[me[1], 0.5], [me[1], 4.55], [se[0], 3.3], [se[0], 6.5], [se[2], 1.35], [se[2], 4.9], [se[2], 8.45], [he[1], 1.2], [he[1], 4.1], [he[2], 2.9]]) sconce(e, s, T + 0.004);
  // (and what light there is all over: in the baking only)
  for (let x = -28; x < -18; x += 3.1) for (let z = -13; z < 10; z += 3.1) if (inPoly(M, x, z)) lit(x, 2.9, z, 0.7, 5.2); for (const x of [-37.5, -34.1, -30.7]) for (const z of [-7.0, -2.6, 1.7]) lit(x, 2.5, z, 0.6, 4.8); for (const [x, z, w] of [[-18.5, -15.5, 0.6], [-18.5, -17.8, 0.6], [-21.0, -18.6, 0.6], [-23.3, -20.4, 1.1], [-21.4, -20.6, 1.1], [-19.6, -23.0, 1.1], [-17.6, -22.6, 1.1], [-18.5, -20.7, 1.1], [-13.0, -11.0, 0.6]]) lit(x, 2.6, z, w, 4.2);      // (bright and white in the toilets)
  k.light(-23.0, 3.3, -2.0, 0xffd8a8, 3.6, 16); k.light(-34.1, 2.6, -4.0, 0xffd8a8, 2.6, 11);

  // ---------------------------------------------------------------- the bar: a pale stone top over split slate, lit from under its edge; the wine wall
  { const fx = -17.5, bx = -16.85, z0 = -7.46, z1 = 2.12, rx = -15.6, TOPY = 1.08, TOPC = 0xd6cfbe, blkb = (a, b, c, d) => { blk(a, b, c, d, TOPY); col(a, 0, b, c, TOPY, d); };
    R(fx + 0.035, z0, bx, z1 - 0.03, TOPY - 0.06, (TOPY - 0.06) / 2, WENGE); R(bx, z1 - 0.6, rx - 0.035, z1 - 0.03, TOPY - 0.06, (TOPY - 0.06) / 2, WENGE); blkb(fx, z0, bx, z1); blkb(bx, z1 - 0.6, rx, z1);
    for (const [x0, zz0, x1, zz1] of [[fx + 0.01, z0, fx + 0.04, z1 - 0.02], [fx + 0.02, z1 - 0.04, rx - 0.01, z1 - 0.012], [rx - 0.04, z1 - 0.6, rx - 0.012, z1 - 0.02]]) R(x0, zz0, x1, zz1, 0.09, 0.045, 0x1c1a19);      // (the kick boards)
    for (const [L, x, z, ry, sd] of [[z1 - z0, fx + 0.035, z0, -Math.PI / 2, 1], [rx - fx, fx, z1 - 0.032, 0, 2], [0.6, rx - 0.035, z1, Math.PI / 2, 3]]) { if (late()) await breath(); const g = O.slate(L, TOPY - 0.16, sd); g.rotateY(ry); g.translate(x, 0.095, z); k.parts.push(g); }
    for (const [x0, zz0, x1, zz1] of [[fx - 0.07, z0 + 0.005, bx + 0.03, z1 + 0.06], [bx + 0.03, z1 - 0.66, rx + 0.06, z1 + 0.06]]) { S(bev(x1 - x0, 0.06, zz1 - zz0, 0.012, 2), TOPC, STONE, [(x0 + x1) / 2, TOPY - 0.03, (zz0 + zz1) / 2], null, { gloss: 0.5 }); col(x0, TOPY - 0.06, zz0, x1, TOPY, zz1); }
    for (const [w, d, x, z] of [[0.014, z1 - z0 - 0.02, fx - 0.012, (z0 + z1) / 2], [rx - fx - 0.02, 0.014, (rx + fx) / 2, z1 + 0.012], [0.014, 0.58, rx + 0.012, z1 - 0.3]]) glow.add(() => new THREE.BoxGeometry(w, 0.009, d), () => [1, 0.77, 0.4], [x, TOPY - 0.066, z]);      // the strip under the top
    for (let i = 0; i < 7; i++) O.front(S, 1.16, 0.8, [bx, 0.14, z0 + 0.08 + (i + 1) * 1.2 - 0.02], Math.PI / 2, { col: WENGEL, knob: [1.08, 0.68] });      // (the staff's side of it: cupboards)
    // white glass cylinders in a row over it, each on its thin wire
    for (let z = -6.75; z < 1.2; z += 1.42) { const x = -17.2, y = 1.98; O.addPendant(glow, [x, y, z]); S(turned([[0, 0.055], [0.006, 0.05], [0.012, 0.02], [0.068, 0.013], [0.07, -0.008], [0.0665, -0.008], [0.0665, 0], [0, 0]].reverse(), 18), BRONZE, METAL, [x, y + 0.31, z], null, { gloss: 0.6 }); S(new THREE.CylinderGeometry(0.0028, 0.0028, RH - y - 0.36, 4), 0x8a8272, METAL, [x, (RH + y + 0.36) / 2, z]); S(turned([[0, 0], [0.05, 0], [0.056, -0.008], [0.05, -0.024], [0.008, -0.03], [0, -0.03]].reverse(), 16), BRONZE, METAL, [x, RH, z], null, { gloss: 0.6 }); k.halo(x, y + 0.14, z, 0.55, 0xffe6b8); lit(x, y + 0.1, z, 0.55, 3.6); k.pool(x, TOPY, z, 0.8, 0xffe0b0); }
    // on it: the lighthouse, the fount with its maroon badge, champagne in an ice bucket, daffodils in a blue bucket, lilies in a vase, the menus, the card machine
    O.lighthouse(S, -17.1, TOPY, -7.15, 0.4); col(-17.16, TOPY, -7.21, -17.04, TOPY + 0.38, -7.09);
    O.fount(S, -17.02, TOPY, -4.95, -Math.PI / 2); col(-17.1, TOPY, -5.03, -16.94, TOPY + 0.43, -4.87); S(bev(0.3, 0.012, 0.42, 0.004), 0x1b1b1f, PAINT, [-17.1, TOPY + 0.006, -4.95], null, { gloss: 0.2 });
    { const x = -17.08, z = -4.25; S(turned([[0, 0.004], [0.075, 0.004], [0.08, 0.01], [0.112, 0.2], [0.12, 0.206], [0.117, 0.214], [0.106, 0.208], [0.1, 0.17], [0, 0.17]], 22), BLACK, METAL, [x, TOPY, z], null, { gloss: 0.6 }); for (const s of [-1, 1]) S(new THREE.TorusGeometry(0.022, 0.004, 5, 12), 0xc8ccd0, METAL, [x, TOPY + 0.17, z + s * 0.122], [0, Math.PI / 2, 0], SHINE); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.02 + (i % 4) * 0.022; S(bev(0.03, 0.026, 0.028, 0.006), 0xe2eef0, GLAZE, [x + r * Math.cos(a), TOPY + 0.18, z + r * Math.sin(a)], [i, i * 2, i], SHINE); }
      for (const [dx, dz, a, b] of [[-0.02, 0.03, 0.3, 0], [0.03, -0.035, -0.34, 2], [0.0, -0.01, 0.12, 4]]) { const g = O.bottle(...O.WINES.fizz); g.rotateX(a); g.rotateY(b); g.translate(x + dx, TOPY + 0.03, z + dz); k.parts.push(g); } col(x - 0.11, TOPY, z - 0.11, x + 0.11, TOPY + 0.3, z + 0.11); }
    { const x = -17.05, z = 1.55; S(turned([[0, 0], [0.085, 0], [0.11, 0.19], [0.116, 0.194], [0.11, 0.2], [0.1, 0.19], [0, 0.17]], 20), 0x1f46a8, PAINT, [x, TOPY, z], null, { gloss: 0.5 }); for (let i = 0; i < 4; i++) inst(DAFF, surfMat, x + 0.045 * Math.cos(i * 1.6), TOPY + 0.1, z + 0.045 * Math.sin(i * 1.6), i * 1.3, 1.05, 1, 1.05); col(x - 0.11, TOPY, z - 0.11, x + 0.11, TOPY + 0.38, z + 0.11); }
    { const x = -16.3, z = 1.82; inst(WHITES, surfMat, x, TOPY + 0.12, z, 0.4, 1.5, 1.3, 1.5); inst(WHITES, surfMat, x, TOPY + 0.14, z, 2.1, 1.3, 1.5, 1.3); k.instance(VASE, O.glassMat, im.makeTranslation(x, TOPY, z)); S(turned([[0, 0.012], [0.042, 0.012], [0.05, 0.1], [0, 0.1]], 14), 0xc9dcd6, GLAZE, [x, TOPY, z], null, SHINE); col(x - 0.07, TOPY, z - 0.07, x + 0.07, TOPY + 0.5, z + 0.07); }
    for (let i = 0; i < 5; i++) S(bev(0.21, 0.006, 0.3, 0.002), [0x2b2622, 0x332d28][i % 2], LEATHER, [-17.05 + i * 0.004, TOPY + 0.004 + i * 0.0065, 0.1 - i * 0.006], [0, 0.04 * (i - 2), 0]); k.label('THE OYSTERFLEET\nÀ LA CARTE', 0.2, 0.28, [-17.034, TOPY + 0.0345, 0.076], [-Math.PI / 2, 0, Math.PI / 2 + 0.08], { bg: '#2b2622', fg: '#d8b878', border: '#8a6f40', size: 70 });
    { const q = shift(S, -17.12, TOPY, -2.95); q(bev(0.075, 0.022, 0.17, 0.008), 0x23252b, PAINT, [0, 0.022, 0], [0, 0, 0.12], SATIN); q(new THREE.BoxGeometry(0.05, 0.002, 0.045), 0x9fd0c8, GLAZE, [0, 0.0355, 0.045], [0, 0, 0.12], SHINE); for (let i = 0; i < 12; i++) q(bev(0.011, 0.004, 0.011, 0.002), i > 9 ? 0x2fae5a : 0x8d9198, PAINT, [(i % 3 - 1) * 0.017, 0.035 + (i % 3 - 1) * 0.002, 0.005 - Math.floor(i / 3) * 0.018], [0, 0, 0.12]); }
    S(bev(0.16, 0.012, 0.42, 0.005), 0x24262c, FABRIC, [-16.98, TOPY + 0.006, -3.5]); for (const [i, z] of [-3.63, -3.5, -3.38].entries()) { const q = shift(S, -16.98, TOPY + 0.012, z); q(turned([[0, 0], [0.036, 0], [0.04, 0.12], [0.0405, 0.125], [0.031, 0.16], [0.022, 0.175], [0.022, 0.2], [0, 0.205]], 16), 0xcfd3d7, METAL, null, null, SHINE); if (i === 1) q(turned([[0.0, 0.206], [0.014, 0.206], [0.014, 0.21], [0.0, 0.212]], 10), 0xb0b4b8, METAL); }
    for (const z of [-5.6, -2.0, 0.8]) k.spawns.push(new THREE.Vector3(fx + 0.3, TOPY + 0.08, z));

    const stand = (kd, x, y, z, ry, seg = 8) => { const g = O.bottle(...O.WINES[kd], 0.05, 0.13, seg, true); g.rotateY(ry); g.translate(x, y, z); k.parts.push(g); };
    // behind it: the back counter, cupboards under it, three fridges with glass doors
    if (late()) await breath(); const wx = -14.48, cx0 = wx - 0.62, zb = 0.9, CT = 0.94, FR = [-4.95, 0.94, 3];      // (it stops short of the end: 1.1m to get in past the counter)
    blk(cx0, z0, wx, zb, CT); col(cx0, 0, z0, wx, CT, zb); S(bev(0.67, 0.04, zb - z0, 0.008), 0x2b2724, STONE, [(cx0 + wx) / 2 - 0.02, CT - 0.02, (z0 + zb) / 2], null, { gloss: 0.7 });
    for (const [a, b] of [[z0, FR[0]], [FR[0] + FR[1] * FR[2], zb]]) { R(cx0 + 0.02, a, wx, b, 0.82, 0.49, WENGE); const n = Math.round((b - a) / 0.6), w = (b - a) / n; for (let i = 0; i < n; i++) O.front(S, w - 0.012, 0.78, [cx0 + 0.02, 0.1, a + i * w + 0.006], -Math.PI / 2, { col: WENGEL, knob: [0.05, 0.68] }); } R(cx0 + 0.06, z0, wx, zb, 0.085, 0.0425, 0x141210);
    for (let i = 0; i < FR[2]; i++) { const a = FR[0] + i * FR[1], b = a + FR[1], m = (a + b) / 2; R(wx - 0.05, a, wx, b, 0.82, 0.49, 0x23252a); R(cx0 + 0.04, a, wx, b, 0.03, 0.1, 0x23252a); R(cx0 + 0.04, a, wx, b, 0.05, 0.875, 0x16171a); for (const z of [a + 0.012, b - 0.012]) R(cx0 + 0.04, z - 0.012, wx, z + 0.012, 0.8, 0.49, 0x23252a); R(cx0 + 0.1, a + 0.03, wx - 0.05, b - 0.03, 0.008, 0.48, 0xb9bec4);
      glow.add(() => new THREE.BoxGeometry(0.012, 0.012, FR[1] - 0.1), () => [0.95, 1, 1], [cx0 + 0.075, 0.84, m]); glow.add(() => { const g = new THREE.PlaneGeometry(FR[1] - 0.05, 0.72); g.rotateY(-Math.PI / 2); return g; }, (x, y) => { const q = 0.34 + 0.24 * (y + 0.36); return [q * 0.9, q, q * 1.03]; }, [wx - 0.056, 0.48, m]);
      for (const dz of [-1, 1]) { const fr = O.mitre(FR[1] / 2 - 0.01, 0.78, [[0, 0], [0, 0.022], [0.006, 0.026], [0.03, 0.026], [0.034, 0.02]]); fr.rotateY(-Math.PI / 2); S(fr, 0x1b1c20, METAL, [cx0 + 0.03, 0.49, m + dz * FR[1] / 4], null, SATIN); S(bev(0.014, 0.3, 0.014, 0.004), 0xc8ccd0, METAL, [cx0 - 0.01, 0.5, m + dz * 0.035], null, SHINE); }
      for (let r = 0; r < 2; r++) for (let j = 0; j < 9; j++) { const z = a + 0.08 + j * (FR[1] - 0.16) / 8, kd = [['pale', 'rose', 'white'], ['fizz', 'green', 'pink']][r][i]; stand(kd, cx0 + 0.2, r ? 0.116 : 0.485, z, -Math.PI / 2 + Math.sin(j * 7) * 0.2, 7); } }
    // the wine wall: a dark wood grid up to the ceiling, seven squares across and six up, four bottles in every one; the spirits stood along the foot of it
    if (late()) await breath(); const gz0 = -5.02, GW = 0.62, NC = 7, gy0 = 1.45, WT = 4.14, GHT = (WT - 0.09 - gy0) / 6, dep = 0.3, gz1 = gz0 + GW * NC;
    slab(edge([[wx + 0.08, gz0], [wx + 0.08, gz1], [wx - 1, gz1], [wx - 1, gz0]], 0), 0, gz1 - gz0, CT, WT - CT, T, 0.012, 0xe0cfa6);
    for (let i = 0; i <= NC; i++) S(bev(dep, WT - CT, i % NC ? 0.034 : 0.05, 0.004), i % 2 ? WENGE : WENGEL, WOOD, [wx - dep / 2, (WT + CT) / 2, gz0 + i * GW], null, { gloss: 0.4, grain: Y1 });
    for (let j = 0; j <= 6; j++) S(bev(dep + 0.004, j === 6 ? 0.1 : 0.032, gz1 - gz0, 0.004), j % 2 ? WENGEL : WENGE, WOOD, [wx - dep / 2, j === 6 ? WT - 0.045 : gy0 + j * GHT, (gz0 + gz1) / 2], null, { gloss: 0.4, grain: O.Z1 });
    { const r = seeded(8, 8); for (let j = 0; j < 6; j++) for (let i = 0; i < NC; i++) { const kd = O.WALL[j][i], y = gy0 + (5 - j) * GHT + 0.016, n = r() < 0.16 ? 3 : 4; for (let b = 0; b < n; b++) stand(kd, wx - 0.17 - r() * 0.02, y, gz0 + (i + 0.5) * GW + (b - 1.5) * 0.136 + (r() - 0.5) * 0.02, -Math.PI / 2 + (r() - 0.5) * 0.5); } }
    { const r = seeded(9, 9); let i = 0; for (let z = gz0 + 0.09; z < gz1 - 0.06; z += 0.088 + r() * 0.03, i++) { if ((((z - gz0) % GW) + 0.03) % GW < 0.06) continue; for (const d of [0.1, 0.2]) { if (d > 0.15 && r() < 0.35) continue; const g = O.bottle(...O.SPIRITS[(i * 3 + (d > 0.15 ? 4 : 0)) % 10], 0.04, 0.125, 9); g.rotateY(-Math.PI / 2 + (r() - 0.5) * 0.6); g.translate(wx - d, CT, z + (d > 0.15 ? 0.03 : 0)); k.parts.push(g); } } }
    for (let i = 0; i < NC; i += 2) { lit(wx - 0.9, 3.5, gz0 + (i + 0.5) * GW, 0.5, 2.6); lit(wx - 0.9, 2.0, gz0 + (i + 0.5) * GW, 0.5, 2.6); }
    // to its left: the glasses on their shelves, a white strip light under them, the till
    if (late()) await breath(); { const a = z0 + 0.02, b = gz0 - 0.03, m = (a + b) / 2, w = b - a; S(bev(0.012, 0.98, w, 0.003), 0x4a3a30, WOOD, [wx - 0.008, 1.79, m], null, { gloss: 0.5, grain: O.Z1 }); for (const z of [a + 0.02, m, b - 0.02]) S(bev(0.3, 0.98, 0.034, 0.004), WENGE, WOOD, [wx - 0.15, 1.79, z], null, { gloss: 0.4, grain: Y1 }); for (const y of [1.33, 1.62, 1.92, 2.28]) S(bev(0.3, 0.03, w, 0.004), WENGEL, WOOD, [wx - 0.15, y, m], null, { gloss: 0.4, grain: O.Z1 });
      S(bev(0.05, 0.05, w * 0.55, 0.01), 0xf0efe8, PAINT, [wx - 0.3, 1.58, m - 0.1], null, SATIN); glow.add(() => new THREE.BoxGeometry(0.036, 0.012, w * 0.53), () => [1, 1, 0.97], [wx - 0.3, 1.552, m - 0.1]); lit(wx - 0.5, 1.5, m, 0.7, 2.4);
      for (const [y, g, h] of [[1.935, WG, 0.196], [1.635, TB, 0.095], [1.345, WG, 0.196]]) for (const d of [0.08, 0.2]) for (let z = a + 0.1; z < b - 0.06; z += 0.094) { if (Math.abs(z - m) < 0.05) continue; inst(g, O.glassMat, wx - d, y + h, z, 0, 1, 1, 1, Math.PI); }
      const q = shift(S, cx0 + 0.3, CT, -6.45); q(bev(0.3, 0.1, 0.38, 0.01), 0x24252b, PAINT, [0.02, 0.05, 0], null, SATIN); q(bev(0.02, 0.24, 0.34, 0.008), 0x1a1b20, PAINT, [-0.05, 0.26, 0], [0, 0, 0.3], SATIN); glow.add(() => { const g = new THREE.PlaneGeometry(0.3, 0.2); g.rotateY(-Math.PI / 2); g.rotateZ(0.3); return g; }, (x, y, z) => (y > 0.05 ? [0.12, 0.28, 0.42] : Math.sin(z * 80) * Math.sin(y * 90) > 0 ? [0.5, 0.56, 0.6] : [0.2, 0.3, 0.38]), [cx0 + 0.238, CT + 0.2635, -6.45]); col(cx0 + 0.1, CT, -6.66, cx0 + 0.5, CT + 0.36, -6.24);
      for (let i = 0; i < 3; i++) S(turned([[0, 0], [0.1, 0], [0.12, 0.014], [0.115, 0.016], [0, 0.008]], 18), 0xf8f6ef, GLAZE, [cx0 + 0.25, CT + i * 0.012, -5.75], null, SHINE); for (let i = 0; i < 6; i++) S(turned([[0, 0], [0.024, 0], [0.036, 0.03], [0.038, 0.055], [0.034, 0.055], [0.03, 0.012], [0, 0.008]], 14), 0xf8f6ef, GLAZE, [cx0 + 0.25 + (i % 2) * 0.1 - 0.05, CT + 0.036 + Math.floor(i / 4) * 0.045, -5.75 + (i % 4 - 1.5) * 0.085 * (i < 4 ? 1 : 0.6)], null, SHINE); }
    // to its right: the espresso machine on the counter, a small picture on the damask over the way out
    if (late()) await breath(); const bw = edge([[wx + 0.08, 2.04], [wx + 0.08, z0], [wx - 1, z0], [wx - 1, 2.04]], 0); dress(bw, 'olive', [], { from: 0, to: 2.04 - gz1 - 0.03, top: 'ceil', corn: [0.9, 9] }); slab(bw, 2.04 - gz0 + 0.03, 2.04 - z0, 0.9, 4.01 - 0.9, T, 0.006, PAPERED); run(bw, 2.04 - gz0 + 0.03, 2.04 - z0, 3.9, CORN, WHITE);
    picture(bw, 0.62, 1.78, 'marsh', 0.4, 0.3, 0.055, T + 0.004); { const q = shift(S, cx0 + 0.31, CT, 0.2), ss = { gloss: 0.85 }; q(bev(0.44, 0.07, 0.72, 0.012), 0x24252b, METAL, [0, 0.055, 0], null, SATIN); q(bev(0.2, 0.34, 0.7, 0.014), 0xc8ccd0, METAL, [0.11, 0.24, 0], null, ss); q(bev(0.44, 0.13, 0.72, 0.02, 2), 0xc8ccd0, METAL, [0, 0.43, 0], null, ss); q(bev(0.2, 0.012, 0.66, 0.003), 0x8e9297, METAL, [-0.11, 0.096, 0], null, ss); for (const z of [-0.18, 0.18]) { q(turned([[0, 0], [0.034, 0], [0.036, 0.03], [0.028, 0.06], [0, 0.06]], 14), 0xb8bcc0, METAL, [-0.11, 0.3, z], null, ss); q(O.rod([[-0.11, 0.31, z], [-0.2, 0.3, z], [-0.27, 0.285, z]], 0.011, 5, 8), BLACK, PAINT, null, null, SATIN); } for (const z of [-0.33, 0.33]) q(O.rod([[-0.19, 0.4, z], [-0.235, 0.33, z], [-0.23, 0.16, z]], 0.006, 8, 6), 0xd4d8dc, METAL, null, null, ss);
      for (let i = 0; i < 15; i++) q(turned([[0, 0], [0.024, 0], [0.036, 0.03], [0.038, 0.055], [0.034, 0.055], [0.03, 0.012], [0, 0.008]], 12), 0xf8f6ef, GLAZE, [0.11 - Math.floor(i / 5) % 3 * 0.085, 0.497, -0.24 + (i % 5) * 0.12], null, SHINE); q(new THREE.BoxGeometry(0.003, 0.05, 0.22), 0x7a1526, PAINT, [-0.2215, 0.43, 0]); for (const z of [-0.24, 0.24]) q(turned([[0, 0], [0.02, 0], [0.02, 0.004], [0, 0.004]], 14).rotateZ(Math.PI / 2), 0xf6f4ec, GLAZE, [-0.2215, 0.43, z]); col(cx0 + 0.09, CT, -0.16, cx0 + 0.53, CT + 0.5, 0.56); }
  }

  // ---------------------------------------------------------------- the oak sideboard by the kitchen door, the tall gilt mirror over it
  const dresser = (e, s0, s1, dep, hgt, d = T + 0.01, n = 3) => { const put = e.on(d), w = s1 - s0, x0 = Math.min(e.X(s0), e.X(s1)), cx = x0 + w / 2; put(bev(w, hgt - 0.14, dep - 0.03, 0.005), OAKD, WOOD, [cx, 0.06 + (hgt - 0.14) / 2 + 0.03, (dep - 0.03) / 2], null, { gloss: 0.35, grain: Y1 }); put(bev(w + 0.05, 0.034, dep + 0.03, 0.01, 2), OAK, WOOD, [cx, hgt - 0.017, (dep + 0.03) / 2], null, { gloss: 0.5, grain: X1 }); put(bev(w + 0.02, 0.09, dep - 0.02, 0.008), OAK, WOOD, [cx, 0.045, (dep - 0.02) / 2], null, { gloss: 0.4, grain: X1 });
    const fw = (w - 0.03) / n; for (let i = 0; i < n; i++) { const fput = shift(put, x0 + 0.015 + (i + 0.5) * fw, 0, dep - 0.032); O.front(fput, fw - 0.014, 0.15, [0, hgt - 0.125, 0], 0, { drawer: true }); O.front(fput, fw - 0.014, hgt - 0.33, [0, 0.1 + (hgt - 0.33) / 2, 0], 0, { knob: [(i % 2 ? -1 : 1) * (fw / 2 - 0.045), (hgt - 0.33) / 2 - 0.14] }); } solidAlong(e, s0 - 0.02, s1 + 0.02, 0, d + dep + 0.02, 0, hgt); return shift(put, cx, hgt, dep / 2); };
  const JUG = O.jug(), plates = (q, x, z, n, r = 0.12) => { for (let i = 0; i < n; i++) q(O.plateGeo(r, 20), 0xfaf8f2, GLAZE, [x, i * 0.0085, z], null, SHINE); };
  if (late()) await breath(); { const e = me[1], s0 = 0.98, s1 = 2.62, h = 0.9, q = dresser(e, s0, s1, 0.46, h), at = (x, z) => { const s = (s0 + s1) / 2; return e.at(s, T + 0.01 + 0.23 + z).map((v, i) => v + (i ? -Math.sin(e.rz) : Math.cos(e.rz)) * x); };
    const mput = e.on(T + 0.012), mw = 1.02, mh = 1.56, my = 2.0; O.giltFrame(shift(mput, e.X((s0 + s1) / 2), my, 0), mw, mh, 0.14); { const [x, z] = e.at((s0 + s1) / 2, T + 0.03); pics.add(O.SHEET.tall, mw + 0.01, mh + 0.01, [x, my, z], e.rz); }
    for (const x of [0.38, 0.62]) { O.coffeeMachine((g, c, kd, p, r, o) => q(g, c, kd, p, r, o), x, 0, -0.01, 0); const [wx, wz] = at(x, 0.06), [tx, tz] = at(x, 0.01); inst(JUG, O.glassMat, wx, h + 0.06, wz); inst(JUG, O.glassMat, tx, h + 0.436, tz); }
    plates(q, -0.36, -0.02, 14); plates(q, -0.1, 0.0, 9); q(turned([[0, 0], [0.045, 0], [0.07, 0.05], [0.075, 0.11], [0.05, 0.19], [0.028, 0.26], [0.026, 0.34], [0.036, 0.37], [0.03, 0.37], [0.022, 0.34], [0, 0.33]], 20), 0xf6f3ea, GLAZE, [0.15, 0, -0.06], null, SHINE); { const [x, z] = at(0.15, -0.06); inst(WHITES, surfMat, x, h + 0.25, z, 1, 1.35, 1.1, 1.35); inst(WHITES, surfMat, x, h + 0.28, z, 2.6, 1.2, 1.35, 1.2); }
    q(bev(0.2, 0.014, 0.22, 0.004), 0x8b5a2c, WOOD, [-0.66, 0.007, 0.06]); for (const [x, z, c] of [[-0.7, -0.1, 0x3a5a24], [-0.62, -0.1, 0xb9862c], [-0.66, -0.02, 0x2a1a12]]) { q(turned([[0, 0], [0.026, 0], [0.028, 0.01], [0.028, 0.13], [0.012, 0.17], [0.011, 0.21], [0, 0.212]], 12), c, GLAZE, [x, 0.0, z], null, SHINE); q(turned([[0, 0.212], [0.013, 0.212], [0.013, 0.23], [0, 0.232]], 10), 0xc8a050, METAL, [x, 0, z]); }
    const [ax, az] = at(0.5, 0), [bx, bz] = at(-0.36, 0); col(ax - 0.22, h, az - 0.2, ax + 0.22, h + 0.55, az + 0.2); col(bx - 0.13, h, bz - 0.13, bx + 0.13, h + 0.12, bz + 0.13); k.spawns.push(new THREE.Vector3(...(([x, z]) => [x, h + 0.08, z])(at(-0.62, 0.12)))); }
  // the waiters' station by the toilets' door: cutlery, napkins and side plates ready for the next table
  if (late()) await breath(); { const e = me[0], q = dresser(e, 5.96, 7.36, 0.42, 0.95, T + 0.01), x0 = 0; plates(q, x0 + 0.5, -0.04, 12, 0.085); plates(q, x0 + 0.31, -0.05, 8, 0.085); for (let i = 0; i < 7; i++) q(O.cham(0.15, 0.009, 0.15, 0.003), i % 2 ? 0x1c2440 : 0x27304f, FABRIC, [x0 + 0.42, 0.006 + i * 0.0095, 0.11]);
    q(bev(0.3, 0.05, 0.24, 0.006), OAKD, WOOD, [x0 - 0.5, 0.025, -0.04]); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const g = O.flat([[-0.005, 0], [0.005, 0], [0.006, 0.17], [-0.006, 0.17]], 0.003); q(g, STEEL, METAL, [x0 - 0.6 + i * 0.1 + j * 0.011, 0.05 + j * 0.003, 0.05], [-Math.PI / 2, 0.05 * (j - 1.5), 0], SHINE); } }

  // ---------------------------------------------------------------- the far corner: the fire door, glazed like the windows, its bar across it, a taupe curtain drawn back beside it
  if (late()) await breath(); { const e = me[7], w = winsOf('main', 7).find(q => q.kind === 'exit'), put = e.on(T + 0.006), x = e.X(w.s), W = w.w, dh = 2.02; put(O.mitre(W + 0.06, w.y1 + 0.06, [[0, 0], [0, 0.06], [0.01, 0.068], [0.05, 0.068], [0.056, 0.06], [0.056, 0]]), WHITE, PAINT, [x, w.y1 / 2, 0], null, SATIN);
    put(bev(W - 0.05, 0.05, 0.06, 0.006), WHITE, PAINT, [x, dh + 0.03, 0.03], null, SATIN); for (const s of [-1, 1]) put(bev(0.1, dh, 0.045, 0.005), WHITE, PAINT, [x + s * (W / 2 - 0.08), dh / 2, 0.024], null, SATIN); put(bev(W - 0.24, 0.1, 0.045, 0.005), WHITE, PAINT, [x, dh - 0.05, 0.024], null, SATIN); put(bev(W - 0.24, 0.82, 0.03, 0.004), WHITE, PAINT, [x, 0.41, 0.017], null, SATIN); const pn = O.panel(W - 0.34, 0.56); pn.translate(-(W - 0.34) / 2, 0, 0); put(pn, WHITE, PAINT, [x, 0.14, 0.032], null, SATIN); put(bev(W - 0.24, 0.12, 0.045, 0.005), WHITE, PAINT, [x, 0.86, 0.024], null, SATIN);
    O.gothicFrame(put, 2, (W - 0.26) / 2, 1.0, x, 0.92, WHITE, 0.4); O.gothicFrame(put, 2, (W - 0.14) / 2, 0.22, x, dh + 0.075, WHITE, 0.05); { const [px, pz] = e.at(w.s, T + 0.008); panes.add(W - 0.1, 1.45, [px, 1.6, pz], e.rz, 31); }
    put(bev(W - 0.22, 0.07, 0.06, 0.012), 0x2a2b30, METAL, [x, 1.05, 0.085], null, SATIN); for (const s of [-1, 1]) put(bev(0.07, 0.11, 0.1, 0.012), 0xc4c8cc, METAL, [x + s * (W / 2 - 0.1), 1.05, 0.07], null, SHINE); put(new THREE.CylinderGeometry(0.014, 0.014, W - 0.3, 10), 0xd02a24, PAINT, [x, 1.05, 0.13], [0, 0, Math.PI / 2], SATIN);      // the push bar
    const rx0 = e.X(0.45), rx1 = e.X(2.34), ry = 2.52, rz = 0.2; put(new THREE.CylinderGeometry(0.014, 0.014, Math.abs(rx1 - rx0), 10), BRONZE, METAL, [(rx0 + rx1) / 2, ry, rz], [0, 0, Math.PI / 2], { gloss: 0.6 }); for (const q of [rx0, rx1]) put(new THREE.SphereGeometry(0.026, 12, 8), BRONZE, METAL, [q, ry, rz], null, { gloss: 0.6 }); for (const q of [rx0, rx1]) put(bev(0.02, 0.03, 0.12, 0.004), BRONZE, METAL, [q + Math.sign(rx1 - rx0) * (q === rx0 ? 0.08 : -0.08), ry, rz - 0.06]);
    const cw = 0.62, cxx = Math.min(e.X(1.72), e.X(1.72 + cw)), c = O.curtain(cw, 2.44, 5, 0.075); put(c, 0x93816a, FABRIC, [cxx, 0.05, rz - 0.06], null, { gloss: 0.08 }); { const b = O.curtain(cw, 2.44, 5, 0.075); b.scale(-1, 1, -1); b.translate(cw, 0, 0); put(b, 0x6f604e, FABRIC, [cxx, 0.05, rz + 0.06], null, { gloss: 0.06 }); } for (let i = 0; i < 6; i++) put(new THREE.TorusGeometry(0.021, 0.0035, 5, 12), BRONZE, METAL, [cxx + 0.04 + i * (cw - 0.08) / 5, ry - 0.008, rz], [0, Math.PI / 2, 0]); solidAlong(e, 1.72, 1.72 + cw, D, D + 0.13, 0, 2.4);
    k.label('FIRE EXIT', 0.36, 0.135, [...e.at(w.s, D + 0.03)].reduce((a, v, i) => (a[i * 2] = v, a), [0, 2.72, 0]), [0, e.rz, 0], { tex: exitTex() }); put(bev(0.38, 0.155, 0.025, 0.006), 0xf2f0e8, PAINT, [x, 2.72, LIN - 0.006 + 0.0125 + 0.002], null, SATIN);
    const [fx, fz] = e.at(0.36, D); callPoint(k, fx, 1.35, fz, e.rz); }
  { const [x, z] = me[5].at(0.78, D); extinguisher(k, x, z, me[5].rz, 'CO2'); const [x2, z2] = me[5].at(1.2, D); callPoint(k, x2, 1.35, z2, me[5].rz); lightSwitch(k, ...(([a, b]) => [a, 1.25, b])(me[5].at(0.42, D)), me[5].rz, 2); socket(k, ...(([a, b]) => [a, 0.32, b])(me[1].at(4.3, T + 0.012)), me[1].rz); }

  // ---------------------------------------------------------------- the host's desk by the way in: an oak lectern, the bookings open on it under a little brass lamp
  if (late()) await breath(); { const x = -15.35, z = 4.3, q = O.placer(k.parts, x, z, 0), w = { gloss: 0.4, grain: Y1 }; blk(x - 0.28, z - 0.2, x + 0.28, z + 0.2, 1.1); col(x - 0.28, 0, z - 0.2, x + 0.28, 1.1, z + 0.2);
    q(bev(0.56, 0.08, 0.42, 0.01), OAKD, WOOD, [0, 0.04, 0], null, w); q(bev(0.48, 0.92, 0.34, 0.008), OAK, WOOD, [0, 0.54, 0], null, w); q(bev(0.54, 0.05, 0.4, 0.014, 2), OAKD, WOOD, [0, 1.02, 0], null, { gloss: 0.45, grain: O.Z1 }); q(bev(0.56, 0.03, 0.46, 0.008, 2), OAK, WOOD, [0, 1.085, 0], [0, 0, -0.14], { gloss: 0.5, grain: O.Z1 }); q(bev(0.03, 0.035, 0.44, 0.006), OAKD, WOOD, [-0.265, 1.145, 0], [0, 0, -0.14], w);
    for (const s of [-1, 1]) { const g = O.panel(0.38, 0.72); g.translate(-0.19, 0, 0); q(g, OAK, WOOD, [0, 0.18, s * 0.17], [0, s < 0 ? Math.PI : 0, 0], w); }
    for (const s of [-1, 1]) q(bev(0.3, 0.012, 0.19, 0.005), 0xfbf7ea, PAINT, [0.02, 1.108, s * 0.097], [s * 0.03, 0, -0.14]); q(bev(0.33, 0.006, 0.41, 0.003), 0x5a1620, LEATHER, [0.02, 1.1, 0], [0, 0, -0.14]);
    k.label('RESERVATIONS: RONNIE x 1 (FOR 9)', 0.36, 0.27, [x + 0.02, 1.1175, z], [-Math.PI / 2, 0.14, Math.PI / 2], { bg: '#fbf7ea', fg: '#23263a', border: null, size: 46 });
    k.label('PLEASE WAIT\nTO BE SEATED', 0.32, 0.2, [x + 0.2435, 0.7, z], [0, Math.PI / 2, 0], { bg: '#4a4930', fg: '#ead9a4', border: '#c9a75a', size: 52 });
    q(turned([[0, 0], [0.04, 0], [0.042, 0.008], [0.01, 0.016], [0.006, 0.03], [0.006, 0.24]], 14), BRASS, METAL, [0.2, 1.04, -0.15], null, SHINE); O.addShade(glow, [x + 0.2, 1.25, z - 0.15], { r0: 0.06, r1: 0.035, h: 0.07 }); k.halo(x + 0.2, 1.28, z - 0.15, 0.3, 0xffc476); lit(x + 0.1, 1.4, z, 0.5, 2.2); }
  if (late()) await breath(); for (const [x, z, s] of [[-25.72, -13.72, 1.05], [-28.62, -9.35, 1.15], [-17.85, 9.5, 1.1], [-14.98, -8.2, 0.95], [-29.8, -7.95, 1.1], [-29.75, 2.7, 1.1]]) pottedPlant(k, x, z, { s, pot: 0x6b6a4c, rim: 0x86855f, fronds: 20 });

  // ---------------------------------------------------------------- the side room's own things: the big gilt mirror on the end wall between two lights, a sideboard, yellow-shaded lamps in the corners
  if (late()) await breath(); { const e = se[3], s = e.len / 2, w = 1.84, h = 1.15, y = 1.78; O.giltFrame(shift(e.on(T + 0.006), e.X(s), y, 0), w, h, 0.17); const [x, z] = e.at(s, T + 0.024); pics.add(O.SHEET.wide, w + 0.01, h + 0.01, [x, y, z], e.rz); sconce(e, s - 1.7, T + 0.004); sconce(e, s + 1.7, T + 0.004);
    for (const [pz, wh] of [[-3.45, 'boats'], [3.45, 'marsh']]) picture(e, s + pz, 1.72, wh, 0.62, 0.45, 0.06); }
  for (const [x, z] of [[-38.5, -7.9], [-38.5, 2.62]]) { S(turned([[0, 0], [0.15, 0], [0.155, 0.012], [0.12, 0.026], [0.04, 0.036], [0.018, 0.07], [0.014, 0.12], [0.022, 0.16], [0.013, 0.2], [0.012, 0.8], [0.02, 0.84], [0.012, 0.88], [0.011, 1.5]], 18), BRASS, METAL, [x, 0, z], null, SHINE); O.addShade(glow, [x, 1.42, z], { r0: 0.22, r1: 0.13, h: 0.27, warm: [1, 0.78, 0.3] }); k.halo(x, 1.55, z, 0.8, 0xffcf6a); k.pool(x, 0.012, z, 1.6, 0xffd070); lit(x, 1.5, z, 0.8, 3.4); blk(x - 0.18, z - 0.18, x + 0.18, z + 0.18, 1.8); col(x - 0.1, 0, z - 0.1, x + 0.1, 1.5, z + 0.1); }
  if (late()) await breath(); { const e = se[0], q = dresser(e, 3.45, 6.35, 0.44, 0.9, T + 0.01, 5), cx = -34.1, cz = -8.52 + T + 0.23, h = 0.9; picture(e, 4.9, 1.62, 'marsh', 0.95, 0.7, 0.09, T, true); plates(q, -1.15, 0, 14); plates(q, -0.86, 0.02, 9, 0.1);
    for (let i = 0; i < 12; i++) wine(cx + 0.35 + (i % 4) * 0.1, h, cz - 0.13 + Math.floor(i / 4) * 0.1); inst(DAFF, surfMat, cx - 0.35, h, cz, 1, 1.1, 1, 1.1); inst(TB, O.glassMat, cx - 0.35, h, cz);
    q(turned([[0, 0.004], [0.07, 0.004], [0.075, 0.01], [0.1, 0.2], [0.108, 0.206], [0.104, 0.214], [0.095, 0.208], [0.09, 0.17], [0, 0.17]], 20), 0xc9cdd1, METAL, [1.1, 0, 0], null, SHINE); for (const [dx, dz, a, b, kd] of [[-0.02, 0.02, 0.25, 0, 'green'], [0.03, -0.02, -0.25, 2, 'fizz']]) { const g = O.bottle(...O.WINES[kd]); g.rotateX(a); g.rotateY(b); g.translate(cx + 1.1 + dx, h + 0.04, cz + dz); k.parts.push(g); }
    for (let i = 0; i < 6; i++) q(O.cham(0.17, 0.01, 0.17, 0.003), i % 2 ? 0xf3f0e6 : 0xfbf9f2, FABRIC, [-0.6, 0.006 + i * 0.0105, 0.06]);
    col(cx + 0.29, h, cz - 0.19, cx + 0.71, h + 0.19, cz + 0.13); col(cx + 0.99, h, cz - 0.11, cx + 1.21, h + 0.3, cz + 0.11); col(cx - 1.27, h, cz - 0.12, cx - 0.76, h + 0.12, cz + 0.12); k.spawns.push(new THREE.Vector3(cx - 0.12, 0.95, cz)); }

  // ---------------------------------------------------------------- doors: the kitchen's swing doors (propped open), the toilets
  const leaf = (e, s, sd, w, kitchen, out = -1, flip = 1) => {        // a door leaf hinged at s on edge e, folded back against the wall (out = which side)
    const [hx, hz] = e.at(s, out * T), a = Math.atan2(-e.nz * out, e.nx * out), q = O.placer(k.parts, hx, hz, a), DH = 2.06, c = kitchen ? 0xe9e4d6 : WHITE;      // (its own space: x out from the hinge, z through it)
    q(bev(w, DH, 0.042, 0.004), c, PAINT, [w / 2, DH / 2 + 0.015, 0], null, SATIN);
    for (let t = 0; t <= 4; t++) { const px = hx + e.nx * out * w * t / 4, pz = hz + e.nz * out * w * t / 4; k.blockers.push({ x0: px - 0.035, x1: px + 0.035, z0: pz - 0.035, z1: pz + 0.035, y1: 2.1, pad: 0.15 }); }   // (the open leaf is solid: a row of posts)
    for (const f of [-1, 1]) { const r = [0, f < 0 ? Math.PI : 0, 0];
      if (kitchen) { q(new THREE.CylinderGeometry(0.125, 0.125, 0.004, 24), 0xb9d0d6, GLAZE, [w / 2, 1.5, f * 0.022], [Math.PI / 2, 0, 0], SHINE); q(new THREE.TorusGeometry(0.132, 0.013, 7, 26), 0xbcc0c4, METAL, [w / 2, 1.5, f * 0.024], null, SHINE); q(new THREE.BoxGeometry(w - 0.02, 0.24, 0.003), 0xbcc0c4, METAL, [w / 2, 0.16, f * 0.0225], null, { gloss: 0.6 }); q(new THREE.BoxGeometry(0.09, 0.3, 0.003), 0xbcc0c4, METAL, [w - 0.08, 1.08, f * 0.0225], null, { gloss: 0.6 }); continue; }
      for (const [x0, pw, y0, ph] of [[0.11, 0.28, 0.22, 0.62], [w - 0.39, 0.28, 0.22, 0.62], [0.11, 0.28, 1.06, 0.86], [w - 0.39, 0.28, 1.06, 0.86]]) { const g = O.panel(pw, ph); g.translate(-pw / 2, 0, 0); q(g, c, PAINT, [x0 + pw / 2, y0, f * 0.0205], r, SATIN); }
      q(turned([[0, 0], [0.026, 0], [0.026, 0.006], [0.01, 0.01], [0.009, 0.045], [0, 0.046]], 14).rotateX(Math.PI / 2), BRASS, METAL, [w - 0.055, 1.0, f * 0.021], r, SHINE); q(bev(0.12, 0.018, 0.016, 0.006, 2), BRASS, METAL, [w - 0.105, 1.0, f * 0.062], null, SHINE); q(new THREE.BoxGeometry(w - 0.06, 0.16, 0.002), 0xc2a45e, METAL, [w / 2, 0.11, f * 0.0222], null, { gloss: 0.7 }); }
    for (const y of [0.22, 1.05, 1.86]) q(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), kitchen ? 0xbcc0c4 : BRASS, METAL, [0.004, y, -sd * 0.026 * flip], null, SHINE); };
  if (late()) await breath(); leaf(me[1], KDOOR[0] + 0.02, 1, 0.48, true); leaf(me[1], KDOOR[1] - 0.02, -1, 0.48, true);
  const plaque = (e, s, y, text, w, h, size) => { const [x, z] = e.at(s, T + 0.032); k.label(text, w, h, [x, y, z], [0, e.rz, 0], { bg: '#4a4930', fg: '#ead9a4', border: '#c9a75a', size }); e.on(T + 0.008)(bev(w + 0.03, h + 0.03, 0.02, 0.005), GILT, METAL, [e.X(s), y, 0.011], null, { gloss: 0.6 }); };
  plaque(me[1], (KDOOR[0] + KDOOR[1]) / 2, 2.44, 'KITCHEN — STAFF ONLY', 0.8, 0.15, 50); plaque(me[0], (HALLDOOR[0] + HALLDOOR[1]) / 2, 2.67, 'TOILETS', 0.56, 0.15, 52);
  for (const [g, nm] of [[GENTSDOOR, 'GENTLEMEN'], [LADIESDOOR, 'LADIES']]) { leaf(he[2], g[0] + 0.02, 1, 0.86, false); plaque(he[2], (g[0] + g[1]) / 2, 2.38, nm, 0.62, 0.14, 52); }

  // ---------------------------------------------------------------- the hall: a console table with flowers under a small gilt mirror, prints, an extinguisher
  if (late()) await breath(); { const x = -20.15, z = -15.35, q = O.placer(k.parts, x, z, Math.PI / 2); blk(x - 0.15, z - 0.55, x + 0.15, z + 0.55, 0.84); col(x - 0.15, 0.7, z - 0.55, x + 0.15, 0.84, z + 0.55); q(bev(1.12, 0.03, 0.31, 0.01, 2), OAK, WOOD, [0, 0.825, 0], null, { gloss: 0.5, grain: X1 }); q(bev(1.0, 0.13, 0.25, 0.004), OAKD, WOOD, [0, 0.745, 0], null, { gloss: 0.4, grain: X1 }); for (const s of [-1, 1]) O.front(shift(q, s * 0.25, 0.745, 0.118), 0.46, 0.1, [0, 0, 0], 0, { drawer: true }); q(bev(0.98, 0.022, 0.22, 0.006), OAK, WOOD, [0, 0.17, 0], null, { gloss: 0.4, grain: X1 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) q(turned([[0, 0], [0.016, 0], [0.02, 0.05], [0.014, 0.1], [0.024, 0.14], [0.024, 0.2], [0.014, 0.24], [0.021, 0.46], [0.014, 0.58], [0.024, 0.62], [0.024, 0.7], [0, 0.7]], 10), OAKD, WOOD, [sx * 0.47, 0, sz * 0.095], null, { gloss: 0.45, grain: Y1 });
    q(turned([[0, 0], [0.05, 0], [0.066, 0.05], [0.06, 0.12], [0.034, 0.18], [0.04, 0.21], [0.034, 0.21], [0.028, 0.18], [0, 0.16]], 18), 0x8aa3ad, GLAZE, [0.26, 0.84, 0], null, SHINE); inst(WHITES, surfMat, x, 0.95, z - 0.26, 1, 1.3, 1.1, 1.3); for (let i = 0; i < 5; i++) q(new THREE.BoxGeometry(0.1, 0.0015, 0.21), i % 2 ? 0xd9e2d6 : 0x9fae8c, PAINT, [-0.2 + i * 0.002, 0.842 + i * 0.0016, 0.0], [0, 0.06 * i - 0.1, 0]);
    const e = he[4], [mx, mz] = e.at(e.len / 2, T + 0.02); O.giltFrame(shift(e.on(T + 0.006), e.X(e.len / 2), 1.62, 0), 0.72, 0.59, 0.08); pics.add(O.SHEET.loo, 0.73, 0.6, [mx, 1.62, mz], e.rz); }
  picture(he[1], 2.65, 1.62, 'boats', 0.66, 0.48, 0.055); picture(he[1], 4.85, 1.62, 'shells', 0.3, 0.3, 0.045); picture(me[1], 1.8, 3.22, 'oyster', 0.4, 0.4, 0.055); picture(me[3], 0.63, 1.7, 'shells', 0.42, 0.42, 0.055);
  { const [x, z] = he[1].at(0.45, T + 0.014); extinguisher(k, x, z, he[1].rz, 'H2O'); const [x2, z2] = he[0].at(1.4, T + 0.006); lightSwitch(k, x2, 1.25, z2, he[0].rz, 2); }

  // ---------------------------------------------------------------- the Ladies: two cubicles, a marble-topped vanity under a mirror; the Gents: three urinals, a cubicle, two basins
  const CHROME = 0xd3d7db, WHT = 0xfbfbf8, LAM = 0xcfc6a0, LAMD = 0xbfb58c;
  const PAN = O.thing(p => { const g = turned([[0, 0], [0.105, 0], [0.11, 0.012], [0.098, 0.05], [0.1, 0.14], [0.15, 0.27], [0.178, 0.355], [0.182, 0.385], [0.174, 0.396], [0.13, 0.396], [0.122, 0.37], [0.08, 0.25], [0.0, 0.22]], 26); g.scale(1, 1, 1.28); p(g, WHT, GLAZE, [0, 0, 0.44], null, SHINE); p(bev(0.2, 0.38, 0.3, 0.03, 3), WHT, GLAZE, [0, 0.2, 0.17], null, SHINE);
    p(bev(0.38, 0.36, 0.17, 0.02, 3), WHT, GLAZE, [0, 0.57, 0.1], null, SHINE); p(bev(0.395, 0.03, 0.185, 0.01, 2), WHT, GLAZE, [0, 0.765, 0.1], null, SHINE); p(turned([[0, 0], [0.021, 0], [0.021, 0.006], [0, 0.008]], 14), CHROME, METAL, [0, 0.78, 0.1], null, SHINE);
    const st = turned([[0.108, 0], [0.184, 0], [0.19, 0.008], [0.184, 0.018], [0.116, 0.018], [0.108, 0.01], [0.108, 0]], 26); st.scale(1, 1, 1.26); p(st, WHT, PAINT, [0, 0.4, 0.44], null, { gloss: 0.6 }); const ld = turned([[0, 0], [0.184, 0], [0.19, 0.008], [0.18, 0.018], [0, 0.021]], 26); ld.scale(1, 1, 1.24); ld.rotateX(Math.PI / 2 + 0.12); p(ld, WHT, PAINT, [0, 0.645, 0.215], [0, Math.PI, 0], { gloss: 0.6 });
    for (const s of [-1, 1]) p(new THREE.CylinderGeometry(0.01, 0.01, 0.05, 8), CHROME, METAL, [s * 0.075, 0.412, 0.212], [0, 0, Math.PI / 2], SHINE); });
  const cubicle = (x0, x1, zBack, zFront) => { const d0 = Math.sign(zFront - zBack), zb = zBack + d0 * 0.026, mid = (zb + zFront) / 2, len = Math.abs(zFront - zb), tx = (x0 + x1) / 2;
    for (const x of [x0, x1]) { blk(x - 0.02, Math.min(zb, zFront), x + 0.02, Math.max(zb, zFront), 2.05); col(x - 0.02, 0.1, Math.min(zb, zFront), x + 0.02, 2.05, Math.max(zb, zFront)); S(bev(0.03, 1.87, len, 0.003), LAM, PAINT, [x, 1.085, mid], null, SATIN); S(bev(0.036, 0.03, len + 0.03, 0.004), CHROME, METAL, [x, 2.035, mid], null, SHINE);
      S(turned([[0, 0], [0.032, 0], [0.034, 0.006], [0.014, 0.014], [0.012, 0.15], [0, 0.15]], 12), CHROME, METAL, [x, 0, zFront - d0 * 0.12], null, SHINE); S(bev(0.02, 1.95, 0.034, 0.003), CHROME, METAL, [x, 1.08, zBack + d0 * 0.016], null, SHINE); }
    S(bev(x1 - x0 + 0.04, 0.045, 0.04, 0.008), CHROME, METAL, [tx, 2.04, zFront], null, SHINE); blk(x0, zFront - 0.02, x0 + 0.12, zFront + 0.02, 2.05); S(bev(0.12, 1.87, 0.03, 0.003), LAM, PAINT, [x0 + 0.06, 1.085, zFront], null, SATIN);
    const dw = x1 - x0 - 0.14, a = -d0 * 0.9, q = O.placer(k.parts, x0 + 0.12, zFront, a); q(bev(dw, 1.84, 0.03, 0.003), LAMD, PAINT, [dw / 2, 1.07, 0], null, SATIN); for (const f of [-1, 1]) { q(turned([[0, 0], [0.024, 0], [0.024, 0.008], [0.012, 0.012], [0.012, 0.022], [0, 0.024]], 14).rotateX(Math.PI / 2), CHROME, METAL, [dw - 0.07, 1.0, f * 0.0152], [0, f < 0 ? Math.PI : 0, 0], SHINE); q(new THREE.BoxGeometry(0.022, 0.011, 0.002), 0x2f9e4f, PAINT, [dw - 0.07, 1.045, f * 0.0165]); } for (const y of [0.3, 1.8]) q(bev(0.05, 0.07, 0.04, 0.006), CHROME, METAL, [0.0, y, 0], null, SHINE); q(O.rod([[dw / 2, 1.74, 0.016 * d0], [dw / 2, 1.73, 0.05 * d0], [dw / 2, 1.765, 0.06 * d0]], 0.006, 6, 6), CHROME, METAL, null, null, SHINE);
    for (let t = 0; t <= 4; t++) { const bx = x0 + 0.12 + Math.cos(0.9) * dw * t / 4, bz = zFront + Math.sin(0.9) * dw * t / 4 * d0; k.blockers.push({ x0: bx - 0.03, x1: bx + 0.03, z0: bz - 0.03, z1: bz + 0.03, y1: 1.95, pad: 0.15 }); }   // (the door's footprint: a row of posts)
    inst(PAN, surfMat, tx, 0, zBack + d0 * 0.005, d0 > 0 ? 0 : Math.PI); blk(tx - 0.2, Math.min(zBack, zBack + d0 * 0.7), tx + 0.2, Math.max(zBack, zBack + d0 * 0.7), 0.45); col(tx - 0.19, 0, Math.min(zBack, zBack + d0 * 0.66), tx + 0.19, 0.41, Math.max(zBack, zBack + d0 * 0.66)); col(tx - 0.19, 0, Math.min(zBack, zBack + d0 * 0.19), tx + 0.19, 0.78, Math.max(zBack, zBack + d0 * 0.19));
    { const rx = x1 - 0.016, rz = zBack + d0 * 0.66; S(bev(0.012, 0.05, 0.05, 0.006), CHROME, METAL, [rx - 0.006, 0.76, rz], null, SHINE); S(O.rod([[rx - 0.01, 0.76, rz], [rx - 0.062, 0.757, rz], [rx - 0.066, 0.75, rz + d0 * 0.03], [rx - 0.066, 0.75, rz + d0 * 0.15]], 0.005, 9, 6), CHROME, METAL, null, null, SHINE); looRoll(k, rx - 0.066, 0.697, rz + d0 * 0.085, Math.PI / 2, true); }
    { const g = turned([[0, 0], [0.045, 0], [0.05, 0.01], [0.052, 0.1], [0.03, 0.12], [0.008, 0.13], [0.008, 0.36], [0.014, 0.38], [0, 0.39]], 14); S(g, CHROME, METAL, [x0 + 0.12, 0, zBack + d0 * 0.12], null, SHINE); } };
  if (late()) await breath(); cubicle(-23.86, -22.9, -21.72, -20.5); cubicle(-22.9, -21.94, -21.72, -20.5); if (late()) await breath(); cubicle(-20.3, -19.3, -23.72, -22.4);
  for (const x of [-23.02, -22.06]) { S(bev(0.16, 0.5, 0.34, 0.02, 2), 0xf1f0ea, PAINT, [x - 0.02, 0.26, -21.5], null, SATIN); S(bev(0.15, 0.03, 0.2, 0.01), 0xd9d8d0, PAINT, [x - 0.02, 0.515, -21.46], null, SATIN); }      // (a sanitary bin in each)
  const vanity = (x, z0, z1, n) => { const m = (z0 + z1) / 2, w = z1 - z0; blk(x - 0.48, z0, x, z1, 0.86); col(x - 0.5, 0.8, z0, x, 0.86, z1); S(bev(0.52, 0.045, w + 0.04, 0.01, 2), 0xe9e4d8, STONE, [x - 0.26, 0.8375, m], null, { gloss: 0.75 }); S(bev(0.018, 0.1, w + 0.04, 0.005), 0xe9e4d8, STONE, [x - 0.01, 0.91, m], null, { gloss: 0.75 }); R(x - 0.44, z0 + 0.02, x, z1 - 0.02, 0.68, 0.475, OLIVED); R(x - 0.4, z0 + 0.03, x, z1 - 0.03, 0.135, 0.0675, 0x2b2a22);
    const nd = Math.max(2, Math.round(w / 0.42)), fw = (w - 0.06) / nd; for (let i = 0; i < nd; i++) { const g = O.panel(fw - 0.03, 0.62); g.translate(-(fw - 0.03) / 2, 0, 0); S(bev(0.016, 0.65, fw - 0.012, 0.004), OLIVE, PAINT, [x - 0.447, 0.485, z0 + 0.03 + (i + 0.5) * fw], null, SATIN); S(g, OLIVE, PAINT, [x - 0.4555, 0.175, z0 + 0.03 + (i + 0.5) * fw], [0, -Math.PI / 2, 0], SATIN); S(new THREE.SphereGeometry(0.013, 10, 7), BRASS, METAL, [x - 0.475, 0.72, z0 + 0.03 + (i + 0.5 + (i % 2 ? -0.38 : 0.38)) * fw], null, SHINE); }
    for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * w / n; S(turned([[0, 0.0], [0.07, 0], [0.12, 0.02], [0.165, 0.075], [0.172, 0.11], [0.166, 0.114], [0.158, 0.106], [0.11, 0.036], [0.02, 0.022], [0, 0.022]], 28), WHT, GLAZE, [x - 0.27, 0.86, z], null, SHINE); S(turned([[0, 0.0225], [0.018, 0.0235], [0.016, 0.026], [0, 0.027]], 12), CHROME, METAL, [x - 0.27, 0.86, z], null, SHINE); col(x - 0.44, 0.86, z - 0.17, x - 0.1, 0.975, z + 0.17);
      S(turned([[0, 0], [0.024, 0], [0.024, 0.008], [0.014, 0.014], [0.013, 0.16], [0, 0.17]], 12), CHROME, METAL, [x - 0.065, 0.86, z], null, SHINE); S(O.rod([[x - 0.065, 1.0, z], [x - 0.068, 1.06, z], [x - 0.12, 1.085, z], [x - 0.18, 1.06, z], [x - 0.19, 1.02, z]], 0.0095, 12, 8), CHROME, METAL, null, null, SHINE); S(bev(0.012, 0.012, 0.075, 0.004), CHROME, METAL, [x - 0.065, 1.03, z + 0.035], null, SHINE); }
    const sz = n > 1 ? m : z1 - 0.12; for (const [dz, c] of [[-0.045, 0x6a4a24], [0.045, 0xe9e6da]]) { S(turned([[0, 0], [0.03, 0], [0.032, 0.006], [0.032, 0.11], [0.012, 0.13], [0.01, 0.14], [0, 0.14]], 14), c, GLAZE, [x - 0.12, 0.86, sz + dz], null, SHINE); S(O.rod([[x - 0.12, 0.99, sz + dz], [x - 0.12, 1.025, sz + dz], [x - 0.155, 1.028, sz + dz], [x - 0.162, 1.018, sz + dz]], 0.004, 8, 6), 0x1b1b1e, PAINT, null, null, SATIN); }      // soap and hand cream
    const mw = w - 0.06, mh = 0.8, my = 1.52; O.giltFrame((g, c, kd, at, rot, o) => { if (rot) { if (rot[2]) g.rotateZ(rot[2]); if (rot[0]) g.rotateX(rot[0]); } if (at) g.translate(...at); S(g, c, kd, [x - 0.014, my, m], [0, -Math.PI / 2, 0], o); }, mw - 0.1, mh - 0.1, 0.06, { beads: true, carve: false }); pics.add(O.SHEET.loo, mw - 0.09, mh - 0.09, [x - 0.03, my, m], -Math.PI / 2);
    S(bev(0.05, 0.05, mw * 0.72, 0.012), BRASS, METAL, [x - 0.03, 2.045, m], null, SHINE); glow.add(() => new THREE.CylinderGeometry(0.02, 0.02, mw * 0.68, 12).rotateX(Math.PI / 2), () => [1, 0.97, 0.88], [x - 0.085, 2.03, m]); for (const s of [-1, 1]) S(bev(0.07, 0.03, 0.02, 0.005), BRASS, METAL, [x - 0.06, 2.035, m + s * mw * 0.34], null, SHINE); k.halo(x - 0.1, 2.03, m, 0.5, 0xffeecb); lit(x - 0.5, 2.0, m, 0.9, 3.0); };
  if (late()) await breath(); vanity(-20.472, -21.62, -20.7, 1); if (late()) await breath(); vanity(-16.832, -22.1, -20.55, 2);
  // the urinals: a slab of porcelain with its bowl, a flush pipe up to the long one under the window, a screen between each
  if (late()) await breath(); { const z = -23.72 + 0.012, URN = O.thing(p => { const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; pts.push([-0.17 * Math.cos(a), 0.44 + 0.17 * Math.sin(a) * 0.55]); } for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; pts.push([0.17 * Math.cos(a), 0.17 - 0.17 * Math.sin(a)]); } p(O.flat(pts, 0.05), WHT, GLAZE, [0, 0, 0], null, SHINE);
      p(O.relief(0.33, 0.58, 16, 16, (x, y) => { const u = (x - 0.165) / 0.165, v = y / 0.58, hw = Math.sqrt(Math.max(0, 1 - u * u)); return hw * (0.05 + 0.2 * Math.exp(-((v - 0.14) ** 2) / 0.02) * (v < 0.14 ? 1 : 1) + 0.05 * v); }).translate(-0.165, 0, 0), WHT, GLAZE, [0, 0.0, 0.03], null, SHINE);
      const b = turned([[0, 0.0], [0.05, 0.0], [0.11, 0.05], [0.145, 0.13], [0.152, 0.18], [0.144, 0.184], [0.132, 0.17], [0.09, 0.08], [0, 0.05]], 24); b.scale(1, 1, 0.95); p(b, WHT, GLAZE, [0, 0.0, 0.17], null, SHINE); p(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 10), CHROME, METAL, [0, 0.055, 0.17], null, SHINE); p(bev(0.05, 0.02, 0.05, 0.006), 0x3f8fd8, PAINT, [0.03, 0.068, 0.19], null, SATIN);
      p(turned([[0, 0], [0.03, 0], [0.034, -0.02], [0.02, -0.05], [0.02, -0.16], [0, -0.16]].reverse(), 12), CHROME, METAL, [0, 0.0, 0.13], null, SHINE); p(new THREE.CylinderGeometry(0.009, 0.009, 0.42, 8), CHROME, METAL, [0, 0.72, 0.035], null, SHINE); p(turned([[0, 0], [0.02, 0], [0.02, 0.03], [0, 0.034]], 12), CHROME, METAL, [0, 0.52, 0.035], null, SHINE); }, false);
    for (let i = 0; i < 3; i++) { const ux = -18.9 + i * 0.75; inst(URN, surfMat, ux, 0.56, z, 0); blk(ux - 0.22, -23.72, ux + 0.22, -23.32, 1.1); col(ux - 0.17, 0.5, -23.72, ux + 0.17, 1.1, -23.38); if (i < 2) { S(bev(0.022, 0.86, 0.42, 0.006), LAM, PAINT, [ux + 0.375, 1.02, -23.5], null, SATIN); for (const y of [0.72, 1.32]) S(bev(0.05, 0.05, 0.05, 0.006), CHROME, METAL, [ux + 0.375, y, -23.695], null, SHINE); } }
    S(new THREE.CylinderGeometry(0.012, 0.012, 1.56, 10), CHROME, METAL, [-18.15, 1.5, z + 0.035], [0, 0, Math.PI / 2], SHINE); S(O.rod([[-17.37, 1.5, z + 0.035], [-17.33, 1.49, z + 0.035], [-17.325, 1.4, z + 0.035], [-17.325, 0.04, z + 0.035]], 0.012, 12, 8), CHROME, METAL, null, null, SHINE); }
  for (const [x, z] of [[-23.3, -20.25], [-21.2, -20.5], [-19.6, -22.0], [-17.9, -22.9], [-18.4, -20.7]]) { S(turned([[0.07, 0], [0.085, -0.004], [0.088, 0]].reverse(), 20), 0xf3f1ea, PAINT, [x, H, z]); glow.add(() => { const g = new THREE.CircleGeometry(0.071, 18); g.rotateX(Math.PI / 2); return g; }, () => [1, 0.98, 0.93], [x, H - 0.003, z]); k.halo(x, H - 0.05, z, 0.5, 0xfff2da); }
  // hand dryers, bins, a cloakroom picture, the switches by the doors
  const dryer = (e, s) => { const q = e.on(T + 0.012), x = e.X(s), y = 1.2; q(bev(0.26, 0.3, 0.16, 0.05, 4), CHROME, METAL, [x, y, 0.08], null, { gloss: 0.95 }); q(turned([[0, 0], [0.03, 0], [0.034, -0.02], [0.034, -0.05], [0.026, -0.05], [0.024, -0.01]].reverse(), 14), 0x2b2c30, PAINT, [x, y - 0.14, 0.09]); q(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 12), 0x1e62c8, GLAZE, [x + 0.07, y - 0.09, 0.1605], [Math.PI / 2, 0, 0], SHINE); };
  dryer(le[2], 0.3); dryer(ge[2], 2.25); for (const [x, z] of [[-20.62, -20.2], [-17.0, -20.1]]) { S(turned([[0, 0], [0.11, 0], [0.115, 0.01], [0.115, 0.4], [0.12, 0.41], [0.118, 0.43], [0.06, 0.46], [0, 0.465]], 20), CHROME, METAL, [x, 0, z], null, SHINE); blk(x - 0.12, z - 0.12, x + 0.12, z + 0.12, 0.45); }
  picture(ge[3], 2.0, 1.55, 'boats', 0.5, 0.36, 0.045, T + 0.012); picture(le[2], 2.7, 1.55, 'oyster', 0.34, 0.34, 0.045, T + 0.012);

  // ---------------------------------------------------------------- the kitchen extension: dry stores, the walk-in cold room, pastry, the prep island
  { const SS = 0xc8ccd2, SSL = 0xdfe2e6, SSD = 0x9aa0a8;
    // racks of dry stores along the top wall
    const rz0 = -14.355, rz1 = -13.85;
    for (const [x0, x1] of [[-16.2, -15.1], [-15.0, -13.9]]) { for (const y of [0.25, 0.75, 1.25, 1.75]) R(x0, rz0, x1, rz1, 0.025, y, 0xb8bcc2, { collide: true }); for (const x of [x0, x1]) for (const z of [rz0, rz1]) k.box(0.025, 1.85, 0.025, x, 0.925, z, SSD); blk(x0, rz0, x1, rz1, 1.9);
      let i = 0; for (const y of [0.25, 0.75, 1.25, 1.75]) for (let x = x0 + 0.13; x < x1 - 0.1; x += 0.2, i++) { const t = (i * 7) % 5;
        if (t === 0) k.cyl(0.075, 0.075, 0.16, x, y + 0.09, (rz0 + rz1) / 2, [0xc62828, 0x2e7d32, 0xf9a825][i % 3], 12);
        else if (t === 1) R(x - 0.08, rz0 + 0.06, x + 0.08, rz1 - 0.06, 0.12, y + 0.07, 0xf0f0f0);
        else if (t === 2) R(x - 0.09, rz0 + 0.05, x + 0.09, rz1 - 0.05, 0.32, y + 0.17, 0xe8dcc0);
        else if (t === 3) for (let b = 0; b < 3; b++) k.cyl(0.025, 0.025, 0.2, x - 0.05 + b * 0.05, y + 0.11, (rz0 + rz1) / 2, [0x3a7a2a, 0x8a1a1a, 0xe8d890][b], 8);
        else R(x - 0.08, rz0 + 0.06, x + 0.08, rz1 - 0.06, 0.18, y + 0.1, 0xb8905a); } }
    k.label('DRY STORE — FIFO! (RONNIE: THAT IS NOT A SNACK CUPBOARD)', 1.4, 0.24, [-15.05, 2.15, -14.36], [0, 0, 0], { bg: '#fff', fg: '#1f4fbf', border: '#1f4fbf', size: 30 });
    // the walk-in cold room in the top-right corner: steel box, a heavy door with a strip curtain inside, a thermometer, the compressor
    const wx0 = -12.95, wx1 = -10.315, wz0 = -14.37, wz1 = -12.35;
    R(wx0, wz0, wx1, wz1, 2.4, 1.2, SSL, { collide: true, block: true }); R(wx0 - 0.01, wz1 - 0.01, wx1, wz1 + 0.01, 0.12, 2.36, SSD);
    R(-12.2, wz1, -11.3, wz1 + 0.06, 2.0, 1.0, 0xe8eaec); blk(-12.22, wz1, -11.32, wz1 + 0.13, 2.0);      // (the door, its hinges and handle: solid)
    R(-12.22, wz1 + 0.06, -12.12, wz1 + 0.12, 0.3, 1.05, 0x888888); R(-11.42, wz1 + 0.06, -11.32, wz1 + 0.12, 0.3, 1.05, 0x888888);
    k.box(0.06, 0.4, 0.06, -11.45, 1.05, wz1 + 0.13, 0x555555); R(-11.2, wz1, -10.9, wz1 + 0.02, 0.2, 1.55, 0x222222); k.label('2°C', 0.26, 0.16, [-11.05, 1.55, wz1 + 0.021], [0, 0, 0], { bg: '#111', fg: '#39ff14', border: null, size: 60 });
    if (late()) await breath(); k.label('WALK-IN COLD ROOM\u00a0—\u00a0KEEP SHUT. RONNIE: NO.', 1.1, 0.2, [-11.62, 2.2, wz1 + 0.012], [0, 0, 0], { bg: '#fff', fg: '#c62828', border: '#c62828', size: 32 });
    R(wx0 + 0.3, wz0 + 0.3, wx0 + 1.2, wz0 + 1.1, 0.4, 2.6, 0x9aa0a8); for (let i = 0; i < 6; i++) R(wx0 + 0.32 + i * 0.14, wz0 + 0.32, wx0 + 0.36 + i * 0.14, wz0 + 1.08, 0.36, 2.6, 0x5a6068);
    // the pastry bench on the right-hand wall: a planetary mixer, flour bins, rolling pins, a tray of pies going out
    const px1 = -10.28, px0 = px1 - 0.72, pz0 = -12.15, pz1 = -10.3;
    R(px0, pz0, px1, pz1, 0.9, 0.45, SS, { collide: true, block: true }); R(px0 - 0.02, pz0, px1, pz1, 0.04, 0.92, 0xe0d4b8, { collide: true });   // a beech top for pastry
    k.cyl(0.13, 0.15, 0.1, px1 - 0.3, 0.99, pz0 + 0.35, 0xeeeeee, 14); k.box(0.16, 0.5, 0.16, px1 - 0.18, 1.2, pz0 + 0.35, 0xeeeeee); k.box(0.36, 0.14, 0.2, px1 - 0.3, 1.5, pz0 + 0.35, 0xeeeeee); k.cyl(0.15, 0.11, 0.2, px1 - 0.38, 1.12, pz0 + 0.35, 0xd0d4d8, 16);   // the mixer
    k.cyl(0.03, 0.03, 0.42, px0 + 0.3, 0.955, pz0 + 0.95, 0xc89a5a, 10); R(px0 + 0.08, pz0 + 1.1, px1 - 0.08, pz1 - 0.1, 0.02, 0.93, 0x9aa0a8);
    for (let i = 0; i < 6; i++) { k.cyl(0.07, 0.06, 0.04, px0 + 0.2 + (i % 2) * 0.3, 0.96, pz0 + 1.25 + Math.floor(i / 2) * 0.17, 0xc8863a, 14); }   // pies
    k.spawns.push(new THREE.Vector3(px0 + 0.35, 1.0, pz0 + 1.4));
    k.label('PASTRY', 0.6, 0.18, [px1 - 0.012, 2.1, (pz0 + pz1) / 2], [0, -Math.PI / 2, 0], { bg: '#fff', fg: '#2e1408', border: '#d4af37', size: 60 });
    // the prep island in the middle: steel table, under-shelf of pans, boards with veg on, a stack of plates for the restaurant
    const ix0 = -13.0, ix1 = -11.65, iz0 = -11.9, iz1 = -10.95;
    R(ix0, iz0, ix1, iz1, 0.04, 0.9, SSL, { collide: true }); R(ix0 + 0.05, iz0 + 0.05, ix1 - 0.05, iz1 - 0.05, 0.025, 0.3, SS);
    for (const [x, z] of [[ix0 + 0.04, iz0 + 0.04], [ix1 - 0.04, iz0 + 0.04], [ix0 + 0.04, iz1 - 0.04], [ix1 - 0.04, iz1 - 0.04]]) k.box(0.04, 0.9, 0.04, x, 0.45, z, SSD);
    blk(ix0, iz0, ix1, iz1, 0.92);
    R(ix0 + 0.1, iz0 + 0.1, ix0 + 0.55, iz0 + 0.45, 0.025, 0.935, 0x2e7d32, { collide: true }); for (let i = 0; i < 5; i++) P(new THREE.SphereGeometry(0.035, 8, 6), [0xd84315, 0xf9a825, 0x2e7d32][i % 3], [ix0 + 0.18 + i * 0.07, 0.97, iz0 + 0.27]);
    R(ix1 - 0.6, iz0 + 0.1, ix1 - 0.15, iz0 + 0.45, 0.025, 0.935, 0xc89a5a, { collide: true });      // (the trays solid: no food spot dropped in among the fruit and the rolls) for (let i = 0; i < 4; i++) P(new THREE.SphereGeometry(0.04, 8, 6), 0xf4e8c0, [ix1 - 0.5 + i * 0.1, 0.97, iz0 + 0.28]);
    for (let i = 0; i < 12; i++) k.cyl(0.13, 0.12, 0.012, ix1 - 0.35, 0.93 + i * 0.013, iz1 - 0.25, 0xffffff, 16);
    k.colliders.push({ min: new THREE.Vector3(ix1 - 0.47, 0.92, iz1 - 0.37), max: new THREE.Vector3(ix1 - 0.23, 0.93 + 11 * 0.013 + 0.006, iz1 - 0.13) });      // (the plate stack's solid: no food spot dropped into it)
    for (let i = 0; i < 3; i++) k.cyl(0.14, 0.13, 0.12, ix0 + 0.3 + i * 0.4, 0.3725, (iz0 + iz1) / 2, 0x9aa0a8, 14);
    k.spawns.push(new THREE.Vector3((ix0 + ix1) / 2, 1.0, (iz0 + iz1) / 2));
    // a hand basin between the racks and the cold room, a trolley of clean plates by the door, bins, the strip lights
    R(-13.75, -14.355, -13.25, -14.0, 0.12, 0.85, 0xf4f4f2); k.cyl(0.012, 0.012, 0.18, -13.5, 1.0, -14.3, 0xd0d0d0, 6); R(-13.7, -14.355, -13.3, -14.3, 0.32, 1.35, 0xe8e8e8);
    k.label('NOW WASH YOUR HANDS', 0.4, 0.14, [-13.5, 1.72, -14.354], [0, 0, 0], { bg: '#fff', fg: '#1f4fbf', border: '#1f4fbf', size: 36 });
    { const tx = -15.15, tz = -13.15; for (const y of [0.15, 0.55, 0.95]) R(tx - 0.32, tz - 0.25, tx + 0.32, tz + 0.25, 0.02, y, SS); for (const dx of [-0.3, 0.3]) for (const dz of [-0.23, 0.23]) k.box(0.025, 1.0, 0.025, tx + dx, 0.5, tz + dz, SSD);
      for (const y of [0.16, 0.56, 0.96]) for (let i = 0; i < 9; i++) k.cyl(0.12, 0.11, 0.012, tx - 0.12, y + 0.02 + i * 0.013, tz, 0xffffff, 16);
      blk(tx - 0.34, tz - 0.27, tx + 0.34, tz + 0.27, 1.0); }
    for (const [i, z] of [-9.35, -9.85].entries()) { k.cyl(0.22, 0.2, 0.75, -10.55, 0.375, z, [0x2e7d32, 0x37474f][i], 12, { block: true }); k.cyl(0.23, 0.23, 0.04, -10.55, 0.77, z, [0x2e7d32, 0x37474f][i], 12); }
    for (const z of [-13.4, -10.6]) for (const x of [-15.3, -12.3]) { if (!inPoly(REST.kitchen, x, z + 0.65)) continue;      // (the one this leaves out hung in the restaurant, over the kitchen's door)
      k.box(0.14, 0.06, 1.3, x, H - 0.04, z, 0xffffff); k.lamp(x, H - 0.08, z, 0xf4fbff, 0.08, false); }
    k.pool(-13.5, 0, -11.6, 4.5, 0xf4fbff);
    if (late()) await breath(); k.label('RESTAURANT KITCHEN — RONNIE MAY NOT ENTER (HE HAS ENTERED)', 1.6, 0.26, [-10.29, 2.5, -9.8], [0, -Math.PI / 2, 0], { bg: '#222', fg: '#ffd400', border: null, size: 34 });
  }

  // ---------------------------------------------------------------- the sign over the way in from the pub, food spots on the tables, and what's all one thing: the glow, the pictures, the views
  k.label('THE OYSTERFLEET — THE PUB & THE BAR', 1.9, 0.3, [-14.6, 2.72, 3.6], [0, -Math.PI / 2, 0], { bg: '#4a4930', fg: '#ead9a4', border: '#c9a75a', size: 44 }); S(bev(0.022, 0.34, 1.94, 0.005), GILT, METAL, [-14.586, 2.72, 3.6], null, { gloss: 0.6 });
  spawnsOn.forEach(([x, z]) => { k.spawns.push(new THREE.Vector3(x, TY + 0.08, z)); });      // (foods.js finds more round each: about as many as there were)
  if (late()) await breath(); glow.build(scene); pics.build(scene); panes.build(scene);
}
