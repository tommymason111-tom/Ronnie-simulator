// TOMMY'S MOVEMENT, REDONE (the owner, 2026-12-15: "movement is jolty, and arms and legs pass through the body"). Only
// for a body whose model asks for it (`anim2` in its modelBody: Tommy's, js/tommy.js); everyone else is as before until
// the owner approves. sessionStorage rs_anim2 '0' turns it off, '1' turns it on for every body (tests).
//
// What was wrong, measured (docs/wiki/problems.md 2026-12-15):
//   1. nothing owned the body's speed or turning: the game set its walking velocity and facing outright, so a start,
//      a stop or a turn round happened in one frame (the hips 250-700 m/s/s; a 180 at a run went backwards first);
//   2. several things wrote the same arm and chest bones and switched on and off at full strength (talking, the
//      walk/jog/run clips by raw speed, getting up): the arms jumped up to 90 degrees in a frame;
//   3. nothing kept the arms out of his own body: the arms hung and swung 4-10cm inside his torso (and his open shirt),
//      and limp, they went straight through it (only the legs collided with each other).
// What it does now, in the order a frame runs:
//   - `Loco` (from Character.update): his speed comes up and down at a person's rate (speeding up ~5 m/s/s, braking ~8)
//     and he turns at a person's rate (picking up and losing turning speed smoothly); a run turned round arcs round
//     instead of running backwards. The stride is planned from how he really moves (gait.js reads it).
//   - `animPost` (from Ragdoll.animate, after everything has posed him and before the parts are placed):
//       a. INERTIALIZATION: any bone of the trunk, head or arms that jumps (a pose switched in or out at full strength,
//          whatever did it) is eased over ~0.25s from where it was drawn into the new pose, still following it;
//       b. ARM CLEARANCE: each arm is checked against his own torso as scanned (its cross-sections at every 2cm of
//          height, from the skin of the model, open shirt and all: `torsoProfile`) with the arm's own thickness; an arm
//          that would go in is turned out at the shoulder, just enough, keeping the elbow's bend.
//   - `selfContact` (from Ragdoll.control, limp only): the same torso and arm shapes as contacts in the physics, so a
//     falling arm lands against the body, never through it.
import * as THREE from 'three';
import { bodyRules, posePreset } from './bodyrules.js';
import { backRules } from './jointrules.js';

const ss = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
export function anim2Wanted(body) { const s = ss('rs_anim2'); if (s === '0') return false; if (s === '1') return true; return !!(body && body.anim2); }

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const TAU = Math.PI * 2;
const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const sstep = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------------------------------------------- his torso's shape
// Per 2cm of height (bind pose, metres), the torso's outline round its middle as a radius every 15 degrees, taken from
// the skin of the trunk's own skin bones (a robust outer edge: the 85th centile of each sector, less 4mm for flesh and
// cloth giving); and each arm piece's thickness. Made once per model, on first use.
const Y0 = 0.7, DY = 0.02, NB = 24, CLOTH_ROOM = 0.017;
const PROF = new WeakMap();
export function torsoProfile(rag) {
  const m = rag.mesh; if (!m || !m.skeleton || !m.geometry) return null;
  let p = PROF.get(m.geometry); if (p) return p;
  const g = m.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, names = m.skeleton.bones.map(b => b.name || '');
  if (!P || !SI || !SW) return null;
  const top = rag.parts.chest.def.b.y, NS = Math.max(1, Math.ceil((top - Y0) / DY));
  const torso = names.map(n => /^(trunk|spine|hips|chest)/.test(n)), uarm = names.map(n => /^upperarm/.test(n)), farm = names.map(n => /^(forearm|wrist)/.test(n)), hand = names.map(n => /^(hand|palm)/.test(n));
  const bins = Array.from({ length: NS * NB }, () => []), xs = Array.from({ length: NS }, () => []), zs = Array.from({ length: NS }, () => []);
  const main = new Int32Array(P.count);
  for (let v = 0; v < P.count; v++) { let bk = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(v, k); if (w > bw) { bw = w; bk = SI.getComponent(v, k); } } main[v] = bk;
    if (!torso[bk]) continue; const i = Math.floor((P.getY(v) - Y0) / DY); if (i < 0 || i >= NS) continue; xs[i].push(P.getX(v)); zs[i].push(P.getZ(v)); }
  const pct = (a, q) => { if (!a.length) return 0; const s = Float32Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
  const cx = new Float32Array(NS), cz = new Float32Array(NS), R = new Float32Array(NS * NB), ok = new Uint8Array(NS);
  for (let i = 0; i < NS; i++) { if (xs[i].length < 24) continue; ok[i] = 1; cx[i] = (pct(xs[i], 0.98) + pct(xs[i], 0.02)) / 2; cz[i] = (pct(zs[i], 0.98) + pct(zs[i], 0.02)) / 2;
    for (let k = 0; k < xs[i].length; k++) { const dx = xs[i][k] - cx[i], dz = zs[i][k] - cz[i], b = Math.floor(((Math.atan2(dz, dx) + TAU) % TAU) / TAU * NB) % NB; bins[i * NB + b].push(Math.hypot(dx, dz)); } }
  for (let i = 0; i < NS; i++) { if (!ok[i]) continue;
    for (let b = 0; b < NB; b++) R[i * NB + b] = Math.max(0, pct(bins[i * NB + b], 0.85) - 0.004);
    for (let b = 0; b < NB; b++) if (!bins[i * NB + b].length) { let l = 1, r2 = 1; while (l < NB && !bins[i * NB + (b - l + NB) % NB].length) l++; while (r2 < NB && !bins[i * NB + (b + r2) % NB].length) r2++;
      R[i * NB + b] = (R[i * NB + (b - l + NB) % NB] * r2 + R[i * NB + (b + r2) % NB] * l) / (l + r2); } }
  // (a slice too thin to read takes its neighbours')
  for (let i = 0; i < NS; i++) if (!ok[i]) { let j = i - 1; while (j >= 0 && !ok[j]) j--; let k = i + 1; while (k < NS && !ok[k]) k++; const s = j >= 0 ? j : k; if (s >= 0 && s < NS) { cx[i] = cx[s]; cz[i] = cz[s]; for (let b = 0; b < NB; b++) R[i * NB + b] = R[s * NB + b]; ok[i] = 1; } }
  // the arm's thickness: each piece's skin round its own bone (its 80th centile), left and right alike
  const thick = (sel, a, b) => { const d = []; const ax = b.clone().sub(a), L2 = ax.lengthSq(); for (let v = 0; v < P.count; v += 3) { if (!sel[main[v]]) continue; const x = P.getX(v), y = P.getY(v), z = P.getZ(v);
    const t = clamp(((x - a.x) * ax.x + (y - a.y) * ax.y + (z - a.z) * ax.z) / L2, 0, 1); d.push(Math.hypot(x - a.x - ax.x * t, y - a.y - ax.y * t, z - a.z - ax.z * t)); } return d.length > 20 ? pct(d, 0.8) : 0.05; };
  const U = rag.parts.uArmL.def, F = rag.parts.lArmL.def, UR = rag.parts.uArmR.def, FR = rag.parts.lArmR.def;
  const side = (n, a, b, sel) => thick(sel.map((s, i) => s && (/_l(_|$)/.test(names[i]) ? n === 'L' : n === 'R')), a, b);
  p = { NS, cx, cz, R, top, pit2: (0.12 * rag.height / 1.68) ** 2, ru: 0.8 * Math.max(side('L', U.a, U.b, uarm), side('R', UR.a, UR.b, uarm)), rf: Math.max(side('L', F.a, F.b, farm), side('R', FR.a, FR.b, farm)), rh: Math.max(side('L', F.a, F.b, hand), side('R', FR.a, FR.b, hand)) };
  // (a body in layers (js/layers.js): the profile is its real body's, and the arms keep room for the shirt and the
  // overshirt between them and it, as an arm does on a person in two baggy layers)
  p.cloth = rag.layers ? CLOTH_ROOM : 0;
  PROF.set(m.geometry, p); return p;
}
// how far a point (bind pose) is inside the torso grown by `rad` (m, 0 outside), and the way out (bind, x z)
const _out = { d: 0, nx: 0, nz: 0 };
export function torsoDepth(p, x, y, z, rad) {
  _out.d = 0; const f = (y - Y0) / DY - 0.5, i0 = Math.floor(f); if (i0 < -1 || i0 >= p.NS) return _out;
  const a = clamp(i0, 0, p.NS - 1), b2 = clamp(i0 + 1, 0, p.NS - 1), w = clamp(f - i0, 0, 1);
  const cx = p.cx[a] * (1 - w) + p.cx[b2] * w, cz = p.cz[a] * (1 - w) + p.cz[b2] * w, dx = x - cx, dz = z - cz, r = Math.hypot(dx, dz);
  const t = ((Math.atan2(dz, dx) + TAU) % TAU) / TAU * NB - 0.5, k0 = (Math.floor(t) + NB) % NB, k1 = (k0 + 1) % NB, u = t - Math.floor(t);
  const Ra = p.R[a * NB + k0] * (1 - u) + p.R[a * NB + k1] * u, Rb = p.R[b2 * NB + k0] * (1 - u) + p.R[b2 * NB + k1] * u, Rr = Ra * (1 - w) + Rb * w;
  if (Rr <= 0) return _out;
  const d = Rr + rad - r; if (d <= 0) return _out;
  _out.d = d; if (r > 1e-5) { _out.nx = dx / r; _out.nz = dz / r; } else { _out.nx = 0; _out.nz = 1; } return _out;
}

// ------------------------------------------------------------------------------------------------- the body's movement
// His walking velocity and facing, as the game asks for them (Character.update), turned into how a person gets there.
const ACC = 5.0, BRAKE = 8.0, TURN_MOVE = 4.2, TURN_STAND = 2.6, TURN_ACC = 22;
export class Loco {
  constructor() { this.mv = new THREE.Vector3(); this.vx = 0; this.vz = 0; this.yaw = null; this.yawV = 0; this.x = null; this.z = null; }
  reset(r) { this.vx = this.vz = 0; this.mv.set(0, 0, 0); this.yaw = r.yaw; this.yawV = 0; this.x = r.root.x; this.z = r.root.z; }
  // call where the root would have been moved by moveVel * dt (and nothing else moves it); returns true if it moved it
  step(c, dt) {
    const r = c.rag, mv = r.moveVel;
    // (placed somewhere new, sat down, gliding into a spot, knocked down: start again from still)
    if (this.yaw == null || c.seated || c.glide || c.down || r.mode !== 'anim' || !r._lastP || Math.hypot(r.root.x - this.x, r.root.z - this.z) > 1.5) this.reset(r);
    if (dt <= 0) return false;
    // turning: at most ~240 degrees a second on the move (~150 stood), turning speed picked up and lost smoothly
    const want = c.yawWant != null ? c.yawWant : r.yaw; c.yawWant = null; let err = wrap(want - this.yaw);
    // (turning round, near half a turn either way: carried on the way it's already turning, never flipping side to side
    // frame by frame as the shortest way swaps over: the hips shook 9cm a frame)
    if (Math.abs(err) > 2.4 && Math.abs(this.yawV) > 0.3 && Math.sign(err) !== Math.sign(this.yawV)) err += Math.sign(this.yawV) * TAU;
    const moving = Math.hypot(this.vx, this.vz) > 0.4, max = moving ? TURN_MOVE : TURN_STAND;
    const rate = clamp(err * 9, -max, max); this.yawV += clamp(rate - this.yawV, -TURN_ACC * dt, TURN_ACC * dt);
    let ny = this.yaw + this.yawV * dt; if (Math.sign(wrap(want - ny)) !== Math.sign(err) && Math.abs(wrap(want - this.yaw)) < 0.5) { ny = want; this.yawV *= 0.5; }
    this.yaw = wrap(ny); r.yaw = this.yaw;
    // speed: up at ~5 m/s/s, down (or round) at ~8
    const dx = mv.x - this.vx, dz = mv.z - this.vz, dl = Math.hypot(dx, dz);
    const sp0 = Math.hypot(this.vx, this.vz), sp1 = Math.hypot(mv.x, mv.z), brake = sp1 < sp0 - 0.05 || (mv.x * this.vx + mv.z * this.vz) < 0;
    const lim = (brake ? BRAKE : ACC) * dt;
    if (dl > lim) { this.vx += dx / dl * lim; this.vz += dz / dl * lim; } else { this.vx = mv.x; this.vz = mv.z; }
    r.root.x += this.vx * dt; r.root.z += this.vz * dt; this.x = r.root.x; this.z = r.root.z;
    mv.set(this.vx, mv.y, this.vz); this.mv.set(this.vx, 0, this.vz);      // (what the legs plan their stride from: how he really moves)
    return true;
  }
  // after anything else has moved the root this frame (walls, people in the way): where it really is
  after(r) { this.x = r.root.x; this.z = r.root.z; }
}

// ----------------------------------------------------------------------- after the pose is made, before it's placed
const UPPER = ['chest', 'head', 'uArmL', 'lArmL', 'uArmR', 'lArmR'];
const XF_T = 0.25;
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qi = new THREE.Quaternion(), I = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _n = new THREE.Vector3();
const qAng = (a, b) => 2 * Math.acos(clamp(Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w), 0, 1));
export function animPost(rag, dt) {
  const st = rag._a2 || (rag._a2 = { raw: null, inert: null, vel: {}, off: {}, t: {} });
  const P = rag.pose, fresh = !st.raw || !rag._lastP || rag.mode === 'blend' || !(dt > 0);
  if (!st.raw) { st.raw = Object.fromEntries(UPPER.map(n => [n, P[n].clone()])); st.inert = Object.fromEntries(UPPER.map(n => [n, P[n].clone()])); }
  // a. inertialization. Watched on the pose as it comes in (whatever made it): a bone that jumps against where it was
  // going (last frame's turn carried on) is eased from where it was drawn into the new pose over XF_T, following it all
  // the while. A sprint's arms (up to ~10,000 deg/s/s) never trip it; a pose switched in at full strength does
  for (const n of UPPER) {
    const R = st.raw[n], V = st.vel[n] || (st.vel[n] = new THREE.Quaternion()), N = st.inert[n];
    if (fresh) { st.t[n] = XF_T; V.identity(); R.copy(P[n]); N.copy(P[n]); continue; }
    _q.copy(V).multiply(R); const jump = qAng(P[n], _q), thr = Math.max(6 * Math.PI / 180, 30000 * dt * dt * Math.PI / 180);
    V.copy(P[n]).multiply(_qi.copy(R).invert()); R.copy(P[n]);
    // (kept at unit length: a turn that's eased every frame (a pose written twice a frame, or a dance with big turns)
    // fed its own rounding back in, and past 1.001 the chest's skin drivers count as scaled and their skin is blended
    // as matrices, which squashes it: rig.js syncSkin; tests/bodyrules.test.mjs, emote griddy)
    if (jump > thr) { (st.off[n] || (st.off[n] = new THREE.Quaternion())).copy(N).multiply(_qi.copy(P[n]).invert()).normalize(); st.t[n] = 0; V.identity(); }
    const o = st.off[n];
    if (o && st.t[n] < XF_T) { st.t[n] += dt; const w = 1 - sstep(st.t[n] / XF_T); if (w > 0.001) P[n].premultiply(_q2.copy(I).slerp(o, w)).normalize(); else st.t[n] = XF_T; }
    N.copy(P[n]);
  }
  if (rag.posePreset) posePreset(rag, rag.posePreset);      // (a test pose held: arms crossed, hands on hips: js/bodyrules.js)
  backRules(rag);      // (his back and neck no further than they go, before his arms are kept off them)
  // b. the arms kept out of his own torso (a smooth function of the pose: it adds no jumps of its own)
  const prof = torsoProfile(rag); if (prof) { hung(rag); clearArms(rag, prof); }
  // c. Tommy in layers: the body's rules (joint limits, the head, the forearms past each other: js/bodyrules.js)
  if (rag.layers && !rag.noRules) for (let i = 0; i < 2; i++) { bodyRules(rag); if (prof) clearArms(rag, prof); }      // (and off the torso again after: twice, as each can undo the other a little)
}
// the arm as posed (body frame, no yaw): shoulder, elbow, hand; the torso's frames for the bind
const _Cp = new THREE.Vector3(), _Cc = new THREE.Vector3(), _Ju = new THREE.Vector3(), _E = new THREE.Vector3(), _H = new THREE.Vector3(), _pt = new THREE.Vector3(), _bd = new THREE.Vector3(), _qc = new THREE.Quaternion(), _qp = new THREE.Quaternion();
function frames(rag) {
  const D = rag.parts, P = rag.pose, pe = D.pelvis.def, ch = D.chest.def;
  _qp.copy(P.pelvis); _Cp.copy(pe.center).sub(pe.a).applyQuaternion(_qp);
  _qc.copy(P.chest); _Cc.copy(ch.a).sub(pe.center).applyQuaternion(_qp).add(_Cp).add(_a.copy(ch.center).sub(ch.a).applyQuaternion(_qc));
}
function armPts(rag, S) {
  const D = rag.parts, P = rag.pose, ch = D.chest.def, u = D['uArm' + S].def, l = D['lArm' + S].def;
  rag.shoulderA(u, _qc, P['uArm' + S], _Ju).sub(ch.center).applyQuaternion(_qc).add(_Cc);      // (the shoulder as this arm has it: ragdoll.js girdle)
  _E.copy(u.b).sub(u.a).applyQuaternion(P['uArm' + S]).add(_Ju);
  _H.copy(l.b).sub(l.a).applyQuaternion(P['lArm' + S]).add(_E);
}
// a body-frame point -> the torso's bind (chest above the waist, the pelvis below); returns the frame's turn in _q
function toBind(rag, x, out) {
  const D = rag.parts, ch = D.chest.def, pe = D.pelvis.def;
  out.copy(x).sub(_Cc).applyQuaternion(_q.copy(_qc).invert()).add(ch.center);
  if (out.y < ch.a.y + 0.01) { out.copy(x).applyQuaternion(_q.copy(_qp).invert()).add(pe.a); _q.copy(_qp); } else _q.copy(_qc);
  return out;
}
const _pw = new THREE.Vector3(), _w0 = new THREE.Vector3(), _e1 = new THREE.Vector3(), _f1 = new THREE.Vector3();
// (the elbow swung, an arm on a girdle (ragdoll.js) has its shoulder a little higher or lower: the arm bent again, its elbow
// still out the way it was swung, so the hand that's holding on is back where it was: 13mm off the grip on Oliver)
function pinBack(rag, S, d) {
  const u = rag.parts['uArm' + S].def, l = rag.parts['lArm' + S].def, P = rag.pose, L1 = u.a.distanceTo(u.b);
  for (let n = 0; n < 4; n++) {
    armPts(rag, S); _f1.copy(l.dir).applyQuaternion(P['lArm' + S]).multiplyScalar(d); if (_pt.copy(_E).add(_f1).distanceToSquared(_w0) < 2.5e-7) return;
    _pw.copy(_w0).sub(_Ju); const D = Math.max(Math.abs(L1 - d) + 0.01, Math.min(L1 + d - 0.002, _pw.length())), a = (L1 * L1 - d * d + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); _pw.normalize();
    _e1.copy(_E).sub(_Ju); _d.copy(_e1).addScaledVector(_pw, -_e1.dot(_pw)); if (_d.lengthSq() < 1e-8) return; _d.normalize().multiplyScalar(h).addScaledVector(_pw, a);      // (the elbow, from the shoulder)
    _pw.multiplyScalar(D).sub(_d).normalize();
    P['uArm' + S].premultiply(_q2.setFromUnitVectors(_e1.normalize(), _d.normalize())).normalize(); P['lArm' + S].premultiply(_q2.setFromUnitVectors(_f1.normalize(), _pw)).normalize();
  }
}
// AN ARM HUNG AT HIS SIDE RESTS AGAINST HIS SHIRT: standing or walking, his upper arm may sit 8 cm nearer than the profile's edge, which is his
// baggy sleeve and the shirt under it both, as thick as they ever are. Kept clear of all that, his arms were held out at 45 to 54 degrees, walking and
// standing. Only for an arm where the walk or the stand has put it (gait.js update: rag.armHang); less and less as anything else moves it, and
// not at all in an emote, which are as they were
const HANG_U = 0.08, HANG_L = 0.01;
function hung(rag) {
  const h = rag.armHang, f = rag.frameNo || 0; if (!h || f - h.f > 1) return; const em = f - (rag.emoF ?? -9) < 2 ? 1 - (rag.emoW || 0) : 1;
  for (const S of ['L', 'R']) h[S].k = em * (1 - sstep((qAng(rag.pose['uArm' + S], h[S].q) - 0.26) / 0.52));
}
const TS = [[0.5, 'u'], [0.75, 'u'], [1, 'u'], [0.3, 'f'], [0.6, 'f'], [0.85, 'f'], [1, 'h']];
const _u0 = new THREE.Quaternion(), _l0 = new THREE.Quaternion(), _u1 = new THREE.Quaternion(), _l1 = new THREE.Quaternion();
function clearArms(rag, prof) {
  frames(rag);
  // (an emote keyed against his own body, emotekit/griddy.js: rag.armRoom = { f: the frame, u, l: metres }: this frame his
  // upper arms / forearms may sit that much nearer his trunk than the profile's edge, as an arm presses into a side)
  const room = rag.armRoom && (rag.frameNo || 0) - rag.armRoom.f <= 1 ? rag.armRoom : null;
  for (const S of ['L', 'R']) {
    if (rag.partHide && (rag.partHide['uArm' + S] || rag.partHide['lArm' + S])) continue;
    // (a hand that's holding on (the new hands' left under a gun, main.js: rag.armPin): the wrist stays where it is and
    // only the elbow's swung, round the line from the shoulder to the wrist, as far as that clears; what's left is the arm
    // against the chest, as anyone's is with a gun held across it. Turned out at the shoulder, the hand left the gun)
    const pin = rag.armPin && rag.armPin[S], held = !!pin && (rag.frameNo || 0) - pin.f <= 1;
    // (pin.k under 1, the lobby's idles: taking hold or letting go, that much of the way from the arm hung free to the wrist held, so neither's a jump)
    if (held && pin.k < 1) { const U = rag.pose['uArm' + S], L = rag.pose['lArm' + S]; _u0.copy(U); _l0.copy(L); clearArm(rag, prof, S, room, pin, false); _u1.copy(U); _l1.copy(L); U.copy(_u0); L.copy(_l0); clearArm(rag, prof, S, room, pin, true); U.slerp(_u1, 1 - pin.k); L.slerp(_l1, 1 - pin.k); }
    else clearArm(rag, prof, S, room, pin, held);
  }
}
function clearArm(rag, prof, S, room, pin, pinned) {
    let sw = 0; const h = rag.armHang, hang = h && !pinned && (rag.frameNo || 0) - h.f <= 1 ? h[S].k : 0;
    if (pinned && rag.girdle) { armPts(rag, S); _w0.copy(rag.parts['lArm' + S].def.dir).applyQuaternion(rag.pose['lArm' + S]).multiplyScalar(pin.d).add(_E); }
    for (let it = 0; it < (pinned ? 6 : 3); it++) {
      armPts(rag, S);
      let best = 0, bl = 0;
      for (const [t, k] of TS) {
        if (k === 'u') _pt.copy(_Ju).lerp(_E, t); else _pt.copy(_E).lerp(_H, t);
        const rad = (k === 'u' ? prof.ru : k === 'f' ? prof.rf : prof.rh) + prof.cloth - (room ? (k === 'u' ? room.u : room.l) || 0 : 0) - (k === 'u' ? HANG_U : HANG_L) * hang;
        if (_pt.distanceToSquared(_Ju) < prof.pit2) continue; toBind(rag, _pt, _bd); const o = torsoDepth(prof, _bd.x, _bd.y, _bd.z, rad);
        if (o.d > 0.006 && o.d > best) { best = o.d; _n.set(o.nx, 0, o.nz).applyQuaternion(_q); _d.copy(_pt).sub(_Ju); bl = _d.length(); _e.copy(_n); _c.copy(_d); }
      }
      if (!best || bl < 0.05) break;
      if (pinned) { const l = rag.parts['lArm' + S].def; _pw.copy(l.dir).applyQuaternion(rag.pose['lArm' + S]).multiplyScalar(pin.d).add(_E).sub(_Ju); const wl = _pw.length(); if (wl < 0.05) break; _pw.multiplyScalar(1 / wl);
        const g = _a.crossVectors(_pw, _c).dot(_e); if (Math.abs(g) < 0.012) break;      // (the point's way per radian of swing, along the way out of the torso)
        let ang = Math.max(-0.3, Math.min(0.3, (best - 0.004) / g)); if (Math.abs(sw + ang) > 1.1) ang = Math.sign(sw + ang) * 1.1 - sw; if (Math.abs(ang) < 1e-4) break; sw += ang;
        _q2.setFromAxisAngle(_pw, ang); rag.pose['uArm' + S].premultiply(_q2); rag.pose['lArm' + S].premultiply(_q2); continue; }
      // turned out about the shoulder, just far enough (the elbow's bend kept)
      _a.crossVectors(_c, _e); if (_a.lengthSq() < 1e-10) break; _a.normalize();
      const ang = Math.atan2(best - 0.004, bl);
      _q2.setFromAxisAngle(_a, ang);
      rag.pose['uArm' + S].premultiply(_q2); rag.pose['lArm' + S].premultiply(_q2);
    }
    if (sw && rag.girdle) pinBack(rag, S, pin.d);
    if (pinned && pin.fix) pin.fix(sw !== 0);
}

// ----------------------------------------------------------------------------------- limp: arms against the torso
const _w = new THREE.Vector3(), _cq = new THREE.Quaternion(), _rel = new THREE.Vector3();
import * as CANNON from 'cannon-es';
const _imp = new CANNON.Vec3(), _rp = new CANNON.Vec3(), _rp2 = new CANNON.Vec3(), _va = new CANNON.Vec3(), _vb = new CANNON.Vec3();
function bodyBind(part, w, out) { const b = part.body, q = b.quaternion; _cq.set(q.x, q.y, q.z, q.w).invert(); return out.set(w.x - b.position.x, w.y - b.position.y, w.z - b.position.z).applyQuaternion(_cq).add(part.def.center); }
function bodyWorld(part, bind, out) { const b = part.body, q = b.quaternion; _cq.set(q.x, q.y, q.z, q.w); return out.copy(bind).sub(part.def.center).applyQuaternion(_cq).add(_w.set(b.position.x, b.position.y, b.position.z)); }
export function selfContact(rag) {
  const prof = torsoProfile(rag); if (!prof) return;
  const D = rag.parts, ch = D.chest, pe = D.pelvis;
  for (const S of ['L', 'R']) {
    const U = D['uArm' + S], F = D['lArm' + S];
    if (rag.partHide && (rag.partHide[U.name] || rag.partHide[F.name])) continue;
    for (const [t, k] of TS) {
      const part = k === 'u' ? U : F, d = part.def, rad = k === 'u' ? prof.ru : k === 'f' ? prof.rf : prof.rh;
      _b.copy(d.a).lerp(d.b, t); if (k === 'u' && d.a.distanceToSquared(_b) < prof.pit2) continue; bodyWorld(part, _b, _pt);
      // into the chest's bind (the pelvis's below the waist)
      let tp = ch; bodyBind(ch, _pt, _bd); if (_bd.y < ch.def.a.y + 0.01) { tp = pe; bodyBind(pe, _pt, _bd); }
      const o = torsoDepth(prof, _bd.x, _bd.y, _bd.z, rad); if (o.d <= 0.004) continue;
      const tq = tp.body.quaternion; _n.set(o.nx, 0, o.nz).applyQuaternion(_cq.set(tq.x, tq.y, tq.z, tq.w));
      // the two bodies' speeds at that point, along the way out
      const A = part.body, B = tp.body;
      _rp.set(_pt.x - A.position.x, _pt.y - A.position.y, _pt.z - A.position.z); _rp2.set(_pt.x - B.position.x, _pt.y - B.position.y, _pt.z - B.position.z);
      A.angularVelocity.cross(_rp, _va); _va.vadd(A.velocity, _va); B.angularVelocity.cross(_rp2, _vb); _vb.vadd(B.velocity, _vb);
      const vn = (_va.x - _vb.x) * _n.x + (_va.y - _vb.y) * _n.y + (_va.z - _vb.z) * _n.z, want = Math.min(3, (o.d - 0.004) * 25);
      if (vn >= want) continue;
      const m = 1 / (1 / A.mass + 1 / B.mass), j = (want - vn) * m;
      _imp.set(_n.x * j, _n.y * j, _n.z * j); A.applyImpulse(_imp, _rp); _imp.negate(_imp); B.applyImpulse(_imp, _rp2);
    }
  }
}
