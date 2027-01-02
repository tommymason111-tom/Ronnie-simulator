// The Oysterfleet's restaurant, built off the left of the pub from the hand-drawn plan and made to look like the owner's
// photos of the real one (its things: restObjects.js). The main dining room is a pavilion: eight-sided, a high cream ceiling
// that slopes down to white gothic windows with dark wood blinds all round it; the bar down its right-hand side with split
// slate under a pale stone top and a wall of wine behind it up to the ceiling; white-clothed tables laid for dinner,
// buttoned velvet benches along the windows and back to back down the middle, a candle chandelier here and there. Through
// the wide opening a side room in olive damask and panelling with the long table and the big gilt mirror; a pair of
// glazed doors out to the yard; the kitchen extended up so the restaurant has its own kitchen door next to the bar.
import * as THREE from './three.js';
import { part } from '../geo.js';
import { canvasTex, tileTex, floorWear } from './kit.js';
import { made } from './standin.js';
import { bev, cushion, turned, moulding, OAKW as WOOD, FABRIC, LEATHER, METAL, GLAZE, PAINT, STONE } from './surface.js';
import { seeded, extinguisher, callPoint, lightSwitch, socket } from './pubDress.js';
import { pottedPlant } from './outdoor.js';
import { late, breath } from '../breath.js';
import * as O from './restObjects.js';
const { OAK, OAKD, OAKL, WENGE, WENGEL, OLIVE, OLIVED, CREAM, WHITE, GILT, BRASS, BRONZE, LINEN, STEEL, BLACK, Y1, X1 } = O;

const H = 3.0, T = 0.08;
export const REST_H = 3.93;         // the main dining room is taller than the rest of the building
const RH = REST_H;
// ---- the rooms (metres; the pub's restaurant entrance corridor is x -14.4..-9.72, z 2.04..5.16; the pub kitchen x -14.4..-9.72, z -8.88..2.04)
export const REST = {
  main: [[-26.26, -14.45], [-16.88, -14.45], [-13.8, -9.78], [-14.4, -8.88], [-14.4, 2.04], [-14.4, 5.16], [-17.6, 10.24], [-27.38, 10.24], [-29.2, 6.74], [-29.2, -10.9]],
  side: [[-39.0, -8.52], [-29.2, -8.52], [-29.2, 3.24], [-39.0, 3.24]],
  kitchen: [[-16.88, -14.45], [-10.2, -14.45], [-10.2, -8.88], [-14.4, -8.88], [-13.8, -9.78]],
};
export const REST_BOUNDS = { x0: -39.4, z0: -14.9 };      // (a whole number of 30 cm squares from where it was, -24.2: every path indoors is where it was)
const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const pi = poly[i], pj = poly[j], xi = pi[0], zi = pi[1], xj = pj[0], zj = pj[1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const REST_IN = ['main', 'side'];
export const inRestaurant = (x, z) => { for (let i = 0; i < REST_IN.length; i++) if (inPoly(REST[REST_IN[i]], x, z)) return true; return false; };      // (nothing made per point)
export const inNewArea = (x, z) => inRestaurant(x, z) || inPoly(REST.kitchen, x, z);

// ---- an edge of a room: where it starts, how long it is, which way it runs, the way into the room
const edgeOf = (poly, i) => { const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  let nx = -uz, nz = ux; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (!inPoly(poly, mx + nx * 0.3, mz + nz * 0.3)) { nx = -nx; nz = -nz; }
  return { ax: a[0], az: a[1], len, ux, uz, nx, nz, ry: Math.atan2(-uz, ux), at: (s, d = 0) => [a[0] + ux * s + nx * d, a[1] + uz * s + nz * d] }; };
// ---- THE WINDOWS, one list for the inside and the outside: [room, edge, how far along it, lights across (62cm each), sill, head, kind]
// gothic: a white frame, the lights' bars crossing in pointed arches in the top half; exit: the glazed fire door (the same
// arches, a push bar inside)
const LIGHT = 0.62, WINS = [
  ['main', 0, 1.45, 3, 1.0, 2.6], ['main', 0, 4.35, 3, 1.0, 2.6],                                     // the front
  ['main', 9, 2.3, 4, 1.0, 2.6], ['main', 8, 16.45, 3, 1.0, 2.6],                                     // the front's corner, and round it
  ['main', 8, 1.75, 3, 1.0, 2.6], ['main', 7, 3.0, 2, 1.0, 2.6], ['main', 7, 1.15, 0, 0, 2.35, 'exit'],   // the far corner, with the fire door
  ['main', 6, 8.08, 4, 1.0, 2.6], ['main', 6, 4.89, 4, 1.0, 2.6], ['main', 6, 1.7, 4, 1.0, 2.6],      // the back
  ['main', 5, 3.5, 4, 1.0, 2.6],                                                                     // the corner by the way in
  ['side', 0, 1.75, 3, 1.0, 2.5], ['side', 0, 8.05, 3, 1.0, 2.5], ['side', 2, 3.05, 3, 1.0, 2.5], ['side', 2, 6.75, 3, 1.0, 2.5],
];
// every window as it's seen inside: [x, z, nx, nz, width, sillY, headY, kind]: on the wall's line (its middle), n pointing outdoors, the glass's own size
export const REST_WIN = WINS.map(([room, i, s, n, y0, y1, kind = 'gothic']) => { const e = edgeOf(REST[room], i), [x, z] = e.at(s); return [x, z, -e.nx, -e.nz, kind === 'gothic' ? n * LIGHT : kind === 'exit' ? 1.0 : n, y0, y1, kind]; });
// the glazed doors out to the yard, in the front wall (the main room's edge 0): how far along it from and to, and how high. pub.js leaves the brick out there
export const REST_DOOR = [7.3, 8.8, 2.45];
// WHAT'S INSIDE THEM, where the owner's photos have it (the glass out there and the blinds in here are two skins of one solid
// wall: nobody sees through): [room, edge, how far along it, width, lights across, sill, head, kind, its blind: how far down, how far shut]
const SILL = 0.92, HEAD = 2.64, INSIDE = [
  ['main', 0, 0.94, 1.62, 3, SILL, HEAD, 'gothic', [1, 1.25]], ['main', 0, 5.46, 1.84, 3, SILL, HEAD, 'gothic', [1, 1.25]],      // the front, either side of the long curtain
  ['main', 9, 0.5, 0.62, 1, SILL, HEAD, 'gothic', [1, 0.12]], ['main', 9, 2.63, 3.1, 5, SILL, HEAD, 'gothic', [1, 0.12]],      // the front's corner: a narrow one and the wide one
  ['main', 8, 17.03, 0.92, 2, 0, 2.6, 'exit'], ['main', 8, 1.75, 1.86, 3, SILL, HEAD, 'gothic', [1, 0.25]],
  ['main', 7, 3.0, 1.24, 2, SILL, HEAD, 'gothic', [1, 1.25]], ['main', 7, 1.15, 1.0, 2, 0, 2.6, 'exit'],
  ['main', 6, 8.08, 2.48, 4, SILL, HEAD, 'gothic', [1, 0.12]], ['main', 6, 4.89, 2.48, 4, SILL, HEAD, 'gothic', [0, 0]], ['main', 6, 1.7, 2.48, 4, SILL, HEAD, 'gothic', [1, 0.3]],
  ['main', 5, 3.5, 2.48, 4, SILL, HEAD, 'gothic', [1, 0.12]],
  ['side', 0, 1.75, 1.86, 3, 1.0, 2.5, 'gothic', [1, 0.3]], ['side', 0, 8.05, 1.86, 3, 1.0, 2.5, 'gothic', [0, 0]], ['side', 2, 3.05, 1.86, 3, 1.0, 2.5, 'gothic', [1, 1.2]], ['side', 2, 6.75, 1.86, 3, 1.0, 2.5, 'gothic', [0, 0]],
];
// ---- the dining room's ceiling: the underside of the pavilion's roof, measured off the owner's photos. From REST_EAVE at the
// outside walls it slopes up over REST_SLOPE metres to flat at REST_H; along the kitchen's wall it comes down a little too (SLOPES)
export const REST_EAVE = 2.7, REST_SLOPE = 2.5, UP = (REST_H - REST_EAVE) / REST_SLOPE;
export const REST_OUT = [0, 5, 6, 7, 8, 9];      // (the main room's edges that the slope comes down to)
export const REST_WALL = 3.16;      // how high the outside walls' own boxes go: under the slates, which are 3.2 over these walls (and rise 60cm a metre inwards). Nothing in here may stand above its own ceiling (restCeil): it'd come out through the roof
// (each slope: a spot on the line it starts from, the way it climbs (level, into the room), how high it is there, how much it climbs in a metre.
// The last one: along the kitchen's angled wall, where the slates over it (oysterExterior.js) are lower: the ceiling stays 20cm under those)
const SLOPES = REST_OUT.map(i => { const e = edgeOf(REST.main, i); return [e.ax + e.nx * 0.08, e.az + e.nz * 0.08, e.nx, e.nz, REST_EAVE, UP]; });
{ const e = edgeOf(REST.main, 1); SLOPES.push([e.ax, e.az, e.nx, e.nz, 3.65, 0.488]); }
// (and the fold over the screen between the bar and the way in: the ceiling comes down to the top of it on both sides and round its end, at the
// same slope. The highest of the three is the ceiling there)
const SCREEN = { x0: -17.9, x1: -14.83, z0: 2.02, z1: 2.14 }, FALLS = [[0, SCREEN.z0, 0, -1, REST_EAVE, UP], [0, SCREEN.z1, 0, 1, REST_EAVE, UP], [SCREEN.x0, 0, -1, 0, REST_EAVE, UP]];
const onSlope = ([ax, az, nx, nz, y, up], x, z) => y + up * ((x - ax) * nx + (z - az) * nz);
export const restCeil = (x, z) => { let y = REST_H, f = 0; for (const q of SLOPES) y = Math.min(y, onSlope(q, x, z)); for (const q of FALLS) f = Math.max(f, onSlope(q, x, z)); return Math.max(REST_EAVE, Math.min(y, f)); };

// ---- textures
// oak boards, 16cm wide: honey brown, each board its own tone, a fine grain along it, butted ends, a dark line between them
const boardTex = () => canvasTex(512, 512, (g, w, h) => { const r = seeded(1, 1), rows = 8, rh = h / rows;
  for (let j = 0; j < rows; j++) { let x = -r() * 300; while (x < w) { const len = 230 + r() * 210, sh = 0.93 + r() * 0.13, c = [140 * sh, 106 * sh, 80 * sh * (0.94 + r() * 0.1)].map(Math.round), y0 = j * rh; g.fillStyle = `rgb(${c})`; g.fillRect(x, y0, len, rh);
      for (let i = 0; i < 26; i++) { const y = y0 + 2 + r() * (rh - 4), a = r() * 0.16; g.strokeStyle = r() < 0.7 ? `rgba(78,46,20,${a})` : `rgba(226,184,130,${a * 0.8})`; g.lineWidth = 0.6 + r() * 1.2; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y + (r() - 0.5) * 7, x + len * 0.6, y + (r() - 0.5) * 7, x + len, y + (r() - 0.5) * 4); g.stroke(); }
      if (r() < 0.4) { const kx = x + len * r(), ky = y0 + rh * (0.3 + r() * 0.4); for (let q = 4; q > 0; q--) { g.strokeStyle = `rgba(70,38,16,${0.12 + 0.05 * (4 - q)})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(kx, ky, q * 4, q * 1.8, 0, 0, 7); g.stroke(); } }
      g.fillStyle = 'rgba(40,20,8,0.4)'; g.fillRect(x, y0, 1.3, rh); x += len; }
    g.fillStyle = 'rgba(36,18,8,0.42)'; g.fillRect(0, j * rh, w, 1.5); g.fillStyle = 'rgba(255,226,180,0.14)'; g.fillRect(0, j * rh + 1.8, w, 1.2); } });
// the carpet: dark brown plum, a fine scrolling vine all over it a shade or two lighter, the pile in rows
const scrollTex = () => canvasTex(512, 512, (g, w, h) => { const r = seeded(2, 2); g.fillStyle = '#4a3532'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(104,74,74,0.3)' : 'rgba(24,12,14,0.3)'; g.fillRect(r() * w, r() * h, 1.6, 1.6); }
  // (a sprig: a stem that curls in on itself, a smaller one off it the other way, three leaves; drawn nine times round so it meets itself at the edges)
  const line = (x, y, a, n, st, d, k0, k1, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); const at = []; for (let i = 0; i < n; i++) { x += Math.cos(a) * st; y += Math.sin(a) * st; a += d * (k0 + k1 * i); g.lineTo(x, y); at.push([x, y, a]); } g.stroke(); return at; };
  const sprig = (x, y, a, s, d, c) => { const q = line(x, y, a, 24, 1.7 * s, d, 0.03, 0.021, c, 1.9), b = q[4], e = q[2]; line(b[0], b[1], b[2] - d * 0.9, 16, 1.4 * s, -d, 0.08, 0.034, c, 1.7); g.fillStyle = c; for (const [l, o] of [[e, -1.1], [q[11], 1.0], [q[15], -1.2]]) { g.beginPath(); g.ellipse(l[0] + Math.cos(l[2] + o * d) * 4 * s, l[1] + Math.sin(l[2] + o * d) * 4 * s, 5.2 * s, 2.1 * s, l[2] + o * d, 0, 7); g.fill(); } };
  const N = 11, S = w / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + (j % 2) / 2 + 0.25 * r()) * S, y = (j + 0.25 * r()) * S, a = r() * 6.28, d = r() < 0.5 ? 1 : -1, c = ['#674b45', '#6e5048', '#5f4540'][Math.floor(r() * 3)]; for (let o = 0; o < 9; o++) { const ox = x + (o % 3 - 1) * w, oy = y + (Math.floor(o / 3) - 1) * h; if (ox < -60 || ox > w + 60 || oy < -60 || oy > h + 60) continue; sprig(ox, oy, a, 1, d, c); if ((i + j) % 2) sprig(ox, oy, a + 3.14, 0.75, d, c); } }
  for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, y, w, 1); } });
// the paper: olive brown, all over it a close scroll of little curled leaves a shade or two paler, a fleck of gold here and there
const damaskTex = () => canvasTex(256, 256, (g, w, h) => { const r = seeded(3, 3); g.fillStyle = '#afa684'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; const N = 15, S = w / N;
  const sprig = (x, y, a, s, d) => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + Math.cos(a) * 6 * s, y + Math.sin(a) * 6 * s, x + Math.cos(a + d * 0.9) * 13 * s, y + Math.sin(a + d * 0.9) * 13 * s, x + Math.cos(a + d * 1.7) * 9 * s, y + Math.sin(a + d * 1.7) * 9 * s); g.stroke(); g.beginPath(); g.ellipse(x + Math.cos(a - d * 0.5) * 6 * s, y + Math.sin(a - d * 0.5) * 6 * s, 3.6 * s, 1.5 * s, a - d * 0.9, 0, 7); g.fill(); };
  for (const [c, off, lw] of [['rgba(94,84,58,0.42)', 0.5, 2.4], ['#c2b893', 0, 2.2], ['#d3c9a4', 0.25, 1.3]]) { g.strokeStyle = g.fillStyle = c; g.lineWidth = lw; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + (j % 2) / 2 + off + 0.5 * r()) * S, y = (j + off + 0.5 * r()) * S, a = -0.8 + (r() - 0.5) * 2.2, s = 0.75 + r() * 0.5, d = r() < 0.5 ? 1 : -1; for (const X of [x - w, x, x + w]) for (const Y of [y - h, y, y + h]) if (X > -20 && X < w + 20 && Y > -20 && Y < h + 20) sprig(X, Y, a, s, d); } }
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.4 ? 'rgba(226,204,146,0.45)' : 'rgba(80,70,46,0.22)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); } });
const PI_2 = Math.PI / 2;
// the way out: the green sign, a man running for the door
const exitTex = () => canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#0b7a45'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#fff'; g.fillRect(24, 18, 34, 60); g.fillStyle = '#0b7a45'; g.fillRect(30, 24, 22, 54); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 7;
  g.beginPath(); g.arc(84, 24, 7, 0, 7); g.fill(); for (const p of [[[80, 36], [72, 54]], [[72, 54], [84, 64], [80, 80]], [[72, 54], [58, 66], [48, 62]], [[80, 37], [92, 46], [100, 40]], [[78, 37], [66, 42], [62, 52]]]) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  g.beginPath(); g.moveTo(122, 48); g.lineTo(146, 26); g.lineTo(146, 40); g.lineTo(164, 40); g.lineTo(164, 56); g.lineTo(146, 56); g.lineTo(146, 70); g.fill(); g.font = '700 26px Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('Fire', 176, 36); g.fillText('exit', 176, 62); });


export async function buildRestaurant(k, scene, { chairsAt = [], tables = [] } = {}) {
  let curT = null;      // (the dining table being laid: its chairs are its seats. Run the Pub numbers the tables from these, one number each)
  const P = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => k.parts.push(part(geo, color, pos, rot, scl));
  const R = (x0, z0, x1, z1, h, y, color, opts) => k.box(Math.abs(x1 - x0), h, Math.abs(z1 - z0), (x0 + x1) / 2, y ?? h / 2, (z0 + z1) / 2, color, opts);
  const blk = (x0, z0, x1, z1, y1 = H) => k.blockers.push({ x0, x1, z0, z1, y1 });
  const col = (x0, y0, z0, x1, y1, z1) => k.colliders.push({ min: new THREE.Vector3(Math.min(x0, x1), y0, Math.min(z0, z1)), max: new THREE.Vector3(Math.max(x0, x1), y1, Math.max(z0, z1)) });
  const S = O.placer(k.parts), glow = new O.Glow(), lid = new O.Glow(), fans = new O.WallGlow(), pics = new O.Pictures(), panes = new O.Panes();
  const im = new THREE.Matrix4(), iq = new THREE.Quaternion(), ie = new THREE.Euler(), iv = new THREE.Vector3(), is = new THREE.Vector3();
  const inst = (geo, mat, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0) => k.instance(geo, mat, im.compose(iv.set(x, y, z), iq.setFromEuler(ie.set(rx, ry, 0, 'YXZ')), is.set(sx, sy, sz)));
  const lit = (x, y, z, w = 0.6, reach = 4.5) => (k.bakeLamps = k.bakeLamps || []).push([x, y, z, w, reach]);      // (a light in the baking only: what's shining there is drawn by what it is)
  const tf = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  const shift = (put, x, y, z) => (g, c, kd, at, rot, o) => put(g, c, kd, [x + (at ? at[0] : 0), y + (at ? at[1] : 0), z + (at ? at[2] : 0)], rot, o);
  const SHINE = { gloss: 0.9 }, SATIN = { gloss: 0.4 };

  // ---------------------------------------------------------------- textures and colours
  const BOARD = boardTex(), CARPET = scrollTex(), DAMASK = damaskTex(), WALLP = DAMASK.clone(), KTILE = tileTex('#ffffff', '#f2f2f2', '#c0c0c0', 32), QUARRY = tileTex('#a04a32', '#94442e', '#6a2e1e', 48);
  WALLP.needsUpdate = true;      // (the same picture, for the main room: a shade deeper there, PAPER)
  const RW = 0xf3e2b6, PAPERED = 0xffe5b2, DADO = 1.0, DTILE = 0.44, PAPER = 0xdccdac;

  // ---------------------------------------------------------------- floors: cut to any outline, in squares small enough for the lamps' light to fall off across them
  const clip = (p, x, z, nx, nz) => { const out = [], d = (q) => (q[0] - x) * nx + (q[1] - z) * nz; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = d(a), db = d(b); if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };
  const cells = (poly, step, f) => { const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); for (let x = Math.floor(x0 / step) * step; x < x1; x += step) { const c = clip(clip(poly, x, 0, 1, 0), x + step, 0, -1, 0); if (c.length < 3) continue; for (let z = Math.floor(z0 / step) * step; z < z1; z += step) { const q = clip(clip(c, 0, z, 0, 1), 0, z + step, 0, -1); if (q.length > 2) f(q); } } };
  const floorOf = (polys, tex, y, rep, turns = [false]) => { const g = made(['position', 'normal', 'uv', 'color'], true, () => { const V = [], U = [], I = []; for (const [n, poly] of polys.entries()) cells(poly, 0.9, (q) => { const turn = turns[n] ?? turns[0]; const i0 = V.length / 3; for (const [x, z] of q) { V.push(x, -z, 0); U.push(turn ? z / rep : x / rep, turn ? x / rep : -z / rep); } let ar = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; ar += a[0] * -b[1] + b[0] * a[1]; } for (let i = 1; i < q.length - 1; i++) I.push(i0, ...(ar > 0 ? [i0 + i, i0 + i + 1] : [i0 + i + 1, i0 + i])); });
      const q = new THREE.BufferGeometry(), n = V.length / 3, N = new Float32Array(V.length), C = new Float32Array(V.length).fill(1); for (let i = 0; i < n; i++) N[i * 3 + 2] = 1; q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); q.setIndex(I); return q; });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; const A = polys.flat(), m = new THREE.Mesh(g, floorWear(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), Math.min(...A.map(p => p[0])), Math.min(...A.map(p => p[1])), Math.max(...A.map(p => p[0])), Math.max(...A.map(p => p[1]))));
    m.rotation.x = -Math.PI / 2; m.position.y = y; (k.bakeMeshes = k.bakeMeshes || []).push(m); O.evening(m.material); scene.add(m); return m; };
  // (the boards: the walk down the bar, from the doors on the yard to the way in, and across to the fire door, as the photos have them; the carpet: the rest)
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], cutM = (x0, z0, x1, z1) => clip(clip(clip(clip(REST.main, x0, 0, 1, 0), x1, 0, -1, 0), 0, z0, 0, 1), 0, z1, 0, -1);
  const WX = -17.85, WY = -18.75, WA = -8.69, WB = -7.2, WEND = 5.7, AX = -27.9, AZ = [-4.9, 0.46];
  floorOf([cutM(WY, -15, -13, WB), cutM(WX, WB, -13, WEND), cutM(-30, WA, WY, WB), cutM(-30, AZ[0], AX, AZ[1]), rect(-39.1, -8.62, -29.1, 3.34)], BOARD, 0.003, 1.28, [true, true, true, true, false]);      // (boards in the side room too)
  floorOf([cutM(-30, -15, WY, WA), cutM(AX, WB, WX, WEND), cutM(-30, WB, AX, AZ[0]), cutM(-30, AZ[1], AX, WEND), cutM(-30, WEND, -13, 11)], CARPET, 0.004, 1.5);
  S(bev(3.6, 0.008, 3.06, 0.003), 0x34373d, FABRIC, [-34.4, 0.005, -2.47], null, { gloss: 0.02 }); for (const s of [-1, 1]) { S(bev(3.64, 0.009, 0.05, 0.003), 0x23262b, FABRIC, [-34.4, 0.0055, -2.47 + s * 1.53], null, { gloss: 0.02 }); S(bev(0.05, 0.009, 3.1, 0.003), 0x23262b, FABRIC, [-34.4 + s * 1.8, 0.0055, -2.47], null, { gloss: 0.02 }); }      // (the slate-grey rug under the near end of the long table)
  for (const [x0, z0, x1, z1] of [[WX, WB, WX, WEND], [WY, -14.3, WY, WA], [-29.0, WA, WY, WA], [-29.0, WB, WX, WB], [AX, AZ[0], AX, AZ[1]], [-29.1, AZ[0], AX, AZ[0]], [-29.1, AZ[1], AX, AZ[1]], [WX, WEND, -14.9, WEND]]) S(bev(Math.abs(x1 - x0) + 0.045, 0.012, Math.abs(z1 - z0) + 0.045, 0.004), 0x9c8450, METAL, [(x0 + x1) / 2, 0.006, (z0 + z1) / 2], null, { gloss: 0.6 });      // (the strip where they meet)
  floorOf([REST.kitchen], QUARRY, 0.004, 0.5);                                   // kitchen extension (red quarry tiles, like the kitchen)

  // ---------------------------------------------------------------- walls: an edge of a room, and its dressing
  // (each edge has a space of its own too: on(depth) puts things on the wall, x along it, y up, z out into the room; X(s): how far along it that is)
  const edge = (poly, i) => { const e = edgeOf(poly, i), f = -e.uz * e.nx + e.ux * e.nz < 0, rz = f ? e.ry + Math.PI : e.ry; return Object.assign(e, { rz, X: (s) => f ? e.len - s : s, on: (d = 0) => { const [x, z] = e.at(f ? e.len : 0, d); return O.placer(k.parts, x, z, rz); } }); };
  const axisX = (e) => Math.abs(e.uz) < 1e-3, axisZ = (e) => Math.abs(e.ux) < 1e-3;
  // a box lying along the edge, from s0 to s1, at depth d0..d0+dd in front of the wall line (towards the room)
  const slab = (e, s0, s1, y0, h, d0, dd, color, tex, tile = 1) => {
    const len = s1 - s0; if (len <= 0.002 || h <= 0.002) return;
    const [cx, cz] = e.at((s0 + s1) / 2, d0 + dd / 2);
    if (axisX(e)) { if (tex) k.texBox(len, h, dd, cx, y0 + h / 2, cz, tex, { tile, color: color || 0xffffff }); else k.box(len, h, dd, cx, y0 + h / 2, cz, color); }
    else if (axisZ(e)) { if (tex) k.texBox(dd, h, len, cx, y0 + h / 2, cz, tex, { tile, color: color || 0xffffff }); else k.box(dd, h, len, cx, y0 + h / 2, cz, color); }
    else if (tex) { const m = k.texBox(len, h, dd, cx, y0 + h / 2, cz, tex, { tile, color: color || 0xffffff }); k.boxRec.pop(); m.rotation.y = e.rz; }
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
  const JAMB = 0xf4f1e6, OLIVER = 0x99966e;
  // the joinery: a skirting, a dado rail, a cornice, an architrave (each a profile run along the wall)
  const SKIRT = [[0, 0], [0.02, 0], [0.02, 0.105], [0.016, 0.118], [0.012, 0.126], [0.012, 0.14], [0, 0.145]], RAIL = [[0, 0], [0.012, 0.002], [0.016, 0.014], [0.03, 0.024], [0.036, 0.036], [0.03, 0.048], [0.014, 0.054], [0, 0.056]];
  const run = (e, s0, s1, y, prof, color, d = T, gloss = 0.35) => { if (s1 - s0 < 0.01) return; e.on(d)(moulding(prof, s1 - s0), color, PAINT, [(e.X(s0) + e.X(s1)) / 2, y, 0], null, { gloss, grain: X1 }); };
  const panels = (e, a, b, y0, y1, d, color, want = 0.56, gap = 0.09) => { const n = Math.max(1, Math.round((b - a) / want)), pw = (b - a) / n, put = e.on(d); if (pw < 0.2) return; for (let i = 0; i < n; i++) put(O.panel(pw - gap, y1 - y0), color, PAINT, [Math.min(e.X(a + i * pw), e.X(a + (i + 1) * pw)) + gap / 2, y0, 0], null, { gloss: 0.35 }); };
  // (paper up to the ceiling: in strips where that slopes, each to its own height; one piece where it's flat)
  const upTo = (e, s, d) => { const [x, z] = e.at(s, d + 0.03); return Math.min(RH, restCeil(x, z)); };
  const papered = (e, a, b, y0, d, dd, color, tex, tile, high) => { if (!high) return; if (high !== 'ceil') return slab(e, a, b, y0, high - y0, d, dd, color, tex, tile);
    let s = a; while (s < b - 1e-4) { const flat = upTo(e, s + 0.001, d) > RH - 1e-3; let t = s + 0.28; if (flat) while (t < b && upTo(e, t, d) > RH - 1e-3) t += 0.28; t = Math.min(b, b - t < 0.1 ? b : t); slab(e, s, t, y0, Math.max(upTo(e, s, d), upTo(e, t, d)) + (flat ? 0 : 0.012) - y0, d, dd, color, tex, tile); s = t; } };
  // dress a wall face: 'damask' (the paper over cream panels), 'olive' (the same over olive ones), 'cream' (plain plaster over cream panels), 'kitchen'. top: where its ceiling is
  const dress = (e, style, gaps = [], { from = 0, to = e.len, top = H, d = T, rail = true } = {}) => {
    const runs = [], pap = style === 'olive' || style === 'damask'; let s = from;
    for (const [g0, g1] of gaps.filter(g => g[1] > from && g[0] < to).sort((p, q) => p[0] - q[0])) { if (g0 > s) runs.push([s, g0]); s = Math.max(s, g1); }
    if (to > s) runs.push([s, to]);
    for (const [a, b] of runs) {
      if (style === 'kitchen') { slab(e, a, b, 0, 1.8, T, 0.012, 0, KTILE, 0.3); slab(e, a + 0.002, b - 0.002, 0, 0.1, T, 0.03, 0x9aa0a8); slab(e, a, b, 1.8, H - 1.8, T, 0.004, 0xf4f4f0); continue; }
      const ol = style === 'olive', pc = ol ? OLIVE : CREAM;
      if (pap) { slab(e, a, b, 0, DADO, d, 0.01, pc); papered(e, a, b, DADO, d, 0.004, ol ? 0 : PAPER, ol ? DAMASK : WALLP, DTILE, top); } else if (d === T) slab(e, a, b, 0, top, d, 0.006, PAPERED);
      const dd = d + (pap ? 0.01 : d === T ? 0.006 : 0); panels(e, a + 0.02, b - 0.02, 0.215, pap ? 0.79 : DADO - 0.09, dd, pc, pap ? 0.61 : 0.8, pap ? 0.19 : 0.09); run(e, a, b, 0, SKIRT, ol ? OLIVED : WHITE, dd); if (rail) run(e, a, b, DADO - 0.025, RAIL, ol ? OLIVER : WHITE, dd);
    }
    // architraves round the doorways
    for (const [g0, g1, dt] of gaps) { if (dt == null || g1 < from || g0 > to) continue; if (pap) papered(e, g0, g1, dt, d, 0.004, style === 'olive' ? 0 : PAPER, style === 'olive' ? DAMASK : WALLP, DTILE, top); else if (d === T) slab(e, g0, g1, dt, top - dt, T, 0.006, PAPERED);      // (over it, and its case)
      const A = [[0, 0], [0.016, 0], [0.024, 0.01], [0.022, 0.03], [0.028, 0.06], [0.026, 0.08], [0, 0.08]], put = e.on(d + 0.008), x0 = Math.min(e.X(g0), e.X(g1)), x1 = Math.max(e.X(g0), e.X(g1));
      for (const sd of [-1, 1]) { const g = moulding(A, dt + 0.08); g.rotateZ(sd * Math.PI / 2); put(g, WHITE, PAINT, [sd < 0 ? x0 : x1, (dt + 0.08) / 2, 0], null, { gloss: 0.4, grain: Y1 }); } put(moulding(A, x1 - x0), WHITE, PAINT, [(x0 + x1) / 2, dt, 0], null, { gloss: 0.4, grain: X1 }); }
  };

  // ---------------------------------------------------------------- the windows, set in a lining that stands 9cm in front of the wall
  const LIN = 0.09, D = T + LIN, winsOf = (room, i) => INSIDE.map((w, j) => ({ room: w[0], i: w[1], s: w[2], w: w[3], n: w[4], y0: w[5], y1: w[6], kind: w[7], B: w[8], j })).filter(w => w.room === room && w.i === i).sort((a, b) => a.s - b.s);
  const lining = (e, wins, from, to, hh) => { let s = from; const O0 = 0.03; for (const w of wins) { const a = w.s - w.w / 2 - O0, b = w.s + w.w / 2 + O0; slab(e, s, a, 0, hh, T, LIN, PAPERED); if (w.y0 > 0) slab(e, a, b, 0, w.y0 - O0, T, LIN, PAPERED); slab(e, a, b, w.y1 + O0, hh - w.y1 - O0, T, LIN, PAPERED); s = b; } slab(e, s, to, 0, hh, T, LIN, PAPERED); solidAlong(e, from, to, 0, D, 0, H, true, false); };
  // (a window seen from in here: its view, its white frame, its sill and its blind. wide: between the blind's ends)
  const winIn = (e, w) => { const put = e.on(T + 0.006), x = e.X(w.s), h = w.y1 - w.y0, [px, pz] = e.at(w.s, T + 0.008), B = w.B; panes.add(w.w + 0.02, h + 0.02, [px, w.y0 + h / 2, pz], e.rz, w.j + 1);
    O.gothicFrame(put, w.n, w.w / w.n, h, x, w.y0, WHITE, 0.7); put(bev(w.w + 0.16, 0.036, 0.15, 0.01), WHITE, PAINT, [x, w.y0 - 0.048, 0.068], null, SATIN); if (B) O.blind(put, w.w + 0.05, h + 0.03, B[0], B[1], x, w.y0 - 0.01, 0.078); const [lx, lz] = e.at(w.s, 1.3); lit(lx, 1.9, lz, B && B[0] === 1 && B[1] > 1 ? 0.35 : 0.75, 4.2); };
  // a brass light on a wall, its two shades lit
  const SC = O.sconce(), sconce = (e, s, d = T, y = 1.95, warm, kf = 1) => { const [x, z] = e.at(s, d); inst(SC, O.SURF, x, y, z, e.rz); for (const sd of [-1, 1]) { const [lx, lz] = e.at(s + sd * O.SCONCE.x, d + O.SCONCE.z); O.addShade(glow, [lx, y + 0.052, lz], warm ? { warm } : {}); k.halo(lx, y + 0.1, lz, warm ? 0.22 : 0.34, warm ? 0xff9a40 : 0xffc476); } const [lx, lz] = e.at(s, d + 0.3); lit(lx, y + 0.15, lz, 0.7, 2.6); { const [gx, gz] = e.at(s, d + 0.008); fans.add([gx, y + 0.05, gz], e.rz, kf, d === D ? 0.3 : 0.75); } };
  // a picture in a gilt frame (which: a piece of the sheet), its middle at height y
  const picture = (e, s, y, which, w, h, f = 0.05, d = T, big = false) => { O.giltFrame(shift(e.on(d + 0.004), e.X(s), y, 0), w, h, f, { beads: big, carve: big }); const [x, z] = e.at(s, d + 0.016); pics.add(O.SHEET[which], w + 0.01, h + 0.01, [x, y, z], e.rz); };

  // ---- the main dining room
  const M = REST.main, me = M.map((_, i) => edge(M, i));
  // 0 top (the front: windows, the long curtain, the doors to the yard), 1 angled (kitchen door), 2 short wall by the kitchen, 3 behind the bar (the kitchen's own wall),
  // 4 open to the entrance corridor, 5 angled (a window), 6 bottom (windows), 7 angled (a fire door), 8 left (opening to the side room; a window at one end, the other fire door at the other), 9 angled (windows)
  const KDOOR = [2.86, 3.86, 2.2], SIDEOPEN = [6.44, 11.48, 2.6], BARX = -14.83;      // (BARX: the damask wall to the right of the wine, stood a little forward of the kitchen's own)
  if (late()) await breath(); for (const [i, g] of [[0, [REST_DOOR]], [1, [KDOOR]], [2, []], [5, []], [6, []], [7, []], [8, [SIDEOPEN]], [9, []]]) wall(me[i], g, RW, 0, me[i].len, REST_WALL);
  // the pub's walls only go to 3m: carry the kitchen wall behind the bar, and the wall over the way in, up to the high ceiling
  if (late()) await breath(); R(-14.48, -8.88, -14.32, 2.1, 0.95, 3.475, RW); for (let z = 2.1; z < 5.1; z += 0.4) { const b = Math.min(5.2, z + 0.4), y = Math.max(restCeil(-14.55, z), restCeil(-14.55, b)) + 0.012; if (y > H + 0.01) R(-14.55, z, -14.25, b, y - H, (H + y) / 2, RW); }      // (stepped with the slope over the way in)
  const over = edge([[-14.5, 5.16], [-14.5, 2.04], [-15.5, 2.04], [-15.5, 5.16]], 0);      // (edge 3: the nook by the kitchen door, then behind the bar)
  if (late()) await breath(); dress(me[0], 'damask', [REST_DOOR], { from: 7.2, top: REST_EAVE }); dress(me[1], 'damask', [KDOOR], { top: 'ceil' }); dress(me[2], 'damask', [], { top: 'ceil' }); dress(me[3], 'damask', [], { to: 1.18, top: 'ceil' });
  if (late()) await breath(); dress(me[8], 'cream', [SIDEOPEN], { from: 3.44, to: 15.3, top: REST_EAVE }); papered(over, 0, 3.02, 2.43, 0.065, 0.004, PAPER, WALLP, DTILE, 'ceil');
  for (const [i, o] of [[0, { to: 7.2 }], [5, { from: 0.16 }], [6, {}], [7, {}], [9, {}], [8, { to: 3.44 }], [8, { from: 15.3 }]]) { if (late()) await breath(); const e = me[i], a = o.from || 0, b = o.to ?? e.len, ws = winsOf('main', i).filter(w => w.s > a && w.s < b); lining(e, ws, a, b, REST_EAVE + 0.06); dress(e, 'cream', ws.filter(w => w.y0 < 0.5).map(w => [w.s - w.w / 2 - 0.03, w.s + w.w / 2 + 0.03]), { from: a, to: b, top: REST_EAVE, d: D, rail: false }); for (const w of ws) { if (late()) await breath(); if (w.kind !== 'exit') winIn(e, w); } }
  { const x = -14.4, z = -8.88; R(x - 0.13, z - 0.11, x + 0.05, z + 0.12, DADO, DADO / 2, CREAM); k.texBox(0.178, RH - DADO, 0.226, x - 0.04, (RH + DADO) / 2, z + 0.005, WALLP, { tile: DTILE, color: PAPER }); R(x - 0.145, z - 0.125, x + 0.05, z + 0.12, 0.05, DADO, WHITE); R(x - 0.145, z - 0.125, x + 0.05, z + 0.12, 0.13, 0.065, WHITE); }
  // (a door that stays shut: a panelled leaf flat on the wall, its knob; of wood: with its own frame)
  const shutDoor = (e, s, w, top, c, kind = PAINT) => { const put = e.on(T + 0.003), x = e.X(s), o = kind === WOOD ? { gloss: 0.45, grain: Y1 } : SATIN, pw = (w - 0.27) / 2; put(bev(w - 0.012, top - 0.014, 0.034, 0.004), c, kind, [x, top / 2 + 0.003, 0.017], null, o);
    for (const sd of [-1, 1]) for (const [y0, y1] of [[0.2, 0.84], [1.02, top - 0.14]]) { const g = O.panel(pw, y1 - y0); g.translate(-pw / 2, 0, 0); put(g, c, kind, [x + sd * (pw / 2 + 0.045), y0, 0.033], null, o); } put(turned([[0, 0], [0.024, 0], [0.024, 0.006], [0.01, 0.01], [0.009, 0.03], [0.024, 0.042], [0.024, 0.054], [0, 0.062]], 14).rotateX(PI_2), BRASS, METAL, [x + w / 2 - 0.06, 0.95, 0.034], null, SHINE);
    if (kind === WOOD) { for (const sd of [-1, 1]) put(bev(0.06, top + 0.05, 0.05, 0.005), c, WOOD, [x + sd * (w / 2 + 0.028), (top + 0.05) / 2, 0.025], null, o); put(bev(w + 0.116, 0.06, 0.05, 0.005), c, WOOD, [x, top + 0.028, 0.0255], null, { gloss: 0.45, grain: X1 }); } };
  // the damask wall to the left of the bar, facing you (the tall mirror and the sideboard are on it): the front of the wine store, a cupboard with its own door round the corner; plain plaster where it meets the bar
  const SX = -16.14, SZ0 = -7.62, SZ1 = -5.43, fw = edge([[SX + T, SZ1], [SX + T, SZ0], [SX - 2, SZ0], [SX - 2, SZ1]], 0);
  if (late()) await breath(); { const h = RH + 0.02, e1 = edge([[SX, SZ0 + T], [-14.4, SZ0 + T], [-14.4, SZ0 - 1.5], [SX, SZ0 - 1.5]], 0), SD0 = [0.62, 1.38, 2.05];
    k.box(0.16, h, SZ1 - SZ0, SX + 0.08, h / 2, (SZ0 + SZ1) / 2, RW, { collide: true }); for (const z of [SZ0 + 0.08, SZ1 - 0.08]) k.box(-14.4 - SX - 0.16, h, 0.16, (SX + 0.16 - 14.4) / 2, h / 2, z, RW, { collide: true }); blk(SX, SZ0, -14.4, SZ1, h); k.box(-14.48 - SX - 0.005, h - 0.02, 0.006, (SX - 14.48) / 2 + 0.002, h / 2, SZ1 + 0.003, PAPERED);
    dress(fw, 'damask', [], { top: RH }); dress(e1, 'damask', [SD0], { top: 'ceil' }); S(bev(0.022, RH, 0.03, 0.006), WHITE, PAINT, [SX - 0.002, RH / 2, SZ1 + 0.004], null, SATIN);
    shutDoor(e1, (SD0[0] + SD0[1]) / 2, SD0[1] - SD0[0], SD0[2], WHITE); k.label('WINE STORE', 0.34, 0.09, (([x, z]) => [x, 1.62, z])(e1.at((SD0[0] + SD0[1]) / 2, T + 0.047)), [0, e1.rz, 0], { bg: '#4a4930', fg: '#ead9a4', border: '#c9a75a', size: 50 }); }
  // the damask wall to the right of the wine, up to the corner: the way through to the cellar let into it, lit yellow
  if (late()) await breath(); { const z0 = -0.7, a = -0.68, b = 0.42, z1 = SCREEN.z0, top = 2.17, h = RH + 0.02, xb = -14.47, YEL = 0xffd988, back = -14.48;
    for (const [q0, q1, y0, y1] of [[b, z1 + 0.06, 0, h], [a, b, top, h]]) { k.box(back - BARX, y1 - y0, q1 - q0, (BARX + back) / 2, (y0 + y1) / 2, (q0 + q1) / 2, RW, { collide: true, block: y0 < 0.5 }); }
    const w = edge([[BARX + T, z1], [BARX + T, z0], [BARX - 2, z0], [BARX - 2, z1]], 0), S0 = z1 - b; dress(w, 'damask', [], { from: 0, to: S0, top: 'ceil' }); papered(w, S0, z1 - a, top, T, 0.004, PAPER, WALLP, DTILE, 'ceil');
    k.box(0.012, top, b - a, xb - 0.006, top / 2, (a + b) / 2, YEL); k.box(back - BARX, top, 0.012, (BARX + back) / 2, top / 2, b - 0.006, YEL); k.box(back - BARX, h, 0.02, (BARX + back) / 2, h / 2, z0 + 0.01, PAPERED); k.box(back - BARX, 0.012, b - a, (BARX + back) / 2, top - 0.006, (a + b) / 2, YEL);
    const n = edge([[xb - 0.012 + T, b], [xb - 0.012 + T, a], [xb - 2, a], [xb - 2, b]], 0); shutDoor(n, b - 0.1, 0.56, 1.86, 0x6a3c22, WOOD); k.label('CELLAR', 0.24, 0.08, [xb - 0.06, 1.94, 0.1], [0, -Math.PI / 2, 0], { bg: '#3a2416', fg: '#ead9a4', border: '#8a6f40', size: 60 }); lit(-14.9, 1.9, (a + b) / 2, 1.1, 2.0); k.halo(-14.62, 2.06, -0.3, 0.7, 0xffcf70);
    picture(w, z1 - 1.27, 1.775, 'shells', 0.3, 0.38, 0.06, T + 0.004); }
  // the screen between the bar and the way in: a window with its blind on the bar's side, panelled and papered on the other
  if (late()) await breath(); { const { x0, x1, z0, z1 } = SCREEN, h = REST_EAVE + 0.01, n = edge([[x0, z0 + T], [x1, z0 + T], [x1, z0 - 2], [x0, z0 - 2]], 0), s = edge([[x0, z1 - T], [-14.3, z1 - T], [-14.3, z1 + 2], [x0, z1 + 2]], 0), ww = 2.16, wx = -15.95, y0 = SILL, y1 = 2.66, put = n.on(T + 0.006), px = n.X(wx - x0), hh = y1 - y0;
    k.box(-14.32 - x0, h, z1 - z0, (x0 - 14.32) / 2, h / 2, (z0 + z1) / 2, RW, { collide: true, block: true }); dress(n, 'cream', [], { top: REST_EAVE }); dress(s, 'damask', [], { top: REST_EAVE }); S(bev(0.05, h, z1 - z0 + 0.05, 0.008), WHITE, PAINT, [x0 - 0.02, h / 2, (z0 + z1) / 2], null, SATIN);
    panes.add(ww, hh, [wx, (y0 + y1) / 2, z0 - 0.009], n.rz, 21); put(O.mitre(ww + 0.06, hh + 0.06, [[0, 0], [0, 0.05], [0.012, 0.056], [0.05, 0.056], [0.058, 0.044], [0.058, 0]]), WHITE, PAINT, [px, (y0 + y1) / 2, 0.004], null, SATIN); for (const i of [-1, 0, 1]) put(O.cham(0.044, hh - 0.04, 0.05, 0.008), WHITE, PAINT, [px + i * ww / 4, (y0 + y1) / 2, 0.026], null, SATIN);
    put(bev(ww + 0.14, 0.036, 0.16, 0.01), WHITE, PAINT, [px, y0 - 0.048, 0.07], null, SATIN); O.blind(put, ww + 0.05, hh + 0.05, 1, 0.16, px, y0 - 0.01, 0.084); lit(wx, 1.9, z0 - 1.2, 0.95, 4.6); callPoint(k, -17.24, 1.15, z0 - 0.006, n.rz); k.label('FIRE ACTION\nRaise the alarm\nLeave by the nearest exit\nFinish the trifle first', 0.13, 0.19, [-17.24, 1.33, z0 - 0.011], [0, n.rz, 0], { bg: '#e9efe2', fg: '#12502e', border: '#12502e', size: 34 });
    for (const [q, wh, w, hq] of [[1.0, 'boats', 0.78, 0.56], [2.55, 'marsh', 0.78, 0.56]]) picture(s, q, 1.72, wh, w, hq, 0.07, T + 0.006); }

  // ---- the ceiling: flat over the middle of the room, sloping down to the windows (cream, a little darker towards the walls and the corners, lighter over the lamps)
  const CH = [[-18.67, -4.5], [-24.7, -9.7], [-24.3, 1.4], [-20.1, 1.9], [-22.3, 6.2]];      // (where the chandeliers hang)
  { const under = (p, a, b) => { const g = [b[2] * b[5] - a[2] * a[5], b[3] * b[5] - a[3] * a[5]], l = g[0] * g[0] + g[1] * g[1], c = onSlope(b, 0, 0) - onSlope(a, 0, 0); return l < 1e-9 ? (c >= 0 ? p : []) : clip(p, -c * g[0] / l, -c * g[1] / l, g[0], g[1]); }, FLAT = [0, 0, 0, 0, RH, 0];      // (the part of p where a's under b)
    const near = (x, z) => { let l = 0; for (const [cx, cz] of CH) { const q = Math.hypot(x - cx, z - cz); l += Math.exp(-q * q / 2.6); } return Math.min(1, l) * 0.13 + 0.05 * Math.exp(-((x + 16.4) ** 2) / 2.4) * (z > -5.4 && z < 1.6 ? 1 : 0); };
    // (k: how light this side of it is, towards the windows or away from them; t: how far down its slope)
    const put = (p, k) => lid.add(() => { const Q = []; cells(p, 0.8, (c) => { for (let i = 1; i < c.length - 1; i++) { const t = [c[0], c[i], c[i + 1]], ar = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]); if (Math.abs(ar) < 1e-6) continue; if (ar < 0) t.reverse(); for (const [x, z] of t) Q.push(x, restCeil(x, z), z); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.computeVertexNormals(); return g; },
      (x, y, z) => { const t = (RH - y) / (RH - REST_EAVE), q = 0.9 * k - 0.09 * t * t + near(x, z); return [q, 0.7 * q, 0.37 * q]; });
    // (each plane where it's the lowest of the slopes, and under the fold's; in up to three pieces: under the first side of the fold, or the second, or its end. Then the fold's own)
    const OLD = [FLAT, ...SLOPES], show = (p, k) => { if (p.length > 2) put(p, k); };
    for (const q of OLD) { let p = M; for (const o of OLD) if (o !== q && p.length) p = under(p, q, o); const k = q === FLAT ? 0.45 : 0.41 + 0.07 * (q[2] * 0.8 + q[3] * 0.6); for (const f of FALLS) { if (p.length < 3) break; show(under(p, q, f), k); p = under(p, f, q); } }
    for (const [i, f] of FALLS.entries()) { let p = M; for (const o of OLD) if (p.length) p = under(p, f, o); for (const g of FALLS) if (g !== f && p.length) p = under(p, g, f); show(p, [0.47, 0.43, 0.43][i]); } }
  // what's in it: the air-con's square grilles and small round vents, a smoke alarm
  const grille = (x, z, w = 0.44, y = RH) => { const ring = (q, prof, sh) => lid.add(() => O.mitre(q, q, prof).rotateX(PI_2), (px, py) => sh(-py), [x, y, z]); lid.add(() => new THREE.BoxGeometry(w - 0.1, 0.004, w - 0.1), () => [0.1, 0.08, 0.055], [x, y - 0.002, z]);
    ring(w, [[0, 0], [0, 0.012], [0.01, 0.018], [0.05, 0.018], [0.058, 0.004]], (d) => (d > 0.014 ? [0.62, 0.53, 0.39] : [0.4, 0.33, 0.23])); for (let i = 0; i < 3; i++) ring(w - 0.13 - i * 0.1, [[0, 0.005], [0.026, 0.018], [0.03, 0.016], [0.006, 0.004]], (d) => (d > 0.012 ? [0.72, 0.63, 0.48] : [0.2, 0.16, 0.11])); lid.add(() => new THREE.BoxGeometry(w - 0.38, 0.01, w - 0.38), () => [0.6, 0.51, 0.38], [x, y - 0.012, z]); };      // (three rings of blades round a square)
  for (const [x, z] of [[-17.35, -3.51], [-18.31, -1.47], [-17.36, -5.92], [-22.2, 2.2], [-25.6, -3.4], [-22.0, -8.2], [-25.9, 3.6]]) grille(x, z, 0.44);
  for (const [x, z] of [[-19.8, -3.4], [-24.6, -1.2], [-19.9, 1.3], [-22.6, -10.9]]) S(turned([[0, 0], [0.03, 0], [0.034, -0.006], [0.05, -0.006], [0.054, -0.012], [0.075, -0.01], [0.085, 0]].reverse(), 18), 0xe8e2d2, PAINT, [x, RH, z]);
  for (const [x, z] of [[-21.2, -4.1], [-25.0, 0.4]]) { S(turned([[0, -0.042], [0.03, -0.04], [0.048, -0.026], [0.052, 0]], 18), 0xf3f0e6, PAINT, [x, RH, z]); }

  // ---- the side room (through the wide opening on the left): damask over olive panels all round, white windows
  const SD = REST.side, se = SD.map((_, i) => edge(SD, i)), OPENS = [[6.74 + 8.52 - SIDEOPEN[1], 6.74 + 8.52 - SIDEOPEN[0], SIDEOPEN[2]]];
  wall(se[0]); wall(se[2]); wall(se[3]);
  lid.add(() => { const g = new THREE.PlaneGeometry(9.66, 11.62, 12, 14); g.rotateX(PI_2); return g; }, (x, y, z) => { const e = Math.min(4.83 - Math.abs(x), 5.81 - Math.abs(z)), q = 0.56 + 0.06 * Math.min(1, e / 1.6) + 0.1 * Math.exp(-((x + 4.4) ** 2 + (Math.abs(z) - 2.1) ** 2) / 0.8); return [q, 0.86 * q, 0.62 * q]; }, [-34.1, H - 0.012, -2.64]);      // (its ceiling, paler than the dining room's: just under the building's own, in the paint that goes down of an evening)
  if (late()) await breath(); dress(se[1], 'olive', OPENS); dress(se[3], 'olive');      // (se[1]'s gap is the grand opening where the main room's wall has it: se[1] runs the other way, from z -8.52, me[8] from z 6.74)
  // (a window let into a papered wall: a white case round it instead of a lining)
  const cased = (e, room, i) => { const ws = winsOf(room, i), gaps = ws.map(w => [w.s - w.w / 2 - 0.03, w.s + w.w / 2 + 0.03]); dress(e, 'olive', []); for (const w of ws) { winIn(e, w); const put = e.on(T + 0.004), h = w.y1 - w.y0; put(O.mitre(w.w + 0.22, h + 0.22, [[0, 0], [0, 0.1], [0.012, 0.11], [0.07, 0.11], [0.08, 0.1], [0.082, 0.0]]), WHITE, PAINT, [e.X(w.s), w.y0 + h / 2, 0], null, SATIN); } return gaps; };
  if (late()) await breath(); cased(se[0], 'side', 0); if (late()) await breath(); cased(se[2], 'side', 2);
  // the opening between them: a white case, panelled inside
  for (const [e, a, b] of [[me[8], SIDEOPEN[0], SIDEOPEN[1]], [se[1], OPENS[0][0], OPENS[0][1]]]) for (const s of [a, b]) { const put = e.on(T + 0.006), out = s === a ? -1 : 1, x = e.X(s + out * 0.13); put(bev(0.2, 2.72, 0.03, 0.006), WHITE, PAINT, [x, 1.36, 0.013], null, SATIN); put(bev(0.23, 0.2, 0.045, 0.006), WHITE, PAINT, [x, 0.1, 0.02], null, SATIN); put(bev(0.24, 0.06, 0.06, 0.008), WHITE, PAINT, [x, 2.68, 0.026], null, SATIN); const pn = O.panel(0.12, 2.2); pn.translate(-0.06, 0, 0); put(pn, WHITE, PAINT, [x, 0.34, 0.028], null, SATIN); }
  for (const [e, a, b] of [[me[8], ...SIDEOPEN], [se[1], ...OPENS[0]]]) { e.on(T + 0.006)(moulding([[0, 0], [0.03, 0], [0.036, 0.02], [0.03, 0.05], [0.03, 0.15], [0.045, 0.17], [0.07, 0.2], [0.07, 0.22], [0, 0.22]], b - a + 0.56), WHITE, PAINT, [(e.X(a) + e.X(b)) / 2, 2.6, 0], null, { gloss: 0.4, grain: X1 }); }

  // ---- the kitchen extension
  const KX = REST.kitchen, ke = KX.map((_, i) => edge(KX, i));
  wall(ke[0]); wall(ke[1], [], RW, 2.21, ke[1].len);
  const KDOOR_K = [ke[4].len - KDOOR[1], ke[4].len - KDOOR[0], 2.2];
  if (late()) await breath(); dress(ke[0], 'kitchen'); dress(ke[1], 'kitchen'); dress(ke[2], 'kitchen', [[0.77, 1.92, 2.2]]); dress(ke[3], 'kitchen'); dress(ke[4], 'kitchen', [KDOOR_K]);

  // ---------------------------------------------------------------- chairs, tables, benches, what's on them
  // (one of each is built and every other's a copy of it, drawn together: a hundred chairs in three shapes' memory)
  const CHAIRS = [O.chairShape(OAK), O.chairShape(OAKL), O.chairShape(OAK, 'leather')]; let cn = 0;
  const chair = (x, z, ry, kind = null) => { const r = seeded(x, z, 5), t = (r() - 0.5) * 0.12; inst(CHAIRS[kind ?? (cn++ % 3 ? 0 : 1)], O.SURF, x, 0, z, ry + t);
    k.blockers.push({ x0: x - 0.24, x1: x + 0.24, z0: z - 0.24, z1: z + 0.24, y1: 0.5, pad: 0.2 }); chairsAt.push([x, z, ry]); if (k.seats) k.seats.push({ x, z, yaw: ry + Math.PI, h: 0.5 }); if (curT) curT.seats.push([x, z]); };
  if (late()) await breath();
  const VASE = O.lathe([[0, 0.006], [0.045, 0.003], [0.047, 0.02], [0.05, 0.2], [0.06, 0.26]], 16);
  const SETB = O.setting(0x1b1d26), SETW = O.setting(0xf3f1ea), MUMS = O.mums(9), WG = O.wineGlass(), TB = O.tumbler(), MID = O.middle(), MILLS = O.mills(), DAFF = O.daffodils(5), spawnsOn = [], TY = 0.77;
  const plates = (q, x, z, n, r = 0.12) => { for (let i = 0; i < n; i++) q(O.plateGeo(r, 20), 0xfaf8f2, GLAZE, [x, i * 0.0085, z], null, SHINE); };      // (a stack of them)
  const wine = (x, y, z, ry = 0) => inst(WG, O.glassMat, x, y, z, ry);
  const whiteVase = (x, y, z, s = 1) => { S(turned([[0, 0], [0.04, 0], [0.066, 0.06], [0.07, 0.13], [0.046, 0.22], [0.025, 0.3], [0.022, 0.37], [0.034, 0.4], [0.028, 0.4], [0.018, 0.37], [0, 0.36]].map(([r, h]) => [r * s, h * s]), 20), 0xf6f3ea, GLAZE, [x, y, z], null, SHINE); inst(MUMS, O.SURF, x, y + 0.33 * s, z, x * 7, s, s, s); col(x - 0.07 * s, y, z - 0.07 * s, x + 0.07 * s, y + 0.6 * s, z + 0.07 * s); };
  // a laid place: (px, pz) where the plate would go, (fx, fz) the way the diner faces
  const setting = (px, pz, fx, fz, y, set = SETB, two = false) => { const ry = Math.atan2(-fx, -fz); inst(set, O.SURF, px, y, pz, ry); const [gx, gz] = tf(px, pz, ry, 0.15, -0.155); wine(gx, y, gz); col(gx - 0.038, y, gz - 0.038, gx + 0.038, y + 0.19, gz + 0.038); if (two) { const [wx, wz] = tf(px, pz, ry, 0.075, -0.21); inst(WG, O.glassMat, wx, y, wz, 0, 1.06, 1.16, 1.06); col(wx - 0.04, y, wz - 0.04, wx + 0.04, y + 0.22, wz + 0.04); } };      // (the glasses solid: food spots kept off them, food knocks against them)
  // the middle of a table: the lamp, the mills, its number's card (the number: when they're all laid, below); what it's solid as
  const CARDS = [], middle = (x, z, ry, y = TY) => { inst(MID, O.SURF, x, y, z, ry); CARDS.push([curT, x, z, ry, y]); k.pool(x, y, z, 0.75, 0xffd9a0); k.nightPool(x, y, z, 1.7, 0x8c8270); k.halo(x, y + 0.25, z, 0.16, 0xffdca0); col(x - 0.05, y, z - 0.05, x + 0.05, y + 0.35, z + 0.05); const [mx, mz] = tf(x, z, ry, 0.11, 0.01); col(mx - 0.04, y, mz - 0.05, mx + 0.04, y + 0.125, mz + 0.05); };
  const TOPS = new Map(), clothed = (w, d, ry, x, z, drop = 0.5) => { const key = w + ',' + d, lay = (p) => { p(O.cloth(w, d, drop, w * 7 + d), LINEN, FABRIC, [0, TY, 0], null, { gloss: 0.03 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) p(O.cham(0.062, TY - 0.03, 0.062, 0.008, 0.85), OAKD, WOOD, [sx * (w / 2 - 0.07), (TY - 0.03) / 2, sz * (d / 2 - 0.07)], null, { gloss: 0.4, grain: Y1 }); }; if (w > 2) return lay(O.placer(k.parts, x, z, ry)); if (!TOPS.has(key)) TOPS.set(key, O.thing(lay)); inst(TOPS.get(key), O.SURF, x, 0, z, ry); };
  // a bare oak table: a thick top with its edges rounded, rails under it, four square legs; paper mats at its places
  const oakTable = (x, z, w, d, ry) => { const p = O.placer(k.parts, x, z, ry); p(bev(w, 0.036, d, 0.008, 2), OAK, WOOD, [0, TY - 0.018, 0], null, { gloss: 0.5, grain: w >= d ? X1 : O.Z1 }); for (const sz of [-1, 1]) p(bev(w - 0.16, 0.085, 0.024, 0.004), OAKD, WOOD, [0, TY - 0.08, sz * (d / 2 - 0.06)]); for (const sx of [-1, 1]) { p(bev(0.024, 0.085, d - 0.16, 0.004), OAKD, WOOD, [sx * (w / 2 - 0.06), TY - 0.08, 0]); for (const sz of [-1, 1]) p(O.cham(0.07, TY - 0.036, 0.07, 0.009, 0.82), OAK, WOOD, [sx * (w / 2 - 0.055), (TY - 0.036) / 2, sz * (d / 2 - 0.055)], null, { gloss: 0.45, grain: Y1 }); } };
  // what a table's solid as: the top for food to land on, the lot for feet (one turned at an angle: a row of boxes along it)
  const solidTable = (x, z, w, d, ry) => { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), hx = c * w / 2 + s * d / 2, hz = s * w / 2 + c * d / 2;
    if (c < 1e-6 || s < 1e-6) { col(x - hx, TY - 0.05, z - hz, x + hx, TY, z + hz); k.blockers.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, y1: TY }); return; }
    const h = Math.min(w, d) / 2 / (c + s), span = Math.abs(w - d) / 2, n = Math.max(1, Math.ceil(2 * span / (h * 0.4)) + 1);      // (close together: their corners leave notches along the edges)
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : -span + 2 * span * i / (n - 1), [qx, qz] = tf(x, z, ry, w >= d ? t : 0, w >= d ? 0 : t); col(qx - h, TY - 0.05, qz - h, qx + h, TY, qz + h); }
    const Lg = Math.max(w, d), m = Math.max(2, Math.ceil(Lg / 0.25)), seg = Lg / m, sw = w >= d ? seg : w, sdp = w >= d ? d : seg, bx = c * sw / 2 + s * sdp / 2, bz = s * sw / 2 + c * sdp / 2;
    for (let i = 0; i < m; i++) { const t = -Lg / 2 + (i + 0.5) * seg, [qx, qz] = tf(x, z, ry, w >= d ? t : 0, w >= d ? 0 : t); k.blockers.push({ x0: qx - bx, x1: qx + bx, z0: qz - bz, z1: qz + bz, y1: TY }); } };
  const BSEAT = 0.16, amber = (x, y, z) => { O.addAmber(glow, [x, y, z]); k.halo(x, y + 0.07, z, 0.24, 0xffa040); col(x - 0.036, y, z - 0.036, x + 0.036, y + 0.125, z + 0.036); };      // (BSEAT: how far out from its table a bench's sitter is. amber: a candle in its amber glass)
  const foodAt = (x, z, ry, spots) => spawnsOn.push(...spots.map(([a, b]) => tf(x, z, ry, a, b)));
  // a table. places: [along it, which side (1: +z, -1: -z, 2 / -2: its ends), what's there to sit on: a chair (0..2: which) or a bench ('b')]. o: bare oak, white napkins
  const table = (x, z, w, d, ry, places, { oak = false, white = false, mids = [0], mills = [], spots = null, off = oak ? 0.2 : 0.28 } = {}) => {
    curT = { x, z, seats: [] }; tables.push(curT); if (oak) oakTable(x, z, w, d, ry); else clothed(w, d, ry, x, z); solidTable(x, z, w, d, ry);
    for (const [t, sd, on] of places) { const end = Math.abs(sd) === 2, s = Math.sign(sd), lx = end ? s * (w / 2) : t, lz = end ? 0 : s * (d / 2), ox = end ? s : 0, oz = end ? 0 : s, [fx, fz] = tf(0, 0, ry, -ox, -oz), [px, pz] = tf(x, z, ry, lx - ox * 0.135, lz - oz * 0.135);
      setting(px, pz, fx, fz, oak ? TY + 0.0015 : TY, white ? SETW : SETB, white && !oak); if (oak) { const m = new THREE.BoxGeometry(0.42, 0.0014, 0.27); S(m, 0xf4f0ea, FABRIC, [px, TY + 0.0008, pz], [0, Math.atan2(-fx, -fz), 0]); }
      if (on === 'b') { const [cx, cz] = tf(x, z, ry, lx + ox * BSEAT, lz + oz * BSEAT); k.seats.push({ x: cx, z: cz, yaw: Math.atan2(fx, fz), h: O.BENCH.h }); } else { const [cx, cz] = tf(x, z, ry, lx + ox * off, lz + oz * off), [bx, bz] = tf(0, 0, ry, ox, oz); chair(cx, cz, Math.atan2(bx, bz), on); } }
    for (const m of mids) { const [mx, mz] = tf(x, z, ry, m, 0); if (oak) { inst(DAFF, O.SURF, mx, TY, mz, m * 3); inst(TB, O.glassMat, mx, TY, mz); col(mx - 0.04, TY, mz - 0.04, mx + 0.04, TY + 0.22, mz + 0.04); const [c0, c1] = tf(mx, mz, ry, 0.0, 0.02); CARDS.push([curT, c0, c1, ry, TY, true]); } else middle(mx, mz, ry); }
    for (const m of mills) { const [mx, mz] = tf(x, z, ry, m, 0.03); inst(MILLS, O.SURF, mx, TY, mz, ry + m); col(mx - 0.05, TY, mz - 0.05, mx + 0.05, TY + 0.2, mz + 0.05); }
    foodAt(x, z, ry, spots || (w < 1 ? [[0.24, 0.02]] : [[w / 2 - 0.17, 0], [-w / 2 + 0.17, 0]])); };
  const two = (x, z, ry, ends = [[0, 1, null], [0, -1, 'b']], o) => table(x, z, 0.8, 0.8, ry, ends, o);
  const ROUNDS = new Map(), ROUND = (r) => { if (!ROUNDS.has(r)) ROUNDS.set(r, O.thing(p => { p(O.roundCloth(r, 0.52), LINEN, FABRIC, [0, TY, 0], null, { gloss: 0.03 }); p(turned([[0, 0], [0.3, 0], [0.3, 0.025], [0.08, 0.06], [0.05, 0.12], [0.05, TY - 0.03]], 16), OAKD, WOOD); })); return ROUNDS.get(r); };
  // a round one. at: [which way each chair is from the middle (0: +z), which chair, pushed in under it (or a step back)]
  const roundTable = (x, z, at, r) => { const a0 = at[0][0]; curT = { x, z, seats: [] }; tables.push(curT); inst(ROUND(r), O.SURF, x, 0, z, x); col(x - r * 0.69, TY - 0.05, z - r * 0.69, x + r * 0.69, TY, z + r * 0.69); k.blockers.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, y1: TY });      // (a square inside the round top)
    for (const [a, kd, near] of at) { const sx = Math.sin(a), sz = Math.cos(a), q = r + (near ? 0.2 : 0.3); chair(x + sx * q, z + sz * q, a, kd); setting(x + sx * (r - 0.145), z + sz * (r - 0.145), -sx, -sz, TY); }
    middle(x, z, a0); for (let i = 0; i < 3; i++) { const a = a0 + 0.52 + i * 2.1; spawnsOn.push([x + Math.sin(a) * 0.36, z + Math.cos(a) * 0.36]); } };
  // a run of buttoned benches from (x0, z0) to (x1, z1), your back to the left of the way it runs; ends: which are closed with a side
  const BN = O.bench(), BE = O.benchEnd(), BP = O.plainBench(), BPE = O.plainBenchEnd(), benches = (x0, z0, x1, z1, ends = [1, 1], one = BN, end = BE) => { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, ry = Math.atan2(-uz, ux), nx = -uz, nz = ux, n = Math.round(L / O.BENCH.L), l = L / n, d = O.BENCH.d;      // (facing (-uz, ux))
    for (let i = 0; i < n; i++) inst(one, O.SURF, x0 + ux * (i + 0.5) * l, 0, z0 + uz * (i + 0.5) * l, ry, l / O.BENCH.L);
    for (const [e, x, z, s] of [[ends[0], x0, z0, -1], [ends[1], x1, z1, 1]]) if (e) inst(end, O.SURF, x + ux * s * 0.02, 0, z + uz * s * 0.02, ry);
    const box = (a0, a1, d0, d1, y0, y1, w) => { const X = [x0 + ux * a0 + nx * d0, x0 + ux * a1 + nx * d1], Z = [z0 + uz * a0 + nz * d0, z0 + uz * a1 + nz * d1]; if (w) blk(Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z), y1); else col(X[0], y0, Z[0], X[1], y1, Z[1]); };
    if (Math.abs(ux) < 1e-3 || Math.abs(uz) < 1e-3) { box(-0.045, L + 0.045, 0, d, 0, 0.5, true); box(0, L, 0, d, 0.3, 0.46); box(0, L, 0, 0.12, 0.4, 1.03); return; }
    for (let a = 0.12; a < L - 0.04; a += 0.16) for (let q = 0.12; q < d; q += 0.17) { const x = x0 + ux * a + nx * q, z = z0 + uz * a + nz * q; blk(x - 0.11, z - 0.11, x + 0.11, z + 0.11, 0.5); col(x - 0.11, 0.3, z - 0.11, x + 0.11, q < 0.2 ? 1.0 : 0.46, z + 0.11); } };
  // (one along a wall: from s0 to s1 on it)
  const wallBench = (e, s0, s1, d = D) => { const a = e.at(s0, d + 0.008), b = e.at(s1, d + 0.008), f = e.rz === e.ry; benches(...(f ? a : b), ...(f ? b : a)); };
  const atWall = (e, s, d) => [...e.at(s, D + d), e.rz];      // (a table in front of one: where, and which way round)

  // ---- the dining room, set out as it is in the owner's photos: oak tables in two rows in front of the bar; in the front corner the buttoned
  // benches back to back with their white cloths, more along the walls under the blinds, a round table of five; the long table, the
  // rest along the windows. (At least 90cm to walk in between everything: tests/places)
  const bt = O.BENCH.d + 0.24, SP = -23.27, OAKS = { oak: true, white: true };      // (bt: how far a bench's table stands from the wall. SP: the line between the two benches)
  // by the bar: a row of three, and two behind it, one of them turned cornerways; one by the window, on the cream bench
  const four = [[-0.29, 1, null], [0.29, 1, null], [-0.29, -1, null], [0.29, -1, null]];
  if (late()) await breath(); for (const z of [-3.95, -2.56, -1.29]) table(-17.93, z, 1.22, 0.7, PI_2, four, { ...OAKS, spots: [[0.45, 0], [-0.45, 0]] });
  if (late()) await breath(); table(-20.24, -4.53, 1.16, 0.76, PI_2, four, { ...OAKS, spots: [[0.43, 0], [-0.43, 0]] }); table(-20.34, -2.54, 0.74, 0.74, Math.PI / 4, [[0, 1, null], [0, -1, null]], { ...OAKS, spots: [[0.28, 0]] }); table(-21.07, -5.97, 0.8, 0.74, PI_2, [[0, 1, null], [0, -1, null]], { ...OAKS, spots: [[0.3, 0]] });
  if (late()) await breath(); benches(-15.44, SCREEN.z0 - 0.008, -17.74, SCREEN.z0 - 0.008, [0, 1], BP, BPE); benches(BARX - 0.008, 0.52, BARX - 0.008, SCREEN.z0, [1, 0], BP, BPE); table(-17.3, 1.17, 0.86, 0.8, 0, [[0, 1, 'b'], [0, -1, null], [0, -2, null]], { ...OAKS, spots: [[0.3, 0]] });
  for (const [x, z, r, c] of [[-15.05, 0.98, 1.35, 0x8d9a4e], [-15.2, 1.84, 0.5, 0xe9dcc0], [-16.7, 1.8, -0.2, 0x8d9a4e]]) S(cushion(0.38, 0.13, 0.38, 0.06, 0.03), c, FABRIC, [x, 0.66, z], [1.15, r === 1.35 ? -PI_2 : Math.PI, 0], { gloss: 0.05 });
  // the front corner
  if (late()) await breath(); benches(SP + 0.04, -8.05, SP + 0.04, -11.75); benches(SP - 0.04, -11.75, SP - 0.04, -8.05); S(bev(0.24, 0.05, 3.74, 0.02, 2), 0x93622c, FABRIC, [SP, O.BENCH.top - 0.006, -9.9], null, { gloss: 0.14 });
  if (late()) await breath(); for (const z of [-9.05, -10.3, -11.56]) { two(SP + 0.04 + bt, z, PI_2); two(SP - 0.04 - bt, z, -PI_2); }
  if (late()) await breath(); wallBench(me[0], 3.84, 5.92); wallBench(me[0], 0.34, 2.02); const fourb = [[-0.34, 1, null], [0.34, 1, null], [-0.34, -1, 'b'], [0.34, -1, 'b']];
  if (late()) await breath(); for (const s of [1.2, 4.3, 5.72 - 0.02]) { const [x, z, ry] = atWall(me[0], s, bt); table(x, z, 1.36, 0.8, ry, [fourb[0], fourb[1], ...(s > 5 ? [-0.46, -0.02] : s > 4 ? [-0.24, 0.34] : [-0.34, 0.34]).map(t => [t, -1, 'b'])]); }      // (nobody sat right at a bench's end, half on its padded side)
  if (late()) await breath(); { const [x, z, ry] = atWall(me[9], 2.35, 1.3); table(x, z, 2.0, 0.9, ry, [-0.66, 0, 0.66].flatMap(t => [[t, 1, null], [t, -1, null]]), { mids: [-0.5, 0.5], spots: [[0, 0], [-0.84, 0], [0.84, 0]] }); const at = (a, b) => tf(x, z, ry, a, b); { const [vx, vz] = at(0.36, 0.05); whiteVase(vx, TY, vz, 0.95); } for (const [six, a, b, r] of [[true, -1.3, 0.1, 1.3], [false, -0.42, 0.28, 2.75]]) { const [bx, bz] = at(a, b), fl = six ? 0 : TY, g = O.balloon(six, 2.13 - fl); g.rotateY(r); g.translate(bx, fl, bz); k.parts.push(g); } }      // (somebody's sixtieth)
  if (late()) await breath(); roundTable(-19.77, -9.66, [[-2.69, 2, 1], [-1.06, 2, 1], [0.127, 2, 1], [1.45, 2], [2.55, 2]], 0.72);
  // the left-hand wall, the middle and the back
  if (late()) await breath(); { const e = me[8], d = T + 0.006; wallBench(e, 11.85, 13.65, d); const [x, z] = e.at(12.75, d + bt); table(x, z, 1.36, 0.8, e.rz, fourb); }      // along the left wall, by the opening
  if (late()) await breath(); table(-25.3, -5.62, 3.5, 1.0, 0, [...[-1.36, -0.68, 0, 0.68, 1.36].flatMap(t => [[t, 1, null], [t, -1, null]]), [0, 2, 2]], { mids: [-1.02, 0, 1.02], spots: [[-0.5, 0], [0.5, 0], [-1.45, 0], [1.45, 0]] });      // the long table of eleven
  if (late()) await breath(); for (const [x0, dir] of [[-24.26, 1], [-24.34, -1]]) { if (dir > 0) benches(x0, 3.4, x0, -0.8); else benches(x0, -0.8, x0, 3.4); for (const z of [-0.1, 1.3, 2.7]) two(x0 + dir * bt, z, dir > 0 ? PI_2 : -PI_2); }      // the double-sided run
  S(bev(0.24, 0.05, 4.24, 0.02, 2), 0x93622c, FABRIC, [-24.3, O.BENCH.top - 0.006, 1.3], null, { gloss: 0.14 });
  if (late()) await breath(); for (const [x, z] of [[-24.2, 6.0], [-20.4, 6.0]]) roundTable(x, z, [0, 1, 2, 3, 4, 5].map(i => [0.4 + i * Math.PI / 3, i % 2 ? 2 : 0]), 0.8);
  if (late()) await breath(); for (const z of [0.75, 3.0]) table(-20.95, z, 1.22, 0.7, PI_2, four, { ...OAKS, spots: [[0.45, 0], [-0.45, 0]] });      // bare oak, on the way to the bar
  if (late()) await breath(); wallBench(me[6], 0.75, 8.3); for (const s of [1.45, 3.5, 5.55, 7.6]) { const [x, z, ry] = atWall(me[6], s, bt); table(x, z, 1.25, 0.8, ry, [[-0.3, 1, null], [0.3, 1, null], [-0.3, -1, 'b'], [0.3, -1, 'b']]); }      // the back windows
  if (late()) await breath(); wallBench(me[5], 2.25, 4.85); { const [x, z, ry] = atWall(me[5], 3.55, bt); table(x, z, 1.25, 0.8, ry, [[-0.3, 1, null], [0.3, 1, null], [-0.3, -1, 'b'], [0.3, -1, 'b']]); }      // the corner by the way in
  if (late()) await breath(); wallBench(me[8], 0.45, 3.05); for (const s of [1.05, 2.45]) two(...atWall(me[8], s, bt));                                     // the left-hand window at the back

  // ---- the side room: the long table up the middle to the mirror, smaller ones either side, all in white with amber glass candle holders down the middle
  const LZ = -2.95; if (late()) await breath(); { const xs = Array.from({ length: 9 }, (_, i) => -2.61 + i * 0.62); table(-34.1, LZ, 6.3, 0.86, 0, xs.flatMap(t => [[t, 1, 1], [t, -1, 1]]), { white: true, off: 0.135, mids: [], mills: [-2.3, -0.9, 0.5, 1.9], spots: [[-1.1, 0], [1.1, 0], [-2.8, 0], [2.8, 0]] });
    for (const t of [-2.75, -1.85, -0.5, 0.15, 0.95, 2.35]) amber(-34.1 + t, TY, LZ); }
  for (const z of [0.0, -5.72]) { if (late()) await breath(); const w = 3.4, xs = [-1.2, -0.6, 0.0, 0.6, 1.2]; table(-34.9, z, w, 0.9, 0, xs.flatMap(t => [[t, 1, 1], [t, -1, 1]]), { white: true, off: 0.135, mids: [], mills: [-0.9, 0.9], spots: [[-0.35, 0], [0.35, 0], [1.5, 0]] }); for (const t of [-1.45, 0.0, 1.3]) amber(-34.9 + t, TY, z); }
  curT = null;
  // every table's number, on both sides of its card: numbered as Run the Pub numbers them (from the front of the room back)
  { const N = new Map([...tables].filter(t => t.seats.length).sort((a, b) => (a.z - b.z) || (a.x - b.x)).map((t, i) => [t, i + 1])), c = O.CARD; for (const [t, x, z, ry, y, oak] of CARDS) { const n = N.get(t); if (!n) continue; const [cx, cz] = oak ? tf(x, z, ry, 0.13, 0.0) : tf(x, z, ry, c.x, c.z); for (const sd of [-1, 1]) { const a = ry + c.ry + (sd < 0 ? Math.PI : 0), q = 0.0105 + 0.0012; pics.add(O.numCell(n), 0.06, 0.056, [cx + Math.sin(a) * q, y + c.y + 0.0014, cz + Math.cos(a) * q], a, -c.lean);
      if (oak) { const g = new THREE.BoxGeometry(0.066, 0.07, 0.0012); g.rotateX(-c.lean); g.translate(0, c.y + 0.001, 0.0105); S(g, 0xfbf9f2, PAINT, [cx, y, cz], [0, a, 0]); } } } }

  // ---------------------------------------------------------------- the lights: the candle chandeliers, the wall lights
  const CHS = O.chandelier(), CRY = O.crystals(), chandelier = (x, z, top, y) => { inst(CHS, O.SURF, x, y, z, x + z); inst(CRY, O.glassMat, x, y, z, x + z); S(turned([[0, 0], [0.02, -0.03], [0.055, -0.018], [0.06, 0]].reverse(), 16), BRONZE, METAL, [x, top, z], null, { gloss: 0.6 });
    for (let yy = y + O.CHAND_H, i = 0; yy < top - 0.03; yy += 0.034, i++) { const g = new THREE.TorusGeometry(0.014, 0.0032, 4, 8); g.scale(0.75, 1.35, 1); if (i % 2) g.rotateY(Math.PI / 2); S(g, BRONZE, METAL, [x, yy, z], null, { gloss: 0.6 }); }      // (its chain)
    O.CHAND.forEach(([r, h, a], i) => { const b = a - (x + z), px = x + r * Math.cos(b), pz = z + r * Math.sin(b); O.addFlame(glow, [px, y + h + 0.086, pz]); k.halo(px, y + h + 0.12, pz, 0.38, 0xffd08a); if (i % 3 === 0) lit(px, y + h + 0.1, pz, 0.55, 6); }); k.pool(x, 0.012, z, 3.0, 0xffc480); };
  if (late()) await breath(); for (const [x, z] of CH) chandelier(x, z, RH, 2.795);
  if (late()) await breath(); for (const [e, ss] of [[me[0], [1.86, 4.27]], [me[5], [1.95, 5.3]], [me[6], [0.28, 3.3, 6.48, 9.5]], [me[8], [0.5, 3.05]], [me[9], [0.93, 4.3]]]) for (const s of ss) sconce(e, s, D, e === me[0] || e === me[9] ? 2.07 : 1.95);
  for (const s of [4.9, 5.95, 12.0, 13.5, 15.0]) sconce(me[8], s, T + 0.006); for (const [e, s] of [[me[1], 0.5], [me[1], 4.55], [se[0], 3.3], [se[0], 6.5], [se[2], 1.35], [se[2], 4.9], [se[2], 8.45]]) sconce(e, s, T + 0.004);
  { const e = edge([[SCREEN.x0, SCREEN.z0 + T], [-14.3, SCREEN.z0 + T], [-14.3, 0], [SCREEN.x0, 0]], 0); sconce(e, -17.24 - SCREEN.x0, T + 0.006, 1.94); }
  // (and what light there is all over: in the baking only)
  for (let x = -28; x < -18; x += 3.1) for (let z = -13; z < 10; z += 3.1) if (inPoly(M, x, z)) lit(x, 2.9, z, 0.7, 5.2); for (const x of [-37.5, -34.1, -30.7]) for (const z of [-7.0, -2.6, 1.7]) lit(x, 2.3, z, 1.3, 5.4); lit(-13.0, 2.6, -11.0, 0.6, 4.2);
  k.light(-23.0, 3.3, -2.0, 0xffd8a8, 3.6, 16); k.light(-34.1, 2.6, -2.9, 0xffe8cc, 9.0, 13);

  // ---------------------------------------------------------------- the bar: a pale stone top over split slate, lit from under its edge; the wine wall. Every size off the photos: a long stretch, a flap, a short one
  { const fx = -16.27, bx = -15.84, TX = -16.33, TB_ = -15.79, TOPY = 1.094, TH = 0.085, TOPC = 0xe6d3ab, RUNS = [[-5.5, -2.08], [-1.65, -0.55]], z0 = RUNS[0][0], z1 = RUNS[1][1];
    for (const [i, [a, b]] of RUNS.entries()) { if (late()) await breath(); R(fx + 0.035, a + 0.02, bx, b - 0.03, TOPY - TH, (TOPY - TH) / 2, WENGE); blk(fx, a, bx, b, TOPY); col(fx, 0, a, bx, TOPY, b); R(fx + 0.01, a + 0.01, fx + 0.04, b - 0.01, 0.09, 0.045, 0x1c1a19);      // (the kick board)
      const sl = (L, x, z, ry, sd) => { const g = O.slate(L, TOPY - TH - 0.09, sd); g.rotateY(ry); g.translate(x, 0.092, z); k.parts.push(g); }; sl(b - a, fx + 0.035, a, -PI_2, 1 + i * 3); sl(bx - fx - 0.02, fx + 0.02, b - 0.032, 0, 2 + i * 3); if (i) { const g = O.slate(bx - fx - 0.02, TOPY - TH - 0.09, 9); g.rotateY(Math.PI); g.translate(bx, 0.092, a + 0.032); k.parts.push(g); }
      S(bev(TB_ - TX, TH, b - a + 0.07, 0.01, 2), TOPC, STONE, [(TX + TB_) / 2, TOPY - TH / 2, (a + b) / 2], null, { gloss: 0.45 }); col(TX, TOPY - TH, a, TB_, TOPY, b);
      glow.add(() => new THREE.BoxGeometry(0.02, 0.026, b - a + 0.03), (x, y) => (y < 0 ? [1, 0.78, 0.42] : [1, 0.94, 0.74]), [fx - 0.03, TOPY - TH - 0.011, (a + b) / 2]); glow.add(() => new THREE.BoxGeometry(bx - fx, 0.026, 0.02), (x, y) => (y < 0 ? [1, 0.78, 0.42] : [1, 0.94, 0.74]), [(bx + fx) / 2, TOPY - TH - 0.011, b + 0.01]); for (let z = a + 0.3; z < b; z += 0.7) lit(fx - 0.3, 0.95, z, 0.6, 1.1);      // the strip under the top
      const n = Math.round((b - a) / 0.58), w = (b - a - 0.06) / n; for (let j = 0; j < n; j++) O.front(S, w - 0.014, 0.8, [bx, 0.14, a + 0.03 + (j + 1) * w - 0.007], PI_2, { col: WENGEL, knob: [w * 0.38, 0.68] }); }      // (the staff's side of it: cupboards)
    { const a = RUNS[0][1], b = RUNS[1][0], m = (a + b) / 2; S(bev(0.3, 0.05, b - a - 0.03, 0.006), 0x17140f, STONE, [-15.97, TOPY - 0.06, m], null, { gloss: 0.6 }); S(bev(0.04, 0.9, b - a - 0.03, 0.006), 0x1b1512, WOOD, [-16.06, 0.5, m], null, SATIN); blk(-16.1, a, bx, b, TOPY - 0.03); col(-16.1, 0, a, bx, TOPY - 0.035, b); }      // the flap between them: dark, set back, shut
    // white glass cylinders in a row over it, each on its thin wire
    for (let i = 0; i < 6; i++) { const z = -5.196 + i * 0.842, x = -16.43, y = 2.138; O.addPendant(glow, [x, y, z], 0.0715, 0.34); S(turned([[0, 0.05], [0.012, 0.048], [0.014, 0.034], [0.018, 0.03], [0.02, 0.0], [0.07, -0.002], [0.072, -0.01], [0, -0.01]].reverse(), 16), 0xb06a38, PAINT, [x, y + 0.346, z], null, { gloss: 0.6 }); S(new THREE.CylinderGeometry(0.0032, 0.0032, RH - y - 0.38, 4), 0xc9bb9c, PAINT, [x, (RH + y + 0.38) / 2, z]); S(turned([[0, 0], [0.056, 0], [0.058, -0.02], [0.05, -0.03], [0.008, -0.032], [0, -0.032]].reverse(), 18), 0x8a5f40, PAINT, [x, RH, z], null, { gloss: 0.5 }); k.halo(x, y + 0.17, z, 0.62, 0xffe6b8); lit(x, y + 0.1, z, 0.55, 3.6); k.pool(x + 0.2, TOPY, z, 0.8, 0xffe0b0); }
    // on it, from the left: the big lighthouse, menus, champagne in a black bucket, the house red's sign, the fount, a little lighthouse, the shakers, the card machine; on the short stretch daffodils in a blue bucket, white flowers in a tall vase
    const on = (x, z, dx, dz, h) => col(x - dx, TOPY, z - dz, x + dx, TOPY + h, z + dz);
    O.lighthouse(S, -16.06, TOPY, -5.34, 0.6); on(-16.06, -5.34, 0.08, 0.08, 0.58);
    plates(shift(S, -15.99, TOPY, -5.03), 0, 0, 7, 0.11); S(turned([[0, 0], [0.04, 0], [0.075, 0.05], [0.078, 0.056], [0.07, 0.05], [0.036, 0.006], [0, 0.006]], 18), 0xfaf8f2, GLAZE, [-15.99, TOPY + 0.064, -5.03], null, SHINE); on(-15.99, -5.03, 0.1, 0.1, 0.12);
    for (let i = 0; i < 5; i++) S(bev(0.21, 0.006, 0.3, 0.002), [0x2b2622, 0x332d28][i % 2], LEATHER, [-16.08 + i * 0.004, TOPY + 0.004 + i * 0.0065, -4.78 - i * 0.006], [0, 0.04 * (i - 2), 0]); k.label('THE OYSTERFLEET\nÀ LA CARTE', 0.2, 0.28, [-16.064, TOPY + 0.0345, -4.804], [-PI_2, 0, PI_2 + 0.08], { bg: '#2b2622', fg: '#d8b878', border: '#8a6f40', size: 70 });
    { const x = -16.0, z = -4.14; S(turned([[0, 0.004], [0.09, 0.004], [0.095, 0.01], [0.14, 0.27], [0.15, 0.276], [0.146, 0.286], [0.132, 0.278], [0.126, 0.23], [0, 0.23]], 22), BLACK, METAL, [x, TOPY, z], null, { gloss: 0.6 }); for (const s of [-1, 1]) S(new THREE.TorusGeometry(0.026, 0.005, 5, 12), 0x2a2a2e, METAL, [x, TOPY + 0.235, z + s * 0.152], [0, PI_2, 0], SHINE); for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 0.02 + (i % 4) * 0.027; S(bev(0.034, 0.03, 0.032, 0.006), 0xe2eef0, GLAZE, [x + r * Math.cos(a), TOPY + 0.245, z + r * Math.sin(a)], [i, i * 2, i], SHINE); }
      for (const [dx, dz, a, b] of [[-0.02, 0.05, 0.3, 0], [0.03, -0.05, -0.34, 2], [0.0, -0.01, 0.12, 4]]) { const g = O.bottle(...O.WINES.fizz); g.rotateX(a); g.rotateY(b); g.translate(x + dx, TOPY + 0.1, z + dz); k.parts.push(g); } on(x, z, 0.14, 0.14, 0.38); }
    O.tapSign(S, -16.02, TOPY, -3.86); on(-16.02, -3.86, 0.06, 0.09, 0.35); O.fount(S, -16.05, TOPY, -3.64, -PI_2); on(-16.05, -3.64, 0.08, 0.08, 0.53); S(bev(0.3, 0.012, 0.3, 0.004), 0x1b1b1f, PAINT, [-16.08, TOPY + 0.006, -3.64], null, { gloss: 0.2 });
    O.lighthouse(S, -16.02, TOPY, -3.42, 0.24, 0x8a2c22); on(-16.02, -3.42, 0.05, 0.05, 0.23);
    S(bev(0.16, 0.012, 0.42, 0.005), 0x24262c, FABRIC, [-15.95, TOPY + 0.006, -2.5]); for (const [i, z] of [-2.63, -2.5, -2.38].entries()) { const q = shift(S, -15.95, TOPY + 0.012, z); q(turned([[0, 0], [0.036, 0], [0.04, 0.12], [0.0405, 0.125], [0.031, 0.16], [0.022, 0.175], [0.022, 0.2], [0, 0.205]], 16), 0xcfd3d7, METAL, null, null, SHINE); if (i === 1) q(turned([[0.0, 0.206], [0.014, 0.206], [0.014, 0.21], [0.0, 0.212]], 10), 0xb0b4b8, METAL); }
    { const q = shift(S, -16.06, TOPY, -2.95); q(bev(0.075, 0.022, 0.17, 0.008), 0x23252b, PAINT, [0, 0.022, 0], [0, 0, 0.12], SATIN); q(new THREE.BoxGeometry(0.05, 0.002, 0.045), 0x9fd0c8, GLAZE, [0, 0.0355, 0.045], [0, 0, 0.12], SHINE); for (let i = 0; i < 12; i++) q(bev(0.011, 0.004, 0.011, 0.002), i > 9 ? 0x2fae5a : 0x8d9198, PAINT, [(i % 3 - 1) * 0.017, 0.035 + (i % 3 - 1) * 0.002, 0.005 - Math.floor(i / 3) * 0.018], [0, 0, 0.12]); }
    { const x = -16.05, z = -1.15; S(turned([[0, 0], [0.11, 0], [0.15, 0.24], [0.157, 0.245], [0.15, 0.252], [0.138, 0.24], [0, 0.2]], 22), 0x2344c4, PAINT, [x, TOPY, z], null, { gloss: 0.6 }); S(new THREE.BoxGeometry(0.003, 0.07, 0.07), 0xe9ecec, PAINT, [x - 0.137, TOPY + 0.14, z + 0.02], [0, 0, 0.16]); for (let i = 0; i < 7; i++) inst(DAFF, O.SURF, x + 0.075 * Math.cos(i * 0.9), TOPY + 0.1, z + 0.075 * Math.sin(i * 0.9), i * 1.3, 1.1, 0.95, 1.1); on(x, z, 0.15, 0.15, 0.38); }
    { const x = -16.15, z = -0.8; for (let i = 0; i < 2; i++) inst(MUMS, O.SURF, x, TOPY + 0.3, z, i * 2.2, 1.15, 1 + i * 0.12, 1.15); k.instance(VASE, O.glassMat, im.compose(iv.set(x, TOPY, z), iq.identity(), is.set(1.1, 1.75, 1.1))); S(turned([[0, 0.012], [0.046, 0.012], [0.055, 0.17], [0, 0.17]], 14), 0xc9dcd6, GLAZE, [x, TOPY, z], null, SHINE); on(x, z, 0.08, 0.08, 0.75); inst(DAFF, O.SURF, -15.98, TOPY, -0.68, 2, 0.9, 0.85, 0.9); inst(TB, O.glassMat, -15.98, TOPY, -0.68); }
    for (const z of [-5.0, -3.2, -2.25]) k.spawns.push(new THREE.Vector3(fx + 0.14, TOPY + 0.08, z));

    const stand = (kd, x, y, z, ry, seg = 8) => { const g = O.bottle(...O.WINES[kd], 0.05, 0.13, seg, true); g.rotateY(ry); g.translate(x, y, z); k.parts.push(g); };
    // behind it: the back counter, cupboards under it, three fridges with glass doors; a shelf along the back of it for what's poured most
    if (late()) await breath(); const wx = -14.48, cx0 = wx - 0.53, c0 = SZ1 + 0.01, zb = -0.66, CT = 0.94, UPY = 1.1, FR = [-3.85, 0.94, 3];      // (in past the end of the short stretch)
    blk(cx0, c0, wx, zb, CT); col(cx0, 0, c0, wx, CT, zb); S(bev(0.56, 0.04, zb - c0, 0.008), 0x1f1c1a, STONE, [(cx0 + wx) / 2 - 0.012, CT - 0.02, (c0 + zb) / 2], null, { gloss: 0.7 });
    for (const [a, b] of [[c0, FR[0]], [FR[0] + FR[1] * FR[2], zb]]) { R(cx0 + 0.02, a, wx, b, 0.82, 0.49, WENGE); const n = Math.max(1, Math.round((b - a) / 0.55)), w = (b - a) / n; for (let i = 0; i < n; i++) O.front(S, w - 0.012, 0.78, [cx0 + 0.02, 0.1, a + i * w + 0.006], -PI_2, { col: WENGEL, knob: [0.05, 0.68] }); } R(cx0 + 0.06, c0, wx, zb, 0.085, 0.0425, 0x141210);
    for (let i = 0; i < FR[2]; i++) { const a = FR[0] + i * FR[1], b = a + FR[1], m = (a + b) / 2; R(wx - 0.05, a, wx, b, 0.82, 0.49, 0x23252a); R(cx0 + 0.04, a, wx, b, 0.03, 0.1, 0x23252a); R(cx0 + 0.04, a, wx, b, 0.05, 0.875, 0x16171a); for (const z of [a + 0.012, b - 0.012]) R(cx0 + 0.04, z - 0.012, wx, z + 0.012, 0.8, 0.49, 0x23252a); R(cx0 + 0.1, a + 0.03, wx - 0.05, b - 0.03, 0.008, 0.48, 0xb9bec4);
      glow.add(() => new THREE.BoxGeometry(0.012, 0.012, FR[1] - 0.1), () => [0.95, 1, 1], [cx0 + 0.075, 0.84, m]); glow.add(() => { const g = new THREE.PlaneGeometry(FR[1] - 0.05, 0.72); g.rotateY(-PI_2); return g; }, (x, y) => { const q = 0.34 + 0.24 * (y + 0.36); return [q * 0.9, q, q * 1.03]; }, [wx - 0.056, 0.48, m]);
      for (const dz of [-1, 1]) { const fr = O.mitre(FR[1] / 2 - 0.01, 0.78, [[0, 0], [0, 0.022], [0.006, 0.026], [0.03, 0.026], [0.034, 0.02]]); fr.rotateY(-PI_2); S(fr, 0x1b1c20, METAL, [cx0 + 0.03, 0.49, m + dz * FR[1] / 4], null, SATIN); S(bev(0.014, 0.3, 0.014, 0.004), 0xc8ccd0, METAL, [cx0 - 0.01, 0.5, m + dz * 0.035], null, SHINE); }
      for (let r = 0; r < 2; r++) for (let j = 0; j < 9; j++) { const z = a + 0.08 + j * (FR[1] - 0.16) / 8, kd = [['pale', 'rose', 'white'], ['fizz', 'green', 'pink']][r][i]; stand(kd, cx0 + 0.2, r ? 0.116 : 0.485, z, -PI_2 + Math.sin(j * 7) * 0.2, 7); } }
    // the wine wall: a dark wood grid right up to the ceiling, seven squares across and five up of wine, the sixth, at the foot of it, for the spirits
    if (late()) await breath(); const gz0 = -3.9, GW = 0.456, NC = 7, NR = 6, WT = RH - 0.004, dep = 0.3, gz1 = gz0 + GW * NC, gy = (j) => UPY + j * GW, WD = [0x805c44, 0x8c664c, 0x74533d];
    slab(edge([[wx + 0.08, gz0], [wx + 0.08, gz1], [wx - 1, gz1], [wx - 1, gz0]], 0), 0, gz1 - gz0, CT, WT - CT, T, 0.008, 0xf2e3b4); S(bev(dep, 0.05, gz1 - gz0, 0.006), 0x1f1c1a, STONE, [wx - dep / 2, UPY - 0.025, (gz0 + gz1) / 2], null, { gloss: 0.6 }); R(wx - dep + 0.02, gz0, wx, gz1, UPY - CT - 0.05, (UPY + CT - 0.05) / 2, 0x241610); col(wx - dep, CT, gz0, wx, UPY, gz1);
    for (let i = 0; i <= NC; i++) S(bev(dep, WT - UPY, i % NC ? 0.036 : 0.05, 0.004), WD[i % 3], WOOD, [wx - dep / 2, (WT + UPY) / 2, gz0 + i * GW], null, { gloss: 0.4, grain: Y1 });
    for (let j = 1; j <= NR; j++) S(bev(dep + 0.004, j === NR ? WT - gy(NR) + 0.05 : 0.034, gz1 - gz0, 0.004), WD[(j + 1) % 3], WOOD, [wx - dep / 2, j === NR ? (WT + gy(NR) - 0.05) / 2 : gy(j), (gz0 + gz1) / 2], null, { gloss: 0.4, grain: O.Z1 });
    { const r = seeded(8, 8); for (let j = 0; j < NR - 1; j++) { if (late()) await breath(); for (let i = 0; i < NC; i++) { const kd = O.WALL[j][i], y = gy(NR - 1 - j) + 0.018, fz = kd === 'fizz' || kd === 'pink', n = fz ? (i % 3 === 0 ? 2 : 3) : 4, st = fz ? (n === 2 ? 0.17 : 0.135) : 0.1; if (!kd) { for (const d of [0.07, 0.17]) for (let q = -0.18; q < 0.19; q += 0.074) inst(TB, O.glassMat, wx - dep + d, y, gz0 + (i + 0.5) * GW + q, 0, 0.85, 1.6, 0.85); continue; }
          if (kd === 'spirit') { for (let b = 0; b < 4; b++) { const g = O.bottle(...O.SPIRITS[(i * 3 + b * 7 + j) % 10], 0.04, 0.125, 8); g.rotateY(-PI_2 + (r() - 0.5) * 0.5); g.translate(wx - dep + 0.07 + r() * 0.04, y, gz0 + (i + 0.5) * GW + (b - 1.5) * 0.1); k.parts.push(g); } continue; }
          for (let b = 0; b < n; b++) stand(kd, wx - dep + 0.065 + r() * 0.02, y, gz0 + (i + 0.5) * GW + (b - (n - 1) / 2) * st + (r() - 0.5) * 0.014, -PI_2 + (r() - 0.5) * 0.4); } } }
    { const r = seeded(9, 9); let i = 0; for (let z = gz0 + 0.075; z < gz1 - 0.05; z += 0.082 + r() * 0.02, i++) { const q = ((z - gz0) % GW + GW) % GW; if (q < 0.055 || q > GW - 0.055) continue; for (const d of [0.07, 0.17]) { if (d > 0.15 && r() < 0.3) continue; const g = O.bottle(...O.SPIRITS[(i * 3 + (d > 0.15 ? 4 : 0)) % 10], 0.04, 0.125, 9); g.rotateY(-PI_2 + (r() - 0.5) * 0.6); g.translate(wx - dep + d, UPY, z + (d > 0.15 ? 0.03 : 0)); k.parts.push(g); } } }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NC; i++) { const y0 = gy(j) + (j ? 0.017 : 0), y1 = gy(j + 1) - (j === NR - 1 ? 0.05 : 0.017), q = y1 - y0, v = 0.9 + 0.2 * ((i * 5 + j * 3) % 7) / 7; glow.add(() => new THREE.PlaneGeometry(GW - 0.036, q, 1, 6).rotateY(-PI_2), (x, y) => { const b = Math.exp(-(y + q / 2) * 11); return [(0.24 + 0.76 * b) * v, (0.17 + 0.56 * b) * v, (0.075 + 0.08 * b) * v]; }, [wx - 0.0095, (y0 + y1) / 2, gz0 + (i + 0.5) * GW]); }      // (each square's back: lit from low down behind what stands in it)
    for (let i = 0; i < NC; i += 2) { lit(wx - 0.5, 3.4, gz0 + (i + 0.5) * GW, 0.5, 2.4); lit(wx - 0.5, 2.0, gz0 + (i + 0.5) * GW, 0.5, 2.4); }
    // to its left: the cream bulkhead down from the ceiling, the glasses on their shelves under it, a white strip light, the till
    if (late()) await breath(); { const a = c0, b = gz0 - 0.026, m = (a + b) / 2, w = b - a, BK = 0xffe2ae, dv = -4.66, f = -15.2; k.box(wx - f, RH - 2.62, w, (wx + f) / 2, (RH + 2.62) / 2, m, BK); k.box(wx - f + 0.03, 0.57, w, (wx + f - 0.03) / 2, 2.335, m, BK); col(f - 0.03, 2.05, a, wx, RH, b);
      S(bev(0.012, 0.95, w, 0.003), 0xcdbb9a, PAINT, [wx - 0.008, 1.575, m], null, { gloss: 0.2, grain: O.Z1 }); for (const z of [a + 0.02, dv, b - 0.0]) S(bev(0.3, 1.0, 0.036, 0.004), WD[1], WOOD, [wx - 0.15, 1.55, z], null, { gloss: 0.4, grain: Y1 }); for (const y of [1.45, 1.79, 2.035]) S(bev(0.3, 0.032, w, 0.004), WD[0], WOOD, [wx - 0.15, y, m], null, { gloss: 0.4, grain: O.Z1 });
      S(bev(0.07, 0.06, 1.0, 0.012), 0xf6f5ee, PAINT, [wx - 0.33, 1.735, -4.62], null, SATIN); glow.add(() => new THREE.BoxGeometry(0.05, 0.014, 0.96), () => [1, 1, 0.97], [wx - 0.33, 1.7, -4.62]); lit(wx - 0.5, 1.6, m, 0.7, 2.2);
      for (const [y, g, h] of [[1.806, WG, 0.2], [1.466, TB, 0.095]]) for (const d of [0.07, 0.16, 0.25]) for (let z = a + 0.09; z < b - 0.05; z += 0.084) { if (Math.abs(z - dv) < 0.05 || (g === TB && d > 0.2)) continue; inst(g, O.glassMat, wx - d, y + h, z, 0, 1, 1, 1, Math.PI); }
      const q = shift(S, cx0 + 0.3, CT, -5.0); q(bev(0.3, 0.14, 0.42, 0.01), 0x24252b, PAINT, [0.02, 0.07, 0], null, SATIN); q(bev(0.02, 0.26, 0.38, 0.008), 0x1a1b20, PAINT, [-0.05, 0.34, 0], [0, 0, 0.3], SATIN); glow.add(() => { const g = new THREE.PlaneGeometry(0.34, 0.22); g.rotateY(-PI_2); g.rotateZ(0.3); return g; }, (x, y, z) => (y > 0.05 ? [0.03, 0.05, 0.08] : Math.sin(z * 80) * Math.sin(y * 90) > 0 ? [0.16, 0.2, 0.24] : [0.05, 0.08, 0.11]), [cx0 + 0.238, CT + 0.3435, -5.0]); col(cx0 + 0.1, CT, -5.23, cx0 + 0.5, CT + 0.46, -4.77);
      for (let i = 0; i < 3; i++) S(turned([[0, 0], [0.1, 0], [0.12, 0.014], [0.115, 0.016], [0, 0.008]], 18), 0xf8f6ef, GLAZE, [cx0 + 0.25, CT + i * 0.012, -4.55], null, SHINE); for (let i = 0; i < 6; i++) S(turned([[0, 0], [0.024, 0], [0.036, 0.03], [0.038, 0.055], [0.034, 0.055], [0.03, 0.012], [0, 0.008]], 14), 0xf8f6ef, GLAZE, [cx0 + 0.25 + (i % 2) * 0.1 - 0.05, CT + 0.036 + Math.floor(i / 4) * 0.045, -4.55 + (i % 4 - 1.5) * 0.085 * (i < 4 ? 1 : 0.6)], null, SHINE); for (const [i, kd] of ['claret', 'red'].entries()) stand(kd, cx0 + 0.2, CT, -4.3 + i * 0.1, -PI_2, 9); }
  }

  // ---------------------------------------------------------------- the oak sideboard to the left of the bar, the tall gilt mirror over it
  const BOAK = 0xdab07a, BOAKD = 0xc0955f;
  const dresser = (e, s0, s1, dep, hgt, d = T + 0.01, n = 3) => { const put = e.on(d), w = s1 - s0, x0 = Math.min(e.X(s0), e.X(s1)), cx = x0 + w / 2; put(bev(w, hgt - 0.14, dep - 0.03, 0.005), BOAKD, WOOD, [cx, 0.06 + (hgt - 0.14) / 2 + 0.03, (dep - 0.03) / 2], null, { gloss: 0.35, grain: Y1 }); put(bev(w + 0.05, 0.034, dep + 0.03, 0.01, 2), BOAK, WOOD, [cx, hgt - 0.017, (dep + 0.03) / 2], null, { gloss: 0.5, grain: X1 }); put(bev(w + 0.02, 0.09, dep - 0.02, 0.008), BOAK, WOOD, [cx, 0.045, (dep - 0.02) / 2], null, { gloss: 0.4, grain: X1 });
    const fw = (w - 0.03) / n; for (let i = 0; i < n; i++) { const fput = shift(put, x0 + 0.015 + (i + 0.5) * fw, 0, dep - 0.032); O.front(fput, fw - 0.014, 0.15, [0, hgt - 0.125, 0], 0, { drawer: true, col: BOAK }); O.front(fput, fw - 0.014, hgt - 0.33, [0, 0.1 + (hgt - 0.33) / 2, 0], 0, { col: BOAK, knob: [(i % 2 ? -1 : 1) * (fw / 2 - 0.045), (hgt - 0.33) / 2 - 0.14] }); } solidAlong(e, s0 - 0.02, s1 + 0.02, 0, d + dep + 0.02, 0, hgt); return shift(put, cx, hgt, dep / 2); };
  const JUG = O.jug();
  if (late()) await breath(); { const e = fw, s0 = 0.19, s1 = 1.77, h = 0.88, q = dresser(e, s0, s1, 0.46, h), at = (x, z) => { const s = (s0 + s1) / 2; return e.at(s, T + 0.01 + 0.23 + z).map((v, i) => v + (i ? -Math.sin(e.rz) : Math.cos(e.rz)) * x); };
    const ms = SZ1 + 6.49, my = 2.475, mw = 1.27, mh = 1.9, mf = 0.12; O.giltFrame(shift(e.on(T + 0.008), e.X(ms), my, 0), mw, mh, mf); { const [x, z] = e.at(ms, T + 0.03); pics.add(O.SHEET.tall, mw + 0.01, mh + 0.01, [x, my, z], e.rz); }
    for (const x of [0.4, 0.64]) { O.coffeeMachine((g, c, kd, p, r, o) => q(g, c, kd, p, r, o), x, 0, -0.01, 0); const [wx, wz] = at(x, 0.06), [tx, tz] = at(x, 0.01); inst(JUG, O.glassMat, wx, h + 0.06, wz); inst(JUG, O.glassMat, tx, h + 0.436, tz); }
    plates(q, -0.33, 0.02, 15, 0.095); plates(q, -0.14, 0.02, 13, 0.095); { const [x, z] = at(0.08, 0.0); whiteVase(x, h, z); }
    q(bev(0.3, 0.05, 0.26, 0.006), 0xb98a52, WOOD, [-0.62, 0.025, 0.04]); for (const [x, z, c, H2] of [[-0.68, 0.0, 0x8a6a1e, 0.2], [-0.56, -0.04, 0x1c120c, 0.27], [-0.5, 0.02, 0x2a1a12, 0.26], [-0.7, 0.1, 0x6f7f2c, 0.16]]) { const t = H2 / 0.23; q(turned([[0, 0], [0.028, 0], [0.031, 0.01], [0.031, 0.13 * t], [0.013, 0.17 * t], [0.0115, 0.21 * t], [0, 0.212 * t]], 12), c, GLAZE, [x, 0.05, z], null, SHINE); q(turned([[0, 0.212 * t], [0.013, 0.212 * t], [0.013, 0.23 * t], [0, 0.232 * t]], 10), 0x2c2622, METAL, [x, 0.05, z]); }
    const [ax, az] = at(0.52, 0), [bx, bz] = at(-0.235, 0); col(ax - 0.2, h, az - 0.23, ax + 0.2, h + 0.55, az + 0.23); col(bx - 0.13, h, bz - 0.2, bx + 0.13, h + 0.14, bz + 0.2); k.spawns.push(new THREE.Vector3(...(([x, z]) => [x, h + 0.08, z])(at(-0.42, 0.14)))); }
  // the waiters' station by the doors to the yard: cutlery, napkins and side plates ready for the next table
  if (late()) await breath(); { const e = me[0], q = dresser(e, 6.43, 7.18, 0.42, 0.95, D + 0.01, 2); plates(q, 0.27, -0.08, 12, 0.085); plates(q, 0.27, 0.1, 8, 0.085); for (let i = 0; i < 7; i++) q(O.cham(0.14, 0.009, 0.14, 0.003), i % 2 ? 0x1b1d26 : 0x262a36, FABRIC, [0.08, 0.006 + i * 0.0095, 0.11]);
    q(bev(0.24, 0.05, 0.2, 0.006), OAKD, WOOD, [0.02, 0.025, -0.1]); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const g = O.flat([[-0.005, 0], [0.005, 0], [0.006, 0.17], [-0.006, 0.17]], 0.003); q(g, STEEL, METAL, [-0.07 + i * 0.075 + j * 0.011, 0.05 + j * 0.003, -0.02], [-Math.PI / 2, 0.05 * (j - 1.5), 0], SHINE); } }

  // ---------------------------------------------------------------- the two fire doors, glazed like the windows with a light over each, a bar across them; the long taupe curtain between the front windows, its sign hung over it
  const exitDoor = (e, w) => { const put = e.on(T + 0.006), x = e.X(w.s), W = w.w, dh = 2.12; put(O.mitre(W + 0.06, w.y1 + 0.06, [[0, 0], [0, 0.06], [0.01, 0.068], [0.05, 0.068], [0.056, 0.06], [0.056, 0]]), WHITE, PAINT, [x, w.y1 / 2, 0], null, SATIN);
    put(bev(W - 0.05, 0.06, 0.06, 0.006), WHITE, PAINT, [x, dh + 0.035, 0.03], null, SATIN); for (const s of [-1, 1]) put(bev(0.1, dh, 0.045, 0.005), WHITE, PAINT, [x + s * (W / 2 - 0.08), dh / 2, 0.024], null, SATIN); put(bev(W - 0.24, 0.1, 0.045, 0.005), WHITE, PAINT, [x, dh - 0.05, 0.024], null, SATIN); put(bev(W - 0.24, 0.82, 0.03, 0.004), WHITE, PAINT, [x, 0.41, 0.017], null, SATIN); const pn = O.panel(W - 0.34, 0.56); pn.translate(-(W - 0.34) / 2, 0, 0); put(pn, WHITE, PAINT, [x, 0.14, 0.032], null, SATIN); put(bev(W - 0.24, 0.12, 0.045, 0.005), WHITE, PAINT, [x, 0.86, 0.024], null, SATIN);
    O.gothicFrame(put, 2, (W - 0.26) / 2, 1.1, x, 0.92, WHITE, 0.45); O.gothicFrame(put, 2, (W - 0.14) / 2, w.y1 - dh - 0.15, x, dh + 0.09, WHITE, 0.05); { const [px, pz] = e.at(w.s, T + 0.008); panes.add(W - 0.1, 1.64, [px, 1.72, pz], e.rz, 31 + w.i); }
    put(bev(W - 0.22, 0.07, 0.06, 0.012), 0x2a2b30, METAL, [x, 1.14, 0.085], null, SATIN); for (const s of [-1, 1]) put(bev(0.045, 0.1, 0.08, 0.01), 0x1f2024, METAL, [x + s * (W / 2 - 0.1), 1.14, 0.07], null, SHINE); put(new THREE.CylinderGeometry(0.014, 0.014, W - 0.3, 10), 0x35363c, METAL, [x, 1.14, 0.13], [0, 0, PI_2], SATIN);      // the push bar
    exitSign(e, w.s, 2.55, 0.16); };
  // the green sign, hung on a bracket in front of the wall, d out from it
  const exitSign = (e, s, y, d) => { const [x, z] = e.at(s, D + d + 0.014); k.label('FIRE EXIT', 0.36, 0.135, [x, y, z], [0, e.rz, 0], { tex: exitTex() }); const put = e.on(D + d); put(bev(0.38, 0.155, 0.022, 0.006), 0xf2f0e8, PAINT, [e.X(s), y, 0], null, SATIN); put(bev(0.34, 0.05, 0.05, 0.008), 0xf2f0e8, PAINT, [e.X(s), y + 0.1, 0], null, SATIN); for (const q of [-0.1, 0.1]) put(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 8), 0xd8d4c8, METAL, [e.X(s) + q, y + 0.14, 0]); };
  if (late()) await breath(); for (const i of [7, 8]) exitDoor(me[i], winsOf('main', i).find(q => q.kind === 'exit'));
  if (late()) await breath(); { const e = me[0], a = 2.4, b = 4.04, put = e.on(D), x = Math.min(e.X(a), e.X(b)), w = b - a, y1 = 2.665; put(bev(w + 0.06, 0.05, 0.09, 0.008), WHITE, PAINT, [x + w / 2, y1 + 0.012, 0.09], null, SATIN);
    put(O.curtain(w, y1 - 0.03, 11, 0.07), 0xb5a287, FABRIC, [x, 0.02, 0.02], null, { gloss: 0.06 }); solidAlong(e, a, b, D, D + 0.16, 0, 2.4);
    for (const [s0, s1] of [[1.79, 2.33], [4.07, 4.5]]) put(bev(s1 - s0, REST_EAVE, 0.07, 0.006), 0xfff3d6, PAINT, [(e.X(s0) + e.X(s1)) / 2, REST_EAVE / 2, 0.03], null, { gloss: 0.12 });      // (the piers either side of it)
    exitSign(e, 3.04, 2.53, 0.24); const [fx, fz] = e.at(4.16, D + 0.066); callPoint(k, fx, 1.25, fz, e.rz); k.label('FIRE ACTION\nRaise the alarm\nLeave by the nearest exit\nLeave the gravy', 0.11, 0.16, [fx, 1.43, fz + 0.004], [0, e.rz, 0], { bg: '#e9efe2', fg: '#12502e', border: '#12502e', size: 34 }); }
  { const [x, z] = me[5].at(0.78, D); extinguisher(k, x, z, me[5].rz, 'CO2'); const [x2, z2] = me[5].at(1.2, D); callPoint(k, x2, 1.35, z2, me[5].rz); lightSwitch(k, ...(([a, b]) => [a, 1.25, b])(me[5].at(0.42, D)), me[5].rz, 2); socket(k, ...(([a, b]) => [a, 0.32, b])(me[1].at(4.3, T + 0.012)), me[1].rz); }

  // ---------------------------------------------------------------- the host's desk by the way in: an oak lectern, the bookings open on it under a little brass lamp
  if (late()) await breath(); { const x = -15.35, z = 4.3, q = O.placer(k.parts, x, z, 0), w = { gloss: 0.4, grain: Y1 }; blk(x - 0.28, z - 0.2, x + 0.28, z + 0.2, 1.1); col(x - 0.28, 0, z - 0.2, x + 0.28, 1.1, z + 0.2);
    q(bev(0.56, 0.08, 0.42, 0.01), OAKD, WOOD, [0, 0.04, 0], null, w); q(bev(0.48, 0.92, 0.34, 0.008), OAK, WOOD, [0, 0.54, 0], null, w); q(bev(0.54, 0.05, 0.4, 0.014, 2), OAKD, WOOD, [0, 1.02, 0], null, { gloss: 0.45, grain: O.Z1 }); q(bev(0.56, 0.03, 0.46, 0.008, 2), OAK, WOOD, [0, 1.085, 0], [0, 0, -0.14], { gloss: 0.5, grain: O.Z1 }); q(bev(0.03, 0.035, 0.44, 0.006), OAKD, WOOD, [-0.265, 1.145, 0], [0, 0, -0.14], w);
    for (const s of [-1, 1]) { const g = O.panel(0.38, 0.72); g.translate(-0.19, 0, 0); q(g, OAK, WOOD, [0, 0.18, s * 0.17], [0, s < 0 ? Math.PI : 0, 0], w); }
    for (const s of [-1, 1]) q(bev(0.3, 0.012, 0.19, 0.005), 0xfbf7ea, PAINT, [0.02, 1.108, s * 0.097], [s * 0.03, 0, -0.14]); q(bev(0.33, 0.006, 0.41, 0.003), 0x5a1620, LEATHER, [0.02, 1.1, 0], [0, 0, -0.14]);
    k.label('RESERVATIONS: RONNIE x 1 (FOR 9)', 0.36, 0.27, [x + 0.02, 1.1175, z], [-Math.PI / 2, 0.14, Math.PI / 2], { bg: '#fbf7ea', fg: '#23263a', border: null, size: 46 });
    k.label('PLEASE WAIT\nTO BE SEATED', 0.32, 0.2, [x + 0.2435, 0.7, z], [0, Math.PI / 2, 0], { bg: '#4a4930', fg: '#ead9a4', border: '#c9a75a', size: 52 });
    q(turned([[0, 0], [0.04, 0], [0.042, 0.008], [0.01, 0.016], [0.006, 0.03], [0.006, 0.24]], 14), BRASS, METAL, [0.2, 1.04, -0.15], null, SHINE); O.addShade(glow, [x + 0.2, 1.25, z - 0.15], { r0: 0.06, r1: 0.035, h: 0.07 }); k.halo(x + 0.2, 1.28, z - 0.15, 0.3, 0xffc476); lit(x + 0.1, 1.4, z, 0.5, 2.2); }
  for (const [x, z, s] of [[-28.66, -8.3, 1.15], [-26.24, -13.48, 0.9], [-17.85, 9.5, 1.1], [-14.42, -9.5, 0.95], [-29.8, -7.95, 1.1], [-29.75, 2.7, 1.1]]) { if (late()) await breath(); pottedPlant(k, x, z, { s, pot: 0x6b6a4c, rim: 0x86855f, fronds: 20 }); }

  // ---------------------------------------------------------------- the side room's own things: the big gilt mirror on the end wall between two lights, a sideboard, yellow-shaded lamps in the corners
  if (late()) await breath(); { const e = se[3], sz = (z) => 3.24 - z, s = sz(-2.64), w = 2.16, h = 1.42, y = 2.01; O.giltFrame(shift(e.on(T + 0.006), e.X(s), y, 0), w, h, 0.15); const [x, z] = e.at(s, T + 0.024); pics.add(O.SHEET.wide, w + 0.01, h + 0.01, [x, y, z], e.rz); for (const q of [-2.06, 2.06]) sconce(e, s + q, T + 0.004, 2.2, [1, 0.36, 0.07], 0.95);
    for (const pz of [-7.1, 1.85]) picture(e, sz(pz), 1.8, pz < 0 ? 'boats' : 'marsh', 0.62, 0.45, 0.06);
    for (const bz of [-5.13, -0.2]) { k.box(9.6, 0.13, 0.26, -34.1, H - 0.065, bz, 0xfff7e6); for (const bx of [-38.9, -29.3]) S(bev(0.06, 0.17, 0.3, 0.008), WHITE, PAINT, [bx, H - 0.085, bz], null, SATIN); } }      // (the two boxed beams across the ceiling)
  for (const [x, z] of [[-38.3, -6.24], [-38.3, 0.84]]) { O.tripodLamp(S, x, 0, z); O.addDrum(glow, [x, 1.44, z]); k.halo(x, 1.6, z, 0.8, 0xffcf6a); k.pool(x, 0.012, z, 1.6, 0xffd070); lit(x, 1.5, z, 0.8, 3.4); blk(x - 0.24, z - 0.24, x + 0.24, z + 0.24, 1.8); col(x - 0.2, 0, z - 0.2, x + 0.2, 1.72, z + 0.2); }
  if (late()) await breath(); { const e = se[0], q = dresser(e, 3.45, 6.35, 0.44, 0.9, T + 0.01, 5), cx = -34.1, cz = -8.52 + T + 0.23, h = 0.9; picture(e, 4.9, 1.62, 'marsh', 0.95, 0.7, 0.09, T, true); plates(q, -1.15, 0, 14); plates(q, -0.86, 0.02, 9, 0.1);
    for (let i = 0; i < 12; i++) wine(cx + 0.35 + (i % 4) * 0.1, h, cz - 0.13 + Math.floor(i / 4) * 0.1); inst(DAFF, O.SURF, cx - 0.35, h, cz, 1, 1.1, 1, 1.1); inst(TB, O.glassMat, cx - 0.35, h, cz);
    q(turned([[0, 0.004], [0.07, 0.004], [0.075, 0.01], [0.1, 0.2], [0.108, 0.206], [0.104, 0.214], [0.095, 0.208], [0.09, 0.17], [0, 0.17]], 20), 0xc9cdd1, METAL, [1.1, 0, 0], null, SHINE); for (const [dx, dz, a, b, kd] of [[-0.02, 0.02, 0.25, 0, 'green'], [0.03, -0.02, -0.25, 2, 'fizz']]) { const g = O.bottle(...O.WINES[kd]); g.rotateX(a); g.rotateY(b); g.translate(cx + 1.1 + dx, h + 0.04, cz + dz); k.parts.push(g); }
    for (let i = 0; i < 6; i++) q(O.cham(0.17, 0.01, 0.17, 0.003), i % 2 ? 0xf3f0e6 : 0xfbf9f2, FABRIC, [-0.6, 0.006 + i * 0.0105, 0.06]);
    col(cx + 0.29, h, cz - 0.19, cx + 0.71, h + 0.19, cz + 0.13); col(cx + 0.99, h, cz - 0.11, cx + 1.21, h + 0.3, cz + 0.11); col(cx - 1.27, h, cz - 0.12, cx - 0.76, h + 0.12, cz + 0.12); k.spawns.push(new THREE.Vector3(cx - 0.12, 0.95, cz)); }

  // ---------------------------------------------------------------- doors: the kitchen's swing doors (propped open), the glazed pair to the yard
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
  plaque(me[1], (KDOOR[0] + KDOOR[1]) / 2, 2.44, 'KITCHEN — STAFF ONLY', 0.8, 0.15, 50);
  // the way out to the yard: a pair of glazed doors in a dark frame right through the wall, a light over them, standing open into the room. Flat all the way:
  // the metal sill and the mat have nothing solid to them
  if (late()) await breath(); { const e = me[0], [a, b, top] = REST_DOOR, mid = (a + b) / 2, put = e.on(0), DK = 0x2a211e, DKL = 0x3a2f2a, J = 0.07, Z0 = -0.175, Z1 = 0.105, dep = Z1 - Z0, zm = (Z0 + Z1) / 2, TR = 2.1, g = { gloss: 0.45, grain: Y1 }, PANE = new THREE.BoxGeometry(1, 1, 0.006); PANE.deleteAttribute('uv');
    const pane = (x, y, z, w, h, ry) => inst(PANE, O.glassMat, x, y, z, ry, w, h, 1);
    for (const s of [a, b]) put(bev(J, top, dep, 0.006), DK, WOOD, [e.X(s + (s === a ? 1 : -1) * (J / 2 - 0.03)), top / 2, zm], null, g);      // (from just outside the brick to just inside the plaster)
    put(bev(b - a + 0.06, J, dep, 0.006), DK, WOOD, [e.X(mid), top - J / 2 + 0.03, zm], null, { gloss: 0.45, grain: X1 }); put(bev(b - a - 0.05, 0.07, 0.1, 0.006), DK, WOOD, [e.X(mid), TR + 0.035, 0], null, { gloss: 0.45, grain: X1 });
    { const [x, z] = e.at(mid, 0); pane(x, (TR + 0.07 + top - 0.04) / 2, z, b - a - 0.08, top - TR - 0.11, e.rz); put(bev(0.035, top - TR - 0.1, 0.05, 0.004), DK, WOOD, [e.X(mid), (TR + 0.07 + top - 0.04) / 2, 0], null, g); }
    put(bev(b - a - 0.04, 0.012, dep + 0.03, 0.004), 0x8d8a80, METAL, [e.X(mid), 0.006, zm], null, { gloss: 0.6 });      // the sill, over the joint between the boards and the yard
    for (const sd of [-1, 1]) { const s = sd < 0 ? a + J - 0.03 : b - J + 0.03, w = (b - a) / 2 - J + 0.025, DH = TR - 0.03, [hx, hz] = e.at(s, T + 0.02), q = O.placer(k.parts, hx, hz, Math.atan2(-e.nz, e.nx)), y = (v) => v + 0.02;      // (each leaf's own space: x from its hinge into the room)
      for (const x of [0.045, w - 0.045]) q(bev(0.09, DH, 0.045, 0.005), DK, WOOD, [x, y(DH / 2), 0], null, g); q(bev(w - 0.17, 0.1, 0.045, 0.005), DK, WOOD, [w / 2, y(DH - 0.05), 0], null, { gloss: 0.45, grain: X1 }); q(bev(w - 0.17, 0.26, 0.045, 0.005), DK, WOOD, [w / 2, y(0.13), 0], null, { gloss: 0.45, grain: X1 });
      for (const f of [-1, 1]) { for (const [cx, cy, W2, H2] of [[w / 2, y(0.27), w - 0.18, 0.02], [w / 2, y(DH - 0.11), w - 0.18, 0.02]]) q(bev(W2, H2, 0.014, 0.004), DKL, WOOD, [cx, cy, f * 0.012], null, SATIN); q(new THREE.BoxGeometry(w - 0.02, 0.16, 0.003), 0xb9a06a, METAL, [w / 2, y(0.1), f * 0.0235], null, { gloss: 0.7 });
        q(new THREE.CylinderGeometry(0.011, 0.011, 0.5, 12), BRASS, METAL, [w - 0.05, 1.08, f * 0.068], null, SHINE); for (const v of [-0.2, 0.2]) q(new THREE.CylinderGeometry(0.008, 0.008, 0.045, 8), BRASS, METAL, [w - 0.05, 1.08 + v, f * 0.045], [Math.PI / 2, 0, 0], SHINE); }      // (a brass pull each side, a plate along the bottom for feet)
      for (const v of [0.25, 1.05, 1.85]) q(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 8), BRASS, METAL, [0.0, v, sd * 0.027], null, SHINE); q(bev(0.2, 0.055, 0.05, 0.008), 0x8f9297, METAL, [0.16, y(DH - 0.05), sd * 0.047], null, SATIN);      // hinges; the closer
      const [px, pz] = e.at(s, T + 0.02 + w / 2); pane(px, y((0.26 + DH - 0.1) / 2), pz, w - 0.17, DH - 0.35, Math.atan2(-e.nz, e.nx));
      for (let t = 0; t <= 4; t++) { const [x, z] = e.at(s, T + 0.02 + w * t / 4); k.blockers.push({ x0: x - 0.03, x1: x + 0.03, z0: z - 0.03, z1: z + 0.03, y1: 2.1, pad: 0.15 }); } const [cx0, cz0] = e.at(s, T), [cx1, cz1] = e.at(s, T + 0.02 + w); col(Math.min(cx0, cx1) - 0.025, 0, Math.min(cz0, cz1), Math.max(cx0, cx1) + 0.025, DH, Math.max(cz0, cz1)); }      // (an open leaf is solid: a row of posts)
    { const [x, z] = e.at(mid, 0.62); S(bev(1.18, 0.012, 0.74, 0.004), 0x1d1a18, FABRIC, [x, 0.006, z]); k.label('THE\nOYSTERFLEET', 1.14, 0.7, [x, 0.0135, z], [-Math.PI / 2, 0, e.rz + Math.PI], { bg: '#3a342c', fg: '#b3a27a', border: '#1d1a18', size: 62 }); }      // the mat, to be read as you come in
    { const [x, z] = e.at(mid, T + 0.036); k.label('EXIT', 0.36, 0.135, [x, 2.605, z], [0, e.rz, 0], { tex: exitTex() }); e.on(T + 0.008)(bev(0.38, 0.155, 0.025, 0.006), 0xf2f0e8, PAINT, [e.X(mid), 2.605, 0.0125], null, SATIN); } }
  picture(me[1], 1.65, 1.72, 'boats', 1.05, 0.76, 0.08, T, true); picture(me[1], 4.72, 1.62, 'oyster', 0.4, 0.4, 0.055); picture(me[3], 0.63, 1.7, 'shells', 0.42, 0.42, 0.055);
  { const [x, z] = me[0].at(9.14, T + 0.006); lightSwitch(k, x, 1.25, z, me[0].rz, 2); }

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
  if (late()) await breath(); glow.build(scene); lid.build(scene, 'restaurant ceiling', [0.64, 0.64, 0.66]); fans.build(scene); pics.build(scene); panes.build(scene);
  for (const m of [...k.texMats.values()]) if (m.map === DAMASK || m.map === WALLP) O.evening(m);
}
