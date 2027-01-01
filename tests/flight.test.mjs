// KICK ABOUT'S FLIGHT IN (js/fives/flight.js), no browser: never in a hurry (10 metres a second), never snapped round (30 degrees a second), one move all the way with nothing jolting, and
// the sports centre's way in (on its front, at the far right of it), the sign, the white side, the cafe, the skatepark and the walkway each in the middle of an upright phone for a second and a half, close enough to read, and slowly.
import { register } from 'module'; import { checker, ROOT } from './lib/game.mjs';
const PLACES = { sign: [152.2, 2.1, 113.4, 22], 'way in to the centre': [174.9, 2.4, 61.2, 32], 'its white side': [117.4, 2, 73.6, 36], cafe: [78.1, 1.5, 62.6, 36], skatepark: [55, 1, 27.5, 36], walkway: [31, 1.3, 8, 26] };      // (x y z, and how near is near enough)
export default async function () {
  register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: 'file://${ROOT}/tests/node_modules/three/build/three.module.js', shortCircuit: true } : n(s, c); }`));
  const T = await import('three'), { FLY, flyAt } = await import('../js/fives/flight.js'), C = checker('flight'), V = () => new T.Vector3(), p = V(), l = V(), q = V(), d = V(), d0 = V(), v = V(), v0 = V(), s = V(), cam = new T.PerspectiveCamera(50, 390 / 844, 0.1, 500), F = 60, H = {}, hi = { v: 0, turn: 0, jolt: 0, low: 99 };
  for (let i = 0; i <= FLY.T * F; i++) {
    const t = i / F; cam.fov = flyAt(t, true, p, l); if (![p.x, p.y, p.z, l.x, l.y, l.z, cam.fov].every(Number.isFinite)) { C.ok(false, `not a place at ${t}`); break; } d.subVectors(l, p).normalize(); v.subVectors(p, q).multiplyScalar(F); hi.low = Math.min(hi.low, p.y);
    if (i) { hi.v = Math.max(hi.v, v.length()); hi.turn = Math.max(hi.turn, d.angleTo(d0) * F * 180 / Math.PI); } if (i > 1) hi.jolt = Math.max(hi.jolt, v.distanceTo(v0) / F);
    cam.position.copy(p); cam.lookAt(l); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); for (const k in PLACES) { const o = PLACES[k], far = s.set(o[0], o[1], o[2]).distanceTo(p); s.project(cam); if (s.z < 1 && Math.abs(s.x) < 1 / 3 && Math.abs(s.y) < 0.5 && far < o[3]) { const h = H[k] || (H[k] = [0, 99]); h[0] += 1 / F; if (i) h[1] = Math.min(h[1], v.length()); } }
    q.copy(p); d0.copy(d); v0.copy(v);
  }
  console.log(`  ${FLY.T.toFixed(1)} s; at most ${hi.v.toFixed(1)} m/s, ${hi.turn.toFixed(0)} degrees a second; ` + Object.entries(H).map(([k, h]) => `${k} ${h[0].toFixed(1)} s (${h[1].toFixed(1)} m/s)`).join(', '));
  C.ok(FLY.T > 28 && FLY.T < 36, `${FLY.T} s of it`); C.ok(hi.v <= 10.05, `${hi.v} metres a second`); C.ok(hi.turn <= 30, `it turns ${hi.turn} degrees in a second`); C.ok(hi.jolt < 0.2, `it speeds up ${hi.jolt * F} m/s/s`); C.ok(hi.low > 2.3, `${hi.low} m off the ground`);
  for (const k in PLACES) C.ok(H[k] && H[k][0] >= 1.5 && H[k][1] <= 6.3, `${k}: ${H[k] ? H[k][0].toFixed(2) + ' s in the middle, ' + H[k][1].toFixed(1) + ' m/s at its slowest' : 'never in the middle'}`);
  C.ok(FLY.IN > 10 && FLY.IN < FLY.THERE && FLY.THERE < FLY.LEFT && FLY.LEFT < FLY.NEAR && FLY.NEAR < FLY.T, 'its moments are out of order'); return C.fails;
}
