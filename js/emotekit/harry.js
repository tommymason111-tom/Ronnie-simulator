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
import { handFrame, late, floorY } from './kitc.js';
import { hold as gripHold } from './common.js';      // (a thing held in his own hand, the fingers fitted round it: js/grips.js)
import { thumbOn } from '../anatomy.js';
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
const heartsPrint = (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 26; i++) { const x = (i * 97) % w, y = 40 + ((i * 53) % (h - 80)); heartPath(g, x, y, 14 + (i % 3) * 4); g.fill(); } };
export const DAUGHTER = { kind: 'kid', h: 1.08, skin: 0xf3cfb3, hair: { style: 'bunches', color: 0x5a3418, tie: 0xff4f9a }, top: { color: 0xff9cc6, sleeves: 'short', print: heartsPrint, printKey: 'hearts', trim: 0xffffff },
  bottom: { color: 0xff7ab3, kind: 'skirt', tights: true }, socks: { color: 0xffffff }, shoes: { color: 0xff3f8e, sole: 0xffffff }, hands: 'grip', cheeks: 0xf6a2a8, eyes: 0x5a3a22 };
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

// ---------------------------------------------------------------- ON A DATE (emotes.js date)
// His date is his little girl, dressed up: she peeks out from behind his legs, runs round to his side and takes his
// hand, and they go for a slow stroll side by side, in step: a few steps out, a turn round together (facing each other
// halfway, swapping hands), and back to where they started, her looking up at him and him down at her, hearts floating
// up between them. Then she lets go and runs round behind him to hide again as he turns back round, a hand on his
// heart. Every foot stays where it lands (legs worked back from the feet: kitb.js legTo); his body really goes there
// and back (ragdoll shiftZ); her hand is put in his after his has moved each frame (kitc.js late), so they really hold.
// All of it from the emote's clock and where he stood: the same at any frame rate, and for everyone in a room.
// Planned as it starts: which side she walks on (his left, or his right if that's blocked) and how far (less, or on
// the spot, if anything's in the way or the floor isn't level).
// Times: [start, end, steps]. Distances in his own frame per 1.68m of body (x his left, z ahead).
export const DATE = { S: 0.5, D: 0.75, out: [1.8, 3.05, 3], turn: [3.05, 3.85, 3], back: [3.85, 5.1, 3], spin: [5.1, 5.6, 2], hold1: [1.45, 1.8, 3.1, 3.3], hold2: [3.55, 3.8, 5.0, 5.2] };
export const DATE_FIST = [0, -0.03, -0.075];      // (the middle of his closed hand, in the hand's frame: hers goes there)
const _dY = new THREE.Vector3(0, 1, 0), _dX = new THREE.Vector3(1, 0, 0), _dq = new THREE.Quaternion(), _dq2 = new THREE.Quaternion(), _dv = new THREE.Vector3(), _dv2 = new THREE.Vector3(), _dG = new THREE.Vector3();
// a limb's part turned round with him: its bone pointing where it points now, but twisted round by his turn (h), not
// left facing the way he started (a plain aim turns a bone the least way there: a leg pointing down would stay facing
// forwards with him turned round)
const _tq = new THREE.Quaternion(), _tv = new THREE.Vector3(), _tw = new THREE.Vector3();
function dTwist(r, name, h) { const d = r.parts[name].def.dir, v = _tv.copy(d).applyQuaternion(r.pose[name]).applyAxisAngle(_dY, -h).normalize(); r.pose[name].setFromUnitVectors(d, v).premultiply(_tq.setFromAxisAngle(_dY, h)); }
// a leg with its ankle exactly on `want` (world): legTo aims along the bone, and the ankle sits a little off it, so the
// miss is measured and taken off, twice
function dLeg(em, S, want, pole, bob, h) { const r = em.c.rag, ld = r.parts['lLeg' + S].def, tg = _tw.copy(want), knee = new THREE.Vector3();
  for (let it = 0; it < 3; it++) { K.legTo(em, S, tg, pole, bob, 1); dTwist(r, 'uLeg' + S, h); dTwist(r, 'lLeg' + S, h); if (it === 2) break;
    K.kneeFK(em, S, bob, knee); const ank = K.ankleRest(em, S).clone().sub(ld.a).applyQuaternion(_tq.setFromAxisAngle(_dY, r.yaw).multiply(r.pose['lLeg' + S])).add(knee);
    tg.add(_tv.copy(want).sub(ank)); } }
const dRamp = (t, a, b) => smooth((t - a) / (b - a)), dHold = (t, k) => dRamp(t, k[0], k[1]) * (1 - dRamp(t, k[2], k[3]));
// where he is ([x, z, his turn]) and where she is, while they walk
function dateHim(st, t) { const D = st.D, P = Math.PI * st.sd, [o0, o1] = DATE.out, [r0, r1] = DATE.turn, [b0, b1] = DATE.back, [s0, s1] = DATE.spin;
  if (t < r0) return [0, D * smooth((t - o0) / (o1 - o0)), 0];
  if (t < b0) return [0, D, P * smooth((t - r0) / (r1 - r0))];
  if (t < s0) return [0, D * (1 - smooth((t - b0) / (b1 - b0))), P];
  return [0, 0, P * (1 + smooth((t - s0) / (s1 - s0)))]; }
function dateHer(st, t) { const D = st.D, x = st.sd * st.S, [o0, o1] = DATE.out, [r0, r1] = DATE.turn, [b0, b1] = DATE.back;
  if (t < r0) return [x, D * smooth((t - o0) / (o1 - o0)), 0];
  if (t < b0) return [x, D, -Math.PI * st.sd * smooth((t - r0) / (r1 - r0))];
  return [x, D * (1 - smooth((t - b0) / (b1 - b0))), -Math.PI * st.sd]; }
// every step: which foot, when it lifts and lands, and where (its spot under the body half a step after it lands).
// start: where the feet really were as it began (the last step of each puts it back there: no shuffle as it ends)
function dateSteps(st, track, rest, segs, start = null) {
  const spot = (S, tau) => { const p = track(st, tau), h = p[2], [w, z0] = rest[S], c = Math.cos(h), s = Math.sin(h); return [p[0] + w * c + z0 * s, p[1] - w * s + z0 * c, h]; };
  const init = start || { L: spot('L', 0), R: spot('R', 0) }, steps = [];
  for (const [t0, t1, n, first] of segs) { const T = (t1 - t0) / n;
    for (let k = 0; k < n; k++) { const S = (k % 2 === 0) === (first === 'L') ? 'L' : 'R', b = t0 + (k + 1) * T; steps.push({ S, a: t0 + (k + 0.08) * T, b, to: spot(S, Math.min(t1, b + T / 2)) }); } }
  if (start) for (const S of ['L', 'R']) { const last = steps.filter(s => s.S === S).pop(); if (last) last.to = start[S]; }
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
  for (const D of [DATE.D, 0.5, 0.3, 0]) for (const sd of [1, -1]) if (fits(sd, D)) return { sd, D };
  return { sd: 1, D: 0 };
}
const DATE_IN = [[0.07, -0.3], [0.24, -0.3], [0.42, -0.22], [DATE.S, -0.07], [DATE.S, 0]], DATE_OFF = [[DATE.S, 0], [DATE.S - 0.04, -0.22], [0.3, -0.37], [0.07, -0.3]];
export function date(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, fy = K.floorY(r.root.x, r.root.z);
  const girl = em.prop('girl', () => person(DAUGHTER)), F = girl.userData.folk;
  let st = em.hst; if (!st || st.id !== 'date' || t < st.t || st.marks !== em.marks) st = em.hst = { id: 'date', marks: em.marks, S: DATE.S, ...datePlan(em.warm ? null : em.c.room, r.root.x, r.root.z, r.yaw, kH) };
  const sd = st.sd, I = sd > 0 ? 'L' : 'R', O = sd > 0 ? 'R' : 'L';      // (his hand on her side as they set off; the other)
  if (!st.H) { const ar = (S) => { const a = K.ankleRest(em, S); return [a.x / kH, a.z / kH]; }, gr = (S) => [F.J['foot' + S].x / kH, F.J['foot' + S].z / kH];
    // (his feet where they really are as it starts, in his own frame: the walk sets off from there and ends there)
    const now = {}, ys = {}, sy0 = Math.sin(r.yaw), cy0 = Math.cos(r.yaw);
    for (const S of ['L', 'R']) { const a = r.pos('lLeg' + S, new THREE.Vector3()).add(K.ankleRest(em, S).clone().sub(r.parts['lLeg' + S].def.center).applyQuaternion(r.partQuat('lLeg' + S, _dq)));
      const dx = a.x - r.root.x, dz = a.z - r.root.z, lx = (dx * cy0 - dz * sy0) / kH, lz = (dx * sy0 + dz * cy0) / kH, ok = Math.abs(lx) < 0.3 && Math.abs(lz) < 0.3;
      now[S] = ok ? [lx, lz, 0] : [ar(S)[0], ar(S)[1], 0]; ys[S] = ok ? THREE.MathUtils.clamp(a.y - fy, 0.02, 0.12) : K.ankleRest(em, S).y; }
    st.ankY = ys; st.bob0 = r.bob || 0;
    st.H = dateSteps(st, dateHim, { L: ar('L'), R: ar('R') }, [[...DATE.out, O], [...DATE.turn, I], [...DATE.back, O], [...DATE.spin, I]], em.warm ? null : now);
    st.G = dateSteps(st, dateHer, { L: gr('L'), R: gr('R') }, [[...DATE.out, O], [...DATE.turn, O], [...DATE.back, O]]); }
  st.t = t;
  // HIM: where he's got to and which way he's facing (h)
  const [hx, hz, h] = dateHim(st, t), ch = Math.cos(h), sh = Math.sin(h), rot = (v) => [v[0] * ch + v[2] * sh, v[1], -v[0] * sh + v[2] * ch];
  const HW = (x, y, z, out = new THREE.Vector3()) => em.L(hx + x * ch + z * sh, 0, hz - x * sh + z * ch, out).setY(fy + y);      // (his frame as he is now; y in metres)
  const mv = dRamp(t, 1.75, 1.95) * (1 - dRamp(t, 5.5, 5.65)), fL = dateFoot(st.H, 'L', t, [0, 0, 0, 0]), fR = dateFoot(st.H, 'R', t, [0, 0, 0, 0]);
  // (his hips: down a touch as he walks, up a touch as a foot passes; and back up by whatever the standing legs underneath
  // have lowered them, finding his feet left behind as his body moves off: gait.js)
  if (t < DATE.out[0]) st.bob0 = r.bob || 0;
  const bob = kH * mv * (-0.022 + 0.01 * Math.max(fL[3], fR[3])) + (em.warm ? 0 : st.bob0 - (r.bob || 0));
  if (!em.warm) { r.shiftZ = hz * kH; em.at(t, 0, 'dsz', () => em.onStop(() => { r.shiftZ = 0; })); }
  const lean = 0.05 * mv + 0.05 * dHold(t, DATE.hold1) * (1 - mv);
  P.pelvis.setFromAxisAngle(_dY, h); P.chest.setFromAxisAngle(_dY, h).multiply(_dq.setFromAxisAngle(_dX, lean));
  for (const [S, f, sx] of [['L', fL, 1], ['R', fR, -1]]) {
    dLeg(em, S, em.L(f[0], 0, f[1], _dv).setY(fy + st.ankY[S] + 0.07 * kH * f[3]), K.dirW(em, Math.sin(f[2]), 0, Math.cos(f[2]), _dv2), bob, h);
    K.flatFoot(em, S, f[2] + sx * 0.06, 1); }
  // his arms: hanging, swinging with the walk (each against the other leg), the one on her side holding her hand
  const hold = { [I]: dHold(t, DATE.hold1), [O]: dHold(t, DATE.hold2) }, heart = dRamp(t, 5.15, 5.5), out = { hand: {}, along: {}, back: {}, bob };
  for (const [S, sx, f] of [['L', 1, fR], ['R', -1, fL]]) { const as = THREE.MathUtils.clamp(((f[0] - hx) * sh + (f[1] - hz) * ch) * 1.4, -0.3, 0.3) * mv;
    r.aim('uArm' + S, ...rot([sx * 0.12, -Math.cos(as), Math.sin(as)])); r.aim('lArm' + S, ...rot([sx * 0.08, -Math.cos(as + 0.25), Math.sin(as + 0.25)]));
    const k = hold[S]; out.hand[S] = 'open';
    if (k > 0.001) { const al = rot([sx * 0.25, -0.8, 0.45]), bk = rot([-sx * 0.9, -0.1, 0.35]);
      K.reach(em, S, HW(sx * 0.27, 0.74 * kH, 0.04), DATE_FIST, al, bk, K.dirW(em, ...rot([sx * 0.6, -0.3, -0.6]), _dv2), k, bob);
      if (k > 0.3) { out.hand[S] = 'grip'; out.along[S] = al; out.back[S] = bk; } } }
  if (heart > 0.001) K.armTo(em, 'L', HW(0.05, 1.27 * kH, 0.17), K.dirW(em, ...rot([0.6, -0.6, -0.3]), _dv2), bob, heart);
  for (const n of ['uArmL', 'lArmL', 'uArmR', 'lArmR']) dTwist(r, n, h);
  if (heart > 0.5) out.hand.L = 'open';
  // HER: hiding behind his legs, peeking out, running round to his side; walking beside him; running back to hide
  let gx, gz, gyaw, mode = 'hide';
  const cy = Math.cos(r.yaw), sy = Math.sin(r.yaw), pathDir = (pts, k) => { const a = pathAt(pts, Math.max(0, k - 0.02)), b = pathAt(pts, Math.min(1, k + 0.02)), dx = b[0] - a[0], dz = b[1] - a[1]; return Math.atan2(dx * cy + dz * sy, -dx * sy + dz * cy); };
  const IN = DATE_IN.map(p => [p[0] * sd, p[1]]), OFF = DATE_OFF.map(p => [p[0] * sd, p[1]]), b1 = DATE.back[1];
  if (t < 0.95) { gx = sd * 0.07; gz = -0.3; gyaw = r.yaw + sd * 0.5 * dRamp(t, 0.45, 0.8); mode = 'peek'; }
  else if (t < 1.55) { const k = smooth((t - 0.95) / 0.6), p = pathAt(IN, k); gx = p[0]; gz = p[1]; gyaw = angLerp(pathDir(IN, k), r.yaw, dRamp(t, 1.38, 1.55)); mode = 'run'; }
  else if (t < b1) { const p = dateHer(st, t); gx = p[0]; gz = p[1]; gyaw = r.yaw + p[2]; mode = 'walk'; }
  else if (t < 5.75) { const k = smooth((t - b1) / (5.75 - b1)), p = pathAt(OFF, k); gx = p[0]; gz = p[1]; gyaw = angLerp(pathDir(OFF, k), r.yaw, dRamp(t, 5.6, 5.75)); mode = 'run'; }
  else { gx = sd * 0.07; gz = -0.3; gyaw = r.yaw; }
  const gmv = dRamp(t, 1.75, 1.95) * (1 - dRamp(t, 4.95, 5.1)), gL = dateFoot(st.G, 'L', t, [0, 0, 0, 0]), gR = dateFoot(st.G, 'R', t, [0, 0, 0, 0]);
  em.L(gx, 0, gz, girl.position); girl.position.y = fy + (mode === 'walk' ? F.k * gmv * (-0.024 + 0.008 * Math.max(gL[3], gR[3])) : 0); girl.rotation.set(0, gyaw, 0);
  if (mode === 'run') { F.reset(); F.walk(t * 2.6, 1.45); } else F.stand();
  if (mode === 'peek' && t > 0.4) { const pk = dRamp(t, 0.45, 0.8) * (1 - dRamp(t, 0.85, 0.95)); F.turn('spine', 0, 0, -0.3 * pk * sd); F.turn('chest', 0, 0, -0.25 * pk * sd); }      // (leaning out to peek: her feet stay put)
  if (mode === 'walk') { girl.updateMatrixWorld(true);
    for (const [S, f, sx, fo] of [['L', gL, 1, gR], ['R', gR, -1, gL]]) {
      const as = THREE.MathUtils.clamp(((fo[1] - gz) * Math.cos(gyaw - r.yaw) + (fo[0] - gx) * Math.sin(gyaw - r.yaw)) * 1.6, -0.35, 0.35) * gmv;      // (the free arm swings against the other leg)
      F.aim('arm' + S, [sx * 0.1, -Math.cos(as), Math.sin(as)]); F.aim('fore' + S, [sx * 0.05, -Math.cos(as + 0.2), Math.sin(as + 0.2)]);
      F.reachLeg(S, em.L(f[0], 0, f[1], _dv).setY(fy + F.J['foot' + S].y + 0.045 * F.k * f[3]), [0, 0, 1]);
      F.b['foot' + S].quaternion.copy(F.acc('foot' + S, _dq).invert()).multiply(_dq2.setFromAxisAngle(_dY, r.yaw + f[2] - gyaw)); } }
  if (t > 0.45) F.lookAt(em.c.headPos(new THREE.Vector3()), 1); F.done();
  // her hand in his, put there once his has moved this frame: the middle of her palm on the middle of his closed hand
  // (her right in his left as they set off, her on his left; the other way round on the way back)
  const gHold = [[O, hold[I], I], [I, hold[O], O]];
  if (!em.warm && (hold[I] > 0.01 || hold[O] > 0.01)) late(em, () => { if (!girl.parent) return;
    for (const [gS, k, hS] of gHold) { if (k <= 0.01) continue;
      const Fh = handFrame(em, hS), G = _dG.set(...DATE_FIST).multiplyScalar(Fh.s).applyQuaternion(Fh.q).add(Fh.wr), sh0 = F.toWorld(F.at('arm' + gS));
      // (her hand carries straight on from her forearm, so her palm's middle is the end of a forearm that much longer)
      const lf = F.len.fore; F.len.fore = lf + F.len.hand * 0.4; F.reachArm(gS, sh0.clone().add(_dv.set(0, -0.36 * F.k, 0)).lerp(G, k)); F.len.fore = lf; F.done(); } });
  // him looking down at her (or after her)
  const gh = F.toWorld(F.at('head')), hp = em.c.headPos(new THREE.Vector3()), d = gh.sub(hp), loc = d.clone().applyAxisAngle(_dY, -(r.yaw + h));
  const yawH = THREE.MathUtils.clamp(Math.atan2(loc.x, loc.z), -1.1, 1.1) * dRamp(t, 0.3, 0.6), pitH = THREE.MathUtils.clamp(Math.atan2(-d.y, Math.hypot(d.x, d.z)), 0, 1.25) - lean;
  P.head.setFromAxisAngle(_dY, h + yawH).multiply(_dq.setFromAxisAngle(_dX, Math.min(0.75, Math.max(0, pitH) * 0.8) * dRamp(t, 0.3, 0.7)));
  // hearts floating up between them as they walk
  for (let i = 0; i < 5; i++) { const s = em.prop('heart' + i, heartSprite), k = (((t - 2.2) * 0.42 + i / 5) % 1 + 1) % 1, vis = t > 2.2 + i * 0.18 && t < 5.4;
    s.visible = vis; if (!vis) continue; em.L((hx + gx) / 2 + Math.sin(t * 1.7 + i * 2.1) * 0.1, 0, (hz + gz) / 2 + 0.05 + Math.cos(t + i) * 0.05, s.position); s.position.y = fy + 1.15 + k * 1.0;
    s.scale.setScalar(0.11 * (1 - k * 0.45)); s.material.opacity = Math.min(1, (1 - k) * 2.5, k * 6); }
  em.at(t, 0.6, 'a', () => em.say(' DATE NIGHT ')); em.at(t, 3.2, 'b', () => em.say('BEST DATE I\'VE HAD ALL YEAR'));
  return out;
}

// ---------------------------------------------------------------- SWIPE RIGHT (2.31.346, remade for the owner's anatomy brief)
// Swiping on a dating app, as anyone does it: the phone held in his right hand (the back on his fingers, gripped round
// its sides: js/grips.js 'phoneb', its screen turned to his eyes), his head down to it, and his right THUMB swiping each
// card off to the right (swung across the screen at its root: anatomy.js thumbOn). His left arm hangs easy. Four yeses,
// it buzzes: IT'S A MATCH. He turns the phone round to show you and pumps his left fist.
const _sw = new THREE.Vector3(), _sw2 = new THREE.Vector3();
const lerpN = (a, b, k) => a + (b - a) * k, rampN = (t, a, b) => smooth((t - a) / (b - a));
export function swipe(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = em.warm, fy = floorY(em), T0 = 0.55, CY = 0.6, TM = T0 + 4 * CY;      // (TM: the match)
  const out = rampN(t, 0.05, 0.5), n = Math.max(0, Math.min(3, Math.floor((t - T0) / CY))), cyc = t < T0 ? 0 : t >= TM ? 1 : ((t - T0) / CY) % 1;
  const land = rampN(cyc, 0.0, 0.12), k = t < T0 ? 0 : smooth((cyc - 0.12) / 0.43), lift = rampN(cyc, 0.55, 0.68) * (1 - rampN(cyc, 0.88, 1));
  const show = smooth((t - TM - 0.2) / 0.45), buzz = t > TM && t < TM + 0.3 ? Math.sin(t * 95) * (1 - (t - TM) / 0.3) : 0;
  const pump = t > TM + 0.5 ? Math.abs(Math.sin(Math.min(1, (t - TM - 0.5) / 0.8) * Math.PI * 2)) : 0, fist = rampN(t, TM + 0.35, TM + 0.55);
  const ph = em.prop('phone', harryPhone);
  // the phone: from his side up to in front of his chest, screen to his eyes; at the match up by his shoulder, turned to you
  const hy = lerpN(0.86, 1.16, out) + 0.13 * show + 0.004 * buzz, at = em.L(lerpN(-0.2, -0.08, out) - 0.08 * show, 0, lerpN(0.1, 0.3, out) + 0.14 * show, _sw).setY(fy + hy * kH);
  em.reachTo('R', at, 0.075 * kH, { hint: [0.55 + 0.3 * show, 0.9 - 0.4 * show] });
  // his left arm: easy by his side, then a "YES!" fist pumped up beside his head, knuckles out (2.31.360: lower, it read as a
  // hand held up, not a fist)
  em.standArms('L', 1, [0.13, -1, 0.04], [0.1, -1, 0.22]);
  if (fist > 0) { const kL = em.reachTo('L', em.L(0.24, 0, 0.24, _sw2).setY(fy + (1.3 + 0.17 * pump) * kH), 0.05 * kH, { hint: [0.35, 1], get: true }); if (kL) { const r0 = r.pose.uArmL.clone(), l0 = r.pose.lArmL.clone(); r.aim('uArmL', ...kL[0]); r.aim('lArmL', ...kL[1]); r.pose.uArmL.copy(r0.slerp(r.pose.uArmL, fist)); r.pose.lArmL.copy(l0.slerp(r.pose.lArmL, fist)); } }
  em.legsStand(0.1); P.pelvis.setFromAxisAngle(Z3, 0.02 * Math.sin(t * 1.4));
  P.head.setFromAxisAngle(X3, (0.5 + 0.05 * Math.sin(Math.min(1, cyc / 0.6) * Math.PI) * (t > T0 && t < TM ? 1 : 0)) * out * (1 - show) - 0.04 * show)
    .multiply(_swq.setFromAxisAngle(Y3, -0.18 * show)).multiply(_swq2.setFromAxisAngle(Z3, 0.08 * show));
  P.chest.setFromAxisAngle(X3, 0.07 * out * (1 - show) - 0.03 * show).multiply(_swq.setFromAxisAngle(Y3, -0.1 * show));
  if (!warm) {
    const eyes = em.c.headPos(new THREE.Vector3()), you = em.L(-0.2, 0, 1.6, new THREE.Vector3()).setY(fy + 1.5 * kH);
    gripHold(em, 'R', ph, 'phoneb', { key: 'phoneb#harry', aim: { at: eyes.lerp(you, show), axis: '+z', up: '+y' } });
    // his thumb: down on the card's left, across to the right with it, lifted off, back for the next; off the screen at
    // the match (a point on the phone's own screen, +z out of it, x to its right: harryPhone)
    const on = (t > T0 && t < TM ? 1 : 0) * land * (1 - lift), sw = em._swAt || (em._swAt = new THREE.Vector3());
    sw.set(lerpN(-0.016, 0.022, k), -0.02 + 0.006 * k, PH.d / 2 + 0.004 + 0.018 * (1 - on));
    thumbOn(r, 'lArmR', sw, out * (1 - show));
    if (!em._swOff) { em._swOff = true; em.onStop(() => { thumbOn(r, 'lArmR', null); em._swOff = false; }); }
  }
  phonePose(ph, n, k, rampN(t, TM - 0.05, TM + 0.2));
  // a heart off the phone with every swipe; a burst of them at the match
  const pp = ph.getWorldPosition(new THREE.Vector3()), hp = em.prop('swh', heartSprite), u = Math.max(0, Math.min(1, (cyc - 0.5) / 0.5));
  hp.visible = t > T0 && t < TM && u > 0; hp.position.copy(pp).add(_sw.set(0.03 * kH, (0.06 + 0.32 * u) * kH, 0)); hp.scale.setScalar((0.05 + 0.03 * u) * kH); hp.material.opacity = 1 - u * u;
  for (let i = 0; i < 5; i++) { const h = em.prop('swm' + i, heartSprite), v = Math.max(0, Math.min(1, (t - TM - 0.1 - i * 0.08) / 0.9));
    h.visible = v > 0 && v < 1; h.position.copy(pp).add(_sw.set(Math.sin(i * 2.4) * 0.3 * v * kH, (0.08 + 0.55 * v) * kH, Math.cos(i * 1.7) * 0.12 * v * kH));
    h.scale.setScalar((0.06 + 0.04 * v) * kH); h.material.opacity = 1 - v * v; }
  if (t > T0 && t < TM) em.at(t, T0 + n * CY + 0.5, 'y' + n, () => em.say(['YES! ', 'YES.', 'OBVIOUSLY YES', 'YES YES YES'][n], null, 'ding'));
  em.at(t, TM + 0.05, 'm', () => em.say('IT\'S A MATCH!', null, 'cheer'));
  return fist > 0.3 ? { hand: { L: 'fist' }, along: { L: [0.1, 1, 0.15] }, back: { L: [-0.6, 0, 1] } } : { hand: { L: { thumb: 0.2, index: 0.28, middle: 0.32, ring: 0.36, pinky: 0.4 } } };      // (the pumped fist: knuckles up, its back out to you)
}
const X3 = new THREE.Vector3(1, 0, 0), Y3 = new THREE.Vector3(0, 1, 0), Z3 = new THREE.Vector3(0, 0, 1), _swq = new THREE.Quaternion(), _swq2 = new THREE.Quaternion();
