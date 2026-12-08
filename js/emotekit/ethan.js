// ETHAN's emotes (group B emote overhaul, 2.31.315): FIFA RAGE, PEPSI MAX PILE, BARGAIN BUCKET, HALA MADRID.
// Every prop is built once for the whole game (kitb.js once/geo/tex: shared shapes, materials and pictures), so a room
// full of Ethans costs a few scene nodes each. All motion is worked out from t alone (multiplayer: everyone plays it
// from the emote's id and start), the controller's flight and the can and the bones thrown included.
import * as THREE from 'three';
import * as K from './kitb.js';
import { part, merge } from '../geo.js';
const { ramp, lin, mixv, outBack, hash, X, Y, Z } = K;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3(), _v6 = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _hq = new THREE.Quaternion(), _e = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------- held things
const CHAR0 = { c: { rag: { yaw: 0 } } };      // (a stand-in facing +z: a hand's turn in the character's own frame)
const charHandQ = (along, back) => K.handQ(CHAR0, along, back, new THREE.Quaternion());
const eq = (r) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2]));
// a prop's own turn in the hand (hold()'s `extra`), from how the hand and the prop each sit in the character's frame
const inHandQ = (along, back, propQ) => charHandQ(along, back).invert().multiply(propQ);
// where a prop's origin goes in the hand (hold()'s `at`) so its point `p` (its own frame) sits at `palm` (the hand's)
const atFor = (palm, p, q) => { const v = new THREE.Vector3(...p).applyQuaternion(q).divideScalar(1.02); return [palm[0] - v.x, palm[1] - v.y, palm[2] - v.z]; };
// a point of a held prop (its own frame) in the hand's frame, for reach()
const atOf = (at, p, q) => { const v = new THREE.Vector3(...p).applyQuaternion(q).divideScalar(1.02); return [at[0] + v.x, at[1] + v.y, at[2] + v.z]; };
// where a held prop is (and how it's turned) when the hand's point `handAt` is on `point`, turned by along/back: hold()'s
// sums, for the moment it's let go of (what's thrown starts from exactly where it was in the hand)
function heldAt(em, point, handAt, along, back, propAt, propQ, outP, outQ) {
  K.handQ(em, along, back, outQ); outP.set(propAt[0] - handAt[0], propAt[1] - handAt[1], propAt[2] - handAt[2]).multiplyScalar(em.kH * 1.02).applyQuaternion(outQ).add(point);
  outQ.multiply(propQ); return outP; }
// a point on his head (from its middle, in the head's frame, metres for a 1.68m body) as it is this frame
function onHeadPt(em, x, y, z, out, bob = 0) { K.headFK(em, bob, out, _hq); return out.add(_v6.set(x, y, z).multiplyScalar(em.kH).applyQuaternion(_hq)); }
const dirN = (a, b, k) => { const v = mixv(a, b, k), l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// a rounded box on a 2D canvas (no roundRect on older phones)
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

// ---------------------------------------------------------------- FIFA RAGE
// a white games controller: the body and its grips, the black middle round the two sticks, the touch pad, the d-pad,
// the four face buttons (triangle, cross, circle, square), the shoulder buttons, the blue light. Its own frame: x to his
// left, y up out of its face, z away from him
const padGeo = () => K.geo('eth_pad', () => { const p = [], W = 0xeceef2, B = 0x1b1c20, G = 0x2c2e35;
  const add = (g, c, pos, rot) => p.push(part(g, c, pos, rot));
  add(K.rbox(0.13, 0.024, 0.058, 0.011), W, [0, 0, 0.004]);
  add(K.rbox(0.074, 0.008, 0.046, 0.006), B, [0, 0.009, -0.002]);
  for (const sx of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.019, 0.05, 4, 12), W, [sx * 0.056, -0.008, -0.03], [1.15, 0, -sx * 0.32]);
    add(new THREE.CylinderGeometry(0.0105, 0.0125, 0.012, 16), G, [sx * 0.024, 0.016, -0.012]); add(new THREE.CylinderGeometry(0.0115, 0.0115, 0.004, 16), B, [sx * 0.024, 0.023, -0.012]);
    add(K.rbox(0.03, 0.007, 0.012, 0.003), B, [sx * 0.048, 0.009, 0.032]); }
  add(K.rbox(0.056, 0.004, 0.03, 0.0019), W, [0, 0.0135, 0.014]);
  add(new THREE.BoxGeometry(0.02, 0.004, 0.0065), G, [0.047, 0.013, 0.012]); add(new THREE.BoxGeometry(0.0065, 0.004, 0.02), G, [0.047, 0.013, 0.012]);
  for (const [x, z, c] of [[-0.047, 0.022, 0x3fbf6a], [-0.047, 0.002, 0x4f8cf0], [-0.057, 0.012, 0xe8505e], [-0.037, 0.012, 0xe07ac0]]) add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.005, 12), c, [x, 0.013, z]);
  return merge(p); });
const padLight = () => K.geo('eth_padL', () => merge([-1, 1].map(sx => new THREE.BoxGeometry(0.0022, 0.0022, 0.028).translate(sx * 0.0292, 0.0136, 0.014))));
function padMesh() { const g = new THREE.Group(); g.add(K.mesh(padGeo(), K.VCP(60, 0x444444))); g.add(K.mesh(padLight(), K.basic('eth_padLM', { color: 0x3d7bff }))); return g; }
// held: a grip in each hand, the thumbs on the sticks, its face tipped up to him
const PAD_TILT = new THREE.Quaternion().setFromAxisAngle(X, -0.8), PALM = [0, -0.024, -0.07];
const AL_R = [0.4, -0.25, 0.88], BK_R = [-0.6, 0.75, -0.1], AL_L = [-0.4, -0.25, 0.88], BK_L = [0.6, 0.75, -0.1];
const GRIP_R = [-0.058, -0.017, -0.05], GRIP_L = [0.058, -0.017, -0.05];
const PAD_Q = inHandQ(AL_R, BK_R, PAD_TILT), PAD_AT = atFor(PALM, GRIP_R, PAD_Q);
// up over his head (UP), slammed down (let go of at REL), the arm carrying on (FOL); his hands on his head after
const W_UP = { p: [-0.2, 1.93, -0.1], al: [0.1, 0.75, -0.65], bk: [-0.15, 0.62, 0.75] }, W_REL = { p: [-0.22, 1.38, 0.3], al: [-0.35, -0.35, 0.87], bk: [-0.3, 0.92, 0.2] }, W_FOL = { p: [-0.36, 1.0, 0.3], al: [-0.3, -0.75, 0.6], bk: [-0.4, 0.6, 0.7] };
const THROW = [-0.35, 0, 0.94];      // (slammed down at the floor by his right foot, where the camera sees it land)
const T_REL = 3.12, PAD_R = 0.1, PAD_REST = 0.042;
const HEAD_AL = (sx) => [-sx * 0.85, 0.3, -0.15], HEAD_BK = (sx) => [sx * 0.35, 0.92, 0.1];
export function fifa(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.2, yaw = r.yaw;
  // 0-2.45 thumbs going, leaning in, getting angrier; 2.45 up over his head in his right hand; 3.12 slammed down in
  // front of him: it hits the floor, bounces and skids; 3.3 both hands on his head, shaking it
  const on = ramp(t, 0.02, 0.3), lean = ramp(t, 0.3, 2.2), wind = ramp(t, 2.45, 2.85), whip = ramp(t, 2.92, T_REL), thrown = t >= T_REL;
  const rel = thrown ? 1 - ramp(t, 3.3, 3.55) : whip, fol = thrown ? ramp(t, T_REL, 3.24) * (1 - ramp(t, 3.3, 3.55)) : 0;
  const after = ramp(t, 3.25, 3.65) * (1 - ramp(t, D - 0.55, D - 0.15)), two = on * (1 - ramp(t, 2.4, 2.6)), shake = Math.sin(t * 31) * 0.006 * lean * (1 - wind);
  em.legsStand(0.12);
  P.chest.setFromAxisAngle(X, 0.12 + 0.14 * lean * (1 - wind) - 0.25 * wind * (1 - whip) + 0.3 * whip * (1 - after) + 0.08 * after).multiply(_q.setFromAxisAngle(Y, (0.25 * wind - 0.35 * whip) * (1 - after)));
  P.head.setFromAxisAngle(X, 0.32 + 0.1 * lean - 0.6 * wind + 0.55 * whip * (1 - after) + 0.05 * after).multiply(_q.setFromAxisAngle(Y, Math.sin(t * 5) * 0.3 * after)).multiply(_q.setFromAxisAngle(Z, Math.sin(t * 9) * 0.04 * lean * (1 - wind)));
  const UPA = [0.55, 0.45, 0.35], UPL = [-0.35, 0.85, 0.2];      // (arms up round his head: where the hands-on-head reach starts from)
  em.standArms('R', -1, mixv([0.2, -0.85, 0.4], UPA, after), mixv([-0.25, 0.1, 1], UPL, after)); em.standArms('L', 1, mixv(mixv([0.3, -0.92, 0.15], [0.2, -0.85, 0.4], two), UPA, after), mixv(mixv([0.12, -0.75, 0.62], [-0.25, 0.1, 1], two), UPL, after));
  // the pad in front of his belly, a hand on each grip (the arms worked back from where it is)
  const c = K.at(em, 0, 1.04 + shake, 0.3, _v), pq = _q2.setFromAxisAngle(Y, yaw).multiply(PAD_TILT);
  if (on > 0 && wind < 1) K.reach(em, 'R', _v2.set(...GRIP_R).multiplyScalar(s).applyQuaternion(pq).add(c), PALM, AL_R, BK_R, K.dirW(em, -0.8, -0.5, -0.2, _v4), on);
  if (two > 0) K.reach(em, 'L', _v2.set(...GRIP_L).multiplyScalar(s).applyQuaternion(pq).add(c), PALM, AL_L, BK_L, K.dirW(em, 0.8, -0.5, -0.2, _v4), two);
  if (wind > 0 && !thrown) K.reach(em, 'R', K.at(em, ...W_UP.p, _v2), PALM, W_UP.al, W_UP.bk, K.dirW(em, -1, 0.1, -0.4, _v4), wind);
  if (rel > 0) K.reach(em, 'R', K.at(em, ...W_REL.p, _v2), PALM, W_REL.al, W_REL.bk, K.dirW(em, -1, -0.4, -0.2, _v4), rel);
  if (fol > 0) K.reach(em, 'R', K.at(em, ...W_FOL.p, _v2), PALM, W_FOL.al, W_FOL.bk, K.dirW(em, -1, -0.4, 0, _v4), fol);
  if (after > 0) for (const [S, sx] of [['L', 1], ['R', -1]]) K.reach(em, S, onHeadPt(em, sx * 0.07, 0.095, -0.01, _v2), [0, -0.026, -0.068], HEAD_AL(sx), HEAD_BK(sx), K.dirW(em, sx, 0.15, 0.35, _v4), after);
  // the hands' turns, as the arms above
  let aR = AL_R, bR = BK_R, aL = AL_L, bL = BK_L;
  if (wind > 0 && !thrown) { aR = dirN(aR, W_UP.al, wind); bR = dirN(bR, W_UP.bk, wind); }
  if (rel > 0) { aR = dirN(aR, W_REL.al, rel); bR = dirN(bR, W_REL.bk, rel); }
  if (fol > 0) { aR = dirN(aR, W_FOL.al, fol); bR = dirN(bR, W_FOL.bk, fol); }
  aL = dirN([0.1, -0.75, 0.62], aL, two); bL = dirN([0.95, 0.1, -0.2], bL, two);
  if (after > 0) { aR = dirN(aR, HEAD_AL(-1), after); bR = dirN(bR, HEAD_BK(-1), after); aL = dirN(aL, HEAD_AL(1), after); bL = dirN(bL, HEAD_BK(1), after); }
  // the pad: in his hands, then (from T_REL) flying: from where it left his hand, down onto the floor, a bounce, a skid
  const pad = em.prop('pad', padMesh), u = pad.userData; pad.visible = t < D - 0.2;
  u.k = Math.max(0.01, outBack(lin(t, 0, 0.25)) * (1 - lin(t, D - 0.45, D - 0.2)));
  const f = K.dirW(em, ...THROW, _v4).normalize(), g = 9.8 * s, vf = 0.7 * s, vy = -1.5 * s, P0 = heldAt(em, K.at(em, ...W_REL.p, _v2), PALM, W_REL.al, W_REL.bk, PAD_AT, PAD_Q, _v3, _q3);
  const land = K.floorY(P0.x + f.x * 0.45 * s, P0.z + f.z * 0.45 * s) + PAD_R * s, tl = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, P0.y - land))) / g;
  if (!thrown) K.hold(em, pad, 'R', PAD_AT, null, PAD_Q);
  else { u.hold = null; const tau = t - T_REL, pos = pad.position;
    if (tau < tl) { pos.copy(P0).addScaledVector(f, vf * tau); pos.y = P0.y + vy * tau - 0.5 * g * tau * tau; pad.quaternion.copy(_q3).multiply(_q.setFromEuler(_e.set(tau * 9, tau * 3, tau * 6))); }
    else { const w = tau - tl, k = 1 - Math.exp(-w * 4), settle = ramp(w, 0, 0.55);
      pos.copy(P0).addScaledVector(f, vf * tl + 0.12 * s * k); pos.y = land + (PAD_REST - PAD_R) * s * settle + K.bounces(w / 0.7, 3, 0.35) * 0.13 * s;
      pad.quaternion.copy(_q3).multiply(_q.setFromEuler(_e.set(tl * 9 + 4 * k, tl * 3, tl * 6 + 2 * k))).slerp(_q2.setFromAxisAngle(Y, yaw + 2.2), settle); }
    pad.scale.setScalar(s * u.k); }
  K.face(em, { jaw: Math.max(K.talk(t, 0.9, 0.6, 0.7), K.talk(t, 1.8, 0.9, 0.6), K.talk(t, 2.5, 0.9, 0.9), 0.1 * lean * (1 - wind), 0.3 * after), brow: -0.7 * lean * (1 - after) + 0.5 * after, shut: 0.15 * after });
  em.at(t, 0.9, 'a', () => em.say('COME ON!!')); em.at(t, 1.8, 'b', () => em.say('THAT\'S NEVER OFFSIDE!')); em.at(t, 2.5, 'c', () => em.say('THIS GAME IS RIGGED!'));
  em.at(t, T_REL + tl, 'd', () => em.say('', null, 'smash'));
  const thumb = 0.2 + 0.22 * Math.abs(Math.sin(t * 17)) * (1 - wind), held = !thrown;
  return { hand: { R: held ? { ...K.GRIP.pad, thumb } : after > 0.3 ? K.GRIP.flat : 'open', L: two > 0.5 ? { ...K.GRIP.pad, thumb: 0.2 + 0.22 * Math.abs(Math.sin(t * 13 + 1)) } : after > 0.3 ? K.GRIP.flat : thrown ? 'open' : K.GRIP.fist },
    along: { R: aR, L: aL }, back: { R: bR, L: bL } };
}

// ---------------------------------------------------------------- PEPSI MAX PILE
// a can of Pepsi Max: one spun shape (the bottom's dome and rim, the side, the neck, the lid) with one picture (the
// side's label round the middle of it: black, the globe, pepsi, MAX; brushed aluminium top and bottom)
const canTex = () => K.tex('eth_pepsi', 512, 256, (g, w, h) => {
  const al = g.createLinearGradient(0, 0, 0, h * 0.12); al.addColorStop(0, '#9da3aa'); al.addColorStop(1, '#dde1e5'); g.fillStyle = al; g.fillRect(0, 0, w, h);
  const y0 = h * 0.12, y1 = h * 0.88, lh = y1 - y0; g.fillStyle = '#07080b'; g.fillRect(0, y0, w, lh);
  const sh = g.createLinearGradient(0, y0, 0, y1); sh.addColorStop(0, 'rgba(255,255,255,0.1)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,0.07)'); g.fillStyle = sh; g.fillRect(0, y0, w, lh);
  for (const cx of [w * 0.25, w * 0.75]) {      // (twice round: one side always shows)
    const cy = y0 + lh * 0.5, R = lh * 0.19; g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.fillStyle = '#ffffff'; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    g.fillStyle = '#e4002b'; g.beginPath(); g.moveTo(cx - R, cy - R); g.lineTo(cx + R, cy - R); g.lineTo(cx + R, cy - R * 0.2); g.bezierCurveTo(cx + R * 0.3, cy + R * 0.05, cx - R * 0.3, cy - R * 0.6, cx - R, cy - R * 0.05); g.fill();
    g.fillStyle = '#004b93'; g.beginPath(); g.moveTo(cx - R, cy + R); g.lineTo(cx + R, cy + R); g.lineTo(cx + R, cy + R * 0.2); g.bezierCurveTo(cx + R * 0.2, cy + R * 0.5, cx - R * 0.4, cy - R * 0.15, cx - R, cy + R * 0.3); g.fill(); g.restore();
    K.txt(g, 'pepsi', cx, y0 + lh * 0.16, lh * 0.15, '#ffffff', { font: 'Arial, sans-serif', weight: 700 });
    K.txt(g, 'MAX', cx, y0 + lh * 0.82, lh * 0.18, '#2f7bff', { font: '"Arial Black", Arial, sans-serif' });
    K.txt(g, 'ZERO SUGAR', cx, y0 + lh * 0.95, lh * 0.07, '#ffffff', { font: 'Arial, sans-serif', weight: 700 }); }
});
const CAN = [[0, -0.056], [0.02, -0.053], [0.026, -0.0605], [0.03, -0.059], [0.033, -0.052], [0.033, -0.045], [0.033, 0.045], [0.0315, 0.052], [0.0285, 0.0575], [0.0285, 0.0612], [0.0265, 0.0612], [0.026, 0.0565], [0, 0.0565]];
const canGeo = () => K.geo('eth_can', () => { const g = K.lathe(CAN, 28), U = g.attributes.uv, n = CAN.length;
  for (let i = 0; i < U.count; i++) { const j = i % n; U.setY(i, j === 5 ? 0.12 : j === 6 ? 0.88 : j < 5 ? 0.03 : 0.97); }      // (the label on the side only)
  return g; });
const canMat = () => K.phong('eth_canM', { map: canTex(), shininess: 80, specular: 0x777777 });
const canMesh = () => K.mesh(canGeo(), canMat());
// the pile of empties: a pyramid of 15 cans with crushed ones round the bottom, one shape for the lot
const PILE = [-0.44, 0.3];
const pileGeo = () => K.geo('eth_pile', () => { const parts = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), e = new THREE.Euler(); let i = 0;
  for (let row = 0; row < 5; row++) for (let k = 0; k < 5 - row; k++) { const g = canGeo().clone(); q.setFromAxisAngle(Y, i * 1.3); m.compose(new THREE.Vector3((k - (4 - row) / 2) * 0.068 + Math.sin(i * 7) * 0.003, 0.0606 + row * 0.1222, Math.sin(i * 5) * 0.005), q, sc.set(1, 1, 1)); g.applyMatrix4(m); parts.push(g); i++; }
  for (let k = 0; k < 8; k++) { const g = canGeo().clone(), a = k * 2.3 + 0.4; q.setFromEuler(e.set(0.2 * Math.sin(k), k * 2.1, Math.PI / 2)); m.compose(new THREE.Vector3(Math.sin(a) * 0.22 - 0.05, 0.036, 0.05 + Math.cos(a) * 0.16), q, sc.set(1.1, 0.42, 0.8)); g.applyMatrix4(m); parts.push(g); }
  return merge(parts); });
const PILE_TOP = 0.0606 + 4 * 0.1222 + 0.0612;
// the can in his right hand: its side in his palm, the lid by his thumb; tipped up to his lip by its near rim
const CAN_AT = [-0.005, -0.045, -0.062], CAN_Q = eq([0, 0, Math.PI / 2]), CAN_RIM = atOf(CAN_AT, [0, 0.0612, 0.0255], CAN_Q), HPALM = [0, -0.03, -0.065];
const C_CH = { p: [-0.12, 1.24, 0.3], al: [0.25, 0.05, 0.97], bk: [-0.97, 0, 0.25] }, C_UP = { p: [-0.3, 1.66, -0.06], al: [0.1, 0.9, -0.3], bk: [-0.3, 0, -1] }, C_REL = { p: [-0.42, 1.6, 0.22], al: [-0.2, 0.9, 0.1], bk: [-0.4, 0, -1] };
const T_LOB = 3.2, LOB = 0.55;
export function pepsi(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.0, yaw = r.yaw;
  // 0.25-0.8 the can up to his lip; 0.8-2.45 down in one (tipping further, his head going back); 2.45-2.72 down to
  // his chest and crushed in his fist (CRUNCH); 2.8 cocked by his ear; 3.02-3.2 lobbed onto the pile of empties by his
  // right foot (on top of it at 3.75); 3.85 the count
  const hold0 = ramp(t, 0.02, 0.25), up = ramp(t, 0.25, 0.8) * (1 - ramp(t, 2.45, 2.7)), glug = ramp(t, 0.8, 2.45), crush = ramp(t, 2.6, 2.72);
  const cock = ramp(t, 2.78, 3.0), sw = ramp(t, 3.02, T_LOB), gone = t >= T_LOB, relax = gone ? ramp(t, 3.35, 3.9) : 0, a = 0.35 + 1.45 * glug;
  em.legsStand(0.11); em.standArms('L', 1, [0.22, -1, 0.05], [0.22, -1, 0.15]);
  P.head.setFromAxisAngle(X, -0.55 * glug * up - 0.1 * up + 0.12 * crush * (1 - cock) - 0.1 * cock * (1 - relax)).multiply(_q.setFromAxisAngle(Y, -0.45 * sw * (1 - relax)));
  P.chest.setFromAxisAngle(X, -0.12 * glug * up + 0.05 * crush).multiply(_q.setFromAxisAngle(Y, (0.2 * cock - 0.4 * sw) * (1 - relax)));
  em.standArms('R', -1, [0.18, -1, 0.1], [0.1, -1, 0.2]);
  // the right arm: the can held in front of his chest, up to his lip, crushed, cocked, lobbed, then down
  const drink = [0, Math.sin(a), Math.cos(a)], dback = [-1, 0, 0], ch = hold0 * (1 - relax);
  if (ch > 0) K.reach(em, 'R', K.at(em, ...C_CH.p, _v), HPALM, C_CH.al, C_CH.bk, K.dirW(em, -0.8, -0.8, -0.1, _v4), ch);
  if (up > 0) K.reach(em, 'R', K.mouth(em, -0.004, 0.003, _v), CAN_RIM, drink, dback, K.dirW(em, -0.8, -0.8, -0.1, _v4), up);
  if (cock > 0 && !gone) K.reach(em, 'R', K.at(em, ...C_UP.p, _v), HPALM, C_UP.al, C_UP.bk, K.dirW(em, -1, -0.3, 0, _v4), cock);
  const rl = gone ? 1 - relax : sw;
  if (rl > 0) K.reach(em, 'R', K.at(em, ...C_REL.p, _v), HPALM, C_REL.al, C_REL.bk, K.dirW(em, -1, -0.4, 0, _v4), rl);
  let aR = dirN(C_CH.al, drink, up), bR = dirN(C_CH.bk, dback, up);
  if (cock > 0 && !gone) { aR = dirN(aR, C_UP.al, cock); bR = dirN(bR, C_UP.bk, cock); }
  if (rl > 0) { aR = dirN(aR, C_REL.al, rl); bR = dirN(bR, C_REL.bk, rl); }
  // the pile by his right foot, there from the start
  const pile = em.prop('pile', () => K.mesh(pileGeo(), canMat())), pk = Math.max(0.01, outBack(lin(t, 0, 0.35)) * (1 - lin(t, D - 0.4, D - 0.15)));
  K.onFloor(em, PILE[0], PILE[1], pile.position); pile.rotation.set(0, yaw, 0); pile.scale.setScalar(s * pk); pile.visible = t < D - 0.15;
  const can = em.prop('can', canMesh), ck = Math.max(0.01, outBack(lin(t, 0, 0.25)) * (1 - lin(t, D - 0.4, D - 0.15))); can.visible = t < D - 0.15;
  const cs = (k) => can.scale.set(s * k * (1 + 0.12 * crush), s * k * (1 - 0.55 * crush), s * k * (1 - 0.18 * crush));
  if (!gone) { K.hold(em, can, 'R', CAN_AT, null, CAN_Q); K.late(em, () => cs(ck)); }
  else { // (lobbed: from where it left his hand, an arc onto the top of the pile, turning over twice; then it lies there)
    can.userData.hold = null; const P0 = heldAt(em, K.at(em, ...C_REL.p, _v2), HPALM, C_REL.al, C_REL.bk, CAN_AT, CAN_Q, _v3, _q3);
    const top = K.onFloor(em, PILE[0], PILE[1], _v); top.y += (PILE_TOP + 0.037) * s; const k = lin(t, T_LOB, T_LOB + LOB);
    can.position.lerpVectors(P0, top, k).addScaledVector(UP, Math.sin(Math.PI * k) * 0.4 * s);
    can.quaternion.slerpQuaternions(_q3, _q2.setFromAxisAngle(Y, yaw + 0.4).multiply(_q.setFromAxisAngle(Z, Math.PI / 2)), ramp(k, 0, 1)).multiply(_q.setFromAxisAngle(X, Math.PI * 4 * k)); cs(ck); }
  K.face(em, { jaw: Math.max(0.3 * up * (1 - 0.4 * glug), K.talk(t, 2.62, 0.3, 0.4), K.talk(t, 3.85, 1.0)), shut: 0.7 * glug * up, brow: 0.3 * glug * up - 0.4 * crush * (1 - cock) });
  em.at(t, 0.9, 'g', () => em.say('', null, 'slurp')); em.at(t, 2.62, 'c', () => em.say('CRUNCH!', null, 'crunch'));
  em.at(t, T_LOB + LOB, 'l', () => em.say('', null, 'clack')); em.at(t, 3.85, 'p', () => em.say('THAT\'S 4,000, LADS', null, 'coin'));
  return { hand: { L: 'open', R: gone ? 'open' : crush > 0.5 ? K.GRIP.fist : K.GRIP.can }, along: { R: aR }, back: { R: bR } };
}

// ---------------------------------------------------------------- BARGAIN BUCKET
// the bucket: red and white stripes, a white band top and bottom, KFC and BARGAIN BUCKET on a red badge each side;
// piled up with fried chicken
const bucketTex = () => K.tex('eth_bucket', 768, 256, (c, w, h) => { for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#c8102e'; c.fillRect(i * w / 32, 0, w / 32 + 1, h); }
  c.fillStyle = '#ffffff'; c.fillRect(0, h * 0.04, w, h * 0.07); c.fillRect(0, h * 0.89, w, h * 0.11);
  for (const cx of [w * 0.25, w * 0.75]) { rr(c, cx - 104, h * 0.25, 208, h * 0.5, 20); c.fillStyle = '#c8102e'; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.stroke();
    K.txt(c, 'KFC', cx, h * 0.42, 62, '#ffffff'); K.txt(c, 'BARGAIN BUCKET', cx, h * 0.62, 24, '#ffffff', { max: 184 }); } });
const BKT = [[0.0001, -0.11], [0.094, -0.11], [0.096, -0.105], [0.128, 0.105], [0.134, 0.112], [0.131, 0.114], [0.124, 0.108], [0.092, -0.1], [0.0001, -0.1]];
const bucketGeo = () => K.geo('eth_bkt', () => { const g = K.lathe(BKT, 32), U = g.attributes.uv, n = BKT.length;
  for (let i = 0; i < U.count; i++) { const j = i % n; U.setY(i, j === 2 ? 0 : j === 3 ? 1 : 0.92); }      // (the print on the outside, white elsewhere)
  return g; });
// fried chicken: a crumbed, lumpy drumstick (the meat narrowing to the bone, crumbs all over) and its bone and
// knuckle; bitten once, twice (the meat inside showing). Meat at the origin, the bone up +y
const CRUST = 0xb8692a, MEAT_IN = 0xf0d9b5;
function meatParts(bite) { const R = K.rnd(3), cut = [-9, -0.026, -0.004][bite], sl = [0, 0.25, 0.3][bite], thin = [1, 1, 0.86][bite], parts = [];
  const m = new THREE.SphereGeometry(0.034, 16, 12); m.scale(1, 1.4, 1); const P = m.attributes.position, col = new Float32Array(P.count * 3), cr = new THREE.Color(CRUST), ci = new THREE.Color(MEAT_IN);
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const n = 1 + 0.07 * Math.sin(x * 210 + y * 130) * Math.cos(z * 190 - y * 80), tp = y > 0 ? 1 - 0.5 * Math.pow(y / 0.0476, 1.5) : 1;
    x *= n * tp * thin; z *= n * tp * thin; const yc = cut + sl * x, c = y < yc ? ci : cr; if (y < yc) y = yc; P.setXYZ(i, x, y, z); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  m.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.deleteAttribute('uv'); m.computeVertexNormals(); parts.push(m.toNonIndexed()); m.dispose();
  for (let i = 0; i < 16; i++) { const a = R() * 7, y = (R() - 0.5) * 0.075, rad = 0.031 * (y > 0 ? 1 - 0.5 * Math.pow(y / 0.0476, 1.5) : 1) * thin, x = Math.cos(a) * rad, sz = 0.008 + R() * 0.006;
    if (y - sz < cut + sl * x + 0.004) continue; parts.push(part(new THREE.SphereGeometry(sz, 6, 4), R() > 0.5 ? 0xc9802f : 0x9a531c, [x, y, Math.sin(a) * rad])); }
  return parts; }
const boneParts = () => [part(new THREE.CylinderGeometry(0.0062, 0.0085, 0.052, 8), 0xf1e6d2, [0, 0.062, 0]), part(new THREE.SphereGeometry(0.0115, 8, 6), 0xf4ead8, [-0.004, 0.091, 0]), part(new THREE.SphereGeometry(0.0095, 8, 6), 0xf4ead8, [0.006, 0.094, 0])];
const meatGeo = (b) => K.geo('eth_meat' + b, () => merge(meatParts(b)));
const boneGeo = () => K.geo('eth_boneG', () => merge(boneParts()));
const drumGeo = () => K.geo('eth_drum', () => merge([...meatParts(0), ...boneParts()]));
const gnawedGeo = () => K.geo('eth_gnawed', () => merge([...boneParts(), part(new THREE.SphereGeometry(0.014, 8, 6), 0xa86a3a, [0, 0.03, 0], [0, 0, 0], [1, 1.3, 1]), part(new THREE.SphereGeometry(0.009, 6, 4), 0xe8cfa6, [0.006, 0.022, 0.006])]));
const N_PIECE = 9;
function bucketMesh() { const g = new THREE.Group(); g.add(K.mesh(bucketGeo(), K.lamb('eth_bktM', { map: bucketTex() })));
  for (let i = 0; i < N_PIECE; i++) { const d = K.mesh(drumGeo(), K.VC()), rad = i % 3 ? 0.06 : 0.02; d.position.set(Math.cos(i * 2.4) * rad, 0.1 + (i % 3) * 0.02, Math.sin(i * 2.4) * rad); d.rotation.set(Math.sin(i) * 1.1 + 0.4, i * 1.7, Math.cos(i) * 1.1); d.name = 'piece' + i; g.add(d); }
  return g; }
function drumMesh() { const g = new THREE.Group(), m = K.mesh(meatGeo(0), K.VC()); m.name = 'meat'; g.add(m); g.add(K.mesh(boneGeo(), K.VC())); return g; }
// held: the bucket on his left palm (palm up, a badge to the front); a drumstick by its bone in his right fist, the
// meat out by his thumb, bitten at its tip
const B_PALM = [0, -0.025, -0.07], BKT_Q = eq([Math.PI, Math.PI / 2, 0]), BKT_AT = atFor(B_PALM, [0, -0.11, 0], BKT_Q), B_AL = [-0.2, 0.05, 0.98], B_BK = [0, -1, 0.05], B_PT = [0.1, 1.0, 0.32];
const DRUM_Q = eq([0, 0, -Math.PI / 2]), DRUM_AT = atFor([0, -0.02, -0.065], [0, 0.075, 0], DRUM_Q), BITE_AT = atOf(DRUM_AT, [0, -0.044, 0], DRUM_Q);
const K_IN = { al: [0.2, -0.7, 0.68], bk: [-0.3, 0.65, 0.7] }, K_EAT = { al: [1, 0.1, 0.1], bk: [0.05, 1, -0.1] }, K_TOSS = { p: [-0.32, 1.72, -0.04], al: [0.1, 0.85, -0.5], bk: [-0.4, 0.4, 0.8] }, K_REST = { al: [0.3, -0.2, 0.93], bk: [-0.9, 0.3, 0.2] };
const K_LICK = { al: [0.15, 0.75, -0.6], bk: [0.05, 0.6, 0.8] }, POINT = { thumb: 0.65, index: 0.05, middle: 0.95, ring: 1, pinky: 1 };
const T0 = 0.2, CYC = 1.2, NC = 4, T_TOSS = 0.88;
export function kfc(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.6, yaw = r.yaw, tc = t - T0, n = Math.max(0, Math.min(NC - 1, Math.floor(tc / CYC))), live = tc >= 0 && tc < NC * CYC, c = live ? (tc - n * CYC) / CYC : 0;
  // four rounds: into the bucket (grabs one at 0.17), up to his mouth, two bites, the bone flicked away over his
  // shoulder (0.88), back for another; then he licks his fingers
  const wB = live ? ramp(c, 0, 0.14) * (1 - ramp(c, 0.2, 0.32)) : 0, wM = live ? ramp(c, 0.26, 0.4) * (1 - ramp(c, 0.74, 0.84)) : 0, wT = live ? ramp(c, 0.8, T_TOSS) * (1 - ramp(c, 0.92, 1)) : 0;
  const bites = c < 0.44 ? 0 : c < 0.6 ? 1 : 2, chew = live && c > 0.44 && c < 0.8 ? Math.abs(Math.sin((c - 0.44) * CYC * Math.PI * 4.5)) : 0;
  const lick = ramp(t, T0 + NC * CYC + 0.05, T0 + NC * CYC + 0.3) * (1 - ramp(t, D - 0.4, D - 0.15)), on = ramp(t, 0.02, 0.3) * (1 - ramp(t, D - 0.45, D - 0.15));
  em.legsStand(0.1); P.chest.setFromAxisAngle(X, 0.06 + 0.05 * wM - 0.04 * wT); P.head.setFromAxisAngle(X, 0.22 - 0.16 * wM + 0.04 * chew - 0.1 * lick).multiply(_q.setFromAxisAngle(Y, -0.25 * wT));
  em.standArms('L', 1, [0.22, -0.8, 0.4], [-0.3, -0.05, 0.95]); em.standArms('R', -1, [0.25, -0.8, 0.4], [-0.2, -0.2, 0.95]);
  // the bucket on his left palm, out in front of his belly
  const bp = K.at(em, ...B_PT, _v5);
  if (on > 0) K.reach(em, 'L', bp, B_PALM, B_AL, B_BK, K.dirW(em, 1, -0.6, -0.2, _v4), on);
  const top = _v.copy(bp).addScaledVector(UP, 0.235 * s);
  if (wB > 0) K.reach(em, 'R', top, DRUM_AT, K_IN.al, K_IN.bk, K.dirW(em, -1, -0.3, -0.2, _v4), wB * on);
  if (wM > 0) K.reach(em, 'R', K.mouth(em, 0, 0.012, _v2), BITE_AT, K_EAT.al, K_EAT.bk, K.dirW(em, -0.8, -0.8, 0.1, _v4), wM);
  if (wT > 0) K.reach(em, 'R', K.at(em, ...K_TOSS.p, _v2), DRUM_AT, K_TOSS.al, K_TOSS.bk, K.dirW(em, -1, -0.2, -0.3, _v4), wT);
  if (lick > 0) K.reach(em, 'R', K.mouth(em, 0.004, -0.004, _v2), [-0.024, -0.006, -0.165], K_LICK.al, K_LICK.bk, K.dirW(em, -0.8, -0.9, 0.1, _v4), lick);
  let aR = dirN(K_REST.al, K_IN.al, wB), bR = dirN(K_REST.bk, K_IN.bk, wB); aR = dirN(aR, K_EAT.al, wM); bR = dirN(bR, K_EAT.bk, wM); aR = dirN(aR, K_TOSS.al, wT); bR = dirN(bR, K_TOSS.bk, wT); aR = dirN(aR, K_LICK.al, lick); bR = dirN(bR, K_LICK.bk, lick);
  const b = em.prop('bucket', bucketMesh); b.visible = t < D - 0.15; b.userData.k = Math.max(0.01, outBack(lin(t, 0, 0.3)) * (1 - lin(t, D - 0.4, D - 0.15)));
  K.hold(em, b, 'L', BKT_AT, null, BKT_Q);
  const taken = !live ? (tc < 0 ? 0 : NC) : n + (c > 0.17 ? 1 : 0); for (let i = 0; i < N_PIECE; i++) { const p = b.getObjectByName && b.getObjectByName('piece' + i); if (p) p.visible = i >= taken; }
  // the drumstick in his hand (bitten), out of the bucket at 0.17 of each round, gone at the flick
  const d = em.prop('drum', drumMesh); d.visible = live && c > 0.17 && c < T_TOSS; const meat = d.getObjectByName && d.getObjectByName('meat'); if (meat) meat.geometry = meatGeo(bites);
  K.hold(em, d, 'R', DRUM_AT, null, DRUM_Q);
  // the bones flicked away, landing in a heap by his right foot
  for (let i = 0; i < NC; i++) { const bn = em.prop('bone' + i, () => K.mesh(gnawedGeo(), K.VC())), tb = T0 + (i + T_TOSS) * CYC; bn.visible = t > tb && t < D - 0.15; if (!bn.visible) continue;
    const k = lin(t, tb, tb + 0.5), to = K.onFloor(em, -0.32 - 0.08 * Math.sin(i * 2.1), 0.3 + 0.16 * hash(i), _v2), from = K.at(em, K_TOSS.p[0] - 0.04, K_TOSS.p[1] + 0.05, K_TOSS.p[2], _v3);
    bn.position.lerpVectors(from, to, k).addScaledVector(UP, Math.sin(Math.PI * k) * 0.3 * s + 0.015 * s * k);
    bn.rotation.set(Math.PI / 2 * k + (1 - k) * 7, i * 1.7 + yaw, (1 - k) * 4); bn.scale.setScalar(s * Math.max(0.01, 1 - lin(t, D - 0.4, D - 0.15))); }
  K.face(em, { jaw: Math.max(0.6 * wM * (bites === 0 ? ramp(c, 0.36, 0.43) : 0.25 + 0.4 * chew), 0.35 * lick), shut: 0.4 * wM * chew + 0.5 * lick, brow: 0.25 + 0.2 * lick });
  for (let i = 0; i < NC; i++) { const tb = T0 + i * CYC; em.at(t, tb + 0.44 * CYC, 'b' + i, () => em.say([' BARGAIN BUCKET', 'FOR ONE.', 'ANOTHER ONE', 'SAVE SOME? NO.'][i], null, 'crunch')); em.at(t, tb + 0.6 * CYC, 'c' + i, () => em.say('', null, 'crunch')); }
  em.at(t, T0 + NC * CYC + 0.15, 'l', () => em.say('FINGER LICKIN\''));
  return { hand: { L: K.GRIP.cradle, R: lick > 0.3 ? POINT : d.visible ? K.GRIP.pinch : 'open' }, along: { L: B_AL, R: aR }, back: { L: B_BK, R: bR } };
}

// ---------------------------------------------------------------- HALA MADRID
// the scarf: white, purple and gold stripes along its edges, HALA MADRID, a fringe at each end (cut out of the picture)
const scarfTex = () => K.tex('eth_scarf', 1024, 128, (c, w, h) => { c.clearRect(0, 0, w, h); const fx = 40;
  c.fillStyle = '#ffffff'; c.fillRect(fx, 0, w - 2 * fx, h); c.fillStyle = '#5b2a86'; c.fillRect(fx, 0, w - 2 * fx, 16); c.fillRect(fx, h - 16, w - 2 * fx, 16); c.fillStyle = '#d4af37'; c.fillRect(fx, 16, w - 2 * fx, 6); c.fillRect(fx, h - 22, w - 2 * fx, 6);
  for (const x of [fx + 26, w - fx - 46]) { c.fillStyle = '#5b2a86'; c.fillRect(x, 22, 20, h - 44); c.fillStyle = '#d4af37'; c.fillRect(x + 24, 22, 6, h - 44); c.fillRect(x - 10, 22, 6, h - 44); }
  K.txt(c, 'HALA MADRID', w / 2, h / 2 + 2, 66, '#5b2a86', { max: w - 2 * fx - 170 });
  for (const x0 of [0, w - fx]) for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#5b2a86' : '#ffffff'; c.fillRect(x0 + (x0 ? 2 : 6), 6 + i * 10, fx - 8, 5); } });
const scarfGeo = () => K.geo('eth_scarfG', () => { const g = new THREE.PlaneGeometry(1.0, 0.13, 24, 1), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setY(i, P.getY(i) - 0.045 * (1 - (2 * x) ** 2)); P.setZ(i, 0.018 * Math.sin(x * 9)); } g.computeVertexNormals(); return g; });      // (sagging a little between his hands)
// the big-eared cup: a stepped base, the stem, the bowl, two huge handles; polished silver. Its base at the origin
const cupGeo = () => K.geo('eth_cup', () => { const parts = [K.lathe([[0.0001, 0], [0.105, 0], [0.105, 0.03], [0.09, 0.035], [0.088, 0.07], [0.07, 0.075], [0.065, 0.1], [0.04, 0.12], [0.03, 0.2], [0.028, 0.26], [0.045, 0.28], [0.08, 0.31], [0.13, 0.37], [0.155, 0.45], [0.16, 0.5], [0.152, 0.505], [0.0001, 0.48]], 36)];
  for (const sx of [-1, 1]) parts.push(K.tube([[sx * 0.09, 0.32, 0], [sx * 0.17, 0.235, 0], [sx * 0.26, 0.22, 0], [sx * 0.31, 0.3, 0], [sx * 0.31, 0.44, 0], [sx * 0.27, 0.56, 0], [sx * 0.2, 0.6, 0], [sx * 0.155, 0.5, 0]], 0.0135, 48, 8));
  for (const p of parts) p.deleteAttribute('uv'); return merge(parts); });
const EAR = [0.287, 0.245, 0];      // (held low on its ears: lifted high, the base clears his head)
// how far past his reach a hand would have to go to put its point `at` on `point` (0 if it can: armTo()'s arm)
function overReach(em, S, point, at, along, back) { const r = em.c.rag, ud = r.parts['uArm' + S].def, ld = r.parts['lArm' + S].def, s = em.kH;
  const L = (ud.a.distanceTo(ud.b) + Math.max(0.05, ld.a.distanceTo(ld.b) - (r.handLen || 0.165 * s))) * 0.97;
  K.handQ(em, along, back, _q); const w = _v6.set(at[0], at[1], at[2]).multiplyScalar(s * 1.02).applyQuaternion(_q); w.subVectors(point, w); return Math.max(0, w.distanceTo(K.shoulder(em, S, 0, _v5)) - L); }
const confGeo = () => K.geo('eth_conf', () => new THREE.PlaneGeometry(0.03, 0.045));
const confMat = (i) => K.lamb('eth_conf' + (i % 3), { color: [0xffffff, 0xd4af37, 0x5b2a86][i % 3], side: THREE.DoubleSide });
const H_SC = (sx) => ({ al: [sx * 0.15, 0.95, 0.25], bk: [0, 0.1, -1] }), H_CUP = (sx, k) => ({ al: dirN([-sx * 0.4, 0.15, 0.9], [-sx * 0.45, 0.75, 0.45], k), bk: dirN([sx * 0.95, 0.2, 0.25], [sx * 0.85, 0.45, 0.1], k) });
export function hala(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur || 5.2, yaw = r.yaw;
  // 0.1-2.0 the scarf stretched out over his head, singing, swaying; 2.0-2.3 the cup in his hands instead; 2.3-2.85
  // lifted high by its ears, turned to show it off; confetti coming down
  const scarfK = ramp(t, 0.1, 0.45) * (1 - ramp(t, 1.95, 2.2)), cupIn = ramp(t, 1.98, 2.3), lift = ramp(t, 2.3, 2.85), gone = 1 - ramp(t, D - 0.45, D - 0.15), sway = Math.sin(t * 4.2);
  em.legsStand(0.15); P.chest.setFromAxisAngle(X, -0.05 - 0.1 * lift).multiply(_q.setFromAxisAngle(Z, 0.06 * sway * scarfK)); P.head.setFromAxisAngle(X, -0.3 - 0.2 * lift + 0.15 * (1 - lift) * cupIn).multiply(_q.setFromAxisAngle(Z, 0.08 * sway * scarfK));
  for (const [S, sx] of [['L', 1], ['R', -1]]) em.standArms(S, sx, [0.35, 0.3, 0.3], [0.2, 0.7, 0.5]);
  // the scarf: stretched between his hands above his head (his hands on its ends)
  const sc = em.prop('scarf', () => K.mesh(scarfGeo(), K.lamb('eth_scarfM', { map: scarfTex(), side: THREE.DoubleSide, alphaTest: 0.5 })));
  const sq = _q2.setFromAxisAngle(Y, yaw).multiply(_q.setFromAxisAngle(Z, 0.06 * sway)), sp = K.at(em, 0, 1.88 + 0.02 * sway, 0.1, _v);
  sc.visible = scarfK > 0.02; sc.position.copy(sp); sc.quaternion.copy(sq); sc.scale.setScalar(s * Math.max(0.01, scarfK));
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const h = H_SC(sx); if (scarfK > 0) K.reach(em, S, _v2.set(sx * 0.44 * scarfK, -0.012, 0.012).multiplyScalar(s).applyQuaternion(sq).add(sp), [0, -0.03, -0.065], h.al, h.bk, K.dirW(em, sx, -0.2, -0.1, _v4), Math.min(1, scarfK * 1.5)); }
  // the cup: in his hands by its ears at his chest, then lifted high, turned to show it off
  const cup = em.prop('cup', () => K.mesh(cupGeo(), K.phong('eth_silver', { color: 0xd9dee4, shininess: 140, specular: 0xffffff })));
  const cq = _q3.setFromAxisAngle(Y, yaw + 0.25 * Math.sin((t - 2.3) * 1.7) * lift), cp = K.at(em, 0, 0.92 + 0.72 * lift, 0.32 - 0.1 * lift, _v3), ck = Math.max(0.01, outBack(cupIn) * gone);
  const earW = (sx, out) => out.set(sx * EAR[0] * ck, EAR[1] * ck, EAR[2]).multiplyScalar(s).applyQuaternion(cq).add(cp);
  for (let i = 0; i < 2 && lift > 0; i++) { let ex = 0; for (const [S, sx] of [['L', 1], ['R', -1]]) { const h = H_CUP(sx, lift); ex = Math.max(ex, overReach(em, S, earW(sx, _v2), [0, -0.02, -0.062], h.al, h.bk)); } cp.y -= ex * 1.1; }      // (as high as his arms go)
  cup.visible = cupIn > 0.02 && gone > 0.02; cup.position.copy(cp); cup.quaternion.copy(cq); cup.scale.setScalar(s * ck);
  const hand = {}, along = {}, back = {};
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const h = H_CUP(sx, lift), hs = H_SC(sx), k = cupIn * gone;
    if (k > 0) K.reach(em, S, earW(sx, _v2), [0, -0.02, -0.062], h.al, h.bk, K.dirW(em, sx, -0.4, -0.1, _v4), k);
    along[S] = dirN(hs.al, h.al, k); back[S] = dirN(hs.bk, h.bk, k); hand[S] = scarfK > 0.3 || k > 0.3 ? K.GRIP.pole : 'open'; }
  for (let i = 0; i < 24; i++) { const cf = em.prop('cf' + i, () => K.mesh(confGeo(), confMat(i))), k = (t * 0.45 + hash(i)) % 1, a = hash(i + 40) * Math.PI * 2, rad = 0.4 + 0.75 * hash(i + 60);
    cf.visible = lift > 0.5 && gone > 0.5; if (!cf.visible) continue; em.L(Math.sin(a) * rad + Math.sin(k * 8 + i) * 0.06, 0, Math.cos(a) * rad * 0.7 - 0.1, cf.position); cf.position.y = K.floorY(cf.position.x, cf.position.z) + (2.6 - k * 2.45) * s; cf.rotation.set(t * 3 + i, t * 2 + i, i); cf.scale.setScalar(s); }
  K.face(em, { jaw: Math.max(K.talk(t, 0.3, 1.6, 0.7), K.talk(t, 2.4, 0.9, 0.85), K.talk(t, 3.7, 1.2)), brow: 0.35 + 0.35 * lift });
  em.at(t, 0.3, 'a', () => em.say(' HALA MADRID... Y NADA MÁS! ')); em.at(t, 2.4, 'b', () => em.say(' NUMBER FIFTEEN!', null, 'cheer')); em.at(t, 3.7, 'c', () => em.say('THE KINGS OF EUROPE, RON. THE KINGS.'));
  return { hand, along, back };
}
