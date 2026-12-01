// LEWIS'S HOUSE, laid out from Lewis's own floor plan (looking down: x to the
// right, +z toward the house / the front of the plot):
//
//   z -16 .. -11   the CABIN at the back: spare room (table, cupboard) on the left,
//                  the lads' lounge (sofa, round table, armchair, seats) on the
//                  right, both full of empty cans and bottles
//   z -11 .. -0.5  the lawn, stepping stones from the patio up to the cabin,
//                  a wheelbarrow behind the garage
//   x 2.1 .. 6.5   the GARAGE (full of junk) with the outdoor toilet on its end,
//                  doors onto a strip of patio
//   z -0.5 .. 2    grey concrete patio across the back of the house, the barbecue
//                  under the big umbrella on the left, side gate on the right
//   z 2 .. 12      the HOUSE: dining room (left) and kitchen with island (right)
//                  at the back, living room (L sofa, armchair, corner TV), stairs
//                  and the front door at the front
import * as THREE from 'three';
import { Kit, tileTex, canvasTex, brickTex, woodTex, carpetTex, streetViewTex } from './kit.js';
import { DartGame, dartboardTex, chalkCanvas } from '../darts.js';
import { PingPong } from '../pingpong.js';
import { Clutter } from './clutter.js';
import { buildGarage } from './garage.js';
import { sofa, unitFronts, tv, stairRunner, fenceTex, wheelieBin } from './furniture.js';
import { Sky } from 'three/addons/objects/Sky.js';
const _skyV = new THREE.Vector3();
import { part, sph, cyl } from '../geo.js';
import { photoSlot } from '../portraits.js';
import { tngTex } from './kit.js'; import { castsShadow } from '../perf.js';
import { leafyBall, leafyCone, grassTufts } from './outdoor.js';

export const BBQ_SPOT = { x: -4.8, z: 0.35 };        // the grill (Ian stands behind it, his back to the house)
export const IAN_SPOT = { x: -4.8, z: 1.2 };
export const IAN_YAW = Math.PI;                      // facing the garden

export function buildGarden(scene) {
  const B = { x0: -6.5, x1: 6.5, z0: -16.5, z1: 12 };
  const k = new Kit(scene, { ...B, y1: 8 });
  const clutter = new Clutter();
  const sceneStart = scene.children.length, smooth = [];        // (see stretchGarden below)
  const mark = () => k.parts.length;
  const R = (x0, z0, x1, z1, h, y, color, opts) => k.box(Math.abs(x1 - x0), h, Math.abs(z1 - z0), (x0 + x1) / 2, y ?? h / 2, (z0 + z1) / 2, color, opts);
  const WOOD = 0x8a5a32, DARKWOOD = 0x5a3a20, WHITE = 0xf4f4f0, PAINT = 0xefe8dc, RENDER = 0xe4ddd0;
  const BRICK = brickTex(), CLAD = woodTex('#86482a'), PINE = woodTex('#d8b07a');
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });

  // ---------------- walls with holes (doors, windows) ----------------
  // a wall along x (at z) or along z (at x); holes: [a, b, y0, y1] along its length.
  // tex = brick/cladding outside; inside = a painted inner skin on side `inSign`
  function wallRun(axis, c, a0, a1, h, holes = [], { tex = null, color = PAINT, inColor = null, inTex = null, inSign = 0, t = 0.2 } = {}) {
    const seg = (s0, s1, y0, y1) => {
      if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return;
      const len = s1 - s0, mid = (s0 + s1) / 2, hh = y1 - y0, my = (y0 + y1) / 2;
      const w = axis === 'x' ? len : t, d = axis === 'x' ? t : len, x = axis === 'x' ? mid : c, z = axis === 'x' ? c : mid;
      if (tex) k.texBox(w, hh, d, x, my, z, tex, { tile: 0.9, collide: true, block: y0 < 0.5 });
      else k.box(w, hh, d, x, my, z, color, { collide: true, block: y0 < 0.5 });
      if (inColor != null) {             // painted (or boarded) inside face
        const o = inSign * (t / 2 + 0.006);
        if (inTex) k.texBox(axis === 'x' ? len : 0.01, hh, axis === 'x' ? 0.01 : len, axis === 'x' ? mid : c + o, my, axis === 'x' ? c + o : mid, inTex, { tile: 1.2 });
        else k.box(axis === 'x' ? len : 0.01, hh, axis === 'x' ? 0.01 : len, axis === 'x' ? mid : c + o, my, axis === 'x' ? c + o : mid, inColor);
      }
    };
    // holes sharing a span (a window above a window) cut the same column
    const spans = new Map();
    for (const [s0, s1, y0, y1] of holes) { const key = s0 + '|' + s1; if (!spans.has(key)) spans.set(key, { s0, s1, g: [] }); spans.get(key).g.push([y0, y1]); }
    let a = a0;
    for (const { s0, s1, g } of [...spans.values()].sort((p, q) => p.s0 - q.s0)) {
      seg(a, s0, 0, h); let y = 0;
      for (const [y0, y1] of g.sort((p, q) => p[0] - q[0])) { seg(s0, s1, y, y0); y = y1; }
      seg(s0, s1, y, h); a = s1;
    }
    seg(a, a1, 0, h);
  }
  // window glazing + frame in a hole
  function glaze(axis, c, s0, s1, y0, y1, frame = WHITE) {
    const w = s1 - s0, hh = y1 - y0, mid = (s0 + s1) / 2, my = (y0 + y1) / 2;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), glassMat);
    g.position.set(axis === 'x' ? mid : c, my, axis === 'x' ? c : mid); if (axis === 'z') g.rotation.y = Math.PI / 2; scene.add(g);
    const fb = (len, h, a, y) => axis === 'x' ? k.box(len, h, 0.08, a, y, c, frame) : k.box(0.08, h, len, c, y, a, frame);
    fb(w + 0.1, 0.06, mid, y1); fb(w + 0.1, 0.06, mid, y0); fb(0.06, hh, s0, my); fb(0.06, hh, s1, my); fb(0.04, hh, mid, my);
    axis === 'x' ? k.box(w + 0.2, 0.04, 0.3, mid, y0 - 0.02, c, frame) : k.box(0.3, 0.04, w + 0.2, c, y0 - 0.02, mid, frame);   // sill
  }
  // a door leaf swung open into the room (hinged at s0)
  function leaf(axis, c, s0, s1, dir, color = WHITE, h = 2.0) {
    const w = s1 - s0;
    if (axis === 'x') k.box(0.05, h, w, s0 + 0.05, h / 2, c + dir * w / 2, color);
    else k.box(w, h, 0.05, c + dir * w / 2, h / 2, s0 + 0.05, color);
  }

  // ---------------- sky + the world beyond the fences ----------------
  // a real atmosphere (Rayleigh/Mie scattering, sun at the same place as the light) with soft
  // cumulus on a dome above it; the whole sky moves with your head so it's always "at infinity"
  // (and inside the camera's far plane)
  const SUN_DIR = new THREE.Vector3(8, 16, -5).normalize();
  const skyRig = new THREE.Group(); scene.add(skyRig);
  const sky = new Sky(); sky.scale.setScalar(30); sky.renderOrder = -100; sky.frustumCulled = false;
  sky.material.uniforms.turbidity.value = 2.2; sky.material.uniforms.rayleigh.value = 2.4;
  sky.material.uniforms.mieCoefficient.value = 0.003; sky.material.uniforms.mieDirectionalG.value = 0.82; sky.material.uniforms.sunPosition.value.copy(SUN_DIR);
  // (the scattering model is in real-world brightness; tone it down to sit under the game's exposure)
  sky.material.fragmentShader = sky.material.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb *= 0.42;\n#include <tonemapping_fragment>');
  skyRig.add(sky);
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(34, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshBasicMaterial({ map: cloudTex(), side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }));
  clouds.renderOrder = -98; clouds.frustumCulled = false; skyRig.add(clouds);
  sky.onBeforeRender = (r, sc, cam) => { _skyV.setFromMatrixPosition(cam.matrixWorld); if (skyRig.position.distanceToSquared(_skyV) > 1e-6) { skyRig.position.copy(_skyV); skyRig.updateMatrixWorld(true); } };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshLambertMaterial({ color: 0x5f8f3a }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; scene.add(ground);
  for (const [x, z, w, h, c] of [[-6, -23, 10, 6.5, 0x9a5a3a], [6, -23, 9, 6, 0xa86a48], [-12.5, -9, 6, 6, 0x8a4a32], [12.5, -6, 6, 6.2, 0xb07a52], [12.5, 7, 6, 5.8, 0xa45c3c]]) {
    R(x - w / 2, z - 2.5, x + w / 2, z + 2.5, h, h / 2, c);
    { const rise = 1.6, half = 2.5 + 0.25, ang = Math.atan2(rise, 2.5), sl = half / Math.cos(ang);       // a proper pitched roof sitting on the walls, gable ends filled in
      for (const sd of [-1, 1]) k.box(w + 0.3, 0.14, sl, x, h + rise / 2 - 0.05, z + sd * half / 2, 0x4a3a3a, { rot: [sd * ang, 0, 0] });
      const gs = new THREE.Shape([new THREE.Vector2(-2.5, 0), new THREE.Vector2(2.5, 0), new THREE.Vector2(0, rise)]);
      for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(gs), new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); m.rotation.y = Math.PI / 2; m.position.set(x + sx * w / 2, h, z); scene.add(m); }
      k.box(0.6, 0.9, 0.6, x + w * 0.25, h + rise * 0.6, z, 0x7a4030); }                               // chimney
    for (let i = 0; i < Math.floor(w / 2.2); i++) for (const yy of [1.5, 3.6]) k.box(0.9, 1.0, 0.05, x - w / 2 + 1.2 + i * 2.2, yy, z + 2.52, 0xbfe0f0);
  }
  for (const [x, z, s] of [[-9.5, -19, 1.2], [3, -20, 1.5], [10, -15, 1.1], [-10, -3, 1.3], [10, 1, 1.2]]) {
    k.cyl(0.2 * s, 0.28 * s, 3 * s, x, 1.5 * s, z, 0x5a3a20, 8);
    for (const [dy, r] of [[3.2, 1.8], [4.4, 1.4], [5.3, 0.9]]) k.cyl(0.05, r * s, 1.6 * s, x, dy * s, z, [0x3f7a2e, 0x4a8a34, 0x356a26][Math.round(dy) % 3], 10);
  }

  // ---------------- ground: lawn, grey concrete patio, stepping stones ----------------
  const CONCRETE = tileTex('#a7a7a3', '#a1a19d', '#84847f', 128);
  k.floor(B.x0, B.z0, B.x1, 2, grassTex(), 0.002, 2.5);
  k.floor(B.x0, 0.55, B.x1, 2, CONCRETE, 0.006, 2.4);              // a strip of old concrete along the back of the house
  k.floor(1.0, -4.3, 2.1, 0.55, CONCRETE, 0.0062, 2.4);             // the path down the side of the garage
  // stepping stones from the patio to the cabin door
  let sm = mark();
  const STONES = [[0.45, -3.45, 0.24], [0.05, -4.4, 0.22], [-0.85, -4.5, 0.2], [-0.6, -5.4, 0.23], [-1.2, -6.0, 0.2], [-0.3, -7.55, 0.24], [0.75, -8.3, 0.22], [1.0, -9.3, 0.23], [1.9, -9.8, 0.21], [1.6, -10.5, 0.22]];
  for (const [x, z, r] of STONES) {
    k.cyl(r, r + 0.02, 0.05, x, 0.025, z, [0xb8b4aa, 0xa8a49a, 0xc4c0b6][Math.floor(rnd() * 3)], 12);
  }  smooth.push([sm, mark()]);

  // timber edging across the lawn (the line on the plan)
  R(B.x0, -6.66, 2.1, -6.54, 0.08, 0.04, 0x6a4a2a);
  // ---------------- fences + the side gate ----------------
  const fence = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    { const ax0 = Math.min(x0, x1), az0 = Math.min(z0, z1) - (along ? 0.04 : 0), ax1 = Math.max(x0, x1) + (along ? 0 : 0.04), az1 = Math.max(z0, z1) + (along ? 0.04 : 0);
      k.texBox(ax1 - ax0, 1.8, az1 - az0, (ax0 + ax1) / 2, 0.9, (az0 + az1) / 2, fenceTex(), { tile: 0.9, collide: true, block: true });
      for (const y of [0.3, 1.5]) along ? k.box(len, 0.08, 0.03, (x0 + x1) / 2, y, (z0 + z1) / 2 + 0.055, 0x6a4424) : k.box(0.03, 0.08, len, (x0 + x1) / 2 + 0.055, y, (z0 + z1) / 2, 0x6a4424);   // rails
      along ? k.box(len, 0.04, 0.14, (x0 + x1) / 2, 1.82, (z0 + z1) / 2, 0x5a3a20) : k.box(0.14, 0.04, len, (x0 + x1) / 2, 1.82, (z0 + z1) / 2, 0x5a3a20); }   // capping rail
    for (let t = 0; t <= len; t += 1.8) { const px = x0 + (x1 - x0) * t / len, pz = z0 + (z1 - z0) * t / len; k.box(0.1, 1.95, 0.1, px, 0.975, pz, DARKWOOD); }
  };
  fence(B.x0, B.z0, B.x1, B.z0); fence(B.x0, B.z0, B.x0, 2); fence(B.x1, B.z0, B.x1, B.z1);
  R(4.6, 1.97, 6.45, 2.03, 1.75, 0.95, 0x7a4e2a, { collide: true, block: true });                   // side gate
  for (const y of [0.4, 1.5]) R(4.65, 1.94, 6.4, 1.96, 0.1, y, DARKWOOD);
  k.box(0.18, 0.03, 0.03, 4.75, 1.0, 1.93, 0x111111);                                            // latch
  k.label('SIDE GATE', 0.5, 0.14, [5.5, 1.62, 1.935], [0, Math.PI, 0], { bg: '#fff', fg: '#111', border: null, size: 40 });
  k.blockers.push({ x0: 4.6, x1: B.x1, z0: 2.05, z1: B.z1, y1: 3 });                          // the side passage (out of the garden)

  // the stretch: F moves a point (two 1.5m cuts in the lawn), Gs spreads the lawn evenly
  const CUT1 = -5.8, CUT2 = -10.0, GAP = 1.5;
  function F(z) { return z >= CUT1 ? z : z >= CUT2 ? z - GAP : z - 2 * GAP; }
  function Gs(z) { return z >= -0.5 ? z : z >= -11 ? -0.5 + (z + 0.5) * (10.5 + 2 * GAP) / 10.5 : z - 2 * GAP; }
  function stretchGarden() {
    const box = new THREE.Box3(), crosses = (a, b) => (a < CUT1 && b > CUT1) || (a < CUT2 && b > CUT2);
    const stretchy = (bb) => { if (bb.max.z - bb.min.z < 0.3) return false;      // (little things that happen to sit on a cut just move, they don't stretch)
      const zx = bb.max.z - bb.min.z, xx = bb.max.x - bb.min.x, yy = bb.max.y - bb.min.y; return crosses(bb.min.z, bb.max.z) && (zx > 1.6 * xx || yy < 0.08 || xx < 0.35); };
    const warpGeo = (g) => { const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, F(pa.getZ(i))); pa.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere(); };
    const shiftGeo = (g, dz) => { if (dz) g.translate(0, 0, dz); };
    const inSmooth = (i) => smooth.some(([a, b]) => i >= a && i < b);
    k.parts.forEach((g, i) => {
      g.computeBoundingBox(); const bb = g.boundingBox, cz = (bb.min.z + bb.max.z) / 2;
      if (inSmooth(i)) shiftGeo(g, Gs(cz) - cz); else if (stretchy(bb)) warpGeo(g); else shiftGeo(g, F(cz) - cz);
    });
    for (const list of (k.cards || new Map()).values()) for (const g of list) { g.computeBoundingBox(); const cz = (g.boundingBox.min.z + g.boundingBox.max.z) / 2; shiftGeo(g, F(cz) - cz); }
    for (const o of scene.children.slice(sceneStart)) {
      if (!o.isMesh && !o.isSprite) continue;
      if (o === ground) continue;
      o.updateMatrixWorld(true); box.setFromObject(o);
      const cz = (box.min.z + box.max.z) / 2;
      if (o.isMesh && stretchy(box)) { o.geometry = o.geometry.clone().applyMatrix4(o.matrixWorld); warpGeo(o.geometry); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); }
      else o.position.z += F(cz) - cz;
    }
    for (const list of [k.colliders]) for (const c of list) { const cz = (c.min.z + c.max.z) / 2; if (crosses(c.min.z, c.max.z) && c.max.z - c.min.z > 1) { c.min.z = F(c.min.z); c.max.z = F(c.max.z); } else { const d = F(cz) - cz; c.min.z += d; c.max.z += d; } }
    for (const b of k.blockers) { const cz = (b.z0 + b.z1) / 2; if (crosses(b.z0, b.z1) && b.z1 - b.z0 > 1) { b.z0 = F(b.z0); b.z1 = F(b.z1); } else { const d = F(cz) - cz; b.z0 += d; b.z1 += d; } }
    for (const p of k.spawns) p.z = F(p.z);
    for (const f of k.foliage || []) { const cz = (f[1] + f[3]) / 2, d = F(cz) - cz; f[1] += d; f[3] += d; }
    for (const s of k.seats || []) s.z = F(s.z);
    for (const L of k.lights || []) L.l.position.z = F(L.l.position.z);
    for (const [col, list] of k.lamps || []) for (const l of list) l[2] = col === 0xfff8e0 ? Gs(l[2]) : F(l[2]);    // (the solar lights follow the stones)
    for (const gb of [k.halos, k.pools]) if (gb) for (const l of gb.list) l[2] = F(l[2]);
    for (const b of flutter) b.userData.cz = F(b.userData.cz);
    k.bounds.z0 = F(B.z0);
  }

  // ---- real-looking plants: leafy cards (painted leaves with see-through gaps), two-sided, lit from above ----
  function plantsAndWillow() {
    const mats = {}, quads = {};
    const mat = (key, tex) => { if (!mats[key]) { const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.45, side: THREE.FrontSide });
      m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.45 }); mats[key] = m; quads[key] = []; } return key; };
    const LEAFY = mat('leafy', foliageTex(0)), BLOOM = mat('bloom', foliageTex(1)), CLEM = mat('clem', foliageTex(2)), ROSE = mat('rose', foliageTex(3)), WIL = mat('willow', foliageTex(4)), STR = mat('strand', strandTex());
    // a card: centre, width, height, yaw (which way it faces), pitch, roll
    const card = (key, x, y, z, w, h, yaw = 0, pitch = 0, roll = 0) => quads[key].push({ x, y, z, w, h, yaw, pitch, roll });
    // --- the left fence: climbers flat up the fence, shrubs at the foot, never more than a foot out ---
    const FX = B.x0 + 0.05;
    for (const [z0, z1] of [[F(-16.35), -2.95], [-1.85, 1.3]]) {
      for (let z = z0 + 0.15; z < z1 - 0.1; z += 0.22) {
        const h = 0.6 + rnd() * 0.8, y = 0.25 + rnd() * (1.75 - h / 2);
        card(rnd() < 0.3 ? BLOOM : LEAFY, FX + 0.02 + rnd() * 0.05, Math.min(1.85 - h / 2, y + h / 2), z, 0.55 + rnd() * 0.4, h, Math.PI / 2 + (rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.5);
        if (rnd() < 0.55) card(LEAFY, FX + 0.08 + rnd() * 0.06, 0.6 + rnd() * 1.1, z + 0.1, 0.45 + rnd() * 0.3, 0.5 + rnd() * 0.3, Math.PI / 2 + (rnd() - 0.5) * 0.7, 0, rnd() * 3);
      }
      for (let z = z0 + 0.3; z < z1 - 0.2; z += 0.55 + rnd() * 0.3) {          // low shrubs: three crossed cards each
        const h = 0.45 + rnd() * 0.4, key = rnd() < 0.35 ? BLOOM : LEAFY;
        for (let c = 0; c < 3; c++) card(key, FX + 0.18, h / 2, z, 0.5 + rnd() * 0.15, h, Math.PI / 2 + c * 1.05 + rnd() * 0.3, 0, 0);
      }
    }
    // --- ivy up the back corner of the garage, by the shed ---
    for (let i = 0; i < 26; i++) { const z = -7.4 + rnd() * 1.6, y = 0.3 + rnd() * (2.2 - (z + 7.4) * 0.9); if (y < 0.25) continue; card(LEAFY, 1.975 - rnd() * 0.03, y, z, 0.45 + rnd() * 0.3, 0.45 + rnd() * 0.3, -Math.PI / 2, 0, rnd() * 3); }
    // --- the trellis at the halfway line: clematis and roses all over it ---
    const TZ0f = F(-8.5), PZf = F(-6.6);
    for (let i = 0; i < 26; i++) { const z = TZ0f + rnd() * (PZf - TZ0f), y = 0.6 + rnd() * 1.7; card(i % 3 === 0 ? ROSE : CLEM, B.x0 + 0.2 + rnd() * 0.04, y, z, 0.5 + rnd() * 0.3, 0.5 + rnd() * 0.3, Math.PI / 2, 0, rnd() * 3); }
    // ...and on the panel across the lawn, both faces, with a few shrubs at its foot
    for (let i = 0; i < 44; i++) { const x = B.x0 + 0.3 + rnd() * 1.75, y = 0.55 + rnd() * 1.75, side = i % 2 ? 1 : -1; card(i % 3 === 0 ? ROSE : CLEM, x, y, PZf + side * (0.05 + rnd() * 0.03), 0.5 + rnd() * 0.3, 0.5 + rnd() * 0.3, side > 0 ? 0 : Math.PI, 0, rnd() * 3); }
    for (let x = B.x0 + 0.45; x < B.x0 + 2.0; x += 0.5 + rnd() * 0.2) for (const side of [-1, 1]) { const h = 0.45 + rnd() * 0.35; for (let c = 0; c < 3; c++) card(rnd() < 0.4 ? BLOOM : LEAFY, x, h / 2, PZf + side * 0.18, 0.5 + rnd() * 0.15, h, c * 1.05 + rnd() * 0.3, 0, 0); }
    // --- the willow: one tree, trunk just over the fence, limbs arching into a crown that weeps over the corner ---
    const T = { x: B.x0 - 0.7, z: F(-12.0) }, C = { x: B.x0 + 0.25, y: 4.85, z: F(-12.0) }, RX = 2.2, RY = 1.25, RZ = 2.6;
    const BARK = 0x5e4a38;
    const limb = (a, b, r0, r1) => { const d = new THREE.Vector3().subVectors(b, a), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q);
      k.parts.push(part(cyl(r1, r0, L, 8), BARK, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], [e.x, e.y, e.z])); };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    limb(V(T.x, 0, T.z), V(T.x + 0.15, 2.6, T.z), 0.34, 0.26);                       // trunk (with a little lean toward the garden)
    k.cyl(0.42, 0.5, 0.25, T.x, 0.12, T.z, BARK, 10);                               // root flare
    const fork = V(T.x + 0.15, 2.6, T.z);
    const tips = [];
    for (let i = 0; i < 6; i++) {
      const a = -0.9 + i * 0.36 + (rnd() - 0.5) * 0.2, reach = 1.6 + rnd() * 0.9;
      const mid = V(fork.x + Math.cos(a) * reach * 0.5 + 0.3, 3.6 + rnd() * 0.4, fork.z + Math.sin(a) * reach * 0.8);
      const tip = V(fork.x + Math.cos(a) * reach + 0.6, 4.3 + rnd() * 0.6, fork.z + Math.sin(a) * reach * 1.4);
      limb(fork, mid, 0.17, 0.11); limb(mid, tip, 0.11, 0.05); tips.push(tip, mid);
      for (let j = 0; j < 3; j++) { const tw = V(tip.x + (rnd() - 0.3) * 0.9, tip.y + 0.2 + rnd() * 0.5, tip.z + (rnd() - 0.5) * 0.9); limb(tip, tw, 0.05, 0.02); tips.push(tw); }
    }
    // crown: leafy cards on the dome, thickest round the branch tips
    for (let i = 0; i < 1100; i++) {                                      // thick foliage all through the crown, densest on top so no branches show
      const th = rnd() * Math.PI * 2, ph = Math.acos(1 - Math.pow(rnd(), 1.8) * 1.3), r = i < 500 ? 0.9 + rnd() * 0.2 : 0.3 + rnd() * 0.65;
      const x = C.x + Math.sin(ph) * Math.cos(th) * RX * r, y = C.y + Math.cos(ph) * RY * r, z = C.z + Math.sin(ph) * Math.sin(th) * RZ * r;
      card(WIL, x, y, z, 1.1 + rnd() * 0.7, 1.0 + rnd() * 0.5, rnd() * 6.28, (rnd() - 0.5) * 1.6, rnd() * 6.28);
    }
    for (const t of tips) for (let j = 0; j < 3; j++) card(WIL, t.x + (rnd() - 0.5) * 0.5, t.y + (rnd() - 0.5) * 0.4, t.z + (rnd() - 0.5) * 0.5, 0.8, 0.7, rnd() * 6.28, (rnd() - 0.5), rnd() * 6.28);
    // the weeping strands: long thin curtains hanging from the underside of the crown
    const cabinZ0 = F(-16.2), cabinZ1 = F(-11), cabinX0 = -4.6;
    for (let i = 0; i < 330; i++) {
      const th = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 1.02;
      const x = C.x + Math.cos(th) * RX * rr, z = C.z + Math.sin(th) * RZ * rr;
      const top = C.y - RY * Math.sqrt(Math.max(0, 1 - rr * rr)) * 0.7 + 0.15;
      const floor = x > cabinX0 && z > cabinZ0 && z < cabinZ1 ? 2.75 : 2.1;
      const len = Math.min(top - floor, 1.3 + rnd() * 2.0); if (len < 0.4) continue;
      card(STR, x, top - len / 2, z, 0.16 + rnd() * 0.08, len, rnd() * 6.28, 0, (rnd() - 0.5) * 0.08);
    }
    // build one mesh per leaf texture: each card two-sided (front and back triangles), normals lean up so the leaves catch the sky
    const pos = [], nrm = [], uvs = [], m4 = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), vs = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    for (const key in quads) {
      if (!quads[key].length) continue;
      pos.length = nrm.length = uvs.length = 0;
      for (const c of quads[key]) {
        m4.compose(vs.set(c.x, c.y, c.z), q.setFromEuler(e.set(c.pitch, c.yaw, c.roll, 'YXZ')), one);
        const P = [[-c.w / 2, -c.h / 2], [c.w / 2, -c.h / 2], [c.w / 2, c.h / 2], [-c.w / 2, c.h / 2]].map(([a, b]) => new THREE.Vector3(a, b, 0).applyMatrix4(m4));
        const fn = new THREE.Vector3(0, 0, 1).applyQuaternion(q), up = new THREE.Vector3(0, 1, 0);
        const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
        for (const [tri, flip] of [[[0, 1, 2, 0, 2, 3], 1], [[0, 2, 1, 0, 3, 2], -1]]) {
          const n = fn.clone().multiplyScalar(0.35 * flip).add(up).normalize();
          for (const vi of tri) { pos.push(P[vi].x, P[vi].y, P[vi].z); nrm.push(n.x, n.y, n.z); uvs.push(UV[vi][0], UV[vi][1]); }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      const mesh = new THREE.Mesh(g, mats[key]); mesh.customDepthMaterial = mats[key].userData.depth; mesh.userData.foliage = true; scene.add(mesh);
    }
  }

  // ======================================================== THE HOUSE (x -6.5..4.5, z 2..12)
  let room_photos;
  const HX0 = -6.5, HX1 = 4.5, HZ0 = 2, HZ1 = 12, CEIL = 2.6, TOP = 5.4;
  // floors: wood in the dining room, tiles in the kitchen, carpet in the living room / hall
  k.floor(HX0, HZ0, -0.6, 7.2, woodTex('#8a5a32'), 0.004, 1.4);
  k.floor(-0.6, HZ0, HX1, 6.4, tileTex('#e8e4dc', '#dcd8d0', '#b0aaa0', 64), 0.004, 0.8);
  k.floor(HX0, 7.2, -0.6, HZ1, carpetTex('#8a8070', '#9a9080', '#7a7060'), 0.004, 1.2);
  k.floor(-0.6, 6.4, HX1, HZ1, carpetTex('#8a8070', '#9a9080', '#7a7060'), 0.0041, 1.2);
  // outer walls: cream painted render outside (like the photo), painted inside, two storeys tall
  const RENDER_T = renderTex();
  wallRun('x', HZ0, HX0 - 0.1, HX1 + 0.1, TOP, [[-4.9, -2.7, 0.9, 2.15], [0.0, 1.0, 0, 2.1], [1.9, 3.6, 1.0, 2.15], [-4.9, -2.7, 3.3, 4.5], [2.2, 3.1, 3.4, 4.4]], { tex: RENDER_T, inColor: PAINT, inSign: 1 });
  wallRun('x', HZ1, HX0 - 0.1, HX1 + 0.1, TOP, [[-5.6, -3.4, 0.9, 2.15], [1.6, 2.6, 0, 2.1]], { tex: RENDER_T, inColor: PAINT, inSign: -1 });
  wallRun('z', HX0, HZ0, HZ1, TOP, [[8.5, 10, 1.0, 2.1]], { tex: RENDER_T, inColor: PAINT, inSign: 1 });
  wallRun('z', HX1, HZ0, HZ1, TOP, [], { tex: RENDER_T, inColor: PAINT, inSign: -1 });
  glaze('x', HZ0, -4.9, -2.7, 0.9, 2.15); glaze('x', HZ0, 1.9, 3.6, 1.0, 2.15);
  glaze('x', HZ1, -5.6, -3.4, 0.9, 2.15); glaze('z', HX0, 8.5, 10, 1.0, 2.1);
  // upstairs: a double window with top openers (left, over the dining room) and a single one (over the kitchen), net curtains behind
  for (const [a, b, y0, y1] of [[-4.9, -2.7, 3.3, 4.5], [2.2, 3.1, 3.4, 4.4]]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), new THREE.MeshLambertMaterial({ map: laceTex(), color: 0xf0f0ea })); g.position.set((a + b) / 2, (y0 + y1) / 2, HZ0 + 0.06); g.rotation.y = Math.PI; scene.add(g); glaze('x', HZ0 - 0.02, a, b, y0, y1); k.box(b - a, 0.05, 0.08, (a + b) / 2, y1 - 0.3, HZ0 - 0.02, WHITE); }
  R(1.6, HZ1 - 0.06, 2.6, HZ1 + 0.06, 2.05, 1.025, 0x1e3a6a); k.cyl(0.03, 0.03, 0.06, 2.45, 1.0, HZ1 - 0.09, 0xd4af37, 8);   // front door (shut)
  k.label('47', 0.2, 0.12, [2.1, 1.8, HZ1 - 0.065], [0, Math.PI, 0], { bg: '#1e3a6a', fg: '#d4af37', border: null, size: 60 });
  // ceiling + roof
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HX1 - HX0, HZ1 - HZ0), new THREE.MeshBasicMaterial({ color: 0xe6e2da }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set((HX0 + HX1) / 2, CEIL, (HZ0 + HZ1) / 2); scene.add(ceil);
  const half = (HZ1 - HZ0) / 2 + 0.4, rise = 2.2, ang = Math.atan2(rise, half), slope = Math.hypot(half, rise);
  { // a hipped roof running over Lewis's house AND next door (it's semi-detached): brown concrete tiles, deep overhang
    const xa = -12.6 - 0.35, xb = HX1 + 0.35, za = HZ0 - 0.35, zb = HZ1 + 0.35, R2 = 4.2, hip = (zb - za) / 2, y0 = TOP, mz = (za + zb) / 2;
    const P = [[xa, y0, za], [xb, y0, za], [xb - hip, y0 + R2, mz], [xa + hip, y0 + R2, mz], [xb, y0, zb], [xa, y0, zb]];
    const tri = [[0, 1, 2], [0, 2, 3], [1, 4, 2], [5, 0, 3], [4, 5, 3], [4, 3, 2]], pos = [], uv = [];
    for (const t of tri) for (const v of t) { pos.push(...P[v]); uv.push(P[v][0] / 1.2, (P[v][1] - y0) * 1.6 + Math.abs(P[v][2] - mz) * 0.6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const rt = roofTex(); rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
    const roof = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: rt, side: THREE.DoubleSide })); scene.add(roof);
    k.box(xb - xa, 0.02, 0.36, (xa + xb) / 2, y0 - 0.01, za + 0.18, 0x2a2420); k.box(0.36, 0.02, zb - za, xb - 0.18, y0 - 0.01, mz, 0x2a2420);   // soffits
    k.box(xb - xa, 0.18, 0.04, (xa + xb) / 2, y0 - 0.09, za, 0x2a2420); k.box(0.04, 0.18, zb - za, xb, y0 - 0.09, mz, 0x2a2420);           // fascias
    k.box(xb - xa - hip * 2, 0.08, 0.1, (xa + xb) / 2, y0 + R2 + 0.02, mz, 0x6a4a3a);                                                    // ridge tiles
    // TV aerials
    for (const [x, h] of [[-1.0, 1.4], [-9.5, 1.2]]) { k.cyl(0.015, 0.015, h, x, y0 + R2 + h / 2, mz, 0x9a9a9a, 6); for (let i = 0; i < 6; i++) k.box(0.01, 0.01, 0.5 - i * 0.05, x - 0.15 + i * 0.07, y0 + R2 + h - 0.05, mz, 0x9a9a9a); k.box(0.45, 0.012, 0.012, x, y0 + R2 + h - 0.05, mz, 0x9a9a9a); }
  }
  R(-12.95, HZ0 - 0.48, HX1 + 0.4, HZ0 - 0.36, 0.12, TOP - 0.1, 0x1a1a1a);                    // black gutter along the eaves (both houses)
  // inside walls: dining | kitchen (door near the window), kitchen | living room
  wallRun('z', -0.6, HZ0, 6.4, CEIL, [[2.4, 3.4, 0, 2.05]], { color: PAINT, t: 0.12 });
  wallRun('x', 6.4, -0.6, 3.4, CEIL, [], { color: PAINT, t: 0.12 });
  wallRun('z', 1.15, 6.4, HZ1, CEIL, [[6.6, 7.5, 0, 2.05]], { color: PAINT, t: 0.12 });              // living room | hallway (behind the L sofa), doorway at the far end
  k.lamp(2.3, 2.45, 9.0, 0xfff4e0, 0.1);                                                              // hall light                                // kitchen | living room: solid (into the kitchen via the dining room)
  // --- kitchen: worktops round the side and back, sink, fridge, island bar with stools
  const TOP_C = 0x2a2a2e, UNIT = 0xf2f2ee;
  R(3.9, 2.15, 4.4, 6.3, 0.9, 0.45, UNIT, { block: true }); unitFronts(k, 'z', 3.9, 2.55, 5.75, -1); R(3.86, 2.12, 4.42, 6.32, 0.04, 0.92, TOP_C, { collide: true });
  R(1.35, 5.75, 3.86, 6.33, 0.9, 0.45, UNIT, { block: true }); unitFronts(k, 'x', 5.75, 1.35, 3.86, -1, UNIT, [[2.15, 2.75]]); R(1.33, 5.72, 3.86, 6.35, 0.04, 0.92, TOP_C, { collide: true });
  R(3.95, 4.7, 4.35, 5.4, 0.03, 0.935, 0x9aa0a8); k.cyl(0.02, 0.02, 0.3, 4.35, 1.08, 5.05, 0xc8c8c8, 6);   // sink + tap
  // the big fridge, left wide open: lit up inside, shelves of food and drink (some of it you can grab)
  { const X0 = -0.5, X1 = 0.4, ZF = 5.7, ZB = 6.33, H = 1.9, T = 0.04, WH = 0xe8e8ea, IN = 0xf6f8fa, GL = 0xd8eef4;
    R(X0, ZB - T, X1, ZB, H, H / 2, WH); R(X0, ZF, X0 + T, ZB, H, H / 2, WH); R(X1 - T, ZF, X1, ZB, H, H / 2, WH);   // back, sides
    R(X0, ZF, X1, ZB, T, H - T / 2, WH); R(X0, ZF, X1, ZB, 0.1, 0.05, 0x9a9aa0);                                     // top, plinth
    R(X0 + T, ZB - T - 0.01, X1 - T, ZB - T, H - 0.2, H / 2, IN);                                                   // bright inside back
    k.blockers.push({ x0: X0, x1: X1, z0: ZF, z1: ZB, y1: H });
    const shelves = [0.1, 0.52, 0.9, 1.28, 1.52];
    for (const y of shelves) R(X0 + T, ZF + 0.03, X1 - T, ZB - T, 0.02, y, y === 1.52 ? WH : GL, { collide: true });   // glass shelves, freezer floor
    R(X0 + T, ZF + 0.02, X0 + T + 0.38, ZF + 0.3, 0.3, 0.27, 0xdfeef2); R(X0 + T + 0.42, ZF + 0.02, X1 - T, ZF + 0.3, 0.3, 0.27, 0xdfeef2);   // salad drawers
    for (let i = 0; i < 4; i++) k.box(0.08 + rnd() * 0.06, 0.06, 0.08, -0.35 + i * 0.1, 0.33, ZF + 0.16, [0xe53935, 0x2e7d32, 0xff9800, 0x9ccc65][i]);   // veg in the drawer (as if)
    k.lamp(-0.05, H - 0.32, ZB - 0.12, 0xf4fbff, 0.035); k.light(-0.05, 1.3, 5.45, 0xeaf6ff, 1.2, 1.6);                // fridge light
    // what's in it: milk, juice, beer, cans, cheese, a cake, eggs, ham, a pizza box, Lewy's protein shakes
    const bottle = (x, y, z, col, h = 0.26, r = 0.04) => { k.cyl(r, r, h, x, y + h / 2, z, col, 10); k.cyl(r * 0.45, r * 0.7, 0.05, x, y + h + 0.025, z, col, 8); };
    for (let i = 0; i < 3; i++) bottle(-0.38 + i * 0.1, 0.92, 6.15, 0xffffff, 0.24, 0.045);                            // milk
    k.box(0.09, 0.22, 0.07, -0.08, 1.03, 6.15, 0xffa726); k.box(0.09, 0.22, 0.07, 0.03, 1.03, 6.15, 0xe53935);         // juice cartons
    for (let i = 0; i < 6; i++) k.cyl(0.033, 0.033, 0.12, 0.08 + (i % 3) * 0.08, 0.6 + Math.floor(i / 3) * 0.0, 6.2 - Math.floor(i / 3) * 0.09, [0x1e88e5, 0xd32f2f, 0xffd400][i % 3], 8);   // cans
    k.box(0.2, 0.06, 0.12, -0.3, 0.57, 6.05, 0xffd54f); k.box(0.24, 0.07, 0.11, -0.3, 0.57, 5.88, 0xf4e8d0);            // cheese, eggs
    for (let i = 0; i < 6; i++) k.parts.push(part(sph(0.022, 6, 4), 0xf0e0c0, [-0.39 + (i % 3) * 0.08, 0.62, 5.85 + Math.floor(i / 3) * 0.05]));
    k.cyl(0.13, 0.13, 0.1, 0.15, 1.35, 6.05, 0x7a3f1c, 16); k.cyl(0.13, 0.13, 0.02, 0.15, 1.41, 6.05, 0xfff4e0, 16);     // a chocolate cake
    k.box(0.3, 0.04, 0.3, -0.25, 1.32, 6.05, 0xd8c8a8); k.box(0.26, 0.004, 0.2, -0.25, 1.345, 6.0, 0xb3261e);          // a pizza box, lid not quite shut
    k.box(0.2, 0.03, 0.14, -0.25, 0.135, 6.12, 0xf08aa0);                                                            // ham
    for (let i = 0; i < 4; i++) bottle(-0.38 + i * 0.09, 1.54, 6.15, 0x7b1fa2, 0.2, 0.035);                          // Lewy's protein shakes, top shelf
    k.label('LEWY\'S. HANDS OFF.', 0.36, 0.08, [-0.25, 1.86, 5.72], [0, Math.PI, 0], { bg: '#fffbe8', fg: '#c62828', border: null, size: 40 });
    for (const [x, y, z] of [[0.15, 0.97, 5.9], [-0.25, 0.97, 5.85], [0.2, 0.18, 5.95], [0.0, 1.6, 5.85]]) k.spawns.push(new THREE.Vector3(x, y, z));   // real food turns up in here too
    // the door, swung right open against the dining wall: shelves inside it full of bottles and jars
    const DZ0 = ZF - 0.9, DX = X0 + 0.02;
    R(DX - 0.03, DZ0, DX + 0.05, ZF, H, H / 2, WH, { block: true }); R(DX + 0.05, DZ0 + 0.05, DX + 0.06, ZF - 0.05, H - 0.1, H / 2, IN);
    k.box(0.02, 0.6, 0.03, DX - 0.04, 1.15, DZ0 + 0.1, 0x888888);                                                   // handle (now facing the wall)
    for (const y of [0.35, 0.8, 1.25, 1.6]) { R(DX + 0.06, DZ0 + 0.06, DX + 0.16, ZF - 0.06, 0.02, y, 0xe8f4f8); R(DX + 0.15, DZ0 + 0.06, DX + 0.16, ZF - 0.06, 0.08, y + 0.04, 0xcfe6ee); }
    for (let i = 0; i < 6; i++) bottle(DX + 0.11, 0.36, DZ0 + 0.13 + i * 0.12, [0x2e7d32, 0x5d4037, 0x2e7d32, 0xf9a825, 0x2e7d32, 0x5d4037][i], 0.22, 0.03);   // beers, ketchup, mustard
    for (let i = 0; i < 5; i++) bottle(DX + 0.11, 0.81, DZ0 + 0.15 + i * 0.14, [0xd32f2f, 0xffeb3b, 0xf5f5f5, 0x8d6e63, 0xd32f2f][i], 0.14, 0.03);              // sauces
    for (let i = 0; i < 4; i++) k.cyl(0.035, 0.035, 0.09, DX + 0.11, 1.31, DZ0 + 0.18 + i * 0.17, [0xffcc80, 0xef9a9a, 0xa5d6a7, 0xfff59d][i], 10);           // jars
    k.box(0.08, 0.04, 0.6, DX + 0.11, 1.64, DZ0 + 0.45, 0xfff8e1);                                                   // butter dish
  }
  R(1.0, 2.5, 1.9, 4.1, 0.9, 0.45, 0x3a3a40, { block: true });
  unitFronts(k, 'z', 1.0, 2.5, 4.1, -1, 0x3a3a40); unitFronts(k, 'x', 4.1, 1.0, 1.9, 1, 0x3a3a40); unitFronts(k, 'z', 1.9, 2.5, 4.1, 1, 0x3a3a40); unitFronts(k, 'x', 2.5, 1.9, 3.8, 1); R(0.98, 2.52, 1.92, 4.15, 0.05, 0.945, 0xf0f0f0, { collide: true });   // the island runs straight off the counter under the window (a peninsula), no stools
  R(1.0, 2.15, 3.8, 2.5, 0.9, 0.45, UNIT, { block: true }); R(0.98, 2.13, 3.82, 2.52, 0.04, 0.92, TOP_C, { collide: true });     // under the window
  k.cyl(0.13, 0.11, 0.25, 3.0, 1.06, 2.32, 0x8a8a8a, 12);                                                                         // kettle
  for (const [x, z] of [[1.45, 3.7], [1.45, 3.0], [2.6, 2.32]]) k.spawns.push(new THREE.Vector3(x, 1.06, z));
  k.spawns.push(new THREE.Vector3(4.15, 1.0, 3.0), new THREE.Vector3(2.4, 1.0, 6.05));
  // --- dining room: long table with chairs all round
  const dx = -4.3, dz = 4.6;
  k.table(dx, dz, 1.0, 2.3, { chairs: 3, top: 0x6a4428, legs: 0x3a2416, chairColor: 0x3a2416, seat: 0xd8d0c0, spots: 3 });
  k.chair(dx, dz - 1.5, Math.PI, 0x3a2416, 0xd8d0c0); k.chair(dx, dz + 1.5, 0, 0x3a2416, 0xd8d0c0);
  R(-6.4, 3.0, -6.0, 5.6, 0.85, 0.425, 0x5a3a22, { block: true, collide: true });                // sideboard
  // on the right-hand wall: a chest of drawers under the clock, and a tall cupboard in the corner (dark oak like the table)
  { const W = -0.66, OAKC = 0x5a3a20, OAKF = 0x6a4428, BRASSK = 0xc9a24a;
    // chest of drawers: four drawers, two small on top, brass knobs, a plinth, a lamp and photos on top
    const z0 = 4.05, z1 = 5.25, zc = (z0 + z1) / 2;
    R(W - 0.48, z0, W, z1, 0.92, 0.46, OAKC, { block: true, collide: true }); R(W - 0.5, z0 - 0.02, W, z1 + 0.02, 0.035, 0.937, 0x4a2c18, { collide: true });
    R(W - 0.49, z0 + 0.02, W - 0.48, z1 - 0.02, 0.06, 0.03, 0x2a1a10);
    const rows = [[0.12, 0.27], [0.36, 0.27], [0.6, 0.27]];
    for (const [y, h] of rows) { R(W - 0.495, z0 + 0.04, W - 0.48, z1 - 0.04, h - 0.03, y + h / 2, OAKF); for (const z of [zc - 0.28, zc + 0.28]) k.cyl(0.018, 0.018, 0.02, W - 0.505, y + h / 2, z, BRASSK, 8); }
    for (const [a, b] of [[z0 + 0.04, zc - 0.01], [zc + 0.01, z1 - 0.04]]) { R(W - 0.495, a, W - 0.48, b, 0.0, 0.87, OAKF); }
    k.cyl(0.07, 0.09, 0.05, W - 0.25, 0.98, z0 + 0.25, 0x8a8a8a, 12); k.cyl(0.012, 0.012, 0.3, W - 0.25, 1.15, z0 + 0.25, 0xc9a24a, 6); k.cyl(0.09, 0.14, 0.18, W - 0.25, 1.34, z0 + 0.25, 0xf4ecd8, 16); k.lamp(W - 0.25, 1.3, z0 + 0.25, 0xffe2a8, 0.04);
    for (const [z, w] of [[zc + 0.05, 0.2], [zc + 0.35, 0.16]]) { k.box(0.02, w * 1.2, w, W - 0.2, 0.955 + w * 0.6, z, 0x2a2a2a, { rot: [0, 0, 0.18] }); k.box(0.005, w * 1.05, w * 0.85, W - 0.212, 0.955 + w * 0.6, z, 0xd8c8a8, { rot: [0, 0, 0.18] }); }
    k.spawns.push(new THREE.Vector3(W - 0.3, 1.0, zc));
    // the tall cupboard in the corner: two panelled doors over two drawers, a cornice, brass handles
    const c0 = 5.45, c1 = 6.3, cc = (c0 + c1) / 2, CH2 = 2.05;
    R(W - 0.55, c0, W, c1, CH2, CH2 / 2, OAKC, { block: true, collide: true }); R(W - 0.6, c0 - 0.03, W, c1 + 0.03, 0.07, CH2 + 0.035, 0x4a2c18); R(W - 0.56, c0, W, c1, 0.08, 0.04, 0x2a1a10);
    for (const [a, b] of [[c0 + 0.03, cc - 0.01], [cc + 0.01, c1 - 0.03]]) {
      R(W - 0.565, a, W - 0.55, b, 1.35, 1.38, OAKF); R(W - 0.575, a + 0.06, W - 0.565, b - 0.06, 1.15, 1.38, 0x7a5030);                   // doors with raised panels
      R(W - 0.565, a, W - 0.55, b, 0.24, 0.42, OAKF); k.cyl(0.016, 0.016, 0.02, W - 0.575, 0.42, (a + b) / 2, BRASSK, 8);                 // drawers
    }
    for (const z of [cc - 0.06, cc + 0.06]) k.box(0.02, 0.14, 0.02, W - 0.585, 1.25, z, BRASSK);
    k.box(0.3, 0.22, 0.25, W - 0.3, CH2 + 0.18, cc - 0.15, 0xb8905a); k.box(0.25, 0.15, 0.2, W - 0.3, CH2 + 0.145, cc + 0.2, 0xd6b48a);   // boxes stored on top
  }
  // --- living room: L sofa, armchair, corner TV, little table, stairs, hall
  const SOFA = 0x5a6a7a, CUSH = 0x6a7a8a;
  sofa(k, { x: -1.15, z: 11.5, len: 4.1, depth: 0.8, ry: 0, color: SOFA, seats: 4, armR: false, pillows: 3 });   // along the front wall, running into the corner seat
  k.box(0.16, 0.62, 0.72, 0.84, 0.55, 11.45, SOFA); k.box(0.2, 0.46, 0.66, 0.7, 0.66, 11.42, 0x6a7a8a, { rot: [0, 0, 0.16] });   // the corner's side back + cushion, so the L wraps round
  sofa(k, { x: 0.5, z: 10.16, len: 1.9, depth: 0.8, ry: Math.PI / 2, color: SOFA, seats: 2, armL: false, pillows: 1 });   // the L, up the side: open at the corner (joins the long side), arm at the far end
  k.spawns.push(new THREE.Vector3(-1.6, 0.62, 11.4));
  // a short wall off the end of the dining/kitchen wall into the room, with the armchair backed against it, facing the TV
  wallRun('x', 7.2, -2.2, -0.54, CEIL, [], { color: PAINT, t: 0.12 });
  wallRun('z', -0.6, 6.34, 7.26, CEIL, [], { color: PAINT, t: 0.12 });                               // ...joined to the kitchen wall (no gap at the corner)                               // dining | living: a short wall out from the kitchen corner (the rest stays open)
  { const ax = -1.35, az = 7.78, ry = Math.atan2(-(-5.9 - ax), -(11.4 - az));
    sofa(k, { x: ax, z: az, len: 0.95, depth: 0.85, ry, color: 0x6a3a2a, seats: 1, pillows: 1 }); k.spawns.push(new THREE.Vector3(ax, 0.6, az)); }
  R(-6.4, 8.2, -5.8, 9.0, 0.6, 0.3, 0x5a3a22, { block: true, collide: true }); k.spawns.push(new THREE.Vector3(-6.1, 0.66, 8.6));   // side table
  R(-6.4, 11.1, -5.6, 11.9, 0.5, 0.25, 0x3a2a1a, { block: true, collide: true });                      // TV unit
  for (const [dx, dz] of [[-0.25, 0.25], [0.25, -0.25]]) k.box(0.36, 0.36, 0.01, -6.0 + dx * 0.9, 0.25, 11.5 + dz * 0.9, 0x4a3a2a, { rot: [0, Math.PI * 0.75, 0] });
  tv(k, scene, { x: -5.98, y: 0.93, z: 11.48, ry: Math.PI * 0.75 + Math.PI, w: 1.2 });                    // corner TV, the football on
  k.box(0.3, 0.06, 0.24, -5.8, 0.53, 11.6, 0xf4f4f4, { rot: [0, 0.6, 0] });                              // games console
  for (let i = 0; i < 13; i++) R(3.4, 10.8 - (i + 1) * 0.34, 4.45, 10.8 - i * 0.34, 0.2 * (i + 1), 0.1 * (i + 1), i % 2 ? 0xd8d0c0 : 0xc8bfae, { collide: true });   // stairs up
  k.blockers.push({ x0: 3.4, x1: HX1, z0: 6.4, z1: 10.8, y1: 2.6 });
  stairRunner(k, { x0: 3.62, x1: 4.23, zTop: 10.8 });
  // the banister follows the stairs up: newel post at the bottom, a sloped handrail, spindles off every step
  { // the handrail runs from the newel post straight up into the ceiling, spindles stand on every tread right up to it
    const bx = 3.46, rail = (z) => 0.2 * (10.8 - z) / 0.34 + 0.9, zc = 10.8 - (CEIL - 0.9) * 0.34 / 0.2, za = 10.86;
    const y1 = rail(za), y2 = CEIL + 0.02, dz = za - zc, dy = y2 - y1;
    k.box(0.07, 0.06, Math.hypot(dz, dy), bx, (y1 + y2) / 2, (za + zc) / 2, DARKWOOD, { rot: [Math.atan2(dy, dz), 0, 0] });   // handrail
    k.box(0.1, 1.15, 0.1, bx, 0.575, za, DARKWOOD, { block: true }); k.box(0.13, 0.06, 0.13, bx, 1.18, za, DARKWOOD);         // newel post
    const stepTop = (z) => 0.2 * (Math.floor((10.8 - z) / 0.34) + 1);
    for (let z = 10.8 - 0.085; z > zc; z -= 0.17) { const yb = stepTop(z) - 0.01, yt = Math.min(rail(z) - 0.02, CEIL); if (yt - yb > 0.05) k.box(0.03, yt - yb, 0.03, bx, (yb + yt) / 2, z, 0xf0ece4); }
    k.box(0.06, 0.12, 0.06, bx, 0.06, za, DARKWOOD);
  }
  R(1.7, 11.3, 2.5, 11.9, 0.01, 0.006, 0x3a2a1a);                                                // doormat
  k.light(-3.2, 2.35, 5.2, 0xfff0d8, 3, 8); k.light(-1.9, 2.35, 9.4, 0xfff0d8, 3, 8);
  k.lamp(-3.6, 2.4, 4.6, 0xfff4e0, 0.14); k.lamp(2.2, 2.4, 3.7, 0xfff4e0, 0.12); k.lamp(-2, 2.4, 9.8, 0xfff4e0, 0.14);

  // ======================================================== HOUSE DETAILS (inside and out)
  { const SKIRT = 0xf6f3ec, OAKD = 0x6a4428;
    // skirting boards and coving round every room; d = which way the room is from the wall face
    const trim = (axis, c, a0, a1, d) => {
      const len = a1 - a0, mid = (a0 + a1) / 2;
      if (axis === 'x') { k.box(len, 0.13, 0.02, mid, 0.065, c + d * 0.01, SKIRT); k.box(len, 0.07, 0.05, mid, CEIL - 0.035, c + d * 0.025, SKIRT); }
      else { k.box(0.02, 0.13, len, c + d * 0.01, 0.065, mid, SKIRT); k.box(0.05, 0.07, len, c + d * 0.025, CEIL - 0.035, mid, SKIRT); }
    };
    const IN = 0.106;
    // dining + living (left half)
    trim('x', HZ0 + IN, HX0 + 0.1, -0.66, 1); trim('z', HX0 + IN, HZ0 + 0.1, HZ1 - 0.1, 1);
    trim('z', -0.66, HZ0 + 0.1, 2.4, -1); trim('z', -0.66, 3.4, 7.14, -1); trim('x', 7.14, -2.2, -0.66, -1); trim('x', 7.26, -2.2, -0.54, 1); trim('x', HZ1 - IN, HX0 + 0.1, 1.09, -1);
    trim('z', 1.09, 7.5, HZ1 - 0.1, -1); trim('x', 6.46, -0.54, 1.09, 1);
    // kitchen
    trim('z', -0.54, HZ0 + 0.1, 2.4, 1); trim('z', -0.54, 3.4, 5.7, 1); trim('x', HZ0 + IN, -0.54, 0, 1); trim('x', HZ0 + IN, 1.0, HX1 - 0.1, 1); trim('z', HX1 - IN, HZ0 + 0.1, 6.34, -1);
    // hall
    trim('z', 1.21, 6.46, 6.6, 1); trim('z', 1.21, 7.5, HZ1 - 0.1, 1); trim('x', HZ1 - IN, 1.21, 1.6, -1); trim('x', HZ1 - IN, 2.6, 3.4, -1); trim('x', 6.46, 1.21, 3.4, 1);
    // door architraves on the inside openings
    const arch = (axis, c, a0, a1, h = 2.05) => { for (const d of [-1, 1]) { const off = d * 0.07;
      if (axis === 'x') { k.box(0.07, h, 0.02, a0 - 0.035, h / 2, c + off, SKIRT); k.box(0.07, h, 0.02, a1 + 0.035, h / 2, c + off, SKIRT); k.box(a1 - a0 + 0.14, 0.07, 0.02, (a0 + a1) / 2, h + 0.035, c + off, SKIRT); }
      else { k.box(0.02, h, 0.07, c + off, h / 2, a0 - 0.035, SKIRT); k.box(0.02, h, 0.07, c + off, h / 2, a1 + 0.035, SKIRT); k.box(0.02, 0.07, a1 - a0 + 0.14, c + off, h + 0.035, (a0 + a1) / 2, SKIRT); } } };
    arch('z', -0.6, 2.4, 3.4); arch('z', 1.15, 6.6, 7.5); arch('x', HZ0, 0.0, 1.0);
    // feature wallpaper on the living room's side wall (above a dado rail) and in the hall
    const paper = (seed) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = seed ? '#d8d0bc' : '#cfd8cc'; g.fillRect(0, 0, w, h);
      g.strokeStyle = seed ? 'rgba(150,120,80,0.35)' : 'rgba(90,120,90,0.35)'; g.lineWidth = 3;
      for (let x = 32; x < w; x += 64) for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(x, y + 8); g.bezierCurveTo(x + 20, y + 20, x + 20, y + 44, x, y + 56); g.bezierCurveTo(x - 20, y + 44, x - 20, y + 20, x, y + 8); g.stroke(); g.beginPath(); g.arc(x, y + 32, 4, 0, 7); g.stroke(); }
      for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, 0, 2, h); } });
    k.texBox(0.008, CEIL - 0.95, HZ1 - 7.3, HX0 + 0.11, 0.95 + (CEIL - 0.95) / 2, (7.2 + HZ1 - 0.1) / 2, paper(0), { tile: 0.7 });
    k.box(0.03, 0.05, HZ1 - 7.3, HX0 + 0.12, 0.92, (7.2 + HZ1 - 0.1) / 2, OAKD);                          // dado rail
    k.texBox(0.008, CEIL - 0.95, HZ1 - 7.6, 1.215, 0.95 + (CEIL - 0.95) / 2, (7.5 + HZ1 - 0.1) / 2, paper(1), { tile: 0.7 });
    k.box(0.03, 0.05, HZ1 - 7.6, 1.225, 0.92, (7.5 + HZ1 - 0.1) / 2, OAKD);
    // pictures in frames (little views of the street), a big mirror in the hall, a clock in the dining room
    const pic = (axis, c, a, y, w, h, d, seed) => { const tex = streetViewTex(seed, true);
      if (axis === 'x') { k.box(w + 0.08, h + 0.08, 0.03, a, y, c + d * 0.015, 0x2a1a10); k.label('', w, h, [a, y, c + d * 0.032], [0, d > 0 ? 0 : Math.PI, 0], { tex }); }
      else { k.box(0.03, h + 0.08, w + 0.08, c + d * 0.015, y, a, 0x2a1a10); k.label('', w, h, [c + d * 0.032, y, a], [0, d > 0 ? Math.PI / 2 : -Math.PI / 2, 0], { tex }); } };
    // family photos: Lewis and Ian, made from their own models once they've loaded (see portraits.js)
    const LEW = './assets/squad/lewis.glb', IAN = './assets/squad/ian.glb', photos = [];
    const fam = (axis, c, a, y, w, h, d, who, bg, caption, frameCol = 0x2a1a10) => {
      const sl = photoSlot(w > h ? 320 : 240, w > h ? 250 : 320, { who, bg, caption }); photos.push(sl);
      if (axis === 'x') { k.box(w + 0.1, h + 0.1, 0.03, a, y, c + d * 0.015, frameCol); k.box(w + 0.02, h + 0.02, 0.005, a, y, c + d * 0.031, 0xf6f2e8); k.label('photo', w - 0.04, h - 0.04, [a, y, c + d * 0.035], [0, d > 0 ? 0 : Math.PI, 0], { tex: sl.tex }); }
      else { k.box(0.03, h + 0.1, w + 0.1, c + d * 0.015, y, a, frameCol); k.box(0.005, h + 0.02, w + 0.02, c + d * 0.031, y, a, 0xf6f2e8); k.label('photo', w - 0.04, h - 0.04, [c + d * 0.035, y, a], [0, d > 0 ? Math.PI / 2 : -Math.PI / 2, 0], { tex: sl.tex }); }
    };
    room_photos = photos;
    fam('x', HZ1 - IN, -1.9, 1.62, 0.9, 0.7, -1, [LEW, IAN], 'xmas', 'Lewis & Ian · Christmas');
    fam('x', HZ1 - IN, -0.6, 1.65, 0.45, 0.6, -1, [LEW], 'gym', 'Lewy · leg day (allegedly)', 0x111111);       // over the sofa
    pic('z', HX0 + IN, 3.4, 1.6, 0.7, 0.5, 1, 0); fam('z', HX0 + IN, 5.2, 1.62, 0.75, 0.58, 1, [IAN, LEW], 'beach', 'Benidorm, the lads\' holiday', 0xc9a24a);         // dining room
    fam('z', 1.21, 9.4, 1.6, 0.5, 0.66, 1, [IAN], 'lake', 'Ian & the one that got away');
    // up the stairs: a gallery of family photos climbing with the steps
    fam('z', HX1 - IN, 10.2, 1.55, 0.36, 0.46, -1, [LEW], 'studio', 'Lewis', 0x111111); fam('z', HX1 - IN, 9.5, 1.85, 0.46, 0.36, -1, [LEW, IAN], 'studio', 'The boys', 0x111111); fam('z', HX1 - IN, 8.8, 2.12, 0.36, 0.46, -1, [IAN], 'studio', 'Ian', 0x111111);
    // a standing photo on the sideboard
    { const sl = photoSlot(240, 200, { who: [LEW, IAN], bg: 'beach', caption: 'Summer!' }); photos.push(sl);
      k.box(0.03, 0.3, 0.36, -6.18, 1.0, 4.3, 0xc9a24a, { rot: [0, 0, -0.15] }); k.label('photo', 0.3, 0.24, [-6.155, 1.0, 4.3], [0, Math.PI / 2, -0.15], { tex: sl.tex }); }
    // more on the walls: feature wallpaper and a dado rail in the dining room, white beaded panelling under the hall's dado,
    // Ian's prize carp on a plaque, a "HOME" sign in the kitchen, a key rack, a wall calendar's neighbour: the Wi-Fi password
    k.texBox(0.006, CEIL - 0.95, 4.2, HX0 + 0.109, 0.95 + (CEIL - 0.95) / 2, 4.2, paper(1), { tile: 0.7 }); k.box(0.03, 0.05, 4.2, HX0 + 0.12, 0.92, 4.2, OAKD);
    k.texBox(0.006, 0.8, 4.2, HX0 + 0.109, 0.53, 4.2, tngTex(), { tile: 0.5, color: 0xffffff });
    k.texBox(0.006, 0.8, HZ1 - 7.6, 1.215, 0.53, (7.5 + HZ1 - 0.1) / 2, tngTex(), { tile: 0.5, color: 0xffffff });
    { const fz = 7.95; k.box(0.03, 0.34, 0.7, 1.225, 1.95, fz, 0x5a3a20); const fish = new THREE.SphereGeometry(0.12, 12, 8); fish.scale(0.25, 0.8, 2.2); k.parts.push(part(fish, 0x6a7a3a, [1.27, 1.95, fz]));
      k.parts.push(part(new THREE.ConeGeometry(0.1, 0.14, 4), 0x5a6a2a, [1.27, 1.95, fz + 0.3], [Math.PI / 2, 0, 0], [0.3, 1, 1]));
      k.box(0.005, 0.05, 0.3, 1.242, 1.81, fz, 0xc9a24a); k.label("IAN'S CARP, 23LB 4OZ", 0.28, 0.045, [1.2455, 1.81, fz], [0, Math.PI / 2, 0], { bg: '#c9a24a', fg: '#2a1a10', border: null, size: 40 }); }
    k.box(0.5, 0.16, 0.02, 2.0, 2.15, 6.33 - 0.36 - 0.02, 0xf4ece0); k.label('HOME', 0.48, 0.14, [2.0, 2.15, 6.33 - 0.36 - 0.031], [0, Math.PI, 0], { bg: '#f4ece0', fg: '#3a2a1a', border: null, size: 80 });
    k.box(0.3, 0.06, 0.02, 1.6, 1.45, 11.88, 0x6a4428); for (let i = 0; i < 4; i++) { k.box(0.01, 0.04, 0.03, 1.5 + i * 0.07, 1.42, 11.86, 0xc9a24a); k.box(0.02, 0.06, 0.004, 1.5 + i * 0.07, 1.37, 11.85, [0xc9a24a, 0x9aa0a8, 0xc62828, 0x1e4ea8][i]); }                                                              // hall
    k.box(0.03, 1.0, 0.6, 1.23, 1.45, 10.6, 0xc8a050); k.box(0.01, 0.92, 0.52, 1.25, 1.45, 10.6, 0xb8d0dc); // hall mirror
    k.cyl(0.17, 0.17, 0.04, -0.68, 1.95, 4.6, 0x222222, 20);
    { const cm = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), new THREE.MeshLambertMaterial({ map: clockTex() })); cm.position.set(-0.705, 1.95, 4.6); cm.rotation.y = -Math.PI / 2; scene.add(cm); }
    // radiators under the windows, and one in the hall
    const rad = (axis, c, a, w, d) => { for (let i = 0; i < Math.round(w / 0.07); i++) { const p = a - w / 2 + i * 0.07 + 0.035;
        if (axis === 'x') k.box(0.05, 0.55, 0.06, p, 0.45, c + d * 0.06, 0xf4f4f2); else k.box(0.06, 0.55, 0.05, c + d * 0.06, 0.45, p, 0xf4f4f2); }
      if (axis === 'x') k.cyl(0.02, 0.02, 0.1, a + w / 2 + 0.03, 0.2, c + d * 0.06, 0xd0d0d0, 6); else k.cyl(0.02, 0.02, 0.1, c + d * 0.06, 0.2, a + w / 2 + 0.03, 0xd0d0d0, 6); };
    rad('x', HZ1 - IN, -4.5, 1.6, -1); rad('x', HZ0 + IN, -3.8, 1.6, 1); rad('z', HX0 + IN, 9.25, 1.0, 1); rad('z', 1.21, 8.3, 0.8, 1);
    // curtains at the windows (tied back), and net curtains
    const curtain = (axis, c, a0, a1, d, col) => { for (const [a, s] of [[a0, -1], [a1, 1]]) {
      if (axis === 'x') { k.box(0.32, 2.1, 0.06, a + s * 0.14, 1.25, c + d * 0.12, col); k.box(0.36, 0.05, 0.08, a + s * 0.14, 1.1, c + d * 0.13, col); }
      else { k.box(0.06, 2.1, 0.32, c + d * 0.12, 1.25, a + s * 0.14, col); k.box(0.08, 0.05, 0.36, c + d * 0.13, 1.1, a + s * 0.14, col); } }
      if (axis === 'x') k.box(a1 - a0 + 0.8, 0.03, 0.03, (a0 + a1) / 2, 2.32, c + d * 0.12, 0x6a5a3a); else k.box(0.03, 0.03, a1 - a0 + 0.8, c + d * 0.12, 2.32, (a0 + a1) / 2, 0x6a5a3a); };
    curtain('x', HZ1 - IN, -5.6, -3.4, -1, 0x7a2a3a); curtain('x', HZ0 + IN, -4.9, -2.7, 1, 0x2e5a4a); curtain('z', HX0 + IN, 8.5, 10, 1, 0x7a2a3a);
    // living room: rug, coffee table with remotes and a mug, floor lamp, a plant, shelves with ornaments
    k.box(2.6, 0.012, 1.8, -2.4, 0.012, 9.9, 0x8a3a2a); k.box(2.4, 0.013, 1.6, -2.4, 0.013, 9.9, 0xb86a4a);
    R(-2.9, 9.6, -1.8, 10.2, 0.42, 0.21, 0x3a2414, { collide: true, block: true });
    k.box(0.05, 0.02, 0.15, -2.6, 0.43, 9.8, 0x111111); k.box(0.05, 0.02, 0.15, -2.45, 0.43, 9.85, 0x222222, { rot: [0, 0.4, 0] }); k.cyl(0.04, 0.035, 0.09, -2.1, 0.465, 9.9, 0xd32f2f, 10);
    k.spawns.push(new THREE.Vector3(-2.3, 0.5, 10.0));
    k.cyl(0.015, 0.015, 1.6, -6.1, 0.8, 10.9, 0x222222, 6); k.cyl(0.13, 0.18, 0.06, -6.1, 0.03, 10.9, 0x222222, 12); k.cyl(0.12, 0.2, 0.25, -6.1, 1.65, 10.9, 0xf0e4c8, 12); k.lamp(-6.1, 1.6, 10.9, 0xffe8b8, 0.05);
    k.cyl(0.16, 0.12, 0.3, 0.75, 0.15, 8.9, 0xd8d0c0, 10); for (let i = 0; i < 9; i++) { const a = i * 0.7; k.box(0.05, 0.5, 0.02, 0.75 + Math.cos(a) * 0.08, 0.5, 8.9 + Math.sin(a) * 0.08, 0x3f7a2e, { rot: [Math.sin(a) * 0.4, a, Math.cos(a) * 0.4] }); }
    for (const y of [1.3, 1.65]) { k.box(0.22, 0.03, 1.0, HX0 + 0.22, y, 7.8, OAKD); for (let i = 0; i < 4; i++) k.box(0.08, 0.12 + (i % 2) * 0.08, 0.06, HX0 + 0.2, y + 0.08, 7.45 + i * 0.22, [0xd8c8a8, 0x1e5aa8, 0x8a1a1a, 0xffffff][i]); }
    // light switches and plug sockets by the doors and along the walls
    const sw = (axis, c, a, y, d) => axis === 'x' ? k.box(0.08, 0.08, 0.012, a, y, c + d * 0.006, 0xf8f8f8) : k.box(0.012, 0.08, 0.08, c + d * 0.006, y, a, 0xf8f8f8);
    sw('z', -0.66, 3.55, 1.2, -1); sw('z', -0.54, 3.55, 1.2, 1); sw('z', 1.09, 7.65, 1.2, -1); sw('z', 1.21, 7.65, 1.2, 1); sw('x', HZ1 - IN, 2.75, 1.2, -1);
    for (const [axis, c, a, d] of [['x', HZ1 - IN, -0.2, -1], ['x', HZ1 - IN, -4.8, -1], ['z', HX0 + IN, 6.5, 1], ['z', -0.66, 5.8, -1], ['z', 1.21, 11.2, 1]]) { sw(axis, c, a, 0.3, d); }
    // kitchen: white tile splashback, wall cupboards, a cooker with hob and hood, microwave, toaster, kitchen roll, a calendar
    const SPL = tileTex('#f4f4f2', '#ececea', '#c8c8c4', 32);
    k.texBox(0.008, 0.6, 4.1, HX1 - IN - 0.004, 1.24, 4.2, SPL, { tile: 0.3 }); k.texBox(2.85, 0.6, 0.008, 2.43, 1.24, 6.34 - 0.004, SPL, { tile: 0.3 });
    for (let i = 0; i < 4; i++) { const z = 2.4 + i * 0.85; k.box(0.34, 0.7, 0.8, HX1 - 0.27, 1.95, z, 0xf2f2ee); k.box(0.01, 0.12, 0.02, HX1 - 0.445, 1.7, z - 0.32, 0x888888); }
    for (let i = 0; i < 3; i++) { const x = 1.9 + i * 0.75; k.box(0.7, 0.7, 0.34, x, 1.95, 6.17, 0xf2f2ee); k.box(0.12, 0.01, 0.02, x + 0.25, 1.7, 5.995, 0x888888); }
    { const cx = 2.45; k.box(0.6, 0.84, 0.02, cx, 0.42, 5.73, 0x2a2a2e); k.box(0.46, 0.34, 0.01, cx, 0.42, 5.72, 0x111418); k.box(0.42, 0.02, 0.02, cx, 0.66, 5.71, 0xb0b0b0);   // oven door
      for (const [dx, dz] of [[-0.13, -0.12], [0.13, -0.12], [-0.13, 0.12], [0.13, 0.12]]) k.cyl(0.08, 0.08, 0.005, cx + dx, 0.945, 6.03 + dz, 0x1a1a1a, 14);   // hob rings
      k.box(0.6, 0.2, 0.45, cx, 1.62, 6.12, 0xb8bcc0); k.box(0.25, 0.4, 0.2, cx, 1.95, 6.24, 0xb8bcc0); }   // extractor hood
    k.box(0.5, 0.28, 0.36, 3.55, 1.08, 6.1, 0xd8d8dc); k.box(0.3, 0.2, 0.01, 3.5, 1.08, 5.915, 0x1a1a1a);   // microwave
    k.box(0.28, 0.18, 0.16, 1.55, 1.03, 6.15, 0xc62828); k.box(0.2, 0.01, 0.03, 1.55, 1.12, 6.12, 0x222222);   // toaster
    k.cyl(0.06, 0.06, 0.26, 4.15, 1.07, 5.0, 0xfafafa, 12);                                                // kitchen roll
    k.label('JUNE · BINS THURSDAY · LEWY GYM 6AM (LIES)', 0.3, 0.42, [-0.535, 1.6, 4.6], [0, Math.PI / 2, 0], { bg: '#fffef8', fg: '#333', border: '#c62828', size: 26 });
    // dining room: a ceiling pendant shade, a fruit bowl and table runner, candlesticks on the sideboard
    k.cyl(0.01, 0.01, 0.4, -4.3, 2.4, 4.6, 0x222222, 4); k.cyl(0.12, 0.3, 0.22, -4.3, 2.12, 4.6, 0x2a3a2a, 16);
    k.box(0.3, 0.004, 1.9, -4.3, 0.765, 4.6, 0xd8c8a0); k.cyl(0.14, 0.09, 0.07, -4.3, 0.8, 4.6, 0xf4f4f4, 14);
    for (let i = 0; i < 5; i++) k.parts.push(part(sph(0.035, 6, 4), [0xff8a1a, 0xd62828, 0x9ccc3a, 0xffe135, 0xd62828][i], [-4.3 + Math.cos(i * 1.3) * 0.06, 0.85, 4.6 + Math.sin(i * 1.3) * 0.06]));
    for (const z of [3.3, 5.3]) { k.cyl(0.03, 0.04, 0.25, -6.2, 0.98, z, 0xc8a050, 8); k.cyl(0.012, 0.012, 0.12, -6.2, 1.16, z, 0xf8f0e0, 6); }
    // hall: coat hooks with coats, a shoe rack, a radiator shelf with keys, a doormat inside
    k.box(0.03, 0.08, 0.9, 1.23, 1.7, 11.3, OAKD);
    for (const [z, col] of [[10.95, 0x1a2a4a], [11.25, 0x2a2a2a], [11.55, 0x6a3a1a]]) { k.box(0.16, 0.85, 0.3, 1.32, 1.28, z, col); k.box(0.12, 0.12, 0.18, 1.32, 1.66, z, col); }
    R(1.25, 10.8, 1.55, 11.8, 0.3, 0.15, OAKD); for (let i = 0; i < 4; i++) k.box(0.22, 0.08, 0.1, 1.4, 0.34, 10.95 + i * 0.24, [0xffffff, 0x111111, 0xf5f5f5, 0x1e5aa8][i]);
    // ---- outside, from the photo: white uPVC sills and frames, black downpipes and soil pipes, a hipped roof (above) ----
    for (const [a, b, y0] of [[-4.9, -2.7, 0.9], [1.9, 3.6, 1.0], [-4.9, -2.7, 3.3], [2.2, 3.1, 3.4]]) k.box(b - a + 0.12, 0.04, 0.12, (a + b) / 2, y0 - 0.03, HZ0 - 0.16, WHITE);
    for (const [a, b, y1] of [[-4.9, -2.7, 2.15], [1.9, 3.6, 2.15]]) { k.box(b - a, 0.05, 0.08, (a + b) / 2, y1 - 0.35, HZ0 - 0.02, WHITE); for (const x of [a + (b - a) / 4, b - (b - a) / 4]) k.box(0.04, 0.33, 0.08, x, y1 - 0.17, HZ0 - 0.02, WHITE); }   // top-light openers
    for (const [x, y] of [[-0.03, 1.05], [1.03, 1.05]]) k.box(0.08, 2.15, 0.12, x, y, HZ0 - 0.06, WHITE); k.box(1.14, 0.08, 0.12, 0.5, 2.12, HZ0 - 0.06, WHITE);   // back door frame
    k.box(0.9, 0.012, 0.55, 0.5, 0.012, HZ0 - 0.4, 0x3a3a3a);                                                // doormat
    const PIPE = 0x151515;
    for (const x of [-1.25, -6.15]) { k.cyl(0.04, 0.04, TOP - 0.2, x, (TOP - 0.2) / 2, HZ0 - 0.14, PIPE, 8); k.box(0.12, 0.08, 0.18, x, TOP - 0.15, HZ0 - 0.3, PIPE); k.box(0.12, 0.05, 0.14, x, 0.04, HZ0 - 0.2, PIPE); for (const y of [0.9, 2.2, 3.6, 4.8]) k.box(0.11, 0.03, 0.05, x, y, HZ0 - 0.11, PIPE); }   // downpipes
    k.box(2.25, 0.1, 0.1, -0.125, 2.75, HZ0 - 0.13, PIPE); k.box(0.1, 0.25, 0.1, 1.0, 2.62, HZ0 - 0.13, PIPE);                         // the waste pipe across to the downpipe, first floor
    k.box(0.06, 0.06, 0.25, 4.1, 2.55, HZ0 - 0.15, 0xf4f4f4); k.box(0.3, 0.06, 0.06, 4.2, 2.55, HZ0 - 0.25, 0xf4f4f4);               // a white overflow pipe
    k.box(0.08, 0.08, 0.06, 1.25, 0.6, HZ0 - 0.13, 0x9a9a9a); k.cyl(0.012, 0.012, 0.08, 1.25, 0.54, HZ0 - 0.18, 0x9a9a9a, 6);       // outside tap
    for (let i = 0; i < 26; i++) { const x = -6.3 + rnd() * 10.6, y = rnd() < 0.6 ? 0.05 + rnd() * 0.5 : 2.4 + rnd() * 2.6;
      const holes = [[-4.9, -2.7, 0.8, 2.3], [1.9, 3.6, 0.9, 2.3], [-4.9, -2.7, 3.2, 4.65], [2.2, 3.1, 3.3, 4.5], [-0.15, 1.15, -1, 2.3]];
      if (holes.some(([a, b, c, d]) => x > a - 0.1 && x < b + 0.1 && y > c && y < d)) continue;
      k.box(0.2 + rnd() * 0.5, 0.06 + rnd() * 0.25, 0.004, x, y, HZ0 - 0.104, [0xc8c2b0, 0xbcb6a4, 0xd2ccba][i % 3]); }      // weathering streaks
  }

  // ======================================================== NEXT DOOR (the other half of the semi), joined on the barbecue side
  { const NX0 = -12.6, NX1 = -6.62;
    k.texBox(NX1 - NX0, TOP, HZ1 - HZ0, (NX0 + NX1) / 2, TOP / 2, (HZ0 + HZ1) / 2, renderTex(), { tile: 1.2, collide: true, block: true });
    const win = (a, b, y0, y1, nets = true) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), new THREE.MeshLambertMaterial(nets ? { map: laceTex(), color: 0xe8e8e0 } : { color: 0x2a3440 }));
      g.position.set((a + b) / 2, (y0 + y1) / 2, HZ0 - 0.012); g.rotation.y = Math.PI; scene.add(g); glaze('x', HZ0 - 0.03, a, b, y0, y1); k.box(b - a + 0.12, 0.04, 0.12, (a + b) / 2, y0 - 0.03, HZ0 - 0.07, WHITE); };
    win(-9.9, -7.7, 0.9, 2.15, false); win(-11.9, -10.9, 0.0, 2.1, false); win(-10.4, -8.2, 3.3, 4.5); win(-12.2, -11.4, 3.4, 4.3);
    k.box(1.0, 2.1, 0.03, -11.4, 1.05, HZ0 - 0.02, 0xf4f4f4);                                                   // their back door
    for (const x of [-12.45, -9.0]) k.cyl(0.04, 0.04, TOP - 0.2, x, (TOP - 0.2) / 2, HZ0 - 0.14, 0x151515, 8);
    k.box(2.6, 0.1, 0.1, -8.4, 2.75, HZ0 - 0.13, 0x151515);
  }
  // the fence between the two gardens gets a trellis top near the houses, like the photo
  for (let z = -2.6; z < 1.9; z += 0.1) k.box(0.025, 0.42, 0.012, B.x0 + 0.02, 2.05, z, 0x8a6a48, { rot: [z % 0.2 < 0.1 ? 0.6 : -0.6, 0, 0] });
  k.box(0.04, 0.04, 4.5, B.x0 + 0.02, 2.27, -0.35, 0x6a4a2a); k.box(0.04, 0.04, 4.5, B.x0 + 0.02, 1.84, -0.35, 0x6a4a2a);
  for (const z of [-2.6, -0.8, 1.0]) k.box(0.1, 2.35, 0.1, B.x0 + 0.03, 1.175, z, 0x7a7a72);              // concrete posts

  // ======================================================== THE PATIO
  // the barbecue, under the big umbrella
  const bx = BBQ_SPOT.x, bz = BBQ_SPOT.z;
  { const BK = 0x1a1a1a, r = 0.28, L = 1.0, cy = 0.82;
    k.parts.push(part(new THREE.CylinderGeometry(r, r, L, 22, 1, false, Math.PI / 2, Math.PI), BK, [bx, cy, bz], [0, 0, Math.PI / 2]));   // the barrel's bottom half
    for (const sx of [-1, 1]) k.parts.push(part(new THREE.CircleGeometry(r, 22, Math.PI, Math.PI), BK, [bx + sx * L / 2, cy, bz], [0, sx * Math.PI / 2, 0]));
    k.parts.push(part(new THREE.CylinderGeometry(r + 0.01, r + 0.01, L + 0.02, 22, 1, true, -Math.PI / 2 + 0.3, Math.PI), 0x222222, [bx, cy + 0.02, bz + 0.03], [0, 0, Math.PI / 2]));   // lid, tipped open back
    for (let i = 0; i < 9; i++) R(bx - L / 2 + 0.02, bz - 0.24 + i * 0.06, bx + L / 2 - 0.02, bz - 0.235 + i * 0.06, 0.012, cy - 0.02, 0x6a6a6a, i === 0 ? { collide: true } : undefined);   // grate
    k.cyl(0.11, 0.11, 0.42, bx - L / 2 - 0.18, cy - 0.1, bz, BK, 14); k.box(0.2, 0.2, 0.2, bx - L / 2 - 0.12, cy - 0.1, bz, BK);   // offset firebox
    k.cyl(0.04, 0.04, 0.5, bx + L / 2 - 0.08, cy + 0.42, bz - 0.1, BK, 8); k.cyl(0.06, 0.06, 0.04, bx + L / 2 - 0.08, cy + 0.68, bz - 0.1, BK, 8);   // chimney
    for (const sx of [-0.42, 0.42]) for (const sz of [-0.18, 0.18]) k.box(0.04, cy - 0.2, 0.04, bx + sx, (cy - 0.2) / 2, bz + sz, BK);
    R(bx - 0.45, bz - 0.2, bx + 0.45, bz + 0.2, 0.02, 0.25, 0x2a2a2a); k.cyl(0.08, 0.08, 0.04, bx - 0.45, 0.08, bz - 0.2, 0x111111, 10); k.cyl(0.08, 0.08, 0.04, bx - 0.45, 0.08, bz + 0.2, 0x111111, 10);
    R(bx + L / 2, bz - 0.2, bx + L / 2 + 0.35, bz + 0.2, 0.025, cy - 0.06, 0x3a2a1a, { collide: true });   // side shelf
    k.blockers.push({ x0: bx - L / 2 - 0.3, x1: bx + L / 2 + 0.35, z0: bz - 0.3, z1: bz + 0.3, y1: 1.1 });
    k.lamp(bx, cy - 0.05, bz, 0xff5a10, 0.0, false); k.halo(bx, cy + 0.1, bz, 1.2, 0xff7a30); k.pool(bx, cy - 0.01, bz, 1.0, 0xff6a20);
    for (const ddx of [-0.3, 0, 0.3]) k.spawns.push(new THREE.Vector3(bx + ddx, cy + 0.06, bz));
    k.spawns.push(new THREE.Vector3(bx + L / 2 + 0.17, cy + 0.02, bz)); }
  // ---- the potted garden by the back door (pots everywhere: terracotta, green and blue glazed), a purple chair, a black plastic chair
  { const POT = [0xb8603a, 0xa8552f, 0x8fb070, 0x3a6a9a, 0xc87a4a, 0xd0c8b8], LEAF = [0x3f8a2e, 0x4a9a34, 0x356a26, 0x5aa83a];
    const pot = (x, z, s, col) => { k.cyl(0.16 * s, 0.11 * s, 0.26 * s, x, 0.13 * s, z, col, 12); k.cyl(0.17 * s, 0.17 * s, 0.03 * s, x, 0.26 * s, z, col, 12);
      const kind = rnd(); if (kind < 0.45) { leafyBall(k, x, 0.38 * s, z, 0.13 * s, { n: 14, r: 0.055 * s }); for (let i = 0; i < 6; i++) k.parts.push(part(sph(0.03 * s, 4, 3), [0xff6a3a, 0xff3a6a, 0xffffff, 0xb05aff, 0xffb03a][Math.floor(rnd() * 5)], [x + (rnd() - 0.5) * 0.2 * s, 0.4 * s + rnd() * 0.1 * s, z + (rnd() - 0.5) * 0.2 * s])); }
      else if (kind < 0.75) { for (let i = 0; i < 9; i++) k.box(0.025 * s, 0.4 * s, 0.006, x, 0.45 * s, z, LEAF[i % 4], { rot: [(rnd() - 0.5) * 0.9, rnd() * 3, (rnd() - 0.5) * 0.9] }); }   // spiky
      else { k.cyl(0.012 * s, 0.015 * s, 0.6 * s, x, 0.55 * s, z, 0x5a3a20, 5); leafyBall(k, x, 0.95 * s, z, 0.19 * s, { n: 22, r: 0.07 * s }); } };   // a little shrub (a ball of leaf cards on a stem)
    for (const [x, z, sc] of [[-0.35, 1.0, 1.1], [-0.65, 0.7, 0.8], [-0.3, 0.45, 1.3], [-0.85, 1.2, 0.9], [-1.05, 0.55, 0.7], [1.3, 1.0, 1.0], [1.55, 0.6, 0.8], [1.35, 0.35, 1.2], [1.75, 1.2, 0.7],
                             [-1.6, 1.5, 0.8], [-2.0, 1.55, 1.0], [-2.4, 1.5, 0.7], [-2.75, 1.55, 0.9], [-3.2, 1.0, 1.0], [-3.5, 0.6, 0.8], [-3.0, 0.3, 1.2], [-2.6, 0.1, 0.7], [-6.2, 1.4, 1.0], [-6.25, 0.6, 1.2], [-5.9, -0.2, 0.9]])
      pot(x, z, sc, POT[Math.floor(rnd() * POT.length)]);
    k.blockers.push({ x0: -1.2, x1: -0.15, z0: 0.3, z1: 1.35, y1: 0.5 }, { x0: 1.15, x1: 1.9, z0: 0.2, z1: 1.35, y1: 0.5 }, { x0: -3.7, x1: -1.4, z0: -0.1, z1: 1.7, y1: 0.5 });
    k.chair(-2.4, -0.75, 0.25, 0x9a7ad8, 0xa88ae0);                                                        // the purple painted chair on the grass
    { const cx = 0.35, cz = -1.4, ry = 0.5, c = Math.cos(ry), s2 = Math.sin(ry), BLK = 0x1e1e1e, at = (lx, lz) => [cx + lx * c + lz * s2, cz - lx * s2 + lz * c];
      const pb = (w, h, d, lx, y, lz, rot = 0) => { const [px, pz] = at(lx, lz); k.box(w, h, d, px, y, pz, BLK, { rot: [rot, ry, 0] }); };
      pb(0.48, 0.03, 0.46, 0, 0.42, 0); pb(0.48, 0.5, 0.03, 0, 0.7, 0.24, -0.15); for (const sx of [-1, 1]) { pb(0.03, 0.03, 0.42, sx * 0.24, 0.6, 0.02); for (const sz of [-1, 1]) pb(0.04, 0.42, 0.04, sx * 0.2, 0.21, sz * 0.19); }
      k.blockers.push({ x0: cx - 0.3, x1: cx + 0.3, z0: cz - 0.3, z1: cz + 0.3, y1: 0.9 }); }   // a black plastic garden chair
    // by the garage path: pallets against the wall, a hose reel, a traffic cone, a green plastic chair, bin bags
    for (let i = 0; i < 2; i++) { for (let j = 0; j < 5; j++) k.box(0.025, 1.0, 0.1, 1.95 - i * 0.12, 0.5, -2.6 + j * 0.2, 0xa8865a, { rot: [0, 0, 0.12] }); k.box(0.05, 0.08, 1.0, 1.92 - i * 0.12, 0.15, -2.2, 0x9a7a4a, { rot: [0, 0, 0.12] }); k.box(0.05, 0.08, 1.0, 1.82 - i * 0.12, 0.85, -2.2, 0x9a7a4a, { rot: [0, 0, 0.12] }); }
    k.cyl(0.2, 0.2, 0.06, 1.55, 0.35, -1.6, 0x2e7d32, 14); k.cyl(0.07, 0.07, 0.3, 1.55, 0.35, -1.6, 0x1b5e20, 10); for (let i = 0; i < 6; i++) k.cyl(0.21 - i * 0.012, 0.21 - i * 0.012, 0.015, 1.55, 0.25 + i * 0.03, -1.6, 0x3a8a3a, 14);
    k.cyl(0.02, 0.15, 0.5, 1.5, 0.25, -0.9, 0xff5a1a, 12); for (const y of [0.22, 0.35]) k.cyl(0.11 - (y - 0.2) * 0.25, 0.12 - (y - 0.2) * 0.25, 0.05, 1.5, y, -0.9, 0xffffff, 12); k.box(0.32, 0.03, 0.32, 1.5, 0.015, -0.9, 0x111111);   // traffic cone
    // buckets stacked and lined up against the wall, to the left of the garage door
    const bucket = (x, z, col, y = 0, tip = 0) => { k.parts.push(part(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 14, 1, true), col, [x, y + 0.15, z], [0, 0, tip])); k.cyl(0.12, 0.12, 0.01, x, y + 0.005, z, col, 14); k.cyl(0.155, 0.155, 0.02, x, y + 0.3, z, col, 14);
      k.parts.push(part(new THREE.TorusGeometry(0.15, 0.006, 4, 14, Math.PI), 0x888888, [x, y + 0.3, z], [0, Math.PI / 2, 0])); };
    bucket(1.88, -4.5, 0x2a6ac8); bucket(1.88, -4.5, 0x2a6ac8, 0.22); bucket(1.86, -4.88, 0x111111); bucket(1.55, -4.75, 0xd84315); bucket(1.86, -5.22, 0xf4f4f0);
    k.blockers.push({ x0: 1.38, x1: 2.05, z0: -5.4, z1: -4.32, y1: 0.55 });
  }
  // patio table + chairs on the right, cool box
  // a tiny round bistro table against the house wall, one rusty black garden chair
  { const tx = 3.05, tz = 1.5, IRON = 0x1c1c1c, RUST = [0x6a3a1c, 0x7a4a24, 0x5a2e14];
    k.cyl(0.3, 0.3, 0.02, tx, 0.72, tz, IRON, 20, { collide: true }); k.cyl(0.31, 0.31, 0.015, tx, 0.705, tz, 0x2a2a2a, 20);
    k.cyl(0.02, 0.025, 0.7, tx, 0.36, tz, IRON, 8);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; k.box(0.025, 0.02, 0.32, tx + Math.sin(a) * 0.14, 0.03, tz + Math.cos(a) * 0.14, IRON, { rot: [0, a, 0] }); }
    for (let i = 0; i < 7; i++) { const a = rnd() * 6.28, r = rnd() * 0.27; k.cyl(0.02 + rnd() * 0.03, 0.02 + rnd() * 0.03, 0.003, tx + Math.cos(a) * r, 0.731, tz + Math.sin(a) * r, RUST[i % 3], 7); }
    k.blockers.push({ x0: tx - 0.3, x1: tx + 0.3, z0: tz - 0.3, z1: tz + 0.3, y1: 0.73 });
    k.spawns.push(new THREE.Vector3(tx, 0.8, tz));
    // the chair, turned in to the table
    const cx = tx - 0.62, cz = tz - 0.12, ry = -Math.PI / 2 - 0.25, c = Math.cos(ry), s = Math.sin(ry);
    const at = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    const rb = (w, h, d, lx, y, lz, col) => { const [px, pz] = at(lx, lz); k.box(w, h, d, px, y, pz, col, { rot: [0, ry, 0] }); };
    k.cyl(0.2, 0.2, 0.02, cx, 0.45, cz, IRON, 16); k.seats.push({ x: cx, z: cz, yaw: ry + Math.PI, h: 0.464 });
    for (let i = -3; i <= 3; i++) rb(0.012, 0.004, 0.36, i * 0.05, 0.462, 0, 0x2a2a2a);              // seat slats
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rb(0.02, 0.45, 0.02, a * 0.15, 0.225, b * 0.15, IRON);
    for (const lx of [-0.16, 0.16]) rb(0.02, 0.5, 0.02, lx, 0.7, 0.17, IRON);                        // back uprights
    rb(0.34, 0.03, 0.02, 0, 0.94, 0.17, IRON); rb(0.34, 0.02, 0.02, 0, 0.6, 0.17, IRON);
    for (let i = -2; i <= 2; i++) rb(0.012, 0.32, 0.012, i * 0.06, 0.77, 0.17, IRON);               // back bars
    for (let i = 0; i < 12; i++) rb(0.014 + rnd() * 0.012, 0.012 + rnd() * 0.03, 0.014, [-0.16, 0.16, -0.06, 0, 0.06, 0.12][i % 6], 0.35 + rnd() * 0.58, 0.17, RUST[i % 3]);   // rust creeping up the bars
    k.blockers.push({ x0: cx - 0.22, x1: cx + 0.22, z0: cz - 0.22, z1: cz + 0.22, y1: 0.95 });
  }
  R(5.4, 1.2, 6.1, 1.7, 0.45, 0.225, 0x1e5aa8, { collide: true, block: true }); R(5.38, 1.18, 6.12, 1.72, 0.06, 0.48, WHITE);
  k.spawns.push(new THREE.Vector3(5.6, 0.6, 1.45), new THREE.Vector3(5.9, 0.6, 1.45));
  for (const x of [-6.1, -2.3, -0.4, 1.5]) { k.cyl(0.22, 0.16, 0.42, x, 0.21, 1.6, 0xb05a32, 12); leafyCone(k, x, 0.42, 1.6, 0.26, 0.66); }   // (clear of the house wall)   // (clipped cones of leaf cards)

  // ======================================================== THE GARAGE + OUTDOOR TOILET (x 2.1..6.5, z -5.6..-0.3), the little green shed behind
  const GX0 = 2.1, GX1 = B.x1, GZ0 = -5.6, GZ1 = -0.3, GH = 2.5;
  k.floor(GX0, GZ0, GX1, -2.4, tileTex('#6c6b66', '#66655f', '#4e4d49', 128), 0.007, 2);
  k.floor(GX0, -2.4, GX1, GZ1, tileTex('#5e5a54', '#57534d', '#3e3b37', 128), 0.007, 1.6);         // the outside loo: old stained concrete
  wallRun('z', GX0, GZ0, GZ1, GH, [[-4.2, -3.2, 0, 2.0], [-1.75, -1.05, 1.3, 1.85]], { color: RENDER, inColor: 0x9a958b, inSign: 1 });
  wallRun('x', GZ0, GX0, GX1, GH, [], { color: RENDER, inColor: 0x9a958b, inSign: 1 });
  // the garage runs on further back toward the shed (a store at the back, no way in): side walls, back wall with a window, roof
  { const ZB = -5.95;      // (past the stretch line, so it lands just short of the shed)
    k.box(0.2, GH, GZ0 - ZB, GX0, GH / 2, (GZ0 + ZB) / 2, RENDER, { collide: true, block: true }); k.box(0.2, GH, GZ0 - ZB, GX1 - 0.1, GH / 2, (GZ0 + ZB) / 2, RENDER, { collide: true, block: true });
    wallRun('x', ZB, GX0 - 0.1, GX1, GH, [[4.4, 5.6, 1.1, 1.9]], { color: RENDER });
    glaze('x', ZB, 4.4, 5.6, 1.1, 1.9); k.box(1.2, 0.8, 0.02, 5.0, 1.5, ZB + 0.12, 0x2a2622);   // dusty dark store behind the glass
    k.box(GX1 - GX0 + 0.25, 0.07, GZ0 - ZB, (GX0 + GX1 - 0.05) / 2, GH + 0.04, (GZ0 + ZB) / 2, 0x3a3a3a);   // roof carries on
    k.box(GX1 - GX0 + 0.25, 0.07, 0.3, (GX0 + GX1 - 0.05) / 2, GH + 0.04, ZB - 0.05, 0x3a3a3a); }
  wallRun('x', GZ1, GX0, GX1, GH, [], { color: RENDER, inColor: 0x9a958b, inSign: -1 });
  wallRun('z', GX1 - 0.1, GZ0, GZ1, GH, [], { color: RENDER, inColor: 0x9a958b, inSign: -1 });
  wallRun('x', -2.4, GX0, GX1, GH, [[2.6, 3.4, 0, 2.0]], { color: RENDER, t: 0.12 });                // garage | toilet (the loo's only door is in here)
  for (const [a, b] of [[GX0 + 0.1, 2.6], [3.4, GX1 - 0.2]]) k.box(b - a, GH, 0.01, (a + b) / 2, GH / 2, -2.4 - 0.067, 0x9a958b); k.box(0.8, GH - 2.0, 0.01, 3.0, (GH + 2.0) / 2, -2.4 - 0.067, 0x9a958b);   // garage side of it, grubby too
  R(GX0 - 0.15, GZ0 - 0.15, GX1 + 0.05, GZ1 + 0.15, 0.12, GH + 0.06, 0x3a3a3a);                         // flat felt roof
  { const gc = new THREE.Mesh(new THREE.PlaneGeometry(GX1 - GX0, GZ1 - GZ0), new THREE.MeshBasicMaterial({ color: 0x8a867c })); gc.rotation.x = Math.PI / 2; gc.position.set((GX0 + GX1) / 2, GH - 0.005, (GZ0 + GZ1) / 2); scene.add(gc); }
  leaf('z', GX0, -4.2, -3.2, 1, 0x2e5a3a); leaf('x', -2.4, 2.6, 3.4, 1, 0x5a4a3a);
  k.label('GARAGE', 0.6, 0.16, [GX0 - 0.11, 2.2, -3.7], [0, -Math.PI / 2, 0], { bg: '#2e5a3a', fg: '#fff', border: null, size: 44 });
  k.label('BOG', 0.4, 0.16, [3.0, 2.2, -2.47], [0, Math.PI, 0], { bg: '#fff', fg: '#111', border: '#111', size: 44 });
  // ---- the garage outside: pebbledash render, a brick plinth course, fascia + gutter + downpipes, sills, a light, a meter box,
  // air bricks, garden tools leant against it, an outside tap, a few hanging pots, stains and cracks ----
  { const DASH = pebbleTex(), ZB = -5.95, BR = brickTex(), OX = GX0 - 0.105, OZ = GZ1 + 0.105;
    // pebbledash panels on the lawn side (around the door and the toilet window) and the patio end
    const sideX = (z0, z1, y0, y1) => k.texBox(0.012, y1 - y0, z1 - z0, OX, (y0 + y1) / 2, (z0 + z1) / 2, DASH, { tile: 0.8 });
    sideX(ZB - 0.1, -4.2, 0.25, GH); sideX(-4.2, -3.2, 2.0, GH); sideX(-3.2, -1.75, 0.25, GH); sideX(-1.75, -1.05, 0.25, 1.3); sideX(-1.75, -1.05, 1.85, GH); sideX(-1.05, GZ1 + 0.1, 0.25, GH);
    k.texBox(GX1 - GX0 + 0.2, GH - 0.25, 0.012, (GX0 + GX1) / 2, 0.25 + (GH - 0.25) / 2, OZ, DASH, { tile: 0.8 });
    // brick plinth course along the bottom
    for (const [z0, z1] of [[ZB - 0.1, -4.2], [-3.2, GZ1 + 0.1]]) k.texBox(0.03, 0.25, z1 - z0, OX - 0.01, 0.125, (z0 + z1) / 2, BR, { tile: 0.6 });
    k.texBox(GX1 - GX0 + 0.2, 0.25, 0.03, (GX0 + GX1) / 2, 0.125, OZ + 0.01, BR, { tile: 0.6 });
    // fascia board, gutter and two downpipes
    k.box(0.03, 0.18, GZ1 - ZB + 0.3, GX0 - 0.17, GH - 0.03, (ZB + GZ1) / 2, 0x2a2a2a); k.box(0.1, 0.08, GZ1 - ZB + 0.3, GX0 - 0.23, GH - 0.1, (ZB + GZ1) / 2, 0x1e1e1e);
    k.box(GX1 - GX0 + 0.35, 0.18, 0.03, (GX0 + GX1) / 2, GH - 0.03, GZ1 + 0.17, 0x2a2a2a);
    for (const z of [ZB + 0.15, -2.6]) { k.cyl(0.035, 0.035, GH - 0.2, GX0 - 0.2, (GH - 0.2) / 2, z, 0x1e1e1e, 8); k.box(0.1, 0.04, 0.08, GX0 - 0.2, 0.05, z, 0x1e1e1e); for (const y of [0.6, 1.4, 2.1]) k.box(0.1, 0.03, 0.03, GX0 - 0.15, y, z, 0x1e1e1e); }
    // the toilet's window sill outside, a door frame and threshold for the garage door
    k.box(0.16, 0.05, 0.84, GX0 - 0.17, 1.27, -1.4, 0xbab4a8);
    for (const z of [-4.24, -3.16]) k.box(0.06, 2.05, 0.08, GX0 - 0.12, 1.02, z, 0xf2f2ee); k.box(0.06, 0.08, 1.16, GX0 - 0.12, 2.04, -3.7, 0xf2f2ee); k.box(0.2, 0.04, 1.0, GX0 - 0.15, 0.02, -3.7, 0x8a8a8a);
    // an outside light over the door (with a little glow), a meter box, air bricks, an outside tap
    k.box(0.08, 0.2, 0.14, GX0 - 0.15, 2.25, -3.7, 0x1a1a1a); k.box(0.02, 0.14, 0.1, GX0 - 0.2, 2.24, -3.7, 0xf8f0d0); k.lamp(GX0 - 0.21, 2.24, -3.7, 0xfff4d0, 0.03, true);
    k.box(0.12, 0.45, 0.32, GX0 - 0.16, 0.75, -5.1, 0xd8d4cc); k.box(0.01, 0.4, 0.27, GX0 - 0.225, 0.75, -5.1, 0xc8c4bc); k.box(0.02, 0.04, 0.04, GX0 - 0.23, 0.75, -4.97, 0x333333);
    for (const z of [-5.5, -2.9, -0.8]) { k.box(0.02, 0.07, 0.22, GX0 - 0.115, 0.17, z, 0x6a6a66); for (let i = 0; i < 4; i++) k.box(0.005, 0.04, 0.03, GX0 - 0.127, 0.17, z - 0.075 + i * 0.05, 0x222222); }
    k.box(0.06, 0.08, 0.08, GX0 - 0.14, 0.55, -2.25, 0x9a9a9a); k.box(0.03, 0.03, 0.1, GX0 - 0.17, 0.6, -2.25, 0x3a8a3a); k.cyl(0.012, 0.012, 0.08, GX0 - 0.19, 0.5, -2.25, 0x9a9a9a, 6);
    // garden tools leant against the wall: a spade, a fork, a rake, a broom
    const lean = (z, col, head, headCol) => { k.box(0.03, 1.3, 0.03, GX0 - 0.25, 0.68, z, col, { rot: [0, 0, -0.18] }); head(z, headCol); };
    lean(-5.75, 0x6a4a2a, (z, c) => k.box(0.03, 0.26, 0.2, GX0 - 0.36, 0.13, z, c), 0x8a9098);                                                  // spade
    lean(-5.55, 0x6a4a2a, (z, c) => { for (let i = 0; i < 4; i++) k.box(0.015, 0.26, 0.012, GX0 - 0.36, 0.13, z - 0.06 + i * 0.04, c); }, 0x8a9098);   // fork
    lean(-5.3, 0x5a3a20, (z, c) => { k.box(0.03, 0.03, 0.4, GX0 - 0.37, 0.04, z, c); for (let i = 0; i < 10; i++) k.box(0.008, 0.06, 0.008, GX0 - 0.37, 0.02, z - 0.18 + i * 0.04, c); }, 0x3a3a3a);   // rake
    // hanging baskets of trailing plants on brackets either side of the door
    for (const z of [-5.75, -2.8]) { k.box(0.35, 0.02, 0.02, GX0 - 0.27, 1.9, z, 0x1a1a1a); k.cyl(0.003, 0.003, 0.25, GX0 - 0.42, 1.76, z, 0x333333, 4);
      k.parts.push(part(new THREE.SphereGeometry(0.15, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x5a3a20, [GX0 - 0.42, 1.62, z]));
      for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, r = rnd() * 0.16; k.parts.push(part(sph(0.03, 4, 3), i % 3 ? [0xff4f7b, 0xffffff, 0x9a4aff, 0xffd400][i % 4] : 0x3f8a2e, [GX0 - 0.42 + Math.cos(a) * r, 1.62 + 0.02 - rnd() * 0.18, z + Math.sin(a) * r])); } }
    // weathering: rain stains under the gutter, a crack, a bit of moss on the plinth
    for (let i = 0; i < 9; i++) { const z = ZB + 0.3 + rnd() * (GZ1 - ZB - 0.6); if (z > -4.3 && z < -3.1) continue; k.box(0.004, 0.3 + rnd() * 0.6, 0.06 + rnd() * 0.08, OX - 0.008, GH - 0.25 - rnd() * 0.2, z, 0x9a968a); }
    for (let i = 0; i < 6; i++) k.box(0.004, 0.08, 0.02, OX - 0.009, 1.0 + i * 0.07, -2.0 + Math.sin(i * 1.7) * 0.03, 0x6a665e, { rot: [0.4 * Math.sin(i), 0, 0] });
    for (let i = 0; i < 14; i++) k.box(0.012, 0.03 + rnd() * 0.06, 0.05 + rnd() * 0.15, OX - 0.02, 0.24 + rnd() * 0.04, ZB + rnd() * (GZ1 - ZB), [0x3f6a2e, 0x4a7a34][i % 2]);
  }
  buildGarage(k, scene, R, rnd);                                                                // workbench + tools, shelving, freezer, Lewy's gym, Ian's fishing gear (garage.js)
  k.light(4.3, 2.3, -4.0, 0xf0f2e8, 1.6, 5.5);   // a dimmer, grubbier garage (not as dark as the loo)
  // the little green shed behind the garage: sage clapboard, apex felt roof, a dusty window
  { const SX0 = 4.25, SX1 = 6.4, SZ0 = -8.25, SZ1 = -5.95, EAVE = 1.95, RIDGE = 2.45;
    const SHED = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#8fb3a0'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, y + 28, w, 4); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y, w, 3); }
      for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},0.04)`; g.fillRect(Math.random() * w, Math.random() * h, 6, 2); }
    });
    k.texBox(SX1 - SX0, EAVE, SZ1 - SZ0, (SX0 + SX1) / 2, EAVE / 2, (SZ0 + SZ1) / 2, SHED, { tile: 1.6, collide: true, block: true });
    k.box(SX1 - SX0 + 0.04, 0.12, SZ1 - SZ0 + 0.04, (SX0 + SX1) / 2, 0.06, (SZ0 + SZ1) / 2, 0x6a7a6a);   // weathered bottom board
    // gable ends
    const gs = new THREE.Shape([new THREE.Vector2(-(SX1 - SX0) / 2, 0), new THREE.Vector2((SX1 - SX0) / 2, 0), new THREE.Vector2(0, RIDGE - EAVE)]);
    for (const z of [SZ0, SZ1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(gs), new THREE.MeshLambertMaterial({ color: 0x8fb3a0, side: THREE.DoubleSide })); m.position.set((SX0 + SX1) / 2, EAVE, z); scene.add(m); m.castShadow = m.receiveShadow = true; }
    // the roof: grey-green felt, overhanging, with a fascia board
    const half = (SX1 - SX0) / 2 + 0.15, ang = Math.atan2(RIDGE - EAVE, (SX1 - SX0) / 2), sl = Math.hypot(half, (RIDGE - EAVE) * half / ((SX1 - SX0) / 2));
    for (const s of [-1, 1]) k.box(sl, 0.06, SZ1 - SZ0 + 0.3, (SX0 + SX1) / 2 + s * sl / 2 * Math.cos(ang), (EAVE + RIDGE) / 2 + 0.02, (SZ0 + SZ1) / 2, 0x55605a, { rot: [0, 0, -s * ang] });
    for (const z of [SZ0 - 0.15, SZ1 + 0.15]) for (const s of [-1, 1]) k.box(sl, 0.12, 0.03, (SX0 + SX1) / 2 + s * sl / 2 * Math.cos(ang), (EAVE + RIDGE) / 2 - 0.04, z, 0x7fa390, { rot: [0, 0, -s * ang] });
    // window on the garden side (brown frame, dark dusty glass) and a door on the back gable
    k.box(0.02, 0.72, 1.22, SX0 - 0.01, 1.45, (SZ0 + SZ1) / 2 + 0.25, 0x8a5a32);
    k.box(0.02, 0.62, 1.1, SX0 - 0.02, 1.45, (SZ0 + SZ1) / 2 + 0.25, 0x2a2420);
    k.box(0.04, 0.03, 1.25, SX0 - 0.03, 1.08, (SZ0 + SZ1) / 2 + 0.25, 0x8fb3a0);
    k.box(0.75, 1.75, 0.02, SX0 + 0.75, 0.9, SZ0 - 0.01, 0x84a894); k.cyl(0.02, 0.02, 0.06, SX0 + 1.0, 0.95, SZ0 - 0.04, 0x222222, 6);
    for (const y of [0.35, 1.45]) k.box(0.7, 0.04, 0.02, SX0 + 0.75, y, SZ0 - 0.025, 0x333333);     // hinges
  }
  // the outside toilet: in through the door from the garage; the frosted window on the right-hand wall as you
  // come in, the loo opposite it on the far wall with the old high-level cistern and pull chain, a ladder stood behind it
  { const GRIME = 0x77716a, DIRT = 0x5c5750, WZ0 = -1.75, WZ1 = -1.05, TX = GX1 - 0.2 - 0.32, TZ = -1.4;
    const zIn = -2.4 + 0.067, xL = GX0 + 0.113, xR = GX1 - 0.213, zF = GZ1 - 0.113;
    // grubby inside faces (all leave the doorway and the window open)
    for (const [a, b] of [[GX0 + 0.1, 2.6], [3.4, GX1 - 0.2]]) k.box(b - a, GH, 0.01, (a + b) / 2, GH / 2, zIn, GRIME);
    k.box(0.8, GH - 2.0, 0.01, 3.0, (GH + 2.0) / 2, zIn, GRIME);                                            // above the door
    for (const [a, b] of [[-2.4, WZ0], [WZ1, GZ1]]) k.box(0.01, GH, b - a, xL, GH / 2, (a + b) / 2, GRIME);
    k.box(0.01, 1.3, WZ1 - WZ0, xL, 0.65, (WZ0 + WZ1) / 2, GRIME); k.box(0.01, GH - 1.85, WZ1 - WZ0, xL, (GH + 1.85) / 2, (WZ0 + WZ1) / 2, GRIME);
    k.box(0.01, GH, 2.1, xR, GH / 2, -1.35, GRIME); k.box(GX1 - GX0 - 0.3, GH, 0.01, (GX0 + GX1 - 0.1) / 2, GH / 2, zF, GRIME);
    for (let i = 0; i < 26; i++) { const x = GX0 + 0.3 + rnd() * 3.8; if (x > 2.45 && x < 3.55) continue; k.box(0.1 + rnd() * 0.4, 0.05 + rnd() * 0.3, 0.005, x, 0.1 + rnd() * 2.2, zIn + 0.006, [DIRT, 0x6a5e48, 0x4e4a44][i % 3]); }   // damp patches
    for (let i = 0; i < 14; i++) k.box(0.005, 0.05 + rnd() * 0.3, 0.1 + rnd() * 0.4, xR - 0.006, 0.1 + rnd() * 2.2, -2.3 + rnd() * 1.9, [DIRT, 0x6a5e48][i % 2]);
    const lc = new THREE.Mesh(new THREE.PlaneGeometry(GX1 - GX0 - 0.2, 2.1), new THREE.MeshBasicMaterial({ color: 0x4a4740 }));
    lc.rotation.x = Math.PI / 2; lc.position.set((GX0 + GX1 - 0.1) / 2, GH - 0.012, -1.35); scene.add(lc);
    // the frosted window (you can't see through it either way)
    const wm = (Math.PI / 2), fz = (WZ0 + WZ1) / 2;
    for (const [x, r] of [[GX0 + 0.02, wm], [GX0 - 0.02, -wm]]) { const fw = new THREE.Mesh(new THREE.PlaneGeometry(WZ1 - WZ0, 0.55), new THREE.MeshBasicMaterial({ map: frostedTex(), color: 0xc8d0c8 })); fw.position.set(x, 1.575, fz); fw.rotation.y = r; scene.add(fw); }
    for (const x of [GX0 - 0.09, GX0 + 0.09]) { k.box(0.04, 0.05, WZ1 - WZ0 + 0.06, x, 1.85, fz, 0xd8d0b8); k.box(0.04, 0.05, WZ1 - WZ0 + 0.06, x, 1.3, fz, 0xd8d0b8); k.box(0.04, 0.6, 0.05, x, 1.575, WZ0, 0xd8d0b8); k.box(0.04, 0.6, 0.05, x, 1.575, WZ1, 0xd8d0b8); }
    k.box(0.18, 0.03, WZ1 - WZ0 + 0.2, GX0 + 0.15, 1.28, fz, 0xd8d0b8);                                     // sill
    // the loo itself, against the far wall, facing the window: yellowed bowl, wooden seat (lid up)
    k.cyl(0.2, 0.16, 0.42, TX, 0.21, TZ, 0xd8d0b4, 14, { block: true }); k.cyl(0.22, 0.22, 0.035, TX, 0.445, TZ, 0x6a4a2a, 14); k.cyl(0.13, 0.13, 0.04, TX, 0.45, TZ, 0x2a2420, 12);
    k.box(0.03, 0.5, 0.36, TX + 0.23, 0.72, TZ, 0x6a4a2a, { rot: [0, 0, 0.18] });
    // high-level cistern on brackets, the long flush pipe down to the bowl, the pull chain
    const WX = xR - 0.1;
    k.box(0.2, 0.24, 0.46, WX, 2.22, TZ, 0x2a3a2e); k.box(0.22, 0.03, 0.48, WX, 2.35, TZ, 0x1e2a22);
    for (const z of [TZ - 0.17, TZ + 0.17]) k.box(0.2, 0.03, 0.03, WX + 0.02, 2.08, z, 0x222222);
    k.cyl(0.022, 0.022, 1.7, WX + 0.04, 1.23, TZ, 0x3a3a36, 8); k.box(0.3, 0.04, 0.04, TX + 0.12, 0.42, TZ, 0x3a3a36);
    k.box(0.02, 0.02, 0.22, WX - 0.08, 2.13, TZ - 0.18, 0x222222);
    for (let i = 0; i < 14; i++) k.box(0.008, 0.045, 0.008, WX - 0.08, 2.1 - i * 0.05, TZ - 0.29, 0x8a8a80);
    k.box(0.04, 0.1, 0.04, WX - 0.08, 1.37, TZ - 0.29, 0xe8e0c8);                                         // pull handle
    // the ladder stood up behind the loo, against the far wall
    { const LZ = TZ - 0.6;      // to the left of the loo as you face it, leaning on the far wall
      for (const z of [LZ - 0.19, LZ + 0.19]) k.box(0.04, 2.45, 0.05, xR - 0.18, 1.2, z, 0x8a8a8a, { rot: [0, 0, 0.12] });
      for (let i = 0; i < 7; i++) k.box(0.03, 0.025, 0.38, xR - 0.15 - i * 0.036, 0.25 + i * 0.3, LZ, 0x7a7a7a); }
    // bits and bobs: loo rolls, a bucket, a broom, a cobweb, the sign
    for (let i = 0; i < 2; i++) k.cyl(0.055, 0.055, 0.1, xR - 0.12, 0.05 + i * 0.1, -0.55, 0xe8e4d8, 10);
    k.cyl(0.055, 0.055, 0.1, 5.3, 0.055, -0.75, 0xe8e4d8, 10);
    k.cyl(0.14, 0.11, 0.3, 2.5, 0.15, -0.6, 0x2a5a8a, 12); k.box(0.03, 1.3, 0.03, 2.3, 0.65, -0.5, 0x6a4a2a, { rot: [0.15, 0, 0.12] }); k.box(0.28, 0.08, 0.1, 2.31, 0.05, -0.42, 0x3a2a1a);
    for (let i = 0; i < 6; i++) k.box(0.002, 0.002, 0.45, GX1 - 0.35, GH - 0.08 - i * 0.03, -0.55 - i * 0.03, 0xdddddd, { rot: [0, 0.8, 0] });
    k.label('', 0.62, 0.62, [4.7, 1.5, zIn + 0.012], [0, 0, 0], { tex: harrySignTex() });               // the Harry incident
    k.label('PLEASE DON\'T, RONNIE', 0.5, 0.18, [4.4, 1.6, zF - 0.008], [0, Math.PI, 0], { bg: '#e8e0c8', fg: '#8a1a1a', border: '#8a1a1a', size: 40 });
    k.cyl(0.003, 0.003, 0.3, 4.2, GH - 0.16, -1.35, 0x111111, 4); k.lamp(4.2, GH - 0.34, -1.35, 0xffd890, 0.035);   // bare bulb
  }
  // the wheelbarrow behind the garage
  { const wx = 4.7, wz = -9.3;
    k.box(0.75, 0.32, 1.0, wx, 0.55, wz, 0x2e7d32, { block: true }); k.box(0.65, 0.04, 0.9, wx, 0.7, wz, 0x5a3a20);
    k.cyl(0.2, 0.2, 0.08, wx, 0.2, wz - 0.65, 0x1a1a1a, 12);
    for (const s of [-1, 1]) { k.box(0.04, 0.04, 1.2, wx + s * 0.3, 0.55, wz + 0.5, 0x3a3a3a, { rot: [-0.25, 0, 0] }); k.box(0.04, 0.4, 0.04, wx + s * 0.28, 0.2, wz + 0.25, 0x3a3a3a); } }

  // ======================================================== THE CABIN (x -4.5..5, z -16.2..-11)
  const CX0 = -4.5, CX1 = 5.0, CZ0 = -16.2, CZ1 = -11, CH = 2.4, PART = -0.7;
  const DARK = woodTex('#b8682e');                                              // honey-orange pine boards, like the real cabin
  k.floor(CX0, CZ0, CX1, CZ1, woodTex('#a65a2c'), 0.008, 1.0);                                         // orange-brown floorboards
  // a grey concrete plinth all round the bottom, sticking out a touch
  for (const [x0, z0, x1, z1] of [[CX0 - 0.12, CZ0 - 0.12, CX1 + 0.12, CZ0 + 0.1], [CX0 - 0.12, CZ1 - 0.1, CX1 + 0.12, CZ1 + 0.12], [CX0 - 0.12, CZ0, CX0 + 0.1, CZ1], [CX1 - 0.1, CZ0, CX1 + 0.12, CZ1]]) R(x0, z0, x1, z1, 0.2, 0.1, 0xb4b0a6, { collide: true }); R(CX0 - 0.13, CZ1 + 0.1, CX1 + 0.13, CZ1 + 0.13, 0.02, 0.2, 0xc8c4ba);   // (a ring under the walls, so the floor inside stays wood)
  wallRun('x', CZ1, CX0, CX1, CH, [[-3.05, -2.0, 1.05, 1.9], [1.9, 3.5, 0, 2.05]], { tex: CLAD, inTex: DARK, inColor: 0xb8682e, inSign: -1, t: 0.14 });   // small window (spare room), double doors (lounge)
  wallRun('x', CZ0, CX0, CX1, CH, [], { tex: CLAD, inTex: DARK, inColor: 0xb8682e, inSign: 1, t: 0.14 });
  wallRun('z', CX0, CZ0, CZ1, CH, [[-14.6, -13.2, 0.9, 1.9]], { tex: CLAD, inTex: DARK, inColor: 0xb8682e, inSign: 1, t: 0.14 });
  wallRun('z', CX1, CZ0, CZ1, CH, [], { tex: CLAD, inTex: DARK, inColor: 0xb8682e, inSign: -1, t: 0.14 });
  wallRun('z', PART, CZ0, CZ1, CH, [[-13.0, -12.1, 0, 2.0]], { tex: DARK, t: 0.1 });               // spare room | lounge (dark boards)
  glaze('z', CX0, -14.6, -13.2, 0.9, 1.9, 0x3a2a1a);
  // --- the front, as in the photo ---
  const FZ = CZ1 + 0.075, HONEY = 0xb8682a, DKFR = 0x4a2614;
  // the small window: dark-stained frame, two panes (top and bottom), white lace nets behind, a sill
  glaze('x', CZ1, -3.05, -2.0, 1.05, 1.9, DKFR);
  k.box(1.05, 0.04, 0.05, -2.525, 1.475, FZ, DKFR);
  { const lace = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.82), new THREE.MeshLambertMaterial({ map: laceTex(), transparent: true, side: THREE.DoubleSide }));
    lace.position.set(-2.525, 1.47, CZ1 - 0.03); scene.add(lace); }
  // the double doors, flung open flat against the front: honey-varnished, four panes up top, a panel below
  for (const [hx, dir] of [[1.9, -1], [3.5, 1]]) {
    const cx = hx + dir * 0.4, z = FZ + 0.05;
    k.box(0.8, 2.0, 0.04, cx, 1.17, z, HONEY);                                                          // the leaf
    k.box(0.66, 0.8, 0.01, cx, 0.62, z + 0.022, 0xa85a20);                                             // bottom panel
    for (const [w, h, x, y] of [[0.8, 0.06, cx, 1.24], [0.8, 0.06, cx, 2.14], [0.06, 0.9, cx - 0.37, 1.69], [0.06, 0.9, cx + 0.37, 1.69], [0.04, 0.9, cx, 1.69], [0.74, 0.04, cx, 1.69]]) k.box(w, h, 0.03, x, y, z + 0.03, HONEY);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.84), glassMat); gl.position.set(cx, 1.69, z + 0.025); scene.add(gl);
    for (const y of [0.45, 1.85]) k.box(0.12, 0.03, 0.02, hx + dir * 0.06, y, z + 0.03, 0x222222);   // hinges
  }
  k.box(1.7, 0.08, 0.16, 2.7, 2.09, FZ, HONEY); for (const x of [1.87, 3.53]) k.box(0.06, 2.0, 0.16, x, 1.05, FZ, HONEY);   // door frame
  k.box(1.6, 0.04, 0.3, 2.7, 0.21, CZ1 + 0.02, 0x8a6a4a);                                              // threshold
  // white curtains tied back inside the doorway, a doormat
  for (const x of [2.05, 3.35]) { k.texBox(0.3, 1.95, 0.08, x, 1.05, CZ1 - 0.2, floralTex(), { tile: 0.6 }); k.box(0.2, 0.04, 0.1, x, 1.0, CZ1 - 0.17, 0xc8b898); }   // cream floral curtains, tied back
  k.box(1.1, 0.012, 0.6, 2.7, 0.015, CZ1 - 0.6, 0x9a8a70);
  // paving slabs on the grass just outside the doors
  for (const [x, z] of [[2.25, 0.5], [3.15, 0.5], [2.25, 1.15], [3.15, 1.15], [4.05, 0.5]]) k.box(0.62, 0.04, 0.6, x, 0.02, CZ1 + z, [0xc4bfb4, 0xb8b3a8, 0xcac5ba][Math.floor(rnd() * 3)], { collide: true });
  // black security light up under the eaves, right of the doors
  k.box(0.3, 0.16, 0.12, 4.15, 2.15, FZ + 0.06, 0x2a2a2a); k.box(0.24, 0.1, 0.02, 4.15, 2.13, FZ + 0.125, 0xd8d8c8);
  // a trellis panel and a terracotta pot at the left corner
  // (a diamond lattice fence filling the whole gap between the cabin and the left fence, on two posts)
  { const X0 = B.x0 + 0.04, X1 = CX0 - 0.04, Y0 = 0.15, Y1 = 1.55, Z = CZ1 + 0.25, ST = 0xd8c8a8, A = 0.6, dx = 1 / Math.tan(A);
    for (const x of [X0 + 0.04, X1 - 0.04]) k.box(0.07, Y1 + 0.05, 0.07, x, (Y1 + 0.05) / 2, Z, 0xbcae90);
    k.box(X1 - X0, 0.04, 0.04, (X0 + X1) / 2, Y1, Z, ST); k.box(X1 - X0, 0.04, 0.04, (X0 + X1) / 2, Y0, Z, ST);
    // slats at +/- angle A, clipped to the rectangle
    for (const sgn of [1, -1]) for (let c = X0 - (Y1 - Y0) * dx; c < X1; c += 0.22) {
      // line: x = c + (y - Y0) * dx * sgn' (sgn picks the lean); clip to [X0, X1] x [Y0, Y1]
      const xa = sgn > 0 ? c : X1 - (c - X0) - 0, xAt = (y) => sgn > 0 ? xa + (y - Y0) * dx : xa - (y - Y0) * dx;
      let ya = Y0, yb = Y1;
      const yForX = (x) => Y0 + (sgn > 0 ? (x - xa) : (xa - x)) / dx;
      if (sgn > 0) { ya = Math.max(ya, yForX(X0)); yb = Math.min(yb, yForX(X1)); } else { ya = Math.max(ya, yForX(X1)); yb = Math.min(yb, yForX(X0)); }
      if (yb - ya < 0.05) continue;
      const pa = [xAt(ya), ya], pb = [xAt(yb), yb], L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
      k.box(L, 0.022, 0.015, (pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, Z + sgn * 0.012, ST, { rot: [0, 0, Math.atan2(pb[1] - pa[1], pb[0] - pa[0])] });
    }
    k.blockers.push({ x0: X0, x1: X1, z0: Z - 0.05, z1: Z + 0.05, y1: Y1 });
  }
  k.cyl(0.18, 0.13, 0.28, CX0 - 0.3, 0.14, CZ1 + 0.55, 0xb05a32, 12); k.cyl(0.04, 0.16, 0.25, CX0 - 0.3, 0.38, CZ1 + 0.55, 0x4a8a34, 8);
  // inside, the ceiling follows the roof: two sloping boarded halves up to the ridge, dark wood gable ends,
  // and the partition carried up to the slope; a ridge beam and two cross ties
  { const mid = (CX0 + CX1) / 2, hw = (CX1 - CX0) / 2, RISE = 0.85, ang = Math.atan2(RISE, hw), sl = Math.hypot(hw, RISE) + 0.04, D = CZ1 - CZ0;
    const wood = (rx, ry) => { const t = DARK.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); };
    for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(sl, D); g.rotateX(Math.PI / 2); g.rotateZ(-s * ang);
      const m = new THREE.Mesh(g, wood(sl / 1.2, D / 1.2)); m.position.set(mid + s * hw / 2, CH + RISE / 2 - 0.09, (CZ0 + CZ1) / 2); scene.add(m); }
    const gab = new THREE.Shape([new THREE.Vector2(-hw, 0), new THREE.Vector2(hw, 0), new THREE.Vector2(0, RISE - 0.08)]);
    for (const z of [CZ1 - 0.075, CZ0 + 0.075]) { const g = new THREE.ShapeGeometry(gab), uv = g.attributes.uv, pa = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (pa.getX(i) + hw) / 1.2, pa.getY(i) / 1.2);
      const m = new THREE.Mesh(g, wood(1, 1)); m.position.set(mid, CH, z); scene.add(m); }
    const pTop = CH + (RISE - 0.08) * (1 - Math.abs(PART - mid) / hw);
    k.texBox(0.1, pTop - CH, D - 0.14, PART, (CH + pTop) / 2, (CZ0 + CZ1) / 2, DARK, { tile: 1.2 });
    k.box(0.12, 0.14, D, mid, CH + RISE - 0.15, (CZ0 + CZ1) / 2, 0x9a5424);                                  // ridge beam
    for (const z of [CZ0 + 1.6, CZ1 - 1.6]) k.box(CX1 - CX0 - 0.1, 0.1, 0.1, mid, CH + 0.05, z, 0x9a5424);   // ties
    k.box(CX1 - CX0, 0.1, 0.06, mid, CH - 0.03, CZ1 - 0.1, 0x9a5424); k.box(CX1 - CX0, 0.1, 0.06, mid, CH - 0.03, CZ0 + 0.1, 0x9a5424);   // wall plates
  }
  // the roof: a low triangle, ridge running front to back, gable end on the front with scalloped
  // bargeboards, a pointed finial at the top and a trim board down the middle
  { const mid = (CX0 + CX1) / 2, half = (CX1 - CX0) / 2 + 0.3, RISE = 0.85, ang = Math.atan2(RISE, (CX1 - CX0) / 2), sl = half / Math.cos(ang), L = CZ1 - CZ0 + 0.5;
    for (const s of [-1, 1]) k.box(sl, 0.07, L, mid + s * half / 2, CH + RISE / 2 + 0.05, (CZ0 + CZ1) / 2, 0x3a3634, { rot: [0, 0, -s * ang] });
    const gab = new THREE.Shape([new THREE.Vector2(-(CX1 - CX0) / 2, 0), new THREE.Vector2((CX1 - CX0) / 2, 0), new THREE.Vector2(0, RISE)]);
    for (const z of [CZ1 + 0.07, CZ0 - 0.07]) { const t = CLAD.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set((CX1 - CX0) / 0.9, RISE / 0.9);
      const gm = new THREE.Mesh(new THREE.ShapeGeometry(gab), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
      const uv = gm.geometry.attributes.uv, pa = gm.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pa.getX(i) + (CX1 - CX0) / 2) / (CX1 - CX0), pa.getY(i) / RISE);
      gm.position.set(mid, CH, z); scene.add(gm); }
    // scalloped bargeboards along both slopes
    for (const s of [-1, 1]) {
      k.box(sl, 0.12, 0.05, mid + s * half / 2, CH + RISE / 2 + 0.0, CZ1 + 0.24, 0x5a3020, { rot: [0, 0, -s * ang] });
      for (let d = 0.2; d < sl - 0.1; d += 0.34) { const x = mid + s * d * Math.cos(ang), y = CH + RISE - d * Math.sin(ang) - 0.07; k.parts.push(part(cyl(0.085, 0.085, 0.04, 10), 0x5a3020, [x, y, CZ1 + 0.24], [Math.PI / 2, 0, 0], [1, 1, 0.6])); }
    }
    k.box(0.1, 0.32, 0.06, mid, CH + RISE + 0.1, CZ1 + 0.26, 0x5a3020); k.parts.push(part(cyl(0.0, 0.07, 0.16, 4), 0x5a3020, [mid, CH + RISE + 0.33, CZ1 + 0.26], [0, Math.PI / 4, 0]));   // finial
    k.box(0.12, RISE + 0.1, 0.04, mid, CH + RISE / 2 - 0.05, CZ1 + 0.1, 0x5a3020);                     // trim board up the middle
    k.box(CX1 - CX0, 0.08, 0.06, mid, CH - 0.02, CZ1 + 0.1, 0x5a3020);                                  // fascia along the eaves line
  }
  k.light(-2.6, 2.6, -13.6, 0xfff0d8, 3.5, 7); k.light(1.2, 2.8, -14.6, 0xfff0d8, 4, 8); k.light(3.6, 2.8, -12.4, 0xfff0d8, 3.5, 7);   // warm and cosy, but you can see
  k.lamp(-2.6, 2.3, -13.6, 0xfff0d0, 0.1); k.lamp(2.2, 2.3, -13.6, 0xfff0d0, 0.1);
  // spare room: the table, the big cupboard along the back
  k.table(-2.6, -12.9, 1.4, 0.8, { chairs: 1, top: 0x8a6a42, legs: 0x4a3420, chairColor: 0x4a3420, spots: 2 });
  R(-3.9, CZ0 + 0.08, -1.1, CZ0 + 0.7, 2.1, 1.05, 0xc8a878, { block: true, collide: true });
  for (const x of [-3.2, -1.8]) { k.box(1.3, 1.95, 0.02, x, 1.05, CZ0 + 0.71, 0xb89868); k.box(0.03, 0.2, 0.03, x + (x < -2.5 ? 0.55 : -0.55), 1.05, CZ0 + 0.73, 0x2a2a2a); }
  // the dartboard cabinet on the partition (lounge side): red cabinet, doors open flat either side
  // with chalkboards inside for the scores; the oche is the yellow line on the floor
  const DB = { x: PART + 0.11, y: 1.73, z: -14.0 }, CAB = 0x8a1a1a, wx = PART + 0.05;
  // the TV wall, from the photo: vertical framing posts, a plywood board with a double socket at the top, the telly on it,
  // and the consumer unit (fuse box) up in the front corner with its cable running down
  { const wx = CX1 - 0.08;
    for (const z of [-15.6, -14.95, -13.05, -12.2, -11.4]) k.box(0.05, CH, 0.07, wx - 0.02, CH / 2, z, 0xa65a26);               // studs
    k.box(0.022, 1.0, 1.75, wx - 0.012, 1.6, DB.z, 0xd8c09a); for (const y of [1.36, 1.85]) k.box(0.004, 0.006, 1.7, wx - 0.024, y, DB.z, 0xb8a07a);   // plywood board
    k.box(0.03, 0.09, 0.17, wx - 0.03, 2.04, DB.z - 0.66, 0xf4f4f0); for (const dz of [-0.04, 0.04]) for (const [a, b] of [[-0.01, 0.004], [0.012, -0.012]]) k.box(0.005, 0.016, 0.005, wx - 0.046, 2.045 + b, DB.z - 0.66 + dz + a, 0x222222);   // double socket
    k.box(0.12, 0.3, 0.24, wx - 0.06, 2.12, -11.32, 0xf2f2ee); k.box(0.012, 0.22, 0.18, wx - 0.125, 2.13, -11.32, 0xdcdcd6); k.box(0.02, 0.6, 0.02, wx - 0.02, 1.68, -11.25, 0x222222);   // consumer unit + cable
    k.box(0.08, 0.1, 0.06, wx - 0.04, 1.32, -11.25, 0xf2f2ee); }
  tv(k, scene, { x: CX1 - 0.135, y: 1.6, z: DB.z, ry: Math.PI / 2, w: 1.3, wall: true });                       // the telly on the board, opposite the dartboard
  k.box(0.02, 0.64, 0.64, wx + 0.01, DB.y, DB.z, 0x2a1a10);                                         // cabinet back
  for (const s of [-1, 1]) { k.box(0.1, 0.035, 0.66, wx + 0.05, DB.y + s * 0.31, DB.z, CAB); k.box(0.1, 0.62, 0.035, wx + 0.05, DB.y, DB.z + s * 0.31, CAB); }
  const chalkL = chalkCanvas(), chalkR = chalkCanvas();
  for (const [s, ch] of [[1, chalkL], [-1, chalkR]]) {                                               // doors: +z is the thrower's left
    const dz = DB.z + s * (0.33 + 0.16);
    k.box(0.025, 0.64, 0.32, wx + 0.0125, DB.y, dz, CAB);
    k.box(0.006, 0.6, 0.3, wx + 0.027, DB.y, dz, 0x5a1010);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.54), new THREE.MeshBasicMaterial({ map: ch.tex, color: 0xdddddd }));
    m.rotation.y = Math.PI / 2; m.position.set(wx + 0.032, DB.y, dz); scene.add(m);
    k.box(0.02, 0.012, 0.012, wx + 0.04, DB.y - 0.29, dz, 0xf4f4f0);                                // a stub of chalk
  }
  { const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.229, 0.229, 0.04, 48), new THREE.MeshLambertMaterial({ color: 0x151515 }));
    ring.rotation.z = Math.PI / 2; ring.position.set(DB.x - 0.021, DB.y, DB.z); scene.add(ring);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.225, 64), new THREE.MeshLambertMaterial({ map: dartboardTex() }));
    face.rotation.y = Math.PI / 2; face.position.set(DB.x, DB.y, DB.z); scene.add(face); }
  k.lamp(DB.x + 0.25, 2.2, DB.z, 0xfff2d0, 0.05); k.pool(DB.x + 0.02, 0, DB.z, 0.9, 0xffe0a0);
  k.label('THE CABIN OPEN — 501', 0.6, 0.1, [wx + 0.11, DB.y + 0.4, DB.z], [0, Math.PI / 2, 0], { bg: '#8a1a1a', fg: '#ffd400', border: null, size: 40 });
  R(DB.x + 2.37 - 0.03, -14.5, DB.x + 2.37 + 0.03, -13.5, 0.006, 0.011, 0xffd400);                   // the oche
  k.table(DB.x + 2.75, -14.85, 0.5, 0.5, { round: true, h: 1.0, chairs: 0, spots: 0, top: 0x2a2a2a, legs: 0x9a9a9a });   // where the darts wait
  const DART_STAND = [-0.1, 0, 0.1].map(dz => new THREE.Vector3(DB.x + 2.75 + dz * 0.5, 1.06, -14.85 + dz));
  // lounge: sofa along the back, round table, armchair, seats
  sofa(k, { x: 1.7, z: CZ0 + 0.52, len: 3.0, depth: 0.86, ry: Math.PI, color: 0x3a3a4a, seats: 3, pillows: 2, throwCol: 0x6a2a2a });
  k.spawns.push(new THREE.Vector3(1.7, 0.62, CZ0 + 0.65));
  k.table(4.3, -15.2, 0.9, 0.9, { round: true, chairs: 0, top: 0x6a4a2a, legs: 0x3a2a1a, spots: 1 });
  sofa(k, { x: 4.25, z: -12.4, len: 0.95, depth: 0.9, ry: Math.PI / 2, color: 0xddd0b4, seats: 1, pillows: 0 });   // the big cream puffy armchair, facing the sofa
  // the seats all turn in to face the room (a chair faces -z at ry 0, so face (tx, tz) with atan2(-dx, -dz))
  { const face = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z)); [[0.05, -12.6, 0x5a4a8a, 0x6a5a9a], [0.6, -11.7, 0x2a2a2a, 0x4a4a4a]].forEach(([x, z, c, sc]) => k.chair(x, z, face(x, z, 2.2, -13.4), c, sc));
    k.cyl(0.17, 0.17, 0.05, 4.3, 0.62, -14.1, 0x1a1a1a, 14); k.cyl(0.03, 0.04, 0.6, 4.3, 0.3, -14.1, 0x333333, 8); k.cyl(0.2, 0.22, 0.03, 4.3, 0.015, -14.1, 0x333333, 14); k.blockers.push({ x0: 4.1, x1: 4.5, z0: -14.3, z1: -13.9, y1: 0.65 }); }   // the purple chair and a black stool
  { const G = 0xc8c6c0, x0 = 1.6, x1 = 3.0, z0 = -12.95, z1 = -12.35;
    R(x0, z0, x1, z1, 0.04, 0.42, G, { collide: true, block: true }); R(x0 + 0.04, z0 + 0.04, x1 - 0.04, z1 - 0.04, 0.025, 0.12, G);   // top + lower shelf
    for (const x of [x0 + 0.03, x1 - 0.03]) R(x - 0.03, z0, x + 0.03, z1, 0.4, 0.2, G);                                             // panel legs
    k.box(0.34, 0.24, 0.05, 2.1, 0.56, -12.62, 0x111111); var LIGHTBOX = makeLightbox(k.label('', 0.31, 0.21, [2.1, 0.56, -12.594], [0, 0, 0], { tex: new THREE.CanvasTexture(document.createElement('canvas')) }));   // the lightbox sign (you can change what it says)
    for (const [x, r] of [[2.55, 0.3], [2.75, -0.2]]) k.box(0.075, 0.008, 0.15, x, 0.444, -12.7, 0x111111, { rot: [0, r, 0] });             // phones
    k.box(0.12, 0.03, 0.18, 1.8, 0.455, -12.55, 0x2a2a2a);                                                                             // a card machine
    k.cyl(0.11, 0.07, 0.07, 1.78, 0.475, -12.82, 0xf4f4f4, 16); for (let i = 0; i < 10; i++) k.cyl(0.018, 0.018, 0.03, 1.78 + Math.cos(i * 2.4) * 0.05, 0.515, -12.82 + Math.sin(i * 2.4) * 0.05, [0xffb0d0, 0xb0e0ff, 0xfff0a0, 0xd0b0ff, 0xffffff][i % 5], 8);   // a bowl of marshmallows
    k.spawns.push(new THREE.Vector3(2.4, 0.5, -12.5)); }
  k.floor(0.9, -14.8, 3.4, -13.0, fluffTex(), 0.014, 0.35);                                                   // the grey fluffy rug
  // the mess: cans, bottles, pizza boxes, crisp packets everywhere
  // (detailed, instanced: see clutter.js)
  const can = (x, y, z) => clutter.add(rnd() < 0.15 ? 'canCrushed' : 'can', x, y, z, rnd() * 6.28, Math.floor(rnd() * 5));
  const lyingCan = (x, y, z) => clutter.add(rnd() < 0.3 ? 'canCrushed' : 'canLying', x, y, z, rnd() * 6.28, Math.floor(rnd() * 5));
  const bottle = (x, y, z, lying = false) => clutter.add(lying ? 'bottleLying' : 'bottle', x, y, z, rnd() * 6.28, Math.floor(rnd() * 2));
  const pizza = (x, y, z, r, open = rnd() < 0.45) => clutter.add(open ? 'pizzaOpen' : 'pizza', x, y, z, r, 0);
  const crisps = (x, y, z) => clutter.add('crisps', x, y, z, rnd() * 6.28, Math.floor(rnd() * 4));
  const strewn = (x0, z0, x1, z1, n, y = 0.01) => { for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), t = rnd(); if (t < 0.45) lyingCan(x, y, z); else if (t < 0.65) can(x, y, z); else if (t < 0.8) crisps(x, y, z); else if (t < 0.9) bottle(x, y, z, y < 0.1 && rnd() < 0.5); else pizza(x, y, z, rnd() * 3); } };
  strewn(-0.5, -15.2, 4.8, -11.3, 80);                               // lounge floor: a proper mess
  strewn(2.4, -12.9, 2.95, -12.85, 2, 0.42);                          // coffee table
  strewn(3.95, -15.55, 4.65, -14.85, 4, 0.76);                       // round table
  strewn(-3.25, -13.2, -1.95, -12.6, 5, 0.76);                       // spare room table
  strewn(-4.3, -14.8, -0.9, -11.3, 34);                              // spare room floor
  for (const [x, z] of [[0.6, -15.4], [2.9, -15.3]]) pizza(x, 0.45, z, rnd());
  for (let i = 0; i < 6; i++) bottle(-1.0 + i * 0.12, 0, -15.95);    // a row of empties along the back wall
  R(-0.9, -15.8, -0.5, -15.4, 0.55, 0.275, 0x2a2a2a); for (let i = 0; i < 4; i++) lyingCan(-0.7, 0.55 + i * 0.066, -15.6);   // the bin, overflowing
  // even more: cans on the sofa and the armchair, a can pyramid on the coffee table, crates, bin bags, empties on the window sills
  strewn(0.45, -15.9, 2.95, -15.3, 7, 0.45); strewn(3.85, -12.75, 4.4, -12.05, 3, 0.45);

  for (let i = 0; i < 3; i++) { R(4.0, -11.65 + i * 0.0, 4.55, -11.25, 0.26, 0.13 + i * 0.26, [0xd32f2f, 0x2e7d32, 0x1e5aa8][i]); }   // beer crates stacked by the door
  for (let i = 0; i < 6; i++) bottle(4.05 + (i % 3) * 0.17, 0.78, -11.55 + Math.floor(i / 3) * 0.17);
  for (const [x, z] of [[-0.35, -11.4], [-0.25, -11.75], [-4.2, -15.6]]) { k.parts.push(part(sph(0.26, 8, 6), 0x151515, [x, 0.24, z], [0, 0, 0], [1, 1.15, 1])); k.box(0.06, 0.08, 0.06, x, 0.53, z, 0x151515); }   // bin bags
  for (let i = 0; i < 9; i++) can(-3.5 + i * 0.2, 0.92, -11.08);                    // a row of empties along the spare room sill
  for (let i = 0; i < 6; i++) can(3.3 + i * 0.19, 0.92, -11.08);
  for (let i = 0; i < 5; i++) pizza(-3.9 + (i % 2) * 0.05, 0.02 + i * 0.045, -14.3 + (i % 2) * 0.04, i * 0.3);   // a tower of pizza boxes
  // mess in the garage too
  strewn(2.6, -4.3, 3.5, -2.6, 3); can(5.4, 0.92, -5.35); lyingCan(6.2, 0.91, -5.3);

  // ======================================================== SUMMER DETAILS
  const FLOWERS = [0xff4f7b, 0xffd400, 0xffffff, 0x9a4aff, 0xff7a1a, 0xff2a2a, 0x4a8aff, 0xffa0d0];
  const LEAF = [0x3f8a2e, 0x4a9a34, 0x356a26, 0x5aa83a];
  const bloom = (x, z, h) => { k.cyl(0.006, 0.006, h, x, h / 2, z, 0x3f7a2e, 4); const c = FLOWERS[Math.floor(rnd() * FLOWERS.length)]; k.parts.push(part(sph(0.035 + rnd() * 0.02, 6, 4), c, [x, h + 0.01, z], [0, 0, 0], [1, 0.55, 1])); k.parts.push(part(sph(0.012, 4, 3), 0xffe066, [x, h + 0.03, z])); };
  const bush = (x, z, r) => leafyBall(k, x, r * 0.85, z, r * 1.05, { n: 16, r: r * 0.42 });      // (leaf cards round a dark core: outdoor.js)
  const bed = (x0, z0, x1, z1, n) => {
    R(x0, z0, x1, z1, 0.06, 0.03, 0x4a3020);                                          // dark soil
    for (let i = 0; i < n; i++) { const x = x0 + 0.08 + rnd() * (x1 - x0 - 0.16), z = z0 + 0.08 + rnd() * (z1 - z0 - 0.16); if (i % 4 === 0) bush(x, z, 0.16 + rnd() * 0.12); else bloom(x, z, 0.25 + rnd() * 0.4); }
  };
  // the left fence: shrubs, climbers and flowers growing up it the whole way along, never more than a foot out
  for (const [z0, z1] of [[-16.35, -2.95], [-1.85, 1.3]]) R(B.x0 + 0.04, z0, B.x0 + 0.3, z1, 0.06, 0.03, 0x4a3020);   // narrow strip of soil (the plants are leaf foliage, added at the end)
  // halfway down, where the line crosses the lawn: a trellis on the fence, a grey post, a scroll bracket
  // with a solar lantern and a hanging basket, clematis and roses climbing all over it
  { const PZ = -6.6, TZ0 = -8.5, GREY = 0x8c8c82, IRON = 0x1a1a1a, px = B.x0 + 0.1;
    k.box(0.1, 2.35, 0.1, px, 1.175, PZ, GREY, { block: true, collide: true }); k.box(0.12, 0.04, 0.12, px, 2.37, PZ, GREY);
    k.box(0.1, 2.35, 0.1, px, 1.175, TZ0, GREY, { block: true }); k.box(0.12, 0.04, 0.12, px, 2.37, TZ0, GREY);
    for (const y of [0.6, 2.28]) k.box(0.05, 0.05, PZ - TZ0, px, y, (PZ + TZ0) / 2, GREY);
    for (let z = TZ0 + 0.15; z < PZ - 0.05; z += 0.15) k.box(0.02, 1.68, 0.025, px + 0.02, 1.44, z, 0x9a9a8e);                     // trellis uprights
    for (let y = 0.75; y < 2.25; y += 0.15) k.box(0.025, 0.025, PZ - TZ0 - 0.1, px + 0.035, y, (PZ + TZ0) / 2, 0x9a9a8e);       // and rails
    // a second trellis panel off the same post, out along the edging line across the lawn (climbers on both sides)
    { const X1 = px + 1.9, mx = (px + X1) / 2;
      k.box(0.1, 2.35, 0.1, X1, 1.175, PZ, GREY, { block: true, collide: true }); k.box(0.12, 0.04, 0.12, X1, 2.37, PZ, GREY);
      for (const y of [0.6, 2.28]) k.box(X1 - px, 0.05, 0.05, mx, y, PZ, GREY);
      for (let x = px + 0.15; x < X1 - 0.05; x += 0.15) k.box(0.025, 1.68, 0.02, x, 1.44, PZ, 0x9a9a8e);
      for (let y = 0.75; y < 2.25; y += 0.15) k.box(X1 - px - 0.1, 0.025, 0.025, mx, y, PZ, 0x9a9a8e);
      k.blockers.push({ x0: px, x1: X1, z0: PZ - 0.04, z1: PZ + 0.04, y1: 2.3 });   // you can't walk through it
      for (let i = 0; i < 8; i++) k.box(0.3 + rnd() * 0.3, 0.01, 0.01, px + 0.2 + rnd() * 1.5, 2.3 + rnd() * 0.35, PZ, 0x6a5a3a, { rot: [0, 0, 0.6 + rnd()] });   // twiggy bits over the top
    }
    // the scroll bracket off the post, toward the house
    k.box(0.02, 0.025, 0.5, px + 0.06, 2.12, PZ + 0.25, IRON);
    k.parts.push(part(new THREE.TorusGeometry(0.1, 0.008, 4, 14, Math.PI * 1.4), IRON, [px + 0.06, 2.0, PZ + 0.2], [0, Math.PI / 2, 0]));
    k.parts.push(part(new THREE.TorusGeometry(0.05, 0.007, 4, 10, Math.PI * 1.6), IRON, [px + 0.06, 2.14, PZ + 0.46], [0, Math.PI / 2, 2.5]));
    // solar lantern hanging off the bracket
    k.box(0.006, 0.12, 0.006, px + 0.06, 2.04, PZ + 0.22, IRON);
    k.cyl(0.0, 0.07, 0.05, px + 0.06, 1.96, PZ + 0.22, 0x2a2a2a, 10); k.cyl(0.045, 0.04, 0.09, px + 0.06, 1.89, PZ + 0.22, 0xe8eef0, 10); k.lamp(px + 0.06, 1.88, PZ + 0.22, 0xfff6e0, 0.03, false);
    // the hanging basket on the end of the bracket: chains, wicker, a spill of flowers
    const bz = PZ + 0.45, bx = px + 0.12;
    for (const [dx, dz] of [[-0.09, 0], [0.06, -0.07], [0.06, 0.07]]) k.box(0.005, 0.45, 0.005, bx + dx * 0.6, 1.88, bz + dz * 0.6, 0x333333, { rot: [dz * 1.5, 0, -dx * 1.5] });
    k.parts.push(part(new THREE.SphereGeometry(0.16, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x8a7a5a, [bx, 1.66, bz]));
    for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = rnd() * 0.17, y = 1.66 + rnd() * 0.12 - (r > 0.12 ? rnd() * 0.25 : 0);
      k.parts.push(part(sph(0.028 + rnd() * 0.02, 5, 4), i % 3 === 0 ? LEAF[i % 4] : [0xe86a90, 0xfff6b0, 0xffffff, 0x4a6aff, 0xffd400][i % 5], [bx + Math.cos(a) * r * 0.8, y, bz + Math.sin(a) * r])); }
    for (let i = 0; i < 18; i++) k.box(0.01, 0.01, 0.3 + rnd() * 0.3, px + 0.05, 2.3 + rnd() * 0.35, TZ0 + rnd() * 2, 0x6a5a3a, { rot: [0.6 + rnd(), 0, 0] });   // bare twiggy bits poking over the top
  }
  bed(6.0, -10.9, B.x1 - 0.05, -8.6, 18);                                              // behind the garage
  // the blue outdoor table tennis table on the lawn (Ronnie's end is the house... no: the left, -x)
  const TT = { x: -2.2, z: -7.4, y: 0.76 }, TL = 2.74, TW = 1.525;
  { const BLUE = 0x1f5fb8, top = TT.y;
    k.box(TL, 0.03, TW, TT.x, top - 0.015, TT.z, BLUE, { collide: true, block: true });
    for (const s of [-1, 1]) { k.box(TL, 0.004, 0.02, TT.x, top + 0.002, TT.z + s * (TW / 2 - 0.01), 0xffffff); k.box(0.02, 0.004, TW, TT.x + s * (TL / 2 - 0.01), top + 0.002, TT.z, 0xffffff); }
    k.box(TL, 0.0035, 0.003, TT.x, top + 0.0018, TT.z, 0xffffff);                                    // centre line
    k.box(TL + 0.02, 0.05, 0.03, TT.x, top - 0.045, TT.z + TW / 2, 0x1a1a1a); k.box(TL + 0.02, 0.05, 0.03, TT.x, top - 0.045, TT.z - TW / 2, 0x1a1a1a);   // frame
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { k.box(0.04, top - 0.07, 0.04, TT.x + sx * (TL / 2 - 0.3), (top - 0.07) / 2, TT.z + sz * (TW / 2 - 0.15), 0x2a2a2a); k.cyl(0.05, 0.05, 0.03, TT.x + sx * (TL / 2 - 0.3), 0.04, TT.z + sz * (TW / 2 - 0.15), 0x111111, 10); }
    for (const sx of [-1, 1]) k.box(0.03, 0.03, TW - 0.3, TT.x + sx * (TL / 2 - 0.3), 0.25, TT.z, 0x2a2a2a);
    // the net
    k.box(0.006, 0.1525, TW + 0.3, TT.x, top + 0.076, TT.z, 0xf4f4f4); k.box(0.012, 0.015, TW + 0.3, TT.x, top + 0.152, TT.z, 0xffffff);
    for (const s of [-1, 1]) k.box(0.03, 0.17, 0.03, TT.x, top + 0.085, TT.z + s * (TW / 2 + 0.15), 0x111111);
    // a little score flip on a stand, beside the net
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.37), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    sc.position.set(TT.x, 1.25, TT.z - TW / 2 - 0.55); scene.add(sc); sc.userData.scoreboard = true;
    k.box(0.74, 0.41, 0.03, TT.x, 1.25, TT.z - TW / 2 - 0.567, 0x222222); k.box(0.04, 1.05, 0.04, TT.x, 0.525, TT.z - TW / 2 - 0.58, 0x222222, { block: true });
    var ppScore = sc;
  }
  // sun loungers with towels, on the lawn
  for (const [x, col] of [[-4.6, 0x1e88e5], [-3.5, 0xff7043]]) {
    const z = -4.7;
    R(x - 0.33, z - 0.95, x + 0.33, z + 0.95, 0.06, 0.32, WHITE, { block: true, collide: true });
    k.box(0.62, 0.06, 0.7, x, 0.58, z - 0.82, WHITE, { rot: [0.9, 0, 0] });
    for (const dz of [-0.85, 0.85]) for (const dx of [-0.28, 0.28]) k.box(0.04, 0.3, 0.04, x + dx, 0.15, z + dz, 0xdddddd);
    for (let i = 0; i < 6; i++) R(x - 0.3, z - 0.6 + i * 0.25, x + 0.3, z - 0.48 + i * 0.25, 0.02, 0.36, i % 2 ? col : 0xffffff);
    k.spawns.push(new THREE.Vector3(x, 0.45, z + 0.3));
  }
  k.cyl(0.033, 0.033, 0.12, -4.05, 0.06, -4.2, 0xd32f2f, 8);                                                 // a can between them
  k.box(0.28, 0.02, 0.4, -4.05, 0.01, -5.4, 0xfff176, { rot: [0, 0.3, 0] });                                // a magazine
  // bird bath + a gnome + a football
  k.cyl(0.08, 0.12, 0.75, -2.3, 0.375, -9.0, 0xc8c2b4, 10, { block: true }); k.cyl(0.32, 0.22, 0.1, -2.3, 0.8, -9.0, 0xc8c2b4, 14); k.cyl(0.28, 0.28, 0.02, -2.3, 0.84, -9.0, 0x7ac8f0, 14);
  k.parts.push(part(sph(0.04, 6, 4), 0x6a4a3a, [-2.12, 0.9, -9.0]), part(sph(0.025, 5, 4), 0x6a4a3a, [-2.08, 0.94, -9.0]));      // a little bird
  k.cyl(0.07, 0.09, 0.2, -5.95, 0.1, -7.7, 0x1e5aa8, 8); k.parts.push(part(sph(0.07, 6, 5), 0xf0c8a0, [-5.95, 0.26, -7.7]), part(sph(0.05, 6, 4), 0xffffff, [-5.95, 0.21, -7.64], [0, 0, 0], [1, 1.3, 0.7]));
  k.cyl(0.0, 0.08, 0.22, -5.95, 0.4, -7.7, 0xd32f2f, 8);                                                     // gnome
  k.parts.push(part(sph(0.11, 10, 8), 0xffffff, [-3.9, 0.11, -9.9]));
  for (let i = 0; i < 5; i++) k.parts.push(part(sph(0.035, 4, 3), 0x111111, [-3.9 + Math.cos(i * 1.26) * 0.09, 0.11 + Math.sin(i * 2.1) * 0.06, -9.9 + Math.sin(i * 1.26) * 0.09]));
  // daisies and clover all over the lawn
  sm = mark();
  for (let i = 0; i < 260; i++) {
    const x = B.x0 + 0.9 + rnd() * 8.0, z = -10.6 + rnd() * 9.6;
    if ((x > 1.9 && z > -5.75) || (x > 4.0 && z > -8.45 && z < -5.8)) continue;
    k.box(0.03, 0.006, 0.03, x, 0.012, z, rnd() < 0.75 ? 0xffffff : 0xd8c8ff); k.box(0.012, 0.008, 0.012, x, 0.016, z, 0xffd400);
  }
  for (let i = 0; i < 70; i++) { const x = B.x0 + 0.9 + rnd() * 8.0, z = -10.6 + rnd() * 9.6; if ((x > 1.9 && z > -5.75) || (x > 4.0 && z > -8.45 && z < -5.8)) continue; k.cyl(0.0, 0.05, 0.1, x, 0.05, z, LEAF[i % 4], 5); }   // tufts
  // solar lights along the stepping stones
  for (const [x, z] of [[1.0, -3.9], [-0.3, -5.0], [-1.6, -6.3], [0.3, -7.9], [1.5, -9.0], [2.3, -10.2]]) { k.cyl(0.012, 0.012, 0.32, x, 0.16, z, 0x222222, 6); k.cyl(0.04, 0.05, 0.05, x, 0.34, z, 0x111111, 8); k.lamp(x, 0.39, z, 0xfff8e0, 0.03, false); }
  smooth.push([sm, mark()]);
  // the back of the house: hanging baskets, outside light, drainpipe, chimney, step, hose reel
  k.box(0.18, 0.22, 0.1, 0.5, 2.3, 1.85, 0x222222); k.lamp(0.5, 2.28, 1.79, 0xfff4d0, 0.05, false);
  k.box(1.2, 0.12, 0.4, 0.5, 0.06, 1.7, 0xbab4a8, { collide: true });                                     // back step
  k.cyl(0.22, 0.22, 0.1, 3.95, 0.6, 1.8, 0x2e7d32, 14); k.cyl(0.06, 0.06, 0.12, 3.95, 0.6, 1.72, 0x1b5e20, 8);   // hose reel on the wall
  // the cabin: festoon lights swagged along the front under the roof, down the left corner, and across the lounge ceiling inside
  { const fz = -10.86, bulb = (x, y, z) => { k.lamp(x, y, z, 0xfff2c8, 0.02, false); k.box(0.004, 0.03, 0.004, x, y + 0.025, z, 0x222222); };
    const mid = 0.25, top = (x) => 2.4 + 0.85 * (1 - Math.abs(x - mid) / 4.75) - 0.18;
    for (const [a, b] of [[-4.5, mid], [mid, 5.0]]) for (let sw = 0; sw < 4; sw++) { const x0 = a + (b - a) * sw / 4, x1 = a + (b - a) * (sw + 1) / 4;
      for (let i = 0; i <= 6; i++) { const t = i / 6, x = x0 + (x1 - x0) * t; bulb(x, top(x) - 0.22 * 4 * t * (1 - t) - 0.05, fz); } }
    for (let i = 0; i < 9; i++) bulb(-4.47, 2.2 - i * 0.2, -10.95 + Math.sin(i) * 0.02);                       // down the left corner
    for (let i = 0; i <= 14; i++) { const t = i / 14; k.lamp(0.0 + 4.7 * t, 2.32 - 0.12 * Math.sin(t * Math.PI), -12.0 - 1.6 * t, 0xd8f0ff, 0.016, false); }   // inside, across the lounge
    // fairy lights all the way round the top of the inside walls (both rooms, both sides of the partition), gently swagged
    { const y0 = 2.3, IN = 0.1, run = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.22));
        for (let i = 0; i <= n; i++) { const t = i / n, sag = 0.06 * Math.abs(Math.sin(t * L / 1.1 * Math.PI)); k.lamp(x0 + (x1 - x0) * t, y0 - sag, z0 + (z1 - z0) * t, [0xfff0c0, 0xffe0a0, 0xfff6dc][i % 3], 0.016, i % 4 === 0); } };
      const X0 = -4.5 + IN, X1 = 5.0 - IN, Z0 = -16.2 + IN, Z1 = -11 + IN * -1, P = -0.7;
      run(X0, Z0, P - 0.06, Z0); run(P - 0.06, Z0, P - 0.06, Z1); run(P - 0.06, Z1, X0, Z1); run(X0, Z1, X0, Z0);      // spare room
      // lounge: an LED strip tight along the top of the walls (white and warm yellow), like the real one
      const strip = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.07);
        if (Math.abs(x1 - x0) > Math.abs(z1 - z0)) k.box(L, 0.025, 0.02, (x0 + x1) / 2, 2.36, (z0 + z1) / 2, 0xe8e8e0); else k.box(0.02, 0.025, L, (x0 + x1) / 2, 2.36, (z0 + z1) / 2, 0xe8e8e0);
        for (let i = 0; i <= n; i++) { const t = i / n; k.lamp(x0 + (x1 - x0) * t, 2.355, z0 + (z1 - z0) * t, Math.floor(i / 6) % 3 === 2 ? 0xfff07a : 0xf4fbff, 0.011, i % 5 === 0); } };
      strip(P + 0.07, Z0 - 0.08, X1 + 0.08, Z0 - 0.08); strip(X1 + 0.08, Z0, X1 + 0.08, Z1); strip(X1, Z1 + 0.08, P + 0.07, Z1 + 0.08); strip(P + 0.07, Z1, P + 0.07, Z0);
    }
  }
  wheelieBin(k, { x: 4.75, z: 0.12, ry: Math.PI, col: 0x1a1a1a }); wheelieBin(k, { x: 3.95, z: 0.12, ry: Math.PI, col: 0x2e6a2e }); wheelieBin(k, { x: 5.55, z: 0.12, ry: Math.PI, col: 0x2a4a8a });
  // the rusty garden incinerator by the front-right corner of the cabin, straw poking out under the lid
  { const ix = 5.6, iz = -11.45, RUST = [0x8a4a22, 0x9a5a2a, 0x7a3e1c, 0xa8622e];
    k.cyl(0.26, 0.27, 0.62, ix, 0.31, iz, 0x8a4a22, 18, { block: true, collide: true });
    for (let i = 0; i < 30; i++) { const a = rnd() * 6.28, y = 0.05 + rnd() * 0.55; k.box(0.06 + rnd() * 0.08, 0.04 + rnd() * 0.08, 0.006, ix + Math.sin(a) * 0.268, y, iz + Math.cos(a) * 0.268, RUST[i % 4], { rot: [0, a, 0] }); }   // rust patches
    for (let row = 0; row < 3; row++) for (let j = 0; j < 9; j++) { const a = j / 9 * 6.28 + row * 0.35; k.cyl(0.018, 0.018, 0.01, ix + Math.sin(a) * 0.271, 0.15 + row * 0.15, iz + Math.cos(a) * 0.271, 0x1a0e08, 8); }   // air holes
    for (let j = 0; j < 9; j++) { const a = j / 9 * 6.28 + 0.2; R(ix + Math.sin(a) * 0.27 - 0.02, iz + Math.cos(a) * 0.27 - 0.02, ix + Math.sin(a) * 0.27 + 0.02, iz + Math.cos(a) * 0.27 + 0.02, 0.012, 0.0, 0x1a0e08); }
    k.cyl(0.29, 0.29, 0.03, ix, 0.66, iz, 0x7a3e1c, 18);                                            // rim
    k.cyl(0.08, 0.32, 0.14, ix + 0.02, 0.76, iz, 0x8f4e26, 18);                                     // lid, sat a bit crooked
    k.cyl(0.07, 0.08, 0.12, ix + 0.02, 0.88, iz, 0x7a3e1c, 12); k.cyl(0.09, 0.09, 0.015, ix + 0.02, 0.945, iz, 0x6a3418, 12);   // chimney + cap
    for (let i = 0; i < 70; i++) {                                                                  // dry straw and twigs sticking out everywhere
      const a = rnd() * 6.28, len = 0.15 + rnd() * 0.3, out = 0.22 + rnd() * 0.12;
      k.box(0.008, 0.008, len, ix + Math.sin(a) * out, 0.66 + (rnd() - 0.4) * 0.08, iz + Math.cos(a) * out, [0xd8c07a, 0xc8aa5a, 0xb89a4a, 0xe0cc8a][i % 4], { rot: [(rnd() - 0.5) * 0.9, a + (rnd() - 0.5) * 1.2, 0] });
    }
    for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 0.3 + rnd() * 0.25; k.cyl(0.0, 0.04, 0.12 + rnd() * 0.18, ix + Math.sin(a) * r, 0.08, iz + Math.cos(a) * r, LEAF[i % 4], 5); }   // long grass round its feet
  }
  // a lawnmower and a watering can by the garage
  k.box(0.5, 0.25, 0.6, 2.6, 0.2, -9.0, 0xd32f2f, { block: true }); for (const [dx, dz] of [[-0.24, -0.25], [0.24, -0.25], [-0.24, 0.25], [0.24, 0.25]]) k.cyl(0.08, 0.08, 0.04, 2.6 + dx, 0.08, -9.0 + dz, 0x111111, 10);
  k.box(0.04, 0.04, 0.9, 2.6, 0.55, -8.6, 0x333333, { rot: [0.7, 0, 0] });
  k.cyl(0.11, 0.12, 0.25, 1.85, 0.125, -8.0, 0x2e7d32, 10); k.box(0.03, 0.03, 0.3, 1.85, 0.22, -8.2, 0x2e7d32, { rot: [0.6, 0, 0] });
  // a few butterflies (animated in room.update)
  const flutter = [];
  { const wingG = new THREE.PlaneGeometry(0.05, 0.04); wingG.translate(0.025, 0, 0);
    for (let i = 0; i < 7; i++) {
      const col = [0xffffff, 0xffd400, 0xff7a1a, 0x7ab0ff][i % 4], m = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide });
      const b = new THREE.Group(), w1 = new THREE.Mesh(wingG, m), w2 = new THREE.Mesh(wingG, m); w2.scale.x = -1; b.add(w1, w2);
      b.userData = { w1, w2, cx: [-5.9, -5.9, -2.3, 6.2, -3.5, -5.9, 0.3][i], cz: [-8, -4.5, -9.0, -9.7, -10.9, -6.2, -10.9][i], ph: i * 1.7, sp: 0.5 + rnd() * 0.4 };
      scene.add(b); flutter.push(b);
    } }

  // ---------------- sunshine ----------------
  // ---------------- a longer garden ----------------
  // Everything above was laid out on the short plan; here the lawn gets 1.5m more on each side of the
  // middle line. Things beyond each cut slide back; long things that cross a cut (fences, floors,
  // borders) stretch; the stepping stones, solar lights and daisies spread out evenly along the lawn.
  stretchGarden();
  plantsAndWillow();
  // tufts of longer grass over the lawn: round the edges, the furniture and the fence feet, never on the stepping stones
  grassTufts(k, B.x0 + 0.1, F(-11) + 0.1, B.x1 - 0.1, 0.45, 420, { y: 0.002, col: 0x86b04a, keep: (x, z) => !(x > 2.0 && z > F(-8.4)) && !STONES.some(([sx, sz, r]) => Math.hypot(x - sx, z - F(sz)) < r + 0.12) && Math.abs(z - F(-6.6)) > 0.1 && !k.blockers.some(b => x > b.x0 - 0.1 && x < b.x1 + 0.1 && z > b.z0 - 0.1 && z < b.z1 + 0.1) });
  clutter.build(scene, F);
  const room = k.finish({
    name: "Lewis's House",
    sky: 0xcfe8ff, ground: 0x6f8f45, hemiI: 1.5, sun: 0xffeccc, sunI: 3.0, sunPos: [8, 16, -5], ambient: 0.32,
    start: { x: 0.5, z: 1.1, yaw: 0.55 },
    board: { x: GX0 - 0.12, y: 1.38, z: -4.95, ry: -Math.PI / 2 },
    startFood: ['can', 'burger', 'hotdog', 'can', 'chicken', 'sausageroll', 'can', 'burger', 'crisps', 'cookie', 'pizza', 'can'],
    spotCount: 30,
  });
  // a lovely summer's day: warm low-ish sun with real soft shadows, a light haze in the distance
  room.shadows = true;
  const sun = room.sun; sun.castShadow = true;
  sun.target.position.set(0, 0, -4); scene.add(sun.target); sun.position.set(8, 16, -9);
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 2, far: 55 }); sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.traverse(o => { if (o.isMesh && o !== sky && o !== ground) { o.castShadow = castsShadow(o); o.receiveShadow = true; } });      // (not the tiny bits: perf.js)
  ground.receiveShadow = true;
  scene.fog = new THREE.Fog(0xcfe0ee, 22, 40);                                   // summer haze, fading the far edge into the sky
  // the sun itself, glowing in the sky
  { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunGlowTex(), color: 0xfff6e0, transparent: true, depthWrite: false, fog: false }));
    sp.position.copy(SUN_DIR).multiplyScalar(28); sp.scale.setScalar(9); sp.renderOrder = -97; sp.frustumCulled = false; skyRig.add(sp);
    room.skyRefs = { sky, sunSprite: sp, clouds };      // (weather.js: the sun moves round the sky, the clouds go grey) 
    // (weather.js: indoors = the house, the garage and the outside loo, the shed, the cabin)
    const IN = [[-6.5, 2, 4.5, 12], [2.1, F(-5.95), 6.5, -0.3], [4.25, F(-8.25), 6.4, F(-5.95)], [-4.5, F(-16.2), 5.0, F(-11)]];
    room.indoors = (x, z) => IN.some(([a, b, c, d]) => x > a && x < c && z > b && z < d); }
  // butterflies flutter round the flowers; the squad cast shadows too
  const baseUpdate = room.update.bind(room); let shT = 0;
  room.update = (dt) => {
    baseUpdate(dt);
    const t = room.t;
    for (const b of flutter) { const u = b.userData, a = t * u.sp + u.ph;
      b.position.set(u.cx + Math.sin(a) * 0.7 + Math.sin(a * 2.3) * 0.2, 0.55 + Math.sin(a * 1.7) * 0.25 + Math.sin(a * 5) * 0.05, u.cz + Math.cos(a * 0.8) * 0.6);
      b.rotation.y = -a * 0.8; const f = Math.sin(t * 22 + u.ph) * 0.9; u.w1.rotation.y = f; u.w2.rotation.y = -f; }
    if ((shT -= dt) <= 0) { shT = 1; scene.traverse(o => { if ((o.isSkinnedMesh || (o.isMesh && o.parent && o.parent.isBone)) && !o.userData.shad) { o.castShadow = true; o.userData.shad = true; } }); }
  };
  room.dartboard = new DartGame({ center: new THREE.Vector3(DB.x, DB.y, F(DB.z)), normal: new THREE.Vector3(1, 0, 0), stand: DART_STAND.map(v => v.setZ(F(v.z))), chalkL, chalkR });
  room.pingpong = new PingPong(scene, { c: new THREE.Vector3(TT.x, TT.y, F(TT.z)) });
  ppScore.material.map = room.pingpong.board.tex; ppScore.material.needsUpdate = true;
  room.games = [room.dartboard, room.pingpong];
  room.clutter = clutter;
  room.lightbox = LIGHTBOX;                                                                    // the mess can be picked up
  // free roam: where people hang out and what they're doing (x, z, the way they face, what they're up to)
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  room.activities = [
    { x: -3.8, z: -0.3, yaw: face(-3.8, -0.3, BBQ_SPOT.x, BBQ_SPOT.z), pose: 'drink' },            // round the barbecue
    { x: -5.6, z: -0.9, yaw: face(-5.6, -0.9, BBQ_SPOT.x, BBQ_SPOT.z), pose: 'chat' },
    { x: 2.43, z: 1.38, yaw: face(2.43, 1.38, 3.05, 1.5), pose: 'sit' },                            // the bistro chair
    { x: 5.0, z: 0.9, yaw: face(5.0, 0.9, 5.7, 1.45), pose: 'drink' },                              // by the cool box
    { x: 0.6, z: 0.95, yaw: Math.PI, pose: 'phone' },                                               // on the back step
    { x: -4.6, z: F(-4.7) - 0.53, yaw: 0, pose: 'lounge' }, { x: -3.5, z: F(-4.7) - 0.53, yaw: 0, pose: 'lounge' },   // sun loungers
    { x: TT.x - TL / 2 - 0.45, z: F(TT.z), yaw: Math.PI / 2, pose: 'bat' }, { x: TT.x + TL / 2 + 0.45, z: F(TT.z), yaw: -Math.PI / 2, pose: 'bat' },   // table tennis
    { x: TT.x - 0.3, z: F(TT.z) + 1.4, yaw: Math.PI, pose: 'watch' },
    { x: DB.x + 2.45, z: F(DB.z), yaw: -Math.PI / 2, pose: 'darts' }, { x: DB.x + 2.9, z: F(DB.z) + 0.7, yaw: -Math.PI / 2 - 0.4, pose: 'drink' },   // darts in the cabin
    { x: 0.9, z: F(-15.6), yaw: 0, pose: 'sit' }, { x: 2.5, z: F(-15.6), yaw: 0, pose: 'sit' },      // cabin sofa
    { x: 4.2, z: F(-12.4), yaw: -Math.PI / 2, pose: 'sit' },                                        // cabin armchair
    { x: -2.6, z: F(-12.15), yaw: Math.PI, pose: 'phone' },                                         // spare room table
    { x: -1.5, z: F(-9.2), yaw: face(-1.5, F(-9.2), -2.3, F(-9.0)), pose: 'chat' },                // by the bird bath
    { x: 0.35, z: 5.0, yaw: 0, pose: 'drink' },                                                     // raiding the fridge
    { x: -2.6, z: 11.45, yaw: Math.PI, pose: 'sit' }, { x: -1.6, z: 11.45, yaw: Math.PI, pose: 'sit' },   // living room sofa, telly on
    { x: -1.35, z: 7.78, yaw: face(-1.35, 7.78, -5.9, 11.4), pose: 'sit' },                         // the armchair
    { x: -5.12, z: 4.6, yaw: Math.PI / 2, pose: 'sit' },                                            // dining table
    { x: 2.0, z: 8.6, yaw: Math.PI / 2, pose: 'phone' },                                            // in the hall
  ];
  // (each sitting spot on its seat exactly: the middle of the cushion or chair, facing its way)
  for (const a of room.activities) if (a.pose === 'sit') { let best = null, bd = 0.5; for (const s of room.seats || []) { const d = Math.hypot(s.x - a.x, s.z - a.z); if (d < bd) { bd = d; best = s; } } if (best) { a.x = best.x; a.z = best.z; a.yaw = best.yaw; } }
  room.familyPhotos = room_photos;
  return room;
}

// white lace net curtains: a lattice of loops and a scalloped hem
// painted foliage with a transparent background: 0 leafy shrub, 1 shrub in flower, 2 clematis (purple),
// 3 climbing rose (pink), 4 willow (long narrow leaves)
function foliageTex(kind) {
  return canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    let seed = 1000 + kind * 77; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const greens = kind === 4 ? ['#6f9a3a', '#86ad48', '#5d8a30', '#9bbd5a'] : ['#2f6a24', '#3f7f2c', '#4f9236', '#295c20', '#5fa040'];
    const leaf = (x, y, len, wid, ang, col) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wid, len * 0.45, 0, len); g.quadraticCurveTo(-wid, len * 0.45, 0, 0); g.fill();
      g.strokeStyle = 'rgba(20,50,10,0.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, len - 2); g.stroke(); g.restore(); };
    const n = kind === 4 ? 220 : 170;
    for (let i = 0; i < n; i++) {
      const cx = w / 2 + (r() - 0.5) * w * 0.85, cy = h / 2 + (r() - 0.5) * h * 0.85;
      if (Math.hypot((cx - w / 2) / w, (cy - h / 2) / h) > 0.46) continue;                 // keep a soft round outline
      const len = kind === 4 ? 26 + r() * 18 : 16 + r() * 14, wid = kind === 4 ? 3 + r() * 2 : 7 + r() * 6;
      leaf(cx, cy, len, wid, r() * 6.28, greens[Math.floor(r() * greens.length)]);
    }
    if (kind >= 1 && kind <= 3) {
      const cols = kind === 1 ? ['#ffffff', '#ffd400', '#ff6fa0', '#b08aff'] : kind === 2 ? ['#5a2a8a', '#6a3aa0', '#4a2a7a'] : ['#e86a90', '#f08aa8', '#d8507a'];
      for (let i = 0; i < (kind === 1 ? 26 : 14); i++) {
        const cx = w / 2 + (r() - 0.5) * w * 0.7, cy = h / 2 + (r() - 0.5) * h * 0.7, col = cols[Math.floor(r() * cols.length)], pr = kind === 1 ? 6 : 13;
        const petals = kind === 2 ? 6 : 5;
        for (let p = 0; p < petals; p++) { const a = p / petals * 6.28 + r(); g.fillStyle = col; g.beginPath(); g.ellipse(cx + Math.cos(a) * pr * 0.55, cy + Math.sin(a) * pr * 0.55, pr * 0.6, pr * 0.35, a, 0, 7); g.fill(); }
        g.fillStyle = kind === 3 ? '#c03a60' : '#ffe680'; g.beginPath(); g.arc(cx, cy, pr * 0.28, 0, 7); g.fill();
      }
    }
  });
}
// one weeping willow strand: a thin stem with long narrow leaves hanging off it all the way down
function strandTex() {
  return canvasTex(64, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    let seed = 4242; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.strokeStyle = '#6a7a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 0); g.bezierCurveTo(w / 2 + 6, h * 0.3, w / 2 - 6, h * 0.7, w / 2, h); g.stroke();
    for (let y = 4; y < h - 6; y += 7) {
      const side = (y / 7) % 2 ? 1 : -1, len = 18 + r() * 12, col = ['#7fa840', '#8fb850', '#6e9a34', '#a0c460'][Math.floor(r() * 4)];
      g.save(); g.translate(w / 2 + Math.sin(y / 60) * 4, y); g.rotate(side * (0.35 + r() * 0.3)); g.fillStyle = col;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(side * 4, len * 0.5, 0, len); g.quadraticCurveTo(-side * 1, len * 0.5, 0, 0); g.fill(); g.restore();
    }
  });
}
function clockTex() {
  return canvasTex(128, 128, (g, w) => { g.fillStyle = '#fbf8f0'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
    g.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.fillRect(64 + Math.sin(a) * 50 - 2, 64 - Math.cos(a) * 50 - 5, 4, 10); }
    g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + 28, 64 - 14); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 - 6, 64 - 44); g.stroke(); });
}
function laceTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(248,246,240,0.55)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2;
    for (let y = 8; y < h; y += 24) for (let x = (y / 24 % 2) * 12; x < w; x += 24) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 2, 0, 7); g.stroke(); }
    for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 8, h); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(w / 2, h * 0.45, 30 + i * 14, 50 + i * 16, 0, 0, 7); g.stroke(); }
  });
}
function harrySignTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff8dc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b71c1c'; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#ffd400'; g.beginPath(); g.moveTo(w / 2, 22); g.lineTo(w / 2 + 44, 98); g.lineTo(w / 2 - 44, 98); g.closePath(); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#111'; g.font = '900 52px Arial'; g.textAlign = 'center'; g.fillText('!', w / 2, 92);
    const lines = [['WARNING', '900 30px', '#b71c1c'], ['HARRY WAS SICK HERE', '900 19px', '#111'], ['(TWICE. SAME NIGHT.)', '700 15px', '#333'], ['AIM FOR THE BOWL, LADS', '900 17px', '#111'], ['— LEWY & IAN', '700 15px', '#555']];
    lines.forEach(([t, f, c], i) => { g.font = f + ' Arial'; g.fillStyle = c; g.fillText(t, w / 2, 130 + i * 25); });
  });
}
function pebbleTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d9d4c8'; g.fillRect(0, 0, w, h);
    let seed = 99; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { const v = 150 + Math.floor(r() * 90); g.fillStyle = `rgb(${v},${v - 6},${v - 18})`; const s = 1 + r() * 3; g.beginPath(); g.arc(r() * w, r() * h, s, 0, 7); g.fill(); }
    for (let i = 0; i < 600; i++) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  });
}
function fluffTex() {
  return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9a9a98'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 90 + Math.floor(Math.random() * 150); g.strokeStyle = `rgba(${v},${v},${v - 4},0.8)`; g.lineWidth = 1.6; const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.28; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); g.stroke(); } });
}
function floralTex() {
  return canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#ece2cc'; g.fillRect(0, 0, w, h);
    for (let y = 20; y < h; y += 60) for (let x = (y / 60 % 2) * 32 + 16; x < w; x += 64) { g.fillStyle = '#9a4a5a'; for (let i = 0; i < 5; i++) { const a = i * 1.257; g.beginPath(); g.ellipse(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 7, 4, a, 0, 7); g.fill(); }
      g.fillStyle = '#c8a070'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.strokeStyle = '#8a9a6a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 10); g.quadraticCurveTo(x + 14, y + 26, x + 4, y + 40); g.stroke(); }
    for (let x = 0; x < w; x += 10) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(x, 0, 4, h); } });
}
// the lightbox on the cabin coffee table: up to 3 rows of letter tiles. Tap it (phone/PC) to type a new message,
// touch it in VR to flick through some; it remembers what you put
const LIGHTBOX_PRESETS = ['OI OI', 'RONNIE\nWAS\nHERE', 'LADS\nLADS\nLADS', 'SPURS\n0 - 3', 'FEED\nRONNIE', 'MY\nKNEE', 'HARRY\nWAS SICK', 'IAN\'S BBQ\nRULES'];
function makeLightbox(mesh) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 176; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  mesh.material.map = tex; mesh.material.needsUpdate = true; mesh.userData.live = true;      // (drawn on: never packed, perf.js)
  const draw = (msg) => {
    const g = cv.getContext('2d'), w = 256, h = 176;
    g.fillStyle = '#f8f8f2'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = 58; y < h; y += 58) g.fillRect(0, y, w, 2);
    const lines = String(msg).toUpperCase().split(/\n|\|/).map(l => l.trim()).slice(0, 3);
    const top = (3 - lines.length) * 29;
    lines.forEach((line, r) => { const chars = [...line].slice(0, 10), cw = Math.min(24, 240 / Math.max(1, chars.length)); g.font = `900 ${Math.round(cw * 1.1)}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      chars.forEach((ch, i) => { const x = w / 2 + (i - (chars.length - 1) / 2) * cw, y = top + 29 + r * 58; if (ch !== ' ') { g.fillStyle = '#e8e8e2'; g.fillRect(x - cw / 2 + 1.5, y - 22, cw - 3, 44); g.fillStyle = '#111'; g.fillText(ch, x, y + 1); } }); });
    tex.needsUpdate = true;
  };
  let text = 'OI OI'; try { text = localStorage.getItem('rs_lightbox') || text; } catch (e) {}
  draw(text);
  return {
    mesh, get text() { return text; },
    set(t) { text = String(t).slice(0, 34) || ' '; draw(text); try { localStorage.setItem('rs_lightbox', text); } catch (e) {} },
    next() { const i = LIGHTBOX_PRESETS.indexOf(text); this.set(LIGHTBOX_PRESETS[(i + 1) % LIGHTBOX_PRESETS.length]); },
  };
}
function renderTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ece4cf'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { const v = Math.random(); g.fillStyle = v < 0.5 ? 'rgba(160,150,120,0.08)' : 'rgba(255,255,255,0.18)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.strokeStyle = 'rgba(150,140,115,0.35)'; g.lineWidth = 1.5;                    // the faint panel joints you can see in the photo
    for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let y = 0; y < h; y += 64) for (let x = (y / 64 % 2) * 64; x <= w; x += 128) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); }
  });
}
function roofTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5a3a2e'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) for (let x = -((y / 22) % 2) * 20; x < w; x += 40) { const v = Math.random() * 18 - 9; g.fillStyle = `rgb(${110 + v},${70 + v},${54 + v})`; g.fillRect(x + 1, y + 1, 38, 19); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 1, y + 17, 38, 3); }
  });
}
function frostedTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#dfe6df'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '150,165,150'},0.25)`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 7); g.fill(); }
  });
}
function sunGlowTex() {
  return canvasTex(256, 256, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,245,1)'); gr.addColorStop(0.12, 'rgba(255,250,220,1)'); gr.addColorStop(0.3, 'rgba(255,240,190,0.45)'); gr.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
}
// soft fair-weather cumulus: fractal noise, thresholded, lit from above, thinning toward the zenith
// and the horizon (equirectangular, wraps round)
function cloudTex() {
  const W = 1024, H = 256, N = 64, M = 16;
  const grid = (n, m, seed) => { const a = new Float32Array(n * m); let x = seed; for (let i = 0; i < a.length; i++) { x = (x * 16807) % 2147483647; a[i] = x / 2147483647; } return a; };
  const oct = [[N, M, 11, 1], [N * 2, M * 2, 23, 0.5], [N * 4, M * 4, 37, 0.25], [N * 8, M * 8, 51, 0.125]].map(([n, m, s, a]) => ({ n, m, a, g: grid(n, m + 1, s) }));
  const val = (o, u, v) => { const x = u * o.n, y = v * o.m, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const g = o.g, n = o.n, at = (i, j) => g[(j % (o.m + 1)) * n + ((i % n) + n) % n];
    return (at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx) * (1 - sy) + (at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx) * sy; };
  return canvasTex(W, H, (g) => {
    const img = g.createImageData(W, H), d = img.data;
    for (let j = 0; j < H; j++) {
      const v = j / H;                                                  // 0 = zenith, 1 = just above the horizon
      const band = Math.min(1, v / 0.35) * Math.min(1, (1 - v) / 0.25);
      for (let i = 0; i < W; i++) {
        const u = i / W; let n = 0; for (const o of oct) n += val(o, u, v * 0.9) * o.a; n /= 1.875;
        const c = Math.max(0, Math.min(1, (n - 0.6) / 0.14)) * band;
        const shade = 0.82 + 0.18 * Math.min(1, (n - 0.5) * 4);         // thicker = brighter tops
        const k = (j * W + i) * 4; d[k] = 255 * shade; d[k + 1] = 255 * shade; d[k + 2] = 255 * Math.min(1, shade + 0.03); d[k + 3] = 255 * Math.pow(c, 0.8) * 0.92;
      }
    }
    g.putImageData(img, 0, 0);
  }, { mips: true });
}
function skyTex() {
  return canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2f7ad8'); gr.addColorStop(0.5, '#7ec0f0'); gr.addColorStop(0.62, '#d8eefc'); gr.addColorStop(1, '#bfe0f0');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sun = g.createRadialGradient(380, 70, 4, 380, 70, 50); sun.addColorStop(0, 'rgba(255,255,230,1)'); sun.addColorStop(0.3, 'rgba(255,250,200,0.8)'); sun.addColorStop(1, 'rgba(255,250,200,0)'); g.fillStyle = sun; g.fillRect(320, 10, 120, 120);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [x, y, s] of [[60, 60, 1], [180, 90, 0.8], [270, 50, 1.1], [450, 110, 0.7], [120, 120, 0.6]]) for (const [dx, dy, r] of [[0, 0, 16], [16, -6, 18], [34, 0, 14], [18, 6, 15]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); }
  });
}
function grassTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5e8e34'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 40, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(176,168,96,0.55)'); gr.addColorStop(1, 'rgba(176,168,96,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }   // dry patches
    for (let i = 0; i < 3600; i++) { g.fillStyle = ['#4e7e2a', '#6a9a3c', '#58883a', '#7aa648', '#8a9a50'][i % 5]; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 4 + Math.random() * 3); }
  });
}
