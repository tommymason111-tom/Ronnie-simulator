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
import * as THREE from './three.js'; import { asked, boxOf } from './standin.js';
import { Kit, tileTex, canvasTex, brickTex, woodTex, carpetTex, streetViewTex } from './kit.js';
import { DartGame, dartboardTex, chalkCanvas } from '../darts.js';
import { PingPong } from '../pingpong.js';
import { Clutter } from './clutter.js';
import { NEW_ON } from '../newitems.js';
import { buildGarage } from './garage.js';
import { buildLewisFront } from './lewisFront.js';
import { sofa, unitFronts, tv, stairRunner, wheelieBin } from './furniture.js';
import { Sky } from 'three/addons/objects/Sky.js';
const _skyV = new THREE.Vector3();
import { part } from '../geo.js'; import { sph, cyl } from './three.js';
import { photoSlot } from '../portraits.js';
import { tngTex } from './kit.js'; import { castsShadow } from '../perf.js';
import { leafyBall, leafyCone, grassTufts } from './outdoor.js';
import { ease, tagAll, table, cabinet, trimRun, architrave, frame, curtain as drape, radiator, switchPlate, pendant, sink, cooker, hood, microwave, toaster, kettle, kitchenRoll, worktopEdge, rug, floorLamp, houseplant, shelves, coat, shoeRack, remote, mug, doormat, mirror, plank, keyRack, banister, plasticChair, trafficCone, bucket as pail, coolBox, pallet, bbqDetails, wallLantern, wallReel, sideGate, bistroTable, flowerPot, solarLight, looPan, cistern, daisy, clover, grassClump, drinksCan, magazine, pingPongTable, lawnEdging, looRoll, broom, bareBulb, cobweb, ladder, mopBucket, downpipe, gutter, meterBox, airBrick, outsideTap, bulkhead, hangingBasket } from './gardenfit.js';
import { reliefFromMaps } from './surface.js';
import { groundPatch } from './ground.js';
import { wheelbarrow, lawnmower, wateringCan, lounger, birdBath, gnome, football, gardenTools, hoseReel, potSoil, spikyPlant } from './gardenprops.js';
import { windowUnit, pipeRun, pipeClip, gutterRun, downpipeRun, wallTap, streak, ridgeRun, fasciaRun, aerial, doorFrame, doorLeaf, backStep, smokeAlarm, loftHatch, stippleTex, stairDress, runner, fruitBowl, candlestick, standFrame, clockCase, sofaReturn, gamesConsole, fridge, fridgeFood, fridgeDoor } from './gardenfit3.js';
import { put, onWall, mould, rodG } from './gardenfit.js';
import { cabinShell, cabinWindow, cabinDoors, cabinCurtains, pavingSlab, floodlight, lattice, cabinCeiling, cabinRoof, tvWall, dartCabinet, barStool, coffeeTable, phone, cardMachine, sweetBowl, lightboxCase, rugEdge, pedalBin, crate, festoonHolder, ledChannels } from './gardenfit4.js';
import { bellBead, arris, dpc, crack, moss, feltRoof, ledgedDoor, doorCasing, dampSkin, flake, joistCeiling, cisternWorks, storeInside, fasciaBoard, tintedSheet, weathering, timberPost, concretePost, fencePanels, trellisPanel, scrollBracket, solarLantern, basketFrame, concreteBays, soilTop, flower, wingTex, wingGeo, farHouse, conifer } from './gardenfit5.js';
import { paintSkin, wallEnd, hairCrack, pictureHook, boardFloor, tileFloor, floorSheet, pathWear, doorBar, frontDoorIn } from './gardenfit6.js';
import { shedShell, shedDoor, shedStore, shedYard, SHED as SHED7, steppingStone, STONE_TOP } from './gardenfit7.js';
import { pineBoards, logLap, boardUVs, BOARD_U, BOARD_V, fallenLeaves, gatePlaque, rubbishBag, rubbishBags } from './gardenfit8.js';
import { glassAlcove, wallCalendar, framedPrints, plasterWalls, trimM } from './gardenfit9.js';
import { sp, bev, tagRange, PAINT as K_PAINT, WOOD as K_WOOD, STONE as K_STONE, METAL as K_METAL } from './surface.js';
import { late, breath } from '../breath.js';

export const BBQ_SPOT = { x: -4.8, z: 0.35 };        // the grill (Ian stands behind it, his back to the house)
export const IAN_SPOT = { x: -4.8, z: 1.2 };
export const IAN_YAW = Math.PI;                      // facing the garden

export async function buildGarden(scene) {
  const B = { x0: -6.5, x1: 6.5, z0: -16.5, z1: 12 };
  const k = new Kit(scene, { ...B, y1: 8 });
  const clutter = new Clutter();
  const sceneStart = scene.children.length, smooth = [], units = [];        // (see stretchGarden below)
  const mark = () => k.parts.length;
  const R = (x0, z0, x1, z1, h, y, color, opts) => k.box(Math.abs(x1 - x0), h, Math.abs(z1 - z0), (x0 + x1) / 2, y ?? h / 2, (z0 + z1) / 2, color, opts);
  const WOOD = 0x8a5a32, DARKWOOD = 0x5a3a20, WHITE = 0xf4f4f0, PAINT = 0xefe8dc, RENDER = 0xe4ddd0;
  const BRICK = brickTex(), CLAD = logLap('#86482a'), PINE = woodTex('#d8b07a');      // (the cabin's log-lap cladding: gardenfit8)
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });

  // ---------------- walls with holes (doors, windows) ----------------
  // a wall along x (at z) or along z (at x); holes: [a, b, y0, y1] along its length.
  // tex = brick/cladding outside; inside = a painted inner skin on side `inSign`
  function wallRun(axis, c, a0, a1, h, holes = [], { tex = null, color = PAINT, inColor = null, inTex = null, inSign = 0, t = 0.2 } = {}) {
    const n0 = k.parts.length;      // (walls keep square edges: their pieces butt up. Marked at the end, for ease())
    const seg = (s0, s1, y0, y1) => {
      if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return;
      const len = s1 - s0, mid = (s0 + s1) / 2, hh = y1 - y0, my = (y0 + y1) / 2;
      const w = axis === 'x' ? len : t, d = axis === 'x' ? t : len, x = axis === 'x' ? mid : c, z = axis === 'x' ? c : mid;
      if (tex) k.texBox(w, hh, d, x, my, z, tex, { tile: 0.9, collide: true, block: y0 < 0.5 });
      else k.box(w, hh, d, x, my, z, color, { collide: true, block: y0 < 0.5 });
      if (inColor != null) {             // painted (or boarded) inside face
        const o = inSign * (t / 2 + 0.006), sh = y1 >= h - 1e-6 ? hh - 0.002 : hh, sy = my - (hh - sh) / 2;
        if (inTex) k.texBox(axis === 'x' ? len : 0.01, sh, axis === 'x' ? 0.01 : len, axis === 'x' ? mid : c + o, sy, axis === 'x' ? c + o : mid, inTex, { tile: 1.2 });
        else k.box(axis === 'x' ? len : 0.01, sh, axis === 'x' ? 0.01 : len, axis === 'x' ? mid : c + o, sy, axis === 'x' ? c + o : mid, inColor);
      }
    };
    // the wall in columns, split at every hole's edge: each column solid but for the holes that span it (a window over
    // a window, or a narrower one over a wider one, cut the same column; the wall never fills a hole another one made)
    const xs = [...new Set([a0, a1, ...holes.flatMap(([s0, s1]) => [s0, s1])])].filter(v => v >= a0 && v <= a1).sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i++) { const s0 = xs[i], s1 = xs[i + 1]; let y = 0;
      for (const [, , y0, y1] of holes.filter(([h0, h1]) => h0 <= s0 + 1e-6 && h1 >= s1 - 1e-6).sort((p, q) => p[2] - q[2])) { seg(s0, s1, y, y0); y = Math.max(y, y1); }
      seg(s0, s1, y, h); }
    for (let i = n0; i < k.parts.length; i++) k.parts[i].userData.noEase = true;
  }
  // window glazing + frame in a hole
  function glaze(axis, c, s0, s1, y0, y1, frame = WHITE, opts = {}) {
    const w = s1 - s0, hh = y1 - y0, mid = (s0 + s1) / 2, my = (y0 + y1) / 2, out = opts.out ?? -1, t = opts.t ?? 0.2;
    const FD = Math.min(0.068, t - 0.05), gc = c - out * (-t / 2 + 0.03 + FD / 2);      // (the glass in the frame's middle)
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), glassMat);
    g.position.set(axis === 'x' ? mid : gc, my, axis === 'x' ? gc : mid); if (axis === 'z') g.rotation.y = Math.PI / 2; scene.add(g);
    windowUnit(k, axis, c, s0, s1, y0, y1, { col: frame, kind: frame === WHITE ? K_PAINT : K_WOOD, ...opts });
    { const a = [gc - FD / 2, gc + FD / 2], b = [s0, s1], [X, Z] = axis === 'x' ? [b, a] : [a, b];      // (the frame's bottom rail is solid: food stops on it, not inside it)
      k.colliders.push({ min: new THREE.Vector3(X[0], y0 - 0.01, Z[0]), max: new THREE.Vector3(X[1], y0 + 0.08, Z[1]) }); }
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
  if (late()) await breath(); const clouds = new THREE.Mesh(new THREE.SphereGeometry(34, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshBasicMaterial({ map: cloudTex(), side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }));
  clouds.renderOrder = -98; clouds.frustumCulled = false; skyRig.add(clouds);
  sky.onBeforeRender = (r, sc, cam) => { _skyV.setFromMatrixPosition(cam.matrixWorld); if (skyRig.position.distanceToSquared(_skyV) > 1e-6) { skyRig.position.copy(_skyV); skyRig.updateMatrixWorld(true); } };
  // the land round about (ground.js: rough grass in long gentle swells; under the lawn's dips, flat near the houses)
  if (late()) await breath(); groundPatch(k, { x0: -70, z0: -70, x1: 70, z1: 70, y: -0.035, step: 3.5, amp: 0.12, bias: 0, wave: 6, seed: 61, edge: 0, kind: 'rough', tile: 1.6, flat: [{ x0: -25, z0: -21, x1: 25, z1: 30, pad: 4 }] });
  const ground = null;
  // the neighbours' houses over the fences (gardenfit5 farHouse: weathered walls, tiled roofs and ridges, fascias, gutters,
  // chimneys with pots, uPVC windows with curtains and blinds, an aerial or two)
  for (const [n, [x, z, w, h, c]] of [[-6, -23, 10, 6.5, 0x9a5a3a], [6, -23, 9, 6, 0xa86a48], [-12.5, -9, 6, 6, 0x8a4a32], [12.5, -6, 6, 6.2, 0xb07a52], [12.5, 7, 6, 5.8, 0xa45c3c]].entries()) { if (late()) await breath();
    const unit = { p0: k.parts.length, s0: scene.children.length, z }; units.push(unit);   // (moves as one in stretchGarden)
    if (late()) await breath(); farHouse(k, { x, z, w, h, c, seed: n * 5 + 1, curtain: [0x8a3a3a, 0x3a5a8a, 0xc8b070, 0x5a7a4a, 0x7a4a7a][n], blinds: [[1, 4], [0, 3, 6], [2], [], [1]][n], aerialOn: n % 2 === 0, roof: [0x4a3a3a, 0x3a3a40, 0x5a3e34, 0x44403e, 0x4a3a3a][n] });
    unit.p1 = k.parts.length; unit.s1 = scene.children.length;
  }
  // the conifers beyond the fences (gardenfit5 conifer: barked trunks, tiers of drooping sprays), each moving as one
  for (const [n, [x, z, s]] of [[-9.5, -19, 1.2], [3, -20, 1.5], [10, -15, 1.1], [-10, -3, 1.3], [10, 1, 1.2]].entries()) { if (late()) await breath();
    const unit = { p0: k.parts.length, s0: scene.children.length, z }; units.push(unit); conifer(k, x, z, s, n + 1); unit.p1 = k.parts.length; unit.s1 = scene.children.length;
  }

  // ---------------- ground: lawn, grey concrete patio, stepping stones ----------------
  // a strip of old concrete along the back of the house, and the path down the side of the garage: poured in bays,
  // tamp lines, damp along the walls, algae by the lawn, the barbecue's grease, a pot's rust ring, cracks, weeds in the
  // joints (gardenfit5.js)
  if (late()) await breath(); concreteBays(k, B.x0, 0.55, B.x1, 2, { house: ['z', 2], lawn: ['z', 0.55], seed: 3, weeds: 12,
    stains: [[-4.8, 0.72, 0.28, 0x2e2a24], [-4.5, 0.62, 0.12, 0x24201c], [-1.2, 1.35, 0.15, 0x8a5a30, true], [2.62, 1.62, 0.05, 0xe8e4d8], [5.9, 1.2, 0.3, 0x6a6a5e]],
    cracks: [[[-3.1, 0.56], [-3.02, 0.8], [-3.06, 1.1], [-2.92, 1.36], [-2.95, 1.5]], [[3.3, 1.97], [3.44, 1.72], [3.4, 1.5], [3.5, 1.38]]] });
  if (late()) await breath(); concreteBays(k, 1.0, -4.3, 2.1, 0.55, { axis: 'z', bay: 2.4, house: ['x', 2.1], lawn: ['x', 1.0], seed: 4, weeds: 6, avoid: [[1.75, -1.9, 0.6]],
    stains: [[1.8, -2.3, 0.2, 0x5a6a3a]], cracks: [[[1.4, -2.0], [1.58, -1.72], [1.76, -1.76], [2.05, -1.5]]] });
  // stepping stones from the patio to the cabin door
  let sm = mark();
  const STONES = [[0.45, -3.45, 0.24], [0.05, -4.4, 0.22], [-0.85, -4.5, 0.2], [-0.6, -5.4, 0.23], [-1.2, -6.0, 0.2], [-0.3, -7.55, 0.24], [0.75, -8.3, 0.22], [1.0, -9.3, 0.23], [1.9, -9.8, 0.21], [1.6, -10.5, 0.22]];
  for (const [x, z, r] of STONES) { if (late()) await breath();
    steppingStone(k, x, z, r, [0xb4b0a6, 0xa8a49a, 0xbcb8ae][Math.floor(rnd() * 3)], x * 7.1 + z);      // (riven cast stones set into the lawn: gardenfit7)
  }  smooth.push([sm, mark()]);

  // timber edging across the lawn (the line on the plan)
  lawnEdging(k, B.x0 + 0.305, B.x0 + 1.95, -6.6); lawnEdging(k, B.x0 + 2.05, 2.1, -6.6);      // (from the soil strip along the fence, either side of the trellis's second post)
  // ---------------- fences + the side gate ----------------
  // the boundary fences: here only what stops you (walls you can't walk or throw through); the posts, panels, gravel
  // boards and the trellis on top are built once the garden's been stretched (fenceRuns, below), so the boards
  // stand at their real spacing all the way along
  const fence = (x0, z0, x1, z1) => { const along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const ax0 = Math.min(x0, x1) - (along ? 0 : 0.05), az0 = Math.min(z0, z1) - (along ? 0.05 : 0), ax1 = Math.max(x0, x1) + (along ? 0 : 0.05), az1 = Math.max(z0, z1) + (along ? 0.05 : 0);
    k.colliders.push({ min: new THREE.Vector3(ax0, 0, az0), max: new THREE.Vector3(ax1, 1.82, az1) }); k.blockers.push({ x0: ax0, x1: ax1, z0: az0, z1: az1, y1: 1.82 }); };
  fence(B.x0, B.z0, B.x1, B.z0); fence(B.x0, B.z0, B.x0, 1.9); fence(B.x1, B.z0, B.x1, -6.05); fence(B.x1, -0.15, B.x1, 11.6);      // (the garage's side wall is the boundary between)
  if (late()) await breath(); sideGate(k, 5.525, 2.0, 1.85, 1.85, 0, 0x7a4e2a, DARKWOOD);                                          // side gate: boards, ledges and brace, hinges, latch
  k.colliders.push({ min: new THREE.Vector3(4.6, 0.08, 1.97), max: new THREE.Vector3(6.45, 1.85, 2.03) }); k.blockers.push({ x0: 4.6, x1: 6.45, z0: 1.97, z1: 2.03, y1: 1.85 });
  gatePlaque(k, 5.42, 1.68, 1.989);                                                                     // PLEASE SHUT THE GATE, screwed to its boards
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
    k.parts.forEach((g, i) => { if (g.isStandIn) return;      // (standin.js)
      g.computeBoundingBox(); const bb = g.boundingBox, cz = (bb.min.z + bb.max.z) / 2, u = units.find(u => i >= u.p0 && i < u.p1);
      if (u) shiftGeo(g, F(u.z) - u.z); else if (inSmooth(i)) shiftGeo(g, Gs(cz) - cz); else if (stretchy(bb)) warpGeo(g); else shiftGeo(g, F(cz) - cz);
    });
    for (const list of (k.cards || new Map()).values()) for (const g of list) { if (g.isStandIn) continue; g.computeBoundingBox(); const cz = (g.boundingBox.min.z + g.boundingBox.max.z) / 2; shiftGeo(g, F(cz) - cz); }
    for (const [j, o] of scene.children.slice(sceneStart).entries()) {
      if (!o.isMesh && !o.isSprite) continue;
      if (o === ground) continue;
      { const u = units.find(u => sceneStart + j >= u.s0 && sceneStart + j < u.s1); if (u) { o.position.z += F(u.z) - u.z; continue; } }
      o.updateMatrixWorld(true); boxOf(o, box);
      const cz = (box.min.z + box.max.z) / 2;
      if (o.isMesh && stretchy(box)) { o.geometry = o.geometry.clone().applyMatrix4(o.matrixWorld); warpGeo(o.geometry); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
        const pl = o.geometry.userData.planar, pa = o.geometry.attributes.position, uv = o.geometry.attributes.uv;      // (a sheet mapped by where it is: mapped again, so the bricks across the cut aren't smeared)
        if (pl && uv) { for (let i = 0; i < pa.count; i++) uv.setX(i, (pl.axis === 'x' ? pa.getX(i) : pa.getZ(i)) / pl.tile); uv.needsUpdate = true; } }
      else o.position.z += F(cz) - cz;
    }
    // (footprints and landing boxes stretch where the pieces they stand for do: a short wall across a cut stretched but its
    // footprint only moved, leaving a gap you walked through; one that only touches a cut, a sun lounger's, moves)
    const crossB = (a, b) => (a < CUT1 - 0.05 && b > CUT1 + 0.05) || (a < CUT2 - 0.05 && b > CUT2 + 0.05);
    const stretchB = (x0, x1, z0, z1, y0, y1) => crossB(z0, z1) && (z1 - z0 > 1 || (z1 - z0 >= 0.3 && (z1 - z0 > 1.6 * (x1 - x0) || y1 - y0 < 0.08 || x1 - x0 < 0.35)));
    for (const list of [k.colliders]) for (const c of list) { const cz = (c.min.z + c.max.z) / 2; if (stretchB(c.min.x, c.max.x, c.min.z, c.max.z, c.min.y, c.max.y)) { c.min.z = F(c.min.z); c.max.z = F(c.max.z); } else { const d = F(cz) - cz; c.min.z += d; c.max.z += d; } }
    for (const b of k.blockers) { const cz = (b.z0 + b.z1) / 2; if (stretchB(b.x0, b.x1, b.z0, b.z1, 0, b.y1 ?? 2)) { b.z0 = F(b.z0); b.z1 = F(b.z1); } else { const d = F(cz) - cz; b.z0 += d; b.z1 += d; } }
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
  // floors: wood in the dining room, tiles in the kitchen, carpet in the living room / hall (gardenfit6: each board and
  // tile its own tone, butt joints and nails, a cracked tile, worn paths where people walk, dust in along the walls)
  if (late()) await breath(); boardFloor(k, HX0, HZ0, -0.6, 7.2, woodTex('#8a5a32'), { y: 0.004, repeat: 1.4, seed: 3,
    wear: (x, z) => Math.max(pathWear([[-0.6, 2.9], [-2.4, 3.0], [-3.35, 4.2], [-3.3, 5.6], [-2.6, 6.6], [-2.4, 7.2]], 0.5)(x, z), pathWear([[-4.6, 7.2], [-5.3, 6.4], [-5.25, 4.6]], 0.4)(x, z) * 0.7),
    walls: [['x', HZ0 + 0.1, HX0, -0.6], ['z', HX0 + 0.1, HZ0, 7.2], ['z', -0.66, HZ0, 7.2]] });
  if (late()) await breath(); tileFloor(k, -0.6, HZ0, HX1, 6.4, tileTex('#e8e4dc', '#dcd8d0', '#b0aaa0', 64), { y: 0.004, repeat: 0.8, sz: 0.2, seed: 5, odd: [11, 4], cracked: [6, 9],
    wear: (x, z) => Math.max(pathWear([[-0.5, 2.9], [0.4, 4.7], [3.3, 4.9], [3.6, 6.4]], 0.45)(x, z), pathWear([[3.3, 4.9], [3.35, 2.95], [2.4, 2.95]], 0.4)(x, z)),
    walls: [['z', 3.9, 2.15, 6.3], ['x', 2.5, 1.0, 3.8], ['x', 5.75, 1.35, 3.86], ['z', -0.54, HZ0, 5.7], ['z', -0.38, 3.66, 4.78], ['x', 3.66, -0.54, -0.38], ['x', 4.78, -0.54, -0.38], ['x', HZ0 + 0.1, -0.6, 1.0]] });
  if (late()) await breath(); { const CARPET = carpetTex('#8a8070', '#9a9080', '#7a7060'), STAIN = new THREE.Color(0.86, 0.74, 0.62);
    const worn = (x, z) => Math.max(pathWear([[2.1, 11.6], [2.1, 8.6], [3.9, 6.6]], 0.42)(x, z), pathWear([[1.15, 7.05], [0.2, 7.7], [-1.0, 9.4], [-2.6, 9.6]], 0.45)(x, z), pathWear([[-3.6, 7.2], [-2.7, 9.0]], 0.4)(x, z) * 0.8);
    const pile = (x, z, c) => { const w = worn(x, z), e = Math.min(Math.abs(x - HX0) - 0.1, Math.abs(z - HZ1) - 0.1, Math.abs(x - 1.15) - 0.06, Math.abs(x - HX1) - 0.1);
      c.setScalar(0.95 + Math.sin(x * 3.1 + z * 0.7) * 0.015 + Math.sin(z * 4.3 - x) * 0.012).lerp(STAIN, 0).multiplyScalar(1 + w * 0.1);
      if (w > 0) c.lerp(new THREE.Color(0.94, 0.92, 0.9), w * 0.18);
      if (e < 0.12) c.multiplyScalar(0.84 + Math.max(0, e) * 1.33);
      const st = 1 - Math.hypot((x + 1.55) / 0.13, (z - 10.45) / 0.09); if (st > 0) c.multiply(STAIN.clone().lerp(new THREE.Color(1, 1, 1), 1 - Math.min(1, st * 2.5))); };      // (a tea stain by the sofa)
    floorSheet(k, HX0, 7.2, -0.6, HZ1, CARPET, { y: 0.004, repeat: 1.2, step: 0.2, colour: pile });
    if (late()) await breath(); floorSheet(k, -0.6, 6.4, HX1, HZ1, CARPET, { y: 0.0041, repeat: 1.2, step: 0.2, colour: pile }); }
  doorBar(k, 'z', -0.6, 2.4, 3.4, 0.12, 'oak');                                                    // boards | tiles in the dining-kitchen doorway
  doorBar(k, 'x', 7.2, HX0 + 0.1, -2.2, 0.03, 'brass');                                            // boards | carpet, dining | living
  doorBar(k, 'x', 6.4, 3.4, HX1 - 0.1, 0.04, 'ali', 0.0041);                                       // tiles | carpet, kitchen | hall
  doorBar(k, 'z', 1.15, 6.6, 7.5, 0.04, 'brass', 0.0041);                                          // carpet | carpet in the living room door
  // outer walls: cream painted render outside (like the photo), painted inside, two storeys tall
  if (late()) await breath(); const RENDER_T = renderTex();
  wallRun('x', HZ0, HX0 - 0.1, HX1 + 0.1, TOP, [[-4.9, -2.7, 0.9, 2.15], [0.0, 1.0, 0, 2.1], [1.9, 3.6, 1.0, 2.15], [-4.9, -2.7, 3.3, 4.5], [2.2, 3.1, 3.4, 4.4]], { tex: RENDER_T });
  wallRun('x', HZ1, HX0 - 0.1, HX1 + 0.1, TOP, [[-5.6, -3.4, 0.9, 2.15], [1.6, 2.6, 0, 2.1]], { tex: RENDER_T });
  wallRun('z', HX0, HZ0, HZ1, TOP, [[8.5, 10, 1.0, 2.1]], { tex: RENDER_T });
  wallRun('z', HX1, HZ0, HZ1, TOP, [], { tex: RENDER_T });
  if (late()) await breath(); glaze('x', HZ0, -4.9, -2.7, 0.9, 2.15, WHITE, { top: 0.35 }); glaze('x', HZ0, 1.9, 3.6, 1.0, 2.15, WHITE, { top: 0.35 });
  if (late()) await breath(); glaze('x', HZ1, -5.6, -3.4, 0.9, 2.15, WHITE, { out: 1, panes: 3, top: 0.35 }); glaze('z', HX0, 8.5, 10, 1.0, 2.1, WHITE, { top: 0.3 });
  // upstairs: a double window with top openers (left, over the dining room) and a single one (over the kitchen), net curtains behind
  if (late()) await breath(); for (const [a, b, y0, y1] of [[-4.9, -2.7, 3.3, 4.5], [2.2, 3.1, 3.4, 4.4]]) { if (late()) await breath(); const g = new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), new THREE.MeshLambertMaterial({ map: laceTex(), color: 0xf0f0ea })); g.position.set((a + b) / 2, (y0 + y1) / 2, HZ0 + 0.06); g.rotation.y = Math.PI; scene.add(g); glaze('x', HZ0, a, b, y0, y1, WHITE, { top: 0.3, sillIn: false, panes: b - a > 1.2 ? 2 : 1 }); }
  if (late()) await breath(); frontDoorIn(k, { x0: 1.6, x1: 2.6, zi: HZ1 - 0.1, zo: HZ1 + 0.1, zl: HZ1 + 0.105, H: 2.1, fy: 1.54, R: 0.28 });   // front door from the hall (shut, white uPVC like the photo; its outside: lewisFront.js)
  k.colliders.push({ min: new THREE.Vector3(1.6, 0, HZ1 - 0.1), max: new THREE.Vector3(2.6, 2.1, HZ1 + 0.1) });
  // ceiling + roof
  if (late()) await breath(); const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HX1 - HX0, HZ1 - HZ0), new THREE.MeshBasicMaterial({ color: 0xfaf8f4, map: (() => { const t = stippleTex(canvasTex); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t; })() }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set((HX0 + HX1) / 2, CEIL, (HZ0 + HZ1) / 2); scene.add(ceil);
  if (late()) await breath(); loftHatch(k, 2.3, CEIL, 10.4); smokeAlarm(k, 2.3, CEIL, 7.9); smokeAlarm(k, 2.6, CEIL, 4.6);
  const half = (HZ1 - HZ0) / 2 + 0.4, rise = 2.2, ang = Math.atan2(rise, half), slope = Math.hypot(half, rise);
  { // a hipped roof running over Lewis's house AND next door (it's semi-detached): brown concrete tiles, deep overhang
    const xa = -12.6 - 0.35, xb = HX1 + 0.35, za = HZ0 - 0.35, zb = HZ1 + 0.35, R2 = 4.2, hip = (zb - za) / 2, y0 = TOP, mz = (za + zb) / 2;
    const P = [[xa, y0, za], [xb, y0, za], [xb - hip, y0 + R2, mz], [xa + hip, y0 + R2, mz], [xb, y0, zb], [xa, y0, zb]];
    const tri = [[0, 1, 2], [0, 2, 3], [1, 4, 2], [5, 0, 3], [4, 5, 3], [4, 3, 2]], pos = [], uv = [];
    for (const t of tri) { const [A, B, C] = t.map(v => P[v]), e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];      // (each face mapped flat: across it along the eaves, up it
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(n[0], n[2]) || 1, tu = [n[2] / L, 0, -n[0] / L];      //  the slope: the tile rows run round the hips too, never smeared)
      const nl = Math.hypot(...n), tv = [(n[1] * tu[2] - n[2] * tu[1]) / nl, (n[2] * tu[0] - n[0] * tu[2]) / nl, (n[0] * tu[1] - n[1] * tu[0]) / nl];
      for (const q of [A, B, C]) { pos.push(...q); uv.push((q[0] * tu[0] + q[2] * tu[2]) / 1.2, (q[0] * tv[0] + q[1] * tv[1] + q[2] * tv[2]) * 1.46); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const rt = roofTex(); rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
    const roof = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: rt, side: THREE.DoubleSide })); scene.add(roof);
    if (late()) await breath(); await buildLewisFront(k, scene, { HX1, HZ1, TOP, roofMat: roof.material, roofEnd: { za, zb, y0, R2, xa, hip } });      // the front and the street (lewisFront.js)
    if (late()) await breath(); fasciaRun(k, 'x', HZ0 - 0.1, xa, xb, y0 - 0.16, -1, 0.25); fasciaRun(k, 'z', HX1 + 0.1, za, zb, y0 - 0.16, 1, 0.25); fasciaRun(k, 'x', HZ1 + 0.1, xa + hip + 0.215, xb, y0 - 0.16, 1, 0.25);
    if (late()) await breath(); gutterRun(k, 'x', HZ0 - 0.1, xa + 0.05, xb - 0.3, y0 - 0.04, -1, 0.26, [-12.45, -7.6, -6.15, -1.25]);
    gutterRun(k, 'z', HX1 + 0.1, za + 0.3, zb - 0.3, y0 - 0.04, 1, 0.26, []);
    { const f0 = xa + hip + 0.2, f1 = xb - 0.3, fm = (f0 + f1) / 2; gutterRun(k, 'x', HZ1 + 0.1, f0, f1, y0 - 0.04, 1, 0.26, [HX1 - 0.15, -3.0].map((a) => 2 * fm - a), 0xf4f4f0); }
    if (late()) await breath(); ridgeRun(k, [-6.305, y0 + R2, mz], [xb - hip, y0 + R2, mz]); ridgeRun(k, [-12.285, y0 + R2 + 0.025, mz], [-6.935, y0 + R2 + 0.025, mz]);
    for (const z of [za, zb]) ridgeRun(k, [xb - hip * 0.05, y0 + R2 * 0.05, z + (mz - z) * 0.05], [xb - hip, y0 + R2, mz]);      // (hips start a little up the slope, over the walls)
    for (const [x, h, up] of [[-1.0, 1.4, 0], [-9.5, 1.2, 0.025]]) aerial(k, x, y0 + R2 + up + 0.08, mz, h);
  }
  // inside walls: dining | kitchen (door near the window), kitchen | living room
  if (late()) await breath(); wallRun('z', -0.6, HZ0 + 0.1, 6.4, CEIL, [[2.4, 3.4, 0, 2.05], [3.78, 4.38, 0.975, 2.02]], { color: PAINT, t: 0.12 });
  // beside the fridge, a stretch of that wall built out 16cm with a glass alcove let into it: Lewy's pub glasses in rows
  // on oak shelves, lit by LED strips (gardenfit9.js glassAlcove; the alcove goes back into the wall, its back the
  // dining room's side). The build-out's two columns, the panel under the sill and the one over the head:
  for (const [z0, z1, y0, y1] of [[3.66, 3.78, 0, CEIL], [4.38, 4.78, 0, CEIL], [3.78, 4.38, 0, 0.975], [3.78, 4.38, 2.02, CEIL]]) k.box(0.16, y1 - y0, z1 - z0, -0.46, (y0 + y1) / 2, (z0 + z1) / 2, PAINT, { collide: true });
  k.box(0.04, 2.02 - 0.975, 0.6, -0.64, (0.975 + 2.02) / 2, 4.08, PAINT, { collide: true });
  k.blockers.push({ x0: -0.54, x1: -0.38, z0: 3.66, z1: 4.78, y1: CEIL });
  if (late()) await breath(); glassAlcove(k, scene, { back: -0.62, front: -0.38, z0: 3.78, z1: 4.38, y0: 1.003, y1: 2.02, ys: [1.26, 1.52, 1.78] });
  if (late()) await breath(); wallRun('x', 6.4, -0.6, 3.4, CEIL, [], { color: PAINT, t: 0.12 });
  wallRun('z', 1.15, 6.4, HZ1 - 0.1, CEIL, [[6.6, 7.5, 0, 2.05]], { color: PAINT, t: 0.12 });              // living room | hallway (behind the L sofa), doorway at the far end
  k.lamp(2.3, 2.45, 9.0, 0xfff4e0, 0.1);                                                              // hall light                                // kitchen | living room: solid (into the kitchen via the dining room)
  // --- kitchen: worktops round the side and back, sink, fridge, island bar with stools
  const TOP_C = 0x2a2a2e, UNIT = 0xf2f2ee;
  if (late()) await breath(); R(3.9, 2.15, 4.4, 6.3, 0.9, 0.45, UNIT, { block: true }); unitFronts(k, 'z', 3.9, 2.55, 5.75, -1); R(3.86, 2.12, 4.42, 6.32, 0.04, 0.92, TOP_C, { collide: true });
  if (late()) await breath(); R(1.35, 5.75, 2.15, 6.33, 0.9, 0.45, UNIT, { block: true }); R(2.75, 5.75, 3.86, 6.33, 0.9, 0.45, UNIT, { block: true }); k.blockers.push({ x0: 2.15, x1: 2.75, z0: 5.73, z1: 6.33, y1: 0.96 }); unitFronts(k, 'x', 5.75, 1.35, 2.15, -1, UNIT); unitFronts(k, 'x', 5.75, 2.75, 3.86, -1, UNIT); R(1.33, 5.72, 2.15, 6.35, 0.04, 0.92, TOP_C, { collide: true }); R(2.75, 5.72, 3.86, 6.35, 0.04, 0.92, TOP_C, { collide: true });
  worktopEdge(k, 3.86, 4.22, Math.PI / 2, 4.2, 0.94, TOP_C); worktopEdge(k, 1.74, 5.72, 0, 0.82, 0.94, TOP_C); worktopEdge(k, 3.305, 5.72, 0, 1.11, 0.94, TOP_C);
  sink(k, 4.15, 5.05, 0.94);                                                                       // sink, drainer, mixer tap
  // the big fridge, left wide open: lit up inside, shelves of food and drink (some of it you can grab)
  { const X0 = -0.5, X1 = 0.4, ZF = 5.7, ZB = 6.33, H = 1.9, DZ0 = ZF - 0.9, DX = X0 + 0.02;
    if (late()) await breath(); fridge(k, { X0, X1, ZF, ZB, H }); k.blockers.push({ x0: X0, x1: X1, z0: ZF, z1: ZB, y1: H });
    for (let i = 0; i < 4; i++) rnd();      // (keeps the random sequence the garden's pots were laid out with)
    if (late()) await breath(); k.lamp(-0.05, H - 0.32, ZB - 0.12, 0xf4fbff, 0.035); k.light(-0.05, 1.3, 5.45, 0xeaf6ff, 1.2, 1.6);                // fridge light
    // what's in it: milk, juice, beer, cans, cheese, a cake, eggs, ham, a pizza box, Lewy's protein shakes; the door's shelves
    if (late()) await breath(); fridgeFood(k, { ZF, ZB, DX, DZ0, DZ1: ZF });
    if (late()) await breath(); k.label('LEWY\'S. HANDS OFF.', 0.36, 0.04, [-0.25, H - 0.0225, ZF - 0.002], [0, Math.PI, 0], { bg: '#fffbe8', fg: '#c62828', border: null, size: 40 });
    for (const [x, y, z] of [[0.15, 0.97, 5.9], [-0.25, 0.97, 5.85], [0.2, 0.18, 5.95], [0.0, 1.6, 5.85]]) k.spawns.push(new THREE.Vector3(x, y, z));   // real food turns up in here too
    // the door, swung right open against the dining wall
    fridgeDoor(k, { DX, DZ0, DZ1: ZF, H, hingeX: X0, hingeZ: ZF }); k.blockers.push({ x0: DX - 0.03, x1: DX + 0.16, z0: DZ0, z1: ZF, y1: H });
  }
  R(1.0, 2.5, 1.9, 4.1, 0.9, 0.45, 0x3a3a40, { block: true });
  if (late()) await breath(); unitFronts(k, 'z', 1.0, 2.5, 4.1, -1, 0x3a3a40); unitFronts(k, 'x', 4.1, 1.0, 1.9, 1, 0x3a3a40); unitFronts(k, 'z', 1.9, 2.5, 4.1, 1, 0x3a3a40); unitFronts(k, 'x', 2.5, 1.9, 3.8, 1); R(0.98, 2.52, 1.92, 4.15, 0.05, 0.945, 0xf0f0f0, { collide: true }); worktopEdge(k, 1.45, 4.15, Math.PI, 0.94, 0.97, 0xf0f0f0); worktopEdge(k, 0.98, 3.335, Math.PI / 2, 1.63, 0.97, 0xf0f0f0); worktopEdge(k, 1.92, 3.335, -Math.PI / 2, 1.63, 0.97, 0xf0f0f0);   // the island runs straight off the counter under the window (a peninsula), no stools
  if (late()) await breath(); R(1.0, 2.15, 3.8, 2.5, 0.9, 0.45, UNIT, { block: true }); R(0.98, 2.13, 3.82, 2.52, 0.04, 0.92, TOP_C, { collide: true }); worktopEdge(k, 2.94, 2.52, Math.PI, 1.72, 0.94, TOP_C);     // under the window
  kettle(k, 3.0, 0.94, 2.32, 0.5);                                                                                               // kettle
  for (const [x, z] of [[1.45, 3.7], [1.45, 3.0], [2.6, 2.32]]) k.spawns.push(new THREE.Vector3(x, 1.06, z));
  k.spawns.push(new THREE.Vector3(4.15, 1.0, 3.0), new THREE.Vector3(3.0, 1.0, 6.05));
  // --- dining room: long table with chairs all round
  const dx = -4.3, dz = 4.6;
  if (late()) await breath(); table(k, dx, dz, 1.0, 2.3, { chairs: 3, top: 0x6a4428, legs: 0x3a2416, chairColor: 0x3a2416, seat: 0xd8d0c0, spots: 2 });      // (two spots: the fruit bowl has the middle)
  if (late()) await breath(); k.chair(dx, dz - 1.5, Math.PI, 0x3a2416, 0xd8d0c0); k.chair(dx, dz + 1.5, 0, 0x3a2416, 0xd8d0c0);
  if (late()) await breath(); cabinet(k, { x: -6.2, z: 4.3, ry: -Math.PI / 2, w: 2.6, d: 0.4, h: 0.85, col: 0x5a3a22, rows: [[0, 4, 'door'], [0.16, 4, 'drawer']] });   // sideboard: panelled doors under a row of drawers
  // on the right-hand wall: a chest of drawers under the clock, and a tall cupboard in the corner (dark oak like the table)
  { const W = -0.66, OAKC = 0x5a3a20, OAKF = 0x6a4428, BRASSK = 0xc9a24a;
    // chest of drawers: four drawers, two small on top, brass knobs, a plinth, a lamp and photos on top
    const z0 = 4.05, z1 = 5.25, zc = (z0 + z1) / 2;
    if (late()) await breath(); cabinet(k, { x: W - 0.24, z: zc, ry: Math.PI / 2, w: z1 - z0, d: 0.48, h: 0.955, col: OAKC, topCol: 0x4a2c18, rows: [[0, 2, 'drawer'], [0, 2, 'drawer'], [0, 2, 'drawer'], [0.17, 2, 'drawer']], knobCol: BRASSK, plinth: 0.07 });
    if (late()) await breath(); k.cyl(0.07, 0.09, 0.05, W - 0.25, 0.98, z0 + 0.25, 0x8a8a8a, 12); k.cyl(0.012, 0.012, 0.3, W - 0.25, 1.15, z0 + 0.25, 0xc9a24a, 6); k.cyl(0.09, 0.14, 0.18, W - 0.25, 1.34, z0 + 0.25, 0xf4ecd8, 16); k.lamp(W - 0.25, 1.3, z0 + 0.25, 0xffe2a8, 0.04);
    for (const [z, w] of [[zc + 0.05, 0.2], [zc + 0.35, 0.16]]) { k.box(0.02, w * 1.2, w, W - 0.2, 0.955 + w * 0.6, z, 0x2a2a2a, { rot: [0, 0, 0.18] }); k.box(0.005, w * 1.05, w * 0.85, W - 0.212, 0.955 + w * 0.6, z, 0xd8c8a8, { rot: [0, 0, 0.18] }); }
    k.spawns.push(new THREE.Vector3(W - 0.3, 1.0, zc));
    // the tall cupboard in the corner: two panelled doors over two drawers, a cornice, brass handles
    const c0 = 5.45, c1 = 6.3, cc = (c0 + c1) / 2, CH2 = 2.05;
    cabinet(k, { x: W - 0.275, z: cc, ry: Math.PI / 2, w: c1 - c0, d: 0.55, h: 2.12, col: OAKC, rows: [[0.26, 2, 'drawer'], [0, 2, 'door']], knobCol: BRASSK, cornice: 0x4a2c18 });
    k.box(0.3, 0.22, 0.25, W - 0.3, CH2 + 0.18, cc - 0.15, 0xb8905a); k.box(0.25, 0.15, 0.2, W - 0.3, CH2 + 0.145, cc + 0.2, 0xd6b48a);   // boxes stored on top
  }
  // --- living room: L sofa, armchair, corner TV, little table, stairs, hall
  const SOFA = 0x5a6a7a, CUSH = 0x6a7a8a;
  if (late()) await breath(); sofa(k, { x: -1.15, z: 11.5, len: 4.1, depth: 0.8, ry: 0, color: SOFA, seats: 4, armR: false, pillows: 3 });   // along the front wall, running into the corner seat
  if (late()) await breath(); sofaReturn(k, 0.84, 11.45, 0.72, SOFA);                                                         // the corner's side back + cushion, so the L wraps round
  if (late()) await breath(); sofa(k, { x: 0.5, z: 10.16, len: 1.9, depth: 0.8, ry: Math.PI / 2, color: SOFA, seats: 2, armL: false, pillows: 1 });   // the L, up the side: open at the corner (joins the long side), arm at the far end
  k.spawns.push(new THREE.Vector3(-1.6, 0.62, 11.4));
  // a short wall off the end of the dining/kitchen wall into the room, with the armchair backed against it, facing the TV
  wallRun('x', 7.2, -2.2, -0.54, CEIL, [], { color: PAINT, t: 0.12 });
  wallRun('z', -0.6, 6.34, 7.26, CEIL, [], { color: PAINT, t: 0.12 });                               // ...joined to the kitchen wall (no gap at the corner)                               // dining | living: a short wall out from the kitchen corner (the rest stays open)
  // the painted skins on every inside face (gardenfit6 paintSkin: roller laps, the cut-in under the ceiling, shading into
  // the corners, scuffs, grubby hands round the switches and doors, a cleaner patch where a picture hung), the corner
  // beads on the short walls' free ends, a hairline crack over the dining room door, an empty picture hook
  { const SKINS = [], S = (axis, c, a0, a1, d, seed, o = {}) => paintSkin(k, axis, c, a0, a1, 0, CEIL, d, { base: PAINT, seed, into: SKINS, ...o });
    if (late()) await breath(); S('x', HZ0 + 0.1, HX0 + 0.1, -0.66, 1, 1, { holes: [[-4.9, -2.7, 0.9, 2.15]] });                                        // dining, back wall
    if (late()) await breath(); S('x', HZ0 + 0.1, -0.54, HX1 - 0.1, 1, 2, { holes: [[0.0, 1.0, 0, 2.1], [1.9, 3.6, 1.0, 2.15]] });                       // kitchen, back wall
    if (late()) await breath(); S('x', HZ1 - 0.1, HX0 + 0.1, 1.09, -1, 3, { holes: [[-5.6, -3.4, 0.9, 2.15]], scuffs: [[-2.5, 0.8, 0.55, 0.12], [-0.4, 0.82, 0.4, 0.1]], prints: [[-0.2, 0.3]] });   // living, front wall (the sofa's back rubs)
    if (late()) await breath(); S('x', HZ1 - 0.1, 1.21, HX1 - 0.1, -1, 4, { holes: [[1.6, 2.6, 0, 2.1]], prints: [[2.75, 1.2]] });                       // hall, front wall
    if (late()) await breath(); S('z', HX0 + 0.1, HZ0 + 0.1, HZ1 - 0.1, 1, 5, { holes: [[8.5, 10, 1.0, 2.1]] });                                       // dining | living, side wall
    if (late()) await breath(); S('z', HX1 - 0.1, HZ0 + 0.1, HZ1 - 0.1, -1, 6, { ghosts: [[7.3, 7.72, 1.45, 1.95]], scuffs: [[9.9, 0.9, 0.32, 0.26], [11.1, 0.45, 0.45, 0.16]] });   // kitchen | hall, side wall
    if (late()) await breath(); S('z', -0.66, HZ0 + 0.1, 7.14, -1, 7, { holes: [[2.4, 3.4, 0, 2.05]], ghosts: [[6.5, 6.9, 1.3, 1.72]], prints: [[3.55, 1.2]] });   // dining side of the kitchen wall
    if (late()) await breath(); S('z', -0.54, HZ0 + 0.1, 6.34, 1, 8, { holes: [[2.4, 3.4, 0, 2.05], [3.66, 4.78, 0, CEIL]], prints: [[3.55, 1.2]] });   // kitchen side
    if (late()) await breath(); S('z', -0.38, 3.66, 4.78, 1, 17, { holes: [[3.78, 4.38, 0.975, 2.02]] }); S('x', 3.66, -0.54, -0.38, -1, 18); S('x', 4.78, -0.54, -0.38, 1, 19);   // the build-out round the alcove
    S('z', -0.54, 6.46, 7.26, 1, 9);                                                                                       // its short end into the living room
    S('x', 6.34, -0.54, 3.4, -1, 10);                                                                                      // kitchen | living + hall
    if (late()) await breath(); S('x', 6.46, -0.54, 1.09, 1, 11); S('x', 6.46, 1.21, 3.4, 1, 12);
    if (late()) await breath(); S('z', 1.09, 6.46, HZ1 - 0.1, -1, 13, { holes: [[6.6, 7.5, 0, 2.05]], prints: [[7.65, 1.2]] });                          // living | hall
    if (late()) await breath(); S('z', 1.21, 6.46, HZ1 - 0.1, 1, 14, { holes: [[6.6, 7.5, 0, 2.05]] });
    if (late()) await breath(); S('x', 7.14, -2.2, -0.66, -1, 15, { scuffs: [[-1.6, 0.35, 0.5, 0.18]] }); S('x', 7.26, -2.2, -0.54, 1, 16, { scuffs: [[-1.4, 0.78, 0.6, 0.14]] });   // the short wall (the armchair's back)
    wallEnd(k, 'x', 7.2, -2.2, 0.12, CEIL); wallEnd(k, 'x', 6.4, 3.4, 0.12, CEIL);
    hairCrack(k, 'z', -0.66, [[3.52, 2.21], [3.57, 2.31], [3.54, 2.4], [3.62, 2.5]], -1);
    pictureHook(k, 'z', HX1 - 0.1, 7.51, 1.93, -1); pictureHook(k, 'z', -0.66, 6.7, 1.69, -1);
    if (late()) await breath(); plasterWalls(scene, SKINS); }      // (all the skins in one mesh, with the plaster's own picture and relief: gardenfit9.js)
  { const ax = -1.35, az = 7.85, ry = Math.atan2(-(-5.9 - ax), -(11.4 - az));      // (its back just clear of the short wall: it was 6cm into it)
    if (late()) await breath(); sofa(k, { x: ax, z: az, len: 0.95, depth: 0.85, ry, color: 0x6a3a2a, seats: 1, pillows: 1 }); const c = Math.cos(ry), s = Math.sin(ry);
    k.spawns.push(new THREE.Vector3(ax + 0.06 * c - 0.16 * s, 0.6, az - 0.06 * s - 0.16 * c)); }      // (on the seat's front, clear of the pillow)
  if (late()) await breath(); cabinet(k, { x: -6.1, z: 8.2, ry: -Math.PI / 2, w: 0.8, d: 0.6, h: 0.6, col: 0x5a3a22, rows: [[0.15, 1, 'drawer'], [0, 1, 'door']], legs: true }); k.spawns.push(new THREE.Vector3(-6.1, 0.66, 8.2));   // side table
  cabinet(k, { x: -5.98, z: 11.47, ry: -Math.PI / 2, w: 0.78, d: 0.78, h: 0.5, col: 0x3a2a1a, rows: [[0, 2, 'door']], handle: 'bar', knobCol: 0x9aa0a6 });   // TV unit
  if (late()) await breath(); tv(k, scene, { x: -5.95, y: 0.93, z: 11.44, ry: Math.PI * 0.75 + Math.PI, w: 1.2 });                    // corner TV, the football on
  if (late()) await breath(); gamesConsole(k, -5.8, 0.5, 11.6, 0.6, [-1.98, 0.42, 10.05, 0.4]);                                 // games console, its pad on the coffee table
  for (let i = 0; i < 13; i++) R(3.4, 10.8 - (i + 1) * 0.34, 4.45, 10.8 - i * 0.34, 0.2 * (i + 1), 0.1 * (i + 1), 0xb89a78, { collide: true });   // stairs up
  k.blockers.push({ x0: 3.4, x1: HX1, z0: 6.4, z1: 10.8, y1: 2.6 });
  if (late()) await breath(); stairRunner(k, { x0: 3.62, x1: 4.23, zTop: 10.8 });
  k.box(0.994, CEIL, 0.01, 3.897, CEIL / 2, 6.375, PAINT);                                          // (the kitchen's wall over the stairs' back)
  if (late()) await breath(); stairDress(k, { x0: 3.4, x1: 4.45, zBot: 10.8, n: 13, rise: 0.2, go: 0.34, ceil: CEIL });
  // the banister follows the stairs up: newel post at the bottom, a sloped handrail, spindles off every step
  { // the handrail runs from the newel post straight up into the ceiling, spindles stand on every tread right up to it
    const bx = 3.46, rail = (z) => 0.2 * (10.8 - z) / 0.34 + 0.9, zc = 10.8 - (CEIL - 0.9) * 0.34 / 0.2, za = 10.86;
    const y1 = rail(za), y2 = CEIL + 0.02, dz = za - zc, dy = y2 - y1;
    const stepTop = (z) => 0.2 * (Math.floor((10.8 - z) / 0.34) + 1); void y1; void dz; void dy;
    if (late()) await breath(); banister(k, { bx, za, zc, rail, stepTop, ceil: CEIL, col: DARKWOOD, spCol: 0xf0ece4 });                // (moulded rail, turned spindles, panelled newel: gardenfit.js)
  }
  doormat(k, 2.1, 11.6, 0.8, 0.6, 0, 0x6a4a2a);                                                    // doormat
  k.light(-3.2, 2.35, 5.2, 0xfff0d8, 3, 8); k.light(-1.9, 2.35, 9.4, 0xfff0d8, 3, 8);
  k.lamp(-4.3, 2.1, 4.6, 0xfff4e0, 0.14); k.lamp(2.2, 2.4, 3.7, 0xfff4e0, 0.12); k.lamp(-2, 2.4, 9.8, 0xfff4e0, 0.14);
  pendant(k, 2.2, 2.36, 3.7, CEIL, 0xf4f4f0, 0.13); pendant(k, -2, 2.32, 9.8, CEIL, 0xe8dcc0, 0.2); pendant(k, 2.3, 2.42, 9.0, CEIL, 0xf4ecd8, 0.12);

  // ======================================================== HOUSE DETAILS (inside and out)
  { const SKIRT = 0xf6f3ec, OAKD = 0x6a4428;
    // skirting boards and coving round every room; d = which way the room is from the wall face
    const trim = (axis, c, a0, a1, d) => {
      const len = a1 - a0, mid = (a0 + a1) / 2;
      trimRun(k, axis, c, a0, a1, d, SKIRT, CEIL); void len; void mid;
    };
    const IN = 0.106;
    const dado = (axis, c, a0, a1, d) => mould(onWall(k, axis, c, (a0 + a1) / 2, d), OAKD, K_WOOD, [[0, 0], [0.008, 0], [0.012, 0.004], [0.014, 0.01], [0.02, 0.016], [0.022, 0.023], [0.02, 0.03], [0.014, 0.036], [0.012, 0.042], [0.008, 0.046], [0, 0.046]], a1 - a0, 0, 0.897, 0, 0, { gloss: 0.5 });
    // dining + living (left half)
    trim('x', HZ0 + IN, HX0 + 0.1, -0.66, 1); trim('z', HX0 + IN, HZ0 + 0.1, HZ1 - 0.1, 1);
    if (late()) await breath(); trim('z', -0.66, HZ0 + 0.1, 2.4, -1); trim('z', -0.66, 3.4, 7.14, -1); trim('x', 7.14, -2.2, -0.66, -1); trim('x', 7.26, -2.2, -0.54, 1); trim('x', HZ1 - IN, HX0 + 0.1, 1.09, -1);
    trim('z', 1.09, 7.5, HZ1 - 0.1, -1); trim('x', 6.46, -0.54, 1.09, 1);
    // kitchen
    trim('z', -0.54, HZ0 + 0.1, 2.4, 1); trim('x', HZ0 + IN, -0.54, 0, 1);
    // ...and round the alcove's build-out: mitred round its outer corners, cut back into the inner ones (gardenfit9.js)
    trimM(k, 'z', -0.54, 3.4, 3.66, 1, SKIRT, CEIL, [0, -1]); trimM(k, 'z', -0.54, 4.78, 5.7, 1, SKIRT, CEIL, [-1, 0]); trimM(k, 'z', -0.38, 3.66, 4.78, 1, SKIRT, CEIL, [1, 1]);
    trimM(k, 'x', 3.66, -0.54, -0.38, -1, SKIRT, CEIL, [-1, 1]); trimM(k, 'x', 4.78, -0.54, -0.38, 1, SKIRT, CEIL, [-1, 1]); trim('x', HZ0 + IN, 1.0, HX1 - 0.1, 1); trim('z', HX1 - IN, HZ0 + 0.1, 6.34, -1);
    // hall
    trim('z', 1.21, 6.46, 6.6, 1); trim('z', 1.21, 7.5, HZ1 - 0.1, 1); trim('x', HZ1 - IN, 1.21, 1.6, -1); trim('x', HZ1 - IN, 2.6, 3.4, -1); trim('x', 6.46, 1.21, 3.4, 1);
    // door architraves on the inside openings
    const arch = (axis, c, a0, a1, t = 0.12) => architrave(k, axis, c, a0, a1, 2.05, t, SKIRT);
    if (late()) await breath(); arch('z', -0.6, 2.4, 3.4); arch('z', 1.15, 6.6, 7.5); architrave(k, 'x', HZ0 + 0.106, 0.0, 1.0, 2.1, 0, SKIRT, [1]); architrave(k, 'x', HZ1 - 0.106, 1.6, 2.6, 2.1, 0, SKIRT, [-1]);
    // feature wallpaper on the living room's side wall (above a dado rail) and in the hall
    const paper = (seed) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = seed ? '#d8d0bc' : '#cfd8cc'; g.fillRect(0, 0, w, h);
      g.strokeStyle = seed ? 'rgba(150,120,80,0.35)' : 'rgba(90,120,90,0.35)'; g.lineWidth = 3;
      for (let x = 32; x < w; x += 64) for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(x, y + 8); g.bezierCurveTo(x + 20, y + 20, x + 20, y + 44, x, y + 56); g.bezierCurveTo(x - 20, y + 44, x - 20, y + 20, x, y + 8); g.stroke(); g.beginPath(); g.arc(x, y + 32, 4, 0, 7); g.stroke(); }
      for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, 0, 2, h); } });
    if (late()) await breath(); k.texBox(0.008, CEIL - 0.95, HZ1 - 7.3, HX0 + 0.11, 0.95 + (CEIL - 0.95) / 2, (7.2 + HZ1 - 0.1) / 2, paper(0), { tile: 0.7 });
    dado('z', HX0 + 0.115, 7.25, HZ1 - 0.15, 1);                                                          // dado rail
    k.texBox(0.008, CEIL - 1.02, HZ1 - 7.7, 1.215, 0.95 + (CEIL - 1.02) / 2, (7.6 + HZ1 - 0.1) / 2, paper(1), { tile: 0.7 });
    dado('z', 1.219, 7.5, HZ1 - 0.1, 1);
    // pictures in frames (little views of the street), a big mirror in the hall, a clock in the dining room
    const pic = (axis, c, a, y, w, h, d, seed) => { const tex = streetViewTex(seed, true);
      frame(k, axis, c, a, y, w, h, d);
      if (axis === 'x') k.label('', w, h, [a, y, c + d * 0.0105], [0, d > 0 ? 0 : Math.PI, 0], { tex }); else k.label('', w, h, [c + d * 0.0105, y, a], [0, d > 0 ? Math.PI / 2 : -Math.PI / 2, 0], { tex }); };
    // family photos: Lewis and Ian, made from their own models once they've loaded (see portraits.js)
    const LEW = './assets/squad/lewis.glb', IAN = './assets/squad/ian.glb', photos = [];
    const fam = (axis, c, a, y, w, h, d, who, bg, caption, frameCol = 0x2a1a10) => {
      const sl = photoSlot(w > h ? 320 : 240, w > h ? 250 : 320, { who, bg, caption }); photos.push(sl);
      frame(k, axis, c, a, y, w, h, d, frameCol);
      if (axis === 'x') k.label('photo', w - 0.04, h - 0.04, [a, y, c + d * 0.0105], [0, d > 0 ? 0 : Math.PI, 0], { tex: sl.tex }); else k.label('photo', w - 0.04, h - 0.04, [c + d * 0.0105, y, a], [0, d > 0 ? Math.PI / 2 : -Math.PI / 2, 0], { tex: sl.tex });
    };
    room_photos = photos;
    fam('x', HZ1 - IN, -1.9, 1.62, 0.9, 0.7, -1, [LEW, IAN], 'xmas', 'Lewis & Ian · Christmas');
    fam('x', HZ1 - IN, -0.6, 1.65, 0.45, 0.6, -1, [LEW], 'gym', 'Lewy · leg day (allegedly)', 0x111111);       // over the sofa
    if (late()) await breath(); pic('z', HX0 + IN, 3.4, 1.6, 0.7, 0.5, 1, 0); fam('z', HX0 + IN, 5.2, 1.62, 0.75, 0.58, 1, [IAN, LEW], 'beach', 'Benidorm, the lads\' holiday', 0xc9a24a);         // dining room
    fam('z', 1.21, 9.4, 1.6, 0.5, 0.66, 1, [IAN], 'lake', 'Ian & the one that got away');
    // up the stairs: a gallery of family photos climbing with the steps
    if (late()) await breath(); fam('z', HX1 - IN, 10.2, 1.55, 0.36, 0.46, -1, [LEW], 'studio', 'Lewis', 0x111111); fam('z', HX1 - IN, 9.5, 1.85, 0.46, 0.36, -1, [LEW, IAN], 'studio', 'The boys', 0x111111); fam('z', HX1 - IN, 8.8, 2.12, 0.36, 0.46, -1, [IAN], 'studio', 'Ian', 0x111111);
    // a standing photo on the sideboard
    { const sl = photoSlot(240, 200, { who: [LEW, IAN], bg: 'beach', caption: 'Summer!' }); photos.push(sl);
      standFrame(k, -6.18, 0.855, 4.3, -Math.PI / 2, 0.3, 0.24, 0); k.label('photo', 0.3, 0.24, [-6.184, 0.997, 4.3], [0, Math.PI / 2, 0], { tex: sl.tex }); }
    // more on the walls: feature wallpaper and a dado rail in the dining room, white beaded panelling under the hall's dado,
    // Ian's prize carp on a plaque, a "HOME" sign in the kitchen, a key rack, a wall calendar's neighbour: the Wi-Fi password
    k.texBox(0.006, CEIL - 0.95, 4.2, HX0 + 0.109, 0.95 + (CEIL - 0.95) / 2, 4.2, paper(1), { tile: 0.7 }); dado('z', HX0 + 0.112, 2.1, 6.3, 1);
    k.texBox(0.006, 0.8, 4.2, HX0 + 0.109, 0.53, 4.2, tngTex(), { tile: 0.5, color: 0xffffff });
    k.texBox(0.006, 0.8, HZ1 - 7.7, 1.215, 0.53, (7.6 + HZ1 - 0.1) / 2, tngTex(), { tile: 0.5, color: 0xffffff });
    { const fz = 7.95; frame(k, 'z', 1.219, fz, 1.95, 0.63, 0.27, 1, 0x5a3a20, 0x3a2414); const fish = new THREE.SphereGeometry(0.12, 12, 8); fish.scale(0.25, 0.8, 2.2); k.parts.push(part(fish, 0x6a7a3a, [1.27, 1.95, fz]));
      k.parts.push(part(new THREE.ConeGeometry(0.1, 0.14, 4), 0x5a6a2a, [1.27, 1.95, fz + 0.3], [Math.PI / 2, 0, 0], [0.3, 1, 1]));
      k.box(0.005, 0.05, 0.3, 1.242, 1.81, fz, 0xc9a24a); k.label("IAN'S CARP, 23LB 4OZ", 0.28, 0.045, [1.2455, 1.81, fz], [0, Math.PI / 2, 0], { bg: '#c9a24a', fg: '#2a1a10', border: null, size: 40 }); }
    if (late()) await breath(); plank(k, 'z', -0.38, 4.08, 2.28, 0.5, 0.16, 1); k.label("HOME", 0.46, 0.13, [-0.357, 2.28, 4.08], [0, Math.PI / 2, 0], { bg: '#f4ece0', fg: '#3a2a1a', border: null, size: 80 });   // (over the alcove)
    keyRack(k, 'x', HZ1 - 0.106, 3.05, 1.45, -1);
    mirror(k, 'z', 1.219, 10.45, 1.45, 0.52, 0.92, 1);                                                   // hall mirror
    clockCase(k, 'z', -0.66, 4.6, 1.95, -1, 0.17);
    { const cm = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), new THREE.MeshLambertMaterial({ map: clockTex() })); cm.position.set(-0.673, 1.95, 4.6); cm.rotation.y = -Math.PI / 2; scene.add(cm); }
    // radiators under the windows, and one in the hall
    const rad = (axis, c, a, w, d) => radiator(k, axis, c, a, w, d);      // (columns, headers, brackets, valves, pipes: gardenfit.js)
    if (late()) await breath(); rad('x', HZ1 - IN, -4.5, 1.6, -1); rad('x', HZ0 + IN, -3.8, 1.6, 1); rad('z', HX0 + IN, 9.25, 1.0, 1); rad('z', 1.21, 8.3, 0.8, 1);
    // curtains at the windows (tied back), and net curtains
    const curtain = (axis, c, a0, a1, d, col) => drape(k, axis, c, a0, a1, d, col);      // (pleated, tied back, on a pole: gardenfit.js)
    if (late()) await breath(); curtain('x', HZ1 - IN, -5.6, -3.4, -1, 0x7a2a3a); curtain('x', HZ0 + IN, -4.9, -2.7, 1, 0x2e5a4a); curtain('z', HX0 + IN, 8.5, 10, 1, 0x7a2a3a);
    // living room: rug, coffee table with remotes and a mug, floor lamp, a plant, shelves with ornaments
    if (late()) await breath(); rug(k, -2.4, 9.9, 2.6, 1.8, 0xb86a4a, 0x8a3a2a);
    if (late()) await breath(); table(k, -2.35, 9.9, 1.1, 0.6, { h: 0.42, top: 0x3a2414, legs: 0x2a1a0e, chairs: 0, spots: 1 });             // coffee table
    remote(k, -2.6, 0.42, 9.8, 0); remote(k, -2.45, 0.42, 9.85, 0.4, 0x222222); mug(k, -2.1, 0.42, 9.9, 0.6);
    floorLamp(k, -6.1, 10.9); k.lamp(-6.1, 1.6, 10.9, 0xffe8b8, 0.05);
    houseplant(k, 0.75, 8.9); k.blockers.push({ x0: 0.55, x1: 0.95, z0: 8.55, z1: 9.15, y1: 0.9 });
    if (late()) await breath(); shelves(k, 'z', HX0 + 0.106, 7.8, [1.3, 1.65], 1, 1.0);
    // light switches and plug sockets by the doors and along the walls
    const sw = (axis, c, a, y, d) => switchPlate(k, axis, c, a, y, d, y < 0.5);      // (a rocker switch, or a double socket down low)
    sw('z', -0.66, 3.55, 1.2, -1); sw('z', -0.54, 3.55, 1.2, 1); sw('z', 1.09, 7.65, 1.2, -1); sw('z', 1.219, 7.65, 1.2, 1); sw('x', HZ1 - IN, 2.75, 1.2, -1);
    if (late()) await breath(); for (const [axis, c, a, d] of [['x', HZ1 - IN, -0.2, -1], ['x', HZ1 - IN, -4.8, -1], ['z', HX0 + IN, 6.5, 1], ['z', -0.66, 5.8, -1], ['z', 1.21, 11.2, 1]]) { sw(axis, c, a, 0.3, d); }
    // kitchen: white tile splashback, wall cupboards, a cooker with hob and hood, microwave, toaster, kitchen roll, a calendar
    const SPL = tileTex('#f4f4f2', '#ececea', '#c8c8c4', 32);
    k.parts.push(sp(bev(2.8, 0.06, 0.012, 0.004), TOP_C, K_STONE, [2.4, 0.97, 2.117], [0, 0, 0], { gloss: 0.6 }));      // an upstand along the worktop under the window
    k.parts.push(sp(bev(0.012, 0.012, 4.1, 0.003), 0xc4c8cc, K_METAL, [HX1 - IN - 0.01, 1.546, 4.2], [0, 0, 0], { gloss: 0.8 }), sp(bev(2.85, 0.012, 0.012, 0.003), 0xc4c8cc, K_METAL, [2.43, 1.546, 6.34 - 0.01], [0, 0, 0], { gloss: 0.8 }));   // chrome tile trims
    if (late()) await breath(); for (const [axis, c, a] of [['z', HX1 - IN - 0.008, 3.2], ['z', HX1 - IN - 0.008, 5.4], ['x', 6.34 - 0.008, 1.95]]) switchPlate(k, axis, c, a, 1.13, -1, true);
    k.texBox(0.008, 0.6, 4.1, HX1 - IN - 0.004, 1.24, 4.2, SPL, { tile: 0.3 }); k.texBox(2.85, 0.6, 0.008, 2.43, 1.24, 6.34 - 0.004, SPL, { tile: 0.3 });
    const wallUnit = (x, z, ry, w) => cabinet(k, { x, z, ry, w, d: 0.33, h: 0.7, y0: 1.6, plinth: 0, col: 0xf2f2ee, kind: 6, gloss: 0.5, rows: [[0, w > 0.7 ? 2 : 1, 'door']], handle: 'bar', knobCol: 0x9aa0a6, block: false, collide: false });
    if (late()) await breath(); for (let i = 0; i < 4; i++) wallUnit(HX1 - 0.106 - 0.165, 2.5 + i * 0.82, Math.PI / 2, 0.78);
    if (late()) await breath(); for (const x of [1.7, 3.15, 3.85]) wallUnit(x, 6.34 - 0.165, 0, x === 1.7 ? 0.7 : 0.68);
    if (late()) await breath(); cooker(k, 2.45, 6.02, 0); hood(k, 2.45, 6.34, 0, 1.56, CEIL);                                  // cooker, gas hob, chimney hood
    if (late()) await breath(); microwave(k, 3.55, 0.94, 6.1, 0); toaster(k, 1.55, 0.94, 6.15, 0); kitchenRoll(k, 4.15, 0.94, 5.95);
    // the calendar by the fridge (a proper one: a picture, JUNE, the bins, the gym), two framed prints, more sockets: a
    // fridge spur, one by the back door on its own bit of splashback, a double socket low on the alcove's build-out
    if (late()) await breath(); wallCalendar(k, scene, 'z', -0.38, 4.58, 1.5, 1); sw('z', -0.38, 4.58, 0.3, 1);
    if (late()) await breath(); framedPrints(k, scene, [['x', 6.34, 0.72, 1.62, -1, 0.3, 0.4, 'fullEnglish', 0x1c1c1c, 0xf8f6f0], ['x', HZ0 + IN, 1.48, 1.77, 1, 0.26, 0.34, 'liveLaughLard', 0x8a6a44, 0xf4efe2]]);
    if (late()) await breath(); switchPlate(k, 'x', 6.34, 0.72, 1.13, -1); k.box(0.006, 0.006, 0.003, 0.695, 1.158, 6.34 - 0.0105, 0xd8301c);      // (the fridge's spur: a switch with its red light)
    k.texBox(0.8, 0.54, 0.008, 1.48, 1.27, HZ0 + IN + 0.004, SPL, { tile: 0.3 }); k.parts.push(sp(bev(0.8, 0.012, 0.012, 0.003), 0xc4c8cc, K_METAL, [1.48, 1.546, HZ0 + IN + 0.01], [0, 0, 0], { gloss: 0.8 }));
    switchPlate(k, 'x', HZ0 + IN + 0.008, 1.48, 1.13, 1, true);
    // dining room: a ceiling pendant shade, a fruit bowl and table runner, candlesticks on the sideboard
    pendant(k, -4.3, 2.12, 4.6, CEIL, 0x2a3a2a, 0.26);
    if (late()) await breath(); runner(k, -4.3, 0.762, 4.6, 0.3, 1.9); fruitBowl(k, -4.3, 0.766, 4.6);
    for (const z of [3.3, 5.3]) candlestick(k, -6.2, 0.855, z);
    // hall: coat hooks with coats, a shoe rack, a radiator shelf with keys, a doormat inside
    k.box(0.03, 0.08, 0.9, 1.23, 1.7, 11.3, OAKD);
    if (late()) await breath(); for (const [z, col] of [[10.95, 0x1a2a4a], [11.25, 0x2a2a2a], [11.55, 0x6a3a1a]]) coat(k, 'z', 1.245, z, 1.7, 1, col);
    if (late()) await breath(); shoeRack(k, 1.4, 11.3, Math.PI / 2, 1.0);
    // ---- outside, from the photo: white uPVC sills and frames, black downpipes and soil pipes, a hipped roof (above) ----
    if (late()) await breath(); doorFrame(k, 'x', HZ0, 0, 1, 2.1, -1);                                                          // back door frame, threshold, weather bar
    if (late()) await breath(); doorLeaf(put(k, 0.902, HZ0 + 0.435, -Math.PI / 2), 0.86, 2.0, { side: -1, y0: 0.03 });          // the back door, open into the kitchen
    k.blockers.push({ x0: 0.87, x1: 0.935, z0: HZ0, z1: HZ0 + 0.87, y1: 2.05 });
    doormat(k, 0.5, 1.2, 0.9, 0.55, 0, 0x4a4a4a);                                                    // doormat
    const PIPE = 0x151515, FACE = HZ0 - 0.1;
    if (late()) await breath(); for (const x of [-1.25, -6.15]) downpipeRun(k, 'x', FACE, x, TOP - 0.14, -1, 0.326, { col: PIPE });   // (swan necks, sockets, clips, shoes over gullies)
    if (late()) await breath(); pipeRun(k, [[1.0, 2.5, FACE], [1.0, 2.5, FACE - 0.06], [1.0, 2.75, FACE - 0.06], [-1.215, 2.75, FACE - 0.06]], 0.025, PIPE);   // the waste pipe across to the downpipe, first floor
    for (const x of [-0.6, 0.4]) pipeClip(k, 'x', FACE, x, 2.75, -1, 0.025, 0.06, PIPE);
    pipeRun(k, [[4.1, 2.55, FACE], [4.1, 2.55, FACE - 0.13], [4.1, 2.49, FACE - 0.17]], 0.011, 0xf4f4f4);   // a white overflow pipe
    wallTap(k, 'x', FACE, 1.25, 0.6, -1);                                                            // outside tap
    k.parts.push(sp(bev(6.36, 0.15, 0.014, 0.004), 0xc8c2b4, K_STONE, [-3.28, 0.075, FACE - 0.005], [0, 0, 0], { gloss: 0.08 }), sp(bev(3.4, 0.15, 0.014, 0.004), 0xc8c2b4, K_STONE, [2.85, 0.075, FACE - 0.005], [0, 0, 0], { gloss: 0.08 }));   // the plinth band
    for (const [a, b] of [[-6.46, -0.1], [1.1, 4.6]]) k.parts.push(sp(new THREE.CylinderGeometry(0.008, 0.008, b - a, 8).rotateZ(Math.PI / 2), 0xd8d2c4, K_STONE, [(a + b) / 2, 0.158, FACE - 0.006], [0, 0, 0], { gloss: 0.1 }));   // its bellcast bead
    for (let i = 0; i < 26; i++) { const x = -6.3 + rnd() * 10.6, y = rnd() < 0.6 ? 0.05 + rnd() * 0.5 : 2.4 + rnd() * 2.6;
      const holes = [[-4.9, -2.7, 0.8, 2.3], [1.9, 3.6, 0.9, 2.3], [-4.9, -2.7, 3.2, 4.65], [2.2, 3.1, 3.3, 4.5], [-0.15, 1.15, -1, 2.3]];
      if (holes.some(([a, b, c, d]) => x > a - 0.1 && x < b + 0.1 && y > c && y < d)) continue;
      const w = 0.04 + rnd() * 0.12, h = 0.3 + rnd() * 0.5; if (y < 0.6 || holes.some(([a, b, c, d]) => x > a - 0.1 && x < b + 0.1 && y - h < d && y > c)) continue;
      streak(k, 'x', FACE, x, y, h, w, -1, [0xc8c2b0, 0xbcb6a4, 0xd2ccba][i % 3], 0xe0d9cb); }      // weathering streaks
    for (const [a, b, y0] of [[-4.9, -2.7, 0.9], [1.9, 3.6, 1.0], [-4.9, -2.7, 3.3], [2.2, 3.1, 3.4]]) for (const x of [a - 0.03, b + 0.03]) streak(k, 'x', FACE, x, y0 - 0.03, 0.35 + ((x * 7) % 1 + 1) % 1 * 0.3, 0.05, -1, 0xbab4a2, 0xe0d9cb);   // dribbles off the sill horns
  }

  // ======================================================== NEXT DOOR (the other half of the semi), joined on the barbecue side
  { const NX0 = -12.6, NX1 = -6.62;
    k.texBox(NX1 - NX0, TOP, HZ1 - HZ0 - 0.1, (NX0 + NX1) / 2, TOP / 2, (HZ0 + 0.1 + HZ1) / 2, renderTex(), { tile: 1.2, collide: true, block: true });
    wallRun('x', HZ0, NX0, HX0 - 0.1, TOP, [[-10.4, -8.2, 0.9, 2.15], [-11.9, -10.9, 0, 2.1], [-10.4, -8.2, 3.3, 4.5], [-11.9, -10.9, 3.4, 4.3]], { tex: RENDER_T });      // (windows over windows, over the door: they share columns)
    const win = (a, b, y0, y1, nets = true) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), new THREE.MeshLambertMaterial(nets ? { map: laceTex(), color: 0xe8e8e0 } : { color: 0x2a3440 }));
      g.position.set((a + b) / 2, (y0 + y1) / 2, HZ0 + 0.06); g.rotation.y = Math.PI; scene.add(g); glaze('x', HZ0, a, b, y0, y1, WHITE, { top: 0.3, sillIn: false, panes: b - a > 1.2 ? 2 : 1 }); };
    if (late()) await breath(); win(-10.4, -8.2, 0.9, 2.15, false); win(-10.4, -8.2, 3.3, 4.5); win(-11.9, -10.9, 3.4, 4.3);
    if (late()) await breath(); doorFrame(k, 'x', HZ0, -11.9, -10.9, 2.1, -1); doorLeaf(put(k, -11.4, HZ0 - 0.058, 0), 0.86, 1.99, { side: 1, y0: 0.04 });   // their back door, shut
    if (late()) await breath(); for (const x of [-12.45, -7.6]) downpipeRun(k, 'x', HZ0 - 0.1, x, TOP - 0.14, -1, 0.326, { col: 0x151515 });
    if (late()) await breath(); pipeRun(k, [[-7.0, 2.5, HZ0 - 0.1], [-7.0, 2.5, HZ0 - 0.16], [-7.0, 2.75, HZ0 - 0.16], [-7.566, 2.75, HZ0 - 0.16]], 0.025, 0x151515);
  }
  // (the fence between the two gardens gets a trellis top near the houses, like the photo: fenceRuns, after the stretch)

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
    R(bx - 0.45, bz - 0.2, bx + 0.45, bz + 0.2, 0.02, 0.25, 0x2a2a2a); bbqDetails(k, bx, bz, r, L, cy);   // (bands, firebox lid, damper, wheels, braces, thermometer, tools: gardenfit.js)
    R(bx + L / 2, bz - 0.2, bx + L / 2 + 0.35, bz + 0.2, 0.025, cy - 0.06, 0x3a2a1a, { collide: true });   // side shelf
    k.blockers.push({ x0: bx - L / 2 - 0.3, x1: bx + L / 2 + 0.35, z0: bz - 0.3, z1: bz + 0.3, y1: 1.1 });
    k.lamp(bx, cy - 0.05, bz, 0xff5a10, 0.0, false); k.halo(bx, cy + 0.1, bz, 1.2, 0xff7a30); k.pool(bx, cy - 0.01, bz, 1.0, 0xff6a20);
    k.spawns.push(new THREE.Vector3(bx + L / 2 + 0.17, cy + 0.02, bz)); }      // (food on the side shelf: the barrel's shut, so none in it on the grate)
  // ---- the potted garden by the back door (pots everywhere: terracotta, green and blue glazed), a purple chair, a black plastic chair
  { const POT = [0xb8603a, 0xa8552f, 0x8fb070, 0x3a6a9a, 0xc87a4a, 0xd0c8b8], LEAF = [0x3f8a2e, 0x4a9a34, 0x356a26, 0x5aa83a];
    const pot = (x, z, s, col) => { flowerPot(k, x, z, s, col); potSoil(k, x, 0.25 * s, z, 0.145 * s);
      const kind = rnd(); if (kind < 0.45) { leafyBall(k, x, 0.38 * s, z, 0.13 * s, { n: 14, r: 0.055 * s }); for (let i = 0; i < 6; i++) { const c = [0xff6a3a, 0xff3a6a, 0xffffff, 0xb05aff, 0xffb03a][Math.floor(rnd() * 5)], dx = (rnd() - 0.5) * 0.2 * s, dy = 0.02 * s + rnd() * 0.1 * s, dz = (rnd() - 0.5) * 0.2 * s, f = 0.115 * s / Math.hypot(dx, dy, dz);
        k.parts.push(part(sph(0.03 * s, 4, 3), c, [x + dx * f, 0.38 * s + dy * f, z + dz * f])); } }      // (the flowers on the ball of leaves, not hanging in the air)
      else if (kind < 0.75) { spikyPlant(k, x, 0.25 * s, z, s, LEAF); rnd(); }   // spiky
      else { k.cyl(0.012 * s, 0.015 * s, 0.6 * s, x, 0.55 * s, z, 0x5a3a20, 5); leafyBall(k, x, 0.95 * s, z, 0.19 * s, { n: 22, r: 0.07 * s }); } };   // a little shrub (a ball of leaf cards on a stem)
    if (late()) await breath(); for (const [x, z, sc] of [[-0.35, 1.0, 1.1], [-0.65, 0.7, 0.8], [-0.3, 0.45, 1.3], [-0.85, 1.2, 0.9], [-1.05, 0.55, 0.7], [2.42, 0.08, 1.2], [2.78, 0.0, 0.8], [3.05, 0.12, 0.7], [3.35, 0.05, 1.0],
                             [-1.6, 1.5, 0.8], [-2.0, 1.55, 1.0], [-2.4, 1.5, 0.7], [-2.75, 1.55, 0.9], [-3.2, 1.0, 1.0], [-3.5, 0.6, 0.8], [-3.0, 0.3, 1.2], [-2.6, 0.1, 0.7], [-5.7, 1.4, 1.0], [-5.95, 0.6, 1.2], [-5.9, -0.2, 0.9]])
      pot(x, z, sc, POT[Math.floor(rnd() * POT.length)]);
    k.blockers.push({ x0: -1.2, x1: -0.15, z0: 0.3, z1: 1.35, y1: 0.5 }, { x0: 2.2, x1: 3.55, z0: -0.15, z1: 0.3, y1: 0.5 }, { x0: -3.7, x1: -1.4, z0: -0.1, z1: 1.7, y1: 0.5 }, { x0: -6.15, x1: -5.5, z0: -0.4, z1: 1.6, y1: 0.5 });      // (and the three by the house)
    if (late()) await breath(); k.chair(-2.4, -0.75, 0.25, 0x9a7ad8, 0xa88ae0);                                                        // the purple painted chair on the grass
    if (late()) await breath(); plasticChair(k, 0.35, -1.4, 0.5);                                                                    // a black plastic garden chair
    // by the garage path: pallets against the wall, a hose reel, a traffic cone, a green plastic chair, bin bags
    if (late()) await breath(); for (let i = 0; i < 2; i++) pallet(k, 1.85 - i * 0.14, -2.1, Math.PI / 2 - 0.12, 0.9, 1.0);          // two pallets leant on the wall
    k.blockers.push({ x0: 1.55, x1: 2.0, z0: -2.58, z1: -1.62, y1: 1.0 });
    hoseReel(k, 1.3, 0.22, -1.4);
    trafficCone(k, 1.5, -0.9); k.blockers.push({ x0: 1.33, x1: 1.67, z0: -1.07, z1: -0.73, y1: 0.55 });                                                                             // traffic cone
    // buckets stacked and lined up against the wall, to the left of the garage door
    const bucket = (x, z, col, y = 0) => pail(k, x, z, col, y);
    if (late()) await breath(); bucket(1.81, -4.5, 0x2a6ac8); bucket(1.81, -4.5, 0x2a6ac8, 0.22); bucket(1.81, -4.88, 0x111111); bucket(1.5, -4.75, 0xd84315); bucket(1.81, -5.22, 0xf4f4f0);
    k.blockers.push({ x0: 1.38, x1: 2.05, z0: -5.4, z1: -4.32, y1: 0.55 });
  }
  // patio table + chairs on the right, cool box
  // a tiny round bistro table against the house wall, one rusty black garden chair
  { const tx = 3.05, tz = 1.5, IRON = 0x1c1c1c, RUST = [0x6a3a1c, 0x7a4a24, 0x5a2e14];
    bistroTable(k, tx, tz, IRON); k.colliders.push({ min: new THREE.Vector3(tx - 0.21, 0.71, tz - 0.21), max: new THREE.Vector3(tx + 0.21, 0.73, tz + 0.21) });   // (turned top with a rolled edge, a ringed pedestal, three scroll feet)
    for (let i = 0; i < 7; i++) { const a = rnd() * 6.28, r = rnd() * 0.27; k.cyl(0.02 + rnd() * 0.03, 0.02 + rnd() * 0.03, 0.003, tx + Math.cos(a) * r, 0.731, tz + Math.sin(a) * r, RUST[i % 3], 7); }
    k.spawns.push(new THREE.Vector3(tx, 0.8, tz));
    // the chair, turned in to the table
    const cx = tx - 0.62, cz = tz - 0.12, ry = -Math.PI / 2 - 0.25, c = Math.cos(ry), s = Math.sin(ry);
    const at = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    const rb = (w, h, d, lx, y, lz, col) => { const [px, pz] = at(lx, lz); k.box(w, h, d, px, y, pz, col, { rot: [0, ry, 0] }); };
    k.cyl(0.2, 0.2, 0.02, cx, 0.45, cz, IRON, 16); k.parts.push(part(new THREE.TorusGeometry(0.2, 0.008, 6, 24), IRON, [cx, 0.45, cz], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.212, 0.006, 6, 24), IRON, [cx, 0.15, cz], [Math.PI / 2, 0, 0])); k.seats.push({ x: cx, z: cz, yaw: ry + Math.PI, h: 0.464 });
    for (let i = -3; i <= 3; i++) rb(0.012, 0.004, 0.36, i * 0.05, 0.462, 0, 0x2a2a2a);              // seat slats
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rb(0.02, 0.45, 0.02, a * 0.15, 0.225, b * 0.15, IRON);
    for (const lx of [-0.16, 0.16]) rb(0.02, 0.5, 0.02, lx, 0.7, 0.17, IRON);                        // back uprights
    rb(0.34, 0.03, 0.02, 0, 0.94, 0.17, IRON); rb(0.34, 0.02, 0.02, 0, 0.6, 0.17, IRON);
    for (let i = -2; i <= 2; i++) rb(0.012, 0.32, 0.012, i * 0.06, 0.77, 0.17, IRON);               // back bars
    for (let i = 0; i < 12; i++) { const w = 0.014 + rnd() * 0.012, h = 0.012 + rnd() * 0.03, y = 0.35 + rnd() * 0.58; rb(w, h, 0.014, [-0.16, 0.16, -0.06, 0, 0.06, 0.12][i % 6], i % 6 > 1 ? Math.max(y, 0.63) : y, 0.17, RUST[i % 3]); }   // rust creeping up the bars (the short bars start at the lower rail)
    { const sph = (r, lx, y, lz, col = IRON) => { const [px, pz] = at(lx, lz); k.parts.push(part(new THREE.SphereGeometry(r, 8, 6), col, [px, y, pz])); };
      for (const lx of [-0.16, 0.16]) sph(0.018, lx, 0.965, 0.17);                                     // finials on the back uprights
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sph(0.016, a * 0.15, 0.012, b * 0.15);   // ball feet
      for (let i = -3; i <= 3; i++) for (const lz of [-0.17, 0.17]) sph(0.005, i * 0.05, 0.464, lz, 0x3a3a3a);   // rivets through the slats
      for (const lx of [-0.16, 0.16]) for (const y of [0.6, 0.94]) sph(0.007, lx, y, 0.159, 0x3a3a3a); }
    k.blockers.push({ x0: cx - 0.22, x1: cx + 0.22, z0: cz - 0.22, z1: cz + 0.22, y1: 0.95 });
  }
  if (late()) await breath(); coolBox(k, 5.75, 1.45); k.colliders.push({ min: new THREE.Vector3(5.39, 0.0, 1.19), max: new THREE.Vector3(6.11, 0.49, 1.71) }); k.blockers.push({ x0: 5.39, x1: 6.11, z0: 1.19, z1: 1.71, y1: 0.49 });   // cool box
  k.spawns.push(new THREE.Vector3(5.6, 0.6, 1.45), new THREE.Vector3(5.9, 0.6, 1.45));
  for (const x of [-6.1, -4.4, -0.4, 1.5]) { flowerPot(k, x, 1.6, 1.3, 0xb05a32); potSoil(k, x, 0.325, 1.6, 0.18); leafyCone(k, x, 0.335, 1.6, 0.26, 0.66); k.blockers.push({ x0: x - 0.22, x1: x + 0.22, z0: 1.38, z1: 1.82, y1: 0.6 }); }   // (clear of the house wall)   // (clipped cones of leaf cards)

  // ======================================================== THE GARAGE + OUTDOOR TOILET (x 2.1..6.5, z -5.6..-0.3), the little green shed behind
  const GX0 = 2.1, GX1 = B.x1, GZ0 = -5.6, GZ1 = -0.3, GH = 2.5, ZB = -5.95;      // (ZB: the store's back wall, past the stretch line so it lands just short of the shed)
  // the garage's and the outside loo's floors: old poured concrete, not tiles (gardenfit5 concreteBays: the mottle, tamp
  // lines, the bitumen joint between bays, damp along a wall): the garage's with oil and a paint tin's ring, a crack
  // across the back bay; the loo's darker, stained round the pan and under the cistern's drip
  if (late()) await breath(); concreteBays(k, GX0, GZ0, GX1, -2.4, { y: 0.007, bay: 2.2, col: 0x8c8a84, seed: 7, weeds: 0, house: ['z', GZ0 + 0.1],
    stains: [[3.15, -4.75, 0.34, 0x3e3a34], [3.35, -4.55, 0.13, 0x2c2824], [5.7, -3.05, 0.22, 0x55514a], [4.95, -4.95, 0.085, 0xe2ded2, true], [2.75, -2.85, 0.17, 0x6e6052], [6.1, -5.2, 0.4, 0x6a6a62]],
    cracks: [[[4.02, -5.48], [4.12, -5.1], [4.06, -4.78], [4.22, -4.42], [4.18, -4.2]]] });
  if (late()) await breath(); concreteBays(k, GX0, -2.4, GX1, GZ1, { y: 0.007, bay: 4.4, col: 0x78746c, seed: 8, weeds: 0, house: ['z', GZ1 - 0.1],
    stains: [[5.88, -1.4, 0.36, 0x6a5e46], [5.95, -1.4, 0.16, 0x5a4e3a], [5.75, -1.42, 0.06, 0x4a4234, true], [3.0, -0.75, 0.3, 0x5c5850], [4.6, -2.2, 0.45, 0x65625a]],
    cracks: [[[2.4, -2.32], [2.62, -2.05], [2.58, -1.8], [2.8, -1.62]]] });
  // the walls butt, never cross: the lawn-side and fence-side walls run the full length (round the corners), the back,
  // the partition and the patio end fit between them; each run split at the partition, so the garage's grubby inner
  // skin stops there (the loo's own damp walls are below)
  if (late()) await breath(); wallRun('z', GX0, GZ0, -2.46, GH, [[-4.2, -3.2, 0, 2.0]], { color: RENDER, inColor: 0x9a958b, inSign: 1 });
  wallRun('z', GX0, -2.46, GZ1 + 0.1, GH, [[-1.75, -1.05, 1.3, 1.85]], { color: RENDER });
  wallRun('x', GZ0, GX0 + 0.1, GX1 - 0.2, GH, [], { color: RENDER, inColor: 0x9a958b, inSign: 1 });
  // the garage runs on further back toward the shed (a store at the back, no way in): side walls, back wall with a window, roof
  { k.box(0.2, GH, GZ0 - ZB + 0.1, GX0, GH / 2, (GZ0 + ZB - 0.1) / 2, RENDER, { collide: true, block: true }); k.box(0.2, GH, GZ0 - ZB + 0.1, GX1 - 0.1, GH / 2, (GZ0 + ZB - 0.1) / 2, RENDER, { collide: true, block: true });
    wallRun('x', ZB, GX0 + 0.1, GX1 - 0.2, GH, [[2.5, 3.7, 1.1, 1.9]], { color: RENDER });
    glaze('x', ZB, 2.5, 3.7, 1.1, 1.9, WHITE, { sillIn: false });      // (the dusty store behind it: storeInside, once the garden is stretched)
    for (let x = GX0 - 0.15; x < GX1 + 0.05 - 1e-6; x += 0.23) R(x, ZB - 0.14, Math.min(x + 0.23, GX1 + 0.05), GZ0 - 0.15, 0.12, GH + 0.06, 0x3a3a3a); }   // roof deck over the store (narrow boards, so they stretch with it)
  wallRun('x', GZ1, GX0 + 0.1, GX1 - 0.2, GH, [], { color: RENDER });
  wallRun('z', GX1 - 0.1, GZ0, -2.46, GH, [], { color: RENDER, inColor: 0x9a958b, inSign: -1 });
  wallRun('z', GX1 - 0.1, -2.46, GZ1 + 0.1, GH, [], { color: RENDER });
  wallRun('x', -2.4, GX0 + 0.1, GX1 - 0.2, GH, [[2.6, 3.4, 0, 2.0]], { color: RENDER, t: 0.12 });                // garage | toilet (the loo's only door is in here)
  for (const [a, b] of [[GX0 + 0.1, 2.6], [3.4, GX1 - 0.2]]) k.box(b - a, GH, 0.01, (a + b) / 2, GH / 2, -2.4 - 0.067, 0x9a958b); k.box(0.8, GH - 2.0, 0.01, 3.0, (GH + 2.0) / 2, -2.4 - 0.067, 0x9a958b);   // garage side of it, grubby too
  R(GX0 - 0.15, GZ0 - 0.15, GX1 + 0.05, GZ1 + 0.15, 0.12, GH + 0.06, 0x3a3a3a);                         // the flat roof's deck
  // the mineral felt on it, laid in strips with lap beads, drip trims, a patch, moss and lichen, and a lost tennis ball
  if (late()) await breath(); feltRoof(k, { x0: GX0 - 0.15, x1: GX1 + 0.05, z0: ZB - 0.14, z1: GZ1 + 0.15, y: GH + 0.12, drip: ['x0', 'x1', 'z0', 'z1'], patches: [[3.6, -1.6, 0.5, 0.4], [5.3, -4.3, 0.35, 0.6]], ball: [4.8, -2.7, 0xd8e830], seed: 17 });
  { const gc = new THREE.Mesh(new THREE.PlaneGeometry(GX1 - GX0, -2.4 - GZ0), new THREE.MeshBasicMaterial({ color: 0x8a867c })); gc.rotation.x = Math.PI / 2; gc.position.set((GX0 + GX1) / 2, GH - 0.005, (GZ0 - 2.4) / 2); scene.add(gc); }
  // the doors: the garage's (painted green) and the loo's (old varnish), ledged and braced, hung open in timber frames
  if (late()) await breath(); doorCasing(k, 'z', GX0, -4.2, -3.2, 2.0, -1, { t: 0.2, col: 0xf2f2ee, hinge: 1 });
  ledgedDoor(put(k, 2.11 + 0.439, -4.13, Math.PI), 0.878, 1.908, { col: 0x2e5a3a, side: 1, y0: 0.032, seed: 5 });
  k.blockers.push({ x0: 2.11, x1: 2.99, z0: -4.18, z1: -4.08, y1: 1.94 }, { x0: 2.61, x1: 2.665, z0: -2.35, z1: -1.67, y1: 1.94 });      // (the two doors, open: you can't walk through them. The loo's hangs tight to its frame, so the squad still get by it)
  doorCasing(k, 'x', -2.4, 2.6, 3.4, 2.0, -1, { t: 0.12, col: 0x8a7a62, hinge: -1 });
  if (late()) await breath(); ledgedDoor(put(k, 2.65, -2.35 + 0.339, -Math.PI / 2), 0.678, 1.908, { col: 0x5a4a3a, side: -1, y0: 0.032, worn: 0.6, seed: 9 });
  k.label('GARAGE', 0.6, 0.16, [GX0 - 0.116, 2.2, -3.7], [0, -Math.PI / 2, 0], { bg: '#2e5a3a', fg: '#fff', border: null, size: 44 });
  k.label('BOG', 0.4, 0.16, [3.0, 2.2, -2.476], [0, Math.PI, 0], { bg: '#fff', fg: '#111', border: '#111', size: 44 });
  // ---- the garage outside: pebbledash render (rain streaks under the gutter, algae by the downpipe shoes, splash-back
  // dirt and runs under the sill drawn into it), a brick plinth with its DPC and a bellcast bead over it, rounded
  // corners, fascia + gutter + downpipes, a light, a meter box, air bricks, garden tools, an outside tap, hanging
  // baskets, a crack from the window, moss along the foot ----
  { const DASH = pebbleTex(), BR = brickTex(), OX = GX0 - 0.105, OZ = GZ1 + 0.105, FX = GX0 - 0.1105, FZ = GZ1 + 0.1105, PX = FX - 0.0185, PZ = FZ + 0.0185;
    const dashM = new THREE.MeshLambertMaterial({ map: DASH, vertexColors: true }), brickM = new THREE.MeshLambertMaterial({ map: BR, vertexColors: true });
    DASH.wrapS = DASH.wrapT = BR.wrapS = BR.wrapT = THREE.RepeatWrapping;
    for (let j = 0; j < 96; j++) rnd();      // (the old baskets' flowers' draws, first as they always were, so the level's rnd() runs on as before)
    // (the level's rnd() runs on as before: the old stains' and moss's draws are used for the new ones)
    const streaks = [], mossAt = [];
    for (let i = 0; i < 9; i++) { const z = ZB + 0.3 + rnd() * (GZ1 - ZB - 0.6); if (z > -4.3 && z < -3.1) continue; const len = 0.3 + rnd() * 0.6, w = 0.06 + rnd() * 0.08; rnd(); streaks.push([z, len, w]); }
    for (let i = 0; i < 14; i++) { const h = 0.03 + rnd() * 0.06, d = 0.05 + rnd() * 0.15; rnd(); const z = ZB + rnd() * (GZ1 - ZB); mossAt.push([z, 0.7 + h * 5 + d * 2]); }
    const sideW = weathering({ streaks, top: GH - 0.13, shoes: [ZB + 0.15, -2.6], sills: [[-1.82, 1.28], [-0.98, 1.28]], seed: 3 });
    if (late()) await breath(); tintedSheet(k, dashM, { axis: 'z', c: FX, a0: ZB - 0.1, a1: FZ, y0: 0.25, y1: GH, d: -1, holes: [[-4.2, -3.2, 0, 2.0], [-1.75, -1.05, 1.3, 1.85]], colour: sideW });
    if (late()) await breath(); tintedSheet(k, dashM, { axis: 'x', c: FZ, a0: FX, a1: GX1 - 0.05, y0: 0.25, y1: GH, d: 1, colour: weathering({ streaks: [[3.1, 0.5, 0.1], [4.6, 0.8, 0.12], [5.9, 0.4, 0.08]], top: GH - 0.13, seed: 5 }) });
    tintedSheet(k, brickM, { axis: 'z', c: PX, a0: ZB - 0.1, a1: PZ, y0: 0, y1: 0.235, d: -1, holes: [[-4.2, -3.2, 0, 0.25]], tile: 0.6, step: 0.06, ystep: 0.05, colour: weathering({ shoes: [ZB + 0.15, -2.6], seed: 7 }) });
    tintedSheet(k, brickM, { axis: 'x', c: PZ, a0: PX, a1: GX1 - 0.05, y0: 0, y1: 0.235, d: 1, tile: 0.6, step: 0.06, ystep: 0.05, colour: weathering({ seed: 9 }) });
    for (const z of [-4.2, -3.2]) k.parts.push(sp(bev(0.0185, 0.235, 0.004, 0.001), 0x9a5a44, K_STONE, [PX + 0.00925, 0.1175, z + (z < -4 ? 0.002 : -0.002)], [0, 0, 0], { gloss: 0.08 }));   // (the plinth's returns at the door)
    if (late()) await breath(); dpc(k, 'z', PX, ZB - 0.1, -4.2, 0.16, -1); dpc(k, 'z', PX, -3.2, PZ, 0.16, -1); dpc(k, 'x', PZ, PX, GX1 - 0.05, 0.16, 1);
    bellBead(k, 'z', FX, ZB - 0.1, -4.2, 0.25, -1); bellBead(k, 'z', FX, -3.2, FZ, 0.25, -1); bellBead(k, 'x', FZ, FX - 0.024, GX1 - 0.05, 0.25, 1);
    arris(k, FX, FZ, 0.25, GH); arris(k, FX, ZB - 0.1, 0.25, GH);
    for (const z of [-4.2, -3.2]) arris(k, FX + 0.005, z, 0.03, 2.0, 0xe6e0d4, 0.01);
    k.parts.push(sp(new THREE.CylinderGeometry(0.01, 0.01, 1.0, 10).rotateX(Math.PI / 2), 0xe6e0d4, K_STONE, [FX + 0.005, 2.0, -3.7], [0, 0, 0], { gloss: 0.1 }));
    for (const z of [-1.75, -1.05]) arris(k, FX + 0.005, z, 1.3, 1.85, 0xe6e0d4, 0.01);
    k.parts.push(sp(new THREE.CylinderGeometry(0.01, 0.01, 0.7, 10).rotateX(Math.PI / 2), 0xe6e0d4, K_STONE, [FX + 0.005, 1.85, -1.4], [0, 0, 0], { gloss: 0.1 }));
    crack(k, 'z', FX, [[-1.76, 1.3], [-1.79, 1.21], [-1.77, 1.13], [-1.84, 1.02], [-1.88, 0.93], [-1.86, 0.85], [-1.93, 0.73], [-1.97, 0.63], [-1.96, 0.56]], -1);
    // fascia boards, the gutter and two downpipes
    fasciaBoard(k, 'z', FX, ZB - 0.174, FZ + 0.074, GH + 0.06, -1, 0.074, 0x2a2a2a, ZB - 0.1, FZ);
    fasciaBoard(k, 'x', FZ, FX - 0.044, GX1 + 0.05, GH + 0.06, 1, 0.074, 0x2a2a2a, FX, GX1 - 0.05);
    fasciaBoard(k, 'x', ZB - 0.1, FX - 0.044, 4.05, GH + 0.06, -1, 0.074, 0x2a2a2a, FX, 4.05);      // (not over the shed's roof)
    gutter(k, GX0 - 0.185, GH - 0.08, ZB - 0.15, GZ1 + 0.15);
    for (const z of [ZB + 0.15, -2.6]) downpipe(k, OX - 0.006, z, GH - 0.08, 0x1e1e1e, 0.1);      // (collars, brackets, the offset and the shoe: gardenfit.js)
    // an outside light over the door (with a little glow), a meter box, air bricks, an outside tap
    bulkhead(k, OX - 0.006, 2.25, -3.7); k.lamp(GX0 - 0.21, 2.24, -3.7, 0xfff4d0, 0.03, true);
    meterBox(k, OX - 0.006, 0.75, -5.1);
    if (late()) await breath(); for (const z of [-5.5, -2.9, -0.8]) airBrick(k, OX - 0.024, 0.17, z);      // (in the brick plinth's face)
    outsideTap(k, OX - 0.006, 0.55, -1.35);      // (under the loo window, clear of the pallets)
    // garden tools leant against the wall: a spade, a fork, a rake, a broom
    { const u = { p0: k.parts.length, s0: scene.children.length, z: -5.5 }; units.push(u); gardenTools(k, GX0, [-5.75, -5.55, -5.3]); u.p1 = k.parts.length; u.s1 = scene.children.length; }      k.blockers.push({ x0: GX0 - 0.36, x1: GX0, z0: -5.85, z1: -5.2, y1: 1.2 });      // (one piece, off the stretch line; the tools and the downpipe by them)
    // hanging baskets of trailing plants on brackets either side of the door
    if (late()) await breath(); for (const [i, z] of [-5.75, -2.8].entries()) { if (late()) await breath(); const u = { p0: k.parts.length, s0: scene.children.length, z }; units.push(u); hangingBasket(k, OX - 0.006, 1.9, z, i + 3); u.p1 = k.parts.length; u.s1 = scene.children.length;      // (one piece: the first hangs on the stretch line, and came apart)
      k.blockers.push({ x0: OX - 0.64, x1: OX, z0: z - 0.24, z1: z + 0.24, y1: 1.7 }); }      // (at head height: you walk round them)      // (scrolled brackets, chains, a wire basket, trailing flowers: gardenfit.js)
    // moss along the foot of the plinth (never in the doorway)
    for (const [i, [z, s]] of mossAt.entries()) if (!(z > -4.3 && z < -3.1) && Math.abs(z - (ZB + 0.15)) > 0.12) moss(k, PX - 0.065, 0.006, z, s, i + 1);
  }
  if (late()) await breath(); buildGarage(k, scene, R, rnd);                                                                // workbench + tools, shelving, freezer, Lewy's gym, Ian's fishing gear (garage.js)
  if (late()) await breath(); k.light(4.3, 2.3, -4.0, 0xf0f2e8, 1.6, 5.5);   // a dimmer, grubbier garage (not as dark as the loo)
  // (the shed behind the garage is built after the garden's stretch, where it ends up: gardenfit7.js)
  // the outside toilet: in through the door from the garage; the frosted window on the right-hand wall as you
  // come in, the loo opposite it on the far wall with the old high-level cistern and pull chain, a ladder stood behind it
  { const GRIME = 0x77716a, WZ0 = -1.75, WZ1 = -1.05, TX = GX1 - 0.2 - 0.42, TZ = -1.4;
    const zIn = -2.4 + 0.067, xR = GX1 - 0.213, zF = GZ1 - 0.113;
    const LX0 = GX0 + 0.1, LX1 = GX1 - 0.2, LZ0 = -2.34, LZ1 = GZ1 - 0.1;      // (the loo's four wall faces)
    // damp, grubby painted walls (the old patches' draws place the blooms, so the level's rnd() runs on as before)
    const bloomsP = [], bloomsR = [];
    for (let i = 0; i < 26; i++) { const x = GX0 + 0.3 + rnd() * 3.8; if (x > 2.45 && x < 3.55) continue; const w = 0.1 + rnd() * 0.4, h = 0.05 + rnd() * 0.3, y = 0.1 + rnd() * 2.2; if (w > 0.28) bloomsP.push([x, y, (w + h) * 0.45]); }
    for (let i = 0; i < 14; i++) { const h = 0.05 + rnd() * 0.3, d = 0.1 + rnd() * 0.4, y = 0.1 + rnd() * 2.2, z = -2.3 + rnd() * 1.9; if (d > 0.3) bloomsR.push([z, y, (d + h) * 0.45]); }
    const dw = { base: GRIME, top: GH };
    if (late()) await breath(); for (const [a, b, y0, y1] of [[LX0, 2.6, 0, GH], [3.4, LX1, 0, GH], [2.6, 3.4, 2.0, GH]]) dampSkin(k, 'x', -2.4 + 0.06, a, b, y0, y1, 1, { ...dw, blooms: bloomsP, corners: [LX0, LX1], seed: 1 });
    if (late()) await breath(); for (const [a, b, y0, y1] of [[LZ0, WZ0, 0, GH], [WZ1, LZ1, 0, GH], [WZ0, WZ1, 0, 1.3], [WZ0, WZ1, 1.85, GH]]) dampSkin(k, 'z', LX0, a, b, y0, y1, 1, { ...dw, corners: [LZ0, LZ1], seed: 2, tide: 0.5 });
    if (late()) await breath(); dampSkin(k, 'z', LX1, LZ0, LZ1, 0, GH, -1, { ...dw, blooms: bloomsR, corners: [LZ0, LZ1], seed: 3, tide: 0.55 });
    if (late()) await breath(); dampSkin(k, 'x', LZ1, LX0, LX1, 0, GH, -1, { ...dw, blooms: [[5.2, 0.9, 0.3], [2.9, 1.7, 0.22]], corners: [LX0, LX1], seed: 4, tide: 0.4 });
    if (late()) await breath(); for (const [x, y, w, h] of [[4.1, 0.62, 0.22, 0.12], [5.6, 1.15, 0.16, 0.1], [3.7, 1.95, 0.3, 0.14]]) flake(k, 'x', -2.4 + 0.06, x, y, 1, w, h, GRIME);
    flake(k, 'z', LX1, -0.9, 0.7, -1, 0.26, 0.15, GRIME); flake(k, 'x', LZ1, 3.3, 1.1, -1, 0.2, 0.12, GRIME);
    // the ceiling: joists across under the roof deck, boarded over (the bulb hangs between two)
    if (late()) await breath(); joistCeiling(k, LX0, LX1, LZ0 + 0.005, LZ1 - 0.005, GH, { skip: [4.2] });
    // the frosted window: a painted timber casement with a top opener, its sill outside and window board in, and the
    // frosted glass (you can't see through it either way)
    if (late()) await breath(); windowUnit(k, 'z', GX0, WZ0, WZ1, 1.3, 1.85, { out: -1, t: 0.2, col: 0xd8d0b8, panes: 1, top: 0.2, open: 'top', vent: false, inCol: 0xd8d0b8 });
    { const fw = new THREE.Mesh(new THREE.PlaneGeometry(WZ1 - WZ0, 0.55), new THREE.MeshBasicMaterial({ map: frostedTex(), color: 0xc8d0c8, side: THREE.DoubleSide, transparent: true, opacity: 0.94, depthWrite: false })); fw.position.set(GX0 - 0.036, 1.575, (WZ0 + WZ1) / 2); fw.rotation.y = Math.PI / 2; scene.add(fw); }
    // the loo itself, against the far wall, facing the window: yellowed bowl, wooden seat (lid up)
    looPan(k, TX, TZ, Math.PI / 2);                                                                     // (pedestal, bowl, water, seat, the lid up, hinges: gardenfit.js)
    // high-level cistern on its bearers, the long flush pipe down to the bowl, the lever and the pull chain
    const WX = xR - 0.1;
    if (late()) await breath(); cistern(k, WX, 2.22, TZ, Math.PI / 2);
    cisternWorks(k, { wx: LX1 - 0.004, cx: WX, cz: TZ, cy: 2.1, pan: [TX + 0.225, 0.385, TZ], chainZ: TZ - 0.29, chainBottom: 1.42, pipeX: WX + 0.04 });
    // the ladder stood up behind the loo, against the far wall
    { const LZ = TZ - 0.6;      // to the left of the loo as you face it, leaning on the far wall
      ladder(k, xR - 0.18 + 1.2 * Math.sin(0.12), LZ, 0, 2.45, 0.38, -0.12); k.blockers.push({ x0: xR - 0.1, x1: xR + 0.2, z0: LZ - 0.21, z1: LZ + 0.21, y1: 2.0 }); }      // (aluminium stiles and rungs: gardenfit.js)
    // bits and bobs: loo rolls, a bucket, a broom, a cobweb, the sign
    for (let i = 0; i < 2; i++) looRoll(k, xR - 0.12, i * 0.1, -0.55, i * 0.7);
    looRoll(k, 5.3, 0, -0.75, 0.3, true);
    if (late()) await breath(); mopBucket(k, 2.5, -0.6); broom(k, 2.31, -0.6, Math.PI / 2 + 0.2, 0.15);
    cobweb(k, xR - 0.006, GH - 0.2, zF - 0.006, 0.42, -1);
    k.label('', 0.62, 0.62, [4.7, 1.5, zIn + 0.012], [0, 0, 0], { tex: harrySignTex() });               // the Harry incident
    k.label('PLEASE DON\'T, RONNIE', 0.5, 0.18, [4.4, 1.6, zF - 0.008], [0, Math.PI, 0], { bg: '#e8e0c8', fg: '#8a1a1a', border: '#8a1a1a', size: 40 });
    bareBulb(k, 4.2, GH - 0.017, -1.35, 0.22); k.lamp(4.2, GH - 0.358, -1.35, 0xffd890, 0.035);   // bare bulb
  }

  // ======================================================== THE CABIN (x -4.5..5, z -16.2..-11)
  const CX0 = -4.5, CX1 = 5.0, CZ0 = -16.2, CZ1 = -11, CH = 2.4, PART = -0.7;
  const DARK = pineBoards('#b8682e');                                           // honey-orange tongue-and-groove pine, like the real cabin (gardenfit8)
  { const fl = k.floor(CX0, CZ0, CX1, CZ1, DARK, 0.008, 1.0);                                        // the floor: the same pine, a shade deeper (the walls' picture: no more memory)
    fl.material.map.repeat.set((CX1 - CX0) / BOARD_U, (CZ1 - CZ0) / BOARD_V); fl.material.color.setRGB(0.9, 0.86, 0.9); }
  // a grey concrete plinth all round the bottom, sticking out a touch
  const WINS = [[-3.05, -2.0], [0.85, 1.55], [3.85, 4.55]];      // the front's windows (spare room; the lounge's either side of the doors), all sill 1.05, head 1.9
  wallRun('x', CZ1, CX0, CX1, CH, [...WINS.map(([a, b]) => [a, b, 1.05, 1.9]), [1.9, 3.5, 0, 2.05]], { tex: CLAD, inTex: DARK, inColor: 0xb8682e, inSign: -1, t: 0.14 });   // windows, double doors (lounge)
  wallRun('x', CZ0, CX0, CX1, CH, [], { tex: CLAD, inTex: DARK, inColor: 0xb8682e, inSign: 1, t: 0.14 });
  wallRun('z', CX0, CZ0, CZ1, CH, [[-14.6, -13.2, 0.9, 1.9]], { tex: CLAD, inTex: DARK, inColor: 0xb8682e, inSign: 1, t: 0.14 });
  wallRun('z', CX1, CZ0, CZ1, CH, [], { tex: CLAD, inTex: DARK, inColor: 0xb8682e, inSign: -1, t: 0.14 });
  wallRun('z', PART, CZ0 + 0.081, CZ1 - 0.081, CH, [[-13.0, -12.1, 0, 2.0]], { tex: DARK, t: 0.1 });               // spare room | lounge (dark boards)
  if (late()) await breath(); glaze('z', CX0, -14.6, -13.2, 0.9, 1.9, 0x3a2a1a, { t: 0.14, top: 0.35 });
  const STUDS = [-15.6, -14.95, -13.05, -12.2, -11.4];
  if (late()) await breath(); cabinShell(k, { X0: CX0, X1: CX1, Z0: CZ0, Z1: CZ1, H: CH, PART, pd0: -13.0, pd1: -12.1, d0: 1.9, d1: 3.5, studs: STUDS,
    clear: [Object.assign([1.84, 3.56], { axis: 'x', c: CZ1 + 0.07 })],
    skipBack: [Object.assign([-3.9, -1.1], { axis: 'x', c: CZ0 + 0.081 })] });      // (plinth, corner boards, drip board, skirting, the door bar: gardenfit4.js)
  // --- the front, as in the photo ---
  const FZ = CZ1 + 0.075, HONEY = 0xb8682a, DKFR = 0x4a2614;
  // the windows: dark-stained frames, two panes (top and bottom), a sill; white lace nets behind the spare room's
  if (late()) await breath(); for (const [a, b] of WINS) glaze('x', CZ1, a, b, 1.05, 1.9, DKFR, { out: 1, t: 0.14, panes: 1, top: 0.425, open: 'none' });
  if (late()) await breath(); { const lace = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.82), new THREE.MeshLambertMaterial({ map: laceTex(), transparent: true, side: THREE.DoubleSide }));
    lace.position.set(-2.525, 1.47, CZ1 - 0.045); scene.add(lace); }
  for (const [a, b] of WINS) cabinWindow(k, CZ1 + 0.07, a, b, 1.05, 1.9, 1, a < 0 ? 0.12 : null);      // (trim boards, drip cap, the spare room's net wire)
  // the double doors, swung open square to the front (the windows either side stay clear): honey-varnished, four panes up top, a panel below
  if (late()) await breath(); { const { lw, zp, panes } = cabinDoors(k, { Z1: CZ1, d0: 1.9, d1: 3.5, dh: 2.05, col: HONEY, open: Math.PI / 2 }); scene.add(new THREE.Mesh(panes, glassMat));      // (frame, stops, oak sill, glazed leaves with their panes, panels, hinges and handles: gardenfit4.js)
    for (const [x0, x1] of [[1.85, 1.902], [3.498, 3.55]]) k.blockers.push({ x0, x1, z0: zp, z1: zp + lw + 0.01, y1: 1.975, pad: 0.15 }); }      // (the leaves stop you and food; slim margins keep the doorway open)
  // white curtains tied back inside the doorway, a doormat
  if (late()) await breath(); cabinCurtains(k, scene, 'x', CZ1 - 0.081, 1.9, 3.5, -1, floralTex(), { top: 2.1, ty: 1.0 });      // cream floral curtains, pleated, tied back
  doormat(k, 2.7, CZ1 - 0.6, 1.1, 0.6, 0, 0x9a8a70);
  // paving slabs on the grass just outside the doors
  { const unit = { p0: k.parts.length, s0: scene.children.length, z: CZ1 }; units.push(unit);      // (moves with the cabin: the second row sits on the stretch line)
    for (const [i, [x, z]] of [[2.25, 0.41], [3.15, 0.41], [2.25, 0.978], [3.15, 0.978], [4.05, 0.41]].entries()) { pavingSlab(k, x, CZ1 + z, 0.6, 0.56, [0xc4bfb4, 0xb8b3a8, 0xcac5ba][Math.floor(rnd() * 3)], i + 1);
      k.colliders.push({ min: new THREE.Vector3(x - 0.3, 0, CZ1 + z - 0.28), max: new THREE.Vector3(x + 0.3, 0.04, CZ1 + z + 0.28) }); }
    unit.p1 = k.parts.length; unit.s1 = scene.children.length; }
  // black security light up under the eaves, right of the doors
  if (late()) await breath(); floodlight(k, 'x', CZ1 + 0.07, 4.8, 1.95, 1);      // (between the right-hand window and the corner)
  // a trellis panel and a terracotta pot at the left corner
  // (a diamond lattice fence filling the whole gap between the cabin and the left fence, on two posts)
  if (late()) await breath(); lattice(k, B.x0 + 0.07, CX0 - 0.07, 0.15, 1.55, CZ1 + 0.25, { bases: [0.06, 0] });      // (posts with caps, a frame, two layers of laths, nails: gardenfit4.js)
  flowerPot(k, CX0 - 0.3, CZ1 + 0.55, 1.0, 0xb05a32); potSoil(k, CX0 - 0.3, 0.268, CZ1 + 0.55, 0.15); spikyPlant(k, CX0 - 0.3, 0.275, CZ1 + 0.55, 0.9);
  k.blockers.push({ x0: CX0 - 0.48, x1: CX0 - 0.12, z0: CZ1 + 0.37, z1: CZ1 + 0.73, y1: 0.75 });      // (the pot and its spiky plant: you walk round them)
  // inside, the ceiling follows the roof: two sloping boarded halves up to the ridge, dark wood gable ends,
  // and the partition carried up to the slope; a ridge beam and two cross ties
  { const mid = (CX0 + CX1) / 2, hw = (CX1 - CX0) / 2, RISE = 0.85, ang = Math.atan2(RISE, hw), sl = Math.hypot(hw, RISE) + 0.04, D = CZ1 - CZ0;
    const wood = (rx, ry) => { const t = DARK.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); };      // (DARK: the boards' picture covers BOARD_U x BOARD_V)
    for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(sl, D); g.rotateX(Math.PI / 2); g.rotateZ(-s * ang);
      const m = new THREE.Mesh(g, wood(sl / BOARD_U, D / BOARD_V)); m.position.set(mid + s * hw / 2, CH + RISE / 2 - 0.09, (CZ0 + CZ1) / 2); scene.add(m); }
    const gab = new THREE.Shape([new THREE.Vector2(-hw, 0), new THREE.Vector2(hw, 0), new THREE.Vector2(0, RISE - 0.08)]);
    for (const z of [CZ1 - 0.075, CZ0 + 0.075]) { const g = new THREE.ShapeGeometry(gab), uv = g.attributes.uv, pa = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (pa.getX(i) + mid) / BOARD_U, (pa.getY(i) + CH) / BOARD_V);      // (the wall's boards carried on up)
      const m = new THREE.Mesh(g, wood(1, 1)); m.position.set(mid, CH, z); scene.add(m); }
    const pTop = CH + (RISE - 0.08) * (1 - Math.abs(PART - mid) / hw);
    k.texBox(0.1, pTop - CH, D - 0.14, PART, (CH + pTop) / 2, (CZ0 + CZ1) / 2, DARK, { tile: 1.2 });
    if (late()) await breath(); cabinCeiling(k, { X0: CX0, X1: CX1, Z0: CZ0, Z1: CZ1, PART, f: 0.081, ridgeY: CH + RISE - 0.09 - 0.016, plateY: 2.28, ties: [CZ0 + 1.6, CZ1 - 1.6] });   // wall plates, ties, the ridge beam (gardenfit4.js)
    boardUVs(k.texMeshes, DARK); boardUVs(k.texMeshes, CLAD);      // (the boards run on unbroken past the windows and the doors, inside and out: gardenfit8)
  }
  // the roof: a low triangle, ridge running front to back, gable end on the front with scalloped
  // bargeboards, a pointed finial at the top and a trim board down the middle
  { const mid = (CX0 + CX1) / 2, half = (CX1 - CX0) / 2 + 0.3, RISE = 0.85, ang = Math.atan2(RISE, (CX1 - CX0) / 2), sl = half / Math.cos(ang), L = CZ1 - CZ0 + 0.5;
    for (const s of [-1, 1]) k.box(sl, 0.07, L, mid + s * half / 2, CH + RISE / 2 + 0.05, (CZ0 + CZ1) / 2, 0x3a3634, { rot: [0, 0, -s * ang] });
    const gab = new THREE.Shape([new THREE.Vector2(-(CX1 - CX0) / 2, 0), new THREE.Vector2((CX1 - CX0) / 2, 0), new THREE.Vector2(0, RISE)]);
    for (const z of [CZ1 + 0.07, CZ0 - 0.07]) { const t = CLAD.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set((CX1 - CX0) / BOARD_U, RISE / BOARD_V);
      const gm = new THREE.Mesh(new THREE.ShapeGeometry(gab), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
      const uv = gm.geometry.attributes.uv, pa = gm.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pa.getX(i) + (CX1 - CX0) / 2) / (CX1 - CX0), pa.getY(i) / RISE);
      gm.position.set(mid, CH, z); scene.add(gm); }
    if (late()) await breath(); cabinRoof(k, { mid, half, RISE, CH, ang, sl, L, zc: (CZ0 + CZ1) / 2, front: CZ1 + 0.24 });      // felt laps, ridge capping, drip trim, bargeboards, finial, fascia (gardenfit4.js)
  }
  k.light(-2.6, 2.6, -13.6, 0xfff0d8, 3.5, 7); k.light(1.2, 2.8, -14.6, 0xfff0d8, 4, 8); k.light(3.6, 2.8, -12.4, 0xfff0d8, 3.5, 7);   // warm and cosy, but you can see
  k.lamp(-2.6, 2.3, -13.6, 0xfff0d0, 0.1); k.lamp(2.2, 2.3, -13.6, 0xfff0d0, 0.1);
  // spare room: the table, the big cupboard along the back
  if (late()) await breath(); table(k, -2.6, -12.9, 1.4, 0.8, { chairs: 1, top: 0x8a6a42, legs: 0x4a3420, chairColor: 0x4a3420, spots: 2 });
  if (late()) await breath(); cabinet(k, { x: -2.5, z: CZ0 + 0.39, ry: Math.PI, w: 2.8, d: 0.62, h: 2.1, col: 0xc8a878, rows: [[0.3, 4, 'drawer'], [0, 4, 'door']], handle: 'bar', knobCol: 0x2a2a2a, cornice: 0xa88858 });
  // the dartboard cabinet on the partition (lounge side): red cabinet, doors open flat either side
  // with chalkboards inside for the scores; the oche is the yellow line on the floor
  const DB = { x: PART + 0.11, y: 1.73, z: -14.0 }, CAB = 0x8a1a1a, wx = PART + 0.05;
  // the TV wall, from the photo: vertical framing posts, a plywood board with a double socket at the top, the telly on it,
  // and the consumer unit (fuse box) up in the front corner with its cable running down
  if (late()) await breath(); tvWall(k, { fx: CX1 - 0.081, studs: STUDS, H: 2.17, board: { z: DB.z, y: 1.6, w: 1.75, h: 1.0 }, socket: { z: DB.z - 0.66, y: 2.04 }, cu: { z: -11.4, y: 2.0 } });      // (studs, noggins, plywood, socket, consumer unit, spur, cable: gardenfit4.js)
  if (late()) await breath(); tv(k, scene, { x: CX1 - 0.135, y: 1.6, z: DB.z, ry: Math.PI / 2, w: 1.3, wall: true });                       // the telly on the board, opposite the dartboard
  dartCabinet(k, { fx: wx, y: DB.y, z: DB.z, col: CAB, oche: { x: DB.x + 2.37, z: -14.0, L: 1.0 } });      // (carcass, moulded edges, doors with framed chalkboards and trays, hinges, the raised oche: gardenfit4.js)
  const chalkL = chalkCanvas(), chalkR = chalkCanvas();
  for (const [s, ch] of [[1, chalkL], [-1, chalkR]]) {                                               // doors: +z is the thrower's left
    const dz = DB.z + s * (0.33 + 0.16);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.54), new THREE.MeshBasicMaterial({ map: ch.tex, color: 0xdddddd }));
    m.rotation.y = Math.PI / 2; m.position.set(wx + 0.032, DB.y, dz); scene.add(m);
  }
  { const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.229, 0.229, 0.04, 48), new THREE.MeshLambertMaterial({ color: 0x151515 }));
    ring.rotation.z = Math.PI / 2; ring.position.set(DB.x - 0.021, DB.y, DB.z); scene.add(ring);
    if (late()) await breath(); const face = new THREE.Mesh(new THREE.CircleGeometry(0.225, 64), new THREE.MeshLambertMaterial({ map: dartboardTex() }));
    face.rotation.y = Math.PI / 2; face.position.set(DB.x, DB.y, DB.z); scene.add(face); }
  k.lamp(DB.x + 0.25, 2.2, DB.z, 0xfff2d0, 0.05); k.pool(DB.x + 0.02, 0, DB.z, 0.9, 0xffe0a0);
  k.label('THE CABIN OPEN — 501', 0.6, 0.1, [wx + 0.11, DB.y + 0.4, DB.z], [0, Math.PI / 2, 0], { bg: '#8a1a1a', fg: '#ffd400', border: null, size: 40 });
  table(k, DB.x + 2.75, -14.85, 0.5, 0.5, { round: true, h: 1.0, chairs: 0, spots: 0, top: 0x2a2a2a, legs: 0x9a9a9a });   // where the darts wait
  const DART_STAND = [-0.1, 0, 0.1].map(dz => new THREE.Vector3(DB.x + 2.75 + dz * 0.5, 1.06, -14.85 + dz));
  // lounge: sofa along the back, round table, armchair, seats
  if (late()) await breath(); sofa(k, { x: 1.7, z: CZ0 + 0.52, len: 3.0, depth: 0.86, ry: Math.PI, color: 0x3a3a4a, seats: 3, pillows: 2, throwCol: 0x6a2a2a });
  k.spawns.push(new THREE.Vector3(1.7, 0.62, CZ0 + 0.65));
  if (late()) await breath(); table(k, 4.3, -15.2, 0.9, 0.9, { round: true, chairs: 0, top: 0x6a4a2a, legs: 0x3a2a1a, spots: 1 });
  if (late()) await breath(); sofa(k, { x: 4.25, z: -12.4, len: 0.95, depth: 0.9, ry: Math.PI / 2, color: 0xddd0b4, seats: 1, pillows: 0 });   // the big cream puffy armchair, facing the sofa
  // the seats all turn in to face the room (a chair faces -z at ry 0, so face (tx, tz) with atan2(-dx, -dz))
  if (late()) await breath(); { const face = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z)); [[0.05, -12.6, 0x5a4a8a, 0x6a5a9a], [0.6, -11.7, 0x2a2a2a, 0x4a4a4a]].forEach(([x, z, c, sc]) => k.chair(x, z, face(x, z, 2.2, -13.4), c, sc));
    barStool(k, 4.3, -14.1); k.blockers.push({ x0: 4.1, x1: 4.5, z0: -14.3, z1: -13.9, y1: 0.65 }); }   // the purple chair and a black stool
  { const G = 0xc8c6c0, x0 = 1.6, x1 = 3.0, z0 = -12.95, z1 = -12.35;
    coffeeTable(k, { x0, x1, z0, z1, col: G });                                                                                       // (top, end panels on feet, shelf, a drinks ring)
    lightboxCase(k, 2.1, 0.44, -12.62); var LIGHTBOX = makeLightbox(k.label('', 0.31, 0.21, [2.1, 0.56, -12.594], [0, 0, 0], { tex: new THREE.CanvasTexture(document.createElement('canvas')) }));   // the lightbox sign (you can change what it says)
    if (late()) await breath(); phone(k, 2.55, 0.44, -12.7, 0.3, true); phone(k, 2.75, 0.44, -12.7, -0.2, false);                                                 // phones
    cardMachine(k, 1.8, 0.44, -12.55, 0.3);                                                                                           // a card machine
    sweetBowl(k, 1.78, 0.44, -12.82);                                                                                                 // a bowl of marshmallows
    k.spawns.push(new THREE.Vector3(2.4, 0.5, -12.5)); }
  if (late()) await breath(); k.floor(0.9, -14.8, 3.4, -13.0, fluffTex(), 0.014, 0.35); rugEdge(k, 0.9, -14.8, 3.4, -13.0);                  // the grey fluffy rug (its soft edge and tufts)
  // the mess: cans, bottles, pizza boxes, crisp packets everywhere
  // (detailed, instanced: see clutter.js. Thinned out: a piece left out still draws its numbers, so everything after lands where it did)
  // Strewn pieces never land in one already there (a can half into a pizza box): each one's footprint on the floor (its own
  // x and z half sizes, how far its middle sits off along z: an open box's lid stands up behind it), checked against
  // those at the same height; one that would is left out (its numbers still drawn)
  const FOOT = { can: [0.034, 0.034, 0], canCrushed: [0.04, 0.04, 0], canLying: [0.086, 0.034, 0], bottle: [0.033, 0.033, 0], bottleLying: [0.126, 0.033, 0],
    crisps: [0.08, 0.112, 0], pizza: [0.21, 0.218, 0.016], pizzaOpen: [0.21, 0.27, -0.07] };
  const placed = [], area = (x0, x1, z0, z1, y) => placed.push({ y, ux: [1, 0], uz: [0, 1], hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 });
  const apart = (A, B) => [A.ux, A.uz, B.ux, B.uz].some(([ax, az]) => Math.abs((B.cx - A.cx) * ax + (B.cz - A.cz) * az) >
    A.hx * Math.abs(A.ux[0] * ax + A.ux[1] * az) + A.hz * Math.abs(A.uz[0] * ax + A.uz[1] * az) + B.hx * Math.abs(B.ux[0] * ax + B.ux[1] * az) + B.hz * Math.abs(B.uz[0] * ax + B.uz[1] * az));
  let quiet = false, avoid = false;
  const add = (kind, x, y, z, yaw = 0, v = 0) => { if (quiet) return; const [hx, hz, oz] = FOOT[kind], c = Math.cos(yaw), s = Math.sin(yaw), r = { y, ux: [c, -s], uz: [s, c], hx, hz, cx: x + s * oz, cz: z + c * oz };
    if (avoid && placed.some(q => Math.abs(q.y - y) < 0.1 && !apart(q, r))) return;
    placed.push(r); clutter.add(kind, x, y, z, yaw, v); };
  const can = (x, y, z) => add(rnd() < 0.15 ? 'canCrushed' : 'can', x, y, z, rnd() * 6.28, Math.floor(rnd() * 5));
  const lyingCan = (x, y, z) => add(rnd() < 0.3 ? 'canCrushed' : 'canLying', x, y, z, rnd() * 6.28, Math.floor(rnd() * 5));
  const bottle = (x, y, z, lying = false) => add(lying ? 'bottleLying' : 'bottle', x, y, z, rnd() * 6.28, Math.floor(rnd() * 2));
  if (late()) await breath(); const pizza = (x, y, z, r, open = rnd() < 0.45) => add(open ? 'pizzaOpen' : 'pizza', x, y, z, r, 0);
  const crisps = (x, y, z) => add('crisps', x, y, z, rnd() * 6.28, Math.floor(rnd() * 4));
  // the bin bags: one stuffed in the lounge's front corner by the partition (clear of the way in from the doors: the squad
  // walk round the coffee table along the front wall), one in the spare room's corner (gardenfit8.js)
  { const geos = [];
    if (late()) await breath(); for (const b of [rubbishBag(k, -0.3, -11.4, { y: 0.008, s: 1, yaw: 0.4, seed: 5, lean: [-0.014, 0.016], snap: { x0: PART + 0.05, z1: CZ1 - 0.081 }, out: geos }),
      rubbishBag(k, -4.1, -15.8, { y: 0.008, s: 0.8, yaw: 0.2, seed: 3, lean: [-0.015, -0.012], snap: { x0: CX0 + 0.081, z0: CZ0 + 0.081 }, out: geos })]) k.blockers.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y1: 0.008 + b.h });
    if (late()) await breath(); rubbishBags(scene, geos); }
  // floor litter: not inside anything, not on the way in from the doors or the partition's doorway; fewer out in the open
  // than kicked against the walls and furniture; on the rug, on top of its pile
  const CLEAR = [[1.85, 3.55, -12.4, -10.9], [-1.55, -0.6, -13.15, -11.95], [1.7, 1.86, -14.55, -13.45], [3.95, 4.6, -11.7, -11.2]], RUG = [0.9, 3.4, -14.8, -13.0];
  const inR = (x, z, [a, b, c, d], m = 0) => x > a - m && x < b + m && z > c - m && z < d + m;
  const keep = (x, z, x0, z0, x1, z1) => { if (CLEAR.some(r => inR(x, z, r))) return false;
    if (k.blockers.some(b => (b.y1 ?? 1) > 0.05 && inR(x, z, [b.x0, b.x1, b.z0, b.z1], 0.05))) return false;
    const h = ((Math.sin(x * 127.1 + z * 311.7) * 43758.5453) % 1 + 1) % 1, edge = Math.min(x - x0, x1 - x, z - z0, z1 - z);
    return h < (edge < 0.3 ? 0.9 : 0.7); };
  const strewn = (x0, z0, x1, z1, n, y = 0.01, thin = false) => { for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), t = rnd();
    quiet = thin && !keep(x, z, x0, z0, x1, z1); avoid = true; const yy = thin && inR(x, z, RUG) ? 0.016 : y;
    if (t < 0.45) lyingCan(x, yy, z); else if (t < 0.65) can(x, yy, z); else if (t < 0.8) crisps(x, yy, z); else if (t < 0.9) bottle(x, yy, z, y < 0.1 && rnd() < 0.5); else pizza(x, yy, z, rnd() * 3);
    quiet = avoid = false; } };
  area(3.91, 4.54, -11.79, -11.71, 0.01); area(-4.25, -3.5, -14.65, -13.9, 0.02);      // (kept clear for the row of cans by the crates and the tower of pizza boxes, put down later)
  strewn(-0.5, -15.2, 4.8, -11.3, 80, 0.01, true);                    // lounge floor: still a mess
  strewn(2.4, -12.9, 2.95, -12.85, 2, 0.44);                          // coffee table (on its top)
  strewn(3.95, -15.55, 4.65, -14.85, 4, 0.76);                       // round table
  strewn(-3.25, -13.2, -1.95, -12.6, 5, 0.76);                       // spare room table
  strewn(-4.3, -14.8, -0.9, -11.3, 34, 0.01, true);                  // spare room floor
  for (const [x, y, z] of [[0.68, 0.49, -15.42], [2.72, 0.481, -15.42]]) pizza(x, y, z, rnd());      // (on the sofa's seat, clear of its arms: one on the throw, one on a cushion's crown)
  for (let i = 0; i < 6; i++) bottle(-0.58 + i * 0.12, 0.01, -15.95);    // a row of empties along the back wall, behind the bin
  if (late()) await breath(); pedalBin(k, -0.42, -15.6); k.blockers.push({ x0: -0.58, x1: -0.26, z0: -15.77, z1: -15.43, y1: 0.55 }); for (let i = 0; i < 4; i++) lyingCan(-0.42 + (i % 2) * 0.04, 0.6 + i * 0.066, -15.6);   // the bin, overflowing
  // even more: cans on the sofa and the armchair, a can pyramid on the coffee table, crates, empties on the window sill
  if (late()) await breath(); strewn(1.06, -15.62, 2.56, -15.36, 7, 0.465); strewn(3.85, -12.75, 4.4, -12.05, 3, 0.45);      // (the sofa's: on the seat cushions, clear of the throw, the pillows and the back cushions)

  if (late()) await breath(); for (let i = 0; i < 3; i++) { if (late()) await breath(); crate(k, 4.275, -11.45, i * 0.26, [0xd32f2f, 0x2e7d32, 0x1e5aa8][i], { cells: i === 2 ? [3, 2] : null }); } k.blockers.push({ x0: 4.0, x1: 4.55, z0: -11.65, z1: -11.25, y1: 0.78 });   // beer crates stacked by the door
  for (let i = 0; i < 6; i++) bottle(4.0 + 0.0917 + (i % 3) * 0.1833, 0.532, -11.55 + Math.floor(i / 3) * 0.2);
  for (let i = 0; i < 5; i++) can(-2.92 + i * 0.2, 1.073, -11.082);                  // a row of empties along the spare room's window board (on it, clear of the net)
  for (let i = 0; i < 12; i++) rnd();      // (the four cans that stood in the wall there: their draws kept, so everything after lands where it did)
  for (let i = 0; i < 6; i++) can(3.95 + i * 0.11, 0.01, -11.75);                    // (and a row on the floor by the crates)
  for (let i = 0; i < 5; i++) { const x = -3.9 + (i % 2) * 0.05, y = 0.02 + i * 0.045, z = -14.3 + (i % 2) * 0.04, open = rnd() < 0.45; pizza(x, y, z, i * 0.3, NEW_ON ? i === 4 : open); }      // a tower of pizza boxes (new models: shut ones, the top one open, so no lid goes through a box)
  // mess in the garage too
  strewn(2.6, -4.3, 3.5, -2.6, 3); can(5.4, 0.92, -5.35); lyingCan(6.2, 0.91, -5.3);

  // ======================================================== SUMMER DETAILS
  const FLOWERS = [0xff4f7b, 0xffd400, 0xffffff, 0x9a4aff, 0xff7a1a, 0xff2a2a, 0x4a8aff, 0xffa0d0];
  const LEAF = [0x3f8a2e, 0x4a9a34, 0x356a26, 0x5aa83a];
  const bloom = (x, z, h) => { const ci = Math.floor(rnd() * FLOWERS.length), s = 0.035 + rnd() * 0.02; flower(k, x, z, h, FLOWERS[ci], { kind: ci % 3, size: s + 0.012, seed: ci + Math.round(x * 7) }); };      // (daisies, tulips, geraniums: gardenfit5.js)
  const bush = (x, z, r) => leafyBall(k, x, r * 0.85, z, r * 1.05, { n: 16, r: r * 0.42 });      // (leaf cards round a dark core: outdoor.js)
  const bed = (x0, z0, x1, z1, n) => {
    R(x0, z0, x1, z1, 0.06, 0.03, 0x4a3020); soilTop(k, x0, z0, x1, z1, { edges: ['x0', 'z0', 'z1'], seed: 7 });      // dark soil: clods, bark, flints, edging boards
    for (let i = 0; i < n; i++) { const x = x0 + 0.08 + rnd() * (x1 - x0 - 0.16), z = z0 + 0.08 + rnd() * (z1 - z0 - 0.16); if (i % 4 === 0) bush(x, z, 0.16 + rnd() * 0.12); else bloom(x, z, 0.25 + rnd() * 0.4); }
  };
  // the left fence: shrubs, climbers and flowers growing up it the whole way along, never more than a foot out
  if (late()) await breath(); for (const [j, [z0, z1]] of [[-16.35, -2.95], [-1.85, 1.3]].entries()) { if (late()) await breath(); R(B.x0 + 0.04, z0, B.x0 + 0.3, z1, 0.06, 0.03, 0x4a3020); soilTop(k, B.x0 + 0.04, z0, B.x0 + 0.3, z1, { seed: 11 + j, clods: Math.round((z1 - z0) * 6), chips: Math.round((z1 - z0) * 4) }); }   // narrow strip of soil (the plants are leaf foliage, added at the end)
  // halfway down, where the line crosses the lawn: a trellis on the fence, a grey post, a scroll bracket
  // with a solar lantern and a hanging basket, clematis and roses climbing all over it
  { const PZ = -6.6, TZ0 = -8.5, GREY = 0x8c8c82, IRON = 0x1a1a1a, px = B.x0 + 0.1;
    // two grey concrete posts (the slotted kind, weathered, lichen on the tops) and a painted trellis panel between them,
    // stood just off the fence: a frame and square laths, uprights one face and rails the other
    const post = (x, z, ax = 'z') => { if (ax === 'z') concretePost(k, 'z', x, z, { col: GREY, seed: x * 3 + z, side: 1 }); else concretePost(k, 'x', z, x, { col: GREY, seed: x * 3 + z, side: 1 }); k.blockers.push({ x0: x - 0.05, x1: x + 0.05, z0: z - 0.05, z1: z + 0.05, y1: 2.35 }); };
    if (late()) await breath(); post(px, PZ); post(px, TZ0); k.colliders.push({ min: new THREE.Vector3(px - 0.05, 0, PZ - 0.05), max: new THREE.Vector3(px + 0.05, 2.35, PZ + 0.05) });
    if (late()) await breath(); trellisPanel(k, 'z', px, TZ0 + 0.022, PZ - 0.022, 0.58, 2.3, { col: 0x9a9a8e, seed: 4 });
    // a second trellis panel off the same post, out along the edging line across the lawn (climbers on both sides)
    { const X1 = px + 1.9;
      post(X1, PZ, 'x'); k.colliders.push({ min: new THREE.Vector3(X1 - 0.05, 0, PZ - 0.05), max: new THREE.Vector3(X1 + 0.05, 2.35, PZ + 0.05) });
      trellisPanel(k, 'x', PZ, px + 0.05, X1 - 0.022, 0.58, 2.3, { col: 0x9a9a8e, seed: 5 });
      k.blockers.push({ x0: px, x1: X1, z0: PZ - 0.04, z1: PZ + 0.04, y1: 2.3 });   // you can't walk through it
      for (let i = 0; i < 8; i++) k.box(0.3 + rnd() * 0.3, 0.01, 0.01, px + 0.2 + rnd() * 1.5, 2.3 + rnd() * 0.35, PZ, 0x6a5a3a, { rot: [0, 0, 0.6 + rnd()] });   // twiggy bits over the top
    }
    // the scroll bracket off the post, toward the house: its wall plate screwed to the post, the flat-bar arm with a
    // curl at the end and the scroll under it, the solar lantern and the basket hung off it on S-hooks
    scrollBracket(k, px + 0.05, 2.12, PZ, { reach: 0.5, col: IRON, hooks: [0.22, 0.45] });
    solarLantern(k, px + 0.06, 2.047, PZ + 0.22);
    k.lamp(px + 0.06, 1.88, PZ + 0.22, 0xfff6e0, 0.03, false);
    // the hanging basket on the end of the bracket: chains up to a ring on the hook, a wire frame, the moss liner, a
    // spill of flowers
    const bz = PZ + 0.45, bx = px + 0.12;
    if (late()) await breath(); basketFrame(k, bx, 1.66, bz, 0.16, [px + 0.06, 2.033, bz]);
    k.blockers.push({ x0: bx - 0.2, x1: bx + 0.2, z0: bz - 0.2, z1: bz + 0.2, y1: 1.85 });      // (at head height, trailing to your chin: you walk round it)
    k.parts.push(part(new THREE.SphereGeometry(0.16, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x8a7a5a, [bx, 1.66, bz]));
    for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = rnd() * 0.17, y = 1.66 + rnd() * 0.12 - (r > 0.12 ? rnd() * 0.25 : 0);
      k.parts.push(part(sph(0.028 + rnd() * 0.02, 5, 4), i % 3 === 0 ? LEAF[i % 4] : [0xe86a90, 0xfff6b0, 0xffffff, 0x4a6aff, 0xffd400][i % 5], [bx + Math.cos(a) * r * 0.8, y, bz + Math.sin(a) * r]));
      if (y < 1.62) k.parts.push(part(rodG([bx + Math.cos(a) * 0.158, 1.655, bz + Math.sin(a) * 0.158], [bx + Math.cos(a) * r * 0.8, y + 0.02, bz + Math.sin(a) * r], 0.004, 5), LEAF[i % 4])); }      // (the trailers hang on their stems)
    for (let i = 0; i < 18; i++) k.box(0.01, 0.01, 0.3 + rnd() * 0.3, px, 2.3 + rnd() * 0.35, TZ0 + rnd() * 2, 0x6a5a3a, { rot: [0.6 + rnd(), 0, 0] });   // bare twiggy bits poking over the top
  }
  if (late()) await breath(); bed(6.0, -10.9, B.x1 - 0.05, -8.6, 18);                                              // behind the garage
  // the blue outdoor table tennis table on the lawn (Ronnie's end is the house... no: the left, -x)
  const TT = { x: -2.2, z: -7.4, y: 0.76 }, TL = 2.74, TW = 1.525;
  { const top = TT.y;
    if (late()) await breath(); pingPongTable(k, TT.x, TT.z, top, TL, TW);      // (top, lines, edge band, undercarriage, wheels, net: gardenfit.js)
    if (late()) await breath(); k.colliders.push({ min: new THREE.Vector3(TT.x - TL / 2, top - 0.03, TT.z - TW / 2), max: new THREE.Vector3(TT.x + TL / 2, top, TT.z + TW / 2) }); k.blockers.push({ x0: TT.x - TL / 2, x1: TT.x + TL / 2, z0: TT.z - TW / 2, z1: TT.z + TW / 2, y1: top });
    // a little score flip on a stand, beside the net
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.37), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    sc.position.set(TT.x, 1.25, TT.z - TW / 2 - 0.55); scene.add(sc); sc.userData.scoreboard = true;
    k.box(0.74, 0.41, 0.03, TT.x, 1.25, TT.z - TW / 2 - 0.567, 0x222222); k.box(0.04, 1.05, 0.04, TT.x, 0.525, TT.z - TW / 2 - 0.58, 0x222222); k.blockers.push({ x0: TT.x - 0.37, x1: TT.x + 0.37, z0: TT.z - TW / 2 - 0.6, z1: TT.z - TW / 2 - 0.55, y1: 1.46 });      // (the post, and the board on it)
    var ppScore = sc;
  }
  // sun loungers with towels, on the lawn
  for (const [x, col] of [[-4.6, 0x1e88e5], [-3.5, 0xff7043]]) {
    const z = -4.7;
    lounger(k, x, z, col);
    k.spawns.push(new THREE.Vector3(x, 0.45, z + 0.3));
  }
  drinksCan(k, -4.05, 0, -4.2, 0xd32f2f, 0.6);                                                                 // a can between them
  if (late()) await breath(); magazine(k, -4.05, -5.4, 0.3);                                                                               // a magazine
  // bird bath + a gnome + a football
  birdBath(k, -2.3, -9.0); gnome(k, -5.95, -7.7, Math.PI / 2); football(k, -3.9, -9.86);
  // daisies and clover all over the lawn (built on the lawn once it's laid, below)
  const DAISIES = [], CLOVER = [];
  sm = mark();
  for (let i = 0; i < 260; i++) {
    const x = B.x0 + 0.9 + rnd() * 8.0, z = -10.6 + rnd() * 9.6;
    if ((x > 1.9 && z > -5.75) || (x > 4.0 && z > -8.45 && z < -5.8)) continue;
    DAISIES.push([x, z, rnd() < 0.75 ? 0xffffff : 0xd8c8ff]);
  }
  for (let i = 0; i < 70; i++) { const x = B.x0 + 0.9 + rnd() * 8.0, z = -10.6 + rnd() * 9.6; if ((x > 1.9 && z > -5.75) || (x > 4.0 && z > -8.45 && z < -5.8)) continue; CLOVER.push([x, z]); }   // clover
  // solar lights along the stepping stones
  const SOLAR = [[1.0, -3.9], [-0.3, -5.0], [-1.6, -6.3], [0.3, -7.9], [1.5, -9.0], [2.3, -10.2]];
  for (const [x, z] of SOLAR) { solarLight(k, x, z); k.lamp(x, 0.34, z, 0xfff8e0, 0.03, false); }
  smooth.push([sm, mark()]);
  // the back of the house: hanging baskets, outside light, drainpipe, chimney, step, hose reel
  if (late()) await breath(); wallLantern(k, 0.5, 2.3, 1.894); k.lamp(0.5, 2.28, 1.77, 0xfff4d0, 0.05, false);
  k.box(1.2, 0.12, 0.4, 0.5, 0.06, 1.7, 0xbab4a8, { collide: true });                                     // back step
  wallReel(k, 3.95, 0.6, 1.894);                                                                                   // hose reel on the wall
  // the cabin: festoon lights swagged along the front under the roof, down the left corner, and across the lounge ceiling inside
  { const fz = -10.86, hung = new Set(), bulb = (x, y, z) => { const key = [x, y, z].map(v => v.toFixed(3)).join(); if (!hung.has(key)) { hung.add(key); k.lamp(x, y, z, 0xfff2c8, 0.02, false); festoonHolder(k, x, y, z); } return [x, y + 0.052, z]; };      // (a swag's last bulb is the next one's first: hung once)
    const wire = (p, q, col = 0x222222) => { if (Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-3) return; k.parts.push(sp(rodG(p, q, 0.0028, 5), col, K_PAINT, [0, 0, 0], [0, 0, 0], { gloss: 0.3 })); };
    const hook = (x, y) => { k.parts.push(sp(rodG([x, y + 0.012, CZ1 + 0.07], [x, y + 0.012, fz], 0.0025, 6), 0xb8b8b0, K_METAL, [0, 0, 0], [0, 0, 0], { gloss: 0.7 })); k.parts.push(sp(new THREE.TorusGeometry(0.008, 0.002, 4, 10, Math.PI * 1.4).rotateY(Math.PI / 2), 0xb8b8b0, K_METAL, [x, y + 0.004, fz], [0, 0, 0], { gloss: 0.7 })); };
    const mid = 0.25, top = (x) => 2.4 + 0.85 * (1 - Math.abs(x - mid) / 4.75) - 0.18;
    for (const [a, b] of [[-4.5, mid], [mid, 5.0]]) for (let sw = 0; sw < 4; sw++) { const x0 = a + (b - a) * sw / 4, x1 = a + (b - a) * (sw + 1) / 4; let last = null;
      for (let i = 0; i <= 6; i++) { if (late()) await breath(); const t = i / 6, x = x0 + (x1 - x0) * t, s = bulb(x, top(x) - 0.22 * 4 * t * (1 - t) - 0.05, fz); if (last) wire(last, s); last = s; if (i === 0 && x0 > -4.4) hook(x, s[1]); } }   // (each swag on its cable, hooked to the gable at its ends)
    { let last = [-4.5, top(-4.5) - 0.01, fz]; for (let i = 0; i < 9; i++) { const s = bulb(-4.47, 2.2 - i * 0.2, -10.95 + Math.sin(i) * 0.02); wire(last, s); last = s; } }   // down the left corner
    { let last = [0.25, CH + 0.85 - 0.09 - 0.016 - 0.15, -12.0]; for (let i = 1; i <= 15; i++) { const t = i / 15, p = [0.25 + (CX1 - 0.081 - 0.06 - 0.25) * t, 2.994 - 0.754 * t - 0.15 * Math.sin(t * Math.PI), -12.0 - 1.6 * t];
      if (i < 15) k.lamp(p[0], p[1] - 0.02, p[2], 0xd8f0ff, 0.016, false); wire(last, p, 0x2a4a2a); last = p; } }   // inside, across the lounge: from the ridge beam to the wall plate
    // fairy lights all the way round the top of the inside walls (both rooms, both sides of the partition), gently swagged
    { const y0 = 2.197, IN = 0.1, run = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.22)); let last = null;
        for (let i = 0; i <= n; i++) { const t = i / n, sag = 0.06 * Math.abs(Math.sin(t * L / 1.1 * Math.PI)), p = [x0 + (x1 - x0) * t, y0 - sag, z0 + (z1 - z0) * t];
          k.lamp(p[0], p[1] - 0.02, p[2], [0xfff0c0, 0xffe0a0, 0xfff6dc][i % 3], 0.016, i % 4 === 0); if (last) wire(last, p, 0x2a4a2a); last = p; } };
      const X0 = -4.5 + IN, X1 = 5.0 - IN, Z0 = -16.2 + IN, Z1 = -11 + IN * -1, P = -0.7;
      run(X0, Z0, P - 0.06, Z0); run(P - 0.06, Z0, P - 0.06, Z1); run(P - 0.06, Z1, X0, Z1); run(X0, Z1, X0, Z0);      // spare room
      // lounge: an LED strip tight along the top of the walls (white and warm yellow), like the real one
      const SY = 2.185, fb = CZ0 + 0.081, ff = CZ1 - 0.081, fr = CX1 - 0.081, fp = P + 0.05, e = 0.016;      // (the strip in its channel, tight under the wall plates, on the faces: gardenfit4.js)
      ledChannels(k, [['x', fb, fp + e, fr - e, SY, 1], ['z', fr, fb, ff, SY, -1], ['x', ff, fp + e, fr - e, SY, -1], ['z', fp, fb, ff, SY, 1]]);
      const strip = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.07);
        for (let i = 0; i <= n; i++) { const t = i / n; k.lamp(x0 + (x1 - x0) * t, SY, z0 + (z1 - z0) * t, Math.floor(i / 6) % 3 === 2 ? 0xfff07a : 0xf4fbff, 0.008, i % 5 === 0); } };
      strip(fp + e, fb + 0.02, fr - e, fb + 0.02); strip(fr - 0.02, fb + e, fr - 0.02, ff - e); strip(fr - e, ff - 0.02, fp + e, ff - 0.02); strip(fp + 0.02, ff - e, fp + 0.02, fb + e);
    }
  }
  if (late()) await breath(); wheelieBin(k, { x: 5.27, z: 0.25, ry: Math.PI, col: 0x1a1a1a }); wheelieBin(k, { x: 4.55, z: 0.25, ry: Math.PI, col: 0x2e6a2e }); wheelieBin(k, { x: 5.99, z: 0.25, ry: Math.PI, col: 0x2a4a8a });      // (the pots by the store, the bins along to the fence: a way past the bistro table to the cool box)
  // the rusty garden incinerator by the front-right corner of the cabin, straw poking out under the lid
  { const ix = 5.6, iz = -11.45, RUST = [0x8a4a22, 0x9a5a2a, 0x7a3e1c, 0xa8622e], i0 = k.parts.length;
    if (late()) await breath(); k.cyl(0.26, 0.27, 0.62, ix, 0.31, iz, 0x8a4a22, 18, { block: true, collide: true });
    for (let i = 0; i < 30; i++) { const a = rnd() * 6.28, y = 0.05 + rnd() * 0.55; k.box(0.06 + rnd() * 0.08, 0.04 + rnd() * 0.08, 0.006, ix + Math.sin(a) * 0.268, y, iz + Math.cos(a) * 0.268, RUST[i % 4], { rot: [0, a, 0] }); }   // rust patches
    for (let row = 0; row < 3; row++) for (let j = 0; j < 9; j++) { const a = j / 9 * 6.28 + row * 0.35; k.cyl(0.018, 0.018, 0.01, ix + Math.sin(a) * 0.271, 0.15 + row * 0.15, iz + Math.cos(a) * 0.271, 0x1a0e08, 8); }   // air holes
    for (let j = 0; j < 9; j++) { const a = j / 9 * 6.28 + 0.2; R(ix + Math.sin(a) * 0.27 - 0.02, iz + Math.cos(a) * 0.27 - 0.02, ix + Math.sin(a) * 0.27 + 0.02, iz + Math.cos(a) * 0.27 + 0.02, 0.012, 0.0, 0x1a0e08); }
    k.cyl(0.29, 0.29, 0.03, ix, 0.66, iz, 0x7a3e1c, 18);                                            // rim
    k.cyl(0.08, 0.32, 0.14, ix + 0.02, 0.76, iz, 0x8f4e26, 18);                                     // lid, sat a bit crooked
    k.colliders.push({ min: new THREE.Vector3(ix - 0.19, 0.6, iz - 0.19), max: new THREE.Vector3(ix + 0.19, 0.79, iz + 0.19) });      // (food lands on the lid's slope)
    k.cyl(0.07, 0.08, 0.12, ix + 0.02, 0.88, iz, 0x7a3e1c, 12); k.cyl(0.09, 0.09, 0.015, ix + 0.02, 0.945, iz, 0x6a3418, 12);   // chimney + cap
    // swaged bead rings round the body, a rolled hem, drop handles either side, a row of rivets up the seam, a bail on the lid
    for (const y of [0.225, 0.375]) k.parts.push(part(new THREE.TorusGeometry(0.271, 0.008, 6, 36), 0x7a3e1c, [ix, y, iz], [Math.PI / 2, 0, 0]));
    k.parts.push(part(new THREE.TorusGeometry(0.268, 0.012, 6, 36), 0x6a3418, [ix, 0.012, iz], [Math.PI / 2, 0, 0]));
    for (const s of [-1, 1]) k.parts.push(part(new THREE.TorusGeometry(0.05, 0.006, 6, 12, Math.PI), 0x3a2010, [ix + s * 0.268, 0.53, iz], [0, 0, -s * Math.PI / 2]));
    for (let i = 0; i < 7; i++) k.parts.push(part(new THREE.SphereGeometry(0.006, 6, 4), 0x5a2e14, [ix, 0.08 + i * 0.08, iz - 0.27]));
    k.parts.push(part(new THREE.TorusGeometry(0.1, 0.005, 6, 14, Math.PI), 0x3a2010, [ix + 0.02, 0.74, iz + 0.15], [0, 0, 0]));
    for (let i = 0; i < 70; i++) {                                                                  // dry straw and twigs sticking out everywhere
      const a = rnd() * 6.28, len = 0.15 + rnd() * 0.3, out = 0.22 + rnd() * 0.12;
      k.box(0.008, 0.008, len, ix + Math.sin(a) * out, 0.66 + (rnd() - 0.4) * 0.08, iz + Math.cos(a) * out, [0xd8c07a, 0xc8aa5a, 0xb89a4a, 0xe0cc8a][i % 4], { rot: [(rnd() - 0.5) * 0.9, a + (rnd() - 0.5) * 1.2, 0] });
    }
    for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 0.3 + rnd() * 0.25; grassClump(k, ix + Math.sin(a) * r, iz + Math.cos(a) * r, 0.12 + rnd() * 0.18, 0, a); }   // long grass round its feet
    { const IRONS = new Set([...RUST, 0x8f4e26, 0x6a3418, 0x1a0e08, 0x3a2010, 0x5a2e14]); tagRange(k, i0, (hex) => IRONS.has(hex) ? [K_METAL, 0.12] : null); }   // (rusty sheet steel, not wood)
  }
  // a lawnmower and a watering can by the garage
  lawnmower(k, 2.6, -9.2); wateringCan(k, 1.85, -8.0);
  // a few butterflies (animated in room.update)
  const flutter = [];
  { const butterflyWing = (kind, body) => wingGeo(kind, body), mat = new THREE.MeshLambertMaterial({ map: wingTex(), side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const kind = [0, 1, 2, 3, 0, 2, 1][i], b = new THREE.Group(), tilt = new THREE.Group(), w1 = new THREE.Mesh(butterflyWing(kind, true), mat), w2 = new THREE.Mesh(butterflyWing(kind), mat);
      tilt.rotation.z = Math.PI / 2; tilt.add(w1, w2); b.add(tilt);      // (the body along the hinge, lying level; the wings flap up and over from it)
      b.userData = { w1, w2, cx: [-5.9, -5.9, -2.3, 6.2, -3.5, -5.9, 0.3][i], cz: [-8, -4.5, -9.0, -9.7, -10.9, -6.2, -10.9][i], ph: i * 1.7, sp: 0.5 + rnd() * 0.4 };
      scene.add(b); flutter.push(b);
    } }

  // ---------------- sunshine ----------------
  // ---------------- a longer garden ----------------
  // Everything above was laid out on the short plan; here the lawn gets 1.5m more on each side of the
  // middle line. Things beyond each cut slide back; long things that cross a cut (fences, floors,
  // borders) stretch; the stepping stones, solar lights and daisies spread out evenly along the lawn.
  if (late()) await breath(); stretchGarden();
  if (late()) await breath(); storeInside(k, { x0: GX0 + 0.1, x1: GX1 - 0.2, z0: F(ZB) + 0.1, z1: GZ0 - 0.1, xa: 2.45, xb: 3.75 });      // (the store behind the garage, seen through its window: built where it ends up)
  // the little sage shed behind the garage, built the way a real one is and open to walk into: shiplap on 2x2 framing,
  // a felted apex roof on rafters, the ledged and braced door propped open, a potting bench under the window, the
  // tools, the shelves of tins, the hose, the boxes (gardenfit7.js); the wheelbarrow parked out of its way
  if (late()) await breath(); const shed = shedShell(k, scene); shedDoor(k); shedStore(k); shedYard(k, { grassClump, pavingSlab });
  if (late()) await breath(); wheelbarrow(k, 5.25, -12.7);
  // the boundary fences, where they end up: closeboard panels between weathered posts (an extra post where the
  // stretch opened a gap), slotted concrete posts near the houses with a trellis dropped in on top, the concrete
  // gravel boards along the foot of the back and the far side
  { const fill = (list) => { const out = []; for (const q of list) { const prev = out[out.length - 1]; if (prev && q[0] - prev[0] > 2.5) out.push([(prev[0] + q[0]) / 2, 't']); out.push(q); } return out; };
    const tz = (zs) => zs.map(z => [F(z), 't']), xs = [];
    for (let x = B.x0; x <= B.x1 - 0.3; x += 1.8) xs.push([x, 't']); xs.push([B.x1, 't']);
    const shedZ = F(-8.25);      // (under the shed's eave the posts stop at the capping)
    const runs = [
      ['x', F(B.z0), xs, 1, true, false],
      ['z', B.x0, fill([...tz([-16.5, -14.7, -12.9, -11.1, -9.3, -7.5, -5.7, -3.9]), [-2.6, 'c'], [-0.8, 'c'], [1.0, 'c'], [1.9, 'w']]), 1, false, true],
      ['z', B.x1, fill([...tz([-16.5, -14.7, -12.9, -11.1, -9.3, -7.5]), [F(-6.05), 'w']]).map(q => q[1] === 't' && q[0] > shedZ - 0.1 ? [q[0], 'l'] : q), -1, true, true],
      ['z', B.x1, [-0.15, 1.65, 3.45, 5.25, 7.05, 8.85, 10.65, 11.6].map(z => [z, 't']), -1, false, false]];
    if (late()) await breath(); runs.forEach(([axis, c, posts, side, gravel, skipFirst], r) => {
      posts.forEach(([a, kind], i) => { if ((skipFirst && i === 0) || kind === 'w') return;
        if (kind === 'c') concretePost(k, axis, c, a, { seed: i + r * 7, side });
        else timberPost(k, axis, c, a, { seed: i + r * 5, side, h: kind === 'l' ? 1.822 : 1.95, cap: kind !== 'l' }); });
      fencePanels(k, axis, c, posts, { side, gravel, seed: r + 1 }); });
    // the trellis on top between the concrete posts, the climbers (above) all through it
    if (late()) await breath(); for (const [a0, a1] of [[-2.6 + 0.022, -0.8 - 0.022], [-0.8 + 0.022, 1.0 - 0.022], [1.0 + 0.022, 1.9]]) trellisPanel(k, 'z', B.x0, a0, a1, 1.823, 2.3, { seed: a0 * 3 });
  }
  if (late()) await breath(); plantsAndWillow();
  // the lawn (ground.js): gentle rises and dips of a few cm, mowing stripes, dry and worn patches; dead flat under and
  // round everything that stands on it (the buildings, the paths and paving, the edging, the beds, the furniture, the
  // stones, the little things), and at the fences. People stand on it (room.floorAt); the daisies are set onto it.
  if (late()) await breath(); const lawn = (() => {
    const flat = [
      { x0: B.x0, z0: 0.55, x1: B.x1, z1: 2.5, pad: 0.3 },                  // the concrete along the back of the house
      { x0: 2.1, z0: F(-8.25), x1: 6.6, z1: -0.3, pad: 0.35 },               // the garage, the loo and the shed
      { x0: -4.6, z0: F(-16.25), x1: 5.05, z1: F(-11), pad: 0.4 },           // the cabin
      { x0: 1.0, z0: -4.3, x1: 2.1, z1: 0.55, pad: 0.3 },                    // the path down the side of the garage
      { x0: B.x0, z0: F(-6.66), x1: 2.1, z1: F(-6.54), pad: 0.3 },           // the timber edging
      { x0: B.x0, z0: F(-16.35), x1: B.x0 + 0.34, z1: 1.3, pad: 0.3 },       // the strip of soil along the left fence
      { x0: 5.95, z0: F(-10.9), x1: B.x1, z1: F(-8.6), pad: 0.3 },           // the bed behind the garage
    ];
    const inLawn = (x0, z0, x1, z1) => x1 > B.x0 - 1 && x0 < B.x1 + 1 && z1 > F(B.z0) - 1 && z0 < 1;
    for (const b of k.blockers) { if (!inLawn(b.x0, b.z0, b.x1, b.z1)) continue; const w = b.x1 - b.x0, d = b.z1 - b.z0, h = b.y1 ?? 2;
      const shaded = h >= 0.35 && h <= 1.25 && w <= 2.4 && d <= 2.4 && w >= 0.25 && d >= 0.25 && Math.max(w, d) <= Math.min(w, d) * 2.6, e = shaded ? (Math.max(w, d) * 1.45 + 0.25 - Math.min(w, d)) / 2 : 0.08;   // (kit.js finish lays a contact shadow under these)
      flat.push({ x0: b.x0 - e, z0: b.z0 - e, x1: b.x1 + e, z1: b.z1 + e, pad: 0.35 }); }
    for (const c of k.colliders) if (c.min.y < 0.15 && inLawn(c.min.x, c.min.z, c.max.x, c.max.z)) flat.push({ x0: c.min.x - 0.06, z0: c.min.z - 0.06, x1: c.max.x + 0.06, z1: c.max.z + 0.06, pad: 0.3 });
    for (const [x, z, r] of STONES) flat.push({ x, z: Gs(z), r: r + 0.04, pad: 0.25 });
    for (const [x, z] of SOLAR) flat.push({ x, z: Gs(z), r: 0.06, pad: 0.2 });
    for (const [x, z, r] of [[-5.95, -7.7, 0.14], [-3.9, -9.86, 0.12], [1.85, -8.0, 0.25], [-4.05, -4.2, 0.05], [-4.05, -5.4, 0.25], [-2.4, -0.75, 0.4]]) flat.push({ x, z: F(z), r, pad: 0.25 });   // the gnome, the football, the watering can, the can and the magazine, the purple chair
    const worn = [[TT.x - TL / 2 - 0.55, F(TT.z), 0.75], [TT.x + TL / 2 + 0.55, F(TT.z), 0.75], [2.7, F(-10.86) + 1.9, 0.7], [-4.05, F(-4.7) - 0.75, 0.6], [-1.5, F(-9.2), 0.5], [5.29, SHED7.Z0 - 0.45, 0.5]];   // the table tennis ends, the cabin doors, the loungers, the bird bath, the shed's door
    for (let i = 1; i < STONES.length; i++) { const [ax, az] = STONES[i - 1], [bx, bz] = STONES[i]; worn.push([(ax + bx) / 2, (Gs(az) + Gs(bz)) / 2, 0.32]); }      // (trodden between the stones)
    const under = [[2.1, -5.6, B.x1, -0.3], [-4.5, F(-16.2), 5.0, F(-11)], [SHED7.X0, SHED7.Z0, SHED7.X1, SHED7.Z1]].map(([x0, z0, x1, z1]) => [x0 + 0.12, z0 + 0.12, x1 - 0.12, z1 - 0.12]);      // (no lawn at all under the garage, the loo, the cabin and the shed floors)
    return groundPatch(k, { x0: B.x0, z0: F(B.z0), x1: B.x1, z1: 0.7, y: 0.002, amp: 0.05, seed: 4, tint: 0xeee4c8, edge: { x0: 0.45, x1: 0.45, z0: 0.45 }, flat, worn, stripes: 0.6, tile: 1.4,
      keep: (x, z) => !under.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1) });
  })();
  if (late()) await breath(); lawn.drape(k.parts, { maxH: 0.12, maxW: 0.12 });
  if (late()) await breath(); const slabs = asked(() => k.parts.filter(g => { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; return b.max.y < 0.08 && b.min.y > -0.05 && b.max.x - b.min.x > 0.25 && b.max.z - b.min.z > 0.25; }).map(g => ({ min: { ...g.boundingBox.min }, max: { ...g.boundingBox.max } })));
  const onSlab = (x, z) => slabs.some(b => x > b.min.x - 0.08 && x < b.max.x + 0.08 && z > b.min.z - 0.08 && z < b.max.z + 0.08);      // (not on paving or the stones)
  if (late()) await breath(); DAISIES.forEach(([x, z, c], i) => !onSlab(x, Gs(z)) && daisy(k, x, Gs(z), c, 0.9 + (i % 5) * 0.06, 0.002 + lawn.at(x, Gs(z))));
  if (late()) await breath(); CLOVER.forEach(([x, z], i) => !onSlab(x, Gs(z)) && clover(k, x, Gs(z), 1, 0.002 + lawn.at(x, Gs(z)), i * 0.37 + 0.11));
  // tufts of longer grass over the lawn: round the edges, the furniture and the fence feet, never on the stepping stones
  if (late()) await breath(); grassTufts(k, B.x0 + 0.1, F(-11) + 0.2, B.x1 - 0.1, 0.36, 420, { y: (x, z) => 0.002 + lawn.at(x, z), col: 0x84a64c, keep: (x, z) => !(x > 1.9 && z > F(-8.5)) && !STONES.some(([sx, sz, r]) => Math.hypot(x - sx, z - Gs(sz)) < r + 0.12) && Math.abs(z - F(-6.6)) > 0.1 && !k.blockers.some(b => x > b.x0 - 0.17 && x < b.x1 + 0.17 && z > b.z0 - 0.17 && z < b.z1 + 0.17)
    && !k.colliders.some(c => c.min.y < 0.15 && x > c.min.x - 0.12 && x < c.max.x + 0.12 && z > c.min.z - 0.12 && z < c.max.z + 0.12) });      // (nor on the paving slabs)
  // a few fallen leaves: yellowed willow leaves under its crown, broad ones blown against the house and the shed (gardenfit8)
  if (late()) await breath(); fallenLeaves(k, [[-5.5, -12.6, 0.95, 13, 'willow'], [-5.25, 1.8, 0.26, 5, 'broad'], [-3.35, 1.86, 0.22, 3, 'broad'], [SHED7.X0 + 0.12, SHED7.Z0 - 0.12, 0.2, 4, 'broad']], {
    at: (x, z) => z > 0.55 ? 0.006 : 0.002 + lawn.at(x, z), seed: 17,
    skip: (x, z) => k.blockers.some(b => x > b.x0 - 0.05 && x < b.x1 + 0.05 && z > b.z0 - 0.05 && z < b.z1 + 0.05) || k.colliders.some(c => c.min.y < 0.5 && c.max.y > 0.05 && x > c.min.x - 0.05 && x < c.max.x + 0.05 && z > c.min.z - 0.05 && z < c.max.z + 0.05) });
  if (late()) await breath(); clutter.build(scene, F);
  if (late()) await breath(); ease(k); tagAll(k);      // (eased edges on every small box, and what every part is made of: gardenfit.js)
  if (late()) await breath(); const room = await k.finish({
    name: "Lewis's House",
    sky: 0xcfe8ff, ground: 0x6f8f45, hemiI: 1.5, sun: 0xffeccc, sunI: 3.0, sunPos: [8, 16, -5], ambient: 0.32,
    start: { x: 0.5, z: 1.1, yaw: 0.55 },
    board: { x: GX0 - 0.12, y: 1.38, z: -4.95, ry: -Math.PI / 2 },
    startFood: ['can', 'burger', 'hotdog', 'can', 'chicken', 'sausageroll', 'can', 'burger', 'crisps', 'cookie', 'pizza', 'can'],
    spotCount: 30,
  });
  // a lovely summer's day: warm low-ish sun with real soft shadows, a light haze in the distance
  room.shadows = true;
  const stoneAt = (x, z) => STONES.some(([sx, sz, r]) => (x - sx) ** 2 + (z - Gs(sz)) ** 2 < r * r * 0.8) ? STONE_TOP : null;      // (on a stepping stone: its top)
  room.floorAt = (x, z) => shed.floorAt(x, z) ?? stoneAt(x, z) ?? lawn.at(x, z);      // (the lawn's rises and dips: people stand on them, ground.js; the stones; the shed's boards)
  room.reliefMats = reliefFromMaps(scene.children.slice(sceneStart));      // (render, brick, boards, tiles, carpet and paving get a relief from their own pictures: surface.js)
  const sun = room.sun; sun.castShadow = true;
  sun.target.position.set(0, 0, -4); scene.add(sun.target); sun.position.set(8, 16, -9);
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 2, far: 55 }); sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.traverse(o => { if (o.isMesh && o !== sky && !o.userData.ground) { o.castShadow = !o.userData.noCast && castsShadow(o); o.receiveShadow = true; } });      // (not the tiny bits: perf.js; nor what's flat on a wall or covered by something that casts: userData.noCast)
  scene.fog = new THREE.Fog(0xcfe0ee, 22, 40);                                   // summer haze, fading the far edge into the sky
  // the sun itself, glowing in the sky
  { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunGlowTex(), color: 0xfff6e0, transparent: true, depthWrite: false, fog: false }));
    sp.position.copy(SUN_DIR).multiplyScalar(28); sp.scale.setScalar(9); sp.renderOrder = -97; sp.frustumCulled = false; skyRig.add(sp);
    room.skyRefs = { sky, sunSprite: sp, clouds };      // (weather.js: the sun moves round the sky, the clouds go grey) 
    // (weather.js: indoors = the house, the garage and the outside loo, the shed, the cabin)
    const IN = [[-6.5, 2, 4.5, 12], [2.1, F(-5.95), 6.5, -0.3], [4.25, F(-8.25), 6.4, F(-5.95)], [-4.5, F(-16.2), 5.0, F(-11)]];
    room.ceilAt = (x, z) => x > -6.5 && x < 4.5 && z > 2 && z < 12 ? 2.6 : room.indoors(x, z) ? 2.4 : Infinity;      // (how high the ceiling is over a spot: smoke gathers under it, sndblast.js)
    room.indoors = (x, z) => IN.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
    // (ambience.js: which area's recordings you hear where: the house, the garage (and the loo, the shed), the cabin, the
    // front and the street (past the front of the house, or the front half of its sides), the back garden)
    room.ambZone = (x, z) => { const i = IN.findIndex(([a, b, c, d]) => x > a && x < c && z > b && z < d); return i === 0 ? 'house' : i === 1 || i === 2 ? 'garage' : i === 3 ? 'cabin' : z > (x > -6.5 && x < 4.5 ? 12 : 7) ? 'lewisfront' : 'garden'; }; }
  // butterflies flutter round the flowers; the squad cast shadows too
  const baseUpdate = room.update.bind(room); let shT = 0;
  room.update = (dt) => {
    baseUpdate(dt);
    const t = room.t;
    for (const b of flutter) { const u = b.userData, a = t * u.sp + u.ph;
      b.position.set(u.cx + Math.sin(a) * 0.7 + Math.sin(a * 2.3) * 0.2, 0.55 + Math.sin(a * 1.7) * 0.25 + Math.sin(a * 5) * 0.05, u.cz + Math.cos(a * 0.8) * 0.6);
      b.rotation.y = -a * 0.8; const f = 0.78 + Math.sin(t * 22 + u.ph) * 0.72; u.w1.rotation.y = f; u.w2.rotation.y = -f; }
    if ((shT -= dt) <= 0) { shT = 1; scene.traverse(o => { if ((o.isSkinnedMesh || (o.isMesh && o.parent && o.parent.isBone)) && !o.userData.shad) { o.castShadow = true; o.userData.shad = true; } }); }
  };
  if (late()) await breath(); room.dartboard = new DartGame({ center: new THREE.Vector3(DB.x, DB.y, F(DB.z)), normal: new THREE.Vector3(1, 0, 0), stand: DART_STAND.map(v => v.setZ(F(v.z))), chalkL, chalkR });
  if (late()) await breath(); room.pingpong = new PingPong(scene, { c: new THREE.Vector3(TT.x, TT.y, F(TT.z)) });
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
