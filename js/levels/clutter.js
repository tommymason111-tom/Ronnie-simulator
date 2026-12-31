// Detailed party mess: drinks cans (shaped like real cans: domed base, tapered neck,
// rolled rim, printed labels, ring pulls, some crushed), beer bottles (glass, shoulders,
// neck, label, crown cap), crisp packets (puffed pillows with crimped ends and printed
// fronts) and pizza boxes (printed lids; some open with a half-eaten pizza inside).
// Everything is instanced, so a cabin full of rubbish is only a handful of draw calls.
import * as THREE from './three.js';
import { canvasTex } from '../textures.js';
import { label, walkersBag } from '../brands.js';
import { canGeo as energyGeo, canMat, CAN_H } from '../energycan.js';
import { mergeGeometries } from './three.js';
import { whole } from './standin.js';
import { NEW_ON, footOf, displayParts, sceneParts } from '../newitems.js';

const BRANDS = [
  { energy: 0 }, { energy: 1 }, { energy: 2 },      // (MONSTER ENERGY: energycan.js's 500ml cans, the classic, JUICED MANGO LOCO, ULTRA WHITE)
  // (the real ones, drawn in brands.js: logo names a label there; 2026-12-06, the owner's call)
  { name: 'COCA-COLA', bg: '#e41e2b', fg: '#ffffff', band: '#b0101c', logo: 'coke' },
  { name: 'STELLA ARTOIS', bg: '#f4eedc', fg: '#b8102e', band: '#c9a227', logo: 'stella' },
  { name: 'PEPSI MAX', bg: '#05070c', fg: '#ffffff', band: '#1a3fa8', logo: 'pepsimax' },
  { name: "FOSTER'S", bg: '#1d4f9f', fg: '#f2b705', band: '#0d2f6a', logo: 'fosters' },
];

// --- shapes ---
function canGeo() {
  // profile from the middle of the base outwards and up: dome, chamfer, body, shoulder, neck, rim, lid
  const P = [[0, 0.004], [0.02, 0.0], [0.03, 0.003], [0.033, 0.012], [0.033, 0.104], [0.028, 0.115], [0.0265, 0.121], [0.0275, 0.123], [0.024, 0.121], [0, 0.119]];
  return new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), 28);
}
// the ring pull: the rivet in the middle of the lid, the tongue over the opening, the finger ring behind
function tabGeo() {
  const rivet = new THREE.CylinderGeometry(0.0022, 0.0026, 0.0016, 10); rivet.translate(0, 0.1208, 0);
  const tongue = new THREE.BoxGeometry(0.009, 0.0012, 0.012); tongue.translate(0, 0.1207, 0.007);
  const ringG = new THREE.TorusGeometry(0.0062, 0.0014, 4, 14); ringG.scale(1, 1.25, 1); ringG.rotateX(Math.PI / 2); ringG.translate(0, 0.1209, -0.006);
  const g = mergeGeometries([rivet, tongue, ringG].map(x => x.toNonIndexed()), false); [rivet, tongue, ringG].forEach(x => x.dispose()); return g;
}
function bottleGeo() {
  const P = [[0, 0.003], [0.026, 0], [0.031, 0.006], [0.031, 0.13], [0.029, 0.15], [0.016, 0.185], [0.0115, 0.2], [0.0115, 0.232], [0.0135, 0.236], [0.0125, 0.242], [0, 0.242]];
  return new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), 16);
}
// a crown cap: the crimped skirt (21 flutes) under a domed top
function capGeo() {
  const g = new THREE.LatheGeometry([[0.0148, 0], [0.0152, 0.004], [0.0142, 0.0068], [0.0128, 0.0078], [0.006, 0.0082], [0, 0.0082]].map(([x, y]) => new THREE.Vector2(x, y)), 42), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y > 0.0066) continue; const a = Math.atan2(q.getZ(i), q.getX(i)), f = 1 + 0.09 * Math.max(0, Math.cos(a * 21)) * (1 - y / 0.0066); q.setX(i, q.getX(i) * f); q.setZ(i, q.getZ(i) * f); }
  g.computeVertexNormals(); g.translate(0, 0.239, 0); return g;
}
// a box with extra card bits (lips, vents, flaps) kept on the box's side material (index 0); the box's faces keep theirs
function withExtras(base, extras) {
  const b = base.toNonIndexed(), ex = mergeGeometries(extras.map(x => x.toNonIndexed()), false), g = mergeGeometries([b, ex], false);
  g.clearGroups(); for (const gr of b.groups) g.addGroup(gr.start, gr.count, gr.materialIndex); g.addGroup(b.attributes.position.count, ex.attributes.position.count, 0);
  [base, b, ex, ...extras].forEach(x => x.dispose()); return g;
}
const bx = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
// the pizza box shut: the lid's overhanging lip all round, the air vents punched in the sides, the tuck flap's crease
function pizzaBoxGeo() {
  const ex = [bx(0.404, 0.007, 0.005, 0, 0.0185, 0.1995), bx(0.404, 0.007, 0.005, 0, 0.0185, -0.1995), bx(0.005, 0.007, 0.394, 0.1995, 0.0185, 0), bx(0.005, 0.007, 0.394, -0.1995, 0.0185, 0),
    bx(0.36, 0.0015, 0.003, 0, 0.0229, 0.188)];
  for (const sx of [-1, 1]) for (const z of [-0.1, 0.1]) ex.push(bx(0.003, 0.007, 0.03, sx * 0.2012, 0.002, z));
  return withExtras(new THREE.BoxGeometry(0.4, 0.045, 0.4), ex);
}
// the open box's tray with its walls, and the lid with its tuck flap hanging off the front
function pizzaTrayGeo() { return withExtras(new THREE.BoxGeometry(0.4, 0.03, 0.4), [bx(0.4, 0.014, 0.005, 0, 0.021, 0.1975), bx(0.4, 0.014, 0.005, 0, 0.021, -0.1975), bx(0.005, 0.014, 0.39, 0.1975, 0.021, 0), bx(0.005, 0.014, 0.39, -0.1975, 0.021, 0)]); }
function pizzaLidGeo() { return withExtras(new THREE.BoxGeometry(0.4, 0.006, 0.4), [bx(0.38, 0.004, 0.035, 0, -0.004, 0.214), bx(0.004, 0.03, 0.38, 0.198, -0.015, 0), bx(0.004, 0.03, 0.38, -0.198, -0.015, 0)]); }
function crispGeo() {
  const g = new THREE.BoxGeometry(0.15, 0.04, 0.22, 6, 2, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = Math.min(1, Math.abs(z) / 0.11);
    let k = 1 - Math.pow(e, 5);                                           // puffed in the middle, flat at the crimped ends
    k *= 1 - 0.35 * Math.pow(Math.abs(x) / 0.075, 4);                     // and thinner at the sides
    p.setY(i, y * k + 0.02 * k);
    if (e > 0.9) p.setX(i, x * (1 + 0.04 * Math.sin(z * 900)));          // crimp teeth
  }
  g.computeVertexNormals(); return g;
}

// --- printed textures ---
function canTex(b) {
  // the lathe's v runs up the profile (point index / 9): body is v 3/9..4/9, so the print goes there
  return canvasTex(256, 512, (g, w, h) => {
    const met = g.createLinearGradient(0, 0, w, 0); ['#9aa0a6', '#e8ecef', '#8a9096', '#d8dde0', '#9aa0a6'].forEach((c, i) => met.addColorStop(i / 4, c));
    g.fillStyle = met; g.fillRect(0, 0, w, h);
    const y0 = h * (1 - 4 / 9), y1 = h * (1 - 3 / 9), lh = y1 - y0;
    g.fillStyle = b.bg; g.fillRect(0, y0, w, lh);
    g.fillStyle = b.band; g.fillRect(0, y0, w, lh * 0.12); g.fillRect(0, y1 - lh * 0.12, w, lh * 0.12);
    if (b.logo) {      // (the label's two sides; the wrap stretches the band twice as tall as it's wide, so it's drawn half as tall)
      g.save(); g.beginPath(); g.rect(0, y0 + lh * 0.12, w, lh * 0.76); g.clip();
      for (const cx of [0.25, 0.75]) { g.save(); g.translate(w * cx, y0 + lh / 2); g.scale(1, 0.5); label(g, 0, 0, w * 0.48, lh * 1.52, b.logo); g.restore(); }
      g.restore();
    } else {
      g.fillStyle = b.fg; g.font = `900 ${Math.round(lh * 0.42)}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.translate(w * 0.25, y0 + lh / 2); g.scale(0.55, 1); g.fillText(b.name, 0, 0); g.restore();
      g.save(); g.translate(w * 0.75, y0 + lh / 2); g.scale(0.55, 1); g.fillText(b.name, 0, 0); g.restore();
    }
    const sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.18, 'rgba(255,255,255,0.35)'); sh.addColorStop(0.3, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, y0, w, lh);
  });
}
function bottleTex(glass, lab, logo) {
  // bottle profile v: body 2/10..3/10 -> label
  return canvasTex(128, 512, (g, w, h) => {
    g.fillStyle = glass; g.fillRect(0, 0, w, h);
    const sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.15, 'rgba(255,255,255,0.4)'); sh.addColorStop(0.25, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
    const y0 = h * (1 - 3 / 10) + 4, y1 = h * (1 - 2 / 10) - 4;
    g.fillStyle = lab; g.fillRect(0, y0, w, y1 - y0);
    g.fillStyle = '#d4af37'; g.fillRect(0, y0, w, 3); g.fillRect(0, y1 - 3, w, 3);
    // (the real label, both sides: the wrap squashes it to 0.62 of its height)
    g.save(); g.beginPath(); g.rect(0, y0 + 3, w, y1 - y0 - 6); g.clip();
    for (const cx of [0.25, 0.75]) { g.save(); g.translate(w * cx, (y0 + y1) / 2); g.scale(1, 0.62); label(g, 0, 0, w * 0.48, (y1 - y0 - 6) / 0.62, logo); g.restore(); }
    g.restore();
    g.fillStyle = lab; g.fillRect(0, h * (1 - 7 / 10) - 10, w, 10);                  // neck label
  });
}
function crispTex(f) {      // a Walkers packet (f: the flavour, brands.js WALKERS), crimped top and bottom
  return canvasTex(256, 256, (g, w, h) => {
    walkersBag(g, w, h, f);
    g.fillStyle = 'rgba(255,255,255,0.22)'; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, 18), g.fillRect(x, h - 18, 2, 18);   // crimps
  });
}
const card = () => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#c9a675'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(90,60,20,${Math.random() * 0.12})`; g.fillRect(0, Math.random() * h, w, 1); } });
function pizzaLidTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c8102e'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#c8102e'; g.beginPath(); g.arc(w / 2, h / 2 - 10, 62, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = '900 34px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PIZZA', w / 2, h / 2 - 12);
    g.fillStyle = '#1a6a2a'; g.font = '700 18px Arial, sans-serif'; g.fillText('HOT · FRESH · DELICIOUS', w / 2, h - 46);
    g.fillStyle = 'rgba(150,90,30,0.25)'; g.beginPath(); g.ellipse(w * 0.72, h * 0.75, 30, 18, 0.4, 0, 7); g.fill();     // a grease mark
  });
}
function pizzaInsideTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9a675'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(150,90,30,0.3)'; g.beginPath(); g.arc(w / 2, h / 2, 118, 0, 7); g.fill();                   // grease ring
    const cx = w / 2, cy = h / 2, R = 110, gone = [0, 1, 5];                                                            // three slices already eaten
    for (let i = 0; i < 8; i++) {
      if (gone.includes(i)) continue;
      const a0 = i / 8 * 6.283, a1 = (i + 1) / 8 * 6.283;
      g.fillStyle = '#d99a3a'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0 + 0.02, a1 - 0.02); g.closePath(); g.fill();
      g.fillStyle = '#f2c14e'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R - 12, a0 + 0.04, a1 - 0.04); g.closePath(); g.fill();
      g.fillStyle = '#e8a030'; for (let k = 0; k < 6; k++) { const a = a0 + (a1 - a0) * Math.random(), r = 20 + Math.random() * 70; g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 6, 3); }
      for (let k = 0; k < 3; k++) { const a = a0 + (a1 - a0) * (0.25 + k * 0.25), r = 35 + k * 22; g.fillStyle = '#b3261e'; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 9, 0, 7); g.fill(); }
    }
    g.fillStyle = '#d99a3a'; g.beginPath(); g.ellipse(cx + 70, cy - 60, 14, 6, 0.6, 0, 7); g.fill();                 // a bit of crust left behind
  });
}

// lie an upright thing (height along y from 0) on its side: centre it, roll it over, lift it by its radius
const layDown = (radius, halfH) => new THREE.Matrix4().makeTranslation(0, radius, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, -halfH, 0));

const WAKE = { can: 'can', canLying: 'can', bottle: 'beer', bottleLying: 'beer', crisps: 'crisps', pizza: 'pizza', pizzaOpen: 'pizza' };
// (the new models, when they're on: newitems.js) which one each can and bottle here becomes: the cans by brand (the
// Monsters as they are, the rest the nearest new can), the crushed ones crushed, the bottles a Corona or a Kopparberg
const NEW_CAN = [0, 1, 2, 5, 3, 4, 3], NEW_CRUSHED = [0, 0, 0, 0, 2, 1, 2];
function newOf(kind, v) {
  if (!NEW_ON) return null; const b = v % BRANDS.length;
  const n = kind === 'can' || kind === 'canLying' ? { type: 'can', v: NEW_CAN[b] } : kind === 'canCrushed' ? { type: 'crushed', v: NEW_CRUSHED[b] } : kind === 'bottle' || kind === 'bottleLying' ? { type: v % 2 ? 'cider' : 'beer', v: 0 } : null;
  if (!n) return null; n.parts = displayParts(n.type, n.v); n.f = footOf(n.type, n.v); return n.parts && n.f ? n : null;
}
// (and the pizza boxes and crisp packets: shut, open with the pizza in, and the packet laid on its back)
const BAG_FLAT = new THREE.Matrix4().makeTranslation(0, 0.031, 0).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(1.5, 1.5, 1.5));
const SCENE = { pizza: ['pizza_box'], pizzaOpen: ['pepperoni_pizza'], crisps: ['walkers_snack_bag', BAG_FLAT] };
function newScene(kind) { const s = SCENE[kind], parts = s && sceneParts(s[0]); return parts ? { parts, local: s[1] || null } : null; }
const _zero = new THREE.Matrix4().makeScale(0, 0, 0), _w = new THREE.Vector3();

export class Clutter {
  constructor() { this.list = []; this.entries = []; }
  // record an item: kind 'can' | 'canLying' | 'canCrushed' | 'bottle' | 'bottleLying' | 'crisps' | 'pizza' | 'pizzaOpen'
  add(kind, x, y, z, yaw = 0, v = 0) { this.list.push({ kind, x, y, z, yaw, v }); }
  // swap a piece of mess for a real item (hidden decor, real food in its place) so it can be grabbed
  wake(items, e) {
    e.woken = true;
    for (const [key, i] of e.parts) { const k = this.kinds[key]; k.im.setMatrixAt(i, _zero); k.im.instanceMatrix.needsUpdate = true; }
    const it = this.real(items, e); if (it) { it.from = e; e.it = it; } return it;
  }
  // (a new game in the same place: the mess back where it lay, and what became of it gone. As dormant.js putBack)
  putBack(items) {
    let n = 0; for (const e of this.entries) { if (!e.woken) continue; e.woken = false; n++; const it = e.it; e.it = null; if (it && it.from === e && !it.dead) items.remove(it);
      for (const [key, i] of e.parts) { const k = this.kinds[key]; k.im.setMatrixAt(i, k.m[i]); k.im.instanceMatrix.needsUpdate = true; } }
    return n;
  }
  real(items, e) {
    if (e.nt) { const { type, v, f } = e.nt, lying = e.kind === 'canLying' || e.kind === 'bottleLying';      // (a new model: newitems.js)
      const it = items.spawn(type, _w.copy(e.pos).add(new THREE.Vector3(0, lying ? f.r : f.foot, 0)), null, v);
      it.spawnScale = 1; it.obj.scale.setScalar(1); it.resting = true; it.fromClutter = true; it.surf = e.pos.y; it.obj.rotation.set(0, e.yaw, lying ? Math.PI / 2 : 0);
      return it; }
    const type = WAKE[e.kind]; if (!type) return null;
    const it = items.spawn(type, _w.copy(e.pos).add(new THREE.Vector3(0, type === 'pizza' ? 0.03 : type === 'crisps' ? 0.03 : type === 'can' && e.energy !== null && e.energy !== undefined ? CAN_H / 2 : 0.07, 0)), null, type === 'can' && e.energy !== null && e.energy !== undefined ? e.energy : null);      // (an energy can wakes as the same one)
    it.spawnScale = 1; it.obj.scale.setScalar(1); it.resting = true; it.fromClutter = true;
    if (e.kind === 'canLying' || e.kind === 'bottleLying') { it.obj.rotation.set(0, 0, Math.PI / 2); it.pos.y = e.pos.y + 0.035; }
    return it;
  }
  wakeNear(items, p, r) { if (!this.kinds) return; for (const e of this.entries) if (!e.woken && (WAKE[e.kind] || e.nt) && e.pos.distanceToSquared(p) < r * r) this.wake(items, e); }
  wakeRay(items, ray, reach) {
    if (!this.kinds) return;
    for (const e of this.entries) { if (e.woken || !(WAKE[e.kind] || e.nt)) continue;
      const along = _w.subVectors(e.pos, ray.origin).dot(ray.direction);
      if (along > 0 && along < reach && ray.distanceSqToPoint(e.pos) < 0.12 * 0.12) this.wake(items, e); }
  }
  build(scene, mapZ = (z) => z) {
    const lam = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0, ...o });
    const kinds = {};
    const part = (key, geo, mat) => (kinds[key] = kinds[key] || { geo, mat, m: [] });
    const [CAN, TAB, BOT, CAP, CR, BOX, TRAY, LID, NRG] = whole(() => [canGeo(), tabGeo(), bottleGeo(), capGeo(), crispGeo(), pizzaBoxGeo(), pizzaTrayGeo(), pizzaLidGeo(), energyGeo(true, 16, 1)])();      // (the old ones, there where a new model isn't in: never in a saved place's file, so always real)
    const canMats = BRANDS.map(b => b.energy !== undefined ? canMat(b.energy) : lam(canTex(b), { roughness: 0.35, metalness: 0.45 }));
    const tabMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.3, metalness: 0.7 });
    const botMats = [lam(bottleTex('#1f5a24', '#0b6b33', 'heineken'), { roughness: 0.15, transparent: true, opacity: 0.92 }), lam(bottleTex('#5a3412', '#f2d98a', 'newcastle'), { roughness: 0.15, transparent: true, opacity: 0.92 })];
    const capMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.6 });
    const crispMats = [0, 1, 2, 3].map(f => lam(crispTex(f), { roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }));
    const cardT = card(), cardM = lam(cardT, { roughness: 0.9 });
    const lidMats = [cardM, cardM, lam(pizzaLidTex(), { roughness: 0.85 }), cardM, cardM, cardM];
    const inMats = [cardM, cardM, lam(pizzaInsideTex(), { roughness: 0.8 }), cardM, cardM, cardM];
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(), L = new THREE.Matrix4();
    for (const it of this.list) {
      const ent = { kind: it.kind, pos: new THREE.Vector3(it.x, it.y, mapZ(it.z)), parts: [] }; this.entries.push(ent);
      const z = mapZ(it.z), r = Math.abs(Math.sin(it.x * 12.9898 + it.z * 78.233) * 43758.5453) % 1;      // a steady random per item
      const place = (key, geo, mat, local = null, scl = null, tilt = null) => {
        E.set(tilt ? tilt[0] : 0, it.yaw, tilt ? tilt[2] : 0, 'YXZ'); Q.setFromEuler(E);
        M.compose(V.set(it.x, it.y, z), Q, scl || S); if (local) M.multiply(local);
        const pk = part(key, geo, mat); ent.parts.push([key, pk.m.length]); pk.m.push(M.clone());
      };
      const nt = newOf(it.kind, it.v), ns = !nt && NEW_ON ? newScene(it.kind) : null;
      if (ns) { ns.parts.forEach(([geo, mat], i) => place('n' + it.kind + '_' + i, geo, mat, ns.local)); }
      else
      if (nt) { ent.nt = nt; ent.yaw = it.yaw; const lying = it.kind === 'canLying' || it.kind === 'bottleLying', up = new THREE.Matrix4().makeTranslation(0, nt.f.foot, 0);
        nt.parts.forEach(([geo, mat], i) => place('n' + nt.type + nt.v + '_' + i, geo, mat, lying ? layDown(nt.f.r, nt.f.h / 2).multiply(up) : up));
      } else if (it.kind === 'can' || it.kind === 'canLying' || it.kind === 'canCrushed') {
        const b = it.v % BRANDS.length, e = BRANDS[b].energy !== undefined, geo = e ? NRG : CAN; ent.energy = e ? BRANDS[b].energy : null;      // (an energy can: its ring-pull is part of it)
        if (it.kind === 'can') { place('can' + b, geo, canMats[b]); if (!e) place('tab', TAB, tabMat); }
        else if (it.kind === 'canLying') { const lay = layDown(0.033, e ? CAN_H / 2 : 0.061);
          place('can' + b, geo, canMats[b], lay); if (!e) place('tab', TAB, tabMat, lay.clone()); }
        else { const sc = new THREE.Vector3(1.12, 0.45 + r * 0.2, 0.9); place('can' + b, geo, canMats[b], null, sc, [0.25 * (r - 0.5), 0, 0.3 * (r - 0.5)]); }
      } else if (it.kind === 'bottle' || it.kind === 'bottleLying') {
        const b = it.v % 2, lay = it.kind === 'bottleLying' ? layDown(0.031, 0.12) : null;
        place('bot' + b, BOT, botMats[b], lay); place('cap', CAP, capMat, lay ? lay.clone() : null);
      } else if (it.kind === 'crisps') {
        place('crisp' + (it.v % 4), CR, crispMats[it.v % 4], null, null, [0.06 * (r - 0.5), 0, 0.08 * (r - 0.5)]);
      } else if (it.kind === 'pizza') {
        place('pbox', BOX, lidMats, new THREE.Matrix4().makeTranslation(0, 0.0225, 0));
      } else if (it.kind === 'pizzaOpen') {
        place('ptray', TRAY, inMats, new THREE.Matrix4().makeTranslation(0, 0.015, 0));
        const hinge = new THREE.Matrix4().makeTranslation(0, 0.03, -0.2).multiply(new THREE.Matrix4().makeRotationX(-1.9 + r * 0.3)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.2));
        place('plid', LID, lidMats, hinge);
      }
    }
    this.kinds = kinds;
    for (const key in kinds) {
      const k = kinds[key], im = new THREE.InstancedMesh(k.geo, k.mat, k.m.length);
      k.m.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; k.im = im;
      im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im);
    }
  }
}
