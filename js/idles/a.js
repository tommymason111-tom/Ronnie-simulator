// THE LOBBY'S IDLES, THEIR OWN (js/idles.js says how): group A
//   RONNIE  a sausage roll out of his back pocket, two bites, a good chew each; a pat and a rub of the belly
//   TOMMY   shows his watch, looks at it, nods (a whole day older), taps it; straightens his top, brushes his shoulder off
//   CHLOE   jots you down in a tiny notebook, with a look up at you; tucks her hair back, then has a look at her nails
//   LEWIS   flexes a bicep, looks at it, gives it a prod; a hand on his neck and rolls it, then his shoulders
// Their legs are left alone (they stand how they were standing), nothing's said, and a prop comes out of a pocket behind the hip
// and goes back there. Everything's worked out from t.
import * as THREE from 'three';
import * as K from '../emotekit/common.js';
import * as B from '../emotekit/kitb.js';
import { part, merge } from '../geo.js';

const { ramp, mixv, dirN, pulse, X, Y, Z } = B;
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _pq = new THREE.Quaternion();
const V = () => new THREE.Vector3(), up = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));
const PALM = [0, -0.025, -0.07], TIPS = [0, -0.012, -0.15];
const turn = (q, x, y = 0, z = 0) => q.setFromAxisAngle(Y, y).multiply(_q.setFromAxisAngle(X, x)).multiply(_q2.setFromAxisAngle(Z, z));
// a point in their own frame (x their left, y up, z ahead; metres for a 1.68m body), and one just behind their own hip (the back pocket)
const at = (em, x, y, z) => B.at(em, x, y, z, V());
const wide = (em) => Math.abs(em.c.rag.parts.uArmL.def.a.x) / em.kH;
const pocket = (em, sx) => at(em, sx * (wide(em) + 0.07), 0.9, -0.07);
// a hand's way through the idle: keys [from, to, point (world), the fingers' way, the back of the hand's way], eased from each to the next
function go(t, keys) { const o = { p: keys[0][2].clone(), al: keys[0][3], bk: keys[0][4] };
  for (let i = 1; i < keys.length; i++) { const [a, b, p, al, bk] = keys[i]; if (t <= a) break; const k = ramp(t, a, b); o.p.lerp(p, k); o.al = dirN(o.al, al, k); o.bk = dirN(o.bk, bk, k); } return o; }
const reach = (em, S, o, spot, pole, k = 1) => { if (k > 0) B.reach(em, S, o.p, spot, o.al, o.bk, B.dirW(em, ...pole, V()), k); };
// (Tommy's arms are turned out off his own trunk every frame (js/tommyanim.js clearArms), which took his hands a good 15cm off where they
// were going: his wrists hold on where they're put, only his elbows give, and they may sit in against his open shirt)
function pin(em) { const r = em.c.rag; if (em.warm || !r.anim2) return; const f = r.frameNo || 0, w = em.w ?? 1, a = r.armRoom || (r.armRoom = { f: 0, u: 0, l: 0 }), pn = r.armPin || (r.armPin = {}); a.f = f; a.u = 0.05 * w; a.l = 0.06 * w;
  for (const S of ['L', 'R']) { const d = r.parts['lArm' + S].def, p = pn[S] || (pn[S] = { f: -9, d: 0, fix: null }); p.f = f; p.k = w; p.d = d.a.distanceTo(d.b) - (r.handLen || 0.165 * em.kH); p.fix = null; } }
// (the back of a hand from its fingers' way and which way its thumb points)
const back = (S, al, th) => { const c = [al[1] * th[2] - al[2] * th[1], al[2] * th[0] - al[0] * th[2], al[0] * th[1] - al[1] * th[0]]; return S === 'R' ? c : c.map(v => -v); };

// ===================================================================== RONNIE: a sausage roll
// lying along x: the end in his fist at +x, the end he eats at -x; a shape for each bite taken out of it
const ROLL = { R: 0.026, x1: 0.047, ends: [-0.1, -0.073, -0.046] }, ROLL_AT = [0, -0.045, -0.076];
const ROLL_GRIP = { thumb: 0.55, index: 0.64, middle: 0.67, ring: 0.7, pinky: 0.74 };
const rollGeo = (n) => K.geo('idl_roll' + n, () => { const { R, x1, ends } = ROLL, x0 = ends[n], L = x1 - x0, jag = (a) => (n ? 0.005 * Math.sin(a * 5 + n) + 0.003 * Math.sin(a * 11) + 0.007 * Math.cos(a) : 0);
  const g = new THREE.CylinderGeometry(R, R, L, 22, 7, true).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, 0, 0), p = part(g, 0xffffff), P = p.attributes.position, C = p.attributes.color, c = new THREE.Color(), dark = new THREE.Color(0x9a5418), light = new THREE.Color(0xdc9c4a);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), a = Math.atan2(P.getY(i), P.getZ(i)), e = Math.min(1, (x1 - x) / 0.012, n ? 1 : (x - x0) / 0.012), puff = 0.9 + 0.1 * Math.sqrt(Math.max(0, e)) + 0.03 * Math.sin(x * 260 + a * 3);
    P.setXYZ(i, x - x0 < 0.001 ? x + jag(a) : x, P.getY(i) * puff * 0.88, P.getZ(i) * puff); c.copy(light).lerp(dark, Math.max(0, Math.min(1, 0.45 + 0.5 * Math.sin(a) + 0.18 * Math.sin(x * 190 + a * 2)))); C.setXYZ(i, c.r, c.g, c.b); }
  p.computeVertexNormals(); const out = [p], cap = (x, s, col, r, d) => out.push(part(new THREE.CircleGeometry(r, 18).rotateY(s * Math.PI / 2), col, [x, 0, 0], [0, 0, 0], [1, 0.88, 1]));
  cap(x1 - 0.0006, 1, 0xe2b878, R * 0.94); cap(x1, 1, 0xb9785c, R * 0.68); cap(x0 + (n ? 0.004 : 0.0006), -1, n ? 0xf3dcae : 0xe2b878, R * 0.95); cap(x0 + (n ? 0.0034 : 0), -1, 0xc4836a, R * 0.7);
  for (let x = x1 - 0.022; x > x0 + 0.014; x -= 0.021) out.push(part(new THREE.BoxGeometry(0.0035, 0.002, 0.03), 0x9a5a1c, [x, R * 0.87, 0], [0, 0.5, 0]));      // (the slashes across the top)
  return merge(out); });
function snack(em, t) {
  const P = em.c.rag.pose, b1 = 1.5, b2 = 3.55, n = t < b1 ? 0 : t < b2 ? 1 : 2, eat = up(t, 1.0, 1.4, b1 + 0.12, b1 + 0.5) + up(t, 3.05, 3.45, b2 + 0.12, b2 + 0.5), chew = up(t, b1 + 0.3, b1 + 0.5, 2.95, 3.1) + up(t, b2 + 0.3, b2 + 0.5, 5.3, 5.6), look = up(t, 0.55, 0.9, 1.1, 1.4);
  turn(P.chest, -0.03 + 0.04 * eat, -0.05 * eat); turn(P.head, 0.2 * look + 0.06 * eat + 0.03 * chew * Math.sin(t * 9), -0.18 * look - 0.06 * eat, 0.04 * chew * Math.sin(t * 2.2));
  const lips = B.mouth(em, -0.002, 0.004 - 0.016 * (up(t, b1 - 0.12, b1, b1 + 0.1, b1 + 0.2) + up(t, b2 - 0.12, b2, b2 + 0.1, b2 + 0.2)), V()), end = ROLL.ends[0] + (ROLL.ends[1] - ROLL.ends[0]) * ramp(t, b1 + 0.12, b1 + 0.6) + (ROLL.ends[2] - ROLL.ends[1]) * ramp(t, b2 + 0.12, b2 + 0.6), pk = pocket(em, -1), side = at(em, -wide(em) - 0.12, 1.06, 0.16), chest = at(em, -0.1, 1.2, 0.33);
  const dA = [-0.1, -0.95, -0.25], dB = back('R', dA, [0.1, -0.2, 1]), sA = [0.1, 0.05, 1], sB = back('R', sA, [0.3, 1, 0]), cA = [0.62, 0.5, 0.6], cB = back('R', cA, [0.4, 0.35, -0.85]), mA = [0.62, 0.76, 0.1], mB = back('R', mA, [0.05, 0.12, -1]);
  const o = go(t, [[0, 0, pk, dA, dB], [0.4, 0.75, side, sA, sB], [0.65, 1.05, chest, cA, cB], [1.0, 1.42, lips, mA, mB], [b1 + 0.12, b1 + 0.6, chest, cA, cB], [3.0, 3.47, lips, mA, mB], [b2 + 0.12, b2 + 0.6, chest, cA, cB], [5.2, 5.5, side, sA, sB], [5.4, 5.8, pk, dA, dB]]);
  reach(em, 'R', o, [end, ROLL_AT[1], ROLL_AT[2]], [-0.75, -0.75, -0.1]);
  const roll = em.prop('roll', () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) g.add(B.mesh(rollGeo(i), B.VC(), 'r' + i)); return g; }), k = up(t, 0.06, 0.34, 5.78, 6.0);
  roll.visible = k > 0.01; roll.userData.k = Math.max(0.01, k); if (roll.children) roll.children.forEach((m, i) => { m.visible = i === n; });
  B.hold(em, roll, 'R', ROLL_AT);
  B.face(em, { jaw: Math.max(0.75 * (up(t, b1 - 0.3, b1 - 0.1, b1, b1 + 0.1) + up(t, b2 - 0.3, b2 - 0.1, b2, b2 + 0.1)), 0.2 * chew * Math.abs(Math.sin(t * 7.5))), shut: 0.45 * chew * (t > b2 ? 1 : 0.5), smile: 0.45 * chew + 0.3 * look, brow: 0.25 * look });
  return { hand: { R: ROLL_GRIP }, along: { R: o.al }, back: { R: o.bk } };
}
// two pats, then round and round, looking down at it, pleased with it
function belly(em, t) {
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur, on = up(t, 0.1, 0.65, D - 0.75, D - 0.2), rub = up(t, 1.75, 2.1, D - 1.1, D - 0.8), a = (t - 1.75) * 4.4, down = up(t, 0.3, 0.8, 2.9, 3.4);
  const pats = [0.8, 1.15, 1.5], hit = pats.reduce((v, h) => Math.max(v, pulse(t, h, 0.07)), 0), lift = up(t, 0.55, 0.72, 1.5, 1.52) * 0.055 * (1 - pats.reduce((v, h) => Math.max(v, pulse(t, h, 0.1)), 0));
  turn(P.chest, -0.09 * on, 0, 0.02 * rub * Math.sin(a)); turn(P.head, 0.32 * down - 0.05 * on * (1 - down), 0.05 * rub, 0.05 * on * (1 - down));
  B.face(em, { smile: 0.6 * on, shut: 0.55 * rub * (1 - down), brow: 0.2 * hit, jaw: 0.08 * hit });
  const y0 = r.parts.uLegL.def.a.y, along = {}, bk = {};
  if (!em.warm) for (const [S, sx] of [['L', 1], ['R', -1]]) { const F = K.surface(r, sx * (S === 'R' ? 0.06 : 0.1) * s, y0 + (S === 'R' ? 0.2 : 0.12) * s, 0.03 * s), p = K.onPart(em, 'pelvis', F.p, 0, V()).lerp(K.onPart(em, 'chest', F.p, 0, V()), 0.5), N = [sx * 0.16, 0.06, 0.98], n = V().set(...N).applyQuaternion(K.fk(em, 'pelvis', 0).q);      // (his shirt's folds point all ways: straight out of him)
    p.addScaledVector(n, (0.046 + (S === 'R' ? lift : 0)) * s); if (S === 'R') p.add(B.dirW(em, 0.045 * s * Math.sin(a) * rub, 0.036 * s * (Math.cos(a) - 1) * rub, -0.008 * s * rub * Math.abs(Math.sin(a)), V()));
    K.reach(em, S, p, 0.075, on, [0.9, 0.5]); along[S] = [-sx * 0.88, S === 'R' ? -0.12 : -0.3, 0.36]; bk[S] = [sx * 0.36, 0.06, 0.93]; }
  return { hand: { L: 'palm', R: 'palm' }, along, back: bk };
}

// ===================================================================== TOMMY: his watch
// gold, on his left wrist: z along his forearm, the face up +y (out of the back of his wrist)
const WR = [0.031, 0.025];
const watchGeo = () => K.geo('idl_watch', () => { const p = [], gold = 0xd9b04c, y = WR[1] + 0.001, N = 18;
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; p.push(part(new THREE.BoxGeometry(0.0105, 0.0032, 0.016), i % 2 ? gold : 0xc29a38, [Math.sin(a) * WR[0], Math.cos(a) * WR[1], 0], [0, 0, -Math.atan2(Math.sin(a) * WR[1], Math.cos(a) * WR[0])])); }
  p.push(part(new THREE.CylinderGeometry(0.0175, 0.019, 0.007, 24), gold, [0, y + 0.003, 0]), part(new THREE.CylinderGeometry(0.0152, 0.0152, 0.0006, 24), 0x10233f, [0, y + 0.0068, 0]), part(new THREE.CylinderGeometry(0.0022, 0.0022, 0.005, 8).rotateZ(Math.PI / 2), gold, [-0.0205, y + 0.003, 0]));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.push(part(new THREE.BoxGeometry(0.0009, 0.0005, i % 3 ? 0.002 : 0.0036), 0xffffff, [Math.sin(a) * 0.0127, y + 0.0073, Math.cos(a) * 0.0127], [0, a, 0])); }
  for (const [a, l, w] of [[0.95, 0.0075, 0.0015], [-1.0, 0.011, 0.001]]) p.push(part(new THREE.BoxGeometry(w, 0.0005, l), 0xffffff, [Math.sin(a) * l / 2, y + 0.0078, Math.cos(a) * l / 2], [0, a, 0]));
  return merge(p); });
function watch(em, t) {
  pin(em);
  const P = em.c.rag.pose, D = em.dur, on = up(t, 0.1, 0.8, D - 1.0, D - 0.35), look = up(t, 0.45, 0.9, 2.85, 3.15), smug = up(t, 2.9, 3.2, D - 0.9, D - 0.4), nod = look * (Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 1.9) / 0.8)) * 2) ** 2);
  turn(P.chest, 0.05 * look - 0.05 * smug, 0.06 * look); turn(P.head, 0.34 * look + 0.14 * nod - 0.07 * smug + 0.1 * pulse(t, 3.75, 0.13), 0.1 * look, 0.09 * smug);
  // his left wrist up in front of him, the back of it to his face; his right hand draws the sleeve back off it, then taps the glass
  const lA = [-0.95, 0.1, 0.2], lB = [0, 0.8, -0.6], w = at(em, 0.05, 1.2, 0.3), L = go(t, [[0, 0, at(em, wide(em) + 0.08, 0.86, 0.06), [0.05, -1, 0.1], [0.95, 0, 0.2]], [0.1, 0.8, w, lA, lB], [D - 1.05, D - 0.4, at(em, wide(em) + 0.08, 0.86, 0.06), [0.05, -1, 0.1], [0.95, 0, 0.2]]]);
  reach(em, 'L', L, [0, 0, 0.022], [0.75, -0.75, -0.1], on);
  const off = (al, bk, u = 0) => w.clone().add(B.dirW(em, lA[0] * al + lB[0] * bk, lA[1] * al + lB[1] * bk + u, lA[2] * al + lB[2] * bk, V()).multiplyScalar(em.kH)), home = at(em, -wide(em) - 0.08, 0.86, 0.06), hA = [-0.05, -1, 0.1], hB = [-0.95, 0, 0.2];
  const gA = [0.75, -0.1, 0.62], gB = [0.1, 0.92, -0.2], tA = [0.6, -0.72, 0.3], tB = [0.1, 0.5, 0.85], tap = Math.max(pulse(t, 3.35, 0.07), pulse(t, 3.65, 0.07)), pt = t > 2.2;
  const R = go(t, [[0, 0, home, hA, hB], [0.25, 0.85, off(0.03, 0.045), gA, gB], [0.9, 1.25, off(-0.07, 0.05), gA, gB], [1.3, 1.85, home, hA, hB], [2.6, 3.2, off(0, 0.085 - 0.043 * tap), tA, tB], [3.85, 4.4, home, hA, hB]]), rk = up(t, 0.15, 0.6, 1.4, 1.85) + up(t, 2.55, 2.95, 3.95, 4.4);
  reach(em, 'R', R, pt ? [-0.022, -0.012, -0.165] : PALM, [-0.75, -0.7, 0.1], rk);
  const m = em.prop('watch', () => B.mesh(watchGeo(), B.VCP(90, 0x8a7a50))), k = up(t, 0.8, 1.15, D - 0.42, D - 0.2); m.visible = k > 0.01; m.userData.k = Math.max(0.01, k); B.hold(em, m, 'L', [0, 0, 0.022]);
  B.face(em, { smile: 0.35 * look + 0.75 * smug, brow: 0.2 * nod + 0.55 * smug, shut: 0.18 * smug });
  return { hand: { L: { thumb: 0.5, index: 0.6, middle: 0.65, ring: 0.7, pinky: 0.72 }, R: pt && rk > 0.05 ? 'point' : rk > 0.4 ? B.GRIP.cradle : 'open' }, along: { L: on > 0.02 ? L.al : null, R: rk > 0.02 ? R.al : null }, back: { L: on > 0.02 ? L.bk : null, R: rk > 0.02 ? R.bk : null } };
}
// both hands on the front of his top: two tugs down; then a bit of dust off his shoulder
function topTug(em, t) {
  pin(em);
  const r = em.c.rag, P = r.pose, s = em.kH, D = em.dur, tug = Math.max(up(t, 0.9, 1.05, 1.2, 1.4), up(t, 1.45, 1.6, 1.85, 2.05)), look = up(t, 0.25, 0.6, 1.7, 2.1), br = up(t, 2.1, 2.6, 3.75, 4.3), proud = up(t, 1.8, 2.2, D - 0.8, D - 0.3), w = (t - 2.6) / 0.42, st = br > 0 && w > 0 && w < 2.4 ? 0.5 - 0.5 * Math.cos(w * Math.PI * 2) : 0;
  turn(P.chest, 0.05 * look - 0.07 * proud - 0.05 * tug, 0.06 * br); turn(P.head, 0.36 * look - 0.09 * proud + 0.1 * br, 0.5 * br, -0.05 * br);
  const along = {}, bk = {}, y0 = r.parts.uLegL.def.a.y, held = {};
  if (!em.warm) for (const [S, sx] of [['L', 1], ['R', -1]]) { const k = up(t, 0.1, 0.7, 1.95, S === 'R' ? 2.3 : 2.6), F = K.surface(r, sx * 0.1 * s, y0 + 0.14 * s, 0.03 * s), p = K.onPart(em, 'pelvis', F.p, 0, V()); p.add(B.dirW(em, sx * 0.012 * tug * s, -0.045 * tug * s, 0.012 * s, V())); held[S] = k;
    const al = [-sx * 0.5, -0.72, -0.1], b = [sx * 0.35, 0.1, 0.93]; B.reach(em, S, p, [0, -0.02, -0.095], al, b, B.dirW(em, sx * 0.9, -0.3, -0.35, V()), k); if (k > 0.02) { along[S] = al; bk[S] = b; } }
  if (br > 0) { const al = [0.82, 0.42, -0.25], b = [-0.1, 0.55, 0.8], p = B.onBody(em, 'chest', wide(em) - 0.05 + 0.075 * st, 0.17 - 0.035 * st + 0.02 * Math.sin(Math.PI * Math.min(1, br)), 0.06, V()); B.reach(em, 'R', p, [0, -0.02, -0.11], al, b, B.dirW(em, -0.35, -0.9, 0.5, V()), br);
    if (br > 0.05) { along.R = al; bk.R = b; } }
  B.face(em, { smile: 0.25 * look + 0.6 * proud, brow: 0.45 * proud, shut: 0.12 * proud });
  const g = { thumb: 0.75, index: 0.72, middle: 0.78, ring: 0.82, pinky: 0.85 }; return { hand: { L: held.L > 0.5 ? g : 'open', R: br > 0.05 ? B.GRIP.flat : held.R > 0.5 ? g : 'open' }, along, back: bk };
}

// ===================================================================== CHLOE: the tiny notebook
// (held and written on the way COUNTING CALORIES does it, js/emotekit/chloe.js, half the size)
const PW = 0.07, PH = 0.098, PAD_CQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0.53, 0.85), new THREE.Vector3(0, 0.85, -0.53)));
const L_AL = [0, 0.53, 0.85], L_BK = [0, -0.85, 0.53], PAD_Q = B.inHandQ(L_AL, L_BK, PAD_CQ), PAD_AT = B.atFor([0, -0.025, -0.075], [0, -0.022, -0.0095], PAD_Q);
const PEN_Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.35, 0.94).normalize()), PEN_AT = [-0.016, -0.016, -0.1], PEN_TIP = B.atOf(PEN_AT, [0, -0.0745, 0], PEN_Q), P_AL = [0.42, -0.3, 0.85], P_BK = [-0.55, 0.8, 0.15];
const padGeo = () => K.geo('idl_pad', () => { const p = [part(new THREE.BoxGeometry(PW, PH, 0.007), 0xfffdf3, [0, 0, -0.0036]), part(new THREE.BoxGeometry(PW + 0.002, PH + 0.002, 0.0016), 0xe85a8a, [0, 0, -0.0078])];
  for (let i = 0; i < 9; i++) p.push(part(new THREE.TorusGeometry(0.0042, 0.0007, 4, 10), 0xb8bcc2, [-0.03 + i * 0.0075, PH / 2, -0.003], [0, Math.PI / 2, 0])); return merge(p); });
const pageTex = () => K.tex('idl_page', 128, 180, (c, w, h) => { c.fillStyle = '#fffdf3'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a9c8f0'; c.lineWidth = 1.5; for (let y = 40; y < h - 6; y += 23) { c.beginPath(); c.moveTo(5, y); c.lineTo(w - 5, y); c.stroke(); }
  c.textBaseline = 'alphabetic'; c.fillStyle = '#c2185b'; c.font = '700 20px "Comic Sans MS", "Chalkboard SE", cursive'; c.textAlign = 'center'; c.fillText('kcal', w / 2, 24); c.fillStyle = '#1d2a6b'; c.font = '700 15px "Comic Sans MS", "Chalkboard SE", cursive'; ['Celery', 'Pasty', 'Pasty'].forEach((s, i) => { c.textAlign = 'left'; c.fillText(s, 10, 59 + i * 23); c.textAlign = 'right'; c.fillText(['6', '700', '700'][i], w - 9, 59 + i * 23); }); });
const penGeo = () => K.geo('idl_pen', () => merge([part(new THREE.CylinderGeometry(0.0043, 0.0043, 0.1, 12), 0xe0407a, [0, 0.012, 0]), part(new THREE.CylinderGeometry(0.0047, 0.0044, 0.026, 12), 0xb02a5c, [0, -0.048, 0]), part(new THREE.ConeGeometry(0.0043, 0.013, 12), 0xc8ccd2, [0, -0.0675, 0], [Math.PI, 0, 0]), part(new THREE.SphereGeometry(0.004, 8, 6), 0xffffff, [0, 0.063, 0])]));
function jot(em, t) {
  const P = em.c.rag.pose, s = em.kH, D = em.dur, on = up(t, 0.15, 0.8, D - 0.95, D - 0.35), eye = up(t, 2.15, 2.45, 3.2, 3.5), wr = up(t, 0.95, 1.1, 2.0, 2.15) + up(t, 3.55, 3.7, 4.75, 4.9);
  turn(P.chest, 0.07 * on * (1 - eye)); turn(P.head, on * (0.42 - 0.44 * eye) + 0.07 * pulse(t, 5.0, 0.13), 0.03 * on * Math.sin(t * 2.5), 0.13 * eye);
  // out of her back pockets, up in front of her: the pad on her left palm, the pen's point on the page (written along, a line at a time)
  const lp = at(em, 0.07, 1.17, 0.29), dn = (sx) => [sx * 0.05, -0.95, -0.25], hb = (sx) => [sx * 0.95, 0, -0.1];
  const L = go(t, [[0, 0, pocket(em, 1), dn(1), hb(1)], [0.25, 0.5, at(em, wide(em) + 0.1, 1.0, 0.16), [0, -0.1, 1], [0.8, -0.6, 0]], [0.42, 0.85, lp, L_AL, L_BK], [D - 1.0, D - 0.7, at(em, wide(em) + 0.1, 1.0, 0.16), [0, -0.1, 1], [0.8, -0.6, 0]], [D - 0.78, D - 0.42, pocket(em, 1), dn(1), hb(1)]]);
  reach(em, 'L', L, PALM, [1, -0.6, -0.2]);
  const u = t < 3 ? (t - 0.95) / 1.1 : (t - 3.55) / 1.25, ln = t < 3 ? 0 : 1, px = 14 + 96 * Math.max(0, Math.min(1, u)), py = 126 + ln * 23 + 3.5 * Math.sin(t * 38) * wr, pp = B.heldAt(em, lp, PALM, L_AL, L_BK, PAD_AT, PAD_Q, _p, _pq);
  const tip = V().set((px / 128 - 0.5) * PW, (0.5 - py / 180) * PH, 0.0012 + 0.022 * (1 - wr) - 0.02 * pulse(t, 5.0, 0.07)).multiplyScalar(s).applyQuaternion(_pq).add(pp);
  const R = go(t, [[0, 0, pocket(em, -1), dn(-1), hb(-1)], [0.25, 0.5, at(em, -wide(em) - 0.1, 1.0, 0.16), [0.1, -0.1, 1], [-0.8, 0.6, 0]], [0.45, 0.93, tip, P_AL, P_BK], [D - 1.0, D - 0.7, at(em, -wide(em) - 0.1, 1.0, 0.16), [0.1, -0.1, 1], [-0.8, 0.6, 0]], [D - 0.78, D - 0.42, pocket(em, -1), dn(-1), hb(-1)]]);
  reach(em, 'R', R, PEN_TIP, [-1, -0.5, -0.1]);
  const pad = em.prop('pad', () => { const g = new THREE.Group(), m = B.mesh(K.geo('idl_pageG', () => new THREE.PlaneGeometry(PW - 0.002, PH - 0.004).translate(0, 0, 0.0003)), B.lamb('idl_pageM', { map: pageTex() })); g.add(B.mesh(padGeo(), B.VC()), m); return g; }), pen = em.prop('pen', () => B.mesh(penGeo(), B.VCP(50, 0x444444)));
  const k = up(t, 0.05, 0.3, D - 0.5, D - 0.28); pad.visible = pen.visible = k > 0.01; pad.userData.k = pen.userData.k = Math.max(0.01, k); B.hold(em, pad, 'L', PAD_AT, null, PAD_Q); B.hold(em, pen, 'R', PEN_AT, null, PEN_Q);
  B.face(em, { brow: 0.5 * eye - 0.15 * wr, shut: 0.22 * eye, smile: 0.35 * eye + 0.3 * up(t, 4.9, 5.1, D - 0.6, D - 0.3) });
  return { hand: { L: B.GRIP.flat, R: B.GRIP.pinch }, along: { L: L.al, R: R.al }, back: { L: L.bk, R: R.bk } };
}
// her right hand: her hair back behind her ear, then out in front of her, the nails to her
function hair(em, t) {
  const P = em.c.rag.pose, D = em.dur, tuck = up(t, 0.3, 0.8, 1.7, 2.1), nails = up(t, 2.0, 2.5, D - 1.0, D - 0.5), tilt = Math.sin((t - 2.5) * 2.6);
  turn(P.chest, 0, -0.04 * nails); turn(P.head, 0.05 * tuck + 0.36 * nails, 0.12 * tuck - 0.06 * nails, -0.11 * tuck + 0.07 * nails * tilt);
  const home = at(em, -wide(em) - 0.08, 0.86, 0.06), hA = [-0.05, -1, 0.1], hB = [-0.95, 0, 0.2], H = (x, y, z) => B.onHead(em, x, y, z, V()), nA = dirN([0.86, 0.46, 0.2], [0.68, 0.66, 0.3], 0.5 + 0.5 * tilt), nB = [0.12, 0.42, -0.9];
  const o = go(t, [[0, 0, home, hA, hB], [0.15, 0.8, H(-0.098, 0.045, 0.045), [0.35, 0.72, -0.5], [-0.75, 0.25, 0.6]], [0.8, 1.25, H(-0.1, 0.02, -0.02), [0.3, 0.6, -0.72], [-0.85, 0.2, 0.35]], [1.2, 1.7, H(-0.095, -0.075, -0.045), [0.35, 0.15, -0.9], [-0.88, 0.1, 0.2]], [1.75, 2.5, at(em, 0.03, 1.27, 0.3), nA, nB], [D - 1.05, D - 0.35, home, hA, hB]]);
  reach(em, 'R', o, TIPS, [-0.5, -1, 0.4], up(t, 0.1, 0.6, D - 0.8, D - 0.3));
  B.face(em, { smile: 0.3 * tuck + 0.45 * up(t, 3.7, 4.0, D - 0.8, D - 0.4), brow: 0.35 * up(t, 2.7, 3.0, D - 1.0, D - 0.6), shut: 0.25 * tuck });
  return { hand: { R: t > 1.9 ? { thumb: 0.2, index: 0.22, middle: 0.28, ring: 0.33, pinky: 0.38 } : { thumb: 0.35, index: 0.24, middle: 0.28, ring: 0.34, pinky: 0.4 } }, along: { R: o.al }, back: { R: o.bk } };
}

// ===================================================================== LEWIS: a look at the bicep
function bicep(em, t) {
  const P = em.c.rag.pose, s = em.kH, D = em.dur, on = up(t, 0.15, 0.85, D - 0.95, D - 0.3), pump = Math.max(up(t, 1.0, 1.25, 1.5, 1.75), up(t, 1.85, 2.1, D - 1.2, D - 0.9)), look = up(t, 0.6, 1.0, 3.6, 3.95), pk = up(t, 2.2, 2.65, 3.4, 3.85), poke = Math.max(pulse(t, 2.8, 0.08), pulse(t, 3.1, 0.08)), you = up(t, 3.7, 4.0, D - 0.7, D - 0.3);
  turn(P.chest, -0.04 * on, -0.1 * look, 0.03 * pump); turn(P.head, 0.06 * look + 0.14 * pulse(t, 3.35, 0.12) - 0.05 * you, -0.8 * look, 0.08 * you);
  const U = mixv([0.95, 0.02, 0.3], [0.96, 0.16, 0.24], pump), F = mixv([-0.02, 0.98, 0.24], [-0.68, 0.73, 0.03], pump), r = em.c.rag, u0 = r.pose.uArmR.clone(), l0 = r.pose.lArmR.clone(), mid = [0.55, -0.55, 0.45];
  // (up by way of out in front of him, so the forearm never swings through his head)
  em.standArms('R', -1, dirN(mid, U, ramp(on, 0.35, 1)), dirN([0.1, 0.1, 1], F, ramp(on, 0.35, 1))); const kk = ramp(on, 0, 0.45); r.pose.uArmR.copy(u0.slerp(r.pose.uArmR, kk)); r.pose.lArmR.copy(l0.slerp(r.pose.lArmR, kk));
  const top = B.shoulder(em, 'R', 0, V()).add(B.dirW(em, -U[0] * 0.15, U[1] * 0.15 + 0.045 + 0.035 * (1 - poke), U[2] * 0.15 + 0.03 + 0.02 * (1 - poke), V()).multiplyScalar(s)), al = [-0.93, -0.1, -0.12], b = [0.05, 0.75, 0.62];
  if (pk > 0) B.reach(em, 'L', top, [0.022, -0.012, -0.165], al, b, B.dirW(em, 0.35, -0.85, 0.6, V()), pk);
  B.face(em, { smile: 0.35 * look + 0.65 * you, brow: 0.5 * pulse(t, 2.2, 0.35) + 0.5 * you, shut: 0.1 * pump });
  return { hand: { R: 'fist', L: pk > 0.1 ? 'point' : 'open' }, along: { R: on > 0.5 ? [-F[0], F[1], F[2]] : null, L: pk > 0.05 ? al : null }, back: { R: on > 0.5 ? [-0.88, -0.1, 0.42] : null, L: pk > 0.05 ? b : null } };
}
// a hand on the back of his neck and his head rolled round it; then his shoulders rolled back, twice
function neck(em, t) {
  const P = em.c.rag.pose, D = em.dur, h = up(t, 0.1, 0.75, 2.75, 3.3), nr = up(t, 0.7, 1.0, 2.6, 2.95), a = (t - 0.7) / 2.1 * Math.PI * 2, sh = up(t, 3.05, 3.45, D - 0.7, D - 0.25), c = (t - 3.1) * 4.6, sn = Math.sin(c), cs = Math.cos(c);
  turn(P.chest, 0.05 * nr * Math.cos(a) - 0.07 * sh * sn, 0, 0.03 * nr * Math.sin(a)); turn(P.head, 0.3 * nr * Math.cos(a) + 0.06 * sh * sn, 0, 0.3 * nr * Math.sin(a));
  for (const [S, sx] of [['L', 1], ['R', -1]]) { const r = em.c.rag, u0 = r.pose['uArm' + S].clone(), l0 = r.pose['lArm' + S].clone(), k = sh; if (k <= 0) continue;
    em.standArms(S, sx, [0.42 + 0.16 * cs, -0.85, -0.05 + 0.34 * sn], [0.12, -0.8, 0.5 + 0.12 * sn]); r.pose['uArm' + S].copy(u0.slerp(r.pose['uArm' + S], k)); r.pose['lArm' + S].copy(l0.slerp(r.pose['lArm' + S], k)); }
  const al = [0.86, 0.14, -0.45], b = [-0.36, 0.3, -0.88], rub = 0.018 * Math.sin(t * 6) * nr; if (h > 0) B.reach(em, 'R', B.onHead(em, -0.03 + rub, -0.115, -0.085, V()), PALM, al, b, B.dirW(em, -0.85, 0.35, 0.45, V()), h);
  B.face(em, { shut: 0.8 * nr + 0.2 * sh, brow: -0.2 * nr, jaw: 0.1 * nr * Math.max(0, -Math.cos(a)), smile: 0.3 * up(t, 4.6, 4.9, D - 0.5, D - 0.2) });
  return { hand: { R: h > 0.3 ? B.GRIP.cradle : 'open', L: 'open' }, along: { R: h > 0.3 ? al : null }, back: { R: h > 0.3 ? b : null } };
}

export const A = {
  ronnie: [{ id: 'i_ronnie_snack', dur: 6.35, f: snack }, { id: 'i_ronnie_belly', dur: 5.2, f: belly }],
  tommy: [{ id: 'i_tommy_watch', dur: 5.4, f: watch }, { id: 'i_tommy_top', dur: 4.8, f: topTug }],
  chloe: [{ id: 'i_chloe_jot', dur: 6.2, f: jot }, { id: 'i_chloe_hair', dur: 5.8, f: hair }],
  lewis: [{ id: 'i_lewis_bicep', dur: 5.2, f: bicep }, { id: 'i_lewis_neck', dur: 5.8, f: neck }],
};
