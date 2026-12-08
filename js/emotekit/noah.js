// NOAH'S EMOTES (group C): js/emotes.js hands each its turn (bellybounce(em, t), conversion, scrum, tryline). Built on
// common.js (shared shapes, materials and pictures; the dust), kitc.js (the body's own FK, exact reaches), folk.js (the
// opposing prop) and space.js (room for the posts, the ball's flight and the scrum).
//
// BELLY BOUNCE (4.2s): a crouch, a hop up and over flat (arms out in front: superman), down on his belly with a squash
// and a puff of dust, two bounces (BOING, boing), a happy kick of the legs, then up onto his hands, sprung up onto his
// feet: TA-DAA. His lowest point (belly, face, knees, toes or soles: his own shape) is always on the floor, never in it.
// CONVERSION KICK (4.6s): a match ball stood on a kicking tee; a look at the posts, steps back, the run-up and the kick
// (his boot through the ball as it goes); the ball flies end over end over the bar between the posts, set up ahead where
// there's room (smaller posts where there's less; none at all: it flies off into the room there is, never through a
// wall or the ceiling), lands, bounces and rolls to a stop.
// SCRUM DOWN (4.4s): CROUCH, BIND, SET: an opposing prop (green and white hoops) crouches in, binds over his back and
// engages him right shoulder to right shoulder, heads past each other, eyes on each other; HEAVE: Noah drives him back
// off his feet and down onto his backside, and stands up a winner. No room in front of him: no opponent.
// TRY TIME (4.6s): the ball in his left hand tucked to his ribs, the run at the line, a dive over it, the ball grounded
// on the line under both hands (exactly: the ball on the floor, his palms on it), up, arms in the air; the posts behind
// the line where there's room.
// Everything comes from the emote's clock and where he stood when it started (rounded): the same on every screen.
import * as THREE from 'three';
import * as K from './common.js';
import * as KC from './kitc.js';
import { anyHit, floorAt } from './space.js';
import { folk } from './folk.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const lerp = (a, b, k) => a + (b - a) * k;
const arc = (t, a, b, h) => (t > a && t < b ? 4 * h * ((t - a) / (b - a)) * (1 - (t - a) / (b - a)) : 0);      // (a hop: up and down again)
const pulse = (t, a, d) => (t > a && t < a + d ? Math.sin(Math.PI * (t - a) / d) : 0);
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _m = new THREE.Matrix4();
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

// ======================================================================= THE BALL, THE TEE, THE POSTS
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
// a kicking tee: an orange plastic cone with a cup on top that the ball stands in
function teeModel() {
  const geo = K.geo('nb_tee', () => new THREE.LatheGeometry([[0.001, 0], [0.058, 0], [0.06, 0.006], [0.052, 0.014], [0.03, 0.034], [0.022, 0.058], [0.026, 0.07], [0.031, 0.074], [0.03, 0.077], [0.02, 0.072]].map(([a, b]) => new THREE.Vector2(a, b)), 28));
  const g = new THREE.Group(); g.name = 'tee'; g.add(new THREE.Mesh(geo, std(0xff6a13, { rough: 0.45, side: THREE.DoubleSide }))); return g;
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

// ======================================================================= CONVERSION KICK
// the posts and the ball's flight: a clear run ahead of the tee (the room's walls, things in it, its ceiling) for the
// flight, the bounce and the roll; the biggest posts that fit, or none (and a flight into what room there is)
function kickPlan(room, x, z, yaw, fy, k) {
  const pt = pt2(x, z, yaw, k), top = room && room.bounds && room.bounds.y1 != null ? room.bounds.y1 - fy : 9;
  const clear = (L, hw, h) => { const a = pt(0, 0.3), b = pt(0, 0.3 + L); return !room || !anyHit(room, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, yaw, L / 2 + MARGIN, hw + MARGIN, fy + 0.05, fy + h); };
  for (let i = 0; i < POSTS.length; i++) { const S = POSTS[i]; for (const L of [9, 7.5, 6.2, 5.2]) { const Lk = L * k, apex = (S.Hb + 0.85) * k;
    if (S.Hu * k + 0.15 > top || apex + 0.3 > top) continue; if (!clear(Lk + 1.4 * k, (S.W / 2 + 0.25) * k, Math.max(S.Hu * k, apex) + 0.2)) continue;
    return { posts: i, d: 0.6 * L, land: L, apex: S.Hb + 0.85, end: L + 1.3 }; } }
  for (const L of [5, 3.8, 2.8, 2]) { const apex = Math.min(1.8, (top - 0.4) / k); if (apex < 0.9) break; if (clear(L * k + 1.0 * k, 0.4 * k, apex * k + 0.25)) return { posts: -1, land: L, apex, end: L + 0.9 }; }
  return { posts: -1, land: 1.1, apex: Math.max(0.6, Math.min(1.6, (top - 0.4) / k)), end: 1.5 };
}
// the kicking leg's sweep: back, through the ball (contact at TK), up high, down again
const TK = 1.64;
function kickLeg(t, th) {
  const kf = [[1.38, 0, 0.15], [1.52, -0.55, 1.45], [TK, th, 0.0], [1.84, 1.3, 0.05], [2.25, 0.1, 0.15]];
  if (t <= kf[0][0]) return [0, 0.15]; if (t >= kf[kf.length - 1][0]) return [kf[kf.length - 1][1], kf[kf.length - 1][2]];
  for (let i = 1; i < kf.length; i++) if (t <= kf[i][0]) { const u = ss((t - kf[i - 1][0]) / (kf[i][0] - kf[i - 1][0])); return [lerp(kf[i - 1][1], kf[i][1], u), lerp(kf[i - 1][2], kf[i][2], u)]; }
}
export function conversion(em, t) {
  const r = em.c.rag, Pz = r.pose, kH = em.kH, yaw = r.yaw, fy = floorAt(r.root.x, r.root.z), st = plan(em, 'kick', kickPlan), D2 = defs(r);
  // where the ball stands: where his boot meets it with the leg swung through at th (the ball's middle at the tee's
  // cup plus half its length, upright, leant back a little)
  const hip = D2.uLegR.a, Lg = D2.uLegR.a.distanceTo(D2.uLegR.b) + D2.lLegR.a.distanceTo(D2.lLegR.b), by = (0.074 + RB.L / 2 * 0.97) * kH, foot = 0.075 * kH;
  const th = Math.acos(clamp01((hip.y - (by - foot * 0.4 - 0.02 * kH) - (r.paintBB ? r.paintBB.min : 0)) / Lg)), bz = (hip.z + Lg * Math.sin(th)) / kH + 0.13, bx = hip.x / kH;
  const tee = em.prop('tee', teeModel), ball = em.prop('rball', rugbyBall);
  P(em, yaw, fy, bx, 0, bz, tee.position); tee.position.y = fy; tee.rotation.set(0, yaw, 0); tee.scale.setScalar(kH);
  // the run-up: steps back (in place), the run, the plant and the kick, the follow-through; watching it go, arms up
  const back = bump(t, 0.45, 0.6, 0.85, 0.98), run = t > 0.98 && t < 1.4, look = bump(t, 0.05, 0.3, 0.4, 0.55), cheer = ramp(t, 2.65, 2.95), [kth, kkn] = kickLeg(t, th);
  if (back > 0.01 || run) em.walkLegs(t, run ? 2.6 : -1.6, run ? 0.42 : 0.3 * back);
  else { r.aim('uLegR', -0.07, -Math.cos(kth), Math.sin(kth)); r.aim('lLegR', -0.05, -Math.cos(kth - kkn), Math.sin(kth - kkn)); r.aim('uLegL', 0.09, -1, 0.06 * (t > 1.4 && t < 2.2 ? 1 : 0)); r.aim('lLegL', 0.07, -1, -0.05); }
  const swing = t > 1.4 && t < 2.3 ? Math.sin(clamp01((t - 1.4) / 0.9) * Math.PI) : 0;
  for (const [S, sx] of [['L', 1], ['R', -1]]) em.standArms(S, sx, [lerp(0.25 + 0.5 * swing * (S === 'L' ? 1 : 0.6), 0.35, cheer), lerp(-0.8 + 0.6 * swing, 1, cheer), lerp(0.15 - 0.4 * swing * (S === 'L' ? -1 : 1), 0.1, cheer)], [lerp(0.2, 0.25, cheer), lerp(-0.6 + 0.4 * swing, 1, cheer), lerp(0.35, 0, cheer)]);
  Pz.chest.setFromAxisAngle(X, 0.22 * (run ? 1 : 0) + 0.25 * look - 0.25 * swing * (t > TK ? 1 : 0) - 0.1 * cheer); Pz.head.setFromAxisAngle(X, 0.35 * look - 0.45 * (t > 1.7 && t < 2.9 ? 1 : 0) - 0.25 * cheer);
  // the ball: stood on the tee till his boot meets it; then the flight (end over end), the bounce, the roll
  const fwd = D(yaw, 0, 0, 1, _v2), side = D(yaw, 1, 0, 0, _v3), s0 = bz * kH, T1 = TK + 1.15, T2 = T1 + 0.42, T3 = T2 + 0.7;
  // (end over end: the top going away from him; it comes to rest on its side. Its middle never lower than its own
  // half-height turned as it is: never into the floor)
  const S1 = Math.PI * 3.5, S2 = S1 + 1.6, S3 = Math.PI * 4.5 + 0.25;
  if (t < TK) { ball.position.copy(tee.position); ball.position.y = fy + by; ball.quaternion.setFromAxisAngle(X, -0.25).premultiply(_q.setFromAxisAngle(Y, yaw)); }
  else { const y0 = by, y1 = RB.R * kH, Lf = st.land * kH; let s, y, spin;
    if (t < T1) { const u = (t - TK) / (T1 - TK); s = Lf * u; y = y0 + (y1 - y0) * u + 4 * (st.apex * kH - y0 * 0.5) * u * (1 - u); spin = u * S1; }
    else if (t < T2) { const u = (t - T1) / (T2 - T1); s = Lf + 0.7 * kH * u; y = y1 + 0.32 * kH * 4 * u * (1 - u); spin = S1 + u * (S2 - S1); }
    else { const u = clamp01((t - T2) / (T3 - T2)), e = 1 - (1 - u) * (1 - u); s = Lf + 0.7 * kH + (st.end - st.land - 0.7) * kH * e; y = y1; spin = S2 + e * (S3 - S2); }
    const a = -0.25 + spin, hh = Math.hypot(RB.L / 2 * Math.cos(a), RB.R * Math.sin(a)) * kH;
    ball.position.copy(tee.position).addScaledVector(fwd, s); ball.position.y = fy + Math.max(y, hh); ball.quaternion.setFromAxisAngle(X, a).premultiply(_q.setFromAxisAngle(Y, yaw)); }
  ball.scale.setScalar(kH);
  if (st.posts >= 0) { const po = em.prop('posts' + st.posts, postsModel(st.posts)); P(em, yaw, fy, 0, 0, bz + st.d, po.position); po.position.y = fy; po.rotation.set(0, yaw, 0); po.scale.setScalar(kH); }
  K.face(em, { jaw: cheer > 0.3 ? 0.85 : t > 1.5 && t < 1.75 ? 0.4 : 0.05, brow: look > 0.3 ? 0.3 : cheer > 0.3 ? 1.0 : -0.2, blink: 0.05 });
  em.at(t, 0.15, 'a', () => em.say('RIGHT. FOCUS.')); em.at(t, TK, 'k', () => em.say('', null, 'thwack'));
  em.at(t, 2.75, 'c', () => em.say(st.posts >= 0 ? ' OVER THE BAR! CONVERSION!' : ' WHAT A BOOT!', null, 'whistle'));
  return { hand: { L: cheer > 0.5 ? 'fist' : 'open', R: cheer > 0.5 ? 'fist' : 'open' }, bob: lift(em, run ? Math.abs(Math.sin(t * 15)) * 0.03 * kH : 0), full: true };
}

// ======================================================================= SCRUM DOWN
// the opposing prop: an original big lad in green and white hoops
const hoops = (g, w, h) => { g.fillStyle = '#f2f2ee'; for (let i = 0; i < 7; i++) g.fillRect(0, h * (0.04 + i * 0.15), w, h * 0.065); g.fillStyle = '#ffffff'; g.font = '900 54px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3', 0, h * 0.42); g.fillText('3', w, h * 0.42); };
export const PROP3 = { kind: 'adult', h: 1.84, girth: 1.3, skin: 0xc68e6a, hair: { style: 'buzz', color: 0x2a1d14 }, beard: 'short', top: { color: 0x17703a, sleeves: 'short', print: hoops, printKey: 'nb_hoops', trim: 0xffffff, collar: true },
  bottom: { color: 0xf2f2ee, kind: 'shorts' }, socks: { color: 0x17703a, len: 0.85 }, shoes: { color: 0x111111, sole: 0x2a2a2a }, hands: 'grip', eyes: 0x3a2a1a };
// room in front for him to come in, be driven back and land on his backside
function scrumPlan(room, x, z, yaw, fy, k) { const pt = pt2(x, z, yaw, k), a = pt(-0.45, 0.35), b = pt(-0.45, 3.0);
  return { opp: !room || !anyHit(room, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, yaw, 1.33 * k + MARGIN, 0.45 * k + MARGIN, fy + 0.05, fy + 1.9 * k) }; }
// Noah at time t (absolute turns, his own frame): bent into the stance, the back flat, the head up, on the balls of his
// feet; on HEAVE the legs drive (straightening, short steps); stood up at the end
function scrumPose(em, t) {
  const r = em.c.rag, Pz = r.pose, down = ramp(t, 0.25, 0.85) * (1 - ramp(t, 3.45, 3.9)), drive = ramp(t, 2.3, 2.6) * (1 - ramp(t, 3.05, 3.4)), ph = t > 2.3 && t < 3.1 ? Math.sin((t - 2.3) * 15) : 0;
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const st = (S === 'L' ? ph : -ph) * drive;
    aimMix(r, 'uLeg' + S, [sx * 0.08, -1, 0], [sx * 0.21, lerp(-0.68, -0.86, drive), lerp(0.66, 0.4, drive) + 0.16 * st], down);
    aimMix(r, 'lLeg' + S, [sx * 0.06, -1, 0], [sx * 0.1, lerp(-0.8, -0.62, drive), lerp(-0.58, -0.8, drive) - 0.1 * st], down); }
  Pz.pelvis.setFromAxisAngle(X, 1.18 * down + 0.12 * drive); Pz.chest.setFromAxisAngle(X, 1.36 * down + 0.06 * drive); Pz.head.setFromAxisAngle(X, 0.5 * down);
  return { down, drive };
}
// the middle of his back (the scan's own: the furthest-back point over his spine), his chest's frame
const BACK = new WeakMap();
function backPt(em) { const r = em.c.rag, geo = r.mesh && r.mesh.geometry; let b = geo && BACK.get(geo); if (b) return b; const D2 = defs(r), kH = em.kH, pos = geo && geo.attributes.position, y0 = lerp(D2.chest.a.y, D2.chest.b.y, 0.55);
  b = new THREE.Vector3(0, y0, D2.chest.a.z - 0.14 * kH); if (pos) for (let i = 0; i < pos.count; i++) { if (Math.abs(pos.getX(i)) > 0.06 * kH || Math.abs(pos.getY(i) - y0) > 0.05 * kH) continue; if (pos.getZ(i) < b.z) b.z = pos.getZ(i); }
  if (geo) BACK.set(geo, b); return b; }
// his right shoulder (the joint) at time t, his bob as it is then
function shoulderAt(em, t, out) { scrumPose(em, t); return KC.fk(em, 'uArmR', defs(em.c.rag).uArmR.a, 0, lift(em, 0), out); }
const _sN = new THREE.Vector3(), _sO = new THREE.Vector3(), _bk = new THREE.Vector3(), _f = new THREE.Vector3(), _l = new THREE.Vector3(), _w1 = new THREE.Vector3(), _w2 = new THREE.Vector3();
const _fq = new THREE.Quaternion();
const flatFoot = (F, S) => F.b['foot' + S].quaternion.copy(F.acc('foot' + S, _fq).invert());
export function scrum(em, t) {
  const r = em.c.rag, kH = em.kH, yaw = r.yaw, fy = floorAt(r.root.x, r.root.z), st = plan(em, 'scrum', scrumPlan), D2 = defs(r);
  const fwd = D(yaw, 0, 0, 1, _f), up = _l.set(0, 1, 0);
  // the opposing prop: walks in crouched, binds at arm's length, engages on SET (the hit), is driven back on HEAVE, goes
  // down onto his backside
  let O = null, F = null; const fall = ramp(t, 3.05, 3.5), bind = ramp(t, 0.95, 1.35) * (1 - ramp(t, 2.98, 3.12));
  if (st.opp) {
    O = em.prop('prop3', () => folk(PROP3)); F = O.userData.folk; O.visible = true;
    // where Noah's right shoulder is (when he's let go of: at that moment, the same whenever you look)
    shoulderAt(em, Math.min(t, 3.05), _sN); const nbob = lift(em, 0);
    const gap = 0.7 * kH * (1 - ramp(t, 0.2, 1.0)) + 0.32 * kH * (1 - ramp(t, 1.58, 1.72)) + 0.05 * kH * ramp(t, 2.4, 3.05), back = 0.78 * kH * ss(fall);
    F.reset(); const crouch0 = ramp(t, 0.2, 0.8), crouch = crouch0 * (1 - fall), hipA = lerp(1.3 * crouch0, -0.5, fall);
    F.turn('hips', hipA, 0, 0); F.turn('spine', 0.1 * crouch, 0, 0); F.turn('chest', 0.06 * crouch, 0, 0);
    // (his right shoulder a shoulder's touch in front of Noah's, at its height, him facing Noah; sat: his hips down)
    O.rotation.set(0, yaw + Math.PI, 0); const so = F.at('armR', _sO), hipY = F.J.thighL.y;
    F.b.root.position.y = lerp((_sN.y - fy - so.y - 0.04) * crouch0, 0.24 - hipY, fall);
    const want = _bk.copy(_sN).addScaledVector(fwd, 0.18 * kH + gap + back); D(yaw + Math.PI, so.x, 0, so.z, _v);
    O.position.set(want.x - _v.x, fy, want.z - _v.z); O.updateMatrixWorld(true);
    // feet: behind him on the balls of his feet (short steps walking in, scrabbling as he's driven); sat: out in front
    const walk = 1 - ramp(t, 0.9, 1.0), scr = ramp(t, 2.4, 2.6) * (1 - fall);
    for (const [S, sx] of [['L', 1], ['R', -1]]) { const hip = F.at('thigh' + S, _w1), ph = Math.sin(t * 13 + (S === 'L' ? 0 : Math.PI));
      const fz = lerp(hip.z - 0.12 - 0.32 * crouch + 0.09 * ph * (walk + scr), hip.z + 0.56, fall), fyL = F.J['foot' + S].y + 0.05 * Math.max(0, ph) * walk * (1 - fall);
      F.reachLeg(S, _w2.set(sx * 0.19, fyL, fz), fall > 0.5 ? [0, 1, 0.3] : [0, 0, 1], true); flatFoot(F, S); }
    // arms: the right over Noah's back (bound on: his hand on Noah's shirt), the left on his own knee; sat: back on the
    // floor behind him
    const nb = KC.fk(em, 'chest', backPt(em), 0, nbob, _w1).addScaledVector(D(yaw, 1, 0, 0), 0.1 * kH).addScaledVector(fwd, -0.06 * kH); nb.y += 0.03 * kH;      // (across his back, a hand on his shirt)
    const knee = (S) => F.at('shin' + S, new THREE.Vector3()).add(_v.set(S === 'L' ? 0.03 : -0.03, 0.08, 0.06));
    if (fall > 0.5) for (const [S, sx] of [['L', 1], ['R', -1]]) F.reachArm(S, _w2.set(sx * 0.3, 0.2, F.at('thighL').z - 0.34), [sx * 0.5, 0.2, -0.6], true);
    else { F.reachArm('R', F.toLocal(nb).lerp(knee('R'), 1 - bind), [-0.5, 0.7, 0.1], true); F.reachArm('L', knee('L'), [0.7, -0.2, -0.4], true); }
    F.lookAt(KC.fk(em, 'head', D2.head.b, 0, nbob, _w1), t < 1.6 ? 1 : 0.5 + 0.5 * fall); F.done();
    em.at(t, 3.42, 'f', () => em.say('', null, 'thud'));
  }
  // Noah: hands on his knees, then the right bound over the opponent's back (on his shirt); let go when he goes down;
  // stood up, fists in the air
  const { down, drive } = scrumPose(em, t), win = ramp(t, 3.65, 3.95), bob = lift(em, 0), H = { along: {}, back: {} };
  for (const [S, sx] of [['L', 1], ['R', -1]]) em.standArms(S, sx, [lerp(0.2, 0.55, win), lerp(-1, 0.85, win), 0.1], [lerp(0.2, 0.3, win), lerp(-1, 0.95, win), lerp(0.15, 0, win)]);
  if (down > 0.02) for (const [S, sx] of [['L', 1], ['R', -1]]) {
    const kn = KC.fk(em, 'lLeg' + S, D2['lLeg' + S].a, 0, bob, _w1).addScaledVector(fwd, 0.05 * kH).addScaledVector(up, 0.07 * kH), hn = KC.fk(em, 'lArm' + S, D2['lArm' + S].b, 0, bob, _w2);
    let at = hn.lerp(kn, down);
    if (S === 'R' && F && bind > 0) { const ob = F.toWorld(F.at('chest', new THREE.Vector3()).lerp(F.at('spine', new THREE.Vector3()), 0.4)); ob.y += 0.17;      // (on his back, over his spine)
      at = at.lerp(ob, bind * down); if (bind > 0.5) { H.along.R = KC.toBody(em, D(yaw, 0.35, -0.3, 1).normalize()); H.back.R = [0, 1, 0]; } }
    KC.armTo(em, S, at, D(yaw, sx * 0.8, S === 'R' && bind > 0.3 ? 0.6 : 0.1, -0.4).normalize(), 0, bob); }
  K.face(em, { jaw: drive > 0.2 ? 0.9 : 0.2, brow: drive > 0.2 ? -0.9 : win > 0.4 ? 1 : -0.3, blink: drive > 0.2 ? 0.6 : 0.05 });
  em.at(t, 0.3, 'a', () => em.say('CROUCH...')); em.at(t, 1.0, 'b', () => em.say('BIND...')); em.at(t, 1.7, 'c', () => em.say('SET!', null, 'clack')); em.at(t, 2.3, 'd', () => em.say(' HEEEAAAVE!!', null, 'grunt'));
  const hs = win > 0.3 ? 'fist' : down > 0.5 ? 'grip' : 'open';
  return { hand: { L: hs, R: hs }, along: H.along, back: H.back, bob, full: true };
}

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
