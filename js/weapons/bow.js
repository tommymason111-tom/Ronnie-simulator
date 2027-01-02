// THE CROSSBOW'S LIMBS, WHEELS AND STRING (docs/guns.md). The string held back on its catch is how the gun's built (k 0); let go,
// the four joints down each limb spring forwards, the wheels at their ends spin round and the string's pulled straight across (k 1).
// The string and the cables are each a straight run: moved to where it starts, turned, and stretched to where it ends.
// bow(bones, k): puts it all at k. bowMoves: when that happens: thrown forward with the shot and humming, wound back as it's loaded.
// The numbers are tools/weapons/make/xbow.py's own
import * as THREE from 'three';
const YB = 0.068, NZ = -0.049, CR = 0.0275, AX = [0.1750, -0.3720], L0 = [0.0340, -0.4580], LQ = [0.1224, -0.4392], BEND = 0.088, SPIN = 4.7, SLIDE = -0.011;
const onlimb = (t) => [0, 1].map(i => L0[i] * (1 - t) ** 2 + LQ[i] * 2 * t * (1 - t) + AX[i] * t * t), JOINTS = [0, 0.25, 0.5, 0.75].map(onlimb);
// where a limb's end has got to, its joints each turned by a (out is +, forwards is -)
function tip(a) { let x = JOINTS[0][0], z = JOINTS[0][1], r = 0; for (let i = 0; i < 4; i++) { r += a; const n = JOINTS[i + 1] || AX, dx = n[0] - JOINTS[i][0], dz = n[1] - JOINTS[i][1]; x += dx * Math.cos(r) + dz * Math.sin(r); z += -dx * Math.sin(r) + dz * Math.cos(r); } return [x, z]; }
// where the string leaves the wheel, from a wheel at a to the string's middle at z
function leaves(a, z) { const dx = a[0], dz = a[1] - z, l = Math.hypot(dx, dz), t = Math.atan2(dz, dx) + Math.asin(Math.min(1, CR / l)), q = Math.sqrt(Math.max(0, l * l - CR * CR)); return [Math.cos(t) * q, z + Math.sin(t) * q]; }
const X = new THREE.Vector3(1, 0, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion();
// (two bones to a run: the first carries it, points along it and is stretched; the second turns what it's built as to lie along the first)
function run(B, n, a, b, a0, b0) { const A = B[n], I = B[n + 'b']; if (!A || !I) return; const l0 = _b.fromArray(b0).sub(_a.fromArray(a0)).length(); I.quaternion.setFromUnitVectors(X, _b.divideScalar(l0)).invert(); const l = _b.fromArray(b).sub(_a.fromArray(a)).length(); A.position.copy(_a); A.quaternion.setFromUnitVectors(X, _b.divideScalar(l)); A.scale.set(l / l0, 1, 1); }
const T0 = leaves(AX, NZ), CABS = [[[0.1640, YB - 0.0066, -0.3850], [0.0090, 0.0200, -0.3930]], [[AX[0], YB - 0.0285, AX[1]], [0.0090, 0.0125, -0.3910]]];
export function bow(B, k) {
  const a = BEND * k, E = tip(a), z = NZ + (E[1] + CR - NZ) * k, T = leaves(E, z), sl = SLIDE * Math.min(1, k);
  for (const [s, x] of [['l', -1], ['r', 1]]) {
    for (let i = 0; i < 4; i++) if (B[`limb_${s}${i}`]) B[`limb_${s}${i}`].rotation.y = x * a;
    if (B['cam_' + s]) B['cam_' + s].rotation.y = x * (SPIN * k - 4 * a);      // (its own turning, whatever the limb's doing)
    run(B, 'str_' + s, [x * T[0], YB, T[1]], [0, YB, z], [x * T0[0], YB, T0[1]], [0, YB, NZ]);
    CABS.forEach(([p, q], i) => run(B, `cab_${s}${i}`, [x * (p[0] + E[0] - AX[0]), p[1], p[2] + E[1] - AX[1]], [x * q[0], q[1], q[2] + sl], [x * p[0], p[1], p[2]], [x * q[0], q[1], q[2]]));
  }
  if (B.serve) B.serve.position.z = B.serve.userData.rest.z + z - NZ; if (B.slide) B.slide.position.z = B.slide.userData.rest.z + sl; return z;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), span = (f, a, b) => { const k = clamp((f - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
export function bowMoves(gun, B, V, st, s, t, fired) {
  const rl = st.rl, own = st.mode !== undefined, P = gun.userData.parts; if (fired && s.was !== st.lastShot) { s.loosed = true; s.let = st.lastShot; }
  let k = s.loosed ? 1 : 0, lift = 0, full = !s.loosed;
  if (rl) { const a = t - rl.t0, one = rl.k === 'shell', w = one ? span(a, 0.10, rl.pre + 0.30) : span(a / rl.T, 0.06, 0.40), g = one ? (a - rl.pre) / rl.per : (a / rl.T - 0.2) / 0.6; if (s.loosed) { k = 1 - w; s.wound = w > 0.999; } full = full || (!one && a / rl.T > 0.56); lift = span(g, 0.45, 0.62) * (1 - span(g, 0.80, 0.90)); }
  else if (s.loosed) { if (own ? st.mag > 0 && !fired : s.wound) { s.loosed = s.wound = false; k = 0; full = true; } else { const a = Math.max(0, t - s.let); k = a < 0.018 ? a / 0.018 : 1 - 0.05 * Math.exp(-(a - 0.018) * 11) * Math.sin((a - 0.018) * 125); } }
  bow(B, k); if (B.claw) B.claw.rotation.x = V.claw * clamp(k * 6, 0, 1); if (B.keeper) B.keeper.rotation.x = V.keeper * lift;
  if (P.mag && !full && !own) P.mag.visible = false;
}
