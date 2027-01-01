// Proper furniture for Lewis's house: soft sofas and armchairs (rounded cushions, plump arms,
// tilted back cushions, scatter pillows, a throw, little feet), kitchen unit fronts (doors,
// drawers, handles, kick plinth), a TV with a picture on, stair carpet with brass rods, a
// boarded fence, wheelie bins.
import * as THREE from './three.js';
import { RoundedBoxGeometry } from './roundbox.js';
import { part } from '../geo.js'; import { cyl } from './three.js';
import { canvasTex, canvasGone } from '../textures.js';
import { bev, cushion, turned, WOOD, FABRIC, METAL, GLAZE, PAINT } from './surface.js';
import { put, onWall, framedFront, barHandle } from './gardenfit.js';

const UP = new THREE.Vector3(0, 1, 0);
const rbox = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

// a sofa (or armchair when seats = 1). Faces local -z, like the chairs; ry turns it. Piped seat cushions with a
// little dome, buttoned back cushions leaning back, scroll arms with a front panel, a piped base on turned feet,
// scatter pillows, a fringed throw
export function sofa(k, { x, z, len, depth = 0.88, ry = 0, color = 0x5a6a7a, seats = 3, armL = true, armR = true, pillows = 2, throwCol = null, back = true }) {
  const c = Math.cos(ry), s = Math.sin(ry), P = put(k, x, z, ry);
  const arm = 0.18, inner = len - (armL ? arm : 0) - (armR ? arm : 0), x0 = -len / 2 + (armL ? arm : 0);
  const dark = shade(color, 0.8), light = shade(color, 1.08), welt = shade(color, 0.66);
  const F = (g, col, lx, y, lz, rot = [0, 0, 0]) => P(g, col, FABRIC, lx, y, lz, rot, { gloss: 0.07 });
  const cord = (L, col, lx, y, lz, along = 'x', rot = [0, 0, 0]) => { const g = new THREE.CylinderGeometry(0.0065, 0.0065, L, 6); if (along === 'x') g.rotateZ(Math.PI / 2); else if (along === 'z') g.rotateX(Math.PI / 2); F(g, col, lx, y, lz, rot); };
  F(rbox(len - 0.04, 0.24, depth - 0.06, 0.03), dark, 0, 0.2, 0.0);                                        // the base
  cord(len - 0.08, welt, 0, 0.316, -depth / 2 + 0.032); cord(len - 0.08, welt, 0, 0.084, -depth / 2 + 0.032);   // its piping
  for (const lx of [-len / 2 + 0.08, len / 2 - 0.08]) for (const lz of [-depth / 2 + 0.08, depth / 2 - 0.1])      // turned feet with a brass cup
    { P(turned([[0.0, 0], [0.02, 0], [0.024, 0.012], [0.019, 0.03], [0.022, 0.052], [0.03, 0.07], [0.03, 0.08], [0, 0.08]], 10), 0x2a1a10, WOOD, lx, 0, lz, [0, 0, 0], { gloss: 0.5, grain: UP });
      P(turned([[0, 0], [0.021, 0], [0.022, 0.012], [0, 0.012]], 10), 0xc9a24a, METAL, lx, 0, lz, [0, 0, 0], { gloss: 0.85 }); }
  const sw = inner / seats;
  for (let i = 0; i < seats; i++) {
    const lx = x0 + sw * (i + 0.5), cd = depth - 0.24;
    F(cushion(sw - 0.02, 0.15, cd, 0.05, 0.016), light, lx, 0.39, -0.08);                                   // seat cushion, a little dome
    for (const y of [0.39 + 0.066, 0.39 - 0.066]) cord(sw - 0.1, welt, lx, y, -0.08 - cd / 2 + 0.01);      // piped along its front
    if (k.seats) k.seats.push({ x: x + lx * c - 0.06 * s, z: z - lx * s - 0.06 * c, yaw: ry + Math.PI, h: 0.465 });      // (sat on the cushion: hips a little forward of the back cushions)
    if (k.colliders) { const hw = sw / 2 - 0.04, z0 = -0.08 - cd / 2 + 0.02, z1 = Math.min(-0.08 + cd / 2, depth / 2 - 0.33), mz = (z0 + z1) / 2, hd = (z1 - z0) / 2;      // the cushion's top, in front of the back
      const wx = x + lx * c + mz * s, wz = z - lx * s + mz * c, square = Math.abs(c) < 1e-6 || Math.abs(s) < 1e-6;      // (turned at an angle: the biggest square inside it)
      const ex = square ? Math.abs(c) * hw + Math.abs(s) * hd : Math.min(hw, hd) / (Math.abs(c) + Math.abs(s)), ez = square ? Math.abs(s) * hw + Math.abs(c) * hd : ex;
      k.colliders.push({ min: new THREE.Vector3(wx - ex, 0.3, wz - ez), max: new THREE.Vector3(wx + ex, 0.47, wz + ez) }); }      // so food put on a sofa stays on it
    if (back) { const by = 0.66, bz = depth / 2 - 0.22, t = -0.16;
      F(rbox(sw - 0.03, 0.46, 0.2, 0.08), light, lx, by, bz, [t, 0, 0]);                                   // back cushion, leaning back
      for (const [bx, yy] of [[-0.12, 0.08], [0.12, 0.08], [0, -0.07]]) if (sw > 0.4 || bx === 0) {          // buttoned
        const ly = yy, lz = -0.1, wy = by + ly * Math.cos(t) - lz * Math.sin(t), wz = bz + ly * Math.sin(t) + lz * Math.cos(t);
        F(new THREE.SphereGeometry(0.013, 8, 6).scale(1, 1, 0.5), welt, lx + bx * (sw / 0.6), wy, wz, [t, 0, 0]); } }
  }
  if (back) { F(rbox(len - 0.02, 0.62, 0.16, 0.05), color, 0, 0.55, depth / 2 - 0.08);                    // the frame behind
    for (const lz of [depth / 2 - 0.154, depth / 2 - 0.006]) cord(len - 0.1, welt, 0, 0.855, lz); }
  for (const [on, lx, sd] of [[armL, -len / 2 + arm / 2, -1], [armR, len / 2 - arm / 2, 1]]) if (on) {
    F(rbox(arm, 0.42, depth - 0.02, 0.07), color, lx, 0.39, 0);                                           // plump rounded arms
    F(cushion(arm + 0.02, 0.1, depth, 0.05, 0.012), light, lx, 0.6, 0);                                  // the scroll on top
    for (const ox of [-1, 1]) cord(depth - 0.06, welt, lx + ox * (arm / 2 + 0.004), 0.56, 0, 'z');
    F(rbox(arm - 0.02, 0.36, 0.03, 0.012), light, lx, 0.42, -depth / 2 + 0.012);                          // the front panel
    void sd;
  }
  const PILL = [0xd8c8a0, 0xb84a3a, 0xe8e0d0, 0x3a5a4a];
  for (let i = 0; i < pillows; i++) { const j = Math.floor(i / 2) * 0.42, lx = i % 2 ? len / 2 - (armR ? arm : 0) - 0.2 - j : -len / 2 + (armL ? arm : 0) + 0.2 + j, rot = [-0.3, (i % 2 ? -0.3 : 0.3), (i % 2 ? 0.15 : -0.15)];
    F(cushion(0.36, 0.11, 0.34, 0.05, 0.03).rotateX(-Math.PI / 2), PILL[i % 4], lx, 0.62, depth / 2 - 0.36, rot);   // plump scatter pillows, piped round the edge
    const pg = new THREE.TorusGeometry(0.24, 0.006, 4, 4); pg.rotateZ(Math.PI / 4); pg.scale(1.04, 0.98, 1);
    F(pg, shade(PILL[i % 4], 0.7), lx, 0.62, depth / 2 - 0.36, rot); }
  if (throwCol != null) { const tx = len / 2 - (armR ? arm : 0) - 0.3, dk = shade(throwCol, 0.75);
    F(bev(0.5, 0.012, depth - 0.1, 0.005), throwCol, tx, 0.484, -0.06, [0, 0.1, 0]); F(bev(0.5, 0.42, 0.012, 0.005), throwCol, tx, 0.27, -depth / 2 + 0.03, [0, 0.1, 0]);
    for (const yy of [0.4, 0.32, 0.24]) F(bev(0.5, 0.02, 0.014, 0.004), dk, tx, yy, -depth / 2 + 0.03, [0, 0.1, 0]);          // woven stripes
    for (let j = 0; j < 12; j++) F(bev(0.008, 0.05, 0.008, 0.002), dk, tx - 0.23 + j * 0.042, 0.04, -depth / 2 + 0.03 - Math.sin(0.1) * (-0.23 + j * 0.042), [0, 0.1, 0]); }   // fringe
  // footprint for walking / collisions
  const hx = Math.abs(c) * len / 2 + Math.abs(s) * depth / 2, hz = Math.abs(s) * len / 2 + Math.abs(c) * depth / 2;
  k.blockers.push({ x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, y1: 0.75 });
}

// kitchen unit fronts on one face of a run of base units: shaker doors under a drawer each, bar handles on stand-offs,
// the recessed kick plinth. axis 'x' = the face runs along x at z = c; d = which way it faces
export function unitFronts(k, axis, c, a0, a1, d, col = 0xf2f2ee, skip = []) {
  const n = Math.max(1, Math.round((a1 - a0) / 0.6)), w = (a1 - a0) / n, hand = 0x9aa0a6;
  const along = axis === 'x' ? 1 : -1, sd = (axis === 'x' ? -d : d) * along;      // (which way local x runs along the face)
  const PL = onWall(k, axis, c, (a0 + a1) / 2, d);
  PL(bev(a1 - a0, 0.1, 0.012, 0.003), 0x2a2a2a, PAINT, 0, 0.05, -0.006, [0, 0, 0], { gloss: 0.3 });     // the kick plinth
  for (let i = 0; i < n; i++) {
    const m = a0 + w * (i + 0.5); if (skip.some(([s0, s1]) => m > s0 && m < s1)) continue;
    const P = onWall(k, axis, c, m, d), hs = (i % 2 ? -1 : 1) * sd;
    framedFront(P, col, PAINT, 0, 0.43, 0, w - 0.008, 0.64, { rail: 0.06, gloss: 0.45, fielded: false });     // the door
    framedFront(P, shade(col, 0.98), PAINT, 0, 0.825, 0, w - 0.008, 0.13, { rail: 0.035, gloss: 0.45, fielded: false });   // the drawer
    barHandle(P, hand, 0, 0.825, -0.0105, 0.14); barHandle(P, hand, hs * (w / 2 - 0.032), 0.6, -0.018, 0.14, true);
  }
}

// a flat-screen TV on a stand (or a wall bracket), a picture on it (the football: Spurs losing), a soundbar
export function tv(k, scene, { x, y, z, ry, w = 1.25, wall = false }) {
  const h = w * 0.58, c = Math.cos(ry), s = Math.sin(ry), P = put(k, x, z, ry, y), B = 0x111111;
  P(bev(w, h, 0.018, 0.006, 2), B, PAINT, 0, 0, -0.011, [0, 0, 0], { gloss: 0.7 });                       // the bezel and panel
  P(bev(w * 0.86, h * 0.8, 0.02, 0.02, 3), 0x1a1a1c, PAINT, 0, -h * 0.04, 0.005, [0, 0, 0], { gloss: 0.35 });   // the back, thicker in the middle
  P(bev(w * 0.12, 0.008, 0.004, 0.002), 0x2a2a2a, PAINT, 0, -h / 2 + 0.006, -0.021, [0, 0, 0], { gloss: 0.6 });
  P(new THREE.CylinderGeometry(0.003, 0.003, 0.002, 6).rotateX(Math.PI / 2), 0xd03020, GLAZE, w * 0.42, -h / 2 + 0.006, -0.021, [0, 0, 0], { gloss: 0.9 });   // standby light
  const bar = (by, bz) => { P(bev(0.8, 0.07, 0.08, 0.02, 2), 0x222222, PAINT, 0, by, bz, [0, 0, 0], { gloss: 0.35 });        // the soundbar: a grille and end caps
    for (let i = 0; i < 26; i++) P(bev(0.004, 0.05, 0.004, 0.0015), 0x0e0e0e, PAINT, -0.35 + i * 0.028, by, bz - 0.04, [0, 0, 0], { gloss: 0.2 });
    for (const t of [-1, 1]) P(bev(0.012, 0.072, 0.082, 0.006), 0x3a3a3a, METAL, t * 0.4, by, bz, [0, 0, 0], { gloss: 0.6 }); };
  if (wall) { P(bev(0.4, 0.3, 0.02, 0.004), 0x2a2a2a, METAL, 0, 0, 0.055, [0, 0, 0], { gloss: 0.5 });
    for (const t of [-1, 1]) P(bev(0.04, 0.32, 0.04, 0.006), 0x2a2a2a, METAL, t * 0.12, 0, 0.035, [0, 0, 0], { gloss: 0.5 });      // bracket arms
    bar(-h / 2 - 0.09, 0.0); }
  else { P(turned([[0.0, 0], [0.03, 0], [0.026, 0.03], [0.022, 0.082], [0, 0.082]], 12), 0x1a1a1a, METAL, 0, -h / 2 - 0.082, 0.02, [0, 0, 0], { gloss: 0.6 });   // the neck
    P(turned([[0, 0], [0.2, 0], [0.2, 0.006], [0.17, 0.016], [0, 0.016]], 32).scale(1, 1, 0.5), 0x1a1a1a, METAL, 0, -h / 2 - 0.082, 0.02, [0, 0, 0], { gloss: 0.6 });   // oval foot (on the unit)
    bar(-h / 2 - 0.046, -0.14);
    P(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 5), 0x111111, PAINT, 0.05, -h / 2 - 0.04, 0.05); }          // the cable
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), new THREE.MeshBasicMaterial({ map: matchTex(), color: 0xdddddd }));
  scr.position.set(x - 0.021 * s, y, z - 0.021 * c); scr.rotation.y = ry + Math.PI; scene.add(scr);
  scr.userData.tv = { w: w - 0.04, h: h - 0.04 };          // (you can put a video on it)
  return scr;
}
function matchTex() {
  return canvasTex(512, 296, (g, w, h) => {
    g.fillStyle = '#2f8a3a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 48) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x, 0, 24, h); }
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.strokeRect(20, 30, w - 40, h - 50); g.beginPath(); g.moveTo(w / 2, 30); g.lineTo(w / 2, h - 20); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2 + 5, 40, 0, 7); g.stroke();
    for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#c8102e'; const px = 40 + ((i * 97) % (w - 80)), py = 50 + ((i * 53) % (h - 90)); g.fillRect(px, py, 6, 12); }
    g.fillStyle = '#111'; g.fillRect(10, 8, 168, 26); g.fillStyle = '#fff'; g.font = '700 16px Arial'; g.fillText('TOT 0 - 3 ARS  78:12', 18, 27);
  });
}

// carpet up the stairs, wrapped over each nosing and held with brass rods in brackets; the bare painted treads
// either side of it get a rounded nosing
export function stairRunner(k, { x0, x1, zTop, step = 0.34, rise = 0.2, n = 13, col = 0x7a2a3a }) {
  const w = x1 - x0, mx = (x0 + x1) / 2, P = put(k, mx, 0, 0), dk = shade(col, 0.8);
  const along = (r, L) => new THREE.CylinderGeometry(r, r, L, 10).rotateZ(Math.PI / 2);
  for (let i = 0; i < n; i++) {
    const zf = zTop - i * step, yt = rise * (i + 1);           // front edge (nosing) of step i, its top
    k.box(w, 0.012, step - 0.022, mx, yt + 0.006, zf - step / 2 - 0.006, col);                               // on the tread
    k.box(w, rise - 0.03, 0.012, mx, rise * i + rise / 2 - 0.01, zf + 0.006, col);                           // down the riser
    P(along(0.017, w), col, FABRIC, 0, yt - 0.005, zf - 0.001, [0, 0, 0], { gloss: 0.05 });                // over the nosing
    for (const t of [-1, 1]) P(bev(0.008, 0.016, step - 0.03, 0.003), dk, FABRIC, t * (w / 2 - 0.004), yt + 0.012, zf - step / 2, [0, 0, 0], { gloss: 0.05 });   // bound edges
    P(along(0.007, w + 0.05), 0xc8a050, METAL, 0, rise * i + 0.016, zf + 0.022, [0, 0, 0], { gloss: 0.9 });  // brass rod
    for (const t of [-1, 1]) { P(bev(0.016, 0.03, 0.02, 0.004), 0xc8a050, METAL, t * (w / 2 + 0.03), rise * i + 0.018, zf + 0.012, [0, 0, 0], { gloss: 0.85 });   // brackets
      P(new THREE.SphereGeometry(0.01, 8, 6), 0xc8a050, METAL, t * (w / 2 + 0.03), rise * i + 0.016, zf + 0.026, [0, 0, 0], { gloss: 0.9 }); }   // finials
    for (const t of [-1, 1]) { const a = t < 0 ? -0.525 : w / 2, b = t < 0 ? -w / 2 : 0.525;
      P(along(0.014, b - a), 0xf0ece4, PAINT, (a + b) / 2, yt - 0.006, zf + 0.004, [0, 0, 0], { gloss: 0.4 }); }       // white nosing, either side
  }
}

// close-boarded fence panels: vertical boards with gaps and grain
let _fenceTex = null;
export function fenceTex() {
  return (_fenceTex && !canvasGone(_fenceTex)) ? _fenceTex : (_fenceTex = canvasTex(256, 256, (g, w, h) => {
    for (let x = 0, i = 0; x < w; x += 21, i++) {
      g.fillStyle = ['#8a5a32', '#7e5230', '#946238', '#80542e'][i % 4]; g.fillRect(x, 0, 20, h);
      for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(50,25,10,0.18)'; g.beginPath(); g.moveTo(x + 3 + k * 3, 0); g.bezierCurveTo(x + 2 + k * 3, h * 0.3, x + 5 + k * 3, h * 0.7, x + 3 + k * 3, h); g.stroke(); }
      g.fillStyle = 'rgba(20,10,4,0.75)'; g.fillRect(x + 20, 0, 1, h);
      if (i % 3 === 0) { g.fillStyle = 'rgba(40,20,8,0.6)'; g.beginPath(); g.ellipse(x + 10, 60 + i * 13 % 150, 3, 5, 0, 0, 7); g.fill(); }   // knots
    }
  }));
}

// a wheelie bin: a tapered tub with ribs and a rim, a hinged lid with a lip and grip, the handle bar on its
// lugs, wheels with hubs on an axle, a number painted on. (Prop Hunt's bin is this same bin.)
export function wheelieBin(k, { x, z, ry = 0, col = 0x1a1a1a, lidCol = null }) {
  const c = Math.cos(ry), s = Math.sin(ry), dk = shade(col, 0.7), lc = lidCol ?? shade(col, 1.2);
  const P = (geo, colr, lx, y, lz, rot = [0, 0, 0]) => k.parts.push(part(geo, colr, [x + lx * c + lz * s, y, z - lx * s + lz * c], [rot[0], ry + rot[1], rot[2]]));
  const tub = rbox(0.58, 0.95, 0.7, 0.04), q = tub.attributes.position;
  for (let i = 0; i < q.count; i++) { const t = (q.getY(i) + 0.475) / 0.95, f = 0.9 + 0.1 * t; q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f); }   // (narrower at the foot)
  tub.computeVertexNormals(); P(tub, col, 0, 0.52, 0);
  for (const t of [-1, 1]) for (const lz of [-0.18, 0.0, 0.18]) P(rbox(0.014, 0.7, 0.05, 0.006), shade(col, 1.08), t * 0.283, 0.55, lz);   // ribs down the sides
  P(rbox(0.6, 0.04, 0.72, 0.015), shade(col, 1.1), 0, 0.975, 0);                                              // the rim
  P(rbox(0.62, 0.05, 0.76, 0.02), lc, 0, 1.02, -0.02);                                                          // lid
  P(rbox(0.62, 0.05, 0.03, 0.012), lc, 0, 0.995, -0.39);                                                        // its front lip
  P(rbox(0.16, 0.025, 0.04, 0.01), shade(lc, 0.8), 0, 1.0, -0.41);                                              // the grip under it
  for (const lx of [-0.2, 0.2]) P(cyl(0.022, 0.022, 0.08, 10), dk, lx, 1.0, 0.38, [0, 0, Math.PI / 2]);          // hinge knuckles
  P(cyl(0.02, 0.02, 0.5, 10), shade(col, 0.6), 0, 0.98, 0.39, [0, 0, Math.PI / 2]);                              // handle bar
  for (const lx of [-0.24, 0.24]) P(rbox(0.04, 0.1, 0.06, 0.012), col, lx, 0.96, 0.36);                          // its lugs
  P(cyl(0.012, 0.012, 0.62, 8), 0x555555, 0, 0.1, 0.32, [0, 0, Math.PI / 2]);                                    // axle
  for (const lx of [-0.27, 0.27]) { P(cyl(0.1, 0.1, 0.05, 16), 0x111111, lx, 0.1, 0.32, [0, 0, Math.PI / 2]);    // tyres
    P(cyl(0.055, 0.06, 0.054, 12), 0x3a3a3a, lx, 0.1, 0.32, [0, 0, Math.PI / 2]); P(cyl(0.02, 0.02, 0.058, 8), 0x8a8a8a, lx, 0.1, 0.32, [0, 0, Math.PI / 2]); }   // hubs
  P(rbox(0.5, 0.06, 0.1, 0.02), dk, 0, 0.06, -0.3);                                                            // the front foot
  P(new THREE.BoxGeometry(0.16, 0.12, 0.005), 0xf4f4f4, 0, 0.75, -0.344);                                     // the house number
  // the fine bits (inside its outline: Prop Hunt's bin): treads round the tyres, a hinge pin, ribs on the lid, scuffs on the foot
  for (const lx of [-0.27, 0.27]) for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, g = new THREE.BoxGeometry(0.05, 0.01, 0.018).rotateX(a).translate(0, Math.cos(a) * 0.102, Math.sin(a) * 0.102); P(g, 0x0a0a0a, lx, 0.1, 0.32); }
  P(cyl(0.009, 0.009, 0.52, 8), 0x8a8a8a, 0, 1.0, 0.38, [0, 0, Math.PI / 2]);
  for (const lx of [-0.15, 0.15]) P(rbox(0.03, 0.012, 0.6, 0.004), shade(lc, 1.08), lx, 1.05, -0.02);
  for (const lx of [-0.18, 0.05, 0.2]) P(rbox(0.05 + Math.abs(lx) * 0.1, 0.012, 0.004, 0.002), shade(col, 1.5), lx, 0.06, -0.351);
  { const hw = Math.abs(c) * 0.31 + Math.abs(s) * 0.4, hd = Math.abs(s) * 0.31 + Math.abs(c) * 0.4; k.blockers.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y1: 1.05 }); }      // (the bin's body, 58cm wide, and its lid)
}
