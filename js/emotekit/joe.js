// JOE'S EMOTES: js/emotes.js hands each its turn (worm(em, t) ...). Built on common.js (shared shapes, materials, pictures,
// real clothes cut from his own skin) and kitc.js (his own hand's frame, exact reaches).
//
// THE WORM (10.6s): what he's famous for, and he's terrible at it. STAND BACK: he clears a space, points at the floor, dips
// and throws himself at it far too confidently: his hands go down, fold up, and he lands on his belly. Then the worm: his
// arms shove his chest up, it flops back down, his backside comes up an inch and the wave stops there: his legs never move
// (a foot twitches, late). It isn't even going forwards: every shove sends him backwards and round to one side. He looks
// back at his legs and tells them to get on with it. One last go: bum up, everything he's got, off the floor like a
// starfish and flat down again, back where he started. Then up on his knees, arms out: NAILED IT.
// How it's kept honest: he's worked out every frame from his own scan (shape(): the outside of each part of him). The
// lowest of him is on the floor, never in it; his knees and toes are laid on it one by one; a hand that's down stays on
// its spot on the floor while the body moves over it, and is picked up to be put somewhere else; his knees stay where
// they are as he gets up over them, and his feet as he stands.
// Everything comes from the emote's clock and where he stood when it started (rounded): the same on every screen.
import * as THREE from 'three';
import * as K from './common.js';
import * as KC from './kitc.js';
import { anyHit, floorAt } from './space.js';
import { anatomy } from '../anatomy.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const SIDES = [['L', 1], ['R', -1]], RAD = Math.PI / 180;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), ramp = (t, a, b) => ss((t - a) / (b - a)), bump = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const lerp = (a, b, k) => a + (b - a) * k;
const arc = (t, a, b, h) => (t > a && t < b ? 4 * h * ((t - a) / (b - a)) * (1 - (t - a) / (b - a)) : 0);      // (off the floor and back, under gravity)
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();

// a value through its keys [[time, value], ...]: smooth through each one (a steady slope), still at a turn, never past a key
function track(keys) {
  const n = keys.length, m = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) { const a = (keys[i][1] - keys[i - 1][1]) / (keys[i][0] - keys[i - 1][0]), b = (keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]); m[i] = a * b <= 0 ? 0 : 2 * a * b / (a + b); }
  return (t) => { if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (t > keys[i + 1][0]) i++; const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * keys[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * keys[i + 1][1] + (u3 - u2) * h * m[i + 1]; };
}
const roomOf = (em) => (em.warm || !em.scene || !em.scene.isScene ? null : em.c.room);
// worked out once a go (em.marks is new each go) from where he stood when it started, rounded: the same on every screen
function plan(em, key, make) {
  const s = em._joePlan; if (s && s.key === key && s.marks === em.marks) return s.v;
  const r = em.c.rag, x = Math.round(r.root.x * 4) / 4, z = Math.round(r.root.z * 4) / 4, yaw = Math.round(r.yaw / (Math.PI / 12)) * (Math.PI / 12);
  const v = make(roomOf(em), x, z, yaw, floorAt(r.root.x, r.root.z), em.kH); em._joePlan = { key, marks: em.marks, v }; return v;
}

// ======================================================================= HIS OWN SHAPE, AND THE FLOOR
// the outside of each part of him, off his own scan: the points of it furthest out each way (what can touch the floor
// first, however he's turned), in the bind pose. Feet on their own (they turn at the ankle), and how deep each palm is
const SHAPES = new WeakMap(), TRUNK = ['pelvis', 'spine', 'chest', 'head', 'arms'], PARTS = ['pelvis', 'spine', 'chest', 'head', 'uLegL', 'uLegR', 'lLegL', 'lLegR', 'footL', 'footR'];
function shape(r) {
  const geo = r.mesh && r.mesh.geometry, pos = geo && geo.attributes.position && geo.attributes.position.array; if (!pos) return null;
  let s = SHAPES.get(pos); if (s) return s;
  const si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight.array, n = pos.length / 3, D = {}; for (const d of r.defs) D[d.name] = d;
  const names = r.bones.map(b => b.name || ''), coarse = r.rig && r.rig.coarse, of = names.map((_, i) => { const c = coarse ? coarse[i] : i, nm = names[c] || '', d = r.defs[c];
    if (/^(foot|toe)_/.test(nm)) return nm.endsWith('l') ? 'footL' : 'footR'; if (/^neck/.test(nm)) return 'head'; if (/^spine/.test(nm)) return 'spine'; if (/^thigh/.test(nm)) return nm.endsWith('l') ? 'uLegL' : 'uLegR';
    if (/^(hand|fingers|middle|thumb|index|ring|pinky)/.test(nm)) return 'hand' + (/_l|l$/.test(nm) ? 'L' : 'R'); return d ? d.name : ''; });
  const dirs = []; for (const x of [-0.7, 0, 0.7]) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, c = Math.sqrt(1 - x * x); dirs.push([x, Math.sin(a) * c, Math.cos(a) * c]); }
  const best = {}, hands = { L: 0, R: 0 }, A = anatomy(r), knee = { L: 0, R: 0 }, arm = { L: 0, R: 0 };
  for (let i = 0; i < n; i++) {
    let w = 0, j = 0; for (let k = 0; k < 4; k++) if (sw[i * 4 + k] > w) { w = sw[i * 4 + k]; j = si[i * 4 + k]; }
    let p = of[j]; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (!p) continue;
    if (p === 'handL' || p === 'handR' || p === 'lArmL' || p === 'lArmR') { const S = p.slice(-1), H = A && A.hands[S]; if (H) { _v.set(x, y, z).sub(H.wrist); if (_v.dot(H.along) > 0) hands[S] = Math.max(hands[S], _v.dot(H.palm)); } continue; }
    if (p === 'uArmL' || p === 'uArmR') { const u = D[p], S = p.slice(-1); _v.set(x, y, z).sub(u.a); const l = _v.dot(u.dir); if (l > 0.02 && l < 0.12) arm[S] = Math.max(arm[S], Math.sqrt(Math.max(0, _v.lengthSq() - l * l))); continue; }
    if (PARTS.indexOf(p) < 0) continue;
    const S = p.slice(-1); if (/Leg/.test(p) && Math.abs(y - D['lLeg' + S].a.y) < 0.04) knee[S] = Math.max(knee[S], z - D['lLeg' + S].a.z);
    const b = best[p] || (best[p] = dirs.map(() => [-Infinity, -1])); for (let k = 0; k < dirs.length; k++) { const d = dirs[k], v = d[0] * x + d[1] * y + d[2] * z; if (v > b[k][0]) { b[k][0] = v; b[k][1] = i; } }
  }
  s = { hull: {}, palm: hands, knee, D, arm }; for (const p of PARTS) { const u = new Set((best[p] || []).map(b => b[1])); s.hull[p] = [...u].filter(i => i >= 0).map(i => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])); }
  SHAPES.set(pos, s); return s;
}
// his pose worked out this frame (ragdoll.js computeFK's own sums, the whole body turned round by `spin` as emotes.js does
// out.spin after): every part's place and turn, bob: his hips up or down
const _B = {}, _yq = new THREE.Quaternion(), _sq = new THREE.Quaternion(), _base = new THREE.Vector3(), _j = new THREE.Vector3();
function solve(em, spin, bob) {
  const r = em.c.rag; _yq.setFromAxisAngle(Y, r.yaw); _sq.setFromAxisAngle(Y, r.yaw + spin);
  const sz = r.shiftZ || 0, sx = r.swayX || 0, sn = Math.sin(r.yaw), cs = Math.cos(r.yaw); _base.set(r.root.x + sn * sz + cs * sx, 0.02 + (r.bob || 0) + bob + floorAt(r.root.x, r.root.z), r.root.z + cs * sz - sn * sx);
  for (const d of r.defs) { const o = _B[d.name] || (_B[d.name] = { p: new THREE.Vector3(), q: new THREE.Quaternion(), a: new THREE.Vector3(), d: null }); o.d = d; o.q.copy(_sq).multiply(r.pose[d.name]);
    if (!d.parent) o.a.copy(d.a).applyQuaternion(_yq).add(_base); else { const P = _B[d.parent]; r.shoulderA(d, P.q, o.q, _j).sub(P.d.center); o.a.copy(_j).applyQuaternion(P.q).add(P.p); }
    o.p.copy(d.center).sub(d.a).applyQuaternion(o.q).add(o.a); }
  return _B;
}
const at = (name, p, out) => { const o = _B[name]; return out.copy(p).sub(o.d.center).applyQuaternion(o.q).add(o.p); };
// the lowest of some of his parts (world), from solve()'s places. (A foot's turned at the ankle, and its toes bend flat
// again past the ball of it, as the rig draws them: rig.js)
const _tq = new THREE.Quaternion(), _tv = new THREE.Vector3(), _fp = new THREE.Vector3();
function low(r, H, parts) {
  let lo = Infinity;
  for (const p of parts) {
    if (p === 'spine') { const y = _B.chest.d.a.y; for (const v of H.spine) lo = Math.min(lo, at('pelvis', v, _v).y, v.y > y ? at('chest', v, _v).y : Infinity); continue; }      // (his middle bends between the two, and folds out at the front: the lower of them)
    if (p === 'arms') { const s = shape(r); for (const S of ['L', 'R']) lo = Math.min(lo, _B['uArm' + S].a.y - s.arm[S]); continue; }      // (the top of each arm, round his shoulder)
    if (p !== 'footL' && p !== 'footR') { for (const v of H[p]) lo = Math.min(lo, at(p, v, _v).y); continue; }
    const S = p.slice(-1), nm = 'lLeg' + S, fa = r.footAxes && r.footAxes[nm], fp = r.footPose && r.footPose[nm]; if (!fa || !fp) { for (const v of H[p]) lo = Math.min(lo, at(nm, v, _v).y); continue; }
    _tq.copy(_B[nm].q).multiply(fp.q); const dy = _tv.set(0, 0, 1).applyQuaternion(_tq).y, tb = dy < -0.02 ? -Math.min(0.7, Math.asin(Math.min(1, -dy))) : 0;
    for (const v of H[p]) { _fp.copy(v); if (tb && v.z > fa.ball) { _tv.set(v.x, fa.sole + 0.015, fa.ball); _fp.sub(_tv).applyAxisAngle(X, tb).add(_tv); } _fp.sub(fa.ankle).applyQuaternion(fp.q).add(fa.ankle); lo = Math.min(lo, at(nm, _fp, _v).y); } }
  return lo;
}
// a part tipped `a` forward (0 stood up, 90 flat on his front), rolled about his own length `ro`, leant sideways `si`
const tip = (q, a, ro = 0, si = 0) => { q.setFromAxisAngle(X, a); if (ro) q.multiply(_q2.setFromAxisAngle(Y, ro)); if (si) q.multiply(_q2.setFromAxisAngle(Z, si)); return q; };
// a leg bone `a` round from straight down towards behind him (90: straight out behind), `sx` out to the side
const legAim = (r, nm, a, out) => r.aim(nm, out, -Math.cos(a), -Math.sin(a));
// a foot turned at the ankle: `p` pointed (0: square to the shin). The walking lets go of the feet a fifth of the way back
// each frame before they're drawn (gait.js relax): letBack() below allows for it once everything's been worked out
const footTo = (r, S, p, ro = 0) => { const fp = r.footPose && r.footPose['lLeg' + S]; if (fp) { fp.q.setFromAxisAngle(X, p); if (ro) fp.q.multiply(_q2.setFromAxisAngle(Y, ro)); } };
// the sole flat on the floor whatever the shin's doing, pointing `yaw` round from the way he faces, its heel up by `up`
const _ff = new THREE.Quaternion();
const footFlat = (r, S, yaw, up = 0) => { const fp = r.footPose && r.footPose['lLeg' + S]; if (fp) { _ff.setFromAxisAngle(Y, yaw).multiply(_q2.setFromAxisAngle(X, up)); fp.q.copy(r.pose['lLeg' + S]).invert().multiply(_ff); if (fp.q.w < 0) fp.q.set(-fp.q.x, -fp.q.y, -fp.q.z, -fp.q.w); } };
function letBack(em) { const r = em.c.rag; if (!r.legIK) return; r.swayX *= 1.25;
  if (r.footPose) for (const n in r.footPose) { const q = r.footPose[n].q, w = Math.min(1, Math.abs(q.w)), a = 2 * Math.acos(w); if (a < 1e-4) continue; const s = Math.sign(q.w || 1) / Math.sin(a / 2); _tv.set(q.x * s, q.y * s, q.z * s); q.setFromAxisAngle(_tv, a * 1.25); } }
// his hips moved about the floor from where he stands ([x to his left, z ahead], metres), eased in with the emote and put
// back when it ends
function shift(em, x, z) { const r = em.c.rag; r.swayX = (r.swayX || 0) * (1 - em.w) + x * em.w; r.shiftZ = z * em.w;
  em.at(1, 0, 'joe_shift', () => em.onStop(() => { r.shiftZ = 0; r.swayX = 0; if (r.footPose) for (const n in r.footPose) r.footPose[n].q.identity(); })); }
// a leg reached from the hip (solve()'s) to an ankle place (world), the knee towards `pole` (world)
const _l1 = new THREE.Vector3(), _l2 = new THREE.Vector3(), _l3 = new THREE.Vector3(), _l4 = new THREE.Vector3();
function legTo(em, S, spin, ankle, pole) {
  const r = em.c.rag, U = r.parts['uLeg' + S].def, Lo = r.parts['lLeg' + S].def, fa = r.footAxes && r.footAxes['lLeg' + S], L1 = U.a.distanceTo(U.b), L2 = Lo.a.distanceTo(fa ? fa.ankle : Lo.b), h = _B['uLeg' + S].a;
  const d = _l1.copy(ankle).sub(h), D = Math.min(Math.max(d.length(), Math.abs(L1 - L2) + 0.02), (L1 + L2) * 0.9995); d.normalize();
  const c = (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), p = _l2.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  const kn = _l3.copy(d).multiplyScalar(c * L1).addScaledVector(p, L1 * Math.sqrt(Math.max(0, 1 - c * c))), sh = _l4.copy(d).multiplyScalar(D).sub(kn), iy = -(r.yaw + spin);
  kn.applyAxisAngle(Y, iy).normalize(); sh.applyAxisAngle(Y, iy).normalize(); r.aim('uLeg' + S, kn.x, kn.y, kn.z); r.aim('lLeg' + S, sh.x, sh.y, sh.z);
}
// a hand put flat on the floor at (x, z) (world), its fingers pointing `along`, `k` of the way there from where the arm is
// (up: how far off the floor); the elbow towards `pole`. Fills H (out.along / out.back): eased from the hand's own turn
const _h5 = new THREE.Vector3(), _h6 = new THREE.Vector3(), _h7 = new THREE.Vector3(), _h8 = new THREE.Vector3(), _hq0 = new THREE.Quaternion(), _h1 = new THREE.Vector3(), _h2 = new THREE.Vector3(), _h3 = new THREE.Vector3(), _h4 = new THREE.Vector3(), _hq = new THREE.Quaternion(), _hq2 = new THREE.Quaternion(), _hm = new THREE.Matrix4();
const frameQ = (al, bk, q) => { _h3.copy(bk).addScaledVector(al, -bk.dot(al)).normalize(); _h4.crossVectors(al, _h3); return q.setFromRotationMatrix(_hm.makeBasis(al, _h3, _h4)); };
// (the forearm turned about its length so the wrist only bends the way a wrist bends, back; a palm that can't lie flat (the
// forearm too upright over it: 68 degrees) comes up at the heel, on its fingers)
function handDown(em, S, spin, bob, x, z, fy, up, along, pole, k, H) {
  const r = em.c.rag, A = anatomy(r), h = A && A.hands[S]; if (!h || k <= 0) return; const nm = 'lArm' + S, q0 = _hq0.copy(r.pose[nm]);
  const own = KC.fk(em, nm, h.wrist, spin, bob, _h1).clone(), W = new THREE.Vector3(), al = _h6.copy(along).normalize(), side = _h7.crossVectors(al, _h1.set(0, -1, 0)).normalize(), bk = _h8.set(0, 1, 0); let d = 0;
  for (let n = 0; n < 3; n++) { W.set(x, fy + shape(r).palm[S] + 0.004 + up + 0.8 * h.HL * Math.sin(d), z).lerp(own, 1 - k); const f = KC.armTo(em, S, W, pole, spin, bob, _h5);
    const a = Math.acos(THREE.MathUtils.clamp(f.dot(_h1.copy(along).normalize()), -1, 1)), want = Math.min(1.1, Math.max(0, a - 1.19)); if (Math.abs(want - d) < 0.01) break; d = n ? (d + want) / 2 : want * 0.9;
    al.copy(along).normalize().applyAxisAngle(side, -d); if (al.y > 0) al.copy(along).normalize().applyAxisAngle(side, d); bk.crossVectors(side, al).normalize(); if (bk.y < 0) bk.negate(); }
  KC.palmTo(r, S, _h1.crossVectors(side, _h5).applyAxisAngle(Y, -(r.yaw + spin))); if (k < 1) r.pose[nm].slerp(q0, (1 - k) * (1 - k));
  _hq.setFromAxisAngle(Y, r.yaw + spin).multiply(r.pose[nm]); const a0 = _h1.copy(h.along).applyQuaternion(_hq).normalize(), b0 = _h2.copy(h.palm).negate().applyQuaternion(_hq);
  frameQ(a0, b0, _hq); frameQ(al, bk, _hq2); _hq.slerp(_hq2, k);
  H.along[S] = KC.toBody(em, _h1.set(1, 0, 0).applyQuaternion(_hq)); H.back[S] = KC.toBody(em, _h1.set(0, 1, 0).applyQuaternion(_hq));
}

// ======================================================================= THE WORM
// the beats
const OFF = 1.5, HANDS = 1.86, FLOP = 1.98, WAVES = [2.6, 3.4, 4.2], WL = 0.8, STUCK = 5.0, GATHER = 5.95, GO = 6.5, SPLAT = 6.9, UP = 7.35, KNEEL = 8.1, STAND = 9.7;
// how far each part's tipped forward (degrees): hips, chest, head; a wave: the head thrown back, the arms shove the chest
// up, it drops, the hips come up behind it an inch... and that's it
const waveKeys = (i, a) => WAVES.flatMap((t0, n) => { const k = [1, 1.1, 1.25][n], K2 = { p: [[0, 90], [0.26, 82], [0.5, 96], [0.62, 90 + 13 / k], [0.78, 90]], c: [[0, 85], [0.08, 87], [0.32, 85 - 38 * k], [0.4, 85 - 38 * k], [0.56, 97], [0.7, 86]], h: [[0, 52], [0.05, 58], [0.24, 85 - 80 * k], [0.36, 85 - 76 * k], [0.55, 70], [0.72, 48]] }[a]; return K2.map(([t, v]) => [t0 + t, v]); });
const PEL = track([[0, 0], [1.2, 0], [OFF - 0.08, 28], [OFF + 0.1, 40], [HANDS, 72], [FLOP, 88], [2.12, 93], [2.3, 90], ...waveKeys(0, 'p'), [STUCK, 90], [GATHER, 90], [GO - 0.2, 122], [GO - 0.05, 124], [GO + 0.18, 92], [SPLAT, 89], [SPLAT + 0.13, 93], [SPLAT + 0.3, 90], [UP, 90], [UP + 0.3, 66], [KNEEL - 0.12, 6], [KNEEL + 0.1, -7], [KNEEL + 0.4, -3], [STAND, -2], [STAND + 0.25, 16], [STAND + 0.7, 0]]);
const CHE = track([[0, 0], [0.3, -4], [0.8, 4], [1.2, 6], [OFF - 0.08, 46], [OFF + 0.12, 38], [HANDS, 62], [FLOP, 78], [2.1, 92], [2.35, 85], ...waveKeys(0, 'c'), [STUCK, 84], [STUCK + 0.25, 62], [GATHER - 0.15, 62], [GATHER + 0.1, 86], [GO - 0.2, 101], [GO - 0.05, 103], [GO + 0.18, 74], [SPLAT, 77], [SPLAT + 0.13, 91], [SPLAT + 0.35, 86], [UP, 85], [UP + 0.28, 50], [KNEEL - 0.12, 14], [KNEEL + 0.12, -17], [KNEEL + 0.42, -11], [STAND, -10], [STAND + 0.25, 24], [STAND + 0.7, 0]]);
const HEA = track([[0, 0], [0.3, -10], [0.8, 12], [1.1, 18], [OFF - 0.08, 20], [OFF + 0.15, 8], [HANDS, 28], [FLOP, 38], [2.1, 74], [2.32, 48], ...waveKeys(0, 'h'), [STUCK, 50], [STUCK + 0.25, 30], [GATHER - 0.15, 24], [GATHER + 0.1, 40], [GO - 0.2, 72], [GO - 0.05, 74], [GO + 0.18, 24], [SPLAT, 30], [SPLAT + 0.13, 74], [SPLAT + 0.42, 70], [UP, 46], [UP + 0.28, 16], [KNEEL - 0.12, 4], [KNEEL + 0.12, -16], [KNEEL + 0.42, -9], [STAND, -6], [STAND + 0.25, 14], [STAND + 0.7, 0]]);
// where he's got to: along his own line (ahead +) and across it, and turned, from the dive to the last go. Each shove slides him back
const slide = (d) => { const o = [[0, 0]]; let v = d[0]; for (const [i, t0] of WAVES.entries()) { o.push([t0 + 0.06, v]); v += d[i + 1]; o.push([t0 + 0.42, v - d[i + 1] * 0.25], [t0 + 0.62, v]); } o.push([GO, v]); return o; };
const ALONG = track([[0, 0], [OFF, 0], [FLOP, 0.4], [2.2, 0.44], ...slide([0.44, -0.1, -0.11, -0.13]).slice(1)]);
const ACROSS = track([[0, 0], [2.2, 0], ...slide([0, 0.1, 0.13, 0.15]).slice(1)]);
const ROUND = track([[0, 0], [2.2, 0], ...slide([0, 7, 10, 12]).slice(1)]);
// where his hands go down: [from, to, whose turn it is of the body's place]: down for the dive (they fold), each shove, propped up to look round, the last go, pushing up
const DOWN = [[HANDS, 2.44, HANDS], [2.58, 3.16, 2.58], [3.38, 3.96, 3.38], [4.18, 4.8, 4.18], [4.96, GO, 4.96], [UP - 0.12, UP + 0.42, UP]];
// where there's room for it: he's 1.8m long on the floor. Side-on to whoever he's facing if he can (it's a wave: it has to
// be seen from the side), and the last flop facing them
function wormPlan(room, x, z, yaw, fy, k) {
  const clear = (a, c, hl, hw = 0.5) => { const w = yaw + a; return !anyHit(room, x + Math.sin(w) * c * k, z + Math.cos(w) * c * k, w, hl * k, hw * k, fy + 0.08, fy + 1.0); };
  let a = null; for (const w of [55, -55, 80, -80, 30, -30, 0, 125, -125, 180]) if (clear(w * RAD, 0.25, 1.25)) { a = w * RAD; break; }
  const end = clear(0, 0.1, 1.1) ? 0 : a ?? 0; if (a == null) a = 0;
  // (which way he slides: whichever side's clear)
  const lat = (s) => { const w = yaw + a, c = Math.cos(w), sn = Math.sin(w); return !anyHit(room, x + s * c * 0.3 * k + sn * 0.1 * k, z - s * sn * 0.3 * k + c * 0.1 * k, w, 1.1 * k, 0.7 * k, fy + 0.08, fy + 1.0); };
  const s0 = a >= 0 ? 1 : -1, sd = lat(s0) ? s0 : lat(-s0) ? -s0 : 0; return { a, end, sd };
}
const WARM = { hand: { L: 'open', R: 'open' }, full: true };
const _ank = { L: new THREE.Vector3(), R: new THREE.Vector3() }, _pole = new THREE.Vector3(), _al = new THREE.Vector3();
export function worm(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, S0 = shape(r), pf = K.puff(em, 'puff', 12); if (em.warm || !S0) return WARM;
  const st = plan(em, 'worm', wormPlan), fy = floorAt(r.root.x, r.root.z), hull = S0.hull, D = S0.D, sd = st.sd, stand = ramp(t, STAND, STAND + 0.72);
  const L1 = D.uLegL.a.distanceTo(D.uLegL.b), trunk = D.uArmL.a.y - D.pelvis.a.y, rK = (S0.knee.L + S0.knee.R) / 2 + 0.004;
  // ---- the way he's facing: round side-on as he gets ready, round with every shove, back to the front on the last go
  const turn = st.a * ramp(t, 0.78, 1.22), drift = turn + sd * ROUND(Math.min(t, GO)) * RAD, fly = ss(clamp01((t - GO) / (SPLAT - GO)));
  const spin = lerp(drift, st.end, fly) * (1 - stand * (st.end ? 1 : 0));
  // ---- where his hips are over the floor: [left, ahead] of where he started. The last go lands him so that once he's up on
  // his knees and has stood up he's where he began
  const back = 0.24 * kH, reach = 0.965 * L1, place = (tt, out) => { const al = ALONG(tt) * kH, ac = sd * ACROSS(tt) * kH, s = Math.sin(st.a), c = Math.cos(st.a), f = ss(clamp01((tt - GO) / (SPLAT - GO)));
    const kn = ss(clamp01((tt - UP - 0.1) / (KNEEL - UP - 0.1))), over = reach * (1 - kn), z = lerp(over - back + (tt < UP ? 0 : -0.03 * kH * bump(tt, KNEEL - 0.1, KNEEL + 0.02, KNEEL + 0.05, KNEEL + 0.3)), 0, ss(clamp01((tt - STAND - 0.12) / 0.56)));
    out[0] = lerp(ac * c + al * s, z * Math.sin(st.end), f); out[1] = lerp(al * c - ac * s, z * Math.cos(st.end), f); return out; };
  const hip = place(t, [0, 0]); shift(em, hip[0], hip[1]);
  // (up over his knees: how far ahead of them his hips are, from how high they are, so the knees stay put)
  const over = (hipY) => { const h = clamp01((hipY - fy - rK) / L1), z = L1 * Math.sqrt(Math.max(0, 1 - h * h)) - back, k = ramp(t, UP, UP + 0.12), z0 = Math.hypot(hip[0], hip[1]) * Math.sign(hip[0] * Math.sin(st.end) + hip[1] * Math.cos(st.end)), zz = lerp(z0, z, k); shift(em, zz * Math.sin(st.end), zz * Math.cos(st.end)); };
  // ---- his trunk
  const w1 = WAVES.findIndex((a) => t >= a && t < a + WL), wu = w1 < 0 ? 0 : (t - WAVES[w1]) / WL, look = bump(t, STUCK + 0.08, STUCK + 0.34, GATHER - 0.3, GATHER - 0.05), sL = sd || 1;
  const wob = w1 < 0 ? 0 : sL * 0.09 * Math.sin(wu * Math.PI * 2) * (1 + w1 * 0.3), air = t > GO && t < SPLAT ? 1 : 0;
  const nod = t > KNEEL + 0.5 && t < STAND ? 5 * bump(t, KNEEL + 0.62, KNEEL + 0.76, KNEEL + 0.8, KNEEL + 0.98) : 0, puffed = t > KNEEL && t < STAND ? Math.sin((t - KNEEL) * 9.5) * 1.8 : 0, clearIt = bump(t, 0.05, 0.3, 0.62, 0.85);
  const bounce = bump(t, 0.02, 0.1, 1.2, 1.35) * Math.abs(Math.sin(t * 8.5));
  tip(P.pelvis, PEL(t) * RAD, wob * 0.5 + 0.1 * look * sL); tip(P.chest, (CHE(t) + puffed) * RAD, wob + 0.38 * look * sL + 0.12 * Math.sin(t * 8.5) * clearIt);
  tip(P.head, (HEA(t) + nod) * RAD, wob * 1.4 + 1.12 * look * sL + 0.35 * Math.sin(t * 4.6) * clearIt + 0.3 * Math.sin((t - KNEEL - 1.0) * 5.2) * bump(t, KNEEL + 1.0, KNEEL + 1.15, STAND - 0.35, STAND - 0.15));
  // ---- his legs, and how high his hips are. Stood: feet planted (turning side-on they step round). On the floor: the lowest
  // of his trunk is on it, then each knee is laid on it, then each foot. Getting up: his knees stay where they are
  const kneeling = t >= UP && t < STAND, stood = t < OFF || t >= STAND, H = { along: {}, back: {} }, h0 = D.pelvis.a.y;
  let bob = 0;
  const dirP = (a, s = 1) => _pole.set(Math.sin(r.yaw + spin + a) * s, 0, Math.cos(r.yaw + spin + a) * s);
  if (stood && t < OFF) {
    bob = -(0.035 * bounce + 0.29 * bump(t, 1.18, OFF - 0.06, 3, 4) - 0.1 * ramp(t, OFF - 0.07, OFF)) * kH; solve(em, spin, bob);
    for (const [S, sx] of SIDES) { const a0 = S === (st.a >= 0 ? 'L' : 'R') ? 0.78 : 0.98, sk = ramp(t, a0, a0 + 0.22), a = st.a * sk, fa = r.footAxes['lLeg' + S], tw = turn - a;
      const x = sx * 0.115 * kH, w = r.yaw + a; _ank[S].set(r.root.x + Math.cos(w) * x, fy + fa.ankle.y - fa.sole + arc(t, a0, a0 + 0.22, 0.05 * kH), r.root.z - Math.sin(w) * x);
      legTo(em, S, spin, _ank[S], dirP(-tw * 0.5)); footFlat(r, S, -tw + sx * 0.12); }
  } else {
    // (in the air and on the floor: from the hips' height off the floor)
    const fold = ramp(t, OFF, OFF + 0.24), kick = bump(t, OFF + 0.16, FLOP - 0.04, FLOP + 0.06, FLOP + 0.3), star = bump(t, GO + 0.05, GO + 0.22, SPLAT + 0.12, UP), slap = bump(t, SPLAT - 0.12, SPLAT + 0.02, SPLAT + 0.04, SPLAT + 0.22);
    for (const S of ['L', 'R']) footTo(r, S, lerp(0.2, 1.12, fold));
    solve(em, spin, 0); const lie = fy + 0.019 * kH - low(r, hull, TRUNK); bob = lie;
    if (t < FLOP) { const u = clamp01((t - OFF) / (FLOP - OFF)), b0 = -0.19 * kH, T = FLOP - OFF; bob = Math.max(lie, b0 + (lie - b0) * u + 4.9 * T * T * u * (1 - u)); }      // (thrown: up a touch and down under gravity)
    else if (t > GO && t < SPLAT) bob = lie + arc(t, GO, SPLAT, 4.9 * (SPLAT - GO) ** 2 / 4);
    else bob += 0.022 * kH * (arc(t, FLOP + 0.03, FLOP + 0.2, 1) + arc(t, SPLAT + 0.03, SPLAT + 0.24, 1.2));      // (a bounce off his belly)
    if (kneeling) { const k = ss(clamp01((t - UP - 0.1) / (KNEEL - UP - 0.1))), ov = reach * (1 - k), up = rK + Math.sqrt(Math.max(0, L1 * L1 - ov * ov)) - D.uLegL.a.y + D.pelvis.a.y; bob = Math.max(bob, up - h0 - 0.02 - (r.bob || 0)); solve(em, spin, bob); over(_B.uLegL.a.y); st.on = bob <= lie + 1e-6; }
    if (stood) { const k = ramp(t, STAND + 0.2, STAND + 0.7), up = rK + L1 + D.pelvis.a.y - D.uLegL.a.y; bob = lerp(up - h0 - 0.02 - (r.bob || 0), 0, k); }
    let hy0 = null;
    // (twice: a thigh that would go in the floor lifts the hips, then the legs again)
    for (let pass = 0; pass < 3; pass++) { solve(em, spin, bob);
      if (!pass) hy0 = [_B.uLegL.a.y, _B.uLegR.a.y];      // (up on his knees his thighs go by how far up he is; the hips are then put so the knees are on the floor)
      for (const [S, sx] of SIDES) { const hy = kneeling && !st.on ? hy0[S === 'L' ? 0 : 1] : _B['uLeg' + S].a.y, off = t < FLOP ? 1 : Math.max(kick, star * (S === 'L' ? 1 : 0.9)), out = sx * lerp(0.06 + 0.02 * (1 - look), 0.42, star), twitch = (w1 >= 0 && S === (sL > 0 ? 'R' : 'L') ? bump(wu, 0.66, 0.76, 0.8, 0.95) * 0.3 : 0) + (S === 'R' ? bump(t, STUCK + 0.4, STUCK + 0.52, STUCK + 0.54, STUCK + 0.66) * 0.75 : bump(t, STUCK + 0.62, STUCK + 0.7, STUCK + 0.71, STUCK + 0.78) * 0.3);
        let a = Math.PI / 2 - Math.asin(THREE.MathUtils.clamp((hy - (fy + rK)) / L1, -0.3, 0.999));      // (the knee on the floor)
        a = Math.max(a, lerp(a, Math.PI / 2 + 0.2 * kick + 0.12 * star * air, off)); legAim(r, 'uLeg' + S, a, out);
        let b = Math.max(Math.PI / 2 + 0.05, a) + twitch * 1.6 + 0.95 * kick + 0.5 * star * air - 0.0 * slap;
        const lay = (n) => { for (let i = 0; i < n; i++) { legAim(r, 'lLeg' + S, b, out * 0.9); solve(em, spin, bob); const g = low(r, hull, ['foot' + S]) - fy - 0.003; if (g < 0) b += Math.min(0.5, -g / (0.36 * kH)); else if (twitch < 0.02 && off < 0.02) b -= Math.min(0.5, g / (0.36 * kH)); } };
        lay(4); }
      const lo = low(r, hull, ['uLegL', 'uLegR', 'lLegL', 'lLegR']) - fy - (kneeling ? 0.014 * kH : 0); if (kneeling && !st.on ? Math.abs(lo) > 0.002 : lo < 0 && !stood) bob -= lo; else break; }
    // stood up from his knees: the right foot forward, up, the left one brought in beside it. Each ankle from where it lay
    if (t < OFF + 0.24) { for (const n of ['uLegL', 'uLegR', 'lLegL', 'lLegR']) (_sv[n] || (_sv[n] = new THREE.Quaternion())).copy(P[n]);
      solve(em, spin, bob); for (const [S, sx] of SIDES) { const fa = r.footAxes['lLeg' + S], w = r.yaw + st.a, x = sx * 0.115 * kH, u = (t - OFF) / 0.24; _ank[S].set(r.root.x + Math.cos(w) * x - Math.sin(w) * 0.45 * u * kH, fy + fa.ankle.y - fa.sole + 0.16 * u * kH, r.root.z - Math.sin(w) * x - Math.cos(w) * 0.45 * u * kH);
        legTo(em, S, spin, _ank[S], dirP(0)); const fp = r.footPose && r.footPose['lLeg' + S]; if (fp) _q.copy(fp.q); footFlat(r, S, 0, 1.1 * u); if (fp) fp.q.slerp(_q, fold); for (const n of ['uLeg' + S, 'lLeg' + S]) P[n].slerp(_sv[n], fold); } }
    if (stood) { const e = st.end, w = r.yaw + e, sn = Math.sin(w), cs = Math.cos(w); solve(em, spin, bob);
      for (const [S, sx] of SIDES) { const fa = r.footAxes['lLeg' + S], t0 = S === 'R' ? STAND : STAND + 0.36, u = ramp(t, t0, t0 + 0.26), z0 = -back - S0.D.lLegL.a.distanceTo(fa.ankle) * 0.99, x = sx * lerp(0.1, 0.1, u) * kH, z = lerp(z0, S === 'R' ? 0.02 * kH : 0, u), p = lerp(1.12, 0, u);
        _ank[S].set(r.root.x + cs * x + sn * z, fy + lerp(st.ay ?? 0.09 * kH, fa.ankle.y - fa.sole, u) + arc(t, t0, t0 + 0.26, 0.07 * kH), r.root.z - sn * x + cs * z);
        for (let n = 0; n < 2; n++) { legTo(em, S, spin, _ank[S], dirP(0)); footFlat(r, S, sx * 0.1 * u, p * 1.2); solve(em, spin, bob); const g = low(r, hull, ['foot' + S]) - fy - 0.002; if (g >= 0) break; _ank[S].y -= g; } } }
    else if (kneeling) { solve(em, spin, bob); const fa = r.footAxes.lLegR; st.ay = at('lLegR', fa.ankle, _v).y - fy; }
  }
  // ---- his arms, not on the floor: STAND BACK (swept out wide); pointing at where he's going to land; swung back to throw
  // himself; out in front for the floor; loose by his shoulders between shoves; a starfish; out wide: NAILED IT
  const sweep = clearIt, point = bump(t, 0.72, 0.92, 1.12, 1.26), swing = bump(t, 1.12, OFF - 0.08, OFF - 0.06, OFF + 0.22), dive = ramp(t, OFF - 0.02, HANDS - 0.06), starA = bump(t, GO - 0.04, GO + 0.26, UP - 0.3, UP - 0.12), tada = ramp(t, KNEEL - 0.16, KNEEL + 0.14) * (1 - ramp(t, STAND + 0.1, STAND + 0.6)), prone = t > OFF && t < UP + 0.5;
  const ca = CHE(t) * RAD, cc = Math.cos(ca), cs2 = Math.sin(ca), rot = (v) => [v[0], v[1] * cc - v[2] * cs2, v[1] * cs2 + v[2] * cc];
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  for (const [S, sx] of SIDES) {
    let u = [0.2, -1, 0.08], l = [0.14, -0.95, 0.3]; const lag = S === 'R' ? 0 : 0.05, wv = Math.sin((t - lag) * 11);
    const tp = t - lag, sw = bump(tp, 0.05, 0.3, 0.62, 0.85); u = mix(u, [0.75, -0.55 + 0.1 * wv, 0.35], sw); l = mix(l, [0.95, 0.12 + 0.12 * wv, 0.3], sw);
    const pt = S === 'R' ? point : point * 0.25; u = mix(u, [0.25, -0.55, 0.8], pt); l = mix(l, [0.05, -0.75 - 0.15 * Math.sin(t * 16), 0.66], pt);
    u = mix(u, [0.3, -0.5, -0.9], swing); l = mix(l, [0.2, -0.35, -0.95], swing);
    if (prone) { const pu = rot([0.85, 0.32, -0.25]), pl = rot([0.05, 1, 0.42]); u = mix(u, pu, dive); l = mix(l, pl, dive);
      u = mix(u, rot([0.8, 0.62, -0.2]), starA); l = mix(l, rot([0.72, 0.72, 0.02]), starA); }
    if (t > UP) { const down = ramp(t, UP + 0.36, UP + 0.6); u = mix(u, [0.4, -0.9, 0.1], down); l = mix(l, [0.3, -0.75, 0.55], down);
      const open = ramp(t - lag, KNEEL - 0.16, KNEEL + 0.12) * (1 - ramp(t, STAND + 0.1, STAND + 0.6)), go = bump(t, KNEEL + 0.62, KNEEL + 0.74, KNEEL + 1.36, KNEEL + 1.5), pulse = 0.05 * Math.sin((t - KNEEL) * 9.5 - lag * 10) + go * (0.1 - 0.42 * Math.cos((t - KNEEL - 0.68) * Math.PI * 2 / 0.4));      // (go on, clap)
      u = mix(u, [0.92, 0.2 + pulse * 0.4, 0.22], open); l = mix(l, [0.82, 0.62 + pulse, 0.3], open); if (t > STAND + 0.6) { const d2 = ramp(t, STAND + 0.55, STAND + 0.8); u = mix(u, [0.2, -1, 0.08], d2); l = mix(l, [0.14, -0.95, 0.3], d2); } }
    em.standArms(S, sx, u, l);
    // ...and on it: each hand on its own spot, picked up and put down again for the next shove
    if (t > HANDS - 0.26 && t < UP + 0.7) { const q0 = [0, 0], spot = (tt, out) => { place(tt, q0); const a = r.yaw + lerp(st.a + sd * ROUND(Math.min(tt, GO)) * RAD, st.end, tt >= SPLAT ? 1 : 0), cy = Math.cos(r.yaw), sy = Math.sin(r.yaw), wd = (Math.abs(D['uArm' + S].a.x) + 0.1 * kH) * sx, ah = trunk + (tt === HANDS ? 0.2 : tt === UP ? 0.1 : 0.21) * kH, ro = place === null ? 0 : 0;
          return out.set(r.root.x + q0[0] * cy + q0[1] * sy + Math.cos(a) * wd + Math.sin(a) * ah + ro, a, r.root.z - q0[0] * sy + q0[1] * cy - Math.sin(a) * wd + Math.cos(a) * ah); };
      let i = DOWN.length - 1; while (i > 0 && t < DOWN[i][0]) i--; const [a0, a1, tt] = DOWN[i], nx = DOWN[i + 1];
      const s = spot(tt, _v3); let x = s.x, z = s.z, a = s.y, up = 0, k = i === 0 ? ramp(t, HANDS - 0.26, HANDS) : 1;
      if (t > a1) { if (nx && nx[0] - a1 < 0.5) { const g = ramp(t, a1, nx[0]), s2 = spot(nx[2], _v3); x = lerp(x, s2.x, g); z = lerp(z, s2.z, g); a = lerp(a, s2.y, g); up = 0.045 * kH * Math.sin(Math.PI * clamp01((t - a1) / (nx[0] - a1))); } else k = nx ? Math.max(1 - ramp(t, a1, a1 + 0.12), ramp(t, nx[0] - 0.2, nx[0])) : 1 - ramp(t, a1, a1 + 0.2); }
      if (nx && k < 1 && t > nx[0] - 0.2) { const s2 = spot(nx[2], _v3); x = s2.x; z = s2.z; a = s2.y; }
      const w = a + -sx * 0.16; _al.set(Math.sin(w), 0, Math.cos(w)); const sp = r.yaw + spin; _pole.set(Math.cos(sp) * sx * 0.75 - Math.sin(sp) * 0.5, 0.75, -Math.sin(sp) * sx * 0.75 - Math.cos(sp) * 0.5).normalize();
      handDown(em, S, spin, bob, x, z, fy, up, _al, _pole, k, H); }
  }
  letBack(em);
  // ---- the dust where he lands, his face, what he says
  const land = t < 4 ? FLOP : SPLAT; solve(em, spin, bob); _v2.copy(_B.chest.p).lerp(_B.pelvis.p, 0.5).setY(fy + 0.03); K.puffAt(pf, _v2, (land === FLOP ? 0.95 : 1.25) * kH, (t - land) / 0.55);
  const hurt = Math.max(bump(t, FLOP - 0.04, FLOP + 0.03, FLOP + 0.2, FLOP + 0.42), bump(t, SPLAT - 0.06, SPLAT + 0.02, SPLAT + 0.35, SPLAT + 0.6)), effort = w1 >= 0 ? Math.sin(Math.PI * Math.min(1, wu * 1.6)) : 0, win = ramp(t, KNEEL - 0.1, KNEEL + 0.15), yell = air;
  const says = (a, d) => (t > a && t < a + d ? 0.3 + 0.35 * Math.abs(Math.sin((t - a) * 12)) : 0), mouth = Math.max(says(0.12, 0.6), says(0.85, 0.5), says(2.5, 0.5), says(STUCK + 0.4, 0.5), says(KNEEL + 0.12, 0.6));
  K.face(em, { jaw: Math.max(mouth, 0.35 * effort, 0.9 * yell, 0.3 * hurt, 0.45 * win), blink: Math.max(0.9 * hurt, 0.35 * effort), brow: lerp(0.5 - 1.1 * effort - 0.9 * hurt, 0.8, win), smile: Math.max(0.6 * clearIt, 0.95 * win, 0.4 * bump(t, 2.3, 2.45, 2.6, 2.8)), surprise: 0.6 * bump(t, HANDS - 0.1, HANDS + 0.02, FLOP, FLOP + 0.05) });
  em.at(t, 0.12, 'a', () => em.say('STAND BACK, LADS.')); em.at(t, 0.85, 'b', () => em.say('WATCH THIS NOW.')); em.at(t, OFF, 'j', () => em.say('', null, 'whoosh'));
  em.at(t, HANDS, 'h', () => em.say('', null, 'slap')); em.at(t, FLOP, 'f', () => em.say('OOF!', null, 'body_fall'));
  em.at(t, 2.62, 'w', () => em.say('THE WORM!')); WAVES.forEach((w0, i) => { em.at(t, w0 + 0.55, 'w' + i, () => em.say('', null, 'thud')); });
  em.at(t, STUCK + 0.4, 'c', () => em.say('C\'MON, LEGS!')); em.at(t, STUCK + 0.66, 'd', () => em.say('', null, 'thud')); em.at(t, GO, 'g', () => em.say('HUUUP!', null, 'grunt'));
  em.at(t, SPLAT, 's', () => em.say('*SPLAT*', null, 'body_fall')); em.at(t, KNEEL + 0.05, 'n', () => em.say('NAILED IT!', null, 'clap')); em.at(t, KNEEL + 1.0, 'e', () => em.say('DEADLY.', null, 'crowd_laugh'));
  const flat = t > HANDS - 0.1 && t < GO || (t > UP - 0.1 && t < UP + 0.55), hd = (S) => (flat ? KC.CURL.flat : point > 0.5 && S === 'R' ? 'point' : 'palm');
  return { hand: { L: hd('L'), R: hd('R') }, along: H.along, back: H.back, bob, spin, full: true };
}
const _sv = {};
