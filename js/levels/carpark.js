// The Oysterfleet's car park, full size (2027-01-02, from the owner's photos on the ground and from the air; oysterExterior.js says how it was measured). It goes all the way round:
//   the MAIN DRIVE down the side from the road, pale concrete with its joints, bays in red tarmac both sides: along the fence, and nose-in to the pub's wall
//   the BACK END: dark tarmac, the hatched box, a row of bays along a hedge, the vans, the pumping station's green doors, the red bins, the smoking shelter and the gate to the garden
//   the SECOND YARD between the pub and the hotel, under the glass bridge: a drain down the middle, bays against the hotel, a yellow-edged path and a black railing along the pub
//   the WAY THROUGH under the hotel to the FRONT YARD: more bays along the hedge by the road, planters under the windows
//   the corner by the road: the tall sign, the white boards, the black one, herringbone paving, the conifer
// What's beyond the fences (next door, the road, the houses) is oysterSite.js. The cars are parkedcars.js. (car() below is the older, plainer car: Lewis's street and Lidl still use it)
import { dice, onReseed } from './standin.js';
import * as THREE from './three.js';
import { part } from '../geo.js';
import { RoundedBoxGeometry } from './roundbox.js';
import { mergeGeometries } from './three.js';
import { canvasTex, canvasGone } from './kit.js';
import { tag, sp, bev, turned, PAINT, GLAZE, METAL, LEATHER, STONE, WOOD } from './surface.js';
import { leafyHedge, leafyBall } from './outdoor.js';
import { late, breath } from '../breath.js';
import { atFinish } from './kit.js';
import { HOTEL, ANNEX } from './oysterExterior.js';
import { buildParkedCars, carBox, mobilityScooter } from './parkedcars.js';

// the walkable car park: metres, pub coordinates. Its outline, and what's cut out of it (the hotel's blocks: the way through under the middle one is left)
export const CARPARK = [[-33.2, -59.2], [26.0, -59.2], [26.0, -2.7], [26.7, -2.7], [26.7, 6.9], [35.2, 6.9], [35.2, 20.4], [20.6, 20.4], [20.6, 17.3], [10.82, 15.9], [9.2, 15.9], [9.2, 11.3], [12.95, 11.3], [12.95, 8.2], [10.82, 8.2], [10.82, -12.2], [5.64, -12.2], [5.64, -13.2], [4.2, -14.16], [2.28, -14.16], [0.36, -12.24], [0.36, -15.12], [-4.44, -15.12], [-4.44, -16.08], [-10.2, -16.08], [-10.2, -14.45], [-16.7, -14.45], [-16.7, -23.9], [-20.45, -23.9], [-20.45, -21.9], [-24.05, -21.9], [-24.05, -19.8], [-20.5, -16.2], [-20.5, -14.45], [-26.3, -14.45], [-29.3, -10.8], [-29.3, -8.6], [-35.5, -8.6], [-35.5, -30.9], [-33.2, -30.9]];
const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const pi = poly[i], pj = poly[j], xi = pi[0], zi = pi[1], xj = pj[0], zj = pj[1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const inHotel = (x, z) => (z > HOTEL.n && z < HOTEL.s && x > HOTEL.x[3] && x < HOTEL.x[0] && !(x > HOTEL.arch[0] && x < HOTEL.arch[1])) || (x < ANNEX.x1 && z > ANNEX.z0 - 0.4 && z < ANNEX.z1);
export const inCarPark = (x, z) => z < 20.5 && inPoly(CARPARK, x, z) && !inHotel(x, z);
export const PARK_BOUNDS = { x1: 35.4, z0: -59.5 };      // (how far the place has to reach for it: pub.js)
// Lewis's car (Imposter's "sweep up the glass" job is by it)
export const LEWIS_CAR = { x: 13.65, z: -2.85 };

// (leaves in the colours of theirs: an English summer's, not a cartoon's)
export const HEDGE = [0x5b6e46, 0x68794e, 0x4e6040, 0x748458], WILD = [0x8c9660, 0x7a8852, 0x9ca56c, 0x6a7a48], BOX = [0x97a058, 0xa4ac66, 0x8a944e], PURPLE = [0x6a3c48, 0x7a4450, 0x58323e, 0x884e58];
let seed = 7; onReseed(() => { seed = 7; }); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export async function buildCarPark(k, scene, { brick, sh }) {
  const P = (geo, col, m) => { if (m) geo.applyMatrix4(m); k.parts.push(part(geo, col)); };
  const B = (w, h, d, x, y, z, col, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / 6), 1, Math.ceil(d / 6)); if (ry) g.rotateY(ry); g.translate(x, y, z); P(g, col); };      // (long ones in pieces of 6 m: whole, they were drawn wrong where they ran past your eye)
  const S = (g, col, kd, gl, pos, rot = [0, 0, 0]) => k.parts.push(sp(g, col, kd, pos, rot, { gloss: gl }));
  const blk = (x0, z0, x1, z1, y1 = 1.2) => k.blockers.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y1 });
  const row = (x0, z0, x1, z1, t, h) => { const L = Math.hypot(x1 - x0, z1 - z0); if (Math.abs(x1 - x0) < 0.01 || Math.abs(z1 - z0) < 0.01) return blk(Math.min(x0, x1) - (x0 === x1 ? t : 0), Math.min(z0, z1) - (z0 === z1 ? t : 0), Math.max(x0, x1) + (x0 === x1 ? t : 0), Math.max(z0, z1) + (z0 === z1 ? t : 0), h); const n = Math.ceil(L / 0.5); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; blk(x0 + (x1 - x0) * a - t, z0 + (z1 - z0) * a - t, x0 + (x1 - x0) * b + t, z0 + (z1 - z0) * b + t, h); } };      // (a slanting run: a row of little ones)

  // ---------------------------------------------------------------- what's underfoot: each kind one piece of ground, laid in squares of 6 m
  const speck = (base, o = {}) => canvasTex(512, 512, (g, w, h) => { const R = Math.random, [r0, g0, b0] = base, wrap = (x, y, r, f) => { for (const ox of [0, x < r ? w : x > w - r ? -w : 0]) for (const oy of [0, y < r ? h : y > h - r ? -h : 0]) { f(x + ox, y + oy); if (!oy && y >= r && y <= h - r) break; } };
    const blob = (x, y, r, col, a) => wrap(x, y, r, (X, Y) => { const q = g.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(X - r, Y - r, 2 * r, 2 * r); });
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) blob(R() * w, R() * h, 40 + R() * 90, R() < 0.5 ? '255,250,240' : '30,30,34', 0.05 + R() * (o.blot ?? 0.07));
    for (let i = 0; i < 24000; i++) { const v = (Math.pow(R(), 1.5) - 0.42) * (o.grit ?? 70), t = R() * 10 - 5; g.fillStyle = `rgb(${r0 + v + t | 0},${g0 + v | 0},${b0 + v - t | 0})`; const q = 0.8 + R() * 1.3; g.fillRect(R() * w, R() * h, q, q); }
    for (let i = 0; i < (o.mend ?? 0); i++) { const x = 60 + R() * 250, y = 60 + R() * 250, ww = 70 + R() * 120, hh = 36 + R() * 50; g.fillStyle = 'rgba(44,45,49,0.3)'; g.fillRect(x, y, ww, hh); g.strokeStyle = 'rgba(34,34,36,0.5)'; g.lineWidth = 2; g.strokeRect(x, y, ww, hh); }
    for (let i = 0; i < (o.crack ?? 2); i++) { let x = R() * w, y = R() * h, a = R() * 6.3; g.strokeStyle = 'rgba(40,38,36,0.42)'; g.lineWidth = 0.8 + R() * 0.8; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) { a += (R() - 0.5) * 1.1; x += Math.cos(a) * 17; y += Math.sin(a) * 17; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < (o.oil ?? 3); i++) blob(R() * w, R() * h, 12 + R() * 26, '34,32,32', 0.24); });
  const CONC = speck([143, 131, 113], { grit: 92, oil: 0, crack: 0, blot: 0.028 }); if (late()) await breath(); const RED = speck([100, 81, 73], { grit: 56, oil: 2, blot: 0.05 }); if (late()) await breath(); const TAR = speck([116, 112, 105], { mend: 0, crack: 3, oil: 1, blot: 0.05 }); if (late()) await breath();
  const PAVE = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6a5c50'; g.fillRect(0, 0, w, h); const u = 32, cols = ['#8c7460', '#826a56', '#957d68', '#7b634f', '#88725e', '#9a846e'];      // (herringbone blocks, sandy)
    for (let i = -2; i < 10; i++) for (let j = -2; j < 10; j++) { const x = (i - j) * u, y = (i + j) * u / 2; for (const [rx, ry, rw, rh] of [[x, y, 2 * u, u], [x + u, y + u, u, 2 * u]]) { g.fillStyle = cols[Math.floor(Math.random() * cols.length)]; const X = ((rx % w) + w) % w, Y = ((ry % h) + h) % h; for (const ox of [0, -w]) for (const oy of [0, -h]) g.fillRect(X + ox + 2, Y + oy + 2, rw - 4, rh - 4); } } });
  const lay = (name, tex, rects, y, rep, off) => { const P0 = [], U = [], t = tex; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    const tri = (q) => { for (const [x, z] of q) { P0.push(x, y, z); U.push(x / rep, -z / rep); } };
    for (const r of rects) { if (Array.isArray(r[0])) { const sh2 = new THREE.ShapeGeometry(new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z)))), p = sh2.attributes.position, ix = sh2.index; for (let i = 0; i < ix.count; i += 3) tri([0, 1, 2].map(j => { const v = ix.getX(i + j); return [p.getX(v), -p.getY(v)]; })); continue; }
      const [x0, z0, x1, z1] = r, nx = Math.max(1, Math.ceil((x1 - x0) / 6)), nz = Math.max(1, Math.ceil((z1 - z0) / 6)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, c = z0 + (z1 - z0) * j / nz, d = z0 + (z1 - z0) * (j + 1) / nz; tri([[a, c], [a, d], [b, d]]); tri([[a, c], [b, d], [b, c]]); } }
    const g = new THREE.BufferGeometry(), n = P0.length / 3, N = new Float32Array(n * 3); for (let i = 0; i < n; i++) N[i * 3 + 1] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -off, polygonOffsetUnits: -2 * off })); m.name = 'outside: ' + name; m.receiveShadow = true; scene.add(m); return m; };
  // (a solid bed under it all, or the land round about would show through: it sits a little low)
  for (const [x0, z0, x1, z1] of [[-36, -59.3, 26.4, -16.3], [-36, -16.4, -29.4, -8.5], [10.9, -16.4, 26.4, -2.5], [6.2, -16.4, 10.9, -7.1], [9.2, 8.1, 19.4, 16.4], [10.9, -2.6, 42, 8.2], [19.3, 8.1, 42, 20.6]]) B(x1 - x0, 0.36, z1 - z0, (x0 + x1) / 2, -0.18, (z0 + z1) / 2, 0x77716a);
  const HS = HOTEL.s, HN = HOTEL.n, [A0, A1] = HOTEL.arch;
  lay('concrete', CONC, [[-36, HS - 0.1, -16.6, -19.6], [-36, -19.7, -24.0, -8.5], [-24.1, -19.9, -20.4, -14.3], [-16.7, HS - 0.1, 0.5, -14.3], [0.3, HS - 0.1, 6.2, -14.2], [0.3, -14.3, 3, -12.1], [5.5, -14.3, 6.2, -11], [3.6, -11.3, 6.3, -8.7], [6.1, HS - 0.1, 26.3, -6.8], [10.7, -6.9, 26.3, -2.6], [7.3, -44.1, 26.3, HS], [-33.3, -57.6, 26.3, HN + 0.1], [A0, HN, A1, HS], [26.2, -57.6, 48.4, 7.0], [-60, -44, -35.9, -8.4]], 0.004, 2.6, 1);
  lay('tarmac', TAR, [[10.7, -2.7, 26.8, 8.2], [9.1, 8.1, 26.8, 16.2], [19.3, 16.1, 35.3, 20.6], [26.7, 6.8, 35.3, 16.2]], 0.005, 3.4, 1.4);
  lay('pavement', TAR, [[-60, -59.3, 9.5, -57.5], [22.6, -59.3, 70, -57.5]], 0.006, 2.4, 1.6); lay('blocks', PAVE, [[[1.6, -57.5], [10.6, -49.4], [13.6, -46.0], [14.4, -52], [14.4, -59.3], [1.6, -59.3]], [5.55, -16.2, 9.6, -13.1]], 0.008, 1.6, 2);
  if (late()) await breath();

  // ---------------------------------------------------------------- the paint: every line, hatch and wheelchair one shape, pulled forward of the ground
  const paintG = [], W = 0xe6e4dc, Y = 0xd9a520, flatten = (g, col) => { const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); paintG.push(g.index ? g.toNonIndexed() : g); };
  const line = (x0, z0, x1, z1, col = W, w = 0.1) => { const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w, L, 1, Math.ceil(L / 6)); g.rotateX(-Math.PI / 2); g.rotateY(Math.atan2(x1 - x0, z1 - z0)); g.translate((x0 + x1) / 2, 0.012, (z0 + z1) / 2); flatten(g, col); };
  const hatch = (x0, z0, x1, z1, col, step, w = 0.12, box = true) => { if (box) for (const [a, b, c, d] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) line(a, b, c, d, col, w); const X = x1 - x0, Z = z1 - z0; for (let s = step; s < X + Z; s += step) { const a = Math.max(0, s - Z), b = Math.min(s, X); if (b - a > 0.15) line(x0 + a, z0 + s - a, x0 + b, z0 + s - b, col, w); } };
  const rung = (x0, z0, x1, z1, col, n) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (Math.abs(x1 - x0) > Math.abs(z1 - z0)) line(x0 + (x1 - x0) * t, z0 + 0.1, x0 + (x1 - x0) * t, z1 - 0.1, col, 0.16); else line(x0 + 0.1, z0 + (z1 - z0) * t, x1 - 0.1, z0 + (z1 - z0) * t, col, 0.16); } };
  const chair = (x, z, ry, s = 1.5) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), chairM); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, 0.013, z); scene.add(m); }, chairM = new THREE.MeshLambertMaterial({ map: wheelchairTex('#d9a520'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
  const red = [], T = 2.37;      // (a bay's width, as theirs measure)
  // nose-in to the pub's wall: six, then the hatched strip and the disabled one by the porch
  const PX0 = 11.05, PX1 = 15.55; red.push([PX0, -10.15, PX1, 7.75]); for (let i = 0; i <= 6; i++) line(PX0 + 0.1, 7.7 - i * T, PX1, 7.7 - i * T); line(PX0 + 0.1, -7.52, PX1, -7.52); line(PX0 + 0.1, -10.1, PX1, -10.1); rung(PX0 + 0.1, -7.5, PX1, -6.55, Y, 9); chair(13.3, -8.85, Math.PI / 2);
  // along the fence, all the way from the back to the road
  const FX0 = 21.45, FX1 = 25.9, N = 20; red.push([FX0, -2.9 - N * T, FX1, -2.9], [FX0 + 0.3, 2.3, 26.5, 4.75]); for (let i = 0; i <= N; i++) line(FX0, -2.9 - i * T, FX1, -2.9 - i * T); hatch(21.9, -2.75, 26.35, 2.3, Y, 0.85, 0.13); line(21.9, 4.72, 26.35, 4.72);
  // the row by the hedge at the back, and the vans' along the far side
  red.push([26.2, 7.7, 35.1, 12.3]); for (let i = 0; i <= 4; i++) { const x = 25.9 + i * 2.3; line(x, 7.8, x - 0.25, 12.3); } for (let i = 0; i <= 5; i++) line(22.7 + i * 2.4, 16.3, 22.7 + i * 2.4, 20.3);
  // the bay by the pub's corner, and the yellow lines that keep the way to the garden's gate clear
  line(13.1, 8.35, 17.2, 8.35); line(13.1, 10.85, 17.2, 10.85); hatch(13.35, 11.2, 18.0, 15.9, Y, 1.25, 0.14, false); line(13.35, 11.2, 18.0, 11.2, Y, 0.14); line(18.0, 11.2, 18.0, 15.9, Y, 0.14);
  // against the hotel's back wall, round under the bridge: two disabled by the corner with a hatched strip between, then ordinary ones up to the way through, one past it
  const HZ0 = HS + 0.35, HZ1 = -23.0; red.push([-7.0, HZ0, 13.35, HZ1], [-15.9, HZ0, -13.35, HZ1]); for (const x of [13.3, 10.9, 9.9, 7.5, 5.1, 2.7, 0.3, -2.1, -4.5, -6.9, -13.4, -15.8]) line(x, HZ0, x, HZ1); rung(9.9, HZ0, 10.9, HZ1, Y, 10); chair(12.1, -24.7, 0); chair(8.7, -24.7, 0);
  // the two by the planter, on the other side of the low wall; the one by the conifer
  red.push([7.6, -32.7, 12.5, HS - 0.25], [9.3, -42.4, 13.9, -37.6]); line(10.1, HS - 0.4, 10.1, -32.6); line(7.8, HS - 0.4, 7.8, -32.6); line(12.45, HS - 0.4, 12.45, -32.6); line(9.3, -37.7, 13.9, -37.7); line(9.3, -42.3, 13.9, -42.3);
  // by the restaurant, and along the hedge in the front yard
  red.push([-35.3, -20.0, -25.3, -15.3]); for (let i = 0; i <= 4; i++) line(-35.1 + i * 2.4, -19.9, -35.1 + i * 2.4, -15.4); red.push([-27.7, -53.8, 3.35, -49.3]); for (let i = 0; i <= 13; i++) line(3.25 - i * T, -53.7, 3.25 - i * T, -49.3);
  lay('red tarmac', RED, red, 0.008, 2.8, 3); if (late()) await breath();
  // the yellow edge of the path along the pub's front, the concrete's joints, the drain down the middle of the yard with its grating, drains and covers
  line(6.9, -17.75, -16.2, -17.75, Y, 0.14); const J = 0x575049, joint = (a, b, c, d) => line(a, b, c, d, J, 0.035); for (const x of [18.5]) joint(x, -57, x, -2.8); for (let z = -53; z < -3; z += 5.1) joint(15.6, z, 21.4, z); joint(-35, -20.5, 15.5, -20.5); for (let x = -31; x < 15; x += 5.2) joint(x, -22.9, x, -17.9); for (let x = -31; x < 8; x += 5.2) joint(x, -49.2, x, -44.1); joint(-33, -46.6, 7.5, -46.6); for (let z = -41; z < -28; z += 4) joint(A0, z, A1, z);
  for (let x = -16; x < 6.4; x += 0.5) { line(x, -20.95, x + 0.46, -20.95, 0x5c5f62, 0.2); line(x + 0.05, -20.95, x + 0.41, -20.95, 0x2c2e30, 0.05); }
  const cover = (x, z, w, d, c = 0x6e5142) => { for (const [a, b, q] of [[w + 0.22, d + 0.22, 0xa39b8e], [w, d, 0x3a3634], [w - 0.05, d - 0.05, c]]) { const g = new THREE.PlaneGeometry(a, b); g.rotateX(-Math.PI / 2); g.translate(x, q === 0xa39b8e ? 0.0105 : q === c ? 0.0135 : 0.012, z); flatten(g, q); } for (let i = -1; i <= 1; i++) line(x - w * 0.3, z + i * d * 0.25, x + w * 0.3, z + i * d * 0.25, 0x58402f, 0.03); };
  cover(8.6, -19.6, 0.8, 0.6); cover(17.2, -35.2, 0.6, 0.6); cover(19.7, -12.2, 0.6, 0.5); cover(-9.5, -46.4, 0.7, 0.6, 0x5a5a5c); cover(17.5, 5.5, 0.6, 0.6, 0x55565a);
  const gully = (x, z, ry = 0) => { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.07; line(x + Math.cos(ry) * a - Math.sin(ry) * 0.18, z + Math.sin(ry) * a + Math.cos(ry) * 0.18, x + Math.cos(ry) * a + Math.sin(ry) * 0.18, z + Math.sin(ry) * a - Math.cos(ry) * 0.18, 0x26282a, 0.035); } }; gully(15.9, 4.6, 0.4); gully(14.9, -23.1, 0.5); gully(21.2, -46);
  { const m = new THREE.Mesh(mergeGeometries(paintG, false), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 })); m.name = 'outside: paint'; m.receiveShadow = true; scene.add(m); }

  // ---------------------------------------------------------------- what stands round it
  if (late()) await breath();
  const wall = (x0, z0, x1, z1, h = 0.9, t = 0.22, pier = 0) => { const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = Math.hypot(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; sh.TB('brick', X ? L : t, h - 0.1, X ? t : L, cx, (h - 0.1) / 2, cz); for (let s = 0.05; s < L; s += 0.1) { const a = s / L; S(bev(X ? 0.088 : t + 0.02, 0.1, X ? t + 0.02 : 0.088, 0.012), [0xa4603c, 0x99553a, 0xb06b45][Math.floor(rnd() * 3)], STONE, 0.1, [x0 + (x1 - x0) * a, h - 0.05, z0 + (z1 - z0) * a]); }      // (bricks on edge along the top)
    row(x0, z0, x1, z1, t / 2 + 0.02, h); if (pier) for (let s = 0; s <= L + 0.01; s += pier) { const a = Math.min(1, s / L), x = x0 + (x1 - x0) * a, z = z0 + (z1 - z0) * a; sh.TB('brick', 0.44, h + 0.12, 0.44, x, (h + 0.12) / 2, z); S(bev(0.52, 0.08, 0.52, 0.02), 0xb8b0a4, STONE, 0.12, [x, h + 0.16, z]); blk(x - 0.23, z - 0.23, x + 0.23, z + 0.23, h + 0.2); } };
  // black close-board fence between concrete posts (a gravel board at the foot)
  const fence = (x0, z0, x1, z1, h = 1.55, post = 0xb4aea2, c = 0x1b1c1e, pw = 2.0) => { const L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), n = Math.max(1, Math.round(L / pw)), at = (s) => [x0 + (x1 - x0) * s / L, z0 + (z1 - z0) * s / L];
    for (let i = 0; i <= n; i++) { const [x, z] = at(L * i / n); S(bev(0.11, h + 0.14, 0.11, 0.012), post, STONE, 0.1, [x, (h + 0.14) / 2, z], [0, ry, 0]); } for (let i = 0; i < n; i++) { const [x, z] = at(L * (i + 0.5) / n); B(L / n - 0.1, 0.16, 0.05, x, 0.1, z, post, ry); }
    for (let s = 0.05; s < L; s += 0.118) { if (Math.abs((s / (L / n)) % 1) * L / n < 0.05) continue; const [x, z] = at(s), q = (s * 7.3 % 1); const g = new THREE.BoxGeometry(0.128, h - 0.2 + q * 0.012, 0.018); g.rotateX(0.03 * (Math.floor(s / 0.118) % 2 ? 1 : -1)); g.rotateY(ry); g.translate(x, 0.18 + (h - 0.2) / 2, z); P(g, q < 0.3 ? 0x202123 : q > 0.8 ? 0x252628 : c); }
    for (const y of [0.45, h - 0.25]) { const [x, z] = at(L / 2); B(L, 0.07, 0.05, x, y, z, 0x18191a, ry); } row(x0, z0, x1, z1, 0.08, h); };
  const mesh = (x0, z0, x1, z1, h = 1.8) => { const L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), n = Math.round(L / 2.4), G = 0x2c6a50; for (let i = 0; i <= n; i++) { const a = i / n; B(0.06, h, 0.06, x0 + (x1 - x0) * a, h / 2, z0 + (z1 - z0) * a, 0x24563f, ry); } const g = new THREE.PlaneGeometry(L, h - 0.1), m = new THREE.Mesh(g, meshM || (meshM = new THREE.MeshLambertMaterial({ map: canvasTex(64, 64, (c, w, q) => { c.clearRect(0, 0, w, q); c.fillStyle = 'rgba(44,110,80,0.55)'; c.fillRect(0, 0, w, q); c.fillStyle = '#2c6a50'; for (let i = 0; i < 64; i += 8) { c.fillRect(i, 0, 2, q); c.fillRect(0, i, w, 2); } }), transparent: true, side: THREE.DoubleSide, depthWrite: false }))); const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * L / 0.5, u.getY(i) * h / 0.5); m.material.map.wrapS = m.material.map.wrapT = THREE.RepeatWrapping; m.rotation.y = ry; m.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); scene.add(m); void G; row(x0, z0, x1, z1, 0.06, h); }; let meshM = null;
  // next door's side: close-board past their building, a low brick wall with a black rail on it from there to the road
  fence(26.15, -2.9, 26.15, -33.2); wall(26.15, -33.4, 26.15, -57.2, 0.62); { const x = 26.15; for (let z = -33.8; z > -57; z -= 2.3) { S(bev(0.07, 0.62, 0.07, 0.01), 0x17181a, PAINT, 0.35, [x, 0.9, z]); } for (const y of [0.86, 1.14]) B(0.05, 0.07, 23.4, x, y, -45.5, 0x17181a); blk(x - 0.1, -57.2, x + 0.1, -33.4, 1.2); }
  // along the open yard at the back of next door's: black bollards with red bands, and the low hedge down to the far corner
  for (let z = -2.2; z < 6.6; z += 1.1) { S(turned([[0.075, 0], [0.075, 0.9], [0.06, 0.96], [0.03, 0.985], [0, 0.99]], 14), 0x17181a, PAINT, 0.4, [26.72, 0, z]); for (const y of [0.66, 0.84]) S(new THREE.CylinderGeometry(0.078, 0.078, 0.08, 14), 0xc22a2a, PAINT, 0.5, [26.72, y, z]); } row(26.72, -2.7, 26.72, 6.9, 0.1, 1.0);
  leafyHedge(k, 26.9, 6.5, 35.2, 7.15, 0.7, { greens: WILD, core: 0x3c4a26 }); row(35.3, 7.1, 35.3, 20.5, 0.1, 1.5); mesh(26.2, 20.55, 35.3, 20.55);
  // the far end: the fence from the pub's corner, the pumping station's box with its green doors, the red bins
  fence(9.3, 15.98, 17.6, 16.82, 1.7); fence(17.6, 16.82, 20.5, 17.3, 1.7); fence(20.6, 17.4, 20.6, 20.5, 1.7); { const x = 18.9, z = 18.7; sh.TB('red', 2.1, 2.75, 1.7, x, 1.375, z); S(bev(2.5, 0.16, 2.1, 0.03), 0xa8a298, STONE, 0.1, [x, 2.83, z]); for (const s of [-0.36, 0.36]) { S(bev(0.7, 2.45, 0.04, 0.008), 0x2f6b46, PAINT, 0.4, [x + s, 1.3, z - 0.87]); for (let i = 0; i < 6; i++) S(bev(0.5, 0.02, 0.02, 0.004), 0x24543a, PAINT, 0.3, [x + s, 1.2 + i * 0.045, z - 0.9]); S(bev(0.03, 0.14, 0.04, 0.008), 0xb8bcc0, METAL, 0.6, [x + s * 0.16, 0.95, z - 0.91]); }
    k.label('PUMPING STATION\nDANGER OF DEATH\nKEEP OUT', 0.4, 0.34, [x + 0.36, 2.2, z - 0.9], [0, Math.PI, 0], { bg: '#ffd21a', fg: '#111', border: '#111', size: 60 }); k.label('PUMPING STATION\nNO PARKING\nIN FRONT OF THE GATE', 0.62, 0.46, [x - 0.1, 1.28, 16.94], [0, Math.PI - 0.16, 0], { bg: '#1f6fc0', fg: '#fff', border: '#fff', size: 56 }); }
  // a four-wheeled bin: a moulded rim, ribs down its sides, the lifting trunnions, a domed lid with its grips, castors on forks, the push bar
  const euro = (x, z, col, lid = 0x1a1a1a) => { S(bev(1.16, 1.0, 0.9, 0.05, 2), col, PAINT, 0.35, [x, 0.66, z]); S(bev(1.22, 0.06, 0.96, 0.02), col, PAINT, 0.4, [x, 1.18, z]);
    for (const sx of [-1, 1]) { for (const dz of [-0.25, 0, 0.25]) S(bev(0.025, 0.8, 0.06, 0.01), col, PAINT, 0.35, [x + sx * 0.59, 0.66, z + dz]); S(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12).rotateZ(Math.PI / 2), 0x6a6e74, METAL, 0.5, [x + sx * 0.635, 1.0, z]); }
    S(bev(1.22, 0.08, 0.98, 0.03, 2), lid, PAINT, 0.4, [x, 1.25, z + 0.02], [0.08, 0, 0]); for (const sx of [-0.35, 0.35]) S(bev(0.16, 0.03, 0.04, 0.012), lid, PAINT, 0.35, [x + sx, 1.25, z - 0.48], [0.08, 0, 0]);
    for (const sx of [-0.45, 0.45]) for (const sz of [-0.33, 0.33]) { S(bev(0.08, 0.05, 0.08, 0.01), 0x2a2a2a, METAL, 0.5, [x + sx, 0.135, z + sz]); S(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14).rotateZ(Math.PI / 2), 0x1a1a1a, LEATHER, 0.3, [x + sx, 0.06, z + sz]); }
    S(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 8).rotateZ(Math.PI / 2), 0x9a9a9a, METAL, 0.6, [x, 1.0, z - 0.5]); blk(x - 0.65, z - 0.5, x + 0.65, z + 0.5, 1.3); };
  if (late()) await breath(); euro(21.6, 17.5, 0xb8282c, 0xa42226); euro(21.65, 18.75, 0xb8282c, 0xa42226); { S(turned([[0.2, 0], [0.24, 0.05], [0.28, 0.66], [0.3, 0.7], [0.27, 0.72], [0.2, 0.6]], 16), 0x1c1d20, PAINT, 0.35, [20.15, 0, 16.75]); blk(19.9, 16.5, 20.4, 17.0, 0.7); } euro(-28.2, -14.9 + 0.6, 0x2a2c2e); k.label('GENERAL WASTE', 0.5, 0.2, [21.6, 0.75, 17.03], [0, Math.PI, 0], { bg: '#f4f4f0', fg: '#b02026', border: null, size: 60 });

  // ---------------------------------------------------------------- the back of the pub: a black boarded store on the corner, then the smoking shelter, its front black boards with a strip of glass blocks and clear sheets over; the gate to the garden past it
  if (late()) await breath(); { const D = 0x26282c, X0 = 9.3, X1 = 12.9, Z0 = 8.24, Z1 = 11.3, Z2 = 13.9; sh.face('board', [[X1, 0, Z0], [X1, 0, Z1], [X1, 2.62, Z1], [X1, 2.62, Z0]], (q) => [q[2] / 1.2, q[1] / 1.2], [1, 0, 0]); sh.face('board', [[X0, 0, Z1], [X1, 0, Z1], [X1, 2.62, Z1], [X0, 2.62, Z1]], (q) => [q[0] / 1.2, q[1] / 1.2], [0, 0, 1]); sh.face('board', [[10.8, 0, Z0], [X1, 0, Z0], [X1, 2.62, Z0], [10.8, 2.62, Z0]], (q) => [q[0] / 1.2, q[1] / 1.2], [0, 0, -1]);
    sh.flat([[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]], 2.72, { edges: [0, 1, 2], band: 0x8f9296 }); B(0.07, 2.62, 0.07, X1, 1.31, Z1, 0x141517); B(0.07, 2.62, 0.07, X1, 1.31, Z0, 0x141517); k.colliders.push({ min: new THREE.Vector3(X0, 0, Z0), max: new THREE.Vector3(X1, 2.8, Z1) }); blk(X0, Z0, X1, Z1, 2.8);
    // the shelter: posts, a flat roof, the front closed in, its far end open
    for (const [x, z] of [[X0 + 0.25, Z1 + 0.05], [X1 - 0.05, Z1 + 0.05], [X1 - 0.05, (Z1 + Z2) / 2], [X1 - 0.05, Z2], [X0 + 0.25, Z2]]) { S(bev(0.09, 2.5, 0.09, 0.01), D, WOOD, 0.2, [x, 1.25, z]); blk(x - 0.06, z - 0.06, x + 0.06, z + 0.06, 2.5); } B(X1 - X0 + 0.3, 0.1, Z2 - Z1 + 0.3, (X0 + X1) / 2, 2.55, (Z1 + Z2) / 2 + 0.1, D); B(0.05, 0.16, Z2 - Z1 + 0.35, X1 + 0.16, 2.57, (Z1 + Z2) / 2 + 0.1, 0x3a3c40); k.colliders.push({ min: new THREE.Vector3(X0, 2.5, Z1), max: new THREE.Vector3(X1 + 0.15, 2.7, Z2 + 0.2) });
    sh.face('board', [[X1 - 0.02, 0, Z1], [X1 - 0.02, 0, Z2], [X1 - 0.02, 1.12, Z2], [X1 - 0.02, 1.12, Z1]], (q) => [q[2] / 1.2, q[1] / 1.2], [1, 0, 0]); blk(X1 - 0.07, Z1, X1, Z2, 2.4); for (const y of [1.14, 1.76, 2.42]) B(0.06, 0.05, Z2 - Z1, X1 - 0.03, y, (Z1 + Z2) / 2, D);
    { const clear = new THREE.MeshLambertMaterial({ color: 0xcfe0e8, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }), m = new THREE.Mesh(new THREE.PlaneGeometry(Z2 - Z1, 0.62), clear); m.position.set(X1 - 0.03, 2.09, (Z1 + Z2) / 2); m.rotation.y = Math.PI / 2; scene.add(m); }
    for (const z0 of [Z1 + 0.12, (Z1 + Z2) / 2 + 0.08]) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) S(bev(0.06, 0.182, 0.182, 0.014), (i * 5 + j * 3 + Math.round(z0)) % 7 === 0 ? 0x2f5f9c : (i * 3 + j * 4) % 5 === 0 ? 0x7f9cb8 : 0xb9c4c6, GLAZE, 0.9, [X1 - 0.03, 1.26 + j * 0.19, z0 + 0.1 + i * 0.19]);
    for (const [w, d, x, z] of [[2.6, 0.4, 11.1, Z1 + 0.32], [0.4, 1.9, X1 - 0.35, 12.85]]) { S(bev(w, 0.05, d, 0.012), 0x5a4030, WOOD, 0.3, [x, 0.46, z]); for (const s of [-1, 1]) S(bev(w > d ? 0.08 : 0.34, 0.44, w > d ? 0.34 : 0.08, 0.01), 0x3a2c22, WOOD, 0.25, [x + (w > d ? s * (w / 2 - 0.2) : 0), 0.22, z + (w > d ? 0 : s * (d / 2 - 0.2))]); blk(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0.5); }
    S(bev(0.1, 0.3, 0.2, 0.02), 0x9aa0a6, METAL, 0.6, [9.62, 1.3, 12.6]); S(bev(0.02, 0.02, 0.12, 0.004), 0x1a1a1a, METAL, 0.4, [9.675, 1.4, 12.6]); k.label('SMOKING AREA\nMIND YOUR HEAD, EWAN', 0.9, 0.3, [X1 + 0.03, 0.72, 12.6], [0, Math.PI / 2, 0], { bg: '#f4f4f0', fg: '#333', border: null, size: 60 }); S(bev(0.6, 0.05, 0.1, 0.01), 0xf4f2e6, GLAZE, 0.8, [11.1, 2.47, 12.6]); k.halo(11.1, 2.4, 12.6, 0.9, 0xfff0cc);
    // the gate to the garden: black slats on rails, its latch, a grey lamp post by it
    for (let i = 0; i < 15; i++) B(0.022, 1.78, 0.1, 9.34, 0.97, 14.08 + i * 0.128, i % 4 ? 0x1c1d1f : 0x242528); for (const y of [0.35, 1.0, 1.65]) B(0.05, 0.08, 1.86, 9.37, y, 14.98, 0x17181a); S(bev(0.03, 0.05, 0.2, 0.006), 0x9a9ea4, METAL, 0.6, [9.41, 1.12, 14.3]); blk(9.28, 14.0, 9.42, 15.95, 1.9); S(turned([[0.09, 0], [0.09, 0.7], [0.05, 0.8], [0.04, 3.6], [0.05, 3.65]], 12), 0x8a8f94, METAL, 0.5, [9.75, 0, 15.6]); blk(9.65, 15.5, 9.85, 15.7, 3.6); k.label('BEER GARDEN\nTHROUGH THE PUB, PLEASE', 0.8, 0.3, [9.415, 1.42, 15.05], [0, Math.PI / 2, 0], { bg: '#1b3a2a', fg: '#f0ece2', border: null, size: 60 }); }
  // (a bike rack by it: four hoops, and somebody's old bike locked to one)
  for (let i = 0; i < 4; i++) { const z = 11.6 + i * 0.66, g = new THREE.TorusGeometry(0.2, 0.016, 8, 16, Math.PI); S(g, 0x9aa0a6, METAL, 0.65, [13.3, 0.34, z]); for (const s of [-0.2, 0.2]) S(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), 0x9aa0a6, METAL, 0.65, [13.3 + s, 0.17, z]); } blk(12.95, 11.5, 14.0, 13.7, 0.85);
  { const z = 12.36, x = 13.5, R = 0.33, K = 0x1f4a8a, rod = (p, q, r, c, kd = PAINT) => { const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q), d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); S(g, c, kd, 0.5, a.add(b).multiplyScalar(0.5).toArray()); };
    for (const s of [-0.52, 0.52]) { S(new THREE.TorusGeometry(R, 0.022, 7, 26), 0x141414, LEATHER, 0.25, [x + s, R + 0.02, z]); S(new THREE.TorusGeometry(R - 0.03, 0.008, 5, 26), 0xb8bcc0, METAL, 0.7, [x + s, R + 0.02, z]); for (let i = 0; i < 9; i++) { const a = i * Math.PI / 9; rod([x + s - Math.cos(a) * (R - 0.03), R + 0.02 - Math.sin(a) * (R - 0.03), z], [x + s + Math.cos(a) * (R - 0.03), R + 0.02 + Math.sin(a) * (R - 0.03), z], 0.002, 0xc8ccd0, METAL); } }
    const bb = [x - 0.08, 0.3, z], st = [x - 0.2, 0.82, z], hd = [x + 0.36, 0.84, z], rr = [x - 0.52, 0.35, z], ff = [x + 0.52, 0.35, z]; for (const [p, q] of [[bb, st], [st, hd], [bb, hd], [bb, rr], [rr, st], [hd, ff]]) rod(p, q, 0.014, K); S(bev(0.24, 0.05, 0.13, 0.02), 0x1a1a1a, LEATHER, 0.3, [x - 0.22, 0.9, z]); rod([x + 0.36, 0.84, z], [x + 0.34, 0.98, z], 0.012, 0x2a2a2a, METAL); rod([x + 0.34, 0.98, z - 0.28], [x + 0.34, 0.98, z + 0.28], 0.011, 0x2a2a2a, METAL); S(new THREE.TorusGeometry(0.085, 0.008, 6, 20), 0x8a8e92, METAL, 0.6, [x - 0.08, 0.3, z + 0.05]); }

  // ---------------------------------------------------------------- lamp posts: cast base, tapering red column with collars, an arm on a curved brace, a shallow head over its lit glass
  if (late()) await breath(); const lamp = (x, z, ry = 0, col = 0xa83230) => { const ax = Math.sin(ry), az = Math.cos(ry), at = (d, y) => [x + ax * d, y, z + az * d], R0 = [0, ry, 0];
    S(turned([[0.13, 0], [0.13, 0.03], [0.085, 0.045], [0.08, 0.3], [0.062, 0.34]], 16), col, METAL, 0.45, [x, 0, z]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; S(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6), 0x2a2a2a, METAL, 0.5, [x + Math.cos(a) * 0.108, 0.04, z + Math.sin(a) * 0.108]); }
    S(new THREE.CylinderGeometry(0.048, 0.056, 2.95, 14), col, METAL, 0.5, [x, 1.78, z]); for (const [y, r] of [[0.35, 0.062], [3.2, 0.052]]) S(new THREE.TorusGeometry(r, 0.012, 6, 18).rotateX(Math.PI / 2), col, METAL, 0.55, [x, y, z]);
    S(bev(0.07, 0.2, 0.07, 0.01), 0x1c1e22, METAL, 0.4, at(0, 3.3), R0); S(bev(0.3, 0.22, 0.11, 0.025, 2), 0x1c1e22, METAL, 0.45, at(0.09, 3.42), [0.75, ry, 0]); { const g = bev(0.25, 0.17, 0.02, 0.008); g.rotateX(0.75); g.translate(0, 3.376, 0.146); g.rotateY(ry); g.translate(x, 0, z); k.parts.push(tag(part(g, 0xfff4d0), GLAZE, 0.9)); }      // (a floodlight on a bracket, tipped down)
    k.halo(x + ax * 0.22, 3.33, z + az * 0.22, 0.9, 0xfff0c0); blk(x - 0.12, z - 0.12, x + 0.12, z + 0.12, 3.5); };
  lamp(14.3, -23.75, Math.PI / 2 + 0.6); lamp(25.75, -14.75, -Math.PI / 2); lamp(25.75, -38.45, -Math.PI / 2); lamp(26.35, 7.35, -Math.PI * 0.6); lamp(20.95, 16.75, -Math.PI * 0.9); lamp(15.35, -44.6, Math.PI / 2 - 0.4); lamp(-16.1, -18.0, 0); lamp(-32.6, -48.6, Math.PI / 2);

  // ---------------------------------------------------------------- planting: the sleeper bed by the drive, the conifer's, the planters under the hotel's windows, the hedge along the road
  if (late()) await breath(); const sleeper = (x0, z0, x1, z1, n = 2) => { const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = Math.hypot(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) { const m = Math.max(1, Math.round(L / 2.4)); for (let j = 0; j < m; j++) { const a = (j + 0.5) / m; S(bev(X ? L / m - 0.012 : 0.2, 0.17, X ? 0.2 : L / m - 0.012, 0.014), (i + j) % 2 ? 0x1b1b1c : 0x202021, WOOD, 0.15, [x0 + (x1 - x0) * a, 0.085 + i * 0.172, z0 + (z1 - z0) * a]); } } };
  const soil = (x0, z0, x1, z1, y = 0.3) => { B(x1 - x0, y, z1 - z0, (x0 + x1) / 2, y / 2, (z0 + z1) / 2, 0x4a3828); for (let i = 0; i < (x1 - x0) * (z1 - z0) * 9; i++) { const s = 0.03 + rnd() * 0.05, g = new THREE.IcosahedronGeometry(s, 0); g.scale(1.4, 0.5, 1); g.translate(x0 + rnd() * (x1 - x0), y + 0.005, z0 + rnd() * (z1 - z0)); P(g, [0x5a432e, 0x6b5238, 0x3c2c1e, 0x7a6248][i % 4]); } };
  // New Zealand flax: a fan of stiff blades, green going to bronze, some bent over
  const flax = (x, z, y, s = 1, n = 54) => { for (let i = 0; i < n; i++) { const L = (1.0 + rnd() * 0.75) * s, w = 0.032 * s, a = rnd() * Math.PI * 2, lean = 0.1 + Math.pow(rnd(), 1.5) * 0.85, pos = [], N = 5, q = (t) => { const b = lean * (0.35 + 0.9 * t), r = Math.sin(b) * L * t, h = Math.cos(b * 0.9) * L * t; return [r, h]; };
      for (let j = 0; j < N; j++) { const t0 = j / N, t1 = (j + 1) / N, [r0, h0] = q(t0), [r1, h1] = q(t1), w0 = w * (1 - Math.pow(t0, 3)), w1 = w * (1 - Math.pow(t1, 3)); pos.push(r0, h0, -w0, r0, h0, w0, r1, h1, w1, r0, h0, -w0, r1, h1, w1, r1, h1, -w1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const b = g.clone(); { const p = b.attributes.position.array, nn = b.attributes.normal.array; for (let j = 0; j < p.length; j += 9) for (let c = 0; c < 3; c++) { const u = p[j + 3 + c]; p[j + 3 + c] = p[j + 6 + c]; p[j + 6 + c] = u; } for (let j = 0; j < nn.length; j++) nn[j] = -nn[j]; }
      const both = mergeGeometries([g, b]); both.rotateY(a); both.translate(x + Math.cos(a) * 0.06, y, z - Math.sin(a) * 0.06); P(both, [0x5d6b34, 0x6f7a3c, 0x7c6a38, 0x8a5f3a, 0x4f6230][Math.floor(rnd() * 5)]); } };
  { const x0 = 13.55, x1 = 15.15, z0 = -33.2, z1 = -23.45; sleeper(x1 - 0.1, z0, x1 - 0.1, z1); sleeper(x0, z1 - 0.1, x1 - 0.2, z1 - 0.1); sleeper(x0, z0 + 0.1, x1 - 0.2, z0 + 0.1); sleeper(x0 + 0.1, z0 + 0.2, x0 + 0.1, HS - 0.2); sleeper(x0 + 0.1, HS + 0.1, x0 + 0.1, z1 - 0.2); soil(x0 + 0.2, z0 + 0.2, x1 - 0.2, z1 - 0.2); blk(x0, z0, x1, z1, 0.5);
    leafyBall(k, 14.35, 1.02, -24.75, 0.82, { n: 240, r: 0.11, greens: BOX }); flax(14.3, -26.9, 0.28, 1.35, 90); leafyBall(k, 14.45, 0.6, -28.5, 0.45, { n: 80, r: 0.1, greens: WILD }); leafyBall(k, 14.4, 0.6, -30.1, 0.42, { n: 70, r: 0.11 }); for (const [a, b, r] of [[14.1, -31.3, 0.5], [14.6, -31.9, 0.46], [14.2, -32.5, 0.42]]) leafyBall(k, a, 0.42, b, r, { n: 80, r: 0.1, core: 0 }); for (const [a, b] of [[14.0, -24.1], [14.7, -27.6], [13.95, -29.5]]) leafyBall(k, a, 0.45, b, 0.3, { n: 40, r: 0.09, core: 0 });
    wall(7.45, HS - 0.03, 13.5, HS - 0.03, 0.72); sh.TB('brick', 0.44, 0.62, 0.44, 13.3, 0.31, -33.0); blk(13.05, -33.25, 13.55, -32.75, 0.65); { S(turned([[0.08, 0], [0.08, 0.85], [0.06, 0.9], [0, 0.92]], 12), 0x141516, PAINT, 0.4, [7.75, 0, HS - 0.45]); blk(7.65, HS - 0.55, 7.85, HS - 0.35, 0.95); } }
  // the conifer, in its brick bed at the corner of the front block: a tall dark one, skirts to the ground
  const conifer = (x, z, H = 8.4, R = 1.95, y0 = 0.3) => { k.cyl(0.05, 0.19, H * 0.96, x, y0 + H * 0.48, z, 0x4c4036, 8); const NE = [0x44543c, 0x3b4a36, 0x506044, 0x344230], pos = [], cols = [], C = new THREE.Color();
    const leaf = (p, q, w, c) => { const d = new THREE.Vector3().subVectors(q, p), s = new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(w), m = p.clone().lerp(q, 0.42), a = m.clone().add(s), b = m.clone().sub(s); a.y -= w * 0.5; b.y -= w * 0.5; C.set(c); for (const t of [[p, a, q], [p, q, b], [p, q, a], [p, b, q]]) for (const v of t) { pos.push(v.x, v.y, v.z); cols.push(C.r, C.g, C.b); } };
    for (let t = 0.07; t < 0.985; t += 0.034 + 0.022 * (1 - t)) { const r = R * Math.pow(1 - t, 0.72) * (0.62 + rnd() * 0.5), n = Math.max(4, Math.round(4 + r * 3.4)), a0 = rnd() * 6; for (let i = 0; i < n; i++) { const a = a0 + i * 2 * Math.PI / n + (rnd() - 0.5) * 0.5, L = r * (0.66 + rnd() * 0.5), y = y0 + H * t + (rnd() - 0.5) * 0.2, N = Math.max(3, Math.round(L * 5)), at = (u) => new THREE.Vector3(x + Math.cos(a) * L * u, y + L * (0.16 * u - 0.5 * u * u), z + Math.sin(a) * L * u);      // (a limb: up a little as it leaves the trunk, over, and down at its tip)
        for (let q = 1; q <= N; q++) { const u = q / N, p = at(u * 0.94), f = 0.3 * (1.15 - u * 0.5) + 0.1, c = NE[Math.floor(rnd() * 4)]; for (const s of [-1, 1]) { const b = a + s * (0.95 - 0.3 * u) + (rnd() - 0.5) * 0.3, e = new THREE.Vector3(p.x + Math.cos(b) * f, p.y - f * (0.34 + rnd() * 0.3), p.z + Math.sin(b) * f); leaf(p, e, 0.085, c); } if (q === N) leaf(p, at(1.12), 0.09, c); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'outside: conifer'; m.castShadow = true; scene.add(m); (k.foliage = k.foliage || []).push([x - R, z - R, x + R, z + R]); };
  if (late()) await breath(); wall(6.6, -46.0, 11.3, -46.0, 0.55); wall(11.3, -46.0, 11.3, -48.7, 0.55); wall(6.6, -46.0, 6.6, -52.6, 0.55); soil(6.8, -52.2, 11.1, -46.15, 0.3); conifer(8.9, -48.1); blk(6.6, -50.4, 11.3, -46.0, 2.5); leafyBall(k, 7.5, 0.75, -51.0, 0.6, { n: 80, r: 0.13 });
  if (late()) await breath(); for (const [x0, x1] of [[-1.2, 3.4], [-26.8, -16.2], [-8.0, -5.2]]) { const z = HN - 0.5; sh.TB('brick', x1 - x0, 0.48, 0.7, (x0 + x1) / 2, 0.24, z); B(x1 - x0 + 0.06, 0.05, 0.76, (x0 + x1) / 2, 0.5, z, 0xb0785a); soil(x0 + 0.12, z - 0.24, x1 - 0.12, z + 0.24, 0.54); blk(x0, z - 0.38, x1, z + 0.38, 0.6); for (let x = x0 + 0.5; x < x1 - 0.3; x += 1.25) if (Math.round(x * 3) % 3) leafyBall(k, x, 0.7, z, 0.27, { n: 34, r: 0.09, core: 0 }); else flax(x, z, 0.52, 0.55, 26); }
  // (the front hedge: clipped once, grown out since; a few dark red ones in it, as theirs has)
  if (late()) await breath(); leafyHedge(k, -33.0, -55.6, -20.4, -54.2, 1.9, { step: 0.34, r: 0.25, greens: HEDGE, core: 0x34452a }); if (late()) await breath(); leafyHedge(k, -20.5, -55.7, -8.6, -54.3, 1.75, { step: 0.34, r: 0.25, greens: PURPLE, core: 0x3a222a }); if (late()) await breath(); leafyHedge(k, -8.7, -55.6, 1.6, -54.2, 1.85, { step: 0.34, r: 0.25, greens: HEDGE, core: 0x34452a }); wall(-33.1, -56.9, 0.6, -56.9, 0.5);
  if (late()) await breath(); for (const [x, z, r, h, g] of [[23.2, -52.2, 1.15, 1.5, PURPLE], [24.9, -51.8, 0.95, 1.2, PURPLE], [22.8, -54.0, 0.95, 1.0, WILD], [24.6, -53.9, 1.1, 1.3, HEDGE], [23.3, -55.5, 0.8, 0.85, HEDGE], [25.1, -55.5, 0.85, 1.0, BOX]]) leafyBall(k, x, h, z, r, { n: 140, r: 0.17, greens: g }); blk(21.9, -56.3, 26, -51.2, 2); soil(21.9, -56.3, 26, -51.0, 0.14); wall(21.8, -56.4, 26.1, -56.4, 0.5);
  fence(-35.45, -8.8, -35.45, -30.8, 1.7); leafyHedge(k, -35.1, -9.5, -29.9, -8.9, 1.1, { greens: HEDGE, core: 0x34452a });
  // (behind the signs at the corner: the hedge theirs stand in, and a brick bed under it)
  if (late()) await breath(); leafyHedge(k, 2.6, -53.4, 6.5, -52.5, 1.35, { step: 0.3, r: 0.22, greens: HEDGE, core: 0x34452a });

  // ---------------------------------------------------------------- along the pub's front in the second yard: the black railing by the door
  { const z = -17.35, K = 0x17181a; for (const [x0, x1] of [[2.5, -1.2], [-5.4, -9.8]]) { const L = Math.abs(x1 - x0), n = Math.round(L / 1.2); for (let i = 0; i <= n; i++) S(bev(0.045, 1.05, 0.045, 0.006), K, PAINT, 0.4, [x0 + (x1 - x0) * i / n, 0.52, z]); for (const y of [0.16, 1.02]) B(L, 0.04, 0.04, (x0 + x1) / 2, y, z, K); for (let i = 0; i < n; i++) for (const s of [1, -1]) { const g = new THREE.BoxGeometry(Math.hypot(L / n, 0.84), 0.025, 0.025); g.rotateZ(s * Math.atan2(0.84, L / n)); g.translate(x0 + (x1 - x0) * (i + 0.5) / n, 0.59, z + s * 0.014); P(g, K); } blk(x0, z - 0.05, x1, z + 0.05, 1.05); } }

  // ---------------------------------------------------------------- the signs by the road, along the slant of the corner so you read them as you turn in
  if (late()) await breath(); { const ry = Math.atan2(0.66, -0.75), DK = 0x1c1b1b, ux = Math.cos(ry), uz = -Math.sin(ry), nx = Math.sin(ry), nz = Math.cos(ry), at = (c, s, d) => [c[0] + ux * s + nx * d, c[1] + uz * s + nz * d];
    const bx = (w, h, d, c, s, y, dd, col, r = 0.015) => { const [x, z] = at(c, s, dd); S(bev(w, h, d, r), col, PAINT, 0.35, [x, y, z], [0, ry, 0]); }, face2 = (c, w, h, y, tex, text, o) => { for (const f of [1, -1]) { const [x, z] = at(c, 0, f * 0.066); k.label(text, w, h, [x, y, z], [0, f > 0 ? ry : ry + Math.PI, 0], tex ? { tex } : o); } };
    const maroon = canvasTex(512, 440, (g, w, h) => { g.fillStyle = '#741a2e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f0ece6'; g.lineWidth = 7; g.beginPath(); g.ellipse(w / 2, 82, 34, 56, 0.16, 0, 6.3); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 + 10, 20); g.quadraticCurveTo(w / 2 - 46, 82, w / 2 - 6, 142); g.stroke();
      g.fillStyle = '#f0ece6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 50px "Trebuchet MS", Arial, sans-serif'; g.fillText('The Oysterfleet Hotel', w / 2, 196); g.beginPath(); g.moveTo(96, 360); g.lineTo(96, 318); g.lineTo(128, 282); g.lineTo(206, 276); g.lineTo(226, 262); g.lineTo(310, 262); g.lineTo(330, 276); g.lineTo(392, 284); g.lineTo(418, 320); g.lineTo(418, 360); g.closePath(); g.fill(); g.fillStyle = '#741a2e'; for (let i = 0; i < 9; i++) g.fillRect(114 + i * 33, 330, 12, 14);
      g.fillStyle = '#f0ece6'; g.font = '400 21px "Trebuchet MS", Arial, sans-serif'; g.fillText('Hotel - Bar - Function Rooms - Restaurant - Weddings', w / 2, 402); });
    const light = canvasTex(512, 300, (g, w, h) => { g.fillStyle = '#741a2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0ece6'; g.beginPath(); g.moveTo(232, 108); g.lineTo(244, 42); g.lineTo(268, 42); g.lineTo(280, 108); g.closePath(); g.fill(); g.fillRect(240, 26, 32, 12); g.beginPath(); g.moveTo(238, 26); g.lineTo(256, 10); g.lineTo(274, 26); g.fill(); g.fillStyle = '#741a2e'; g.fillRect(238, 60, 36, 8); g.fillRect(235, 82, 42, 8); g.fillStyle = '#f0ece6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 66px "Trebuchet MS", Arial, sans-serif'; g.fillText('The Lighthouse', w / 2, 156); g.font = '400 36px "Trebuchet MS", Arial, sans-serif'; g.fillText('Restaurant', 388, 208); g.font = '400 30px "Trebuchet MS", Arial, sans-serif'; g.fillText('Fine Dining Cuisine', w / 2, 262); });
    const angela = canvasTex(768, 400, (g, w, h) => { g.fillStyle = '#101011'; g.fillRect(0, 0, w, h); const gd = g.createLinearGradient(0, 20, 0, 150); gd.addColorStop(0, '#f0cf7c'); gd.addColorStop(1, '#b98c34'); g.fillStyle = gd; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 124px Georgia, serif'; g.fillText("Angela's", w / 2, 86); g.fillStyle = '#e9e4d8'; g.font = '700 32px Georgia, serif'; g.fillText('S t e a k h o u s e   R e s t a u r a n t', w / 2, 182); g.strokeStyle = '#a88438'; g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, 276); g.quadraticCurveTo(w / 2 + s * 60, 240, w / 2 + s * 128, 220); g.quadraticCurveTo(w / 2 + s * 90, 272, w / 2 + s * 20, 300); g.stroke(); } g.fillStyle = '#e9e4d8'; g.font = '700 24px Georgia, serif'; g.fillText('Oysterfleet Hotel', w / 2, 366); });
    const cater = (what) => canvasTex(768, 330, (g, w, h) => { g.fillStyle = '#f3f2ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#4a4a4a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 46px "Trebuchet MS", Arial, sans-serif'; g.fillText('We cater for', w / 2, 58); g.fillStyle = '#1c1c1c'; what.forEach((t, i) => { let f = what.length > 1 ? 104 : 168; do { g.font = `italic 400 ${f}px "Snell Roundhand", "Savoye LET", "Brush Script MT", "Segoe Script", "Dancing Script", cursive`; f -= 4; } while (g.measureText(t).width > w - 70); g.fillText(t, w / 2, what.length > 1 ? 152 + i * 104 : 196); }); });
    const C = [4.9, -54.2]; for (const s of [-1.28, 1.28]) { bx(0.2, 5.6, 0.2, C, s, 2.8, 0, DK); const [x, z] = at(C, s, 0); blk(x - 0.14, z - 0.14, x + 0.14, z + 0.14, 5.6); } bx(3.5, 0.2, 0.24, C, 0, 5.62, 0, DK); bx(3.3, 0.16, 0.16, C, 0, 3.5, 0, DK);
    bx(2.2, 1.92, 0.1, C, 0, 4.52, 0, 0x4a1020); face2(C, 2.16, 1.86, 4.52, maroon); bx(1.9, 1.12, 0.1, C, 0, 2.86, 0, 0x4a1020); face2(C, 1.86, 1.09, 2.86, light); bx(2.9, 1.44, 0.1, C, 0, 1.52, 0.05, 0x101011); { const [x, z] = at(C, 0, 0.112); k.label('angela', 2.84, 1.4, [x, 1.52, z], [0, ry, 0], { tex: angela }); } if (late()) await breath();
    for (const s of [-0.8, 0.8]) for (const y of [3.45, 5.5]) { const [x, z] = at(C, s, 0); S(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), 0x8a8e92, METAL, 0.6, [x, y, z]); } row(...at(C, -1.5, 0), ...at(C, 1.5, 0), 0.12, 2.3); { const [x, z] = at(C, 0, 0.9); k.halo(x, 3.4, z, 1.5, 0xfff0c0); }
    const low = (c, w, h, tex) => { bx(w + 0.16, h + 0.1, 0.08, c, 0, 0.32 + h / 2, 0, DK); bx(w * 0.7, 0.1, 0.08, c, 0, 0.32 + h + 0.07, 0, DK, 0.03); for (const s of [-1, 1]) bx(0.1, h + 0.55, 0.1, c, s * (w / 2 + 0.1), (h + 0.55) / 2, 0, DK); const [x, z] = at(c, 0, 0.045); k.label('cater', w, h, [x, 0.32 + h / 2, z], [0, ry, 0], { tex }); const g = canvasTex; void g; row(...at(c, -w / 2 - 0.15, 0), ...at(c, w / 2 + 0.15, 0), 0.08, h + 0.5); };
    low([7.9, -51.75], 2.5, 1.05, cater(['Funerals'])); if (late()) await breath(); low([5.55, -54.75], 2.6, 1.15, cater(["Birthday's or", 'Anniversaries'])); if (late()) await breath();
    { const c = [2.55, -56.35]; for (const s of [-0.62, 0.62]) { bx(0.12, 2.0, 0.12, c, s, 1.0, 0, DK); const [x, z] = at(c, s, 0); S(turned([[0.075, 0], [0.075, 0.03], [0.04, 0.07], [0, 0.1]], 10), DK, PAINT, 0.4, [x, 2.0, z]); } bx(1.14, 1.4, 0.06, c, 0, 1.15, 0, 0x131313); for (const f of [1, -1]) { const [x, z] = at(c, 0, f * 0.036); k.label('The OYSTERFLEET\nVACANCIES\nCHEF\nBAR STAFF\nWAITRESS', 1.08, 1.34, [x, 1.15, z], [0, f > 0 ? ry : ry + Math.PI, 0], { bg: '#131313', fg: '#f0ece2', border: null, size: 70 }); } row(...at(c, -0.7, 0), ...at(c, 0.7, 0), 0.08, 2); } }
  // the ones in the car park: on posts, painted backs
  const postSign = (text, x, z, ry, w, h, y, o) => { S(new THREE.CylinderGeometry(0.035, 0.035, y + h / 2, 10), 0x6a6e74, METAL, 0.5, [x, (y + h / 2) / 2, z]); const m = k.label(text, w, h, [x + Math.sin(ry) * 0.05, y, z + Math.cos(ry) * 0.05], [0, ry, 0], { border: null, size: 50, ...o }), [bw, bh] = m.userData.size; k.box(bw + 0.03, bh + 0.03, 0.018, x + Math.sin(ry) * 0.038, y, z + Math.cos(ry) * 0.038, 0x3a3e44, { rot: [0, ry, 0] }); blk(x - 0.1, z - 0.1, x + 0.1, z + 0.1, y); };
  if (late()) await breath(); postSign('CUSTOMER PARKING · MAX 3 HOURS\nNO OVERNIGHT SLEEPING IN CARS (THIS MEANS YOU, RONNIE)', 25.8, -28.9, -Math.PI / 2, 1.1, 0.6, 1.85, { bg: '#ffffff', fg: '#1b3a2a', border: '#1b3a2a' });
  k.label('RESERVED\nLEWIS\n(STAFF)', 0.5, 0.5, [10.9, 1.55, -1.75], [0, Math.PI / 2, 0], { bg: '#1b3a2a', fg: '#ffffff', border: '#d4af37', size: 64 });
  for (const z of [-4.0, -2.85 - 0.0, 1.9, 6.6]) { void z; } for (const z of [6.5, 4.15, 1.8, -5.25]) { S(bev(0.14, 0.1, 1.7, 0.03), 0x17181a, LEATHER, 0.2, [11.55, 0.05, z]); for (const d of [-0.6, -0.2, 0.2, 0.6]) S(bev(0.145, 0.02, 0.16, 0.004), 0xe8c020, PAINT, 0.4, [11.55, 0.095, z + d]); }      // (rubber wheel stops)

  // ---------------------------------------------------------------- what's parked: one in most bays, a few empty, as you'd find it on a Sunday
  if (late()) await breath(); const KINDS = ['hatch', 'suv', 'hatch', 'saloon', 'mini', 'suv', 'estate', 'city', 'hatch', 'suv'], COLS = [0x1a1b1e, 0xe9e9e6, 0x8b9096, 0x3c4046, 0xb3b7bb, 0x1f2c4e, 0x8a1a22, 0xb3262b, 0xf0f0ee, 0x22283a, 0x15161a, 0x5b6066, 0xd8d8d4, 0x4a4d52], cars = [], LET = 'ABCDEFGHJKLMNPRSTUVWXY', L3 = () => [0, 0, 0].map(() => LET[Math.floor(rnd() * LET.length)]).join('');
  const put = (x, z, ry, o = {}) => cars.push({ x: x + (rnd() - 0.5) * 0.18, z: z + (rnd() - 0.5) * 0.3, ry: ry + (rnd() - 0.5) * 0.05, kind: KINDS[Math.floor(rnd() * KINDS.length)], col: COLS[Math.floor(rnd() * COLS.length)], plate: LET[Math.floor(rnd() * 20)] + LET[Math.floor(rnd() * 20)] + String(10 + Math.floor(rnd() * 14) + (rnd() < 0.5 ? 50 : 0)) + ' ' + L3(), ...o }), E = Math.PI / 2;
  const PZ = (i) => 7.7 - (i + 0.5) * T, FZ = (i) => -2.9 - (i + 0.5) * T;
  put(13.65, PZ(0), -E, { kind: 'estate', col: 0x15161a }); put(13.6, PZ(1), E, { kind: 'hatch', col: 0xf0f0ee }); put(13.5, PZ(2), -E, { kind: 'suv', col: 0x7e1a22 }); cars.push({ ...LEWIS_CAR, ry: -E, kind: 'hatch', col: 0xc8102e, plate: 'LE7 WIS', smashed: true }); put(13.75, PZ(5), E, { kind: 'suv', col: 0xeeeeea });      // (the pen's in the way of one: that bay's the one with Lewis's mess swept into it)
  for (const i of [0, 2, 3, 4, 6, 7, 8, 10, 11, 13, 14, 16, 19]) put(23.75, FZ(i), rnd() < 0.3 ? -E : E); put(24.1, 3.5, E, { kind: 'suv', col: 0xf0f0ee }); put(27.0, 10.05, 0, { col: 0x8a1a22 }); put(29.3, 10.05, Math.PI, { kind: 'saloon', col: 0x15161a }); put(31.6, 10.05, Math.PI); put(33.9, 10.05, 0, { kind: 'suv', col: 0x1a1b1e }); put(23.9, 18.2, Math.PI, { kind: 'van', col: 0xf0f0ee }); put(27.3, 18.3, 0, { kind: 'saloon', col: 0xf2f2f0 }); put(32.1, 18.5, 0, { kind: 'hatch', col: 0x8a1a22 }); put(14.9, 9.6, E, { kind: 'mini', col: 0xf0efe6 });
  put(12.1, -25.1, Math.PI, { kind: 'suv', col: 0x1c2742 }); for (const [x, o] of [[3.9, { kind: 'suv', col: 0x1c2742 }], [1.5, { kind: 'hatch', col: 0xf0f0ee }], [-0.9, { kind: 'suv', col: 0x15161a }], [-3.3, {}], [-5.7, { kind: 'estate', col: 0x3c4046 }], [-14.6, { kind: 'saloon' }]]) put(x, -25.1, rnd() < 0.7 ? 0 + Math.PI : 0, o);
  put(8.95, -30.3, 0, { kind: 'hatch', col: 0xe4e6e8 }); put(11.5, -40.0, E, { kind: 'van', col: 0xf2f2f0 }); put(-33.9, -17.6, 0); put(-29.1, -17.6, Math.PI, { kind: 'saloon', col: 0x1f2c4e }); for (const i of [1, 2, 4, 6, 9, 10, 12]) put(3.25 - (i + 0.5) * T, -51.5, rnd() < 0.4 ? 0 : Math.PI);
  const over = [{ x: -27, z: -68.9 + 2.5, ry: E, kind: 'hatch', col: 0x6a7a8a, plate: 'KE12 BAB' }, { x: 27, z: -66.4, ry: E, kind: 'estate', col: 0xd8c08a, plate: 'MU62 FTR' }, { x: 33.5, z: -66.4, ry: E, kind: 'saloon', col: 0x5a1a4a, plate: 'BU66 OFF' }, { x: -49, z: -66.4, ry: E, kind: 'suv', col: 0xe9e9e6, plate: 'PI23 ZZA' }, { x: 34.5, z: -4.6, ry: 0.5, kind: 'saloon', col: 0xb3b7bb, plate: 'HA11 LLO' }];      // (over the road)
  for (const c of cars) { const b = carBox(c); blk(b.x0, b.z0, b.x1, b.z1, b.h); k.colliders.push({ min: new THREE.Vector3(b.x0 + 0.05, 0, b.z0 + 0.05), max: new THREE.Vector3(b.x1 - 0.05, b.h * 0.94, b.z1 - 0.05) }); } const parked = await buildParkedCars(k, scene, cars.concat(over)); if (late()) await breath();
  for (const [x, z, ry, c] of [[15.9, 15.2, 1.3, 0x1c2c58], [12.3, 14.9, 1.0, 0x22305a]]) { await mobilityScooter(k, x, z, ry, c); blk(x - 0.4, z - 0.65, x + 0.4, z + 0.65, 1.1); }
  return { parked, lay, tex: { TAR, CONC }, fence, wall };
}

// one car, in detail: a rounded body in its paint (a hatch, a saloon, an estate or an SUV), the glasshouse with the
// pillars in the body colour, black trim, wheels with tyres and alloys, lights front and back, number plates (white
// front, yellow back), mirrors, door handles and shut lines, wipers. Lewis's: the passenger window put through (a hole
// with jagged edges of glass left in the frame), glass all over the floor and the seat, and a note taped over it
// every number plate on one picture (four across, eight down, each with a 4px edge drawn out from its own border so
// the smaller mips don't bleed the next plate in): one texture and one material for all the cars, not two each
const PL_W = 256, PL_H = 56, PL_PAD = 4, PL_COLS = 4, PL_ROWS = 8;
let PLATES = null;
function plateSlot(draw) {
  if (!PLATES || PLATES.n >= PL_COLS * PL_ROWS) {      // (kept: only while the car park's being built)
    const c = document.createElement('canvas'); c.width = PL_COLS * (PL_W + 2 * PL_PAD); c.height = PL_ROWS * (PL_H + 2 * PL_PAD);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const A = PLATES = { c, g: c.getContext('2d'), t, mat: new THREE.MeshLambertMaterial({ map: t }), n: 0 };
    atFinish(() => { if (PLATES === A) PLATES = null; });      // (one picture per level build: then only the texture holds the canvas, so it can go once it's on the chip)
  }
  const one = document.createElement('canvas'); one.width = PL_W; one.height = PL_H; draw(one.getContext('2d'), PL_W, PL_H);
  const n = PLATES.n++, cw = PL_W + 2 * PL_PAD, ch = PL_H + 2 * PL_PAD, x = (n % PL_COLS) * cw + PL_PAD, y = Math.floor(n / PL_COLS) * ch + PL_PAD, g = PLATES.g, P = PL_PAD;
  g.drawImage(one, 0, 0, 1, PL_H, x - P, y, P, PL_H); g.drawImage(one, PL_W - 1, 0, 1, PL_H, x + PL_W, y, P, PL_H);   // the edges, drawn out
  g.drawImage(one, 0, 0, PL_W, 1, x - P, y - P, PL_W + 2 * P, P); g.drawImage(one, 0, PL_H - 1, PL_W, 1, x - P, y + PL_H, PL_W + 2 * P, P);
  g.drawImage(one, x, y); PLATES.t.needsUpdate = true;
  const geo = new THREE.PlaneGeometry(0.52, 0.115), uv = geo.attributes.uv, W2 = PLATES.c.width, H2 = PLATES.c.height;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * PL_W) / W2, 1 - (y + (1 - uv.getY(i)) * PL_H) / H2);
  return geo;
}

// the wheelchair painted in a disabled bay (the access symbol), in one colour on see-through: k.label's tex
const _wc = new Map();
export function wheelchairTex(col) {
  if (!_wc.has(col) || canvasGone(_wc.get(col))) _wc.set(col, canvasTex(256, 256, (g, w) => { const u = w / 256; g.clearRect(0, 0, w, w); g.strokeStyle = g.fillStyle = col; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 20 * u;
    g.beginPath(); g.arc(122 * u, 38 * u, 19 * u, 0, Math.PI * 2); g.fill();      // head
    g.beginPath(); g.moveTo(116 * u, 74 * u); g.lineTo(112 * u, 150 * u); g.lineTo(170 * u, 150 * u); g.lineTo(196 * u, 214 * u); g.lineTo(222 * u, 204 * u); g.stroke();      // back, seat, shin, foot
    g.beginPath(); g.moveTo(114 * u, 104 * u); g.lineTo(166 * u, 104 * u); g.stroke();      // arm
    g.lineWidth = 18 * u; g.beginPath(); g.arc(110 * u, 170 * u, 62 * u, -0.25 * Math.PI, 1.3 * Math.PI); g.stroke(); }));      // the wheel, open at the top where the body is
  return _wc.get(col);
}
export function car(k, scene, { x, z, ry = 0, col, kind = 'hatch', plate = 'AB12 CDE', smashed = false, far = false }, P) {      // (far: only ever seen from 6m or more off, e.g. Lidl's car park through its windows: the finest bits, the tyres' tread and the wheel nuts, left off; opt-in)
  const M = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1));
  const L = kind === 'suv' ? 4.5 : kind === 'hatch' ? 3.95 : 4.6, W = kind === 'suv' ? 1.86 : 1.76, ride = kind === 'suv' ? 0.42 : 0.3, bodyH = kind === 'suv' ? 0.78 : 0.62;
  const cabL = kind === 'saloon' ? 2.2 : kind === 'hatch' ? 2.15 : 2.6, cabZ = kind === 'saloon' ? -0.15 : kind === 'hatch' ? -0.35 : -0.45, cabH = kind === 'suv' ? 0.7 : 0.58;
  // every part says what it's made of (surface.js): gloss car paint, tinted glass, rubber, chrome and alloy, plastic trim
  const TG = k.parts ? (kd, gl) => tag(k.parts[k.parts.length - 1], kd, gl) : () => {};      // (only the pub's merge takes it: the shop and Lewis's street build their cars their own way)
  const b = (geo, c, lx, ly, lz, kd = null, gl = null) => { geo.translate(lx, ly, lz); P(geo, c, M); if (kd !== null) TG(kd, gl); };
  const box = (w, h, d, lx, ly, lz, c, kd = PAINT, gl = 0.3) => b(new THREE.BoxGeometry(w, h, d), c, lx, ly, lz, kd, gl);
  const bb = (w, h, d, r, lx, ly, lz, c, kd, gl, g0 = null) => { const g = bev(w, h, d, r, far ? 1 : 2); if (g0) g0(g); b(g, c, lx, ly, lz, kd, gl); };
  // the cabin's shape: the screen raked back, the back glass forward and the sides leaning in (tumblehome) above the
  // waist; applied to the cabin and everything on it so the glass sits on it (Lewis's smashed car keeps its old upright
  // cabin: the hole and the note are fitted to it)
  const ybot = ride + bodyH - 0.04, KF = smashed ? 0 : Math.tan(0.55), KR = smashed ? 0 : Math.tan(0.5), TH = smashed ? 0 : 0.12;
  const cab = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.max(0, p.getY(i) - ybot); if (!h) continue; const z = p.getZ(i) - cabZ, f = z / (cabL / 2);
    p.setZ(i, p.getZ(i) - (z > 0 ? KF : KR) * h * f); p.setX(i, p.getX(i) * (1 - TH * h / cabH)); } g.computeBoundingBox(); return g; };
  const bc = (g, c, kd, gl) => { const gg = cab(g); P(gg, c, M); TG(kd, gl); };
  // the body: the bonnet falling to the nose, the boot lid dropping a little, the flanks pulled in at the top
  { const g = new RoundedBoxGeometry(W, bodyH, L, 3, 0.16), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); if (y <= 0) continue; const t = y / (bodyH / 2), nose = Math.max(0, (z - (L / 2 - 1.0)) / 1.0), tail = Math.max(0, (-z - (L / 2 - 0.45)) / 0.45);
      p.setY(i, y - t * (0.09 * nose ** 1.6 + 0.03 * tail)); p.setX(i, p.getX(i) * (1 - 0.04 * t)); }
    b(g, col, 0, ride + bodyH / 2, 0, PAINT, 0.92); }
  { const g = new RoundedBoxGeometry(W - 0.14, cabH, cabL, 3, 0.18); g.translate(0, ride + bodyH + cabH / 2 - 0.04, cabZ); bc(g, col, PAINT, 0.92); }
  const GL = 0x1a2430, gy = ride + bodyH + cabH * 0.48;
  // side glass in two panes each side (the B pillar between, in the paint), the windscreen and the back glass leaning in,
  // black rubber seals round them
  for (const sx of [-1, 1]) for (const [zc, len] of [[cabZ + cabL * 0.22, cabL * 0.38], [cabZ - cabL * 0.22, cabL * 0.36]]) { if (smashed && sx === -1 && zc > cabZ) continue;
    bc(new THREE.BoxGeometry(0.02, cabH * 0.66, len, 1, 2, 2).translate(sx * (W / 2 - 0.068), gy, zc), GL, GLAZE, 0.95);
    bc(new THREE.BoxGeometry(0.036, 0.022, len + 0.02, 1, 1, 2).translate(sx * (W / 2 - 0.067), gy - cabH * 0.33, zc), 0x111111, PAINT, 0.3); }
  if (smashed) { { const g = new THREE.BoxGeometry(W - 0.22, cabH * 0.85, 0.03); g.rotateX(-0.55); b(g, GL, 0, gy + 0.02, cabZ + cabL / 2 - 0.02, GLAZE, 0.95); }
    { const g = new THREE.BoxGeometry(W - 0.24, cabH * 0.78, 0.03); g.rotateX(0.5); b(g, GL, 0, gy, cabZ - cabL / 2 + 0.02, GLAZE, 0.95); } }
  else { bc(new THREE.BoxGeometry(W - 0.22, cabH * 0.74, 0.02, 4, 4, 1).translate(0, gy + 0.01, cabZ + cabL / 2 + 0.008), GL, GLAZE, 0.95);      // (the cabin's shape rakes them)
    bc(new THREE.BoxGeometry(W - 0.24, cabH * 0.7, 0.02, 4, 4, 1).translate(0, gy, cabZ - cabL / 2 - 0.008), GL, GLAZE, 0.95); }
  bb(W + 0.02, 0.1, L - 0.3, 0.03, 0, ride + 0.08, 0, 0x1a1a1a, PAINT, 0.25);                              // sills
  for (const sz of [1, -1]) { bb(W - 0.04, 0.2, 0.12, 0.05, 0, ride + 0.14, sz * (L / 2 - 0.02), 0x1d1d1d, PAINT, 0.35);   // wraparound bumpers with a chrome strip
    bb(W * 0.7, 0.018, 0.012, 0.005, 0, ride + 0.2, sz * (L / 2 + 0.042), 0xc8ccd2, METAL, 0.9); }
  bb(W * 0.55, 0.18, 0.04, 0.03, 0, ride + bodyH * 0.55 - 0.02, L / 2 - 0.01, 0x111111, PAINT, 0.4);                  // the grille, its slats and a chrome surround
  for (let i = 0; i < 4; i++) bb(W * 0.52, 0.012, 0.02, 0.004, 0, ride + bodyH * 0.55 - 0.08 + i * 0.04, L / 2 + 0.01, 0x2a2a2a, METAL, 0.5);
  { const g = new THREE.TorusGeometry(1, 0.012, 4, 24); g.scale(W * 0.28, 0.095, 1); b(g, 0xc8ccd2, 0, ride + bodyH * 0.55 - 0.02, L / 2 + 0.012, METAL, 0.9); }
  for (const sx of [-1, 1]) {
    // headlights: a chrome reflector behind a clear lens, an amber indicator; tail lights: red lens, a white reverse light
    bb(0.38, 0.12, 0.05, 0.03, sx * (W / 2 - 0.28), ride + bodyH * 0.62, L / 2 - 0.02, 0xe8ecf2, GLAZE, 0.95);
    { const g = new THREE.CylinderGeometry(0.045, 0.045, 0.012, 16); g.rotateX(Math.PI / 2); for (const dx of [-0.08, 0.06]) b(g.clone(), 0xc8ccd2, sx * (W / 2 - 0.28) + sx * dx, ride + bodyH * 0.62, L / 2 + 0.006, METAL, 0.95); }
    bb(0.08, 0.05, 0.03, 0.012, sx * (W / 2 - 0.08), ride + bodyH * 0.6, L / 2 - 0.04, 0xf0a020, GLAZE, 0.9);
    bb(0.34, 0.14, 0.05, 0.03, sx * (W / 2 - 0.26), ride + bodyH * 0.66, -L / 2 - 0.005, 0xc0141c, GLAZE, 0.9);
    bb(0.1, 0.05, 0.02, 0.008, sx * (W / 2 - 0.34), ride + bodyH * 0.6, -L / 2 - 0.012, 0xf4f4f4, GLAZE, 0.9);
    for (const hz of [cabZ + cabL * 0.05, cabZ - cabL * 0.35]) bb(0.03, 0.03, 0.13, 0.012, sx * (W / 2 - 0.005), ride + bodyH * 0.62, hz, 0x3a3a3a, METAL, 0.7);   // door handles
    for (const sz of [cabZ - cabL * 0.05, cabZ + cabL * 0.42]) { const g = new THREE.BoxGeometry(0.012, bodyH * 0.8, 0.008, 1, 6, 1).translate(sx * (W / 2 + 0.001), ride + bodyH * 0.5, sz), q = g.attributes.position;   // shut lines, following the flank in
      for (let i = 0; i < q.count; i++) { const t = (q.getY(i) - ride - bodyH / 2) / (bodyH / 2); if (t > 0) q.setX(i, q.getX(i) * (1 - 0.04 * t)); } P(g, 0x222222, M); TG(PAINT, 0.3); }
    bb(0.14, 0.09, 0.2, 0.035, sx * (W / 2 + 0.06), ride + bodyH + 0.08, cabZ + cabL / 2 - 0.2, col, PAINT, 0.92);   // mirrors with their glass and a stalk
    box(0.11, 0.07, 0.015, sx * (W / 2 + 0.06), ride + bodyH + 0.08, cabZ + cabL / 2 - 0.305, 0x8ea6ba, GLAZE, 0.95); box(0.1, 0.08, 0.04, sx * (W / 2 - 0.06), ride + bodyH + 0.035, cabZ + cabL / 2 - 0.2, 0x1a1a1a);
    box(0.06, 0.04, 0.03, sx * (W / 2 - 0.02), ride + bodyH * 0.75, (L / 2 - 0.75) - 0.5, 0xf0a020, GLAZE, 0.8);                     // side repeater
    for (const wz of [L / 2 - 0.75, -L / 2 + 0.75]) {
      // the tyre (bulging sidewalls, tread), an alloy wheel: a dished rim, five spokes, wheel nuts and a centre cap
      { const g = turned([[0.2, -0.11], [0.29, -0.115], [0.312, -0.102], [0.32, -0.08], [0.322, 0], [0.32, 0.08], [0.312, 0.102], [0.29, 0.115], [0.2, 0.11]], far ? 18 : 28); g.rotateZ(Math.PI / 2); b(g, 0x151515, sx * (W / 2 - 0.08), 0.32, wz, LEATHER, 0.15); }
      if (!far) for (let t = -2; t <= 2; t++) { const g = new THREE.TorusGeometry(0.321, 0.004, 3, 28); g.rotateY(Math.PI / 2); b(g, 0x0a0a0a, sx * (W / 2 - 0.08) + t * 0.035, 0.32, wz, PAINT, 0.1); }
      { const g = turned([[0.0, 0], [0.2, 0.0], [0.205, 0.02], [0.19, 0.03], [0.17, 0.014], [0.06, 0.012], [0.045, 0.03], [0.0, 0.032]], far ? 16 : 24); g.rotateZ(-sx * Math.PI / 2); b(g, 0xb8bcc2, sx * (W / 2 + 0.01), 0.32, wz, METAL, 0.85); }
      for (let s2 = 0; s2 < 5; s2++) { const g = bev(0.02, 0.15, 0.04, 0.008); g.translate(0, 0.1, 0); g.rotateX(s2 * Math.PI * 2 / 5); b(g, 0xc8ccd2, sx * (W / 2 + 0.03), 0.32, wz, METAL, 0.9);
        if (far) continue; const n = new THREE.CylinderGeometry(0.008, 0.008, 0.012, 6); n.rotateZ(Math.PI / 2); n.translate(0, 0.035, 0); n.rotateX(s2 * Math.PI * 2 / 5 + 0.63); b(n, 0xe0e4e8, sx * (W / 2 + 0.042), 0.32, wz, METAL, 0.95); }
      { const g = new THREE.CylinderGeometry(0.026, 0.026, 0.01, 14); g.rotateZ(Math.PI / 2); b(g, 0x222222, sx * (W / 2 + 0.044), 0.32, wz, PAINT, 0.6); }
      const arch = new THREE.CylinderGeometry(0.37, 0.37, 0.05, 16, 1, false, -Math.PI / 2, Math.PI); arch.rotateZ(Math.PI / 2); b(arch, 0x111111, sx * (W / 2 - 0.02), 0.372, wz, PAINT, 0.2);
    }
  }
  for (const sx of [-0.25, 0.25]) { const g = new THREE.BoxGeometry(0.02, 0.015, 0.5); g.rotateY(sx * 1.6); b(g, 0x111111, sx * 0.9, ride + bodyH + 0.02, cabZ + cabL / 2 + 0.12, PAINT, 0.3); }   // wipers
  { const g = new THREE.CylinderGeometry(0.025, 0.028, 0.06, 12); g.rotateX(Math.PI / 2); b(g, 0x555555, -W / 2 + 0.35, ride + 0.08, -L / 2 + 0.02, METAL, 0.7); }   // the exhaust
  { const g = new THREE.CylinderGeometry(0.06, 0.06, 0.008, 18); g.rotateZ(Math.PI / 2); b(g, col, -W / 2 + 0.002, ride + bodyH * 0.72, -L / 2 + 0.75 + 0.42, PAINT, 0.92); }   // the fuel flap
  if (kind === 'suv' || kind === 'estate') for (const sx of [-1, 1]) bc(new THREE.BoxGeometry(0.04, 0.04, cabL * 0.9, 1, 1, 4).translate(sx * (W / 2 - 0.2), ride + bodyH + cabH - 0.02, cabZ), 0x9aa0a6, METAL, 0.7);   // roof rails
  bc(new THREE.CylinderGeometry(0.006, 0.01, 0.2, 6).translate(0.3, ride + bodyH + cabH + 0.06, cabZ - cabL * 0.4), 0x111111, PAINT, 0.4);   // aerial
  // number plates
  const pl = (yellow) => plateSlot((g, w, h) => { g.fillStyle = yellow ? '#f6c90e' : '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4fa0'; g.fillRect(0, 0, 22, h); g.fillStyle = '#ffd700'; g.font = '700 12px Arial'; g.textAlign = 'center'; g.fillText('UK', 11, h - 8); g.fillStyle = '#111'; g.font = '700 38px "Arial Narrow", Arial'; g.textBaseline = 'middle'; g.fillText(plate, w / 2 + 10, h / 2 + 2); });
  for (const [lz, yellow, face] of [[L / 2 + 0.03, false, 0], [-L / 2 - 0.03, true, Math.PI]]) {
    const m = new THREE.Mesh(pl(yellow), PLATES.mat); const p = new THREE.Vector3(0, ride + 0.24, lz).applyMatrix4(M); m.position.copy(p); m.rotation.y = ry + face; scene.add(m); }
  // it's solid: you walk round it, food bounces off it
  const cx = Math.cos(ry), sz = Math.sin(ry), hw = Math.abs(cx) * W / 2 + Math.abs(sz) * L / 2, hd = Math.abs(sz) * W / 2 + Math.abs(cx) * L / 2;
  k.blockers.push({ x0: x - hw - 0.05, x1: x + hw + 0.05, z0: z - hd - 0.05, z1: z + hd + 0.05, y1: ride + bodyH + cabH });
  // what food lands on: the body (bonnet, boot) at its own height, and the roof over the cabin (one box to the roof
  // height over the whole car had food hovering half a metre over the bonnet)
  k.colliders.push({ min: new THREE.Vector3(x - hw, 0, z - hd), max: new THREE.Vector3(x + hw, ride + bodyH, z + hd) });
  { const rl = Math.max(0.4, cabL - (KF + KR) * cabH - 0.2) / 2, rw = (W - 0.44) / 2, rz = cabZ + (KR - KF) * cabH / 2, ox = x + rz * sz, oz = z + rz * cx;
    const ex = Math.abs(cx) * rw + Math.abs(sz) * rl, ez = Math.abs(sz) * rw + Math.abs(cx) * rl;
    k.colliders.push({ min: new THREE.Vector3(ox - ex, ride + bodyH - 0.05, oz - ez), max: new THREE.Vector3(ox + ex, ride + bodyH + cabH - 0.04, oz + ez) }); }
  if (!smashed) return;
  // Lewis's: the jagged edges of glass still in the frame, the hole, glass on the seat and all over the tarmac, and the note
  const hole = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#1a2430'; g.fillRect(0, 0, w, h);      // the tinted glass that's left round the edge...
    const edge = []; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; edge.push([w / 2 + Math.cos(a) * (w * 0.33 + Math.random() * w * 0.12), h / 2 + Math.sin(a) * (h * 0.3 + Math.random() * h * 0.12)]); }
    g.fillStyle = '#0b0806'; g.beginPath(); g.moveTo(...edge[0]); for (const p of edge.slice(1)) g.lineTo(...p); g.closePath(); g.fill();      // ...the hole: the dark inside of the car
    g.fillStyle = '#3a2a22'; g.fillRect(w * 0.3, h * 0.55, w * 0.45, h * 0.3); g.fillStyle = '#2a1e18'; g.fillRect(w * 0.62, h * 0.25, w * 0.1, h * 0.5);     // (the seat, the headrest)
    g.fillStyle = 'rgba(220,240,250,0.9)'; for (let i = 0; i < 40; i++) g.fillRect(w * 0.3 + Math.random() * w * 0.45, h * 0.55 + Math.random() * h * 0.1, 3, 2);   // (glass on the seat)
    g.strokeStyle = 'rgba(235,245,250,0.95)'; g.lineWidth = 2; for (let i = 0; i < 30; i++) { const [ex, ey] = edge[i % 22]; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + (ex - w / 2) * (0.15 + Math.random() * 0.5), ey + (ey - h / 2) * (0.15 + Math.random() * 0.6)); g.stroke(); }
    g.lineWidth = 3; g.beginPath(); g.moveTo(...edge[0]); for (const p of edge.slice(1)) g.lineTo(...p); g.closePath(); g.stroke(); });
  const len = cabL * 0.38, zc = cabZ + cabL * 0.22, gy2 = ride + bodyH + cabH * 0.48;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, cabH * 0.66), new THREE.MeshBasicMaterial({ map: hole, side: THREE.DoubleSide })); const p = new THREE.Vector3(-(W / 2 - 0.066), gy2, zc).applyMatrix4(M); m.position.copy(p); m.rotation.y = ry - Math.PI / 2; scene.add(m); }
  // the note, taped over the hole: an A4 sheet, handwritten in biro, four strips of tape
  const note = canvasTex(400, 300, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9d3ee'; g.lineWidth = 2; for (let y = 50; y < h; y += 34) { g.beginPath(); g.moveTo(10, y); g.lineTo(w - 10, y); g.stroke(); }
    g.strokeStyle = '#e2a0a0'; g.beginPath(); g.moveTo(44, 0); g.lineTo(44, h); g.stroke();
    g.fillStyle = '#1a2a7a'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = 'italic 700 34px "Comic Sans MS", "Segoe Print", cursive';
    ['Sorry,', 'some drunk guy', 'smashed and', 'broke this.'].forEach((s, i) => g.fillText(s, 56, 78 + i * 52));
    g.font = 'italic 22px "Comic Sans MS", cursive'; g.fillText('(it wasn\'t me) — the Oysterfleet', 56, h - 18);
    g.fillStyle = 'rgba(230,230,200,0.75)'; for (const [tx, ty] of [[0, 0], [w - 70, 0], [0, h - 26], [w - 70, h - 26]]) g.fillRect(tx, ty, 70, 26); });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.31), new THREE.MeshLambertMaterial({ map: note, side: THREE.DoubleSide })); const p = new THREE.Vector3(-(W / 2 - 0.05), gy2 - 0.04, zc - len * 0.18).applyMatrix4(M); m.position.copy(p); m.rotation.set(0, ry - Math.PI / 2, 0.06); scene.add(m); }
  // and a copy under the wiper, so you see it from the front too
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.15), new THREE.MeshLambertMaterial({ map: note })); const p = new THREE.Vector3(0.25, ride + bodyH + 0.12, cabZ + cabL / 2 + 0.05).applyMatrix4(M); m.position.copy(p); m.rotation.set(-0.95, ry, 0, 'YXZ'); m.rotation.order = 'YXZ'; m.rotation.set(-1.0, ry, 0); scene.add(m); }
  // glass everywhere: little cubes of safety glass on the tarmac under the window and on the seat
  for (let i = 0; i < 70; i++) { const s = 0.012 + dice() * 0.018, g = new THREE.BoxGeometry(s, s * 0.5, s), a = dice() * 6.28, r = dice() * 0.9;
    g.rotateY(dice() * 3); const lx = -(W / 2 + 0.1 + Math.abs(Math.cos(a)) * r * 0.9), lz = zc + Math.sin(a) * r; g.translate(lx, 0.012, lz); P(g, i % 3 ? 0xcfe6ef : 0xe8f4f8, M); }
  for (let i = 0; i < 18; i++) { const s = 0.015, g = new THREE.BoxGeometry(s, s * 0.5, s); g.translate(-W / 2 + 0.3 + dice() * 0.4, ride + bodyH - 0.05, zc + (dice() - 0.5) * 0.5); P(g, 0xcfe6ef, M); }
}
