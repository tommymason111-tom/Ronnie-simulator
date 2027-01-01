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
import { anyHit, clearRun, floorAt } from './space.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const lerp = (a, b, k) => a + (b - a) * k;
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3();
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
  if (L && lk > 0) {
    // the rod's turn as his right hand will hold it, then where the butt and the crank's knob will be
    KC.handQ(_pa.set(...alR).applyAxisAngle(Y, em.c.rag.yaw), _pb.set(...bkR).applyAxisAngle(Y, em.c.rag.yaw), _qa).multiply(KC.STICK_R);
    const butt = _pc.copy(p).addScaledVector(a, -0.24 * kH);
    let tgt = butt, axis = a;
    if (L === 'crank') { tgt = knobAt(p, _qa, kH, crank, _v4); axis = _v3.set(-1, 0, 0).applyQuaternion(_qa); }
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
export function cast(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, fy = floorAt(r.root.x, r.root.z);
  const st = plan(em, 'cast', fishPlan), yaw = st.yaw, spin = spinTo(em, yaw), sw = spin * (em.w ?? 1);
  const rod = em.prop('rod', rodModel), fl = em.prop('float', floatModel), line = em.prop('line', lineModel), rip = em.prop('rip', ripples), wake = em.prop('wake', ripples);
  // the beats: back over the shoulder, the whip forward, the float flying out, the wait, the sigh, the wind in
  const back = ramp(t, 0.3, 0.82), whip = ramp(t, 0.97, 1.13), sigh = bump(t, 2.95, 3.25, 3.6, 3.9), reel = ramp(t, 3.25, 3.55) * (1 - ramp(t, 4.3, 4.6));
  const REL = 1.06, LAND = 1.72, IN0 = 3.4, IN1 = 4.2, UP1 = 4.4, far = Math.min(st.far, 1.95 * kH);      // (not too far out: in front of the emote camera)
  // his right fist and the rod's way (elevation up from level; past 90 it's back over his shoulder)
  // the casting hold (both hands, the butt in front of his belly) over his shoulder and whipped through; then held at
  // his right hip pointing at the float (the butt beside his hip), his left hand off it till he winds in
  const K0 = [-0.04, 1.26, 0.4, 50, 0.0], KB = [-0.1, 1.45, 0.16, 112, 0.05], KF = [-0.06, 1.27, 0.42, 35, 0.0], KH = [-0.26, 1.04, 0.36, 16, -0.13];
  const hip = ramp(t, 1.25, 1.75), k = K0.map((v, j) => lerp(lerp(lerp(v, KB[j], back), KF[j], whip), KH[j], hip));
  let [px, py, pz, el, az] = k;
  el += 5 * reel - 2 * sigh; py -= 0.03 * sigh;
  const [tau, cap] = underCeil(st, fy + py * kH, kH), a = rodWay(yaw, Math.min(el, cap), az, tau);
  const ext = ss(ramp(t, 0.04, 0.34)) * (1 - ss(ramp(t, 4.42, 4.72)));      // (his telescopic rod drawn out, and back in at the end)
  // his body: feet planted (the right one back), the weight back then into it; watching the float; the sigh
  em.legsStand(0.13, 0.08 + 0.05 * whip); r.aim('uLegR', -0.15, -1, -0.12); r.aim('lLegR', -0.12, -1, -0.04);
  Pz.pelvis.setFromAxisAngle(Y, -0.12 * back * (1 - whip));
  Pz.chest.setFromAxisAngle(X, -0.1 * back * (1 - whip) + 0.12 * whip * (1 - hip * 0.6) + 0.1 * sigh).multiply(_q.setFromAxisAngle(Y, -0.16 * back * (1 - whip) + 0.04 * whip));
  const look = t < REL ? 0.1 : t < LAND ? lerp(0.0, 0.28, ramp(t, REL, LAND)) : 0.28 + 0.06 * sigh - 0.1 * ramp(t, IN0, IN1);
  Pz.head.setFromAxisAngle(X, look - 0.05 * back * (1 - whip) + 0.25 * sigh).multiply(_q.setFromAxisAngle(Z, 0.06 * sigh));
  K.face(em, { brow: 0.4 * ramp(t, LAND, 2.2) * (1 - sigh) - 0.6 * sigh, blink: 0.35 * sigh, jaw: t > 3.0 && t < 3.9 ? 0.5 + 0.4 * Math.abs(Math.sin(t * 13)) : 0 });
  const p = P(em, yaw, fy, px, py, pz), crank = reel > 0 ? (t - 3.3) * 6 * Math.PI * Math.min(1, reel * 2) : 0;
  const lMode = reel > 0.02 ? 'crank' : 'butt', lk = lMode === 'crank' ? reel : 1 - ramp(t, 1.25, 1.5);
  em.standArms('L', 1, [0.2, -1, 0.1], [0.14, -1, 0.24]);      // (his left arm at his side when it's not on the rod)
  const H = rodHands(em, p, a, lMode, lk, crank, sw, 0, poleOut(yaw, 'R', 0.9, 0.1), poleOut(yaw, 'L', 0.8, 0.2));
  rodLate(em, rod, lMode === 'butt' ? lk * lk * lk : 0, (whip > 0 && whip < 1 ? 0.32 * Math.sin(whip * Math.PI) : 0) - (t > 1.13 && t < 1.6 ? 0.22 * Math.exp(-7 * (t - 1.13)) * Math.cos(26 * (t - 1.13)) : 0) - 0.12 * reel - 0.08 * (t > REL && t < LAND ? 1 : 0), crank, () => {
    // the float: hanging under the tip, flying out, on the water, coming back across it, up to the tip again
    const tip = rod.userData.tip.getWorldPosition(_v4), land = P(em, yaw, 0, 0, 0, far / kH), near = P(em, yaw, 0, 0, 0, 0.95);
    land.y = floorAt(land.x, land.z); near.y = floorAt(near.x, near.z);
    const hang = (o) => o.copy(tip).add(_v.set(0, -0.3 * kH, 0));
    let sag = 0.0;
    if (t < REL) { hang(fl.position); em._ianLaunch = (em._ianLaunch || new THREE.Vector3()).copy(fl.position); }
    else if (t < LAND) { const u = (t - REL) / (LAND - REL), s0 = em._ianLaunch || tip, arc = Math.max(0, Math.min(1.25 * kH, st.top - 0.15 - (s0.y + land.y) / 2));
      fl.position.copy(s0).lerp(land, u); fl.position.y = lerp(s0.y, land.y, u) + Math.sin(u * Math.PI) * arc; sag = 0.12; }
    else if (t < IN0) { fl.position.copy(land); fl.position.y += 0.004 * Math.max(0, Math.sin((t - LAND) * 6)) * Math.exp(-(t - LAND)); sag = 0.32 * kH; }
    else if (t < IN1) { const u = ss((t - IN0) / (IN1 - IN0)); fl.position.copy(land).lerp(near, u); fl.position.y = floorAt(fl.position.x, fl.position.z); sag = 0.22 * kH * (1 - u); }
    else { const u = ss((t - IN1) / (UP1 - IN1)), h = hang(_v3); fl.position.copy(near).lerp(h, u); fl.position.y = lerp(near.y, h.y, u) + 0.12 * Math.sin(u * Math.PI) * kH; }
    fl.scale.setScalar(kH); fl.rotation.set(0, yaw, t > LAND && t < IN0 ? 0.08 * Math.sin((t - LAND) * 3) : 0); fl.visible = true;
    lineSet(line, rod, _v2.copy(fl.position).add(_v.set(0, 0.002, 0)), sag, Math.min(fy, fl.position.y));
    ripplesAt(rip, land, t - LAND, kH, 0.75);
    // a little wake behind it as it's wound in
    const wu = t > IN0 && t < IN1 ? ((t - IN0) % 0.32) / 0.32 : -1; wake.visible = false;
    if (wu >= 0) ripplesAt(wake, _v.copy(fl.position), wu * 0.9, kH, 0.35, false);
  }, ext);
  rod.visible = line.visible = true;
  em.at(t, 0.98, 'c', () => em.say('', null, 'whoosh')); em.at(t, LAND, 'p', () => em.say('*PLOP*', null, 'pop'));
  em.at(t, 3.0, 'q', () => em.say('...NOTHING. AGAIN.')); em.at(t, IN0, 'r', () => em.say('', null, 'reel'));
  return { hand: { R: KC.CURL.rod, L: lk < 0.3 ? 'open' : lMode === 'crank' ? KC.CURL.pen : KC.CURL.rod }, along: H.along, back: H.back, spin };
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
export function boot(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, fy = floorAt(r.root.x, r.root.z);
  const st = plan(em, 'boot', fishPlan), yaw = st.yaw, spin = spinTo(em, yaw), sw = spin * (em.w ?? 1);
  const rod = em.prop('rod', rodModel), line = em.prop('line', lineModel), bt = em.prop('boot', bootModel), rip = em.prop('rip', ripples), sp = em.prop('splash', ripples), lp = em.prop('land', ripples);
  const OUT = 2.62, LAND = 3.42, far = Math.min(2.1 * kH, Math.max(1.5 * kH, st.far)), nearZ = Math.min(0.95, far / kH * 0.45);
  // the fight: pumping the rod up (leaning back), winding as it comes down; then the big heave; then the slump
  const fight = t < OUT ? 1 : 0, cyc = ((t - 0.2) / 0.9) % 1, pump = t < 2.45 ? Math.sin(Math.max(0, t - 0.2) / 0.9 * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5 : 0;
  const heave = bump(t, 2.42, 2.66, 3.2, 3.6), slump = ramp(t, 3.55, 3.9), palm = bump(t, 3.65, 3.95, 4.3, 4.55);
  const el = (50 + 24 * pump) * (1 - heave) + 84 * heave, elev = lerp(el, 20, slump);
  // the butt in his belly while he fights it, the fist up the rod from there
  const belly = P(em, yaw, fy, -0.02, 1.0 - 0.04 * heave, 0.25), [tau, cap] = underCeil(st, belly.y + 0.4 * kH, kH), a = rodWay(yaw, Math.min(elev, cap), 0.06, tau);
  const ext = ss(ramp(t, 0.04, 0.34)) * (1 - ss(ramp(t, 4.42, 4.72)));
  const p = slump > 0 ? belly.clone().addScaledVector(a, 0.4 * kH).lerp(P(em, yaw, fy, -0.12, 1.02, 0.34), slump) : belly.addScaledVector(a, 0.4 * kH);
  const winding = t > 0.25 && t < 2.45 && Math.cos(Math.max(0, t - 0.2) / 0.9 * Math.PI * 2 - Math.PI / 2) < 0.2;      // (as the rod comes down)
  const crank = (t < 2.45 ? Math.max(0, t - 0.25) * 5.5 * Math.PI : 2.2 * 5.5 * Math.PI);
  // his body: leaning back against it, knees bent; the heave right back; then the slump and the hand to his face
  em.legsStand(0.16, 0.22 * (1 - slump) + 0.12 * heave);
  r.aim('uLegR', -0.17, -1, -0.2 * (1 - slump)); r.aim('lLegR', -0.14, -1, -0.12 * (1 - slump));
  Pz.pelvis.setFromAxisAngle(X, -0.06 * (1 - slump));
  Pz.chest.setFromAxisAngle(X, (-0.18 - 0.08 * pump) * (1 - heave) * (1 - slump) - 0.32 * heave + 0.14 * slump).multiply(_q.setFromAxisAngle(Z, 0.04 * Math.sin(t * 9) * fight));
  Pz.head.setFromAxisAngle(X, (0.12 - 0.05 * pump) * (1 - heave) - 0.35 * heave * (1 - ramp(t, 3.0, 3.4)) + 0.42 * slump - 0.1 * palm);
  K.face(em, { jaw: t < 1.6 ? 1.2 + 0.6 * Math.abs(Math.sin(t * 11)) : 0.25 + 0.8 * heave, brow: fight ? -0.8 : -0.6 * slump, blink: 0.4 * slump });
  const lMode = slump > 0.2 ? null : heave > 0.2 || !winding ? 'butt' : 'crank';
  const H = rodHands(em, p, a, lMode, lMode ? 1 : 0, crank, sw, 0, poleOut(yaw, 'R', 0.85, 0.15), poleOut(yaw, 'L', 0.8, 0.25));
  // his left hand to his face (the slump)
  if (!lMode) { const fh = r.parts.head ? KC.fk(em, 'head', r.parts.head.def.center, sw, 0, _v) : P(em, yaw, fy, 0, 1.55, 0.1, _v);
    const to = _v2.copy(fh).add(D(yaw, 0.02, -0.04 * kH, 0.13 * kH, _v3)), rest = P(em, yaw, fy, 0.2, 0.95, 0.05, _v3);
    const al = D(yaw, -0.35, 0.85, 0.1, _v4).normalize(), [aL, bL] = KC.gripTo(em, 'L', rest.lerp(to, palm), [0, -0.01, -0.09], al, D(yaw, 0.2, 0.1, 1).normalize(), poleOut(yaw, 'L', 0.9, 0.1), sw, 0);
    H.along.L = aL; H.back.L = bL; }
  const bend = t < OUT ? -(0.62 + 0.3 * pump + 0.25 * heave) * ramp(t, 0, 0.3) : -0.95 * Math.exp(-6 * (t - OUT)) * Math.cos(14 * (t - OUT)) * (1 - slump);
  const water = P(em, yaw, 0, 0.0, 0, far / kH); water.y = floorAt(water.x, water.z);
  const landAt = P(em, yaw, 0, -0.04, 0, nearZ); landAt.y = floorAt(landAt.x, landAt.z);
  rodLate(em, rod, lMode === 'butt' ? 1 : 0, bend, crank, () => {
    // the boot: under the water till it comes out over his head and lands at his feet, tumbling, dripping
    let u = -1;
    if (t < OUT) bt.visible = false;
    else { bt.visible = true; u = Math.min(1, (t - OUT) / (LAND - OUT)); const k = ss(u);
      const arc = Math.max(0.3 * kH, Math.min(1.9 * kH, st.top - 0.4 * kH - (water.y + landAt.y) / 2));      // (over his head, under the ceiling)
      bt.position.copy(water).lerp(landAt, u); bt.position.y = lerp(water.y, landAt.y, u) + (Math.sin(u * Math.PI) * arc + 0.02 * kH) * (u < 1 ? 1 : 0);
      bt.rotation.set(u < 1 ? (1 - k) * -Math.PI * 2.2 : 0, yaw + 0.5 + 0.6 * k, u < 1 ? 0.4 * Math.sin(u * 9) : 0);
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
  return { hand: { R: KC.CURL.rod, L: lMode ? (lMode === 'crank' ? KC.CURL.pen : KC.CURL.rod) : 'open' }, along: H.along, back: H.back, spin };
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
const SPOTS = [[-0.1, 0.0], [0.07, -0.07], [0.1, 0.09]];      // (the three burgers on the grate: x his left, z away from him)
export function flip(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, fy = floorAt(r.root.x, r.root.z);
  const st = plan(em, 'flip', bbqPlan), yaw = st.yaw, spin = spinTo(em, yaw), sw = spin * (em.w ?? 1), d = st.d;
  const bbq = em.prop('bbq', bbqModel), sp = em.prop('spatula', spatulaModel), puffs = [K.puff(em, 'smoke0', 7), K.puff(em, 'smoke1', 7)];
  const pats = [0, 1, 2].map(i => em.prop('patty' + i, pattyModel)), sau = [0, 1].map(i => em.prop('sausage' + i, sausageModel));
  // the barbecue, and where each burger sits on it (world)
  const by = st.bbq ? st.y : fy, base = P(em, yaw, by, 0, 0, d);
  bbq.visible = st.bbq; bbq.position.copy(base); bbq.rotation.set(0, yaw, 0); bbq.scale.setScalar(kH);
  const coal = bbq.getObjectByName('coals'); if (coal && coal.material.emissiveIntensity !== undefined) coal.material.emissiveIntensity = 0.85 + 0.22 * Math.sin(t * 13) * Math.sin(t * 7.3 + 1);
  const spotW = (i, out) => st.bbq ? P(em, yaw, by, SPOTS[i][0], GRATE + 0.008, d + SPOTS[i][1], out) : P(em, yaw, fy, -0.1, 1.02, 0.5, out);
  for (let i = 0; i < 2; i++) { const s = sau[i]; s.visible = st.bbq; P(em, yaw, by, -0.17 + i * 0.05, GRATE + 0.0125, d + 0.13, s.position); s.rotation.set(0, yaw + 0.1 * i, (t * 0.4 + i) % 1 < 0.02 ? 0.4 : 0); s.scale.setScalar(kH); }
  // the flips: under it, flick, over, down; one burger each go
  const F = 1.25, T0 = 0.35, NF = 3, n = Math.min(NF - 1, Math.max(0, Math.floor((t - T0) / F))), u = t < T0 ? 0 : t > T0 + NF * F ? 1 : ((t - T0) / F) - n, done = t > T0 + NF * F - 0.1;
  const slide = ss(clamp01((u - 0.04) / 0.26)), flick = bump(u, 0.3, 0.38, 0.44, 0.6), press = bump(u, 0.66, 0.74, 0.8, 0.9), rest = done ? ramp(t, T0 + NF * F - 0.1, T0 + NF * F + 0.3) : 0;
  const i = n % 3, spot = spotW(i, new THREE.Vector3());
  // where the blade goes (world): behind the burger, slid under it, lifted with the flick; pressing it down after
  const toMe = D(yaw, 0, 0, -1), side = D(yaw, 1, 0, 0);
  const bladeAt = spot.clone().addScaledVector(toMe, 0.09 * kH * (1 - slide)).add(_v.set(0, (-0.006 + 0.03 * (1 - slide) * (u < 0.3 ? 1 : 0) + 0.11 * flick + 0.02 * press) * kH, 0));
  if (u > 0.6 && u < 0.92) bladeAt.y = spot.y + (0.002 + 0.03 * (1 - press) * ramp(u, 0.6, 0.7)) * kH;
  if (u >= 0.92 || rest > 0) bladeAt.copy(spotW((n + 1) % 3, _v2)).addScaledVector(toMe, 0.12 * kH).add(_v.set(0, 0.05 * kH, 0)).lerp(P(em, yaw, fy, -0.18, 1.05, 0.38, _v3), rest);
  // the handle's way: towards the burger and down so the blade's flat; the flick tips it up
  const dir = D(yaw, 0.18 * (SPOTS[i][0] + 0.1), 0, 1).normalize(), pitch = -BLADE_BETA - 0.05 + 0.75 * flick - 0.15 * press - 0.4 * rest;
  const a = dir.clone().multiplyScalar(Math.cos(pitch)).add(_v.set(0, Math.sin(pitch), 0)).normalize();
  // the fist from there: the blade's middle back along the spatula (as his hand will turn it)
  const q0 = KC.handQ(_v.copy(a).multiplyScalar(0.6).add(_v2.set(0, -0.7, 0)).normalize(), side.clone().negate(), _q).multiply(KC.STICK_R);
  const grip = bladeAt.clone().sub(_v3.copy(BLADE_MID).multiplyScalar(kH).applyQuaternion(q0));
  const [alR, bkR] = KC.gripStick(em, 'R', grip, SPAT_AT, a, poleOut(yaw, 'R', 0.9, 0.25), sw, 0);
  // his left hand on his hip; leaning over it, watching it
  const hip = P(em, yaw, fy, 0.21, 0.97, -0.02), [alL, bkL] = KC.gripTo(em, 'L', hip, [0, -0.02, -0.07], D(yaw, -0.25, -0.85, -0.35).normalize(), D(yaw, 0.95, 0.0, -0.3).normalize(), D(yaw, 1, -0.1, -0.4).normalize(), sw, 0);
  em.legsStand(0.15, 0.1); Pz.pelvis.setFromAxisAngle(X, 0.05);
  Pz.chest.setFromAxisAngle(X, 0.24 - 0.1 * rest - 0.04 * flick).multiply(_q2.setFromAxisAngle(Y, -0.06));
  Pz.head.setFromAxisAngle(X, 0.42 - 0.3 * rest - 0.08 * flick).multiply(_q2.setFromAxisAngle(Y, (SPOTS[i][0] + 0.02) * 1.5 * (1 - rest)));
  K.face(em, { jaw: rest > 0 ? 0.6 * bump(t, 4.0, 4.1, 4.3, 4.45) : 0.15 + 0.35 * flick, brow: 0.5 * flick + 0.8 * rest, blink: 0.15 });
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
  em.at(t, 4.0, 'p', () => em.say('PERFECT!'));
  return { hand: { R: KC.CURL.rod, L: 'fist' }, along: { R: alR, L: alL }, back: { R: bkR, L: bkL }, spin };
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
export function abuse(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, fy = floorAt(r.root.x, r.root.z), yaw = r.yaw;
  const prog = em.prop('prog', programmeModel), steam = [K.puff(em, 'steamL', 6), K.puff(em, 'steamR', 6)];
  const LINES = ['#@%&*!', 'YOU ABSOLUTE ****!', '[BLEEP] [BLEEP]!', '%$#@ OFF!', 'REF! ARE YOU ****ING BLIND?!'], T = (i) => 0.3 + i * 0.8;
  // which line he's on, and how far through it; the jabs on its beats
  const li = Math.max(0, Math.min(4, Math.floor((t - 0.3) / 0.8))), lu = clamp01((t - T(li)) / 0.8), talk = t > 0.3 && lu < 0.7;
  const jab = talk ? Math.pow(Math.max(0, Math.sin(lu / 0.7 * Math.PI * 3)), 2) : 0, last = ramp(t, T(4), T(4) + 0.25) * (1 - ramp(t, 4.15, 4.45));
  const shake = Math.sin(t * 21) * 0.5 + 0.5;
  // feet wide, leaning in at the ref; the right hand jabbing a finger at him, the left shaking the programme up high
  em.legsStand(0.16, 0.12); r.aim('uLegL', 0.12, -1, 0.22); r.aim('lLegL', 0.1, -1, 0.02);
  Pz.pelvis.setFromAxisAngle(X, 0.06); Pz.chest.setFromAxisAngle(X, 0.2 + 0.08 * jab - 0.25 * last).multiply(_q.setFromAxisAngle(Y, 0.12 - 0.12 * last));
  Pz.head.setFromAxisAngle(X, -0.12 + 0.1 * jab - 0.25 * last).multiply(_q.setFromAxisAngle(Z, 0.06 * Math.sin(t * 17) * (talk ? 1 : 0)));
  K.face(em, { jaw: talk ? 1.2 + 0.8 * Math.abs(Math.sin(t * 17)) : 0.3, brow: -1, blink: 0.25 });
  const fist = P(em, yaw, fy, -0.16, 1.32 + 0.04 * jab, 0.42 + 0.14 * jab), point = D(yaw, -0.05, 0.12, 1).normalize();
  const up = P(em, yaw, fy, 0.24, 1.62 + 0.05 * shake, 0.22);
  let H;
  if (last < 0.5) { const [aR, bR] = KC.gripTo(em, 'R', fist, [0, -0.01, -0.05], point, D(yaw, -0.6, 0.75, 0).normalize(), poleOut(yaw, 'R', 0.9, 0.1), 0, 0);
    const pa = D(yaw, 0.3 * Math.sin(t * 21), 0.2, 1).normalize(), [aL, bL] = KC.gripStick(em, 'L', up, PROG_AT, pa, poleOut(yaw, 'L', 0.4, 0.4), 0, 0);
    H = { along: { R: aR, L: aL }, back: { R: bR, L: bL } }; }
  else { // the last one: both arms up and out, the programme with them
    const lA = P(em, yaw, fy, 0.42, 1.72, 0.15), rA = P(em, yaw, fy, -0.42, 1.72, 0.15);
    const [aL, bL] = KC.gripStick(em, 'L', lA, PROG_AT, D(yaw, 0.6, 0.6, 0.3).normalize(), poleOut(yaw, 'L', 0.6, 0.5), 0, 0);
    const [aR, bR] = KC.gripTo(em, 'R', rA, [0, -0.01, -0.06], D(yaw, -0.3, 1, 0.1).normalize(), D(yaw, -0.6, 0, -0.8).normalize(), poleOut(yaw, 'R', 0.6, 0.5), 0, 0);
    H = { along: { R: aR, L: aL }, back: { R: bR, L: bL } }; }
  KC.hold(em, prog, 'L', PROG_AT, [0, 0, -Math.PI / 2]);
  // steam out of his ears on the last one
  const hp = KC.fk(em, 'head', r.parts.head.def.center, 0, 0, _v);
  for (const [k, sx] of [[0, 1], [1, -1]]) { const s = clamp01((t - T(4) - 0.1 - k * 0.12) / 0.7); K.puffAt(steam[k], _v2.copy(hp).add(D(yaw, sx * 0.1 * kH, 0.0, -0.01, _v3)).add(_v4.set(0, 0.06 * s * kH, 0)), 0.12 * kH, s > 0 && s < 1 ? s : -1); }
  for (let i = 0; i < 5; i++) em.at(t, T(i), 'w' + i, () => em.say(LINES[i], null, i % 2 ? 'whistle' : 'thwack'));
  return { hand: { L: KC.CURL.rod, R: last < 0.5 ? 'point' : 'open' }, along: H.along, back: H.back };
}
