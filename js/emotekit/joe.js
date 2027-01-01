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
import * as W8 from './footwork.js';
import { feet } from './act.js';
import { anyHit, floorAt } from './space.js';
import { anatomy } from '../anatomy.js';
import { backRules } from '../jointrules.js';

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
// (what's worked out for a body is noted by its shape's own tag (js/handmesh.js bodyCopy), which is the same thing seen through the read-only stand-in
// the emotes are made ahead on (js/emotes.js readOnly); a shape without one, a lighter copy, by its list of places)
const worn = (r) => r.mesh && r.mesh.geometry;      // (his shape with his clothes on: what a scarf lies on)
const bodyKey = (r) => { const g = worn(r), P = g && g.attributes.position; return P && P.array ? g.tag || P.array : null; };
const SHAPES = new WeakMap(), TRUNK = ['pelvis', 'spine', 'chest', 'head', 'arms'], PARTS = ['pelvis', 'spine', 'chest', 'head', 'uLegL', 'uLegR', 'lLegL', 'lLegR', 'footL', 'footR'];
function shape(r) {
  const geo = r.mesh && r.mesh.geometry, pos = geo && geo.attributes.position && geo.attributes.position.array; if (!pos) return null;
  const key = bodyKey(r); let s = SHAPES.get(key); if (s) return s;
  const si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight.array, n = pos.length / 3, D = {}; for (const d of r.defs) D[d.name] = d;
  const names = r.bones.map(b => b.name || ''), coarse = r.rig && r.rig.coarse, of = names.map((_, i) => { const c = coarse ? coarse[i] : i, nm = names[c] || '', d = r.defs[c];
    if (/^(foot|toe)_/.test(nm)) return nm.endsWith('l') ? 'footL' : 'footR'; if (/^neck/.test(nm)) return 'head'; if (/^spine/.test(nm)) return 'spine'; if (/^thigh/.test(nm)) return nm.endsWith('l') ? 'uLegL' : 'uLegR';
    if (/^(hand|fingers|middle|thumb|index|ring|pinky)/.test(nm)) return 'hand' + (/_l|l$/.test(nm) ? 'L' : 'R'); return d ? d.name : ''; });
  const SN = new Float64Array(16), CS = new Float64Array(16), KN = {}; for (let k = 0; k < 16; k++) { SN[k] = Math.sin(k * Math.PI / 8); CS[k] = Math.cos(k * Math.PI / 8); } for (const S of ['L', 'R']) { const a = D['lLeg' + S].a; KN['uLeg' + S] = KN['lLeg' + S] = { S, y: a.y, z: a.z }; }
  const best = {}, hands = { L: 0, R: 0 }, A = anatomy(r), knee = { L: 0, R: 0 }, arm = { L: 0, R: 0 }, cp = (v) => new THREE.Vector3().copy(v), HN = {}, UA = {}; for (const S of ['L', 'R']) { const H = A && A.hands[S], u = D['uArm' + S]; HN[S] = H ? { wrist: cp(H.wrist), along: cp(H.along), palm: cp(H.palm) } : null; UA[S] = { a: cp(u.a), dir: cp(u.dir) }; }      // (read once: this goes over every point of him)
  for (let i = 0; i < n; i++) {
    let w = 0, j = 0; for (let k = 0; k < 4; k++) if (sw[i * 4 + k] > w) { w = sw[i * 4 + k]; j = si[i * 4 + k]; }
    let p = of[j]; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (!p) continue;
    if (p === 'handL' || p === 'handR' || p === 'lArmL' || p === 'lArmR') { const S = p.slice(-1), H = HN[S]; if (H) { _v.set(x, y, z).sub(H.wrist); if (_v.dot(H.along) > 0) hands[S] = Math.max(hands[S], _v.dot(H.palm)); } continue; }
    if (p === 'uArmL' || p === 'uArmR') { const S = p.slice(-1), u = UA[S]; _v.set(x, y, z).sub(u.a); const l = _v.dot(u.dir); if (l > 0.02 && l < 0.12) arm[S] = Math.max(arm[S], Math.sqrt(Math.max(0, _v.lengthSq() - l * l))); continue; }
    if (PARTS.indexOf(p) < 0) continue;
    const K = KN[p]; if (K && Math.abs(y - K.y) < 0.04) knee[K.S] = Math.max(knee[K.S], z - K.z);
    const b = best[p] || (best[p] = { v: new Float64Array(48).fill(-Infinity), i: new Int32Array(48).fill(-1) }), V = b.v, I = b.i; for (let k = 0; k < 16; k++) { const u = SN[k] * y + CS[k] * z, c = u * 0.7141428428542850, l = c - 0.7 * x, m = c + 0.7 * x; if (l > V[k]) { V[k] = l; I[k] = i; } if (u > V[k + 16]) { V[k + 16] = u; I[k + 16] = i; } if (m > V[k + 32]) { V[k + 32] = m; I[k + 32] = i; } }      // (the 48 ways out: 16 round, tipped to each side)
  }
  s = { hull: {}, palm: hands, knee, D, arm }; for (const p of PARTS) { const u = new Set(best[p] ? best[p].i : []); s.hull[p] = [...u].filter(i => i >= 0).map(i => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])); }
  SHAPES.set(key, s); return s;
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
// (up: how far off the floor; it's over its spot before it's down on it); the elbow towards `pole`. Fills H (out.along / out.back): eased from the hand's own turn
const _h5 = new THREE.Vector3(), _h6 = new THREE.Vector3(), _h7 = new THREE.Vector3(), _h8 = new THREE.Vector3(), _hq0 = new THREE.Quaternion(), _h1 = new THREE.Vector3(), _h2 = new THREE.Vector3(), _h3 = new THREE.Vector3(), _h4 = new THREE.Vector3(), _hq = new THREE.Quaternion(), _hq2 = new THREE.Quaternion(), _hm = new THREE.Matrix4();
const frameQ = (al, bk, q) => { _h3.copy(bk).addScaledVector(al, -bk.dot(al)).normalize(); _h4.crossVectors(al, _h3); return q.setFromRotationMatrix(_hm.makeBasis(al, _h3, _h4)); };
// (the forearm turned about its length so the wrist only bends the way a wrist bends, back; a palm that can't lie flat (the
// forearm too upright over it: 68 degrees) comes up at the heel, on its fingers)
function handDown(em, S, spin, bob, x, z, fy, up, along, pole, k, H) {
  const r = em.c.rag, A = anatomy(r), h = A && A.hands[S]; if (!h || k <= 0) return; const nm = 'lArm' + S, q0 = _hq0.copy(r.pose[nm]);
  const own = KC.fk(em, nm, h.wrist, spin, bob, _h1).clone(), W = new THREE.Vector3(), al = _h6.copy(along).normalize(), side = _h7.crossVectors(al, _h1.set(0, -1, 0)).normalize(), bk = _h8.set(0, 1, 0); let d = 0, high = 0, m = 0;
  for (let n = 0; n < 4 && m < 3; n++) { W.set(x, fy + shape(r).palm[S] + 0.004 + up + high + 0.8 * h.HL * Math.sin(d), z); W.set(lerp(W.x, own.x, (1 - k) * (1 - k)), lerp(W.y, own.y, 1 - k), lerp(W.z, own.z, (1 - k) * (1 - k))); const f = KC.armTo(em, S, W, pole, spin, bob, _h5);
    // (his chest still too high for the arm to get there: nearly there, the hand's straight above its spot, so it comes down on it and doesn't skid in)
    if (!n) { const g = _h1.copy(W).sub(KC.fk(em, nm, h.wrist, spin, bob, _h2)), e = g.length(); if (e > 0.002 && g.y < -0.2 * e) { const need = e * e / -g.y; high = need * (1 - ss(clamp01(need / (0.1 * em.kH)))); if (high > 0.001) continue; } }
    const a = Math.acos(THREE.MathUtils.clamp(f.dot(_h1.copy(along).normalize()), -1, 1)), want = Math.min(1.1, Math.max(0, a - 1.19)); if (Math.abs(want - d) < 0.01) break; d = m++ ? (d + want) / 2 : want * 0.9;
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
  const nod = t > KNEEL + 0.5 && t < STAND ? 5 * bump(t, KNEEL + 0.62, KNEEL + 0.76, KNEEL + 0.8, KNEEL + 0.98) : 0, puffed = t > KNEEL && t < STAND ? Math.sin((t - KNEEL) * 9.5) * 1.8 : 0, clearIt = bump(t, 0.05, 0.3, 0.62, 0.85), stuck = Math.sin((t - STUCK) * 15) * bump(t, STUCK + 0.22, STUCK + 0.34, GATHER - 0.3, GATHER - 0.16), breath = Math.sin((t - KNEEL) * 11) * bump(t, KNEEL + 0.24, KNEEL + 0.4, KNEEL + 1.1, KNEEL + 1.3);      // (stuck: he wriggles, and looks round at it again. Up on his knees: his shoulders going, the crowd to one side, the other)
  const bounce = bump(t, 0.02, 0.1, 1.2, 1.35) * Math.abs(Math.sin(t * 8.5));
  tip(P.pelvis, PEL(t) * RAD, wob * 0.5 + 0.1 * look * sL + 0.07 * stuck); tip(P.chest, (CHE(t) + puffed + 2 * breath) * RAD, wob + 0.38 * look * sL - 0.06 * stuck + 0.13 * Math.sin((t - KNEEL) * 5.2) * bump(t, KNEEL + 0.2, KNEEL + 0.4, STAND - 0.4, STAND - 0.2) + 0.12 * Math.sin(t * 8.5) * clearIt);
  tip(P.head, (HEA(t) + nod) * RAD, wob * 1.4 + 1.12 * look * sL + 0.1 * stuck + 0.35 * Math.sin(t * 4.6) * clearIt + 0.3 * Math.sin((t - KNEEL - 1.0) * 5.2) * bump(t, KNEEL + 1.0, KNEEL + 1.15, STAND - 0.35, STAND - 0.15));
  backRules(r);      // (as far as a back goes, before he's laid on the floor and his hands are put on it)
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
    solve(em, spin, 0); const lie = fy + (0.019 + 0.004 * bump(t, 3.8, 3.94, 4, 4.14) + 0.006 * bump(t, 4.6, 4.76, 4.84, 5)) * kH - low(r, hull, TRUNK); bob = lie;      // (a hair higher as two of the shoves end: his elbow's lowest then, and his sleeve would go in the floor)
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
      if (t > a1) { if (nx && nx[0] - a1 < 0.5) { const hop = nx[0] - a1, g = ramp(t, a1 + 0.2 * hop, nx[0] - 0.2 * hop), s2 = spot(nx[2], _v3);      // (up off the floor first, then along, then straight down: it never drags)
        x = lerp(x, s2.x, g); z = lerp(z, s2.z, g); a = lerp(a, s2.y, g); up = 0.045 * kH * Math.sin(Math.PI * clamp01((t - a1) / (nx[0] - a1))); } else k = nx ? Math.max(1 - ramp(t, a1, a1 + 0.12), ramp(t, nx[0] - 0.2, nx[0])) : 1 - ramp(t, a1, a1 + 0.2); }
      if (nx && k < 1 && t > nx[0] - 0.2) { const s2 = spot(nx[2], _v3); x = s2.x; z = s2.z; a = s2.y; }
      const w = a + -sx * 0.16; _al.set(Math.sin(w), 0, Math.cos(w)); const sp = r.yaw + spin; _pole.set(Math.cos(sp) * sx * 0.75 - Math.sin(sp) * 0.5, 0.95, -Math.sin(sp) * sx * 0.75 - Math.cos(sp) * 0.5).normalize();      // (elbows well up: his arms' own limits lower them a little, and his sleeve would go in the floor)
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

// ======================================================================= SHARED BY THE NEXT THREE
const D3 = (yaw, x, y, z, out = new THREE.Vector3()) => { const s = Math.sin(yaw), c = Math.cos(yaw); return out.set(x * c + z * s, y, -x * s + z * c); };
// a point in his own frame: x his left, y up from the floor, z ahead (metres on a 1.68m body)
const spot = (em, x, y, z, out = new THREE.Vector3()) => { const r = em.c.rag, k = em.kH; D3(r.yaw, x * k, 0, z * k, out); out.x += r.root.x; out.z += r.root.z; out.y = floorAt(r.root.x, r.root.z) + y * k; return out; };
const FIST = [0, -0.016, -0.071];      // (the middle of a closed fist, in the jointed hand's frame: as Connor's scarf)
const poleOf = (em, S, down = 0.8, back = 0.3) => D3(em.c.rag.yaw, S === 'L' ? 0.75 : -0.75, -down, -back).normalize();
const _FF = { L: null, R: null };
const handF = (em, S) => KC.handFrame(em, S, _FF[S] || (_FF[S] = { wr: new THREE.Vector3(), along: new THREE.Vector3(), back: new THREE.Vector3(), x: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }));
const inHand = (em, S, at0, out) => { const F = handF(em, S); return out.set(at0[0], at0[1], at0[2]).multiplyScalar(F.s).applyQuaternion(F.q).add(F.wr); };
// a forearm turned about its length to go with the hand at the end of it (fingers `al`, back of the hand `bk`, his own frame), so the
// wrist only bends the way wrists do, and the sleeve never spins; or so its palm faces `want`
const _r1 = new THREE.Vector3(), _r2 = new THREE.Vector3(), _r3 = new THREE.Vector3();
function rollArm(em, S, al, bk) { const r = em.c.rag, nm = 'lArm' + S, f = _r3.copy(r.parts[nm].def.dir).applyQuaternion(r.pose[nm]).normalize(); _r1.set(-bk[0], -bk[1], -bk[2]); _r2.set(...al).cross(_r1); if (_r2.lengthSq() < 1e-6) return; _r2.normalize(); KC.palmTo(r, S, _r1.crossVectors(_r2, f)); }
const rollTo = (em, S, want) => KC.palmTo(em.c.rag, S, _r1.set(...want));
// a hand put so its fist is at p (world), the fingers `along`, the back of the hand `back` (his own frame)
function fistTo(em, S, H, p, along, back, pole, bob = 0) { const y = em.c.rag.yaw, [a, b] = KC.gripTo(em, S, p, FIST, D3(y, ...along).normalize(), D3(y, ...back).normalize(), pole || poleOf(em, S), 0, bob); H.along[S] = a; H.back[S] = b; rollArm(em, S, a, b); }
// his feet where they stand, w apart, his hips `drop` down (metres on a 1.68m body), both off the floor by `hop`; heels up by `heel`.
// `step`: { L, R } how far each is picked up. Returns the bob
function stand(em, drop, hop = 0, o = {}) {
  const r = em.c.rag, kH = em.kH, fy = floorAt(r.root.x, r.root.z), bob = (hop - drop) * kH; if (!r.footAxes) { em.legsStand(0.1, drop); return bob; }
  solve(em, 0, bob); for (const [S, sx] of SIDES) { const fa = r.footAxes['lLeg' + S], up = (o.step && o.step[S]) || 0, heel = (o.heel || 0) + up * 3; D3(r.yaw, sx * (o.w ?? 0.115) * kH, 0, (o.z || 0) * kH, _ank[S]); _ank[S].x += r.root.x; _ank[S].z += r.root.z; _ank[S].y = fy + fa.ankle.y - fa.sole + hop * kH + up * kH + Math.sin(heel) * (fa.ball - fa.ankle.z);
    legTo(em, S, 0, _ank[S], D3(r.yaw, sx * 0.18, 0, 1, _pole)); footFlat(r, S, sx * 0.14, heel); }
  return bob;
}
// how far out his skin (or his clothes) goes all the way round him at a height (bind pose), from the middle: [48 ways round, 0 ahead, a
// quarter turn his left], smoothed over the dips. Out past `far` is a shoulder, not a neck
const RINGS = new WeakMap();
function ringAt(r, y0, y1, far = 0.2) {
  const P = r.mesh && r.mesh.geometry.attributes.position; if (!P) return null; const body = bodyKey(r); let m = RINGS.get(body); if (!m) RINGS.set(body, m = new Map()); const key = y0.toFixed(3) + '|' + y1.toFixed(3); let g = m.get(key); if (g) return g;
  const N = 48, R = new Float64Array(N); let x0 = 9, x1 = -9, z0 = 9, z1 = -9, n = 0; const pts = [], hx = r.parts.head.def.a.x, hz = r.parts.head.def.a.z;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < y0 || y > y1) continue; const x = P.getX(i), z = P.getZ(i); if (Math.hypot(x - hx, z - hz) > far) continue; pts.push(x, z); n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (let i = 0; i < n; i++) { const x = pts[i * 2] - cx, z = pts[i * 2 + 1] - cz, a = Math.atan2(x, z), k = (Math.round(a / (2 * Math.PI) * N) + N) % N; R[k] = Math.max(R[k], Math.hypot(x, z)); }
  for (let q = 0; q < 4; q++) { const o = R.slice(); for (let i = 0; i < N; i++) R[i] = Math.max(o[i], (o[(i + N - 1) % N] + o[(i + 1) % N]) / 2, (o[(i + N - 2) % N] + o[(i + 2) % N]) / 2); }      // (cloth bridges a dip)
  const s = R.slice(); for (let i = 0; i < N; i++) R[i] = Math.max(s[i], (s[(i + N - 1) % N] + 2 * s[i] + s[(i + 1) % N]) / 4);
  g = { cx, cz, at: (a) => { const u = ((a / (2 * Math.PI) * N) % N + N) % N, i = Math.floor(u), k = u - i; return R[i % N] * (1 - k) + R[(i + 1) % N] * k; }, mean: R.reduce((a, b) => a + b, 0) / N, n }; m.set(key, g); return g;
}
// his neck, where a scarf sits: round his collar, under his chin
// where cloth lies round his neck (bind pose): a loop dropped over his head and drawn in, settled on whatever's there (the slope of his
// shoulders, his jacket's collar, round his hood). a: round from the front, + to his left. on(a, out): the middle of a roll lying there
// (LIE clear of his clothes); nor(a, out): the way its outside faces
const COLLARS = new WeakMap(), LIE = 0.0135;
function collar(r) {
  const body = bodyKey(r); let o = COLLARS.get(body); if (o) return o;
  const k = r.height / 1.68, H = r.parts.head.def.a, n = 60, S = near(r), f = (a) => 1 - Math.pow(0.5 + 0.5 * Math.cos(a), 2.5), bk = (a) => Math.max(0, -Math.cos(a)), A = (i) => i / n * 2 * Math.PI, V = () => new THREE.Vector3();
  const P = Array.from({ length: n }, (_, i) => { const a = A(i), q = (0.1 + 0.066 * f(a) - 0.03 * bk(a)) * k; return V().set(H.x + Math.sin(a) * q, H.y + (-0.02 + 0.09 * f(a) - 0.02 * bk(a)) * k, H.z + Math.cos(a) * q); });
  const M = S.settle(P, LIE * k, { c: H, drop: 0.002 * k, draw: 0.0025 * k, at: (i) => 1 - 0.7 * (0.5 + 0.5 * Math.cos(A(i))) ** 2 }), was = (a, v) => { const e = (20 + 20 * f(a) - 26 * bk(a)) * RAD; return v.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); }, v = V();
  // (which way it faces: as his clothes do under it, never in at his neck or down)
  for (let i = 0; i < n; i++) { const a = A(i), sa = Math.sin(a), ca = Math.cos(a), out = Math.max(0.35, M[i].x * sa + M[i].z * ca), up = Math.max(0, M[i].y); M[i].set(sa * out, up, ca * out).normalize().lerp(was(a, v), 0.25).normalize(); }
  for (let it = 0; it < 6; it++) { const B = M.map(m => m.clone()); M.forEach((m, i) => m.addScaledVector(B[(i + 1) % n], 0.5).addScaledVector(B[(i + n - 1) % n], 0.5).normalize()); }
  const mix = (L, a, v) => { const x = ((a / (2 * Math.PI) * n) % n + n) % n, i = Math.floor(x) % n; return v.lerpVectors(L[i], L[(i + 1) % n], x - Math.floor(x)); }, q = V();
  o = { on: (a, v) => mix(P, a, v), nor: (a, v) => mix(M, a, v).normalize(), R: (a) => { mix(P, a, q); return Math.hypot(q.x - H.x, q.z - H.z); }, y: (a) => mix(P, a, q).y, cx: H.x, cz: H.z }; COLLARS.set(body, o); return o;
}

// ---- cloth worn over his clothes: laid clear of them, and moved as they move
// the skin of his neck, shoulders and chest in little boxes (bind pose), with what moves each point of it
const NEAR = new WeakMap(), BOX = 0.02;
function near(r) {
  const G = worn(r), P = G.attributes.position, body = bodyKey(r); let o = NEAR.get(body); if (o) return o;
  const k = r.height / 1.68, y1 = r.parts.head.def.a.y + 0.05 * k, y0 = y1 - 0.66 * k, x1 = 0.3 * k, fl = Math.floor, I = G.index, NA = G.attributes.normal, n0 = P.count;
  // every point of his clothes there: where it is (X), the way it faces (N), the corner it moves with (V). Big triangles are filled in with points
  // of their own, 1.3 cm apart: cloth slipped through between their corners. Flat arrays, and a plain grid of boxes (HEAD, NEXT): asked a great many times
  const X = [], N = [], V = [], at3 = (A, v) => [A.getX(v), A.getY(v), A.getZ(v)]; let z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < n0; i++) { const y = P.getY(i); if (y < y0 || y > y1) continue; const x = P.getX(i); if (Math.abs(x) > x1) continue; const z = P.getZ(i); X.push(x, y, z); N.push(NA.getX(i), NA.getY(i), NA.getZ(i)); V.push(i); }
  for (let t = 0, nt = (I ? I.count : n0) / 3; t < nt; t++) { const q = [0, 1, 2].map(c => (I ? I.getX(t * 3 + c) : t * 3 + c)), ya = P.getY(q[0]); if (ya < y0 || ya > y1 || Math.abs(P.getX(q[0])) > x1) continue;
    const [A, B, C] = q.map(v => at3(P, v)), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), L = Math.max(d(A, B), d(B, C), d(C, A)); if (L < 0.016 || L > 0.2) continue; const n = Math.min(8, Math.ceil(L / 0.013)), [a, b, c] = q.map(v => at3(NA, v));
    for (let i = 0; i < n; i++) for (let j = i ? 0 : 1; j < n && i + j <= n; j++) { const u = i / n, v = j / n, w = 1 - u - v; for (let e = 0; e < 3; e++) { X.push(A[e] * w + B[e] * u + C[e] * v); N.push(a[e] * w + b[e] * u + c[e] * v); } V.push(w >= u && w >= v ? q[0] : u >= v ? q[1] : q[2]); } }
  const np = V.length, XA = Float32Array.from(X), NN = Float32Array.from(N); for (let i = 2; i < np * 3; i += 3) { z0 = Math.min(z0, XA[i]); z1 = Math.max(z1, XA[i]); }
  const gx = fl(-x1 / BOX) - 1, gy = fl(y0 / BOX) - 1, gz = fl(z0 / BOX) - 1, nx = fl(x1 / BOX) + 2 - gx, ny = fl(y1 / BOX) + 2 - gy, nz = fl(z1 / BOX) + 2 - gz, HEAD = new Int32Array(Math.max(1, nx * ny * nz) || 1).fill(-1), NEXT = new Int32Array(np), SEEN = new Int32Array(np); let ask = 0;
  for (let i = np - 1; i >= 0; i--) { const c = ((fl(XA[i * 3] / BOX) - gx) * ny + fl(XA[i * 3 + 1] / BOX) - gy) * nz + fl(XA[i * 3 + 2] / BOX) - gz; NEXT[i] = HEAD[c]; HEAD[c] = i; }
  const each = (x, y, z, n, f) => { const a = fl(x / BOX) - gx, b = fl(y / BOX) - gy, c = fl(z / BOX) - gz, a1 = Math.min(nx - 1, a + n), b1 = Math.min(ny - 1, b + n), c1 = Math.min(nz - 1, c + n); for (let i = Math.max(0, a - n); i <= a1; i++) for (let j = Math.max(0, b - n); j <= b1; j++) for (let q = Math.max(0, c - n), e = (i * ny + j) * nz; q <= c1; q++) for (let v = HEAD[e + q]; v >= 0; v = NEXT[v]) f(v); };
  const SI = G.attributes.skinIndex, SW = G.attributes.skinWeight;
  o = {
    // how far p has to go along n to be `gap` clear of him (0: it is already; anything further than `far` on is something else)
    clear(p, n, gap, far = 0.08 * k) { let d = 0; ask++; for (let t = 0; t <= far; t += BOX) each(p.x + n.x * t, p.y + n.y * t, p.z + n.z * t, 1, (v) => { if (SEEN[v] === ask) return; SEEN[v] = ask; const x = XA[v * 3] - p.x, y = XA[v * 3 + 1] - p.y, z = XA[v * 3 + 2] - p.z, u = x * n.x + y * n.y + z * n.z; if (u + gap <= d || u > far) return; if (x * x + y * y + z * z - u * u < 0.000196) d = u + gap; }); return d; },
    // the same, but it may come in to him as well (up to `sink`): cloth lies on what's under it, it doesn't stand off it
    rest(p, n, gap, sink, far = 0.08 * k) { const q = new THREE.Vector3().copy(p).addScaledVector(n, -sink), d = o.clear(q, n, gap, far + sink); return d > 0 ? d - sink : 0; },
    // a length of cloth (a loop, or `ends`: its two ends stay put) let drop, then drawn in to c as well, till it lies on him `gap` clear of his
    // clothes: P moved there; out: which way his clothes face under each bit of it. at(i): how much of the drop each bit gets
    settle(P, gap, { c, drop, draw, ends = false, turns = 100, at = null }) { const n = P.length, M = P.map(() => new THREE.Vector3()), m = new THREE.Vector3(), B = P.map(q => q.clone()), R2 = 4 * gap * gap, W2 = 4 * R2, i0 = ends ? 1 : 0, i1 = ends ? n - 1 : n;
      let p = null, best = 0, bx = 0, by = 0, bz = 0; const meet = (v) => { const e = v * 3, x = p.x - XA[e], y = p.y - XA[e + 1], z = p.z - XA[e + 2], d2 = x * x + y * y + z * z; if (d2 > R2) return; const u = x * NN[e] + y * NN[e + 1] + z * NN[e + 2], side = d2 - u * u; if (u < -gap || side > gap * gap) return; const need = Math.sqrt(gap * gap - side * 0.6) - u; if (need > best) { best = need; bx = NN[e]; by = NN[e + 1]; bz = NN[e + 2]; } };
      const ease = (by) => { B.forEach((b, i) => b.copy(P[i])); for (let i = i0; i < i1; i++) P[i].lerp(m.addVectors(B[(i + 1) % n], B[(i + n - 1) % n]).multiplyScalar(0.5), by); };
      for (let it = 0; it < turns; it++) { const fall = it < turns * 0.4 ? 1 : 0; ease(0.3); for (let i = i0; i < i1; i++) { p = P[i]; const h = (Math.hypot(p.x - c.x, p.z - c.z) || 1) / (draw * (1 - fall)); p.y -= (at ? at(i) : 1) * drop * (1 + fall); if (draw && !fall) { p.x -= (p.x - c.x) / h; p.z -= (p.z - c.z) / h; } best = 0; each(p.x, p.y, p.z, 1, meet); if (best > 0) { p.x += bx * best; p.y += by * best; p.z += bz * best; } } }
      for (let i = 0; i < n; i++) { p = P[i]; const q = M[i]; each(p.x, p.y, p.z, 2, (v) => { const e = v * 3, d2 = (p.x - XA[e]) ** 2 + (p.y - XA[e + 1]) ** 2 + (p.z - XA[e + 2]) ** 2; if (d2 < W2) { const w = 1 - Math.sqrt(d2 / W2); q.x += NN[e] * w; q.y += NN[e + 1] * w; q.z += NN[e + 2] * w; } }); if (q.lengthSq() < 1e-8) q.set(0, 0.6, 0); q.normalize(); }
      for (let it = 0; it < 4; it++) ease(0.3);      // (cloth goes straight across a small hollow)
      return M; },
    // his front as a map (bind pose): how far forward his clothes come at x, y (-1: not there). Quick: for cloth that's moving
    map() { if (o._map) return o._map; const q = 0.014, nx = Math.ceil(0.5 * k / q), ny = Math.ceil((y1 - 0.06 * k - y0) / q), x0 = -nx * q / 2, Z = new Float32Array(nx * ny).fill(-1); for (let v = 0; v < np; v++) { if (NN[v * 3 + 2] < 0.1) continue; const i = Math.round((XA[v * 3] - x0) / q), j = Math.round((XA[v * 3 + 1] - y0) / q); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (i + a >= 0 && i + a < nx && j + b >= 0 && j + b < ny) { const e = (i + a) * ny + j + b; if (XA[v * 3 + 2] > Z[e]) Z[e] = XA[v * 3 + 2]; } }
      return o._map = (x, y) => { const u = (x - x0) / q, w = (y - y0) / q, i = fl(u), j = fl(w); if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return -1; const a = Z[i * ny + j], b = Z[(i + 1) * ny + j], c = Z[i * ny + j + 1], d = Z[(i + 1) * ny + j + 1]; return Math.min(a, b, c, d) < 0 ? Math.max(a, b, c, d) : lerp(lerp(a, b, u - i), lerp(c, d, u - i), w - j); }; },
    // the front of his clothes at x, y: the nearest of them to whoever's looking, `rad` round (null: nothing there)
    front(x, y, rad) { let z = -Infinity; const a = Math.ceil(rad / BOX); for (let c = gz * BOX; c < z1 + BOX * a; c += BOX * (2 * a + 1)) each(x, y, c, a, (v) => { const dx = XA[v * 3] - x, dy = XA[v * 3 + 1] - y; if (dx * dx + dy * dy < rad * rad) z = Math.max(z, XA[v * 3 + 2]); }); return z > -Infinity ? z : null; },
    // what moves the clothes round p: [[bone, share], ...], the biggest `top`
    by(p, top) { for (let n = 2; n < 6; n++) { const w = new Map(), R = n * BOX; each(p.x, p.y, p.z, n, (v) => { const e = 1 - Math.hypot(XA[v * 3] - p.x, XA[v * 3 + 1] - p.y, XA[v * 3 + 2] - p.z) / R; if (e <= 0) return; v = V[v]; for (let c = 0; c < 4; c++) { const q = SW.getComponent(v, c); if (q > 0) { const b = SI.getComponent(v, c); w.set(b, (w.get(b) || 0) + q * e); } } });
      if (w.size) { const L = [...w].sort((a, b) => b[1] - a[1]).slice(0, top), t = L.reduce((a, b) => a + b[1], 0); return L.map(([b, q]) => [b, q / t]); } } return [[r.list.indexOf(r.parts.chest), 1]]; } };
  NEAR.set(body, o); return o;
}
// made beforehand a piece at a time, so nobody feels it: true once what cloth lies on is ready (or it's wanted now)
function laidOut(em, r) { const b = em.warm && bodyKey(r); if (!b) return true; if (!NEAR.has(b)) { near(r); return false; } if (!COLLARS.has(b)) { collar(r); return false; } return true; }
const frontAt = (r, x, y, rad) => near(r).front(x, y, rad) ?? K.surface(r, x, y, rad).p.z;
// a point of his clothes (bind pose) where they are now, the way they're moved there (out: a new place, in the world)
const _bv = new THREE.Vector3(), _bs = new THREE.Vector3();
// (the skin's own small bones (rig.js) are worked out as he's drawn: asked for first (skinNow), then read as [turn | place] in his group)
function skinNow(r) { const k = r.rig && r.rig.skin; if (k && k.dirty) r.mesh.skeleton.update(); r.group.updateWorldMatrix(true, false); }
function moved(r, v, by) {
  const K = r.rig && r.rig.skin, ND = K ? r.bones.length - K.K : r.bones.length, inv = r.mesh.skeleton.boneInverses; _bs.set(0, 0, 0);
  for (const [b, w] of by) { if (b < ND) { const B = r.bones[b], c = r.rig.centre[b]; _bs.addScaledVector(_bv.copy(v).sub(c).applyQuaternion(B.quaternion).add(B.position), w); continue; }
    const L = K.local, o = (b - ND) * 12, e = inv[b].elements, x = v.x + e[12], y = v.y + e[13], z = v.z + e[14]; _bs.x += w * (L[o] * x + L[o + 3] * y + L[o + 6] * z + L[o + 9]); _bs.y += w * (L[o + 1] * x + L[o + 4] * y + L[o + 7] * z + L[o + 10]); _bs.z += w * (L[o + 2] * x + L[o + 5] * y + L[o + 8] * z + L[o + 11]); }
  return v.copy(_bs).applyMatrix4(r.group.matrixWorld); }
// bumps in a sheet of offsets (nu by nv) rounded over: never less than each was
function ease2(D, nu, nv, n = 3) { for (let it = 0; it < n; it++) { const o = D.slice(); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { let t = 0, c = 0, m = -1; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= nu || y >= nv) continue; const q = o[x * nv + y]; t += q; c++; m = Math.max(m, q); } D[i * nv + j] = Math.max(o[i * nv + j], (t / c) * 0.6 + m * 0.4 * (it ? 0 : 1) + (it ? t / c * 0.4 : 0)); } } return D; }
// a sheet f(u, v, out) (bind pose) laid clear of him along n(u, v, out), and moved by the clothes under it
function sheet(r, nu, nv, f, nor, gap, far) {
  const N = near(r), pos = [], ns = [], D = new Float64Array((nu + 1) * (nv + 1)), uv = [], idx = [], si = [], sw = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const p = f(i / nu, j / nv, new THREE.Vector3()), n = nor(i / nu, j / nv, new THREE.Vector3()).normalize(); pos.push(p); ns.push(n); D[i * (nv + 1) + j] = N.clear(p, n, typeof gap === 'function' ? gap(i / nu, j / nv) : gap, typeof far === 'function' ? far(i / nu, j / nv) : far); uv.push(i / nu, 1 - j / nv); if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
  ease2(D, nu + 1, nv + 1); pos.forEach((p, i) => { const L = N.by(p, 4); p.addScaledVector(ns[i], D[i]); for (let c = 0; c < 4; c++) { si.push(L[c] ? L[c][0] : 0); sw.push(L[c] ? L[c][1] : 0); } });
  return skinned(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos.flatMap(p => [p.x, p.y, p.z]), 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(idx), si, sw);
}
function skinned(g, si, sw) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); if (!g.attributes.normal) g.computeVertexNormals(); return g; }
// (put on: bound to his own bones, as his clothes are)
function putOn(em, G) { const r = em.c.rag; if (G.parent === r.group) return; r.group.add(G); G.traverse(o => { if (o.isSkinnedMesh) { o.bind(r.mesh.skeleton, r.mesh.bindMatrix); o.frustumCulled = false; } }); em.onStop(() => G.removeFromParent()); }

// ---- a strip of cloth: n lengths along, its two sides (each its own picture), a fringe at each end
function mergeFlat(list) { let n = 0; for (const g of list) n += g.index.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of list) { const A = g.attributes.position, B = g.attributes.normal, I = g.index; for (let i = 0; i < I.count; i++, o++) { const j = I.getX(i); pos.set([A.getX(j), A.getY(j), A.getZ(j)], o * 3); nor.set([B.getX(j), B.getY(j), B.getZ(j)], o * 3); } g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g; }
const fringe = (key, w, len, odd) => K.geo(key + odd, () => { const L = []; for (let i = odd; i < 13; i += 2) { const b = new THREE.CylinderGeometry(0.003, 0.0024, len * (0.9 + 0.07 * ((i * 5) % 3)), 5); b.translate((i / 12 - 0.5) * (w - 0.01), -len / 2, 0); L.push(b); } return mergeFlat(L); });
const SM = 5;      // (points across it)
function strip(name, n, front, back, fr) {
  const g = new THREE.Group(); g.name = name; const pos = new Float32Array((n + 1) * SM * 3), uv = new Float32Array((n + 1) * SM * 2), idx = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j < SM; j++) { uv.set([i / n, j / (SM - 1)], (i * SM + j) * 2); if (i < n && j < SM - 1) { const a = i * SM + j, b = a + SM; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const a = new THREE.Mesh(geo, K.mat.std(0xffffff, { rough: 0.95, map: front })), b = new THREE.Mesh(geo, K.mat.std(0xffffff, { rough: 0.95, map: back, side: THREE.BackSide })); a.frustumCulled = b.frustumCulled = false; g.add(a, b);
  g.userData.ends = [0, 1].map(() => { const e = new THREE.Group(); e.add(new THREE.Mesh(fringe(name + 'fr', fr.w, fr.len, 0), K.mat.std(fr.a, { rough: 0.95 })), new THREE.Mesh(fringe(name + 'fr', fr.w, fr.len, 1), K.mat.std(fr.b, { rough: 0.95 }))); g.add(e); return e; });
  g.userData.geo = geo; g.userData.w = fr.w; return g;
}
// laid along the points C, its face the way N points at each, W(i) wide there (metres). The outside (the front picture) is on N's side.
// O: how far each point across it (SM a length) is lifted along N, over whatever's under it;
// E: where each is from the middle instead, by EW (0..1 a length)
const _sT = new THREE.Vector3(), _sW = new THREE.Vector3(), _sN = new THREE.Vector3(), _sm = new THREE.Matrix4();
// (turned end for end and top to bottom: its words the right way up from behind as it hangs round his neck, and from in front once it's wound)
function turnWords(sc, on) { if (!!sc.userData.turned === on) return; sc.userData.turned = on; const U = sc.userData.geo.attributes.uv; for (let i = 0; i < U.array.length; i++) U.array[i] = 1 - U.array[i]; U.needsUpdate = true; }
function layStrip(sc, C, N, W, kH, O = null, E = null, EW = null) {
  const n = C.length - 1, P = sc.userData.geo.attributes.position;
  for (let i = 0; i <= n; i++) { _sT.subVectors(C[Math.min(n, i + 1)], C[Math.max(0, i - 1)]).normalize(); _sW.crossVectors(N[i], _sT); if (_sW.lengthSq() < 1e-6) _sW.set(0, 1, 0); _sW.normalize(); const w = W(i) / 2;
    let lift = 0; for (let j = 0; j < SM; j++) { const q = w * (j / (SM - 1) * 2 - 1), h = O ? O[i * SM + j] : 0; lift += h / SM; const e = E ? EW[i] : 0, o = (i * SM + j) * 3, x = _sW.x * q + N[i].x * h, y = _sW.y * q + N[i].y * h, z = _sW.z * q + N[i].z * h; if (e > 0) P.setXYZ(i * SM + j, C[i].x + lerp(x, E[o], e), C[i].y + lerp(y, E[o + 1], e), C[i].z + lerp(z, E[o + 2], e)); else P.setXYZ(i * SM + j, C[i].x + x, C[i].y + y, C[i].z + z); }
    if (i === 0 || i === n) { const e = sc.userData.ends[i ? 1 : 0], up = _sT.multiplyScalar(i ? -1 : 1), x = _sW; _sN.crossVectors(x, up); e.position.copy(C[i]).addScaledVector(N[i], lift); e.quaternion.setFromRotationMatrix(_sm.makeBasis(x, up, _sN)); e.scale.set(kH * Math.min(1, w * 2 / (sc.userData.w * kH)), kH, kH); } }
  P.needsUpdate = true; sc.userData.geo.computeVertexNormals(); sc.userData.geo.computeBoundingSphere();
}

// ======================================================================= UP THE REDS
// (5.0s, the length and the beat of Connor's, so the two go together) his Liverpool scarf's round his neck. He whips it off
// and swings it round over his head, hopping on the beat, faster and faster, and it gets away from him and winds itself
// round his own face. He feels about for the light switch, pulls it down, and he's as pleased as if he'd meant it.
// The scarf's one length of cloth all the way through (SCL long, never stretched): off his neck it slides round behind him after
// the hand; let fly, it goes round his head a turn at a time from the hand's end, the rest still flying
const SCL = 1.44, SCW = 0.17, SN = 64;
function redsTex(back) {
  const t = K.tex('joe_scarf' + (back ? 'B' : 'F'), 1024, 128, (g, w, h) => { const RED = '#c8102e', CREAM = '#f4efe2', a = back ? CREAM : RED, b = back ? RED : CREAM;
    g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (const x of [34, 66, 98]) { g.fillRect(x, 0, 14, h); g.fillRect(w - x - 14, 0, 14, h); }
    g.font = '900 78px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    // (the back's drawn top to bottom the other way: it's the same cloth seen from behind, and its words read right, the right way up as it flies round his head)
    g.save(); if (back) { g.translate(0, h); g.scale(1, -1); } g.fillText(back ? 'UP THE REDS' : 'LIVERPOOL', w / 2, h / 2 + 5, 700); g.restore();
    // (knitted: rows of little Vs)
    g.lineWidth = 1; for (let y = 0; y < h; y += 4) { g.strokeStyle = 'rgba(0,0,0,0.13)'; g.beginPath(); for (let x = 0; x < w; x += 6) { g.moveTo(x, y); g.lineTo(x + 3, y + 3); g.lineTo(x + 6, y); } g.stroke(); } });
  return t;
}
export const redsScarf = () => strip('joescarf', SN, redsTex(false), redsTex(true), { w: SCW, len: 0.07, a: 0xc8102e, b: 0xf4efe2 });
const pts = (n) => Array.from({ length: n + 1 }, () => new THREE.Vector3());
const _A = pts(SN), _AN = pts(SN), _BB = pts(SN), _BN = pts(SN), _CC = pts(SN), _CN = pts(SN), _C = pts(SN), _N = pts(SN), _da = new THREE.Vector3(), _db = new THREE.Vector3(), _EA = new Float64Array((SN + 1) * SM * 3), _EW = new Float64Array(SN + 1), _O = new Float64Array((SN + 1) * SM), _push = new Float64Array(SN + 1), _on = new Float64Array(SM * 3);
// the way it hangs round his neck (bind pose, on his chest): up from one end on his right, round the back, down his left
const NECKS = new WeakMap();
const wideA = (s, hang, L, k) => (hang -= 0.07 * k, lerp(0.15, 0.075, ss(clamp01((s - hang + 0.16 * k) / (0.14 * k))) * (1 - ss(clamp01((s - (L - hang) + 0.02 * k) / (0.14 * k))))));      // (how wide it is as it hangs, s along it)
function neckPath(r) {
  const body = bodyKey(r); if (!body) return null; let o = NECKS.get(body); if (o) return o;
  const k = r.height / 1.68, co = collar(r), p = [], n = [], a0 = 72 * RAD, L = SCL * k;
  for (let a = -a0; a >= -2 * Math.PI + a0 - 1e-6; a -= (2 * Math.PI - 2 * a0) / 40) { const q = co.on(a, new THREE.Vector3()), m = co.nor(a, new THREE.Vector3()); p.push(q.addScaledVector(m, near(r).clear(q, m, 0.004 * k))); n.push(m); }
  let round = 0; for (let i = 1; i < p.length; i++) round += p[i].distanceTo(p[i - 1]); const hang = (L - round) / 2;
  const down = (from, sx) => { const P = [], M = []; let z = from.z, py = from.y, px = from.x, len = 0; const st = 0.02 * k; let last = from.clone();
    while (len < hang + 0.03) { py -= st; px += (sx * 0.085 * k - px) * 0.18; const s = frontAt(r, px, py, 0.045 * k); z += (Math.max(s + 0.012 * k, z - 0.012 * k) - z) * 0.6; const q = new THREE.Vector3(px, py, z); len += q.distanceTo(last); last = q; P.push(q); M.push(new THREE.Vector3(sx * 0.12, 0.15, 1).normalize()); } return [P, M]; };
  const [rp, rn] = down(p[0], -1), [lp, ln] = down(p[p.length - 1], 1); p.unshift(...rp.reverse()); n.unshift(...rn.reverse()); p.push(...lp); n.push(...ln);
  // (off his shoulders and down his chest in one easy line: let settle on him as one length, and it faces the way his clothes do there)
  { const M = near(r).settle(p, 0.008 * k, { c: r.parts.head.def.a, drop: 0.0003 * k, draw: 0, ends: true, turns: 45 }); n.forEach((m, i) => m.addScaledVector(M[i], 1.2).normalize()); for (let it = 0; it < 8; it++) { const B = n.map(m => m.clone()); for (let i = 1; i < n.length - 1; i++) n[i].add(B[i - 1]).add(B[i + 1]).normalize(); } }
  const u = [0]; for (let i = 1; i < p.length; i++) u.push(u[i - 1] + p[i].distanceTo(p[i - 1])); const at0 = rp.length, off = u[at0] - hang;
  // (how far each bit of it's lifted to lie on his jacket, and what of his jacket it moves with)
  const S = near(r), T = new THREE.Vector3(), X = new THREE.Vector3(), lift = (Q, M, w, loop) => { const n = Q.length, D = new Float64Array(n * SM); for (let i = 0; i < n; i++) { T.subVectors(Q[loop ? (i + 1) % n : Math.min(n - 1, i + 1)], Q[loop ? (i + n - 1) % n : Math.max(0, i - 1)]); X.crossVectors(M[i], T).normalize(); for (let j = 0; j < SM; j++) D[i * SM + j] = S.rest(new THREE.Vector3().copy(Q[i]).addScaledVector(X, w(i) * (j / (SM - 1) - 0.5)), M[i], (Q === p && (i < at0 || i > n - lp.length) ? 0.018 : 0.012) * k, 0.02 * k); } return ease2(D, n, SM, 5); };
  // (each point across it on its own, moved by the bit of jacket it's lying on: W, this frame, in the world; onAt: its middle at s, E: the rest from there)
  const nr = p.length, uw = u.map(q => wideA(q - off, hang, L, k) * k), up = lift(p, n, (i) => uw[i]), bp = [], by = [], W = new Float64Array(nr * SM * 3), _w = new THREE.Vector3();
  for (let i = 0; i < nr; i++) { T.subVectors(p[Math.min(nr - 1, i + 1)], p[Math.max(0, i - 1)]); X.crossVectors(n[i], T).normalize(); for (let j = 0; j < SM; j++) { const q = p[i].clone().addScaledVector(X, uw[i] * (j / (SM - 1) - 0.5)).addScaledVector(n[i], up[i * SM + j]); bp.push(q); by.push(S.by(q, 4)); } }
  const put = (ps, bs, W) => { skinNow(r); for (let i = 0; i < ps.length; i++) { moved(r, _w.copy(ps[i]), bs[i]); W[i * 3] = _w.x; W[i * 3 + 1] = _w.y; W[i * 3 + 2] = _w.z; } }, now = () => put(bp, by, W), nowRing = () => put(rp3, rby, RW);
  const RN2 = 48, rP = [], rM = []; for (let i = 0; i < RN2; i++) { const a = i / RN2 * 2 * Math.PI; const q = co.on(a, new THREE.Vector3()), m = co.nor(a, new THREE.Vector3()); rP.push(q.addScaledVector(m, S.clear(q, m, 0.004 * k))); rM.push(m); }
  const rUp = lift(rP, rM, () => 0.1 * k, true), rp3 = [], rby = [], RW = new Float64Array(RN2 * SM * 3); for (let i = 0; i < RN2; i++) { T.subVectors(rP[(i + 1) % RN2], rP[(i + RN2 - 1) % RN2]); X.crossVectors(rM[i], T).normalize(); for (let j = 0; j < SM; j++) { const q = rP[i].clone().addScaledVector(X, 0.1 * k * (j / (SM - 1) - 0.5)).addScaledVector(rM[i], rUp[i * SM + j]); rp3.push(q); rby.push(S.by(q, 4)); } }
  const find = (s) => { s += off; let i = 0; while (i < u.length - 2 && u[i + 1] < s) i++; return [i, clamp01((s - u[i]) / (u[i + 1] - u[i]))]; };
  // (cloth, not rubber: never wider than it is)
  const tight = (E, o, w) => { for (const d of [-1, 1]) { let px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0; for (let j = (SM >> 1) + d; j >= 0 && j < SM; j += d) { const a = o + j * 3, x = E[a] - px, y = E[a + 1] - py, z = E[a + 2] - pz, l = Math.hypot(x, y, z) || 1, m = Math.min(1, w / (SM - 1) / l); px = E[a]; py = E[a + 1]; pz = E[a + 2]; E[a] = qx += x * m; E[a + 1] = qy += y * m; E[a + 2] = qz += z * m; } } };
  const onAt = (s, v, E, o) => { const [i, q] = find(s), a = i * SM * 3, m = (SM >> 1) * 3, g = (c) => lerp(W[a + c], W[a + SM * 3 + c], q); v.set(g(m), g(m + 1), g(m + 2)); if (E) { for (let j = 0; j < SM * 3; j++) E[o + j] = g(j) - v.getComponent(j % 3); tight(E, o, lerp(uw[i], uw[i + 1], q)); } return v; };
  const onRing = (a, v, E, o) => { const [i, j, q] = ringI(a), m = (SM >> 1) * 3, g = (c) => lerp(RW[i * SM * 3 + c], RW[j * SM * 3 + c], q); v.set(g(m), g(m + 1), g(m + 2)); for (let c = 0; c < SM * 3; c++) E[o + c] = g(c) - v.getComponent(c % 3); tight(E, o, 0.1 * k); return v; };      // (the same, a round his neck: after nowRing)
  const ringI = (a) => { const x = ((a / (2 * Math.PI) * RN2) % RN2 + RN2) % RN2, i = Math.floor(x) % RN2; return [i, (i + 1) % RN2, x - Math.floor(x)]; }, rR = (a) => { const [i, j] = ringI(a); return rP[i].distanceTo(rP[j]) * RN2 / (2 * Math.PI); };      // (how far on for each radian round, there)
  const get = (s, out, no) => { s += off; let i = 0; while (i < u.length - 2 && u[i + 1] < s) i++; const q = clamp01((s - u[i]) / (u[i + 1] - u[i])); out.lerpVectors(p[i], p[i + 1], q); no.lerpVectors(n[i], n[i + 1], q).normalize(); return out; };
  o = { get, now, nowRing, onAt, onRing, rR, hang, L, co }; NECKS.set(body, o); return o;
}
const GRIP = { ...KC.CURL.rod, thumb: 1, index: 1, middle: 1, ring: 1, pinky: 1 };      // (the end of it gathered in his fist, his thumb over his fingers)
const T_GRAB = 0.42, T_UP = 0.95, T_FACE = 2.95, T_WIND = 3.06, T_WOUND = 3.42, T_PULL = 4.02;
export function reds(em, t) {
  if (!laidOut(em, em.c.rag)) return { hand: { L: 'palm', R: KC.CURL.rod } };
  const r = em.c.rag, P = r.pose, kH = em.kH, sc = em.prop('scarf', redsScarf), HN = { along: {}, back: {} }, NP = neckPath(r);
  if (em.warm || !NP) return { hand: { L: 'palm', R: KC.CURL.rod } };
  const tight = plan(em, 'reds', (room, x, z, yaw, fy, k) => anyHit(room, x - Math.cos(yaw) * 0.25, z + Math.sin(yaw) * 0.25, 0, 1.15 * k, 1.15 * k, fy + 1.6, fy + 2.0) ? 1 : 0);
  // ---- the beats
  const fling = ramp(t, T_GRAB, T_UP), swing = bump(t, 0.8, 1.05, 2.75, 3.0), blind = bump(t, T_WIND + 0.12, T_WOUND, T_PULL, T_PULL + 0.16), pull = ramp(t, T_PULL, T_PULL + 0.26), win = ramp(t, T_PULL + 0.04, T_PULL + 0.5) * (1 - ramp(t, 4.72, 4.98));
  const beat = 1 / 1.1 / 2, bt = (t - 1.02) / beat, hopping = bt > 0 && bt < 4 ? bt % 1 : 0, hop = hopping > 0.24 ? 4 * 0.07 * ((hopping - 0.24) / 0.76) * (1 - (hopping - 0.24) / 0.76) : 0, dip = bt > 0 && bt < 4.24 ? Math.sin(Math.PI * clamp01((bt % 1) / 0.24)) : 0;
  const cheer = t > T_PULL + 0.2 && t < 4.75 ? Math.max(0, Math.sin((t - T_PULL - 0.2) * 14)) : 0, stag = blind * Math.sin((t - T_WIND) * 7);
  // ---- his body: bounces on the beat, thrown back as it wraps round him, swaying about blind, up on his toes at the end
  const jolt = bump(t, T_WIND + 0.1, T_WIND + 0.24, T_WIND + 0.3, T_WIND + 0.6);
  tip(P.pelvis, 0.04 * dip - 0.03 * win, 0, 0.05 * stag); tip(P.chest, 0.1 * bump(t, 0.12, 0.35, 0.45, 0.7) + 0.06 * dip - 0.05 * swing - 0.14 * jolt + 0.08 * blind - 0.1 * win, -0.16 * fling * swing + 0.22 * stag, 0.07 * swing * Math.sin(bt * Math.PI));
  tip(P.head, 0.28 * bump(t, 0.1, 0.3, 0.45, 0.65) - 0.1 * swing - 0.12 * jolt + 0.1 * blind + 0.05 * win, 0.4 * blind * Math.sin((t - T_WOUND) * 11) * (1 - ramp(t, 3.75, 3.95)), 0.1 * stag);
  const bob = stand(em, 0.02 + 0.055 * dip + 0.05 * jolt + 0.03 * blind + 0.02 * bump(t, 0.1, 0.3, 0.4, 0.6), hop, { heel: hop > 0 ? Math.min(0.5, hop * 9) : 0.18 * cheer });
  // ---- his right hand: takes the end of it on his chest, off and up round over his head, down as it gets away from him, then
  // pulls it down off his face
  solve(em, 0, bob); const e0 = at('chest', NP.get(0.02 * kH, _v, _v2), new THREE.Vector3()), th = t < T_UP ? 0 : 13.6 * (t - T_UP) + 1.4 * Math.max(0, t - 2.3) ** 2 * 4, cx = Math.sin(th - 0.6) * 0.045, cz = Math.cos(th - 0.6) * 0.045;
  const p1 = spot(em, -0.46, 1.36, 0.34), p2 = spot(em, -0.2 + cx * swing, 1.79, 0.06 + cz * swing), p3 = spot(em, -0.3, 1.46, 0.3), p4 = spot(em, -0.15, 1.17, 0.3); p2.y += bob * 0.9; p1.y += bob;
  const hp = e0.clone(); { const f = clamp01((t - T_GRAB) / (T_UP - T_GRAB)), u = ss(f); if (f > 0) { const q1 = e0.clone().lerp(p1, u), q2 = p1.clone().lerp(p2, u); hp.copy(q1.lerp(q2, u)); } } hp.lerp(p3, ramp(t, T_FACE - 0.18, T_WIND + 0.06)).lerp(p4, pull);
  const upR = fling * (1 - ramp(t, T_FACE - 0.18, T_WIND)), reachR = ramp(t, 0.12, T_GRAB - 0.02), al = [lerp(0.45, 0.1, upR), lerp(0.15, 1, upR), lerp(0.75, 0.15, upR)], bk = [lerp(-0.6, -0.5, upR), lerp(0.3, 0.1, upR), lerp(0.55, -0.85, upR)];
  em.standArms('R', -1, [0.2, -1, 0.06], [0.1, -0.9, 0.4]); { const from = KC.fk(em, 'lArmR', anatomy(r).hands.R.wrist, 0, bob, new THREE.Vector3()); fistTo(em, 'R', HN, from.lerp(hp, reachR), al, bk, poleOf(em, 'R', lerp(0.8, -0.1, upR), 0.35), bob); }
  // his left: punching along, then feeling about in front of him, then up in the air
  { let u = [0.24, -1, 0.05], l = [0.14, -0.9, 0.42]; const mx = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), pmp = swing * (0.5 - 0.5 * Math.cos(bt * Math.PI * 2)), g1 = Math.sin((t - T_WIND) * 9), g2 = Math.cos((t - T_WIND) * 6.3);
    u = mx(u, [0.55, -0.55 + 0.3 * pmp, 0.35], swing); l = mx(l, [0.1, 0.75 + 0.3 * pmp, 0.5], swing); u = mx(u, [0.45 + 0.22 * g2, -0.32 + 0.1 * g1, 0.85], blind); l = mx(l, [0.22 + 0.45 * g2, 0.1 + 0.32 * g1, 1], blind); u = mx(u, [0.62, 0.55 + 0.3 * cheer, 0.18], win); l = mx(l, [0.12, 1, 0.12], win); em.standArms('L', 1, u, l); rollTo(em, 'L', mx(mx([-0.9, 0.1, 0.35], [-0.5, 0.1, 0.85], Math.max(swing, win)), [-0.2, -0.95, 0.45], blind)); }
  // ---- the scarf, once he's moved
  KC.late(em, () => { if (!sc.parent) return; const L = NP.L, ds = L / SN, f = inHand(em, 'R', FIST, _da).clone(), cB = r.parts.chest.body, cq = new THREE.Quaternion(cB.quaternion.x, cB.quaternion.y, cB.quaternion.z, cB.quaternion.w);
    const hB = r.parts.head.body, hD = r.parts.head.def, hq = new THREE.Quaternion(hB.quaternion.x, hB.quaternion.y, hB.quaternion.z, hB.quaternion.w), hpos = new THREE.Vector3(hB.position.x, hB.position.y, hB.position.z), onHead = (v) => v.sub(hD.center).applyQuaternion(hq).add(hpos);
    const kA = 1 - ramp(t, T_UP - 0.14, T_UP + 0.06), kC = ramp(t, T_WIND - 0.04, T_WIND + 0.08), kB = (1 - kA) * (1 - kC), held = ramp(t, T_GRAB - 0.06, T_GRAB + 0.01);
    // round his neck: from the hand straight to where it comes off his collar, the rest of it still where it lay, sliding round after
    if (kA > 0) { NP.now(); const c0 = NP.onAt(NP.hang, new THREE.Vector3()), d = Math.max(NP.hang, f.distanceTo(c0) * held), loose = ramp(t, T_GRAB, T_GRAB + 0.14), ch = Math.max(0.02, f.distanceTo(c0)), sag = ch * Math.sqrt(0.375 * Math.max(0, d / ch - 1));
      for (let i = 0; i <= SN; i++) { const s = i * ds, u = NP.hang + (s - d); const uu = Math.min(L, Math.max(0, u)); NP.get(uu, _A[i], _AN[i]); NP.onAt(uu, _A[i], _EA, i * SM * 3); _EW[i] = kA; _AN[i].applyQuaternion(cq); if (u > L) _A[i].addScaledVector(_v3.set(0, -1, 0), u - L);
        if (s < d && loose > 0) { _db.copy(f).lerp(c0, s / d); _db.addScaledVector(D3(r.yaw, 0, -0.55, 0.83, _v3), (sag + 0.07 * kH * (1 - fling)) * 4 * (s / d) * (1 - s / d)); _A[i].lerp(_db, loose); _AN[i].lerp(D3(r.yaw, -0.6, 0.5, 0.6, _v3), loose).normalize(); _EW[i] *= (1 - loose * (1 - ss(clamp01((s - d) / (0.08 * kH) + 1)))) * (1 - held * (1 - ss(s / (0.13 * kH)))); } } }
    // flying round over his head: the far end trailing behind the near one
    if (kB > 0) { _BB[0].copy(f); const lag = tight ? 3.4 : 1.25; for (let i = 0; i <= SN; i++) { const u = i / SN, a = r.yaw + th - lag * Math.pow(u, 1.2) - 0.5, wv = 0.05 * Math.sin(th * 1.5 - u * 7); if (i) _BB[i].copy(_BB[i - 1]).addScaledVector(_db.set(Math.sin(a), 0.03 + wv, Math.cos(a)).normalize(), ds); const tw = 0.7 * Math.sin(th * 0.8 - u * 6); _BN[i].set(Math.cos(a) * Math.cos(tw), Math.sin(tw), -Math.sin(a) * Math.cos(tw)); } }
    // round his face (k 0) or, pulled down, his neck (1): on from the hand, a turn at a time; what's not wound yet flies on straight
    if (kC > 0) { const eye = hD.center.y - 0.012 * kH, hR = ringAt(r, eye - 0.05 * kH, eye + 0.05 * kH, 0.2 * kH), k = pull, a0 = lerp(-0.75, -0.55, k);
      const Q = (a, out, no, E = _on, o = 0) => { const tn = (a - a0) / (2 * Math.PI), R1 = hR.at(a) + (0.007 + 0.009 * tn) * kH; out.set(hR.cx + Math.sin(a) * R1, eye - 0.018 * kH * tn + 0.01 * kH * Math.sin(a * 2.3), hR.cz + Math.cos(a) * R1); onHead(out);
        NP.co.nor(a, no); NP.onRing(a, _v3, E, o); _db.copy(no).applyQuaternion(cq); _v3.addScaledVector(_db, 0.019 * kH * tn); out.lerp(_v3, k); no.lerp(_v3.set(Math.sin(a), 0, Math.cos(a)), 1 - k).normalize().applyQuaternion(hq); return out; };
      if (k > 0) NP.nowRing(); const c0 = Q(a0, _v, _v2).clone(), _on0 = _on.slice(), n0 = _v2.clone(), d = f.distanceTo(c0), full = Math.max(0, L - d - 0.24 * kH), wound = full * clamp01((t - T_WIND) / (T_WOUND - T_WIND)) ** 1.2, limp = ramp(t, T_WOUND - 0.05, T_WOUND + 0.3); let a = a0, s1 = 0; const tan = new THREE.Vector3();
      for (let i = 0; i <= SN; i++) { const s = i * ds; if (s <= d) { _CC[i].copy(f).lerp(c0, s / d).addScaledVector(D3(r.yaw, 0, 0.1, 1, _v3), 0.36 * kH * k * (s / d) * (1 - s / d)); _CN[i].copy(n0); for (let j = 0; j < SM * 3; j++) _EA[i * SM * 3 + j] = _on0[j]; _EW[i] = k * ss(clamp01((s - d) / (0.08 * kH) + 1)); continue; }
        if (s - d <= wound) { const need = s - d - s1, step = need / Math.max(0.05, lerp(hR.at(a), NP.rR(a), k) + 0.012 * kH * (1 - k)); a += step; s1 += need; Q(a, _CC[i], _CN[i], _EA, i * SM * 3); _EW[i] = k; tan.subVectors(Q(a + 0.05, _v, _v2), _CC[i]).normalize(); }
        else { const b = _CC[i - 1], left = clamp01((s - d - wound) / (0.12 * kH)); _db.copy(tan).lerp(D3(r.yaw, 0, -1, 0.42 * (1 - k), _v3).addScaledVector(_CN[i - 1], lerp(0.12, 0.22, k)), limp * left).normalize(); _CC[i].copy(b).addScaledVector(_db, ds); _CN[i].copy(_CN[i - 1]); for (let j = 0; j < SM * 3; j++) _EA[i * SM * 3 + j] = _EA[(i - 1) * SM * 3 + j]; _EW[i] = k * (1 - ss(left)); } } }
    // (from one to the next by the way each length of it points, so it's never longer or shorter than it is)
    _C[0].copy(_A[0]).lerp(f, held); for (let i = 0; i <= SN; i++) { const j = Math.max(1, i); _db.set(0, 0, 0); _N[i].set(0, 0, 0); for (const [w, Ps, Ns] of [[kA, _A, _AN], [kB, _BB, _BN], [kC, _CC, _CN]]) if (w > 0) { _db.addScaledVector(_da.subVectors(Ps[j], Ps[j - 1]).normalize(), w); _N[i].addScaledVector(Ns[i], w); } if (i) _C[i].copy(_C[i - 1]).addScaledVector(_db.normalize(), ds); _C[i].lerp(_da.copy(_A[i]).lerp(f, i ? 0 : held), kA); if (kC > 0) _C[i].lerp(_CC[i], pull * kC); if (_N[i].lengthSq() < 1e-6) _N[i].set(0, 1, 0); _N[i].normalize(); }
    const wide = (i) => { const s = i * ds, u = i / SN, A = wideA(s, NP.hang, L, kH), B = 0.12, C = lerp(0.15, 0.09, pull); return kH * lerp(lerp(0.034, 1, 1 - held) || 0.034, kA * A + kB * B + kC * C, held > 0.5 ? ss(s / (0.13 * kH)) : 1) * (u >= 0 ? 1 : 0); };
    _O.fill(0.05 * kH * ss(clamp01(kA * (1 - kA) * 16))); turnWords(sc, t < T_UP); 
    // (and wherever it hangs down his front it's on his coat, a centimetre clear of it)
    const lay = () => layStrip(sc, _C, _N, wide, kH, _O, kA > 0 || (kC > 0 && pull > 0) ? _EA : null, _EW); lay();
    if (t < T_UP || t > T_WIND) { const cD = r.parts.chest.def, cp = cB.position, iq = cq.clone().invert(), F = near(r).map(), Q = sc.userData.geo.attributes.position; let any = 0;
      for (let i = 0; i <= SN; i++) { let most = 0; for (let j = 0; j < SM; j++) { const e = i * SM + j; _da.set(Q.getX(e) - cp.x, Q.getY(e) - cp.y, Q.getZ(e) - cp.z).applyQuaternion(iq).add(cD.center); const z = F(_da.x, _da.y); if (z <= 0) continue; const d = z + 0.011 * kH - _da.z; most = Math.max(most, d * (1 - ss(clamp01((d / kH - 0.11) / 0.07)))); } _push[i] = most *= 1 - clamp01(_EW[i]); any = Math.max(any, most); }      // (what's laid round his neck is where it should be already)
      // (the lengths next to it come out with it: no kinks)
      if (any > 0) { for (let q = 0; q < 4; q++) { let was = _push[0]; for (let i = 1; i < SN; i++) { const me = _push[i]; _push[i] = Math.max(me, (was + me + _push[i + 1]) / 3); was = me; } } _push[SN] = Math.max(_push[SN], _push[SN - 1]); _da.set(0, 0, 1).applyQuaternion(cq); for (let i = 0; i <= SN; i++) _C[i].addScaledVector(_da, _push[i] * (held > 0.5 ? ss(clamp01(i * ds / (0.12 * kH))) : 1)); lay(); } } });
  // ---- his face, what he says
  const say = (a, d) => (t > a && t < a + d ? 0.35 + 0.4 * Math.abs(Math.sin((t - a) * 12)) : 0);
  K.face(em, { jaw: Math.max(say(0.98, 0.7), say(3.5, 0.45), say(T_PULL + 0.24, 0.6), 0.5 * jolt), brow: 0.3 + 0.4 * swing + 0.4 * win, smile: Math.max(0.7 * swing, 0.95 * win), blink: 0.5 * blind, surprise: 0.7 * jolt });
  em.at(t, T_GRAB, 'z', () => em.say('', null, 'rustle')); em.at(t, 0.98, 'a', () => em.say('UP THE REDS!', null, 'cheer')); for (let i = 0; i < 5; i++) em.at(t, 1.0 + i * beat, 'w' + i, () => em.say('', null, 'whoosh'));
  em.at(t, T_WOUND - 0.12, 'b', () => em.say('*FWAP*', null, 'slap')); em.at(t, 3.56, 'c', () => em.say('WHO TURNED THE LIGHTS OFF?')); em.at(t, T_PULL + 0.24, 'd', () => em.say('GET IN!', null, 'crowd_laugh'));
  return { hand: { L: blind > 0.4 ? 'open' : 'fist', R: reachR > 0.5 ? GRIP : 'palm' }, along: HN.along, back: HN.back, bob };
}

// ======================================================================= SCOUT'S HONOUR
// (7.2s) neckerchief and woggle on, a proper three-finger salute; then the knot every Scout knows. Out comes the rope, over, under,
// round and pulled tight: REEF KNOT. It's a lovely one, only his wrists are both in it. He tugs at it, has a think, and
// salutes again: with both hands, as they only go together now
const flat = (c) => K.mat.std(c, { rough: 0.9, side: THREE.DoubleSide });
// the neckerchief, cut to his own collar and chest (bind pose): rolled round his neck, through the woggle, its two ends
// down his front and the point of it down his back
function neckerchief(r) {
  const k = r.height / 1.68, y = r.parts.head.def.a.y - 0.03 * k, co = collar(r), key = 'joe_necker|' + (r.modelKey || '') + '|' + (r.mesh ? r.mesh.geometry.attributes.position.count : 0), G = new THREE.Group(), wy = Math.min(y - 0.115 * k, Math.max(y - 0.16 * k, co.y(80 * RAD) - 0.13 * k)), S = () => near(r), F = new THREE.Vector3(0, 0.12, 1).normalize();
  const front = (x, yy, off) => frontAt(r, x, yy, 0.03 * k) + off * k, piece = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; G.add(m); return m; };
  const roll = K.geo(key + 'roll', () => { const P = []; const V0 = new THREE.Vector3(0, wy, front(0, wy, 0.004)), N1 = 7, leg = (sx, q) => { const e = co.on(sx * 80 * RAD, new THREE.Vector3()), v = new THREE.Vector3().lerpVectors(V0, e, q); v.x += sx * 0.012 * k * Math.sin(q * Math.PI); v.z = Math.max(v.z, lerp(V0.z, e.z, q)); return v; };
    // (from the woggle up over his collar each side, round behind his neck, and down to it again)
    for (let i = 0; i < N1; i++) P.push(leg(-1, i / N1)); for (let a = -80; a >= -280; a -= 5) P.push(co.on(a * RAD, new THREE.Vector3())); for (let i = N1 - 1; i >= 0; i--) P.push(leg(1, i / N1));
    // (its middle a roll's thickness clear of his jacket all the way round)
    S().settle(P, LIE * k, { c: r.parts.head.def.a, drop: 0.0006 * k, draw: 0, ends: true, turns: 40 }); const C = new THREE.CatmullRomCurve3(P, false, 'centripetal'), t = new THREE.TubeGeometry(C, 130, 0.0125 * k, 10), Q = t.attributes.position, si = [], sw = [], c = new THREE.Vector3(), by = Array.from({ length: 131 }, (_, i) => S().by(C.getPointAt(i / 130, c), 4));
    for (let i = 0; i <= 130; i++) { const m = new Map(); for (let q = -12; q <= 12; q += 3) for (const [b, w] of by[Math.max(0, Math.min(130, i + q))]) m.set(b, (m.get(b) || 0) + w * (1 - Math.abs(q) / 15)); const L = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = L.reduce((a, b) => a + b[1], 0); for (const e of L) e[1] /= sum; for (let j = 0; j <= 10; j++) for (let n = 0; n < 4; n++) { si.push(L[n] ? L[n][0] : 0); sw.push(L[n] ? L[n][1] : 0); } } if (si.length !== Q.count * 4) throw new Error('roll'); return skinned(t, si, sw); });
  const tex = K.tex('joe_roll', 256, 32, (c, w, h) => { c.fillStyle = '#1c6b3c'; c.fillRect(0, 0, w, h); c.lineWidth = 7; c.strokeStyle = '#f2c230'; for (let x = -64; x < w + 64; x += 64) { c.beginPath(); c.moveTo(x, h + 4); c.lineTo(x + 40, -4); c.stroke(); } c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; for (let x = -64; x < w + 64; x += 16) { c.beginPath(); c.moveTo(x, h + 4); c.lineTo(x + 40, -4); c.stroke(); } });
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(3, 1); piece(roll, K.mat.std(0xffffff, { rough: 0.9, map: tex }));
  // (its cloth: green, a gold edge the same width all the way down however wide it is there; wide(v): how wide, metres)
  const cloth = (name, wide, v1) => K.mat.std(0xffffff, { rough: 0.9, side: THREE.DoubleSide, map: K.tex(name, 256, 256, (c, w, h) => { c.fillStyle = '#1c6b3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2c230'; for (let q = 0; q < h; q++) { const e = Math.min(0.5, 0.0075 / Math.max(0.008, wide(q / h))) * w; c.fillRect(0, q, e, 1.5); c.fillRect(w - e, q, e, 1.5); } c.fillRect(0, h * v1, w, h); }) });
  // (the point down his back: over his hood or his collar, whatever's there)
  const ang = (u, v) => Math.PI + (u - 0.5) * 2 * 1.05 * (1 - 0.985 * v), bn = (u, v, o) => { const e = lerp(40, 4, Math.min(1, v * 2)) * RAD, a = ang(u, v); return o.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); };
  const back = (u, v, o) => { const a = ang(u, v), R = lerp(co.R(a), 0.2 * k, Math.min(1, v * 3)); return o.set(co.cx + Math.sin(a) * R, lerp(co.y(a), y - 0.2 * k, v), co.cz + Math.cos(a) * R).addScaledVector(bn(u, v, new THREE.Vector3()), -0.05 * k); };
  piece(K.geo(key + 'back', () => sheet(r, 28, 18, back, bn, (u, v) => (0.009 + 0.013 * ss(Math.min(1, v * 8))) * k, 0.17 * k)), cloth('joe_neckB', (v) => 0.36 * (1 - v), 0.985));
  for (const sx of [1, -1]) { const tail = (u, v, o) => { const x = sx * (0.007 + 0.05 * v + (u - 0.5) * (0.018 + 0.066 * v)) * k, yy = wy - 0.012 * k - v * 0.16 * k - 0.03 * k * v * u * (1 - u) * 2; return o.set(x, yy, front(x, yy, 0.005 + 0.003 * Math.sin(u * 9 + v * 3))); };
    piece(K.geo(key + 'tail' + sx, () => sheet(r, 10, 16, tail, (u, v, o) => o.copy(F), 0.008 * k)), cloth('joe_neckT', (v) => 0.018 + 0.066 * v, 0.95)); }
  // (the woggle: plaited leather)
  const wog = piece(K.geo(key + 'woggle', () => { const L = []; for (let j = 0; j < 3; j++) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 36 }, (_, i) => { const a = i / 36 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * (0.0195 + 0.0025 * Math.cos(a * 4 + j * 2.1)), 0.0095 * Math.sin(a * 4 + j * 2.1), Math.sin(a) * (0.0195 + 0.0025 * Math.cos(a * 4 + j * 2.1))); }), true); L.push(new THREE.TubeGeometry(c, 90, 0.0052, 6, true)); } const q = mergeFlat(L), c = new THREE.Vector3(0, wy - 0.004 * k, front(0, wy, 0.004)); c.addScaledVector(F, S().clear(c, F, 0.016 * k)); q.scale(k, k, k * 0.85); q.translate(c.x, c.y, c.z); const B = S().by(c, 4), n = q.attributes.position.count, si = [], sw = []; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { si.push(B[j] ? B[j][0] : 0); sw.push(B[j] ? B[j][1] : 0); } return skinned(q, si, sw); }), K.mat.std(0x6d3f1f, { rough: 0.55 }));
  wog.name = 'woggle'; return G;
}
// ---- a rope: a tube round any points, worked out afresh each frame
function rope(n, rad) {
  const M = 7, pos = new Float32Array((n + 1) * M * 3), nor = new Float32Array(pos.length), uv = new Float32Array((n + 1) * M * 2), ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j < M; j++) { uv[(i * M + j) * 2] = i * 0.25; uv[(i * M + j) * 2 + 1] = j / (M - 1); if (i < n && j < M - 1) { const a = i * M + j, b = a + M; ix.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
  const tx = K.tex('joe_rope', 32, 32, (c) => { c.fillStyle = '#d9c49a'; c.fillRect(0, 0, 32, 32); c.strokeStyle = '#8f7646'; c.lineWidth = 3; for (let x = -32; x < 64; x += 16) { c.beginPath(); c.moveTo(x, 34); c.lineTo(x + 22, -2); c.stroke(); } }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(g, K.mat.std(0xffffff, { rough: 0.95, map: tx })); m.frustumCulled = false; const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
  m.userData.set = (C, k) => { N.set(0.3, 0.9, 0.2); for (let i = 0; i <= n; i++) { T.subVectors(C[Math.min(n, i + 1)], C[Math.max(0, i - 1)]); if (T.lengthSq() < 1e-12) T.set(1, 0, 0); T.normalize(); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N.set(0, 1, 0).addScaledVector(T, -T.y); N.normalize(); B.crossVectors(T, N);
    for (let j = 0; j < M; j++) { const a = j / (M - 1) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = (i * M + j) * 3; nor[o] = N.x * c + B.x * s; nor[o + 1] = N.y * c + B.y * s; nor[o + 2] = N.z * c + B.z * s; pos[o] = C[i].x + nor[o] * rad * k; pos[o + 1] = C[i].y + nor[o + 1] * rad * k; pos[o + 2] = C[i].z + nor[o + 2] * rad * k; } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  return m;
}
// how thick his wrist (and his cuff) is, just above the hand
const WRISTS = new WeakMap();
function wristR(r) { const P = worn(r).attributes.position, body = bodyKey(r), m = WRISTS.get(body); if (m) return m; const A = anatomy(r), o = {}; for (const S of ['L', 'R']) { const d = r.parts['lArm' + S].def, w = A.hands[S].wrist, L = []; for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).sub(w); const l = _v.dot(d.dir); if (l > -0.05 && l < -0.015) { const q = Math.sqrt(Math.max(0, _v.lengthSq() - l * l)); if (q < 0.09) L.push(q); } } L.sort((a, b) => a - b); o[S] = L.length ? L[Math.floor(L.length * 0.72)] : 0.035; } WRISTS.set(body, o); return o; }
const RN = 150, _R1 = pts(RN), _R2 = pts(RN), _R3 = pts(RN), SAL = { thumb: 0.8, index: 0, middle: 0, ring: 0.02, pinky: 0.85 };
// the knot itself: a tangle about its middle (u 0..1), `s` across
const tangle = (u, s, X1, Y1, Z1, c, out) => { const a = u * Math.PI * 2; return out.copy(c).addScaledVector(X1, (u - 0.5) * s * 1.1 + 0.42 * s * Math.sin(a * 2)).addScaledVector(Y1, 0.42 * s * Math.sin(a * 3 + 0.4)).addScaledVector(Z1, 0.34 * s * Math.cos(a * 4)); };
const T_SAL = 0.32, T_OUT = 1.55, T_TIE = 2.1, T_YANK = 3.4, T_TUG = 4.25, T_HMM = 5.35, T_SAL2 = 5.6, T_END = 6.75;
const _cf = feet();
export function scout(em, t) {
  if (!laidOut(em, em.c.rag)) return { hand: { L: 'fist', R: SAL } };
  const r = em.c.rag, P = r.pose, kH = em.kH, HN = { along: {}, back: {} }, nk = em.prop('necker', () => neckerchief(r)), ro = em.prop('rope', () => rope(RN, 0.0062)), pf = K.puff(em, 'puff', 9);
  if (em.warm || !anatomy(r)) return { hand: { L: 'fist', R: SAL } };
  putOn(em, nk); nk.visible = t > 0.06;      // (there as the puff's round it)
  // ---- the beats
  const sal = bump(t, T_SAL, T_SAL + 0.32, 1.28, 1.58), pocket = bump(t, 1.5, 1.72, 1.78, 2.02), hank = ramp(t, 1.78, 2.04), tie = bump(t, T_TIE - 0.1, T_TIE + 0.1, T_YANK - 0.14, T_YANK), yank = bump(t, T_YANK - 0.02, T_YANK + 0.07, T_YANK + 0.1, T_YANK + 0.3), show = bump(t, T_YANK + 0.14, T_YANK + 0.4, T_TUG - 0.12, T_TUG + 0.06);
  const tugT = t - T_TUG, tug = tugT > 0 && tugT < 1.0 ? Math.max(0, Math.sin(tugT * Math.PI * 2 / 0.4 - 0.6)) : 0, hmm = bump(t, T_HMM - 0.12, T_HMM + 0.05, T_SAL2 - 0.05, T_SAL2 + 0.1), sal2 = bump(t, T_SAL2, T_SAL2 + 0.32, T_END, T_END + 0.36), att = Math.max(sal, sal2), down = bump(t, T_TIE - 0.2, T_TIE + 0.08, T_YANK + 0.05, T_YANK + 0.28) + bump(t, T_TUG - 0.1, T_TUG + 0.1, T_HMM - 0.15, T_HMM + 0.05), busy = ramp(t, 1.84, 2.1) * (1 - ramp(t, T_END + 0.02, T_END + 0.4));
  // ---- his body (made again 1 January 2027: he stood still from the waist down):
  //   0.3 a knee up and a stamp, heels together, chest out, rocking on them; 1.5 a hip out to get in his pocket; 2.0 feet apart, down into it, and the whole of him ties the knot: OVER to
  //   one side, UNDER to the other, ROUND and back; 3.4 a jump as it pulls tight; round to show it to everybody; 4.25 a heave one way with a leg thrown back, a heave the other, one more...
  //   5.35 it's not coming off. 5.6 the stamp again, both hands up, up on his toes with it, a wobble, a foot out to save himself
  const wag = tie * Math.sin(t * 13), away = tug * (Math.floor(tugT / 0.4) % 2 ? -1 : 1), st = W8.stood(em), word = (d) => bump(t - d, 2.08, 2.28, 2.42, 2.62) - bump(t - d, 2.48, 2.7, 2.84, 3.02) + bump(t - d, 2.88, 3.1, 3.24, 3.44), jmp = bump(t, 3.4, 3.48, 3.52, 3.62), crouch = bump(t, 1.95, 2.25, 3.3, 3.44), heave = (d) => bump(t - d, 4.24, 4.42, 4.52, 4.68) - bump(t - d, 4.62, 4.8, 4.9, 5.06) + 0.7 * bump(t - d, 5.0, 5.14, 5.2, 5.34);
  const snap = bump(t, T_SAL + 0.18, T_SAL + 0.25, T_SAL + 0.28, T_SAL + 0.42) + bump(t, T_SAL2 + 0.18, T_SAL2 + 0.25, T_SAL2 + 0.28, T_SAL2 + 0.42), rock = Math.sin((t - 0.6) * 9) * bump(t, 0.6, 0.72, 1.2, 1.36), teeter = bump(t, 5.94, 6.1, 6.2, 6.36), wob = Math.sin((t - 6.08) * 15) * bump(t, 6.06, 6.18, 6.4, 6.62), look = (d) => bump(t - d, 3.56, 3.72, 3.84, 4.0) - bump(t - d, 3.88, 4.04, 4.14, 4.3), hipR = bump(t, 1.46, 1.66, 1.8, 2.0), huh = bump(t, 5.2, 5.34, 5.46, 5.6);
  const Lf = W8.paces(kH, [[0.14, 0.28, 0, 0, 0, 0.05, 0.7], [1.44, 1.6, 0.03, 0, 0.1, 0.06, 1.05], [2.16, 2.3, 0.04, 0.03, 0.1, 0.06, 1.3], [3.4, 3.58, 0.0, 0.02, 0.1, 0.09, 1.55], [3.66, 3.82, 0.02, 0.0, 0.35, 0.07, 1.15], [4.62, 4.8, 0.06, -0.16, 0.25, 0.1, 1.35], [5.06, 5.2, 0.0, 0.0, 0.1, 0.07, 1.1], [5.46, 5.58, 0, 0, 0, 0.05, 0.7], [6.3, 6.42, 0.06, 0.06, 0.1, 0.08, 1.1], [6.86, 7.0, 0, 0, 0, 0.04]]), Rf = W8.paces(kH, [[T_SAL, T_SAL + 0.24, 0, 0, 0, 0.2, 0.62], [1.98, 2.14, -0.04, 0.02, -0.1, 0.06, 1.3], [3.4, 3.58, 0.0, 0.02, -0.1, 0.09, 1.55], [3.92, 4.08, -0.03, 0.03, -0.3, 0.07, 1.15], [4.22, 4.4, -0.07, -0.16, -0.25, 0.1, 1.35], [4.9, 5.04, -0.02, 0, -0.05, 0.07, 1.15], [T_SAL2, T_SAL2 + 0.24, 0, 0, 0, 0.2, 0.62], [6.5, 6.64, 0, 0, 0, 0.06, 0.85], [7.0, 7.12, 0, 0, 0, 0.03]]);
  const wt = W8.steps(_cf, st, t, Lf, Rf, kH), w = Math.max(-1, Math.min(1, 0.7 * wt + 0.9 * word(0) + 0.75 * hipR - 0.5 * look(0) - 0.6 * heave(0) + 0.35 * huh + 0.3 * wob)); W8.over(_cf, st, w, 1.05);
  _cf.sway += kH * (-0.05 * heave(0) + 0.02 * wob); _cf.shift += kH * (0.018 * rock - 0.05 * Math.abs(heave(0)) - 0.04 * crouch + 0.03 * teeter); _cf.bob = kH * (0.014 * (1 - crouch) - 0.07 * crouch - 0.02 * Math.abs(word(0)) + 0.07 * jmp - 0.05 * bump(t, 3.28, 3.38, 3.4, 3.46) - 0.05 * bump(t, 3.58, 3.66, 3.7, 3.84) - 0.045 * snap - 0.06 * Math.abs(heave(0)) + 0.03 * teeter + 0.012 * Math.abs(rock) + 0.02 * show - 0.02 * huh);
  for (const S of ['L', 'R']) { const F = _cf[S], off = Math.max(0, S === 'L' ? -w : w); F.up += 0.03 * kH * jmp; F.th = Math.max(F.th, 0.6 * jmp, 0.5 * teeter, 0.25 * Math.max(0, rock), 0.3 * off * (crouch + hipR + show)); }
  W8.pose(P.pelvis, 0, 8 * crouch + 3 * rock + 4 * tug, 8 * word(0.02) + 10 * look(0) + 8 * heave(0), -7 * w); W8.pose(P.chest, 0, -6 * att + 15 * crouch + 5 * tug - 7 * show - 9 * yank - 4 * rock + 5 * snap + 7 * huh, -8 * pocket + 13 * word(0.05) + 20 * look(0.04) + 15 * heave(0.05) + 7 * wob, 7 * w + 2 * wag + 9 * wob + 7 * hipR);
  W8.pose(P.head, 0, 2 * att + 25 * crouch + 15 * down * (1 - crouch) - 9 * show + 6 * tug - 7 * yank + 5 * snap - 5 * teeter, -18 * pocket + 9 * word(0.1) + 5 * wag + 16 * look(0.09) + 9 * heave(0.1) + 17 * huh, 9 * huh - 6 * w + 8 * word(0.12) + 6 * wob);
  const bob = W8.plant(em, st, _cf), swayed = r.swayX; if (r.legIK) r.swayX /= 1.25;      // (where he'll be drawn: footwork.js real)
  // ---- his hands: at his sides, fists; the salute (the fingertips to his brow by the glasses); in his pocket and out with the rope; round
  // and round each other; pulled apart and stopped dead by the knot; both up to salute
  solve(em, 0, bob); const h = r.parts.head.def, tw = ringAt(r, h.center.y + 0.0 * kH, h.center.y + 0.05 * kH, 0.2 * kH), ta = -72 * RAD, tR = tw.at(ta) + 0.008 * kH, temple = at('head', _v.set(tw.cx + Math.sin(ta) * tR, h.center.y + 0.035 * kH, tw.cz + Math.cos(ta) * tR), new THREE.Vector3());
  const A = anatomy(r).hands, HLk = A.R.HL / (kH * 1.02), TIP = [0, 0, -HLk * 0.96];
  const c0 = W8.pt(em, _cf, 0, 0, 1.1, 0.33, new THREE.Vector3()); c0.add(D3(r.yaw, 0.05 * away * kH, (0.2 * show + 0.03 * tug + 0.06 * hmm) * kH, (0.05 * show - 0.05 * tug) * kH, _v));
  for (const [S, sx] of SIDES) { em.standArms(S, sx, [0.16, -1, 0.02], [0.1, -1, 0.12]); const rest = KC.fk(em, 'lArm' + S, A[S].wrist, 0, bob, new THREE.Vector3());
    // (tied: his wrists no further apart than the rope lets them be)
    const roll = tie * (t - T_TIE) * 15, gap = lerp(lerp(0.075, 0.06, tie), lerp(0.105, 0.125, Math.max(yank, tug)), ramp(t, T_YANK - 0.04, T_YANK + 0.06)), wk = c0.clone().add(D3(r.yaw, sx * (gap + 0.018 * tie * Math.cos(roll)) * kH, sx * 0.045 * tie * Math.sin(roll) * kH, sx * 0.03 * tie * Math.cos(roll) * kH, _v));
    let W = rest.clone(), al = [sx * 0.05, -1, 0.15], bk = [sx, 0, 0.1], k = 0; const go = (w, a, b, q, out = 0) => { W.lerp(w, q); if (out) W.add(D3(r.yaw, sx * 0.6 * out * q * (1 - q) * kH, 0, 0.7 * out * q * (1 - q) * kH, _v));      // (`out`: round the outside on the way, not up through his own shoulder)
      al = al.map((v, i) => lerp(v, a[i], q) + (out && i === 2 ? 2.4 * q * (1 - q) : 0)); bk = bk.map((v, i) => lerp(v, b[i], q)); k = Math.max(k, q); };
    const salW = (() => { const a = D3(r.yaw, 0.6, 0.79, -0.05).normalize(), b = D3(r.yaw, 0.15, 0.0, -1), q = KC.handQ(a, b, new THREE.Quaternion()); return _v2.set(...TIP).multiplyScalar(kH * 1.02).applyQuaternion(q).negate().add(temple).clone(); })();
    if (S === 'R') { go(salW, [0.6, 0.79, -0.05], [0.15, 0, -1], sal, 1); go(W8.pt(em, _cf, 0, -0.225, 0.93, 0.07, new THREE.Vector3()), [0.12, -0.95, 0.25], [-1, 0, 0.1], pocket); }
    go(wk, [-sx * 0.28, 0.12 + 0.2 * show, 1], [sx, 0.25, 0.25], busy);
    if (sal2 > 0) { if (S === 'R') go(salW, [0.6, 0.79, -0.05], [0.15, 0, -1], sal2); else go(salW.clone().add(D3(r.yaw, 0.15 * kH, -0.115 * kH, 0.075 * kH, _v)), [-0.5, 0.85, 0.15], [0.55, 0.3, 0.8], sal2); }
    if (k > 0) { KC.armTo(em, S, W, D3(r.yaw, sx * lerp(0.7, S === 'R' ? 1 : 0.5, att), lerp(-0.8, -0.55, att), lerp(-0.35, -0.1, att), _pole).normalize(), 0, bob); }
    if (S === 'R') rollTo(em, S, [1 - att, -0.1, att]); else rollArm(em, S, al, bk);
    if (k > 0.02) { const nm = 'lArm' + S; _hq.setFromAxisAngle(Y, r.yaw).multiply(P[nm]); const a0 = _h1.copy(A[S].along).applyQuaternion(_hq).normalize(), b0 = _h2.copy(A[S].palm).negate().applyQuaternion(_hq); frameQ(a0, b0, _hq); frameQ(D3(r.yaw, ...al, _h1).normalize(), D3(r.yaw, ...bk, _h2).normalize(), _hq2); _hq.slerp(_hq2, ss(k * 1.4)); HN.along[S] = KC.toBody(em, _h1.set(1, 0, 0).applyQuaternion(_hq)); HN.back[S] = KC.toBody(em, _h1.set(0, 1, 0).applyQuaternion(_hq)); } }
  // ---- the rope, once he's moved: a hank hanging from his fist; from fist to fist, the tangle in the middle growing; then round both wrists
  ro.visible = t > 1.76; if (ro.visible) KC.late(em, () => { if (!ro.parent) return; const fL = inHand(em, 'L', FIST, new THREE.Vector3()), fR = inHand(em, 'R', FIST, new THREE.Vector3()), W = wristR(r), mid = fL.clone().add(fR).multiplyScalar(0.5), X1 = fL.clone().sub(fR).normalize(), Z1 = D3(r.yaw, 0, 0, 1), Y1 = new THREE.Vector3().crossVectors(Z1, X1).normalize(), dn = new THREE.Vector3(0, -1, 0);
    const kT = ramp(t, T_TIE - 0.12, T_TIE + 0.1), kY = ramp(t, T_YANK - 0.05, T_YANK + 0.07), grow = ramp(t, T_TIE, T_YANK - 0.1), sw = Math.sin(t * 7) * 0.2, U = (i) => i / RN;
    if (kT < 1) for (let i = 0; i <= RN; i++) { const u = U(i), a = u * Math.PI * 2 * 3.5, b = 0.5 - 0.5 * Math.cos(a), o = _R1[i]; o.copy(fR).addScaledVector(dn, 0.2 * kH * b * hank).addScaledVector(Z1, (0.035 * Math.sin(a) + 0.008 * Math.floor(a / 6.283)) * kH).addScaledVector(X1, (u - 0.5) * 0.03 * kH); }
    if (kY < 1) { const s = lerp(0.04, 0.085, grow) * kH; mid.addScaledVector(dn, 0.01 * kH); for (let i = 0; i <= RN; i++) { const u = U(i), o = _R2[i], E = lerp(0.3, 0.17, grow);      // (the two ends, the fists, the tangle)
        if (u < E || u > 1 - E) { const l = u < E ? 1 - u / E : 1 - (1 - u) / E, f = u < E ? fR : fL, sx = u < E ? -1 : 1, len = lerp(0.3, 0.17, grow); o.copy(f).addScaledVector(dn, len * l * kH).addScaledVector(X1, sx * 0.05 * l * (1 + sw) * kH).addScaledVector(Z1, 0.05 * Math.sin(l * 3) * kH); }
        else { const v = (u - E) / (1 - 2 * E), e = Math.min(1, v * 7, (1 - v) * 7); tangle(v, s, X1, Y1, Z1, mid, o); o.lerp(v < 0.5 ? fR : fL, 1 - ss(e)); } } }
    if (kY > 0) { const cu = {}; for (const S of ['L', 'R']) { const nm = 'lArm' + S, b = r.parts[nm].body, d = r.parts[nm].def, q = new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), ax = d.dir.clone().applyQuaternion(q), c = A[S].wrist.clone().addScaledVector(d.dir, -0.03 * kH).sub(d.center).applyQuaternion(q).add(_v.set(b.position.x, b.position.y, b.position.z)); cu[S] = { c, ax }; }
      const km = cu.L.c.clone().add(cu.R.c).multiplyScalar(0.5), kx = cu.L.c.clone().sub(cu.R.c); const sep = kx.length(); kx.normalize(); const kz = _v3.set(0, 1, 0).cross(kx).negate().normalize().clone(), ky = new THREE.Vector3().crossVectors(kz, kx).normalize(), s = 0.036 * kH;
      for (let i = 0; i <= RN; i++) { const u = U(i), m = u < 0.5 ? u : 1 - u, S = u < 0.5 ? 'R' : 'L', sx = u < 0.5 ? 1 : -1, Q = cu[S], o = _R3[i];      // (each half: a loose end, twice round the wrist, across to the knot)
        const e1 = _h1.copy(kx).multiplyScalar(sx).addScaledVector(Q.ax, -kx.dot(Q.ax) * sx).normalize(), e2 = _h2.crossVectors(Q.ax, e1), R = W[S] + 0.0075 * kH, loop = (a, along) => o.copy(Q.c).addScaledVector(e1, Math.cos(a) * R).addScaledVector(e2, Math.sin(a) * R).addScaledVector(Q.ax, along * kH);
        if (m < 0.1) { const l = 1 - m / 0.1; loop(-1.4, -0.014); o.addScaledVector(dn, 0.12 * l * kH).addScaledVector(e1, 0.03 * Math.sin(l * 2.5 + sw * 3) * kH).addScaledVector(kz, 0.02 * l * kH); }
        else if (m < 0.36) { const v = (m - 0.1) / 0.26; loop(-1.4 + v * (Math.PI * 4 + 1.4), -0.014 + 0.028 * v); }
        else { const v = (m - 0.36) / 0.14; loop(0, 0.014); const w = (u - 0.36) / 0.28; tangle(w, s, kx.clone().negate(), ky, kz, km, _h3); o.lerp(_h3, ss(Math.min(1, v * 2.4))); } }
      if (sep < 1e-4) return; }
    for (let i = 0; i <= RN; i++) { const o = _R1[i]; if (kT > 0) { if (kT < 1) o.lerp(_R2[i], kT); else o.copy(_R2[i]); } if (kY > 0) { if (kY < 1) o.lerp(_R3[i], kY); else o.copy(_R3[i]); } }
    ro.userData.set(_R1, kH); });
  solve(em, 0, bob); K.puffAt(pf, _v2.copy(_B.chest.p).setY(_B.head.a.y), 0.5 * kH, t / 0.4);
  // ---- his face, what he says
  const say = (a, d) => (t > a && t < a + d ? 0.3 + 0.4 * Math.abs(Math.sin((t - a) * 12)) : 0);
  K.face(em, { jaw: Math.max(say(0.6, 0.55), say(2.2, 0.35), say(2.62, 0.35), say(3.0, 0.3), say(T_YANK + 0.18, 0.5), say(T_TUG + 0.95, 0.2), say(T_SAL2 + 0.32, 0.55)), brow: 0.45 * sal - 0.5 * down + 0.6 * show + 0.7 * hmm + 0.5 * sal2, smile: Math.max(0.3 * sal, 0.95 * show, 0.8 * sal2), sad: 0.4 * tug, blink: 0.5 * tug, surprise: 0.6 * bump(t, T_TUG + 0.1, T_TUG + 0.2, T_TUG + 0.4, T_TUG + 0.6) });
  em.at(t, 0.05, 'p', () => em.say('', null, 'pop')); em.at(t, T_SAL + 0.24, 'h', () => em.say('SCOUT\'S HONOUR.', null, 'stomp')); em.at(t, 1.8, 'r', () => em.say('', null, 'rustle')); em.at(t, 2.2, 'o', () => em.say('OVER...')); em.at(t, 2.62, 'u', () => em.say('UNDER...')); em.at(t, 3.0, 'd', () => em.say('ROUND...'));
  em.at(t, T_YANK, 'y', () => em.say('', null, 'snap')); em.at(t, T_YANK + 0.18, 'k', () => em.say('REEF KNOT!', null, 'cheer')); for (let i = 0; i < 2; i++) em.at(t, T_TUG + 0.14 + i * 0.4, 't' + i, () => em.say('', null, 'boing')); em.at(t, T_TUG + 0.95, 'a', () => em.say('AH.')); em.at(t, T_SAL2 + 0.32, 'b', () => em.say('BE PREPARED.', null, 'crowd_laugh'));
  r.swayX = swayed; const tight = busy > 0.3 && t < T_SAL2 + 0.1;
  return { hand: { L: tight ? KC.CURL.rod : 'fist', R: sal > 0.4 || sal2 > 0.4 ? SAL : pocket > 0.5 && t < 1.76 ? 'palm' : tight ? KC.CURL.rod : 'fist' }, along: HN.along, back: HN.back, bob };
}

// ======================================================================= CLEAN UP ON AISLE FOUR
// (8.8s) a shift at Morrisons: the green body warmer and his name badge on over his own clothes. He prices a tin of beans (ker-chik,
// ker-chik, ker-chik), sets it on top of the stack he's built, ever so gently... PERFECT. He gives it one pat. Down the lot
// comes. He looks about, lifts the price gun to his mouth like the shop's tannoy, BING BONG, and calls it in as if it was
// somebody else; then prices himself: REDUCED, 19p.
// The tins are let go of for real: each one's fall, bounce and roll is worked out once a go (tinFall) from the same numbers on
// every screen, off the edge of the stand and across the floor, never into his feet
const MG = '#0b5a35', MY = '#ffd100', TIN_R = 0.042, TIN_H = 0.108, ST_W = 0.4, ST_D = 0.27, ST_H = 0.52;
// Morrisons' name in its own yellow and green, `w` pixels wide in the middle of (x, y)
function morrisons(g, x, y, w, col = MY) { g.save(); g.translate(x, y); g.textAlign = 'center'; g.textBaseline = 'middle'; const f = w * 0.2; g.fillStyle = col; g.font = `900 ${f}px "Arial Black", Arial, sans-serif`; g.fillText('MORRISONS', 0, 0, w);
  g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = f * 0.13; for (const a of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(Math.sin(a) * f * 0.72, -f * 0.55 - Math.cos(a) * f * 0.2); g.lineTo(Math.sin(a) * f * 1.35, -f * 0.55 - Math.cos(a) * f * 0.72); g.stroke(); } g.restore(); }
// the body warmer, cut to his own jacket: to just above its hem, armholes straight round the tops of its sleeves (his arms are out to his
// sides as he was scanned, so that's one clean ring), a V at the neck. Dark green, quilted across, the shop's name on his back and chest
// (its lining: the very bit of his own jacket it covers, in the same green. It moves as he does, point for point, so where his arms
// push the padding out through the cloth it's green that shows)
function lining(r) {
  const kH = r.height / 1.68, G = r.mesh.geometry, P = G.attributes.position, geo = K.geo('joe_lining|' + (r.modelKey || '') + '|' + P.count, () => {
    const cut = warmerSpec(r).cut, y0 = r.parts.uLegL.def.a.y, y1 = r.parts.head.def.a.y + 0.12 * kH, I = G.index, n = I ? I.count : P.count, v = new THREE.Vector3(), ok = new Int8Array(P.count), map = new Map(), idx = [], w = { head: 0 };
    const inside = (i) => { if (!ok[i]) { const y = P.getY(i); ok[i] = y > y0 && y < y1 && Math.abs(P.getX(i)) < 0.42 * kH && cut(v.fromBufferAttribute(P, i), w) > 0.006 * kH ? 1 : -1; } return ok[i] > 0; };
    for (let t = 0; t < n; t += 3) { const q = [0, 1, 2].map(c => (I ? I.getX(t + c) : t + c)); if (q.every(inside)) for (const i of q) { let m = map.get(i); if (m === undefined) map.set(i, m = map.size); idx.push(m); } }
    const g = new THREE.BufferGeometry(), from = [...map.keys()]; for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) { const a = G.attributes[k], z = a.itemSize, o = new a.array.constructor(from.length * z), b = new THREE.BufferAttribute(o, z, a.normalized); from.forEach((i, m) => { for (let c = 0; c < z; c++) b.setComponent(m, c, a.getComponent(i, c)); }); g.setAttribute(k, b); }
    return g.setIndex(idx); });
  const m = new THREE.SkinnedMesh(geo, K.mat.std('#0a4f2f', { rough: 0.85, side: THREE.DoubleSide })); m.material.polygonOffset = true; m.material.polygonOffsetFactor = -1; m.material.polygonOffsetUnits = -4;      // (drawn just in front of his jacket, both sides of it: under his arms the padding folds over itself)
  m.name = 'lining'; m.frustumCulled = false; return m;
}
function warmerSpec(rag) { const kH = rag.height / 1.68, D = {}; for (const d of rag.defs) D[d.name] = d; const neck = D.head.a.y, hem = D.uLegL.a.y + 0.036 * kH, nz = D.head.a.z, cz = D.chest.a.z, pit = D.uArmL.a.y - 0.085 * kH, sh = Math.abs(D.uArmL.a.x) + 0.145 * kH;
  return { cut: (p, w) => Math.min(p.y - hem, sh - 0.6 * (p.y - pit) - Math.abs(p.x), neck - 0.21 * kH + Math.abs(p.x) * 1.55 + Math.max(0, cz + 0.04 * kH - p.z) * 4 - p.y, Math.max(Math.hypot(p.x, p.z - nz) - 0.1 * kH, neck - 0.08 * kH - p.y), (0.3 - w.head) * 0.2),
    hole: 0.3, smoothCut: 6, size: 1024, seam: 'front', bumpScale: 0.9, color: MG, inner: '#083d25', shininess: 22, specular: 0x1c2a22, off: (p) => (0.009 + 0.009 * ss(clamp01((Math.abs(p.x) / kH - 0.12) / 0.06)) * ss(clamp01((p.y - hem) / (0.12 * kH))) * (1 - ss(clamp01((p.y - neck + 0.09 * kH) / (0.05 * kH))))) * kH, rim: { r: 0.0036, w: 0.006, color: '#0a4f2f', stitch: '#0e6b40' },
    paint: (g, P) => { g.fillStyle = MG; g.fillRect(0, 0, P.w, P.h); for (let y = P.Y0; y < P.Y1; y += 0.075 * kH) { const Yp = P.y(y), h = 0.075 * kH * P.ppm, gr = g.createLinearGradient(0, Yp - h, 0, Yp); gr.addColorStop(0, 'rgba(0,0,0,.34)'); gr.addColorStop(0.3, 'rgba(255,255,255,.09)'); gr.addColorStop(0.75, 'rgba(255,255,255,.02)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = gr; g.fillRect(0, Yp - h, P.w, h); }
      morrisons(g, P.backX(0), P.y(neck - 0.2 * kH), 0.27 * kH * P.ppm); for (const d of [0.0004, -0.0004]) morrisons(g, P.frontX(d), P.y(neck - 0.285 * kH), 0.13 * kH * P.ppm); },
    bump: (g, P) => { g.fillStyle = 'rgba(0,0,0,.6)'; for (let y = P.Y0; y < P.Y1; y += 0.075 * kH) g.fillRect(0, P.y(y) - 1, P.w, 3); },
    spec: (g, P) => { g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, P.w, P.h); } }; }
const picture = (key, w, h, draw, o) => K.tex(key, w, h, draw, o);
const card = (w, h, map, o = {}) => new THREE.Mesh(K.geo('joe_card' + w + '|' + h, () => new THREE.PlaneGeometry(w, h)), K.mat.std(0xffffff, { rough: 0.6, map, ...o }));
const badgeModel = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(K.geo('joe_badge', () => new THREE.BoxGeometry(0.066, 0.03, 0.0035)), K.mat.std(0xffffff, { rough: 0.35 }))); const f = card(0.063, 0.027, picture('joe_badge', 256, 112, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = MG; c.fillRect(0, 0, w, 30); c.fillStyle = MY; c.font = '900 20px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HAPPY TO HELP', w / 2, 16); c.fillStyle = '#111'; c.font = '900 62px "Arial Black", Arial'; c.fillText('JOE', w / 2, 74); })); f.position.z = 0.0021; g.add(f); return g; };
const stickerTex = () => picture('joe_19p', 160, 112, (c, w, h) => { c.fillStyle = '#ffe21a'; c.fillRect(0, 0, w, h); c.fillStyle = '#d2122e'; c.fillRect(0, 0, w, 34); c.fillStyle = '#fff'; c.font = '900 24px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('REDUCED', w / 2, 18); c.fillStyle = '#111'; c.font = '900 62px "Arial Black", Arial'; c.fillText('19p', w / 2, 76); });
function tinModel() { const g = new THREE.Group();
  g.add(new THREE.Mesh(K.geo('joe_tin', () => new THREE.CylinderGeometry(TIN_R * 0.985, TIN_R * 0.985, TIN_H * 0.86, 28, 1, true)), K.mat.std(0xffffff, { rough: 0.45, map: picture('joe_beans', 512, 200, (c, w, h) => { c.fillStyle = '#12826b'; c.fillRect(0, 0, w, h); c.fillStyle = MY; c.fillRect(0, 0, w, 20); c.fillRect(0, h - 20, w, 20); for (const x of [w * 0.25, w * 0.75]) { c.fillStyle = '#fff'; c.font = '900 62px "Arial Black", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BEANS', x, 76, 230); c.fillStyle = '#f08a24'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(x - 88 + i * 22, 138 + (i % 2) * 14, 13, 8, 0.5 - i, 0, 7); c.fill(); } } }) })),
    new THREE.Mesh(K.geo('joe_tinmetal', () => { const L = []; for (const s of [1, -1]) { const y = s * TIN_H / 2, c = new THREE.LatheGeometry([[0, y - s * 0.004], [TIN_R - 0.006, y - s * 0.004], [TIN_R - 0.004, y], [TIN_R, y], [TIN_R + 0.0006, y - s * 0.003], [TIN_R, y - s * 0.0078], [TIN_R * 0.985, y - s * 0.0085]].map(p => new THREE.Vector2(p[0], p[1])), 28); L.push(c); } return mergeFlat(L); }), K.mat.std(0xc9ced4, { rough: 0.3, metal: 0.75, side: THREE.DoubleSide }))); return g; }
function standModel() { const g = new THREE.Group(), side = (front) => K.mat.std(0xffffff, { rough: 0.85, map: picture('joe_stand' + (front ? 'F' : 'S'), front ? 384 : 256, 512, (c, w, h) => { c.fillStyle = MG; c.fillRect(0, 0, w, h); c.fillStyle = MY; c.fillRect(0, h * 0.62, w, h * 0.2); if (front) { morrisons(c, w / 2, h * 0.22, w * 0.86); c.fillStyle = MG; c.font = '900 74px "Arial Black", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BEANS 3 FOR 2', w / 2, h * 0.725, w * 0.88); } c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, h - 26, w, 26); }) });
  const s = side(false), f = side(true), top = K.mat.std(0x0a4d2e, { rough: 0.85 }); g.add(new THREE.Mesh(K.geo('joe_stand', () => { const b = new THREE.BoxGeometry(ST_W, ST_H, ST_D); b.translate(0, ST_H / 2, 0); return b; }), [s, s, top, top, f, f])); return g; }
// the price gun: its grip (what he holds) at the middle of it, the business end ahead (+z), up +y
const NOZZLE = new THREE.Vector3(0, 0.026, 0.128);
function gunModel() { const g = new THREE.Group(), blue = K.mat.std(0x1b4fa0, { rough: 0.45 }), yel = K.mat.std(0xf6c800, { rough: 0.45 }), dark = K.mat.std(0x17181b, { rough: 0.6 });
  g.add(new THREE.Mesh(K.geo('joe_gunB', () => { const L = [], b = (w, h, d, x, y, z, rx = 0) => { const q = new THREE.BoxGeometry(w, h, d); if (rx) q.rotateX(rx); q.translate(x, y, z); L.push(q); }; const c = new THREE.CapsuleGeometry(0.0145, 0.085, 5, 12); c.rotateX(0.16); c.translate(0, -0.008, 0); L.push(c); b(0.034, 0.036, 0.125, 0, 0.062, 0.045); b(0.03, 0.03, 0.03, 0, 0.044, 0.1); return mergeFlat(L); }), blue),
    new THREE.Mesh(K.geo('joe_gunY', () => { const L = []; const r = new THREE.CylinderGeometry(0.031, 0.031, 0.024, 24); r.rotateZ(Math.PI / 2); r.translate(0, 0.096, 0.03); L.push(r); const n = new THREE.BoxGeometry(0.03, 0.014, 0.034); n.rotateX(0.5); n.translate(0, 0.034, 0.112); L.push(n); return mergeFlat(L); }), yel),
    new THREE.Mesh(K.geo('joe_gunD', () => { const L = []; const t = new THREE.BoxGeometry(0.01, 0.052, 0.009); t.rotateX(-0.2); t.translate(0, 0.012, 0.04); L.push(t); const k = new THREE.CylinderGeometry(0.009, 0.009, 0.03, 14); k.rotateZ(Math.PI / 2); k.translate(0, 0.096, 0.03); L.push(k); return mergeFlat(L); }), dark)); return g; }
// (as a pistol's held: thumb up, its business end on along his forearm)
for (const [S, x] of [['L', '+x'], ['R', '-x']]) K.defineGrip('pricegun' + S, 'wrap', { abs: [0, -0.012, 0], m1: ['+y', 'w'], m2: [x, '-n'], dig: ['wrap', 'trigger', 'close', 'close', 'close'], spread: [0, 0, 2, 4] });
// where every tin goes from the moment the stack gives: 60 steps a second, { p: x, y, z, q: turn } from the stand's own middle on the floor
const FPS = 60, FALL = 2.6, LEVELS = [4, 3, 2, 1], OUT = [[-64, 0.5], [-18, 0.62], [22, 0.66], [66, 0.56], [104, 0.6], [150, 0.5], [-160, 0.46], [6, 1.02], [44, 1.05], [84, 0.98]];
const tinHome = () => { const o = []; LEVELS.forEach((n, l) => { for (let i = 0; i < n; i++) o.push(new THREE.Vector3((i - (n - 1) / 2) * TIN_R * 2.03, ST_H + TIN_H * (l + 0.5), 0)); }); return o; };
let _fall = null;
function tinFall() {
  if (_fall) return _fall; const home = tinHome(), N = Math.round(FPS * FALL), SUB = 4, dt = 1 / FPS / SUB, up = new THREE.Vector3(), ax = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
  _fall = home.map((h, i) => { const [ang, far] = OUT[i], a = ang * RAD, dx = Math.sin(a), dz = Math.cos(a), lvl = Math.round((h.y - ST_H) / TIN_H - 0.5), wait = 0.02 + 0.05 * (3 - lvl) + 0.03 * ((i * 7) % 4), p = h.clone(), path = new Float32Array((N + 1) * 7);
    // (how far it still has to go sets how fast it sets off: it slows evenly and stops there)
    let s = 0, vy = 0.25 + 0.12 * lvl, tilt = 0, roll = 0, hits = []; const dec = 0.62, reach = far + Math.abs(h.x * dx), v0 = Math.min(1.5, Math.sqrt(2 * dec * reach)) * 1.05; let v = v0; ax.set(dz, 0, -dx);      // (the way it lies, across the way it rolls)
    for (let f = 0; f <= N; f++) { const o = f * 7; q0.setFromAxisAngle(up.set(dz, 0, -dx), tilt); q1.setFromAxisAngle(up, roll);
      // (tipped over the way it's going onto its side, then rolling on round its own length, which has come round to lie across)
      const lie = new THREE.Quaternion().setFromUnitVectors(Y, ax), qf = q1.clone().multiply(lie), qs = q0.clone(), k = ss(tilt / (Math.PI / 2)); qs.slerp(qf, k); path.set([p.x, p.y, p.z, qs.x, qs.y, qs.z, qs.w], o);
      for (let u = 0; u < SUB; u++) { const T = f / FPS + u * dt; if (T < wait) continue; const yy = Math.abs(up.copy(Y).applyQuaternion(qs).y), sup = yy * TIN_H / 2 + Math.sqrt(Math.max(0, 1 - yy * yy)) * TIN_R;      // (how high its middle is, resting as it's turned)
        const ex = Math.max(0, Math.abs(p.x) - ST_W / 2), ez = Math.max(0, Math.abs(p.z) - ST_D / 2), e = Math.hypot(ex, ez), fl = e < sup ? ST_H + Math.sqrt(sup * sup - e * e) : sup, base = e < sup && p.y > ST_H * 0.8 ? fl : sup;
        if (p.y < ST_H && e < TIN_R && s > 0) { p.x += dx * 0.004; p.z += dz * 0.004; }      // (never inside the stand)
        p.x += dx * v * dt; p.z += dz * v * dt; s += v * dt; vy -= 9.8 * dt; p.y += vy * dt; tilt = Math.min(Math.PI / 2, tilt + 5.5 * dt); const down = p.y <= base; if (tilt >= 1.2) roll += v * dt / TIN_R;
        if (down) { p.y = base; if (vy < -0.7) { hits.push(+T.toFixed(3)); vy = -vy * 0.34; } else vy = Math.max(vy, 0); if (base < ST_H * 0.8) v = Math.max(0, v - dec * 2.2 * dt); } } }
    return { path, hits, end: new THREE.Vector3(path[N * 7], path[N * 7 + 1], path[N * 7 + 2]) }; });
  return _fall;
}
export { tinFall as _tinFall };
function shopPlan(room, x, z, yaw, fy, k) { const free = (s) => { const cx = s * 0.56 * k, cz = 0.3 * k, c = Math.cos(yaw), sn = Math.sin(yaw); return !anyHit(room, x + cx * c + cz * sn, z - cx * sn + cz * c, yaw, 0.55 * k, 0.75 * k, fy + 0.06, fy + 1.0); }; const sd = free(1) ? 1 : free(-1) ? -1 : 1, c = Math.cos(yaw), sn = Math.sin(yaw);
  // (a tin that would roll into a wall or a table leg stops there: the frame it gets that far)
  const stop = tinFall().map(({ path }) => { const n = path.length / 7; for (let f = 6; f < n; f += 5) { const px = sd * (0.56 + path[f * 7]) * k, pz = (0.3 + path[f * 7 + 2]) * k; if (anyHit(room, x + px * c + pz * sn, z - px * sn + pz * c, yaw, 0.05 * k, 0.05 * k, fy + 0.02, fy + 0.09)) return Math.max(0, f - 6); } return n - 1; }); return { sd, stop }; }
const T_CHIK = [0.92, 1.25, 1.58], T_SET = 2.72, T_PAT = 3.86, T_DOWN = 4.12, T_CALL = 5.75, T_ME = 7.72;
// an arm's pose `k` of the way from where it is to where `fn` puts it
function easeArm(em, S, k, fn) { const P = em.c.rag.pose, u = P['uArm' + S], l = P['lArm' + S], u0 = u.clone(), l0 = l.clone(); fn(); if (k < 1) { u.copy(u0.slerp(u, k)); l.copy(l0.slerp(l, k)); } }
export function aisle4(em, t) {
  const r = em.c.rag, P = r.pose, kH = em.kH, warm = !!em.warm;
  const vest = em.prop('warmer', () => K.garment(em, 'morrisons', warmerSpec(r))), lin = em.prop('lining', () => lining(r)), badge = em.prop('badge', badgeModel), sd19 = em.prop('sticker', () => card(0.05, 0.035, stickerTex(), { side: THREE.DoubleSide })), stand_ = em.prop('stand', standModel), gun = em.prop('gun', gunModel), pf = K.puff(em, 'puff', 10);
  const tins = LEVELS.flatMap((n, l) => Array.from({ length: n }, (_, i) => em.prop('tin' + l + i, tinModel))), tagOn = em.prop('tag', () => card(0.03, 0.021, stickerTex())); if (warm) { tinFall(); return { hand: { L: 'palm', R: 'palm' } }; }
  const { sd, stop } = plan(em, 'shop', shopPlan), NS = sd > 0 ? 'L' : 'R', FS = sd > 0 ? 'R' : 'L', fy = floorAt(r.root.x, r.root.z), wear = ramp(t, 0.03, 0.42) * (1 - ramp(t, 8.45, 8.78)), pop = K.endAt ? ramp(t, 0.02, 0.2) : 1;
  // ---- the beats
  const chik = T_CHIK.reduce((m, a) => Math.max(m, bump(t, a - 0.1, a, a + 0.02, a + 0.14)), 0), price = bump(t, 0.36, 0.78, 1.66, 2.08), setK = bump(t, 1.72, 2.42, 2.86, 3.3), low_ = bump(t, 2.3, 2.7, 2.76, 2.95), proud = bump(t, 2.95, 3.3, 3.45, 3.75), pat = bump(t, 3.46, 3.8, 4.14, 4.42), tap = Math.max(bump(t, T_PAT - 0.1, T_PAT, T_PAT, T_PAT + 0.1), bump(t, T_PAT + 0.12, T_PAT + 0.22, T_PAT + 0.22, T_PAT + 0.32)), eek = bump(t, T_DOWN + 0.1, T_DOWN + 0.3, 4.72, 5.12), shifty = bump(t, 4.95, 5.35, 5.6, 5.8), up_ = bump(t, 5.4, 5.8, 7.86, 8.24), over = ramp(t, 7.2, 7.62), call = up_ * (1 - over), me = up_ * over, hitMe = bump(t, T_ME - 0.09, T_ME, T_ME + 0.03, T_ME + 0.14), end = bump(t, 7.95, 8.15, 8.4, 8.7);
  const hopT = t - T_DOWN - 0.14, hop = hopT > 0 && hopT < 0.36 ? 4 * 0.06 * (hopT / 0.36) * (1 - hopT / 0.36) : 0, lean = Math.max(setK, 0.8 * pat);
  // ---- his body (made again 1 January 2027: his feet never moved):
  //   0.0  shrugs his shoulders into it, up on his toes; 0.4 bent over the tin, and every KER-CHIK goes through him: knees, hips, one side, the other
  //   1.7  a step over to the stack, down into his knees with his tongue out, and on it goes; 2.9 back he steps to see it: PERFECT, a hip out
  //   3.46 one more pat: right in over it, his other leg off the floor behind him; 4.12 and back he leaps; the tins go past his feet and up they come, one, the other
  //   4.95 nobody saw that: a shuffle, a whistle round; 5.5 up on his toes for each BONG, and his hips go with the announcement; 7.72 that one knocks him back on his heels; 8.0 a shrug of a pose
  const st = W8.stood(em), sg = (d) => bump(t - d, 0.8, 0.92, 0.98, 1.14) - bump(t - d, 1.13, 1.25, 1.31, 1.47) + bump(t - d, 1.46, 1.58, 1.64, 1.8), on = bump(t, 0.02, 0.14, 0.2, 0.36) + 0.7 * bump(t, 0.2, 0.32, 0.36, 0.5), stoop = bump(t, 1.82, 2.3, 2.76, 2.96), back_ = bump(t, 2.94, 3.16, 3.34, 3.56), reachIn = bump(t, 3.5, 3.78, 4.06, 4.18), leap = bump(t, T_DOWN + 0.06, T_DOWN + 0.16, T_DOWN + 0.2, T_DOWN + 0.34), crash = bump(t, T_DOWN + 0.04, T_DOWN + 0.22, 4.7, 4.95), dance = (d) => Math.sin((t - d - 4.5) * Math.PI / 0.24) * bump(t, 4.48, 4.6, 5.1, 5.24), bong = bump(t, T_CALL + 0.04, T_CALL + 0.16, T_CALL + 0.24, T_CALL + 0.4) + bump(t, T_CALL + 0.4, T_CALL + 0.52, T_CALL + 0.6, T_CALL + 0.78), groove = (d) => Math.sin((t - d - 6.2) * Math.PI / 0.27) * bump(t, 6.12, 6.3, 7.1, 7.3), rec = bump(t, T_ME - 0.02, T_ME + 0.06, T_ME + 0.1, T_ME + 0.3), nosy = Math.sin((t - 5.0) * 8.6) * shifty;
  const one = (q) => q.map(([a, b, x, z, y, u, wd]) => [a, b, x * sd, z, (y || 0) * sd, u == null ? 0.06 : u, wd || 1]), Nf = W8.paces(kH, one([[0.44, 0.6, 0, 0.02, 0.1, 0.05, 1.2], [1.28, 1.42, 0.01, 0, 0.1, 0.05, 1.2], [1.8, 2.02, 0.1, 0.06, 0.4, 0.07, 1.15], [2.98, 3.14, 0, -0.08, 0.1, 0.07, 1.1], [3.46, 3.64, 0.1, 0.03, 0.45, 0.07], [4.18, 4.4, -0.06, -0.06, 0.1, 0.1, 1.1], [4.72, 4.92, -0.06, -0.06, 0.1, 0.13, 1.1], [5.36, 5.5, -0.05, -0.02, 0, 0.05, 1.05], [7.76, 7.94, 0, -0.05, 0.1, 0.07, 1.1], [8.42, 8.56, 0, 0, 0, 0.04]])), Ff = W8.paces(kH, one([[0.58, 0.72, 0, 0, -0.1, 0.05, 1.2], [0.94, 1.1, 0, 0.02, -0.1, 0.05, 1.25], [2.0, 2.2, 0.06, 0.0, 0.3, 0.07, 1.1], [3.12, 3.28, -0.02, -0.08, -0.1, 0.07, 1.2], [3.62, 4.12, 0.02, -0.12, 0.3, 0.24], [4.18, 4.42, -0.08, -0.08, 0, 0.1, 1.15], [4.5, 4.7, -0.07, -0.08, 0, 0.13, 1.15], [4.96, 5.14, -0.07, -0.06, 0, 0.1, 1.15], [5.5, 5.64, -0.05, -0.02, -0.1, 0.05, 1.05], [7.9, 8.06, -0.03, 0.02, -0.2, 0.06, 1.2], [8.54, 8.68, 0, 0, 0, 0.04]]));
  const wt = W8.steps(_cf, st, t, sd > 0 ? Nf : Ff, sd > 0 ? Ff : Nf, kH), w = Math.max(-1, Math.min(1, 0.7 * wt + 0.9 * sg(0) + sd * (0.5 * stoop - 0.7 * back_ + 0.9 * reachIn - 0.25 * crash - 0.6 * end) + 0.5 * nosy + 0.85 * groove(0))); W8.over(_cf, st, w, 1.05);
  _cf.sway += sd * kH * (0.05 * stoop + 0.07 * reachIn - 0.04 * leap); _cf.shift += kH * (-0.05 * chik - 0.05 * stoop + 0.03 * reachIn - 0.05 * crash - 0.05 * rec + 0.02 * bong - 0.02 * back_); _cf.bob = kH * (0.012 + 0.025 * on - 0.035 * chik - 0.02 * price - 0.11 * stoop - 0.04 * reachIn + 0.03 * bong - 0.02 * Math.abs(groove(0)) - 0.045 * rec - 0.05 * bump(t, T_DOWN + 0.0, T_DOWN + 0.08, T_DOWN + 0.1, T_DOWN + 0.16) - 0.06 * bump(t, T_DOWN + 0.32, T_DOWN + 0.42, T_DOWN + 0.46, T_DOWN + 0.66) - 0.03 * end - 0.02 * shifty) + 1.3 * hop * kH;
  for (const S of ['L', 'R']) { const F = _cf[S], off = Math.max(0, S === 'L' ? -w : w); F.up += 0.7 * hop * kH; F.th = Math.max(F.th, Math.min(0.5, hop * 9), 0.5 * on, 0.5 * bong, 0.28 * off * (price + stoop + back_ + end + Math.abs(groove(0)))); }
  W8.pose(P.pelvis, 0, 3 * price + 5 * chik + 11 * stoop + 13 * reachIn - 4 * crash - 4 * rec, sd * (14 * stoop + 17 * reachIn) + 8 * sg(0) + 9 * groove(0), -7 * w); W8.pose(P.chest, 0, -5 * on + 5 * price + 6 * chik + 14 * stoop + 19 * reachIn - 7 * back_ - 15 * crash - 3 * bong + 9 * rec - 5 * end + 4 * shifty, sd * (24 * stoop + 30 * reachIn + 17 * back_ - 20 * crash) - 7 * sg(0.04) + 9 * Math.sin(t * 19) * on - 8 * groove(0.05) + 6 * nosy, 6 * w - sd * 5 * stoop + sd * 6 * crash + 7 * sg(0.05) + 7 * groove(0.06) + 5 * dance(0.04));
  W8.pose(P.head, 0, 18 * price + 4 * chik + 9 * stoop + 5 * reachIn - 6 * back_ + 18 * crash - 5 * bong + 21 * me * (1 - 0.6 * hitMe) - 9 * rec - 6 * end, sd * (22 * stoop + 20 * reachIn + 24 * back_ + 34 * crash) + 43 * nosy + 5 * sg(0.1) + 9 * groove(0.1), -5 * w + 7 * end + 6 * groove(0.12) + 6 * sg(0.1) + sd * 6 * back_);
  const bob = W8.plant(em, st, _cf), swayed = r.swayX; if (r.legIK) r.swayX /= 1.25;      // (where he'll be drawn: footwork.js real)
  // ---- the stand and its stack (his own side of it), on the floor
  const base = spot(em, sd * 0.56, 0, 0.3), Fq = new THREE.Quaternion().setFromAxisAngle(Y, r.yaw), S0 = plan0(em, base, Fq); stand_.position.copy(S0.p); stand_.quaternion.copy(S0.q); stand_.scale.setScalar(kH * Math.max(0.01, lerp(0.6, 1, pop)));
  const home = tinHome(), top = home[9], F = tinFall(), topW = _v.copy(top).multiplyScalar(kH).applyQuaternion(S0.q).add(S0.p).clone(), wob = bump(t, T_DOWN - 0.22, T_DOWN - 0.1, T_DOWN, T_DOWN + 0.05) * Math.sin((t - T_DOWN) * 34);
  const T = (t - T_DOWN) * FPS, last = Math.round(FPS * FALL);
  tins.forEach((m, i) => { m.visible = pop > 0.05; if (i === 9 && t < T_SET) return; const h = home[i]; let q = _q2.identity(); if (T <= 0) { _v.copy(h); _v.x += 0.006 * wob * (Math.round((h.y - ST_H) / TIN_H)) ; _v.multiplyScalar(lerp(0.6, 1, pop)); } else { const D = F[i].path, fy2 = Math.min(last, T), f = Math.min(stop[i], T), a = Math.floor(f), b = Math.min(last, a + 1), u = f - a, ay = Math.floor(fy2), by = Math.min(last, ay + 1); _v.set(lerp(D[a * 7], D[b * 7], u), lerp(D[ay * 7 + 1], D[by * 7 + 1], fy2 - ay), lerp(D[a * 7 + 2], D[b * 7 + 2], u)); q.set(D[a * 7 + 3], D[a * 7 + 4], D[a * 7 + 5], D[a * 7 + 6]).slerp(_q.set(D[b * 7 + 3], D[b * 7 + 4], D[b * 7 + 5], D[b * 7 + 6]), u); if (sd < 0) { _v.x = -_v.x; q.set(q.x, -q.y, -q.z, q.w); } }
    if (m.parent !== em.scene) em.scene.attach(m); m.position.copy(_v).multiplyScalar(kH).applyQuaternion(S0.q).add(S0.p); m.quaternion.copy(S0.q).multiply(q); m.scale.setScalar(kH); });
  // ---- his hands. The near one: the tin at his chest, over to the top of the stack, let go of, a pat, then thrown up, then behind his back.
  // The far one: the price gun, down on the tin, by his side, to his mouth, to his own chest
  solve(em, 0, bob); const A = anatomy(r).hands, HN = { along: {}, back: {} }, chestAt = W8.pt(em, _cf, 0, sd * 0.06, 1.1 - 0.03 * chik, 0.33, new THREE.Vector3());
  const rest = {}; for (const [S, sx] of SIDES) { let u = [0.2, -1, 0.05], l = [0.12, -0.96, 0.24]; const mx = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)); u = mx(u, [0.62, -0.25, 0.4], eek); l = mx(l, [0.35, 1, 0.45], eek); { const b = Math.sin(Math.PI * eek) * 0.8; l[0] += b; l[2] += b; } if (S === NS) { u = mx(u, [0.25, -0.85, 0.35], proud); l = mx(l, [0.45, 0.1, 0.9], proud); u = mx(u, [0.18, -0.9, -0.42], Math.max(shifty, call)); l = mx(l, [-0.5, -0.7, -0.35], Math.max(shifty, call)); u = mx(u, [0.25, -0.8, 0.45], end); l = mx(l, [0.1, 0.75, 0.65], end); { const b = Math.sin(Math.PI * end) * 0.5; l[2] += b; l[0] += b * 0.5; } }
    em.standArms(S, sx, u, l); rollTo(em, S, mx([-sx, 0, 0.25], [-0.2 * sx, 0.1, 1], eek)); rest[S] = KC.fk(em, 'lArm' + S, A[S].wrist, 0, bob, new THREE.Vector3()); }
  const sxN = NS === 'L' ? 1 : -1, holdTin = t > 0.3 && t < T_SET + 0.03;
  { // (the wrist out from the tin by the tin's own width and the hand's, the way his arm comes to it)
    const from = _v2.set(0, 0, 0).copy(D3(r.yaw, sxN * 0.72, -0.05, -0.62)).normalize().clone(), gripAt = (c, k) => c.clone().addScaledVector(from, 0.105 * kH).add(_v.set(0, k, 0)), W = rest[NS].clone(), k1 = ramp(t, 0.3, 0.62), topG = gripAt(topW, 0.012 * kH); topG.y += 0.09 * kH * (1 - ramp(t, 2.3, T_SET - 0.04)); const setOver = ramp(t, 1.8, 2.42), off = ramp(t, T_SET + 0.03, T_SET + 0.24), away = ramp(t, T_SET + 0.22, 3.45), lift = bump(t, T_SET + 0.14, T_SET + 0.36, T_SET + 0.4, 3.45);
    let k = k1 * (1 - away); W.lerp(gripAt(chestAt, 0), k1); W.lerp(topG, setOver); W.y += 0.1 * kH * Math.sin(Math.PI * clamp01(setOver)) * (1 - ramp(t, 2.4, 2.5)); W.addScaledVector(from, 0.1 * kH * off).lerp(rest[NS], away); W.y += 0.17 * kH * lift;      // (off it sideways, then up and back over it)
    if (k > 0.001 && t < 3.46) easeArm(em, NS, Math.min(ss(k * 2.2), 1), () => { KC.armTo(em, NS, W, D3(r.yaw, sxN * 0.9, -0.75, -0.25, _pole).normalize(), 0, bob); rollTo(em, NS, [-sxN * 0.72, 0, 0.62]); });      // (his palm to the tin, so it's upright in his hand as it is: let go of, his hand has no turning back to do)
    if (pat > 0.001) { const al = D3(r.yaw, sd * 0.55, -0.12, 0.83).normalize(), pw = topW.clone().add(_v.set(0, (TIN_H / 2 - 0.016 + shape(r).palm[NS] / kH + 0.05 * (1 - tap) + 0.1 * Math.sin(Math.PI * Math.min(1, pat * 1.02))) * kH, 0)).addScaledVector(al, -0.085 * kH), w2 = rest[NS].clone().lerp(pw, pat); HN.along[NS] = KC.toBody(em, al); HN.back[NS] = [0, 1, 0]; easeArm(em, NS, Math.min(ss(pat * 1.8), 1), () => { KC.armTo(em, NS, w2, D3(r.yaw, sxN * 0.95, -0.4, -0.3, _pole).normalize(), 0, bob); rollArm(em, NS, HN.along[NS], HN.back[NS]); }); if (pat < 0.6) { HN.along[NS] = undefined; HN.back[NS] = undefined; } } }
  if (holdTin) { K.hold(em, NS, tins[9], 'can', { key: 'can#joebeans', aim: { at: _v3.copy(topW).add(_v.set(0, 50, 0)), axis: '+y' } }); em.at(t, 0.3, 'keep', () => em.onStop(() => tins[9].removeFromParent())); } else if (t < T_SET + 0.3) K.letGo(em, NS);
  const mouth = at('head', _v.set(0, r.parts.head.def.center.y, r.parts.head.def.center.z), new THREE.Vector3()).add(D3(r.yaw, 0, -0.075 * kH, 0.13 * kH, _v2)), chestSpot = spotOnChest(em, r, sd * 0.05 * kH);
  { const sxF = -sxN, W = rest[FS].clone(), lid = chestAt.clone().add(_v.set(0, (TIN_H / 2 + 0.012 + 0.055 * (1 - chik)) * kH, 0)), go = (nz, dir, k) => { if (k <= 0) return; W.lerp(nz.clone().addScaledVector(dir, -0.18 * kH).add(_v.set(0, -0.03 * kH, 0)), k); };
    // (its nozzle on the lid of the tin; under his chin like a microphone, then straight down onto his own chest)
    const wristFor = (nz, dir, far = 0.2) => nz.clone().addScaledVector(dir, -far * kH).add(_v.set(0, -0.03 * kH, 0));
    go(lid, D3(r.yaw, sd * 0.62, -0.5, 0.6).normalize().clone(), price);
    const wc = wristFor(mouth.clone().add(D3(r.yaw, 0, -0.03 * kH, 0.05 * kH, _v)), D3(r.yaw, sd * 0.12, 0.9, -0.3).normalize().clone()), wm = wristFor(chestSpot.p.clone().add(D3(r.yaw, 0, 0, 0.05 * (1 - hitMe) * kH, _v)), D3(r.yaw, sd * 0.8, 0.12, -0.6).normalize().clone(), 0.14);
    wc.lerp(wm, over).add(D3(r.yaw, 0, 0, 0.08 * Math.sin(Math.PI * over) * kH, _v)); W.lerp(wc, up_);
    const k = Math.max(price, up_); if (k > 0.001) easeArm(em, FS, Math.min(ss(k * 1.8), 1), () => { KC.armTo(em, FS, W, D3(r.yaw, sxF * lerp(0.8, 1, over), lerp(-0.9, -0.3, over), lerp(-0.1, 0.3, over), _pole).normalize(), 0, bob); rollTo(em, FS, [-sxF * lerp(1, 0.3, over), 0.05, lerp(0.1, -1, over)]); });
    const aimAt = price > 0.05 ? lid.clone().add(_v.set(0, -0.05, 0)) : up_ > 0.05 ? mouth.clone().add(_v.set(0, 0.02, 0)).lerp(chestSpot.p, over) : null;
    gun.visible = t > 0.26 && t < 8.55; if (gun.visible) K.hold(em, FS, gun, 'pricegun' + FS, aimAt ? { aim: { at: aimAt, axis: '+z', up: '+y' } } : { up: false }); }
  // ---- the clothes, the badge, the stickers
  K.wear(em, vest, wear); if (!em.warm) { putOn(em, lin); lin.visible = wear > 0.6; } const GV = vest.userData.G;
  if (GV && GV.ready && !badge.userData.b) { const f = GV.near(_v.set(-0.085 * kH, r.parts.head.def.a.y - 0.155 * kH, 0.6)), g2 = GV.near(_v.set(sd * 0.05 * kH, chestSpot.y, 0.6)); badge.userData.b = flatOn(f.p, f.n, 0.004 * kH); sd19.userData.b = flatOn(g2.p, g2.n, 0.003 * kH, 0.14); }
  if (badge.userData.b) { K.pin(em, badge, 'chest', badge.userData.b.p, badge.userData.b.q); badge.scale.setScalar(kH); badge.visible = wear > 0.8; if (t > T_ME) { K.pin(em, sd19, 'chest', sd19.userData.b.p, sd19.userData.b.q); sd19.scale.setScalar(kH); } } sd19.visible = t > T_ME && wear > 0.5 && !!badge.userData.b;
  if (tagOn.parent !== tins[9]) { tins[9].add(tagOn); tagOn.position.set(0, TIN_H / 2 - 0.0025, 0); tagOn.rotation.set(-Math.PI / 2, 0, 0.3); } tagOn.visible = t > T_CHIK[0];
  K.puffAt(pf, _v.copy(t < 1 ? _B.chest.p : S0.p).setY(t < 1 ? _B.chest.p.y : fy + 0.1), 0.95 * kH, t < 1 ? (t - 0.02) / 0.5 : (t - T_DOWN - 0.35) / 0.5);
  // ---- his face, the words
  const says = [[0.45, 'BEANS. 19p.', 0.5], [3.12, 'PERFECT.', 0.45], [4.42, 'AH NO.', 0.4], [T_CALL + 0.1, '*BING BONG*', 0], [6.2, 'CLEAN UP ON AISLE FOUR.', 1.0], [8.0, 'BARGAIN.', 0.4]], talk = says.reduce((m, [a, , d]) => Math.max(m, t > a && t < a + d ? 0.3 + 0.4 * Math.abs(Math.sin((t - a) * 12)) : 0), 0);
  K.face(em, { jaw: Math.max(talk, 0.8 * eek), brow: 0.55 * proud + 0.9 * eek - 0.35 * price - 0.3 * low_ + 0.4 * shifty + 0.5 * end, smile: Math.max(0.9 * proud, 0.95 * end, 0.2 * price), surprise: 0.95 * eek, blink: 0.35 * low_ + 0.6 * hitMe, sad: 0.4 * bump(t, 4.9, 5.05, 5.3, 5.5) });
  says.forEach(([a, l], i) => em.at(t, a, 's' + i, () => em.say(l, null, i === 1 ? 'ting' : i === 3 ? 'ding' : i === 4 ? 'radio' : i === 5 ? 'crowd_laugh' : null))); em.at(t, T_CALL + 0.42, 'bong', () => em.say('', null, 'bell'));
  [...T_CHIK, T_ME].forEach((a, i) => em.at(t, a, 'k' + i, () => em.say(i === 3 ? '*KER-CHIK*' : '', null, 'ratchet'))); em.at(t, T_SET, 'set', () => em.say('', null, 'clink')); em.at(t, T_PAT, 'p1', () => em.say('', null, 'hit_metal')); em.at(t, T_DOWN + 0.1, 'cr', () => em.say('*CRASH*', null, 'glass_stack'));
  for (let i = 0; i < 10; i += 2) for (const [n, h] of F[i].hits.slice(0, 2).entries()) em.at(t, T_DOWN + h, 'h' + i + n, () => em.say('', null, 'hit_metal'));
  r.swayX = swayed;
  return { hand: { L: NS === 'L' && holdTin || FS === 'L' && gun.visible ? undefined : 'palm', R: NS === 'R' && holdTin || FS === 'R' && gun.visible ? undefined : 'palm' }, along: HN.along, back: HN.back, bob };
}
// the stand stays where it was put, however he moves (once a go)
function plan0(em, p, q) { const s = em._joeStand; if (s && s.marks === em.marks) return s; return (em._joeStand = { marks: em.marks, p: p.clone(), q: q.clone() }); }
// a point on the front of his chest (world, solve()'s pose), just off his body warmer
function spotOnChest(em, r, x) { const kH = em.kH, y = r.parts.head.def.a.y - 0.25 * kH, s = K.surface(r, x, y, 0.03 * kH); return { y, p: at('chest', _v.copy(s.p).addScaledVector(s.n, 0.02 * kH), new THREE.Vector3()) }; }
// something flat on his clothes: at p, facing out along n, its top up; `turn`ed a little
function flatOn(p, n, off, turn = 0) { const z = new THREE.Vector3(n.x, n.y, n.z).normalize(), x = new THREE.Vector3().crossVectors(Y, z).normalize(), y = new THREE.Vector3().crossVectors(z, x); return { p: new THREE.Vector3(p.x, p.y, p.z).addScaledVector(z, off), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).multiply(new THREE.Quaternion().setFromAxisAngle(Z, turn)) }; }
