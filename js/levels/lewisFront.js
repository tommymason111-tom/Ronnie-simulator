// The front of Lewis's house and the street, built from the photo: it's the right-hand end of a terrace. White render,
// white uPVC windows with top-hung openers (net curtains behind), a flat porch canopy along the ground floor, a white
// front door with an arched fanlight and a hanging basket either side, a round bush and a lawn, a red fence with a
// lattice top on concrete posts along the pavement, a wooden side gate and fence, a block-paved drive and a brown
// garage on the right, a lamp post at the kerb, and the neighbours attached on the left (white next door, then red
// brick). Two brick chimneys on the ridge. No number and no street name (it's a real house).
// You can't get round the front (the house and the side passage block it): you see it out of the living room window
// and from any free camera, so nothing here collides, and it's all one merged mesh of colours plus a few textures.
import * as THREE from 'three';
import { part } from '../geo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex, brickTex } from './kit.js';
import { car } from './carpark.js';
import { leafyBall, leafyHedge } from './outdoor.js';
import { groundPatch } from './ground.js';

export function buildLewisFront(k, scene, { HX1, HZ1, TOP, roofMat, roofEnd }) {
  const parts = [], WHITE = 0xf4f4f0, CONC = 0x9e9c94, GLASS = 0x34404a, NET = 0xe6e6de, BRICKC = 0x8a4632;
  const B = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); parts.push(part(g, c)); };
  const C = (rt, rb, h, x, y, z, c, seg = 8) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(x, y, z); parts.push(part(g, c)); };
  const FZ = HZ1 + 0.1;                                    // Lewis's front face
  // a white uPVC window on the front (z = fz, facing +z): glass with nets, frame, mullions, the top-hung openers, a sill
  const refl = [];      // (the glass over every window's nets: one see-through mesh that reflects the sky)
  const win = (x0, x1, y0, y1, fz, panes = 2, nets = true) => { const sb = nets === null ? 0.04 : 0, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    for (const [ww, hh, xx, yy] of [[w + 0.27, 0.1, cx, y1 + 0.085], [0.1, h + 0.06 - sb, x0 - 0.085, cy + 0.005 + sb / 2], [0.1, h + 0.06 - sb, x1 + 0.085, cy + 0.005 + sb / 2]]) B(ww, hh, 0.054, xx, yy, fz + 0.027, 0xfaf6ec);   // the render surround, standing proud, hard up to the frame (sides down to the sill)
    if (nets !== null) { const g = new THREE.PlaneGeometry(w - 0.04, h - 0.04); g.translate(cx, cy, fz + 0.03); refl.push(g); }
    if (nets !== null) B(w, h, 0.02, cx, cy, fz + 0.01, nets ? NET : GLASS); if (nets !== null) B(w * 0.96, h * 0.25, 0.02, cx, y1 - h * 0.15, fz + 0.02, GLASS);
    if (nets !== null) for (const [ww, hh, xx, yy] of [[w + 0.08, 0.07, cx, y1], [w + 0.08, 0.07, cx, y0], [0.07, h, x0, cy], [0.07, h, x1, cy], [w, 0.05, cx, y1 - h * 0.3]]) B(ww, hh, 0.07, xx, yy, fz + 0.035, WHITE);
    if (nets !== null) for (let i = 1; i < panes; i++) B(0.06, h, 0.07, x0 + i * w / panes, cy, fz + 0.035, WHITE);
    if (nets !== null) for (let i = 0; i < panes; i++) { const g = new THREE.BoxGeometry(w / panes - 0.1, h * 0.27, 0.04); g.translate(0, -h * 0.135, 0); g.rotateX(-0.35); g.translate(x0 + (i + 0.5) * w / panes, y1 - 0.04, fz + 0.06); parts.push(part(g, WHITE)); }   // openers, tipped out
    if (nets !== null) B(w + 0.27, 0.05, 0.12, cx, y0 - 0.05, fz + 0.06, WHITE); };      // the sill, as wide as the surround over it

  // ---------------------------------------------------------------- Lewis's front: windows, door, porch canopy, baskets
  win(-5.6, -3.4, 0.9, 2.15, FZ, 3, null);                 // (the living room's real window: just its frame, you see in and out)
  win(-5.2, -3.6, 3.3, 4.45, FZ); win(-1.7, -0.3, 3.3, 4.45, FZ); win(2.75, 3.55, 3.3, 4.45, FZ, 1);
  win(-1.0, -0.2, 1.3, 2.1, FZ, 1);                       // the little hall window
  // the white front door with its arched fanlight (the door is the house's own, at x 1.6..2.6)
  B(1.0, 2.05, 0.03, 2.1, 1.025, FZ + 0.03, WHITE); for (const [hh, yy] of [[0.55, 0.45], [0.55, 1.2]]) B(0.7, hh, 0.02, 2.1, yy, FZ + 0.05, 0xe2e2dc);
  { const g = new THREE.CircleGeometry(0.28, 16, 0, Math.PI); g.translate(2.1, 1.62, FZ + 0.06); parts.push(part(g, GLASS)); B(0.6, 0.04, 0.03, 2.1, 1.62, FZ + 0.065, WHITE);
    for (const a of [0.6, 1.57, 2.5]) { const s = new THREE.BoxGeometry(0.025, 0.28, 0.02); s.translate(0, 0.14, 0); s.rotateZ(a - Math.PI / 2); s.translate(2.1, 1.62, FZ + 0.07); parts.push(part(s, WHITE)); } }
  B(0.06, 0.06, 0.03, 2.5, 1.0, FZ + 0.06, 0xc9a24a); B(0.18, 0.05, 0.02, 2.1, 1.3, FZ + 0.07, 0xc9a24a);      // handle, letterbox
  B(1.3, 0.1, 0.35, 2.1, 0.05, FZ + 0.17, CONC);                                                            // the step
  // the flat porch canopy right along the ground floor
  B(9.6, 0.05, 0.75, -1.3, 2.42, FZ + 0.38, 0x5a5a58); B(9.6, 0.14, 0.04, -1.3, 2.38, FZ + 0.75, WHITE); B(9.6, 0.02, 0.72, -1.3, 2.32, FZ + 0.37, 0xe8e8e2);
  // hanging baskets either side of the door
  for (const x of [1.25, 2.95]) { B(0.03, 0.03, 0.3, x, 2.05, FZ + 0.15, 0x1a1a1a); const bk = new THREE.SphereGeometry(0.15, 10, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); bk.translate(x, 1.86, FZ + 0.3); parts.push(part(bk, 0x2a2a2a));
    for (const a of [0, 2.1, 4.2]) { const p = new THREE.Vector3(x + Math.cos(a) * 0.14, 1.86, FZ + 0.3 + Math.sin(a) * 0.14), q = new THREE.Vector3(x, 2.035, FZ + 0.3), d = q.clone().sub(p), g = new THREE.CylinderGeometry(0.003, 0.003, d.length(), 4);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); parts.push(part(g, 0x1a1a1a)); }   // (the basket's chains up to the bracket)
    for (let i = 0; i < 12; i++) { const g = new THREE.IcosahedronGeometry(0.045, 0); g.translate(x + Math.cos(i * 2.4) * 0.12, 1.88 + (i % 3) * 0.03, FZ + 0.3 + Math.sin(i * 2.4) * 0.12); parts.push(part(g, [0xf2c418, 0xe8457a, 0x3f8a32, 0xf4f4f4][i % 4])); } }
  for (const x of [HX1 - 0.15, -4.4]) C(0.04, 0.04, TOP - 0.15, x, (TOP - 0.15) / 2, FZ + 0.08, WHITE);            // downpipes (white on the front)
  B(0.5, 0.4, 0.15, -6.0, 0.3, FZ + 0.08, 0xe0e0dc);                                                         // the meter box

  // ---------------------------------------------------------------- the neighbours: white next door, then red brick
  { const fz = HZ1 + 0.002;   // (on the wall: 0.01 left everything 1cm off it)
    win(-11.6, -9.6, 0.9, 2.15, fz, 3); win(-11.3, -9.8, 3.3, 4.45, fz); win(-8.6, -7.4, 3.3, 4.45, fz); win(-8.38, -7.58, 1.3, 2.1, fz, 1);      // (its surround meets the door frame)
    B(1.0, 2.05, 0.04, -6.94, 1.025, fz + 0.02, WHITE); B(5.6, 0.05, 0.7, -9.6, 2.42, fz + 0.35, 0x5a5a58); B(5.6, 0.14, 0.04, -9.6, 2.38, fz + 0.71, WHITE);
    // the red brick house on the end (its own walls, roof running on from the terrace)
    const X0 = -18.6, X1 = -12.6, D = HZ1 - 2;
    const bt = brickTex(); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set((X1 - X0) / 1.2, TOP / 1.2);
    { const m = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, TOP, D), new THREE.MeshLambertMaterial({ map: bt })); m.position.set((X0 + X1) / 2, TOP / 2, HZ1 - D / 2); scene.add(m); }
    win(-17.8, -16.0, 0.9, 2.15, HZ1 + 0.01, 2); win(-17.6, -16.2, 3.3, 4.45, HZ1 + 0.01); win(-15.0, -14.0, 3.3, 4.45, HZ1 + 0.01, 1); B(1.0, 2.05, 0.04, -14.2, 1.025, HZ1 + 0.03, 0xf0f0ea);
    // its roof: the terrace's two slopes carried on (sitting a hair above the old hipped end so it covers it), a hip at the far end
    const { za, zb, y0, R2, xa, hip } = roofEnd, mz = (za + zb) / 2, xe = X0 - 0.35, xi = xa + hip + 0.2, up = 0.025;
    const P = [[xe, y0 + up, za], [xi, y0 + up, za], [xi, y0 + R2 + up, mz], [xe + hip, y0 + R2 + up, mz], [xi, y0 + up, zb], [xe, y0 + up, zb]];
    const tri = [[0, 1, 2], [0, 2, 3], [5, 3, 2], [5, 2, 4], [5, 0, 3]], pos = [], uv = [];
    for (const t of tri) for (const v of t) { pos.push(...P[v]); uv.push(P[v][0] / 1.2, (P[v][1] - y0) * 1.6 + Math.abs(P[v][2] - mz) * 0.6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, roofMat));
    B(xi - xe, 0.18, 0.04, (xe + xi) / 2, y0 - 0.09, zb, 0x2a2420); B(xi - xe, 0.12, 0.12, (xe + xi) / 2, y0 - 0.1, zb + 0.08, 0x1a1a1a);
    // the chimneys: brick stacks on the ridge at the party walls, two pots each
    for (const x of [-6.62, -12.6]) { B(0.62, 1.1, 0.95, x, y0 + R2 + 0.35, mz, BRICKC); B(0.7, 0.08, 1.02, x, y0 + R2 + 0.92, mz, 0x6a3426); for (const dz of [-0.22, 0.22]) C(0.09, 0.11, 0.3, x, y0 + R2 + 1.1, mz + dz, 0xa0583a); }
  }

  // ---------------------------------------------------------------- the front gardens, the fence, the pavement, the road
  const FEN = HZ1 + 5.0, KERB = FEN + 1.8;
  // the lawns (ground.js: gentle rises and dips, flat at the house, the fence, the slabs, the path and round the bushes)
  groundPatch(k, { x0: -18.6, z0: FZ, x1: HX1 + 0.1, z1: FEN, y: 0.012, amp: 0.05, seed: 9, edge: 0.3, tile: 1.4, stripes: 0.6, worn: [[2.1, (FZ + FEN) / 2, 0.9]],
    flat: [{ x0: 1.55, z0: FZ, x1: 2.65, z1: FEN, pad: 0.25 }, { x0: -7.1, z0: FZ, x1: -6.1, z1: FZ + 0.45, pad: 0.25 }, { x: -6.0, z: HZ1 + 1.7, r: 0.6, pad: 0.3 }, { x: -14.5, z: HZ1 + 1.4, r: 0.45, pad: 0.3 }] });
  for (let z = FZ + 0.6; z < FEN - 0.3; z += 0.75) B(0.75, 0.03, 0.55, 2.1 + ((z * 7) % 1 - 0.5) * 0.15, 0.015, z, 0xa8a49a);   // stepping slabs to the door
  B(1.0, 0.03, 0.35, -6.6, 0.015, FZ + 0.25, 0x3a3a3a);                                                     // the dark strip of path along the front
  leafyBall(k, -6.0, 0.65, HZ1 + 1.7, 0.7, { n: 40, r: 0.14 });                                             // the round bush
  leafyBall(k, -14.5, 0.5, HZ1 + 1.4, 0.5, { n: 28, r: 0.12 });
  // the fence: concrete posts, a red solid bottom, red lattice on top (a gap for the path)
  const LAT = canvasTex(128, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#a04634'; g.lineWidth = 6; for (let i = -h; i < w + h; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } });
  LAT.wrapS = THREE.RepeatWrapping; const latM = new THREE.MeshLambertMaterial({ map: LAT, alphaTest: 0.5, side: THREE.DoubleSide }), lat = [];
  for (const [a, b] of [[-18.6, 1.55], [2.65, HX1 + 0.1]]) {
    for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 1.8))) { B(0.1, 1.25, 0.1, x, 0.62, FEN, CONC); B(0.12, 0.04, 0.12, x, 1.26, FEN, CONC); }
    B(b - a, 0.62, 0.03, (a + b) / 2, 0.36, FEN, 0x9a4232); B(b - a, 0.05, 0.05, (a + b) / 2, 0.69, FEN, 0x86382a); B(b - a, 0.05, 0.05, (a + b) / 2, 1.1, FEN, 0x86382a);
    const g = new THREE.PlaneGeometry(b - a, 0.38); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (b - a) / 0.8); g.translate((a + b) / 2, 0.9, FEN); lat.push(g);
  }
  scene.add(new THREE.Mesh(mergeGeometries(lat, false), latM));
  // the wooden side gate and fence between the house and the drive
  { const x0 = HX1 + 0.12, x1 = HX1 + 2.0, z = HZ1 - 0.3;
    B(x1 - x0, 1.8, 0.05, (x0 + x1) / 2, 0.9, z, 0x7a5434); for (let x = x0 + 0.05; x < x1; x += 0.12) B(0.015, 1.8, 0.06, x, 0.9, z + 0.01, 0x5e3e24);
    for (const y of [0.3, 1.5]) B(x1 - x0, 0.1, 0.04, (x0 + x1) / 2, y, z + 0.04, 0x6a4628); B(0.18, 0.03, 0.03, x0 + 0.15, 1.0, z + 0.055, 0x111111);
    B(0.1, 1.9, 0.1, x1 + 0.05, 0.95, z, 0x5a3a20); B(0.05, 1.8, FEN - z, x1 + 0.1, 0.9, (z + FEN) / 2, 0x7a5434); }
  // the block-paved drive and the brown garage on the right
  { const BL = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6a5a52'; g.fillRect(0, 0, w, h); const cols = ['#a87a62', '#9a6e58', '#b4866c', '#8e6450', '#a0745e'];
      for (let r = 0; r < 8; r++) for (let x = -(r % 2) * 32; x < w; x += 64) { g.fillStyle = cols[Math.floor(Math.random() * cols.length)]; g.fillRect(x + 2, r * 32 + 2, 60, 28); } });
    BL.wrapS = BL.wrapT = THREE.RepeatWrapping; BL.repeat.set(3.4 / 2, (KERB - HZ1 + 4) / 2);
    const d = new THREE.Mesh(new THREE.PlaneGeometry(3.4, KERB - HZ1 + 4), new THREE.MeshLambertMaterial({ map: BL })); d.rotation.x = -Math.PI / 2; d.position.set(HX1 + 3.9, 0.012, (HZ1 - 4 + KERB) / 2); scene.add(d);
    const gx0 = HX1 + 2.3, gx1 = HX1 + 4.9, gz0 = HZ1 - 9, gz1 = HZ1 - 3.2;
    B(gx1 - gx0, 2.3, gz1 - gz0, (gx0 + gx1) / 2, 1.15, (gz0 + gz1) / 2, 0x8a5a3c); B(gx1 - gx0 + 0.2, 0.12, gz1 - gz0 + 0.2, (gx0 + gx1) / 2, 2.36, (gz0 + gz1) / 2, 0x3a3430);
    B(gx1 - gx0 - 0.4, 2.0, 0.04, (gx0 + gx1) / 2, 1.0, gz1 + 0.02, 0x9a6844); for (let y = 0.15; y < 2.0; y += 0.16) B(gx1 - gx0 - 0.42, 0.02, 0.05, (gx0 + gx1) / 2, y, gz1 + 0.03, 0x7a4e32);
    B(0.1, 1.2, FEN - gz1, HX1 + 5.05, 0.6, (gz1 + FEN) / 2, 0x7a5434); }
  // the pavement, the kerb, the road, the lamp post, a car parked outside
  B(60, 0.1, KERB - FEN, -4, 0.05, (FEN + KERB) / 2, 0xa8a49c); B(60, 0.14, 0.15, -4, 0.07, KERB, 0x8a8680);
  B(60, 0.02, 8, -4, 0.0, KERB + 4.08, 0x3c3e42); for (let x = -32; x < 26; x += 3) B(1.6, 0.005, 0.1, x, 0.015, KERB + 4.1, 0xf2f2f0);
  C(0.07, 0.1, 6.0, -5.0, 3.0, KERB - 0.35, 0x8a8e92, 10); B(0.08, 0.08, 0.8, -5.0, 5.95, KERB - 0.05, 0x8a8e92); B(0.3, 0.12, 0.5, -5.0, 5.9, KERB + 0.3, 0x5a5e62); k.halo(-5.0, 5.82, KERB + 0.3, 1.0, 0xfff0c0);
  const P = (geo, col, m) => { if (m) geo.applyMatrix4(m); parts.push(part(geo, col)); };
  car({ blockers: [], colliders: [] }, { add() {} }, { x: -3.2, z: KERB + 1.1, ry: Math.PI / 2, col: 0xeeeeee, kind: 'hatch' }, P);
  // hedges along the far side of the road, so there's no edge
  leafyHedge(k, -30, KERB + 8.4, 24, KERB + 9.4, 1.8);

  // street-level dressing: a painted plinth along the foot of the houses, the wheelie bins on the drive, a little gate in
  // the fence's gap, and the pavement's slab joints
  for (const [a, b, z] of [[-6.6, 1.55, FZ], [2.65, HX1 + 0.1, FZ], [-12.6, -7.55, HZ1 + 0.01], [-6.45, -6.6, HZ1 + 0.01]]) if (b > a) { B(b - a, 0.32, 0.05, (a + b) / 2, 0.16, z + 0.025, 0x6e6c66); B(b - a, 0.03, 0.07, (a + b) / 2, 0.33, z + 0.035, 0x8a8880); }
  for (const [i, x] of [HX1 + 2.9, HX1 + 3.6, HX1 + 4.3].entries()) { const z = HZ1 + 0.9, lid = [0x2e6a3a, 0x1f4f9f, 0x5a4a3a][i];
    B(0.58, 0.95, 0.7, x, 0.52, z, 0x2a2c2e); B(0.62, 0.06, 0.76, x, 1.02, z + 0.02, lid); B(0.5, 0.04, 0.04, x, 0.98, z - 0.38, 0x1a1a1a);
    for (const dx of [-0.24, 0.24]) C(0.1, 0.1, 0.05, x + dx, 0.1, z - 0.3, 0x111111, 10); B(0.05, 0.9, 0.05, x, 0.5, z + 0.36, 0x232527); }
  { const ga = 1.6, gb = 2.6; B(gb - ga, 0.04, 0.04, (ga + gb) / 2, 0.95, FEN, 0x2a2a2a); B(gb - ga, 0.04, 0.04, (ga + gb) / 2, 0.2, FEN, 0x2a2a2a);
    for (let x = ga + 0.06; x < gb; x += 0.11) B(0.02, 0.8, 0.02, x, 0.58, FEN, 0x2a2a2a); for (let x = ga + 0.06; x < gb; x += 0.11) { const sp = new THREE.ConeGeometry(0.02, 0.07, 4); sp.translate(x, 1.0, FEN); parts.push(part(sp, 0x2a2a2a)); } }
  for (let x = -33; x < 26; x += 0.9) B(0.02, 0.005, KERB - FEN - 0.1, x, 0.102, (FEN + KERB) / 2, 0x86827a);
  B(60, 0.005, 0.02, -4, 0.102, (FEN + KERB) / 2, 0x86827a);

  scene.add(new THREE.Mesh(mergeGeometries(parts, false), new THREE.MeshLambertMaterial({ vertexColors: true })));
  // the glass: a soft sky gradient with a diagonal sheen, half see-through so the nets still show behind
  const RT = canvasTex(128, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dfeaf4'); gr.addColorStop(0.45, '#9fb4c6'); gr.addColorStop(1, '#4a5a68'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(w * 0.15, h); g.lineTo(w * 0.45, h); g.lineTo(w * 0.95, 0); g.lineTo(w * 0.65, 0); g.fill(); });
  scene.add(new THREE.Mesh(mergeGeometries(refl, false), new THREE.MeshLambertMaterial({ map: RT, emissive: 0x4a5866, emissiveMap: RT, transparent: true, opacity: 0.55, depthWrite: false })));
}
