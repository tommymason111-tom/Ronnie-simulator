// Lidl from outside, built from the photo of a real one: a long, low box clad in white-grey panels with a flat roof,
// the glass front along the car park side and round the corner by the doors, a deep flat canopy over it, two tall logo
// pylons standing up from the roof edge (and a small logo by the door), steel bollards along the glass, a trolley bay
// with railings, then a wide tarmac car park: white bays, yellow-hatched disabled bays by the doors, tall lamp posts.
// You see it through the shop's front windows (real glass now) and from any free camera. It's all outside the shop and
// nobody walks out there, so none of it collides: it's drawn as a handful of merged meshes (colours, cladding, tarmac).
// Coordinates are the shop's after its aisles are widened (front glass at z 14.7, the foyer corner at x 14.4).
import * as THREE from 'three';
import { part } from '../geo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './kit.js';
import { car } from './carpark.js';
import { leafyHedge, leafyBall, skyDome } from './outdoor.js';

export function buildLidlExterior(k, scene, { x0, logo }) {
  const parts = [], clad = [];
  const B = (w, h, d, x, y, z, c, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); parts.push(part(g, c)); };
  const C = (r, h, x, y, z, c, seg = 8) => { const g = new THREE.CylinderGeometry(r, r, h, seg); g.translate(x, y, z); parts.push(part(g, c)); };
  // a box of cladding panels (UVs in metres)
  const CB = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const n = f * 4 + i; uv.setXY(n, uv.getX(n) * dims[f][0] / 4, uv.getY(n) * dims[f][1] / 4); }
    g.translate(x, y, z); clad.push(g.toNonIndexed()); };
  const XL = x0 - 0.25, XR = 14.6, ZB = -14.95, ZF = 14.78, HT = 5.2;
  const WHITE = 0xf2f4f5, GREY = 0xc4c9ce, DGREY = 0x3a3f45, STEEL = 0x9aa1a8, GLASS = 0x2c3a46, BLUE = 0x1e4ea8, LINE = 0xf2f2f0, YEL = 0xf4c20d;

  // ---------------------------------------------------------------- the box: clad walls, the flat roof, the parapet cap
  CB(0.14, HT, ZF - ZB, XL, HT / 2, (ZB + ZF) / 2);                         // left end
  CB(XR - XL, HT, 0.14, (XL + XR) / 2, HT / 2, ZB);                         // back
  CB(0.14, HT, 9.0 - ZB, XR, HT / 2, (ZB + 9.0) / 2);                       // right side, up to the corner glass
  CB(XR - XL, HT - 3.62, 0.14, (XL + XR) / 2, (HT + 3.62) / 2, ZF + 0.05);  // the front above the canopy
  CB(0.14, HT - 3.62, ZF - 9.0, XR + 0.05, (HT + 3.62) / 2, (9.0 + ZF) / 2);
  B(XR - XL + 0.2, 0.1, ZF - ZB + 0.2, (XL + XR) / 2, HT - 0.12, (ZB + ZF) / 2, 0x8a8e92);      // the roof
  for (const [w, d, x, z] of [[XR - XL + 0.3, 0.3, (XL + XR) / 2, ZF + 0.08], [XR - XL + 0.3, 0.3, (XL + XR) / 2, ZB], [0.3, ZF - ZB, XL, (ZB + ZF) / 2], [0.3, ZF - ZB, XR + 0.05, (ZB + ZF) / 2]]) B(w, 0.12, d, x, HT + 0.06, z, GREY);
  B(XR - XL, 0.25, 0.16, (XL + XR) / 2, 0.12, ZB - 0.02, DGREY); B(0.16, 0.25, ZF - ZB, XL - 0.02, 0.12, (ZB + ZF) / 2, DGREY);      // a dark plinth

  // ---------------------------------------------------------------- the glass: the long front and round the corner
  // (the shop's own windows are the bottom 2.2m of the front; above them a dark glass band runs up to the canopy)
  B(XR - XL - 0.3, 1.38, 0.06, (XL + XR) / 2 - 0.1, 2.93, ZF - 0.02, GLASS);
  for (let x = XL + 0.25; x < 14.4; x += 2.4) B(0.1, 3.62, 0.12, x, 1.81, ZF + 0.03, DGREY);
  B(XR - XL, 0.1, 0.12, (XL + XR) / 2, 2.27, ZF + 0.03, DGREY);
  // the corner: full-height dark glass in black frames, the door in the middle
  B(0.06, 3.6, ZF - 9.0, XR + 0.02, 1.8, (9.0 + ZF) / 2, GLASS);
  for (let z = 9.05; z <= ZF + 0.01; z += (ZF - 9.05) / 4) B(0.12, 3.62, 0.1, XR + 0.06, 1.81, z, DGREY);
  B(0.12, 0.1, ZF - 9.0, XR + 0.06, 2.6, (9.0 + ZF) / 2, DGREY);
  B(0.04, 2.4, 2.4, XR + 0.08, 1.2, 11.8, 0x18222a); B(0.05, 2.45, 0.06, XR + 0.1, 1.22, 11.8, 0x7a8086);         // the sliding doors, shut
  // the sky in the glass (a pale streak along the top)
  B(XR - XL - 0.3, 0.3, 0.02, (XL + XR) / 2, 3.45, ZF + 0.015, 0x6a8296); B(0.02, 0.5, ZF - 9.2, XR + 0.06, 3.2, (9.0 + ZF) / 2, 0x6a8296);

  // ---------------------------------------------------------------- the canopy: deep and flat, along the front and round the corner
  const CD = 2.8, CY = 3.62, CT = 0.75;
  B(XR - XL + CD, CT, CD, (XL + XR + CD) / 2, CY + CT / 2, ZF + CD / 2, WHITE);
  B(CD, CT, ZF - 8.6, XR + CD / 2, CY + CT / 2, (8.6 + ZF) / 2, WHITE);
  B(XR - XL + CD + 0.04, CT * 0.7, 0.04, (XL + XR + CD) / 2, CY + CT * 0.62, ZF + CD + 0.02, GREY);       // a grey band on its face
  B(0.04, CT * 0.7, ZF + CD - 8.6, XR + CD + 0.02, CY + CT * 0.62, (8.6 + ZF + CD) / 2, GREY);
  for (let x = XL + 2; x < XR + CD; x += 3) k.halo(x, CY - 0.05, ZF + CD * 0.5, 0.5, 0xfff8e8);         // downlights under it
  for (let z = 9.6; z < ZF; z += 3) k.halo(XR + CD * 0.5, CY - 0.05, z, 0.5, 0xfff8e8);
  // slim steel columns holding the corner up
  for (const [x, z] of [[XR + CD - 0.2, ZF + CD - 0.2], [XL + 12, ZF + CD - 0.2], [XR + CD - 0.2, 9.4]]) C(0.09, CY, x, CY / 2, z, STEEL, 10);

  // ---------------------------------------------------------------- the logos: two tall pylons off the roof edge, a small one by the door
  for (const [x, z, ry] of [[XL + 9, ZF - 0.3, 0], [XR - 2.2, ZF - 0.3, 0]]) {
    B(2.3, 2.5, 0.3, x, HT + 1.25, z, BLUE); B(0.25, 0.7, 0.2, x, HT + 0.1, z, DGREY);
    for (const [dz, r] of [[0.16, ry], [-0.16, ry + Math.PI]]) k.label('LIDL', 2.15, 0.5, [x, HT + 1.25, z + dz], [0, r, 0], { tex: logo(), glow: true });
  }
  k.label('LIDL', 1.0, 0.24, [XR + 0.11, 2.85, 9.7], [0, Math.PI / 2, 0], { tex: logo(), glow: true });

  // ---------------------------------------------------------------- bollards along the glass, the trolley bay
  const BZ = ZF + CD + 0.25;
  for (let x = XL + 1; x < XR + CD; x += 1.5) { C(0.07, 1.0, x, 0.5, BZ, STEEL, 10); C(0.075, 0.06, x, 1.02, BZ, DGREY, 10); }
  for (let z = 9.5; z < BZ; z += 1.5) { C(0.07, 1.0, XR + CD + 0.25, 0.5, z, STEEL, 10); C(0.075, 0.06, XR + CD + 0.25, 1.02, z, DGREY, 10); }
  { const tx0 = 2.5, tx1 = 9.5, tz0 = ZF + 0.3, tz1 = ZF + CD - 0.3;      // the bay: rails round three sides, two rows of trolleys nested up
    for (const z of [tz0, tz1]) { B(tx1 - tx0, 0.05, 0.05, (tx0 + tx1) / 2, 1.0, z, STEEL); B(tx1 - tx0, 0.04, 0.04, (tx0 + tx1) / 2, 0.55, z, STEEL); }
    for (let x = tx0; x <= tx1 + 0.01; x += (tx1 - tx0) / 4) for (const z of [tz0, tz1]) C(0.03, 1.0, x, 0.5, z, STEEL, 6);
    B(0.05, 0.05, tz1 - tz0, tx0, 1.0, (tz0 + tz1) / 2, STEEL);
    for (const z of [tz0 + 0.55, tz1 - 0.55]) for (let x = tx0 + 0.5; x < tx1 - 0.3; x += 0.32) {
      B(0.5, 0.42, 0.04, x, 0.72, z - 0.28, 0xa8aeb4); B(0.5, 0.42, 0.04, x, 0.72, z + 0.28, 0xa8aeb4); B(0.04, 0.42, 0.56, x - 0.24, 0.72, z, 0xa8aeb4);
      B(0.03, 0.04, 0.6, x + 0.3, 1.0, z, BLUE); B(0.02, 0.52, 0.02, x, 0.26, z - 0.25, 0x6a7076); B(0.02, 0.52, 0.02, x, 0.26, z + 0.25, 0x6a7076);   // handle, legs up to the basket
      for (const s of [-1, 1]) B(0.08, 0.08, 0.02, x + 0.27, 0.95, z + s * 0.27, 0x6a7076); }   // (the handle's arms from the basket: it hung in the air)
    B(0.02, 0.24, 0.94, tx0 - 0.015, 1.14, (tz0 + tz1) / 2, 0x1e4ea8);   // (a board on the rail for the sign: it floated over it)
    k.label('TROLLEYS', 0.9, 0.22, [tx0 - 0.03, 1.14, (tz0 + tz1) / 2], [0, -Math.PI / 2, 0], { bg: '#1e4ea8', fg: '#ffd400', border: null, size: 70 });
  }

  // ---------------------------------------------------------------- the car park
  const TAR = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3e4044'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 44 + Math.floor(Math.random() * 46); g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } });
  TAR.wrapS = TAR.wrapT = THREE.RepeatWrapping; TAR.repeat.set(24, 16);
  const PX0 = XL - 14, PX1 = XR + 24, PZ0 = ZB - 4, PZ1 = ZF + 34;
  { const g = new THREE.PlaneGeometry(PX1 - PX0, PZ1 - PZ0); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: TAR })); m.position.set((PX0 + PX1) / 2, -0.01, (PZ0 + PZ1) / 2); scene.add(m); }
  { const g = new THREE.PlaneGeometry(400, 400); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x5e8a3a })); m.position.set(0, -0.04, 0); scene.add(m); }
  B(XR - XL + CD + 0.4, 0.12, CD + 0.5, (XL + XR + CD) / 2, 0.06, ZF + (CD + 0.5) / 2, 0xb0aca6);        // the paved strip under the canopy, a kerb
  B(CD + 0.5, 0.12, ZF - 8.6, XR + (CD + 0.5) / 2, 0.06, (8.6 + ZF) / 2, 0xb0aca6);
  const line = (xa, za, xb, zb, c = LINE, w = 0.1) => { const L = Math.hypot(xb - xa, zb - za), g = new THREE.BoxGeometry(w, 0.01, L); g.rotateY(Math.atan2(xb - xa, zb - za)); g.translate((xa + xb) / 2, 0.005, (za + zb) / 2); parts.push(part(g, c)); };
  // rows of bays: the first along the front (disabled bays by the doors), then back-to-back rows over the aisle
  const R1 = BZ + 1.2, BL = 4.8, BW = 2.5;
  for (let x = XL; x <= XR + 10; x += BW) line(x, R1, x, R1 + BL);
  for (const z0 of [R1 + BL + 6.5, R1 + BL * 2 + 6.5]) { for (let x = XL; x <= XR + 10; x += BW) line(x, z0, x, z0 + BL); line(XL, z0, XR + 10, z0); }
  line(XL, R1 + BL * 3 + 6.5, XR + 10, R1 + BL * 3 + 6.5);
  // the disabled bays: yellow boxes with hatched gaps between, a wheelchair painted in each
  { const hatch = canvasTex(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#f4c20d'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.lineWidth = 6; for (let y = -w; y < h; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + w); g.stroke(); } });
    const hm = new THREE.MeshLambertMaterial({ map: hatch, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const dx0 = XR - 9.5;
    for (let i = 0; i < 3; i++) { const x = dx0 + i * 3.7;
      for (const [a, b] of [[x, x + 2.5]]) { line(a, R1, a, R1 + BL, YEL, 0.12); line(b, R1, b, R1 + BL, YEL, 0.12); line(a, R1 + BL, b, R1 + BL, YEL, 0.12); }
      k.label('', 1.3, 1.3, [x + 1.25, 0.012, R1 + BL * 0.55], [-Math.PI / 2, 0, 0], { bg: 'rgba(0,0,0,0)', fg: '#f4c20d', border: null, size: 300 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, BL), hm); m.rotation.x = -Math.PI / 2; m.position.set(x + 3.1, 0.008, R1 + BL / 2); scene.add(m); }
    // the walkway across to the doors, hatched too
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 6.2), hm); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(XR + 4.5, 0.008, R1 + BL + 2.0); scene.add(m);
  }
  // tall lamp posts, two heads each
  for (const x of [XL + 6, XL + 21, XR + 3]) for (const z of [R1 + BL + 3.2, R1 + BL * 3 + 9]) {
    C(0.09, 8.0, x, 4.0, z, 0x8a9096, 10); C(0.2, 0.6, x, 0.3, z, 0x8a9096, 10);
    k.nightPool(x, 0.012, z, 15, 0xffe6b0);      // (the light on the tarmac under each post at night: a baked decal, no real light)
    for (const s of [-1, 1]) { B(1.1, 0.06, 0.08, x + s * 0.55, 7.95, z, 0x8a9096); B(0.55, 0.12, 0.28, x + s * 1.1, 7.9, z, DGREY); B(0.45, 0.03, 0.2, x + s * 1.1, 7.83, z, 0xfff4d0); k.halo(x + s * 1.1, 7.8, z, 1.3, 0xfff0c0); }
  }
  // cars in some of the bays (no plates and nothing solid out here: a stand-in kit and scene for the car builder)
  const P = (geo, col, m) => { if (m) geo.applyMatrix4(m); parts.push(part(geo, col)); }, none = { blockers: [], colliders: [], label() {}, halo() {} }, noScene = { add() {} };
  const cols = [0xb8bcc2, 0x2a5aa8, 0x1a1a1c, 0xf2f2f0, 0x8a1a24, 0x5a5e64, 0x2e5a3a, 0xc8c8c4];
  [[0, 'hatch'], [2, 'saloon'], [3, 'suv'], [6, 'estate'], [9, 'hatch'], [11, 'saloon']].forEach(([i, kind], n) => car(none, noScene, { x: XL + BW * (i + 0.5), z: R1 + BL / 2, ry: 0, col: cols[n], kind }, P));
  [[1, 'saloon'], [4, 'hatch'], [5, 'suv'], [8, 'hatch'], [12, 'estate']].forEach(([i, kind], n) => car(none, noScene, { x: XL + BW * (i + 0.5), z: R1 + BL * 1.5 + 6.5, ry: Math.PI, col: cols[(n + 3) % 8], kind }, P));
  [[2, 'hatch'], [7, 'saloon'], [10, 'suv']].forEach(([i, kind], n) => car(none, noScene, { x: XL + BW * (i + 0.5), z: R1 + BL * 2.5 + 6.5, ry: 0, col: cols[(n + 5) % 8], kind }, P));
  // a hedge and trees round the edge, a fence beyond
  leafyHedge(k, PX0 + 1, PZ1 - 2.2, PX1 - 1, PZ1 - 1, 1.6);
  for (const x of [PX0 + 4, PX0 + 16, PX1 - 12, PX1 - 3]) { C(0.16, 4.2, x, 2.1, PZ1 - 3.5, 0x4a3524, 8); leafyBall(k, x, 4.6, PZ1 - 3.5, 1.6, { n: 30, r: 0.18 }); }
  for (const z of [ZB, ZF + 10]) { C(0.16, 4.0, PX1 - 3, 2.0, z, 0x4a3524, 8); leafyBall(k, PX1 - 3, 4.4, z, 1.5, { n: 30, r: 0.18 }); }

  // ---------------------------------------------------------------- finish: one mesh of colours, one of cladding, the sky
  scene.add(new THREE.Mesh(mergeGeometries(parts, false), new THREE.MeshLambertMaterial({ vertexColors: true })));
  const CLAD = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e6e9eb'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) { g.fillStyle = r % 2 ? '#e0e3e6' : '#eceef0'; g.fillRect(0, r * 64 + 2, w, 60); g.fillStyle = 'rgba(120,128,136,0.55)'; g.fillRect(0, r * 64, w, 2); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, r * 64 + 2, w, 3);
      g.fillStyle = 'rgba(120,128,136,0.4)'; for (let x = (r % 2) * 64; x < w; x += 128) g.fillRect(x, r * 64, 2, 64); } });
  CLAD.wrapS = CLAD.wrapT = THREE.RepeatWrapping;
  scene.add(new THREE.Mesh(mergeGeometries(clad, false), new THREE.MeshLambertMaterial({ map: CLAD })));
  return skyDome(scene, [0.5, 0.55, 0.6]);
}
