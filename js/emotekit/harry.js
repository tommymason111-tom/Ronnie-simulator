// HARRY'S EMOTE KIT (emotes.js date / spike / swipe / van): his van, his phone, the American football, the hearts, and
// the people (folk.js): his little girl, the five kids and the van's driver.
// Everything heavy is made once and shared by every player's copy: the van's body, doors and wheels are one merged
// shape each (one draw per material), its livery, plates and tyres one picture each; the people share their shapes per
// cut (folk.js). A copy is only a handful of objects that move (doors, wheels, lights, the driver).
// The van's own frame: x its left, y up, z forward, on the ground at the middle of its footprint (5.0m x 2.0m x 2.45m,
// a long-wheelbase high-roof panel van: wheelbase 3.24m, 16" wheels), the sliding side doors on both sides.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { folk } from './folk.js';
import * as K from './kitb.js';      // (legs and arms worked back from where the feet and hands go: the date's stroll)
import { handFrame, late, floorY, hold, release } from './kitc.js';
import { hold as gripHold, reach as commonReach } from './common.js';      // (a thing held in his own hand, the fingers fitted round it: js/grips.js)
import { thumbOn } from '../anatomy.js';
import * as W from './footwork.js';      // (his feet, hips and arms: HARRY'S FOUR, made again 31 December 2026)
import { ramp, bump, spring, lerp, shape, REST, SCOOP, FIST, POINT, hands, feet, ss } from './act.js';
import { nearRoom, boxGrid, hit, anyHit, clearRun, level, floorAt, walkField, pathLen, alongPath, pathAt, angLerp } from './space.js';
export { pathLen, alongPath };
export { pathAt, angLerp };

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ONCE = new Map(), once = (k, f) => { let v = ONCE.get(k); if (v === undefined) { v = f(); ONCE.set(k, v); } return v; };
const canvasTex = (w, h, draw, repeat) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const lam = (k, o) => once('m|' + k, () => new THREE.MeshLambertMaterial(o));
const phong = (k, o) => once('m|' + k, () => new THREE.MeshPhongMaterial(o));
const basic = (k, o) => once('m|' + k, () => new THREE.MeshBasicMaterial(o));
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- a shape built from parts, baked into one geometry
// (a group per material: one draw each), its vertices welded; marked shared so an emote's clear-up never disposes it
class Parts {
  constructor() { this.list = []; }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sc = null) {
    geo.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), sc ? V(...sc) : V(1, 1, 1)));
    this.list.push([geo, mat]); return geo; }
  bake() {
    const mats = [], by = [];
    for (const [g0, m] of this.list) { let i = mats.indexOf(m); if (i < 0) { i = mats.length; mats.push(m); by.push([]); }
      const g = g0.index ? g0.toNonIndexed() : g0; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.groups = []; by[i].push(g); }
    const geo = mergeVertices(mergeGeometries(by.map(gs => mergeGeometries(gs, false)), true), 1e-5);
    geo.computeBoundingSphere(); geo.userData.shared = true; return { geo, mats };
  }
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r0, r1, h, n = 16, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
// a rounded rectangle, w x h, corner radius r, extruded d (thin panels with soft edges: lights, plates, handles)
function slab(w, h, d, r, bevel = 0) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, d - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -(d - bevel * 2) / 2); return g; }
// a van-side profile (z along, y up: a THREE.Shape in (z, y)) extruded across the van, w wide, edges rounded off
function across(shape, w, bevel = 0.035) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: w - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.85, bevelSegments: 3, curveSegments: 14 });
  g.rotateY(-Math.PI / 2); g.translate((w - bevel * 2) / 2, 0, 0); return g; }
// a flat quad facing +x (sx 1) or -x (sx -1) on the van's side, u running from the van's front to back as you look at it
function sideQuad(sx, z0, z1, y0, y1, u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
  const g = new THREE.PlaneGeometry(Math.abs(z1 - z0), y1 - y0); g.rotateY(sx * Math.PI / 2); g.translate(0, (y0 + y1) / 2, (z0 + z1) / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const a = uv.getX(i), b = uv.getY(i); uv.setXY(i, u0 + (u1 - u0) * a, v0 + (v1 - v0) * b); } return g; }

// a flat shape on the van's side from (z, y) points, facing out of that side (sx 1 the left, -1 the right)
function sideShape(sx, pts) { const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(-sx * z, y) : s.moveTo(-sx * z, y))); const g = new THREE.ShapeGeometry(s); g.rotateY(sx * Math.PI / 2); return g; }

// ---------------------------------------------------------------- pictures
const css = (c) => '#' + new THREE.Color(c).getHexString();
const roundRect = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function heartPath(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.3); g.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.05, x - s * 0.5, y + s * 0.3); g.bezierCurveTo(x - s * 0.5, y + s * 0.6, x - s * 0.1, y + s * 0.75, x, y + s * 0.95);
  g.bezierCurveTo(x + s * 0.1, y + s * 0.75, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3); g.bezierCurveTo(x + s * 0.5, y - s * 0.05, x, y, x, y + s * 0.3); g.closePath(); }
// HARRY'S CANDY down each side: candy stripes in a rounded panel, the name in bubble letters, lollipops, a phone number
const liveryTex = () => once('t|livery', () => canvasTex(1024, 512, (c, w, h) => {
  c.clearRect(0, 0, w, h); const R = 70;
  c.save(); roundRect(c, 10, 10, w - 20, h - 20, R); c.clip(); c.fillStyle = '#fff0f7'; c.fillRect(0, 0, w, h);
  for (let i = -14; i < 40; i++) { c.fillStyle = i % 2 ? '#ff4fa3' : '#ffd1e8'; c.beginPath(); c.moveTo(i * 44, 0); c.lineTo(i * 44 + 22, 0); c.lineTo(i * 44 - 178, h); c.lineTo(i * 44 - 200, h); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,0.9)'; roundRect(c, 130, 64, w - 260, h - 150, 56); c.fill(); c.restore();
  c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const word = (txt, y, px, fill) => { c.font = `900 ${px}px "Arial Black", Arial, sans-serif`; let s = 1; const m = c.measureText(txt).width; if (m > w - 330) s = (w - 330) / m;
    c.save(); c.translate(w / 2, y); c.scale(s, 1); c.lineWidth = 24; c.strokeStyle = '#7a1f3d'; c.strokeText(txt, 0, 0); c.lineWidth = 8; c.strokeStyle = '#fff'; c.strokeText(txt, 0, -3); c.fillStyle = fill; c.fillText(txt, 0, 0); c.restore(); };
  word("HARRY'S", 160, 132, '#ff4fa3'); word('CANDY', 285, 116, '#ffd400');
  c.font = '800 34px Arial, sans-serif'; c.fillStyle = '#7a1f3d'; c.fillText('SWEETS • PICK ’N’ MIX • TREATS', w / 2, 372); c.font = '900 40px Arial, sans-serif'; c.fillText('TEL 07700 900123', w / 2, 446);
  for (const [x, col] of [[74, '#2ec4ff'], [w - 74, '#7cff6a']]) { c.fillStyle = '#f2f2f2'; c.fillRect(x - 7, 200, 14, 190); c.strokeStyle = '#bbb'; c.lineWidth = 2; c.strokeRect(x - 7, 200, 14, 190);
    c.fillStyle = col; c.beginPath(); c.arc(x, 165, 58, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); for (let a = 0; a < 18; a += 0.2) { const rr = a * 3.1; c.lineTo(x + Math.cos(a) * rr, 165 + Math.sin(a) * rr); } c.stroke(); }
  c.lineWidth = 14; c.strokeStyle = '#7a1f3d'; roundRect(c, 10, 10, w - 20, h - 20, R); c.stroke(); }));
const plateTex = (yellow) => once('t|plate' + yellow, () => canvasTex(256, 64, (c, w, h) => { c.fillStyle = yellow ? '#f7d117' : '#f4f4f0'; roundRect(c, 0, 0, w, h, 8); c.fill();
  c.fillStyle = '#1c3f94'; c.fillRect(0, 0, 26, h); c.fillStyle = '#ffd400'; c.font = 'bold 10px Arial'; c.textAlign = 'center'; c.fillText('UK', 13, 56);
  c.fillStyle = '#111'; c.font = 'bold 44px "Arial Narrow", Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText('H4 RRY', w / 2 + 12, h / 2 + 2); c.strokeStyle = '#111'; c.lineWidth = 2; roundRect(c, 1, 1, w - 2, h - 2, 7); c.stroke(); }));
const stickerTex = () => once('t|sticker', () => canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#ffd400'; c.beginPath(); c.moveTo(w / 2, 4); c.lineTo(w - 4, h / 2); c.lineTo(w / 2, h - 4); c.lineTo(4, h / 2); c.closePath(); c.fill();
  c.strokeStyle = '#111'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 22px Arial, sans-serif'; c.fillText('KIDS', w / 2, h / 2 - 12); c.fillText('ON BOARD', w / 2, h / 2 + 14); }));
const rearTex = () => once('t|rear', () => canvasTex(512, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#7a1f3d'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 30px Arial, sans-serif'; c.fillText("HOW'S MY DRIVING?", w / 2, 30); c.font = '800 30px Arial, sans-serif'; c.fillText('TEL 07700 900123', w / 2, 70); }));
// tyre: tread blocks across the middle of the profile, plain sidewalls with a rim line
const tyreTex = () => once('t|tyre', () => canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#26272a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1b1d'; c.fillRect(0, h * 0.36, w, h * 0.28);
  for (let i = 0; i < 48; i++) { const x = i * w / 48; c.fillStyle = '#101112'; c.fillRect(x, h * 0.36, 2.5, h * 0.28); c.fillRect(x + 5, h * 0.48, w / 48 - 6, 1.5); }
  c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(0, h * 0.12, w, 2); c.fillRect(0, h * 0.86, w, 2); }, true));
const leatherTex = () => once('t|nfl', () => canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7b3b17'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const x = (i * 73.13) % w, y = (i * 41.77 + (i % 7) * 13) % h; c.fillStyle = i % 3 ? 'rgba(40,14,4,0.28)' : 'rgba(255,200,150,0.10)'; c.beginPath(); c.arc(x, y, 1.1 + (i % 4) * 0.35, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(20,6,2,0.75)'; for (const u of [0, 0.25, 0.5, 0.75]) c.fillRect(u * w - 1.5, 0, 3, h);      // (the four panels' seams)
  const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(0.18, 'rgba(0,0,0,0)'); gr.addColorStop(0.82, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.35)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }));
export const heartTexture = () => once('t|heart', () => canvasTex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.shadowColor = 'rgba(120,0,30,0.45)'; c.shadowBlur = 6;
  const gr = c.createRadialGradient(w * 0.38, h * 0.36, 4, w * 0.5, h * 0.5, w * 0.55); gr.addColorStop(0, '#ff8aa8'); gr.addColorStop(0.5, '#ff2d55'); gr.addColorStop(1, '#c0102e');
  heartPath(c, w / 2, h * 0.1, w * 0.84); c.fillStyle = gr; c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(w * 0.33, h * 0.33, 9, 5, -0.7, 0, 7); c.fill(); }));

// ---------------------------------------------------------------- the van
export const VAN = { len: 5.0, wid: 2.0, high: 2.45, wheelR: 0.345, axleF: 1.62, axleR: -1.62, track: 0.86, sill: 0.47, door: { z0: -0.6, z1: 0.62, y0: 0.47, y1: 1.92 }, slide: 1.18 };
const BELT = 1.24, ROOF = 2.42, BOT = 0.4;
function archBottom(s, zA, zB) {      // the bottom edge from zA to zB (zA < zB) with the wheel arches cut up into it
  const R = 0.43, a = Math.asin((BOT - VAN.wheelR) / R), c = Math.cos(a) * R;
  for (const az of [VAN.axleR, VAN.axleF]) { if (az - c < zA || az + c > zB) continue; s.lineTo(az - c, BOT); s.absarc(az, VAN.wheelR, R, Math.PI - a, a, true); }
  s.lineTo(zB, BOT); }
function vanBody() { return once('g|vanbody', () => {
  const P = new Parts(), D = VAN.door, W = VAN.wid;
  const paint = lam('paint', { color: 0xf3f3f1, emissive: 0x1c1c1c }), trim = lam('trim', { color: 0x1b1c1e }), plastic = lam('plastic', { color: 0x2e3034 }), inside = lam('inside', { color: 0x4a4d52 });
  const ply = lam('ply', { color: 0xa9824f }), seat = lam('seat', { color: 0x2a2d33 }), glass = phong('glass', { color: 0x162129, transparent: true, opacity: 0.42, shininess: 140, specular: 0x9fb4c4, depthWrite: false });
  const dark = phong('darkglass', { color: 0x10161b, shininess: 140, specular: 0x8899aa }), chrome = phong('chrome', { color: 0xd8dde3, shininess: 120, specular: 0xffffff });
  const lamp = basic('lamp', { color: 0xfffbe8 }), red = lam('tail', { color: 0xa8101c, emissive: 0x3a0006 }), amber = lam('amberlens', { color: 0xff9a00, emissive: 0x4a2a00 }), white = lam('reverse', { color: 0xeeeeee, emissive: 0x333333 });
  // the load box (and the high roof, over the cab too), with the sliding doors' opening right through it
  const lb = new THREE.Shape(); lb.moveTo(-2.5, BOT); archBottom(lb, -2.5, 0.72); lb.lineTo(0.72, 1.97); lb.lineTo(1.06, 1.97); lb.quadraticCurveTo(1.16, 2.07, 1.02, 2.2); lb.quadraticCurveTo(0.84, ROOF, 0.4, ROOF);
  lb.lineTo(-2.4, ROOF); lb.quadraticCurveTo(-2.5, ROOF, -2.5, ROOF - 0.1); lb.lineTo(-2.5, BOT);
  const hole = new THREE.Path(); hole.moveTo(D.z0, D.y0); hole.lineTo(D.z0, D.y1); hole.lineTo(D.z1, D.y1); hole.lineTo(D.z1, D.y0); hole.lineTo(D.z0, D.y0); lb.holes.push(hole);
  P.add(across(lb, W), paint);
  // the cab below the windows: the doors, the bonnet, the front
  const cl = new THREE.Shape(); cl.moveTo(0.72, BOT); archBottom(cl, 0.72, 2.3); cl.quadraticCurveTo(2.5, BOT, 2.5, 0.56); cl.lineTo(2.52, 0.95); cl.quadraticCurveTo(2.52, 1.07, 2.38, 1.09);
  cl.lineTo(1.78, BELT); cl.lineTo(0.72, BELT); cl.lineTo(0.72, BOT); P.add(across(cl, W), paint);
  // the inside of the cab seen through the glass: dash, seats, wheel, the bulkhead behind
  P.add(box(1.84, 0.02, 1.0), inside, 0, BELT + 0.012, 1.25); P.add(box(1.84, 0.2, 0.3), plastic, 0, BELT + 0.08, 1.62, -0.25);
  P.add(box(1.84, 0.73, 0.02), inside, 0, 1.6, 0.73);
  for (const sx of [1, -1]) { P.add(slab(0.5, 0.62, 0.12, 0.08, 0.02), seat, sx * 0.46, BELT + 0.28, 0.86, -0.12); P.add(slab(0.26, 0.17, 0.1, 0.06, 0.015), seat, sx * 0.46, BELT + 0.66, 0.83, -0.1); }
  P.add(new THREE.TorusGeometry(0.17, 0.018, 8, 28), trim, -0.46, 1.42, 1.38, -0.95); P.add(cyl(0.025, 0.03, 0.3, 8), trim, -0.46, 1.33, 1.5, 0.62);
  P.add(box(0.06, 0.05, 0.08), trim, 0, 1.9, 1.08);      // (the mirror)
  // the windscreen, the cab's side windows, the pillars round them
  const ws = V(0, 1.97 - BELT, 1.06 - 1.78), wsL = ws.length(), wsA = Math.atan2(1.78 - 1.06, 1.97 - BELT);
  P.add(new THREE.PlaneGeometry(1.86, wsL), glass, 0, (BELT + 1.97) / 2 + 0.01, (1.78 + 1.06) / 2 + 0.01, -wsA);
  for (const sx of [1, -1]) {
    P.add(box(0.06, wsL + 0.04, 0.07), trim, sx * 0.96, (BELT + 1.97) / 2, (1.78 + 1.06) / 2, -wsA);
    P.add(sideShape(sx, [[0.78, BELT + 0.01], [1.74, BELT + 0.01], [1.07, 1.95], [0.78, 1.95]]), glass, sx * 0.972, 0, 0);
    P.add(box(0.03, 0.73, 0.07), trim, sx * 0.975, 1.6, 0.755);      // (the B-pillar)
    P.add(box(0.03, 0.035, 1.0), trim, sx * 0.975, BELT + 0.015, 1.25);      // (the window's rubber along the door top)
  }
  // seams, handles, mirrors, the rubbing strip, arch flares, the step under the sliding door, the fuel cap
  for (const sx of [1, -1]) { const x = sx * (W / 2 + 0.002), ry = sx * Math.PI / 2;
    P.add(new THREE.PlaneGeometry(0.006, BELT - BOT - 0.08), trim, x, (BELT + BOT) / 2, 1.76, 0, ry); P.add(new THREE.PlaneGeometry(0.006, 0.82), trim, x, 0.83, 0.74, 0, ry);
    P.add(slab(0.16, 0.035, 0.03, 0.012), trim, sx * (W / 2 + 0.012), 1.08, 0.98, 0, Math.PI / 2);
    P.add(box(0.05, 0.04, 0.12), trim, sx * 1.02, 1.5, 1.66); P.add(slab(0.11, 0.26, 0.1, 0.03, 0.01), trim, sx * 1.1, 1.52, 1.62); P.add(new THREE.PlaneGeometry(0.085, 0.2), chrome, sx * 1.1, 1.52, 1.568, 0, Math.PI);
    for (const [z0, z1] of [[-2.5, -2.07], [-1.17, 1.17], [2.07, 2.42]]) P.add(box(0.025, 0.11, z1 - z0), plastic, sx * (W / 2 + 0.01), 0.52, (z0 + z1) / 2);      // (the rubbing strip, between the arches)
    for (const az of [VAN.axleF, VAN.axleR]) P.add(new THREE.TorusGeometry(0.445, 0.035, 6, 24, Math.PI), plastic, sx * (W / 2 + 0.008), VAN.wheelR, az, 0, ry, 0, [1, 1, 0.5]);
    P.add(box(0.14, 0.04, 1.2), plastic, sx * (W / 2 + 0.04), 0.31, (D.z0 + D.z1) / 2);
    P.add(slab(0.95, 0.028, 0.025, 0.01), trim, sx * (W / 2 + 0.012), D.y1 + 0.06, -1.05, 0, Math.PI / 2);      // (the sliding door's rail)
    P.add(slab(0.03, 0.06, 0.012, 0.006), amber, sx * (W / 2 + 0.006), 1.02, 2.05, 0, Math.PI / 2);
  }
  P.add(cyl(0.06, 0.06, 0.012, 16), plastic, -(W / 2 + 0.004), 1.1, -1.85, 0, 0, Math.PI / 2);
  // the front: grille and its slats, the badge, the lights, bumper and plate, the wipers, the bonnet's shut line
  P.add(slab(1.08, 0.36, 0.05, 0.06, 0.01), trim, 0, 0.84, 2.56); for (let i = 0; i < 5; i++) P.add(box(1.0, 0.018, 0.02), plastic, 0, 0.71 + i * 0.065, 2.59);
  P.add(new THREE.SphereGeometry(0.06, 16, 10), chrome, 0, 0.86, 2.595, 0, 0, 0, [1.5, 0.75, 0.3]);
  for (const sx of [1, -1]) { P.add(slab(0.36, 0.17, 0.06, 0.05, 0.01), trim, sx * 0.72, 1.0, 2.55, 0, sx * 0.2); P.add(slab(0.2, 0.1, 0.03, 0.035), lamp, sx * 0.7, 1.0, 2.585, 0, sx * 0.2);
    P.add(slab(0.09, 0.05, 0.03, 0.02), amber, sx * 0.86, 0.95, 2.55, 0, sx * 0.35); P.add(cyl(0.045, 0.045, 0.03, 14), lamp, sx * 0.74, 0.5, 2.62, Math.PI / 2);
    P.add(box(0.6, 0.012, 0.012), trim, sx * 0.32, BELT + 0.02, 1.78, 0, sx * -0.08); }
  P.add(slab(2.02, 0.26, 0.18, 0.06, 0.02), plastic, 0, 0.52, 2.53); P.add(new THREE.PlaneGeometry(0.52, 0.12), basic('plate0', { map: plateTex(false) }), 0, 0.6, 2.625);
  P.add(box(1.7, 0.006, 0.006), trim, 0, 1.075, 2.4);
  // the back: two doors (their shut lines, windows, handle, hinges), the light clusters, bumper and step, plate, stickers
  P.add(new THREE.PlaneGeometry(0.008, 1.86), trim, 0, 1.43, -2.536, 0, Math.PI);
  for (const sx of [1, -1]) { P.add(new THREE.PlaneGeometry(0.66, 0.46), dark, sx * 0.46, 1.86, -2.537, 0, Math.PI); for (const y of [0.85, 2.05]) P.add(box(0.06, 0.12, 0.04), trim, sx * 0.93, y, -2.53);
    P.add(slab(0.13, 0.62, 0.06, 0.03, 0.01), trim, sx * 0.93, 1.05, -2.51); P.add(new THREE.PlaneGeometry(0.1, 0.25), red, sx * 0.93, 1.2, -2.545, 0, Math.PI); P.add(new THREE.PlaneGeometry(0.1, 0.14), amber, sx * 0.93, 0.98, -2.545, 0, Math.PI);
    P.add(new THREE.PlaneGeometry(0.1, 0.11), white, sx * 0.93, 0.83, -2.545, 0, Math.PI); P.add(new THREE.CircleGeometry(0.035, 12), red, sx * 0.7, 0.5, -2.586, 0, Math.PI); }
  P.add(slab(0.05, 0.2, 0.04, 0.015), trim, 0.1, 1.3, -2.54); P.add(slab(0.4, 0.05, 0.04, 0.02), red, 0, ROOF - 0.04, -2.52);
  P.add(slab(2.02, 0.22, 0.16, 0.05, 0.02), plastic, 0, 0.5, -2.5); P.add(box(0.7, 0.04, 0.26), trim, 0, 0.62, -2.55);
  P.add(new THREE.PlaneGeometry(0.52, 0.12), basic('plate1', { map: plateTex(true) }), 0, 0.5, -2.586, 0, Math.PI);
  P.add(new THREE.PlaneGeometry(0.34, 0.17), lam('sticker', { map: stickerTex(), transparent: true, alphaTest: 0.5 }), -0.46, 1.86, -2.54, 0, Math.PI);
  P.add(new THREE.PlaneGeometry(0.78, 0.15), lam('rearsign', { map: rearTex(), transparent: true, alphaTest: 0.4 }), 0.46, 1.4, -2.54, 0, Math.PI);
  P.add(cyl(0.035, 0.035, 0.22, 10), plastic, -0.62, 0.34, -2.42, Math.PI / 2);
  // underneath (so you can't see in under it), mud flaps
  P.add(new THREE.PlaneGeometry(1.9, 4.9), trim, 0, BOT - 0.01, 0, Math.PI / 2);
  for (const sx of [1, -1]) for (const az of [VAN.axleF, VAN.axleR]) P.add(box(0.2, 0.24, 0.012), trim, sx * 0.86, 0.26, az - 0.47);
  // the load space seen through the sliding door: a floor mat, ply on the walls, a bench along the far side
  const IN = 0.036, dl = D.z1 - D.z0 - 2 * IN, zc = (D.z0 + D.z1) / 2;      // (the opening's rounded edge takes 3cm off each side)
  P.add(box(1.9, 0.01, dl), trim, 0, D.y0 + IN, zc);
  for (const z of [D.z0 + IN, D.z1 - IN]) P.add(box(1.9, D.y1 - D.y0 - 2 * IN, 0.012), ply, 0, (D.y0 + D.y1) / 2, z);
  P.add(box(1.9, 0.01, dl), inside, 0, D.y1 - IN, zc);
  P.add(slab(0.4, 0.09, dl - 0.02, 0.03, 0.01), seat, -0.72, D.y0 + 0.33, zc); P.add(box(0.36, 0.27, dl - 0.08), inside, -0.72, D.y0 + 0.17, zc);
  P.add(box(0.08, 0.42, dl - 0.02), seat, -0.9, D.y0 + 0.64, zc, 0, 0, 0.1);
  // the roof rack, with a ladder on it
  for (const sx of [1, -1]) P.add(box(0.04, 0.04, 3.1), chrome, sx * 0.82, ROOF + 0.1, -0.7);
  for (let i = 0; i < 5; i++) { const z = -2.15 + i * 0.72; P.add(box(1.68, 0.03, 0.04), chrome, 0, ROOF + 0.1, z); for (const sx of [1, -1]) P.add(box(0.04, 0.1, 0.04), chrome, sx * 0.82, ROOF + 0.04, z); }
  for (const sx of [1, -1]) P.add(box(0.035, 0.035, 2.6), lam('ladder', { color: 0xb8bcc2 }), sx * 0.2, ROOF + 0.135, -0.7);
  for (let i = 0; i < 9; i++) P.add(box(0.4, 0.025, 0.025), lam('ladder', { color: 0xb8bcc2 }), 0, ROOF + 0.135, -1.9 + i * 0.3);
  // the livery: the whole of the right side; the left side behind the sliding door (the door carries its own part)
  const liv = lam('livery', { map: liveryTex(), transparent: true, alphaTest: 0.5, emissive: 0x181818 }), Z0 = -2.3, Z1 = 0.62, Y0 = 0.68, Y1 = 2.1, fr = (z) => (z - Z0) / (Z1 - Z0);
  P.add(sideQuad(-1, Z0, D.z0 - 0.01, Y0, Y1, 0, fr(D.z0 - 0.01)), liv, -(W / 2 + 0.004), 0, 0);
  P.add(sideQuad(1, D.z0 - 0.01, Z0, Y0, Y1, 1 - fr(D.z0 - 0.01), 1), liv, W / 2 + 0.004, 0, 0);
  return P.bake(); }); }
// a sliding door (sx 1 the left, -1 the right): the panel, its handle, its piece of the livery; closed it sits in the opening
function vanDoor(sx) { return once('g|vandoor' + sx, () => {
  const P = new Parts(), D = VAN.door, h = D.y1 - D.y0 + 0.03, l = D.z1 - D.z0 + 0.03, Z0 = -2.3, Z1 = 0.62, fr = (z) => (z - Z0) / (Z1 - Z0);
  const paint = lam('paint', { color: 0xf3f3f1, emissive: 0x1c1c1c }), trim = lam('trim', { color: 0x1b1c1e }), inside = lam('inside', { color: 0x4a4d52 });
  P.add(box(0.035, h, l), paint, 0, (D.y0 + D.y1) / 2, (D.z0 + D.z1) / 2);
  P.add(new THREE.PlaneGeometry(l - 0.06, h - 0.06), inside, -sx * 0.019, (D.y0 + D.y1) / 2, (D.z0 + D.z1) / 2, 0, -sx * Math.PI / 2);
  P.add(slab(0.16, 0.035, 0.03, 0.012), trim, sx * 0.025, 1.12, D.z1 - 0.12, 0, Math.PI / 2);
  for (const z of [D.z0 - 0.012, D.z1 + 0.012]) P.add(new THREE.PlaneGeometry(0.006, h), trim, sx * 0.019, (D.y0 + D.y1) / 2, z, 0, sx * Math.PI / 2);
  const liv = lam('livery', { map: liveryTex(), transparent: true, alphaTest: 0.5, emissive: 0x181818 });
  P.add(sx > 0 ? sideQuad(1, Z1, D.z0 - 0.01, 0.68, 2.1, 0, 1 - fr(D.z0 - 0.01)) : sideQuad(-1, D.z0 - 0.01, Z1, 0.68, 2.1, fr(D.z0 - 0.01), 1), liv, sx * 0.0185, 0, 0);
  return P.bake(); }); }
// a wheel: the tyre (tread round it), an alloy rim with five spokes, the hub and nuts, the brake disc behind
function vanWheel() { return once('g|vanwheel', () => {
  const P = new Parts(), R = VAN.wheelR, rub = lam('tyre', { map: tyreTex(), color: 0xffffff }), rim = phong('rim', { color: 0xc9ced4, shininess: 90, specular: 0x777777 }), disc = lam('disc', { color: 0x3a3b3e });
  const prof = [[0.2, -0.094], [0.27, -0.104], [0.318, -0.1], [0.338, -0.088], R - 0.001 && [R, -0.062], [R, 0.062], [0.338, 0.088], [0.318, 0.1], [0.27, 0.104], [0.2, 0.094]].map(([r, y]) => new THREE.Vector2(r, y));
  const ty = new THREE.LatheGeometry(prof, 40); ty.rotateZ(Math.PI / 2); P.add(ty, rub);
  P.add(cyl(0.2, 0.2, 0.17, 28, true), rim, 0.0, 0, 0, 0, 0, Math.PI / 2); P.add(new THREE.TorusGeometry(0.2, 0.011, 6, 32), rim, 0.088, 0, 0, 0, Math.PI / 2);
  P.add(cyl(0.165, 0.165, 0.02, 24), disc, -0.03, 0, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; P.add(box(0.03, 0.15, 0.05), rim, 0.07, Math.cos(a) * 0.12, Math.sin(a) * 0.12, a, 0, 0); }
  P.add(cyl(0.07, 0.075, 0.04, 18), rim, 0.075, 0, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * Math.PI * 2; P.add(cyl(0.012, 0.012, 0.02, 6), lam('nut', { color: 0x8a8e94 }), 0.098, Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0, 0, Math.PI / 2); }
  return P.bake(); }); }
// the lights that come on and off: brake lights, the indicators (hazards), front and back
function lightGeo(k, make) { return once('g|' + k, () => { const g = make(); g.userData.shared = true; return g; }); }
// the driver: a lad from the sweet shop in the company's pink polo
export const DRIVER = { kind: 'adult', h: 1.78, girth: 1.1, skin: 0xd9a07a, hair: { style: 'short', color: 0x3a2618 }, beard: 'stubble', top: { color: 0xff6fae, sleeves: 'short', collar: true }, bottom: { color: 0x22252b, kind: 'jeans' }, shoes: { color: 0x1a1a1a, sole: 0x2a2a2a }, hands: 'grip' };
export function harryVan() {
  const g = new THREE.Group(); g.name = 'harryVan';
  const body = new THREE.Group(); body.name = 'body'; g.add(body);      // (pitches and rolls on its springs; the wheels stay on the road)
  const B = vanBody(), m = new THREE.Mesh(B.geo, B.mats); m.castShadow = true; body.add(m);
  const doors = {}; for (const sx of [1, -1]) { const d = vanDoor(sx), dm = new THREE.Mesh(d.geo, d.mats); dm.position.x = sx * (VAN.wid / 2 + 0.002); dm.castShadow = true; body.add(dm); doors[sx] = dm; }
  const wheels = []; const Wg = vanWheel();
  for (const [x, z] of [[VAN.track, VAN.axleF], [-VAN.track, VAN.axleF], [VAN.track, VAN.axleR], [-VAN.track, VAN.axleR]]) {
    const piv = new THREE.Group(); piv.position.set(x, VAN.wheelR, z); g.add(piv); const wm = new THREE.Mesh(Wg.geo, Wg.mats); wm.castShadow = true; if (x < 0) wm.rotation.y = Math.PI; piv.add(wm); wheels.push(piv); }
  const brakeM = basic('brakeOn', { color: 0xff2a2a }), indM = basic('indOn', { color: 0xffb000 });
  const tall = lightGeo('l|tail', () => new THREE.PlaneGeometry(0.1, 0.25)), sq = lightGeo('l|ind', () => new THREE.PlaneGeometry(0.1, 0.14)), hi = lightGeo('l|hi', () => new THREE.PlaneGeometry(0.38, 0.045)), fr = lightGeo('l|fr', () => new THREE.PlaneGeometry(0.085, 0.05));
  const brake = [], ind = [];
  for (const sx of [1, -1]) { const b = new THREE.Mesh(tall, brakeM); b.position.set(sx * 0.93, 1.2, -2.548); b.rotation.y = Math.PI; body.add(b); brake.push(b);
    const i0 = new THREE.Mesh(sq, indM); i0.position.set(sx * 0.93, 0.98, -2.548); i0.rotation.y = Math.PI; body.add(i0); ind.push(i0);
    const i1 = new THREE.Mesh(fr, indM); i1.position.set(sx * 0.86, 0.95, 2.53); i1.rotation.y = sx * 0.35; body.add(i1); ind.push(i1); }
  { const b = new THREE.Mesh(hi, brakeM); b.position.set(0, ROOF - 0.04, -2.545); b.rotation.y = Math.PI; body.add(b); brake.push(b); }
  const drv = folk(DRIVER); drv.name = 'driver'; body.add(drv);
  g.userData.van = { body, wheels, doors, brake, ind, driver: drv.userData.folk };
  vanPose(g, { s: 0 }); return g;
}
// the van's moving parts. o: { s: metres it's travelled (the wheels roll), pitch / roll (radians, nose down +), open:
// 0..1 the left sliding door, brake, blink, wave: 0..1 the driver's wave }
export function vanPose(g, o) {
  const u = g.userData.van; if (!u) return;
  for (const w of u.wheels) w.rotation.x = (o.s || 0) / VAN.wheelR;
  u.body.rotation.set(o.pitch || 0, 0, o.roll || 0); u.body.position.y = (o.lift || 0) + Math.abs(o.pitch || 0) * 0.3;
  const op = Math.max(0, Math.min(1, o.open || 0)), out = smooth(op / 0.18), back = smooth((op - 0.12) / 0.88);
  u.doors[1].position.set(VAN.wid / 2 + 0.002 + out * 0.075, 0, -back * VAN.slide);
  for (const b of u.brake) b.visible = !!o.brake; for (const i of u.ind) i.visible = !!o.blink;
  // the driver: sat at the wheel (the right-hand seat), both hands on it; a wave out of the window when asked
  const F = u.driver; F.reset(); F.g.position.set(-0.46, 0, 1.0); F.g.rotation.set(0, 0, 0);
  for (const S of ['L', 'R']) { F.aim('thigh' + S, [S === 'L' ? 0.1 : -0.1, -0.08, 1]); F.aim('shin' + S, [0, -1, 0.25]); }
  F.b.root.position.set(0, BELT - 0.27 - F.at('thighL').y, 0.02); F.turn('spine', -0.1, 0, 0); F.turn('chest', 0.04, 0, 0);
  // (the wheel: 17cm round, its middle 0.38 ahead of the seat at 1.42 up, tipped back 0.95 rad; hands at ten to two)
  const wv = o.wave || 0, whl = (a) => V(Math.sin(a) * 0.165, 1.42 + Math.cos(a) * 0.165 * Math.cos(0.95), 0.38 - Math.cos(a) * 0.165 * Math.sin(0.95));
  F.reachArm('L', whl(1.0), [0.7, -0.6, -0.2], true);
  if (wv > 0) { const wave = Math.sin((o.t || 0) * 11) * 0.5; F.reachArm('R', V(-0.3 + wave * 0.07, 1.78 + 0.05 * wv, 0.28), [-0.7, -0.5, -0.3], true); } else F.reachArm('R', whl(-1.0), [-0.7, -0.6, -0.2], true);
  F.lookAt(F.toWorld(V(o.lookX || 0, 1.7, 3)), 0.6); F.done();
}

// ---------------------------------------------------------------- the people
// his little girl, dressed up for her date: party dress, tights, sparkly shoes, a bow in her bunches
const spotsPrint = (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 40; i++) { const x = (i * 97) % w, y = 30 + ((i * 53) % (h - 60)); g.beginPath(); g.arc(x, y, 4 + (i % 3) * 1.5, 0, 7); g.fill(); } };
export const DAUGHTER = { kind: 'kid', h: 1.08, skin: 0xf3cfb3, hair: { style: 'bunches', color: 0x5a3418, tie: 0xff4f9a }, top: { color: 0xff9cc6, sleeves: 'short', print: spotsPrint, printKey: 'spots', trim: 0xffffff },
  bottom: { color: 0xf4f1ee, kind: 'skirt', tights: true, dress: true, long: 0.27 }, socks: { color: 0xffffff }, shoes: { color: 0xff3f8e, sole: 0xffffff }, hands: 'grip', cheeks: 0xf6a2a8, eyes: 0x5a3a22 };
const numPrint = (n, col) => (g, w, h) => { g.fillStyle = col; g.font = '900 64px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 0, h * 0.62); g.fillText(n, w, h * 0.62); g.font = '900 34px Arial, sans-serif'; g.fillText(n, w * 0.58, h * 0.8); };
export const KIDS = [
  { kind: 'kid', h: 1.24, skin: 0xe8b894, hair: { style: 'short', color: 0x2a1a10 }, top: { color: 0x2f6fd8, sleeves: 'short', print: numPrint('10', '#ffffff'), printKey: 'n10', trim: 0xffffff }, bottom: { color: 0xffffff, kind: 'shorts' }, socks: { color: 0x2f6fd8, len: 0.8 }, shoes: { color: 0x111111, sole: 0xffffff, stripe: 0xffffff } },
  { kind: 'kid', h: 1.12, skin: 0xf3d0b4, hair: { style: 'pony', color: 0xd9b26e, tie: 0x7cff6a }, top: { color: 0xffd400, sleeves: 'long' }, bottom: { color: 0x7a4ab0, kind: 'leggings' }, shoes: { color: 0xff5fa2, sole: 0xffffff } },
  { kind: 'kid', h: 1.02, skin: 0x8a5a3a, hair: { style: 'curly', color: 0x140c08 }, top: { color: 0xd8312b, sleeves: 'long', loose: true }, bottom: { color: 0x3a3f4a, kind: 'joggers' }, shoes: { color: 0xf2f2f2, sole: 0xffffff, stripe: 0xd8312b } },
  { kind: 'kid', h: 1.17, skin: 0xf1c3a5, hair: { style: 'bob', color: 0x2a1a10 }, top: { color: 0x2fb36a, sleeves: 'short' }, bottom: { color: 0x2a4a7a, kind: 'jeans' }, shoes: { color: 0xffffff, sole: 0xffffff } },
  { kind: 'kid', h: 0.95, skin: 0xe9bc98, hair: { style: 'buzz', color: 0x9a6a3a }, top: { color: 0xff8a1a, sleeves: 'short' }, bottom: { color: 0x2a3a5a, kind: 'shorts' }, shoes: { color: 0x2a6ad8, sole: 0xffffff } },
];
export const person = (spec) => folk(spec);
// sat down: hips on a seat seatY above the person's own floor, thighs forward, shins down (the arms left as they are)
export function sit(F, seatY, spread = 0.08) {
  for (const [S, sx] of [['L', 1], ['R', -1]]) { F.aim('thigh' + S, [sx * spread, -0.06, 1]); F.aim('shin' + S, [sx * 0.02, -1, 0.12]); F.turn('foot' + S, 0, 0, 0); }
  F.b.root.position.y = seatY - F.at('thighL').y + F.b.root.position.y + 0.04 * F.k;
}

// ---------------------------------------------------------------- the phone (and its dating app)
// a modern phone, 71.5 x 147.5 x 7.8mm: rounded body, the screen under its glass, a three-lens camera bump, buttons
const PH = { w: 0.0715, h: 0.1475, d: 0.0078, sw: 0.066, sh: 0.142 };
const CARDS = [['Jade', 24, '#ffb199', '#ff6a88', 0xe8b894, 0x3a2416, 'long'], ['Kayleigh', 27, '#a1c4fd', '#c2e9fb', 0xf1c3a5, 0xe0b060, 'bob'], ['Precious', 25, '#fbc2eb', '#a6c1ee', 0x8a5a3a, 0x140c08, 'afro'], ['Sophie', 29, '#d4fc79', '#96e6a1', 0xf3d0b4, 0x8a3a1a, 'pony']];
const cardAtlas = () => once('t|cards', () => canvasTex(1024, 512, (c, W, H) => {
  CARDS.forEach(([name, age, c0, c1, skin, hair, style], i) => { const x0 = i * 256, w = 256, h = 400, y0 = 56;
    c.save(); roundRect(c, x0 + 6, y0, w - 12, h, 22); c.clip(); const gr = c.createLinearGradient(x0, y0, x0 + w, y0 + h); gr.addColorStop(0, c0); gr.addColorStop(1, c1); c.fillStyle = gr; c.fillRect(x0, y0, w, h);
    const cx = x0 + w / 2, sk = css(skin), hc = css(hair);
    if (style === 'long' || style === 'afro') { c.fillStyle = hc; c.beginPath(); c.ellipse(cx, y0 + 168, style === 'afro' ? 98 : 78, style === 'afro' ? 96 : 120, 0, 0, 7); c.fill(); }
    c.fillStyle = sk; c.beginPath(); c.moveTo(cx - 105, y0 + h); c.quadraticCurveTo(cx - 100, y0 + 270, cx, y0 + 262); c.quadraticCurveTo(cx + 100, y0 + 270, cx + 105, y0 + h); c.fill();
    c.fillStyle = css(new THREE.Color(c0).offsetHSL(0.5, 0, -0.15).getHex()); c.beginPath(); c.moveTo(cx - 100, y0 + h); c.quadraticCurveTo(cx - 92, y0 + 300, cx - 50, y0 + 292); c.lineTo(cx, y0 + 330); c.lineTo(cx + 50, y0 + 292); c.quadraticCurveTo(cx + 92, y0 + 300, cx + 100, y0 + h); c.fill();
    c.fillStyle = sk; c.fillRect(cx - 18, y0 + 210, 36, 70); c.beginPath(); c.ellipse(cx, y0 + 160, 54, 66, 0, 0, 7); c.fill();
    c.fillStyle = hc; c.beginPath(); c.ellipse(cx, y0 + 118, 58, 36, 0, Math.PI, 0); c.fill(); c.beginPath(); c.ellipse(cx - 8, y0 + 112, 50, 24, -0.3, 0, 7); c.fill();
    if (style === 'bob') { c.fillRect(cx - 62, y0 + 112, 18, 92); c.fillRect(cx + 44, y0 + 112, 18, 92); }
    if (style === 'pony') { c.beginPath(); c.ellipse(cx + 58, y0 + 120, 16, 30, 0.4, 0, 7); c.fill(); }
    c.fillStyle = '#2a1a12'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(cx + sx * 21, y0 + 160, 6, 7, 0, 0, 7); c.fill(); }
    c.strokeStyle = '#2a1a12'; c.lineWidth = 3; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(cx + sx * 10, y0 + 142); c.quadraticCurveTo(cx + sx * 22, y0 + 136, cx + sx * 33, y0 + 142); c.stroke(); }
    c.fillStyle = '#c4405a'; c.beginPath(); c.moveTo(cx - 20, y0 + 192); c.quadraticCurveTo(cx, y0 + 208, cx + 20, y0 + 192); c.quadraticCurveTo(cx, y0 + 200, cx - 20, y0 + 192); c.fill();
    c.fillStyle = 'rgba(255,150,150,0.35)'; for (const sx of [-1, 1]) { c.beginPath(); c.arc(cx + sx * 34, y0 + 182, 10, 0, 7); c.fill(); }
    const sh = c.createLinearGradient(0, y0 + h - 120, 0, y0 + h); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.65)'); c.fillStyle = sh; c.fillRect(x0, y0 + h - 120, w, 120);
    c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = '800 34px Arial, sans-serif'; let fs = 34; while (c.measureText(`${name}, ${age}`).width > w - 40 && fs > 20) { fs -= 2; c.font = `800 ${fs}px Arial, sans-serif`; }
    c.fillText(`${name}, ${age}`, x0 + 20, y0 + h - 44); c.font = '500 18px Arial, sans-serif'; c.fillText(`● ${2 + i * 3} miles away`, x0 + 20, y0 + h - 18); c.restore(); });
}));
const appTex = () => once('t|app', () => canvasTex(256, 552, (c, w, h) => {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '600 15px Arial'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('21:37', 18, 16);
  c.textAlign = 'right'; c.fillText('▮▮▮  83%', w - 14, 16);
  heartPath(c, 46, 34, 26); const gr = c.createLinearGradient(30, 30, 62, 64); gr.addColorStop(0, '#ff6a88'); gr.addColorStop(1, '#ff2d55'); c.fillStyle = gr; c.fill();
  c.fillStyle = '#ff2d55'; c.font = '900 26px Arial, sans-serif'; c.textAlign = 'left'; c.fillText('lovebug', 68, 48);
  c.fillStyle = '#ddd'; c.fillRect(0, 70, w, 1);
  const btn = (x, r, col, draw) => { c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,0.25)'; c.shadowBlur = 10; c.beginPath(); c.arc(x, h - 52, r, 0, 7); c.fill(); c.shadowBlur = 0; c.strokeStyle = col; c.lineWidth = 3; c.stroke(); c.fillStyle = col; c.strokeStyle = col; draw(x, h - 52); };
  btn(w * 0.22, 24, '#ff4458', (x, y) => { c.lineWidth = 5; c.beginPath(); c.moveTo(x - 8, y - 8); c.lineTo(x + 8, y + 8); c.moveTo(x + 8, y - 8); c.lineTo(x - 8, y + 8); c.stroke(); });
  btn(w * 0.5, 18, '#2db4ff', (x, y) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 4 : 9; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); });
  btn(w * 0.78, 24, '#2bd47a', (x, y) => { heartPath(c, x, y - 10, 22); c.fill(); }); }));
const stampTex = () => once('t|like', () => canvasTex(256, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#2bd47a'; c.lineWidth = 9; roundRect(c, 8, 8, w - 16, h - 16, 12); c.stroke();
  c.fillStyle = '#2bd47a'; c.font = '900 60px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LIKE', w / 2, h / 2 + 3); }));
const matchTex = () => once('t|match', () => canvasTex(256, 552, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,60,120,0.96)'); gr.addColorStop(1, 'rgba(255,140,80,0.96)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 900 40px Georgia, serif'; c.fillText("It's a", w / 2, 150); c.font = 'italic 900 58px Georgia, serif'; c.fillText('Match!', w / 2, 205);
  for (const [x, col] of [[w * 0.32, '#f4c7a1'], [w * 0.68, '#e8b894']]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, 300, 46, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, 300, 40, 0, 7); c.fill(); c.fillStyle = '#3a2416'; c.beginPath(); c.arc(x, 288, 30, Math.PI, 0); c.fill(); }
  heartPath(c, w / 2, 282, 30); c.fillStyle = '#fff'; c.fill(); c.font = '600 16px Arial'; c.fillText('You and Jade like each other', w / 2, 375);
  c.fillStyle = '#fff'; roundRect(c, 30, 420, w - 60, 46, 23); c.fill(); c.fillStyle = '#ff2d55'; c.font = '800 17px Arial'; c.fillText('SEND A MESSAGE', w / 2, 444); }));
function phoneBody() { return once('g|phone', () => {
  const P = new Parts(), frame = phong('phframe', { color: 0x4a4d52, shininess: 110, specular: 0xaaaaaa }), back = phong('phback', { color: 0x23262b, shininess: 90, specular: 0x666666 }), black = phong('phglass', { color: 0x050506, shininess: 160, specular: 0xbbbbbb }), lens = phong('phlens', { color: 0x0a0c10, shininess: 200, specular: 0xffffff });
  P.add(slab(PH.w, PH.h, PH.d, 0.0105, 0.0012), frame); P.add(slab(PH.w - 0.0016, PH.h - 0.0016, 0.0006, 0.0098), black, 0, 0, PH.d / 2 + 0.0001); P.add(slab(PH.w - 0.0016, PH.h - 0.0016, 0.0006, 0.0098), back, 0, 0, -PH.d / 2 - 0.0001);
  P.add(slab(0.03, 0.03, 0.0018, 0.008, 0.0004), back, 0.016, 0.052, -PH.d / 2 - 0.001);
  for (const [x, y] of [[0.0095, 0.0585], [0.0095, 0.0455], [0.0225, 0.052]]) { P.add(cyl(0.0058, 0.0058, 0.0016, 18), frame, x, y, -PH.d / 2 - 0.0022, Math.PI / 2); P.add(cyl(0.0042, 0.0042, 0.0006, 18), lens, x, y, -PH.d / 2 - 0.0031, Math.PI / 2); }
  P.add(cyl(0.0018, 0.0018, 0.0006, 10), lam('flash', { color: 0xfff4d0, emissive: 0x332a10 }), 0.0225, 0.0605, -PH.d / 2 - 0.0026, Math.PI / 2);
  P.add(box(0.0012, 0.018, 0.0028), frame, PH.w / 2 + 0.0004, 0.03, 0); for (const y of [0.042, 0.022]) P.add(box(0.0012, 0.01, 0.0028), frame, -PH.w / 2 - 0.0004, y, 0);
  return P.bake(); }); }
const cardGeo = (i) => once('g|card' + i, () => { const g = new THREE.PlaneGeometry(0.058, 0.0955), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + 0.025 + uv.getX(k) * 0.95) / 4, (512 - 456 + uv.getY(k) * 400) / 512); g.userData.shared = true; return g; });
export function harryPhone() {
  const g = new THREE.Group(); g.name = 'harryPhone'; const B = phoneBody(); g.add(new THREE.Mesh(B.geo, B.mats));
  const scr = new THREE.Mesh(once('g|phscr', () => { const s = new THREE.PlaneGeometry(PH.sw, PH.sh); s.userData.shared = true; return s; }), basic('phapp', { map: appTex() })); scr.position.z = PH.d / 2 + 0.0005; g.add(scr);
  const cardM = basic('phcards', { map: cardAtlas(), transparent: true }), cards = [];
  for (let i = 0; i < 2; i++) { const c = new THREE.Mesh(cardGeo(i), cardM); c.position.set(0, 0.004, PH.d / 2 + 0.0009 + (1 - i) * 0.0004); c.renderOrder = 2 - i; g.add(c); cards.push(c); }
  const st = new THREE.Mesh(once('g|stamp', () => { const s = new THREE.PlaneGeometry(0.028, 0.0105); s.userData.shared = true; return s; }), new THREE.MeshBasicMaterial({ map: stampTex(), transparent: true, depthWrite: false }));
  st.position.set(-0.012, 0.03, 0.0003); st.rotation.z = 0.35; st.renderOrder = 3; cards[0].add(st);
  const mt = new THREE.Mesh(once('g|phscr2', () => { const s = new THREE.PlaneGeometry(PH.sw, PH.sh); s.userData.shared = true; return s; }), new THREE.MeshBasicMaterial({ map: matchTex(), transparent: true, depthWrite: false })); mt.position.z = PH.d / 2 + 0.0016; mt.visible = false; mt.renderOrder = 4; g.add(mt);
  g.userData.ph = { cards, stamp: st, match: mt }; return g;
}
// the app at a moment: card n on top (n+1 under it), dragged k (0..1) to the right; match: the match screen fades in
export function phonePose(g, n, k, match = 0) {
  const u = g.userData.ph; if (!u) return; const [a, b] = u.cards;
  a.geometry = cardGeo(n % 4); b.geometry = cardGeo((n + 1) % 4);
  const fly = smooth((k - 0.7) / 0.3); a.position.x = k * 0.03 + fly * 0.05; a.position.y = 0.004 - k * 0.004; a.rotation.z = -k * 0.32; a.visible = fly < 0.98;
  b.scale.setScalar(0.94 + 0.06 * smooth(k)); u.stamp.material.opacity = smooth(k / 0.4) * (1 - fly); u.match.visible = match > 0.01; u.match.material.opacity = match;
}

// ---------------------------------------------------------------- the American football
// regulation size (28cm tip to tip, 17cm across), pebbled leather in four panels, white laces along one seam; its long
// axis is y, the laces on its +z side
export function nflBall() {
  const B = once('g|nfl', () => { const P = new Parts(), L = 0.14, R = 0.0855, pts = [];
    for (let i = 0; i <= 24; i++) { const y = -L + (2 * L * i) / 24, f = 1 - (y / L) ** 2; pts.push(new THREE.Vector2(Math.max(0.004, R * Math.pow(Math.max(0, f), 0.72)), y)); }
    P.add(new THREE.LatheGeometry(pts, 36), lam('leather', { map: leatherTex() }));
    const lace = lam('lace', { color: 0xf4f2ec, emissive: 0x222222 }), rAt = (y) => R * Math.pow(Math.max(0, 1 - (y / L) ** 2), 0.72);
    const slope = (y) => -R * 0.72 * Math.pow(Math.max(1e-3, 1 - (y / L) ** 2), -0.28) * 2 * y / (L * L);      // (dr/dy: the laces lie along the surface)
    for (let i = 0; i < 10; i++) { const y = -0.0525 + (i + 0.5) * 0.0105; P.add(box(0.0045, 0.0112, 0.003), lace, 0, y, rAt(y) + 0.0012, Math.atan(slope(y))); }
    for (let i = 0; i < 8; i++) { const y = -0.042 + i * 0.012; P.add(box(0.024, 0.0042, 0.0034), lace, 0, y, rAt(y) + 0.0016, Math.atan(slope(y))); }
    return P.bake(); });
  const m = new THREE.Mesh(B.geo, B.mats); m.castShadow = true; m.name = 'nfl'; return m;
}

// ---------------------------------------------------------------- hearts
export function heartSprite() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTexture(), transparent: true, depthWrite: false })); s.name = 'heart'; return s; }

// ---------------------------------------------------------------- how things sit in a hand (the forearm's own frame:
// its bind pose, the arm hanging, fingers down -y, the palm facing in towards the body)
const eulerOf = (X, Y, Z) => new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(...X), V(...Y), V(...Z))).toArray().slice(0, 3);
// how they sit in the jointed hand (emotekit/kitc.js hold: -y out of the palm, -z along the fingers): the phone flat on
// the palm, its screen facing out of it, its top to the fingertips; the ball on the palm, its long way along the fingers,
// the laces under the hand
export const PHONE_HOLD = { at: [0, -0.034, -0.095], rot: eulerOf([-1, 0, 0], [0, 0, -1], [0, -1, 0]) };
export const BALL_HOLD = { at: [0, -0.112, -0.075], rot: eulerOf([1, 0, 0], [0, 0, -1], [0, 1, 0]) };

// ---------------------------------------------------------------- the van's plan: where it parks, how it comes and goes
// his five kids' huddle by him on their way to the van (across, along their way, metres: the first is the one nearest
// the van)
export const HUDDLE = [[0.0, 0.95], [-0.22, 0.76], [0.2, 0.72], [-0.1, 0.52], [0.12, 0.5]];
// the spots it might park, round where he stands: every 25cm from 2.6m out to 8m, every 50cm on to 16m, nearest first
// (made the first time)
let LAT = null;
const lattice = () => { if (LAT) return LAT; const keys = [];      // (x, z, distance, the way to face him: four numbers a spot)
  for (let i = -64; i <= 64; i++) for (let j = -64; j <= 64; j++) { const r2 = i * i + j * j; if (r2 >= 109 && r2 <= 4096 && (r2 <= 1024 || (i % 2 === 0 && j % 2 === 0))) keys.push(r2 * 65536 + (j + 64) * 256 + (i + 64)); }      // (every 50cm past 8m)
  const K = Int32Array.from(keys).sort(); LAT = new Float64Array(K.length * 4);
  K.forEach((k, n) => { const ox = ((k & 255) - 64) * 0.25, oz = (((k >> 8) & 255) - 64) * 0.25; LAT.set([ox, oz, Math.hypot(ox, oz), Math.atan2(oz, -ox)], n * 4); });
  return LAT; };
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
// the planning shared out: past ~8ms of it at once the rest wait a frame or two (twenty Harrys starting together
// don't stop the phone; their vans and kids turn up a frame or two later instead). mayPlan(): go on; planned(ms)
let pbT = -1e9, pbUsed = 0;
export function mayPlan() { const now = performance.now(); if (now - pbT > 24) { pbT = now; pbUsed = 0; } return pbUsed < 8; }
export function planned(ms) { pbUsed += ms; }
// the place round a spot, read for a plan (its boxes sorted into a grid, and drawn into the fine grid of boxGrid), kept
// for the next plan within 4m (twenty Harrys in a room read it once); the fine grid's cells always on the same 25cm
// lattice, so a plan comes out the same read fresh or kept (every phone agrees)
let NG = null;
function placeNear(room, x, z) {
  const nc = (room.colliders || []).length, nb = (room.blockers || []).length, was = NG && NG.ref.deref();
  if (!NG || was !== room || NG.nc !== nc || NG.nb !== nb || Math.abs(NG.x - x) > 4 || Math.abs(NG.z - z) > 4) {
    const N = nearRoom(room, x, z, 34); NG = { ref: new WeakRef(room), nc, nb, x, z, N, G: boxGrid(N, x, z, 24) }; }
  return NG;
}
// Decided once, from where he stood (rounded to 25cm and 15 degrees, so phones that see him a few centimetres apart
// agree). Never in a wall or the furniture, always on the level:
//  - the nearest clear spots round him, out to 16m (behind and beside him first: your camera is in front of him), its
//    sliding door towards him; of those, one your camera and he can see (no wall in between) that the kids can run
//    to (round the tables if they have to: path, from him to the door), with a road to come along, else one you can
//    see, else the nearest (out in the car park, say)
//  - nowhere at all: no van (none), just its sounds
// It comes and goes along the longer clear road off its ends: in forwards and away in reverse, or in reverse and away
// forwards (lane +1: the road's ahead of it, -1 behind; run: its length); with no road worth the name it turns up in
// a puff of smoke and goes in one. The kids with no way to it go in a puff of smoke too. homes: where each kid waits.
export function vanPlan(room, x, z, yaw) {
  x = Math.round(x * 4) / 4; z = Math.round(z * 4) / 4; yaw = Math.round(yaw / (Math.PI / 12)) * (Math.PI / 12);
  const NG = room ? placeNear(room, x, z) : null, N = NG && NG.N, fy = floorAt(x, z), HL = VAN.len / 2 + 0.1, HW = VAN.wid / 2 + 0.15, fx = Math.sin(yaw), fz = Math.cos(yaw);
  const zc = (VAN.door.z0 + VAN.door.z1) / 2, dw = VAN.wid / 2 + 0.42;
  // how far it can drive off one end (dir) on clear, level ground (the strip its front sweeps, every 35cm: one look at
  // the grid below each; on the slant, the square round the strip, to be safe)
  let G = null;
  const road = (cx, cz, vy, dir) => { const s = Math.sin(vy), c = Math.cos(vy), as = Math.abs(s), ac = Math.abs(c), ex = HW * ac + 0.175 * as, ez = HW * as + 0.175 * ac;
    let L = 0;
    for (let d = 0.35; d <= 12 + 1e-6; d += 0.35) { const m = (HL + d - 0.175) * dir, px = cx + m * s, pz = cz + m * c;
      if (Math.hypot(px - x, pz - z) > 18.5 || !G.clear(px - ex, px + ex, pz - ez, pz + ez)) break; L = d; }      // (no further out than the grid's sure to reach)
    for (let d = 0.7; d <= L; d += 0.7) if (!level(cx + s * d * dir, cz + c * d * dir, vy, HL, HW, fy, 0.06)) { L = d - 0.7; break; }
    return L; };
  // the clear, level spots round him, nearest first (a lattice every 25cm out to 16m; square to the room, or its door
  // turned right at him, or on the diagonal), the door towards him, kept 0.9m clear of him; the best-placed 120 (near,
  // behind or beside him: your camera's in front). Searched outwards until nothing further could beat those
  let best = null;
  if (!N) {      // (no place to read: the props being made beforehand) straight behind him, side on, a clear road
    const a = yaw + Math.PI, cx = x + Math.sin(a) * 4.2, cz = z + Math.cos(a) * 4.2, vy = Math.atan2(-(z - cz), x - cx), c = Math.cos(vy), s = Math.sin(vy), door = [cx + dw * c + zc * s, cz - dw * s + zc * c];
    best = { id: 'van', t: 0, x: cx, z: cz, y: fy, yaw: vy, R: 4.2, clear: true, door, lane: 1, run: 12, mode: 'drive', seen: true, walk: Math.hypot(door[0] - x, door[1] - z), path: [[x, z], door] };
  } else {
    G = NG.G; const pass = [], K = 120;
    // (a box touching a cell of the grid blocks all of it, so a clear look there is clear for certain)
    const fits = (cx, cz, ex, ez) => G.clear(cx - ex, cx + ex, cz - ez, cz + ez), H = Math.PI / 2, Q = Math.PI / 4, RT = Math.SQRT1_2;
    const CS = [[1, 0], [0, 1], [-1, 0], [0, -1]], cs = (k) => CS[((k % 4) + 4) % 4];      // (cos, sin of k quarter turns)
    const hp = new Float64Array(K); let nh = 0;      // (the best K scores so far, the worst of them on top)
    const keep = (v) => { let i; if (nh < K) { i = nh++; while (i > 0 && hp[(i - 1) >> 1] > v) { hp[i] = hp[(i - 1) >> 1]; i = (i - 1) >> 1; } hp[i] = v; return; }
      if (v <= hp[0]) return; i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = l < K && hp[l] < v ? l : -1; if (r < K && hp[r] < v && (m < 0 || hp[r] < hp[l])) m = r; if (m < 0) break; hp[i] = hp[m]; i = m; } hp[i] = v; };
    const LT = lattice();
    for (let q = 0; q < LT.length; q += 4) { const ox = LT[q], oz = LT[q + 1], R = LT[q + 2], toYaw = LT[q + 3];
      if (nh >= K && -R * 0.55 + 0.8 < hp[0]) break;
      const cx = x + ox, cz = z + oz; if (!G.clear(cx - 0.9, cx + 0.9, cz - 0.9, cz + 0.9)) continue;      // (its middle, whichever way it's turned)
      const ahead = (ox * fx + oz * fz) / R, k1 = Math.round(toYaw / H), k2 = k1 + (toYaw >= k1 * H ? 1 : -1), kd = Math.round((toYaw - Q) / H);
      for (let o = 0; o < 4; o++) {
        let vy, c, s;
        if (o === 0) { vy = toYaw; c = -ox / R; s = oz / R; }
        else if (o < 3) { const k = o === 1 ? k1 : k2; vy = k * H; [c, s] = cs(k); }
        else { vy = kd * H + Q; const [c0, s0] = cs(kd); c = (c0 - s0) * RT; s = (s0 + c0) * RT; }
        const off = Math.abs(vy - toYaw); if (o && off < 0.02) continue;
        const lx = -ox * c + oz * s, lz = -ox * s - oz * c;
        if (R < 4 && Math.hypot(Math.max(0, Math.abs(lx) - HW), Math.max(0, Math.abs(lz) - HL)) < 0.9) continue;
        const ac = Math.abs(c), as = Math.abs(s), score = -R * 0.55 - ahead * 0.8 - (ahead > 0.5 ? 2 : 0) - off * 0.6;
        if ((nh >= K && score <= hp[0]) || !fits(cx, cz, HW * ac + HL * as, HW * as + HL * ac) || !level(cx, cz, vy, HL, HW, fy)) continue;
        keep(score); pass.push({ id: 'van', t: 0, x: cx, z: cz, y: fy, yaw: vy, R, clear: true, door: [cx + dw * c + zc * s, cz - dw * s + zc * c], score }); }
    }
    const top = pass.sort((a, b) => b.score - a.score).slice(0, K);
    if (top.length) {
      // each one's road, and whether he can see it and your camera can (no wall in between: the emote's camera is out
      // in front of him, as far as the room lets it, main.js emoteCamTick); then, best first, the kids' way to its door
      // (walking it costs a little: the way's worked out only as far as it has to be, and not at all for one that
      // couldn't win with the shortest walk)
      let cd = 0.6; while (cd < 5.8 && !hit(N, x + fx * (cd + 0.3), z + fz * (cd + 0.3), 0.3, 1.9)) cd += 0.3;
      const sees = (ax, az, P, from) => { const dx = P.x - ax, dz = P.z - az, L = Math.hypot(dx, dz);
        for (let d = from; d < L - 1.0; d += 0.3) if (hit(N, ax + (dx * d) / L, az + (dz * d) / L, 1.25, 1.9)) return false; return true; };
      for (const P of top) { const fwd = road(P.x, P.z, P.yaw, 1), back = road(P.x, P.z, P.yaw, -1), run = Math.max(fwd, back);
        P.seen = sees(x, z, P, 0.4); P.cam = sees(x + fx * cd, z + fz * cd, P, 0.2); P.base = P.score + Math.min(run, 8) * 0.45 + (P.seen ? 2 : 0) + (P.cam ? 3 : 0); Object.assign(P, { lane: fwd >= back ? 1 : -1, run, mode: run >= 3 ? 'drive' : 'puff' }); }
      top.sort((a, b) => b.base - a.base);
      const far = Math.max(...top.map(P => Math.hypot(P.door[0] - x, P.door[1] - z))), W = walkField(N, x, z, { rad: Math.min(14, far + 3), fy, max: Math.min(13, far + 4) });
      for (const P of top) { if (best && P.base + 3 <= best.final) break;
        const d = anyHit(N, P.door[0], P.door[1], 0, 0.15, 0.15, 0.1, 1.2) ? Infinity : W.dist(P.door[0], P.door[1]), walk = d <= 13, sc = P.base + (walk ? 3 - d * 0.12 : 0);
        if (!best || sc > best.final) { best = P; P.final = sc; P.walk = walk ? d : null; } }
      best.path = best.walk == null ? null : W.path(best.door[0], best.door[1]);
    } else best = { id: 'van', t: 0, x, z, y: fy, yaw, lane: 1, run: 0, mode: 'none', clear: false, seen: false, walk: null, path: null, door: [x, z] };
  }
  // where the kids wait: along the start of their way, side by side; with no way, behind him on the van's side (out of
  // your camera's way: they go in a puff). Each on a free spot (clear of everything, on his level, not on top of
  // another kid or him), or the nearest one within a metre; none at all: that one's in the van already (null)
  const homes = [], h = [0, 0, 0];
  const free = (px, pz) => (!N || !anyHit(N, px, pz, 0, 0.15, 0.15, 0.1, 1.2)) && Math.abs(floorAt(px, pz) - fy) < 0.08 && Math.hypot(px - x, pz - z) > 0.38 && homes.every(q => !q || Math.hypot(q[0] - px, q[1] - pz) > 0.34);
  const spot = (px, pz, a0) => { if (free(px, pz)) return [px, pz];
    for (const R of [0.25, 0.5, 0.75, 1.0]) for (let j = 0; j < 16; j++) { const a = a0 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * (Math.PI / 8), qx = px + Math.sin(a) * R, qz = pz + Math.cos(a) * R;
      if (free(qx, qz)) return [qx, qz]; }
    return null; };
  if (best.path) { const PL = pathLen(best.path);
    for (const [ac, al] of HUDDLE) { alongPath(best.path, Math.min(al, 0.6 * PL), h); homes.push(spot(h[0] + Math.cos(h[2]) * ac, h[1] - Math.sin(h[2]) * ac, h[2] + Math.PI)); } }
  else { const a0 = yaw + ((best.x - x) * Math.cos(yaw) - (best.z - z) * Math.sin(yaw) >= 0 ? 2.4 : -2.4); for (let i = 0; i < 5; i++) homes.push(spot(x + Math.sin(a0) * 0.75, z + Math.cos(a0) * 0.75, a0)); }
  best.homes = homes; best.hx = x; best.hz = z;
  return best;
}

// a made-up room round (x, z) to plan in while the props are made beforehand (the stand-in can't read the real one):
// the planning's then quick the first time it's real
export const warmRoom = (x, z) => ({ bounds: { x0: x - 9, x1: x + 9, z0: z - 9, z1: z + 9 }, colliders: [],
  blockers: [{ x0: x + 2, x1: x + 3, z0: z - 4, z1: z - 3, y1: 1 }, { x0: x - 4, x1: x - 3, z0: z + 1, z1: z + 2, y1: 1 }, { x0: x - 1, x1: x + 1, z0: z - 7, z1: z - 6.5, y1: 1 }] });

// ---------------------------------------------------------------- a puff of smoke (the van turning up or going where
// there's no road): soft grey clouds round its footprint, swelling and thinning out. One texture for everyone
const smokeTex = () => once('t|smoke', () => canvasTex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) { const x = 64 + Math.cos(i * 2.4) * 18 * (i ? 1 : 0), y = 64 + Math.sin(i * 2.4) * 14 * (i ? 1 : 0), r = i ? 30 : 44, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(236,236,240,0.9)'); g.addColorStop(0.6, 'rgba(214,214,220,0.45)'); g.addColorStop(1, 'rgba(200,200,206,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } }));
const PUFF = Array.from({ length: 14 }, (_, i) => { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 14); return [Math.cos(a) * r, 0.25 + 0.6 * ((i * 0.618) % 1), Math.sin(a) * r, 1.3 + 0.5 * ((i * 0.37) % 1)]; });
export function smokePuff() {
  const g = new THREE.Group(); g.name = 'puff'; const m = new THREE.SpriteMaterial({ map: smokeTex(), transparent: true, depthWrite: false, opacity: 0 });
  for (const [x, y, z, s] of PUFF) { const sp = new THREE.Sprite(m); sp.userData.p = [x, y, z, s]; g.add(sp); }
  g.visible = false; return g;
}
// k: 0..1 through its life; sized round a footprint hl long, hw wide, hy high (its own frame; the group is turned to it)
export function puffPose(g, k, hl = 2.6, hw = 1.1, hy = 2.4) {
  g.visible = k > 0 && k < 1; if (!g.visible) return; const sw = 0.55 + 0.6 * (1 - (1 - k) ** 2);
  g.children[0].material.opacity = Math.min(1, k / 0.12) * (1 - k) ** 1.4 * 0.95;
  for (const sp of g.children) { const [x, y, z, s] = sp.userData.p; sp.position.set(x * hw * sw, y * hy * (0.8 + 0.4 * k), z * hl * sw); sp.scale.setScalar(s * (0.8 + 0.9 * k)); }
}

// ---------------------------------------------------------------- the spiked ball's flight (worked out from the time,
// the same on every phone): nose first into the floor in front of his right foot, up and off to his left tumbling end
// over end, a smaller bounce, then rolling on its side to a stop
const BALL = { L: 0.14, R: 0.0855 }, _bq = new THREE.Quaternion(), _bq2 = new THREE.Quaternion(), _ba = new THREE.Vector3(), _bl = new THREE.Vector3();
// how high its middle sits when it lies on the floor turned so (its own lathe profile, the laces' few millimetres on top)
const support = (q) => { const c = Math.abs(_bl.set(0, 1, 0).applyQuaternion(q).y), s = Math.sqrt(Math.max(0, 1 - c * c)); let h = 0;
  for (let i = 0; i <= 24; i++) { const y = (BALL.L * i) / 24; h = Math.max(h, c * y + s * BALL.R * Math.pow(Math.max(0, 1 - (y / BALL.L) ** 2), 0.72)); }
  return h + 0.0035; };
// how far the ball may go: the floor ahead of him clear for 1.95m, else shorter (scale 0.3..1)
export function ballRoom(room, x, z, yaw) { const d = clearRun(room, x, z, yaw, 0.15, 0.6, 1, 2.0, 0.03, 0.8, 0.15); return Math.max(0.3, Math.min(1, (d + 0.15) / 1.95)); }
// tau: seconds since he let go; at(x, z, out): his frame to the world (scaled to the room there is); rel / relQ: where it
// left his hand
export function ballFlight(ball, tau, at, rel, relQ, fy = 0) {      // (fy: the floor it lands on)
  const S = ball.scale.x, B0 = at(-0.2, 0.5), B1 = at(0.12, 1.12), B2 = at(0.3, 1.42), q0 = new THREE.Quaternion(), p = ball.position, q = ball.quaternion;
  const axis = (a, b) => _ba.set(b.z - a.z, 0, -(b.x - a.x)).normalize();      // (horizontal, across the way it's going)
  const qEnd1 = _bq.setFromAxisAngle(axis(B0, B1), 2.5 * Math.PI).multiply(q0).clone(), qEnd2 = _bq2.setFromAxisAngle(axis(B1, B2), Math.PI).multiply(qEnd1).clone();
  const long2 = _bl.set(0, 1, 0).applyQuaternion(qEnd2).setY(0).normalize(), rollDir = new THREE.Vector3(long2.z, 0, -long2.x); if (rollDir.dot(B2.clone().sub(B1)) < 0) rollDir.negate();
  const rollLen = 0.34 * B1.distanceTo(B2) / 0.35, B3 = B2.clone().addScaledVector(rollDir, rollLen);
  ball.visible = true;
  if (tau < 0.07) { const k = tau / 0.07; p.copy(rel || B0.clone().setY(fy + 0.9)).lerp(B0.clone().setY(fy + BALL.L * S), k * k); q.copy(relQ || q0).slerp(q0, Math.min(1, k * 1.6)); return; }
  if (tau < 0.67) { const k = (tau - 0.07) / 0.6; q.setFromAxisAngle(axis(B0, B1), 2.5 * Math.PI * (1 - (1 - k) ** 1.4)).multiply(q0);
    p.copy(B0).lerp(B1, k); p.y = fy + Math.max(support(q) * S, BALL.L * S + (support(qEnd1) * S - BALL.L * S) * k + 4 * 0.55 * k * (1 - k)); return; }
  if (tau < 0.97) { const k = (tau - 0.67) / 0.3; q.setFromAxisAngle(axis(B1, B2), Math.PI * k).multiply(qEnd1);
    p.copy(B1).lerp(B2, k); p.y = fy + Math.max(support(q) * S, support(qEnd1) * S + (support(qEnd2) * S - support(qEnd1) * S) * k + 4 * 0.16 * k * (1 - k)); return; }
  const k = Math.min(1, (tau - 0.97) / 0.95), e = 1 - (1 - k) ** 2, wob = Math.sin(e * 14) * 0.12 * (1 - k);
  q.setFromAxisAngle(long2, (e * rollLen) / (BALL.R * S)).premultiply(_bq.setFromAxisAngle(rollDir, wob)).multiply(qEnd2);
  p.copy(B2).lerp(B3, e); p.y = fy + support(q) * S;
}

// ---------------------------------------------------------------- ON A DATE (emotes.js date), made again 31 December 2026
// His date is his little girl: a daddy-daughter day out. She walks beside him, never up against him (the owner, 2.31.336).
//   0.0  she's hidden behind his legs. "Where's she gone?": palms out, he looks for her over the wrong shoulder
//   0.7  she's peeking out of the other side: he spots her, his whole face goes
//   1.0  she runs round to his side; he turns to her, sinks at the knees and holds his hand down to her; she takes it
//   1.75 out for a stroll, hand in hand, their arms swinging, her on her toes, him looking down at her
//   3.1  he lifts her hand up and she twirls under his arm, twice, on tiptoe, his hand going round above her
//   4.5  a daft dance back, step and touch, the pair of them doing the same one, still hand in hand
//   5.75 she lets go and runs round behind him to hide again; his hand on his heart, a big proud breath, a shake of the head
// His feet are planted and step (footwork.js steps); her hand is put in his after his has moved each frame (kitc.js late), so they really hold. All of it from the emote's clock and where he
// stood: the same for everyone in a room. Planned as it starts: which side she's on (his left, or his right if that's blocked) and how far they go (less, or on the spot, with no room).
// Distances in his own frame per 1.68m of body (x his left, z ahead). DATE: S how far to his side she is, D how far out they go
export const DATE = { S: 0.52, D: 0.6, out: [1.75, 3.1, 5], back: [4.5, 5.72, 4] };
export const DATE_FIST = [0, -0.03, -0.075];      // (the middle of his closed hand, in the hand's frame: hers goes there)
const _dY = new THREE.Vector3(0, 1, 0), _dq = new THREE.Quaternion(), _dq2 = new THREE.Quaternion(), _dv = new THREE.Vector3(), _dG = new THREE.Vector3(), _dh = hands(), _df = feet(), _dl = {};
const dRamp = (t, a, b) => smooth((t - a) / (b - a));
// where she is on the way out and back: [x, z, which way she's facing]
const dateHer = (st, t) => { const [o0, o1] = DATE.out, [b0, b1] = DATE.back; return [st.sd * st.S, st.D * (t < o1 + 0.2 ? smooth((t - o0) / (o1 - o0)) : 1 - 0.75 * smooth((t - b0) / (b1 - b0))), 0]; };
// every step: which foot, when it lifts and lands, and where (its spot under the body half a step after it lands)
function dateSteps(st, track, rest, segs) {
  const spot = (S, tau) => { const p = track(st, tau), h = p[2], [w, z0] = rest[S], c = Math.cos(h), s = Math.sin(h); return [p[0] + w * c + z0 * s, p[1] - w * s + z0 * c, h]; };
  const init = { L: spot('L', 0), R: spot('R', 0) }, steps = [];
  for (const [t0, t1, n, first] of segs) { const T = (t1 - t0) / n;
    for (let k = 0; k < n; k++) { const S = (k % 2 === 0) === (first === 'L') ? 'L' : 'R', b = t0 + (k + 1) * T; steps.push({ S, a: t0 + (k + 0.08) * T, b, to: spot(S, Math.min(t1, b + T / 2)) }); } }
  return { init, steps };
}
// a foot at time t: [x, z, its turn, how high (0..1 of the lift)]
function dateFoot(Fs, S, t, out) { let p = Fs.init[S];
  for (const s of Fs.steps) { if (s.S !== S) continue; if (t >= s.b) { p = s.to; continue; }
    if (t > s.a) { const u = (t - s.a) / (s.b - s.a), e = smooth(u); for (let j = 0; j < 3; j++) out[j] = p[j] + (s.to[j] - p[j]) * e; out[3] = Math.sin(Math.PI * u); return out; } break; }
  out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; out[3] = 0; return out; }
// room to walk: the strip they cover (both of them, her hiding place behind him included) clear and level
export function datePlan(room, x, z, yaw, kH) {
  const fits = (sd, D) => { if (!room) return true; const xa = -sd * 0.3, xb = sd * (DATE.S + 0.28), z0 = -0.45, z1 = D + 0.35, s = Math.sin(yaw), c = Math.cos(yaw);
    const lx = (xa + xb) / 2 * kH, lz = (z0 + z1) / 2 * kH, cx = x + lx * c + lz * s, cz = z - lx * s + lz * c, hl = (z1 - z0) / 2 * kH, hw = Math.abs(xb - xa) / 2 * kH;
    return !anyHit(room, cx, cz, yaw, hl, hw, 0.08, 1.9) && level(cx, cz, yaw, hl, hw, floorAt(x, z), 0.03); };
  for (const D of [DATE.D, 0.45, 0.25, 0]) for (const sd of [1, -1]) if (fits(sd, D)) return { sd, D };
  return { sd: 1, D: 0 };
}
const DATE_IN = [[0.16, -0.3], [0.24, -0.34], [0.46, -0.26], [0.58, -0.08], [DATE.S, 0]], DATE_OFF = [[DATE.S, 0.15], [DATE.S + 0.05, -0.08], [0.42, -0.32], [0.26, -0.36], [0.16, -0.3]];
export function date(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, fy = K.floorY(r.root.x, r.root.z), s = W.stood(em);
  const girl = em.prop('girl', () => person(DAUGHTER)), F = girl.userData.folk;
  let st = em.hst; if (!st || st.id !== 'date' || t < st.t || st.marks !== em.marks) st = em.hst = { id: 'date', marks: em.marks, S: DATE.S, ...datePlan(em.warm ? null : em.c.room, r.root.x, r.root.z, r.yaw, kH) };
  const sd = st.sd, I = sd > 0 ? 'L' : 'R', O = sd > 0 ? 'R' : 'L', D = st.D * kH;      // (I: his hand and foot on her side; O: the other)
  if (!st.G) { const gr = (S) => [F.J['foot' + S].x / kH, F.J['foot' + S].z / kH]; st.G = dateSteps(st, dateHer, { L: gr('L'), R: gr('R') }, [[...DATE.out, O], [...DATE.back, O]]); }
  st.t = t;
  // ---- HIM. His feet: a step round to her as he bends; out, three and a close; a step round with the twirl; back, step and touch; home
  const inn = [[1.0, 1.26, 0.03 * sd, 0.02, 0.5 * sd, 0.07, 1.35], [2.1, 2.44, 0, 0.72 * D, 0], [2.82, 3.06, 0, D, 0], [3.52, 3.78, 0.02 * sd, D, 0.42 * sd], [4.5, 4.76, 0.07 * sd, 0.7 * D, 0, 0.09], [5.16, 5.36, -0.07 * sd, 0.36 * D, 0, 0.07, 0.75], [5.84, 6.08, 0, 0, 0]];
  const out = [[1.27, 1.48, 0.01 * sd, 0, 0.4 * sd, 0.07, 1.35], [1.74, 2.08, 0, 0.36 * D, 0], [2.46, 2.8, 0, D, 0], [3.2, 3.46, -0.05 * sd, D, 0.36 * sd, 0.07, 1.15], [4.06, 4.3, 0, D, 0.1 * sd], [4.8, 5.0, 0.07 * sd, 0.7 * D, 0, 0.07, 0.75], [5.02, 5.3, -0.07 * sd, 0.36 * D, 0, 0.09], [5.56, 5.8, 0, 0.04, 0]];
  const wt = W.steps(_df, s, t, sd > 0 ? inn : out, sd > 0 ? out : inn, kH) * sd;      // (+: his weight's on her side)
  const seek = bump(t, 0.04, 0.24, 0.56, 0.74), spot = spring(t, 0.68, 13, 0.62) * (1 - ramp(t, 1.5, 1.9)), kneel = bump(t, 1.02, 1.36, 1.6, 1.98), walk = bump(t, 1.72, 1.95, 2.9, 3.12), twirl = bump(t, 3.12, 3.4, 4.26, 4.56), jig = bump(t, 4.44, 4.66, 5.5, 5.74), off = ramp(t, 5.72, 6.05), found = spring(t, 0.7, 14, 0.6) * (1 - ramp(t, 1.0, 1.26)), heart = spring(t, 6.02, 10, 0.78) * (1 - ramp(t, 6.62, 6.98)), breath = bump(t, 6.1, 6.42, 6.5, 6.8);
  const lazy = Math.sin((t - 3.3) * 6.6) * twirl, beat = (d) => Math.abs(Math.sin((t - d - 4.46) * Math.PI / 0.32)) * jig, h = sd * (0.5 * bump(t, 0.98, 1.3, 1.66, 2.0) + 0.42 * bump(t, 3.18, 3.6, 4.05, 4.45) - 0.2 * bump(t, 5.8, 6.1, 6.55, 6.9)), wO = Math.max(-1, Math.min(1, wt * 1.05 - 0.5 * seek + 0.55 * kneel + 0.45 * lazy + 0.35 * bump(t, 5.95, 6.2, 6.6, 6.95)));
  W.over(_df, s, wO * sd); _df.bob = kH * (0.014 * (1 - kneel) * (1 - jig) - 0.1 * kneel - 0.016 * walk - 0.02 * twirl - 0.05 * beat(0) - 0.012 * seek - 0.03 * found + 0.012 * breath - 0.012 * Math.abs(wO)); _df.shift += kH * (-0.045 * kneel);
  _df[O].th = Math.max(_df[O].th, 0.34 * Math.max(0, wO) * (1 - kneel * 0.4)); _df[I].th = Math.max(_df[I].th, 0.3 * Math.max(0, -wO));
  W.pose(P.pelvis, h * 0.9, 14 * kneel + 2 * beat(0), sd * (4 * walk * wt - 9 * lazy * 0.6), sd * (-5 * wO - 4 * jig * wt));
  W.pose(P.chest, h, 24 * kneel - 3 * seek + 3 * walk + 8 * beat(0.04) - 6 * breath, sd * (-20 * seek + 12 * spot * (1 - kneel) - 7 * walk * wt - 9 * jig * wt + 8 * lazy), sd * (6 * wO + 5 * kneel + 4 * lazy - 7 * jig * wt));
  // ---- his head: over the wrong shoulder, then snapped round to her and (nearly) never off her; at the end after her, then up, eyes shut, proud
  const gp = F.toWorld(F.at('head')), L = W.look(em, gp, h, _dl), on = ramp(t, 0.66, 0.8) * (1 - 0.75 * ramp(t, 6.3, 6.6)) * (1 - 0.35 * bump(t, 2.3, 2.45, 2.6, 2.75)) * (1 - ramp(t, 6.75, 7)), nod = Math.sin(t * 13) * bump(t, 6.3, 6.42, 6.6, 6.78);
  W.pose(P.head, h, lerp(2 * seek, L.down * (0.5 + 0.2 * kneel), on) - 24 * kneel * 0.55 + 4 * beat(0.08) - 7 * breath, lerp(-sd * 46 * seek, L.yaw * 0.86, on) + 9 * nod, sd * (9 * seek - 8 * on * (1 - kneel) - 6 * lazy + 6 * jig * wt));
  const bob = W.plant(em, s, _df), HW = (x, y, z, o = new THREE.Vector3()) => { const c = Math.cos(h), n = Math.sin(h), X = _df.sway * 0.6 + x * kH, Zz = _df.shift; return em.L(X / kH * c + z * n + (1 - c) * X / kH, 0, Zz / kH - x * n + z * c, o).setY(fy + y); };      // (from the middle of him as he's turned; y in metres)
  // ---- his arms. Both out, palms up, looking for her; the one on her side down to her, swinging with the walk, up over her; the other one with it
  const hold = dRamp(t, 1.4, 1.62) * (1 - dRamp(t, 5.72, 5.9)), shy = r.parts.uArmL.def.a.y, Hf = _dh.hand, al = _dh.along, bk = _dh.back, swing = Math.sin((t - 1.9) * Math.PI / 0.36) * walk, tw = 2 * Math.PI * 2 * smooth((t - 3.36) / 1.02);
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const mine = S === I, d = mine ? 0.03 : 0, q = (k) => bump(t, 0.08 + d + k, 0.26 + d + k, 0.54 + k, 0.76 + k), aw = -swing * 0.9, jg = mine ? 0 : jig, bt = Math.sin((t - 4.46) * Math.PI / 0.32), tO = mine ? 0 : twirl;
    // (the hand on his heart at the end is the one on her side: it was in hers a moment ago)
    const f = 5 + 16 * q(0) + (mine ? 30 * kneel : 26 * kneel) + (mine ? 0 : aw * 20) + 42 * jg + 12 * bt * jg + 34 * tO + 8 * lazy * tO + (mine ? 26 : 34) * found, o = 9 + 14 * q(0.02) + 20 * tO + 12 * jg + (mine ? 16 : 22) * found, e = 14 + 66 * q(0.05) + (mine ? 0 : 52 * kneel + 36 * walk + 10 * aw + 62 * jg - 26 * bt * jg + 58 * tO - 14 * lazy * tO ) + (mine ? 44 : 60) * found;
    const l = W.armOn(em, S, sx, h, f, o, e, lerp(0.12, -0.4, q(0.05)) - 0.35 * tO + 0.1 * jg); const up = Math.min(1, q(0.07) + 0.8 * tO + 0.9 * Math.max(0, found));
    let A = [l.x, l.y + 0.12 * up, l.z], B = W.spin([sx * (1 - 0.7 * up), -0.95 * up, 0.12 * (1 - up)], h); shape(Hf[S], REST, up > 0.05 ? SCOOP : FIST, up > 0.05 ? up : 0.45 * jg);
    if (mine && hold + kneel > 0.001) {
      // where her hand is: down low to be taken; between them on the walk, swinging; up above her as she twirls, going round with her; between them again
      const low = [0.33, shy - 0.6 * kH, 0.24], mid = [0.31, shy - 0.62 * kH + 0.05 * Math.abs(swing) * kH, 0.05 + 0.2 * swing + 0.05 * beat(0.05)], high = [0.45 + 0.035 * Math.cos(tw), Math.min(shy - 0.1 * kH, 1.27), 0.13 + 0.045 * Math.sin(tw)], jd = [0.33, shy - 0.55 * kH + 0.05 * bt * kH, 0.12], kU = bump(t, 3.1, 3.42, 4.3, 4.58), kM = ramp(t, 1.62, 2.0), kJ = ramp(t, 4.3, 4.62), at = [0, 1, 2].map(i => lerp(lerp(lerp(low[i], mid[i], kM), jd[i], kJ), high[i], kU));
      const reach = Math.max(hold, kneel) * (1 - ramp(t, 5.72, 5.95)), Al = W.spin([sx * lerp(0.35, -0.1, kU), lerp(-0.55, 0.15, kU), lerp(0.75, 0.9, kU)], h), Bk = W.spin([sx * lerp(lerp(0.5, 0.95, kM), 0.25, kU), lerp(-0.75, 0.1, kM) + 0.8 * kU, 0.3 * kM - 0.1 * kU], h);
      W.reachTo(em, S, HW(sx * at[0], at[1], at[2]), DATE_FIST, Al, Bk, W.spin([sx * 0.75, -0.7, -0.35], h), reach, bob, h);
      A = [0, 1, 2].map(i => lerp(A[i], Al[i], reach)); B = [0, 1, 2].map(i => lerp(B[i], Bk[i], reach)); shape(Hf[S], Hf[S], FIST, 0.72 * hold * ramp(t, 1.5, 1.66)); }
    if (mine && heart > 0.001) { const hb = Math.max(0, heart), Al = W.spin([-sx * 0.85, 0.5, 0.1], h), Bk = W.spin([sx * 0.15, 0.1, 1], h), p = W.real(em, () => K.onBody(em, 'chest', sx * 0.045, 0.02, 0.17 + 0.008 * Math.sin(t * 9), new THREE.Vector3(), bob));
      W.reachTo(em, S, p, [0, -0.02, -0.09], Al, Bk, W.spin([sx * 0.8, -0.9, 0.1], h), Math.min(1, hb), bob, h); A = [0, 1, 2].map(i => lerp(A[i], Al[i], Math.min(1, hb))); B = [0, 1, 2].map(i => lerp(B[i], Bk[i], Math.min(1, hb))); shape(Hf[S], Hf[S], { thumb: 0.12, index: 0.14, middle: 0.14, ring: 0.16, pinky: 0.18 }, hb); }
    for (let i = 0; i < 3; i++) { al[S][i] = A[i]; bk[S][i] = B[i]; } }
  K.face(em, { brow: 0.7 * seek + 0.9 * bump(t, 0.68, 0.78, 1.0, 1.3) + 0.35 * twirl + 0.3 * jig, smile: 0.15 + 0.75 * ramp(t, 0.72, 0.9), jaw: 0.25 * seek + 0.6 * bump(t, 0.7, 0.8, 0.95, 1.15) + 0.35 * twirl * (0.6 + 0.4 * Math.sin(t * 9)) + 0.4 * jig * beat(0) + 0.2 * breath, blink: 0.8 * bump(t, 6.3, 6.4, 6.6, 6.78) + 0.7 * bump(t, 0.62, 0.66, 0.68, 0.74) });
  // ---- HER: hiding behind his legs, peeking out, running round to his side; tripping along beside him; twirling; the daft dance; running back to hide
  let gx, gz, gyaw, mode = 'hide', rise = 0; const cy = Math.cos(r.yaw), sy = Math.sin(r.yaw), pathDir = (pts, k) => { const a = pathAt(pts, Math.max(0, k - 0.02)), b = pathAt(pts, Math.min(1, k + 0.02)), dx = b[0] - a[0], dz = b[1] - a[1]; return Math.atan2(dx * cy + dz * sy, -dx * sy + dz * cy); };
  const [o0, o1] = DATE.out, [b0, b1] = DATE.back, IN = DATE_IN.map(p => [p[0] * sd, p[1]]), OFF = DATE_OFF.map(p => [p[0] * sd, p[1]]); OFF[0][1] = st.D * 0.25;
  if (t < 0.98) { gx = sd * (0.07 + 0.09 * dRamp(t, 0.26, 0.5)); gz = -0.3; gyaw = r.yaw + sd * 0.5 * dRamp(t, 0.3, 0.6); mode = 'peek'; }
  else if (t < 1.56) { const k = smooth((t - 0.98) / 0.58), p = pathAt(IN, k); gx = p[0]; gz = p[1]; gyaw = angLerp(pathDir(IN, k), r.yaw - sd * 0.5, dRamp(t, 1.36, 1.56)); mode = 'run'; }
  else if (t < b1) { const p = dateHer(st, t); gx = p[0]; gz = p[1]; mode = t > 3.3 && t < 4.42 ? 'spin' : 'walk'; gyaw = r.yaw - sd * 0.5 * (1 - dRamp(t, 1.62, 1.95)) - sd * tw + (t > 4.4 ? sd * 4 * Math.PI : 0) + (t > b0 ? 0.3 * Math.sin((t - b0) * Math.PI / 0.62) * jig : 0); }
  else if (t < 6.4) { const k = smooth((t - b1) / (6.4 - b1)), p = pathAt(OFF, k); gx = p[0]; gz = p[1]; gyaw = angLerp(angLerp(r.yaw, pathDir(OFF, k), dRamp(t, b1, b1 + 0.12)), r.yaw, dRamp(t, 6.24, 6.4)); mode = 'run'; }
  else { gx = sd * 0.16; gz = -0.3; gyaw = r.yaw + sd * 0.4 * dRamp(t, 6.4, 6.6); mode = 'peek2'; }
  const gmv = Math.max(bump(t, o0, o0 + 0.15, o1 - 0.1, o1 + 0.05), bump(t, b0, b0 + 0.12, b1 - 0.1, b1)), gL = dateFoot(st.G, 'L', t, [0, 0, 0, 0]), gR = dateFoot(st.G, 'R', t, [0, 0, 0, 0]), hop = Math.max(gL[3], gR[3]);
  em.L(gx, 0, gz, girl.position); if (mode === 'walk') rise = F.k * gmv * (-0.02 + 0.055 * hop); else if (mode === 'spin') rise = 0.03 * F.k * bump(t, 3.3, 3.45, 4.28, 4.42); girl.position.y = fy + rise; girl.rotation.set(0, gyaw, 0);
  if (mode === 'run') { F.reset(); F.walk(t * 2.7, 1.5); } else F.stand();
  if (mode === 'peek' || mode === 'peek2') { const pk = mode === 'peek' ? dRamp(t, 0.3, 0.56) * (1 - 0.8 * bump(t, 0.7, 0.76, 0.8, 0.88)) : dRamp(t, 6.44, 6.62); F.turn('spine', 0, 0, -0.36 * pk * sd); F.turn('chest', 0, 0, -0.32 * pk * sd); }      // (leaning out to peek: her feet stay put)
  if (mode === 'spin') { const u = bump(t, 3.3, 3.46, 4.26, 4.42), k2 = sd > 0 ? 'L' : 'R', x2 = sd; F.aim('thigh' + k2, [0.18 * x2 * u, -1, 0.75 * u]); F.aim('shin' + k2, [-0.3 * x2 * u, -1, -0.55 * u]); for (const S of ['L', 'R']) F.turn('foot' + S, 0.5 * u, 0, 0); F.aim('arm' + k2, [x2 * (0.1 + 0.75 * u), -1 + 0.75 * u, 0.12]); F.aim('fore' + k2, [x2 * (0.05 + 0.9 * u), -1 + 1.15 * u, 0.2]); girl.position.y = fy + Math.max(0, -Math.min(F.sole('L'), F.sole('R'))); }      // (on tiptoe, a knee up, her other arm out)
  if (mode === 'walk') { girl.updateMatrixWorld(true); F.turn('spine', 0, 0, 0.12 * Math.sin((t - b0) * Math.PI / 0.62) * jig); F.turn('chest', 0.05 * jig * hop, 0, 0.1 * Math.sin((t - b0) * Math.PI / 0.62) * jig);
    for (const [S, f, sx, fo] of [['L', gL, 1, gR], ['R', gR, -1, gL]]) {
      const as = THREE.MathUtils.clamp((fo[1] - gz) * 2.2, -0.6, 0.6) * gmv, bn = jig * (0.5 + 0.5 * Math.sin((t - 4.46) * Math.PI / 0.32));      // (the free arm swings against the other leg; bent and pumping in the dance)
      F.aim('arm' + S, [sx * (0.12 + 0.25 * jig), -Math.cos(as), Math.sin(as) + 0.3 * jig]); F.aim('fore' + S, [sx * (0.05 + 0.1 * jig), -Math.cos(as + 0.3) + 1.1 * bn, Math.sin(as + 0.3) + 0.8 * jig]);
      F.reachLeg(S, em.L(f[0], 0, f[1], _dv).setY(fy + F.J['foot' + S].y + 0.075 * F.k * f[3] + 0.018 * F.k * gmv), [0, 0, 1]);
      F.b['foot' + S].quaternion.copy(F.acc('foot' + S, _dq).invert()).multiply(_dq2.setFromAxisAngle(_dY, r.yaw + f[2] - gyaw)); if (gmv > 0) F.b['foot' + S].quaternion.multiply(_dq.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.45 * f[3] * gmv)); } }
  if (t > 0.35 && mode !== 'spin') F.lookAt(em.c.headPos(new THREE.Vector3()), mode === 'run' ? 0.45 : mode === 'walk' ? 0.62 : 0.8); F.done();
  // her hand in his, put there once his has moved this frame: the middle of her palm on the middle of his closed hand
  if (!em.warm && hold > 0.01) late(em, () => { if (!girl.parent) return; const gS = O, Fh = handFrame(em, I), G = _dG.set(...DATE_FIST).multiplyScalar(Fh.s).applyQuaternion(Fh.q).add(Fh.wr), sh0 = F.toWorld(F.at('arm' + gS));
    const lf = F.len.fore; F.len.fore = lf + F.len.hand * 0.4; F.reachArm(gS, sh0.clone().add(_dv.set(0, -0.36 * F.k, 0)).lerp(G, hold)); F.len.fore = lf; F.done(); });      // (her hand carries straight on from her forearm, so her palm's middle is the end of a forearm that much longer)
  em.at(t, 0.6, 'a', () => em.say(' DATE NIGHT ')); em.at(t, 3.2, 'b', () => em.say('BEST DATE I\'VE HAD ALL YEAR'));
  return { hand: Hf, along: al, back: bk, bob };
}

// ---------------------------------------------------------------- TOUCHDOWN (emotes.js spike), made again 31 December 2026
//   0.0  the ball weighed in his hand, a look at it, a look at you
//   0.45 up: the ball held high and wide, his other arm up with it, on his toes
//   0.85 the wind-up: a long step in, the ball back behind his head, his front arm out ahead of him
//   1.2  SPIKED: his whole body goes down after it, his arm right through and across him; 1.3 it kicks off the floor
//   1.55 up out of it with both fists: a roar
//   1.9  the dance: knees up, stamp, stamp, a finger in the air over each one, his shoulders rolling
//   3.95 a big stamp out wide and both arms flexed, held, nodding; and back to how he was
const _sh = hands(), _sf = feet(), _s3 = new THREE.Vector3(), ONE = { thumb: 0.85, index: 0, middle: 0.95, ring: 1, pinky: 1 }, BALLH = { thumb: 0.22, index: 0.3, middle: 0.33, ring: 0.37, pinky: 0.42 };
export function spike(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, s = W.stood(em), GO = 1.2, ball = em.prop('nfl', nflBall);
  let st = em.hst; if (!st || st.id !== 'spike' || t < st.t || st.marks !== em.marks) st = em.hst = { id: 'spike', marks: em.marks, sc: ballRoom(em.c.room, r.root.x, r.root.z, r.yaw), rel: null, relQ: null };
  st.t = t; const B0 = 1.9, B = 0.4, b = (i) => B0 + i * B, F = Math.min(1, st.sc * 1.4) * kH;      // (F: how far in he steps, less where there's less room)
  const L = [[0.84, 1.08, 0, 0.3 * F, 0, 0.12], [b(1) - 0.02, b(1) + 0.3, 0.05, 0.2 * F, 0, 0.24], [b(3) - 0.02, b(3) + 0.3, 0.05, 0.12 * F, 0, 0.24], [3.84, 4.08, 0, 0.08 * F, 0, 0.2, 1.5], [4.6, 4.84, 0, 0, 0]];
  const R = [[0.4, 0.62, 0, -0.03 * F, 0, 0.05], [1.44, 1.66, 0, 0.26 * F, 0, 0.08], [b(0) - 0.02, b(0) + 0.3, -0.05, 0.22 * F, 0, 0.24], [b(2) - 0.02, b(2) + 0.3, -0.05, 0.16 * F, 0, 0.24], [b(4) - 0.02, b(4) + 0.3, -0.03, 0.08 * F, 0, 0.24, 1.15], [4.38, 4.6, 0, 0, 0]];
  const wt = W.steps(_sf, s, t, L, R, kH), show = bump(t, 0.02, 0.3, 0.42, 0.62), up = spring(t, 0.44, 13, 0.66) * (1 - ramp(t, 0.84, 1.02)), wind = ramp(t, 0.82, 1.1) * (1 - ramp(t, GO - 0.04, GO + 0.08)), slam = ramp(t, GO - 0.06, GO + 0.1) * (1 - ramp(t, 1.42, 1.72)), roar = spring(t, 1.5, 13, 0.6) * (1 - ramp(t, 1.8, 1.98)), dance = bump(t, 1.82, 2.0, 3.72, 3.9), flex = spring(t, 3.98, 14, 0.58) * (1 - ramp(t, 4.5, 4.86));
  const ph = (d) => Math.sin((t - d - B0) / B * Math.PI), hit = (d) => { const x = ((t - d - B0) / B) % 1; return dance * bump(((x % 1) + 1) % 1, 0.62, 0.8, 0.86, 1.0); }, y = ph(0) * dance, nod = Math.sin((t - 4.05) * 15) * bump(t, 4.1, 4.2, 4.42, 4.55);      // (y: + the right knee's up, his weight's on his left)
  W.over(_sf, s, Math.max(-1, Math.min(1, wt - 0.55 * show - 0.3 * up)), 1.05); _sf.shift += kH * (-0.1 * wind + 0.07 * slam);
  _sf.bob = kH * (0.012 + 0.05 * up - 0.03 * show - 0.05 * bump(t, 0.36, 0.46, 0.48, 0.58) + 0.03 * wind - 0.2 * slam - 0.02 * roar - 0.045 * dance * (1 - Math.abs(y)) - 0.05 * hit(0) - 0.09 * flex);
  _sf.L.th = Math.max(_sf.L.th, 0.5 * up); _sf.R.th = Math.max(_sf.R.th, 0.5 * up, 0.55 * bump(t, 1.0, 1.14, 1.3, 1.46), 0.3 * show * 0);
  W.pose(P.pelvis, 0, 16 * slam - 6 * wind - 3 * up + 4 * hit(0), -16 * wind + 14 * slam + 6 * y, -5 * wt + 5 * show + 3 * y);
  W.pose(P.chest, 0, 4 * show - 7 * up - 17 * wind + 46 * slam - 11 * roar + 5 * dance + 7 * hit(0.03) - 9 * flex, -8 * show - 27 * wind + 34 * slam - 14 * y, 6 * wt - 5 * show - 10 * y);
  W.pose(P.head, 0, 17 * show * (1 - bump(t, 0.24, 0.32, 0.4, 0.5)) - 15 * up - 4 * wind + 22 * slam - 16 * roar + 9 * hit(0.06) - 8 * flex + 9 * nod, -22 * show * (1 - ramp(t, 0.24, 0.34)) - 8 * wind + 12 * slam - 8 * y, -4 * show + 8 * y + 5 * flex);
  const bob = W.plant(em, s, _sf), bi = Math.floor((t - B0) / B), inD = dance > 0.5;
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const a = S === 'R', pumpU = (0.5 + 0.5 * (a ? 1 : -1) * ph(0.03)) * dance, pumpE = (0.5 + 0.5 * (a ? 1 : -1) * ph(0.07)) * dance;
    // (the ball weighed low in front of him; both arms up and wide; back over his shoulder, the other out ahead; down through it; fists; the dance; the flex)
    W.armOn(em, S, sx, 0, 8 + (a ? 34 : 8) * show, 9 + (a ? 7 : 5) * show, 16 + (a ? 62 + 6 * Math.sin(t * 13) * bump(t, 0.1, 0.2, 0.3, 0.42) : 40) * show, a ? -0.1 * show : 0.15 * show);
    W.armTo(em, S, sx, 0, [0.72, 0.62, 0.16], [a ? 0.3 : 0.36, 0.95, 0.24], Math.max(0, up));
    if (a) { W.armTo(em, S, sx, 0, [0.62, 0.42, -0.5], [-0.1, 0.5, -0.82], wind); W.armTo(em, S, sx, 0, [-0.15, -0.62, 0.72], [-0.52, -0.8, 0.28], slam); } else { W.armTo(em, S, sx, 0, [0.25, 0.12, 0.95], [-0.1, 0.32, 0.92], wind); W.armTo(em, S, sx, 0, [0.62, -0.5, -0.55], [0.5, -0.3, -0.3 + 0.8 * slam], slam); }
    W.armTo(em, S, sx, 0, [0.56, -0.6, 0.35], [-0.25, 0.42, 0.85], Math.max(0, roar));
    if (dance > 0) { W.armTo(em, S, sx, 0, [lerp(0.5, 0.6, pumpU), lerp(-0.76, 0.52, pumpU), lerp(-0.05, 0.42, pumpU)], [lerp(0.02, 0.22, pumpE), lerp(0.1, 1, pumpE), lerp(0.9, 0.3, pumpE)], dance); }
    W.armTo(em, S, sx, 0, [0.95, 0.16, 0.16], [-0.12, 1, 0.12 + 0.05 * nod], Math.max(0, Math.min(1, flex)));
    const l = W.fore(em, S), hi = Math.max(0, l.y); W.hand(_sh, S, [l.x, l.y, l.z], [sx * (1 - 0.75 * hi), 0.08, 0.1 + 0.8 * hi]);
    const fist = Math.max(roar, flex, slam * (a ? 0.3 : 0.7)), H = _sh.hand[S]; shape(H, REST, SCOOP, up); if (a && t < GO) Object.assign(H, BALLH); else shape(H, H, FIST, Math.min(1, fist)); if (inD) shape(H, H, ONE, dance); }
  // (the ball on his palm: weighed, then held up to you, then behind his ear)
  if (t < GO) { const k = Math.max(up, 0), l = W.fore(em, 'R'); W.hand(_sh, 'R', [l.x - 0.05, l.y + 0.35 * show, l.z], [-0.55 * (1 - wind) - 0.1 * k, -0.7 * show - 0.15 * k - 0.2 * wind, -0.5 * k - 0.55 * wind - 0.1]); }
  if (t < GO) hold(em, ball, 'R', BALL_HOLD.at, BALL_HOLD.rot, (p) => { if (st.rel) { st.rel.copy(p.position); st.relQ.copy(p.quaternion); } else { st.rel = p.position.clone(); st.relQ = p.quaternion.clone(); } });
  else { release(ball); ballFlight(ball, t - GO, (x, z) => em.L(x * st.sc, 0, z * st.sc), st.rel, st.relQ, floorY(em)); }
  K.face(em, { brow: 0.4 * show - 0.7 * wind - 0.6 * slam + 0.3 * dance - 0.35 * Math.max(0, roar), jaw: 0.5 * up + 0.3 * slam + 1.5 * Math.max(0, Math.min(1, roar)) + 0.3 * dance + 0.35 * hit(0) + 0.5 * flex, smile: 0.4 * show + 0.6 * up + 0.7 * dance + 0.5 * flex, blink: 0.5 * slam });
  em.at(t, 1.25, 's', () => em.say(' TOUCHDOWN!', null, 'cheer')); void bi;
  return { hand: _sh.hand, along: _sh.along, back: _sh.back, bob };
}

// ---------------------------------------------------------------- SWIPE RIGHT (2.31.346, remade for the owner's anatomy brief; how he moves made again 31 December 2026)
// Swiping on a dating app, as anyone does it: the phone held in his right hand (the back on his fingers, gripped round its sides: js/grips.js 'phoneb', its screen turned to his eyes),
// and his right THUMB swiping each card off to the right (swung across the screen at its root: anatomy.js thumbOn). He's in every one of them with his whole body:
//   0.0  up it comes, his weight dropped on to one hip, his other hand at his chin
//   0.55 four yeses, 0.6 s each: a lean in and a nod; over on to the other hip; back with a hand on his heart; a step and a wiggle
//   2.95 it buzzes: IT'S A MATCH. He jumps back from it, a hand to his head
//   3.4  the phone's shoved at you, his fist goes: one knee up, then the other
//   4.55 kept close to his chest, a look down at it, and away
const _sw = new THREE.Vector3(), _sw2 = new THREE.Vector3(), _wh = hands(), _wf = feet(), PHONEB = { thumb: 0.2, index: 0.28, middle: 0.32, ring: 0.36, pinky: 0.4 };
const lerpN = (a, b, k) => a + (b - a) * k, rampN = (t, a, b) => smooth((t - a) / (b - a));
export function swipe(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm, fy = floorY(em), s = W.stood(em), T0 = 0.55, CY = 0.6, TM = T0 + 4 * CY;      // (TM: the match)
  const out = rampN(t, 0.05, 0.5) * (1 - rampN(t, 4.62, 4.95)), n = Math.max(0, Math.min(3, Math.floor((t - T0) / CY))), cyc = t < T0 ? 0 : t >= TM ? 1 : ((t - T0) / CY) % 1;
  const land = rampN(cyc, 0.0, 0.12), k = t < T0 ? 0 : smooth((cyc - 0.12) / 0.43), lift = rampN(cyc, 0.55, 0.68) * (1 - rampN(cyc, 0.88, 1));
  const show = smooth((t - TM - 0.42) / 0.3) * (1 - rampN(t, 4.2, 4.5)), buzz = t > TM && t < TM + 0.3 ? Math.sin(t * 95) * (1 - (t - TM) / 0.3) : 0, ph = em.prop('phone', harryPhone);
  const at = (i) => T0 + i * CY, on = (i, a = -0.08, b = 0.62) => bump(t, at(i) + a, at(i) + a + 0.2, at(i) + b - 0.2, at(i) + b), flick = (d) => { let v = 0; for (let i = 0; i < 4; i++) v += bump(t - d, at(i) + 0.08, at(i) + 0.22, at(i) + 0.26, at(i) + 0.44); return v; }, yes = (d) => { let v = 0; for (let i = 0; i < 4; i++) v += Math.sin(Math.PI * Math.min(1, Math.max(0, (t - d - at(i) - 0.26) / 0.3))); return v; };
  const settle = bump(t, 0.02, 0.28, 0.5, 0.62), jump = spring(t, TM + 0.02, 15, 0.6) * (1 - ramp(t, TM + 0.4, TM + 0.7)), pump = (d) => bump(t - d, 3.5, 3.62, 3.66, 3.8) + bump(t - d, 3.84, 3.96, 4.0, 4.16), snug = bump(t, 4.22, 4.46, 4.6, 4.86);
  // ---- a hip dropped, then the other, a foot with each; a jump back at the match, a step in to shove it at you, a knee up with each pump of his fist
  const L = [[0.98, 1.2, 0.03, 0.03, 0, 0.06], [2.22, 2.44, 0.05, 0.03, 0, 0.07], [2.98, 3.14, 0, -0.14, 0, 0.1, 1.15], [3.46, 3.78, 0.02, 0.02, 0, 0.2], [4.3, 4.52, 0, 0, 0, 0.05]], R = [[0.1, 0.32, -0.02, 0, 0, 0.05, 1.12], [1.6, 1.82, -0.02, -0.03, 0, 0.06, 1.12], [2.46, 2.66, 0.03, 0.03, 0, 0.06, 1.1], [3.06, 3.24, 0, -0.14, 0, 0.09, 1.15], [3.3, 3.46, 0, 0.06, 0, 0.07], [3.82, 4.14, -0.02, 0.02, 0, 0.2], [4.54, 4.76, 0, 0, 0, 0.05]].map(q => [q[0], q[1], q[2] * kH, q[3] * kH, ...q.slice(4)]);
  const hip = -0.8 * settle - 0.75 * on(0) + 0.8 * on(1) - 0.75 * on(2) + 0.7 * on(3), wig = Math.sin((t - at(3)) * 21) * bump(t, at(3) + 0.2, at(3) + 0.3, at(3) + 0.5, at(3) + 0.62), wt = Math.max(-1, Math.min(1, W.steps(_wf, s, t, L.map(q => [q[0], q[1], q[2] * kH, q[3] * kH, ...q.slice(4)]), R, kH) * 0.8 + hip + 0.3 * wig - 0.45 * snug));
  W.over(_wf, s, wt, 1.05); _wf.shift += kH * (0.03 * on(0) - 0.035 * on(2) - 0.03 * jump + 0.05 * show); _wf.bob = kH * (0.012 - 0.012 * Math.abs(hip) - 0.018 * yes(0) - 0.05 * jump - 0.03 * (1 - Math.min(1, pump(0))) * bump(t, 3.4, 3.5, 4.1, 4.24) + 0.02 * pump(0) - 0.02 * snug);
  _wf.L.th = Math.max(_wf.L.th, 0.34 * Math.max(0, -wt)); _wf.R.th = Math.max(_wf.R.th, 0.34 * Math.max(0, wt));
  const lean = 7 * on(0) - 9 * on(2) - 13 * jump + 6 * show + 5 * snug, twist = 6 * flick(0.02) - 8 * on(1) + 9 * on(3) - 14 * show;
  W.pose(P.pelvis, 0, 0.35 * lean, 0.4 * twist + 7 * wig, -6 * wt); W.pose(P.chest, 0, 5 * out * (1 - show) + lean + 3 * yes(0.03), twist - 6 * wig + 12 * pump(0.03), 7 * wt + 4 * wig - 5 * pump(0.03));
  const peek = bump(t, at(1) + 0.38, at(1) + 0.5, at(1) + 0.62, at(1) + 0.74);      // (a look up at you: did you see that?)
  W.pose(P.head, 0, (21 + 5 * on(0) - 6 * on(2)) * out * (1 - show) * (1 - 0.8 * peek) * (1 - 0.5 * jump) + 9 * yes(0.05) - 9 * jump - 5 * show + 5 * snug, -10 * out * (1 - show) + 12 * peek + 6 * show, -5 * hip + 10 * on(2) + 5 * show - 6 * snug);
  const bob = W.plant(em, s, _wf), sway = _wf.sway / kH, sf = _wf.shift / kH, A = _wh;
  // the phone: from his side up to in front of his chest, screen to his eyes, flicked a little with each; at the match shoved out at you; then in against his chest
  const px = lerpN(-0.26, -0.1, out) - 0.1 * show + 0.03 * flick(0) + 0.05 * snug, py = lerpN(0.86, 1.17, out) + 0.14 * show + 0.03 * on(2) - 0.02 * on(0) + 0.05 * jump + 0.004 * buzz, pz = lerpN(0.08, 0.27, out) + 0.2 * show - 0.06 * on(0) * 0.5 - 0.04 * snug + 0.05 * jump, pt = em.L(px + sway, 0, pz + sf, _sw).setY(fy + (py + (_wf.bob / kH)) * kH);
  W.armOn(em, 'R', -1, 0, 6, 9, 16, 0.1); if (!warm) { const f = W.real(em, () => 0); void f; commonReach(em, 'R', pt, 0.075 * kH, out, [0.6 + 0.3 * show, 0.9 - 0.3 * show], bob); }
  // his left: at his chin, thinking; down on his hip; flat on his heart; a little fist already; up on his head at the match; then pumped
  const chin = Math.max(settle * ramp(t, 0.06, 0.2), on(0, -0.12, 0.58)), hipH = on(1, 0.0, 0.7), hrt = on(2, 0.02, 0.66), lit = on(3, 0.04, 0.6), scalp = bump(t, TM + 0.06, TM + 0.22, TM + 0.44, TM + 0.6), p1 = bump(t, 3.36, 3.5, 4.1, 4.3);
  { const l = W.armOn(em, 'L', 1, 0, 8 + 10 * out, 10, 22 + 14 * out, 0.12); A.along.L[0] = l.x; A.along.L[1] = l.y; A.along.L[2] = l.z; put(A.back.L, 1, 0.05, 0.05); shape(A.hand.L, REST, SCOOP, 0); }
  const go = (kk, p, at2, al, bk, pole, h0) => { if (kk <= 0.001) return; if (!warm) W.reachTo(em, 'L', p, at2, al, bk, pole, kk, bob); W.hand(A, 'L', al, bk, kk); shape(A.hand.L, A.hand.L, h0, kk); };
  if (!warm) {
    go(chin, W.real(em, () => K.onHead(em, 0.012, -0.135, 0.115, new THREE.Vector3(), bob)), [0, -0.02, -0.1], [-0.55, 0.72, 0.1], [0.35, -0.1, 1], [0.7, -0.9, 0.35], { thumb: 0.15, index: 0.25, middle: 0.7, ring: 0.8, pinky: 0.85 });
    go(hipH, em.L(0.185 + sway, 0, 0.03 + sf, _sw2).setY(r.parts.uLegL.def.a.y + fy + 0.13 * kH), [0, -0.015, -0.05], [-0.35, -0.35, 0.85], [0.75, 0.35, 0.3], [1, -0.05, -0.35], SCOOP);
    go(hrt, W.real(em, () => K.onBody(em, 'chest', 0.055, 0.03, 0.17, new THREE.Vector3(), bob)), [0, -0.02, -0.09], [-0.85, 0.42, 0.12], [0.15, 0.1, 1], [0.8, -0.8, 0.1], { thumb: 0.12, index: 0.12, middle: 0.13, ring: 0.15, pinky: 0.17 });
    go(scalp, W.real(em, () => K.onHead(em, 0.075, 0.125, 0.0, new THREE.Vector3(), bob)), [0, -0.02, -0.09], [-0.8, 0.5, -0.25], [0.45, 0.85, 0.1], [0.95, 0.1, 0.3], SCOOP); }
  W.armTo(em, 'L', 1, 0, [0.42, -0.82, 0.3 - 0.35 * yes(0)], [-0.12, 0.35 - 0.3 * yes(0.02), 0.92], lit); W.armTo(em, 'L', 1, 0, [0.5, -0.62 + 0.4 * pump(0.02), 0.42 - 0.2 * pump(0.02)], [-0.05, 0.72 + 0.28 * pump(0.05), 0.66 - 0.55 * pump(0.05)], p1);
  { const kf = Math.max(lit, p1), l = W.fore(em, 'L'); W.hand(A, 'L', [l.x, l.y, l.z], [0.45, 0, 0.85], kf); shape(A.hand.L, A.hand.L, FIST, kf); }
  if (!warm) {
    const eyes = em.c.headPos(new THREE.Vector3()), you = em.L(-0.2, 0, 1.6, new THREE.Vector3()).setY(fy + 1.5 * kH);
    gripHold(em, 'R', ph, 'phoneb', { key: 'phoneb#harry', aim: { at: eyes.lerp(you, show), axis: '+z', up: '+y' } });
    // his thumb: down on the card's left, across to the right with it, lifted off, back for the next; off the screen at
    // the match (a point on the phone's own screen, +z out of it, x to its right: harryPhone)
    const th = (t > T0 && t < TM ? 1 : 0) * land * (1 - lift), sw = em._swAt || (em._swAt = new THREE.Vector3());
    sw.set(lerpN(-0.016, 0.022, k), -0.02 + 0.006 * k, PH.d / 2 + 0.004 + 0.018 * (1 - th));
    thumbOn(r, 'lArmR', sw, out * (1 - show));
    if (!em._swOff) { em._swOff = true; em.onStop(() => { thumbOn(r, 'lArmR', null); em._swOff = false; }); }
  }
  phonePose(ph, n, k, rampN(t, TM - 0.05, TM + 0.2));
  K.face(em, { brow: 0.5 * on(0) + 0.4 * peek + 0.7 * on(2) + 1.4 * jump + 0.5 * show, smile: 0.15 + 0.35 * yes(0) + 0.75 * rampN(t, TM + 0.3, TM + 0.5), jaw: 0.3 * yes(0) + 1.3 * Math.max(0, Math.min(1, jump)) + 0.6 * pump(0) + 0.15 * show, blink: 0.15 * on(0) + 0.5 * snug });
  // a heart off the phone with every swipe; a burst of them at the match
  const pp = ph.getWorldPosition(new THREE.Vector3()), hp = em.prop('swh', heartSprite), u = Math.max(0, Math.min(1, (cyc - 0.5) / 0.5));
  hp.visible = t > T0 && t < TM && u > 0; hp.position.copy(pp).add(_sw.set(0.03 * kH, (0.06 + 0.32 * u) * kH, 0)); hp.scale.setScalar((0.05 + 0.03 * u) * kH); hp.material.opacity = 1 - u * u;
  for (let i = 0; i < 5; i++) { const h = em.prop('swm' + i, heartSprite), v = Math.max(0, Math.min(1, (t - TM - 0.1 - i * 0.08) / 0.9));
    h.visible = v > 0 && v < 1; h.position.copy(pp).add(_sw.set(Math.sin(i * 2.4) * 0.3 * v * kH, (0.08 + 0.55 * v) * kH, Math.cos(i * 1.7) * 0.12 * v * kH));
    h.scale.setScalar((0.06 + 0.04 * v) * kH); h.material.opacity = 1 - v * v; }
  if (t > T0 && t < TM) em.at(t, T0 + n * CY + 0.5, 'y' + n, () => em.say(['YES! ', 'YES.', 'OBVIOUSLY YES', 'YES YES YES'][n], null, 'ding'));
  em.at(t, TM + 0.05, 'm', () => em.say('IT\'S A MATCH!', null, 'cheer'));
  return { hand: { L: A.hand.L }, along: { L: A.along.L }, back: { L: A.back.L }, bob };
}
const put = (a, x, y, z) => { a[0] = x; a[1] = y; a[2] = z; return a; };

// ---------------------------------------------------------------- HARRY'S VAN: what Harry does about it (emotes.js van: the van, the kids and the road are all there), 31 December 2026
//   0.0  he hears it: up on his toes, a hand over his eyes, looking out for it
//   0.75 there it is: come on, come on, waved in with a big arm; 1.45 WHOA, palm up, that'll do
//   1.9  round to the kids: go on, in you get. One sweep of his arm for each of them, and each one counted on the fingers of his other hand
//   5.7  a lean in to look: all five, held up; a nod; 6.6 clear of the door, and he jumps as it slams
//   7.2  waved off, up on his toes, his whole arm going, a step after it
//   8.15 gone. The biggest breath out he's ever had: shoulders down, the back of his hand across his forehead
// o: { av: which way the van is from the way he faces (radians), got: when each of them's in, slam, away }
const _vh = hands(), _vf = feet(), FIVE = [FIST, ONE, { ...ONE, middle: 0 }, { ...ONE, middle: 0, ring: 0.05 }, { thumb: 0.85, index: 0, middle: 0, ring: 0.02, pinky: 0.05 }, { thumb: 0, index: 0, middle: 0, ring: 0.02, pinky: 0.05 }];
export function vanHim(em, t, o) {
  const r = em.c.rag, P = r.pose, kH = em.kH, fy = floorY(em), s = W.stood(em), A = _vh, sg = o.av >= 0 ? 1 : -1, N = sg > 0 ? 'L' : 'R', O = sg > 0 ? 'R' : 'L', far = Math.abs(o.av), H = Math.min(far, 1.35) * 0.62, got = o.got;      // (N: the arm on the van's side; H: how far round he turns to it)
  // each of them: he sees them off (a sweep of the arm), and counts them in
  const send = (d) => { let v = 0; for (const g of got) v += bump(t - d, g - 0.66, g - 0.44, g - 0.36, g - 0.06); return Math.min(1, v); }, tick = (d) => { let v = 0; for (const g of got) v += bump(t - d, g - 0.05, g + 0.05, g + 0.08, g + 0.26); return Math.min(1, v); }, cnt = got.filter(g => t > g - 0.02).length, last = got[4];
  const hear = bump(t, 0.02, 0.24, 0.66, 0.86), scan = Math.sin((t - 0.2) * 7) * hear, wave1 = bump(t, 0.74, 0.92, 1.3, 1.44), whoa = spring(t, 1.4, 15, 0.6) * (1 - ramp(t, 1.72, 1.95)), herd = bump(t, 1.84, 2.1, last - 0.05, last + 0.2), peer = bump(t, last + 0.12, last + 0.36, last + 0.7, last + 0.92), jolt = bump(t, o.slam - 0.02, o.slam + 0.05, o.slam + 0.09, o.slam + 0.3), bye = bump(t, 7.16, 7.4, 8.0, 8.22), phew = bump(t, 8.12, 8.36, 8.62, 8.94), h = sg * H * (bump(t, 0.12, 0.5, 8.24, 8.7) - 0.25 * herd * (1 - send(0)) + 0.12 * peer);
  // ---- his feet: round to it, a step in, a step with every other kid, a step back from the door, a step after the van, home
  const st = (a, b, x, z, k, up, w) => [a, b, x * kH, z * kH, sg * H * k, up, w], nr = [st(0.16, 0.42, 0.02 * sg, 0.02, 0.85, 0.07), st(1.4, 1.58, 0.04 * sg, 0.02, 1, 0.08, 1.2), st(last + 0.14, last + 0.4, 0.09 * sg, 0.04, 1, 0.08, 1.25), st(6.72, 6.94, 0, -0.02, 1, 0.08), st(7.2, 7.44, 0.1 * sg, 0.05, 1, 0.08, 1.15), st(8.3, 8.54, 0, 0, 0, 0.06)], fr = [st(0.44, 0.68, 0.02 * sg, 0, 0.9, 0.07), st(1.86, 2.08, 0, 0, 0.7, 0.07, 1.15), st(last - 0.02 - 0.7, last - 0.5, 0.02 * sg, 0.02, 0.8, 0.06, 1.1), st(6.5, 6.7, 0, -0.02, 0.9, 0.07, 1.1), st(7.5, 7.72, 0.08 * sg, 0.04, 1, 0.07), st(8.56, 8.8, 0, 0, 0, 0.06)];
  if (got[2] - 0.5 > 2.3) { nr.splice(2, 0, st(got[2] - 0.62, got[2] - 0.4, 0.05 * sg, 0.02, 0.9, 0.06, 1.15)); fr.splice(2, 0, st(got[1] - 0.6, got[1] - 0.38, 0.01 * sg, 0.02, 0.8, 0.06, 1.15)); }
  const wv = Math.sin((t - 7.3) * 11), ws = W.steps(_vf, s, t, sg > 0 ? nr : fr, sg > 0 ? fr : nr, kH) * sg, wt = Math.max(-1, Math.min(1, 0.9 * ws + 0.3 * scan - 0.45 * wave1 * Math.sin((t - 0.8) * 10.5) - 0.55 * whoa + 0.75 * send(0) * herd - 0.55 * tick(0) * herd + 0.5 * peer - 0.6 * jolt + 0.45 * bye * wv - 0.5 * phew));      // (+: over towards the van)
  W.over(_vf, s, wt * sg, 1.05); _vf.shift += kH * (0.03 * peer - 0.05 * whoa - 0.05 * jolt); _vf.bob = kH * (0.012 + 0.045 * hear - 0.035 * whoa - 0.03 * send(0) * herd - 0.05 * peer - 0.05 * jolt + 0.045 * bye * (0.6 + 0.4 * wv) - 0.055 * phew - 0.01 * Math.abs(wt));
  _vf.L.th = Math.max(_vf.L.th, 0.45 * hear, 0.4 * bye); _vf.R.th = Math.max(_vf.R.th, 0.45 * hear, 0.4 * bye); { const q = _vf[wt > 0 ? O : N]; q.th = Math.max(q.th, 0.3 * Math.abs(wt)); }
  W.pose(P.pelvis, h * 0.85, 3 * send(0) + 6 * peer - 4 * whoa + 4 * phew, sg * (5 * send(0) - 4 * tick(0)), -5 * wt * sg);
  W.pose(P.chest, h, -5 * hear - 6 * whoa + 9 * send(0.03) * herd + 13 * peer - 9 * jolt - 5 * bye + 17 * phew, sg * (12 * send(0.03) - 9 * tick(0.02) + 7 * scan - 12 * whoa - 8 * wave1 * Math.sin((t - 0.85) * 10.5) + 6 * bye * wv), sg * (6 * wt + 6 * peer - 5 * bye * wv));
  // ---- his head: on the van; on each of them as they go, then on his own fingers; a look at you with it all done
  const hy = Math.min(68, (far - H) * 57.3 * 0.75), kid = herd * (1 - tick(0.02)), end = ramp(t, 8.3, 8.6);
  W.pose(P.head, h, -3 * hear + 16 * send(0) * herd + 11 * tick(0) * herd + 5 * peer - 12 * jolt + 10 * phew * (1 - bump(t, 8.2, 8.34, 8.4, 8.52) * 2.2) + 7 * Math.sin(t * 12) * bump(t, last + 0.4, last + 0.5, last + 0.72, last + 0.84), sg * (hy * (1 - herd * 0.45) * (1 - end) * (1 - 1.1 * tick(0) * herd) - 14 * kid * (1 - send(0.02)) + 12 * scan - 16 * tick(0) * herd), sg * (5 * scan + 6 * peer + 5 * tick(0) * herd - 5 * phew));
  const bob = W.plant(em, s, _vf), aw = Math.min(far, 1.9) - Math.abs(h) * (o.av >= 0 === h >= 0 ? 1 : -1), vx = Math.sin(aw), vz = Math.cos(aw), up = (y) => r.parts.uArmL.def.a.y + y * kH;
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const near = S === N, l0 = W.armOn(em, S, sx, h, 7 + 10 * herd + (near ? 0 : 10 * whoa), 10 + 5 * phew + (near ? 0 : 14 * jolt), 20 + 20 * herd + 30 * jolt + (near ? 0 : 30 * whoa + 25 * wave1), 0.1); put(A.along[S], l0.x, l0.y, l0.z); put(A.back[S], ...W.spin([sx, 0.05, 0.05], h)); shape(A.hand[S], REST, SCOOP, herd * 0.6);
    if (near) {
      // the arm on its side: come on, come on; WHOA; one long sweep towards the door for each; waving
      const cw = 0.5 + 0.5 * Math.sin((t - 0.8) * 10.5), sw = send(0.04), sE = send(0.09), sl = (sx * sg) * vx;      // (sl: how far out to his side the van is)
      W.armTo(em, S, sx, h, [0.45 * vz + sl, -0.1 + 0.25 * cw, 0.7 * vz + 0.25], [0.1 + sl * 0.4 * (1 - cw), 0.25 + 0.75 * cw, (0.75 - 0.75 * cw) * Math.max(0.35, vz) - 0.1 * cw], wave1); W.armTo(em, S, sx, h, [sl + 0.25, 0.02, vz + 0.12], [sl * 0.7, 0.42, vz * 0.8 + 0.1], Math.max(0, whoa));
      W.armTo(em, S, sx, h, [lerp(0.35, sl + 0.25, sw), lerp(-0.9, -0.32, sw), lerp(-0.2, Math.max(0.1, vz), sw)], [lerp(0.1, sl, sE), lerp(-0.45, -0.02, sE), lerp(0.8, Math.max(0.12, vz), sE)], herd); W.armTo(em, S, sx, h, [sl + 0.3, -0.55, vz * 0.6 + 0.2], [sl * 0.3, 0.3, 0.8], peer * 0.8);
      W.armTo(em, S, sx, h, [0.62 + 0.18 * sl, 0.62, 0.35 * vz + 0.1], [0.1 + 0.42 * Math.sin((t - 7.36) * 11), 1, 0.12], bye);
      const l = W.fore(em, S), pal = Math.max(wave1, whoa, bye), Bk = W.spin([-sl * 0.8, 0.12, -vz], h); W.hand(A, S, [l.x, l.y + 0.35 * whoa, l.z], [-Bk[0] * -1, Bk[1], Bk[2]], Math.min(1, pal)); W.hand(A, S, [l.x, l.y, l.z], W.spin([sx * 0.25, 0.7, -0.5 * vz], h), herd * (1 - pal)); shape(A.hand[S], A.hand[S], { thumb: 0.05, index: 0.04, middle: 0.04, ring: 0.05, pinky: 0.07 }, Math.max(pal, sw * herd)); if (wave1 > 0) shape(A.hand[S], A.hand[S], HOOKED, wave1 * cw * 0.7);
    } else {
      // the other: over his eyes; up in front of him, a finger for each of them; shown, all five; across his forehead
      const ck = Math.max(herd * ramp(t, got[0] - 0.4, got[0] - 0.12), bump(t, last - 0.1, last, last + 0.72, last + 0.95)), all = bump(t, last + 0.16, last + 0.34, last + 0.7, last + 0.92);
      W.armTo(em, S, sx, h, [0.6 + 0.12 * all, -0.78 + 0.2 * all, 0.42], [0.3 + 0.1 * all, 0.72 + 0.1 * tick(0.02), 0.6 - 0.16 * tick(0.02)], ck);
      { const l = W.fore(em, S); W.hand(A, S, [l.x, l.y, l.z], W.spin([sx * 0.25, 0, -1], h * 0.4), ck); const k = got.length ? ramp(t, (got[Math.max(0, cnt - 1)] || 0) - 0.02, (got[Math.max(0, cnt - 1)] || 0) + 0.08) : 0; shape(A.hand[S], A.hand[S], shape(FQ, FIVE[Math.max(0, cnt - 1)], FIVE[cnt], cnt ? k : 0), ck); }
      const brow = Math.max(hear, phew * ramp(t, 8.12, 8.3)); if (brow > 0.001 && !em.warm) { const x = lerp(sx * 0.055, -sx * 0.02, ramp(t, 8.34, 8.6)), p = W.real(em, () => K.onHead(em, hear > phew ? sx * 0.05 : x + sx * 0.03, 0.072, hear > phew ? 0.135 : 0.118, new THREE.Vector3(), bob)), al = W.spin([-sx * 0.93, 0.2, 0.2], h), bk = W.spin(hear > phew ? [sx * 0.05, 1, 0.12] : [0.1 * sx, 0.35, 1], h);
        W.reachTo(em, S, p, hear > phew ? [0, -0.01, -0.13] : [0, 0.016, -0.05], al, hear > phew ? bk : W.spin([0.1 * sx, 0.3, -1], h), W.spin([sx * 0.9, -0.35, 0.35], h), brow, bob, h); W.hand(A, S, al, hear > phew ? bk : W.spin([0.1 * sx, 0.3, -1], h), brow); shape(A.hand[S], A.hand[S], { thumb: 0.2, index: 0.06, middle: 0.05, ring: 0.06, pinky: 0.09 }, brow); }
    } }
  K.face(em, { brow: -0.35 * hear + 0.4 * wave1 + 0.7 * whoa + 0.3 * tick(0) + 0.9 * jolt + 0.5 * bye + 0.3 * phew, jaw: 0.35 * wave1 + 0.7 * Math.max(0, whoa) + 0.5 * send(0) * herd + 0.45 * tick(0) + 0.5 * jolt + 0.5 * bye + 0.7 * bump(t, 8.24, 8.36, 8.52, 8.7), smile: 0.25 + 0.3 * bye + 0.3 * peer, blink: 0.35 * hear + 0.9 * jolt * 0.6 + 0.85 * bump(t, 8.22, 8.34, 8.5, 8.66) });
  void up; void fy; return { hand: A.hand, along: A.along, back: A.back, bob };
}
const FQ = {}, HOOKED = { thumb: 0.35, index: 0.5, middle: 0.52, ring: 0.54, pinky: 0.56 };
