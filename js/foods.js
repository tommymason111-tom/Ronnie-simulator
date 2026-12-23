// Food & veg: low-poly merged meshes + a tiny custom physics engine
// (sphere vs. room/furniture boxes). No physics library needed.
import * as THREE from 'three';
import { FOODS, TUNING, pickJunk, VEG_TYPES } from './config.js';
import { part, merge, vcLambert, cyl, sph, box, sealSolid } from './geo.js';
import { energyCan, pickVariant } from './energycan.js';
import { lidlLogo } from './brands.js';
import { batMesh } from './pingpong.js';
import { HI, foodMat, foodPrintMat, PRINTED, noise, lumpy, paint, darken } from './foodmodels.js';
import { biteCutSteps, biteDir, farSteps, farPre, piecesMemo, solidOnly, foodStats, biteStats, RICH, FAR_TRIS, FAR_RICH, FAR_DISTANT, DISTANT_M } from './foodcut.js';      // (the heavy sums)
export { biteDir, biteStats, foodStats, DISTANT_M };
import * as backroom from './backroom.js';      // (...done off the game's own thread)
import { HI2 } from './foodveg.js';
import { roomNum } from './roomopts.js';
import { pintGeo, pintGeoLow, pintMat, glassMaterial } from './pint.js';
import { brandLambert, setPrintUV, atlasUV, brandPrint, cadburyWrapper } from './brands.js';
import { loadSfx } from './audio.js';
import { sp, bev, turned, surfMat, WOOD } from './levels/surface.js';
import { PROP, propGeo, addItemNodes } from './weapons/items.js';
import { NEW_ON, newFood, itemObject, displayParts, whenReady, pickNew, footOf } from './newitems.js';

// ---------- geometry ----------
function burgerGeo() {
  const p = [];
  p.push(part(cyl(0.062, 0.058, 0.025, 20), 0xd9933f, [0, -0.032, 0]));                 // bottom bun
  p.push(part(cyl(0.066, 0.066, 0.02, 20), 0x5a2e14, [0, -0.012, 0]));                  // patty
  p.push(part(box(0.11, 0.004, 0.11), 0xffc21a, [0, 0.0, 0], [0, 0.6, 0]));               // cheese
  p.push(part(cyl(0.07, 0.07, 0.006, 14), 0x4caf3c, [0, 0.006, 0]));                    // lettuce
  p.push(part(cyl(0.05, 0.05, 0.008, 12), 0xd8352a, [0.01, 0.013, 0.005]));             // tomato
  const top = new THREE.SphereGeometry(0.064, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  p.push(part(top, 0xe0a04a, [0, 0.015, 0], [0, 0, 0], [1, 0.62, 1]));                   // top bun
  for (let i = 0; i < 9; i++) {
    const a = i * 2.3, r = 0.015 + (i % 3) * 0.013;
    p.push(part(sph(0.004, 4, 3), 0xfff4d6, [Math.cos(a) * r, 0.015 + 0.04 * Math.sqrt(1 - (r / 0.064) ** 2) * 0.95, Math.sin(a) * r], [0, 0, 0], [1.6, 0.6, 1]));
  }
  return merge(p);
}

function pizzaGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.09); s.lineTo(-0.07, -0.07); s.lineTo(0.07, -0.07); s.lineTo(0, 0.09);
  const slab = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
  const p = [];
  p.push(part(slab, 0xf2b233, [0, -0.006, 0.0], [-Math.PI / 2, 0, 0]));               // cheesy slice (flat, point toward -z)
  p.push(part(cyl(0.012, 0.012, 0.15, 8), 0xc9852f, [0, 0.002, 0.07], [0, 0, Math.PI / 2])); // crust
  for (const [x, z] of [[0, -0.03], [-0.025, 0.03], [0.028, 0.035], [0.0, 0.01]])
    p.push(part(cyl(0.014, 0.014, 0.004, 10), 0xb3261e, [x, 0.008, z]));                // pepperoni
  return merge(p);
}

function doughnutGeo() {
  const p = [];
  p.push(part(new THREE.TorusGeometry(0.04, 0.02, 10, 22), 0xd9a05b, [0, 0, 0], [Math.PI / 2, 0, 0]));
  const icing = new THREE.TorusGeometry(0.04, 0.021, 8, 22, Math.PI * 2);
  p.push(part(icing, 0xff6fae, [0, 0.006, 0], [Math.PI / 2, 0, 0], [1.02, 1.02, 0.75]));
  const cols = [0xffffff, 0x3fc1ff, 0xfff04a, 0x7cff6a, 0xff4040];
  for (let i = 0; i < 18; i++) {
    const a = i * 0.349 + (i % 2) * 0.1, r = 0.032 + (i % 3) * 0.008;
    p.push(part(box(0.008, 0.003, 0.003), cols[i % cols.length], [Math.cos(a) * r, 0.022, Math.sin(a) * r], [0, i * 1.1, 0]));
  }
  return merge(p);
}

function broccoliGeo() {
  const p = [];
  p.push(part(cyl(0.012, 0.018, 0.07, 8), 0x9ccc65, [0, -0.03, 0]));
  const greens = [0x2e7d32, 0x388e3c, 0x1b5e20];
  const blobs = [[0, 0.03, 0, 0.034], [0.028, 0.018, 0.01, 0.026], [-0.026, 0.02, 0.008, 0.026], [0.006, 0.02, 0.028, 0.025], [0.004, 0.018, -0.027, 0.025]];
  blobs.forEach(([x, y, z, r], i) => p.push(part(new THREE.IcosahedronGeometry(r, 1), greens[i % 3], [x, y, z])));
  // angry googly eyes + eyebrows
  for (const s of [-1, 1]) {
    p.push(part(sph(0.011, 8, 6), 0xffffff, [s * 0.013, 0.03, 0.03]));
    p.push(part(sph(0.005, 6, 4), 0x000000, [s * 0.012, 0.029, 0.04]));
    p.push(part(box(0.016, 0.004, 0.004), 0x0b2a0b, [s * 0.013, 0.045, 0.036], [0, 0, s * -0.5]));
  }
  return merge(p);
}

function carrotGeo() {
  const g = new THREE.ConeGeometry(0.018, 0.14, 10); g.rotateX(Math.PI / 2);
  return merge([part(g, 0xff7a1a), part(new THREE.ConeGeometry(0.012, 0.04, 6), 0x3fa34d, [0, 0, -0.085], [-Math.PI / 2, 0, 0]), part(new THREE.ConeGeometry(0.008, 0.035, 5), 0x2e8b3d, [0.006, 0.004, -0.08], [-Math.PI / 2, 0, 0.5])]);
}
function celeryGeo() {
  const p = [part(cyl(0.012, 0.014, 0.2, 8), 0x9ccc65, [0, 0, 0], [Math.PI / 2, 0, 0])];
  for (let i = 0; i < 4; i++) p.push(part(new THREE.IcosahedronGeometry(0.014, 0), 0x6aaa3a, [(i - 1.5) * 0.008, 0.008, -0.1]));
  return merge(p);
}
function sproutGeo() {
  return merge([part(new THREE.IcosahedronGeometry(0.028, 1), 0x7cb342), part(new THREE.IcosahedronGeometry(0.02, 1), 0x9ccc65, [0.01, 0.012, 0.01]), part(cyl(0.006, 0.008, 0.012, 6), 0xc5e1a5, [0, -0.028, 0])]);
}
// a pint of Guinness: built in pint.js, the one pint the whole game uses (pintGeoLow far away, pintGeo near)
// protein shake: white tub-bottle with a red lid
function shakeGeo() {
  return merge([part(cyl(0.035, 0.035, 0.13, 16), 0xf2f2f2), part(cyl(0.037, 0.037, 0.03, 16), 0xd32f2f, [0, 0.075, 0]), part(box(0.05, 0.05, 0.002), 0x1565c0, [0, 0, 0.035])]);
}

// ---------- more fast food & snacks ----------
function hotdogGeo() {
  const bun = new THREE.CapsuleGeometry(0.026, 0.11, 4, 10); bun.rotateZ(Math.PI / 2);
  const dog = new THREE.CapsuleGeometry(0.014, 0.13, 4, 8); dog.rotateZ(Math.PI / 2);
  const p = [part(bun, 0xe0a04a, [0, -0.008, 0], [0, 0, 0], [1, 0.8, 1]), part(dog, 0xa8442a, [0, 0.014, 0])];
  for (let i = 0; i < 6; i++) p.push(part(box(0.022, 0.004, 0.006), i % 2 ? 0xffd21a : 0xd8352a, [-0.05 + i * 0.02, 0.029, (i % 2 - 0.5) * 0.008], [0, (i % 2 ? 0.6 : -0.6), 0]));
  return merge(p);
}
function friesGeo() {
  const p = [part(cyl(0.04, 0.03, 0.07, 4), 0xd32f2f, [0, -0.02, 0], [0, Math.PI / 4, 0], [1, 1, 0.6])];
  p.push(part(box(0.03, 0.02, 0.003), 0xffd21a, [0, -0.012, 0.022]));
  for (let i = 0; i < 12; i++) p.push(part(box(0.008, 0.07, 0.008), i % 3 ? 0xffcf40 : 0xf0b020, [((i % 4) - 1.5) * 0.012, 0.03 + (i % 3) * 0.006, ((i >> 2) - 1) * 0.008], [(i % 2 - 0.5) * 0.25, 0, ((i % 3) - 1) * 0.15]));
  return merge(p);
}
function kebabGeo() {      // doner in pitta, wrapped in paper
  const p = [part(cyl(0.036, 0.026, 0.13, 14), 0xf1d9a8, [0, -0.005, 0])];
  p.push(part(cyl(0.038, 0.028, 0.08, 14), 0xffffff, [0, -0.03, 0]), part(cyl(0.0385, 0.035, 0.012, 14), 0x1565c0, [0, 0.0, 0]));
  p.push(part(new THREE.IcosahedronGeometry(0.03, 1), 0x8b4a2b, [0, 0.062, 0], [0, 0, 0], [1.1, 0.6, 1.1]));
  p.push(part(new THREE.IcosahedronGeometry(0.016, 0), 0x6fbf3f, [0.014, 0.072, 0.01]));
  p.push(part(new THREE.IcosahedronGeometry(0.013, 0), 0xd8352a, [-0.014, 0.074, -0.004]));
  p.push(part(new THREE.IcosahedronGeometry(0.013, 0), 0xffffff, [0.0, 0.078, -0.016]));
  return merge(p);
}
function chickenGeo() {
  const p = [part(new THREE.IcosahedronGeometry(0.035, 1), 0xc7782a, [0, 0, 0.02], [0, 0, 0], [1, 0.85, 1.4])];
  p.push(part(cyl(0.008, 0.01, 0.06, 8), 0xf3ead8, [0, 0, -0.04], [Math.PI / 2, 0, 0]));
  p.push(part(sph(0.012, 8, 6), 0xf3ead8, [0, 0, -0.072]));
  for (let i = 0; i < 6; i++) p.push(part(new THREE.IcosahedronGeometry(0.012, 0), 0xa85d1c, [Math.cos(i) * 0.025, Math.sin(i * 2) * 0.02, 0.02 + Math.sin(i) * 0.03]));
  return merge(p);
}
function tacoGeo() {
  const shell = new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16, 1, true, 0, Math.PI); shell.rotateZ(Math.PI / 2); shell.rotateY(Math.PI / 2);
  const p = [part(shell, 0xf2c14e, [0, 0, 0], [0, 0, 0], [1, 1, 1])];
  p.push(part(box(0.1, 0.02, 0.022), 0x7a3b1a, [0, 0.0, 0]));
  p.push(part(box(0.1, 0.012, 0.024), 0x6fbf3f, [0, 0.014, 0]));
  p.push(part(box(0.08, 0.008, 0.02), 0xffd21a, [0, 0.022, 0]));
  return merge(p);
}
function crispsGeo() {      // (far away, until the close-up's simplified shape takes over: the bag, the Walkers print on its front)
  const p = [part(box(0.09, 0.12, 0.03), 0x1565c0, [0, 0, 0], [0, 0, 0], [1, 1, 1])];
  p.push(part(box(0.092, 0.012, 0.012), 0x0d47a1, [0, 0.064, 0]), part(box(0.092, 0.012, 0.012), 0x0d47a1, [0, -0.064, 0]));
  p.forEach((g, k) => setPrintUV(g, k ? null : (v, n) => n.z > 0.5 ? atlasUV('bag', (v.x + 0.045) / 0.09, (0.055 - v.y) / 0.11) : null));
  return merge(p);
}
function chocGeo() {
  const p = [part(box(0.13, 0.012, 0.045), 0x5b3a1e)];
  for (let i = 0; i < 4; i++) p.push(part(box(0.028, 0.006, 0.04), 0x6e4626, [-0.045 + i * 0.03, 0.008, 0]));
  p.push(part(box(0.08, 0.016, 0.047), 0x3d1a6e, [0.026, 0.002, 0]));                   // half-peeled wrapper (Cadbury purple)
  p.push(part(box(0.04, 0.002, 0.02), 0xffffff, [0.03, 0.011, 0]));
  return merge(p);
}
function cookieGeo() {
  const p = [part(cyl(0.045, 0.045, 0.012, 16), 0xc98b4a)];
  for (let i = 0; i < 8; i++) p.push(part(new THREE.IcosahedronGeometry(0.006, 0), 0x3b2412, [Math.cos(i * 2.4) * (0.012 + (i % 3) * 0.01), 0.007, Math.sin(i * 2.4) * (0.012 + (i % 3) * 0.01)]));
  return merge(p);
}
function icecreamGeo() {
  const cone = new THREE.ConeGeometry(0.025, 0.09, 10); cone.rotateX(Math.PI);
  return merge([part(cone, 0xd9a05b, [0, -0.03, 0]), part(sph(0.03, 12, 8), 0xffc0d8, [0, 0.025, 0]), part(sph(0.024, 10, 6), 0xfff3d6, [0, 0.055, 0]), part(sph(0.007, 6, 4), 0xd32f2f, [0, 0.08, 0]), part(box(0.006, 0.05, 0.012), 0x5b3a1e, [0.01, 0.07, 0], [0, 0, -0.4])]);
}
function sausageRollGeo() {
  const pastry = new THREE.CapsuleGeometry(0.028, 0.08, 4, 10); pastry.rotateZ(Math.PI / 2);
  const p = [part(pastry, 0xe8b25a, [0, 0, 0], [0, 0, 0], [1, 0.85, 1]), part(cyl(0.016, 0.016, 0.004, 10), 0xc98060, [0.068, 0, 0], [0, 0, Math.PI / 2])];
  for (let i = 0; i < 4; i++) p.push(part(box(0.004, 0.003, 0.04), 0xb7782a, [-0.03 + i * 0.02, 0.024, 0], [0, 0.4, 0]));
  return merge(p);
}
// far-away versions of the newer fast food (the detailed ones are in foodmodels.js)
const lowNew = {
  nuggets: () => merge([part(box(0.09, 0.05, 0.06), 0xd32f2f, [0, -0.025, 0]), part(sph(0.03, 8, 6), 0xd9902e, [0, 0.004, 0], [0, 0, 0], [1.4, 0.5, 0.9])]),
  pasty: () => merge([part(sph(0.05, 12, 8, 0, Math.PI), 0xe0a050, [0, -0.012, 0], [0, 0, 0], [1.25, 0.62, 0.6])]),
  onionrings: () => merge([part(cyl(0.05, 0.05, 0.016, 12), 0xf5f0e0, [0, -0.006, 0], [0, 0, 0], [1.2, 1, 0.85]), part(new THREE.TorusGeometry(0.02, 0.0075, 6, 12), 0xe0a040, [0, 0.008, 0], [Math.PI / 2, 0, 0])]),
  burrito: () => merge([part(new THREE.CapsuleGeometry(0.028, 0.1, 3, 8).rotateZ(Math.PI / 2), 0xf2dcae), part(cyl(0.0295, 0.0295, 0.07, 10).rotateZ(Math.PI / 2), 0xcfd4d8, [-0.035, 0, 0])]),
  waffle: () => merge([part(box(0.1, 0.014, 0.1), 0xe0a050, [0, -0.004, 0]), part(sph(0.016, 8, 6), 0xfffcf4, [0.012, 0.012, 0.01])]),
  pancakes: () => merge([part(cyl(0.046, 0.046, 0.038, 14), 0xe8b060, [0, -0.006, 0]), part(cyl(0.04, 0.04, 0.002, 14), 0x9a4a10, [0, 0.0135, 0])]),
  churros: () => merge([part(cyl(0.03, 0.024, 0.055, 10), 0xd32f2f, [0, -0.03, 0]), part(box(0.03, 0.11, 0.014), 0xc98a3a, [0, 0.0, 0])]),
  cupcake: () => merge([part(cyl(0.03, 0.024, 0.032, 12), 0x3fa3ff, [0, -0.022, 0]), part(new THREE.ConeGeometry(0.03, 0.06, 12), 0xffb0d8, [0, 0.025, 0])]),
};
// ---------- more fruit & veg (thrown at Ronnie) ----------
function appleGeo() { return merge([part(sph(0.036, 14, 10), 0xd62828, [0, 0, 0], [0, 0, 0], [1, 0.92, 1]), part(cyl(0.003, 0.003, 0.02, 5), 0x5b3a1e, [0, 0.038, 0]), part(new THREE.ConeGeometry(0.008, 0.024, 4), 0x3fa34d, [0.01, 0.04, 0], [0, 0, -1.2], [1, 1, 0.3])]); }
function pearGeo() { return merge([part(sph(0.034, 14, 10), 0x9ccc3a, [0, -0.012, 0]), part(sph(0.022, 12, 8), 0xa8d040, [0, 0.026, 0]), part(cyl(0.003, 0.003, 0.02, 5), 0x5b3a1e, [0, 0.055, 0])]); }
function orangeGeo() { return merge([part(new THREE.IcosahedronGeometry(0.036, 2), 0xff8c1a), part(new THREE.ConeGeometry(0.008, 0.016, 5), 0x3fa34d, [0, 0.038, 0])]); }
function bananaGeo() {
  const c = new THREE.TorusGeometry(0.07, 0.016, 8, 14, 1.6);
  return merge([part(c, 0xffe135, [0, -0.05, 0], [0, 0, 0.78]), part(cyl(0.006, 0.006, 0.014, 6), 0x5b3a1e, [-0.052, -0.004, 0], [0, 0, 0.9])]);
}
function tomatoGeo() { return merge([part(sph(0.032, 14, 10), 0xe53935, [0, 0, 0], [0, 0, 0], [1, 0.82, 1]), part(new THREE.ConeGeometry(0.018, 0.008, 5), 0x2e7d32, [0, 0.027, 0])]); }
function cucumberGeo() { const g = new THREE.CapsuleGeometry(0.02, 0.15, 4, 10); g.rotateX(Math.PI / 2); return merge([part(g, 0x2f6b2a), part(cyl(0.004, 0.004, 0.01, 5), 0x8bc34a, [0, 0, -0.098], [Math.PI / 2, 0, 0])]); }
function pepperGeo() { return merge([part(sph(0.034, 12, 8), 0xd32f2f, [0, -0.006, 0], [0, 0, 0], [1, 1.15, 1]), part(sph(0.02, 8, 6), 0xc62828, [0.016, -0.03, 0.012]), part(cyl(0.005, 0.006, 0.02, 6), 0x2e7d32, [0, 0.042, 0])]); }
function cauliflowerGeo() {
  const p = [part(new THREE.SphereGeometry(0.04, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x6aaa3a, [0, -0.006, 0])];
  for (let i = 0; i < 7; i++) p.push(part(new THREE.IcosahedronGeometry(0.022, 1), 0xf5f0dc, [Math.cos(i * 0.9) * (i ? 0.02 : 0), 0.012 + (i ? 0 : 0.012), Math.sin(i * 0.9) * (i ? 0.02 : 0)]));
  return merge(p);
}

// the thing in the toilet. Do NOT eat.
function poopGeo() {
  const B = [0x5a3418, 0x6b3f1d, 0x4e2c12];
  const p = [];
  [[0.045, 0.016, 0], [0.034, 0.014, 0.022], [0.022, 0.012, 0.04]].forEach(([r, t, y], i) => p.push(part(new THREE.TorusGeometry(r, t, 8, 16), B[i], [0, y - 0.02, 0], [Math.PI / 2, 0, i * 0.7])));
  p.push(part(new THREE.SphereGeometry(0.03, 10, 6), B[0], [0, -0.02, 0], [0, 0, 0], [1.4, 0.5, 1.4]));
  p.push(part(new THREE.ConeGeometry(0.014, 0.035, 8), B[1], [0.004, 0.06, 0], [0, 0, -0.3]));
  return merge(p);
}

// the can: MONSTER ENERGY, three of them (energycan.js: the classic, JUICED MANGO LOCO, ULTRA WHITE), one mesh each
const canMeshes = (v) => energyCan(v);

// a bottle of lager: green glass, label, gold cap (stands on y = 0 -> centred like the can)
function beerGeo() {
  const p = [];
  p.push(part(cyl(0.031, 0.031, 0.13, 14), 0x1f5a24, [0, -0.045, 0]));
  p.push(part(cyl(0.0315, 0.0315, 0.06, 14), 0xf4ecd2, [0, -0.05, 0]));              // label
  p.push(part(cyl(0.013, 0.031, 0.05, 14), 0x1f5a24, [0, 0.045, 0]));                // shoulders
  p.push(part(cyl(0.012, 0.013, 0.05, 10), 0x1f5a24, [0, 0.095, 0]));                // neck
  p.push(part(cyl(0.0145, 0.0145, 0.01, 10), 0xd4af37, [0, 0.124, 0]));              // cap
  return merge(p);
}
// ---- behind the bar: glasses, cups and what goes in them (Run the Pub)
const GLASSC = 0xcfe6ee;
function glassGeo() {            // an empty pint glass (nonic: the bulge near the top)
  const p = [part(new THREE.LatheGeometry([[0, -0.07], [0.03, -0.07], [0.033, -0.05], [0.04, 0.035], [0.043, 0.05], [0.041, 0.06], [0.04, 0.07], [0.037, 0.07], [0.038, 0.06], [0.04, 0.05], [0.037, 0.035], [0.03, -0.062], [0, -0.062]].map(([x, y]) => new THREE.Vector2(x, y)), 20), GLASSC)];
  return merge(p);
}
function ciderGeo() {
  const p = [];
  p.push(part(cyl(0.031, 0.031, 0.13, 14), 0x8a4a12, [0, -0.045, 0]));
  p.push(part(cyl(0.0315, 0.0315, 0.06, 14), 0xc8102e, [0, -0.05, 0]));
  p.push(part(cyl(0.032, 0.032, 0.012, 14), 0x7cc84a, [0, -0.03, 0]));               // the apple stripe
  p.push(part(cyl(0.013, 0.031, 0.05, 14), 0x8a4a12, [0, 0.045, 0]));
  p.push(part(cyl(0.012, 0.013, 0.05, 10), 0x8a4a12, [0, 0.095, 0]));
  p.push(part(cyl(0.0145, 0.0145, 0.01, 10), 0xc0c0c0, [0, 0.124, 0]));
  return merge(p);
}
function wineGeo(v = 0) {         // the drink in a glass of red (0) or white (1): the glass itself is wineGlassGeo, seen through
  const p = [];
  p.push(part(new THREE.LatheGeometry([[0, -0.012], [0.024, -0.004], [0.033, 0.016], [0, 0.016]].map(([x, y]) => new THREE.Vector2(x, y)), 20), v ? 0xf2e2a0 : 0x7a0a24));
  return merge(p);
}
function wineGlassGeo() {
  const p = [];
  p.push(part(cyl(0.032, 0.034, 0.004, 18), GLASSC, [0, -0.085, 0]), part(cyl(0.004, 0.004, 0.07, 8), GLASSC, [0, -0.05, 0]));
  p.push(part(new THREE.LatheGeometry([[0.004, -0.015], [0.026, -0.005], [0.036, 0.02], [0.034, 0.05], [0.031, 0.065]].map(([x, y]) => new THREE.Vector2(x, y)), 20), GLASSC));
  return merge(p);
}
// (the see-through glass: the glass on its own, drawn through pint.js's glass material, after what's in it (the drink's
// the item's own mesh, so it still goes down as it's drunk (levelGeo). Till 2.31.414 the whole glass was one opaque pale
// blue shape with the wine hidden inside it)
function glassShell(geo, op = 0.34) { const m = new THREE.Mesh(geo, glassMaterial(op)); m.name = 'glass'; m.renderOrder = 1; return m; }
// (its edges: a thin bright rim and base ring, opaque, so an empty glass is seen by its shape, not just the hand through it)
const RIMC = 0xf4fbff;
function rimGeo(parts) { const p = parts.map(([r, y, t]) => part(new THREE.TorusGeometry(r, t, 5, 24), RIMC, [0, y, 0], [Math.PI / 2, 0, 0])); return merge(p); }
function mugGeo(full) {      // (its handle a real one's size: room for two fingers through it, 20mm deep and 40mm tall inside)
  const p = [part(cyl(0.036, 0.033, 0.08, 18), 0xf6f6f2), part(new THREE.TorusGeometry(0.027, 0.0065, 8, 16, Math.PI), 0xf6f6f2, [0.034, 0, 0], [0, 0, -Math.PI / 2])];
  p.push(part(cyl(0.031, 0.031, 0.002, 18), full ? 0x6a3a1a : 0xe0e0dc, [0, full ? 0.034 : -0.035, 0]));
  if (full) { p.push(part(cyl(0.024, 0.024, 0.002, 16), 0xd8b080, [0, 0.0355, 0])); for (let i = 0; i < 3; i++) p.push(part(new THREE.TorusGeometry(0.008 + i * 0.006, 0.0012, 4, 16), 0xf0dcc0, [0, 0.0365, 0], [Math.PI / 2, 0, 0])); }   // crema and a latte-art swirl
  return merge(p);
}
function cupGeo(v = -1) {          // a plastic tumbler: empty (-1), Coke (0) or Fanta (1), with ice and a straw
  const p = [part(new THREE.LatheGeometry([[0, -0.045], [0.028, -0.045], [0.036, 0.045], [0.034, 0.045], [0.026, -0.04], [0, -0.04]].map(([x, y]) => new THREE.Vector2(x, y)), 18), 0xe8f2f6)];
  if (v >= 0) { p.push(part(cyl(0.0335, 0.027, 0.075, 16), v ? 0xff8a00 : 0x3a1a0a, [0, -0.004, 0])); for (let i = 0; i < 4; i++) p.push(part(box(0.014, 0.014, 0.014), 0xf0faff, [Math.cos(i * 1.6) * 0.014, 0.03, Math.sin(i * 1.6) * 0.014], [i, i * 2, 0]));
    p.push(part(cyl(0.003, 0.003, 0.12, 6), v ? 0x2a8aff : 0xff3a3a, [0.012, 0.04, 0], [0, 0, -0.2])); }
  return merge(p);
}
function sodagunGeo() {           // the bar's soft-drink gun: buttons on top, the nozzle, the hose
  const p = [part(box(0.035, 0.05, 0.03), 0x1a1a1a, [0, 0.0, 0]), part(cyl(0.012, 0.009, 0.03, 10), 0x222222, [0, -0.035, 0.01])];
  [[0xc8102e, -0.01], [0xff8a00, 0.0], [0x7cc84a, 0.01]].forEach(([c, x]) => p.push(part(cyl(0.004, 0.004, 0.004, 8), c, [x, 0.026, 0])));
  p.push(part(cyl(0.009, 0.009, 0.06, 8), 0x333333, [0, 0.045, -0.012], [0.5, 0, 0]));                // the hose going off
  return merge(p);
}
// a dart: steel tip pointing along -z, tungsten barrel, shaft, flights
function dartGeo() {
  const R = [-Math.PI / 2, 0, 0], p = [];
  p.push(part(cyl(0.0004, 0.0032, 0.03, 8), 0xd0d4da, [0, 0, -0.06], R));
  p.push(part(cyl(0.0045, 0.0045, 0.05, 10), 0x6a6e78, [0, 0, -0.02], R));
  for (let i = 0; i < 4; i++) p.push(part(cyl(0.0048, 0.0048, 0.004, 10), 0x3a3e48, [0, 0, -0.038 + i * 0.012], R));   // knurling
  p.push(part(cyl(0.0025, 0.0025, 0.04, 6), 0x111111, [0, 0, 0.025], R));
  p.push(part(box(0.04, 0.0015, 0.035), 0xd32f2f, [0, 0, 0.05])); p.push(part(box(0.0015, 0.04, 0.035), 0xd32f2f, [0, 0, 0.05]));
  return merge(p);
}


// ---------- the Lidl bakery ----------
const GOLD = 0xd99a3a, DGOLD = 0xb8742a, PALE = 0xf0c878;
function croissantGeo() {
  // a crescent of rolled pastry: a thick bent body with rolled ridges across it, tapering points
  const p = [];
  const body = new THREE.TorusGeometry(0.035, 0.019, 10, 18, Math.PI * 1.15); body.rotateX(Math.PI / 2); body.rotateY(Math.PI * 0.07 + Math.PI);
  p.push(part(body, GOLD, [0, 0, 0.012], [0, 0, 0], [1, 0.75, 1]));
  for (let i = 0; i < 7; i++) { const a = Math.PI * (0.62 + i * 0.13) + Math.PI, r = 0.019 * (1 - Math.abs(i - 3) * 0.17);
    const ring = new THREE.TorusGeometry(r, 0.0045, 6, 12); ring.rotateY(-a);
    p.push(part(ring, i % 2 ? DGOLD : GOLD, [Math.cos(a) * 0.035, 0, Math.sin(a) * -0.035 + 0.012], [0, 0, 0], [1, 0.8, 1])); }
  for (const s of [-1, 1]) p.push(part(new THREE.ConeGeometry(0.012, 0.03, 8), DGOLD, [s * 0.04, 0, 0.03], [Math.PI / 2, 0, -s * 0.9]));
  return merge(p);
}
function baguetteGeo() {
  const g = new THREE.CapsuleGeometry(0.024, 0.26, 6, 12); g.rotateZ(Math.PI / 2);
  const p = [part(g, 0xc98a3c, [0, 0, 0], [0, 0, 0], [1, 0.8, 1.05])];
  for (let i = 0; i < 5; i++) p.push(part(new THREE.CapsuleGeometry(0.006, 0.035, 3, 6), 0xf0d090, [-0.11 + i * 0.055, 0.018, 0], [0, 0.5, Math.PI / 2], [1, 0.5, 1]));   // the slashes
  for (let i = 0; i < 18; i++) p.push(part(new THREE.IcosahedronGeometry(0.0025, 0), 0xf6efe0, [-0.14 + Math.random() * 0.28, 0.019, (Math.random() - 0.5) * 0.03]));     // flour
  return merge(p);
}
function muffinGeo() {
  const cup = new THREE.LatheGeometry([[0.024, -0.03], [0.03, 0.01], [0.031, 0.012]].map(([x, y]) => new THREE.Vector2(x, y)), 16);
  const p = [part(cup, 0xf2f0ea)];
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; p.push(part(new THREE.BoxGeometry(0.002, 0.04, 0.004), 0xd8d4c8, [Math.cos(a) * 0.028, -0.01, Math.sin(a) * 0.028], [0, -a, 0.08])); }   // paper pleats
  p.push(part(new THREE.SphereGeometry(0.037, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x5a2e14, [0, 0.008, 0], [0, 0, 0], [1, 0.85, 1]));                                                  // domed top
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.006 + (i % 4) * 0.008; p.push(part(new THREE.IcosahedronGeometry(0.0045, 0), 0x2a140a, [Math.cos(a) * r, 0.008 + Math.sqrt(Math.max(0, 0.037 * 0.037 - r * r)) * 0.85, Math.sin(a) * r])); }
  return merge(p);
}
function painchocGeo() {
  const p = [];
  for (let i = 0; i < 3; i++) { const g = new THREE.CapsuleGeometry(0.018 - i * 0.002, 0.07, 4, 10); g.rotateZ(Math.PI / 2); p.push(part(g, i % 2 ? GOLD : DGOLD, [0, -0.008 + i * 0.012, 0], [0, 0, 0], [1, 0.55, 1.6 - i * 0.25])); }   // laminated layers
  for (const s of [-1, 1]) p.push(part(new THREE.BoxGeometry(0.008, 0.012, 0.022), 0x3a1a0a, [s * 0.052, 0.0, 0]));        // chocolate poking out the ends
  return merge(p);
}
function swirlGeo() {
  const p = [part(cyl(0.045, 0.047, 0.022, 20), GOLD)];
  for (let i = 0; i < 4; i++) p.push(part(new THREE.TorusGeometry(0.01 + i * 0.011, 0.004, 5, 20), 0x7a4018, [0, 0.011, 0], [Math.PI / 2, 0, 0]));   // the cinnamon spiral
  for (let i = 0; i < 6; i++) p.push(part(new THREE.CapsuleGeometry(0.0025, 0.07, 2, 4), 0xffffff, [0, 0.014, -0.03 + i * 0.012], [0, 0.3 * (i % 2 ? 1 : -1), Math.PI / 2]));   // icing drizzle
  return merge(p);
}
function icedbunGeo() {
  const g = new THREE.CapsuleGeometry(0.026, 0.08, 4, 12); g.rotateZ(Math.PI / 2);
  const ice = new THREE.CapsuleGeometry(0.022, 0.078, 4, 12); ice.rotateZ(Math.PI / 2);
  return merge([part(g, PALE, [0, 0, 0], [0, 0, 0], [1, 0.8, 1]), part(ice, 0xfff8f0, [0, 0.009, 0], [0, 0, 0], [1, 0.6, 1.02]), part(sph(0.006, 8, 6), 0xd32f2f, [0, 0.026, 0])]);
}
function pretzelGeo() {
  const p = [];
  const loop = (cx, a0) => { const t = new THREE.TorusGeometry(0.022, 0.008, 6, 14, Math.PI * 1.6); t.rotateX(Math.PI / 2); t.rotateY(a0); return part(t, 0x8a4a1a, [cx, 0, 0]); };
  p.push(loop(-0.018, 0.3), loop(0.018, Math.PI - 0.3 + Math.PI * 0.4));
  const cross = new THREE.CapsuleGeometry(0.008, 0.05, 3, 6); cross.rotateZ(Math.PI / 2);
  p.push(part(cross, 0x8a4a1a, [0, 0.004, 0.012], [0, 0.6, 0]), part(cross.clone(), 0x8a4a1a, [0, 0.004, 0.012], [0, -0.6, 0]));
  for (let i = 0; i < 14; i++) p.push(part(new THREE.IcosahedronGeometry(0.002, 0), 0xffffff, [(Math.random() - 0.5) * 0.08, 0.009, (Math.random() - 0.5) * 0.05]));   // salt
  return merge(p);
}
// ---------- a magazine (printed cover) and a Lidl bag ----------
const MAG_COVERS = [['HEAT', '#e53935'], ['GOSSIP!', '#ec407a'], ['TOTAL FOOTY', '#1e88e5'], ['CAKE WEEKLY', '#fdd835'], ['GAMER', '#111111'], ['CHAT', '#8e24aa'], ['TV TIMES', '#ff7043'], ['PIE MONTHLY', '#43a047']];
let magMats = null;
export function magazineCoverTex([title, bg]) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 168; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 168);
  g.fillStyle = bg === '#fdd835' ? '#111' : '#fff'; g.textAlign = 'center';
  for (let px = 20; ; px--) { g.font = `900 ${px}px "Arial Black", Impact, sans-serif`; if (px <= 12 || g.measureText(title).width <= 120) break; }      // (a long title in smaller letters, not squashed: tests/signfit)
  g.fillText(title, 64, 26, 120);
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(16, 36, 96, 96);
  g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(64, 78, 24, 0, 7); g.fill(); g.fillStyle = '#5a3a20'; g.fillRect(40, 54, 48, 12);   // a celebrity
  g.fillStyle = '#2a4a8a'; g.fillRect(36, 104, 56, 28);
  g.fillStyle = '#ffd400'; g.font = '900 12px Arial'; g.fillText('RONNIE: "I ATE IT ALL"', 64, 148, 120); g.fillStyle = '#fff'; g.font = '700 10px Arial'; g.fillText('£2.50', 110, 162);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.keepCPU = true; return t;
}
const MAG_GEO = (() => { const g = new THREE.BoxGeometry(0.17, 0.006, 0.22); return g; })();
export function magazineParts(v) {
  if (!magMats) { const pages = new THREE.MeshLambertMaterial({ color: 0xf4f2ec }); magMats = MAG_COVERS.map(c => { const cov = new THREE.MeshLambertMaterial({ map: magazineCoverTex(c) }); return [pages, pages, cov, pages, pages, pages]; }); }
  return [[MAG_GEO, magMats[v % magMats.length]]];
}
let bagCache = null;
export function bagParts() {
  if (!bagCache) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#1e4ea8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffd400'; g.fillRect(0, 210, 256, 46);
    lidlLogo(g, 128, 106, 176);      // (Lidl's own logo, brands.js)
    g.fillStyle = '#1e4ea8'; g.font = '900 22px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BAG FOR LIFE', 128, 233);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.keepCPU = true;
    // a bag that's a bit wider at the bottom, with gussets, a folded top hem and two handles
    const body = new THREE.BoxGeometry(0.3, 0.32, 0.14, 4, 6, 2), pa = body.attributes.position;
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), k = 1 - (y + 0.16) / 0.32 * 0.12; pa.setX(i, pa.getX(i) * k); pa.setZ(i, pa.getZ(i) * (1 - 0.15 * Math.pow(Math.abs(pa.getX(i)) / 0.15, 2))); }
    body.computeVertexNormals();
    const side = new THREE.MeshLambertMaterial({ color: 0x1e4ea8 }), face = new THREE.MeshLambertMaterial({ map: t });
    const hem = new THREE.BoxGeometry(0.27, 0.025, 0.13); hem.translate(0, 0.165, 0);
    const handle = merge([part(new THREE.TorusGeometry(0.07, 0.008, 6, 14, Math.PI), 0xffd400, [0, 0.17, 0.035]), part(new THREE.TorusGeometry(0.07, 0.008, 6, 14, Math.PI), 0xffd400, [0, 0.17, -0.035])]);
    bagCache = [[body, [side, side, side, side, face, face]], [hem, new THREE.MeshLambertMaterial({ color: 0x173f8a })], [handle, vcLambert]];
  }
  return bagCache;
}

// ---------- the pub's loose things ----------
// back-bar bottles: vodka, whisky, gin, rum, red wine, white wine (stand on y = -0.12, like the lager)
const SPIRITS = [[0xdfeef2, 0xf4f4f4, 0xc0c0c0], [0xb8741a, 0xf4e6c8, 0x2a1a0a], [0x2e7d4a, 0xe8f0e8, 0xd4af37], [0x3a1a0a, 0xf2d24a, 0x1a1a1a], [0x3a0a14, 0xf4ecd8, 0x7a1a24], [0xc8d898, 0xf4ecd8, 0xd4af37]];
const spiritGeos = [];
function spiritGeo(v) {
  if (spiritGeos[v]) return spiritGeos[v];
  // (2.31.175, the remodel) turned glass with a kicked-in base and a rolled lip, a printed label with a gilt band and
  // a neck label, a ribbed screw cap or a foil capsule; the whisky is a square shouldered bottle with bevelled corners.
  // Every part is a closed solid (no open tubes).
  const [glass, label, cap] = SPIRITS[v % SPIRITS.length], wine = v >= 4, p = [], T = (pts, seg = 16) => turned(pts, seg);
  const ring = (r, y, h, col, seg = 16) => p.push(part(T([[0, 0], [r, 0], [r + 0.0008, h * 0.3], [r + 0.0008, h * 0.7], [r, h], [0, h]], seg), col, [0, y, 0]));
  if (wine) {
    p.push(part(T([[0, -0.12], [0.031, -0.12], [0.035, -0.116], [0.036, -0.11], [0.036, 0.06], [0.034, 0.085], [0.024, 0.115], [0.0145, 0.135], [0.0135, 0.15], [0.0135, 0.2], [0, 0.2]]), glass, [0, 0, 0]));
    p.push(part(T([[0, 0], [0.0365, 0], [0.0368, 0.004], [0.0368, 0.086], [0.0365, 0.09], [0, 0.09]]), label, [0, -0.095, 0]));          // the label
    ring(0.0368, -0.025, 0.006, cap); ring(0.0368, -0.09, 0.004, cap);                                                                     // printed bands top and bottom
    p.push(part(T([[0, 0], [0.0148, 0], [0.015, 0.004], [0.015, 0.052], [0.0145, 0.056], [0.008, 0.058], [0, 0.058]], 14), cap, [0, 0.148, 0]));   // the foil capsule
    ring(0.0153, 0.154, 0.004, 0xd4af37, 14); ring(0.0153, 0.192, 0.003, 0xd4af37, 14);
    p.push(part(T([[0, 0], [0.0362, 0], [0.0365, 0.002], [0.0365, 0.02], [0.0362, 0.022], [0, 0.022]]), 0xf4ecd8, [0, 0.025, 0]));        // a neck-ward strip label
  } else if (v % 6 === 1) {
    // the whisky: square, bevelled corners, a short neck, a wide black cap with ridges
    const sq = (w, d, h, r, col, y) => p.push(part(bev(w, h, d, r, 2), col, [0, y, 0]));
    sq(0.074, 0.05, 0.17, 0.008, glass, -0.035);
    p.push(part(T([[0.026, 0], [0.026, 0.008], [0.02, 0.02], [0.0145, 0.03], [0.0145, 0.05], [0.0155, 0.052], [0.0155, 0.056], [0, 0.056]], 14), glass, [0, 0.048, 0]));
    p.push(part(T([[0, 0], [0.018, 0], [0.0185, 0.002], [0.0185, 0.026], [0.017, 0.03], [0, 0.03]], 18), cap, [0, 0.096, 0]));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.push(part(box(0.002, 0.024, 0.003), 0x333333, [Math.sin(a) * 0.0186, 0.11, Math.cos(a) * 0.0186], [0, a, 0])); }   // the cap's ridges
    sq(0.0755, 0.0515, 0.075, 0.008, label, -0.05); sq(0.076, 0.052, 0.008, 0.003, cap, -0.008);                                            // the label and its band
    sq(0.03, 0.0518, 0.02, 0.002, 0xd4af37, -0.03);                                                                                         // a gilt seal on the front
  } else {
    // vodka, gin, rum: round, a long shoulder, a ribbed screw cap
    const R = v % 6 === 3 ? 0.038 : 0.033, Ht = v % 6 === 3 ? 0.05 : 0.07;
    p.push(part(T([[0, -0.12], [R - 0.004, -0.12], [R, -0.116], [R + 0.001, -0.11], [R + 0.001, Ht], [R - 0.003, Ht + 0.02], [0.019, Ht + 0.045], [0.0135, Ht + 0.062], [0.0135, 0.125], [0.015, 0.127], [0.015, 0.131], [0, 0.131]]), glass, [0, 0, 0]));
    p.push(part(T([[0, 0], [R + 0.0015, 0], [R + 0.0018, 0.004], [R + 0.0018, 0.082], [R + 0.0015, 0.086], [0, 0.086]]), label, [0, -0.095, 0]));
    ring(R + 0.0018, -0.02, 0.006, cap); ring(R + 0.0018, -0.093, 0.004, cap);
    p.push(part(T([[0, 0], [0.0165, 0], [0.017, 0.003], [0.017, 0.024], [0.0155, 0.028], [0, 0.028]], 18), cap, [0, 0.128, 0]));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.push(part(box(0.002, 0.02, 0.003), cap === 0x1a1a1a ? 0x333333 : 0xaaaaaa, [Math.sin(a) * 0.0171, 0.141, Math.cos(a) * 0.0171], [0, a, 0])); }
    ring(0.0172, 0.128, 0.004, cap === 0xd4af37 ? 0xb8923a : 0x888888, 18);                                                              // the tamper ring
    p.push(part(T([[0, 0], [0.0142, 0], [0.0146, 0.003], [0.0146, 0.02], [0.0142, 0.023], [0, 0.023]], 14), label, [0, Ht + 0.07, 0]));    // the neck label
  }
  return (spiritGeos[v] = merge(p));
}
// condiments: ketchup, brown sauce, malt vinegar, salt, pepper (stand on y = -0.035)
const condGeos = [];
function condimentGeo(v) {
  if (condGeos[v]) return condGeos[v];
  const p = [], L = (pts, c, y = 0, seg = 14) => p.push(part(turned(pts, seg), c, [0, y, 0]));
  if (v === 0 || v === 1) {   // (2.31.182) a squeeze bottle: the body narrowing to a shoulder, a label band, the flip cap and its nozzle
    const c = v ? 0x5a2a14 : 0xc8102e;
    L([[0, 0], [0.026, 0], [0.03, 0.005], [0.03, 0.095], [0.026, 0.12], [0.016, 0.135], [0.015, 0.14], [0, 0.14]], c, -0.035);
    L([[0.028, 0], [0.0302, 0], [0.0302, 0.055], [0.028, 0.055]], v ? 0xd4af37 : 0xf4f4f0, -0.005); L([[0.028, 0], [0.0304, 0], [0.0304, 0.004], [0.028, 0.004]], c, 0.018);
    L([[0, 0], [0.017, 0], [0.018, 0.004], [0.018, 0.02], [0.013, 0.026], [0, 0.026]], 0xf4f4f0, 0.105, 12);
    L([[0, 0], [0.005, 0], [0.004, 0.012], [0, 0.013]], 0xf4f4f0, 0.131, 8);
  } else if (v === 2) {   // a vinegar bottle: brown glass, a cream label, a black screw cap
    L([[0, 0], [0.024, 0], [0.026, 0.005], [0.026, 0.085], [0.02, 0.1], [0.011, 0.118], [0.01, 0.135], [0, 0.135]], 0x6a3a14, -0.035);
    L([[0.024, 0], [0.0262, 0], [0.0262, 0.05], [0.024, 0.05]], 0xf0e0b0, -0.01); L([[0, 0], [0.012, 0], [0.012, 0.022], [0.009, 0.025], [0, 0.025]], 0x222222, 0.098, 10);
  } else {   // salt and pepper: a glass body with the salt (or pepper) in it, a chrome dome cap with holes
    const c = v === 3 ? 0xf4f4f4 : 0x3a3a3a;
    L([[0, 0], [0.017, 0], [0.018, 0.004], [0.016, 0.03], [0.0165, 0.055], [0.0175, 0.06], [0, 0.06]], 0xdfeff2, -0.0375);
    L([[0, 0], [0.0145, 0], [0.0135, 0.03], [0, 0.031]], c, -0.034);
    L([[0, 0], [0.0178, 0], [0.0178, 0.009], [0.015, 0.016], [0.008, 0.0205], [0, 0.021]], 0xc0c4c8, 0.0225, 14);
    for (let i = 0; i < (v === 3 ? 1 : 5); i++) { const a = i * 1.2566, r = v === 3 ? 0 : 0.006; p.push(part(cyl(0.0018, 0.0018, 0.002, 6), 0x111111, [Math.cos(a) * r, 0.0433, Math.sin(a) * r])); }
  }
  return (condGeos[v] = merge(p));
}
// beer mats: square coasters in the brewery colours (lie flat, centred): pulp board with rounded corners, a printed
// border, a panel, a roundel with a star in it (no brewery's name)
const MATC = [[0xc8202a, 0xffffff], [0x1e6a32, 0xffffff], [0x1f4fbf, 0xffd400], [0x111111, 0xd4af37], [0xf2e8d0, 0x7a1f24], [0xffd400, 0xc8202a]];
const matGeos = [];
const STAR = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.0065 : 0.015; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.0011, bevelEnabled: false }); g.deleteAttribute('uv'); g.rotateX(-Math.PI / 2); return g; })();
function beermatGeo(v) {
  if (matGeos[v]) return matGeos[v];
  const [a, b] = MATC[v % MATC.length];
  return (matGeos[v] = merge([part(bev(0.095, 0.003, 0.095, 0.0012, 2), a), part(bev(0.08, 0.001, 0.08, 0.0004, 1), b, [0, 0.0014, 0]), part(bev(0.07, 0.0012, 0.07, 0.0005, 1), a, [0, 0.0018, 0]),
    part(turned([[0.019, 0], [0.024, 0], [0.024, 0.0008], [0.019, 0.0008], [0.019, 0]], 24), b, [0, 0.0024, 0]), part(STAR.clone(), b, [0, 0.0021, 0])]));
}
// the pub's honey-pine wheelback chair (stands on y = -0.3: the item is a 0.3 ball for physics), facing -z. Made like the
// real thing: a dished saddle seat rounded off at the back, four turned legs splayed out with an H stretcher, two turned
// back posts, a wide steam-bent top rail, the pierced splat with its wheel, turned spindles either side; varnished pine
// (surface.js: the grain runs along each piece)
const PINEC = [0xd49a52, 0xcc9048, 0xd8a25c];
const chairGeos = [];
const LEG = [[0.014, 0], [0.017, 0.012], [0.02, 0.05], [0.022, 0.12], [0.018, 0.155], [0.024, 0.185], [0.024, 0.215], [0.018, 0.245], [0.021, 0.3], [0.021, 0.38], [0.017, 0.43], [0.0165, 0.445]];
const SPINDLE = [[0.008, 0], [0.0105, 0.06], [0.009, 0.16], [0.0075, 0.32], [0.0065, 0.43], [0.006, 0.45]];
const POST = [[0.017, 0], [0.019, 0.04], [0.016, 0.08], [0.021, 0.11], [0.019, 0.2], [0.016, 0.3], [0.0145, 0.42], [0.015, 0.45]];
const STRETCH = [[0.009, 0], [0.011, 0.03], [0.014, 0.15], [0.016, 0.17], [0.014, 0.19], [0.011, 0.31], [0.009, 0.34]];
function chairGeo(v) {
  if (chairGeos[v]) return chairGeos[v];
  const C = PINEC[v % 3], D = new THREE.Color(C).multiplyScalar(0.84).getHex(), y0 = -0.3, p = [], W = (g, col, pos, rot, grain) => p.push(sp(g, col, WOOD, pos, rot, { gloss: 0.42, grain }));
  const Y = new THREE.Vector3(0, 1, 0);
  // the seat: dished in the middle, the back corners rounded away, a softened edge all round
  { const g = bev(0.44, 0.045, 0.42, 0.016, 2), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), y = q.getY(i), bz = Math.max(0, z / 0.21);
      q.setX(i, x * (1 - 0.2 * bz * bz * bz)); if (y > 0) q.setY(i, y - 0.009 * Math.max(0, 1 - (x / 0.2) ** 2) * Math.max(0, 1 - ((z + 0.02) / 0.19) ** 2)); }
    g.computeVertexNormals(); W(g, C, [0, y0 + 0.455, -0.01], [0, 0, 0], new THREE.Vector3(1, 0, 0)); }
  // legs: turned, splayed out a little at the foot
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const g = turned(LEG, 10); g.translate(0, -0.445, 0);
    W(g, C, [sx * 0.165, y0 + 0.445, sz * 0.15], [-sz * 0.08, 0, sx * 0.08], Y); }
  // the H stretcher: front-to-back each side, one across the middle
  for (const sx of [-1, 1]) { const g = turned(STRETCH, 8); g.translate(0, -0.17, 0); W(g, C, [sx * 0.187, y0 + 0.15, 0], [Math.PI / 2, 0, 0], Y); }
  { const g = turned(STRETCH.map(([r, y]) => [r * 0.95, y * 1.06]), 8); g.translate(0, -0.18, 0); W(g, C, [0, y0 + 0.15, 0], [0, 0, Math.PI / 2], Y); }
  // two back posts, leaning back
  for (const sx of [-1, 1]) { const g = turned(POST, 10); W(g, C, [sx * 0.18, y0 + 0.47, 0.175], [0.12, 0, sx * -0.04], Y); }
  // the top rail: wide, bent round the sitter's back, its edges rounded
  { const g = bev(0.46, 0.085, 0.026, 0.01, 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i); q.setZ(i, q.getZ(i) - 0.22 * x * x); q.setY(i, q.getY(i) + 0.05 * (1 - (x / 0.23) ** 2)); }
    g.computeVertexNormals(); W(g, C, [0, y0 + 0.93, 0.25], [0.12, 0, 0], new THREE.Vector3(1, 0, 0)); }
  // the splat: a vase-shaped board pierced with the wheel (six spokes), its edges softened
  { const K = 1.4, sh = new THREE.Shape(); sh.moveTo(-0.035, 0); sh.bezierCurveTo(-0.03, 0.08 * K, -0.075, 0.12 * K, -0.07, 0.2 * K); sh.bezierCurveTo(-0.068, 0.26 * K, -0.05, 0.28 * K, -0.058, 0.32 * K);
    sh.lineTo(0.058, 0.32 * K); sh.bezierCurveTo(0.05, 0.28 * K, 0.068, 0.26 * K, 0.07, 0.2 * K); sh.bezierCurveTo(0.075, 0.12 * K, 0.03, 0.08 * K, 0.035, 0); sh.lineTo(-0.035, 0);
    const wy = 0.2 * K; for (let i = 0; i < 6; i++) { const a0 = i / 6 * Math.PI * 2 + 0.16, a1 = (i + 1) / 6 * Math.PI * 2 - 0.16, h = new THREE.Path(); h.moveTo(Math.cos(a0 + 0.1) * 0.013, wy + Math.sin(a0 + 0.1) * 0.013);
      h.absarc(0, wy, 0.043, a0, a1, false); h.lineTo(Math.cos(a1 - 0.1) * 0.013, wy + Math.sin(a1 - 0.1) * 0.013); sh.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 8 }); g.deleteAttribute('uv'); g.translate(0, 0, -0.005);
    W(g, D, [0, y0 + 0.48, 0.2], [0.12, 0, 0], Y); }
  // turned spindles either side of it
  for (const t of [-0.15, -0.105, 0.105, 0.15]) { const g = turned(SPINDLE, 7); W(g, C, [t, y0 + 0.48, 0.195], [0.12, 0, -t * 0.25], Y); }
  // the joints: little wedged ends showing through the seat top
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.push(sp(new THREE.CylinderGeometry(0.012, 0.012, 0.002, 8), D, WOOD, [sx * 0.165, y0 + 0.4775 - 0.007, sz * 0.15], [0, 0, 0], { gloss: 0.42 }));
  return (chairGeos[v] = merge(p));
}

// ---------- BITES ----------
// Each bite takes a real bite out of the food: a curved notch with teeth marks along its edge, deeper with every bite and
// cut through every layer, so a burger shows its bun, patty, cheese and salad, a pizza loses its tip, a doughnut's ring
// gets a gap, a hot dog gets shorter. The cut surface is a touch paler (the inside). Every stage of every shape is worked
// out once (in quiet moments with the rest of the food: warmFood) and kept; a bite in play only swaps which shape is
// drawn (same vertex-coloured material: nothing new for the graphics chip to build).
export const biteable = (def) => !!def && def.bites >= 2 && !def.drink && !def.prop && !def.veg && !def.poop;
const _bs = new THREE.Vector3(), _bcol = new THREE.Color();
const biteCache = new WeakMap();      // shape -> its bitten stages (by bites taken)
// THE BITTEN STAGES, CAPPED: made in quiet moments and kept, every stage of every food came to ~100MB by the end of a
// long session (~10MB more a game until then: tests/memsweep). Now at most BITE_CAP: the longest-unused stages go first,
// a first bite's last; quiet moments stop making them once it's 3/4 full, first bites first; whatever's gone is made
// again when it's wanted (as before it was first made), and the next stage of anything being eaten is made ahead (2.31.225)
const BITE_CAP = 40 * 1048576, biteLRU = new Map(), biteGone = new Map(); let biteBytes = 0;      // (biteGone: a stage let go of, while something may still be showing it: taken back rather than made twice)
const geoBytes = (g) => { let n = 0; for (const a of [...Object.values(g.attributes), g.index]) if (a && a.array) n += a.array.byteLength; return n; };
function biteStore(geo, taken, g) {
  let a = biteCache.get(geo); if (!a) biteCache.set(geo, a = []); a[taken] = g;
  const key = geo.uuid + ':' + taken, was = biteLRU.get(key); if (was) { biteBytes -= was.n; biteLRU.delete(key); }
  const e = { geo, taken, g, n: geoBytes(g) }; biteLRU.set(key, e); biteBytes += e.n;
  if (biteBytes > BITE_CAP) for (const firsts of [false, true]) for (const [k, x] of biteLRU) { if (biteBytes <= BITE_CAP * 0.85) return; if (x === e || (x.taken === 1) !== firsts) continue; biteDrop(k, x); }
}
function biteDrop(k, x, stale = false) { biteLRU.delete(k); biteBytes -= x.n; if (stale) biteGone.delete(k); else if (typeof WeakRef !== 'undefined') biteGone.set(k, new WeakRef(x.g)); const a = biteCache.get(x.geo); if (a && a[x.taken] === x.g) a[x.taken] = undefined; try { x.g.dispose(); } catch (e) {} }      // (off the chip: anything still showing it sends it again)
function biteTouch(geo, taken) { const k = geo.uuid + ':' + taken, e = biteLRU.get(k); if (e) { biteLRU.delete(k); biteLRU.set(k, e); } }
function biteBack(geo, taken) { const k = geo.uuid + ':' + taken, w = biteGone.get(k), g = w && w.deref(); if (!w) return null; biteGone.delete(k); if (g) biteStore(geo, taken, g); return g || null; }
export const biteCacheBytes = () => ({ bytes: biteBytes, cap: BITE_CAP, stages: biteLRU.size });      // (the tests)
// THE CUTS ARE MADE A SLICE AT A TIME, never in one go: a real cut of a detailed food is a lot of work (a quarter of a
// second on a mid-range phone), so each is worked on for a few milliseconds a frame (pumpCuts, from the items' update),
// most of them long before they're wanted (warmStages queues every food's stages). A bite whose shape isn't made yet
// puts it at the front of the queue and the food keeps its last shape for the few frames till it is. (tests/bitehitch)
const cutJobs = [], waiting = new Set(); let cutDeadline = 0; const late = () => performance.now() > cutDeadline;
function queueCut(type, geo, taken, bites, urgent) {
  let a = biteCache.get(geo); if (!a) biteCache.set(geo, a = []); if (a[taken] || biteBack(geo, taken)) return;
  let k = cutJobs.findIndex(j => !j.make && j.geo === geo && j.taken === taken); if (k < 0) { cutJobs.push({ geo, type, taken, bites, steps: null }); k = cutJobs.length - 1; }
  if (urgent && k > 0) cutJobs.unshift(cutJobs.splice(k, 1)[0]);
}
// work on the queue for up to ms; true while there's more to do
export function pumpCuts(ms) {
  // (the back room does them (js/backroom.js), one after another; here only a bite that's wanted before it's open, or everything (flushCuts))
  if (ms < 1e8 && backroom.usable() && !(waiting.size && !backroom.up()) && !(cutJobs[0] && cutJobs[0].here)) { backCut(); return cutJobs.length > 0; }
  const t0 = performance.now(); cutDeadline = t0 + ms; let done = 0;
  while (cutJobs.length && !late()) { const j = cutJobs[0]; if (!j.steps) j.steps = j.make ? j.make() : biteCutSteps(j.geo, j.type, j.taken / j.bites, late);
    const t1 = j.make ? performance.now() : 0, r = j.steps.next(); if (j.make) biteStats.farMs += performance.now() - t1; if (r.done) { if (j.make) biteStats.farMade++; cutJobs.shift(); if (j.done) j.done(sealSolid(r.value, true)); else biteStore(j.geo, j.taken, r.value); done++; } }
  if (done) for (const it of [...waiting]) it.setBites(it.bitesLeft);
  const spent = performance.now() - t0; if (spent > biteStats.slice) biteStats.slice = spent; if (spent > 0.05 && biteStats.slices.push(spent) > 4000) biteStats.slices.shift();
  return cutJobs.length > 0;
}
// the first job on the list, sent to the back room; its shape put where it goes when it comes back (unless the job's been
// taken off the list since, or done here)
let cutAway = null;
function backCut() {
  if (cutAway || !cutJobs.length) return; const j = cutAway = cutJobs[0], g = j.make ? j.hi : j.geo, key = shapeKey(g), t0 = performance.now();
  const data = j.make ? { key, type: j.type, budget: j.budget, last: j.last } : { key, type: j.type, frac: j.taken / j.bites };
  const kind = recipeOf(g); if (kind) { data.recipe = kind; data.print = printOf(kind); }
  backroom.ask(j.make ? 'far' : 'cut', data, { urgent: true, give: () => packShape(g) }).then(({ shape }) => {
    cutAway = null; const at = cutJobs.indexOf(j); if (at < 0) return pumpCuts(0); cutJobs.splice(at, 1);
    if (j.make) { biteStats.farMade++; j.done(unpackShape(shape)); } else { biteStats.built++; biteStore(j.geo, j.taken, unpackShape(shape)); }
    for (const it of [...waiting]) it.setBites(it.bitesLeft); biteStats.back = Math.max(biteStats.back || 0, performance.now() - t0); backCut(); },
  () => { cutAway = null; j.here = true; });      // (it couldn't: made here, a slice at a time)
}
// a shape's name in the back room (a new one when it's changed in place: its far shape remade), and how it can make it itself
let shapeN = 0; const shapeKey = (g) => g.userData.backKey || (g.userData.backKey = 's' + ++shapeN);
const recipeOf = (g) => g.userData.recipe || null;
const printOf = (type) => { if (type !== 'choc') return null; const p = brandPrint('cadbury', 230, 140, cadburyWrapper); return ['cadbury', 230, 140, p.d]; };      // (a chocolate bar's wrapper is drawn on the page: its pixels go along)
export const packShape = (g) => { const p = { attrs: {}, index: g.index ? g.index.array : null }; for (const k in g.attributes) { const a = g.attributes[k]; p.attrs[k] = { array: a.array, itemSize: a.itemSize, normalized: a.normalized }; } return p; };
export function unpackShape(p) {
  const g = new THREE.BufferGeometry(); for (const k in p.attrs) g.setAttribute(k, new THREE.BufferAttribute(p.attrs[k].array, p.attrs[k].itemSize, p.attrs[k].normalized)); if (p.index) g.setIndex(new THREE.BufferAttribute(p.index, 1));
  if (p.box) g.boundingBox = new THREE.Box3(new THREE.Vector3(...p.box[0]), new THREE.Vector3(...p.box[1])); if (p.ball) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...p.ball[0]), p.ball[1]);
  Object.assign(g.userData, p.user); return g;
}
export const flushCuts = () => { while (pumpCuts(1e9)); };      // (all of them now: tests)
const farQueued = new Set();
// (a food's new close-up came in after its far shapes were made from the old one: newitems.js, Item.remodel)
export function refar(type) { if (!farQueued.has(type)) return; farQueued.delete(type); if (geoCache[type]) geoCache[type].userData.fromClose = false; }
function queueFar(type, hi) {
  if (farQueued.has(type) || !geoCache[type] || geoCache[type].userData.fromClose) return; farQueued.add(type);
  cutJobs.push({ make: () => farSteps(hi, late, RICH.has(type) ? FAR_RICH : FAR_TRIS), geo: null, type, hi, budget: RICH.has(type) ? FAR_RICH : FAR_TRIS, done: (fresh) => {
    const old = geoCache[type]; if (!old) return;
    for (const k of Object.keys(old.attributes)) old.deleteAttribute(k); for (const k of Object.keys(fresh.attributes)) old.setAttribute(k, fresh.attributes[k]); old.setIndex(fresh.index);
    old.computeBoundingSphere(); old.computeBoundingBox(); old.userData.fromClose = true; old.userData.backKey = null; old.dispose();      // (in place: the renderer uploads the new one)
    // and a lighter one still for shop displays far across the room (levels/dormant.js swaps a patch to it past DISTANT_M)
    cutJobs.push({ make: () => farSteps(hi, late, FAR_DISTANT), geo: null, type, hi, budget: FAR_DISTANT, last: true, done: (d) => { old.userData.distant = d; farPre.delete(hi); } });
    // its bitten stages were of the old shape: made again (any cut of it under way starts over)
    biteCache.delete(old); piecesMemo.delete(old); for (const [k, x] of [...biteLRU]) if (x.geo === old) biteDrop(k, x, true); for (const k of [...biteGone.keys()]) if (k.startsWith(old.uuid + ':')) biteGone.delete(k);
    const redo = cutJobs.filter(j => !j.make && j.geo === old); for (const j of redo) { cutJobs.splice(cutJobs.indexOf(j), 1); queueCut(j.type, old, j.taken, j.bites, false); }
  } });
}
// the shape with this many bites taken out of it (0: the whole thing); null while it's still being made
export function biteGeo(type, geo, taken, bites) {
  if (taken <= 0 || taken >= bites) return geo;
  const a = biteCache.get(geo); if (a && a[taken]) { biteTouch(geo, taken); if (taken + 1 < bites) queueCut(type, geo, taken + 1, bites, false); return a[taken]; }      // (and the next one made ahead)
  const back = biteBack(geo, taken); if (back) return back;
  queueCut(type, geo, taken, bites, true); return null;
}
// DRINKS GOING DOWN: a glass of wine or a soft drink's level drops as you drink it (the liquid's top comes down inside the
// glass; the ice comes down with it). Four stages, made once, like the bites
const LIQUID = { wine: { body: [0x7a0a24, 0xf2e2a0] }, soft: { body: [0x3a1a0a, 0xff8a00], float: [0xf0faff] } };
export const levelable = (type) => !!LIQUID[type];
const levelCache = new WeakMap();
function levelCut(geo, type, k) {
  const L = LIQUID[type], g = geo.clone(), pos = g.attributes.position, col = g.attributes.color; if (!col) return g; if (geo.index) g.setIndex(geo.index);
  const near = (i, list) => list && list.some(h => { _bcol.set(h); return Math.abs(col.getX(i) - _bcol.r) + Math.abs(col.getY(i) - _bcol.g) + Math.abs(col.getZ(i) - _bcol.b) < 0.004; });
  const body = [], flt = []; for (let i = 0; i < pos.count; i++) { if (near(i, L.body)) body.push(i); else if (near(i, L.float)) flt.push(i); }
  if (!body.length) return g;
  // the liquid's own shape: its widest at each height, so a lowered top stays inside the glass
  const prof = new Map(); let y0 = Infinity, y1 = -Infinity;
  for (const i of body) { const y = pos.getY(i), r = Math.hypot(pos.getX(i), pos.getZ(i)), ky = Math.round(y * 1e4); prof.set(ky, Math.max(prof.get(ky) || 0, r)); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const ys = [...prof.keys()].sort((a, b) => a - b).map(k => [k / 1e4, prof.get(k)]);
  const rAt = (y) => { for (let j = 1; j < ys.length; j++) if (y <= ys[j][0]) { const [ya, ra] = ys[j - 1], [yb, rb] = ys[j]; return ra + (rb - ra) * (y - ya) / Math.max(1e-6, yb - ya); } return ys[ys.length - 1][1]; };
  if (k >= 4) { for (const i of body.concat(flt)) pos.setXYZ(i, 0, y0, 0); g.computeBoundingSphere(); return g; }      // (all gone)
  const top = y0 + (y1 - y0) * (1 - k / 4), rTop = rAt(top);
  for (const i of body) { const y = pos.getY(i); if (y <= top) continue; const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z), s = r > rTop && r > 0 ? rTop / r : 1; pos.setXYZ(i, x * s, top, z * s); }
  for (const i of flt) pos.setY(i, pos.getY(i) - (y1 - top));
  g.computeBoundingSphere(); return g;
}
export function levelGeo(type, geo, k) {
  if (k <= 0) return geo; let a = levelCache.get(geo); if (!a) levelCache.set(geo, a = []);
  return a[k] || (a[k] = levelCut(geo, type, Math.min(4, k)));
}

const geoCache = {};
const OLD_OF = { lager: 'pint', crushed: 'can' };
function meshFor(type, v = 0) {
  if (NEW_ON && OLD_OF[type]) return meshFor(OLD_OF[type], 0);      // (the new things (newitems.js), till their model's in: their old cousin)
  if (type === 'can') return canMeshes(NEW_ON ? v % 3 : v);
  if (type === 'magazine' || type === 'lidlbag') { const g = new THREE.Group(); for (const [geo, mat] of (type === 'magazine' ? magazineParts(v) : bagParts())) g.add(new THREE.Mesh(geo, mat)); return g; }
  if (type === 'bat') return batMesh();
  if (type === 'spirit') return new THREE.Mesh(spiritGeo(v), vcLambert);
  if (type === 'condiment') return new THREE.Mesh(condimentGeo(v), vcLambert);
  if (type === 'beermat') return new THREE.Mesh(beermatGeo(v), vcLambert);
  if (type === 'chair') return new THREE.Mesh(chairGeo(v), surfMat);
  if (type === 'wine') { const g = new THREE.Group(), k = 'wine' + v; if (!geoCache[k]) geoCache[k] = wineGeo(v); if (!geoCache.wineGlass) { geoCache.wineGlass = wineGlassGeo(); geoCache.wineRim = rimGeo([[0.031, 0.065, 0.0011], [0.033, -0.083, 0.0013]]); }
    g.add(new THREE.Mesh(geoCache[k], vcLambert), glassShell(geoCache.wineGlass, 0.3), new THREE.Mesh(geoCache.wineRim, vcLambert)); return g; }
  if (type === 'glass') { const g = new THREE.Group(); if (!geoCache.glass) { geoCache.glass = glassGeo(); geoCache.glassRim = rimGeo([[0.0385, 0.0705, 0.0013], [0.03, -0.0665, 0.0013]]); } g.add(glassShell(geoCache.glass), new THREE.Mesh(geoCache.glassRim, vcLambert)); return g; }
  if (type === 'soft') { const k = type + v; if (!geoCache[k]) geoCache[k] = cupGeo(v); return new THREE.Mesh(geoCache[k], vcLambert); }
  if (type === 'mug' || type === 'coffee') { if (!geoCache[type]) geoCache[type] = mugGeo(type === 'coffee'); return new THREE.Mesh(geoCache[type], vcLambert); }
  if (type === 'cup') { if (!geoCache.cup) geoCache.cup = cupGeo(-1); return new THREE.Mesh(geoCache.cup, vcLambert); }
  if (!geoCache[type]) geoCache[type] = { burger: burgerGeo, pizza: pizzaGeo, doughnut: doughnutGeo, broccoli: broccoliGeo, carrot: carrotGeo, celery: celeryGeo, sprout: sproutGeo, pint: pintGeoLow, shake: shakeGeo, poop: poopGeo,
    hotdog: hotdogGeo, fries: friesGeo, kebab: kebabGeo, chicken: chickenGeo, taco: tacoGeo, crisps: crispsGeo, choc: chocGeo, cookie: cookieGeo, icecream: icecreamGeo, sausageroll: sausageRollGeo,
    croissant: croissantGeo, baguette: baguetteGeo, muffin: muffinGeo, painchoc: painchocGeo, swirl: swirlGeo, icedbun: icedbunGeo, pretzel: pretzelGeo,
    apple: appleGeo, pear: pearGeo, orange: orangeGeo, banana: bananaGeo, tomato: tomatoGeo, cucumber: cucumberGeo, pepper: pepperGeo, cauliflower: cauliflowerGeo, dart: dartGeo, beer: beerGeo, glass: glassGeo, cider: ciderGeo, sodagun: sodagunGeo, ...lowNew }[type]();
  if (!geoCache[type].userData.sealed && FOODS[type] && !FOODS[type].prop && !FOODS[type].drink && !FOODS[type].poop) { geoCache[type] = sealSolid(geoCache[type]); geoCache[type].userData.sealed = true; }      // (solid from every side: geo.js)
  geoCache[type].userData.keepCPU = true;      // (the title's Ronnie draws these too: never let go of by memory.js)
  return new THREE.Mesh(geoCache[type], type === 'pint' || PRINTED.has(type) ? brandLambert() : vcLambert);      // (printed: the brand atlas over the colours)
}

// geometry + material pairs for showing an item without making it a real item (instanced shop displays)
export function itemParts(type, v = 0) {
  let out;
  if (NEW_ON) { const d = displayParts(type, v); if (d) return d; }      // (the new models, when they're on: newitems.js)
  if (type === 'magazine') out = magazineParts(v);
  else if (type === 'lidlbag') out = bagParts();
  else if (type === 'pint') out = [[pintGeo(), pintMat()]];      // (the detailed one: Prop Hunt's pint is seen up close)
  else { const m = meshFor(type, v); out = []; m.traverse(o => { if (o.isMesh) out.push([o.geometry, o.material]); }); }
  // (these are the real items' own shapes, shared: a display in the level (Lidl's bakery bins, levels/dormant.js) is in the
  // world when the level's spare copies are let go of (memory.js releaseLevelGeometry), and every doughnut, cookie and
  // sausage roll in Lidl lost its shape's copy with it: a bite cuts that copy, so every bite of one threw, 2.31.224)
  for (const [g] of out) if (g && g.userData) g.userData.keepCPU = true;
  return out;
}

// ---------- items ----------
const _v = new THREE.Vector3(), _c = new THREE.Vector3();

// food comes bigger than life (easier to see, grab and throw); drinks and props stay their real size
export const FOOD_BIG = 1.6;
const bigFor = (def) => (def.prop || def.drink || def.poop) ? 1 : FOOD_BIG;
const hiCache = {};
// make every food's shapes now (one kind per call), in quiet moments (main.js), so the first burger of the game doesn't
// stop it while its detailed shape is worked out. Returns false once they're all made.
// (one piece of work per call: a food's shapes, then each of its bitten stages on its own, as a bite is a real cut)
// (hold: a game with no food in it is on (Search & Destroy: snd.js), and it all waits till that's over: one food's shapes were a
// 0.8 second freeze in the middle of a firefight on a slow phone)
export const foodRest = { hold: null };
let warmList = null; const warmJobs = [];
export function warmFood() { if (foodRest.hold) return true;
  if (!warmList) { warmList = [...new Set([...VEG_TYPES, ...Object.keys(FOODS)])].filter(t => HIALL[t]).map(t => [t, 0]); for (let k = 1; k < 16; k++) for (const t of Object.keys(FOODS)) if (k === 1 || (biteable(FOODS[t]) && k < FOODS[t].bites)) warmList.push([t, k]); }      // (every food's own shape first (0), so nothing's made on the spot as it's thrown or picked up (the veg first: the junk's lying about from the start, veg's what the squad throw); then every first bite, every second...)
  while (warmJobs.length) { try { warmJobs.shift()(); return true; } catch (e) {} }
  if (pumpCuts(6)) return true;      // (the bites, a slice at a time)
  if (biteBytes > BITE_CAP * 0.75) return false;      // (full enough: the rest are made when they're wanted)
  while (warmList.length) { const [type, k] = warmList[0], need = shapeNeeded(type);
    if (need && backroom.usable()) { if (!closeAway) fetchClose(type, need); return true; }      // (its close-up made in the back room first)
    warmList.shift(); try { const m = sizedMesh(type, 0); if (k) warmStages(type, m, warmJobs, k); return true; } catch (e) {} }
  return false;
}
// (is this food's close-up shape still to be made? A new model's (newitems.js): the shape it came with goes to the back room)
let closeAway = null;
function shapeNeeded(type) { if (!HIALL[type]) return null; const nf = NEW_ON ? newFood(type) : null; return nf ? (hiCache['~' + type] ? null : nf) : hiCache[type] ? null : {}; }
function fetchClose(type, nf) {
  const given = nf.geo ? nf.geo() : null, name = given ? '~' + type : type, key = 'c' + ++shapeN; closeAway = type;
  return backroom.ask('hi', given ? { key, type } : { key, type, recipe: type, print: printOf(type) }, { give: given ? () => packShape(given) : null }).then(({ shape, stats }) => {
    closeAway = null; if (hiCache[name]) return; const g = hiCache[name] = unpackShape(shape); g.userData.backKey = key; if (!given) g.userData.recipe = type; if (stats) foodStats[type] = stats; },
  () => { closeAway = null; if (backroom.usable()) try { hiCache[name] || (given ? (hiCache[name] = sealSolid(solidOnly(given, type))) : closeUp(type)); } catch (e) { warmList = warmList.filter(x => x[0] !== type); } });      // (it couldn't make this one: made here)
}
// these foods' close-ups, before a mode that puts them out as it starts (the barbecue's veg: 1.4 seconds of a slow phone, in the tap on PLAY).
// Behind the loading screen they're made here, one between breaths; in play (a change of mode) the back room makes them
export async function foodAhead(types, rest) {
  for (const t of types) { const need = shapeNeeded(t); if (!need) continue;
    if (window.__gameOn) { backroom.open(); if (backroom.usable()) { await fetchClose(t, need); continue; } }
    await rest(); try { sizedMesh(t, 0); } catch (e) { /* (made when it's wanted, as before) */ } }
}
// every bitten stage (and drink level) of a food's shapes, made now rather than on the bite (or queued as jobs)
export function warmStages(type, m, jobs = null, only = 0) {
  const def = FOODS[type]; if (!biteable(def) && !levelable(type)) return;
  m.traverse(o => { if (!o.isMesh || !isFoodMat(o.material) || !o.geometry) return;
    const g = o.geometry, run = (f) => jobs ? jobs.push(f) : f();
    if (biteable(def)) { for (let k = 1; k < def.bites; k++) if (!only || k === only) queueCut(type, g, k, def.bites, false); }      // (cut a slice a frame: pumpCuts)
    else if (only <= 1) for (let k = 1; k <= 4; k++) run(() => levelGeo(type, g, k)); });
}
export const HI_NEAR = 3.2;      // (metres: closer than this you see the detailed food)
// the detailed shapes: the fast food (foodmodels.js), the fruit, veg and bakery (foodveg.js). Drawn in foodMat (lit
// like real food: pores, crumb, shine); far away the simple shape in the flat material, as before
const HIALL = { ...HI, ...HI2 };
const isFoodMat = (m) => m === vcLambert || m === foodMat || m === brandLambert() || m === foodPrintMat() || !!(m && m.userData && m.userData.newFood);      // (the printed ones too: brands.js)
// (foodMat's program built with the level, not when the first detailed food comes near: a stand-in of each kind
// (one on its own, one in a batch) on a layer no camera draws, so the shader warm-up builds it: shaderwarm.js)
function foodMatStandIns(scene) {
  const g = new THREE.PlaneGeometry(0.01, 0.01), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(1), 3)); g.setAttribute('surf', new THREE.Float32BufferAttribute(new Array(n * 2).fill(0.5), 2));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(n * 2).fill(0.002), 2));
  const ms = [foodMat, foodPrintMat(), brandLambert()], all = ms.flatMap(m => { const b = new THREE.InstancedMesh(g, m, 1); b.setMatrixAt(0, new THREE.Matrix4()); return [new THREE.Mesh(g, m), b]; });
  for (const o of all) { o.frustumCulled = false; o.raycast = () => {}; o.layers.set(31); o.name = 'food surface warm-up'; scene.add(o); }
}
// a food's close-up shape (made here if it isn't yet: warmFood has the back room make them before they're wanted)
const closeUp = (type) => { let g = hiCache[type]; if (!g) { g = hiCache[type] = sealSolid(solidOnly(HIALL[type](), type)); g.userData.recipe = type; biteStats.here = (biteStats.here || 0) + 1; } return g; };
const sizedMesh = (type, v) => {
  if (NEW_ON) { const o = itemObject(type, v, HI_NEAR); if (o) { const k = bigFor(FOODS[type]); if (k !== 1) o.scale.multiplyScalar(k); return o; } }      // (a new model, when they're on and it's in: newitems.js)
  let m = meshFor(type, v);
  const nf = NEW_ON && HIALL[type] ? newFood(type) : null;      // (a food's new close-up: newitems.js)
  if (nf) { const lod = new THREE.LOD(), hk = '~' + type, hg = hiCache[hk] || (hiCache[hk] = sealSolid(solidOnly(nf.geo(), type))); lod.addLevel(new THREE.Mesh(hg, nf.mat), 0); lod.addLevel(m, HI_NEAR); lod.userData.newModel = type; m = lod; queueFar(type, hg); }
  else if (HIALL[type]) { const lod = new THREE.LOD(); lod.addLevel(new THREE.Mesh(closeUp(type), PRINTED.has(type) ? foodPrintMat() : foodMat), 0); lod.addLevel(m, HI_NEAR); m = lod; queueFar(type, hiCache[type]); }
  else if (type === 'pint') { const lod = new THREE.LOD(); lod.addLevel(new THREE.Mesh(pintGeo(), pintMat()), 0); lod.addLevel(m, HI_NEAR); m = lod; }
  else if (PROP[type]) { const lod = new THREE.LOD(), hi = new THREE.Mesh(propGeo(type), foodMat); hi.name = type + ' close up'; addItemNodes(hi, type); lod.addLevel(hi, 0); lod.addLevel(m, HI_NEAR); m = lod; }      // (the soda gun, shake and dart made like the guns close up, in the food look: weapons/items.js PROP; their hold on the close-up's nodes)      // (the detailed pint close up: pint.js)
  const k = bigFor(FOODS[type]); if (k !== 1) m.scale.multiplyScalar(k); return m; };
// THE GLOW round food you can pick up: one soft warm halo per item, gently pulsing. All of them are drawn together, as
// ONE instanced layer of camera-facing squares (it was a sprite per item: 300 food in the shop = 300 separate draws, a
// big cost on a phone or a headset). Same picture, same size, same blending and haze as the sprites were.
const HALO_MAT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,245,190,1)'); r.addColorStop(0.3, 'rgba(255,220,100,0.6)'); r.addColorStop(0.65, 'rgba(255,200,60,0.18)'); r.addColorStop(1, 'rgba(255,200,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.keepCPU = true;      // (keepCPU: the food's shared pictures and shapes are drawn by the title's Ronnie too, on his own graphics context)
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 });
  // (each square turned to face you, like a sprite: its centre placed by the instance, its size from the instance's scale)
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mvPosition.xy += position.xy * length(instanceMatrix[0].xyz);
    gl_Position = projectionMatrix * mvPosition;`); };
  m.customProgramCacheKey = () => 'halo-billboard';
  return m; })();
// more camera-facing squares drawn the same way as the glow (one program for both: nothing new to build): fooddetail.js's steam
export function billboardLayer(scene, map, opacity, max, blending = THREE.NormalBlending) {
  const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending, opacity });
  m.onBeforeCompile = HALO_MAT.onBeforeCompile; m.customProgramCacheKey = HALO_MAT.customProgramCacheKey;
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, max);
  im.count = 0; im.frustumCulled = false; im.renderOrder = 2; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.raycast = () => {};
  scene.add(im); return im;
}
export const foodGlow = (t) => { HALO_MAT.opacity = 0.34 + Math.sin(t * 2.6) * 0.12; };
const _bc = new THREE.Vector3(), _bp = new THREE.Vector3(), _bfr = new THREE.Frustum(), _bpm = new THREE.Matrix4(), _bsp = new THREE.Sphere();
const HALO_MAX = 2048, _hm = new THREE.Matrix4(), _hp = new THREE.Vector3(), _hq = new THREE.Quaternion(), _hs = new THREE.Vector3();
function haloLayer(scene) {
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), HALO_MAT, HALO_MAX);
  im.count = 0; im.frustumCulled = false; im.renderOrder = 2; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.name = 'food halos'; im.raycast = () => {};      // (never in the way of a pointer)
  scene.add(im); return im;
}
export class Item {
  constructor(type, v = 0) {
    this.type = type;
    this.def = FOODS[type];
    this.variant = v;
    this.obj = new THREE.Group(); this.obj.userData.variant = v;      // (js/grips.js: a hold fitted to this shape)
    this.obj.add(sizedMesh(type, v)); this.findShapes(); this.newModel();
    this.radius = this.def.radius * bigFor(this.def);
    // food you can pick up glows a little (a soft warm halo round it, gently pulsing) so it stands out
    if (bigFor(this.def) !== 1) this.halo = { visible: true, size: this.radius * 7 };      // (drawn by the manager's halo layer)
    this.sizeK = 1;
    this.vel = new THREE.Vector3();
    this.prev = new THREE.Vector3();   // position last frame (for swept hit tests)
    this.spin = new THREE.Vector3();
    this.reset();
  }
  // a bigger (or smaller) piece than usual, model, reach and glow together (the BOSS FIGHT's food: 2x). Back to 1 when the
  // piece is used again somewhere else
  setSize(k) {
    if (k === this.sizeK) return; const m = this.obj.children[0], b = bigFor(this.def);
    if (m) m.scale.setScalar(b * k); this.radius = this.def.radius * b * k; if (this.halo) this.halo.size = this.radius * 7; this.sizeK = k;
  }
  // (the meshes whose shape changes as it's eaten or drunk, with their whole shapes)
  findShapes() { const out = []; if (biteable(this.def) || levelable(this.type)) this.obj.traverse(o => { if (o.isMesh && isFoodMat(o.material) && o.geometry) out.push([o, o.geometry]); }); this.shapes = out; this.level = 0; }
  // the bitten side, in the item's own frame (js/hold.js turns it to face you in your hand): its biggest bitten piece's
  biteSide() {
    if (this._biteSide !== undefined) return this._biteSide;
    let best = null, bv = -1; for (const sh of this.shapes || []) { const g = sh[1]; if (!g.boundingBox) g.computeBoundingBox(); const z = g.boundingBox.getSize(_bs); if (z.x * z.y * z.z > bv) { bv = z.x * z.y * z.z; best = sh; } }
    if (!best || !biteable(this.def)) return (this._biteSide = null);
    const q = new THREE.Quaternion(); for (let o = best[0]; o && o !== this.obj; o = o.parent) q.premultiply(o.quaternion);
    return (this._biteSide = biteDir(this.type, best[1]).applyQuaternion(q).normalize());
  }
  // bites left: the shape with that many bites out of it (multiplayer: the host's snapshot carries it, so everyone sees it)
  setBites(n) {
    n = Math.max(0, Math.min(this.def.bites, n | 0)); this.bitesLeft = n; const taken = this.def.bites - n; let wait = false;
    if (biteable(this.def)) for (const [m, base] of this.shapes) { const g = biteGeo(this.type, base, taken, this.def.bites); if (g) m.geometry = g; else wait = true; }
    if (wait) { waiting.add(this); if (biteable(this.def)) for (let k = this.def.bites - 1; k > taken; k--) for (const [, base] of this.shapes) queueCut(this.type, base, k, this.def.bites, true);
      for (const [, base] of this.shapes) queueCut(this.type, base, taken, this.def.bites, true); } else waiting.delete(this);      // (its bitten shape is on its way, the next ones right behind: pumpCuts)
  }
  // a drink's level: 0 full .. 4 empty
  setLevel(k) { k = Math.max(0, Math.min(4, k | 0)); if (k === this.level || !levelable(this.type)) return; this.level = k; for (const [m, base] of this.shapes) m.geometry = levelGeo(this.type, base, k); }
  // how big it's drawn as it's eaten (a bitten shape only shrinks a little: the bite shows what's gone)
  get eatScale() { const f = this.eatFraction; return biteable(this.def) ? 0.8 + 0.2 * f : 0.55 + 0.45 * f; }
  reset() {
    this.setBites(this.def.bites); this.setLevel(0);
    this.heldBy = null;
    this.resting = false;
    this.dead = false;
    this.empty = false;        // finished can
    this.opened = false;
    this.chug = 0;
    this.thrownByPlayer = false;
    this.shelf = false; this.fromClutter = false;
    this.incoming = false;      // thrown at Ronnie by a character
    this.foodPass = false;      // ...and it's food (Harry's passes), not veg
    this.thrower = null;
    this.temp = false;
    this.swatted = false;
    this.restTime = 0;
    this.age = 0;
    this.spawnScale = 0.01;
    this.obj.scale.setScalar(0.01);
    this.vel.set(0, 0, 0); this.spin.set(0, 0, 0);
    this.obj.visible = true;
  }
  setVariant(v) { if (this.variant === v) return; this.variant = v; this.obj.userData.variant = v; this.remodel(); }
  remodel() { const v = this.variant, s = this.obj.scale.x, lv = this.level; this.obj.clear(); this.obj.add(sizedMesh(this.type, v)); this.findShapes(); this.setBites(this.bitesLeft); this.setLevel(lv); this.obj.scale.setScalar(s); if (this.sizeK !== 1) { const k = this.sizeK; this.sizeK = 1; this.setSize(k); } this.newModel(); }
  // (the new models, when they're on (newitems.js): its hold's name says which shape it is (grips.js), and one still on its
  // way swaps in when it comes)
  newModel() { if (!NEW_ON) return; const m = this.obj.children[0]; this.obj.userData.nk = m && m.userData.newModel ? '~new' : '';
    if (!this.obj.userData.nk) whenReady(this.type, this.variant, () => { if (HIALL[this.type]) refar(this.type); this.remodel(); }); }
  get pos() { return this.obj.position; }
  get eatFraction() { return this.bitesLeft / this.def.bites; }
}

export class ItemManager {
  constructor(scene, room) {
    this.scene = scene;
    this.room = room;
    this.items = [];
    this.pool = {};
    this.respawnQueue = [];
    this.onLand = null;        // callback(item, speed)
    this.halos = haloLayer(scene);
    this.batchTick = 0; this.batches = new Map();      // food shape -> { im (one instanced draw for every bit of food with that shape), n }
    foodMatStandIns(scene);
  }
  // EVERY BIT OF FOOD WITH THE SAME SHAPE IN ONE DRAW: it was a draw each (~120 in the pub, ~160 in Lidl, each costing
  // the phone or headset the same however small the food); now it's one per kind of shape (~25-30). Called just before
  // the picture's drawn (scene.onBeforeRender: everything's in its final place by then, for whichever camera's
  // drawing). Each food's own shape stays where it was (the game moves it, holds it, scales it as it's eaten), just
  // not drawn itself. The close-up / far-away detail is picked the same way the LOD did (HI_NEAR from the camera).
  syncDraw(camera) {
    const B = this.batches; for (const b of B.values()) b.n = 0;
    const cam = _bc.setFromMatrixPosition(camera.matrixWorld), zoom = camera.zoom || 1;
    _bfr.setFromProjectionMatrix(_bpm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));      // (only what this camera can see goes in: the batches draw every copy they're given)
    for (const it of this.items) {
      const o = it.obj; if (it.dead || !o.parent) continue;
      let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) { vis = false; break; } if (!vis) continue;
      for (const c of o.children) {
        if (!c.visible && !c.userData.bv) continue;      // (a shape hidden for a moment: a fresh Guinness while its stand-in settles, barstations.js. bv: hidden by this batching last time, not by anyone: without it every plain shape (drinks, bakery, leftovers) vanished after its first frame)
        let m = null;
        if (c.isLOD) { c.autoUpdate = false; const lv = c.levels; c.getWorldPosition(_bp); const d = _bp.distanceTo(cam) / zoom; let pick = lv[0].object;
          for (const l of lv) { if (d >= l.distance) pick = l.object; } for (const l of lv) l.object.visible = false; m = pick; }
        else if (c.isMesh && !c.isInstancedMesh) m = c;
        if (!m || !isFoodMat(m.material) || !m.geometry) { if (c.isLOD && m) m.visible = true; continue; }      // (any other kind of material: drawn as it was)
        m.visible = false; m.userData.bv = true; m.updateWorldMatrix(true, false);
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (!_bfr.intersectsSphere(_bsp.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld))) continue;
        let b = B.get(m.geometry); if (!b) B.set(m.geometry, b = { im: null, n: 0, cap: 0 });
        if (b.n >= b.cap) this.growBatch(b, m.geometry, Math.max(8, b.cap * 2), m.material);
        b.im.setMatrixAt(b.n++, m.matrixWorld);
      }
    }
    for (const b of B.values()) { if (!b.im) continue; b.im.count = b.n; b.im.visible = b.n > 0; if (b.n) b.im.instanceMatrix.needsUpdate = true; }
    // (a shape nothing's been drawn with for a minute or so (a stage of a bite long eaten, last game's food): its batch goes,
    // and with it the batch's hold on the shape (the bitten stages' cap counts on it: 2.31.225). Back the next time it's needed)
    if (!(++this.batchTick & 63)) for (const [geo, b] of B) { if (b.n || !b.im) { b.idle = 0; continue; } if ((b.idle = (b.idle || 0) + 64) < 3600) continue;
      this.scene.remove(b.im); b.im.dispose(); B.delete(geo); }
  }
  growBatch(b, geo, cap, mat = vcLambert) {
    const im = new THREE.InstancedMesh(geo, mat, cap); im.frustumCulled = false; im.raycast = () => {}; im.name = 'food batch'; im.count = 0;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (b.im) { im.instanceMatrix.array.set(b.im.instanceMatrix.array.subarray(0, b.n * 16)); this.scene.remove(b.im); b.im.dispose(); }
    b.im = im; b.cap = cap; this.scene.add(im);
  }
  // every glowing item's halo, where it is right now (hidden while it's held, finished, or not in the world)
  updateHalos() {
    const im = this.halos; if (!im.parent) this.scene.add(im); let n = 0;
    for (const it of this.items) { const h = it.halo; if (!h || it.dead || !h.visible || !it.obj.visible || !it.obj.parent || n >= HALO_MAX) continue;
      let o = it.obj, vis = true; while (o) { if (!o.visible) { vis = false; break; } o = o.parent; } if (!vis) continue;
      if (it.obj.parent === this.scene) { _hp.copy(it.obj.position); _hs.setScalar(h.size * it.obj.scale.x); }
      else { it.obj.updateWorldMatrix(true, false); it.obj.matrixWorld.decompose(_hp, _hq, _hs); _hs.setScalar(h.size * _hs.x); }
      _hm.compose(_hp, _hq.identity(), _hs); im.setMatrixAt(n++, _hm); }
    im.count = n; if (n) im.instanceMatrix.needsUpdate = true;
  }

  spawn(type, pos, vel = null, v = null) {
    if (this.drinksOnly && FOODS[type] && !FOODS[type].drink && !FOODS[type].prop) type = 'beer';      // (Run the Pub: anything that would turn up is a drink)
    if (type === 'can' && (v === null || v === undefined)) v = NEW_ON ? pickNew('can') : pickVariant();      // (a natural mix of the three cans; the new models: the 330ml ones too)
    else if (NEW_ON && (v === null || v === undefined) && (type === 'lager' || type === 'crushed')) v = pickNew(type);
    { const sf = (FOODS[type] && FOODS[type].sfx) || type; loadSfx('bite_' + sf, 'drink_' + sf, 'open_' + sf); }      // (its own recorded bites or glugs: fetched the first time one of them turns up, audio.js)
    const pool = this.pool[type] || (this.pool[type] = []);
    const it = pool.pop() || new Item(type, v ?? 0);
    if (v !== null && v !== undefined) it.setVariant(v);
    if (it.sizeK !== 1) it.setSize(1);
    it.reset();
    it.obj.position.copy(pos);
    it.prev.copy(pos);
    it.obj.rotation.set(0, Math.random() * Math.PI * 2, 0);
    if (vel) { it.vel.copy(vel); it.spawnScale = 1; it.obj.scale.setScalar(1); }
    this.scene.add(it.obj);
    this.items.push(it);
    return it;
  }

  remove(it) {
    it.dead = true;
    it.heldBy = null;
    this.scene.remove(it.obj);
    const i = this.items.indexOf(it);
    if (i >= 0) this.items.splice(i, 1);
    (this.pool[it.type] || (this.pool[it.type] = [])).push(it);
  }

  // Put a fresh item of this type on a free spawn spot after a delay.
  queueRespawn(type, delay = this.respawnDelay || TUNING.respawnDelay) { this.respawnQueue.push({ type, t: delay }); }

  // a free place for new food: never on top of another bit of food (they used to pile up on each other), and never
  // right next to a player (it looked like eating made more appear in front of you). If every spot is taken, the
  // emptiest one.
  freeSpawn() {
    const sp = this.room.spawns, avoid = this.avoid ? this.avoid() : [], GAP = 0.3 * 0.3;
    const room = (p) => { let m = 1e9; for (const it of this.items) { if (it.dead || it.heldBy) continue; const d = it.pos.distanceToSquared(p); if (d < m) m = d; } return m; };
    let best = sp[0], bd = -1;
    for (let tries = 0; tries < 60; tries++) {
      const p = sp[Math.floor(Math.random() * sp.length)];
      if (tries < 45 && avoid.some(a => Math.hypot(a.x - p.x, a.z - p.z) < 4)) continue;
      const d = room(p); if (d > GAP) return p; if (d > bd) { bd = d; best = p; }
    }
    return best;
  }
  // more places for food: next to every spot the level gives, wherever the same flat surface carries on (a table,
  // a counter, a bench) and nothing solid's in the way. Uses the level's collision boxes, so it's quick.
  densify() {
    const sp = this.room.spawns, cols = this.room.colliders || []; if (!sp.length || !cols.length) return 0;
    const surfaceAt = (x, z, y, inset = 0.07) => { let top = null;
      for (const b of cols) { if (x < b.min.x + inset || x > b.max.x - inset || z < b.min.z + inset || z > b.max.z - inset) continue; const t = b.max.y; if (t > y - 0.3 && t < y + 0.01 && (top === null || t > top)) top = t; }
      return top; };
    const blocked = (p, c, s0) => cols.some(b => b.max.y > s0 + 0.03 && b.min.y < s0 + 0.2 && Math.max(p.x, c.x) > b.min.x - 0.09 && Math.min(p.x, c.x) < b.max.x + 0.09 && Math.max(p.z, c.z) > b.min.z - 0.09 && Math.min(p.z, c.z) < b.max.z + 0.09);
    const all = sp.slice(), added = [], N = 6, out = this.room.foodKeepOut || [], dorm = (this.room.dormant && this.room.dormant.entries) || [];
    for (const p of sp) {
      const s0 = surfaceAt(p.x, p.z, p.y, 0); if (s0 === null) continue;
      // (not in among things standing there with no collision box: the shop's products, its bakery buns and magazines)
      const near = out.filter(b => p.x > b.min.x - 0.5 && p.x < b.max.x + 0.5 && p.z > b.min.z - 0.5 && p.z < b.max.z + 0.5 && p.y > b.min.y - 0.3 && p.y < b.max.y + 0.3),
        nearD = dorm.filter(e => Math.abs(e.pos.x - p.x) < 0.7 && Math.abs(e.pos.z - p.z) < 0.7 && Math.abs(e.pos.y - p.y) < 0.4),
        taken = (c) => near.some(b => c.x > b.min.x - 0.07 && c.x < b.max.x + 0.07 && c.z > b.min.z - 0.07 && c.z < b.max.z + 0.07 && c.y > b.min.y - 0.05 && c.y < b.max.y + 0.08)
          || nearD.some(e => (e.pos.x - c.x) ** 2 + (e.pos.z - c.z) ** 2 < (e.r + 0.08) ** 2);
      for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2 + 0.4, c = new THREE.Vector3(p.x + Math.cos(a) * 0.32, p.y, p.z + Math.sin(a) * 0.32);
        if (all.some(q => Math.abs(q.y - c.y) < 0.3 && (q.x - c.x) ** 2 + (q.z - c.z) ** 2 < 0.28 * 0.28)) continue;
        const s1 = surfaceAt(c.x, c.z, p.y); if (s1 === null || Math.abs(s1 - s0) > 0.02 || blocked(p, c, s0) || taken(c)) continue;
        added.push(c); all.push(c); }
    }
    sp.push(...added); return added.length;
  }
  nearest(point, radius, filter = null) {
    if (this.room.clutter && !this.drinksOnly) this.room.clutter.wakeNear(this, point, radius + 0.05);
    if (this.room.dormant && !this.drinksOnly) this.room.dormant.wakeNear(this, point, radius + 0.05);       // shop displays: bakery, magazines, bags     // cans, bottles, crisps and pizza lying about can be picked up
    let best = null, bd = radius * radius;
    for (const it of this.items) {
      if (it.dead || (filter && !filter(it))) continue;
      const d = it.pos.distanceToSquared(point) - it.radius * it.radius;
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }

  update(dt) { this.update1(dt); this.updateHalos(); if (!foodRest.hold || waiting.size) pumpCuts(waiting.size ? 5 : 2.5); }
  update1(dt) {
    if (this.clientMode) { for (const it of this.items) { it.age += dt; if (it.spawnScale < 1) { it.spawnScale = Math.min(1, it.spawnScale + dt * 4); } if (it.obj.scale.x < 0.05 && !it.heldBy) it.obj.scale.setScalar(Math.max(0.05, it.spawnScale) * it.eatScale); if (it.netMirror && !it.heldBy) it.prev.copy(it.pos); else if (!it.netMirror) {} } this.items.filter(it => !it.netMirror && !it.heldBy).forEach(() => {}); }
    // big places never run dry: top up with random junk food every so often
    if (!this.clientMode && this.minFood && (this.topUpT = (this.topUpT || 0) - dt) <= 0) {
      this.topUpT = this.topUpEvery || 1.0;
      let food = this.respawnQueue.length;
      for (const it of this.items) if (!it.def.veg && !it.def.prop && !it.temp && !it.empty && !it.incoming) food++;
      // (far short, e.g. straight after Run the Pub, which only has drinks: fill back up within a couple of seconds, a few
      // a frame, instead of one a second, which left the next game nearly empty of food for minutes)
      const mf = Math.round(this.minFood * roomNum('food'));      // (a room's FOOD ABOUT: less, normal, loads)
      const n = food < mf * 0.9 ? Math.min(4, mf - food) : food < mf ? 1 : 0; if (n > 1) this.topUpT = 0.05;
      for (let k = 0; k < n; k++) { const veg = this.vegShare && Math.random() < this.vegShare; const it = this.spawn(veg ? ['apple', 'banana', 'orange', 'broccoli', 'carrot', 'pear', 'tomato'][Math.floor(Math.random() * 7)] : pickJunk(), this.freeSpawn()); if (veg) it.shelf = true; }
    }
    for (const it of this.items) if (it.halo) it.halo.visible = !it.heldBy && !it.empty;
    for (let i = this.respawnQueue.length - 1; i >= 0; i--) {
      const r = this.respawnQueue[i];
      r.t -= dt;
      if (r.t <= 0 && this.clientMode) { this.respawnQueue.splice(i, 1); continue; }
      if (r.t <= 0) { this.respawnQueue.splice(i, 1); this.spawn(r.type, this.freeSpawn()); this.onSpawn && this.onSpawn(r.type); }
    }
    const b = this.room.bounds, g = TUNING.gravity;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.age += dt; if (!it.feel) it.feel = feelFor(it.type, it.def);
      if (it.sqA) squashStep(it, dt);
      if (it.settleTo) { if (it.heldBy || !it.resting) it.settleTo = null; else { const r = it.obj.rotation, k = Math.min(1, dt * 16); r.x += (it.settleTo[0] - r.x) * k; r.z += (it.settleTo[1] - r.z) * k;
        if (Math.abs(it.settleTo[0] - r.x) + Math.abs(it.settleTo[1] - r.z) < 0.002) { r.x = it.settleTo[0]; r.z = it.settleTo[1]; it.settleTo = null; it.netSent = false; } } }      // (multiplayer: send where it ended up)
      if (it.spawnScale < 1) { it.spawnScale = Math.min(1, it.spawnScale + dt * 4); it.obj.scale.setScalar(easeOutBack(it.spawnScale) * it.eatScale); }
      else if (it.obj.scale.x < 0.05 && !it.heldBy) it.obj.scale.setScalar(it.eatScale);      // (put out full-size straight away, e.g. the glasses behind the bar: they were left tiny, so invisible)
      if (it.heldBy) { it.resting = false; it.restTime = 0; continue; }
      if ((it.netMirror && !it.ownedHere) || it.remoteOwner) continue;      // (multiplayer: whoever owns it moves it: the host, or whoever grabbed it last)
      if (it.resting) {
        it.restTime += dt;
        if ((it.def.veg || it.empty || it.temp) && it.restTime > 6 && !it.shelf) this.remove(it);
        continue;
      }
      // integrate
      it.prev.copy(it.pos);
      it.vel.y += g * dt;
      const fe = it.feel; if (fe.drag && !it.def.dart) it.vel.multiplyScalar(Math.exp(-fe.drag * dt));      // (air: a magazine flutters down, a can doesn't notice)
      it.pos.addScaledVector(it.vel, dt);
      if (it.def.dart) {           // darts fly point first, and can stick in the board
        if (it.vel.lengthSq() > 1) it.obj.quaternion.setFromUnitVectors(_c.set(0, 0, -1), _v.copy(it.vel).normalize());
        if (this.room.dartboard && this.room.dartboard.hitTest(it)) continue;
      } else { it.obj.rotation.x += it.spin.x * dt; it.obj.rotation.y += it.spin.y * dt; it.obj.rotation.z += it.spin.z * dt; }
      // tellies: anything thrown hard at the screen smashes it
      if (this.room.tvs && it.vel.lengthSq() > 6) for (const tv of this.room.tvs) { if (tv.broken) continue;
        const d0 = _v.subVectors(it.prev, tv.c).dot(tv.n), d1 = _c.subVectors(it.pos, tv.c).dot(tv.n);
        if (d0 > -0.02 && d1 < it.radius + 0.02 && d0 - d1 > 1e-4) {
          const k = THREE.MathUtils.clamp((d0 - it.radius) / (d0 - d1), 0, 1), hp = it.prev.clone().lerp(it.pos, k), off = hp.clone().sub(tv.c);
          const u = off.dot(tv.u), w = off.y;
          if (Math.abs(u) < tv.w / 2 + it.radius && Math.abs(w) < tv.h / 2 + it.radius) {
            tv.broken = true; this.onTvSmash && this.onTvSmash(tv, hp, u / tv.w + 0.5, w / tv.h + 0.5);
            it.pos.copy(hp).addScaledVector(tv.n, it.radius + 0.01); const vn = it.vel.dot(tv.n); it.vel.addScaledVector(tv.n, -vn * 1.4).multiplyScalar(0.4); } } }
      const r = it.radius;
      let hit = false, impact = 0;
      // room shell
      if (it.pos.y < r) { const vy = -it.vel.y; impact = Math.max(impact, vy); it.pos.y = r; it.vel.y = vy > 0.5 ? vy * fe.bounce : 0; groundRub(it, fe, vy, dt); hit = true; it.surf = 0; }
      if (it.pos.y > b.y1 - r) { it.pos.y = b.y1 - r; it.vel.y = -Math.abs(it.vel.y) * 0.3; }
      if (it.pos.x < b.x0 + r) { impact = Math.max(impact, -it.vel.x); it.pos.x = b.x0 + r; it.vel.x = Math.abs(it.vel.x) * 0.35; }
      if (it.pos.x > b.x1 - r) { impact = Math.max(impact, it.vel.x); it.pos.x = b.x1 - r; it.vel.x = -Math.abs(it.vel.x) * 0.35; }
      if (it.pos.z < b.z0 + r) { impact = Math.max(impact, -it.vel.z); it.pos.z = b.z0 + r; it.vel.z = Math.abs(it.vel.z) * 0.35; }
      if (it.pos.z > b.z1 - r) { impact = Math.max(impact, it.vel.z); it.pos.z = b.z1 - r; it.vel.z = -Math.abs(it.vel.z) * 0.35; }
      // furniture
      let onTop = it.pos.y <= r + 0.001;
      for (const c of this.room.colliders) {
        // (nowhere near it: said straight off. A game starts with everything to eat falling the last bit on to its table, all of it against everything in the place)
        const q = it.pos, lo = c.min, hi = c.max; if (q.x - r >= hi.x || q.x + r <= lo.x || q.z - r >= hi.z || q.z + r <= lo.z || q.y - r >= hi.y || q.y + r <= lo.y) continue;
        _c.copy(it.pos).clamp(c.min, c.max);
        _v.subVectors(it.pos, _c);
        const d2 = _v.lengthSq();
        if (d2 >= r * r) continue;
        const d = Math.sqrt(d2);
        if (d < 1e-5) { _v.set(0, 1, 0); } else _v.multiplyScalar(1 / d);
        it.pos.addScaledVector(_v, r - d);
        const vn = it.vel.dot(_v);
        if (vn < 0) { impact = Math.max(impact, -vn); it.vel.addScaledVector(_v, -vn * (1 + (_v.y > 0.7 && -vn < 0.5 ? 0 : fe.bounce))); if (_v.y > 0.7) groundRub(it, fe, -vn, dt); else it.vel.multiplyScalar(0.6 + 0.3 * fe.keep); }
        if (_v.y > 0.7) { onTop = true; it.surf = c.max.y; }      // (what it's on: seat() stands a new model on it)
        hit = true;
      }
      if (hit && impact > 0.6) { squashOn(it, impact); if (this.onLand) this.onLand(it, impact); }
      if (onTop) {
        if (fe.roll) { const rr = Math.max(0.02, r); it.spin.set(it.vel.z / rr, it.spin.y * 0.9, -it.vel.x / rr); }      // (fruit rolls the way it's going)
        else it.spin.multiplyScalar(0.9);
        if (it.vel.lengthSq() < 0.02) { it.resting = true; it.vel.set(0, 0, 0); settle(it); if (NEW_ON) seat(this, it); }
      }
    }
  }
}

// PHYSICS FEEL: every kind of thing flies, lands, bounces, rolls and squashes its own way. Fruit bounces and rolls
// away across the floor; a burger lands with a soft squish and stays put; glasses and cans clunk down and stand;
// magazines and beer mats flutter; a chair thuds. Heavy things also don't throw as far. (bounce: how much of the hit
// comes back; keep: how much speed survives a bounce; squash: how much it squishes on landing; drag: air; slide: how
// fast it stops sliding; throw: how hard it leaves your hand.)
const ROLLERS = new Set(['apple', 'orange', 'tomato', 'pear', 'sprout', 'pepper', 'cauliflower']);
const SQUISHY = new Set(['burger', 'pizza', 'hotdog', 'kebab', 'taco', 'burrito', 'pasty', 'sausageroll', 'croissant', 'baguette', 'muffin', 'painchoc', 'swirl', 'icedbun', 'pancakes', 'waffle', 'cupcake', 'icecream', 'nuggets', 'chicken', 'poop', 'doughnut', 'churros', 'onionrings', 'fries']);
export function feelFor(type, def) {
  let f;
  if (def.chair) f = { bounce: 0.08, keep: 0.45, squash: 0, drag: 0.01, slide: 7 };
  else if (def.mag || def.mat) f = { bounce: 0.05, keep: 0.35, squash: 0.06, drag: 1.1, slide: 10 };
  else if (def.bag) f = { bounce: 0.06, keep: 0.4, squash: 0.22, drag: 0.25, slide: 9 };
  else if (def.drink || def.vessel || def.condiment || def.gun) f = { bounce: 0.22, keep: 0.72, squash: 0.04, drag: 0.02, slide: 6 };
  else if (ROLLERS.has(type)) f = { bounce: 0.46, keep: 0.82, squash: 0.12, drag: 0.03, slide: 0.9, roll: true };
  else if (def.veg) f = { bounce: 0.32, keep: 0.7, squash: 0.1, drag: 0.04, slide: 5 };
  else if (SQUISHY.has(type)) f = { bounce: 0.12, keep: 0.55, squash: 0.34, drag: 0.04, slide: 8 };
  else f = { bounce: 0.25, keep: 0.65, squash: 0.16, drag: 0.04, slide: 7 };      // (crisps, choc, cookie...)
  f.throw = def.chair ? 0.5 : THREE.MathUtils.clamp(1.18 - (def.mass || 0.2) * 0.55, 0.72, 1.15);
  return f;
}
// a landing squish: flattened on the way down, then a springy wobble back to its shape
export function squashOn(it, impact) {
  const f = it.feel; if (!f || !f.squash || it.spawnScale < 1 || impact < 0.9) return;
  const a = Math.min(1, impact / 5) * f.squash; if (a > (it.sqA || 0) * Math.exp(-7 * (it.sqT || 0))) { it.sqA = a; it.sqT = 0; }
}
function squashStep(it, dt) {
  const base = it.eatScale;
  if (it.heldBy || it.spawnScale < 1) { it.sqA = 0; it.obj.scale.setScalar(it.spawnScale < 1 ? it.obj.scale.x : base); return; }
  it.sqT += dt; const k = it.sqA * Math.exp(-7 * it.sqT) * Math.cos(26 * it.sqT);
  if (it.sqT > 0.7) { it.sqA = 0; it.obj.scale.setScalar(base); return; }
  it.obj.scale.set(base * (1 + k * 0.55), base * (1 - k), base * (1 + k * 0.55));
}
// on the floor or a table top: a real bounce loses some speed; sliding along, it slows down (fruit rolls on and on)
function groundRub(it, fe, vy, dt) {
  const k = vy > 0.5 ? fe.keep : Math.exp(-fe.slide * dt); it.vel.x *= k; it.vel.z *= k;
}
const TAU = Math.PI * 2, nearAngle = (cur, to) => to + TAU * Math.round((cur - to) / TAU);

// Lay things down nicely when they come to rest.
function settle(it) {
  const r = it.obj.rotation; it._rx = r.x; it._rz = r.z;
  if (it.def.drink) { r.x = it.empty ? Math.PI / 2 : 0; r.z = 0; }
  else if (it.def.mag) { r.x = 0; r.z = 0; }
  else if (it.def.bat) { r.x = -Math.PI / 2; r.z = 0; }
  else if (it.def.flat) { r.x = 0; r.z = 0; }
  else { r.x = 0; r.z = 0; }
  // (it tips over onto its resting side in a moment rather than snapping there)
  const tx = r.x, tz = r.z; r.x = it._rx; r.z = it._rz; it.settleTo = [nearAngle(it._rx, tx), nearAngle(it._rz, tz)];
}

// (the new models: newitems.js) stand it on what it came to rest on, its own foot on the surface rather than its round
// (the ball it flies as), so a pint doesn't sink 3cm into the table and a beer mat doesn't hover 3cm over it; a drink
// (or anything else) set down on a beer mat stands on the mat's top, and a mat set down under one lifts it onto it
export function seat(mgr, it) {
  if (it.surf === undefined || it.obj.userData.nk !== '~new') return;
  const t = it.settleTo || [it.obj.rotation.x, it.obj.rotation.z], f = footOf(it.type, it.variant, t[0], t[1]); if (!f) return;
  const k = it.obj.scale.y || 1; let s = it.surf;
  const onMat = it.type !== 'beermat';      // (anything stood on a mat: a drink, a crushed can, a bottle on its side)
  if (onMat) for (const o of mgr.items) { if (o === it || o.type !== 'beermat' || !o.resting || o.heldBy || o.matTop === undefined) continue;
    const m = footOf('beermat', o.variant); if (m && Math.abs(o.surf - it.surf) < 0.03 && Math.hypot(o.pos.x - it.pos.x, o.pos.z - it.pos.z) < m.r) s = Math.max(s, o.matTop); }
  const D = mgr.room && mgr.room.dormant;      // (and the level's own mats, still built in)
  if (onMat && D) for (const e of D.entries) if (!e.woken && e.type === 'beermat' && e.top !== undefined && Math.abs(e.surf - it.surf) < 0.03 && Math.hypot(e.pos.x - it.pos.x, e.pos.z - it.pos.z) < e.reach) s = Math.max(s, e.top);
  it.pos.y = s + f.foot * k; it.netSent = false;
  if (it.type === 'beermat') { it.matTop = s + f.h * k;
    for (const o of mgr.items) if (o !== it && o.type !== 'beermat' && o.resting && !o.heldBy && o.surf !== undefined && Math.abs(o.surf - it.surf) < 0.03 && Math.hypot(o.pos.x - it.pos.x, o.pos.z - it.pos.z) < f.r) seat(mgr, o); }
}

function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
