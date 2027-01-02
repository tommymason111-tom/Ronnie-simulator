// Inside Lewis's garage (x 2.1..6.4, z -5.6..-2.4; door on the lawn side at z -4.2..-3.2,
// the toilet door in the wall at z -2.4, x 2.6..3.4): the usual garage stuff and Lewis's and
// Ian's things. Lewis: a weights bench and barbell, dumbbells, kettlebells, a punch bag,
// protein tubs, a Ronaldo poster. Ian: fishing rods on a rack, a tackle box, waders, a landing
// net, a folding chair, a photo of a fish he swears he caught at Canvey Lake.
// Remodelled in detail (2.31.168, docs/remodel/garden.md): every thing has its real parts (joints, hardware, wear).
import * as THREE from './three.js';
import { canvasTex } from '../textures.js';
import { sp, bev, turned, WOOD as W, METAL as M, PAINT as PT, FABRIC as F, LEATHER as LE, GLAZE as GL, STONE as ST, PLAIN as PL } from './surface.js';
import { put, rodG, shade, insideOf } from './gardenfit.js';

export function buildGarage(k, scene, R, rnd) {
  const S = (geo, col, kind, pos, rot = [0, 0, 0], o = {}) => k.parts.push(sp(geo, col, kind, pos, rot, o));
  const rod = (a, b, r, col, kind = M, o = { gloss: 0.6 }, seg = 8) => k.parts.push(sp(rodG(a, b, r, seg), col, kind, [0, 0, 0], [0, 0, 0], o));
  const cylG = (rt, rb, h, seg = 12) => new THREE.CylinderGeometry(rt, rb, h, seg);
  const STEEL = 0x8a9098, DARK = 0x2a2a2a, WOOD = 0x9a7048, CARD = 0xb8925a;
  const sign = (t, w, h, pos, rot, o) => k.label(t, w, h, pos, rot, { size: 40, ...o });

  // ---- the strip light: a white batten, its opal diffuser, end caps, two fixing clips, the cable to a junction box ----
  S(bev(1.25, 0.045, 0.09, 0.012), 0xeeeeea, PT, [4.3, 2.43, -4.0], [0, 0, 0], { gloss: 0.4 });
  S(bev(1.19, 0.03, 0.07, 0.014, 2), 0xfffff4, GL, [4.3, 2.398, -4.0], [0, 0, 0], { gloss: 0.6 });
  for (const s of [-1, 1]) { S(bev(0.03, 0.05, 0.095, 0.008), 0xdadad4, PT, [4.3 + s * 0.61, 2.425, -4.0]); S(bev(0.02, 0.01, 0.1, 0.003), 0xb8bcc0, M, [4.3 + s * 0.35, 2.455, -4.0], [0, 0, 0], { gloss: 0.6 }); }
  rod([4.92, 2.445, -4.0], [5.4, 2.445, -4.0], 0.004, 0xf0f0f0, PL); S(bev(0.08, 0.035, 0.08, 0.008), 0xf0f0ec, PT, [5.44, 2.44, -4.0]);
  k.lamp(4.3, 2.39, -4.0, 0xf4fbff, 0.035, true);

  // ================= the workbench along the right wall, pegboard of tools above =================
  // a top of three thick boards (the grain along, small gaps, nail heads), an apron, 3x3 legs bolted to rails, a slatted shelf
  for (let i = 0; i < 3; i++) S(bev(0.172, 0.055, 1.9, 0.006), shade(WOOD, 0.95 + i * 0.04), W, [5.84 + i * 0.176, 0.88, -4.5], [0, 0, 0], { gloss: 0.25, grain: new THREE.Vector3(0, 0, 1) });
  for (let i = 0; i < 3; i++) for (const z of [-5.4, -3.6]) S(new THREE.CylinderGeometry(0.005, 0.005, 0.003, 6), 0x5a5a5a, M, [5.84 + i * 0.176, 0.909, z]);
  k.colliders.push({ min: new THREE.Vector3(5.75, 0.85, -5.45), max: new THREE.Vector3(6.288, 0.91, -3.55) });
  S(bev(0.03, 0.1, 1.86, 0.005), 0x7a5634, W, [5.77, 0.8, -4.5], [0, 0, 0], { gloss: 0.2, grain: new THREE.Vector3(0, 0, 1) });                       // the apron
  for (const z of [-5.4, -3.6]) for (const x of [5.8, 6.24]) {
    S(bev(0.065, 0.85, 0.065, 0.008), 0x6a4a2a, W, [x, 0.425, z], [0, 0, 0], { gloss: 0.15, grain: new THREE.Vector3(0, 1, 0) });
    for (const y of [0.25, 0.78]) S(new THREE.CylinderGeometry(0.009, 0.009, 0.004, 8).rotateZ(Math.PI / 2), 0x8a8e92, M, [x - 0.034, y, z], [0, 0, 0], { gloss: 0.6 });   // coach bolt heads
  }
  for (const x of [5.8, 6.24]) S(bev(0.04, 0.07, 1.8, 0.005), 0x6a4a2a, W, [x, 0.21, -4.5], [0, 0, 0], { gloss: 0.15 });                         // the rails under the shelf
  for (let i = 0; i < 5; i++) S(bev(0.56, 0.018, 0.33, 0.004), shade(0x7a5a3a, 0.94 + (i % 2) * 0.08), W, [6.07, 0.255, -5.3 + i * 0.35], [0, 0, 0], { gloss: 0.15, grain: new THREE.Vector3(1, 0, 0) });
  k.blockers.push({ x0: 5.72, x1: 6.4, z0: -5.48, z1: -3.52, y1: 0.92 });
  // a bench vice: the fixed body bolted down, the sliding jaw, steel jaw plates, the screw and its tommy bar with ball ends
  { const P = put(k, 6.12, -5.15, 0, 0.91), V = 0x2a4a6a;
    P(bev(0.16, 0.06, 0.14, 0.012), V, M, 0, 0.03, 0, [0, 0, 0], { gloss: 0.45 }); P(bev(0.1, 0.1, 0.1, 0.012), V, M, 0, 0.11, 0.02, [0, 0, 0], { gloss: 0.45 });
    P(bev(0.1, 0.08, 0.04, 0.01), V, M, -0.13, 0.12, 0.02, [0, 0, 0], { gloss: 0.45 }); P(bev(0.05, 0.03, 0.03, 0.006), V, M, -0.075, 0.1, 0.02, [0, 0, 0], { gloss: 0.45 });
    for (const x of [-0.105, -0.055]) P(bev(0.006, 0.05, 0.1, 0.002), 0xb0b4b8, M, x, 0.14, 0.02, [0, 0, 0], { gloss: 0.7 });
    P(cylG(0.009, 0.009, 0.16, 10), 0xc0c4c8, M, -0.22, 0.11, 0.02, [0, 0, Math.PI / 2], { gloss: 0.8 });
    P(cylG(0.005, 0.005, 0.18, 8), 0xc0c4c8, M, -0.3, 0.11, 0.02, [Math.PI / 2, 0, 0], { gloss: 0.8 });
    for (const s of [-1, 1]) P(new THREE.SphereGeometry(0.01, 8, 6), 0xc0c4c8, M, -0.3, 0.11, 0.02 + s * 0.09, [0, 0, 0], { gloss: 0.8 });
    for (const s of [-1, 1]) P(new THREE.CylinderGeometry(0.008, 0.008, 0.005, 6), 0x9a9ea2, M, s * 0.06, 0.062, s * 0.05, [0, 0, 0], { gloss: 0.6 }); }
  // the pegboard: a hardboard sheet full of holes on battens, a frame round it, hooks
  k.texBox(0.012, 1.0, 1.85, 6.29, 1.55, -4.5, pegTex(), { tile: 0.5, color: 0xd0b080 });
  for (const y of [1.03, 2.07]) S(bev(0.02, 0.04, 1.89, 0.004), 0x8a6a48, W, [6.276, y, -4.5], [0, 0, 0], { gloss: 0.2 });
  for (const z of [-5.43, -3.57]) S(bev(0.02, 1.0, 0.04, 0.004), 0x8a6a48, W, [6.276, 1.55, z], [0, 0, 0], { gloss: 0.2 });
  const hook = (y, z) => rod([6.284, y, z], [6.24, y + 0.012, z], 0.0025, 0x9aa0a4);
  // a claw hammer: turned wooden handle, the forged head, its split claw
  { hook(1.68, -5.2); S(turned([[0.012, 0], [0.015, 0.05], [0.013, 0.2], [0.011, 0.28], [0, 0.29]], 10), 0x8a5a2a, W, [6.255, 1.56, -5.2], [0, 0, 0], { grain: new THREE.Vector3(0, 1, 0) });
    S(bev(0.03, 0.032, 0.07, 0.006), 0x3a3a3c, M, [6.255, 1.86, -5.2 - 0.025], [0, 0, 0], { gloss: 0.7 }); S(cylG(0.014, 0.016, 0.03, 12), 0x4a4a4c, M, [6.255, 1.86, -5.27], [Math.PI / 2, 0, 0], { gloss: 0.7 });
    for (const s of [-1, 1]) S(bev(0.009, 0.026, 0.06, 0.003), 0x3a3a3c, M, [6.255 + s * 0.006, 1.855, -5.15], [0.35, 0, 0], { gloss: 0.7 }); }
  // a club hammer: a red fibreglass handle with a black grip, the square steel head
  { hook(1.66, -5.05); S(cylG(0.012, 0.012, 0.26, 10), 0xd32f2f, PT, [6.255, 1.69, -5.05], [0, 0, 0], { gloss: 0.6 }); S(cylG(0.015, 0.015, 0.1, 10), 0x1a1a1a, LE, [6.255, 1.6, -5.05]);
    S(bev(0.045, 0.045, 0.11, 0.006), 0x555558, M, [6.255, 1.84, -5.05], [0, 0, 0], { gloss: 0.6 }); }
  // a hand saw: the steel blade (teeth along its edge), an orange handle with its grip hole
  { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(0, 0.06, 0.45), new THREE.Vector3(0, 0.0, 0.45)]);
    g.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]); g.computeVertexNormals(); S(g, 0xc0c4c8, M, [6.282, 1.45, -4.95], [0, 0, 0], { gloss: 0.8 });
    for (let i = 0; i < 22; i++) S(new THREE.ConeGeometry(0.004, 0.008, 3), 0xa8acb0, M, [6.282, 1.448, -4.95 + 0.01 + i * 0.02], [Math.PI, 0, 0], { gloss: 0.8 });
    const h = new THREE.Shape(); h.moveTo(-0.07, -0.06); h.lineTo(0.07, -0.06); h.quadraticCurveTo(0.09, 0.02, 0.06, 0.07); h.lineTo(-0.06, 0.07); h.lineTo(-0.07, -0.06);
    const hole = new THREE.Path(); hole.absellipse(0.005, 0.01, 0.035, 0.022, 0, Math.PI * 2, true); h.holes.push(hole);
    const hg = new THREE.ExtrudeGeometry(h, { depth: 0.022, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 8 }); hg.translate(0, 0, -0.011); hg.rotateY(Math.PI / 2);
    S(hg, 0xd84315, PT, [6.27, 1.5, -5.0], [0, 0, 0], { gloss: 0.5 }); for (const z of [-5.03, -4.97]) S(cylG(0.006, 0.006, 0.03, 8), 0xb0a070, M, [6.27, 1.47, z], [0, 0, Math.PI / 2], { gloss: 0.7 }); }
  // spanners in a row, smallest to biggest: the shank, an open jaw and a ring at the ends
  for (let i = 0; i < 8; i++) { const h = 0.12 + i * 0.02, z = -4.6 + i * 0.05, w = 0.011 + i * 0.0012; hook(1.95 + 0.01, z);
    S(bev(0.006, h, w, 0.002), STEEL, M, [6.278, 1.95 - h / 2, z], [0, 0, 0], { gloss: 0.8 });
    S(new THREE.TorusGeometry(w * 0.85, w * 0.32, 6, 14), STEEL, M, [6.278, 1.95 - h, z], [0, Math.PI / 2, 0], { gloss: 0.8 });
    S(new THREE.TorusGeometry(w * 0.9, w * 0.32, 6, 12, Math.PI * 1.3), STEEL, M, [6.278, 1.95, z], [0, Math.PI / 2, -0.85], { gloss: 0.8 }); }
  // screwdrivers: fluted handles in red, yellow and blue, their shafts and tips, hanging in a rack
  S(bev(0.04, 0.02, 0.32, 0.004), 0x3a3a3a, PT, [6.265, 1.61, -4.025], [0, 0, 0], { gloss: 0.4 });
  for (let i = 0; i < 6; i++) { const z = -4.15 + i * 0.05, c = [0xd32f2f, 0xffd400, 0x1e5aa8][i % 3];
    S(turned([[0, 0], [0.012, 0.004], [0.016, 0.02], [0.017, 0.07], [0.014, 0.1], [0.01, 0.105], [0, 0.105]], 8), c, PT, [6.265, 1.62, z], [0, 0, 0], { gloss: 0.7 });
    S(cylG(0.0035, 0.0035, 0.13, 6), 0xc8ccd0, M, [6.265, 1.555, z], [0, 0, 0], { gloss: 0.85 }); S(bev(0.002, 0.008, 0.006, 0.0008), 0x5a5e62, M, [6.265, 1.488, z], [0, 0, 0], { gloss: 0.8 }); }
  // pliers: two red-dipped handles crossing at the pivot, the steel jaws
  { hook(1.42, -4.425); for (const s of [-1, 1]) { S(bev(0.012, 0.14, 0.014, 0.004), 0xd32f2f, LE, [6.272, 1.29, -4.425 + s * 0.022], [s * 0.15, 0, 0], { gloss: 0.4 }); S(bev(0.01, 0.06, 0.012, 0.003), STEEL, M, [6.272, 1.4, -4.425 + s * 0.006], [-s * 0.1, 0, 0], { gloss: 0.8 }); }
    S(cylG(0.008, 0.008, 0.016, 8), 0x8a8e92, M, [6.272, 1.37, -4.425], [0, 0, Math.PI / 2], { gloss: 0.7 }); }
  // a tape measure: the yellow case, the black rubber band, the tape's hook, the lock button, its belt clip
  { hook(1.36, -4.2); S(bev(0.05, 0.075, 0.075, 0.02, 2), 0xffd400, PT, [6.255, 1.3, -4.2], [0, 0, 0], { gloss: 0.5 }); S(cylG(0.036, 0.036, 0.052, 16), 0x1a1a1a, LE, [6.255, 1.3, -4.2], [0, 0, Math.PI / 2]);
    S(bev(0.022, 0.012, 0.006, 0.002), 0xd8d8d0, M, [6.255, 1.27, -4.24], [0, 0, 0], { gloss: 0.7 }); S(bev(0.012, 0.016, 0.01, 0.003), 0xc62828, PT, [6.255, 1.34, -4.21]); }
  // a cordless drill: the green body and motor housing, the black rubber grip, chuck, bit, the battery pack, trigger
  { hook(1.5, -3.88); const D = 0x1e7a3a;
    S(bev(0.07, 0.17, 0.055, 0.018, 2), 0x1a1a1a, LE, [6.245, 1.32, -3.85]); S(bev(0.08, 0.075, 0.18, 0.025, 2), D, PT, [6.245, 1.44, -3.9], [0, 0, 0], { gloss: 0.5 });
    S(bev(0.09, 0.05, 0.1, 0.012), D, PT, [6.245, 1.215, -3.86], [0, 0, 0], { gloss: 0.5 }); S(bev(0.07, 0.02, 0.09, 0.006), 0x1a1a1a, PT, [6.245, 1.185, -3.86]);
    S(cylG(0.02, 0.024, 0.05, 12), 0x1a1a1a, LE, [6.245, 1.44, -3.785], [Math.PI / 2, 0, 0]); S(cylG(0.016, 0.016, 0.02, 10), 0xa8acb0, M, [6.245, 1.44, -3.752], [Math.PI / 2, 0, 0], { gloss: 0.8 });
    S(cylG(0.003, 0.003, 0.06, 6), 0xc8ccd0, M, [6.245, 1.44, -3.712], [Math.PI / 2, 0, 0], { gloss: 0.9 }); S(bev(0.015, 0.03, 0.02, 0.005), 0x1a1a1a, PT, [6.245, 1.38, -3.835]); }
  // on the bench: a toolbox, a jar of screws, a spray can, Lewy's shaker, a sheet of sandpaper
  { const P = put(k, 6.05, -4.55, 0, 0.91), RED = 0xc62828; k.colliders.push({ min: new THREE.Vector3(5.825, 0.91, -4.66), max: new THREE.Vector3(6.275, 1.12, -4.44) });      // (the toolbox: food lands on its lid)
    P(bev(0.45, 0.16, 0.22, 0.012), RED, M, 0, 0.08, 0, [0, 0, 0], { gloss: 0.55 }); P(bev(0.455, 0.05, 0.225, 0.012), shade(RED, 0.9), M, 0, 0.185, 0, [0, 0, 0], { gloss: 0.55 });
    P(bev(0.46, 0.006, 0.23, 0.002), 0x7a1414, M, 0, 0.16, 0, [0, 0, 0], { gloss: 0.4 });
    for (const s of [-1, 1]) { P(bev(0.03, 0.04, 0.008, 0.003), 0xb0b4b8, M, s * 0.16, 0.16, 0.114, [0, 0, 0], { gloss: 0.8 }); P(bev(0.02, 0.05, 0.03, 0.004), DARK, PT, s * 0.12, 0.235, 0); }
    P(cylG(0.01, 0.01, 0.26, 10), DARK, LE, 0, 0.255, 0, [0, 0, Math.PI / 2], { gloss: 0.4 }); }
  { const P = put(k, 5.95, -3.85, 0, 0.91);                                                                     // the screw jar
    P(turned([[0, 0], [0.038, 0], [0.04, 0.008], [0.04, 0.085], [0.034, 0.095], [0.032, 0.1], [0, 0.1]], 16), 0xdde8ee, GL, 0, 0, 0, [0, 0, 0], { gloss: 0.95 });
    P(turned([[0, 0.098], [0.035, 0.098], [0.036, 0.12], [0, 0.12]], 16), 0xd32f2f, PT, 0, 0, 0, [0, 0, 0], { gloss: 0.6 });
    for (let i = 0; i < 14; i++) { const h = (n) => ((i * 7919 + n * 104729) % 1009) / 1009;      // (its own scatter: the level's rnd() stays as it was for everything after the garage)
      P(cylG(0.003, 0.003, 0.03, 5), i % 2 ? 0xb8a060 : 0x9aa0a4, M, (h(1) - 0.5) * 0.05, 0.012 + (i % 4) * 0.012, (h(2) - 0.5) * 0.05, [h(3) * 3, h(4) * 3, h(5) * 3], { gloss: 0.7 }); } }
  { const P = put(k, 6.2, -3.75, 0.4, 0.91);                                                                    // the spray can: domed top, shoulder, the actuator, its straw
    P(turned([[0, 0], [0.028, 0.002], [0.03, 0.01], [0.03, 0.15], [0.022, 0.165], [0.012, 0.172], [0, 0.172]], 16), 0x1e5aa8, M, 0, 0, 0, [0, 0, 0], { gloss: 0.7 });
    P(bev(0.012, 0.02, 0.02, 0.004), 0xffd400, PT, 0, 0.182, 0); P(cylG(0.002, 0.002, 0.08, 4), 0xd32f2f, PL, 0.04, 0.186, 0, [0, 0, Math.PI / 2]); }
  { const P = put(k, 5.85, -5.3, 0, 0.91);                                                                      // Lewy's shaker: ribbed body, screw collar, the neon flip cap
    P(turned([[0, 0], [0.034, 0], [0.036, 0.01], [0.04, 0.15], [0, 0.15]], 16), 0x111111, PT, 0, 0, 0, [0, 0, 0], { gloss: 0.5 });
    for (let i = 0; i < 4; i++) P(new THREE.TorusGeometry(0.0375 + i * 0.0006, 0.0015, 4, 20), 0x2a2a2a, PT, 0, 0.03 + i * 0.03, 0, [Math.PI / 2, 0, 0]);
    P(turned([[0, 0.15], [0.042, 0.15], [0.042, 0.18], [0.03, 0.19], [0, 0.19]], 16), 0x39ff14, PT, 0, 0, 0, [0, 0, 0], { gloss: 0.6 }); P(bev(0.02, 0.01, 0.025, 0.004), 0x39ff14, PT, 0, 0.195, 0.012); }
  S(bev(0.2, 0.002, 0.14, 0.0008), 0xd8a868, PL, [6.1, 0.912, -4.1], [0, 0.3, 0], { gloss: 0.05 }); S(bev(0.2, 0.002, 0.14, 0.0008), 0xc89858, PL, [6.09, 0.914, -4.12], [0, 0.15, 0.03], { gloss: 0.05 });
  k.spawns.push(new THREE.Vector3(5.95, 0.98, -4.2));
  // under the bench: a big red tool chest on castors (drawer fronts with pulls, side handles) and a crate of bottles for the tip
  { const P = put(k, 6.05, -4.9, -Math.PI / 2, 0.04), RED = 0xb71c1c;
    P(bev(0.5, 0.4, 0.4, 0.015), RED, M, 0, 0.22, 0, [0, 0, 0], { gloss: 0.55 }); P(bev(0.51, 0.02, 0.41, 0.006), 0x1a1a1a, M, 0, 0.43, 0);
    for (let i = 0; i < 4; i++) { P(bev(0.46, 0.085, 0.006, 0.003), shade(RED, 1.06), M, 0, 0.075 + i * 0.095, 0.203, [0, 0, 0], { gloss: 0.6 }); P(bev(0.3, 0.012, 0.014, 0.004), 0xb8bcc0, M, 0, 0.1 + i * 0.095, 0.212, [0, 0, 0], { gloss: 0.8 }); }
    for (const s of [-1, 1]) { P(bev(0.016, 0.03, 0.12, 0.005), 0x2a2a2a, M, s * 0.262, 0.36, 0); for (const z of [-0.15, 0.15]) { P(cylG(0.018, 0.018, 0.015, 10), 0x1a1a1a, LE, s * 0.2, -0.018, z, [0, 0, Math.PI / 2]); P(bev(0.03, 0.02, 0.03, 0.004), 0x8a8e92, M, s * 0.2, 0.005, z); } } }
  { const P = put(k, 6.075, -3.95, 0, 0.265), GN = 0x2e7d32;                                                     // the bottle crate: slatted sides, hand holes, the necks
    P(bev(0.45, 0.02, 0.5, 0.006), GN, PT, 0, 0.01, 0, [0, 0, 0], { gloss: 0.35 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { P(bev(0.45, 0.04, 0.012, 0.004), GN, PT, 0, 0.05 + i * 0.075, s * 0.244, [0, 0, 0], { gloss: 0.35 }); P(bev(0.012, 0.04, 0.5, 0.004), GN, PT, s * 0.219, 0.05 + i * 0.075, 0, [0, 0, 0], { gloss: 0.35 }); }
    for (const s of [-1, 1]) for (const t of [-1, 1]) P(bev(0.02, 0.24, 0.02, 0.005), shade(GN, 0.85), PT, s * 0.215, 0.12, t * 0.24);
    for (let i = 0; i < 12; i++) { const bx = -0.15 + (i % 4) * 0.1, bz = -0.16 + Math.floor(i / 4) * 0.16, c = [0x2a5a2a, 0x6a3a1a, 0xd8e8e8][i % 3];
      P(turned([[0, 0], [0.032, 0.004], [0.033, 0.16], [0.016, 0.21], [0.013, 0.25], [0.015, 0.255], [0, 0.255]], 12), c, GL, bx, 0.02, bz, [0, 0, 0], { gloss: 0.9 }); } }

  // ================= metal shelving on the back wall, left of the window =================
  // boltless steel shelving: slotted angle uprights with plastic feet, beams along each shelf, chipboard decks
  { const x0 = 2.55, x1 = 4.35, z0 = -5.47, z1 = -5.01, SH = 0x9aa0a8;
    for (const x of [x0, x1]) for (const z of [z0, z1]) { const sx = x === x0 ? 1 : -1, sz = z === z0 ? 1 : -1;
      S(bev(0.035, 2.0, 0.003, 0.001), STEEL, M, [x, 1.0, z], [0, 0, 0], { gloss: 0.5 }); S(bev(0.003, 2.0, 0.035, 0.001), STEEL, M, [x, 1.0, z]);
      for (let y = 0.1; y < 1.95; y += 0.075) S(bev(0.004, 0.022, 0.008, 0.001), 0x3a3e42, M, [x + sx * 0.002, y, z + sz * 0.012]);
      S(bev(0.04, 0.012, 0.04, 0.004), 0x1a1a1a, LE, [x, 0.006, z]); }
    const levels = [0.15, 0.6, 1.05, 1.5, 1.95];
    for (const y of levels) { S(bev(x1 - x0 - 0.04, 0.016, z1 - z0 - 0.02, 0.003), 0xb89a70, W, [(x0 + x1) / 2, y, (z0 + z1) / 2], [0, 0, 0], { gloss: 0.15 });
      for (const z of [z0, z1]) S(bev(x1 - x0, 0.035, 0.012, 0.002), SH, M, [(x0 + x1) / 2, y - 0.006, z], [0, 0, 0], { gloss: 0.5 });
      for (const x of [x0, x1]) S(bev(0.012, 0.035, z1 - z0, 0.002), SH, M, [x, y - 0.006, (z0 + z1) / 2], [0, 0, 0], { gloss: 0.5 });
      k.colliders.push({ min: new THREE.Vector3(x0, y - 0.0125, z0), max: new THREE.Vector3(x1, y + 0.0125, z1) }); }
    k.blockers.push({ x0, x1, z0, z1, y1: 2 });
    // what's on it: card boxes with flaps and tape, labelled; tubs and bottles
    const box = (x, y, w, h, label, col = CARD) => { const P = put(k, x, z0 + 0.23, 0, y + 0.008);
      P(bev(w, h, 0.38, 0.006), col, PL, 0, h / 2, 0, [0, 0, 0], { gloss: 0.08 });
      for (const s of [-1, 1]) P(bev(w * 0.5, 0.004, 0.37, 0.0015), shade(col, 0.92), PL, s * w * 0.25, h + 0.002, 0, [0, 0, s * 0.04], { gloss: 0.08 });
      P(bev(0.05, 0.002, 0.39, 0.0008), 0xc8b088, PL, 0, h + 0.005, 0, [0, 0, 0], { gloss: 0.5 }); P(bev(0.05, h * 0.6, 0.002, 0.0008), 0xc8b088, PL, 0, h * 0.7, 0.191, [0, 0, 0], { gloss: 0.5 });
      if (label) sign(label, Math.min(w - 0.06, 0.4), 0.08, [x, y + h * 0.55, z0 + 0.424], [0, 0, 0], { bg: '#f4f0e6', fg: '#222', border: null }); };
    box(2.85, 0.15, 0.5, 0.36, 'XMAS DECS'); box(3.45, 0.15, 0.55, 0.36, 'IAN\'S FLIES'); box(4.05, 0.15, 0.5, 0.3, 'LEWY TROPHIES');
    box(2.8, 0.6, 0.42, 0.3, 'CABLES?!'); box(3.28, 0.6, 0.4, 0.24, '', 0xa07848);
    const tub = (x, y, z, r, h, col, lid, band) => { const P = put(k, x, z, 0, y); k.colliders.push({ min: new THREE.Vector3(x - r, y, z - r), max: new THREE.Vector3(x + r, y + h + r * 0.02, z + r) });      // (solid: food lands on the lid)
      P(turned([[0, 0], [r * 0.92, 0], [r, r * 0.08], [r, h * 0.86], [r * 0.97, h * 0.88], [0, h * 0.88]], 20), col, PT, 0, 0, 0, [0, 0, 0], { gloss: 0.55 });
      P(turned([[0, h * 0.86], [r * 1.02, h * 0.86], [r * 1.03, h], [r * 0.95, h + r * 0.02], [0, h + r * 0.02]], 20), lid, PT, 0, 0, 0, [0, 0, 0], { gloss: 0.6 });
      for (let i = 0; i < 3; i++) P(new THREE.TorusGeometry(r * 1.03, 0.0015, 4, 24), shade(lid, 0.8), PT, 0, h * (0.89 + i * 0.035), 0, [Math.PI / 2, 0, 0]);
      if (band != null) P(new THREE.CylinderGeometry(r * 1.012, r * 1.012, h * 0.36, 20, 1, true), band, PL, 0, h * 0.45, 0, [0, 0, 0], { gloss: 0.4 }); };
    for (let i = 0; i < 4; i++) tub(3.68 + i * 0.18, 0.613, -5.19, 0.085, 0.2, 0xf4f4f4, 0xe8e8e8, [0xd32f2f, 0x1e5aa8, 0x2e7d32, 0xffd400][i]);
    for (let i = 0; i < 2; i++) tub(2.75 + i * 0.28, 1.063, -5.21, 0.11, 0.3, 0x111111, 0x1a1a1a, i === 1 ? 0x39ff14 : 0xffffff);
    sign('WHEY', 0.14, 0.06, [3.03, 1.2, -5.09], [0, 0, 0], { bg: '#111', fg: '#39ff14', border: null, size: 60 });
    for (let i = 0; i < 6; i++) { const P = put(k, 3.6 + i * 0.12, -5.14, 0.3 * i, 1.063), c = [0x1e88e5, 0xd32f2f, 0xffd400, 0x2e7d32][i % 4];      // spray cans
      P(turned([[0, 0], [0.028, 0.002], [0.03, 0.012], [0.03, 0.18], [0.02, 0.2], [0, 0.2]], 14), c, M, 0, 0, 0, [0, 0, 0], { gloss: 0.7 }); P(turned([[0, 0.195], [0.021, 0.195], [0.021, 0.24], [0.016, 0.245], [0, 0.245]], 12), 0x111111, PT, 0, 0, 0); }
    box(4.2, 1.05, 0.22, 0.22, '', 0x1e5aa8);
    for (let i = 0; i < 4; i++) { const P = put(k, 2.75 + i * 0.12, -5.19, 0, 1.513);                                                           // screenwash: a jerrycan with its handle and cap
      P(bev(0.1, 0.26, 0.09, 0.02, 2), 0x1e88e5, PT, 0, 0.13, 0, [0, 0, 0], { gloss: 0.6 }); P(bev(0.02, 0.05, 0.03, 0.008), 0x1e88e5, PT, 0, 0.28, -0.02);
      P(cylG(0.016, 0.016, 0.03, 10), 0xf4f4f4, PT, 0.02, 0.275, 0.02); P(bev(0.07, 0.1, 0.003, 0.001), 0xffffff, PL, 0, 0.12, 0.046); }
    box(3.55, 1.5, 0.7, 0.32, 'GARDEN STUFF (IAN)'); box(4.15, 1.5, 0.3, 0.2, '');
    k.spawns.push(new THREE.Vector3(3.3, 1.12, -5.19));
  }

  // ================= chest freezer under the window (every garage has one) =================
  // the rounded white cabinet, its lid with the seal line and the recessed handle, hinges at the back, the thermostat
  // panel's lights, the kick grille, levelling feet
  { const P = put(k, 5.05, -5.16, 0), WH = 0xf2f2ee;
    P(bev(1.1, 0.8, 0.6, 0.04, 3), WH, PT, 0, 0.44, 0, [0, 0, 0], { gloss: 0.5 }); P(bev(1.12, 0.07, 0.62, 0.03, 3), 0xe8e8e4, PT, 0, 0.88, 0, [0, 0, 0], { gloss: 0.5 });
    P(bev(1.1, 0.012, 0.6, 0.005), 0x9a9a98, LE, 0, 0.843, 0); P(bev(0.3, 0.035, 0.03, 0.01), 0xbbbbbb, PT, 0, 0.82, 0.31, [0, 0, 0], { gloss: 0.6 });
    for (const s of [-1, 1]) P(bev(0.08, 0.04, 0.03, 0.006), 0xc8c8c4, M, s * 0.38, 0.86, -0.31, [0, 0, 0], { gloss: 0.6 });
    P(bev(0.16, 0.05, 0.01, 0.004), 0xdedede, PT, -0.4, 0.6, 0.302); P(new THREE.SphereGeometry(0.006, 8, 4), 0x2ecc40, GL, -0.44, 0.6, 0.308, [0, 0, 0], { gloss: 0.9 }); P(new THREE.SphereGeometry(0.006, 8, 4), 0xff9800, GL, -0.4, 0.6, 0.308, [0, 0, 0], { gloss: 0.9 });
    P(cylG(0.012, 0.012, 0.012, 10), 0x888888, PT, -0.35, 0.6, 0.306, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) P(bev(0.006, 0.05, 0.004, 0.0015), 0x6a6a68, PT, -0.4 + i * 0.1, 0.08, 0.301);
    for (const s of [-1, 1]) for (const t of [-1, 1]) P(cylG(0.02, 0.022, 0.04, 10), 0x2a2a2a, LE, s * 0.5, 0.02, t * 0.25); }
  k.blockers.push({ x0: 4.48, x1: 5.62, z0: -5.47, z1: -4.84, y1: 0.92 });
  sign('IAN\'S BAIT — NOT FOOD, RONNIE', 0.6, 0.1, [5.05, 0.916, -5.16], [-Math.PI / 2, 0, 0], { bg: '#fff', fg: '#c62828', border: '#c62828', size: 34 });
  { const P = put(k, 5.45, -5.1, 0.5, 0.915);                                                                    // a can of pop on the lid
    P(turned([[0, 0.004], [0.022, 0], [0.029, 0.002], [0.033, 0.01], [0.033, 0.106], [0.028, 0.118], [0.0275, 0.122], [0, 0.12]], 20), 0xc8102e, M, 0, 0, 0, [0, 0, 0], { gloss: 0.7 });
    P(bev(0.012, 0.0012, 0.02, 0.0005), 0xc8ccd0, M, 0, 0.1215, 0.006, [0, 0, 0], { gloss: 0.8 }); }

  // ================= Lewis's gym corner: bench, barbell, plates, dumbbells, kettlebells, mat, punch bag =================
  { const bx = 4.75, bz = -3.75;
    // interlocking rubber gym tiles (the jigsaw joints as darker lines), flecked
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) S(bev(0.8, 0.014, 0.5, 0.003), shade(0x1a1a1a, 1 + ((i + j) % 2) * 0.12), LE, [bx - 0.5 + i * 0.8, 0.007, bz - 0.25 + j * 0.5], [0, 0, 0], { gloss: 0.12 });
    // the flat bench: a padded seat (piping, stitching) on a steel frame with feet and end caps
    { const P = put(k, bx, bz, 0);
      P(bev(1.15, 0.07, 0.3, 0.03, 3), 0x111111, LE, 0, 0.48, 0, [0, 0, 0], { gloss: 0.45 }); P(bev(1.13, 0.02, 0.28, 0.006), 0x2a2a2a, PL, 0, 0.44, 0);
      for (const s of [-1, 1]) P(bev(1.1, 0.003, 0.003, 0.001), 0x3a3a3a, FABRIC_(), 0, 0.497, s * 0.13);
      P(bev(1.0, 0.05, 0.08, 0.01), 0x2a2a2a, M, 0, 0.41, 0, [0, 0, 0], { gloss: 0.5 });
      for (const dx of [-0.45, 0.45]) { P(bev(0.06, 0.38, 0.06, 0.01), STEEL, M, dx, 0.2, 0, [0, 0, 0], { gloss: 0.6 }); P(bev(0.06, 0.04, 0.42, 0.01), STEEL, M, dx, 0.02, 0, [0, 0, 0], { gloss: 0.6 });
        for (const s of [-1, 1]) P(bev(0.065, 0.045, 0.02, 0.006), 0x111111, LE, dx, 0.022, s * 0.215); } }
    // the rack: two square uprights with J-hooks, a spotter arm each, splayed feet with bolts
    for (const dz of [-0.45, 0.45]) { const x = bx - 0.55, z = bz + dz;
      S(bev(0.05, 1.1, 0.05, 0.008), DARK, M, [x, 0.55, z], [0, 0, 0], { gloss: 0.4 });
      for (let y = 0.3; y < 1.08; y += 0.07) S(new THREE.CylinderGeometry(0.006, 0.006, 0.052, 8).rotateZ(Math.PI / 2), 0x111111, M, [x, y, z]);
      S(bev(0.1, 0.03, 0.08, 0.008), DARK, M, [x + 0.05, 0.95, z], [0, 0, 0], { gloss: 0.4 }); S(bev(0.02, 0.06, 0.08, 0.005), DARK, M, [x + 0.095, 0.985, z], [0, 0, 0], { gloss: 0.4 });
      S(bev(0.06, 0.012, 0.075, 0.004), 0x1a1a1a, LE, [x + 0.05, 0.968, z]);
      S(bev(0.3, 0.04, 0.05, 0.008), DARK, M, [x, 0.02, z], [0, 0, 0], { gloss: 0.4 }); S(bev(0.05, 0.04, 0.3, 0.008), DARK, M, [x, 0.02, z], [0, 0, 0], { gloss: 0.4 });
      for (const s of [-1, 1]) S(cylG(0.01, 0.01, 0.01, 6), 0x9aa0a4, M, [x + s * 0.12, 0.045, z], [0, 0, 0], { gloss: 0.6 }); }
    // the bar (knurled grips, sleeves, collars) and its plates: hub, raised rim, the lettering ring
    { const y = 0.99, x = bx - 0.5;
      S(cylG(0.014, 0.014, 1.3, 12), 0xc8ccd0, M, [x, y, bz], [Math.PI / 2, 0, 0], { gloss: 0.85 });
      for (const s of [-1, 1]) { S(cylG(0.0145, 0.0145, 0.28, 12), 0x9aa0a6, M, [x, y, bz + s * 0.3], [Math.PI / 2, 0, 0], { gloss: 0.4 });
        S(cylG(0.025, 0.025, 0.3, 14), 0xd0d4d8, M, [x, y, bz + s * 0.8], [Math.PI / 2, 0, 0], { gloss: 0.9 }); S(cylG(0.035, 0.035, 0.03, 16), 0xb0b4b8, M, [x, y, bz + s * 0.64], [Math.PI / 2, 0, 0], { gloss: 0.8 });
        for (let i = 0; i < 2; i++) { const r = 0.21 - i * 0.04, c = i ? 0x1e5aa8 : 0xc62828;
          S(turned([[0.026, -0.02], [r - 0.012, -0.02], [r, -0.012], [r, 0.012], [r - 0.012, 0.02], [r * 0.82, 0.02], [r * 0.8, 0.012], [0.07, 0.012], [0.06, 0.02], [0.026, 0.02], [0.026, -0.02]], 28), c, LE, [x, y, bz + s * (0.68 + i * 0.045)], [Math.PI / 2, 0, 0], { gloss: 0.35 });
          S(new THREE.TorusGeometry(r * 0.66, 0.0025, 4, 28), 0xf4f4f4, PT, [x, y, bz + s * (0.68 + i * 0.045 + 0.016)], [0, 0, 0]); }
        S(cylG(0.04, 0.04, 0.035, 14), 0x1a1a1a, LE, [x, y, bz + s * 0.77], [Math.PI / 2, 0, 0], { gloss: 0.3 }); } }
    k.blockers.push({ x0: bx - 0.7, x1: bx + 0.65, z0: bz - 0.95, z1: bz + 0.95, y1: 1.1 });
    // a dumbbell rack (an A-frame with two saddles a pair) and the dumbbells: hex heads, knurled handles
    { const P = put(k, 5.0, -2.64, 0);
      for (const x of [-0.42, 0.42]) { for (const s of [-1, 1]) P(bev(0.04, 0.42, 0.04, 0.006), DARK, M, x, 0.21, s * 0.09, [s * 0.2, 0, 0], { gloss: 0.4 }); P(bev(0.04, 0.04, 0.3, 0.006), DARK, M, x, 0.02, 0); }
      for (const s of [-1, 1]) P(bev(0.9, 0.03, 0.03, 0.006), DARK, M, 0, 0.4, s * 0.09, [0, 0, 0], { gloss: 0.4 });
      for (let i = 0; i < 4; i++) { const x = -0.28 + i * 0.18, r = 0.045 + i * 0.008;
        for (const s of [-1, 1]) { P(cylG(r, r, 0.05 + i * 0.006, 6), 0x222222, LE, x, 0.415 + r, s * 0.08, [Math.PI / 2, 0, 0], { gloss: 0.3 }); P(cylG(r * 0.5, r * 0.5, 0.052 + i * 0.006, 12), 0xb0b4b8, M, x, 0.415 + r, s * 0.08, [Math.PI / 2, 0, 0], { gloss: 0.8 }); }
        P(cylG(0.016, 0.016, 0.12, 10), 0x9aa0a6, M, x, 0.415 + r, 0, [Math.PI / 2, 0, 0], { gloss: 0.45 }); } }
    k.blockers.push({ x0: 4.55, x1: 5.45, z0: -2.78, z1: -2.46, y1: 0.5 });
    // kettlebells: a flat-bottomed ball, the horns and handle, a weight band
    for (const [x, z, s] of [[3.9, -3.0, 1], [4.15, -2.85, 0.8]]) { const P = put(k, x, z, s * 2, 0);
      const ball = new THREE.SphereGeometry(0.11 * s, 18, 12); const q = ball.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < -0.085 * s) q.setY(i, -0.085 * s); ball.computeVertexNormals();
      P(ball, 0x222222, M, 0, 0.085 * s, 0, [0, 0, 0], { gloss: 0.35 });
      P(new THREE.TorusGeometry(0.07 * s, 0.017 * s, 8, 18, Math.PI), 0x2a2a2a, M, 0, 0.19 * s, 0, [0, 0, 0], { gloss: 0.4 });
      for (const t of [-1, 1]) P(cylG(0.017 * s, 0.022 * s, 0.05 * s, 10), 0x2a2a2a, M, t * 0.07 * s, 0.17 * s, 0, [0, 0, 0], { gloss: 0.4 });
      P(new THREE.TorusGeometry(0.108 * s, 0.004, 4, 24), s < 1 ? 0xffd400 : 0xc62828, PT, 0, 0.11 * s, 0, [Math.PI / 2, 0, 0]); }
    // spare plates leaning on the wall
    for (let i = 0; i < 3; i++) { const r = 0.22; S(turned([[0.026, -0.02], [r - 0.012, -0.02], [r, -0.012], [r, 0.012], [r - 0.012, 0.02], [0.07, 0.02], [0.026, 0.02], [0.026, -0.02]], 28), [0x111111, 0x1e5aa8, 0xc62828][i], LE, [6.32 - i * 0.03, 0.25, -3.35], [0, 0, Math.PI / 2 - 0.12], { gloss: 0.35 }); }
    // the punch bag: the bracket bolted up, a swivel, four chains to the D-rings on its top cap, stitched panels, a strap
    { const x = 3.9, z = -4.6;
      S(bev(0.05, 0.05, 0.4, 0.008), DARK, M, [x, 2.42, z], [0, 0, 0], { gloss: 0.4 }); S(cylG(0.012, 0.012, 0.06, 8), 0x8a8e92, M, [x, 2.37, z], [0, 0, 0], { gloss: 0.7 });
      S(new THREE.TorusGeometry(0.02, 0.005, 6, 12), 0x9aa0a4, M, [x, 2.33, z], [0, 0, 0], { gloss: 0.7 });
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78, ex = x + Math.cos(a) * 0.13, ez = z + Math.sin(a) * 0.13;
        rod([x, 2.32, z], [ex, 1.86, ez], 0.004, 0x8a8e92);
        for (let j = 0; j < 7; j++) { const t = (j + 0.5) / 7, px = x + (ex - x) * t, py = 2.32 - 0.46 * t, pz = z + (ez - z) * t;
          S(new THREE.TorusGeometry(0.012, 0.003, 4, 8), 0xa0a4a8, M, [px, py, pz], [0, a + (j % 2) * Math.PI / 2, 0.3], { gloss: 0.7 }); } }
      S(turned([[0, 1.79], [0.178, 1.79], [0.178, 1.8], [0.172, 1.82], [0.16, 1.84], [0, 1.84]], 24), 0x111111, LE, [x, 0, z], [0, 0, 0], { gloss: 0.4 });
      S(turned([[0, 1.12], [0.12, 1.12], [0.165, 1.15], [0.175, 1.2], [0.175, 1.8], [0, 1.8]], 24), 0x8a1a1a, LE, [x, 0, z], [0, 0, 0], { gloss: 0.4 });
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; S(bev(0.003, 0.58, 0.003, 0.001), 0x5a0e0e, PL, [x + Math.cos(a) * 0.176, 1.48, z + Math.sin(a) * 0.176], [0, -a, 0]); }
      for (const y of [1.3, 1.7]) S(new THREE.CylinderGeometry(0.177, 0.177, 0.04, 24, 1, true), 0x111111, LE, [x, y, z], [0, 0, 0], { gloss: 0.3 }); }
    k.blockers.push({ x0: 3.72, x1: 4.08, z0: -4.78, z1: -4.42, y1: 2 });
    // the Ronaldo shrine on the toilet wall: poster, a Portugal flag, LEG DAY
    k.label('', 0.6, 0.85, [4.9, 1.65, -2.476], [0, Math.PI, 0], { tex: posterTex() });
    k.label('', 0.8, 0.5, [5.75, 1.75, -2.476], [0, Math.PI, 0], { tex: flagTex() });
    sign('LEG DAY IS EVERY DAY — LEWY', 0.7, 0.12, [5.75, 1.35, -2.476], [0, Math.PI, 0], { bg: '#111', fg: '#ffd400', border: null, size: 40 });
  }

  // ================= Ian's fishing corner on the left wall, beside the door =================
  { const wx = 2.213;      // (the wall's inside face)
    // the rod rack: a top bar with notches (a block between each rod), a foot tray, screwed to the wall
    for (const y of [1.75, 0.12]) { S(bev(0.06, 0.06, 1.0, 0.008), WOOD, W, [wx + 0.03, y, -4.95], [0, 0, 0], { gloss: 0.25, grain: new THREE.Vector3(0, 0, 1) });
      for (let i = 0; i <= 6; i++) S(bev(0.04, 0.035, 0.03, 0.005), shade(WOOD, 0.85), W, [wx + 0.08, y + 0.012, -5.46 + i * 0.17]); }
    for (let i = 0; i < 6; i++) {
      const z = -5.38 + i * 0.17, len = 2.2, lean = 0.07, bx = wx + 0.07, c = [0x1a1a1a, 0x2e4a2e, 0x3a2a1a][i % 3];
      const at = (t) => [bx + Math.sin(lean) * len * t, 0.05 + Math.cos(lean) * len * t, z];
      k.parts.push(sp(rodG(at(0), at(1), 0.008, 8).scale(1, 1, 1), c, M, [0, 0, 0], [0, 0, 0], { gloss: 0.7 }));
      k.parts.push(sp(new THREE.CylinderGeometry(0.004, 0.012, len * 0.55, 8), c, M, at(0.72), [0, 0, -lean], { gloss: 0.7 }));
      k.parts.push(sp(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 10), 0xc8a878, W, at(0.16), [0, 0, -lean], { gloss: 0.1 }));                // the cork handle
      k.parts.push(sp(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 10), 0x2a2a2a, M, at(0.27), [0, 0, -lean], { gloss: 0.6 }));                 // the reel seat
      for (const t of [0.4, 0.55, 0.68, 0.79, 0.88, 0.95]) { const p = at(t); k.parts.push(sp(new THREE.TorusGeometry(0.012 * (1.2 - t), 0.0015, 4, 10), 0xb0b4b8, M, [p[0] + 0.015, p[1], p[2]], [0, Math.PI / 2, 0], { gloss: 0.8 })); }   // the line guides
      { const p = at(0.27), P = put(k, p[2], 0, 0), C = [0x222222, 0x8a8a8a, 0x1e5aa8][i % 3];                                                   // the reel: foot, body, spool, handle
        k.parts.push(sp(bev(0.03, 0.012, 0.01, 0.003), 0x3a3a3a, M, [p[0] + 0.022, p[1], p[2]])); k.parts.push(sp(new THREE.CylinderGeometry(0.033, 0.033, 0.035, 16), C, M, [p[0] + 0.05, p[1] + 0.01, p[2]], [0, 0, Math.PI / 2], { gloss: 0.6 }));
        k.parts.push(sp(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 14), 0xd8d0b0, PL, [p[0] + 0.05, p[1] + 0.035, p[2]], [0, 0, 0], { gloss: 0.4 }));
        k.parts.push(sp(bev(0.004, 0.04, 0.008, 0.002), 0x333333, M, [p[0] + 0.07, p[1] - 0.005, p[2] + 0.02])); void P; }
    }
    // the waders hung up: boots, legs with knee patches, the chest, braces and their buckles
    S(bev(0.05, 0.05, 0.05, 0.008), DARK, M, [wx + 0.03, 2.05, -4.45]); rod([wx + 0.05, 2.035, -4.45], [wx + 0.06, 1.945, -4.45], 0.004, 0x8a8e92);
    { const GN = 0x2e4a2e;
      S(bev(0.06, 0.62, 0.32, 0.03, 2), GN, LE, [wx + 0.06, 1.62, -4.45], [0, 0, 0], { gloss: 0.35 }); S(bev(0.07, 0.04, 0.33, 0.012), shade(GN, 0.8), LE, [wx + 0.06, 1.93, -4.45]);
      for (const s of [-1, 1]) { S(bev(0.012, 0.36, 0.025, 0.004), 0x1a1a1a, F, [wx + 0.095, 1.84, -4.45 + s * 0.1]); S(bev(0.016, 0.03, 0.035, 0.004), 0x8a8e92, M, [wx + 0.1, 1.82, -4.45 + s * 0.1], [0, 0, 0], { gloss: 0.6 }); }
      for (const dz of [-0.08, 0.08]) { S(bev(0.07, 0.75, 0.13, 0.04, 2), GN, LE, [wx + 0.06, 0.95, -4.45 + dz], [0, 0, 0], { gloss: 0.35 }); S(bev(0.075, 0.14, 0.12, 0.03), shade(GN, 0.75), LE, [wx + 0.065, 1.0, -4.45 + dz]);
        S(bev(0.08, 0.28, 0.14, 0.035, 2), 0x1a2a1a, LE, [wx + 0.07, 0.48, -4.45 + dz], [0, 0, 0], { gloss: 0.4 }); S(bev(0.2, 0.06, 0.13, 0.03), 0x111111, LE, [wx + 0.12, 0.36, -4.45 + dz], [0, 0, 0], { gloss: 0.3 }); } }
    // the landing net: the pole with its grip, the spreader block, the hoop and a cone of mesh
    rod([wx + 0.06, 0.05, -2.95], [wx + 0.1, 1.45, -2.75], 0.011, 0x222222);
    S(cylG(0.016, 0.016, 0.25, 10), 0x111111, LE, [wx + 0.07, 0.3, -2.92], [0.14, 0, 0]);
    S(new THREE.TorusGeometry(0.2, 0.008, 6, 24), 0x222222, M, [wx + 0.1, 1.65, -2.72], [0, Math.PI / 2, 0], { gloss: 0.5 });
    { const g = new THREE.ConeGeometry(0.195, 0.3, 16, 3, true); S(g, 0x3a4a3a, F, [wx + 0.25, 1.65, -2.72], [0, 0, -Math.PI / 2], { gloss: 0.05 }); }
    // the keep net, folded down: its rings stacked, mesh between
    k.blockers.push({ x0: wx, x1: wx + 0.44, z0: -2.95, z1: -2.46, y1: 1.85 });      // (the nets in the corner, clear of the loo's doorway: you walk round them)
    for (let i = 0; i < 5; i++) S(new THREE.TorusGeometry(0.2, 0.006, 4, 24), 0x2a3a2a, M, [wx + 0.24, 0.05 + i * 0.1, -2.69], [Math.PI / 2, 0, 0], { gloss: 0.4 });
    for (const r of [0, -0.004]) S((r ? insideOf : (q) => q)(new THREE.CylinderGeometry(0.198 + r, 0.2 + r, 0.42, 20, 1, true)), 0x3a5a3a, F, [wx + 0.24, 0.26, -2.69], [0, 0, 0], { gloss: 0.05 });      // (the mesh, and its inside: you look down into it)
    // a cantilever tackle box: two trays opening up, the handle, the latch
    { const P = put(k, 2.55, -4.72, 0), GN = 0x2e7d32;
      P(bev(0.45, 0.18, 0.28, 0.012), GN, PT, 0, 0.09, 0, [0, 0, 0], { gloss: 0.45 }); P(bev(0.45, 0.04, 0.28, 0.012), 0x1b5e20, PT, 0, 0.2, 0, [0, 0, 0], { gloss: 0.45 });
      P(bev(0.3, 0.02, 0.03, 0.008), DARK, PT, 0, 0.24, 0); for (const s of [-1, 1]) P(bev(0.02, 0.04, 0.02, 0.005), DARK, PT, s * 0.14, 0.225, 0);
      P(bev(0.05, 0.04, 0.01, 0.004), 0xffd400, PT, 0, 0.17, 0.142); for (const s of [-1, 1]) P(bev(0.006, 0.08, 0.02, 0.002), 0x8a8e92, M, s * 0.2, 0.16, 0.13); }
    // the bait tub: a white tub with a blue snap lid and its tab
    { const P = put(k, 2.9, -4.9, 0);
      P(turned([[0, 0], [0.072, 0], [0.08, 0.095], [0, 0.095]], 18), 0xffffff, PT, 0, 0, 0, [0, 0, 0], { gloss: 0.6 }); P(turned([[0, 0.094], [0.083, 0.094], [0.084, 0.108], [0.078, 0.112], [0, 0.112]], 18), 0x1e5aa8, PT, 0, 0, 0, [0, 0, 0], { gloss: 0.6 });
      P(bev(0.03, 0.004, 0.02, 0.0015), 0x1e5aa8, PT, 0, 0.1, 0.09); }
    // the folding chair against the outside wall: a tube frame, the green canvas seat and back, its arm loops
    { const P = put(k, 1.94, -4.62, Math.PI), GN = 0x2e4a2e;      // (outside, against the wall by the door: it stood in the doorway)
      k.blockers.push({ x0: 1.86, x1: 2.0, z0: -4.88, z1: -4.36, y1: 0.95 });
      for (const s of [-1, 1]) { P(cylG(0.012, 0.012, 0.92, 8), 0x2a2a2a, M, 0.02 * s, 0.46, s * 0.24, [0, 0, s * 0.08], { gloss: 0.5 }); P(cylG(0.012, 0.012, 0.92, 8), 0x2a2a2a, M, -0.02 * s, 0.46, -s * 0.24, [0, 0, s * 0.08], { gloss: 0.5 }); }
      P(bev(0.04, 0.42, 0.48, 0.01, 2), GN, F, 0.005, 0.62, 0, [0, 0, 0], { gloss: 0.05 }); P(bev(0.05, 0.34, 0.46, 0.012, 2), shade(GN, 0.9), F, 0.03, 0.26, 0, [0, 0, 0], { gloss: 0.05 });
      for (const s of [-1, 1]) P(bev(0.06, 0.02, 0.03, 0.006), 0x1a1a1a, LE, 0.03, 0.66, s * 0.25); }
    // wellies by the door: the boot, a darker sole with tread, a buckle strap at the top
    for (const dz of [0, 0.14]) { const P = put(k, 2.4, -3.18 + dz, 0), GN = 0x1a3a1a;
      P(turned([[0, 0.05], [0.055, 0.05], [0.05, 0.25], [0.058, 0.38], [0, 0.38]], 14).scale(1, 1, 1.1), GN, LE, 0, 0, 0.03, [0, 0, 0], { gloss: 0.5 });
      P(bev(0.12, 0.07, 0.26, 0.035, 2), GN, LE, 0, 0.045, -0.02, [0, 0, 0], { gloss: 0.5 }); P(bev(0.125, 0.018, 0.27, 0.008), 0x111111, LE, 0, 0.009, -0.02);
      for (let i = 0; i < 6; i++) P(bev(0.12, 0.006, 0.01, 0.002), 0x0a0a0a, LE, 0, 0.0, -0.13 + i * 0.045); P(bev(0.122, 0.02, 0.012, 0.004), 0x111111, LE, 0, 0.34, 0.03); }
    k.label('', 0.4, 0.3, [wx + 0.04, 1.55, -5.45], [0, Math.PI / 2, 0], { tex: fishPhotoTex() });          // THE fish
    sign('CANVEY LAKE — IAN\'S PEG', 0.55, 0.11, [wx + 0.04, 1.97, -4.95], [0, Math.PI / 2, 0], { bg: '#1e3a5a', fg: '#fff', border: null, size: 40 });
    k.blockers.push({ x0: 2.1, x1: 2.45, z0: -5.55, z1: -4.25, y1: 2 });
  }

  // a bike hanging from the ceiling by its wheels, over the weights: tyres on rims with hubs and spokes, the frame, fork,
  // the saddle and bars (upside down), cranks and the chainring, two ceiling hooks
  { const x = 4.5, z = -4.75, y = 2.05, BL = 0x1e88e5;
    const P3 = (a) => [x + a[0], y + a[1], z + a[2]];
    for (const dz of [-0.5, 0.5]) { const cz = z + dz, cy = y - 0.31;
      S(new THREE.TorusGeometry(0.31, 0.02, 8, 32), 0x111111, LE, [x, cy, cz], [0, Math.PI / 2, 0], { gloss: 0.2 }); S(new THREE.TorusGeometry(0.288, 0.008, 4, 32), 0xb0b4b8, M, [x, cy, cz], [0, Math.PI / 2, 0], { gloss: 0.8 });
      S(cylG(0.02, 0.02, 0.07, 10), 0x8a8e92, M, [x, cy, cz], [0, 0, Math.PI / 2], { gloss: 0.7 });
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; rod([x + (i % 2 ? 0.02 : -0.02), cy, cz], [x, cy + Math.cos(a) * 0.285, cz + Math.sin(a) * 0.285], 0.0012, 0xc8ccd0, M, { gloss: 0.8 }, 3); }
      rod([x, y + 0.08, cz], [x, y - 0.02, cz], 0.005, 0x9aa0a4); S(new THREE.TorusGeometry(0.03, 0.005, 6, 12, Math.PI), 0x9aa0a4, M, [x, y - 0.02, cz], [0, Math.PI / 2, Math.PI], { gloss: 0.7 }); }
    for (const [a, b] of [[[0, -0.31, -0.5], [0, -0.55, -0.05]], [[0, -0.55, -0.05], [0, -0.31, 0.5]], [[0, -0.55, -0.05], [0, -0.7, 0.25]], [[0, -0.7, 0.25], [0, -0.31, -0.5]], [[0, -0.7, 0.25], [0, -0.31, 0.5]]]) rod(P3(a), P3(b), 0.018, BL, PT, { gloss: 0.6 }, 10);
    S(bev(0.06, 0.04, 0.24, 0.02, 2), 0x111111, LE, P3([0, -0.84, 0.25]), [0, 0, 0], { gloss: 0.4 }); rod(P3([0, -0.7, 0.25]), P3([0, -0.82, 0.25]), 0.012, 0x8a8e92);
    rod(P3([0, -0.31, 0.5]), P3([0, -0.62, 0.48]), 0.014, 0x2a2a2a); S(cylG(0.012, 0.012, 0.5, 10), 0x333333, M, P3([0, -0.64, 0.46]), [0, 0, Math.PI / 2], { gloss: 0.6 });
    for (const s of [-1, 1]) S(cylG(0.016, 0.016, 0.1, 10), 0x111111, LE, P3([s * 0.22, -0.64, 0.46]), [0, 0, Math.PI / 2]);
    S(new THREE.TorusGeometry(0.09, 0.006, 4, 24), 0x8a8e92, M, P3([0.03, -0.55, -0.05]), [0, Math.PI / 2, 0], { gloss: 0.8 });
    for (const s of [-1, 1]) { rod(P3([s * 0.026, -0.55, -0.05]), P3([s * 0.06, -0.55 - 0.15 * s, -0.05]), 0.008, 0x8a8e92); S(bev(0.1, 0.015, 0.05, 0.005), 0x1a1a1a, LE, P3([s * 0.09, -0.55 - 0.16 * s, -0.05])); } }
  // tyres stacked in the corner by the toilet wall (tread blocks, the sidewall bead), an extension reel, a mop bucket
  for (let i = 0; i < 3; i++) { const P = put(k, 6.05, -2.75 + (i % 2) * 0.03, i * 0.4, 0.1 + i * 0.2);
    P(turned([[0.18, -0.1], [0.27, -0.1], [0.295, -0.085], [0.3, -0.05], [0.3, 0.05], [0.295, 0.085], [0.27, 0.1], [0.18, 0.1], [0.185, 0.07], [0.185, -0.07], [0.18, -0.1]], 28), 0x1a1a1a, LE, 0, 0, 0, [0, 0, 0], { gloss: 0.15 });
    for (let j = 0; j < 28; j++) { const a = j / 28 * Math.PI * 2; P(bev(0.012, 0.16, 0.03, 0.003), 0x0e0e0e, LE, Math.cos(a) * 0.302, 0, Math.sin(a) * 0.302, [0, -a, 0]); } }
  k.blockers.push({ x0: 5.75, x1: 6.35, z0: -3.05, z1: -2.42, y1: 0.6 });
  { const P = put(k, 3.6, -4.78, 0, 0);
    P(turned([[0, 0], [0.13, 0], [0.14, 0.01], [0.14, 0.17], [0.15, 0.18], [0.15, 0.19], [0, 0.19]], 24), 0xff8f00, PT, 0, 0, 0, [0, 0, 0], { gloss: 0.5 });
    P(cylG(0.06, 0.06, 0.21, 14), 0x333333, LE, 0, 0.1, 0, [0, 0, 0], { gloss: 0.4 });
    for (let i = 0; i < 4; i++) P(new THREE.TorusGeometry(0.1, 0.012, 6, 20), 0x2a2a2a, LE, 0, 0.04 + i * 0.035, 0, [Math.PI / 2, 0, 0], { gloss: 0.4 });
    P(bev(0.09, 0.05, 0.03, 0.008), 0xff8f00, PT, 0, 0.215, 0); P(bev(0.06, 0.04, 0.01, 0.004), 0xf4f4f4, PT, 0, 0.12, 0.147);
    P(new THREE.TorusGeometry(0.05, 0.01, 6, 14, Math.PI), 0x333333, PT, 0, 0.19, 0, [0, Math.PI / 2, 0], { gloss: 0.4 }); }
}
const FABRIC_ = () => F;

// a sheet of pegboard: hardboard brown with a grid of holes
function pegTex() {
  return canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#c8a878'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${120 + Math.random() * 60 | 0},${90 + Math.random() * 40 | 0},50,0.15)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); }
    for (let y = 8; y < h; y += 16) for (let x = 8; x < w; x += 16) { g.fillStyle = '#4a3a28'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,210,0.35)'; g.beginPath(); g.arc(x + 0.8, y + 0.8, 2.6, 0, Math.PI * 0.6); g.fill(); } });
}
function posterTex() {
  return canvasTex(256, 360, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c8102e'); gr.addColorStop(1, '#5a0010'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4d0b0'; g.beginPath(); g.arc(w / 2, 110, 38, 0, 7); g.fill(); g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(w / 2, 92, 38, Math.PI, 0); g.fill();
    g.fillStyle = '#c8102e'; g.fillRect(w / 2 - 70, 150, 140, 130); g.fillStyle = '#1b5e20'; g.fillRect(w / 2 - 70, 150, 30, 130);
    g.fillStyle = '#f4d0b0'; g.save(); g.translate(w / 2 - 80, 165); g.rotate(-0.9); g.fillRect(-12, -70, 24, 80); g.restore(); g.save(); g.translate(w / 2 + 80, 165); g.rotate(0.9); g.fillRect(-12, -70, 24, 80); g.restore();   // arms out: SIU
    g.fillStyle = '#ffd400'; g.font = '900 40px Impact, sans-serif'; g.textAlign = 'center'; g.fillText('SIUUUU', w / 2, 330); g.font = '900 64px Impact, sans-serif'; g.fillStyle = '#fff'; g.fillText('7', w / 2, 250);
  });
}
function flagTex() {
  return canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#046a38'; g.fillRect(0, 0, w * 0.4, h); g.fillStyle = '#da291c'; g.fillRect(w * 0.4, 0, w * 0.6, h); g.fillStyle = '#ffe900'; g.beginPath(); g.arc(w * 0.4, h / 2, 34, 0, 7); g.fill(); g.fillStyle = '#da291c'; g.fillRect(w * 0.4 - 18, h / 2 - 22, 36, 44); g.fillStyle = '#fff'; g.fillRect(w * 0.4 - 12, h / 2 - 14, 24, 28); });
}
function fishPhotoTex() {
  return canvasTex(200, 150, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#7ec0f0'; g.fillRect(8, 8, w - 16, 70); g.fillStyle = '#4a7a3a'; g.fillRect(8, 78, w - 16, 44);
    g.fillStyle = '#6a7a3a'; g.beginPath(); g.ellipse(w / 2, 70, 60, 20, -0.1, 0, 7); g.fill(); g.beginPath(); g.moveTo(w / 2 + 56, 70); g.lineTo(w / 2 + 80, 55); g.lineTo(w / 2 + 80, 85); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(w / 2 - 40, 66, 3, 0, 7); g.fill();
    g.fillStyle = '#222'; g.font = '700 13px Arial'; g.textAlign = 'center'; g.fillText('CANVEY 2019 — 34lb (EST.)', w / 2, 140);
  });
}
