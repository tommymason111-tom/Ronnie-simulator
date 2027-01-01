// IAN'S EMOTES (group C): js/emotes.js hands each its turn (abuse(em, t), cast, flip, boot). Built with
// js/emotekit/common.js (shapes, materials and pictures made once and shared by every body) and kitc.js (the jointed
// hand's frame; arms reached from where the shoulder will be this frame).
//
// GONE FISHING (4.8s): a real spinning rod (a tapered two-tone blank in eight joints that bends, six guides on their
// stand-offs whipped in red, a cork handle, a reel seat with its hoods, a fixed-spool reel with its spool of line, bail
// and crank), the line running up through every guide. Rod up, back over his shoulder, whipped forward: the line flies,
// the float lands out on the "water" (the floor: rings spread from it), a wait... NOTHING. AGAIN. He winds it all back in.
// ANOTHER BOOT (4.8s): he's into something big. The rod bent double, the butt in his belly, pumping and winding; the
// water churning where the line goes in. One last heave and out it comes, over his head... an old boot (laces, a sole
// hanging off, weed), which lands at his feet with a squelch. Hand to his face.
// BURGER FLIP (4.6s): his kettle barbecue (the enamel bowl on its legs and wheels, the lid hung on the side, the grate
// over glowing coals), burgers and sausages on it; the spatula slides under a burger, flicks it over and it lands back
// sizzling, smoke going up. Three of them, then PERFECT! (Wherever there's room in front of him: he turns to it.)
// SHOUTING ABUSE (4.6s): touchline dad: the programme rolled up and shaken, the finger jabbing at the ref, the shouting
// (bleeped), steam out of his ears at the last one.
// Everything comes from the emote's own clock and where he stood when it started (rounded): everyone in a room sees the
// same; nothing here rolls dice.
import * as THREE from 'three';
import * as K from './common.js';
import * as KC from './kitc.js';
import * as A from './act.js';
import { step, still, feet, hands, REST, SPLAY, FIST } from './act.js';
import { stood } from './moves.js';
import { keys, bodyKeys, armKeys, HANG, FLAT, body, arm, turned, onHip, spun, spunHand } from './keys.js';
import { anyHit, clearRun, floorAt } from './space.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const lerp = (a, b, k) => a + (b - a) * k;
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _q3 = new THREE.Quaternion(), _q4 = new THREE.Quaternion();
const std = (c, o) => K.mat.std(c, o);

// ======================================================================= WHERE HE IS
// a point in his own frame, turned by `yaw` (x his left, y up from the floor fy, z ahead; metres for a 1.68m body)
function P(em, yaw, fy, x, y, z, out = new THREE.Vector3()) { const r = em.c.rag, k = em.kH, s = Math.sin(yaw), c = Math.cos(yaw); return out.set(r.root.x + (x * c + z * s) * k, fy + y * k, r.root.z + (-x * s + z * c) * k); }
// a direction in that frame, in the world
const D = (yaw, x, y, z, out = new THREE.Vector3()) => { const s = Math.sin(yaw), c = Math.cos(yaw); return out.set(x * c + z * s, y, -x * s + z * c); };
// the room (not for the stand-in that makes the props beforehand: it can't read the place, and doesn't need to)
const roomOf = (em) => (em.warm || !em.scene || !em.scene.isScene ? null : em.c.room);
// worked out once a go (em.marks is new each go), from where he stood when it started, rounded (everyone's copy of him
// stands a hair apart): the same plan on every screen
function plan(em, key, make) {
  const s = em._ianPlan; if (s && s.key === key && s.marks === em.marks) return s.v;
  const r = em.c.rag, x = Math.round(r.root.x * 4) / 4, z = Math.round(r.root.z * 4) / 4, yaw = Math.round(r.yaw / (Math.PI / 12)) * (Math.PI / 12);
  const v = make(roomOf(em), x, z, yaw, floorAt(r.root.x, r.root.z), em.kH); em._ianPlan = { key, marks: em.marks, v }; return v;
}
const MARGIN = 0.18;      // (a plan's from where he stood rounded to 25cm: room for that round everything it places)
const wrapA = (a) => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
// which way he faces for it: the turn from where he's facing now (out.spin)
const spinTo = (em, yaw) => wrapA(yaw - em.c.rag.yaw);

// ======================================================================= THE ROD
// Its own frame: +y up the rod to the tip, -z its underside (the reel hangs there, the guides stand off it), +x the back
// of his right hand. The origin is the middle of his right fist, round the reel seat. Metres for a 1.68m body.
const BLANK0 = 0.175, ROD_LEN = 1.85, NSEG = 8, SEG = (ROD_LEN - BLANK0) / NSEG, BUTT = -0.4;
const BEND_W = [0.03, 0.05, 0.08, 0.11, 0.14, 0.17, 0.2, 0.22];      // (how the bend shares out down the rod: a tip-action blank)
const blankR = (s) => 0.0068 - 0.005 * Math.pow(s, 0.85);
const GUIDES = [[0.12, 0.011, 0.03], [0.42, 0.0076, 0.021], [0.7, 0.0058, 0.016], [0.97, 0.0047, 0.0125], [1.22, 0.0039, 0.0098], [1.46, 0.0032, 0.0082]];      // (up the blank, ring radius, stand-off)
export const ROD_AT = [0.0, -0.016, -0.071];      // (the middle of the fist round it, in the jointed hand's frame)
const ROD_CRANK = { at: [-0.019, -0.022, -0.072], arm: 0.046 };
const corkTex = () => K.tex('ian_cork', 128, 128, (g, w, h) => { g.fillStyle = '#c49a64'; g.fillRect(0, 0, w, h);
  let s = 7; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { const v = rn(); g.fillStyle = v < 0.5 ? `rgba(110,72,36,${0.25 + rn() * 0.35})` : `rgba(235,205,160,${0.2 + rn() * 0.3})`; g.fillRect(rn() * w, rn() * h, 1 + rn() * 2.5, 1 + rn() * 1.5); }
  g.fillStyle = 'rgba(90,60,30,0.35)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 1); }, { repeat: true });
const lineTex = () => K.tex('ian_spool', 64, 32, (g, w, h) => { g.fillStyle = '#dfe9ef'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,150,170,0.35)'; for (let x = 0; x < w; x += 2) g.fillRect(x, 0, 1, h); }, { repeat: true });
function cyl(rt, rb, h, seg = 10, y = 0) { return K.geo(`ian_cyl|${rt}|${rb}|${h}|${seg}|${y}`, () => { const g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(0, y, 0); return g; }); }
export function rodModel() {
  const g = new THREE.Group(); g.name = 'ianrod';
  const blank = std(0x17261d, { rough: 0.26, metal: 0.15 }), whip = std(0x7a1216, { rough: 0.45 }), chrome = std(0xb9bec4, { rough: 0.22, metal: 0.9 }), dark = std(0x26292e, { rough: 0.4, metal: 0.55 });
  const cork = std(0xffffff, { rough: 0.85, map: corkTex() }), rub = std(0x121212, { rough: 0.85 });
  const add = (geo, m, x, y, z, rx = 0, rz = 0, par = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); par.add(o); return o; };
  // the handle: butt cap, the lower cork, the reel seat (a threaded barrel, two hoods, the lock nut), the fore grip
  add(K.geo('ian_butt', () => new THREE.SphereGeometry(0.0138, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), rub, 0, BUTT + 0.012, 0);
  add(cyl(0.0138, 0.0138, 0.012, 14), rub, 0, BUTT + 0.018, 0);
  add(K.geo('ian_lcork', () => { const pts = []; for (let i = 0; i <= 12; i++) { const y = i / 12; pts.push(new THREE.Vector2(0.0122 + 0.0016 * Math.sin(y * Math.PI), BUTT + 0.024 + y * (-0.085 - BUTT - 0.024))); } return new THREE.LatheGeometry(pts, 14); }), cork, 0, 0, 0);
  add(cyl(0.0102, 0.0102, 0.13, 14, -0.015), dark, 0, 0, 0);
  for (const y of [-0.072, 0.034]) add(cyl(0.0124, 0.0118, 0.016, 14), chrome, 0, y, 0);
  add(cyl(0.0128, 0.0128, 0.01, 14), dark, 0, 0.047, 0);
  add(K.geo('ian_fcork', () => new THREE.LatheGeometry([0.0121, 0.0119, 0.0114, 0.0106, 0.0094].map((r, i) => new THREE.Vector2(r, 0.052 + i * 0.03)), 14)), cork, 0, 0, 0);
  add(cyl(0.0086, 0.0094, 0.006, 12), chrome, 0, BLANK0 - 0.002, 0);
  // the blank: eight joints, each a tapered length (bending: each joint's turn about x, out of `bend`)
  const joints = []; let par = g;
  for (let i = 0; i < NSEG; i++) {
    const j = new THREE.Group(); j.name = 'j' + i; j.position.y = i ? SEG : BLANK0; par.add(j); joints.push(j); par = j;
    add(cyl(+blankR((i + 1) / NSEG).toFixed(5), +blankR(i / NSEG).toFixed(5), SEG + 0.0004, 8, SEG / 2), blank, 0, 0, 0, 0, 0, j);
  }
  // the guides: a ring on its stand-off, whipped on with red thread, each riding its own joint
  const guides = [];
  for (const [u, rr, off] of GUIDES) { const i = Math.min(NSEG - 1, Math.floor(u / SEG)), j = joints[i], ly = u - i * SEG, br = blankR(u / (ROD_LEN - BLANK0));
    add(K.geo(`ian_ring|${rr}`, () => { const t = new THREE.TorusGeometry(rr, 0.0011, 5, 14); t.rotateX(Math.PI / 2); return t; }), chrome, 0, ly, -off, 0, 0, j);
    add(cyl(0.0007, 0.0009, off - rr - br + 0.001, 4), chrome, 0, ly - 0.004, -(br + (off - rr - br) / 2), Math.PI / 2 - 0.35, 0, j);
    add(cyl(+(br + 0.0007).toFixed(5), +(br + 0.0007).toFixed(5), 0.016, 8), whip, 0, ly - 0.004, 0, 0, 0, j);
    const at = new THREE.Object3D(); at.position.set(0, ly, -off); j.add(at); guides.push(at); }
  const tip = new THREE.Object3D(); tip.position.y = SEG; joints[NSEG - 1].add(tip);
  add(K.geo('ian_tipring', () => { const t = new THREE.TorusGeometry(0.0024, 0.0009, 5, 12); t.rotateX(Math.PI / 2); return t; }), chrome, 0, SEG - 0.002, 0, 0, 0, joints[NSEG - 1]);
  // the reel: foot on the seat, the stem down, the body, rotor, spool of line, bail arm, crank and knob
  const reel = new THREE.Group(); reel.name = 'reel'; g.add(reel);
  const gun = std(0x2b2f36, { rough: 0.32, metal: 0.65 }), spoolM = std(0xc2c8ce, { rough: 0.25, metal: 0.85 }), lineM = std(0xffffff, { rough: 0.5, map: lineTex() }), gold = std(0xc8a24a, { rough: 0.3, metal: 0.85 });
  add(K.geo('ian_rfoot', () => new THREE.BoxGeometry(0.0075, 0.056, 0.004)), gun, 0, -0.018, -0.0118, 0, 0, reel);
  add(K.geo('ian_rstem', () => new THREE.BoxGeometry(0.0068, 0.01, 0.046)), gun, 0, -0.02, -0.036, 0.12, 0, reel);
  const body = add(K.geo('ian_rbody', () => { const s = new THREE.SphereGeometry(1, 18, 12); s.scale(0.0165, 0.027, 0.0205); return s; }), gun, 0, -0.024, -0.072, 0, 0, reel);
  for (const sx of [-1, 1]) add(cyl(0.0172, 0.0172, 0.004, 18), gun, sx * 0.0148, -0.026, -0.072, 0, Math.PI / 2, reel);
  add(cyl(0.0215, 0.0188, 0.02, 18), gun, 0, 0.013, -0.072, 0, 0, reel);
  add(cyl(0.021, 0.021, 0.004, 18), spoolM, 0, 0.026, -0.072, 0, 0, reel);
  add(cyl(0.0186, 0.0186, 0.02, 18), lineM, 0, 0.038, -0.072, 0, 0, reel);
  add(cyl(0.0205, 0.0198, 0.0035, 18), spoolM, 0, 0.0495, -0.072, 0, 0, reel);
  add(cyl(0.0085, 0.009, 0.011, 12), gun, 0, 0.056, -0.072, 0, 0, reel);
  add(cyl(0.0045, 0.0045, 0.003, 10), gold, 0, 0.0625, -0.072, 0, 0, reel);
  add(K.geo('ian_bail', () => { const t = new THREE.TorusGeometry(0.0238, 0.0011, 4, 20, Math.PI * 1.1); t.rotateX(Math.PI / 2); return t; }), chrome, 0, 0.022, -0.072, 0, 0, reel).rotation.y = 0.35;
  const crank = new THREE.Group(); crank.name = 'crank'; crank.position.set(...ROD_CRANK.at); reel.add(crank);
  add(K.geo('ian_carm', () => { const b = new THREE.BoxGeometry(0.0035, ROD_CRANK.arm, 0.007); b.translate(-0.003, ROD_CRANK.arm / 2, 0); return b; }), gun, 0, 0, 0, 0, 0, crank);
  const knob = add(K.geo('ian_knob', () => { const c = new THREE.CapsuleGeometry(0.0062, 0.012, 4, 10); c.rotateZ(Math.PI / 2); return c; }), std(0x1a1a1a, { rough: 0.5 }), -0.015, ROD_CRANK.arm, 0, 0, 0, crank);
  const brand = K.textPlane('SHIMANO', 0.0062, { color: '#e9edf1', lit: true }); brand.position.set(-0.0172, -0.026, -0.072); brand.rotation.y = -Math.PI / 2; reel.add(brand);
  const spool = new THREE.Object3D(); spool.position.set(0, 0.038, -0.072 + 0.0186); reel.add(spool);
  g.userData = { joints, guides, tip, crank, knob, spool, body };
  K.shine(g);
  return g;
}
// bend the rod (radians over its whole length: + towards its top, - towards the line) and turn the crank
// (a telescopic rod: `ext` 1 out, 0 its joints slid down inside each other)
function rodSet(rod, bend, crank, ext = 1) { const U = rod.userData; for (let i = 0; i < NSEG; i++) { U.joints[i].rotation.x = bend * BEND_W[i]; if (i) U.joints[i].position.y = SEG * (0.1 + 0.9 * ext); } U.crank.rotation.x = -crank; }
// where the crank's knob will be (world), for a rod at p turned q (scale s), the crank at `crank`
function knobAt(p, q, s, crank, out) { const a = crank; return out.set(ROD_CRANK.at[0] - 0.015, ROD_CRANK.at[1] + Math.cos(a) * ROD_CRANK.arm, ROD_CRANK.at[2] - Math.sin(a) * ROD_CRANK.arm).multiplyScalar(s).applyQuaternion(q).add(p); }

// the float: a classic red-topped bung on a little stem, an antenna with a dayglo tip
export function floatModel() {
  const g = new THREE.Group(), prof = [[0, 0.004], [0.006, 0.005], [0.013, 0.01], [0.018, 0.017], [0.0205, 0.025], [0.019, 0.033], [0.014, 0.04], [0.007, 0.045], [0.0, 0.047]];
  const half = (lo) => K.geo('ian_float|' + lo, () => new THREE.LatheGeometry(prof.filter(([, y]) => (lo ? y <= 0.026 : y >= 0.024)).map(([r, y]) => new THREE.Vector2(r, y)), 18));
  const add = (geo, m, y = 0) => { const o = new THREE.Mesh(geo, m); o.position.y = y; g.add(o); return o; };
  add(half(true), std(0xf3f2ec, { rough: 0.35 })); add(half(false), std(0xe0231a, { rough: 0.3 }));
  add(cyl(0.0022, 0.0022, 0.03, 6, 0.06), std(0xe0231a, { rough: 0.35 })); add(cyl(0.0024, 0.0024, 0.009, 6, 0.078), K.mat.basic(0xffa21a));
  add(cyl(0.0012, 0.0012, 0.006, 6, 0.003), std(0x8a8a8a, { metal: 0.8, rough: 0.3 }));
  return K.shine(g);
}
// rings spreading on the water (the floor), and drops thrown up: its own materials (they fade)
export function ripples() {
  const g = new THREE.Group(), geo = K.geo('ian_ring', () => { const r = new THREE.RingGeometry(0.9, 1, 40); r.rotateX(-Math.PI / 2); return r; });
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe4f2ff, transparent: true, opacity: 0, depthWrite: false })); m.renderOrder = 2; g.add(m); }
  const dm = new THREE.MeshLambertMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.85 }), dg = K.geo('ian_drop', () => new THREE.SphereGeometry(0.006, 6, 4));
  for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(dg, dm); d.name = 'drop'; g.add(d); }
  g.userData.drops = g.children.filter(c => c.name === 'drop');
  return g;
}
// rings out from `at` (world, on the floor), `u` seconds after it went in (kH: his size); drops thrown up and falling
function ripplesAt(g, at, u, kH, big = 1, drops = true) {
  g.visible = u >= 0 && u < 1.6; if (!g.visible) return; g.position.copy(at);
  for (let i = 0; i < 3; i++) { const m = g.children[i], v = (u - i * 0.18) / 1.2; m.visible = v > 0 && v < 1; if (!m.visible) continue;
    m.scale.setScalar((0.04 + 0.5 * Math.sqrt(v)) * kH * big); m.position.y = 0.004; m.material.opacity = 0.55 * (1 - v); }
  g.userData.drops.forEach((d, i) => { const a = i * 1.047 + 0.3, sp = (0.35 + (i % 3) * 0.12) * big, up = (1.3 + (i % 2) * 0.5) * Math.sqrt(big), tt = u;
    const y = up * tt - 4.9 * tt * tt; d.visible = drops && tt > 0 && y > 0; d.position.set(Math.cos(a) * sp * tt * kH, y * kH, Math.sin(a) * sp * tt * kH); });
}
// the fishing line: up the rod through every guide, then out to the float (or the catch); its own points every frame
const NL = 30;
export function lineModel() { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NL * 3), 3));
  const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xe6eef3, transparent: true, opacity: 0.9 })); l.frustumCulled = false; return l; }
// the line's points: the spool, each guide, the tip, then a curve to `end` sagging by `sag` (never through the floor)
const _l1 = new THREE.Vector3(), _l2 = new THREE.Vector3(), _l3 = new THREE.Vector3();
function lineSet(line, rod, end, sag, fl) {
  const pos = line.geometry.attributes.position, U = rod.userData; let n = 0;
  const put = (p) => { pos.setXYZ(n++, p.x, p.y, p.z); };
  U.spool.getWorldPosition(_l1); put(_l1); for (const gd of U.guides) { gd.getWorldPosition(_l1); put(_l1); }
  const tip = U.tip.getWorldPosition(_l2); put(tip);
  const m = NL - n, mid = _l3.copy(tip).add(end).multiplyScalar(0.5); mid.y -= sag * 2;
  for (let i = 1; i <= m; i++) { const t = i / m, u = 1 - t; _l1.set(u * u * tip.x + 2 * u * t * mid.x + t * t * end.x, u * u * tip.y + 2 * u * t * mid.y + t * t * end.y, u * u * tip.z + 2 * u * t * mid.z + t * t * end.z);
    if (_l1.y < fl + 0.002) _l1.y = fl + 0.002; put(_l1); }
  pos.needsUpdate = true;
}

// THE FISHING SPOT: the way he faces for it (straight ahead if he can) and how far out the float can land: a strip
// 40cm wide out in front, clear from the floor to a metre up (no table, chair or wall for it to land in)
// the lowest underside of anything over a footprint (centre cx, cz, turned yaw: hl long, hw wide), from y0 up: a beam, a
// lintel, a low ceiling (world y; `top` at most)
function overhead(room, cx, cz, yaw, hl, hw, y0, top) {
  if (!room) return top; const s = Math.sin(yaw), c = Math.cos(yaw), as = Math.abs(s), ac = Math.abs(c);
  for (const b of room.colliders || []) { const mn = b.min, mx = b.max; if (!mn || mn.y < y0 || mn.y >= top) continue;
    const hx = (mx.x - mn.x) / 2, hz = (mx.z - mn.z) / 2, dx = (mn.x + mx.x) / 2 - cx, dz = (mn.z + mx.z) / 2 - cz;
    if (Math.abs(dx) > hx + hl * as + hw * ac || Math.abs(dz) > hz + hl * ac + hw * as || Math.abs(dx * s + dz * c) > hl + hx * as + hz * ac || Math.abs(dx * c - dz * s) > hw + hx * ac + hz * as) continue;
    top = mn.y; }
  return top;
}
function fishPlan(room, x, z, yaw, fy, k) {
  let best = null; const ceil = room && room.bounds && room.bounds.y1 ? room.bounds.y1 : Infinity;
  for (const tr of [0, 0.5, -0.5, 1.0, -1.0, 1.57, -1.57, 3.14]) {
    const yw = yaw + tr, s = Math.sin(yw), c = Math.cos(yw), c0 = 0.75 * k, hl = 0.15;
    let far = 4.6 * k, side = true, back = true, top = ceil, clash = false;
    if (room) { if (anyHit(room, x + s * c0, z + c * c0, yw, hl, 0.2 + MARGIN, fy + 0.04, fy + 1.1)) far = 0.62 * k; else far = Math.min(4.6 * k, c0 + hl + clearRun(room, x + s * c0, z + c * c0, yw, hl, 0.2 + MARGIN, 1, 4.2, fy + 0.04, fy + 1.1, 0.25) - 0.25 - MARGIN);
      // what's over the rod's swing (from over his shoulder to its tip out in front: anything above his head)
      const fx = x + s * 0.65 * k, fz = z + c * 0.65 * k;
      top = overhead(room, fx, fz, yw, 1.55 * k, 0.45 * k + MARGIN, fy + 1.75 * k, ceil);
      // nothing at chest height in front of him for the rod to go through
      clash = anyHit(room, x + s * 1.0 * k, z + c * 1.0 * k, yw, 0.75 * k, 0.3 * k + MARGIN, fy + 1.1 * k, fy + 1.75 * k);
      // over his shoulder behind him (the back cast); out to his right (the sidearm cast, under a low ceiling)
      back = !anyHit(room, x - s * 0.42 * k, z - c * 0.42 * k, yw, 0.4 * k, 0.3 * k + MARGIN, fy + 1.3 * k, Math.min(top, fy + 3.4 * k) - 0.02);
      if (top - fy < 3.5 * k) side = !anyHit(room, x - c * 1.0 * k, z + s * 1.0 * k, yw, 0.5 * k + MARGIN, 1.0 * k, fy + 1.3 * k, top - 0.02); }
    const score = far - Math.abs(tr) * 0.8 - (back ? 0 : 0.6) - (side ? 0 : 0.3) - (clash ? 2 : 0) - Math.max(0, fy + 2.6 * k - top);
    if (!best || score > best.score) best = { yaw: yw, far: Math.max(0.62 * k, far), score, top, side, back };
    if (tr === 0 && score >= 3.4 * k) break;
  }
  return best;
}

// the rod in his hands this frame. p: the middle of his right fist (world), a: the rod's way (world), L: his left
// hand: 'butt' (on the butt, `lk` of the way there), 'crank' (winding: the crank at `crank`) or null. spin, bob: as the
// emote returns them (times its weight). Returns the out.along / out.back for the hands
const _qa = new THREE.Quaternion(), _pa = new THREE.Vector3(), _pb = new THREE.Vector3(), _pc = new THREE.Vector3();
function rodHands(em, p, a, L, lk, crank, spin, bob, poleR, poleL) {
  const kH = em.kH, [alR, bkR] = KC.gripStick(em, 'R', p, ROD_AT, a, poleR, spin, bob);
  const out = { along: { R: alR }, back: { R: bkR } };
  if (L != null && lk > 0) {
    // the rod's turn as his right hand will hold it, then where the butt and the crank's knob will be
    KC.handQ(_pa.set(...alR).applyAxisAngle(Y, em.c.rag.yaw), _pb.set(...bkR).applyAxisAngle(Y, em.c.rag.yaw), _qa).multiply(KC.STICK_R);
    const butt = _pc.copy(p).addScaledVector(a, -0.24 * kH);
    let tgt = butt, axis = a;
    if (L === 'crank') { tgt = knobAt(p, _qa, kH, crank, _v4); axis = _v3.set(-1, 0, 0).applyQuaternion(_qa); }
    else if (L !== 'butt') { knobAt(p, _qa, kH, crank, _v4); tgt = _v4.lerp(butt, L); axis = _v3.set(-1, 0, 0).applyQuaternion(_qa).lerp(a, L).normalize(); }      // (a number: that far from the crank to the butt)
    const cur = KC.fk(em, 'lArmL', em.c.rag.parts.lArmL.def.b, spin, bob, _v2);      // (where his left hand is, posed already: from there to the rod)
    const at = _v.copy(cur).lerp(tgt, lk);
    const [alL, bkL] = KC.gripStick(em, 'L', at, ROD_AT, axis, poleL, spin, bob);
    out.along.L = alL; out.back.L = bkL;
  }
  return out;
}
// after the body's moved: the rod into his right fist (through his left too, when it's on the butt), bent, the crank
// turned; then `then(rod)` (the line, the float)
const _FR = { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }, _FL = { ..._FR, wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion() };
function rodLate(em, rod, kButt, bend, crank, then, ext = 1) {
  rod.userData.hold = { S: 'R', at: ROD_AT };
  KC.late(em, () => { if (!rod.parent) return; const F = KC.handFrame(em, 'R', _FR);
    rod.position.set(...ROD_AT).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); rod.quaternion.copy(F.q).multiply(KC.STICK_R); rod.scale.setScalar(em.kH);
    if (kButt > 0.01) { const G = KC.handFrame(em, 'L', _FL), pl = _v.set(...ROD_AT).multiplyScalar(G.s).applyQuaternion(G.q).add(G.wr), want = _v2.copy(rod.position).sub(pl).normalize(), cur = _v3.set(0, 1, 0).applyQuaternion(rod.quaternion);
      _q.setFromUnitVectors(cur, want); _q2.identity().slerp(_q, kButt); rod.quaternion.premultiply(_q2); }
    rodSet(rod, bend, crank, ext); rod.updateMatrixWorld(true); if (then) then(rod); });
}
const poleOut = (yaw, S, down = 0.8, back = 0.3) => D(yaw, S === 'L' ? 0.75 : -0.75, -down, -back).normalize();
// the rod's way (world) at `el` degrees (up from level ahead; past 90 back over his shoulder), turned `az` (radians, + to
// his left), its swing tipped over to his right by `tau` (a sidearm cast)
function rodWay(yaw, el, az, tau, out = new THREE.Vector3()) { const e = el * Math.PI / 180, ce = Math.cos(e), se = Math.sin(e), st = Math.sin(tau), ca = Math.cos(az), sa = Math.sin(az);
  return D(yaw, -sa * ce - se * st * ca, se * Math.cos(tau), ca * ce - se * st * sa, out).normalize(); }
// under a beam or a low ceiling (the plan's `top`), from his fist at height py: the tip kept under it, by casting sidearm
// (tau) where there's room to his right, else by not lifting it so high (the most `el` may be); and not back over his
// shoulder with something behind him
function underCeil(st, py, kH) { const h = (st.top - 0.12 - py) / (ROD_LEN * kH), cap = st.back ? 999 : 84;
  if (!(h < 1)) return [0, cap];
  return st.side ? [Math.acos(Math.max(0, h)), cap] : [0, Math.min(cap, Math.asin(Math.max(0, h)) * 180 / Math.PI)]; }

// ======================================================================= GONE FISHING
// THE BEATS: the rod drawn out, his right foot back, squared up to the water; it goes over his shoulder and all his weight with it, his eyes still out front; the hips come through, a step,
// the whip, and his arms after the line; chin up to watch it fly, down with it as it lands; the wait: one leg, a hand up against the sun, a lean to see; the other leg; hang on... down he
// goes... and he STRIKES, right back off his feet: nothing; it goes out of him, a shake of the head; wound in, a pull of the rod to every few turns; the float swings up, he looks at it.
const CA_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.22,   3,   0,  -4,   3,  4,  2,   6,  6,  0,  16,  4,  2,  0],
  [0.48,   3,   5,  -7,   7,  6,  2,  14, 10,  2,   2, -4,  0,  0],      // (there)
  [0.70,  -4,  -5,  -5,   0,-10, -2,  -4,-18, -3,  -2, 10,  2,  0],
  [0.93,  -8, -13,  -9,  -5,-20, -4, -18,-34, -8,  -4, 26,  4,  0],      // (over his shoulder)
  [1.02,  -8, -13, -10,  -4,-17, -4, -19,-33, -8,  -5, 26,  4,  0],
  [1.16,   3,   8,  -6,  11, 14,  4,  24, 20,  5,  -6,-14,  0,  0],      // (the whip)
  [1.32,   6,  12,  -6,  12, 15,  4,  31, 24,  5, -14,-18, -2,  0],
  [1.54,   2,   8,  -3,   0,  6,  1,   2,  9,  0, -20, -4, -5,  0],      // (off it goes)
  [1.74,  -2,   4,  -7,   6,  0,  0,  12,  2,  0,  14,  0,  4,  0],      // (plop)
  [1.96,   6,   3,  -2,   0,  6,  5,   2, 10, -3,   6,  2, -6,  0],
  [2.20,   8,   9,  -5,   7,  8,  4,  20, 12, -2,   2,  4, -9,  0],      // (a look, a hand up against the sun)
  [2.44,  -5,   8,  -4,   4, -8, -5,  14,-10,  4,   4,-12,  8,  0],
  [2.66,  -4,  11,  -9,   9, -4, -2,  24, -6,  0,   8, -2,  2,  0],      // (hang on)
  [2.86,   1,  11, -11,  13,  2,  0,  30,  4,  0,   2,  2,  0,  0],
  [3.02,  -3, -14,  -5, -11, -9,  0, -25,-16, -2,   0, 12,  0,  0],      // (STRIKE)
  [3.17,  -1, -11,  -9,  -5, -5,  0, -15, -9,  0,  12,  8,  2,  0],
  [3.37,   3,  -4, -10,   7,  0,  2,  18,  0,  0,  30,  0,  7,  0],      // (nothing)
  [3.54,  -4,  -3,  -5,   2, -4, -3,   9, -6,  2,  12,-18, -8,  0],
  [3.70,   4,  -3,  -8,   3,  3,  3,  12,  5, -2,  14, 16,  5,  0],
  [3.94,  -5,  -9,  -6,  -5, -6, -3, -10, -9,  2,   4,  6, -5,  0],      // (wound in: back on it, forward as he winds)
  [4.16,   5,   1, -10,   7,  4,  3,  15,  6, -2,  10, -4,  5,  0],
  [4.38,  -5, -10,  -6,  -6, -6, -3, -12, -9,  2,   2,  6, -5,  0],
  [4.60,   5,   1,  -9,   7,  4,  3,  15,  6, -2,  12, -4,  3,  0],
  [4.86,  -2,  -5,  -2,  -5, -2, -1, -12, -4,  0, -10,  0, -2,  0],      // (up it comes)
  [5.06,   3,  -1,  -6,   4,  3,  2,   9,  4,  0,  20,  8,  6,  0],
  [5.37,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
// the middle of his right fist (to his left, up, ahead: from his own body as it stands) and the rod's way (degrees up from level, turned to his left)
const CA_ROD = keys([[0, -0.2, 0.98, 0.3, 52, -6], [0.3, -0.07, 1.16, 0.38, 60, 0], [0.5, -0.04, 1.12, 0.4, 30, 0], [0.72, -0.1, 1.34, 0.26, 84, -2], [0.93, -0.16, 1.55, 0.1, 128, -8], [1.03, -0.17, 1.56, 0.08, 133, -9], [1.16, -0.08, 1.36, 0.36, 40, 0], [1.3, -0.03, 1.12, 0.38, 10, 2], [1.52, -0.08, 1.14, 0.36, 26, 0], [1.76, -0.22, 1.04, 0.32, 16, -7], [2.0, -0.24, 1.07, 0.3, 24, -8],
  [2.22, -0.22, 1.03, 0.32, 15, -6], [2.46, -0.26, 1.06, 0.3, 24, -10], [2.7, -0.2, 1.02, 0.34, 12, -4], [2.88, -0.17, 0.98, 0.36, 5, -2], [3.02, -0.13, 1.36, 0.26, 82, 2], [3.17, -0.14, 1.28, 0.28, 66, 0], [3.38, -0.2, 1.04, 0.32, 24, -4], [3.66, -0.18, 1.05, 0.32, 26, -3], [3.94, -0.16, 1.14, 0.3, 48, 0], [4.16, -0.18, 1.04, 0.32, 24, -3], [4.38, -0.16, 1.15, 0.3, 50, 0], [4.6, -0.18, 1.04, 0.32, 26, -3], [4.86, -0.17, 1.18, 0.28, 70, 0], [5.06, -0.18, 1.08, 0.3, 58, -2], [5.36, -0.2, 0.98, 0.3, 52, -6]]);
const CA_L = armKeys([
  [0.00, ...HANG], [0.2, 40, 14, 70, 20, 0, 6], [1.3, 50, 14, 60, 20, 0, 6], [1.52, 30, 40, 56, -20, 0, 0], [1.74, 12, 24, 40, 0, 0, 8], [1.92, 60, 40, 100, 0, 30, 0], [2.6, 60, 36, 100, 0, 30, 0], [2.78, 20, 30, 60, 0, 20, 8], [2.9, 26, 34, 70, 0, 20, 6], [3.03, -10, 60, 40, -30, 10, -14], [3.18, 10, 52, 60, -30, -20, 0], [3.36, 8, 20, 30, 0, 0, 10], [3.55, 24, 22, 60, 10, 0, 6], [4.7, 30, 22, 60, 10, 0, 6], [4.9, 24, 20, 56, 10, 0, 6], [5.1, 14, 16, 40, 10, 0, 6], [5.34, ...HANG]]);
const HC = hands(), FC = feet();
// his left hand flat against his brow, looking out from under it; or over his eyes (k of the way from wherever the arm is)
function toBrow(em, H, yaw, k, sw, bob, low = 0) { if (k <= 0.001 || em.warm) return; const r = em.c.rag, kH = em.kH, d = r.parts.head.def; _pc.copy(d.center); _pc.y += (0.075 - low) * kH; _pc.x += 0.02 * kH; _pc.z += (0.155 - 0.02 * (low > 0)) * kH; const at = KC.fk(em, 'head', _pc, sw, bob, _pc), P0 = r.pose.uArmL, P1 = r.pose.lArmL; _q3.copy(P0); _q4.copy(P1);
  const al = low ? D(yaw, -0.45, 0.85, 0.05, _v4) : D(yaw, -0.93, 0.12, 0.3, _v4), bk = low ? D(yaw, 0.1, 0.15, 1, _v3) : D(yaw, 0.1, 0.92, 0.35, _v3); const [a, b] = KC.gripTo(em, 'L', at, [0, -0.012, -0.1], al.normalize(), bk.normalize(), poleOut(yaw, 'L', 0.9, 0), sw, bob);
  P0.copy(_q3.slerp(P0, k)); P1.copy(_q4.slerp(P1, k)); turned(H, 'L', a, b, k); }
export function cast(em, t) {
  const r = em.c.rag, kH = em.kH, fy = floorAt(r.root.x, r.root.z), s = stood(em), F = still(FC), k = kH;
  const st = plan(em, 'cast', fishPlan), yaw = st.yaw, spin = spinTo(em, yaw), sw = spin * (em.w ?? 1);
  const rod = em.prop('rod', rodModel), fl = em.prop('float', floatModel), line = em.prop('line', lineModel), rip = em.prop('rip', ripples), wake = em.prop('wake', ripples);
  const REL = 1.08, LAND = 1.72, IN0 = 3.68, IN1 = 4.62, UP1 = 4.88, D1 = em.dur || 5.4, far = Math.min(st.far, 1.95 * kH);      // (not too far out: in front of the emote camera)
  step(F.R, t, 0.28, 0.48, -0.05 * k, -0.18 * k, 0.06 * k); step(F.L, t, 1.03, 1.18, 0, 0.17 * k, 0.05 * k); step(F.R, t, 1.34, 1.54, 0.02 * k, 0.12 * k, 0.05 * k); step(F.R, t, 2.88, 3.04, -0.02 * k, -0.24 * k, 0.07 * k); step(F.L, t, 3.42, 3.6, 0, -0.17 * k, 0.05 * k); step(F.R, t, 4.66, 4.86, 0.05 * k, 0.3 * k, 0.06 * k);
  const bob = body(em, t, CA_B, F, s), b = CA_B(t); spun(em, s, sw); const wb = bob * (em.w ?? 1);
  K.face(em, { brow: 0.4 * bump(t, 1.2, 1.5, 2.7, 2.9) - 0.5 * bump(t, 1.96, 2.1, 2.6, 2.7) - 0.8 * bump(t, 2.92, 3.0, 3.1, 3.2) - 0.5 * bump(t, 3.2, 3.35, 4.2, 4.6), blink: 0.45 * bump(t, 1.96, 2.12, 2.56, 2.7) + 0.35 * bump(t, 3.25, 3.4, 3.6, 3.7), jaw: Math.max(0.5 * bump(t, 1.1, 1.2, 1.5, 1.7), t > 3.2 && t < 4.0 ? 0.5 + 0.4 * Math.abs(Math.sin(t * 13)) : 0) });
  // ---- the rod: where his fist has it (it goes with him), and his left hand: on the butt to throw it, on the crank to wind it in
  const g = CA_ROD(t), lean = b[6] * Math.PI / 180, p = P(em, yaw, fy, g[0] + F.sway / k, g[1] + bob / k - 0.42 * (1 - Math.cos(lean)), g[2] + F.shift / k + 0.4 * Math.sin(lean));
  const [tau, cap] = underCeil(st, p.y, kH), a = rodWay(yaw, Math.min(g[3], cap), g[4] * Math.PI / 180, tau), ext = ramp(t, 0.04, 0.34) * (1 - ramp(t, D1 - 0.38, D1 - 0.08));      // (his telescopic rod drawn out, and back in at the end)
  const wind = ramp(t, 3.5, 3.68) * (1 - ramp(t, 4.62, 4.84)), crank = t > IN0 ? Math.min(t, IN1 + 0.1) * 5.4 * Math.PI - IN0 * 5.4 * Math.PI : 0, both = ramp(t, 0.06, 0.28) * (1 - ramp(t, 1.28, 1.46));
  arm(em, HC, 'L', 1, CA_L(t)); spunHand(HC, 'L', sw);
  toBrow(em, HC, yaw, bump(t, 1.86, 2.06, 2.54, 2.74), sw, wb);
  const lMode = t > 2 ? 'crank' : 'butt', lk = lMode === 'crank' ? wind : both, H = rodHands(em, p, a, lk > 0 ? lMode : null, lk, crank, sw, wb, poleOut(yaw, 'R', 0.9, 0.1), poleOut(yaw, 'L', 0.8, 0.2));
  if (H.along.L) turned(HC, 'L', H.along.L, H.back.L, lk); HC.along.R = H.along.R; HC.back.R = H.back.R;
  const whip = ramp(t, 1.0, 1.16), snap = t > 1.16 && t < 1.8 ? 0.26 * Math.exp(-7 * (t - 1.16)) * Math.cos(26 * (t - 1.16)) : 0, hit = t > 2.94 && t < 3.6 ? 0.42 * Math.exp(-6 * (t - 2.94)) * Math.cos(20 * (t - 2.94)) : 0;
  rodLate(em, rod, lMode === 'butt' ? lk * lk * lk : 0, 0.16 * bump(t, 0.66, 0.9, 1.0, 1.05) * -1 + (whip > 0 && whip < 1 ? 0.36 * Math.sin(whip * Math.PI) : 0) - snap - hit - 0.14 * wind - 0.08 * (t > REL && t < LAND ? 1 : 0), crank, () => {
    // the float: hanging under the tip, flying out, on the water (plucked at as he strikes), coming back across it, up to the tip again
    const tip = rod.userData.tip.getWorldPosition(_v4), land = P(em, yaw, 0, 0, 0, far / kH), near = P(em, yaw, 0, 0, 0, 0.95);
    land.y = floorAt(land.x, land.z); near.y = floorAt(near.x, near.z);
    const hang = (o) => o.copy(tip).add(_v.set(0, -0.3 * kH, 0));
    let sag = 0.0;
    if (t < REL) { hang(fl.position); em._ianLaunch = (em._ianLaunch || new THREE.Vector3()).copy(fl.position); }
    else if (t < LAND) { const u = (t - REL) / (LAND - REL), s0 = em._ianLaunch || tip, arc = Math.max(0, Math.min(1.25 * kH, st.top - 0.15 - (s0.y + land.y) / 2));
      fl.position.copy(s0).lerp(land, u); fl.position.y = lerp(s0.y, land.y, u) + Math.sin(u * Math.PI) * arc; sag = 0.12; }
    else if (t < IN0) { fl.position.copy(land); fl.position.y += 0.004 * Math.max(0, Math.sin((t - LAND) * 6)) * Math.exp(-(t - LAND)) + 0.09 * kH * bump(t, 3.0, 3.06, 3.08, 3.2); sag = (0.32 - 0.3 * bump(t, 2.96, 3.02, 3.1, 3.4)) * kH; }
    else if (t < IN1) { const u = ss((t - IN0) / (IN1 - IN0)); fl.position.copy(land).lerp(near, u); fl.position.y = floorAt(fl.position.x, fl.position.z); sag = 0.22 * kH * (1 - u); }
    else { const u = ss((t - IN1) / (UP1 - IN1)), h = hang(_v3); fl.position.copy(near).lerp(h, u); fl.position.y = lerp(near.y, h.y, u) + 0.12 * Math.sin(u * Math.PI) * kH; }
    fl.scale.setScalar(kH * Math.max(0.001, 1 - ramp(t, D1 - 0.2, D1 - 0.06))); fl.rotation.set(0, yaw, t > LAND && t < IN0 ? 0.08 * Math.sin((t - LAND) * 3) + 0.5 * bump(t, 2.58, 2.66, 2.68, 2.78) - 0.6 * bump(t, 2.78, 2.86, 2.88, 2.98) : 0); fl.visible = true;
    lineSet(line, rod, _v2.copy(fl.position).add(_v.set(0, 0.002, 0)), sag, Math.min(fy, fl.position.y));
    ripplesAt(rip, land, t < 3.0 ? t - LAND : t - 3.02, kH, t < 3.0 ? 0.75 : 0.5);
    // a little wake behind it as it's wound in
    const wu = t > IN0 && t < IN1 ? ((t - IN0) % 0.32) / 0.32 : -1; wake.visible = false;
    if (wu >= 0) ripplesAt(wake, _v.copy(fl.position), wu * 0.9, kH, 0.35, false);
  }, ext);
  rod.visible = line.visible = true;
  em.at(t, 1.0, 'c', () => em.say('', null, 'whoosh')); em.at(t, LAND, 'p', () => em.say('*PLOP*', null, 'pop'));
  em.at(t, 3.2, 'q', () => em.say('...NOTHING. AGAIN.')); em.at(t, IN0, 'r', () => em.say('', null, 'reel'));
  A.shape(HC.hand.L, REST, FLAT, bump(t, 1.8, 2.0, 2.6, 2.74)); A.shape(HC.hand.L, HC.hand.L, SPLAY, bump(t, 2.9, 3.0, 3.2, 3.34)); if (lk > 0) A.shape(HC.hand.L, HC.hand.L, lMode === 'crank' ? KC.CURL.pen : KC.CURL.rod, lk);
  return { hand: { R: KC.CURL.rod, L: HC.hand.L }, along: HC.along, back: HC.back, spin, bob };
}

// ======================================================================= ANOTHER BOOT
// an old leather work boot, out of the lake: the upper (one shaped side view, thick and rounded), its sole (the front
// half hanging off, flapping), heel, laces criss-crossed up the front, weed hanging off it. Its origin under the heel's
// middle, the toe along +z
const bootTex = () => K.tex('ian_boot', 128, 128, (g, w, h) => { g.fillStyle = '#5a3a22'; g.fillRect(0, 0, w, h); let s = 3; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { g.fillStyle = rn() < 0.6 ? `rgba(40,26,14,${0.2 + rn() * 0.3})` : `rgba(120,96,60,${0.15 + rn() * 0.2})`; const x = rn() * w, y = rn() * h; g.beginPath(); g.ellipse(x, y, 2 + rn() * 7, 1 + rn() * 4, rn() * 3, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(70,80,40,0.35)'; g.fillRect(0, h * 0.78, w, h * 0.22); });
export function bootModel() {
  const g = new THREE.Group(), lea = std(0xffffff, { rough: 0.72, map: bootTex() }), sole = std(0x1c1914, { rough: 0.9 }), lace = std(0xb79a6a, { rough: 0.8 }), weed = std(0x3d6a2a, { rough: 0.7, side: THREE.DoubleSide });
  const up = K.geo('ian_bootup', () => { const s = new THREE.Shape(); s.moveTo(-0.062, 0.018); s.lineTo(0.17, 0.018); s.quadraticCurveTo(0.226, 0.02, 0.224, 0.05); s.quadraticCurveTo(0.22, 0.078, 0.17, 0.084);
    s.quadraticCurveTo(0.1, 0.09, 0.07, 0.13); s.lineTo(0.064, 0.245); s.quadraticCurveTo(0.0, 0.258, -0.058, 0.25); s.lineTo(-0.066, 0.1); s.quadraticCurveTo(-0.074, 0.03, -0.062, 0.018);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.074, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 4, curveSegments: 10 }); e.translate(0, 0, -0.037); e.rotateY(-Math.PI / 2); e.computeVertexNormals(); return e; });
  const add = (geo, m, x, y, z, rx = 0, par = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; par.add(o); return o; };
  add(up, lea, 0, 0, 0);
  // the opening at the top (dark inside), a pull tab at the back
  add(K.geo('ian_bootin', () => { const c = new THREE.CircleGeometry(1, 18); c.scale(0.046, 0.058, 1); c.rotateX(-Math.PI / 2); return c; }), std(0x120c08, { rough: 1 }), 0, 0.2665, 0.003);
  add(K.geo('ian_boottab', () => new THREE.TorusGeometry(0.016, 0.004, 5, 10, Math.PI)), lea, 0, 0.262, -0.07);
  // the heel and the sole: the back half on, the front half hanging off it (a hinge at its middle: 'flap')
  add(K.geo('ian_heel', () => new THREE.BoxGeometry(0.09, 0.022, 0.075)), sole, 0, 0.011, -0.03);
  add(K.geo('ian_soleb', () => new THREE.BoxGeometry(0.1, 0.012, 0.1)), sole, 0, 0.014, 0.03);
  const flap = new THREE.Group(); flap.name = 'flap'; flap.position.set(0, 0.012, 0.08); g.add(flap);
  add(K.geo('ian_solef', () => { const b = new THREE.BoxGeometry(0.1, 0.011, 0.15); b.translate(0, 0, 0.075); return b; }), sole, 0, 0, 0, 0, flap);
  // the laces up the front: crossed, through brass eyelets
  const eye = std(0xb08a3a, { rough: 0.3, metal: 0.8 });
  for (let i = 0; i < 5; i++) { const y = 0.1 + i * 0.03, z = 0.084 - i * 0.004;
    for (const sx of [-1, 1]) add(K.geo('ian_eyelet', () => new THREE.TorusGeometry(0.004, 0.0013, 4, 8)), eye, sx * 0.026, y, z + 0.004);
    const l = add(K.geo('ian_lace', () => new THREE.BoxGeometry(0.062, 0.0035, 0.004)), lace, 0, y + 0.013, z + 0.008); l.rotation.z = i % 2 ? 0.42 : -0.42; }
  const tongue = add(K.geo('ian_tongue', () => new THREE.BoxGeometry(0.044, 0.06, 0.008)), lea, 0, 0.27, 0.052); tongue.rotation.x = -0.35;
  // weed hanging off it: three ribbons over the top
  for (let i = 0; i < 3; i++) { const w = add(K.geo('ian_weed' + i, () => { const p = new THREE.PlaneGeometry(0.018, 0.16, 1, 8), v = p.attributes.position; for (let j = 0; j < v.count; j++) { const y = v.getY(j); v.setZ(j, Math.sin((y + 0.08) * 22 + i) * 0.012 + (0.08 - y) * 0.25); } p.computeVertexNormals(); return p; }), weed, (i - 1) * 0.03, 0.2 + i * 0.012, -0.05 + i * 0.05);
    w.rotation.set(0.25, i * 0.8, (i - 1) * 0.4); }
  g.userData.flap = flap;
  return g;
}

const BOOT_BOX = []; for (const x of [-0.065, 0.065]) for (const y of [-0.06, 0.29]) for (const z of [-0.085, 0.24]) BOOT_BOX.push(new THREE.Vector3(x, y, z));
// THE BEATS: the rod's nearly out of his hands: pulled a step towards the water, up on his toes, then he sits right back against it, winding as it gives; pulled again, the other way; back,
// further; a third time, nearly in; right down on his haunches, and he heaves: it flies out over his head and he goes staggering back, watching it come down; it lands: he jumps; bends to
// look... a hand over his face, his head going from side to side.
const BO_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.22,  -2,  -5,  -8,  -2, -4, -1,  -8, -4,  0,   6,  4,  0,  0],
  [0.46,   3,  14, -10,  11,  6,  2,  20,  8,  3,  -4, -4,  5,  6],      // (pulled)
  [0.80,  -4, -12, -13, -13, -8, -3, -25,-12, -4,  -4,  6, -8,  0],      // (back against it)
  [1.00,   0,  -7, -15,  -6,  0,  0, -14, -2,  0,   4,  0,  5,  0],
  [1.21,   7,  12, -10,  10, 12,  4,  18, 16,  5,  -6,-10,  9,  6],      // (pulled the other way)
  [1.52,  -7, -14, -16, -15,-13, -4, -31,-18, -6,  -6, 10,-10,  0],      // (back, further)
  [1.72,  -2,  -7, -13,  -6, -4, -1, -12, -6,  0,   4,  0,  4,  0],
  [1.94,   2,  17,  -6,  13,  4,  0,  25,  6,  0, -14, -2, -4, 16],      // (nearly in)
  [2.14,   4,   0, -14,   0,  6,  2,   0,  6,  2,  -2, -4,  6,  0],
  [2.42,   0,   1, -18,  14,  0,  0,  26,  0,  0,   6,  0,  0,  0],      // (right down)
  [2.64,   0, -12,  -1, -14, -2,  0, -34, -4,  0, -26,  0,  0, 12],      // (HEAVE)
  [2.82,   5, -19, -10,  -8,  6,  3, -22,  8,  4, -36,  6,  5,  0],
  [3.02,  -5, -22,  -7,  -9, -5, -3, -20, -6, -4, -38, -6, -6,  0],      // (over his head it goes)
  [3.24,   2, -19,  -5,  -2,  2,  2,  -4,  3,  0, -10,  2,  2,  0],
  [3.40,   0, -17, -10,   6,  0,  0,  12,  0,  0,  28,  0,  0,  0],
  [3.50,   0, -20,  -3,  -4,  0,  0,  -8,  4,  0,  22,  4, -4,  6],      // (it's down: he jumps)
  [3.74,   3, -10, -11,  11,  2,  2,  30,  4,  2,  34,  2,  8,  0],      // (what's that?)
  [3.96,   0, -11,  -7,   5,  0,  0,  16,  0,  0,  20, -4, -3,  0],
  [4.14,  -5, -10,  -9,   4, -6, -3,  15,-10,  3,  24,-14, -6,  0],      // (oh no)
  [4.32,   3,  -9,  -7,   4,  5,  2,  14,  8, -2,  22, 14,  4,  0],
  [4.50,  -4,  -6,  -6,   3, -4, -2,  11, -8,  2,  20,-12, -4,  0],
  [4.66,   1,  -2,  -4,   2,  2,  1,   6,  2,  0,  12,  4,  2,  0],
  [4.98,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
const BO_EL = keys([[0, 44, 0], [0.24, 58, 0], [0.48, 34, 5], [0.8, 74, 0], [1.0, 66, 2], [1.22, 34, 14], [1.52, 78, -2], [1.72, 60, 0], [1.95, 24, 0], [2.14, 48, 2], [2.42, 32, 0], [2.66, 96, 0], [2.86, 104, 0], [3.1, 88, 0], [3.4, 62, 0], [3.6, 46, -2], [3.86, 24, -6], [4.5, 28, -6], [4.96, 48, -4]]);
const BO_TURN = keys([[0.2, 0], [0.5, 0.5], [0.84, 1.2], [1.2, 3.6], [1.3, 3.7], [1.54, 4.4], [1.95, 7.2], [2.1, 7.4], [2.36, 8.4]]);      // (his crank's turns: fast as the rod comes down, hardly at all as it's dragged)
const BO_L = armKeys([[0.00, ...HANG], [0.2, 40, 16, 70, 20, 0, 6], [2.8, 60, 20, 60, 20, 0, 6], [3.24, 50, 30, 60, 0, 0, 0], [3.42, 36, 44, 74, -10, 30, 0], [3.52, 60, 54, 90, -20, 60, 10], [3.76, 20, 24, 50, 0, 0, 6], [4.0, 60, 30, 110, 10, 0, 0], [4.55, 56, 30, 110, 10, 0, 0], [4.94, ...HANG]]);
const HB = hands(), FB = feet(), _bA = new THREE.Vector3(), _bB = new THREE.Vector3(), _bC = new THREE.Vector3();
export function boot(em, t) {
  const r = em.c.rag, kH = em.kH, fy = floorAt(r.root.x, r.root.z), s = stood(em), F = still(FB), k = kH;
  const st = plan(em, 'boot', fishPlan), yaw = st.yaw, spin = spinTo(em, yaw), sw = spin * (em.w ?? 1);
  const rod = em.prop('rod', rodModel), line = em.prop('line', lineModel), bt = em.prop('boot', bootModel), rip = em.prop('rip', ripples), sp = em.prop('splash', ripples), lp = em.prop('land', ripples);
  const OUT = 2.62, LAND = 3.42, D1 = em.dur || 5.0, far = Math.min(2.1 * kH, Math.max(1.5 * kH, st.far)), nearZ = Math.min(0.95, far / kH * 0.45);
  step(F.L, t, 0.28, 0.45, 0.02 * k, 0.2 * k, 0.05 * k); step(F.R, t, 0.62, 0.8, -0.05 * k, -0.14 * k, 0.05 * k); step(F.L, t, 1.04, 1.2, 0.03 * k, 0.05 * k, 0.05 * k); step(F.R, t, 1.34, 1.5, -0.02 * k, -0.08 * k, 0.05 * k); step(F.R, t, 1.78, 1.94, 0, 0.2 * k, 0.05 * k); step(F.R, t, 2.08, 2.26, 0, -0.16 * k, 0.05 * k);
  step(F.L, t, 2.66, 2.82, 0, -0.34 * k, 0.07 * k); step(F.R, t, 2.86, 3.02, 0.02 * k, -0.14 * k, 0.07 * k); step(F.L, t, 3.08, 3.22, -0.02 * k, -0.1 * k, 0.05 * k); step(F.L, t, 3.5, 3.68, -0.03 * k, 0.19 * k, 0.05 * k); step(F.R, t, 4.4, 4.58, 0.05 * k, 0.32 * k, 0.05 * k);
  const bob = body(em, t, BO_B, F, s), b = BO_B(t); spun(em, s, sw); const wb = bob * (em.w ?? 1);
  // ---- the rod: its butt in his belly, his right fist up it from there, all of it going with him; then let down
  const g = BO_EL(t), slump = ramp(t, 3.5, 3.86), lean = b[6] * Math.PI / 180, bz = F.shift / k, hb = P(em, yaw, fy, F.sway / k - 0.02, 1.0 + bob / k, 0.23 + bz + 0.08 * Math.sin(lean), _bA), [tau, cap] = underCeil(st, hb.y + 0.4 * kH, kH), a = rodWay(yaw, Math.min(g[0], cap), g[1] * Math.PI / 180, tau, _bB);
  const p = _bC.copy(hb).addScaledVector(a, 0.4 * kH).lerp(P(em, yaw, fy, F.sway / k - 0.2, 1.02 + bob / k, 0.3 + bz + 0.3 * Math.sin(lean), _v), slump), ext = ramp(t, 0.04, 0.34) * (1 - ramp(t, D1 - 0.38, D1 - 0.08));
  const crank = BO_TURN(t)[0] * Math.PI * 2, on = ramp(t, 0.06, 0.28) * (1 - ramp(t, 3.1, 3.3)), two = ramp(t, 2.36, 2.5), hide = bump(t, 3.84, 4.06, 4.5, 4.74);
  arm(em, HB, 'L', 1, BO_L(t)); spunHand(HB, 'L', sw); toBrow(em, HB, yaw, hide, sw, wb, 0.075);
  // (his left hand: winding; let go of the crank and on the butt with the other for the heave)
  const H = rodHands(em, p, a, on > 0 ? two : null, on, crank, sw, wb, poleOut(yaw, 'R', 0.85, 0.15), poleOut(yaw, 'L', 0.8, 0.25));
  if (H.along.L) turned(HB, 'L', H.along.L, H.back.L, on); HB.along.R = H.along.R; HB.back.R = H.back.R;
  const pull = b[1] > 0 ? 1 : 0; void pull; const fight = t < OUT ? 1 : 0;
  K.face(em, { jaw: t < 1.6 ? 1.2 + 0.6 * Math.abs(Math.sin(t * 11)) : Math.max(0.25, 1.05 * bump(t, 2.4, 2.6, 3.2, 3.5), 0.5 * bump(t, 3.6, 3.8, 4.1, 4.4)), brow: fight ? -0.8 : 0.8 * bump(t, 2.66, 2.8, 3.6, 3.9) - 0.6 * ramp(t, 3.7, 3.95), blink: 0.4 * slump + 0.3 * bump(t, 2.3, 2.42, 2.5, 2.6) });
  const bend = t < OUT ? -(0.5 + 0.42 * clamp01((g[0] - 24) / 50) + 0.25 * bump(t, 2.44, 2.56, 2.7, 2.8)) * ramp(t, 0, 0.3) : -0.95 * Math.exp(-6 * (t - OUT)) * Math.cos(14 * (t - OUT)) * (1 - slump);
  const water = P(em, yaw, 0, 0.0, 0, far / kH); water.y = floorAt(water.x, water.z);
  const landAt = P(em, yaw, 0, -0.04, 0, nearZ); landAt.y = floorAt(landAt.x, landAt.z);
  rodLate(em, rod, on * on * on * two * two * two, bend, crank, () => {
    // the boot: under the water till it comes out over his head and lands at his feet, tumbling, dripping
    let u = -1;
    if (t < OUT) bt.visible = false;
    else { bt.visible = true; u = Math.min(1, (t - OUT) / (LAND - OUT)); const kk = ss(u);
      const arc = Math.max(0.3 * kH, Math.min(1.9 * kH, st.top - 0.4 * kH - (water.y + landAt.y) / 2));      // (over his head, under the ceiling)
      bt.position.copy(water).lerp(landAt, u); bt.position.y = lerp(water.y, landAt.y, u) + (Math.sin(u * Math.PI) * arc + 0.02 * kH) * (u < 1 ? 1 : 0);
      bt.rotation.set(u < 1 ? (1 - kk) * -Math.PI * 2.2 : 0, yaw + 0.5 + 0.6 * kk, u < 1 ? 0.4 * Math.sin(u * 9) : 0);
      const sq = t > LAND ? 1 - 0.12 * Math.exp(-10 * (t - LAND)) * Math.cos(22 * (t - LAND)) : 1; bt.scale.set(kH, kH * sq, kH);
      bt.userData.flap.rotation.x = t > LAND ? 0 : 0.22 + 0.22 * Math.sin(t * 17);      // (flapping in the air; slapped shut as it lands on it)
      // (not into the floor as it lands: its lowest corner on it)
      if (u < 1) { bt.updateMatrixWorld(true); let low = Infinity; for (const c of BOOT_BOX) low = Math.min(low, _v.copy(c).applyMatrix4(bt.matrixWorld).y); const fl = Math.min(landAt.y, water.y) + 0.004; if (low < fl) bt.position.y += fl - low; } }
    const end = bt.visible ? bt.localToWorld(_v.set(0, 0.25, -0.06)) : water;
    lineSet(line, rod, end, t < OUT ? 0.0 : u < 1 ? 0.05 : 0.18 * kH, fy);
    // the water churning where the line goes in, a splash as it comes out, and a puddle where it lands
    const ch = t < OUT ? ((t % 0.42) / 0.42) * 1.2 : -1; ripplesAt(rip, water, ch, kH, 0.6);
    ripplesAt(sp, water, t - OUT, kH, 0.75); ripplesAt(lp, landAt, t - LAND, kH, 0.55);
  }, ext);
  em.at(t, 0.3, 'a', () => em.say('IT\'S A BIG ONE! IT\'S A BIG ONE!!')); em.at(t, 0.4, 'w', () => em.say('', null, 'whoosh'));
  em.at(t, OUT, 'o', () => em.say('', null, 'soggy')); em.at(t, LAND, 'l', () => em.say('', null, 'land'));
  em.at(t, 3.6, 'c', () => em.say('...A BOOT. AGAIN. CANVEY LAKE.'));
  A.shape(HB.hand.L, REST, SPLAY, bump(t, 3.36, 3.48, 3.6, 3.76)); A.shape(HB.hand.L, HB.hand.L, FLAT, hide); if (on > 0) A.shape(HB.hand.L, HB.hand.L, two > 0.5 ? KC.CURL.rod : KC.CURL.pen, on);
  return { hand: { R: KC.CURL.rod, L: HB.hand.L }, along: HB.along, back: HB.back, spin, bob };
}

// ======================================================================= BURGER FLIP
// his kettle barbecue: its origin on the floor under the middle, +z away from him (to whoever's watching). The grate
// 0.69 up; the lid hung on its side hook; Weber on the front
const GRATE = 0.693;
const markTex = () => K.tex('ian_patty', 128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#6b3a1c'); gr.addColorStop(0.8, '#5a2e14'); gr.addColorStop(1, '#3a1c0c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  let s = 5; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 400; i++) { g.fillStyle = rn() < 0.5 ? 'rgba(40,18,6,0.35)' : 'rgba(150,90,50,0.3)'; g.fillRect(rn() * w, rn() * h, 2, 2); }
  g.strokeStyle = 'rgba(25,10,2,0.85)'; g.lineWidth = 7; g.lineCap = 'round'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(w / 2 + i * 22 - 40, 10); g.lineTo(w / 2 + i * 22 + 40, h - 10); g.stroke(); } });
const sideTex = () => K.tex('ian_pattyside', 64, 16, (g, w, h) => { g.fillStyle = '#5c2f15'; g.fillRect(0, 0, w, h); let s = 9; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 120; i++) { g.fillStyle = rn() < 0.5 ? 'rgba(30,12,4,0.4)' : 'rgba(170,110,70,0.35)'; g.fillRect(rn() * w, rn() * h, 2, 1); } }, { repeat: true });
export function pattyModel() {
  const geo = K.geo('ian_patty', () => { const c = new THREE.CylinderGeometry(0.05, 0.052, 0.016, 22, 1); const p = c.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.035 * Math.sin(a * 5) + 0.02 * Math.sin(a * 11); p.setX(i, x * k); p.setZ(i, z * k); } c.computeVertexNormals(); return c; });
  const side = std(0xffffff, { rough: 0.8, map: sideTex() }), top = std(0xffffff, { rough: 0.65, map: markTex() });
  const m = new THREE.Mesh(geo, [side, top, top]); m.rotation.order = 'YXZ'; return m;
}
export function sausageModel() { const g = new THREE.Group(), m = new THREE.Mesh(K.geo('ian_sausage', () => { const c = new THREE.CapsuleGeometry(0.0125, 0.085, 5, 12); c.rotateZ(Math.PI / 2); return c; }), std(0x8a4a24, { rough: 0.5 }));
  g.add(m); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(K.geo('ian_sausband', () => { const c = new THREE.CylinderGeometry(0.0128, 0.0128, 0.006, 10, 1, true); c.rotateZ(Math.PI / 2); return c; }), std(0x2e160a, { rough: 0.6 })); b.position.x = (i - 1) * 0.03; g.add(b); } return g; }
function coalsGeo() { return K.geo('ian_coals', () => { const parts = []; let s = 13; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 38; i++) { const a = rn() * Math.PI * 2, rr = Math.sqrt(rn()) * 0.19, b = new THREE.SphereGeometry(0.022, 6, 4); b.scale(1, 0.62, 0.8); b.rotateY(rn() * 3); b.translate(Math.cos(a) * rr, 0.585 + 0.012 * rn() + (0.19 - rr) * 0.08, Math.sin(a) * rr); parts.push(b.toNonIndexed()); }
  return merge(parts); }); }
function merge(list) { const n = list.reduce((s, g) => s + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of list) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return m; }
export function bbqModel() {
  const g = new THREE.Group(), enamel = std(0x0e0e10, { rough: 0.28, metal: 0.25, side: THREE.DoubleSide }), alu = std(0xaab0b6, { rough: 0.35, metal: 0.8 }), chrome = std(0x9ea2a6, { rough: 0.3, metal: 0.9 }), blk = std(0x161616, { rough: 0.6 });
  const add = (geo, m, x, y, z, par = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); par.add(o); return o; };
  // the bowl, its rolled rim, the two side handles
  add(K.geo('ian_bowl', () => new THREE.LatheGeometry([[0, 0.47], [0.08, 0.474], [0.16, 0.494], [0.22, 0.53], [0.258, 0.58], [0.279, 0.64], [0.287, 0.7]].map(([r, y]) => new THREE.Vector2(r, y)), 36)), enamel, 0, 0, 0);
  add(K.geo('ian_rim', () => { const t = new THREE.TorusGeometry(0.287, 0.0055, 6, 48); t.rotateX(Math.PI / 2); return t; }), chrome, 0, 0.7, 0);
  for (const sx of [-1, 1]) { const h = add(K.geo('ian_bhandle', () => new THREE.BoxGeometry(0.03, 0.022, 0.12)), blk, sx * 0.322, 0.655, 0); for (const dz of [-0.045, 0.045]) add(K.geo('ian_bbrk', () => new THREE.BoxGeometry(0.04, 0.006, 0.008)), chrome, sx * 0.3, 0.655, dz); h.rotation.y = 0; }
  // the coals glowing in the bottom (its own material: they flicker), the ash under them
  add(K.geo('ian_ash', () => { const c = new THREE.CircleGeometry(0.205, 24); c.rotateX(-Math.PI / 2); return c; }), std(0x6f6a66, { rough: 1 }), 0, 0.582, 0);
  const coal = add(coalsGeo(), new THREE.MeshStandardMaterial({ color: 0x2a1c16, roughness: 0.9, emissive: 0xff4a12, emissiveIntensity: 0.9 }), 0, 0, 0); coal.name = 'coals';
  // the grate: a ring and its bars (one shape)
  add(K.geo('ian_grate', () => { const parts = [], ring = new THREE.TorusGeometry(0.272, 0.0035, 5, 40); ring.rotateX(Math.PI / 2); ring.translate(0, 0.69, 0); parts.push(ring.toNonIndexed());
    for (let i = -6; i <= 6; i++) { const x = i * 0.04, L = 2 * Math.sqrt(0.272 * 0.272 - x * x), b = new THREE.CylinderGeometry(0.0028, 0.0028, L, 5); b.rotateX(Math.PI / 2); b.translate(x, 0.69, 0); parts.push(b.toNonIndexed()); }
    for (const z of [-0.12, 0.12]) { const L = 2 * Math.sqrt(0.272 * 0.272 - z * z), b = new THREE.CylinderGeometry(0.0032, 0.0032, L, 5); b.rotateZ(Math.PI / 2); b.translate(0, 0.684, z); parts.push(b.toNonIndexed()); }
    return merge(parts); }), chrome, 0, 0, 0);
  // three legs (two with wheels), the wire rack between them
  const feet = [];
  for (const [i, ang] of [[0, Math.PI / 2], [1, Math.PI / 2 + 2.094], [2, Math.PI / 2 - 2.094]]) {
    const top = new THREE.Vector3(Math.cos(ang) * 0.17, 0.5, Math.sin(ang) * 0.17), foot = new THREE.Vector3(Math.cos(ang) * 0.29, i ? 0.065 : 0.014, Math.sin(ang) * 0.29), L = top.distanceTo(foot);
    const leg = add(K.geo('ian_leg|' + i, () => new THREE.CylinderGeometry(0.011, 0.011, L, 10)), alu, 0, 0, 0); leg.position.copy(top).add(foot).multiplyScalar(0.5); leg.quaternion.setFromUnitVectors(Y, top.clone().sub(foot).normalize());
    if (i) { const w = add(K.geo('ian_wheel', () => { const c = new THREE.CylinderGeometry(0.065, 0.065, 0.03, 18); c.rotateZ(Math.PI / 2); return c; }), blk, foot.x, 0.065, foot.z); w.rotation.y = -ang; add(K.geo('ian_hub', () => { const c = new THREE.CylinderGeometry(0.025, 0.025, 0.034, 12); c.rotateZ(Math.PI / 2); return c; }), chrome, foot.x, 0.065, foot.z).rotation.y = -ang; }
    else add(K.geo('ian_foot', () => new THREE.CylinderGeometry(0.016, 0.018, 0.02, 10)), blk, foot.x, 0.01, foot.z);
    feet.push(new THREE.Vector3(Math.cos(ang) * 0.255, 0.2, Math.sin(ang) * 0.255)); }
  for (let i = 0; i < 3; i++) { const a = feet[i], b = feet[(i + 1) % 3], L = a.distanceTo(b), bar = add(K.geo('ian_rack', () => new THREE.CylinderGeometry(0.004, 0.004, 0.44, 6)), chrome, 0, 0, 0); bar.position.copy(a).add(b).multiplyScalar(0.5); bar.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); bar.scale.y = L / 0.44; }
  // the lid, hung on its hook on the side (its handle out)
  const lid = new THREE.Group(); lid.position.set(0.3, 0.56, -0.02); lid.rotation.set(0, 0, -Math.PI / 2 + 0.12); g.add(lid);
  add(K.geo('ian_lid', () => new THREE.LatheGeometry([[0.292, 0], [0.288, 0.05], [0.27, 0.12], [0.225, 0.19], [0.15, 0.245], [0.06, 0.27], [0, 0.274]].map(([r, y]) => new THREE.Vector2(r, y)), 36)), enamel, 0, 0, 0, lid);
  add(K.geo('ian_lidh', () => new THREE.BoxGeometry(0.14, 0.024, 0.03)), blk, 0, 0.31, 0, lid);
  for (const sx of [-1, 1]) add(K.geo('ian_lidp', () => new THREE.BoxGeometry(0.008, 0.04, 0.02)), chrome, sx * 0.05, 0.29, 0, lid);
  add(K.geo('ian_vent', () => new THREE.CylinderGeometry(0.035, 0.035, 0.006, 16)), chrome, 0, 0.274, 0, lid);
  // the badge on the front
  const badge = K.textPlane('Weber', 0.04, { color: '#ffffff', bg: '#c8102e', radius: 0.3, pad: 0.3, lit: true, font: 'Georgia, "Times New Roman", serif', weight: 700, italic: true });
  badge.position.set(0, 0.6, 0.272); badge.rotation.x = -0.2; g.add(badge);
  return K.shine(g);
}
// the spatula: the handle (riveted wood, a hanging hole), the ferrule, the shank cranked down, the slotted blade
// angled so it lies flat with the handle 29 degrees down. Its frame as the rod's (+y up the handle, the blade beyond)
const BLADE_BETA = 0.5, SHANK = 0.07, SHANK_DIP = 0.35;
const SH_END = new THREE.Vector3(0, 0.062 + SHANK * Math.cos(SHANK_DIP), -SHANK * Math.sin(SHANK_DIP));
export const BLADE_MID = SH_END.clone().add(new THREE.Vector3(0, Math.cos(BLADE_BETA), Math.sin(BLADE_BETA)).multiplyScalar(0.058));
export const SPAT_AT = [0.0, -0.016, -0.071];
export function spatulaModel() {
  const g = new THREE.Group(), wood = std(0x6a3c1c, { rough: 0.55 }), steel = std(0xc3c8cd, { rough: 0.28, metal: 0.9 }), dark = std(0x1a1a1a, { rough: 0.6 });
  const add = (geo, m, par = g) => { const o = new THREE.Mesh(geo, m); par.add(o); return o; };
  add(K.geo('ian_sph', () => { const b = new THREE.CapsuleGeometry(0.0115, 0.11, 4, 10); b.scale(1, 1, 0.75); b.translate(0, -0.012, 0); return b; }), wood);
  for (const y of [-0.035, 0.012]) for (const sx of [-1, 1]) { const rv = add(K.geo('ian_rivet', () => { const c = new THREE.CylinderGeometry(0.0032, 0.0032, 0.0025, 8); c.rotateZ(Math.PI / 2); return c; }), steel); rv.position.set(sx * 0.0115, y, 0); }
  const hole = add(K.geo('ian_hole', () => { const c = new THREE.CylinderGeometry(0.004, 0.004, 0.0185, 10); return c.rotateZ(Math.PI / 2); }), dark); hole.position.set(0, -0.06, 0);
  const fer = add(K.geo('ian_fer', () => new THREE.CylinderGeometry(0.009, 0.0105, 0.014, 12)), steel); fer.position.y = 0.055;
  const sh = add(K.geo('ian_shank', () => new THREE.BoxGeometry(0.013, SHANK, 0.0032)), steel); sh.position.set(0, 0.062 + SHANK / 2 * Math.cos(SHANK_DIP), -SHANK / 2 * Math.sin(SHANK_DIP)); sh.rotation.x = -SHANK_DIP;
  const blade = add(K.geo('ian_blade', () => { const s = new THREE.Shape(), W = 0.044, L = 0.116, r = 0.012; s.moveTo(-0.012, 0); s.lineTo(0.012, 0); s.lineTo(W, 0.03); s.lineTo(W, L - r); s.quadraticCurveTo(W, L, W - r, L); s.lineTo(-W + r, L); s.quadraticCurveTo(-W, L, -W, L - r); s.lineTo(-W, 0.03); s.lineTo(-0.012, 0);
    for (const x of [-0.02, 0, 0.02]) { const h = new THREE.Path(); h.moveTo(x - 0.0035, 0.045); h.lineTo(x + 0.0035, 0.045); h.lineTo(x + 0.0035, 0.095); h.lineTo(x - 0.0035, 0.095); h.lineTo(x - 0.0035, 0.045); s.holes.push(h); }
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.0016, bevelEnabled: false }); e.translate(0, 0, -0.0008); e.rotateX(-Math.PI / 2); return e; }), steel);
  // (the shape's own y runs along the blade, rotated to lie along -z; then turned up BLADE_BETA from the handle's line)
  blade.position.copy(SH_END); blade.rotation.x = BLADE_BETA - Math.PI / 2 + Math.PI / 2; blade.rotation.order = 'XYZ';
  blade.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, Math.cos(BLADE_BETA), Math.sin(BLADE_BETA)));
  return K.shine(g);
}
// THE BARBECUE'S SPOT: in front of him if it fits (68cm across, nothing in it to a metre up), else turned a bit, else
// to the side, behind; nowhere: no barbecue (he flips the burger off the spatula itself)
function bbqPlan(room, x, z, yaw, fy, k) {
  for (const tr of [0, 0.5, -0.5, 1.05, -1.05, 1.57, -1.57, 2.4, -2.4, 3.14]) for (const d of [0.62, 0.56]) {
    const yw = yaw + tr, s = Math.sin(yw), c = Math.cos(yw), cx = x + (s * d + c * 0.15) * k, cz = z + (c * d - s * 0.15) * k;      // (the bowl, and the lid hung on its left)
    if (!room || !anyHit(room, cx, cz, yw, 0.34 * k + MARGIN, 0.48 * k + MARGIN, 0.05, 1.05)) return { yaw: yw, d, bbq: true, y: floorAt(x + s * d * k, z + c * d * k) };
  }
  return { yaw, d: 0.62, bbq: false, y: fy };
}
// THE BEATS, the same job three times and never the same twice. The first: bent right in to see under it, a dip, and the whole of him goes into the flick, his heels off the floor; he watches it
// over, a pat, a hand to waft the smoke off. The second, a shuffle along, off the other foot, his hip in it and his other arm out like a dancer's. The third he doesn't even look at: his eyes
// are on you. Then the spatula goes up, a kiss off the ends of his fingers: PERFECT.
const FL_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.20,  -3,  -2,  -5,   4, -4, -2,  12, -8,  2,  26, -8,  0,  0],
  [0.44,  -5,   2,  -9,   8, -6, -3,  25,-10,  4,  40,-12, 10,  0],      // (in under it)
  [0.68,  -3,   1, -13,  11, -2, -1,  29, -4,  2,  42, -6,  6,  0],      // (down...
  [0.84,   1,  -5,   0,  -7,  6,  3,  -5,  8, -2,  -8,  4, -4, 11],      // and up)
  [0.99,   2,  -5,  -3,  -2,  2,  1,  -6,  2,  0, -20,  0, -6,  4],
  [1.14,  -2,   0, -10,   8, -4, -2,  22, -6,  2,  38, -8,  4,  0],      // (a pat)
  [1.28,  -4,   2,  -7,   7, -8, -3,  26,-14,  3,  30,-10, -4,  0],
  [1.46,   5,  -4,  -3,  -3,  8,  4,  -4, 14, -3,   4, 16,  8,  0],      // (the smoke)
  [1.66,   7,   0,  -8,   6, 10,  4,  20, 14, -4,  36, 12, -8,  0],
  [1.92,   5,   2, -13,  11,  6,  3,  29, 10, -6,  42,  8, -6,  0],
  [2.09,   7,  -5,   1,  -7, 16, 11,  -6, -6,-10,  -8,-10, 12, 12],      // (his hip in it)
  [2.25,   4,  -5,  -4,  -2,  6,  5,  -5,  0, -4, -20,  4,  6,  4],
  [2.39,   2,   1, -10,   8,  2,  1,  23,  4, -2,  36,  6, -4,  0],      // (a pat)
  [2.54,   5,   2,  -7,   7,  8,  3,  26, 12, -4,  28,  6,  6,  0],
  [2.72,  -5,  -4,  -3,  -2, -8, -4,  -2,-12,  4,   6,-14, -8,  0],      // (his brow)
  [2.92,  -3,  -1,  -8,   6, -4, -2,  18, -2,  2,  24,  4,  6,  0],
  [3.15,   3,   1, -12,  10,  4,  2,  24, 10, -3,   2, 14, 12,  0],      // (not even looking)
  [3.34,   0,  -6,   1,  -8, -4, -1, -10, -8,  2, -10,  6, 14, 13],
  [3.50,  -2,  -5,  -4,  -2,  0, -1,  -4,  0,  1,  -4,  2,  6,  0],
  [3.64,   3,   0, -10,   8,  4,  2,  20,  8, -2,  22, 10, -4,  0],      // (a pat)
  [3.84,   2,  -4,  -6,   5,  4,  1,  14,  8, -1,  26,  8, -5,  0],      // (a look at it)
  [4.04,   3,  -5,  -9,   5,  5,  2,   8,  8, -2,  10,  6,  6,  0],
  [4.24,  -5,  -7,   0,  -8,-10, -4, -17,-14,  5, -14, -2,-12,  9],      // (PERFECT)
  [4.42,  -4,  -6,  -6,  -2, -6, -3,  -8, -8,  3,  -4, -2, -4,  0],
  [4.62,   4,  -5,  -2,  -5,  7,  3, -12,  9, -3,  -8,  8,  9,  5],
  [4.82,   2,  -4,  -6,   2,  2,  1,   2,  3,  0,  10,  2,  2,  0],
  [5.16,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
const FL_L = armKeys([
  [0.00, ...HANG], [0.2, 0, 34, 72, 0, 0, 0], [0.6, 0, 36, 70, 0, 0, 0], [0.86, 20, 64, 50, -30, 40, -10], [1.0, 10, 46, 70, -20, 40, 6], [1.2, 50, 30, 70, 0, 60, 0], [1.34, 66, 44, 46, -20, 70, -16], [1.46, 70, 12, 60, 20, 70, 20], [1.58, 64, 46, 44, -20, 70, -16], [1.78, 20, 40, 56, 0, 30, 6], [1.94, 6, 34, 60, 0, 20, 6], [2.12, 30, 86, 40, -40, 40, -16], [2.28, 24, 70, 56, -30, 30, 6], [2.44, 40, 36, 80, 0, 20, 6],
  [2.62, 74, 40, 124, 40, 30, 10], [2.84, 60, 40, 118, 30, 30, 10], [3.0, 10, 34, 74, 0, 0, 0], [3.3, 0, 38, 66, 0, 0, 0], [3.72, 0, 36, 70, 0, 0, 0], [3.94, 60, 24, 118, 30, 0, 0], [4.14, 70, 22, 132, 34, 0, 10], [4.28, 74, 48, 54, -34, -40, -20], [4.46, 60, 46, 74, -30, -50, -4], [4.62, 66, 52, 60, -34, -50, -14], [4.8, 34, 30, 60, 0, -10, 4], [5.14, ...HANG]]);
const HF = hands(), FF = feet(), KISS = { thumb: 0.42, index: 0.46, middle: 0.44, ring: 0.5, pinky: 0.56 };
const SPOTS = [[-0.1, 0.0], [0.07, -0.07], [0.1, 0.09]];      // (the three burgers on the grate: x his left, z away from him)
export function flip(em, t) {
  const r = em.c.rag, kH = em.kH, fy = floorAt(r.root.x, r.root.z), s = stood(em), F0 = still(FF), k = kH;
  const st = plan(em, 'flip', bbqPlan), yaw = st.yaw, spin = spinTo(em, yaw), sw = spin * (em.w ?? 1), d = st.d;
  const bbq = em.prop('bbq', bbqModel), sp = em.prop('spatula', spatulaModel), puffs = [K.puff(em, 'smoke0', 7), K.puff(em, 'smoke1', 7)];
  const pats = [0, 1, 2].map(i => em.prop('patty' + i, pattyModel)), sau = [0, 1].map(i => em.prop('sausage' + i, sausageModel));
  // his feet: a shuffle along to the next one, each way; and his weight going into each flick
  step(F0.R, t, 0.1, 0.28, -0.05 * k, 0, 0.05 * k); step(F0.L, t, 1.36, 1.54, 0.09 * k, 0, 0.05 * k); step(F0.R, t, 1.6, 1.76, 0.07 * k, 0, 0.05 * k); step(F0.R, t, 2.58, 2.76, -0.09 * k, 0, 0.05 * k); step(F0.L, t, 2.82, 2.98, -0.05 * k, 0, 0.05 * k); step(F0.R, t, 4.04, 4.22, -0.04 * k, -0.08 * k, 0.06 * k); step(F0.L, t, 4.68, 4.84, -0.04 * k, 0, 0.05 * k); step(F0.R, t, 4.88, 5.04, 0.11 * k, 0.08 * k, 0.05 * k);
  const bob = body(em, t, FL_B, F0, s); spun(em, s, sw); const wb = bob * (em.w ?? 1);
  // the barbecue, and where each burger sits on it (world)
  const by = st.bbq ? st.y : fy, base = P(em, yaw, by, 0, 0, d);
  bbq.visible = st.bbq; bbq.position.copy(base); bbq.rotation.set(0, yaw, 0); bbq.scale.setScalar(kH);
  const coal = bbq.getObjectByName('coals'); if (coal && coal.material.emissiveIntensity !== undefined) coal.material.emissiveIntensity = 0.85 + 0.22 * Math.sin(t * 13) * Math.sin(t * 7.3 + 1);
  const spotW = (i, out) => st.bbq ? P(em, yaw, by, SPOTS[i][0], GRATE + 0.008, d + SPOTS[i][1], out) : P(em, yaw, fy, -0.1, 1.02, 0.5, out);
  for (let i = 0; i < 2; i++) { const s = sau[i]; s.visible = st.bbq; P(em, yaw, by, -0.17 + i * 0.05, GRATE + 0.0125, d + 0.13, s.position); s.rotation.set(0, yaw + 0.1 * i, (t * 0.4 + i) % 1 < 0.02 ? 0.4 : 0); s.scale.setScalar(kH); }
  // the flips: under it, flick, over, down; one burger each go
  const F = 1.25, T0 = 0.35, NF = 3, n = Math.min(NF - 1, Math.max(0, Math.floor((t - T0) / F))), u = t < T0 ? 0 : t > T0 + NF * F ? 1 : ((t - T0) / F) - n, done = t > T0 + NF * F - 0.1;
  const slide = ss(clamp01((u - 0.04) / 0.26)), flick = bump(u, 0.3, 0.38, 0.44, 0.6), press = bump(u, 0.66, 0.74, 0.8, 0.9), rest = done ? ramp(t, T0 + NF * F - 0.1, T0 + NF * F + 0.14) : 0, home = ramp(t, 4.74, 5.12);
  const i = n % 3, spot = spotW(i, new THREE.Vector3());
  // where the blade goes (world): behind the burger, slid under it, lifted with the flick; pressing it down after
  const toMe = D(yaw, 0, 0, -1), side = D(yaw, 1, 0, 0);
  const bladeAt = spot.clone().addScaledVector(toMe, 0.09 * kH * (1 - slide)).add(_v.set(0, (-0.006 + 0.03 * (1 - slide) * (u < 0.3 ? 1 : 0) + 0.11 * flick + 0.02 * press) * kH, 0));
  if (u > 0.6 && u < 0.92) bladeAt.y = spot.y + (0.002 + 0.03 * (1 - press) * ramp(u, 0.6, 0.7)) * kH;
  if (u >= 0.92 || rest > 0) bladeAt.copy(spotW((n + 1) % 3, _v2)).addScaledVector(toMe, 0.12 * kH).add(_v.set(0, 0.05 * kH, 0)).lerp(P(em, yaw, fy, lerp(-0.4, -0.26, home), lerp(1.86, 1.0, home), lerp(0.3, 0.36, home), _v3), rest);      // (held up, for all to see)
  // the handle's way: towards the burger and down so the blade's flat; the flick tips it up
  const dir = D(yaw, 0.18 * (SPOTS[i][0] + 0.1), 0, 1).normalize(), pitch = -BLADE_BETA - 0.05 + 0.75 * flick - 0.15 * press + (1.75 - 1.6 * home) * rest;
  const a = dir.clone().multiplyScalar(Math.cos(pitch)).add(_v.set(0, Math.sin(pitch), 0)).normalize();
  // the fist from there: the blade's middle back along the spatula (as his hand will turn it)
  const q0 = KC.handQ(_v.copy(a).multiplyScalar(0.6).add(_v2.set(0, -0.7, 0)).normalize(), side.clone().negate(), _q).multiply(KC.STICK_R);
  const grip = bladeAt.clone().sub(_v3.copy(BLADE_MID).multiplyScalar(kH).applyQuaternion(q0));
  const [alR, bkR] = KC.gripStick(em, 'R', grip, SPAT_AT, a, poleOut(yaw, 'R', 0.9, 0.25), sw, wb);
  // his left arm: on his hip, out to balance, wafting the smoke off, across his brow, a kiss off the ends of his fingers
  arm(em, HF, 'L', 1, FL_L(t)); onHip(em, HF, 'L', 1, Math.max(bump(t, 0.14, 0.34, 0.66, 0.82), bump(t, 2.96, 3.16, 3.66, 3.84)), bob); spunHand(HF, 'L', sw);
  toBrow(em, HF, yaw, bump(t, 2.5, 2.66, 2.74, 2.92), sw, wb);
  const kiss = bump(t, 3.88, 4.08, 4.14, 4.24); if (kiss > 0 && !em.warm) { _pc.copy(K.lips(r)); _pc.z += 0.035 * kH; const at = KC.fk(em, 'head', _pc, sw, wb, _pc), P0 = r.pose.uArmL, P1 = r.pose.lArmL; _q3.copy(P0); _q4.copy(P1); const [a1, b1] = KC.gripTo(em, 'L', at, [0, -0.03, -0.15], D(yaw, -0.5, 0.75, -0.45, _v4).normalize(), D(yaw, 0.3, 0.35, 1, _v3).normalize(), poleOut(yaw, 'L', 1, 0), sw, wb);
    P0.copy(_q3.slerp(P0, kiss)); P1.copy(_q4.slerp(P1, kiss)); turned(HF, 'L', a1, b1, kiss); }
  A.shape(HF.hand.L, REST, SPLAY, Math.max(bump(t, 0.74, 0.86, 1.0, 1.1), bump(t, 2.0, 2.12, 2.26, 2.4), bump(t, 4.18, 4.26, 4.6, 4.8))); A.shape(HF.hand.L, HF.hand.L, FLAT, Math.max(bump(t, 1.14, 1.3, 1.6, 1.76), bump(t, 2.48, 2.64, 2.76, 2.9))); A.shape(HF.hand.L, HF.hand.L, KISS, bump(t, 3.84, 4.0, 4.15, 4.22));
  HF.along.R = alR; HF.back.R = bkR;
  K.face(em, { jaw: rest > 0 ? 0.6 * bump(t, 4.2, 4.3, 4.6, 4.8) : 0.15 + 0.35 * flick, brow: 0.5 * flick + 0.8 * rest, blink: 0.15 + 0.6 * bump(t, 3.98, 4.08, 4.14, 4.2), smile: 0.4 * bump(t, 3.0, 3.15, 4.7, 5.0) });
  // the burgers: on the grate; this go's one on the blade from under it to the flick, then over through the air
  sp.userData.hold = { S: 'R', at: SPAT_AT };
  KC.late(em, () => { if (!sp.parent) return; const Fh = KC.handFrame(em, 'R', _FR);
    sp.position.set(...SPAT_AT).multiplyScalar(Fh.s).applyQuaternion(Fh.q).add(Fh.wr); sp.quaternion.copy(Fh.q).multiply(KC.STICK_R); sp.scale.setScalar(kH); sp.updateMatrixWorld(true);
    const blade = sp.localToWorld(_v.copy(BLADE_MID).add(_v2.set(0, -Math.sin(BLADE_BETA), Math.cos(BLADE_BETA)).multiplyScalar(0.0098)));
    for (let j = 0; j < 3; j++) { const pt = pats[j], home = spotW(j, _v3); pt.scale.setScalar(kH);
      let flipN = 0; for (let m = 0; m < NF; m++) if (m % 3 === j && t > T0 + m * F + 0.6 * F) flipN++;
      if (!st.bbq) { home.copy(blade); if (j !== i) { pt.visible = false; continue; } }      // (no barbecue: the one burger, flipped off the spatula and caught on it)
      pt.position.copy(home); pt.rotation.set(flipN * Math.PI, yaw, 0); pt.visible = true;
      if (j !== i || done) continue;
      if (u > 0.12 && u <= 0.42) { pt.position.copy(blade); pt.quaternion.copy(sp.quaternion).multiply(_q2.setFromAxisAngle(X, Math.PI / 2 + BLADE_BETA + flipN * Math.PI)); (em._ianTossFrom || (em._ianTossFrom = new THREE.Vector3())).copy(blade); }
      else if (u > 0.42 && u < 0.6) { const v = (u - 0.42) / 0.18, s0 = em._ianTossFrom || home; pt.position.copy(s0).lerp(home, v); pt.position.y = lerp(s0.y, home.y, v) + Math.sin(v * Math.PI) * 0.2 * kH;
        pt.rotation.set(flipN * Math.PI + v * Math.PI, yaw, 0.15 * Math.sin(v * Math.PI)); }
      else if (u >= 0.6) { const sq = 1 - 0.25 * Math.exp(-14 * (u - 0.6) * F) * Math.abs(Math.cos(30 * (u - 0.6) * F)); pt.scale.set(kH * (2 - sq), kH * sq, kH * (2 - sq)); }
    }
    // smoke off the one that's just landed, and a bit off the grill all along
    const s0 = (t - T0 - 0.6 * F) % F, k0 = t > T0 + 0.6 * F && st.bbq ? s0 / 0.9 : -1;
    K.puffAt(puffs[0], _v.copy(spot).add(_v2.set(0, (0.04 + 0.25 * Math.max(0, k0)) * kH, 0)), 0.18 * kH, k0);
    const k1 = st.bbq ? ((t + 0.4) % 1.3) / 1.3 : -1; K.puffAt(puffs[1], P(em, yaw, by, 0.05, GRATE + 0.05 + 0.35 * Math.max(0, k1), d + 0.05, _v3), 0.22 * kH, k1);
  });
  // the words and the sounds: the sizzle of it all, each flick and each landing
  em.at(t, 0.2, 'g', () => em.say('', null, 'grill'));
  for (let m = 0; m < NF; m++) { em.at(t, T0 + (m + 0.36) * F, 'f' + m, () => em.say(['FLIP!', 'SIZZLE!', 'HEALTHY? NEVER.'][m], null, 'whoosh')); em.at(t, T0 + (m + 0.6) * F, 's' + m, () => em.say('', null, 'sizzle')); }
  em.at(t, 4.22, 'p', () => em.say('PERFECT!'));
  return { hand: { R: KC.CURL.rod, L: HF.hand.L }, along: HF.along, back: HF.back, spin, bob };
}

// ======================================================================= SHOUTING ABUSE
// a matchday programme, rolled up tight (his left hand): glossy cover printed round it, the rolled ends showing the
// pages spiralling in
const progTex = () => K.tex('ian_prog', 256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0b2a6a'); gr.addColorStop(0.55, '#1446a8'); gr.addColorStop(1, '#0b2a6a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f2c230'; g.fillRect(0, h * 0.62, w, h * 0.12); g.fillStyle = '#ffffff'; g.font = '900 30px Arial Black, Arial'; g.textAlign = 'center'; g.fillText('MATCHDAY', w * 0.5, h * 0.36);
  g.font = '700 15px Arial'; g.fillText('OFFICIAL PROGRAMME  £4', w * 0.5, h * 0.56); g.fillStyle = '#0b2a6a'; g.font = '900 12px Arial'; g.fillText('CANVEY ISLAND FC v CONCORD RANGERS', w * 0.5, h * 0.71);
  g.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = 0; x < w; x += 9) g.fillRect(x, 0, 1, h); });
const rollTex = () => K.tex('ian_roll', 64, 64, (g, w, h) => { g.fillStyle = '#efeae0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,60,80,0.55)'; g.lineWidth = 1.5; g.beginPath();
  for (let a = 0; a < Math.PI * 12; a += 0.1) { const rr = 2 + a * 0.75; g.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } g.stroke(); });
export function programmeModel() { const m = new THREE.Mesh(K.geo('ian_prog', () => new THREE.CylinderGeometry(0.019, 0.019, 0.25, 18)), [std(0xffffff, { rough: 0.35, map: progTex() }), std(0xffffff, { rough: 0.8, map: rollTex() }), std(0xffffff, { rough: 0.8, map: rollTex() })]); const g = new THREE.Group(); g.add(m); return g; }
const PROG_AT = [0.0, -0.016, -0.071];
// THE BEATS, one to a line, and he means every one: a step in and three jabs of the finger, the programme shaken over his head; round to one side, arms out (did you SEE that?), and round to
// the other; both fists up and a stamp, and the other foot; wound right round and OFF he sends him, twice; crouched, a finger to his own eyes, at the ref, and it all goes up: his arms,
// his chin, his heels, the steam; and he turns away from it, shaking his head. (Sixty-odd and a big man: his weight goes first, the rest of him after it.)
const AB_B = bodyKeys([
  [0.00,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0],
  [0.17,  -5,  -6,  -7,   3,-12, -2,   0,-20, -3,   8, 10,  0,  0],
  [0.35,   3,  10,  -9,   8,  9,  2,  20, 16,  2,  -4, -4,  5,  0],      // (one)
  [0.48,   1,   6,  -5,   4,  3,  0,  10,  4,  0,   3,  6, -2,  0],
  [0.60,   3,  11,  -9,   8, 10,  2,  21, 18,  3,  -6, -6, -6,  0],      // (two)
  [0.73,   1,   7,  -6,   5,  3,  0,  11,  4,  0,   2,  4,  4,  0],
  [0.85,   4,  13, -11,  10, 12,  3,  25, 21,  4, -10, -4, -7,  0],      // (three)
  [1.00,  -2,   2,  -5,   3, -6, -2,   6, -8, -2,   4,-10,  2,  0],
  [1.17,  -8,   1,  -2,  -4,-20, -5,  -9,-30, -6,  -6,-44, 10,  0],      // (did you SEE that?)
  [1.32,  -7,   1,  -5,   0,-16, -4,  -3,-24, -4,   3,-30,  0,  0],
  [1.54,   7,   2,  -3,  -3, 18,  5,  -8, 28,  6,  -7, 42,-10,  0],
  [1.70,   7,   0,  -9,   6, 10,  4,  12, 14,  2,  12, 14,  0,  0],
  [1.84,   7,  -4,   0,  -8,  0,  4, -14,  4,  2, -16,  4,  2,  4],
  [1.95,   0,   6, -13,  12, -4,  0,  28, -6, -2,   0, -2, -4,  0],      // (stamp)
  [2.08,  -5,   3,  -7,   6, -2, -3,  14, -2,  0,   4,  2,  4,  0],
  [2.21,  -7,  -3,   0,  -7,  4, -4, -12, -2, -2, -14,  0, -2,  4],
  [2.33,   0,   6, -13,  12,  6,  0,  28,  8,  2,   2,  2,  5,  0],      // (and the other)
  [2.50,   5,   0,  -8,   6, 14,  3,  14, 26,  2,   4, 20,  4,  0],
  [2.66,   7,  -1,  -9,   6, 20,  4,  12, 38,  4,  -2, 26,  6,  0],
  [2.84,  -9,   3,  -4,   0,-18, -5,   4,-40, -8,  -8,-50, -6,  0],      // (OFF)
  [2.98,  -6,   1,  -8,   4,-12, -3,  12,-26, -4,   0,-34,  2,  0],
  [3.12, -10,   4,  -4,   0,-20, -6,   4,-42, -9, -10,-52, -8,  0],      // (go on)
  [3.30,  -2,  -2, -11,  10, -2,  0,  20, -6,  0,  16, -4,  0,  0],
  [3.50,   3,   5, -11,   8,  4,  2,  18,  8,  2,  -2,  2, 10,  0],      // (are you...)
  [3.64,   2,   9, -10,   9,  8,  1,  22, 14,  2,  -8, -4, -6,  0],
  [3.84,  -1,  -8,   1,  -9,  0,  0, -22,  0, -2, -28,  0,  0, 12],      // (BLIND?!)
  [3.99,  -6,  -5,  -6,  -1, -5, -4, -12, -8, -5, -16,-14,-10,  0],
  [4.14,   5,  -5,  -1,  -5,  6,  4, -18,  8,  5, -24, 14, 10,  0],
  [4.31,  -3,  -2,  -8,   6,-10, -2,  12,-20, -2,  20,-26, -4,  0],
  [4.44,  -1,   0,  -4,   3, -8,  0,   7,-14,  0,  12,  4,  4,  0],
  [4.58,   0,   0,   0,   0,  0,  0,   0,  0,  0,   0,  0,  0,  0]]);
const AB_R = armKeys([
  [0.00, ...HANG], [0.18, 14, 34, 112, 0, 30, 10], [0.33, 70, 8, 30, 0, 44, -4], [0.47, 46, 18, 92, 0, 36, 10], [0.58, 76, 8, 22, 0, 46, -4], [0.72, 50, 18, 92, 0, 36, 10], [0.83, 84, 6, 12, 0, 48, -6], [0.98, 44, 32, 66, -20, 0, 4],
  [1.15, 24, 58, 44, -52, -64, -12], [1.33, 16, 42, 64, -46, -50, 2], [1.52, 34, 60, 48, -54, -66, -10], [1.68, 50, 30, 96, -10, 0, 6], [1.83, 122, 48, 80, -34, 0, 0], [1.93, 26, 22, 34, 0, 40, 8], [2.06, 44, 28, 70, 0, 20, 4], [2.2, 114, 46, 86, -34, 0, 0], [2.31, 20, 24, 36, 0, 40, 8],
  [2.46, 36, 18, 84, 20, 40, 6], [2.62, 54, 12, 92, 38, 50, 10], [2.83, 76, 38, 12, 0, 46, -8], [2.97, 62, 30, 66, 10, 40, 10], [3.1, 82, 48, 6, -12, 44, -8], [3.3, 44, 32, 96, 0, 20, 0], [3.48, 78, 26, 128, 44, 10, 30], [3.62, 82, 8, 12, 0, 46, -4], [3.82, 146, 36, 38, -10, 10, -16], [3.98, 128, 52, 66, -20, 0, 6], [4.12, 150, 34, 34, -10, 10, -14],
  [4.32, 56, 34, 60, -10, -20, 6], [4.55, ...HANG]]);
const AB_L = armKeys([
  [0.00, ...HANG], [0.16, 34, 30, 60, 0, 0, 4], [0.34, 100, 48, 76, -24, 10, 0], [0.47, 122, 48, 48, -20, 10, -8], [0.58, 100, 50, 84, -34, 10, 8], [0.7, 124, 48, 48, -20, 10, -8], [0.82, 100, 50, 86, -34, 10, 8], [0.97, 84, 52, 64, -30, 0, 0], [1.18, 34, 62, 50, -50, -50, -8], [1.36, 24, 46, 70, -46, -40, 2], [1.56, 26, 66, 38, -54, -56, -10],
  [1.7, 60, 46, 84, -20, 0, 6], [1.86, 130, 50, 74, -34, 0, 0], [1.98, 28, 26, 28, 0, 30, 8], [2.11, 52, 30, 72, 0, 10, 4], [2.24, 122, 50, 78, -34, 0, 0], [2.36, 24, 28, 30, 0, 30, 8], [2.52, 6, 40, 62, 0, 0, 6], [2.68, -14, 38, 56, 0, 0, 8], [2.86, 28, 56, 74, 10, 10, 0], [3.0, 10, 40, 84, 10, 0, 6], [3.14, 30, 58, 70, 10, 10, 0],
  [3.33, 42, 34, 100, 0, 0, 6], [3.52, 36, 40, 96, 0, 0, 4], [3.68, 70, 40, 104, 0, 0, 4], [3.87, 154, 34, 32, 0, 0, -12], [4.03, 134, 52, 64, -10, 0, 6], [4.17, 156, 34, 28, 0, 0, -12], [4.36, 62, 36, 64, 0, 0, 6], [4.56, ...HANG]]);
const HA = hands(), FA = feet();
export function abuse(em, t) {
  const r = em.c.rag, kH = em.kH, yaw = r.yaw, s = stood(em), F = still(FA), k = kH, dur = em.dur || 4.6;
  const prog = em.prop('prog', programmeModel), steam = [K.puff(em, 'steamL', 6), K.puff(em, 'steamR', 6)];
  const LINES = ['#@%&*!', 'YOU ABSOLUTE ****!', '[BLEEP] [BLEEP]!', '%$#@ OFF!', 'REF! ARE YOU ****ING BLIND?!'], T = (i) => 0.3 + i * 0.8;
  const li = Math.max(0, Math.min(4, Math.floor((t - 0.3) / 0.8))), lu = clamp01((t - T(li)) / 0.8), talk = t > 0.3 && lu < 0.7;
  step(F.L, t, 0.17, 0.35, 0.02 * k, 0.2 * k, 0.06 * k); step(F.R, t, 1.66, 1.93, -0.02 * k, 0.05 * k, 0.17 * k); step(F.L, t, 2.09, 2.31, 0, 0, 0.16 * k); step(F.R, t, 2.66, 2.84, -0.12 * k, 0.02 * k, 0.05 * k); step(F.R, t, 3.26, 3.42, 0.12 * k, -0.02 * k, 0.05 * k); step(F.L, t, 3.98, 4.14, -0.02 * k, -0.2 * k, 0.05 * k); step(F.R, t, 4.24, 4.42, 0.02 * k, -0.05 * k, 0.05 * k);
  const bob = body(em, t, AB_B, F, s);
  K.face(em, { jaw: talk ? 1.2 + 0.8 * Math.abs(Math.sin(t * 17)) : 0.3, brow: -1 + 0.9 * bump(t, 4.2, 4.35, 4.5, 4.6), blink: 0.25 });
  arm(em, HA, 'L', 1, AB_L(t)); arm(em, HA, 'R', -1, AB_R(t));
  // (his right hand: a finger out for the ref and for the way off, open for the crowd, a fist for the stamps)
  const pt = Math.max(bump(t, 0.14, 0.26, 0.9, 1.0), bump(t, 2.52, 2.66, 3.16, 3.3), bump(t, 3.36, 3.46, 3.68, 3.76)), fist = bump(t, 1.62, 1.76, 2.38, 2.5);
  A.shape(HA.hand.R, REST, SPLAY, Math.max(bump(t, 1.0, 1.12, 1.56, 1.66), bump(t, 3.72, 3.82, 4.2, 4.34))); A.shape(HA.hand.R, HA.hand.R, FIST, fist); A.shape(HA.hand.R, HA.hand.R, A.POINT, pt);
  KC.hold(em, prog, 'L', PROG_AT, [0, 0, -Math.PI / 2], (p) => p.scale.multiplyScalar(Math.max(0.001, ramp(t, 0.02, 0.16) * (1 - ramp(t, dur - 0.16, dur - 0.03)))));
  // steam out of his ears on the last one
  const hp = K.fk(em, 'head', bob).p;
  for (const [i, sx] of [[0, 1], [1, -1]]) { const u = clamp01((t - T(4) - 0.2 - i * 0.12) / 0.7); K.puffAt(steam[i], _v2.copy(hp).add(D(yaw, sx * 0.1 * kH, 0.0, -0.01, _v3)).add(_v4.set(0, 0.06 * u * kH, 0)), 0.12 * kH, u > 0 && u < 1 ? u : -1); }
  for (let i = 0; i < 5; i++) em.at(t, T(i), 'w' + i, () => em.say(LINES[i], null, i % 2 ? 'whistle' : 'thwack'));
  return { hand: { L: KC.CURL.rod, R: HA.hand.R }, along: HA.along, back: HA.back, bob };
}
