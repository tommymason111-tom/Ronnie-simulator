// NOAH'S EMOTES (group C): js/emotes.js hands each its turn (bellybounce(em, t), onebite, reddevil, tryline). Built on
// common.js (shared shapes, materials, pictures, holds and clothes; the dust), kitc.js (the body's own FK, exact reaches)
// and space.js (room for the posts).
//
// BELLY BOUNCE (4.2s): a crouch, a hop up and over flat (arms out in front: superman), down on his belly with a squash
// and a puff of dust, two bounces (BOING, boing), a happy kick of the legs, then up onto his hands, sprung up onto his
// feet: TA-DAA. His lowest point (belly, face, knees, toes or soles: his own shape) is always on the floor, never in it.
// ONE BITE (8.8s): the burger he had for free: a big one in both his own hands, a look at it; his head swells up in three
// goes, his mouth opens as wide as the burger, and the whole thing goes in in one; cheeks stuffed, chewing, a swallow (his
// head back to its own size), a burp, and the bill held up: PAID stamped across it.
// TRY TIME (4.6s): the ball in his left hand tucked to his ribs, the run at the line, a dive over it, the ball grounded
// on the line under both hands (exactly: the ball on the floor, his palms on it), up, arms in the air; the posts behind
// the line where there's room.
// Everything comes from the emote's clock and where he stood when it started (rounded): the same on every screen.
import * as THREE from 'three';
import * as K from './common.js';
import * as KC from './kitc.js';
import { anyHit, floorAt } from './space.js';
import { HI, foodMat } from '../foodmodels.js';
import { holding } from '../grips.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const lerp = (a, b, k) => a + (b - a) * k;
const arc = (t, a, b, h) => (t > a && t < b ? 4 * h * ((t - a) / (b - a)) * (1 - (t - a) / (b - a)) : 0);      // (a hop: up and down again)
const pulse = (t, a, d) => (t > a && t < a + d ? Math.sin(Math.PI * (t - a) / d) : 0);
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _m = new THREE.Matrix4();
const _f = new THREE.Vector3(), _l = new THREE.Vector3(), _w1 = new THREE.Vector3(), _w2 = new THREE.Vector3();
const std = (c, o) => K.mat.std(c, o);

// a point in his own frame, turned by `yaw` (x his left, y up from the floor fy, z ahead; metres for a 1.68m body)
function P(em, yaw, fy, x, y, z, out = new THREE.Vector3()) { const r = em.c.rag, k = em.kH, s = Math.sin(yaw), c = Math.cos(yaw); return out.set(r.root.x + (x * c + z * s) * k, fy + y * k, r.root.z + (-x * s + z * c) * k); }
const D = (yaw, x, y, z, out = new THREE.Vector3()) => { const s = Math.sin(yaw), c = Math.cos(yaw); return out.set(x * c + z * s, y, -x * s + z * c); };
const roomOf = (em) => (em.warm || !em.scene || !em.scene.isScene ? null : em.c.room);
// worked out once a go (em.marks is new each go) from where he stood when it started, rounded: the same on every screen
function plan(em, key, make) {
  const s = em._noahPlan; if (s && s.key === key && s.marks === em.marks) return s.v;
  const r = em.c.rag, x = Math.round(r.root.x * 4) / 4, z = Math.round(r.root.z * 4) / 4, yaw = Math.round(r.yaw / (Math.PI / 12)) * (Math.PI / 12);
  const v = make(roomOf(em), x, z, yaw, floorAt(r.root.x, r.root.z), em.kH); em._noahPlan = { key, marks: em.marks, v }; return v;
}
const MARGIN = 0.18;      // (a plan's from where he stood rounded to 25cm: room for that round everything it places)
const pt2 = (x, z, yaw, k) => (px, pz) => [x + (px * Math.cos(yaw) + pz * Math.sin(yaw)) * k, z + (-px * Math.sin(yaw) + pz * Math.cos(yaw)) * k];
const W3 = (p, y = 0) => new THREE.Vector3(p[0], y, p[1]);
const defs = (r) => r._noahDefs || (r._noahDefs = Object.fromEntries(r.defs.map(d => [d.name, d])));
const aimMix = (r, n, a, b, k) => { const x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k), z = lerp(a[2], b[2], k); r.aim(n, x, y, z); };

// ======================================================================= ON HIS FRONT
// the flip (over, round the hips) done here, as emotes.js does out.flip, so the FK below sees it; and the lift that
// puts his lowest point on the floor: the front of his own body (the furthest-forward bits of his own scan: belly,
// chest, face), his knees, toes and soles, whichever is lowest now
const FRONT = new WeakMap();
function fronts(em) {
  const r = em.c.rag, geo = r.mesh && r.mesh.geometry; let c = geo && FRONT.get(geo); if (c) return c;
  const D2 = defs(r), kH = em.kH, pos = geo && geo.attributes.position, best = {}, put = (k, x, y, z, score) => { if (!best[k] || score > best[k].s) best[k] = { s: score, v: new THREE.Vector3(x, y, z) }; };
  if (pos) for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (Math.abs(x) < 0.12 * kH) { const part = y < D2.pelvis.a.y - 0.04 * kH ? null : y < D2.pelvis.b.y ? 'pelvis' : y < D2.head.a.y ? 'chest' : 'head'; if (part) put(part, x, y, z, z);
      if (part === 'head' && z > D2.head.a.z + 0.05 * kH) put('chin', x, y, z, -y); }
    for (const S of ['L', 'R']) { const a = D2['lLeg' + S].a, b = D2['lLeg' + S].b; if (Math.abs(x - a.x) > 0.1 * kH) continue;
      if (Math.abs(y - a.y) < 0.05 * kH) put('knee' + S, x, y, z, z);
      if (Math.abs(y - (a.y + b.y) / 2) < 0.05 * kH) put('shin' + S, x, y, z, z); } }
  c = { pts: [], feet: [] };
  for (const k of ['pelvis', 'chest', 'head', 'chin']) if (best[k]) c.pts.push([k === 'chin' ? 'head' : k, best[k].v]);
  for (const S of ['L', 'R']) { for (const k of ['knee', 'shin']) if (best[k + S]) c.pts.push(['lLeg' + S, best[k + S].v]);
    // the foot (the scan's own: its sole, heel and toes; rig.js footAxes), turned at the ankle as the body draws it
    const fa = r.footAxes && r.footAxes['lLeg' + S], b = D2['lLeg' + S].b, minY = r.paintBB ? r.paintBB.min : 0;
    const F = fa ? { x: fa.ankle.x, y: fa.ankle.y, heel: fa.heel, toe: fa.toe } : { x: b.x, y: b.y, heel: b.z - 0.05 * kH, toe: b.z + 0.17 * kH }, bins = [];
    // (its sole as the scan has it, heel to toe: the lowest point in each of 10 slices across the foot, the toe-spring
    // and the heel's round included)
    if (pos) for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (y > F.y + 0.01 || Math.abs(x - F.x) > 0.08 * kH || z < F.heel - 0.01 || z > F.toe + 0.01) continue;
      const k = Math.max(0, Math.min(9, Math.floor((z - F.heel) / (F.toe - F.heel) * 10))); if (!bins[k] || y < bins[k].y) bins[k] = new THREE.Vector3(x, y, z); }
    // (the toes, past the ball of the foot, are kept flat by the rig when the foot's pitched toes-down: rig.js)
    const ball = fa && fa.ball != null ? fa.ball : F.toe - 0.06 * kH, sole = bins.reduce((m, v) => (v && v.y < m ? v.y : m), Infinity);
    for (const v of bins) if (v) c.feet.push([S, v, v.z > ball + 0.005 ? new THREE.Vector3(v.x, sole + 0.015 * kH, ball) : null]);
    if (!bins.some(Boolean)) for (const [y, z] of [[minY, F.heel + 0.012], [minY, F.toe - 0.012]]) c.feet.push([S, new THREE.Vector3(F.x, y, z)]); }
  if (geo) FRONT.set(geo, c); return c;
}
export function over(r, a) { if (!a) return; _q.setFromAxisAngle(X, a); for (const k in r.pose) r.pose[k].premultiply(_q); }
// his lowest point now (belly, chest, face, knees, shins, heels or toes), the body's bob `bob` on top of this frame's
const _fp2 = new THREE.Vector3(), _tq = new THREE.Quaternion(), _tv = new THREE.Vector3();
function lowest(em, bob = 0) {
  const r = em.c.rag, F = fronts(em); let low = Infinity;
  for (const [part, p] of F.pts) low = Math.min(low, KC.fk(em, part, p, 0, bob, _v).y);
  for (const [S, p, pivot] of F.feet) { const fa = r.footAxes && r.footAxes['lLeg' + S], fp = r.footPose && r.footPose['lLeg' + S]; _fp2.copy(p);
    if (pivot) { _tq.copy(r.pose['lLeg' + S]); if (fp) _tq.multiply(fp.q); const dy = _tv.set(0, 0, 1).applyQuaternion(_tq).y;
      if (dy < -0.02) _fp2.sub(pivot).applyAxisAngle(X, -Math.min(0.7, Math.asin(Math.min(1, -dy)))).add(pivot); }      // (the toes flat again)
    if (fa && fp && fp.q.w < 0.99999) _fp2.sub(fa.ankle).applyQuaternion(fp.q).add(fa.ankle);
    low = Math.min(low, KC.fk(em, 'lLeg' + S, _fp2, 0, bob, _v).y); }
  return low;
}
// the bob that puts his lowest point on the floor (`up` above it), standing or lying: where his soles are when he stands
// (the rig draws them 2cm up)
const SOLE0 = new WeakMap();
export function lift(em, up = 0) {
  const r = em.c.rag, fy = floorAt(r.root.x, r.root.z);
  let s0 = SOLE0.get(r); if (s0 == null) { s0 = Infinity; for (const [, p] of fronts(em).feet) s0 = Math.min(s0, p.y); s0 += 0.02; SOLE0.set(r, s0); }
  return fy + s0 - lowest(em) + up;
}
// where his shoulders are when he lies flat (the pose he pushes up from): the hips and chest set to it for a moment
const _kp = new THREE.Quaternion(), _kc = new THREE.Quaternion();
function flatShoulder(em, S, arch, bob, out) {
  const r = em.c.rag; _kp.copy(r.pose.pelvis); _kc.copy(r.pose.chest); _q.setFromAxisAngle(X, Math.PI / 2);
  r.pose.pelvis.copy(_q); r.pose.chest.setFromAxisAngle(X, arch).premultiply(_q);
  KC.fk(em, 'uArm' + S, defs(r)['uArm' + S].a, 0, bob, out); r.pose.pelvis.copy(_kp); r.pose.chest.copy(_kc); return out;
}
// lying flat to stood: the hands planted flat on the floor under his shoulders (as they were when he lay flat), the
// fingers ahead, while the body comes up round the hips; `k` 0..1 how far his hands are on the floor (blended from / to
// where the pose put them). Fills H (out.along / out.back) and says which hands are down
const _hp = new THREE.Vector3(), _hw = new THREE.Vector3();
function pushUp(em, k, arch, bob, H) {
  if (k <= 0) return false; const r = em.c.rag, yaw = r.yaw, fy = floorAt(r.root.x, r.root.z), kH = em.kH, fw = D(yaw, 0, 0, 1);
  for (const [S, sx] of [['L', 1], ['R', -1]]) { flatShoulder(em, S, arch, bob, _hp); _hp.y = fy + 0.061 * kH; _hp.add(D(yaw, sx * 0.07 * kH, 0, -0.06 * kH, _v2));
    const wr = KC.fk(em, 'lArm' + S, defs(r)['lArm' + S].b, 0, bob, _hw); wr.lerp(_hp, k); KC.armTo(em, S, wr, D(yaw, sx * 0.6, 0.2, -0.6).normalize(), 0, bob);
    if (k > 0.3) { H.along[S] = KC.toBody(em, D(yaw, sx * 0.12, 0, 1).normalize()); H.back[S] = [0, 1, 0]; } }
  return k > 0.3;
}

// ======================================================================= BELLY BOUNCE
export function bellybounce(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, yaw = r.yaw, fy = floorAt(r.root.x, r.root.z);
  // down on his belly at 0.8, up off it (BOING) 1.0, down 1.5, up 1.62, down 2.02; on his hands 2.5, up round the hips
  // 2.62-3.25, stood: TA-DAA
  const crouch = bump(t, 0.02, 0.3, 0.36, 0.5), fl = ss(clamp01((t - 0.4) / 0.4)) * (1 - ramp(t, 2.62, 3.25)), tada = ramp(t, 3.1, 3.45);
  const hop = arc(t, 0.36, 0.8, 0.22 * kH) + arc(t, 1.0, 1.5, 0.16 * kH) + arc(t, 1.62, 2.02, 0.065 * kH);
  const squash = pulse(t, 0.8, 0.22) + 0.75 * pulse(t, 1.5, 0.12) + 0.45 * pulse(t, 2.02, 0.1);
  const kick = t > 2.05 && t < 2.6 ? Math.sin((t - 2.05) * 15) : 0, plank = ramp(t, 2.42, 2.6);
  // stood (crouched to jump, arms swung back) to flat out (superman: arms out in front, legs out behind, shins up)
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const st = [sx * 0.1, -1, 0.5 * crouch], fl1 = [sx * 0.07, -1, -0.12], fl2 = [sx * 0.06, -1, -0.1];
    aimMix(r, 'uLeg' + S, st, plank ? fl2 : fl1, fl); aimMix(r, 'lLeg' + S, [sx * 0.07, -1, -0.55 * crouch], [sx * 0.05, lerp(-0.45 - 0.25 * (S === 'L' ? kick : -kick), -1, plank), lerp(-0.9, -0.1, plank)], fl);
    const ua = [sx * lerp(0.25, 0.75, tada), lerp(-0.8, 0.75, tada), -0.55 * crouch], la = [sx * lerp(0.2, 0.7, tada), lerp(-0.75, 0.75, tada), -0.25 * crouch + 0.2 * tada];
    aimMix(r, 'uArm' + S, ua, [sx * 0.16, 1, -0.14], fl); aimMix(r, 'lArm' + S, la, [sx * 0.1, 1, -0.1], fl); }
  Pz.chest.setFromAxisAngle(X, 0.25 * crouch - 0.18 * fl - 0.08 * tada); Pz.head.setFromAxisAngle(X, 0.15 * crouch - 0.95 * fl - 0.15 * tada);
  over(r, fl * Math.PI / 2);
  const bob = lift(em, hop);
  const H = { along: {}, back: {} }, planted = pushUp(em, ramp(t, 2.4, 2.55) * (1 - ramp(t, 2.95, 3.15)), -0.18, bob, H);
  // the dust off the floor where he lands
  const pf = K.puff(em, 'nb_puff', 12), land = t < 1.45 ? 0.8 : 1.5, belly = KC.fk(em, 'pelvis', defs(r).pelvis.b, 0, bob, _v3); belly.y = fy + 0.03;
  K.puffAt(pf, belly, (land === 0.8 ? 1.0 : 0.6) * kH, (t - land) / 0.5);
  K.face(em, { jaw: t > 0.4 && t < 0.8 ? 0.9 : squash > 0.3 ? 0.25 : tada > 0.5 ? 0.75 : 0.35, brow: squash > 0.3 ? -0.6 : 0.6 + 0.6 * tada, blink: squash > 0.3 ? 0.85 : 0.05 });
  em.at(t, 0.8, 'l', () => em.say('', null, 'thud')); em.at(t, 1.0, 'a', () => em.say('BOING!', null, 'boing')); em.at(t, 1.62, 'b', () => em.say('boing', null, 'boing'));
  em.at(t, 3.3, 'c', () => em.say('TA-DAA!', null, 'ting'));
  const hs = planted ? KC.CURL.flat : fl > 0.5 ? 'palm' : 'open';
  return { hand: { L: hs, R: hs }, along: H.along, back: H.back, bob, stretch: [1 - 0.17 * squash, 1 + 0.1 * squash], full: true };
}

// ======================================================================= ONE BITE
// the burger: the game's own (foodmodels.js), a challenge-sized one. BG: its size, how wide and tall it is (metres)
const BG = 1.5, BW = 0.076, BH = [-0.046, 0.068];
const burgerModel = () => { const g = new THREE.Group(); g.name = 'onebiteburger'; const m = new THREE.Mesh(K.geo('nb_burger', () => HI.burger()), foodMat); m.castShadow = true; g.add(m); return g; };
// what each hand is fitted to (never drawn): the burger's outline, plain. One for each hand, so both close on it properly;
// the burger's drawn half-way between where the two of them have it
const gripShape = () => { const g = new THREE.Group(); g.name = 'onebitegrip'; g.add(new THREE.Mesh(K.geo('nb_burgergrip', () => new THREE.LatheGeometry([[0.0005, -0.046], [0.052, -0.0458], [0.0625, -0.038], [0.0655, -0.02], [0.07, -0.004], [0.069, 0.008], [0.0655, 0.022], [0.061, 0.04], [0.045, 0.058], [0.02, 0.0668], [0.0005, 0.068]].map(([a, b]) => new THREE.Vector2(a, b)), 40)), std(0xffffff))); return g; };
for (const [S, x] of [['L', '+x'], ['R', '-x']]) K.defineGrip('nbburger' + S, 'sphere', { pt: [0.5, 0.42, 0.5], m2: [x, '-n'], tilt: 42 });      // (the flat of each hand to its side, the fingers up and round the front of it, the thumbs on top)
const _bm = new THREE.Matrix4(), _bq1 = new THREE.Quaternion(), _bq2 = new THREE.Quaternion(), _bv = [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3());
// the way it's turned (world): its front along f, its top as near up as that leaves it
function turnOf(f, out) { const z = _bv[0].copy(f).normalize(), y = _bv[1].set(0, 1, 0).addScaledVector(z, -z.y).normalize(), x = _bv[2].crossVectors(y, z); return out.setFromRotationMatrix(_bm.makeBasis(x, y, z)); }
// both hands on the burger, its middle at C (world), its front along f; `open`: how far the hands have come off it
function twoHands(em, C, f, open, bob) {
  const r = em.c.rag, s = em.kH * BG, Q = turnOf(f, _bq1), side = _bv[3].set(1, 0, 0).applyQuaternion(Q), tw = [];
  // (each hand put right by how far out it was the frame before: the wrist it's reached by isn't quite the one its hand turns about)
  let fx = em._nbFix; if (!fx || fx.marks !== em.marks) fx = em._nbFix = { marks: em.marks, L: new THREE.Vector3(), R: new THREE.Vector3(), C: new THREE.Vector3() }; fx.C.copy(C);
  for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const G = em.prop('grip' + S, gripShape); G.visible = false; G.scale.setScalar(s); if (em.warm) continue;
    const ok = K.hold(em, S, G, 'nbburger' + S, { key: 'nbburger' + S + '#nb', aim: { at: _bv[4].copy(C).addScaledVector(f, 60), axis: '+z', up: '+y' } }), h = ok && holding(r, 'lArm' + S), ax = r.handAxes['lArm' + S];
    const W = _bv[5].copy(C);
    if (h && ax) { const T = h.bake.T; _bv[0].setFromMatrixPosition(T).sub(ax.wrist).applyQuaternion(_bq2.setFromRotationMatrix(T).invert()).applyQuaternion(Q); W.sub(_bv[0]).add(fx[S]); tw.push(G); }
    else W.addScaledVector(side, sx * BW * s);
    W.addScaledVector(side, sx * open * em.kH); KC.armTo(em, S, W, D(r.yaw, sx * 0.85, -0.8, -0.25).normalize(), 0, bob); }
  if (!open && tw.length === 2) K.late(em, () => { for (const S of ['L', 'R']) { const G = em.props['grip' + S]; if (G) fx[S].addScaledVector(_bv[0].copy(fx.C).sub(G.position), 0.6).clampLength(0, 0.09); } });
  return tw; }
// the bill: a till receipt, everything on it, nothing to pay; the stamp's a mark of its own, slammed on
const BILL = { w: 0.15, h: 0.25 };
const billTex = () => K.tex('nb_bill', 256, 426, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.fillStyle = '#23211e'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const T = (s, x, y, z, a = 'center') => { g.font = `900 ${z}px Arial, sans-serif`; g.textAlign = a; g.fillText(s, x, y); }, line = (y) => { for (let x = 16; x < w - 16; x += 12) g.fillRect(x, y, 7, 2); };
  T('THE BILL', w / 2, 40, 38); T('TABLE 8: NOAH', w / 2, 76, 20); line(98);
  [['1 WHOLE BURGER', '£25'], ['EATEN IN ONE BITE', '-£25'], ['TIP', 'NICE TRY']].forEach(([a, b], i) => { T(a, 18, 128 + i * 34, 19, 'left'); T(b, w - 18, 128 + i * 34, 19, 'right'); }); line(220);
  T('TO PAY', 18, 252, 26, 'left'); T('£0.00', w - 18, 252, 30, 'right'); line(280); T('HE DID IT IN ONE. WE SAW HIM.', w / 2, 398, 15); });
const paidTex = () => K.tex('nb_paid', 256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#d3141c'; g.lineWidth = 11; K.rrect(g, 9, 9, w - 18, h - 18, 16); g.stroke(); g.lineWidth = 3; K.rrect(g, 21, 21, w - 42, h - 42, 9); g.stroke();
  g.font = '900 74px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PAID', w / 2, h / 2 + 4, w - 56); });
function billModel() { const g = new THREE.Group(); g.name = 'nbbill';
  // (the paper: a little curl, as it came off the roll)
  const pg = K.geo('nb_billg', () => { const q = new THREE.PlaneGeometry(BILL.w, BILL.h, 1, 14), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / BILL.h; p.setZ(i, 0.05 * Math.max(0, v - 0.1) ** 2 * 1.6); } q.computeVertexNormals(); return q; });
  const pm = new THREE.Mesh(pg, K.mat.lam(0xffffff, { map: billTex(), side: THREE.DoubleSide, emissive: 0x3a3a36 })); g.add(pm);
  const st = new THREE.Mesh(K.geo('nb_paidg', () => new THREE.PlaneGeometry(0.135, 0.0675)), K.mat.basic(0xffffff, { map: paidTex(), transparent: true, side: THREE.DoubleSide })); st.name = 'paid'; st.position.set(0, -0.045, 0.004); st.rotation.z = 0.22; g.add(st); return g; }
K.defineGrip('nbbill', 'pinch', { pf: [1, 2], pre: [30, 35, 12], face: '-z', pt: [0.5, 0, 0.5], into: '+y', depth: 0.022 });      // (by its bottom edge, the thumb on the front)
// his head swells (js/ragdoll.js headBig): put right when it's over, however it ends
function bigHead(em, s) { const r = em.c.rag; if (em.warm) return; if (!em._nbHead) { em._nbHead = true; em.onStop(() => { r.headBig = 1; em._nbHead = false; }); } r.headBig = 1 + (s - 1) * em.w; }
// the middle of his open mouth, his head `s` times its size (as ragdoll.js swells it: up from his chin), on the pose so far; out: how far in front of it
const _lp = new THREE.Vector3();
function mouthAt(em, s, bob, out, to) { const r = em.c.rag, a = r.parts.head.def.a, L = K.lips(r), y0 = a.y - 0.08; _lp.set(L.x * s, y0 + (L.y - 0.016 - y0) * s, a.z + (L.z - a.z) * s + out); return KC.fk(em, 'head', _lp, 0, bob, to); }
const THUMB_UP = { thumb: 0, index: 1, middle: 1, ring: 1, pinky: 1 };
const T_IN = 3.2, T_SHUT = 3.47;
export function onebite(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, yaw = r.yaw, fy = floorAt(r.root.x, r.root.z);
  // his head: swelling in three goes (and a wobble after each), biggest as it goes in; going down as he chews; a normal
  // size again with the swallow
  const pump = (a) => { const u = t - a; return u <= 0 ? 0 : 1 - Math.exp(-u * 11) * Math.cos(u * 21); };
  const big = 1 + (0.3 * pump(1.6) + 0.3 * pump(1.92) + 0.32 * pump(2.24) + 0.1 * pulse(t, T_SHUT, 0.22)) * (1 - 0.35 * ramp(t, 3.85, 5.05)) * (1 - ramp(t, 5.2, 5.55)) + 0.07 * pulse(t, 5.55, 0.16);
  bigHead(em, big);
  const gape = ramp(t, 1.95, 2.3) * (1 - ramp(t, T_SHUT - 0.09, T_SHUT)), full = ramp(t, T_SHUT - 0.1, T_SHUT) * (1 - ramp(t, 5.2, 5.45)), chew = full * ramp(t, 3.65, 3.85), ch = Math.sin((t - 3.7) * 12.5);
  const up = ramp(t, 2.6, 3.1), gone = ramp(t, T_IN, T_SHUT), look = ramp(t, 0.1, 0.4) * (1 - ramp(t, 1.45, 1.8)), sw = pulse(t, 5.2, 0.45), burp = bump(t, 5.8, 5.9, 6.2, 6.35), show = ramp(t, 6.55, 6.9);
  // stood square, a lean back to open up, into it as it goes in; the swallow: chin down then up
  for (const [S, sx] of [['L', 1], ['R', -1]]) { r.aim('uLeg' + S, sx * 0.13, -1, 0.05 * up); r.aim('lLeg' + S, sx * 0.09, -1, -0.05 * up); }
  Pz.chest.setFromAxisAngle(X, -0.12 * bump(t, 1.7, 2.4, 2.9, 3.3) + 0.12 * pulse(t, 3.1, 0.5) - 0.1 * burp);
  Pz.head.setFromAxisAngle(X, 0.34 * look - 0.24 * bump(t, 1.9, 2.4, 3.3, 3.75) + 0.05 * chew * ch + 0.3 * sw - 0.42 * burp);
  // his arms when they've nothing to hold: down by his sides; a hand to his belly as he chews; the right one round behind
  // him for the bill and up with it, the left a thumb up
  const patL = bump(t, 3.95, 4.25, 5.45, 5.85), back = bump(t, 5.95, 6.25, 6.35, 6.6);
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const R = S === 'R';
    const u = [sx * lerp(0.24, 0.42, patL), -0.95, 0.04 - (R ? 0.75 * back : 0)], l = [lerp(sx * 0.12, -sx * 0.62, patL), lerp(-0.95, -0.3, patL), lerp(0.22, 0.72, patL) - (R ? 0.75 * back : 0)];
    aimMix(r, 'uArm' + S, u, R ? [sx * 0.36, -0.78, 0.42] : [sx * 0.34, -0.9, 0.2], show); aimMix(r, 'lArm' + S, l, R ? [sx * 0.22, 0.62, 0.72] : [sx * 0.08, 0.35, 0.92], show); }
  const bob = -0.02 * kH * pulse(t, T_SHUT, 0.2), H = { along: {}, back: {} };
  // THE BURGER: held out and looked at, turned a bit one way and the other; up to his mouth; in, in one
  const bg = em.prop('burger', burgerModel); bg.visible = t < T_SHUT + 0.02;
  if (bg.visible || t < 3.85) {
    const turn = 0.24 * Math.sin((t - 0.3) * 3.3) * look, M = mouthAt(em, big, bob, 0.17 * kH, _v), C = P(em, yaw, fy, 0, 1.19, 0.36, _v2).lerp(M, up);
    C.y += 0.05 * kH * arc(t, 2.6, 3.1, 1);
    const f = D(yaw + turn, 0, -0.12 * look + 0.42 * up, 1, _v3).normalize(), off = ramp(t, T_IN + 0.12, T_IN + 0.3);
    const handsAt = _w1.copy(C).addScaledVector(D(yaw, 0, 0, 1, _w2), -0.09 * kH * ramp(t, T_IN, T_IN + 0.15));
    const down = ramp(t, 3.4, 3.8), keep = down > 0 ? ['L', 'R'].map(S => [r.pose['uArm' + S].clone(), r.pose['lArm' + S].clone()]) : null;
    const tw = twoHands(em, handsAt, f, 0.05 * off, bob); if (keep) ['L', 'R'].forEach((S, i) => { r.pose['uArm' + S].copy(keep[i][0].slerp(r.pose['uArm' + S], 1 - down)); r.pose['lArm' + S].copy(keep[i][1].slerp(r.pose['lArm' + S], 1 - down)); });
    if (off > 0) for (const S of ['L', 'R']) K.letGo(em, S);
    const s = kH * BG * (t < 0.35 ? Math.max(0.01, 1 - Math.exp(-t * 16) * Math.cos(t * 17)) : 1), q = Math.sin(Math.PI * Math.min(1, gone * 1.15 + 0.12)) * ramp(t, T_IN - 0.05, T_IN + 0.02), Q = turnOf(f, new THREE.Quaternion());
    const inside = mouthAt(em, big, bob, -0.06 * kH * big, new THREE.Vector3()), at = C.clone();
    K.late(em, () => { if (!bg.parent) return; if (tw.length === 2 && !off) at.copy(tw[0].position).add(tw[1].position).multiplyScalar(0.5); else at.copy(C); if (gone > 0) at.lerp(inside, gone);
      bg.position.copy(at); bg.quaternion.copy(Q); bg.scale.set(s * (1 - 0.34 * q) * (1 - 0.3 * gone), s * (1 - 0.2 * q) * (1 - 0.3 * gone), s * (1 + 0.12 * q)); }); }
  // THE BILL
  if (t > 6.27) { const b = em.prop('bill', billModel), F = D(yaw, 0.05, 0.02, 1, _w1).normalize(); b.scale.setScalar(kH); const jolt = pulse(t, 7.2, 0.14); r.aim('lArmR', -0.22, 0.62 - 0.1 * jolt, 0.72 - 0.25 * jolt);
    if (show < 0.999) aimMix(r, 'lArmR', [-0.12 , -0.95, -0.5], [-0.22, 0.62, 0.72], show);
    if (!em.warm) K.hold(em, 'R', b, 'nbbill', { key: 'nbbill#nb', aim: { at: _w2.copy(P(em, yaw, fy, 0, 1.2, 0, _w2)).addScaledVector(F, 60), axis: '+z', up: '+y' } });
    const st = b.getObjectByName('paid'), k = ramp(t, 7.09, 7.2); st.visible = t > 7.09; st.scale.setScalar(lerp(2.6, 1, k)); }
  K.face(em, { gape, full, jaw: gape * 0.8 + chew * (0.25 + 0.25 * ch) + 0.9 * burp + 0.35 * bump(t, 0.35, 0.45, 1.3, 1.5) + 0.3 * show, brow: 0.5 * look + 1.1 * gape - 0.4 * chew + 0.5 * show, blink: 0.05 + 0.75 * pulse(t, T_SHUT, 0.4) + 0.6 * sw + 0.5 * burp, smile: 0.6 * look + 1.2 * show });
  em.at(t, 0.35, 'a', () => em.say('ONE BITE AND IT\'S FREE, YEAH?')); em.at(t, 1.6, 'b', () => em.say('', null, 'boing')); em.at(t, 2.24, 'b2', () => em.say('', null, 'boing'));
  em.at(t, T_SHUT - 0.07, 'c', () => em.say('CHOMP!', null, 'chomp')); em.at(t, 4, 'd', () => em.say('MMMF. MMF.')); em.at(t, 5.23, 'e', () => em.say('GULP.', null, 'gulp'));
  em.at(t, 5.83, 'f', () => em.say('BUUURP!', null, 'burp')); em.at(t, 7.15, 'g', () => em.say('', null, 'stamp')); em.at(t, 7.3, 'h', () => em.say('PAID IN FULL. WHAT\'S FOR PUDDING?'));
  if (show > 0.3) { H.along.L = [0.1, 0.12, 1]; H.back.L = [1, 0.05, 0]; }      // (the thumb up)
  return { hand: { L: show > 0.5 ? THUMB_UP : patL > 0.4 ? KC.CURL.flat : 'palm', R: patL > 0.4 ? KC.CURL.flat : 'palm' }, along: H.along, back: H.back, bob };
}

// ======================================================================= THE BALL, THE POSTS
const RB = { L: 0.29, R: 0.096 };      // (a match ball: its length, its widest radius)
// four panels (u round it), pimpled for grip, a band near each end, the maker's name down two panels, the seams stitched
function rugbyTex() { return K.tex('nb_rball', 512, 256, (g, w, h) => {
  g.fillStyle = '#f3f0e6'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.07)'; for (let y = 2; y < h; y += 5) for (let x = (y / 5) % 2 ? 1.5 : 4, xx = x; xx < w; xx += 5) g.fillRect(xx, y, 2, 2);
  for (const v of [0.19, 0.81]) { g.fillStyle = '#0c3a8a'; g.fillRect(0, h * v - 11, w, 22); g.fillStyle = '#d4202e'; g.fillRect(0, h * v - 3, w, 6); }
  for (const u of [0.125, 0.625]) { g.save(); g.translate(w * u, h * 0.5); g.rotate(-Math.PI / 2); g.fillStyle = '#121212'; g.font = 'italic 900 30px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Gilbert', 0, 0);
    g.font = '700 13px Arial, sans-serif'; g.fillText('MATCH', 0, 24); g.restore(); }
  for (let i = 0; i <= 4; i++) { const x = w * i / 4; g.fillStyle = '#a19c90'; g.fillRect(x - 1.5, 0, 3, h); g.fillStyle = '#6f6b63'; for (let y = 3; y < h; y += 7) { g.fillRect(x - 4, y, 2, 3); g.fillRect(x + 2, y + 3, 2, 3); } }
}); }
export function rugbyBall() {
  const geo = K.geo('nb_rball', () => { const pts = []; for (let i = 0; i <= 28; i++) { const v = i / 28, s = Math.sin(Math.PI * v); pts.push(new THREE.Vector2(Math.max(0.003, RB.R * Math.pow(s, 0.82)), (v - 0.5) * RB.L)); } return new THREE.LatheGeometry(pts, 36); });
  const g = new THREE.Group(); g.name = 'rball'; const m = new THREE.Mesh(geo, std(0xffffff, { rough: 0.62, map: rugbyTex() })); m.castShadow = true; g.add(m); return g;
}
// rugby posts, W across, the bar Hb up, the uprights Hu high, padded at the foot (the pads' covers printed)
const POSTS = [{ W: 5.6, Hb: 3.0, Hu: 6.2 }, { W: 4.2, Hb: 2.3, Hu: 3.9 }, { W: 3.0, Hb: 1.7, Hu: 2.7 }];
function padTex() { return K.tex('nb_pad', 128, 256, (g, w, h) => { g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, h * 0.42, w, h * 0.16);
  g.fillStyle = '#c8102e'; g.font = '900 22px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RUGBY', w / 2, h / 2); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2); }); }
function postsModel(i) { return () => {
  const S = POSTS[i], g = new THREE.Group(); g.name = 'posts'; const white = std(0xf6f6f2, { rough: 0.5 }), pad = std(0xffffff, { rough: 0.85, map: padTex() });
  const up = K.geo('nb_up' + i, () => new THREE.CylinderGeometry(0.05, 0.058, S.Hu, 14)), bar = K.geo('nb_bar' + i, () => new THREE.CylinderGeometry(0.05, 0.05, S.W, 14)), pd = K.geo('nb_pd' + i, () => new THREE.BoxGeometry(0.42, Math.min(1.5, S.Hb * 0.5), 0.42, 1, 1, 1));
  for (const sx of [-1, 1]) { const u = new THREE.Mesh(up, white); u.position.set(sx * S.W / 2, S.Hu / 2, 0); const p = new THREE.Mesh(pd, pad); p.position.set(sx * S.W / 2, Math.min(1.5, S.Hb * 0.5) / 2, 0); g.add(u, p); }
  const b = new THREE.Mesh(bar, white); b.rotation.z = Math.PI / 2; b.position.y = S.Hb; g.add(b); return g; }; }
// a white line painted on the floor, L long
// the try line: a strip of pitch (mown turf, in stripes) with the white line painted across it, L wide, from TURF[0]
// behind the line to TURF[1] beyond it (the in-goal)
const TURF = [-0.6, 1.6];
function turfTex() { return K.tex('nb_turf', 128, 256, (g, w, h) => { g.fillStyle = '#3f8a35'; g.fillRect(0, 0, w, h); g.fillStyle = '#4c9a3f'; g.fillRect(0, 0, w / 2, h);
  for (let i = 0; i < 2600; i++) { const x = (i * 73.13) % w, y = (i * 37.71) % h; g.fillStyle = i % 3 ? 'rgba(20,60,15,0.25)' : 'rgba(150,200,110,0.22)'; g.fillRect(x, y, 1, 2 + (i % 3)); } }, { repeat: true }); }
function lineModel(L) { return () => { const g = new THREE.Group(), D0 = TURF[1] - TURF[0]; g.name = 'tryline';
  const tg = K.geo('nb_turf' + L, () => { const pg = new THREE.PlaneGeometry(L, D0).rotateX(-Math.PI / 2).translate(0, 0, (TURF[0] + TURF[1]) / 2), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 1.2, uv.getY(i) * D0 / 2.2); return pg; });
  const tm = new THREE.Mesh(tg, std(0xffffff, { rough: 0.95, map: turfTex(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); tm.position.y = 0.01;      // (clear of the floor: no flicker) tm.receiveShadow = true;
  const m = new THREE.Mesh(K.geo('nb_line' + L, () => new THREE.PlaneGeometry(L, 0.08).rotateX(-Math.PI / 2)), std(0xf7f7f2, { rough: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); m.position.y = 0.013; m.receiveShadow = true; g.add(tm, m); return g; }; }

// ======================================================================= TRY TIME
// the line where the ball goes down (ahead of his head as he lies), the posts behind it where they fit
function tryPlan(room, x, z, yaw, fy, k, lz) {
  const pt = pt2(x, z, yaw, k), top = room && room.bounds && room.bounds.y1 != null ? room.bounds.y1 - fy : 9, lineZ = lz;
  const free = (px, pz, hl, hw, h) => { const c = pt(px, pz); return !room || !anyHit(room, c[0], c[1], yaw, hl, hw, fy + 0.02, fy + h); };
  let line = 0; for (const L of [5, 4, 3, 2.2]) if (free(0, lineZ + (TURF[0] + TURF[1]) / 2, (TURF[1] - TURF[0]) / 2 * k + MARGIN, L / 2 * k + MARGIN, 0.05)) { line = L; break; }
  // (the posts stand on the try line, as on a pitch: the ball goes down between them, under the bar)
  let posts = -1; for (let i = 0; i < POSTS.length && posts < 0; i++) { const S = POSTS[i]; if (S.Hu * k + 0.15 > top) continue;
    if (free(0, lineZ, 0.3 + MARGIN, (S.W / 2 + 0.3) * k + MARGIN, S.Hu * k + 0.1)) posts = i; }
  return { line, lineZ, posts, d: 0 };
}
const BALL_AT = [0, -0.118, -0.07];      // (the ball's middle in the hand's frame: out of the palm, along the fingers)
const _bq = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _F = { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 };
export function tryline(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, yaw = r.yaw, fy = floorAt(r.root.x, r.root.z), D2 = defs(r), lz = (D2.uArmL.a.y - D2.pelvis.a.y) / kH + 0.36, st = plan(em, 'try', (...a) => tryPlan(...a, lz));
  const runE = 1 - ramp(t, 1.4, 1.55), fl = ss(clamp01((t - 1.45) / 0.4)) * (1 - ramp(t, 3.05, 3.55)), up = ramp(t, 3.4, 3.7), dive = arc(t, 1.42, 1.85, 0.14 * kH), squash = pulse(t, 1.85, 0.2);
  const plank = ramp(t, 2.9, 3.05), kick = t > 2.2 && t < 2.85 ? Math.sin((t - 2.2) * 14) : 0;
  // running (in place), the ball tucked in his left hand against his ribs; flat out over the line; up; arms up
  let s = 0; if (runE > 0.01) s = em.walkLegs(t, 2.7, 0.5 * runE);
  for (const [S, sx] of [['L', 1], ['R', -1]]) { if (fl > 0.01 || runE < 0.99) { aimMix(r, 'uLeg' + S, runE > 0.5 ? [sx * 0.08, -1, 0.2 * (S === 'L' ? s : -s)] : [sx * 0.09, -1, 0], [sx * 0.07, -1, -0.12], fl);
      aimMix(r, 'lLeg' + S, [sx * 0.06, -1, 0], [sx * 0.05, lerp(-0.5 - 0.25 * (S === 'L' ? kick : -kick), -1, plank), lerp(-0.85, -0.1, plank)], fl); }
    const ua = [sx * lerp(0.2, 0.42, up), lerp(-0.75, 0.9, up), lerp(-0.45 * sx * s, 0.1, up)], la = [sx * lerp(0.1, 0.32, up), lerp(-0.2, 0.95, up), lerp(1, 0.05, up)];
    aimMix(r, 'uArm' + S, ua, [sx * 0.3, 1, 0.12], fl); aimMix(r, 'lArm' + S, la, [sx * 0.2, 1, 0.1], fl); }
  Pz.chest.setFromAxisAngle(X, 0.32 * runE - 0.15 * fl); Pz.head.setFromAxisAngle(X, 0.05 * runE - 0.9 * fl - 0.35 * up);
  over(r, fl * Math.PI / 2);
  const bob = lift(em, dive), fwd = D(yaw, 0, 0, 1, _f), left = D(yaw, 1, 0, 0, _l);
  // where the ball goes down: on the floor ahead of his shoulders as he lies flat, across him; both hands on it
  const sL = flatShoulder(em, 'L', -0.15, bob, new THREE.Vector3()), sR = flatShoulder(em, 'R', -0.15, bob, new THREE.Vector3());
  const B = sL.add(sR).multiplyScalar(0.5).addScaledVector(fwd, 0.36 * kH); B.y = fy + RB.R * kH;
  const ball = em.prop('rball', rugbyBall), H = { along: {}, back: {} };
  const reach = ramp(t, 1.5, 1.82) * (1 - ramp(t, 2.95, 3.1)), tuck = 1 - ramp(t, 1.4, 1.6);
  if (tuck > 0.01) {      // the left hand at his ribs, the ball in it
    const at = P(em, yaw, fy, 0.24, 1.0, 0.12), [a, b] = KC.gripTo(em, 'L', at, BALL_AT, D(yaw, -0.25, 0.1, 1).normalize(), D(yaw, 1, 0.15, 0).normalize(), D(yaw, 0.8, -0.5, -0.4).normalize(), 0, bob); H.along.L = a; H.back.L = b;
    KC.hold(em, ball, 'L', BALL_AT, [0, Math.PI / 2, 0]); }
  if (reach > 0.01) {      // both hands to it (the ball goes with the left till it's down)
    for (const [S, sx] of [['L', 1], ['R', -1]]) { const n = _v.copy(left).multiplyScalar(-sx * 0.75).add(_v2.set(0, -0.66, 0)).normalize(), side = B.clone().addScaledVector(n, -(RB.R + 0.022) * kH).addScaledVector(fwd, -0.03 * kH);
      const from = KC.fk(em, 'lArm' + S, D2['lArm' + S].b, 0, bob, new THREE.Vector3()), at = from.lerp(B, reach), back = _v3.copy(n).negate();
      const [a, b] = KC.gripTo(em, S, reach > 0.99 ? side.addScaledVector(n, (RB.R + 0.022) * kH) : at, BALL_AT, fwd.clone(), back, D(yaw, sx * 0.7, 0.4, -0.3).normalize(), 0, bob); H.along[S] = a; H.back[S] = b; } }
  if (tuck <= 0.01) {      // the ball: in his left hand on the way down, then on the floor on the line, across him
    KC.release(ball); const placeBall = () => { if (!ball.parent) return; ball.scale.setScalar(kH);
      _bq.setFromAxisAngle(Y, yaw + Math.PI / 2).multiply(_hq.setFromAxisAngle(X, Math.PI / 2));
      if (reach > 0.99 || t > 2.0) { ball.position.copy(B); ball.quaternion.copy(_bq); }
      else { const F = KC.handFrame(em, 'L', _F); ball.position.set(BALL_AT[0], BALL_AT[1], BALL_AT[2]).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr).lerp(B, ramp(t, 1.62, 1.82)); ball.quaternion.copy(_bq); } };
    KC.late(em, placeBall); }
  const planted = pushUp(em, ramp(t, 2.95, 3.08) * (1 - ramp(t, 3.4, 3.55)), -0.15, bob, H);
  // the line, the posts
  if (st.line) { const ln = em.prop('tryline' + st.line, lineModel(st.line)); ln.position.copy(B); ln.position.y = fy; ln.rotation.set(0, yaw, 0); ln.scale.setScalar(kH); }
  if (st.posts >= 0) { const po = em.prop('posts' + st.posts, postsModel(st.posts)); po.position.copy(B).addScaledVector(fwd, st.d * kH); po.position.y = fy; po.rotation.set(0, yaw, 0); po.scale.setScalar(kH); }
  const pf = K.puff(em, 'nb_puff', 12); K.puffAt(pf, _v.copy(B).addScaledVector(fwd, -0.5 * kH).setY(fy + 0.03), 0.8 * kH, (t - 1.85) / 0.5);
  K.face(em, { jaw: t > 1.9 && t < 2.6 ? 1.0 : up > 0.5 ? 0.8 : 0.2, brow: up > 0.5 ? 1 : 0.2, blink: squash > 0.3 ? 0.8 : 0.05 });
  em.at(t, 0.2, 'a', () => em.say(' GIVE IT TO THE BIG MAN!')); em.at(t, 1.85, 'b', () => em.say('', null, 'thud')); em.at(t, 2.0, 'c', () => em.say('TRYYYYY!!', null, 'cheer'));
  em.at(t, 3.6, 'd', () => em.say('THAT\'S FIVE POINTS, RON. FIVE.', null, 'siu'));
  const hd = (S) => (tuck > 0.5 && S === 'L') || reach > 0.5 ? KC.CURL.ball : planted ? KC.CURL.flat : up > 0.5 ? 'open' : 'palm';
  return { hand: { L: hd('L'), R: hd('R') }, along: H.along, back: H.back, bob, full: true };      // (no squash here: the ball's on the floor)
}
