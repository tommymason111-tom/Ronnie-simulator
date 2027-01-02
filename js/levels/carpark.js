// The Oysterfleet's car park, out the front (from the sketch: an L round the front of the pub, the bays along the top and
// down the right, the way out at the top right). Tarmac with white bays, a disabled bay, two STAFF bays by the pub
// (one of them Lewis's, with his car in it: the passenger window put through, glass all over the floor, and a note
// taped over the hole), a cross-hatched KEEP CLEAR in front of the doors, lamp posts, the bins, a barrier and a ticket
// post at the exit, the pub's big sign by the road. Beyond: the pavement, the road, and houses all round so there's no
// edge of the world.
import { dice, onReseed } from './standin.js';
import * as THREE from './three.js';
import { part } from '../geo.js';
import { RoundedBoxGeometry } from './roundbox.js';
import { mergeGeometries } from './three.js';
import { canvasTex, canvasGone, tileTex } from './kit.js';
import { tag, sp, bev, turned, PAINT, GLAZE, METAL, LEATHER, STONE } from './surface.js';
import { terrace, leafyHedge, leafyBall } from './outdoor.js';
import { groundPatch } from './ground.js';
import { late, breath } from '../breath.js';
import { atFinish } from './kit.js';

// the walkable car park (and the front of the pub): metres, pub coordinates
export const CARPARK = [[0.5, -21.7], [7.2, -21.7], [7.2, -23.9], [16.5, -23.9], [16.5, -6.95], [6.12, -6.95], [6.12, -8.88], [3.72, -8.88], [5.64, -11.28], [5.64, -13.2], [4.2, -14.16], [2.28, -14.16], [0.36, -12.24], [0.36, -15.12], [0.5, -15.12]];
const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const pi = poly[i], pj = poly[j], xi = pi[0], zi = pi[1], xj = pj[0], zj = pj[1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
export const inCarPark = (x, z) => inPoly(CARPARK, x, z);
// Lewis's car (Imposter's "sweep up the glass" job is by it)
export const LEWIS_CAR = { x: 8.35, z: -10.88 };

let seed = 7; onReseed(() => { seed = 7; }); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export async function buildCarPark(k, scene, { brick }) {
  const P = (geo, col, m) => { if (m) geo.applyMatrix4(m); k.parts.push(part(geo, col)); };
  // (a long box in pieces of 6m at most: the road's 120m kerbs and bed as single faces were drawn wrong where they ran
  // past the eye, a line of road showing through the walls (tests/sightlines.test.mjs), and the whole length was drawn
  // for any of it in view)
  const B = (w, h, d, x, y, z, col, m) => { const g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / 6), 1, Math.ceil(d / 6)); g.translate(x, y, z); P(g, col, m); };
  // paint and paving laid flat a few mm on a floor (kit.floor pulls its floors towards the eye, polygonOffset): pulled
  // further still, as one shape, or the floor under them was drawn over them from a couple of metres off (the disabled
  // bay's blue only showed looking straight down; the reception's tiles showed through the paving outside its corners)
  const onFloor = [], OF = (g, col) => { const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); onFloor.push(g.index ? g.toNonIndexed() : g); };
  const blk = (x0, z0, x1, z1, y1 = 1.2) => k.blockers.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y1 });

  // ---------------------------------------------------------------- the ground: tarmac, the road, pavements, verges
  // (worn tarmac, light enough for the sun to do the rest: pale stones showing where tyres have polished the black off, darker where it's been mended, cracks filled with
  // tar, a few oil spots. Stones, mends and cracks stand in or out: its own relief, the picture's bump)
  const tar = (base, o = {}) => canvasTex(512, 512, (g, w, h) => { const R = Math.random, wrap = (x, y, r, f) => { for (const ox of [0, x < r ? w : x > w - r ? -w : 0]) for (const oy of [0, y < r ? h : y > h - r ? -h : 0]) { f(x + ox, y + oy); if (!oy && y >= r && y <= h - r) break; } };
    const blob = (x, y, r, col, a) => wrap(x, y, r, (X, Y) => { const q = g.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(X - r, Y - r, 2 * r, 2 * r); });
    g.fillStyle = `rgb(${base},${base - 1},${base - 3})`; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) blob(R() * w, R() * h, 40 + R() * 90, R() < 0.5 ? '150,146,138' : '44,46,52', 0.1 + R() * 0.12);
    for (let i = 0; i < 20000; i++) { const v = base - 26 + Math.floor(Math.pow(R(), 1.8) * 74), t = R() * 8 - 4; g.fillStyle = `rgb(${v + t | 0},${v | 0},${v - t | 0})`; const q = 0.8 + R() * 1.1; g.fillRect(R() * w, R() * h, q, q); }
    for (let i = 0; i < (o.mend ?? 1); i++) { const x = 60 + R() * 250, y = 60 + R() * 250, ww = 70 + R() * 120, hh = 36 + R() * 50; g.fillStyle = 'rgba(52,53,57,0.3)'; g.fillRect(x, y, ww, hh); g.strokeStyle = 'rgba(34,34,36,0.5)'; g.lineWidth = 2; g.strokeRect(x, y, ww, hh); }
    for (let i = 0; i < 3; i++) { let x = R() * w, y = R() * h, a = R() * 6.3; g.strokeStyle = 'rgba(34,34,36,0.5)'; g.lineWidth = 0.8 + R() * 0.8; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) { a += (R() - 0.5) * 1.1; x += Math.cos(a) * 17; y += Math.sin(a) * 17; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < (o.oil ?? 3); i++) blob(R() * w, R() * h, 12 + R() * 22, '34,34,38', 0.3); });
  const TARMAC = tar(108); if (late()) await breath(); const ROAD = tar(100, { mend: 2, oil: 1 }); if (late()) await breath();
  const FLAGS = tileTex('#a8a39a', '#9d978d', '#7f7a72', 64);
  // (the land round about sits a little low: a solid bed under the tarmac and the road so there's no step to see)
  const bed = (x0, z0, x1, z1, col = 0x6a6864) => B(x1 - x0, 0.36, z1 - z0, (x0 + x1) / 2, -0.18, (z0 + z1) / 2, col);
  bed(0.4, -23.95, 16.6, -14.1); bed(5.6, -14.2, 16.6, -6.9); bed(-16.6, -24.1, 0.5, -14.385, 0x4e6a30); bed(16.5, -32.6, 30, 18, 0x4e6a30); bed(-60, -33, 60, -23.9, 0x66645f);
  k.floor(0.45, -21.7, 16.55, -14.12, TARMAC, 0.004, 4);  k.floor(5.6, -14.2, 16.55, -6.9, TARMAC, 0.004, 4);
  // the pavement along the pub's front and round to the door: stone flags, a kerb on the car park side
  // (block paving, like the photo: red-brown pavers in herringbone, a darker border)
  const BLOCKS = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5a4a40'; g.fillRect(0, 0, w, h); const u = 32, cols = ['#9a6a52', '#8a5c46', '#a8765c', '#7e5442', '#96705e', '#b08068'];
    for (let i = -2; i < 10; i++) for (let j = -2; j < 10; j++) { const x = (i - j) * u, y = (i + j) * u / 2;
      for (const [rx, ry, rw, rh] of [[x, y, 2 * u, u], [x + u, y + u, u, 2 * u]]) { g.fillStyle = cols[Math.floor(Math.random() * cols.length)]; const X = ((rx % w) + w) % w, Y = ((ry % h) + h) % h;
        for (const ox of [0, -w]) for (const oy of [0, -h]) g.fillRect(X + ox + 2, Y + oy + 2, rw - 4, rh - 4); } } });
  k.floor(0.36, -15.15, 5.7, -14.12, BLOCKS, 0.008, 1.6); k.floor(5.6, -14.25, 6.25, -8.88, BLOCKS, 0.008, 1.6); k.floor(7.25, -23.9, 16.5, -21.75, BLOCKS, 0.006, 1.6);
  { const tri = new THREE.Shape([[0.36, -12.24], [2.28, -14.16], [0.36, -14.16]].map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ShapeGeometry(tri); g.rotateX(-Math.PI / 2); g.translate(0, 0.009, 0); OF(g, 0x9d978d); }
  { const tri = new THREE.Shape([[3.72, -8.88], [5.64, -11.28], [5.64, -8.88]].map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ShapeGeometry(tri); g.rotateX(-Math.PI / 2); g.translate(0, 0.009, 0); OF(g, 0x9d978d); }
  B(5.22, 0.04, 0.14, 3.09, 0.02, -15.17, 0x8a8680); B(0.14, 0.04, 5.21, 6.25, 0.02, -11.645, 0x8a8680);
  // the verge over to the left (in front of the toilets and the restaurant): grass, a hedge, trees
  // (ground.js: rough grass that only rises off the solid bed under it, flat at the kerbs and the pavement)
  // (flat, under the floor, where it runs on in under the toilets: its bumps came up through the gents' tiles)
  if (late()) await breath(); for (const [x0, z0, x1, z1, seed] of [[-16.6, -24.0, 0.5, -15.1, 31], [0.45, -23.95, 7.2, -21.7, 32]]) groundPatch(k, { x0, z0, x1, z1, y: -0.004, step: 0.25, amp: 0.035, bias: 0, seed, edge: 0.3, kind: 'lawn', tile: 2.3, stripes: 0.9, tint: 0xd8c49c, flat: [{ x0: -10.3, z0: -16.2, x1: 0.5, z1: -15.0, pad: 0.35 }] });
  // the road: two lanes, a dashed white line, double yellows along our side, the kerbs and pavements both sides
  for (const [z0, z1, t, y, rep] of [[-31.2, -25.2, ROAD, 0.003, 5], [-25.2, -23.95, FLAGS, 0.12, 0.6], [-32.6, -31.2, FLAGS, 0.12, 0.6]]) {
    if (late()) await breath(); const m = k.floor(-60, z0, 60, z1, t, y, rep); if (!m.geometry.attributes.color) { m.geometry.dispose(); m.geometry = new THREE.PlaneGeometry(120, z1 - z0, 20, 1); } }      // (in 6m pieces too)
  B(120, 0.12, 0.14, 0, 0.06, -25.2, 0x8a8680); B(120, 0.12, 0.14, 0, 0.06, -31.2, 0x8a8680); B(120, 0.12, 1.3, 0, 0.06, -24.6, 0x9d978d); B(120, 0.12, 1.4, 0, 0.06, -31.9, 0x9d978d);
  B(120, 0.004, 0.16, 0, 0.007, -25.3, 0x4a4844); B(120, 0.004, 0.16, 0, 0.007, -31.1, 0x4a4844);      // (the gutters: what the rain's washed down to the kerb)
  for (let x = -58; x < 58; x += 3) B(1.6, 0.005, 0.12, x, 0.008, -28.2, 0xbcb8ae);
  for (const z of [-25.42, -25.55]) B(120, 0.005, 0.08, 0, 0.008, z, 0xc79a2c);
  // the dropped kerb and the way in/out of the car park
  B(9.3, 0.13, 1.3, 11.85, 0.065, -24.6, 0x8a8a86);

  // ---------------------------------------------------------------- the bays: white lines, the disabled bay, staff, keep clear
  const line = (x0, z0, x1, z1, col = 0xf2f2f0, wdt = 0.1, on = false) => { const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.BoxGeometry(wdt, 0.006, L); g.rotateY(Math.atan2(x1 - x0, z1 - z0)); g.translate((x0 + x1) / 2, 0.009, (z0 + z1) / 2); (on ? OF : P)(g, col); };
  // (a sign made twice the very same, the two faces of a board or two STAFF bays: one picture for both, not two on the sheet)
  const twins = new Map(), twinLabel = (text, w, h, pos, rot, o) => { const key = [text, w, h, o.bg, o.fg, o.border, o.size].join('|'), t = twins.get(key);
    const m = k.label(text, w, t ? t.userData.size[1] : h, pos, rot, t ? { ...o, tex: t.material.map } : o); if (!t) twins.set(key, m); return m; };
  const paint = (text, x, z, ry, w = 1.6, h = 0.5, fg = '#f2f2f0', size = 90) => twinLabel(text, w, h, [x, 0.012, z], [-Math.PI / 2, 0, ry], { bg: 'rgba(0,0,0,0)', fg, border: null, size });
  // along the top: three bays (the first one the disabled bay)
  for (const x of [0.7, 2.85, 5.0, 7.15]) line(x, -21.6, x, -17.0);
  line(0.7, -21.6, 7.15, -21.6);
  { const g = new THREE.PlaneGeometry(2.05, 4.5); g.rotateX(-Math.PI / 2); g.translate(1.775, 0.007, -19.3); OF(g, 0x1f5fa8); }
  k.label('wheelchair', 1.4, 1.4, [1.775, 0.012, -19.6], [-Math.PI / 2, 0, Math.PI], { tex: wheelchairTex('#ffffff'), see: true }); paint('DISABLED', 1.775, -17.9, Math.PI, 1.6, 0.4, '#f4c20d', 70);
  for (let i = 0; i < 6; i++) line(0.75 + 0.05, -17.05 - i * 0.75, 0.8, -17.05 - i * 0.75 - 0.4, 0xc79a2c, 0.08, true);      // (on the blue: pulled forward with it)
  { const m = new THREE.Mesh(mergeGeometries(onFloor), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.receiveShadow = true; scene.add(m); }
  // down the right: six bays, the cars go in nose first towards the wall
  for (let i = 0; i <= 6; i++) line(12.0, -21.9 + i * 2.5, 16.4, -21.9 + i * 2.5);
  line(16.4, -21.9, 16.4, -6.9);
  // the staff bays along the pub, and the keep clear in front of the doors
  for (const z of [-12.1, -9.65, -7.2]) line(6.3, z, 10.4, z, 0xc79a2c);
  paint('STAFF', 9.6, -10.88, Math.PI / 2, 1.4, 0.45, '#f4c20d', 90); paint('STAFF', 9.6, -8.43, Math.PI / 2, 1.4, 0.45, '#f4c20d', 90);
  { const t = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#f4c20d'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); g.lineWidth = 9; for (let i = -h; i < w; i += 46) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshLambertMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.set(7.0, 0.011, -13.6); scene.add(m);
    if (late()) await breath(); paint('KEEP CLEAR', 7.0, -15.2, Math.PI, 2.2, 0.45, '#f4c20d', 90); }
  // the way out: arrows, EXIT, a stop line at the barrier
  if (late()) await breath(); paint('EXIT \uE052', 11.2, -20.2, Math.PI, 1.8, 0.7, '#f2f2f0', 120); paint('\uE053 IN', 9.0, -16.5, 0, 1.4, 0.6, '#f2f2f0', 120); paint('\uE052', 11.2, -12.5, Math.PI, 0.8, 0.9, '#f2f2f0', 200);
  line(7.3, -23.3, 16.3, -23.3, 0xf2f2f0, 0.25); paint('SLOW', 11.8, -22.5, Math.PI, 1.6, 0.55, '#f2f2f0', 110);

  // ---------------------------------------------------------------- the walls round it, hedges, trees
  const wall = (x0, z0, x1, z1, h = 0.95) => { const L = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    k.texBox(along ? L : 0.25, h, along ? 0.25 : L, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, brick, { tile: 0.9 }); k.box(along ? L + 0.06 : 0.33, 0.07, along ? 0.33 : L + 0.06, (x0 + x1) / 2, h + 0.035, (z0 + z1) / 2, 0xb8b0a4); blk(x0 - 0.15, z0 - 0.15, x1 + 0.15, z1 + 0.15, h);
    for (let s = 0; s <= L + 0.01; s += 3.0) { const x = x0 + (x1 - x0) * s / L, z = z0 + (z1 - z0) * s / L; k.texBox(0.36, h + 0.15, 0.36, x, (h + 0.15) / 2, z, brick, { tile: 0.9 }); k.box(0.42, 0.08, 0.42, x, h + 0.19, z, 0xb8b0a4); } };
  wall(0.5, -21.75, 7.2, -21.75); wall(7.2, -21.75, 7.2, -23.77); wall(16.55, -23.77, 16.55, -6.95); wall(10.98, -6.92, 16.55, -6.92); wall(0.42, -21.75, 0.42, -15.27);
  if (late()) await breath(); leafyHedge(k, 0.6, -23.8, 7.0, -22.0, 1.4); leafyHedge(k, 16.75, -23.6, 17.5, -7.2, 1.7);
  // (a trunk that flares at its foot and forks into the crown; the crown's seven lumps of leaves of different sizes, thick enough that no ball shows through, lighter at the top)
  const tree = (x, z, h = 4.5, r = 1.5) => { const bark = 0x6b5440, a0 = x * 1.7; k.cyl(0.11, 0.17, h * 0.72, x, h * 0.36, z, bark, 10); k.cyl(0.17, 0.27, 0.34, x, 0.17, z, bark, 10);
    for (let i = 0; i < 4; i++) { const a = a0 + i * 1.6, L = h * 0.42, g = new THREE.CylinderGeometry(0.035, 0.085, L, 7); g.translate(0, L / 2, 0); g.rotateZ(-0.5 - (i % 2) * 0.14); g.rotateY(-a); g.translate(x, h * 0.64, z); P(g, bark); }
    for (let i = 0; i < 6; i++) { const a = a0 + i * 1.05, q = 0.56 + (i * 0.37 % 1) * 0.2; leafyBall(k, x + Math.cos(a) * r * 0.5, h + Math.sin(i * 2.1) * 0.38, z + Math.sin(a) * r * 0.5, r * q, { n: 112, r: 0.17, core: 0 }); } leafyBall(k, x + 0.1, h + 0.72, z, r * 0.68, { n: 130, r: 0.17, core: 0 }); blk(x - 0.25, z - 0.25, x + 0.25, z + 0.25, 3); };
  if (late()) await breath(); tree(-2.5, -20.5); tree(-8.5, -21.0, 5.0, 1.8); tree(-13.5, -19.5, 4.8, 1.6);
  if (late()) await breath(); leafyHedge(k, -16.4, -17.5, 0.3, -16.85, 1.1);      // (in front of the hotel and the walkway's posts, not through them)

  // ---------------------------------------------------------------- lamp posts (lit), bins, the barrier and ticket post
  // (2.31.193) a cast base with its flange bolts, a tapering column with collars, a cap, an arm out on a curved brace, and a
  // shallow head with a rounded housing over its lit diffuser; all of it turned to face along `ry`
  const S = (g, col, kd, gl, pos, rot = [0, 0, 0]) => k.parts.push(sp(g, col, kd, pos, rot, { gloss: gl }));
  const lamp = (x, z, ry = 0, col = 0x3a3e44) => { const ax = Math.sin(ry), az = Math.cos(ry), at = (d, y) => [x + ax * d, y, z + az * d], R0 = [0, ry, 0];
    S(turned([[0.19, 0], [0.19, 0.035], [0.165, 0.05], [0.15, 0.48], [0.125, 0.51], [0.1, 0.55]], 18), col, METAL, 0.45, [x, 0, z]);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; S(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 6), 0x2a2a2a, METAL, 0.5, [x + Math.cos(a) * 0.17, 0.045, z + Math.sin(a) * 0.17]); }
    S(new THREE.CylinderGeometry(0.06, 0.092, 4.6, 14), col, METAL, 0.5, [x, 0.55 + 2.3, z]);
    for (const [y, r] of [[0.58, 0.1], [2.6, 0.084], [5.1, 0.068]]) S(new THREE.TorusGeometry(r, 0.012, 6, 18).rotateX(Math.PI / 2), col, METAL, 0.55, [x, y, z]);
    S(turned([[0.07, 0], [0.078, 0.02], [0.045, 0.06], [0.012, 0.08], [0, 0.1]], 14), col, METAL, 0.5, [x, 5.15, z]);
    S(new THREE.CylinderGeometry(0.03, 0.034, 0.64, 10).rotateX(Math.PI / 2), 0x3a3e44, METAL, 0.5, at(0.37, 5.1), R0);
    S(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 4.62, 0.055), new THREE.Vector3(0, 4.7, 0.4), new THREE.Vector3(0, 5.08, 0.52)), 12, 0.012, 6), 0x3a3e44, METAL, 0.5, [x, 0, z], R0);
    S(bev(0.27, 0.1, 0.6, 0.045, 2), 0x2a2e34, METAL, 0.45, at(0.95, 5.1), R0); S(bev(0.29, 0.02, 0.62, 0.01), 0x1e2226, METAL, 0.5, at(0.95, 5.045), R0);   // the head and its rim
    S(bev(0.21, 0.014, 0.5, 0.006), 0xfff4d0, GLAZE, 0.9, at(0.95, 5.03), R0);
    k.halo(x + ax * 0.95, 4.95, z + az * 0.95, 1.4, 0xfff0c0); blk(x - 0.19, z - 0.19, x + 0.19, z + 0.19, 5); };
  if (late()) await breath(); lamp(10.8, -21.4, Math.PI / 2); lamp(16.1, -14.8, -Math.PI / 2); lamp(11.2, -7.6, Math.PI); lamp(1.0, -16.45, Math.PI / 2, 0xc8202a);      // (the red one with the floodlight: in front of the walkway, as in the photo)
  // the big commercial bins and the bottle bank, by the side wall
  // (2.31.193) a four-wheeled bin: the body (a moulded rim, ribs down its sides, the lifting trunnions), a domed lid
  // hinged at the back with its two grips, castors on forks, the push bar; a bottle bank with three holes and their
  // brush seals, a lifting mushroom on top
  const euro = (x, z, col, lid = 0x1a1a1a) => {
    S(bev(1.16, 1.0, 0.9, 0.05, 2), col, PAINT, 0.35, [x, 0.66, z]); S(bev(1.22, 0.06, 0.96, 0.02), col, PAINT, 0.4, [x, 1.18, z]);
    for (const sx of [-1, 1]) { for (const dz of [-0.25, 0, 0.25]) S(bev(0.025, 0.8, 0.06, 0.01), col, PAINT, 0.35, [x + sx * 0.59, 0.66, z + dz]);
      S(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12).rotateZ(Math.PI / 2), 0x6a6e74, METAL, 0.5, [x + sx * 0.635, 1.0, z]); }
    S(bev(1.22, 0.08, 0.98, 0.03, 2), lid, PAINT, 0.4, [x, 1.25, z + 0.02], [0.08, 0, 0]); for (const sx of [-0.35, 0.35]) S(bev(0.16, 0.03, 0.04, 0.012), lid, PAINT, 0.35, [x + sx, 1.25, z - 0.48], [0.08, 0, 0]);
    for (const sx of [-0.45, 0.45]) for (const sz of [-0.33, 0.33]) { S(bev(0.08, 0.05, 0.08, 0.01), 0x2a2a2a, METAL, 0.5, [x + sx, 0.135, z + sz]); S(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14).rotateZ(Math.PI / 2), 0x111111, LEATHER, 0.2, [x + sx, 0.055, z + sz]); }
    S(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 8).rotateZ(Math.PI / 2), 0x9a9a9a, METAL, 0.6, [x, 1.0, z - 0.5]); for (const sx of [-0.48, 0.48]) S(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 6).rotateX(Math.PI / 2), 0x9a9a9a, METAL, 0.6, [x + sx, 1.0, z - 0.47]);
    blk(x - 0.65, z - 0.5, x + 0.65, z + 0.5, 1.3); };
  if (late()) await breath(); euro(15.6, -6.0 - 2.2, 0x2e6b30); euro(14.2, -8.2, 0x2a2a2a);
  { const x = 13.0, z = -8.25; S(bev(1.4, 1.45, 1.0, 0.08, 2), 0x1f6fa8, PAINT, 0.35, [x, 0.75, z]); S(bev(1.44, 0.05, 1.04, 0.02), 0x175a8a, PAINT, 0.35, [x, 0.06, z]);
    S(turned([[0.05, 0], [0.05, 0.12], [0.12, 0.14], [0.13, 0.17], [0.1, 0.2], [0, 0.21]], 16), 0x1a1a1a, PAINT, 0.4, [x, 1.475, z]);   // the lifting mushroom
    for (let i = 0; i < 3; i++) { const hx = x - 0.4 + i * 0.4; S(new THREE.TorusGeometry(0.1, 0.018, 6, 20), 0x111111, LEATHER, 0.3, [hx, 1.25, z - 0.5]); S(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 16).rotateX(Math.PI / 2), 0x0a0a0a, LEATHER, 0.1, [hx, 1.25, z - 0.497]); }
    k.label('BOTTLES', 0.9, 0.22, [x, 0.9, z - 0.502], [0, Math.PI, 0], { bg: '#1f6fa8', fg: '#fff', border: null, size: 80 }); blk(x - 0.75, z - 0.55, x + 0.75, z + 0.55, 1.5); }
  // the barrier at the exit: a striped arm (up), the post, the ticket machine
  // (2.31.193) the barrier: a cabinet on a plinth (door, vents, the red hood), the hub and its counterweight, a tapered arm
  // (up) in red and white bands with a rubber strip, merged into the level instead of nine loose meshes; the ticket
  // machine: a hooded cabinet with the screen, buttons, a card reader and the ticket slot
  { const x = 7.54, z = -23.4; S(bev(0.36, 0.06, 0.44, 0.01), 0x8a8680, STONE, 0.1, [x, 0.03, z]); S(bev(0.34, 1.0, 0.34, 0.02, 2), 0xd8d8d8, PAINT, 0.4, [x, 0.56, z]);
    S(bev(0.006, 0.6, 0.24, 0.004), 0xcfcfcf, PAINT, 0.4, [x + 0.172, 0.55, z]); S(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 8).rotateZ(Math.PI / 2), 0x222222, METAL, 0.6, [x + 0.178, 0.75, z + 0.09]);
    for (let i = 0; i < 5; i++) S(bev(0.004, 0.012, 0.18, 0.002), 0x555555, PAINT, 0.3, [x - 0.172, 0.3 + i * 0.03, z]);
    S(bev(0.38, 0.12, 0.38, 0.03, 2), 0xd32f2f, PAINT, 0.45, [x, 1.12, z]);
    const M = new THREE.Matrix4().makeRotationZ(1.2).premultiply(new THREE.Matrix4().makeTranslation(x, 1.0, z + 0.2)), A = (g, col, kd, gl) => { g.applyMatrix4(M); k.parts.push(tag(part(g, col), kd, gl)); };
    A(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 18).rotateX(Math.PI / 2), 0x2a2a2a, METAL, 0.5); A(bev(0.16, 0.14, 0.06, 0.02).translate(-0.12, 0, 0), 0x2a2a2a, METAL, 0.45);   // the hub, the counterweight
    if (late()) await breath(); for (let i = 0; i < 9; i++) { const r0 = 0.04 - i * 0.002; A(bev(0.4, r0 * 1.6, r0 * 1.4, 0.01).translate(0.2 + i * 0.4, 0, 0), i % 2 ? 0xd32f2f : 0xffffff, PAINT, 0.5); }
    blk(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 1.2);
    const tx = 8.3, tz = -22.6; S(bev(0.5, 0.06, 0.45, 0.01), 0x8a8680, STONE, 0.1, [tx, 0.03, tz]); S(bev(0.45, 1.3, 0.4, 0.03, 2), 0x2a2a2a, PAINT, 0.4, [tx, 0.71, tz]);
    S(bev(0.5, 0.05, 0.48, 0.02, 2), 0x1e1e1e, PAINT, 0.45, [tx, 1.385, tz + 0.03], [0.12, 0, 0]);   // its hood
    S(bev(0.38, 0.3, 0.02, 0.01), 0x111111, PAINT, 0.4, [tx, 1.08, tz + 0.205]); S(bev(0.34, 0.24, 0.006, 0.004), 0x0d2a3a, GLAZE, 0.85, [tx, 1.08, tz + 0.217]);
    for (let i = 0; i < 3; i++) S(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 12).rotateX(Math.PI / 2), [0x2e7d32, 0xffd400, 0xc62828][i], PAINT, 0.5, [tx - 0.08 + i * 0.08, 0.9, tz + 0.206]);
    S(bev(0.12, 0.04, 0.03, 0.008), 0xc9a24a, METAL, 0.6, [tx, 0.8, tz + 0.214]); S(bev(0.08, 0.006, 0.006, 0.002), 0x050505, PAINT, 0.2, [tx, 0.8, tz + 0.23]);   // the ticket slot
    S(bev(0.1, 0.07, 0.03, 0.01), 0x333333, PAINT, 0.4, [tx + 0.13, 0.82, tz + 0.214]);   // the card reader
    k.label('PAY AT BAR · PATRONS ONLY', 0.42, 0.12, [tx, 1.28, tz + 0.206], [0, 0, 0], { bg: '#1b3a2a', fg: '#e8c45a', border: null, size: 70 }); blk(tx - 0.25, tz - 0.22, tx + 0.25, tz + 0.22, 1.4); }
  // the signs: the pub's big sign by the road, staff parking, Lewis's reserved board, the disabled bay sign, rules
  const post = (x, z, h = 2.1) => { k.cyl(0.04, 0.04, h, x, h / 2, z, 0x6a6e74, 8); blk(x - 0.1, z - 0.1, x + 0.1, z + 0.1, h); };
  const board = (text, x, z, ry, w, hh, y, o = {}) => { const m = twinLabel(text, w, hh, [x, y, z], [0, ry, 0], { bg: o.bg || '#1b3a2a', fg: o.fg || '#e8c45a', border: o.border === undefined ? '#d4af37' : o.border, size: o.size || 60 });
    if (o.back) { const [bw, bh] = m.userData.size; k.box(bw + 0.03, bh + 0.03, 0.018, x - Math.sin(ry) * 0.011, y, z - Math.cos(ry) * 0.011, 0x3a3e44, { rot: [0, ry, 0] });      // (on a post: a painted back, so from behind it's a board, not nothing)
      if (y - bh / 2 < 1.75) { const ax = Math.abs(Math.cos(ry)) > 0.5; blk(ax ? x - bw / 2 : x - 0.04, ax ? z - 0.04 : z - bw / 2, ax ? x + bw / 2 : x + 0.04, ax ? z + 0.04 : z + bw / 2, y + bh / 2); } }      // (low enough to walk your head into: solid)
    return m; };
  { // the pub's big roadside sign (from the photo): two tall dark posts, a capped maroon board with the name in gold,
    // the white restaurant board, then the black event boards hung under it; shrubs and a low wall round its feet
    const sx = 4.3, sz = -23.2, DK = 0x1e1a18;
    for (const dx of [-1.15, 1.15]) { S(bev(0.2, 4.9, 0.2, 0.015), DK, PAINT, 0.35, [sx + dx, 2.45, sz]); S(bev(0.26, 0.08, 0.26, 0.012), DK, PAINT, 0.35, [sx + dx, 0.04, sz]);   // (2.31.193) posts on plinths, moulded caps
      S(turned([[0.13, 0], [0.13, 0.03], [0.1, 0.06], [0.06, 0.1], [0, 0.12]], 4).rotateY(Math.PI / 4), DK, PAINT, 0.4, [sx + dx, 5.06, sz]); blk(sx + dx - 0.14, sz - 0.12, sx + dx + 0.14, sz + 0.12, 5); }
    S(bev(2.9, 0.16, 0.26, 0.03, 2), DK, PAINT, 0.35, [sx, 4.98, sz]); S(bev(2.1, 0.08, 0.22, 0.02), DK, PAINT, 0.35, [sx, 3.05, sz]);
    const maroon = canvasTex(384, 384, (g, w, h) => { g.fillStyle = '#7a1424'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d4af37'; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8c45a'; g.font = 'italic 700 46px Georgia, serif'; g.fillText('The', w / 2, 70); g.font = 'italic 700 64px Georgia, serif'; g.fillText('Oysterfleet', w / 2, 130);
      g.font = 'italic 700 46px Georgia, serif'; g.fillText('Hotel  Pub', w / 2, 215); g.fillText('&', w / 2, 268); g.fillText('Restaurant', w / 2, 322); });
    for (const [dz, ry] of [[0.07, 0], [-0.07, Math.PI]]) k.label('pubsign', 1.9, 1.85, [sx, 4.0, sz + dz], [0, ry, 0], { tex: maroon });
    S(bev(2.0, 1.95, 0.12, 0.02), DK, PAINT, 0.35, [sx, 4.0, sz]); for (const d of [-1, 1]) for (const [w, h, ox, oy] of [[2.0, 0.04, 0, 0.955], [2.0, 0.04, 0, -0.955], [0.04, 1.95, 0.98, 0], [0.04, 1.95, -0.98, 0]]) S(bev(w, h, 0.02, 0.008), 0xc9a24a, METAL, 0.6, [sx + ox, 4.0 + oy, sz + d * 0.07]);   // the gilt edge
    // each board hangs on two S-hooks from the one above it (the first from the lower rail)
    const hang = (text, y, hh, o, top) => { S(bev(2.04, hh + 0.08, 0.1, 0.015), DK, PAINT, 0.35, [sx, y, sz]); for (const [dz, ry] of [[0.051, 0], [-0.051, Math.PI]]) board(text, sx, sz + dz, ry, 1.96, hh, y, o);
      const yt = y + (hh + 0.08) / 2; for (const dx of [-0.8, 0.8]) S(new THREE.CylinderGeometry(0.006, 0.006, top - yt, 6), 0x2a2a2a, METAL, 0.55, [sx + dx, (top + yt) / 2, sz]); };
    if (late()) await breath(); hang('The Lighthouse\nRestaurant', 2.6, 0.62, { bg: '#fbfaf6', fg: '#1b3a5a', border: '#8a8a8a', size: 64 }, 3.01);
    if (late()) await breath(); hang('SUNDAY CARVERY\nALL YOU CAN EAT · 12 TIL 4\n(RONNIE — ONE PLATE. WE MEAN IT.)', 1.81, 0.72, { bg: '#121212', fg: '#f4f0e6', border: '#c9a24a', size: 46 }, 2.25);
    hang('LIVE TONIGHT\nTHE BALTI BOYS', 1.05, 0.6, { bg: '#121212', fg: '#e53935', border: null, size: 64 }, 1.41);
    k.halo(sx, 3.2, sz - 0.5, 1.4, 0xfff0c0);
    // the VACANCIES board on its own black posts, along the hedge
    for (const dx of [-0.5, 0.5]) { S(bev(0.1, 1.9, 0.1, 0.012), DK, PAINT, 0.35, [6.35 + dx, 0.95, -23.4]); S(turned([[0.065, 0], [0.065, 0.02], [0.03, 0.05], [0, 0.06]], 4).rotateY(Math.PI / 4), DK, PAINT, 0.4, [6.35 + dx, 1.9, -23.4]); }
    for (const [dz, ry] of [[0.04, 0], [-0.04, Math.PI]]) board('THE OYSTERFLEET\nVACANCIES\nCHEF\n(MUST NOT EAT THE STOCK)', 6.35, -23.4 + dz, ry, 0.95, 0.95, 1.35, { bg: '#121212', fg: '#f4f0e6', border: '#c9a24a', size: 44 });
    // the low walls along the pavement (brick, a black sleeper edge to the bed) and the shrubs under the sign
    k.texBox(6.47, 0.42, 0.24, 3.785, 0.21, -23.83, brick, { tile: 0.9 }); S(bev(6.47, 0.06, 0.32, 0.015, 2), 0xb8b0a4, STONE, 0.12, [3.785, 0.45, -23.83]);   // (stopped at the pier)
    for (const [w, d, x, z] of [[4.2, 0.18, -2.2, -23.86], [0.18, 1.5, -4.25, -23.1]]) for (let i = 0; i < 2; i++) S(bev(w, 0.155, d, 0.012), [0x4a4038, 0x54483c][i], 1, 0.15, [x, 0.08 + i * 0.16, z]);   // sleepers, two high
    leafyBall(k, 2.55, 0.55, -22.75, 0.6, { n: 120, r: 0.13, core: 0 }); leafyBall(k, 6.05, 0.5, -22.65, 0.5, { n: 90, r: 0.12, core: 0 });
    if (late()) await breath(); leafyBall(k, -1.2, 0.5, -23.1, 0.55, { n: 110, r: 0.13, core: 0 });
    // the brick planters along the front with spiky palms (on the verge, off the pavement)
    for (const [x, z] of [[-0.5, -15.75], [-2.6, -15.75]]) { k.texBox(1.3, 0.55, 0.7, x, 0.275, z, brick, { tile: 0.9 }); for (const [w, d, ox, oz] of [[1.3, 0.08, 0, -0.34], [1.3, 0.08, 0, 0.34], [0.08, 0.6, -0.61, 0], [0.08, 0.6, 0.61, 0]]) S(bev(w, 0.05, d, 0.012, 2), 0xb8b0a4, STONE, 0.12, [x + ox, 0.575, z + oz]);   // the coping round its top
      S(bev(1.14, 0.02, 0.6, 0.008), 0x3a2a1c, STONE, 0.05, [x, 0.56, z]); for (let i = 0; i < 14; i++) S(bev(0.05, 0.012, 0.03, 0.004), 0x6a4a2a, 1, 0.1, [x - 0.5 + (i * 0.37) % 1.0, 0.574, z - 0.22 + (i * 0.23) % 0.44], [0, i, 0]);   // soil, bark chips
      S(turned([[0.06, 0], [0.05, 0.1], [0.045, 0.35], [0.04, 0.42]], 8), 0x6a5040, 1, 0.1, [x, 0.57, z]);   // the palm's stubby trunk
      for (let i = 0; i < 16; i++) { const L = 0.55 + (i % 3) * 0.15, sh = new THREE.Shape(); sh.moveTo(-0.022, 0); sh.quadraticCurveTo(-0.03, L * 0.5, 0, L); sh.quadraticCurveTo(0.03, L * 0.5, 0.022, 0); sh.lineTo(-0.022, 0);   // the blades: a tapering strap, folded, arching out
        const g = new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: false, curveSegments: 4 }), q = g.attributes.position; for (let j = 0; j < q.count; j++) { const t = q.getY(j) / L; q.setZ(j, Math.abs(q.getX(j)) * 0.4 + t * t * 0.2); }
        g.rotateX(-0.1); g.rotateZ(0.25 + (i % 4) * 0.18); g.rotateY(i * 2.4); g.translate(x, 0.95, z); k.parts.push(tag(part(g, i % 2 ? 0x3f7a2e : 0x2e6a26), 0, 0.3)); } }
  }
  post(6.15, -12.4); board('STAFF PARKING ONLY\nALL OTHERS WILL BE CLAMPED (OR SHOUTED AT BY IAN)', 6.15, -12.4, Math.PI / 2, 1.0, 0.5, 1.85, { bg: '#ffffff', fg: '#c62828', border: '#c62828', size: 46, back: true });
  post(6.15, -10.55); board('RESERVED\nLEWIS\n(STAFF)', 6.15, -10.55, Math.PI / 2, 0.55, 0.55, 1.85, { bg: '#1b3a2a', fg: '#ffffff', border: '#d4af37', size: 64, back: true });
  post(0.75, -21.3); board('DISABLED BADGE HOLDERS ONLY', 0.75, -21.3, Math.PI, 0.55, 0.5, 1.85, { bg: '#1f5fa8', fg: '#fff', border: '#fff', size: 52, back: true });
  post(16.2, -23.0); board('CUSTOMER PARKING · MAX 3 HOURS\nNO OVERNIGHT SLEEPING IN CARS (THIS MEANS YOU, RONNIE)', 16.2, -23.0, -Math.PI / 2, 1.1, 0.6, 1.8, { bg: '#ffffff', fg: '#1b3a2a', border: '#1b3a2a', size: 40 , back: true });
  post(7.4, -21.4); board('WAY OUT \uE052', 7.4, -21.4, Math.PI, 0.6, 0.25, 2.0, { bg: '#1b8a3a', fg: '#fff', border: null, size: 60 , back: true });

  // ---------------------------------------------------------------- the cars
  const cars = [
    { x: 3.93, z: -19.22, ry: Math.PI, col: 0x2a5aa8, kind: 'hatch', plate: 'RN21 OYS' },
    { x: 6.07, z: -19.22, ry: Math.PI, col: 0xb8bcc2, kind: 'saloon', plate: 'GU19 PNT' },
    { x: 14.05, z: -20.65, ry: Math.PI / 2, col: 0x1a1a1c, kind: 'suv', plate: 'BD70 KFC' },
    { x: 14.05, z: -18.15, ry: Math.PI / 2, col: 0xf2f2f0, kind: 'hatch', plate: 'WH23 HAM' },
    { x: 14.05, z: -13.15, ry: Math.PI / 2, col: 0x2e5a3a, kind: 'estate', plate: 'LF66 YNW' },
    { x: 14.05, z: -10.65, ry: Math.PI / 2, col: 0x8a1a24, kind: 'saloon', plate: 'CF18 PAL' },
    { x: LEWIS_CAR.x, z: LEWIS_CAR.z, ry: -Math.PI / 2, col: 0xc8102e, kind: 'hatch', plate: 'LE7 WIS', smashed: true },
    { x: 8.62, z: -8.43, ry: -Math.PI / 2, col: 0x3a3e44, kind: 'saloon', plate: 'ST4 FF1' },
  ];
  if (late()) await breath(); for (const c of cars) { if (late()) await breath(); car(k, scene, c, P); }
  // a lone trolley someone's left in the empty bay
  // (2.31.194) a wire basket (a rolled rim, wires down the sides and ends, a grid floor), the tube chassis down to four
  // castors on swivel forks, a bottom tray, the handle with its red grip and the coin lock
  { const x = 14.6, z = -15.6, W = 0x9aa0a6, V = (a, b, c) => new THREE.Vector3(x + a, b, z + c);
    const rod = (p, q, r, col = W) => { const d = new THREE.Vector3().subVectors(q, p), g = new THREE.CylinderGeometry(r, r, d.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); S(g, col, METAL, 0.65, [(p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2]); };
    const X0 = 0.27, Z0 = 0.42, Y0 = 0.46, Y1 = 0.9;
    for (const y of [Y0, Y1]) { const r = y === Y1 ? 0.008 : 0.005; for (const sx of [-1, 1]) rod(V(sx * X0, y, -Z0), V(sx * X0, y, Z0), r); for (const sz of [-1, 1]) rod(V(-X0, y, sz * Z0), V(X0, y, sz * Z0), r); }
    for (let i = 1; i < 17; i++) { const c = -Z0 + i * 2 * Z0 / 17; for (const sx of [-1, 1]) rod(V(sx * X0, Y0, c), V(sx * X0, Y1, c), 0.0025); rod(V(-X0, Y0, c), V(X0, Y0, c), 0.0025); }
    for (let i = 1; i < 11; i++) { const c = -X0 + i * 2 * X0 / 11; for (const sz of [-1, 1]) rod(V(c, Y0, sz * Z0), V(c, Y1, sz * Z0), 0.0025); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { rod(V(sx * 0.25, 0.1, sz * 0.32), V(sx * X0, Y0, sz * (sz > 0 ? Z0 : Z0 - 0.04)), 0.012);   // the chassis legs
      S(bev(0.04, 0.03, 0.05, 0.006), 0x333333, METAL, 0.5, [x + sx * 0.25, 0.095, z + sz * 0.32]); S(bev(0.035, 0.04, 0.02, 0.004), 0x333333, METAL, 0.5, [x + sx * 0.25, 0.06, z + sz * 0.32 - 0.02]);   // the swivel fork
      S(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 14).rotateZ(Math.PI / 2), 0x111111, LEATHER, 0.2, [x + sx * 0.25, 0.04, z + sz * 0.32 - 0.03]); }
    for (const sx of [-1, 1]) rod(V(sx * 0.25, 0.22, -0.32), V(sx * 0.25, 0.22, 0.32), 0.008); for (let i = 0; i < 7; i++) rod(V(-0.25, 0.22, -0.3 + i * 0.1), V(0.25, 0.22, -0.3 + i * 0.1), 0.003);   // the bottom tray
    for (const sx of [-1, 1]) rod(V(sx * X0, Y1, Z0), V(sx * 0.29, 0.98, Z0 + 0.06), 0.01);   // the handle's arms, its grip
    S(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 12).rotateZ(Math.PI / 2), 0xd32f2f, PAINT, 0.5, [x, 0.98, z + Z0 + 0.06]); S(bev(0.07, 0.05, 0.04, 0.008), 0xffd400, PAINT, 0.45, [x + 0.15, 0.94, z + Z0 + 0.04]);   // the coin lock
    blk(x - 0.35, z - 0.45, x + 0.35, z + 0.45, 1); }

  // ---------------------------------------------------------------- round about: houses across the road and down the side
  if (late()) await breath(); terrace(k, scene, { ox: 24, oz: -34.2, ry: Math.PI, n: 7, w: 5.0, D: 7.6, garden: 1.2, brick, seed: 11 });
  if (late()) await breath(); terrace(k, scene, { ox: -12, oz: -34.2, ry: Math.PI, n: 6, w: 4.8, D: 7.4, garden: 1.2, brick, seed: 17 });
  if (late()) await breath(); terrace(k, scene, { ox: -42, oz: -34.2, ry: Math.PI, n: 5, w: 5.0, D: 7.6, garden: 1.2, brick, seed: 23 });
  if (late()) await breath(); terrace(k, scene, { ox: 21.0, oz: 15.5, ry: Math.PI / 2, n: 8, w: 4.8, D: 7.5, garden: 2.0, brick, seed: 29 });
  // a corner shop over the road: a flat-fronted shop, its fascia, a canopy, shutters half up, an A-board
  if (late()) await breath(); { const x = 30, z = -35.5; k.texBox(9, 6.2, 8, x, 3.1, z - 4, brick, { tile: 1 }); k.box(9.2, 0.2, 8.2, x, 6.3, z - 4, 0x5a5650);
    k.box(8.6, 2.4, 0.08, x, 1.4, z + 0.02, 0x1d2a33); k.box(8.8, 0.7, 0.2, x, 3.0, z + 0.06, 0x1b6a3a);
    if (late()) await breath(); k.label('OYSTERFLEET STORES · NEWS · OFF LICENCE · OPEN TIL LATE', 8.4, 0.55, [x, 3.0, z + 0.17], [0, 0, 0], { bg: '#1b6a3a', fg: '#fff', border: null, size: 60 });
    if (late()) await breath(); for (let i = 0; i < 4; i++) k.box(1.9, 0.9, 0.03, x - 3.15 + i * 2.1, 2.1, z + 0.08, 0x9aa0a6); k.halo(x, 2.6, z + 0.6, 2.5, 0xfff4d0); }
  // street lamps along the road, a bus stop, a couple of cars parked on the far side
  for (let x = -40; x <= 40; x += 13) { k.cyl(0.06, 0.09, 5.48, x, 2.86, -32.0, 0x3a3e44, 8); k.box(0.07, 0.07, 1.2, x, 5.5, -31.45, 0x3a3e44); k.box(0.5, 0.12, 0.25, x, 5.45, -30.9, 0x2a2e34); k.box(0.42, 0.03, 0.2, x, 5.38, -30.9, 0xfff4d0); k.halo(x, 5.3, -30.9, 1.4, 0xfff0c0); }
  { const x = -6, z = -32.2; k.box(3.2, 0.06, 1.3, x, 2.45, z, 0x2a2e34); for (const dx of [-1.5, 1.5]) k.cyl(0.04, 0.04, 2.45, x + dx, 1.22, z - 0.5, 0x2a2e34, 8); k.box(3.1, 2.1, 0.03, x, 1.3, z - 0.62, 0x8ea6ba); k.box(3.0, 0.06, 0.3, x, 0.45, z - 0.4, 0x6a6e74);
    k.cyl(0.04, 0.04, 2.68, x + 2.2, 1.46, z + 0.5, 0x6a6e74, 8); k.box(0.45, 0.45, 0.04, x + 2.2, 2.6, z + 0.5, 0xd32f2f); k.label('BUS', 0.36, 0.14, [x + 2.2, 2.6, z + 0.53], [0, 0, 0], { bg: '#d32f2f', fg: '#fff', border: null, size: 80 }); }
  if (late()) await breath(); for (const c of [{ x: -20, z: -30.2, ry: Math.PI / 2, col: 0x6a7a8a, kind: 'hatch', plate: 'KE12 BAB' }, { x: 2, z: -30.2, ry: Math.PI / 2, col: 0xd8c08a, kind: 'estate', plate: 'MU62 FTR' }, { x: 26, z: -26.2, ry: -Math.PI / 2, col: 0x5a1a4a, kind: 'saloon', plate: 'BU66 OFF' }]) { if (late()) await breath(); car(k, scene, c, P); }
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
