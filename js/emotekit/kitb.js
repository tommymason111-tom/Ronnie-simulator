// EMOTE KIT, group B (Ethan, Ben, Lewis, Chloe, Aidan W, Aidan O): the little tools their emotes share.
//   - timing: ramps, eases, pulses, a seeded random (the same on every phone: everything is worked out from the emote's
//     own clock, so everyone in a room sees the same moment, and a prop made beforehand looks like one made on the spot)
//   - SHARED SHAPES AND PICTURES: every prop's geometry and canvas texture is made once for the whole game (once(), geo(),
//     tex()), never per body: twenty people with the same emote cost one copy (emotes.js warmEmotes keeps a set of
//     props per body; dropProp leaves shared geometry alone)
//   - the JOINTED HAND's frame, worked out exactly as emotes.js gestures() places it, so a prop sits in the fingers the
//     same frame the hand moves (late(): after the body has moved, before it's drawn) - hold()
//   - the emote's own FACE (the jaw, the lids, the brows: rig.js emoteFace), cleared when the emote stops
//   - the floor under a prop (uneven ground: ragdoll.js FLOOR)
import * as THREE from 'three';
import { handFrame as handFrameOwn } from '../anatomy.js';
import { FLOOR } from '../ragdoll.js';
import { part, merge } from '../geo.js';
import { pintRadius, PINT } from '../pint.js';

export const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const ss = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const ramp = (t, a, b) => ss((t - a) / (b - a));
export const lin = (t, a, b) => clamp01((t - a) / (b - a));
export const pulse = (t, at, w) => Math.exp(-(((t - at) / w) ** 2));
export const mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const lerp = (a, b, k) => a + (b - a) * k;
// overshoots a little and settles (a prop arriving with some life in it)
export const outBack = (x, s = 1.7) => { x = clamp01(x) - 1; return 1 + x * x * ((s + 1) * x + s); };
export const outCubic = (x) => 1 - (1 - clamp01(x)) ** 3;
export const inCubic = (x) => clamp01(x) ** 3;
// a ball's bounces: height (0..1 of the first drop) at time x (0..1 of the whole hop sequence), n bounces, each lower
export function bounces(x, n = 3, keep = 0.45) { x = clamp01(x); let span = 1, h = 1, tot = 0; const sp = []; for (let i = 0; i < n; i++) { sp.push(span); tot += span; span *= Math.sqrt(keep); }
  let u = x * tot; for (let i = 0; i < n; i++) { if (u <= sp[i]) { const k = u / sp[i]; return h * 4 * k * (1 - k); } u -= sp[i]; h *= keep; } return 0; }
// the same random numbers everywhere (by seed)
export function rnd(seed) { let s = (seed * 9301 + 49297) % 233280; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
export const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- shared shapes, pictures, materials
const CACHE = new Map();
export function once(key, make) { let v = CACHE.get(key); if (v === undefined) { v = make(); if (v && v.isBufferGeometry) v.userData.shared = true; if (v && v.userData && (v.isBufferGeometry || v.isMaterial)) v.userData.keep = true; CACHE.set(key, v); } return v; }      // (keep: as common.js marks its own, memory.js never throws a shared one away between games)
export const geo = once;
// a merged, vertex-coloured shape from parts (geo.js part()), made once
export const vcGeo = (key, parts) => once(key, () => { const g = merge(parts()); g.computeVertexNormals(); return g; });
export { part };
// a canvas picture made once (sRGB, mipmapped, a little anisotropy so print stays sharp at an angle)
export function tex(key, w, h, draw, { srgb = true, aniso = 4, repeat = null } = {}) {
  return once('tex:' + key, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } t.userData.keep = true; return t; }); }
// materials (kinds the shader warm-up already makes: Lambert, Phong, Basic, with or without a picture / vertex colours)
export const lamb = (key, o) => once('mL:' + key, () => new THREE.MeshLambertMaterial(o));
export const phong = (key, o) => once('mP:' + key, () => new THREE.MeshPhongMaterial(o));
export const basic = (key, o) => once('mB:' + key, () => new THREE.MeshBasicMaterial(o));
export const VC = () => once('mL:vc', () => new THREE.MeshLambertMaterial({ vertexColors: true }));
export const VCP = (shin = 40, spec = 0x333333) => once('mP:vc' + shin + '_' + spec, () => new THREE.MeshPhongMaterial({ vertexColors: true, shininess: shin, specular: spec }));
export const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); if (name) o.name = name; return o; };
// text on a canvas (fits the width it's given, never squashed past 70%)
export function txt(g, s, x, y, size, col, { font = 'Arial Black, Arial', weight = 900, align = 'center', max = 0, stroke = null, sw = 0, italic = false } = {}) {
  g.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle';
  if (max) { const w = g.measureText(s).width; if (w > max) { const k = Math.max(0.7, max / w); g.save(); g.translate(x, y); g.scale(k, 1); if (stroke) { g.lineWidth = sw; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, 0, 0); } g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); return; } }
  if (stroke) { g.lineWidth = sw; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
// a profile spun round (bottom to top: [radius, height]), smooth normals
export function lathe(pts, seg = 24, phi0 = 0, phiL = Math.PI * 2) { return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg, phi0, phiL); }
// a tube along points
export function tube(pts, r, seg = 24, rs = 8, closed = false) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), seg, r, rs, closed); }
// a rounded box (bevelled corners)
export function rbox(w, h, d, r = 0.01, seg = 3) {
  const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y); s.lineTo(x + W + r, y + H); s.quadraticCurveTo(x + W + r, y + H + r, x + W, y + H + r);
  s.lineTo(x, y + H + r); s.quadraticCurveTo(x - r, y + H + r, x - r, y + H); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.999, bevelSegments: seg, curveSegments: seg }); g.translate(0, 0, -(d - 2 * r) / 2); return g; }

// ---------------------------------------------------------------- the body's frame
export const kH = (em) => em.c.rag.height / 1.68;
// the floor under a point (uneven ground), and a point in the character's own frame on it
export const floorY = (x, z) => (FLOOR.at ? FLOOR.at(x, z) || 0 : 0);
export function onFloor(em, x, z, out = new THREE.Vector3()) { em.L(x, 0, z, out); out.y = floorY(out.x, out.z); return out; }
// the character's facing and left as world vectors
export function facing(em, f = new THREE.Vector3(), l = null) { const y = em.c.rag.yaw; f.set(Math.sin(y), 0, Math.cos(y)); if (l) l.set(Math.cos(y), 0, -Math.sin(y)); return f; }
// a job for after the body has moved this frame (and before it's drawn): props held in the hand go here, so they
// never trail the hand by a frame
export function late(em, f) { (em.post || (em.post = [])).push(f); }

// ---------------------------------------------------------------- hands
// the jointed hand's frame, as gestures() places it: the wrist, the fingers' way (-z), the back of the hand (+y)
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
export function handFrame(em, S, F = { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }) {
  const r = em.c.rag, name = 'lArm' + S, o = em.out || {}, ax = r.handAxes && r.handAxes[name];
  if (!em.warm && handFrameOwn(r, name, F)) return F;      // (his own hand as it is now, posed by gestures(): js/anatomy.js)
  r.wrist(name, F.wr, F.along);
  if (o.along && o.along[S]) F.along.set(...o.along[S]).normalize().applyAxisAngle(Y, r.yaw);
  if (o.back && o.back[S]) F.back.set(...o.back[S]).applyAxisAngle(Y, r.yaw);
  else if (ax) F.back.copy(ax.palm).negate().applyQuaternion(r.partQuat(name, _q)); else F.back.set(0, 1, 0);
  const z = F.along.clone().negate().normalize(), y = F.back.clone().addScaledVector(z, -F.back.dot(z)); if (y.lengthSq() < 1e-6) y.set(0, 1, 0).addScaledVector(z, -z.y); y.normalize();
  F.x.crossVectors(y, z); F.back.copy(y); F.along.copy(z).negate();
  F.q.setFromRotationMatrix(_m.makeBasis(F.x, y, z)); F.s = kH(em) * 1.02; return F;
}
// hold a prop in a hand: its point `at` ([x, y, z] in the hand's frame: x across the knuckles, y out of the back of the
// hand (so the palm is -y), -z along the fingers; metres for a 1.68m body) and turned by `rot` (Euler in the hand's frame).
// The thumb is on -x for the right hand, +x for the left.
const _hf = { L: null, R: null };
export function hold(em, p, S, at, rot = null, extra = null) {
  const u = p.userData; (u.hold || (u.hold = {})).S = S;      // (which hand it's in: tests/emotesb.test.mjs checks it stays there)
  late(em, () => { if (!p.parent) return; const F = handFrame(em, S, _hf[S] || (_hf[S] = { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }));
    p.quaternion.copy(F.q); if (rot) p.quaternion.multiply(_q.setFromEuler(_e.set(rot[0], rot[1], rot[2]))); if (extra) p.quaternion.multiply(extra);
    p.position.set(at[0], at[1], at[2]).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); p.scale.setScalar(kH(em) * (p.userData.k || 1)); });
}
const _e = new THREE.Euler();
// finger curls for the jointed hand (emotes.js gestures(): out.hand.L / .R can be one of these)
export const GRIP = {
  can: { thumb: 0.5, index: 0.5, middle: 0.53, ring: 0.57, pinky: 0.62 },        // round a can / a bottle (6-7cm across)
  pole: { thumb: 0.72, index: 0.86, middle: 0.9, ring: 0.92, pinky: 0.94 },      // round a stick, a flagpole, a handle (2-3cm)
  pad: { thumb: 0.25, index: 0.55, middle: 0.62, ring: 0.68, pinky: 0.72 },      // a games controller: fingers round the grips, thumbs on top
  pinch: { thumb: 0.55, index: 0.62, middle: 0.75, ring: 0.85, pinky: 0.9 },     // a pen, a chopstick, a drumstick's bone
  cradle: { thumb: 0.2, index: 0.3, middle: 0.32, ring: 0.36, pinky: 0.4 },      // under something big (a bucket, a bowl)
  flat: { thumb: 0.15, index: 0.05, middle: 0.05, ring: 0.06, pinky: 0.08 },     // a flat hand on something
  claw: { thumb: 0.45, index: 0.5, middle: 0.5, ring: 0.5, pinky: 0.5 },         // grabbing at the air
  fist: { thumb: 0.8, index: 1, middle: 1, ring: 1, pinky: 1 },
};

// ---------------------------------------------------------------- the face
// set every frame the emote wants it: { jaw: 0..1 open, shut: 0..1 eyes closed, brow: -1..1 (down: frown, up: surprise) }
export function face(em, f) { const r = em.c.rag; if (!em._faced) { em._faced = true; em.onStop(() => { r.emoteFace = null; em._faced = false; }); }
  const w = em.w == null ? 1 : em.w; const br = f.brow || 0;      // (no mood given: brows up reads as pleased, brows down as fierce; lightly)
  r.emoteFace = { jaw: (f.jaw || 0) * w, shut: (f.shut || 0) * w, brow: br * w, smile: (f.smile ?? (br > 0.2 ? 0.35 : 0)) * w, sad: (f.sad || 0) * w, angry: (f.angry ?? (br < -0.3 ? 0.35 : 0)) * w, surprise: (f.surprise || 0) * w, talk: (f.talk || 0) * w }; }
// a line being said: the jaw going (syllables) from t0 for dur seconds
export const talk = (t, t0, dur, open = 0.55) => (t < t0 || t > t0 + dur) ? 0 : open * (0.35 + 0.65 * Math.abs(Math.sin((t - t0) * 11.5))) * Math.min(1, (t - t0) / 0.06, (t0 + dur - t) / 0.08);

// ---------------------------------------------------------------- effects
// a little puff (a prop arriving or going): sprites that swell and fade. One shared picture; each puff its own materials
export function puffTex() { return tex('puff', 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.45, 'rgba(240,240,240,0.55)'); gr.addColorStop(1, 'rgba(230,230,230,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); }
export function makePuff(n = 7, col = 0xffffff) { const g = new THREE.Group(); g.userData.n = n;
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: col, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; g.add(s); } return g; }
// k: 0..1 through the puff (0.35s or so), at a world point, size in metres
export function drawPuff(g, at, k, size = 0.25) { const n = g.children.length; g.position.copy(at);
  for (let i = 0; i < n; i++) { const s = g.children[i], a = i * 2.39996, on = k > 0 && k < 1; s.visible = on; if (!on) continue;
    const r = size * (0.25 + 0.75 * outCubic(k)) * (0.8 + 0.4 * hash(i)); s.position.set(Math.cos(a) * r * 0.6, Math.sin(a * 1.3) * r * 0.35 + k * size * 0.3, Math.sin(a) * r * 0.6);
    s.scale.setScalar(size * (0.45 + 0.8 * k) * (0.7 + 0.5 * hash(i + 9))); s.material.opacity = 0.75 * (1 - k) * Math.min(1, k * 6); } }

// ---------------------------------------------------------------- reaching: arms worked back from where the hand goes
// The pelvis and chest as they'll be drawn this frame, from the pose being set now (ragdoll.js computeFK's own sums:
// every part's turn is its own (the character's yaw times its pose), hung off its parent's joint). bob: the emote's
// own bob this frame (emotes.js adds it after the emote's function returns).
const _yq = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _cq = new THREE.Quaternion(), _pp = new THREE.Vector3(), _cp = new THREE.Vector3(), _j = new THREE.Vector3();
const _v1 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3();
function chestFK(em, bob) {
  const r = em.c.rag, P = r.pose, pd = r.parts.pelvis.def, cd = r.parts.chest.def;
  _yq.setFromAxisAngle(Y, r.yaw);
  const base = _j.set(r.root.x, 0.02 + (r.bob || 0) + bob + floorY(r.root.x, r.root.z), r.root.z);
  if (r.shiftZ) { base.x += Math.sin(r.yaw) * r.shiftZ; base.z += Math.cos(r.yaw) * r.shiftZ; }
  if (r.swayX) { base.x += Math.cos(r.yaw) * r.swayX; base.z -= Math.sin(r.yaw) * r.swayX; }
  _pq.copy(_yq).multiply(P.pelvis); const pj = _v6.copy(pd.a).applyQuaternion(_yq).add(base); _pp.copy(pd.center).sub(pd.a).applyQuaternion(_pq).add(pj);
  _cq.copy(_yq).multiply(P.chest); const cj = _v6.copy(cd.a).sub(pd.center).applyQuaternion(_pq).add(_pp); _cp.copy(cd.center).sub(cd.a).applyQuaternion(_cq).add(cj);
}
// the shoulder joint (world), this frame
export function shoulder(em, S, bob = 0, out = new THREE.Vector3()) { chestFK(em, bob); const r = em.c.rag, ud = r.parts['uArm' + S].def, cd = r.parts.chest.def; return r.shoulderA(ud, r.pose.chest, r.pose['uArm' + S], out).sub(cd.center).applyQuaternion(_cq).add(_cp); }
// the knee (world) this frame: the thigh hung off the pelvis, turned by its pose (a hand on the knee; lying down, the
// emote's flip turns it with the rest of him)
const _kq = new THREE.Quaternion();
export function kneeFK(em, S, bob = 0, out = new THREE.Vector3()) { chestFK(em, bob); const r = em.c.rag, ud = r.parts['uLeg' + S].def, pd = r.parts.pelvis.def;
  out.copy(ud.a).sub(pd.center).applyQuaternion(_pq).add(_pp); _kq.copy(_yq).multiply(r.pose['uLeg' + S]); return out.add(_v6.copy(ud.b).sub(ud.a).applyQuaternion(_kq)); }
// the head's centre (world) this frame, and its turn
export function headFK(em, bob = 0, out = new THREE.Vector3(), q = new THREE.Quaternion()) { chestFK(em, bob); const r = em.c.rag, hd = r.parts.head.def, cd = r.parts.chest.def;
  out.copy(hd.a).sub(cd.center).applyQuaternion(_cq).add(_cp); q.copy(_yq).multiply(r.pose.head); return out.add(_v6.copy(hd.center).sub(hd.a).applyQuaternion(q)); }
// world <-> the character's frame (x to their left, y up, z ahead), directions only
export const toChar = (em, v) => v.applyAxisAngle(Y, -em.c.rag.yaw);
export const toWorld = (em, v) => v.applyAxisAngle(Y, em.c.rag.yaw);
// both arm bones aimed so the WRIST lands on `wrist` (world), the elbow bending towards `pole` (a world direction).
// k < 1: the arm only that far from the pose it has now towards it (each bone turned part of the way)
const _qa = new THREE.Quaternion();
function aimK(r, name, v, k) { if (k >= 1) { r.aim(name, v.x, v.y, v.z); return; } _qa.setFromUnitVectors(r.parts[name].def.dir, v.normalize()); r.pose[name].slerp(_qa, k); }
export function armTo(em, S, wrist, pole, bob = 0, k = 1, sh0 = null, n = 0) {
  if (k <= 0) return;
  const r = em.c.rag, ud = r.parts['uArm' + S].def, ld = r.parts['lArm' + S].def, L1 = ud.a.distanceTo(ud.b), L2 = Math.max(0.05, ld.a.distanceTo(ld.b) - (r.handLen || 0.165 * kH(em)));
  const sh = sh0 || shoulder(em, S, bob, _v3), d = _v4.copy(wrist).sub(sh); let dist = d.length(); if (dist < 1e-4) return; d.divideScalar(dist); dist = Math.min(dist, (L1 + L2) * 0.999);
  const ca = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1), a1 = Math.acos(ca);
  const perp = _v5.copy(pole).addScaledVector(d, -pole.dot(d)); if (perp.lengthSq() < 1e-8) perp.set(0, -1, 0).addScaledVector(d, d.y); perp.normalize();
  const up = _v1.copy(d).multiplyScalar(Math.cos(a1)).addScaledVector(perp, Math.sin(a1));
  // (the shoulder moves with the arm (ragdoll.js girdle): reached for again from where this arm would have it)
  if (n < 4 && r.girdle && r.shoulderMoved(S, _cp, _cq, sh, _v6.copy(sh).add(up))) return armTo(em, S, wrist, pole, bob, k, sh, n + 1);
  const hand = _v6.copy(sh).addScaledVector(d, dist), fore = hand.sub(_v3.addScaledVector(up, L1)).normalize();
  toChar(em, up); toChar(em, fore); aimK(r, 'uArm' + S, up, k); aimK(r, 'lArm' + S, fore, k);
}
// the same for a leg: both bones aimed so the ANKLE (where the foot's own bone hinges: the rig keeps the foot flat on
// the floor round it) lands on `ankle` (world), the knee bending towards `pole` (a world direction). (A squat: the
// feet stay put on the floor while the hips go down and back.)
export function ankleRest(em, S) { const r = em.c.rag, fa = r.footAxes && r.footAxes['lLeg' + S], ld = r.parts['lLeg' + S].def; return fa ? fa.ankle : _v1.copy(ld.b).lerp(ld.a, 0.08); }
export function legTo(em, S, ankle, pole, bob = 0, k = 1) {
  if (k <= 0) return;
  const r = em.c.rag, ud = r.parts['uLeg' + S].def, ld = r.parts['lLeg' + S].def, L1 = ud.a.distanceTo(ud.b), L2 = Math.max(0.05, ld.a.distanceTo(ankleRest(em, S)));
  chestFK(em, bob); const hip = _v3.copy(ud.a).sub(r.parts.pelvis.def.center).applyQuaternion(_pq).add(_pp);
  const d = _v4.copy(ankle).sub(hip); let dist = d.length(); if (dist < 1e-4) return; d.divideScalar(dist); dist = Math.min(dist, (L1 + L2) * 0.999);
  const ca = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1), a1 = Math.acos(ca);
  const perp = _v5.copy(pole).addScaledVector(d, -pole.dot(d)); if (perp.lengthSq() < 1e-8) perp.set(Math.sin(r.yaw), 0, Math.cos(r.yaw)).addScaledVector(d, -d.y); perp.normalize();
  const thigh = _v1.copy(d).multiplyScalar(Math.cos(a1)).addScaledVector(perp, Math.sin(a1)), foot = _v6.copy(hip).addScaledVector(d, dist), shin = foot.sub(_v3.addScaledVector(thigh, L1)).normalize();
  toChar(em, thigh); toChar(em, shin); aimK(r, 'uLeg' + S, thigh, k); aimK(r, 'lLeg' + S, shin, k);
}
// the foot flat on the floor whatever the shin's doing (its toes turned out by `yaw`), k of the way: call once the legs
// are posed. (Under an emote the walking lets go of the feet, easing them a fifth of the way back to the shin's own turn
// each frame before they're drawn (gait.js relax): turned that much further here, so they come out flat.)
const _fq = new THREE.Quaternion(), _fF = new THREE.Quaternion();
export function flatFoot(em, S, yaw = 0, k = 1) {
  const r = em.c.rag, fp = r.footPose && r.footPose['lLeg' + S]; if (!fp || k <= 0) return;
  if (!em._flatF) { em._flatF = true; em.onStop(() => { em._flatF = false; if (r.footPose) for (const n in r.footPose) r.footPose[n].q.identity(); }); }
  _fF.setFromAxisAngle(Y, yaw); _fq.copy(r.pose['lLeg' + S]).invert().multiply(_fF); if (_fq.w < 0) { _fq.x = -_fq.x; _fq.y = -_fq.y; _fq.z = -_fq.z; _fq.w = -_fq.w; }
  let ang = 2 * Math.acos(Math.min(1, _fq.w)); if (ang < 1e-5) { fp.q.identity(); return; }
  const want = Math.min(0.7, ang) * k * (r.legIK ? 1.25 : 1), sn = Math.sin(ang / 2);
  fp.q.setFromAxisAngle(_v1.set(_fq.x / sn, _fq.y / sn, _fq.z / sn), want);
}
// the jointed hand's turn for fingers along `along` and the back of the hand to `back` (both in the character's frame,
// as an emote returns them in out.along / out.back), in the world
export function handQ(em, along, back, q = new THREE.Quaternion()) {
  const z = _v3.set(along[0], along[1], along[2]).normalize().negate(); toWorld(em, z); const b = _v4.set(back[0], back[1], back[2]); toWorld(em, b);
  const y = b.addScaledVector(z, -b.dot(z)); if (y.lengthSq() < 1e-6) y.set(0, 1, 0).addScaledVector(z, -z.y); y.normalize(); const x = _v5.crossVectors(y, z);
  return q.setFromRotationMatrix(_m.makeBasis(x, y, z));
}
// reach so that a point of what's in the hand (`at`, in the hand's frame, as hold() takes it) lands on `point` (world),
// the hand turned by along/back (character frame). Returns the wrist it aimed for.
const _hq = new THREE.Quaternion();
export function reach(em, S, point, at, along, back, pole, k = 1, bob = 0, out = new THREE.Vector3()) {
  handQ(em, along, back, _hq); const w = _v6.set(at[0], at[1], at[2]).multiplyScalar(kH(em) * 1.02).applyQuaternion(_hq); out.copy(point).sub(w);
  armTo(em, S, out, pole, bob, k); return out;
}
// a glass held as emotes.js holdGlass() holds it (pint.js's pint), up to the lips: the arm worked back from the glass's
// near rim, so the rim sits on his bottom lip whatever his size, his head's tilt or the glass's tip (`tilt` as
// holdGlass's; pass holdGlass drink: k). k: how far the arm has come from the pose it has now. Call once the chest
// and head are posed. (glassFrame's sums, run backwards: the glass's turn depends on where the wrist is, so twice round.)
const _gA = new THREE.Vector3(), _gP = new THREE.Vector3(), _gL = new THREE.Vector3(), _gW = new THREE.Vector3(), _gM = new THREE.Vector3(), _gF = new THREE.Vector3(), _gH = new THREE.Vector3(), _gq = new THREE.Quaternion();
export function sip(em, S, k, tilt, pole = null) {
  if (k <= 0) return;
  const s = kH(em), f = facing(em, _gF), rad = pintRadius(PINT.gY) + 0.016, rTop = pintRadius(PINT.top) - 0.002;
  const lp = mouth(em, -0.004, 0.004, _v1, 0, _gq), H = headFK(em, 0, _gH, _gq);      // (the bottom lip, on his own face)
  const mo = _gM.copy(H).addScaledVector(f, 0.07 * s); mo.y -= 0.06 * s;      // (glassFrame's "mouth": which way the palm faces)
  _gA.set(0, Math.cos(tilt), 0).addScaledVector(f, -Math.sin(tilt)).normalize();
  const w = _gW.copy(lp).addScaledVector(f, 0.1 * s); w.y -= 0.12 * s;
  for (let i = 0; i < 3; i++) {
    _gP.copy(mo).sub(w); if (_gP.lengthSq() < 1e-8) _gP.copy(f).negate(); _gP.normalize(); _gP.addScaledVector(_gA, -_gP.dot(_gA)); if (_gP.lengthSq() < 1e-6) _gP.copy(f).negate(); _gP.normalize();
    if (S === 'R') _gL.crossVectors(_gP, _gA); else _gL.crossVectors(_gA, _gP); _gL.normalize();
    w.copy(lp).addScaledVector(_gL, -0.052 * s).addScaledVector(_gP, -(rad + rTop) * s).addScaledVector(_gA, -(0.018 + PINT.top) * s);
  }
  armTo(em, S, w, pole || dirW(em, S === 'R' ? -0.75 : 0.75, -1, -0.1, _gF), 0, k);
}
// the face, measured once off the body's own model (down the middle of the head, in the head's rest frame, per
// 1.68m): the tip of the nose, the bottom of the chin, the mouth between them (55% of the way down), and how far
// forward the face is at any height (z(dy)). Kept by the model's geometry (a stand-in warming up shares it).
const _faces = new Map();
export function faceOf(em) {
  const r = em.c.rag, g = r.mesh && r.mesh.geometry, key = g && g.uuid; let f = key && _faces.get(key); if (f) return f;
  f = { mouth: -0.088, z: () => 0.115 };      // (no model yet: about right for most)
  const hd = r.parts && r.parts.head && r.parts.head.def, P = g && g.attributes && g.attributes.position;
  if (P && hd) {
    const c = hd.center, k = (r.height || 1.68) / 1.68, Z = new Float32Array(20).fill(-1);      // (bins of 1cm: dy -17..+2)
    for (let i = 0; i < P.count; i++) { if (Math.abs(P.getX(i) - c.x) > 0.012 * k) continue; const b = Math.round((P.getY(i) - c.y) / k * 100) + 17; if (b < 0 || b > 19) continue; const z = (P.getZ(i) - c.z) / k; if (z > Z[b]) Z[b] = z; }
    let nose = -1; for (let b = 8; b <= 16; b++) if (Z[b] > -1 && (nose < 0 || Z[b] > Z[nose])) nose = b;
    if (nose >= 0) { let chin = nose - 7.5; for (let b = nose - 1; b >= 1; b--) if (Z[b] > -1 && Z[b] < Z[nose] - 0.045) { chin = b + 0.5; break; }
      const zAt = (dy) => { const x = Math.max(0, Math.min(18.999, dy * 100 + 17)), i = Math.floor(x), u = x - i, a = Z[i], b2 = Z[i + 1]; return a < -0.5 ? b2 : b2 < -0.5 ? a : a + (b2 - a) * u; };
      f = { mouth: (nose - 17 + 0.55 * (chin - nose)) / 100, z: zAt }; }
    _faces.set(key, f);
  }
  return f;
}
// a point on his mouth (world), this frame: up (+) or down from the middle of the mouth, out from the face (metres
// for a 1.68m body). q: the head's turn, if wanted
export function mouth(em, up = 0, out_ = 0, out = new THREE.Vector3(), bob = 0, q = _hq) { const F = faceOf(em), s = kH(em), dy = F.mouth + up;
  headFK(em, bob, out, q); return out.add(_v6.set(0, dy * s, (F.z(dy) + out_) * s).applyQuaternion(q)); }
// the same on the body as it's drawn now (after it's moved: for things placed late, e.g. a moustache)
export function mouthNow(em, up = 0, out_ = 0, out = new THREE.Vector3(), q = new THREE.Quaternion()) { const r = em.c.rag, F = faceOf(em), s = kH(em), dy = F.mouth + up;
  r.partQuat('head', q); return em.c.headPos(out).add(_v6.set(0, dy * s, (F.z(dy) + out_) * s).applyQuaternion(q)); }
// a point on the hips or the chest (in the part's own rest frame from its centre, metres for a 1.68m body), world, this
// frame (e.g. the small of the back for a hand to go to)
export function onBody(em, part, x, y, z, out = new THREE.Vector3(), bob = 0) { chestFK(em, bob); const s = kH(em);
  return out.set(x * s, y * s, z * s).applyQuaternion(part === 'pelvis' ? _pq : _cq).add(part === 'pelvis' ? _pp : _cp); }
// something worn: on a body part as it's drawn this frame (after it's moved: it never trails it); offsets in the
// part's frame, metres for a 1.68m body
const _we = new THREE.Euler(), _wq = new THREE.Quaternion(), _wv = new THREE.Vector3();
export function wear(em, p, part, x, y, z, rx = 0, ry = 0, rz = 0, sc = 1) {
  late(em, () => { if (!p.parent) return; const r = em.c.rag, s = kH(em); r.partQuat(part, p.quaternion); _wq.copy(p.quaternion); p.quaternion.multiply(_q.setFromEuler(_we.set(rx, ry, rz)));
    r.pos(part, p.position).add(_wv.set(x * s, y * s, z * s).applyQuaternion(_wq)); p.scale.setScalar(s * sc * (p.userData.k ?? 1)); });
}
// a point in the character's frame (x left, y up from the floor under them, z ahead), world
export function at(em, x, y, z, out = new THREE.Vector3()) { const r = em.c.rag; em.L(x, 0, z, out); out.y = floorY(r.root.x, r.root.z) + y * kH(em); return out; }
// a world direction from one in the character's frame
export const dirW = (em, x, y, z, out = new THREE.Vector3()) => toWorld(em, out.set(x, y, z));

// ---------------------------------------------------------------- held things, worked out beforehand (2.31.316)
// a turn from Euler angles; a hand's turn in the character's own frame (as if facing +z)
export const eq = (r) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2]));
const CHAR0 = { c: { rag: { yaw: 0 } } };
export const charHandQ = (along, back) => handQ(CHAR0, along, back, new THREE.Quaternion());
// a prop's own turn in the hand (hold()'s `extra`), from how the hand and the prop each sit in the character's frame
export const inHandQ = (along, back, propQ) => charHandQ(along, back).invert().multiply(propQ);
// where a prop's origin goes in the hand (hold()'s `at`) so its point `p` (its own frame) sits at `palm` (the hand's)
export const atFor = (palm, p, q) => { const v = new THREE.Vector3(...p).applyQuaternion(q).divideScalar(1.02); return [palm[0] - v.x, palm[1] - v.y, palm[2] - v.z]; };
// a point of a held prop (its own frame) in the hand's frame, for reach()
export const atOf = (at, p, q) => { const v = new THREE.Vector3(...p).applyQuaternion(q).divideScalar(1.02); return [at[0] + v.x, at[1] + v.y, at[2] + v.z]; };
// where a held prop is (and how it's turned) when the hand's point `handAt` is on `point`, turned by along/back: hold()'s
// sums, for the moment it's let go of (something thrown starts from exactly where it was in the hand)
export function heldAt(em, point, handAt, along, back, propAt, propQ, outP, outQ) {
  handQ(em, along, back, outQ); outP.set(propAt[0] - handAt[0], propAt[1] - handAt[1], propAt[2] - handAt[2]).multiplyScalar(kH(em) * 1.02).applyQuaternion(outQ).add(point);
  outQ.multiply(propQ); return outP; }
// a point on the head (from its middle, in the head's frame, metres for a 1.68m body) as it is this frame
const _oh = new THREE.Quaternion(), _ov = new THREE.Vector3();
export function onHead(em, x, y, z, out = new THREE.Vector3(), bob = 0) { headFK(em, bob, out, _oh); return out.add(_ov.set(x, y, z).multiplyScalar(kH(em)).applyQuaternion(_oh)); }
// two directions mixed (and made unit length again): a hand's along/back between two holds
export const dirN = (a, b, k) => { const v = mixv(a, b, k), l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// how far past the arm's reach a hand would have to go to put its point `at` on `point` (0 if it can: armTo()'s arm)
const _rq = new THREE.Quaternion(), _rw = new THREE.Vector3(), _rs = new THREE.Vector3();
export function overReach(em, S, point, at, along, back, bob = 0) { const r = em.c.rag, ud = r.parts['uArm' + S].def, ld = r.parts['lArm' + S].def, s = kH(em);
  const L = (ud.a.distanceTo(ud.b) + Math.max(0.05, ld.a.distanceTo(ld.b) - (r.handLen || 0.165 * s))) * 0.97;
  handQ(em, along, back, _rq); const w = _rw.set(at[0], at[1], at[2]).multiplyScalar(s * 1.02).applyQuaternion(_rq); w.subVectors(point, w); return Math.max(0, w.distanceTo(shoulder(em, S, bob, _rs)) - L); }
// a rounded box on a 2D canvas (no roundRect on older phones)
export function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// is there room for something r across at a world point (x, z), from y0 to y1 above the floor there? (the level's walls,
// furniture and solid things: room.colliders and room.blockers.) For props that run or fly about near walls
export function roomAt(em, x, z, r = 0.2, y0 = 0.1, y1 = 0.5) {
  const room = em.c && em.c.room; if (!room) return true; const f = floorY(x, z), lo = f + y0, hi = f + y1;
  for (const c of room.colliders || []) if (c.max.y > lo && c.min.y < hi && x > c.min.x - r && x < c.max.x + r && z > c.min.z - r && z < c.max.z + r) return false;
  for (const b of room.blockers || []) if ((b.y1 ?? 2) > y0 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
  return true; }
